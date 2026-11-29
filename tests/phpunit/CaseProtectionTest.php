<?php
/**
 * Case protection: CSL-JSON's `<span class="nocase">`, which BibTeX braces
 * import as, survives sanitizing, keeps words out of sentence case, and never
 * reaches output other than CSL-JSON.
 *
 * @package BibliographyBuilder
 */

use PHPUnit\Framework\TestCase;

final class CaseProtectionTest extends TestCase {

	private const MADONNA = 'The Muchness of <span class="nocase">Madonna</span>';

	/**
	 * A book record whose title protects a name.
	 *
	 * @return array<string, mixed>
	 */
	private function madonna(): array {
		return array(
			'type'      => 'book',
			'title'     => self::MADONNA,
			'author'    => array(
				array(
					'family' => 'Jacobs',
					'given'  => 'Alexandra',
				),
			),
			'publisher' => 'P',
			'issued'    => array( 'date-parts' => array( array( 2023 ) ) ),
		);
	}

	public function test_the_sanitizer_keeps_a_nocase_span_in_title_fields_only(): void {
		$item = bibliography_builder_validate_and_sanitize_csl_item(
			array(
				'type'            => 'chapter',
				'title'           => self::MADONNA,
				'container-title' => 'Essays on <span class="nocase">Rome</span>',
				'publisher'       => 'Press <span class="nocase">Ltd</span>',
			)
		);

		$this->assertIsArray( $item );
		$this->assertSame( self::MADONNA, $item['title'] );
		$this->assertSame( 'Essays on <span class="nocase">Rome</span>', $item['container-title'] );
		$this->assertSame( 'Press Ltd', $item['publisher'] );
	}

	public function test_the_sanitizer_strips_every_other_tag(): void {
		$item = bibliography_builder_validate_and_sanitize_csl_item(
			array(
				'type'  => 'book',
				'title' => '<b>The</b> <span class="nocase" onclick="x()">A</span> <span class=\'nocase\'>B</span>'
					. ' <span class="nocase"><i>C</i></span> <script>alert(1)</script>'
					. "<span class=\"nocase\">D</span>\u{E000}",
			)
		);

		$this->assertIsArray( $item );
		$this->assertSame( 'The A B C <span class="nocase">D</span>', $item['title'] );
	}

	public function test_sentence_case_keeps_protected_words_and_drops_the_span(): void {
		$this->assertSame( 'The muchness of Madonna', bibliography_builder_sentence_case( self::MADONNA ) );
		$this->assertSame(
			'A history of the Velvet Underground: Notes',
			bibliography_builder_sentence_case( 'A History of the <span class="nocase">Velvet Underground</span>: Notes' )
		);
		// A protected word can also stay lowercase at the start of a subtitle.
		$this->assertSame(
			'The Story of: von Neumann',
			bibliography_builder_sentence_case( 'The <span class="nocase">Story</span> of: <span class="nocase">von Neumann</span>' )
		);
	}

	public function test_a_title_already_in_sentence_case_only_loses_the_span(): void {
		$this->assertSame(
			'The muchness of Madonna',
			bibliography_builder_sentence_case( 'The muchness of <span class="nocase">Madonna</span>' )
		);
	}

	public function test_apa_prints_the_protected_name_and_chicago_keeps_title_case(): void {
		$apa     = bibliography_builder_format_csl_items( array( $this->madonna() ), 'apa-7' );
		$chicago = bibliography_builder_format_csl_items( array( $this->madonna() ), 'chicago-notes-bibliography' );

		$this->assertStringContainsString( 'The muchness of Madonna', $apa[0] );
		$this->assertStringContainsString( 'The Muchness of Madonna', $chicago[0] );
		$this->assertStringNotContainsString( 'nocase', $apa[0] . $chicago[0] );
	}

	public function test_the_save_port_shows_no_span_outside_csl_json(): void {
		$html = bibliography_builder_render_save_markup(
			array(
				'citationStyle'    => 'apa-7',
				'outputCoins'      => true,
				'outputJsonLd'     => true,
				'outputCiteExport' => true,
				'outputCslJson'    => true,
				'citations'        => array(
					array(
						'id'            => 'madonna',
						'csl'           => $this->madonna(),
						'formattedText' => 'Jacobs, A. (2023). <i>The muchness of Madonna</i>. P.',
					),
				),
			)
		);

		$csl_json = '';
		$rest     = (string) preg_replace_callback(
			'#<script type="application/vnd\.citationstyles\.csl\+json">.*?</script>|data-cite-csl-json="[^"]*"#s',
			static function ( $match ) use ( &$csl_json ) {
				$csl_json .= $match[0];
				return '';
			},
			$html
		);

		$this->assertStringContainsString( 'nocase', $csl_json );
		$this->assertStringNotContainsString( 'nocase', $rest );
		$this->assertStringContainsString( 'TI  - The Muchness of Madonna', html_entity_decode( $rest ) );
	}

	public function test_text_readers_strip_the_span(): void {
		$csl = $this->madonna();

		$this->assertSame( 'The Muchness of Madonna', bibliography_builder_csl_field( $csl, 'title' ) );
		$this->assertSame( self::MADONNA, bibliography_builder_citation_raw_csl( array( 'csl' => $csl ) )['title'] );
		$this->assertSame(
			'The Muchness of Madonna',
			bibliography_builder_get_citation_display_text( array( 'csl' => $csl ) )
		);
		$this->assertSame(
			bibliography_builder_normalize_review_text( 'The Muchness of Madonna' ),
			bibliography_builder_normalize_review_text( self::MADONNA )
		);
	}
}
