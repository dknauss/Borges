import { create, registerFormatType } from '@wordpress/rich-text';

import {
	citeInNewFootnote,
	countCitationsBefore,
	countMarkersBefore,
	getFootnoteContext,
	getPlacedSegments,
	getSegmentsInNote,
	placeNoteCitation,
} from './note-insert';
import { cacheFullNotes, clearFullNoteCache } from '../lib/note-citations';

jest.mock( '@wordpress/blocks', () => ( {
	createBlock: ( name ) => ( { clientId: 'new-footnotes', name } ),
} ) );

jest.mock( '../lib/citation-id', () => ( {
	createCitationId: () => 'fn-new',
} ) );

const hart = {
	type: 'book',
	title: 'The Concept of Law',
	author: [ { family: 'Hart', given: 'H. L. A.' } ],
	publisher: 'Clarendon Press',
	issued: { 'date-parts': [ [ 1961 ] ] },
};
const HART_FULL_135 = 'HLA Hart, The Concept of Law (Clarendon Press 1961) 135';
const hartEntry = { id: 'hart', csl: hart, styleKey: 'oscola', number: 1 };

const marker = ( id ) =>
	`<sup data-fn="${ id }" class="fn"><a href="#${ id }" id="${ id }-link">*</a></sup>`;
const link = ( id, locator ) =>
	`<a class="bibliography-builder-citation h-cite" href="#ref-${ id }" data-bibliography-ref="${ id }"${
		locator ? ` data-locator="${ locator }"` : ''
	}>`;
const paragraph = ( clientId, content ) => ( {
	clientId,
	name: 'core/paragraph',
	attributes: { content },
	innerBlocks: [],
} );

/**
 * A fake registry with just the selectors and actions note-insert uses.
 *
 * @param {Object} state Blocks, meta, selection, settings.
 * @return {Object} Registry, and the calls made to it.
 */
function fakeRegistry( state ) {
	const calls = { edits: [], inserted: [] };
	const listeners = new Set();
	const stores = {
		'core/block-editor': {
			getSelectedBlockClientId: () => state.selected,
			getBlockName: ( clientId ) =>
				state.blocks.find( ( block ) => block.clientId === clientId )
					?.name,
			getSelectionStart: () => ( { attributeKey: state.noteId } ),
			getSettings: () => ( {
				allowedBlockTypes: state.allowed ?? true,
			} ),
			getBlockParentsByBlockName: () => state.parents || [],
			getBlocks: () => state.blocks,
			getBlockRootClientId: () => null,
		},
		'core/editor': {
			getCurrentPostType: () => 'post',
			getCurrentPostId: () => 7,
		},
		'core/blocks': {
			getBlockType: ( name ) =>
				name === 'core/footnotes' && state.footnotesBlock !== false
					? {}
					: null,
		},
		core: {
			getEditedEntityRecord: () => ( { meta: state.meta } ),
		},
	};

	return {
		calls,
		select: ( name ) => stores[ name ],
		dispatch: ( name ) =>
			name === 'core'
				? {
						editEntityRecord: ( kind, type, id, edits ) => {
							calls.edits.push( { kind, type, id, edits } );
							state.meta = edits.meta;
						},
					}
				: {
						insertBlock: ( block, index, root ) =>
							calls.inserted.push( { block, index, root } ),
					},
		batch: ( callback ) => callback(),
		subscribe: ( listener ) => {
			listeners.add( listener );

			return () => listeners.delete( listener );
		},
		// What core's footnote sync does after a marker is added: an empty
		// note for it, in marker order, from the meta it last rendered.
		syncMarker: ( id, index ) => {
			const notes = state.meta.footnotes
				? JSON.parse( state.meta.footnotes )
				: [];

			notes.splice( index, 0, { id, content: '' } );
			state.meta = {
				...state.meta,
				footnotes: JSON.stringify( notes ),
			};
			listeners.forEach( ( listener ) => listener() );
		},
	};
}

beforeAll( () => {
	// As core registers it: an object that holds the marker's link.
	registerFormatType( 'core/footnote', {
		title: 'Footnote',
		tagName: 'sup',
		className: 'fn',
		attributes: { 'data-fn': 'data-fn' },
		contentEditable: false,
		edit: () => null,
	} );
} );

beforeEach( () => {
	clearFullNoteCache();
} );

