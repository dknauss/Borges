import {
	cacheFullNotes,
	clearFullNoteCache,
	fetchFullNotes,
	getCachedFullNote,
	getFootnoteIdsInHtml,
	getFootnoteOrder,
	getNewNoteHtml,
	getNewNoteIndex,
	getNoteCitationSegments,
	getNotesForPositions,
	isGeneratedNoteText,
	isNoteStyle,
	parseFootnotes,
	planNoteCitationUpdates,
	segmentsToHtml,
} from './note-citations';

const hart = {
	type: 'book',
	title: 'The Concept of Law',
	author: [ { family: 'Hart', given: 'H. L. A.' } ],
	publisher: 'Clarendon Press',
	issued: { 'date-parts': [ [ 1961 ] ] },
};

const illich = {
	type: 'book',
	title: 'Tools for Conviviality',
	author: [ { family: 'Illich', given: 'Ivan' } ],
	publisher: 'Harper & Row',
	issued: { 'date-parts': [ [ 1973 ] ] },
};

const HART_FULL = 'HLA Hart, The Concept of Law (Clarendon Press 1961)';
const HART_FULL_135 = `${ HART_FULL } 135`;
const ILLICH_FULL_12 =
	'Ivan Illich, Tools for Conviviality (Harper & Row, 1973), 12';

const marker = ( id ) =>
	`<sup data-fn="${ id }" class="fn"><a href="#${ id }" id="${ id }-link">*</a></sup>`;

const link = ( id, locator ) =>
	`<a class="bibliography-builder-citation h-cite" href="#ref-${ id }" data-bibliography-ref="${ id }"${
		locator === undefined ? '' : ` data-locator="${ locator }"`
	}>`;

const paragraph = ( clientId, content, innerBlocks = [] ) => ( {
	clientId,
	name: 'core/paragraph',
	attributes: { content },
	innerBlocks,
} );

const bibBlock = ( citationStyle, citations ) => ( {
	clientId: 'bib',
	name: 'bibliography-builder/bibliography',
	attributes: { citationStyle, citations },
	innerBlocks: [],
} );

const entry = ( id, csl, styleKey, number = 1 ) => ( {
	id,
	csl,
	styleKey,
	number,
} );

beforeEach( () => {
	clearFullNoteCache();
} );

describe( 'isNoteStyle', () => {
	it( 'is true for Chicago Notes-Bibliography and OSCOLA only', () => {
		expect( isNoteStyle( 'chicago-notes-bibliography' ) ).toBe( true );
		expect( isNoteStyle( 'oscola' ) ).toBe( true );
		expect( isNoteStyle( 'chicago-author-date' ) ).toBe( false );
		expect( isNoteStyle( 'apa-7' ) ).toBe( false );
	} );
} );

describe( 'parseFootnotes', () => {
	it( 'reads core’s footnotes meta', () => {
		expect(
			parseFootnotes( {
				footnotes: JSON.stringify( [
					{ id: 'fn-1', content: 'One.' },
					{ id: 'fn-2' },
					null,
					{ content: 'no id' },
				] ),
			} )
		).toEqual( [
			{ id: 'fn-1', content: 'One.' },
			{ id: 'fn-2', content: '' },
		] );
	} );

	it( 'tells a post type without footnotes from an empty list', () => {
		expect( parseFootnotes( {} ) ).toBeNull();
		expect( parseFootnotes( undefined ) ).toBeNull();
		expect( parseFootnotes( { footnotes: '' } ) ).toEqual( [] );
		expect( parseFootnotes( { footnotes: '{bad' } ) ).toEqual( [] );
	} );
} );

