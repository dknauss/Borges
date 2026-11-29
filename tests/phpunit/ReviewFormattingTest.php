<?php
/**
 * Reviews print the work they review in every style (#308).
 *
 * Before the styles had a review form, citeproc-php sent `review` and
 * `review-book` entries through each style's journal form: none printed
 * `reviewed-title` or `reviewed-author`, and Chicago dropped the day of a
 * newspaper review ("New York Times (October 2023)"). The full reviewed
 * output is pinned by CslStyleGoldenTest; this test states the rules it must
 * keep.
 *
 * @package BibliographyBuilder
 */

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

final class ReviewFormattingTest extends TestCase {

	private const NEWSPAPER_REVIEW = array(
		'id'              => 'jacobs-madonna',
		'type'            => 'review-book',
		'title'           => 'The Muchness of Madonna',
		'author'          => array(
			array(
				'family' => 'Jacobs',
				'given'  => 'Alexandra',
			),
		),
		'reviewed-title'  => 'Madonna: A Rebel Life',
		'reviewed-author' => array(
			array(
				'family' => 'Gabriel',
				'given'  => 'Mary',
			),
		),
		'container-title' => 'New York Times',
		'issued'          => array( 'date-parts' => array( array( 2023, 10, 8 ) ) ),
	);

	/**
	 * The reviewed work as each style prints it.
	 */
	private const REVIEWED_WORK = array(
		'abnt'                       => 'Resenha da obra de: GABRIEL, Mary. Madonna: A Rebel Life.',
		'apa-7'                      => '[Review of the book Madonna: A rebel life, by M. Gabriel]',
		'chicago-author-date'        => 'Review of Madonna: A Rebel Life, by Mary Gabriel.',
		'chicago-notes-bibliography' => 'Review of Madonna: A Rebel Life, by Mary Gabriel.',
		'harvard'                    => 'review of Madonna: a rebel life, by M. Gabriel,',
		'ieee'                       => 'review of Madonna: A Rebel Life, by M. Gabriel,',
		'mla-9'                      => 'Review of Madonna: A Rebel Life, by Mary Gabriel.',
		'oscola'                     => '(review of Madonna: A Rebel Life, by Mary Gabriel)',
		'vancouver'                  => '[review of Madonna: a rebel life, by Gabriel M]',
	);

	/**
	 * A newspaper review's date in each style's newspaper form.
	 */
	private const NEWSPAPER_DATE = array(
		'abnt'                       => '8 out. 2023',
		'apa-7'                      => '(2023, October 8)',
		'chicago-author-date'        => 'October 8, 2023',
		'chicago-notes-bibliography' => 'October 8, 2023',
		'harvard'                    => '8 October',
		'ieee'                       => 'Oct. 8, 2023',
		'mla-9'                      => '8 Oct. 2023',
		'oscola'                     => '(8 October 2023)',
		'vancouver'                  => '2023 Oct 8',
	);

	protected function setUp(): void {
		if ( ! class_exists( '\\Seboettg\\CiteProc\\CiteProc' ) ) {
			$this->markTestSkipped( 'citeproc-php is not available.' );
		}
	}

	public static function styleProvider() {
		$cases = array();

		foreach ( array_keys( bibliography_builder_get_formatter_style_definitions() ) as $style_key ) {
			$cases[ $style_key ] = array( $style_key );
		}

		return $cases;
	}

	private static function format_one( array $item, $style_key ) {
		$formatted = bibliography_builder_format_csl_items( array( $item ), $style_key );

		return is_array( $formatted ) ? $formatted[0] : '';
	}

	#[DataProvider( 'styleProvider' )]
	public function test_a_book_review_prints_the_reviewed_work_and_its_author( $style_key ) {
		$this->assertStringContainsString(
			self::REVIEWED_WORK[ $style_key ],
			self::format_one( self::NEWSPAPER_REVIEW, $style_key )
		);
	}

	#[DataProvider( 'styleProvider' )]
	public function test_a_newspaper_review_keeps_its_full_date( $style_key ) {
		$this->assertStringContainsString(
			self::NEWSPAPER_DATE[ $style_key ],
			self::format_one( self::NEWSPAPER_REVIEW, $style_key )
		);
	}

	public function test_chicago_notes_prints_the_manual_form_from_the_issue() {
		$this->assertSame(
			'Jacobs, Alexandra. “The Muchness of Madonna.” Review of Madonna: A Rebel Life, by Mary Gabriel. New York Times, October 8, 2023.',
			self::format_one( self::NEWSPAPER_REVIEW, 'chicago-notes-bibliography' )
		);
	}