describe( 'getFootnoteContext', () => {
	const base = {
		blocks: [ paragraph( 'p1', 'Text' ) ],
		selected: 'p1',
		meta: { footnotes: '[]' },
	};

	it( 'finds footnotes supported in a post', () => {
		expect( getFootnoteContext( fakeRegistry( base ).select ) ).toEqual( {
			supported: true,
			postType: 'post',
			postId: 7,
			noteId: '',
		} );
	} );

	it( 'follows core’s checks', () => {
		for ( const change of [
			{ meta: {} },
			{ allowed: [ 'core/paragraph' ] },
			{ allowed: false },
			{ footnotesBlock: false },
			{ parents: [ 'pattern' ] },
		] ) {
			expect(
				getFootnoteContext(
					fakeRegistry( { ...base, ...change } ).select
				).supported
			).toBe( false );
		}
	} );

	it( 'names the note the caret is in', () => {
		const state = {
			...base,
			blocks: [
				{ clientId: 'f', name: 'core/footnotes', innerBlocks: [] },
			],
			selected: 'f',
			noteId: 'fn-2',
		};

		expect(
			getFootnoteContext( fakeRegistry( state ).select ).noteId
		).toBe( 'fn-2' );
	} );
} );

describe( 'counting before the caret', () => {
	it( 'counts footnote markers', () => {
		const value = create( {
			html: `A${ marker( 'fn-1' ) }B${ marker( 'fn-2' ) }C`,
		} );

		expect( countMarkersBefore( value, 0 ) ).toBe( 0 );
		expect( countMarkersBefore( value, 2 ) ).toBe( 1 );
		expect( countMarkersBefore( value, value.text.length ) ).toBe( 2 );
	} );

	it( 'counts citations as runs, italics and all', () => {
		const value = {
			formats: [
				[
					{
						type: 'bibliography-builder/citation',
						attributes: { ref: 'a' },
					},
				],
				[
					{
						type: 'bibliography-builder/citation',
						attributes: { ref: 'a' },
					},
					{ type: 'core/italic' },
				],
				undefined,
				[
					{
						type: 'bibliography-builder/citation',
						attributes: { ref: 'b' },
					},
				],
				[
					{
						type: 'bibliography-builder/citation',
						attributes: { ref: 'b', locator: '2' },
					},
				],
			],
		};

		expect( countCitationsBefore( value, 1 ) ).toBe( 1 );
		expect( countCitationsBefore( value, 3 ) ).toBe( 1 );
		expect( countCitationsBefore( value, 5 ) ).toBe( 3 );
	} );
} );

describe( 'placeNoteCitation', () => {
	const blocks = [
		paragraph( 'p1', `One${ marker( 'fn-1' ) }` ),
		paragraph( 'p2', `Two${ marker( 'fn-2' ) }` ),
	];
	const footnotes = [
		{ id: 'fn-1', content: `${ link( 'hart', '135' ) }Hart</a>.` },
		{ id: 'fn-2', content: 'A remark.' },
	];

	it( 'places a new note at the caret, after earlier notes', () => {
		const place = placeNoteCitation( {
			blocks,
			footnotes,
			ref: 'hart',
			locator: '140',
			newNoteId: 'fn-new',
			clientId: 'p2',
			markersBefore: 1,
		} );

		expect( place.noteIndex ).toBe( 2 );
		expect( place.position ).toMatchObject( {
			noteId: 'fn-new',
			note: 3,
			position: 'subsequent',
			firstNote: 1,
		} );
	} );

	it( 'makes a new note before the first one the first citation', () => {
		const place = placeNoteCitation( {
			blocks,
			footnotes,
			ref: 'hart',
			locator: '1',
			newNoteId: 'fn-new',
			clientId: 'p1',
			markersBefore: 0,
		} );

		expect( place.noteIndex ).toBe( 0 );
		expect( place.position.position ).toBe( 'first' );
	} );

	it( 'places a citation inside an existing note', () => {
		const place = placeNoteCitation( {
			blocks,
			footnotes,
			ref: 'hart',
			locator: '9',
			noteId: 'fn-1',
			citationsBefore: 1,
		} );

		expect( place.noteIndex ).toBe( 0 );
		expect( place.position ).toMatchObject( {
			note: 1,
			index: 1,
			position: 'subsequent',
			firstNote: 1,
		} );
	} );
} );

describe( 'getPlacedSegments', () => {
	const first = { position: { position: 'first', firstNote: 1, note: 1 } };

	it( 'fetches the full note for a first citation', async () => {
		const fetch = jest.fn( async () =>
			cacheFullNotes( 'oscola', [
				{ csl: hart, locator: '135', text: HART_FULL_135 },
			] )
		);
		const result = await getPlacedSegments(
			hartEntry,
			'135',
			first,
			fetch
		);

		expect( fetch ).toHaveBeenCalledWith( [
			{ styleKey: 'oscola', csl: hart, locator: '135' },
		] );
		expect( result.fullNoteFailed ).toBe( false );
		expect( result.segments.map( ( s ) => s.text ).join( '' ) ).toBe(
			HART_FULL_135
		);
	} );

	it( 'falls back to the short form when the fetch fails', async () => {
		const result = await getPlacedSegments( hartEntry, '135', first, () =>
			Promise.reject( new Error( 'offline' ) )
		);

		expect( result.fullNoteFailed ).toBe( true );
		expect( result.segments.map( ( s ) => s.text ).join( '' ) ).toBe(
			'Hart 135'
		);
	} );

	it( 'fetches nothing for a later citation', async () => {
		const fetch = jest.fn();
		const result = await getPlacedSegments(
			hartEntry,
			'140',
			{ position: { position: 'subsequent', firstNote: 2, note: 4 } },
			fetch
		);

		expect( fetch ).not.toHaveBeenCalled();
		expect( result.segments.map( ( s ) => s.text ).join( '' ) ).toBe(
			'Hart (n 2) 140'
		);
	} );
} );