describe( 'footnote order', () => {
	it( 'reads marker IDs, including quoted ">"', () => {
		expect(
			getFootnoteIdsInHtml(
				`A${ marker( 'fn-a' ) } <sup title=">" data-fn='fn-b'>x</sup>`
			)
		).toEqual( [ 'fn-a', 'fn-b' ] );
		expect( getFootnoteIdsInHtml( '<sup>2</sup>' ) ).toEqual( [] );
	} );

	it( 'follows document order through nested blocks and rich-text values', () => {
		const richText = { toHTMLString: () => `R${ marker( 'fn-c' ) }` };
		const blocks = [
			paragraph( 'p1', `One${ marker( 'fn-b' ) }` ),
			{
				clientId: 'g',
				name: 'core/group',
				attributes: {},
				innerBlocks: [ paragraph( 'p2', richText ) ],
			},
			{
				clientId: 't',
				name: 'core/table',
				attributes: {
					body: [
						{ cells: [ { content: `Cell${ marker( 'fn-a' ) }` } ] },
					],
				},
				innerBlocks: [],
			},
			paragraph( 'p3', `Again${ marker( 'fn-b' ) }` ),
		];

		expect( getFootnoteOrder( blocks ) ).toEqual( [
			'fn-b',
			'fn-c',
			'fn-a',
		] );
	} );

	it( 'places a new note after the markers before the caret', () => {
		const blocks = [
			paragraph( 'p1', `One${ marker( 'fn-1' ) }${ marker( 'fn-2' ) }` ),
			paragraph( 'p2', `Two${ marker( 'fn-3' ) }` ),
			paragraph( 'p3', `Three${ marker( 'fn-4' ) }` ),
		];

		expect( getNewNoteIndex( blocks, 'p1', 0 ) ).toBe( 0 );
		expect( getNewNoteIndex( blocks, 'p2', 0 ) ).toBe( 2 );
		expect( getNewNoteIndex( blocks, 'p2', 1 ) ).toBe( 3 );
		expect( getNewNoteIndex( blocks, 'p3', 0 ) ).toBe( 3 );
	} );

	it( 'gives getNotePositions the citations in each note', () => {
		expect(
			getNotesForPositions(
				[ 'fn-2', 'fn-1', 'fn-x' ],
				[
					{
						id: 'fn-1',
						content: `${ link( 'hart', '12' ) }Hart</a>`,
					},
					{ id: 'fn-2', content: 'No citation.' },
				]
			)
		).toEqual( [
			{ id: 'fn-2', citations: [] },
			{ id: 'fn-1', citations: [ { ref: 'hart', locator: '12' } ] },
			{ id: 'fn-x', citations: [] },
		] );
	} );
} );

describe( 'full notes', () => {
	it( 'fetches the notes the cache lacks, once per style', async () => {
		const fetcher = jest.fn( async ( { data } ) => ( {
			entries: data.cslItems.map( ( item, index ) => ( {
				text: `${ item.title } @${ data.locators[ index ] }`,
			} ) ),
		} ) );

		await fetchFullNotes(
			[
				{ styleKey: 'oscola', csl: hart, locator: 'p. 135' },
				{ styleKey: 'oscola', csl: hart, locator: 'p. 135' },
				{
					styleKey: 'chicago-notes-bibliography',
					csl: illich,
					locator: '12',
				},
				{ styleKey: 'apa-7', csl: illich, locator: '' },
			],
			fetcher
		);

		expect( fetcher ).toHaveBeenCalledTimes( 2 );
		expect( fetcher.mock.calls[ 0 ][ 0 ] ).toMatchObject( {
			path: '/bibliography/v1/format',
			method: 'POST',
			data: {
				style: 'oscola',
				layout: 'citation',
				cslItems: [ hart ],
				// OSCOLA pinpoints go without "p.".
				locators: [ '135' ],
			},
		} );
		expect( getCachedFullNote( 'oscola', hart, 'p. 135' ) ).toBe(
			'The Concept of Law @135'
		);
		expect(
			getCachedFullNote( 'chicago-notes-bibliography', illich, '12' )
		).toBe( 'Tools for Conviviality @12' );

		await fetchFullNotes(
			[ { styleKey: 'oscola', csl: hart, locator: 'p. 135' } ],
			fetcher
		);
		expect( fetcher ).toHaveBeenCalledTimes( 2 );
	} );

	it( 'rejects a response that does not match the request', async () => {
		await expect(
			fetchFullNotes(
				[ { styleKey: 'oscola', csl: hart, locator: '' } ],
				async () => ( { entries: [] } )
			)
		).rejects.toThrow();
		expect( getCachedFullNote( 'oscola', hart, '' ) ).toBeUndefined();
	} );
} );

