/**
 * Case protection: the CSL-JSON `<span class="nocase">…</span>` that keeps a
 * word or phrase as entered when a style changes a title's case (Zotero's
 * form, and the one citeproc-js reads). BibTeX braces around a word or
 * phrase (`{Madonna}`) are imported as it.
 *
 * Borges stores it only in the fields sentence case touches, so every place
 * that reads those fields as text strips it with stripNocase() or
 * withoutNocase(), and only CSL-JSON output keeps it.
 *
 * Mirrored by the nocase helpers in includes/csl-sanitize.php.
 */

/**
 * The CSL fields that may carry a nocase span.
 *
 * @type {string[]}
 */
export const NOCASE_FIELDS = [ 'title', 'container-title', 'reviewed-title' ];

/**
 * A nocase span with plain text inside: the only markup kept in storage.
 */
const NOCASE_SPAN = /<span class="nocase">([^<>]*)<\/span>/gu;

/**
 * Private-use characters that stand for a nocase span's start and end while
 * other markup is stripped, or while citation-js parses BibTeX.
 */
export const NOCASE_START = '';
export const NOCASE_END = '';

const NOCASE_MARKERS = /[]/gu;
const NOCASE_MARKED = /([^]*)/gu;

/**
 * Text without its nocase spans, their contents kept.
 *
 * @template T
 * @param {T} text Field value.
 * @return {T} The value, with nocase spans removed when it is a string.
 */
export function stripNocase( text ) {
	return typeof text === 'string' && text.includes( '<span' )
		? /** @type {T} */ ( text.replace( NOCASE_SPAN, '$1' ) )
		: text;
}

/**
 * A CSL item whose title fields read as plain text: the same object when it
 * has no nocase span, else a copy without them.
 *
 * @param {Object} csl CSL-JSON item.
 * @return {Object} The item, with no nocase spans.
 */
export function withoutNocase( csl ) {
	if (
		! csl ||
		typeof csl !== 'object' ||
		! NOCASE_FIELDS.some(
			( field ) => stripNocase( csl[ field ] ) !== csl[ field ]
		)
	) {
		return csl;
	}

	const plain = { ...csl };

	NOCASE_FIELDS.forEach( ( field ) => {
		if ( field in plain ) {
			plain[ field ] = stripNocase( plain[ field ] );
		}
	} );

	return plain;
}

/**
 * Turn marked ranges (NOCASE_START…NOCASE_END) into nocase spans, and drop
 * stray markers.
 *
 * @param {string} text Text with markers.
 * @return {string} Text with nocase spans.
 */
export function markersToNocase( text ) {
	return text
		.replace( NOCASE_MARKED, ( match, inner ) =>
			inner === '' ? '' : `<span class="nocase">${ inner }</span>`
		)
		.replace( NOCASE_MARKERS, '' );
}

/**
 * Strip markup from a title field but keep its nocase spans.
 *
 * @param {string}                   text  Field value.
 * @param {(text: string) => string} strip The field's markup stripper.
 * @return {string} Plain text with nocase spans.
 */
export function stripKeepingNocase( text, strip ) {
	const marked = text
		.replace( NOCASE_MARKERS, '' )
		.replace( NOCASE_SPAN, `${ NOCASE_START }$1${ NOCASE_END }` );

	return markersToNocase( strip( marked ) );
}
