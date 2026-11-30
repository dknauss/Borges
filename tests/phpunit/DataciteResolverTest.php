<?php

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * DataCite DOI resolver in includes/resolvers.php: the editor's fallback when
 * Crossref has no record for a DOI.
 *
 * The fixtures are DataCite's real CSL-JSON answers (2026-11-29) for a Zenodo
 * software DOI and a Dryad dataset DOI, trimmed to the fields the mapping
 * reads plus the ones it must drop.
 */
final class DataciteResolverTest extends TestCase {
	protected function setUp(): void {
		parent::setUp();
		bibliography_builder_test_reset_state();
	}

	private static function json_ok( $data ): array {
		return array(
			'response' => array( 'code' => 200 ),
			'body'     => is_string( $data ) ? $data : wp_json_encode( $data ),
		);
	}

	private static function zenodo_software(): array {
		return array(
			'type'       => 'software',
			'id'         => 'https://doi.org/10.5281/zenodo.3509134',
			'categories' => array( 'python', 'data science' ),
			'author'     => array( array( 'family' => 'The pandas development team' ) ),
			'issued'     => array( 'date-parts' => array( array( 2026, 11, 4 ) ) ),
			'abstract'   => 'Pandas is a powerful data structures for data analysis, time series, and statistics.',
			'DOI'        => '10.5281/ZENODO.3509134',
			'publisher'  => 'Zenodo',
			'title'      => 'pandas-dev/pandas: Pandas',
			'URL'        => 'https://zenodo.org/doi/10.5281/zenodo.3509134',
			'copyright'  => 'BSD 3-Clause "New" or "Revised" License',
			'version'    => 'v3.1.1',
		);
	}

	private static function request( $doi ): WP_REST_Request {
		$request        = new WP_REST_Request( 'GET', '/bibliography/v1/datacite' );
		$request['doi'] = $doi;

		return $request;
	}

	public static function doi_cases(): array {
		return array(
			'bare'               => array( '10.5281/zenodo.3509134', '10.5281/zenodo.3509134' ),
			'uppercase'          => array( '10.5061/DRYAD.8515', '10.5061/dryad.8515' ),
			'doi.org link'       => array( 'https://doi.org/10.5061/dryad.8515', '10.5061/dryad.8515' ),
			'dx.doi.org link'    => array( 'http://dx.doi.org/10.6084/m9.figshare.123', '10.6084/m9.figshare.123' ),
			'doi: label'         => array( 'doi: 10.5281/zenodo.1', '10.5281/zenodo.1' ),
			'surrounding spaces' => array( '  10.5281/zenodo.1 ', '10.5281/zenodo.1' ),
			'no prefix'          => array( 'zenodo.3509134', '' ),
			'short registrant'   => array( '10.12/x', '' ),
			'no suffix'          => array( '10.5281/', '' ),
			'inner space'        => array( '10.5281/zen odo', '' ),
			'markup'             => array( '10.5281/<script>', '' ),
			'path traversal'     => array( '../../wp-config.php', '' ),
			'too long'           => array( '10.5281/' . str_repeat( 'a', 300 ), '' ),
			'not a string'       => array( array( '10.5281/zenodo.1' ), '' ),
		);
	}

	#[DataProvider( 'doi_cases' )]
	public function test_dois_are_normalized( $input, $expected ): void {
		$this->assertSame( $expected, bibliography_builder_normalize_doi( $input ) );
	}

	public function test_datacite_record_is_tidied_for_storage(): void {
		bibliography_builder_test_set_http_response_for( 'api.datacite.org/dois/', self::json_ok( self::zenodo_software() ) );

		$data = bibliography_builder_rest_resolve_datacite( self::request( 'https://doi.org/10.5281/ZENODO.3509134' ) )->get_data();

		$this->assertSame(
			array(
				'type'      => 'software',
				'author'    => array( array( 'literal' => 'The pandas development team' ) ),
				'issued'    => array( 'date-parts' => array( array( 2026, 11, 4 ) ) ),
				'DOI'       => '10.5281/zenodo.3509134',
				'publisher' => 'Zenodo',
				'title'     => 'pandas-dev/pandas: Pandas',
				'URL'       => 'https://zenodo.org/doi/10.5281/zenodo.3509134',
				'version'   => 'v3.1.1',
			),
			$data
		);

		$requests = bibliography_builder_test_get_http_requests();
		$this->assertCount( 1, $requests );
		$this->assertSame( 'wp_safe_remote_get', $requests[0]['function'] );
		$this->assertSame( BIBLIOGRAPHY_BUILDER_DATACITE_CSL_API . '10.5281/zenodo.3509134', $requests[0]['url'] );
		$this->assertSame( BIBLIOGRAPHY_BUILDER_RESOLVER_MAX_RESPONSE_BYTES, $requests[0]['args']['limit_response_size'] );

		bibliography_builder_rest_resolve_datacite( self::request( '10.5281/zenodo.3509134' ) );
		$this->assertCount( 1, bibliography_builder_test_get_http_requests(), 'Equivalent DOI forms share one cached result.' );
	}