describe( 'getNoteCitationSegments', () => {
	it( 'gives a first citation the full note, titles in italics', () => {
		cacheFullNotes( 'oscola', [
			{ csl: hart, locator: '135', text: HART_FULL_135 },
		] );

		const segments = getNoteCitationSegments(
			entry( 'hart', hart, 'oscola' ),
			'135',
			{ position: 'first', firstNote: 1 }
		);

		expect( segmentsToHtml( segments ) ).toBe(
			'HLA Hart, <em>The Concept of Law</em> (Clarendon Press 1961) 135'
		);
	} );

	it( 'keeps an Act roman', () => {
		const act = {
			type: 'legislation',
			title: 'Human Rights Act',
			issued: { 'date-parts': [ [ 1998 ] ] },
		};

		cacheFullNotes( 'oscola', [
			{ csl: act, locator: 's 6', text: 'Human Rights Act 1998, s 6' },
		] );

		expect(
			segmentsToHtml(
				getNoteCitationSegments( entry( 'hra', act, 'oscola' ), 's 6', {
					position: 'first',
					firstNote: 1,
				} )
			)
		).toBe( 'Human Rights Act 1998, s 6' );
	} );

	it( 'returns null when the full note is not fetched yet', () => {
		expect(
			getNoteCitationSegments( entry( 'hart', hart, 'oscola' ), '135', {
				position: 'first',
				firstNote: 1,
			} )
		).toBeNull();
	} );

	it( 'gives a later OSCOLA citation the back-reference', () => {
		expect(
			segmentsToHtml(
				getNoteCitationSegments(
					entry( 'hart', hart, 'oscola' ),
					'140',
					{ position: 'subsequent', firstNote: 1 }
				)
			)
		).toBe( 'Hart (n 1) 140' );
	} );

	it( 'gives a repeat within the first note no back-reference', () => {
		expect(
			segmentsToHtml(
				getNoteCitationSegments(
					entry( 'hart', hart, 'oscola' ),
					'140',
					{ position: 'subsequent', firstNote: 3, note: 3 }
				)
			)
		).toBe( 'Hart 140' );
	} );

	it( 'gives a later Chicago citation the short note', () => {
		expect(
			segmentsToHtml(
				getNoteCitationSegments(
					entry( 'illich', illich, 'chicago-notes-bibliography' ),
					'15',
					{ position: 'subsequent', firstNote: 1 }
				)
			)
		).toBe( 'Illich, <em>Tools for Conviviality</em>, 15' );
	} );

	it( 'gives other styles their in-text form', () => {
		expect(
			segmentsToHtml(
				getNoteCitationSegments(
					entry( 'illich', illich, 'apa-7' ),
					'p. 15',
					{ position: 'first', firstNote: 1 }
				)
			)
		).toBe( '(Illich 1973, p. 15)' );
	} );
} );

describe( 'isGeneratedNoteText', () => {
	it( 'counts OSCOLA back-references with any note number', () => {
		expect(
			isGeneratedNoteText( 'Hart (n 7) 140', hart, '140', 'oscola' )
		).toBe( true );
		expect(
			isGeneratedNoteText( 'Hart (n seven) 140', hart, '140', 'oscola' )
		).toBe( false );
		expect(
			isGeneratedNoteText( 'Hart (n 7) 141', hart, '140', 'oscola' )
		).toBe( false );
	} );

	it( 'counts a cached full note in either notes style', () => {
		cacheFullNotes( 'chicago-notes-bibliography', [
			{ csl: illich, locator: '12', text: ILLICH_FULL_12 },
		] );

		expect(
			isGeneratedNoteText( ILLICH_FULL_12, illich, '12', 'oscola' )
		).toBe( true );
		expect(
			isGeneratedNoteText(
				`See ${ ILLICH_FULL_12 }`,
				illich,
				'12',
				'oscola'
			)
		).toBe( false );
	} );
} );

describe( 'getNewNoteHtml', () => {
	it( 'writes the citation link and a full stop', () => {
		expect(
			getNewNoteHtml( entry( 'hart', hart, 'oscola' ), '135', [
				{ text: 'Hart (n 1) 135', italic: false },
			] )
		).toBe( `${ link( 'hart', '135' ) }Hart (n 1) 135</a>.` );
	} );

	it( 'adds no second stop and no empty locator', () => {
		expect(
			getNewNoteHtml( entry( 'x', hart, 'oscola' ), '', [
				{ text: 'Ibid.', italic: false },
			] )
		).toBe( `${ link( 'x' ) }Ibid.</a>` );
	} );
} );

