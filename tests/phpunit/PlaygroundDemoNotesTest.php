<?php
/**
 * Pins the full notes in the Playground demo to the formatter.
 *
 * playground/demo-content.json gives an example's footnotes as written HTML
 * (demo-content.php writes them into post 1's `footnotes` meta as they
 * are). The first note citing a work must read as the editor would insert
 * it: the notes style's `citation` layout with the note's pinpoint. Later
 * notes, worked out in the editor, are checked by src/playground-demo.test.js.
 *
 * @package BibliographyBuilder
 */

use PHPUnit\Framework\TestCase;

final class PlaygroundDemoNotesTest extends TestCase {

	protected function setUp(): void {
		if ( ! class_exists( '\\Seboettg\\CiteProc\\CiteProc' ) || ! class_exists( 'DOMDocument' ) ) {
			$this->markTestSkipped( 'citeproc-php and DOM are required.' );
		}
	}

	/**
	 * The citation links in a note, in order.
	 *
	 * @param string $html Note HTML.
	 * @return array<int, array{ref: string, locator: string, text: string}> Links.
	 */
	private static function citation_links( $html ) {
		preg_match_all(
			'/<a class="bibliography-builder-citation[^"]*"[^>]*data-bibliography-ref="([^"]+)"(?:[^>]*data-locator="([^"]*)")?[^>]*>(.*?)<\/a>/s',
			$html,
			$matches,
			PREG_SET_ORDER
		);

		return array_map(
			static function ( $match ) {
				return array(
					'ref'     => $match[1],
					'locator' => html_entity_decode( $match[2], ENT_QUOTES, 'UTF-8' ),
					'text'    => html_entity_decode( wp_strip_all_tags( $match[3] ), ENT_QUOTES, 'UTF-8' ),
				);
			},
			$matches
		);
	}

	public function test_first_notes_match_the_citation_layout() {
		$demo    = json_decode( file_get_contents( dirname( __DIR__, 2 ) . '/playground/demo-content.json' ), true );
		$checked = 0;

		foreach ( $demo['examples'] as $example ) {
			if ( empty( $example['notes'] ) ) {
				continue;
			}

			$style_key = $example['attributes']['citationStyle'];
			$prefix    = $example['attributes']['bibliographyId'] . '-';
			$seen      = array();

			// Notes are numbered in marker order, which is the order of `notes`.
			foreach ( $example['notes'] as $note ) {
				foreach ( self::citation_links( $note ) as $link ) {
					if ( isset( $seen[ $link['ref'] ] ) ) {
						continue;
					}

					$seen[ $link['ref'] ] = true;

					$index     = (int) substr( $link['ref'], strlen( $prefix ) ) - 1;
					$formatted = bibliography_builder_format_csl_items(
						array( $example['citations'][ $index ] ),
						$style_key,
						'citation',
						array( $link['locator'] )
					);

					$this->assertIsArray( $formatted );
					$this->assertSame( $formatted[0], $link['text'], $link['ref'] );
					++$checked;
				}
			}
		}

		$this->assertGreaterThan( 0, $checked );
	}
}
