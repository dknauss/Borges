/**
 * Note citations: citations in core footnotes, for the notes styles.
 *
 * A note citation is the Stage 1 citation link (src/formats/citation.js)
 * inside the content of a core footnote. Core keeps footnotes in the post's
 * `footnotes` meta, a JSON string of `{ id, content }` entries, and numbers
 * them by the order of their markers (`<sup data-fn="{id}" class="fn">`) in
 * the post's blocks. Borges does not number notes: it reads core's order to
 * work out each citation's position (src/lib/note-positions.js) and writes
 * the note text that position calls for:
 *
 * - the first note citing a work gives it in full, from the style's
 *   `<citation>` layout (`POST /bibliography/v1/format` with
 *   `layout: "citation"`, fetched and cached by fetchFullNotes());
 * - later notes give the short form (src/lib/citation-short-form.js), which
 *   for OSCOLA carries the number of the first note, "Hart (n 1) 135".
 *
 * In a bibliography whose style is not a notes style, a citation in a note
 * gets that style's in-text form, as Stage 1 gives it.
 *
 * Everything here is pure except fetchFullNotes(), which calls the REST
 * route, and the cache it fills. See docs/planning/note-citations-plan.md.
 *
 * @since 1.24.0
 */

import apiFetch from '@wordpress/api-fetch';

import {
	OSCOLA_ROMAN_TITLE_TYPES,
	getShortFormKind,
	getShortFormSegments,
	getShortFormText,
	normalizeLocator,
} from './citation-short-form';
import {
	classifyCitation,
	emptyCounts,
	escapeHtmlText,
	findCitationLinks,
	isGeneratedText,
	setLocatorOnTag,
} from './citation-update';
import { getDisplaySegments } from './formatting';
import { getNotePositions } from './note-positions';
import { collectCitableBibliographies } from './citation-entries';

export const FOOTNOTE_FORMAT_NAME = 'core/footnote';
export const FOOTNOTES_BLOCK_NAME = 'core/footnotes';

/**
 * The notes styles: the styles with a full-note layout. Both are kept in the
 * full-note cache, so a note written in one still counts as generated after
 * the bibliography switches to the other.
 */
export const NOTE_STYLE_KEYS = Object.freeze( [
	'chicago-notes-bibliography',
	'oscola',
] );

const FORMAT_ENDPOINT = '/bibliography/v1/format';

