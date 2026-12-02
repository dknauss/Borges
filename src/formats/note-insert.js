/**
 * Cite in a footnote: the editor side of note citations.
 *
 * "Cite" (./citation.js) can put a citation in a core footnote instead of the
 * text, for the notes styles (Chicago Notes-Bibliography and OSCOLA):
 *
 * - From the text, it adds a core footnote marker at the caret and a note
 *   holding the citation, as core's own Footnote button would, with the note
 *   already filled in.
 * - From inside a note (the Footnotes block), it inserts the citation in the
 *   note form instead of the in-text short form.
 *
 * Either way the citation takes the form its note's position calls for: the
 * full note for a work's first citation, the short form after that
 * (src/lib/note-citations.js). Notes are core's: the marker is the
 * `core/footnote` rich-text object, and the notes live in the post's
 * `footnotes` meta, which core keeps in marker order.
 *
 * @since 1.24.0
 */

import { insertObject } from '@wordpress/rich-text';
import { createBlock } from '@wordpress/blocks';

import { createCitationId } from '../lib/citation-id';
import { getShortFormSegments } from '../lib/citation-short-form';
import { getNotePositions } from '../lib/note-positions';
import {
	FOOTNOTE_FORMAT_NAME,
	FOOTNOTES_BLOCK_NAME,
	fetchFullNotes,
	getFootnoteOrder,
	getNewNoteHtml,
	getNewNoteIndex,
	getNoteCitationSegments,
	getNotesForPositions,
	isNoteStyle,
	parseFootnotes,
} from '../lib/note-citations';

// Store names as strings: neither core-data nor the editor package is a
// dependency of this plugin, and both are always loaded in the post editor.
const CORE_STORE = 'core';
const EDITOR_STORE = 'core/editor';
const BLOCKS_STORE = 'core/blocks';
const BLOCK_EDITOR_STORE = 'core/block-editor';

const POST_CONTENT_BLOCK_NAME = 'core/post-content';
const SYNCED_PATTERN_BLOCK_NAME = 'core/block';
const CITATION_FORMAT_NAME = 'bibliography-builder/citation';

/** @typedef {(storeName: string) => Object} RegistrySelect */
/** @typedef {typeof fetchFullNotes} FullNoteFetcher */
/** @typedef {(value: Object) => void} RichTextOnChange */

/**
 * @typedef {Object} FootnoteContext
 * @property {boolean} supported Whether footnotes can be added here.
 * @property {string}  postType  The post's type.
 * @property {number}  postId    The post's ID.
 * @property {string}  noteId    The note the caret is in, or '' in the text.
 */

/**
 * Whether the post being edited takes footnotes, as core's Footnote button
 * decides it, and which note the caret is in.
 *
 * @since 1.24.0
 *
 * @param {RegistrySelect} select Registry select().
 * @return {FootnoteContext} Context.
 */
export function getFootnoteContext( select ) {
	const blockEditor = select( BLOCK_EDITOR_STORE );
	const editor = select( EDITOR_STORE );
	const unsupported = { supported: false, postType: '', postId: 0 };
	const selectedClientId = blockEditor.getSelectedBlockClientId();
	const noteId =
		selectedClientId &&
		blockEditor.getBlockName( selectedClientId ) === FOOTNOTES_BLOCK_NAME
			? String( blockEditor.getSelectionStart()?.attributeKey || '' )
			: '';

	if (
		! editor ||
		! select( BLOCKS_STORE ).getBlockType( FOOTNOTES_BLOCK_NAME )
	) {
		return { ...unsupported, noteId };
	}

	const allowed = blockEditor.getSettings().allowedBlockTypes;

	if (
		allowed === false ||
		( Array.isArray( allowed ) &&
			! allowed.includes( FOOTNOTES_BLOCK_NAME ) )
	) {
		return { ...unsupported, noteId };
	}

	const postType = editor.getCurrentPostType();
	const postId = editor.getCurrentPostId();
	const record = select( CORE_STORE ).getEditedEntityRecord(
		'postType',
		postType,
		postId
	);

	if ( typeof record?.meta?.footnotes !== 'string' ) {
		return { ...unsupported, noteId };
	}

	// Core adds no footnotes inside a synced pattern.
	const inPattern =
		selectedClientId &&
		blockEditor.getBlockParentsByBlockName(
			selectedClientId,
			SYNCED_PATTERN_BLOCK_NAME
		)?.length > 0;

	return { supported: ! inPattern, postType, postId, noteId };
}

