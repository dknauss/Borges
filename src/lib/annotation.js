/**
 * Annotations: the compiler's own note on an entry, for annotated
 * bibliographies.
 *
 * Stored in the entry's CSL `annote` variable ("reader's notes about the item
 * content", CSL 1.0.2 Appendix IV), so it travels with the CSL-JSON. It is
 * plain text: paragraphs are separated by a blank line (`\n\n`), and the only
 * markup it holds is `<i>…</i>` around a title, CSL-JSON's rich-text italics.
 * The field editor shows that as `*Title*`, and turns `*Title*` back into it. save() prints it only when the block's "Show annotations"
 * setting is on (see renderBibliographySave() in src/save-markup.js).
 *
 * Mirrored in PHP by bibliography_builder_sanitize_csl_annote() in
 * includes/csl-sanitize.php and bibliography_builder_save_annotation_paragraphs()
 * in includes/save-display.php.
 */

import { __ } from '@wordpress/i18n';
import { normalizeAnnotationText } from './csl-sanitize';

export { normalizeAnnotationText };

/** The CSL variable that holds an annotation. */
export const ANNOTATION_CSL_FIELD = 'annote';

/**
 * The annotation field of the structured editor
 * (src/components/structured-citation-editor.js), shared by the per-entry
 * field editor and manual entry.
 */
export const ANNOTATION_FIELD_DEFINITION = {
	key: 'annotation',
	label: __( 'Annotation', 'borges-bibliography-builder' ),
	help: __(
		'A note about this citation, shown under it when “Show annotations” is on. Leave a blank line between paragraphs, and put a title between asterisks (*Title*) to set it in italics. The note is saved with the citation’s data, so CSL-JSON and BibTeX exports include it even when annotations are hidden.',
		'borges-bibliography-builder'
	),
	control: 'textarea',
};

/**
 * The annotation of a CSL item as stored, for the field editor.
 *
 * @param {Object} csl CSL-JSON item.
 * @return {string} The annotation, or an empty string.
 */
export function getAnnotationText( csl ) {
	const annote = csl?.[ ANNOTATION_CSL_FIELD ];

	return typeof annote === 'string' ? annotationToEditorText( annote ) : '';
}

/**
 * A stored italic run: `<i>` around plain text on one line.
 */
const ANNOTATION_ITALIC = /<i>([^<>\n]*)<\/i>/gu;

/**
 * An italic run as typed in the field editor: `*Title*`, with no space just
 * inside either asterisk and no letter or digit just outside, so `* * *`,
 * `2*3*4`, and a lone asterisk stay as typed.
 */
const ANNOTATION_EDITOR_ITALIC =
	/(^|[^\p{L}\p{N}*])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?![\p{L}\p{N}*])/gu;

/**
 * Stored annotation text as the field editor shows it: `<i>Title</i>` as
 * `*Title*`.
 *
 * @param {string} annote Stored annotation.
 * @return {string} Text for the field editor.
 */
export function annotationToEditorText( annote ) {
	return annote.replace( ANNOTATION_ITALIC, '*$1*' );
}

/**
 * Annotation text typed in the field editor or manual entry, with each
 * `*Title*` as `<i>Title</i>`. normalizeAnnotationText() cleans the rest.
 *
 * @param {unknown} value Typed text.
 * @return {unknown} The text with italic runs marked, or the value as given.
 */
export function annotationFromEditorText( value ) {
	return typeof value === 'string'
		? value.replace( ANNOTATION_EDITOR_ITALIC, '$1<i>$2</i>' )
		: value;
}

/**
 * Annotation text without its italic markup, for plain-text outputs (RIS).
 *
 * @param {string} text Annotation text or one paragraph.
 * @return {string} Plain text.
 */
export function annotationToPlainText( text ) {
	return text.replace( ANNOTATION_ITALIC, '$1' );
}

/**
 * One annotation paragraph as runs of roman and italic text, for save() and
 * the editor. Text outside an `<i>…</i>` run is printed as it is (escaped),
 * so a stray `<` or an unmatched tag shows as text.
 *
 * @param {string} paragraph One paragraph from getAnnotationParagraphs().
 * @return {Array<{text: string, italic: boolean}>} Runs, in order.
 */
export function getAnnotationSegments( paragraph ) {
	const segments = [];
	let last = 0;

	for ( const match of paragraph.matchAll( ANNOTATION_ITALIC ) ) {
		if ( match.index > last ) {
			segments.push( {
				text: paragraph.slice( last, match.index ),
				italic: false,
			} );
		}

		if ( match[ 1 ] !== '' ) {
			segments.push( { text: match[ 1 ], italic: true } );
		}

		last = match.index + match[ 0 ].length;
	}

	if ( last < paragraph.length ) {
		segments.push( { text: paragraph.slice( last ), italic: false } );
	}

	return segments;
}

/**
 * Set or clear a CSL item's annotation. Returns a new object.
 *
 * @param {Object}  csl   CSL-JSON item.
 * @param {unknown} value Annotation text; empty clears it.
 * @return {Object} CSL item with the annotation set, or without one.
 */
export function setAnnotation( csl, value ) {
	const { [ ANNOTATION_CSL_FIELD ]: previous, ...rest } = csl || {};
	const text = normalizeAnnotationText( annotationFromEditorText( value ) );

	return text ? { ...rest, [ ANNOTATION_CSL_FIELD ]: text } : rest;
}

/**
 * The paragraphs save() prints for an annotation, split on blank lines.
 *
 * Works on whatever is stored, cleaned or not: Windows line endings count,
 * white space around each paragraph is dropped, and a value that is not a
 * string, or holds only white space, gives no paragraphs. A single line break
 * stays inside its paragraph, where HTML shows it as a space.
 *
 * @param {Object} csl CSL-JSON item.
 * @return {string[]} Paragraphs, in order.
 */
export function getAnnotationParagraphs( csl ) {
	const annote = csl?.[ ANNOTATION_CSL_FIELD ];

	if ( typeof annote !== 'string' ) {
		return [];
	}

	return annote
		.replace( /\r\n?/gu, '\n' )
		.split( /\n[ \t]*\n/u )
		.map( ( paragraph ) => paragraph.trim() )
		.filter( Boolean );
}

/**
 * An annotation as one RIS line's value. RIS has one line per tag, so
 * paragraphs are joined with a space.
 *
 * @param {Object} csl CSL-JSON item.
 * @return {string|undefined} The `N1` value, or undefined when there is none.
 */
export function getRisAnnotation( csl ) {
	const paragraphs = getAnnotationParagraphs( csl );

	return paragraphs.length
		? paragraphs
				.map( ( p ) =>
					annotationToPlainText( p ).replace( /\s+/gu, ' ' )
				)
				.join( ' ' )
		: undefined;
}