	public function test_personal_names_are_kept_and_unknown_types_become_documents(): void {
		bibliography_builder_test_set_http_response_for(
			'api.datacite.org/dois/',
			self::json_ok(
				array(
					'type'   => 'Workflow',
					'title'  => 'Data from: A new malaria agent in African hominids.',
					'author' => array(
						array(
							'family' => 'Ollomo',
							'given'  => 'Benjamin',
						),
						array(
							'family' => 'Durand',
							'given'  => ' ',
						),
						'not a name',
					),
					'editor' => 'not a list',
				)
			)
		);

		$data = bibliography_builder_rest_resolve_datacite( self::request( '10.5061/dryad.8515' ) )->get_data();

		$this->assertSame( 'document', $data['type'] );
		$this->assertSame(
			array(
				array(
					'family' => 'Ollomo',
					'given'  => 'Benjamin',
				),
				array( 'literal' => 'Durand' ),
			),
			$data['author']
		);
		$this->assertArrayNotHasKey( 'editor', $data );
		$this->assertSame( '10.5061/dryad.8515', $data['DOI'] );
	}

	public function test_doi_suffix_is_encoded_but_keeps_its_slashes(): void {
		bibliography_builder_test_set_http_response_for( 'api.datacite.org/dois/', self::json_ok( self::zenodo_software() ) );

		bibliography_builder_rest_resolve_datacite( self::request( '10.1234/a/b#c?d' ) );

		$this->assertSame(
			BIBLIOGRAPHY_BUILDER_DATACITE_CSL_API . '10.1234/a/b%23c%3Fd',
			bibliography_builder_test_get_http_requests()[0]['url']
		);
	}

	public function test_unknown_doi_is_not_found(): void {
		bibliography_builder_test_set_http_response_for(
			'api.datacite.org/dois/',
			array(
				'response' => array( 'code' => 404 ),
				'body'     => '',
			)
		);

		$result = bibliography_builder_rest_resolve_datacite( self::request( '10.9999/unknown' ) );

		$this->assertInstanceOf( WP_Error::class, $result );
		$this->assertSame( 'bibliography_builder_datacite_not_found', $result->get_error_code() );
		$this->assertSame( 404, $result->get_error_data()['status'] );
	}

	public function test_empty_answer_is_not_found(): void {
		bibliography_builder_test_set_http_response_for(
			'api.datacite.org/dois/',
			array(
				'response' => array( 'code' => 204 ),
				'body'     => '',
			)
		);

		$result = bibliography_builder_rest_resolve_datacite( self::request( '10.9999/no-metadata' ) );

		$this->assertInstanceOf( WP_Error::class, $result );
		$this->assertSame( 'bibliography_builder_datacite_not_found', $result->get_error_code() );
	}

	public function test_record_without_a_title_is_an_invalid_response(): void {
		bibliography_builder_test_set_http_response_for( 'api.datacite.org/dois/', self::json_ok( array( 'type' => 'dataset' ) ) );

		$result = bibliography_builder_rest_resolve_datacite( self::request( '10.9999/untitled' ) );

		$this->assertInstanceOf( WP_Error::class, $result );
		$this->assertSame( 'bibliography_builder_datacite_invalid_response', $result->get_error_code() );
		$this->assertSame( 502, $result->get_error_data()['status'] );
	}

	public function test_invalid_doi_is_rejected_without_a_request(): void {
		$result = bibliography_builder_rest_resolve_datacite( self::request( 'not-a-doi' ) );

		$this->assertInstanceOf( WP_Error::class, $result );
		$this->assertSame( 'bibliography_builder_datacite_invalid', $result->get_error_code() );
		$this->assertSame( 400, $result->get_error_data()['status'] );
		$this->assertSame( array(), bibliography_builder_test_get_http_requests() );
	}

	public function test_datacite_resolver_requires_editor_capability(): void {
		$forbidden = bibliography_builder_rest_datacite_permissions_check();

		$this->assertInstanceOf( WP_Error::class, $forbidden );
		$this->assertSame( 'bibliography_builder_datacite_forbidden', $forbidden->get_error_code() );

		bibliography_builder_test_grant_cap( 7, 'edit_posts', 0 );
		bibliography_builder_test_set_current_user( 7 );

		$this->assertTrue( bibliography_builder_rest_datacite_permissions_check() );
	}
}