/**
 * The post's footnotes from the edited record.
 *
 * @param {RegistrySelect}  select  Registry select().
 * @param {FootnoteContext} context Footnote context.
 * @return {{meta: Object, footnotes: Array}} The meta and its notes.
 */
function readFootnotes( select, context ) {
	const meta =
		select( CORE_STORE ).getEditedEntityRecord(
			'postType',
			context.postType,
			context.postId
		)?.meta || {};

	return { meta, footnotes: parseFootnotes( meta ) || [] };
}

/**
 * How many footnote markers come before an index in a rich-text value.
 *
 * @param {Object} value Rich-text value.
 * @param {number} end   Index.
 * @return {number} Markers.
 */
export function countMarkersBefore( value, end ) {
	let count = 0;

	( value?.replacements || [] ).forEach( ( replacement, index ) => {
		if ( index < end && replacement?.type === FOOTNOTE_FORMAT_NAME ) {
			count += 1;
		}
	} );

	return count;
}

/**
 * How many citations start before an index in a rich-text value. A citation
 * is a run of characters with the same citation format, as in
 * getCitationRange().
 *
 * @param {Object} value Rich-text value.
 * @param {number} end   Index.
 * @return {number} Citations.
 */
export function countCitationsBefore( value, end ) {
	const formats = value?.formats || [];
	const keyAt = ( index ) => {
		const format = Array.isArray( formats[ index ] )
			? formats[ index ].find(
					( candidate ) => candidate.type === CITATION_FORMAT_NAME
				)
			: undefined;

		return format
			? JSON.stringify( [
					String( format.attributes?.ref ?? '' ),
					String( format.attributes?.locator ?? '' ),
				] )
			: null;
	};
	let count = 0;

	for ( let index = 0; index < end; index++ ) {
		const key = keyAt( index );

		if ( key !== null && ( index === 0 || keyAt( index - 1 ) !== key ) ) {
			count += 1;
		}
	}

	return count;
}

/**
 * @typedef {Object} NoteCitationPlace
 * @property {string}                                       noteId    The note.
 * @property {number}                                       noteIndex Its place
 *                                                                    in note
 *                                                                    order, from 0.
 * @property {import('../lib/note-positions').NotePosition} position  The
 *                                                                    citation's position.
 */

/**
 * Where a new citation would stand among the post's notes: in a new note at
 * the caret (`noteId` empty), or in an existing note before `citationsBefore`
 * of its citations.
 *
 * @since 1.24.0
 *
 * @param {Object} args                   Arguments.
 * @param {Array}  args.blocks            Block tree.
 * @param {Array}  args.footnotes         Footnotes from the meta.
 * @param {string} args.ref               The entry cited.
 * @param {string} args.locator           Pinpoint.
 * @param {string} [args.noteId]          The note cited in, or '' for a new
 *                                        note.
 * @param {string} [args.newNoteId]       ID for the new note.
 * @param {string} [args.clientId]        For a new note: the block edited.
 * @param {number} [args.markersBefore]   For a new note: markers before the
 *                                        caret in that block.
 * @param {number} [args.citationsBefore] In a note: citations before the
 *                                        caret.
 * @return {NoteCitationPlace} Place.
 */
export function placeNoteCitation( {
	blocks,
	footnotes,
	ref,
	locator,
	noteId = '',
	newNoteId = '',
	clientId = '',
	markersBefore = 0,
	citationsBefore = 0,
} ) {
	const order = getFootnoteOrder( blocks );
	const notes = getNotesForPositions( order, footnotes );
	const citation = { ref, locator };
	let id = noteId;
	let noteIndex = noteId ? order.indexOf( noteId ) : -1;

	if ( noteIndex >= 0 ) {
		const citations = [ ...notes[ noteIndex ].citations ];

		citations.splice( citationsBefore, 0, citation );
		notes[ noteIndex ] = { id, citations };
	} else {
		// A new note, or one whose marker is gone: count it where the caret is.
		id = noteId || newNoteId;
		noteIndex = noteId
			? notes.length
			: getNewNoteIndex( blocks, clientId, markersBefore );
		notes.splice( noteIndex, 0, { id, citations: [ citation ] } );
	}

	const index = noteId && order.includes( noteId ) ? citationsBefore : 0;
	const position = getNotePositions( notes ).find(
		( candidate ) => candidate.noteId === id && candidate.index === index
	);

	return { noteId: id, noteIndex, position };
}

