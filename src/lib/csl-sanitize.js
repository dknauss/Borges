import { NOCASE_FIELDS, stripKeepingNocase } from './nocase';

export const KNOWN_CSL_TYPES = new Set( [
	'article',
	'article-journal',
	'article-magazine',
	'article-newspaper',
	'bill',
	'book',
	'broadcast',
	'chapter',
	'classic',
	'collection',
	'dataset',
	'document',
	'entry',
	'entry-dictionary',
	'entry-encyclopedia',
	'event',
	'figure',
	'graphic',
	'hearing',
	'interview',
	'legal_case',
	'legislation',
	'magazine',
	'manuscript',
	'map',
	'motion_picture',
	'musical_score',
	'performance',
	'pamphlet',
	'paper-conference',
	'patent',
	'periodical',
	'post',
	'post-weblog',
	'personal_communication',
	'regulation',
	'report',
	'review',
	'review-book',
	'software',
	'song',
	'speech',
	'standard',
	'thesis',
	'treaty',
	'webpage',
] );
const STRING_FIELDS = new Set( [
	'title',
	'container-title',
	'publisher',
	'page',
	'number',
	'volume',
	'issue',
	'DOI',
	'URL',
	'language',
	'edition',
	'medium',
	'genre',
	'publisher-place',
	'event-place',
	'reviewed-title',
] );
const STRING_OR_STRING_ARRAY_FIELDS = new Set( [ 'ISBN', 'ISSN' ] );
const NAME_LIST_FIELDS = new Set( [ 'author', 'editor', 'reviewed-author' ] );

function isPlainObject( value ) {
	if ( ! value || typeof value !== 'object' || Array.isArray( value ) ) {
		return false;
	}

	const prototype = Object.getPrototypeOf( value );
	return prototype === Object.prototype || prototype === null;
}

function sanitizeScalar( value ) {
	if (
		typeof value === 'string' ||
		typeof value === 'number' ||
		typeof value === 'boolean'
	) {
		return value;
	}

	return undefined;
}

function sanitizeCslValue( value, depth = 0 ) {
	if ( depth > 10 ) {
		return undefined;
	}

	if ( Array.isArray( value ) ) {
		return value
			.map( ( item ) => sanitizeCslValue( item, depth + 1 ) )
			.filter( ( item ) => item !== undefined );
	}

	if ( isPlainObject( value ) ) {
		return Object.entries( value ).reduce(
			( accumulator, [ key, nestedValue ] ) => {
				if (
					[ '__proto__', 'constructor', 'prototype' ].includes( key )
				) {
					return accumulator;
				}

				const sanitizedValue = sanitizeCslValue(
					nestedValue,
					depth + 1
				);

				if ( sanitizedValue !== undefined ) {
					accumulator[ key ] = sanitizedValue;
				}

				return accumulator;
			},
			{}
		);
	}

	return sanitizeScalar( value );
}

function sanitizeAuthor( author ) {
	if ( ! isPlainObject( author ) ) {
		throw new Error( 'Invalid CSL author entry.' );
	}

	const sanitizedAuthor = sanitizeCslValue( author );

	for ( const key of [ 'family', 'given', 'literal', 'ORCID' ] ) {
		if (
			Object.prototype.hasOwnProperty.call( sanitizedAuthor, key ) &&
			typeof sanitizedAuthor[ key ] !== 'string'
		) {
			throw new Error( `Invalid CSL author field: ${ key }.` );
		}
	}

	return sanitizedAuthor;
}

function sanitizeNameList( names, field ) {
	if ( ! Array.isArray( names ) ) {
		throw new Error( `Invalid CSL ${ field } list.` );
	}

	return names.map( sanitizeAuthor );
}

/**
 * Normalize one CSL date part to an integer.
 *
 * CSL-JSON writes a BC year as a negative number (-334 for 334 BC), and some
 * exporters, Better CSL JSON among them, write every year as a string, so
 * "-334" arrives too. A signed digit string becomes that integer; "-0" becomes
 * 0 rather than -0, which would print as "0" but compare oddly.
 *
 * @param {unknown} part Date part.
 * @return {number|undefined} The integer, or undefined to drop the part.
 */
function normalizeDatePart( part ) {
	if ( typeof part === 'number' && Number.isInteger( part ) ) {
		return part;
	}

	if ( typeof part === 'string' && /^-?\d+$/.test( part ) ) {
		return Number( part ) || 0;
	}

	return undefined;
}