describe( 'citeInNewFootnote', () => {
	it( 'writes the note into the meta, then the marker, then a Footnotes block', async () => {
		const state = {
			blocks: [
				paragraph( 'p1', `One${ marker( 'fn-1' ) }` ),
				paragraph( 'p2', 'Two' ),
			],
			selected: 'p2',
			meta: {
				footnotes: JSON.stringify( [
					{
						id: 'fn-1',
						content: `${ link( 'hart', '135' ) }Hart</a>.`,
					},
				] ),
				other: 'kept',
			},
		};
		const registry = fakeRegistry( state );
		const value = { ...create( { html: 'Two' } ), start: 3, end: 3 };
		const onChange = jest.fn( () =>
			setTimeout( () => registry.syncMarker( 'fn-new', 1 ) )
		);
		const result = await citeInNewFootnote( {
			registry,
			context: getFootnoteContext( registry.select ),
			value,
			onChange,
			entry: hartEntry,
			locator: '140',
			fetch: jest.fn(),
		} );

		expect( result ).toEqual( { noteNumber: 2, fullNoteFailed: false } );
		expect( registry.calls.edits ).toHaveLength( 1 );
		expect( registry.calls.edits[ 0 ] ).toMatchObject( {
			kind: 'postType',
			type: 'post',
			id: 7,
		} );
		expect( state.meta.other ).toBe( 'kept' );
		expect( JSON.parse( state.meta.footnotes ) ).toEqual( [
			{ id: 'fn-1', content: `${ link( 'hart', '135' ) }Hart</a>.` },
			{
				id: 'fn-new',
				content: `${ link( 'hart', '140' ) }Hart (n 1) 140</a>.`,
			},
		] );

		const next = onChange.mock.calls[ 0 ][ 0 ];

		expect( next.replacements[ 3 ] ).toMatchObject( {
			type: 'core/footnote',
			attributes: { 'data-fn': 'fn-new' },
		} );
		expect( next.start ).toBe( 4 );
		expect( registry.calls.inserted[ 0 ].block.name ).toBe(
			'core/footnotes'
		);
	} );

	it( 'adds no second Footnotes block', async () => {
		const state = {
			blocks: [
				paragraph( 'p1', 'One' ),
				{ clientId: 'f', name: 'core/footnotes', innerBlocks: [] },
			],
			selected: 'p1',
			meta: { footnotes: '' },
		};
		const registry = fakeRegistry( state );

		await citeInNewFootnote( {
			registry,
			context: getFootnoteContext( registry.select ),
			value: { ...create( { html: 'One' } ), start: 3, end: 3 },
			// No sync: the note is written after the wait, in its place.
			onChange: jest.fn(),
			entry: hartEntry,
			locator: '',
			fetch: () => Promise.reject( new Error( 'offline' ) ),
		} );

		expect( registry.calls.inserted ).toHaveLength( 0 );
		expect( JSON.parse( state.meta.footnotes ) ).toEqual( [
			{ id: 'fn-new', content: `${ link( 'hart' ) }Hart</a>.` },
		] );
	} );
} );

describe( 'getSegmentsInNote', () => {
	it( 'gives a later citation in a note its short form', async () => {
		const state = {
			blocks: [
				paragraph(
					'p1',
					`One${ marker( 'fn-1' ) } two${ marker( 'fn-2' ) }`
				),
			],
			selected: 'p1',
			meta: {
				footnotes: JSON.stringify( [
					{
						id: 'fn-1',
						content: `${ link( 'hart', '135' ) }Hart</a>.`,
					},
					{ id: 'fn-2', content: 'See ' },
				] ),
			},
		};
		const registry = fakeRegistry( state );
		const { segments } = await getSegmentsInNote( {
			registry,
			context: {
				...getFootnoteContext( registry.select ),
				noteId: 'fn-2',
			},
			value: create( { html: 'See ' } ),
			start: 4,
			entry: hartEntry,
			locator: '150',
			fetch: jest.fn(),
		} );

		expect( segments.map( ( s ) => s.text ).join( '' ) ).toBe(
			'Hart (n 1) 150'
		);
	} );
} );