// A footnote marker as core saves it; quoted values may hold ">".
const FOOTNOTE_MARKER = /<sup\b(?:[^>"']|"[^"]*"|'[^']*')*>/gi;
const DATA_FN = /\sdata-fn\s*=\s*(?:"([^"]*)"|'([^']*)')/i;

// Stands in for OSCOLA's first-note number when a short form is matched
// whatever the number is.
const NOTE_NUMBER_PLACEHOLDER = 987654321;

/**
 * @typedef {Object} Footnote
 * @property {string} id      Core's footnote ID (the marker's `data-fn`).
 * @property {string} content The note's HTML.
 */

/**
 * Whether a style cites in notes: Chicago Notes-Bibliography and OSCOLA.
 *
 * @since 1.24.0
 *
 * @param {string} styleKey Style key.
 * @return {boolean} True for a notes style.
 */
export function isNoteStyle( styleKey ) {
	return NOTE_STYLE_KEYS.includes( styleKey );
}

/**
 * The footnotes in core's `footnotes` post meta.
 *
 * @since 1.24.0
 *
 * @param {{footnotes?: unknown}|undefined} meta The post's meta object.
 * @return {Footnote[]|null} Footnotes, or null when the post type has no
 *     footnotes (the meta is not a string).
 */
export function parseFootnotes( meta ) {
	const raw = meta?.footnotes;

	if ( typeof raw !== 'string' ) {
		return null;
	}

	if ( ! raw ) {
		return [];
	}

	try {
		const parsed = JSON.parse( raw );

		return Array.isArray( parsed )
			? parsed
					.filter(
						( note ) =>
							note &&
							typeof note === 'object' &&
							typeof note.id === 'string'
					)
					.map( ( note ) => ( {
						id: note.id,
						content:
							typeof note.content === 'string'
								? note.content
								: '',
					} ) )
			: [];
	} catch {
		return [];
	}
}

/**
 * A value as HTML: a string, or a rich-text value object.
 *
 * @param {unknown} value Attribute value.
 * @return {string} HTML, or an empty string.
 */
function valueToHtml( value ) {
	if ( typeof value === 'string' ) {
		return value;
	}

	const richText = /** @type {{toHTMLString?: () => string}} */ ( value );

	if ( richText && typeof richText.toHTMLString === 'function' ) {
		return richText.toHTMLString();
	}

	return '';
}

/**
 * The footnote IDs in one HTML string, in order.
 *
 * @param {string} html HTML.
 * @return {string[]} IDs.
 */
export function getFootnoteIdsInHtml( html ) {
	const ids = [];

	if ( typeof html !== 'string' || ! html.includes( 'data-fn' ) ) {
		return ids;
	}

	FOOTNOTE_MARKER.lastIndex = 0;

	let match;

	while ( ( match = FOOTNOTE_MARKER.exec( html ) ) !== null ) {
		const attribute = match[ 0 ].match( DATA_FN );
		const id = attribute ? ( attribute[ 1 ] ?? attribute[ 2 ] ) : '';

		if ( id ) {
			ids.push( id );
		}
	}

	return ids;
}

/**
 * The footnote IDs in an attribute value: a string, a rich-text value, or
 * arrays and objects holding them (a table's cells), in order.
 *
 * @param {unknown} value Attribute value.
 * @return {string[]} IDs.
 */
function getFootnoteIdsInValue( value ) {
	const html = valueToHtml( value );

	if ( html ) {
		return getFootnoteIdsInHtml( html );
	}

	if ( Array.isArray( value ) ) {
		return value.flatMap( getFootnoteIdsInValue );
	}

	if ( value && typeof value === 'object' ) {
		return Object.values( value ).flatMap( getFootnoteIdsInValue );
	}

	return [];
}

/**
 * The footnote IDs of one block and its inner blocks, in document order.
 *
 * @param {Object} block Block.
 * @return {string[]} IDs.
 */
export function getBlockFootnoteIds( block ) {
	if ( ! block || typeof block !== 'object' ) {
		return [];
	}

	return [
		...Object.values( block.attributes || {} ).flatMap(
			getFootnoteIdsInValue
		),
		...( Array.isArray( block.innerBlocks )
			? block.innerBlocks.flatMap( getBlockFootnoteIds )
			: [] ),
	];
}

/**
 * The post's footnote IDs in the order core numbers them: by their markers,
 * in document order. Each ID counts once, at its first marker.
 *
 * @since 1.24.0
 *
 * @param {Array} blocks Block tree.
 * @return {string[]} IDs, note 1 first.
 */
export function getFootnoteOrder( blocks ) {
	const ids = ( Array.isArray( blocks ) ? blocks : [] ).flatMap(
		getBlockFootnoteIds
	);

	return [ ...new Set( ids ) ];
}

/**
 * Where a new marker lands in note order: after every marker in the blocks
 * before the given block, and after the markers before the caret in its
 * rich-text value.
 *
 * @since 1.24.0
 *
 * @param {Array}  blocks        Block tree.
 * @param {string} clientId      The block being edited.
 * @param {number} markersBefore Markers before the caret in the value.
 * @return {number} 0-based index of the new note.
 */
export function getNewNoteIndex( blocks, clientId, markersBefore = 0 ) {
	let count = 0;
	let found = false;
	const walk = ( list ) => {
		for ( const block of Array.isArray( list ) ? list : [] ) {
			if ( found || ! block ) {
				return;
			}

			if ( block.clientId === clientId ) {
				found = true;
				return;
			}

			count += Object.values( block.attributes || {} ).flatMap(
				getFootnoteIdsInValue
			).length;
			walk( block.innerBlocks );
		}
	};

	walk( blocks );

	return count + Math.max( 0, markersBefore );
}

/**
 * The citations in each note, in core's order, for getNotePositions().
 *
 * @since 1.24.0
 *
 * @param {string[]}   order     Footnote IDs in order.
 * @param {Footnote[]} footnotes Footnotes from the meta.
 * @return {Array<{id: string, citations: Array<{ref: string, locator: string}>}>}
 *     Notes, note 1 first.
 */
export function getNotesForPositions( order, footnotes ) {
	const byId = new Map(
		( footnotes || [] ).map( ( note ) => [ note.id, note ] )
	);

	return ( order || [] ).map( ( id ) => ( {
		id,
		citations: findCitationLinks( byId.get( id )?.content || '' ).map(
			( link ) => ( {
				ref: link.ref,
				locator: normalizeLocator( link.locator ?? '' ),
			} )
		),
	} ) );
}

/**
 * A key for one full note in the cache.
 *
 * @param {string} styleKey Style key.
 * @param {Object} csl      CSL-JSON item.
 * @param {string} locator  Pinpoint.
 * @return {string} Key.
 */
function getFullNoteKey( styleKey, csl, locator ) {
	return JSON.stringify( [ styleKey, locator, csl ] );
}

const FULL_NOTE_CACHE = new Map();
const MAX_FULL_NOTE_CACHE_ENTRIES = 500;

/**
 * A full note from the cache.
 *
 * @since 1.24.0
 *
 * @param {string} styleKey Notes style key.
 * @param {Object} csl      CSL-JSON item.
 * @param {string} locator  Pinpoint, as stored in `data-locator`.
 * @return {string|undefined} Plain text, or undefined when not fetched.
 */
export function getCachedFullNote( styleKey, csl, locator = '' ) {
	return FULL_NOTE_CACHE.get(
		getFullNoteKey( styleKey, csl, normalizeLocator( locator ) )
	);
}

/**
 * Put full notes in the cache (fetchFullNotes() does this; tests call it
 * directly).
 *
 * @since 1.24.0
 *
 * @param {string}                                              styleKey Style key.
 * @param {Array<{csl: Object, locator: string, text: string}>} notes    Notes.
 */
export function cacheFullNotes( styleKey, notes ) {
	for ( const { csl, locator, text } of notes ) {
		const key = getFullNoteKey(
			styleKey,
			csl,
			normalizeLocator( locator )
		);

		FULL_NOTE_CACHE.delete( key );
		FULL_NOTE_CACHE.set( key, text );
	}

	while ( FULL_NOTE_CACHE.size > MAX_FULL_NOTE_CACHE_ENTRIES ) {
		FULL_NOTE_CACHE.delete( FULL_NOTE_CACHE.keys().next().value );
	}
}

/**
 * Empty the full-note cache.
 *
 * @since 1.24.0
 */
export function clearFullNoteCache() {
	FULL_NOTE_CACHE.clear();
}

/**
 * The pinpoint as the full-note layout receives it: OSCOLA's without "p.".
 *
 * @param {string} styleKey Style key.
 * @param {string} locator  Pinpoint as stored.
 * @return {string} Pinpoint to send.
 */
function getRequestLocator( styleKey, locator ) {
	const clean = normalizeLocator( locator );

	return getShortFormKind( styleKey ) === 'oscola'
		? clean.replace( /^pp?\.\s*(?=\S)/i, '' )
		: clean;
}

/**
 * @typedef {(options: Object) => Promise<{entries?: Array<{text?: string}>}>} FormatFetcher
 */

/**
 * @typedef {Object} WantedNote
 * @property {string} styleKey Notes style key.
 * @property {Object} csl      CSL-JSON item.
 * @property {string} locator  Pinpoint, as stored in `data-locator`.
 */

/**
 * Fetch the full notes the cache lacks, in one request per style.
 *
 * @since 1.24.0
 *
 * @param {WantedNote[]}  wanted    Notes wanted.
 * @param {FormatFetcher} [fetcher] apiFetch, replaceable in tests.
 * @return {Promise<void>} Resolves once the cache holds them; rejects when a
 *     request fails.
 */
export async function fetchFullNotes( wanted, fetcher = apiFetch ) {
	const byStyle = new Map();

	for ( const note of wanted ) {
		const locator = normalizeLocator( note.locator );

		if (
			! isNoteStyle( note.styleKey ) ||
			getCachedFullNote( note.styleKey, note.csl, locator ) !== undefined
		) {
			continue;
		}

		const list = byStyle.get( note.styleKey ) || new Map();

		list.set( getFullNoteKey( note.styleKey, note.csl, locator ), {
			csl: note.csl,
			locator,
		} );
		byStyle.set( note.styleKey, list );
	}

	for ( const [ styleKey, list ] of byStyle ) {
		const notes = [ ...list.values() ];

		// The route takes up to 200 items at a time.
		for ( let start = 0; start < notes.length; start += 200 ) {
			const chunk = notes.slice( start, start + 200 );
			const data = await fetcher( {
				path: FORMAT_ENDPOINT,
				method: 'POST',
				data: {
					style: styleKey,
					layout: 'citation',
					cslItems: chunk.map( ( note ) => note.csl ),
					locators: chunk.map( ( note ) =>
						getRequestLocator( styleKey, note.locator )
					),
				},
			} );

			if (
				! Array.isArray( data?.entries ) ||
				data.entries.length !== chunk.length
			) {
				throw new Error( 'The full notes could not be formatted.' );
			}

			cacheFullNotes(
				styleKey,
				chunk.map( ( note, index ) => ( {
					...note,
					text: String( data.entries[ index ]?.text || '' ),
				} ) )
			);
		}
	}
}

/**
 * A full note as text segments, titles in italics, matched the way save()
 * matches them in the bibliography. Acts, statutory instruments, bills, and
 * treaties stay roman, as both notes styles print them.
 *
 * @since 1.24.0
 *
 * @param {Object} csl  CSL-JSON item.
 * @param {string} text The full note, as plain text.
 * @return {Array<{text: string, italic: boolean}>} Segments.
 */
export function getFullNoteSegments( csl, text ) {
	return getDisplaySegments(
		{ csl, formattedText: text },
		{
			quoteAwareItalics: true,
			urlAwareItalics: true,
			quoteFoldedItalics: true,
			shortContainerItalics: true,
			caseFoldedItalics: true,
			reviewedTitleItalics: true,
			romanTitles: OSCOLA_ROMAN_TITLE_TYPES.has( csl?.type ),
		}
	);
}

/**
 * @typedef {Object} NoteForm
 * @property {'first'|'subsequent'|'ibid'} position  Where the citation stands.
 * @property {number}                      firstNote Number of the first note
 *                                                   citing the work.
 * @property {number}                      [note]    This note's number. A
 *                                                   repeat citation in the
 *                                                   note that first cites the
 *                                                   work gets no "(n X)".
 */

/**
 * The segments a citation in a note takes: the full note for a first
 * citation in a notes style, else the short form (with OSCOLA's "(n X)").
 *
 * @since 1.24.0
 *
 * @param {Object}   entry   Citable entry (`csl`, `styleKey`, `number`).
 * @param {string}   locator Pinpoint.
 * @param {NoteForm} form    Position.
 * @return {Array<{text: string, italic: boolean}>|null} Segments, or null
 *     when the full note is not in the cache yet.
 */
export function getNoteCitationSegments( entry, locator, form ) {
	if ( isNoteStyle( entry.styleKey ) && form.position === 'first' ) {
		const text = getCachedFullNote( entry.styleKey, entry.csl, locator );

		return text === undefined || text === ''
			? null
			: getFullNoteSegments( entry.csl, text );
	}

	return getShortFormSegments( entry.csl, entry.styleKey, {
		locator,
		number: entry.number,
		firstNote:
			isNoteStyle( entry.styleKey ) &&
			form.position !== 'first' &&
			form.firstNote !== form.note
				? form.firstNote
				: 0,
	} );
}

/**
 * Segments as HTML: escaped text, italics as `<em>`.
 *
 * @param {Array<{text: string, italic: boolean}>} segments Segments.
 * @return {string} HTML.
 */
export function segmentsToHtml( segments ) {
	return segments
		.map( ( segment ) =>
			segment.italic
				? `<em>${ escapeHtmlText( segment.text ) }</em>`
				: escapeHtmlText( segment.text )
		)
		.join( '' );
}

/**
 * Text with whitespace collapsed and trimmed.
 *
 * @param {string} text Text.
 * @return {string} Normalized text.
 */
function normalizeText( text ) {
	return String( text ?? '' )
		.replace( /\s+/g, ' ' )
		.trim();
}

/**
 * Whether a note citation's text is one Borges writes: any short form
 * (OSCOLA's with any note number too), or a full note in either notes style.
 *
 * @since 1.24.0
 *
 * @param {string} text     Normalized text.
 * @param {Object} csl      CSL-JSON item.
 * @param {string} locator  Pinpoint.
 * @param {string} styleKey The bibliography's style key.
 * @return {boolean} True when generated.
 */
export function isGeneratedNoteText( text, csl, locator, styleKey ) {
	if ( isGeneratedText( text, csl, locator, styleKey ) ) {
		return true;
	}

	const sample = normalizeText(
		getShortFormText( csl, 'oscola', {
			locator,
			firstNote: NOTE_NUMBER_PLACEHOLDER,
		} )
	);
	const [ before, after ] = sample.split(
		`(n ${ NOTE_NUMBER_PLACEHOLDER })`
	);

	if (
		after !== undefined &&
		text.startsWith( `${ before }(n ` ) &&
		text.endsWith( after ) &&
		/^\d+\)$/.test(
			text.slice( before.length + 3, text.length - after.length )
		)
	) {
		return true;
	}

	return NOTE_STYLE_KEYS.some( ( noteStyle ) => {
		const full = getCachedFullNote( noteStyle, csl, locator );

		return (
			full !== undefined && full !== '' && normalizeText( full ) === text
		);
	} );
}

