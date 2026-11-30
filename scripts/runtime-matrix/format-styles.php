<?php
/**
 * Runtime smoke: every bundled style renders the reviewed golden output.
 *
 * Run inside the WordPress container with `wp eval-file`. Formats
 * tests/fixtures/csl-styles/items.json (mounted at /smoke-fixtures) in every
 * style and compares each line with /smoke-fixtures/<style-key>.txt, so the
 * formatter and the styles are checked on each PHP version of the matrix,
 * from the release package's own vendor/. The notes styles' full notes (the
 * `citation` layout, since 1.24.0) are checked the same way against
 * /smoke-fixtures/notes/<style-key>.txt, without and with a pinpoint, as
 * CslNoteGoldenTest writes them.
 *
 * Prints "styles-ok <count>" or the first differences, one per line.
 * PHP 8.1-compatible on purpose.
 *
 * @package BibliographyBuilder
 */

$fixtures = '/smoke-fixtures';
$items    = json_decode( (string) file_get_contents( $fixtures . '/items.json' ), true );
$failures = array();
$checked  = 0;

foreach ( array_keys( bibliography_builder_get_formatter_style_definitions() ) as $style_key ) {
	$formatted = bibliography_builder_format_csl_items( $items, $style_key );

	if ( is_wp_error( $formatted ) ) {
		$failures[] = $style_key . ': ' . $formatted->get_error_code() . ' ' . $formatted->get_error_message();
		continue;
	}

	$expected = file( $fixtures . '/' . $style_key . '.txt', FILE_IGNORE_NEW_LINES );

	foreach ( $items as $index => $item ) {
		$actual = $item['id'] . "\t" . $formatted[ $index ];
		++$checked;

		if ( ! isset( $expected[ $index ] ) || $expected[ $index ] !== $actual ) {
			$failures[] = $style_key . "\n  expected: " . ( isset( $expected[ $index ] ) ? $expected[ $index ] : '(none)' ) . "\n  actual:   " . $actual;
		}
	}
}

foreach ( bibliography_builder_get_formatter_style_definitions() as $style_key => $style ) {
	if ( ! bibliography_builder_style_has_note_layout( $style ) ) {
		continue;
	}

	$expected = file( $fixtures . '/notes/' . $style_key . '.txt', FILE_IGNORE_NEW_LINES );
	$line     = 0;

	foreach ( array( '', '12' ) as $locator ) {
		$formatted = bibliography_builder_format_csl_items(
			$items,
			$style_key,
			'citation',
			array_fill( 0, count( $items ), $locator )
		);

		if ( is_wp_error( $formatted ) ) {
			$failures[] = $style_key . ' notes: ' . $formatted->get_error_code() . ' ' . $formatted->get_error_message();
			break;
		}

		foreach ( $items as $index => $item ) {
			$actual = $item['id'] . "\t" . $locator . "\t" . $formatted[ $index ];
			++$checked;

			if ( ! isset( $expected[ $line ] ) || $expected[ $line ] !== $actual ) {
				$failures[] = $style_key . " notes\n  expected: " . ( isset( $expected[ $line ] ) ? $expected[ $line ] : '(none)' ) . "\n  actual:   " . $actual;
			}

			++$line;
		}
	}
}

if ( array() === $failures ) {
	echo 'styles-ok ' . $checked . "\n";
	return;
}

echo implode( "\n", array_slice( $failures, 0, 20 ) ) . "\n";