function sanitizeIssued( issued ) {
	if ( ! isPlainObject( issued ) ) {
		throw new Error( 'Invalid CSL issued value.' );
	}

	const sanitizedIssued = sanitizeCslValue( issued );
	let hasValidDate = false;

	if (
		Object.prototype.hasOwnProperty.call( sanitizedIssued, 'date-parts' )
	) {
		if (
			! Array.isArray( sanitizedIssued[ 'date-parts' ] ) ||
			! sanitizedIssued[ 'date-parts' ].length
		) {
			throw new Error( 'Invalid CSL issued date-parts.' );
		}

		const dateParts = sanitizedIssued[ 'date-parts' ]
			.map( ( datePart ) => {
				if ( ! Array.isArray( datePart ) ) {
					return null;
				}

				const normalizedDatePart = datePart
					.map( normalizeDatePart )
					.filter( ( part ) => part !== undefined );

				return normalizedDatePart.length ? normalizedDatePart : null;
			} )
			.filter( Boolean );

		if ( ! dateParts.length ) {
			throw new Error( 'Invalid CSL issued date-parts.' );
		}

		sanitizedIssued[ 'date-parts' ] = dateParts;
		hasValidDate = true;
	}

	for ( const field of [ 'literal', 'raw' ] ) {
		if (
			! Object.prototype.hasOwnProperty.call( sanitizedIssued, field )
		) {
			continue;
		}

		if ( typeof sanitizedIssued[ field ] !== 'string' ) {
			throw new Error( 'Invalid CSL issued value.' );
		}

		sanitizedIssued[ field ] = stripHtmlTags( sanitizedIssued[ field ] );
		hasValidDate = true;
	}

	if ( ! hasValidDate ) {
		throw new Error( 'Invalid CSL issued date-parts.' );
	}

	return sanitizedIssued;
}

export function stripHtmlTags( text ) {
	let result = text;
	let previous;
	do {
		previous = result;
		result = result.replace( /<[^>]*>/gu, '' );
	} while ( result !== previous );
	return result;
}

function sanitizeStringField( value, field ) {
	if ( typeof value === 'number' && field !== 'title' ) {
		return String( value );
	}

	if ( typeof value !== 'string' ) {
		throw new Error( `Invalid CSL ${ field }.` );
	}

	// A title may keep the nocase spans that protect words from case changes.
	return NOCASE_FIELDS.includes( field )
		? stripKeepingNocase( value, stripHtmlTags )
		: stripHtmlTags( value );
}

function sanitizeStringOrStringArrayField( value, field ) {
	if ( typeof value === 'string' ) {
		return stripHtmlTags( value );
	}

	if (
		Array.isArray( value ) &&
		value.every( ( item ) => typeof item === 'string' )
	) {
		return value.map( stripHtmlTags );
	}

	throw new Error( `Invalid CSL ${ field }.` );
}

/**
 * Validate and sanitize a CSL-JSON object for safe storage and rendering.
 *
 * @param {Object} csl CSL-JSON object.
 * @return {Object} Sanitized CSL-JSON object.
 * @throws {Error} If the CSL object is invalid.
 *
 * @since 0.1.0
 */
export function validateAndSanitizeCsl( csl ) {
	if ( ! isPlainObject( csl ) ) {
		throw new Error( 'Invalid CSL object.' );
	}

	const sanitizedCsl = sanitizeCslValue( csl );

	if ( ! KNOWN_CSL_TYPES.has( sanitizedCsl.type ) ) {
		throw new Error( 'Invalid CSL type.' );
	}

	for ( const field of NAME_LIST_FIELDS ) {
		if ( Object.prototype.hasOwnProperty.call( sanitizedCsl, field ) ) {
			sanitizedCsl[ field ] = sanitizeNameList(
				sanitizedCsl[ field ],
				field
			);
		}
	}

	if ( Object.prototype.hasOwnProperty.call( sanitizedCsl, 'issued' ) ) {
		sanitizedCsl.issued = sanitizeIssued( sanitizedCsl.issued );
	}

	if ( Object.prototype.hasOwnProperty.call( sanitizedCsl, 'accessed' ) ) {
		sanitizedCsl.accessed = sanitizeIssued( sanitizedCsl.accessed );
	}

	for ( const field of STRING_FIELDS ) {
		if ( Object.prototype.hasOwnProperty.call( sanitizedCsl, field ) ) {
			sanitizedCsl[ field ] = sanitizeStringField(
				sanitizedCsl[ field ],
				field
			);
		}
	}

	for ( const field of STRING_OR_STRING_ARRAY_FIELDS ) {
		if ( Object.prototype.hasOwnProperty.call( sanitizedCsl, field ) ) {
			sanitizedCsl[ field ] = sanitizeStringOrStringArrayField(
				sanitizedCsl[ field ],
				field
			);
		}
	}

	return sanitizeAnnote( sanitizeShortContainerTitle( sanitizedCsl ) );
}