/**
 * HTML in a canonical form, to tell a real change from escaping.
 *
 * @param {string} html HTML.
 * @return {string} Canonical HTML.
 */
function canonicalHtml( html ) {
	return new window.DOMParser().parseFromString(
		`<!DOCTYPE html><body>${ html }</body>`,
		'text/html'
	).body.innerHTML;
}

/**
 * @typedef {Object} NoteCitationPlan
 * @property {Footnote[]|null}                                         footnotes The new
 *                                                                               footnotes, or null when none change.
 * @property {import('./citation-update').CitationUpdateCounts}        counts    Counts for
 *                                                                               note citations of this bibliography.
 * @property {Array<{styleKey: string, csl: Object, locator: string}>} missing
 *                                                                               Full notes the cache lacks; fetch them with fetchFullNotes() and plan
 *                                                                               again.
 */

/**
 * Plan the updates to one bibliography's citations in footnotes.
 *
 * Every note citation of this bibliography's entries gets the form its
 * position calls for (see the module comment), unless it was reworded and
 * `includeReworded` is off. Generated citations are recognized by
 * isGeneratedNoteText(); a citation with no `data-locator` gets its locator
 * from classifyCitation(), as in-text citations do. Notes and the text
 * around their citations are kept byte for byte.
 *
 * @since 1.24.0
 *
 * @param {Object}  args                   Arguments.
 * @param {Array}   args.blocks            Block tree.
 * @param {Array}   args.footnotes         Footnotes from the meta (or null).
 * @param {string}  args.clientId          The bibliography block.
 * @param {boolean} [args.includeReworded] Replace reworded citations too.
 * @param {Array}   [args.bibliographies]  collectCitableBibliographies(),
 *                                         when already worked out.
 * @return {NoteCitationPlan} Plan.
 */