describe( 'planNoteCitationUpdates', () => {
	const oscolaBlocks = ( ...ids ) => [
		paragraph(
			'p1',
			ids.map( ( id ) => `Text${ marker( id ) }` ).join( ' ' )
		),
		bibBlock( 'oscola', [ { id: 'hart', csl: hart } ] ),
	];

	it( 'writes the full note first and back-references later', () => {
		cacheFullNotes( 'oscola', [
			{ csl: hart, locator: '135', text: HART_FULL_135 },
			{ csl: hart, locator: '140', text: `${ HART_FULL } 140` },
		] );
		cacheFullNotes( 'chicago-notes-bibliography', [
			{ csl: hart, locator: '135', text: 'H. L. A. Hart, x, 135' },
			{ csl: hart, locator: '140', text: 'H. L. A. Hart, x, 140' },
		] );

		// Notes in meta order fn-2, fn-1; the post shows fn-1 first. The
		// first note holds what was a later citation, and the second the
		// full one.
		const footnotes = [
			{
				id: 'fn-2',
				content: `As ${ link( 'hart', '140' ) }${ HART_FULL } 140</a> holds.`,
			},
			{
				id: 'fn-1',
				content: `${ link( 'hart', '135' ) }Hart (n 2) 135</a>.`,
			},
		];
		const plan = planNoteCitationUpdates( {
			blocks: oscolaBlocks( 'fn-1', 'fn-2' ),
			footnotes,
			clientId: 'bib',
		} );

		expect( plan.missing ).toEqual( [] );
		expect( plan.counts ).toMatchObject( {
			total: 2,
			updated: 2,
			stale: 2,
			reworded: 0,
		} );
		expect( plan.footnotes ).toEqual( [
			{
				id: 'fn-2',
				content: `As ${ link( 'hart', '140' ) }Hart (n 1) 140</a> holds.`,
			},
			{
				id: 'fn-1',
				content: `${ link(
					'hart',
					'135'
				) }HLA Hart, <em>The Concept of Law</em> (Clarendon Press 1961) 135</a>.`,
			},
		] );
	} );

	it( 'reports full notes it lacks and leaves first citations alone', () => {
		const plan = planNoteCitationUpdates( {
			blocks: oscolaBlocks( 'fn-1' ),
			footnotes: [
				{
					id: 'fn-1',
					content: `${ link( 'hart', '135' ) }Hart 135</a>.`,
				},
			],
			clientId: 'bib',
		} );

		expect( plan.footnotes ).toBeNull();
		expect( plan.missing ).toEqual(
			expect.arrayContaining( [
				{ styleKey: 'oscola', csl: hart, locator: '135' },
				{
					styleKey: 'chicago-notes-bibliography',
					csl: hart,
					locator: '135',
				},
			] )
		);
	} );

	it( 'keeps reworded citations unless asked', () => {
		const footnotes = [
			{
				id: 'fn-1',
				content: `${ link( 'hart', '135' ) }Hart’s book</a>.`,
			},
		];
		const blocks = oscolaBlocks( 'fn-1' );

		cacheFullNotes( 'oscola', [
			{ csl: hart, locator: '135', text: HART_FULL_135 },
		] );

		const kept = planNoteCitationUpdates( {
			blocks,
			footnotes,
			clientId: 'bib',
		} );

		expect( kept.footnotes ).toBeNull();
		expect( kept.counts ).toMatchObject( { total: 1, reworded: 1 } );

		const replaced = planNoteCitationUpdates( {
			blocks,
			footnotes,
			clientId: 'bib',
			includeReworded: true,
		} );

		expect( replaced.footnotes[ 0 ].content ).toContain(
			'<em>The Concept of Law</em>'
		);
		expect( replaced.counts ).toMatchObject( { updated: 1, stale: 0 } );
	} );

	it( 'leaves notes with no marker, and counts unknown entries', () => {
		const footnotes = [
			{ id: 'fn-gone', content: `${ link( 'hart', '1' ) }Hart 1</a>` },
			{ id: 'fn-1', content: `${ link( 'nobody' ) }Nobody</a>` },
		];
		const plan = planNoteCitationUpdates( {
			blocks: oscolaBlocks( 'fn-1' ),
			footnotes,
			clientId: 'bib',
		} );

		expect( plan.footnotes ).toBeNull();
		expect( plan.counts ).toMatchObject( {
			total: 1,
			unchanged: 1,
			missing: 1,
		} );
	} );

	it( 'does nothing without footnotes or the bibliography', () => {
		expect(
			planNoteCitationUpdates( {
				blocks: oscolaBlocks(),
				footnotes: null,
				clientId: 'bib',
			} ).footnotes
		).toBeNull();
		expect(
			planNoteCitationUpdates( {
				blocks: oscolaBlocks( 'fn-1' ),
				footnotes: [ { id: 'fn-1', content: 'x' } ],
				clientId: 'other',
			} ).counts.total
		).toBe( 0 );
	} );
} );