/**
 * The segments for a citation at a place, fetching the full note first when
 * it is the work's first citation.
 *
 * @since 1.24.0
 *
 * @param {Object}            entry   Citable entry.
 * @param {string}            locator Pinpoint.
 * @param {NoteCitationPlace} place   Place.
 * @param {FullNoteFetcher}   [fetch] fetchFullNotes(), replaceable in tests.
 * @return {Promise<{segments: Array, fullNoteFailed: boolean}>} Segments; when
 *     the full note could not be fetched, the short form and a flag.
 */
export async function getPlacedSegments(
	entry,
	locator,
	place,
	fetch = fetchFullNotes
) {
	let fullNoteFailed = false;

	if (
		isNoteStyle( entry.styleKey ) &&
		place.position?.position === 'first'
	) {
		try {
			await fetch( [
				{ styleKey: entry.styleKey, csl: entry.csl, locator },
			] );
		} catch {
			fullNoteFailed = true;
		}
	}

	const segments =
		getNoteCitationSegments(
			entry,
			locator,
			place.position || { position: 'first', firstNote: 0 }
		) ||
		getShortFormSegments( entry.csl, entry.styleKey, {
			locator,
			number: entry.number,
		} );

	return {
		segments,
		fullNoteFailed: fullNoteFailed || ! segments.length,
	};
}

// How long to wait for core's footnote sync before writing the note anyway.
const SYNC_TIMEOUT = 2000;

/**
 * Resolve once a condition on the stores holds, or after a timeout.
 *
 * @param {Object}        registry  Data registry.
 * @param {() => boolean} condition Condition.
 * @param {number}        timeout   Milliseconds.
 * @return {Promise<boolean>} Whether the condition held.
 */
function waitFor( registry, condition, timeout ) {
	if ( condition() ) {
		return Promise.resolve( true );
	}

	return new Promise( ( resolve ) => {
		let unsubscribe = () => {};
		const timer = setTimeout( () => {
			unsubscribe();
			resolve( false );
		}, timeout );

		unsubscribe = registry.subscribe( () => {
			if ( condition() ) {
				clearTimeout( timer );
				unsubscribe();
				resolve( true );
			}
		} );
	} );
}

/**
 * The first Footnotes block in a block tree, breadth first, as core finds it.
 *
 * @param {Array} blocks Block tree.
 * @return {Object|null} Block.
 */
function findFootnotesBlock( blocks ) {
	const queue = [ ...blocks ];

	while ( queue.length ) {
		const block = queue.shift();

		if ( block?.name === FOOTNOTES_BLOCK_NAME ) {
			return block;
		}

		queue.push( ...( block?.innerBlocks || [] ) );
	}

	return null;
}

/**
 * Add a footnote at the caret holding a citation.
 *
 * The marker goes into the text first, with a Footnotes block at the end of
 * the post when there is none, as core's Footnote button does. Core's
 * footnote sync then adds an empty note for the marker to the `footnotes`
 * meta, in marker order, and Borges fills it in. (Writing the note first
 * does not work: the sync writes the meta it last rendered, dropping it.)
 * Undo takes two steps: the note's text, then the marker.
 *
 * @since 1.24.0
 *
 * @param {Object}           args          Arguments.
 * @param {Object}           args.registry Data registry.
 * @param {FootnoteContext}  args.context  Footnote context.
 * @param {Object}           args.value    The rich-text value being edited.
 * @param {RichTextOnChange} args.onChange The rich text's onChange.
 * @param {Object}           args.entry    Citable entry.
 * @param {string}           args.locator  Pinpoint.
 * @param {FullNoteFetcher}  [args.fetch]  fetchFullNotes(), for tests.
 * @return {Promise<{noteNumber: number, fullNoteFailed: boolean}>} The new
 *     note's number, and whether the full note had to be left short.
 */
