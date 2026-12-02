<?php
/**
 * Pins the full notes (the `citation` layout) the notes styles render for the
 * golden corpus, with and without a pinpoint.
 *
 * Chicago Notes-Bibliography and OSCOLA carry a <citation> layout written for
 * Borges (docs/csl-styles.md, "Full notes"): the form of the first note citing
 * a work. tests/fixtures/csl-styles/notes/<style-key>.txt holds the reviewed
 * output, one `id<TAB>locator<TAB>text` line per item and pinpoint.
 *
 * After an intended change, rewrite the goldens and review the diff against
 * the manual:
 *
 *   BORGES_WRITE_STYLE_GOLDENS=1 composer test:php -- --filter CslNoteGolden
 *
 * @package BibliographyBuilder
 */

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class CslNoteGoldenTest extends TestCase {

	/**
	 * Pinpoints each item is rendered with: none, and a page.
	 */
	const LOCATORS = array( '', '12' );

	private static function fixture_dir() {
		return dirname( __DIR__ ) . '/fixtures/csl-styles';
	}

	public static function styleProvider() {
		$cases = array();

		foreach ( bibliography_builder_get_formatter_style_definitions() as $style_key => $style ) {
			if ( bibliography_builder_style_has_note_layout( $style ) ) {
				$cases[ $style_key ] = array( $style_key );
			}
		}

		return $cases;
	}

	protected function setUp(): void {
		if ( ! class_exists( '\\Seboettg\\CiteProc\\CiteProc' ) || ! class_exists( 'DOMDocument' ) ) {
			$this->markTestSkipped( 'citeproc-php and DOM are required.' );
		}
	}

	public function test_only_the_notes_styles_have_the_layout() {
		$this->assertSame(
			array( 'chicago-notes-bibliography', 'oscola' ),
			array_keys( self::styleProvider() )
		);
	}

	#[DataProvider( 'styleProvider' )]
	public function test_style_renders_the_reviewed_notes( $style_key ) {
		$items = json_decode( file_get_contents( self::fixture_dir() . '/items.json' ), true );
		$lines = array();

		foreach ( self::LOCATORS as $locator ) {
			$formatted = bibliography_builder_format_csl_items(
				$items,
				$style_key,
				'citation',
				array_fill( 0, count( $items ), $locator )
			);

			$this->assertIsArray( $formatted, $style_key . ' failed to format' );

			foreach ( $items as $index => $item ) {
				$lines[] = $item['id'] . "\t" . $locator . "\t" . $formatted[ $index ];
			}
		}

		$actual = implode( "\n", $lines ) . "\n";
		$golden = self::fixture_dir() . '/notes/' . $style_key . '.txt';

		if ( getenv( 'BORGES_WRITE_STYLE_GOLDENS' ) ) {
			file_put_contents( $golden, $actual );
		}

		$this->assertFileExists( $golden );
		$this->assertSame( file_get_contents( $golden ), $actual );
	}

	/**
	 * A full note never changes the bibliography: the same items in the
	 * bibliography layout still match their goldens after notes are rendered
	 * (the caches and entry maps are kept apart by layout).
	 */
	public function test_notes_and_bibliography_are_cached_apart() {
		$items = json_decode( file_get_contents( self::fixture_dir() . '/items.json' ), true );
		$notes = bibliography_builder_format_csl_items( $items, 'oscola', 'citation', array() );
		$bib   = bibliography_builder_format_csl_items( $items, 'oscola' );

		$this->assertIsArray( $notes );
		$this->assertIsArray( $bib );
		$this->assertNotSame( $notes, $bib );

		$golden = array();

		foreach ( file( self::fixture_dir() . '/oscola.txt', FILE_IGNORE_NEW_LINES ) as $line ) {
			list( $id, $text ) = explode( "\t", $line, 2 );
			$golden[ $id ]     = $text;
		}

		foreach ( $items as $index => $item ) {
			$this->assertSame( $golden[ $item['id'] ], $bib[ $index ], $item['id'] );
		}
	}

	public function test_a_style_without_notes_refuses_the_layout() {
		$result = bibliography_builder_format_csl_items(
			array(
				array(
					'type'  => 'book',
					'title' => 'X',
				),
			),
			'apa-7',
			'citation'
		);

		$this->assertInstanceOf( WP_Error::class, $result );
		$this->assertSame( 'bibliography_builder_formatter_no_note_layout', $result->get_error_code() );
	}

	public function test_locators_are_plain_text_one_per_item() {
		$this->assertSame(
			array( '12', 'p. 3', '', '', '' ),
			bibliography_builder_normalize_format_locators(
				array( 12, " p. \n 3 ", array( 'x' ), null ),
				5
			)
		);
		$this->assertSame( array( 'x' ), bibliography_builder_normalize_format_locators( array( '<b>x</b>', 'extra' ), 1 ) );
		$this->assertSame(
			BIBLIOGRAPHY_BUILDER_MAX_LOCATOR_LENGTH,
			mb_strlen( bibliography_builder_normalize_format_locators( array( str_repeat( 'é', 500 ) ), 1 )[0] )
		);
		$this->assertSame( array( '' ), bibliography_builder_normalize_format_locators( 'nope', 1 ) );
	}

	public function test_oscola_notes_drop_full_stops_after_initials() {
		$item = bibliography_builder_oscola_note_names(
			array(
				'author' => array(
					array(
						'family' => 'Hart',
						'given'  => 'H.L.A.',
					),
					array(
						'family' => 'Becker',
						'given'  => 'Thomas J.',
					),
					array( 'family' => 'Org' ),
				),
			)
		);

		$this->assertSame( 'HLA', $item['author'][0]['given'] );
		$this->assertSame( 'Thomas J', $item['author'][1]['given'] );
		$this->assertSame( array( 'family' => 'Org' ), $item['author'][2] );
	}

	public function test_oscola_notes_close_up_spaced_initials() {
		$item = bibliography_builder_oscola_note_names(
			array(
				'author' => array(
					array(
						'family' => 'Hart',
						'given'  => 'H. L. A.',
					),
					array(
						'family' => 'Tolkien',
						'given'  => 'J. R. R.',
					),
					array(
						'family' => 'Smith',
						'given'  => 'A. Mary',
					),
					array(
						'family' => 'Jones',
						'given'  => 'Mary A. B.',
					),
				),
			)
		);

		$this->assertSame( 'HLA', $item['author'][0]['given'] );
		$this->assertSame( 'JRR', $item['author'][1]['given'] );
		$this->assertSame( 'A Mary', $item['author'][2]['given'] );
		$this->assertSame( 'Mary AB', $item['author'][3]['given'] );
	}
}
