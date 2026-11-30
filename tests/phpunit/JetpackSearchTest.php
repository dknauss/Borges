<?php
/**
 * Bibliography data kept out of Jetpack Search (includes/jetpack-search.php).
 *
 * @package BibliographyBuilder
 */

use PHPUnit\Framework\TestCase;

final class JetpackSearchTest extends TestCase {
	private const PARITY       = __DIR__ . '/../fixtures/save-parity';
	private const DEPRECATIONS = __DIR__ . '/../fixtures/deprecations';

	protected function setUp(): void {
		parent::setUp();
		bibliography_builder_test_reset_state();
	}

	/**
	 * Current save() output, wrapped in its block comment as post_content stores it.
	 */
	private static function current_post_content(): string {
		$html = rtrim( (string) file_get_contents( self::PARITY . '/notes-full-metadata.html' ), "\n" );

		return "<!-- wp:paragraph -->\n<p>Intro.</p>\n<!-- /wp:paragraph -->\n\n"
			. "<!-- wp:bibliography-builder/bibliography {\"bibliographyId\":\"x\"} -->\n"
			. $html
			. "\n<!-- /wp:bibliography-builder/bibliography -->";
	}

	/**
	 * A deprecation fixture: raw post_content of a block saved by an older version.
	 *
	 * @param string $version Fixture version, e.g. "07".
	 */
	private static function legacy_post_content( string $version ): string {
		return (string) file_get_contents( self::DEPRECATIONS . '/v' . $version . '-deprecated.html' );
	}

	private static function post( string $content, ?string $filtered = null ): object {
		$post               = new stdClass();
		$post->ID           = 7;
		$post->post_type    = 'post';
		$post->post_content = $content;

		if ( null !== $filtered ) {
			$post->post_content_filtered = $filtered;
		}

		return $post;
	}

	private static function assert_clean( string $html ): void {
		foreach ( array( '<script', '"@type"', '"@context"', '<details', 'Copy citation', 'data-cite-', 'Z3988' ) as $needle ) {
			self::assertStringNotContainsString( $needle, $html, $needle );
		}
	}

	public function test_registers_the_three_sync_filters_after_jetpack(): void {
		bibliography_builder_register_jetpack_sync_filters();

		foreach (
			array(
				'jetpack_sync_before_enqueue_jetpack_sync_save_post',
				'jetpack_sync_before_enqueue_jetpack_published_post',
				'jetpack_sync_before_send_jetpack_full_sync_posts',
			) as $hook
		) {
			$this->assertSame(
				array( 'bibliography_builder_jetpack_sync_clean_args' ),
				$GLOBALS['bibliography_builder_test_filters'][ $hook ] ?? null,
				$hook
			);
		}

		$this->assertGreaterThan( 10, BIBLIOGRAPHY_BUILDER_JETPACK_SYNC_PRIORITY );
	}

	public function test_current_markup_keeps_the_entries_and_drops_the_data(): void {
		$content = self::current_post_content();
		$cleaned = bibliography_builder_strip_bibliography_site_only_markup( $content );

		self::assert_clean( $cleaned );
		$this->assertStringContainsString( '<p>Intro.</p>', $cleaned );
		$this->assertStringContainsString( 'Solo. <i>A Thesis</i>. PhD, Uni, 2019.', $cleaned );
		$this->assertStringContainsString( '<!-- wp:bibliography-builder/bibliography {"bibliographyId":"x"} -->', $cleaned );
		$this->assertStringContainsString( '</section>', $cleaned );
	}

	/**
	 * Blocks from before 1.12.0 saved the Cite / Export panel, and blocks from
	 * before 1.11.0 an array of JSON-LD (`[{"@context"...`), the form seen in
	 * the index in #290.
	 */
	public function test_legacy_markup_loses_the_cite_export_panel_and_json_ld_array(): void {
		$content = self::legacy_post_content( '07' );

		$this->assertStringContainsString( '<details', $content );
		$this->assertStringContainsString( '[{"@context"', $content );

		$cleaned = bibliography_builder_strip_bibliography_site_only_markup( $content );

		self::assert_clean( $cleaned );
		$this->assertStringContainsString( 'Zeta: a later work that sorts second', $cleaned );
	}