export async function citeInNewFootnote( {
	registry,
	context,
	value,
	onChange,
	entry,
	locator,
	fetch,
} ) {
	const blockEditor = registry.select( BLOCK_EDITOR_STORE );
	const clientId = blockEditor.getSelectedBlockClientId();
	const id = createCitationId();
	const place = placeNoteCitation( {
		blocks: blockEditor.getBlocks(),
		footnotes: readFootnotes( registry.select, context ).footnotes,
		ref: entry.id,
		locator,
		newNoteId: id,
		clientId,
		markersBefore: countMarkersBefore( value, value.end ),
	} );
	const { segments, fullNoteFailed } = await getPlacedSegments(
		entry,
		locator,
		place,
		fetch
	);
	const content = getNewNoteHtml( entry, locator, segments );

	registry.batch( () => {
		const withMarker = insertObject(
			value,
			{
				type: FOOTNOTE_FORMAT_NAME,
				attributes: { 'data-fn': id },
				innerHTML: `<a href="#${ id }" id="${ id }-link">*</a>`,
			},
			value.end,
			value.end
		);

		withMarker.start = withMarker.end;
		withMarker.activeFormats = [];
		onChange( withMarker );

		const editor = registry.select( BLOCK_EDITOR_STORE );
		const parents = editor.getBlockParentsByBlockName(
			clientId,
			POST_CONTENT_BLOCK_NAME
		);
		const blocks = parents?.length
			? editor.getBlocks( parents[ 0 ] )
			: editor.getBlocks();

		if ( ! findFootnotesBlock( blocks ) ) {
			let rootClientId = editor.getBlockRootClientId( clientId );

			while (
				rootClientId &&
				editor.getBlockName( rootClientId ) !== POST_CONTENT_BLOCK_NAME
			) {
				rootClientId = editor.getBlockRootClientId( rootClientId );
			}

			registry
				.dispatch( BLOCK_EDITOR_STORE )
				.insertBlock(
					createBlock( FOOTNOTES_BLOCK_NAME ),
					undefined,
					rootClientId || undefined,
					false
				);
		}
	} );

	// Core's footnote sync writes the `footnotes` meta from the blocks, with
	// the meta it last rendered, so a note written before the marker is
	// lost. Write the note once the sync has added the marker's empty entry.
	await waitFor(
		registry,
		() =>
			readFootnotes( registry.select, context ).footnotes.some(
				( note ) => note.id === id
			),
		SYNC_TIMEOUT
	);

	const { meta, footnotes } = readFootnotes( registry.select, context );
	const next = footnotes.some( ( note ) => note.id === id )
		? footnotes.map( ( note ) =>
				note.id === id ? { ...note, content } : note
			)
		: [
				...footnotes.slice( 0, place.noteIndex ),
				{ id, content },
				...footnotes.slice( place.noteIndex ),
			];

	registry
		.dispatch( CORE_STORE )
		.editEntityRecord( 'postType', context.postType, context.postId, {
			meta: { ...meta, footnotes: JSON.stringify( next ) },
		} );

	return { noteNumber: place.noteIndex + 1, fullNoteFailed };
}

/**
 * The segments for a citation inserted inside a note, at the caret.
 *
 * @since 1.24.0
 *
 * @param {Object}          args          Arguments.
 * @param {Object}          args.registry Data registry.
 * @param {FootnoteContext} args.context  Footnote context (with `noteId`).
 * @param {Object}          args.value    The note's rich-text value.
 * @param {number}          args.start    Where the citation goes.
 * @param {Object}          args.entry    Citable entry.
 * @param {string}          args.locator  Pinpoint.
 * @param {FullNoteFetcher} [args.fetch]  fetchFullNotes(), for tests.
 * @return {Promise<{segments: Array, fullNoteFailed: boolean}>} Segments.
 */
export async function getSegmentsInNote( {
	registry,
	context,
	value,
	start,
	entry,
	locator,
	fetch,
} ) {
	const place = placeNoteCitation( {
		blocks: registry.select( BLOCK_EDITOR_STORE ).getBlocks(),
		footnotes: readFootnotes( registry.select, context ).footnotes,
		ref: entry.id,
		locator,
		noteId: context.noteId,
		citationsBefore: countCitationsBefore( value, start ),
	} );

	return getPlacedSegments( entry, locator, place, fetch );
}