export function planNoteCitationUpdates( {
	blocks,
	footnotes,
	clientId,
	includeReworded = false,
	bibliographies = collectCitableBibliographies( blocks ),
} ) {
	const counts = emptyCounts();
	const missing = [];
	const bibliography = ( bibliographies || [] ).find(
		( candidate ) => candidate.clientId === clientId
	);

	if (
		! Array.isArray( footnotes ) ||
		! footnotes.length ||
		! bibliography
	) {
		return { footnotes: null, counts, missing };
	}

	const knownIds = new Set(
		bibliographies.flatMap( ( candidate ) =>
			candidate.entries.map( ( entry ) => entry.id )
		)
	);
	const entries = new Map(
		bibliography.entries.map( ( entry ) => [ entry.id, entry ] )
	);
	const order = getFootnoteOrder( blocks );
	const positions = new Map(
		getNotePositions( getNotesForPositions( order, footnotes ) ).map(
			( position ) => [
				`${ position.noteId }\u0000${ position.index }`,
				position,
			]
		)
	);
	const numbers = new Map( order.map( ( id, index ) => [ id, index + 1 ] ) );
	let changed = false;

	const next = footnotes.map( ( note ) => {
		const links = findCitationLinks( note.content );

		if ( ! links.length ) {
			return note;
		}

		let output = '';
		let cursor = 0;

		links.forEach( ( link, index ) => {
			const entry = entries.get( link.ref );

			if ( ! entry ) {
				if ( ! knownIds.has( link.ref ) ) {
					counts.missing += 1;
				}

				return;
			}

			counts.total += 1;

			// A note that has no marker in the post is not shown; leave it.
			if ( ! numbers.has( note.id ) ) {
				counts.unchanged += 1;
				return;
			}

			const classified = classifyCitation(
				link,
				entry.csl,
				entry.styleKey
			);
			const locator =
				link.locator !== null
					? normalizeLocator( link.locator )
					: classified.locator;
			const generated = isGeneratedNoteText(
				link.text,
				entry.csl,
				locator,
				entry.styleKey
			);

			for ( const noteStyle of NOTE_STYLE_KEYS ) {
				if (
					getCachedFullNote( noteStyle, entry.csl, locator ) ===
					undefined
				) {
					missing.push( {
						styleKey: noteStyle,
						csl: entry.csl,
						locator,
					} );
				}
			}

			if ( ! generated ) {
				counts.reworded += 1;

				if ( ! includeReworded ) {
					return;
				}
			}

			const position = positions.get(
				`${ note.id }\u0000${ index }`
			) || {
				position: 'first',
				firstNote: numbers.get( note.id ),
				note: numbers.get( note.id ),
			};
			const segments = getNoteCitationSegments(
				entry,
				locator,
				position
			);

			if ( ! segments ) {
				counts.unchanged += 1;
				return;
			}

			const openTag = setLocatorOnTag( link.openTag, locator );
			const innerHtml = segmentsToHtml( segments );
			const sameText =
				canonicalHtml( innerHtml ) === canonicalHtml( link.innerHtml );

			if ( sameText && openTag === link.openTag ) {
				counts.unchanged += 1;
				return;
			}

			if ( generated && ! sameText ) {
				counts.stale += 1;
			}

			counts.updated += 1;
			output +=
				note.content.slice( cursor, link.start ) +
				openTag +
				innerHtml +
				'</a>';
			cursor = link.end;
		} );

		if ( ! cursor ) {
			return note;
		}

		changed = true;

		return { ...note, content: output + note.content.slice( cursor ) };
	} );

	return { footnotes: changed ? next : null, counts, missing };
}

