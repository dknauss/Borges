import {
	getAutoFormattedText,
	getDisplaySegments,
	getDisplayText,
	getPlainDisplayText,
	parseInlineMarkup,
	splitTextIntoLinkParts,
	stripInlineMarkup,
} from './index';

function createCitation( overrides = {} ) {
	return {
		csl: {
			type: 'article-journal',
			title: 'Example Article',
			'container-title': 'Journal of Examples',
			...overrides.csl,
		},
		formattedText:
			'Smith, Ada. “Example Article.” Journal of Examples 12 (3): 117–34.',
		displayOverride: null,
		...overrides,
	};
}

describe( 'formatting helpers', () => {
	it( 'returns the auto-formatted text when no override is present', () => {
		const citation = createCitation( {
			formattedText: 'Auto formatted citation',
		} );

		expect( getAutoFormattedText( citation ) ).toBe(
			'Auto formatted citation'
		);
		expect( getDisplayText( citation ) ).toBe( 'Auto formatted citation' );
	} );

	it( 'returns an empty non-italic segment when no display text exists', () => {
		expect(
			getDisplaySegments(
				createCitation( {
					formattedText: '',
					csl: {
						title: '',
					},
				} )
			)
		).toEqual( [ { text: '', italic: false } ] );
	} );

	it( 'keeps a quoted article title plain and italicizes the journal title', () => {
		const citation = createCitation();

		expect( getDisplaySegments( citation ) ).toEqual( [
			{
				text: 'Smith, Ada. “Example Article.” ',
				italic: false,
			},
			{
				text: 'Journal of Examples',
				italic: true,
			},
			{
				text: ' 12 (3): 117–34.',
				italic: false,
			},
		] );
	} );

	it( 'chooses the last matching title range when the same text appears earlier', () => {
		const citation = createCitation( {
			csl: {
				type: 'book',
				title: 'Data',
			},
			formattedText: 'Data Research Group. Data. Press, 2024.',
		} );

		expect( getDisplaySegments( citation ) ).toEqual( [
			{
				text: 'Data Research Group. ',
				italic: false,
			},
			{
				text: 'Data',
				italic: true,
			},
			{
				text: '. Press, 2024.',
				italic: false,
			},
		] );
	} );

	it( 'falls back to an earlier unquoted title when the last title match is quoted', () => {
		const citation = createCitation( {
			csl: {
				type: 'book',
				title: 'Data',
			},
			formattedText: 'Data “Data”',
		} );

		expect( getDisplaySegments( citation ) ).toEqual( [
			{
				text: 'Data',
				italic: true,
			},
			{
				text: ' “Data”',
				italic: false,
			},
		] );
	} );

	it( 'treats mixed straight and curly quotes as quoted text', () => {
		const citation = createCitation( {
			formattedText:
				'Smith, Ada. “Example Article". Journal of Examples 12 (3): 117–34.',
		} );

		expect( getDisplaySegments( citation )[ 0 ] ).toEqual( {
			text: 'Smith, Ada. “Example Article". ',
			italic: false,
		} );
	} );

	it( 'splits visible URLs into linked parts and leaves trailing punctuation outside the link', () => {
		expect(
			splitTextIntoLinkParts(
				'Available at https://example.com/path/to/resource.'
			)
		).toEqual( [
			{
				text: 'Available at ',
				link: false,
			},
			{
				text: 'https://example.com/path/to/resource',
				href: 'https://example.com/path/to/resource',
				link: true,
			},
			{
				text: '.',
				link: false,
			},
		] );
	} );

	it.each( [
		[ 'javascript:alert(1)' ],
		[ 'JavaScript:alert(1)' ],
		[ 'data:text/html,<script>alert(1)</script>' ],
		[ 'vbscript:msgbox(1)' ],
		[ 'file:///etc/passwd' ],
	] )( 'never emits a non-http(s) scheme as an href: %s', ( hostile ) => {
		// React does not sanitize href schemes, and this output is baked into
		// post_content as static HTML. Today the only thing preventing a
		// javascript: href is URL_PATTERN requiring a literal http(s):// prefix
		// — the safety is an accident of the regex rather than a stated rule.
		// This asserts the rule directly, so broadening URL_PATTERN later (to
		// catch bare www., doi:, or protocol-relative //) fails here instead of
		// silently creating a scheme-injection sink.
		const parts = splitTextIntoLinkParts( `See ${ hostile } end` );

		parts
			.filter( ( part ) => part.link )
			.forEach( ( part ) => {
				expect( part.href ).toMatch( /^https?:\/\// );
			} );
	} );

	it( 'links only the http(s) URL when a hostile scheme sits beside one', () => {
		const parts = splitTextIntoLinkParts(
			'javascript:alert(1) and https://example.com/ok'
		);
		const linked = parts.filter( ( part ) => part.link );

		expect( linked ).toHaveLength( 1 );
		expect( linked[ 0 ].href ).toBe( 'https://example.com/ok' );
	} );

	it( 'preserves balanced parentheses inside linked URLs', () => {
		expect(
			splitTextIntoLinkParts( 'See https://example.com/path_(alpha).' )
		).toEqual( [
			{
				text: 'See ',
				link: false,
			},
			{
				text: 'https://example.com/path_(alpha)',
				href: 'https://example.com/path_(alpha)',
				link: true,
			},
			{
				text: '.',
				link: false,
			},
		] );
	} );

	it( 'leaves an unmatched closing parenthesis outside linked URLs', () => {
		expect(
			splitTextIntoLinkParts( 'See https://example.com/path).' )
		).toEqual( [
			{
				text: 'See ',
				link: false,
			},
			{
				text: 'https://example.com/path',
				href: 'https://example.com/path',
				link: true,
			},
			{
				text: ').',
				link: false,
			},
		] );
	} );

	it( 'returns an empty plain segment for empty link text', () => {
		expect( splitTextIntoLinkParts( '' ) ).toEqual( [
			{
				text: '',
				link: false,
			},
		] );
	} );

	it( 'splits multiple visible URLs independently', () => {
		expect(
			splitTextIntoLinkParts(
				'See https://example.com/one and https://example.com/two.'
			)
		).toEqual( [
			{ text: 'See ', link: false },
			{
				text: 'https://example.com/one',
				href: 'https://example.com/one',
				link: true,
			},
			{ text: ' and ', link: false },
			{
				text: 'https://example.com/two',
				href: 'https://example.com/two',
				link: true,
			},
			{ text: '.', link: false },
		] );
	} );

	it( 'italicizes motion picture titles as monographic works', () => {
		const citation = createCitation( {
			csl: {
				type: 'motion_picture',
				title: 'Example Film',
			},
			formattedText: 'Example Film. 2024.',
		} );

		expect( getDisplaySegments( citation ) ).toEqual( [
			{
				text: 'Example Film',
				italic: true,
			},
			{
				text: '. 2024.',
				italic: false,
			},
		] );
	} );

	it.each( [
		'broadcast',
		'entry-dictionary',
		'entry-encyclopedia',
		'graphic',
		'interview',
		'legal_case',
		'legislation',
		'manuscript',
		'map',
		'musical_score',
		'pamphlet',
		'performance',
		'periodical',
		'regulation',
		'song',
		'speech',
		'standard',
		'treaty',
	] )( 'italicizes the title for standalone type "%s"', ( type ) => {
		const citation = createCitation( {
			csl: {
				type,
				title: 'Standalone Work',
			},
			formattedText: 'Author. Standalone Work. Publisher, 2024.',
		} );

		const segments = getDisplaySegments( citation );
		const italicSegment = segments.find( ( s ) => s.italic );

		expect( italicSegment ).toBeDefined();
		expect( italicSegment.text ).toBe( 'Standalone Work' );
	} );

	it.each( [
		'entry',
		'paper-conference',
		'post',
		'post-weblog',
		'review',
		'review-book',
	] )( 'italicizes the container-title for type "%s"', ( type ) => {
		const citation = createCitation( {
			csl: {
				type,
				title: 'Contained Work',
				'container-title': 'Parent Collection',
			},
			formattedText:
				'Author. "Contained Work." Parent Collection. Publisher, 2024.',
		} );

		const segments = getDisplaySegments( citation );
		const italicSegment = segments.find( ( s ) => s.italic );

		expect( italicSegment ).toBeDefined();
		expect( italicSegment.text ).toBe( 'Parent Collection' );
	} );

	it( 'returns no italic segments for an unrecognized CSL type', () => {
		const citation = createCitation( {
			csl: {
				type: 'personal_communication',
				title: 'Private Note',
			},
			formattedText: 'Author. Private Note. 2024.',
		} );

		const segments = getDisplaySegments( citation );

		expect( segments.every( ( s ) => ! s.italic ) ).toBe( true );
	} );

	it( 'includes a label field on link segments when linkLabel is provided', () => {
		const parts = splitTextIntoLinkParts( 'See https://example.org/foo', {
			linkLabel: 'Some Title',
		} );
		const linkPart = parts.find( ( p ) => p.link );
		expect( linkPart ).toBeDefined();
		expect( linkPart.label ).toBe( 'Some Title' );
	} );

	it( 'omits the label field when no linkLabel option is provided (backward-compatible)', () => {
		const parts = splitTextIntoLinkParts( 'See https://example.org/foo' );
		const linkPart = parts.find( ( p ) => p.link );
		expect( linkPart ).toBeDefined();
		expect( linkPart.label ).toBeUndefined();
	} );

	it( 'does not add label field to non-link segments', () => {
		const parts = splitTextIntoLinkParts(
			'Prefix https://example.org/foo suffix',
			{ linkLabel: 'My Title' }
		);
		const nonLink = parts.filter( ( p ) => ! p.link );
		expect( nonLink.every( ( p ) => ! ( 'label' in p ) ) ).toBe( true );
	} );
} );

describe( 'inline markup', () => {
	it( 'keeps <i> and <em> as italic ranges and drops every other tag', () => {
		expect(
			parseInlineMarkup(
				'A <i>Book</i>, an <EM class="x">Essay</EM>, <b>bold</b> <img src=x onerror=alert(1)>end'
			)
		).toEqual( {
			text: 'A Book, an Essay, bold end',
			ranges: [
				{ start: 2, end: 6 },
				{ start: 11, end: 16 },
			],
		} );
	} );

	it( 'leaves text that only looks like markup alone', () => {
		expect( parseInlineMarkup( 'a < b and b > c, <3' ) ).toEqual( {
			text: 'a < b and b > c, <3',
			ranges: [],
		} );
	} );

	it( 'handles nesting, stray closers, self-closing and unclosed tags', () => {
		expect( parseInlineMarkup( '<i>a <em>b</em> c</i>' ) ).toEqual( {
			text: 'a b c',
			ranges: [ { start: 0, end: 5 } ],
		} );
		expect( parseInlineMarkup( 'a</i> <i/>b' ) ).toEqual( {
			text: 'a b',
			ranges: [],
		} );
		expect( parseInlineMarkup( 'a <i>b c' ) ).toEqual( {
			text: 'a b c',
			ranges: [ { start: 2, end: 5 } ],
		} );
		expect( stripInlineMarkup( undefined ) ).toBe( '' );
	} );

	it( 'renders an <i> title as italics instead of showing the tags', () => {
		// The counterfoil.org case: an Ostrom entry whose stored formatted
		// text and CSL title both carry <i>.
		const citation = {
			csl: {
				type: 'book',
				title: '<i>Governing the Commons</i>',
			},
			formattedText:
				'Ostrom, Elinor. <i>Governing the Commons</i>. Cambridge University Press, 1990.',
			displayOverride: null,
		};

		expect(
			getDisplaySegments( citation, { inlineMarkup: true } )
		).toEqual( [
			{ text: 'Ostrom, Elinor. ', italic: false },
			{ text: 'Governing the Commons', italic: true },
			{ text: '. Cambridge University Press, 1990.', italic: false },
		] );
		expect( getPlainDisplayText( citation ) ).toBe(
			'Ostrom, Elinor. Governing the Commons. Cambridge University Press, 1990.'
		);
		// Without the option, the text is used as stored (the deprecated shape).
		expect(
			getDisplaySegments( citation )
				.map( ( segment ) => segment.text )
				.join( '' )
		).toBe( citation.formattedText );
	} );

	it( 'matches a tagged title against plain formatted text', () => {
		const citation = {
			csl: {
				type: 'book',
				title: 'Growth of <i>Escherichia coli</i> in Soil',
			},
			formattedText:
				'Lee, Kim. Growth of Escherichia coli in Soil. Test Press, 2021.',
			displayOverride: null,
		};

		expect(
			getDisplaySegments( citation, { inlineMarkup: true } )
		).toEqual( [
			{ text: 'Lee, Kim. ', italic: false },
			{ text: 'Growth of Escherichia coli in Soil', italic: true },
			{ text: '. Test Press, 2021.', italic: false },
		] );
	} );

	it( 'reads <i> in a manual display override', () => {
		expect(
			getDisplaySegments(
				{
					csl: { type: 'book', title: 'Ignored' },
					formattedText: 'Ignored.',
					displayOverride: 'Ostrom, E. <em>Governing</em>, 1990.',
				},
				{ inlineMarkup: true }
			)
		).toEqual( [
			{ text: 'Ostrom, E. ', italic: false },
			{ text: 'Governing', italic: true },
			{ text: ', 1990.', italic: false },
		] );
	} );
} );

describe( 'quoted titles', () => {
	const webpage = {
		csl: { type: 'webpage', title: 'Usage Statistics for Drupal Core' },
		formattedText:
			'Drupal.org. “Usage Statistics for Drupal Core.” Accessed October 6, 2026.',
		displayOverride: null,
	};

	it( 'does not italicize a title quoted with punctuation inside the quote', () => {
		expect(
			getDisplaySegments( webpage, { quoteAwareItalics: true } )
		).toEqual( [ { text: webpage.formattedText, italic: false } ] );
		expect(
			getDisplaySegments(
				{
					...webpage,
					formattedText:
						'Lee. "Usage Statistics for Drupal Core,?" 2024.',
				},
				{ quoteAwareItalics: true }
			)
		).toEqual( [
			{
				text: 'Lee. "Usage Statistics for Drupal Core,?" 2024.',
				italic: false,
			},
		] );
	} );

	it( 'still italicizes an unquoted title, and a period alone is no quote', () => {
		const apa = {
			...webpage,
			formattedText:
				'Drupal.org. (2026). Usage Statistics for Drupal Core. https://drupal.org.',
		};

		expect(
			getDisplaySegments( apa, { quoteAwareItalics: true } )[ 1 ]
		).toEqual( { text: 'Usage Statistics for Drupal Core', italic: true } );
	} );

	it( 'italicizes it as before without the option (the pre-1.9.1 shape)', () => {
		expect( getDisplaySegments( webpage )[ 1 ] ).toEqual( {
			text: 'Usage Statistics for Drupal Core',
			italic: true,
		} );
	} );
} );

describe( 'titles stored with straight quotation marks', () => {
	const options = {
		quoteAwareItalics: true,
		urlAwareItalics: true,
		quoteFoldedItalics: true,
	};
	const nelson = {
		csl: {
			type: 'book',
			title: "Ted Nelson's Computer Paradigm, Expressed as One-Liners",
		},
		formattedText:
			'Nelson, Ted. Ted Nelson’s Computer Paradigm, Expressed as One-Liners. Mindful Press, 1999.',
		displayOverride: null,
	};

	it( 'italicizes a book title whose apostrophe citeproc printed curly', () => {
		expect( getDisplaySegments( nelson, options ) ).toEqual( [
			{ text: 'Nelson, Ted. ', italic: false },
			{
				text: 'Ted Nelson’s Computer Paradigm, Expressed as One-Liners',
				italic: true,
			},
			{ text: '. Mindful Press, 1999.', italic: false },
		] );
	} );

	it( 'left it roman without quoteFoldedItalics, as save() did through 1.15.0', () => {
		expect(
			getDisplaySegments( nelson, {
				quoteAwareItalics: true,
				urlAwareItalics: true,
			} )
		).toEqual( [ { text: nelson.formattedText, italic: false } ] );
	} );

	it( 'italicizes a journal name with an apostrophe', () => {
		expect(
			getDisplaySegments(
				{
					csl: {
						type: 'article-journal',
						title: 'Reading Aloud',
						'container-title': "Children's Literature Quarterly",
					},
					formattedText:
						'Moss, Ann. “Reading Aloud.” Children’s Literature Quarterly 12 (2021).',
					displayOverride: null,
				},
				options
			)
		).toEqual( [
			{ text: 'Moss, Ann. “Reading Aloud.” ', italic: false },
			{ text: 'Children’s Literature Quarterly', italic: true },
			{ text: ' 12 (2021).', italic: false },
		] );
	} );

	it( 'matches straight double quotes in a title to curly ones, and curly to straight', () => {
		expect(
			getDisplaySegments(
				{
					csl: { type: 'book', title: 'The "Best" Book' },
					formattedText: 'Ålund, Åsa. The “Best” Book. Test Press.',
					displayOverride: null,
				},
				options
			)
		).toEqual( [
			{ text: 'Ålund, Åsa. ', italic: false },
			{ text: 'The “Best” Book', italic: true },
			{ text: '. Test Press.', italic: false },
		] );
		expect(
			getDisplaySegments(
				{
					csl: { type: 'book', title: 'Writers’ Lives' },
					formattedText: "Lee, Kim. Writers' Lives. Test Press.",
					displayOverride: null,
				},
				options
			)
		).toEqual( [
			{ text: 'Lee, Kim. ', italic: false },
			{ text: "Writers' Lives", italic: true },
			{ text: '. Test Press.', italic: false },
		] );
	} );
	it( 'matches a title as long as the CSL sanitizer accepts', () => {
		const title = "Nelson's paradigm ".repeat( 3600 ).trimEnd();
		const shown = title.replaceAll( "'", '’' );

		expect(
			getDisplaySegments(
				{
					csl: { type: 'book', title },
					formattedText: `Zoë Moss. ${ shown }. Press ’99.`,
					displayOverride: null,
				},
				options
			)
		).toEqual( [
			{ text: 'Zoë Moss. ', italic: false },
			{ text: shown, italic: true },
			{ text: '. Press ’99.', italic: false },
		] );
	} );
} );

describe( 'titles inside URLs', () => {
	const elife = {
		csl: {
			type: 'article-journal',
			title: 'A Study of Cell Signalling',
			'container-title': 'eLife',
			DOI: '10.7554/eLife.83254',
		},
		formattedText:
			'Kim, Lee. “A Study of Cell Signalling.” eLife 12 (2023): e83254. https://doi.org/10.7554/eLife.83254.',
		displayOverride: null,
	};
	const options = { quoteAwareItalics: true, urlAwareItalics: true };

	it( 'italicizes the journal name, not its last occurrence inside the DOI link', () => {
		expect( getDisplaySegments( elife, options ) ).toEqual( [
			{ text: 'Kim, Lee. “A Study of Cell Signalling.” ', italic: false },
			{ text: 'eLife', italic: true },
			{
				text: ' 12 (2023): e83254. https://doi.org/10.7554/eLife.83254.',
				italic: false,
			},
		] );
	} );

	it( 'leaves a title that only occurs inside a URL unitalicized', () => {
		expect(
			getDisplaySegments(
				{
					...elife,
					formattedText:
						'Kim, Lee. 2023. https://doi.org/10.7554/eLife.83254.',
				},
				options
			)
		).toEqual( [
			{
				text: 'Kim, Lee. 2023. https://doi.org/10.7554/eLife.83254.',
				italic: false,
			},
		] );
	} );

	it( 'italicizes inside the URL as before without the option (the pre-1.10.0 shape)', () => {
		const segments = getDisplaySegments( elife, {
			quoteAwareItalics: true,
		} );

		expect( segments.at( -2 ) ).toEqual( { text: 'eLife', italic: true } );
		expect( segments.at( -1 ) ).toEqual( {
			text: '.83254.',
			italic: false,
		} );
	} );
} );

describe( 'getDisplaySegments journal abbreviations', () => {
	const citation = ( formattedText, type = 'article-journal' ) => ( {
		id: 'green',
		formattedText,
		csl: {
			type,
			title: 'Metadata Drift',
			'container-title': 'Journal of Library Systems',
			'container-title-short': 'J. Libr. Syst.',
		},
	} );
	const italics = ( entry, options = { shortContainerItalics: true } ) =>
		getDisplaySegments( entry, options )
			.filter( ( segment ) => segment.italic )
			.map( ( segment ) => segment.text );

	it( 'italicizes the abbreviation IEEE prints', () => {
		const ieee = citation(
			'S. Green, “Metadata Drift,” J. Libr. Syst., vol. 27, 2020.'
		);

		expect( italics( ieee ) ).toEqual( [ 'J. Libr. Syst.' ] );
		// Through 1.17.0 save() left it roman.
		expect( italics( ieee, {} ) ).toEqual( [] );
	} );

	it( 'finds the abbreviation without periods, as Vancouver prints it', () => {
		expect(
			italics(
				citation( 'Green S. Metadata Drift. J Libr Syst. 2020;27.' )
			)
		).toEqual( [ 'J Libr Syst' ] );
	} );

	it( "reads an abbreviation stored under Zotero's name", () => {
		const stored = citation(
			'Green S. Metadata Drift. J Libr Syst. 2020.'
		);
		delete stored.csl[ 'container-title-short' ];
		stored.csl.journalAbbreviation = 'J. Libr. Syst.';

		expect( italics( stored ) ).toEqual( [ 'J Libr Syst' ] );
	} );

	it( 'prefers the full title, and ignores types without a container', () => {
		expect(
			italics(
				citation(
					'Green S. Metadata Drift. Journal of Library Systems.'
				)
			)
		).toEqual( [ 'Journal of Library Systems' ] );
		expect(
			italics(
				citation( 'Green S. Metadata Drift. J. Libr. Syst.', 'book' )
			)
		).toEqual( [ 'Metadata Drift' ] );
	} );
} );

describe( 'getDisplaySegments sentence-case titles', () => {
	const book = ( formattedText ) => ( {
		id: 'borges',
		formattedText,
		csl: { type: 'book', title: 'The Garden of Forking Paths' },
	} );
	const italics = ( entry, options = { caseFoldedItalics: true } ) =>
		getDisplaySegments( entry, options )
			.filter( ( segment ) => segment.italic )
			.map( ( segment ) => segment.text );

	it( 'finds a title the style printed in sentence case', () => {
		const apa = book(
			'Borges, J. L. (1941). The garden of forking paths.'
		);

		expect( italics( apa ) ).toEqual( [ 'The garden of forking paths' ] );
		// Through 1.17.0 save() left it roman.
		expect( italics( apa, {} ) ).toEqual( [] );
	} );

	it( 'prefers the title as stored', () => {
		expect(
			italics(
				book(
					'Borges. The garden of forking paths: The Garden of Forking Paths.'
				)
			)
		).toEqual( [ 'The Garden of Forking Paths' ] );
	} );

	it( 'folds quotation marks and case together', () => {
		expect(
			italics(
				{
					id: 'o',
					formattedText: 'Smith, A. (2020). O’Brien’s garden.',
					csl: { type: 'book', title: "O'Brien's Garden" },
				},
				{ caseFoldedItalics: true, quoteFoldedItalics: true }
			)
		).toEqual( [ 'O’Brien’s garden' ] );
	} );
} );

describe( 'getDisplaySegments title at the start of a URL', () => {
	it( 'stops when the only match, at the start, is inside a URL', () => {
		const citation = {
			id: 'url',
			formattedText: 'https://example.org/report. Retrieved 2024.',
			csl: { type: 'webpage', title: 'HTTPS://Example.org/Report' },
		};

		expect(
			getDisplaySegments( citation, {
				urlAwareItalics: true,
				caseFoldedItalics: true,
			} ).some( ( segment ) => segment.italic )
		).toBe( false );
	} );
} );

describe( 'getDisplaySegments reviewed titles', () => {
	const review = ( type, formattedText ) => ( {
		id: 'jacobs',
		formattedText,
		csl: {
			type,
			title: 'The Muchness of Madonna',
			'reviewed-title': 'Madonna: A Rebel Life',
			'container-title': 'New York Times',
		},
	} );
	const italics = ( entry, options ) =>
		getDisplaySegments( entry, options )
			.filter( ( segment ) => segment.italic )
			.map( ( segment ) => segment.text );
	const chicago =
		'Jacobs, Alexandra. “The Muchness of Madonna.” Review of Madonna: A Rebel Life, by Mary Gabriel. New York Times, October 8, 2023.';

	it( 'italicizes the reviewed title beside the periodical', () => {
		expect(
			italics( review( 'review-book', chicago ), {
				reviewedTitleItalics: true,
			} )
		).toEqual( [ 'Madonna: A Rebel Life', 'New York Times' ] );
		expect(
			italics( review( 'review', chicago ), {
				reviewedTitleItalics: true,
			} )
		).toEqual( [ 'Madonna: A Rebel Life', 'New York Times' ] );
		// Through 1.21.0 save() left it roman.
		expect( italics( review( 'review-book', chicago ), {} ) ).toEqual( [
			'New York Times',
		] );
	} );

	it( 'finds a reviewed title the style printed in sentence case', () => {
		expect(
			italics(
				review(
					'review-book',
					'Jacobs, A. (2023, October 8). The muchness of madonna [Review of the book Madonna: A rebel life, by M. Gabriel]. New York Times.'
				),
				{ reviewedTitleItalics: true, caseFoldedItalics: true }
			)
		).toEqual( [ 'Madonna: A rebel life', 'New York Times' ] );
	} );

	it( 'leaves a stray reviewed title on another type roman', () => {
		expect(
			italics( review( 'article-newspaper', chicago ), {
				reviewedTitleItalics: true,
			} )
		).toEqual( [ 'New York Times' ] );
	} );
} );