	public function test_every_saved_version_is_cleaned(): void {
		foreach ( glob( self::DEPRECATIONS . '/v*.html' ) as $fixture ) {
			$cleaned = bibliography_builder_strip_bibliography_site_only_markup( (string) file_get_contents( $fixture ) );

			// The block comment's attributes are JSON too, but Jetpack strips
			// comments; check only the HTML.
			self::assert_clean( (string) preg_replace( '/<!-- \/?wp:[^>]*-->/', '', $cleaned ) );
		}
	}

	public function test_scripts_outside_bibliographies_are_left_alone(): void {
		$other   = '<!-- wp:html --><script type="application/ld+json">{"@type":"Recipe"}</script><!-- /wp:html -->';
		$content = $other . "\n" . self::current_post_content();

		$cleaned = bibliography_builder_strip_bibliography_site_only_markup( $content );

		$this->assertStringStartsWith( $other, $cleaned );
		$this->assertSame( $other, bibliography_builder_strip_bibliography_site_only_markup( $other ) );
	}

	public function test_save_post_args_get_a_cleaned_clone(): void {
		$content = self::current_post_content();
		$post    = self::post( $content, $content );
		$args    = array( 7, $post, true, 'publish' );

		$result = bibliography_builder_jetpack_sync_clean_args( $args );

		$this->assertSame( 7, $result[0] );
		$this->assertTrue( $result[2] );
		$this->assertSame( 'publish', $result[3] );
		$this->assertNotSame( $post, $result[1] );
		self::assert_clean( $result[1]->post_content );
		self::assert_clean( $result[1]->post_content_filtered );
		$this->assertSame( 7, $result[1]->ID );

		// The object Jetpack was handed is untouched.
		$this->assertSame( $content, $post->post_content );
	}

	public function test_published_post_args_keep_their_flags(): void {
		$flags  = array(
			'post_type'  => 'post',
			'author'     => array( 'id' => 1 ),
			'send_email' => true,
		);
		$result = bibliography_builder_jetpack_sync_clean_args( array( 7, $flags, self::post( self::current_post_content() ) ) );

		$this->assertSame( $flags, $result[1] );
		self::assert_clean( $result[2]->post_content );
	}

	public function test_full_sync_posts_are_cleaned_in_their_list(): void {
		$plain   = self::post( '<p>No bibliography here.</p>' );
		$blocked = new stdClass();

		$blocked->ID          = 9;
		$blocked->post_status = 'jetpack_sync_blocked';

		$args   = array(
			array( self::post( self::legacy_post_content( '12' ) ), $plain, $blocked ),
			array( array( 'meta' ) ),
			array(),
			123,
		);
		$result = bibliography_builder_jetpack_sync_clean_args( $args );

		self::assert_clean( (string) preg_replace( '/<!-- \/?wp:[^>]*-->/', '', $result[0][0]->post_content ) );
		$this->assertSame( $plain, $result[0][1] );
		$this->assertSame( $blocked, $result[0][2] );
		$this->assertSame( $args[1], $result[1] );
		$this->assertSame( 123, $result[3] );
	}

	public function test_dropped_actions_pass_through(): void {
		$this->assertFalse( bibliography_builder_jetpack_sync_clean_args( false ) );
	}

	public function test_filter_turns_cleaning_off(): void {
		add_filter( 'bibliography_builder_clean_jetpack_sync', '__return_false' );

		$args = array( 7, self::post( self::current_post_content() ), true, 'publish' );

		$this->assertSame( $args, bibliography_builder_jetpack_sync_clean_args( $args ) );
	}

	public function test_email_output_still_uses_the_same_removals(): void {
		$html = rtrim( (string) file_get_contents( self::PARITY . '/notes-full-metadata.html' ), "\n" );

		$this->assertStringNotContainsString( '<script', bibliography_builder_portable_markup( $html ) );
		$this->assertStringNotContainsString( '<script', bibliography_builder_strip_site_only_markup( $html ) );
	}
}