/**
 * The HTML of a new note that holds one citation: the citation link, then a
 * full stop, as both Chicago and OSCOLA end a note.
 *
 * @since 1.24.0
 *
 * @param {Object} entry    Citable entry.
 * @param {string} locator  Pinpoint.
 * @param {Array}  segments The citation's segments.
 * @return {string} HTML.
 */
export function getNewNoteHtml( entry, locator, segments ) {
	const clean = normalizeLocator( locator );
	const href = `#ref-${ entry.id }`;
	const attributes = [
		'class="bibliography-builder-citation h-cite"',
		`href="${ escapeAttribute( href ) }"`,
		`data-bibliography-ref="${ escapeAttribute( entry.id ) }"`,
		clean ? `data-locator="${ escapeAttribute( clean ) }"` : '',
	]
		.filter( Boolean )
		.join( ' ' );
	const html = segmentsToHtml( segments );

	return `<a ${ attributes }>${ html }</a>${
		/[.?!]$/.test( segments.map( ( s ) => s.text ).join( '' ) ) ? '' : '.'
	}`;
}

/**
 * Escape text for a double-quoted attribute value.
 *
 * @param {string} text Plain text.
 * @return {string} Escaped text.
 */
function escapeAttribute( text ) {
	return escapeHtmlText( text ).replace( /"/g, '&quot;' );
}