/**
 * Italic runs an annotation keeps: `<i>…</i>` (or `<em>…</em>`, stored as
 * `<i>`) around plain text on one line, the CSL-JSON rich-text form
 * citeproc-js reads. Used for titles, which a bibliography sets in italics.
 */
const ANNOTATION_ITALIC_INPUT = /<(i|em)>([^<>\n]*)<\/\1>/gu;

/**
 * Private-use characters that stand for an italic run's start and end while
 * other markup is stripped.
 */
const ANNOTATION_ITALIC_START = '\uE004';
const ANNOTATION_ITALIC_END = '\uE005';
const ANNOTATION_ITALIC_MARKERS = /[\uE004\uE005]/gu;
const ANNOTATION_ITALIC_MARKED = /\uE004([^\uE004\uE005]*)\uE005/gu;

/**
 * Clean annotation text for storage: plain text but for `<i>…</i>` around
 * titles, Unix line endings, no leading or trailing white space, and
 * paragraphs separated by exactly one blank line. Re-exported by
 * src/lib/annotation.js.
 *
 * Mirrored by bibliography_builder_sanitize_csl_annote() in
 * includes/csl-sanitize.php.
 *
 * @param {unknown} value Text typed or imported.
 * @return {string} Clean text; empty when there is no annotation.
 */
export function normalizeAnnotationText( value ) {
	if ( typeof value !== 'string' ) {
		return '';
	}

	const marked = value
		.replace( /\r\n?/gu, '\n' )
		.replace( ANNOTATION_ITALIC_MARKERS, '' )
		.replace(
			ANNOTATION_ITALIC_INPUT,
			( match, tag, inner ) =>
				`${ ANNOTATION_ITALIC_START }${ inner }${ ANNOTATION_ITALIC_END }`
		);

	return stripHtmlTags( marked )
		.trim()
		.replace( /\n[ \t]*\n\s*/gu, '\n\n' )
		.replace( ANNOTATION_ITALIC_MARKED, ( match, inner ) =>
			inner.trim() === '' ? inner : `<i>${ inner }</i>`
		)
		.replace( ANNOTATION_ITALIC_MARKERS, '' );
}

/**
 * Keep an annotation (CSL `annote`) as clean plain text, or drop it. A value
 * that is not a string, or that holds nothing but white space or markup, is
 * dropped rather than refused, since an annotation is never needed.
 *
 * Mirrored by bibliography_builder_sanitize_csl_annote() in
 * includes/csl-sanitize.php.
 *
 * @param {Object} csl Sanitized CSL-JSON object.
 * @return {Object} The object, with a clean string `annote` or none.
 */
function sanitizeAnnote( csl ) {
	if ( ! Object.prototype.hasOwnProperty.call( csl, 'annote' ) ) {
		return csl;
	}

	const { annote, ...rest } = csl;
	const text = normalizeAnnotationText( annote );

	return text ? { ...rest, annote: text } : rest;
}

/**
 * Keep a journal abbreviation as one plain string in `container-title-short`,
 * which IEEE and Vancouver print. Zotero's CSL-JSON calls it
 * `journalAbbreviation`, and a list (as CrossRef's API gives it) keeps its
 * first entry. Anything else is dropped rather than refused, since the
 * abbreviation is never needed.
 *
 * Mirrored by bibliography_builder_sanitize_short_container_title() in
 * includes/csl-sanitize.php.
 *
 * @param {Object} csl Sanitized CSL-JSON object.
 * @return {Object} The object, with a string `container-title-short` or none.
 */
function sanitizeShortContainerTitle( csl ) {
	const { journalAbbreviation, ...rest } = csl;
	let short = Object.prototype.hasOwnProperty.call(
		rest,
		'container-title-short'
	)
		? rest[ 'container-title-short' ]
		: journalAbbreviation;

	if ( Array.isArray( short ) ) {
		short = short[ 0 ];
	}

	delete rest[ 'container-title-short' ];

	if ( typeof short === 'string' && stripHtmlTags( short ).trim() !== '' ) {
		rest[ 'container-title-short' ] = stripHtmlTags( short ).trim();
	}

	return rest;
}