	#[DataProvider( 'styleProvider' )]
	public function test_a_review_without_a_reviewed_author_leaves_no_dangling_by( $style_key ) {
		$item = self::NEWSPAPER_REVIEW;
		unset( $item['reviewed-author'] );
		$item['type'] = 'review';
		$text         = self::format_one( $item, $style_key );

		$this->assertMatchesRegularExpression( '/Madonna: a rebel life/iu', $text );
		$this->assertStringNotContainsString( 'Gabriel', $text );
		$this->assertDoesNotMatchRegularExpression( '/,\s*(by|por)\b/u', $text );
		$this->assertDoesNotMatchRegularExpression( '/\b(by|por|de:)\s*[.\]),]/u', $text );
	}

	#[DataProvider( 'styleProvider' )]
	public function test_a_review_without_a_reviewed_title_prints_no_review_clause( $style_key ) {
		$item = self::NEWSPAPER_REVIEW;
		unset( $item['reviewed-title'] );
		$text = self::format_one( $item, $style_key );

		$this->assertDoesNotMatchRegularExpression( '/review of|Resenha/iu', $text );
		$this->assertStringNotContainsString( 'Gabriel', $text );
	}

	public function test_apa_names_the_medium_only_for_a_book_review() {
		$item         = self::NEWSPAPER_REVIEW;
		$item['type'] = 'review';

		$this->assertStringContainsString(
			'[Review of Madonna: A rebel life, by M. Gabriel]',
			self::format_one( $item, 'apa-7' )
		);
	}

	#[DataProvider( 'styleProvider' )]
	public function test_a_journal_review_keeps_the_journal_form( $style_key ) {
		$journal = self::format_one(
			array(
				'id'              => 'okafor',
				'type'            => 'article-journal',
				'title'           => 'Reading the Borderlands',
				'author'          => array(
					array(
						'family' => 'Okafor',
						'given'  => 'Ngozi',
					),
				),
				'container-title' => 'Journal of Modern History',
				'volume'          => '95',
				'issue'           => '2',
				'page'            => '410-412',
				'issued'          => array( 'date-parts' => array( array( 2023, 6 ) ) ),
			),
			$style_key
		);
		$review  = self::format_one(
			array(
				'id'              => 'okafor',
				'type'            => 'review-book',
				'title'           => 'Reading the Borderlands',
				'author'          => array(
					array(
						'family' => 'Okafor',
						'given'  => 'Ngozi',
					),
				),
				'reviewed-title'  => 'Borders and Belonging',
				'container-title' => 'Journal of Modern History',
				'volume'          => '95',
				'issue'           => '2',
				'page'            => '410-412',
				'issued'          => array( 'date-parts' => array( array( 2023, 6 ) ) ),
			),
			$style_key
		);

		// The review is the article with the reviewed work added, and nothing
		// else changed: the same volume, issue, pages, and date.
		$this->assertStringContainsStringIgnoringCase( 'Borders and Belonging', $review );
		$this->assertSame(
			preg_replace( '/[\s.,]+/u', ' ', $journal ),
			preg_replace( '/[\s.,]+/u', ' ', self::strip_reviewed_work( $review, $style_key ) )
		);
	}

	public function test_the_save_port_italicizes_the_reviewed_title() {
		$citation = array(
			'id'              => 'jacobs-madonna',
			'csl'             => self::NEWSPAPER_REVIEW,
			'formattedText'   => self::format_one( self::NEWSPAPER_REVIEW, 'chicago-notes-bibliography' ),
			'displayOverride' => null,
		);
		$italic   = array();

		foreach ( bibliography_builder_save_display_segments( $citation ) as $segment ) {
			if ( $segment['italic'] ) {
				$italic[] = $segment['text'];
			}
		}

		$this->assertSame( array( 'Madonna: A Rebel Life', 'New York Times' ), $italic );
	}

	/**
	 * A review's text without its reviewed-work clause.
	 *
	 * @param string $text      Formatted review.
	 * @param string $style_key Style key.
	 * @return string
	 */
	private static function strip_reviewed_work( $text, $style_key ) {
		$patterns = array(
			'abnt'      => '/ Resenha da obra: Borders and Belonging\./u',
			'apa-7'     => '/ \[Review of the book Borders and belonging\]/u',
			'harvard'   => '/, review of Borders and belonging/u',
			'ieee'      => '/ review of Borders and Belonging,/u',
			'oscola'    => '/ \(review of Borders and Belonging\)/u',
			'vancouver' => '/ \[review of Borders and belonging\]/u',
		);
		$pattern  = isset( $patterns[ $style_key ] ) ? $patterns[ $style_key ] : '/ Review of Borders and Belonging\./u';

		return (string) preg_replace( $pattern, '', $text );
	}
}
