import { renderHook } from '@testing-library/react';

import {
	getCitationUpdateMessage,
	useCitationUpdates,
} from './use-citation-updates';
import { cacheFullNotes } from '../lib/note-citations';

const mockUpdateBlockAttributes = jest.fn();
const mockEditEntityRecord = jest.fn();
let mockMeta = null;
const mockCreateNotice = jest.fn();
const mockRemoveNotice = jest.fn();
let mockBlocks = [];

jest.mock( '@wordpress/data', () => ( {
	useRegistry: () => ( {
		select: ( store ) => {
			if ( store === 'core/editor' ) {
				return mockMeta
					? {
							getCurrentPostType: () => 'post',
							getCurrentPostId: () => 5,
						}
					: undefined;
			}

			if ( store === 'core' ) {
				return { getEditedEntityRecord: () => ( { meta: mockMeta } ) };
			}

			return { getBlocks: () => mockBlocks };
		},
		dispatch: ( store ) => {
			if ( store === 'core/notices' ) {
				return {
					createNotice: mockCreateNotice,
					removeNotice: mockRemoveNotice,
				};
			}

			return store === 'core'
				? { editEntityRecord: mockEditEntityRecord }
				: { updateBlockAttributes: mockUpdateBlockAttributes };
		},
		batch: ( callback ) => callback(),
	} ),
} ) );

jest.mock( '@wordpress/block-editor', () => ( {
	store: 'core/block-editor',
} ) );

jest.mock( '@wordpress/notices', () => ( { store: 'core/notices' } ) );

const counts = ( overrides ) => ( {
	total: 0,
	updated: 0,
	unchanged: 0,
	reworded: 0,
	stale: 0,
	missing: 0,
	...overrides,
} );

describe( 'getCitationUpdateMessage', () => {
	it( 'reports updated, reworded, and missing citations', () => {
		expect(
			getCitationUpdateMessage(
				counts( { updated: 3, reworded: 1, missing: 2 } ),
				false
			)
		).toBe(
			'Updated 3 citations. Left 1 hand-edited citation as it is. 2 citations point at entries no longer in the bibliography.'
		);
	} );

	it( 'says when nothing changed, and leaves out replaced rewordings', () => {
		expect(
			getCitationUpdateMessage( counts( { reworded: 2 } ), true )
		).toBe( 'No citations needed updating.' );
	} );
} );

describe( 'useCitationUpdates', () => {
	const id = 'illich';
	const link = `<a class="bibliography-builder-citation h-cite" href="#ref-${ id }" data-bibliography-ref="${ id }">`;

	beforeEach( () => {
		mockUpdateBlockAttributes.mockClear();
		mockCreateNotice.mockClear();
		mockRemoveNotice.mockClear();
		mockBlocks = [
			{
				clientId: 'p1',
				name: 'core/paragraph',
				attributes: { content: `${ link }(Illich 1973)</a>` },
				innerBlocks: [],
			},
			{
				clientId: 'bib',
				name: 'bibliography-builder/bibliography',
				attributes: {
					citationStyle: 'ieee',
					citations: [
						{
							id,
							csl: {
								type: 'book',
								title: 'Tools for Conviviality',
								author: [ { family: 'Illich' } ],
								issued: { 'date-parts': [ [ 1973 ] ] },
							},
						},
					],
				},
				innerBlocks: [],
			},
		];
	} );

	it( 'applies every change in one updateBlockAttributes call', () => {
		const { result } = renderHook( () => useCitationUpdates( 'bib' ) );

		expect( result.current.getPlan().counts.stale ).toBe( 1 );

		result.current.updateCitations( false );

		expect( mockUpdateBlockAttributes ).toHaveBeenCalledTimes( 1 );
		expect( mockUpdateBlockAttributes ).toHaveBeenCalledWith(
			[ 'p1' ],
			{ p1: { content: `${ link }[1]</a>` } },
			true
		);
		expect( mockCreateNotice ).toHaveBeenCalledWith(
			'success',
			'Updated 1 citation.',
			expect.objectContaining( { type: 'snackbar' } )
		);
	} );

	it( 'only reports when nothing needs changing', () => {
		mockBlocks[ 0 ].attributes.content = `${ link }[1]</a>`;

		const { result } = renderHook( () => useCitationUpdates( 'bib' ) );

		result.current.updateCitations( false );

		expect( mockUpdateBlockAttributes ).not.toHaveBeenCalled();
		expect( mockCreateNotice ).toHaveBeenCalledWith(
			'success',
			'No citations needed updating.',
			expect.anything()
		);
	} );

	it( 'dismisses the style-change snackbar once citations are updated', () => {
		const { result } = renderHook( () => useCitationUpdates( 'bib' ) );

		result.current.updateCitations( false );

		expect( mockRemoveNotice ).toHaveBeenCalledWith(
			'borges-citation-style-bib'
		);
		expect( mockRemoveNotice.mock.invocationCallOrder[ 0 ] ).toBeLessThan(
			mockCreateNotice.mock.invocationCallOrder[ 0 ]
		);
	} );

	it( 'updates citations in footnotes in one meta edit', () => {
		const hart = {
			type: 'book',
			title: 'The Concept of Law',
			author: [ { family: 'Hart', given: 'H. L. A.' } ],
			issued: { 'date-parts': [ [ 1961 ] ] },
		};
		const hartLink = ( locator ) =>
			`<a class="bibliography-builder-citation h-cite" href="#ref-hart" data-bibliography-ref="hart" data-locator="${ locator }">`;
		const marker = ( fn ) => `<sup data-fn="${ fn }" class="fn">*</sup>`;

		for ( const style of [ 'oscola', 'chicago-notes-bibliography' ] ) {
			cacheFullNotes( style, [
				{ csl: hart, locator: '135', text: `Full Hart ${ style } 135` },
				{ csl: hart, locator: '140', text: `Full Hart ${ style } 140` },
			] );
		}

		mockBlocks = [
			{
				clientId: 'p1',
				name: 'core/paragraph',
				attributes: {
					content: `One${ marker( 'fn-1' ) } two${ marker( 'fn-2' ) }`,
				},
				innerBlocks: [],
			},
			{
				clientId: 'bib',
				name: 'bibliography-builder/bibliography',
				attributes: {
					citationStyle: 'oscola',
					citations: [ { id: 'hart', csl: hart } ],
				},
				innerBlocks: [],
			},
		];
		mockMeta = {
			footnotes: JSON.stringify( [
				{
					id: 'fn-1',
					content: `${ hartLink( '135' ) }Full Hart oscola 135</a>.`,
				},
				{ id: 'fn-2', content: `${ hartLink( '140' ) }Hart 140</a>.` },
			] ),
		};

		const { result } = renderHook( () => useCitationUpdates( 'bib' ) );

		expect( result.current.getPlan().noteCounts ).toMatchObject( {
			total: 2,
			stale: 1,
		} );

		result.current.updateCitations( false );

		expect( mockUpdateBlockAttributes ).not.toHaveBeenCalled();
		expect( mockEditEntityRecord ).toHaveBeenCalledTimes( 1 );

		const [ kind, type, postId, edits ] =
			mockEditEntityRecord.mock.calls[ 0 ];

		expect( [ kind, type, postId ] ).toEqual( [ 'postType', 'post', 5 ] );
		expect( JSON.parse( edits.meta.footnotes )[ 1 ].content ).toBe(
			`${ hartLink( '140' ) }Hart (n 1) 140</a>.`
		);
		expect( mockCreateNotice ).toHaveBeenCalledWith(
			'success',
			'Updated 1 citation.',
			expect.anything()
		);
		mockMeta = null;
	} );
} );
