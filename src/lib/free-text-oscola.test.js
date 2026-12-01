import { parseOscolaCitation, parseOscolaNames } from './free-text-oscola';
import { parseFreeTextCitation } from './free-text-parser';

/**
 * The record `parseOscolaCitation()` returns for an input, or null.
 *
 * @param {string} input Citation.
 * @return {Object|null} CSL-JSON.
 */
const read = ( input ) => parseOscolaCitation( input )?.csl ?? null;

describe( 'parseOscolaNames', () => {
	it( 'reads bibliography names, surname first', () => {
		expect( parseOscolaNames( 'Hughes R, Iqbal O and Jensen L' ) ).toEqual(
			[
				{ family: 'Hughes', given: 'R' },
				{ family: 'Iqbal', given: 'O' },
				{ family: 'Jensen', given: 'L' },
			]
		);
		expect( parseOscolaNames( 'Kim J-W and others' ) ).toEqual( [
			{ family: 'Kim', given: 'J-W' },
			{ literal: 'et al.' },
		] );
	} );

	it( 'reads footnote names, given name first', () => {
		expect( parseOscolaNames( 'Chidi Okafor and Anna Lindqvist' ) ).toEqual(
			[
				{ given: 'Chidi', family: 'Okafor' },
				{ given: 'Anna', family: 'Lindqvist' },
			]
		);
		expect( parseOscolaNames( 'HLA Hart' ) ).toEqual( [
			{ given: 'HLA', family: 'Hart' },
		] );
	} );

	it( 'reads dotted initials, up to four', () => {
		expect( parseOscolaNames( 'H. L. A. Hart' ) ).toEqual( [
			{ given: 'H. L. A.', family: 'Hart' },
		] );
		expect( parseOscolaNames( 'J. R. R. R. Tolkien' ) ).toEqual( [
			{ given: 'J. R. R. R.', family: 'Tolkien' },
		] );
	} );

	it( 'reads a long run of initials without backtracking (#327)', () => {
		// 801 initials took about 9 seconds before the run was bounded.
		const input = `${ 'A. '.repeat( 801 ).trim() }, ‘Title’ (2001) 12 LQR 34`;
		const start = Date.now();

		parseFreeTextCitation( input, { styleKey: 'apa-7' } );

		expect( Date.now() - start ).toBeLessThan( 1000 );
	} );

	it( 'reads an organization', () => {
		expect( parseOscolaNames( 'National Library Council' ) ).toEqual( [
			{ literal: 'National Library Council' },
		] );
		expect( parseOscolaNames( 'WordPress.org' ) ).toEqual( [
			{ literal: 'WordPress.org' },
		] );
	} );

	it( 'reads one plain word as an organization only when asked', () => {
		expect( parseOscolaNames( 'Seton' ) ).toEqual( [] );
		expect( parseOscolaNames( 'Mozilla', { allowOneWord: true } ) ).toEqual(
			[ { literal: 'Mozilla' } ]
		);
	} );
} );

describe( 'parseOscolaCitation', () => {
	it( 'reads a book with an edition', () => {
		expect(
			read(
				'Alvarez MI, The Architecture of Small Libraries (3rd edn, Northfield University Press 2019)'
			)
		).toEqual( {
			type: 'book',
			title: 'The Architecture of Small Libraries',
			author: [ { family: 'Alvarez', given: 'MI' } ],
			edition: '3',
			publisher: 'Northfield University Press',
			issued: { 'date-parts': [ [ 2019 ] ] },
		} );
	} );

	it( 'reads a footnote-form book and ignores its pinpoint', () => {
		expect(
			read( 'HLA Hart, Punishment and Responsibility (OUP 1968) 12' )
		).toEqual( {
			type: 'book',
			title: 'Punishment and Responsibility',
			author: [ { given: 'HLA', family: 'Hart' } ],
			publisher: 'OUP',
			issued: { 'date-parts': [ [ 1968 ] ] },
		} );
	} );

	it( 'reads a translator and an edited book', () => {
		expect(
			read(
				'Ferreira JP, The Garden of Forking Paths (Helen Wright tr, Meridian Books 2015)'
			).translator
		).toEqual( [ { given: 'Helen', family: 'Wright' } ] );
		expect(
			read(
				'Okafor C and Lindqvist A (eds), Essays on Classification (Delta Academic 2018)'
			)
		).toEqual( {
			type: 'book',
			title: 'Essays on Classification',
			editor: [
				{ family: 'Okafor', given: 'C' },
				{ family: 'Lindqvist', given: 'A' },
			],
			publisher: 'Delta Academic',
			issued: { 'date-parts': [ [ 2018 ] ] },
		} );
	} );

	it( 'reads a book with no author', () => {
		expect( read( 'A Handbook of Bookbinding (Guild Press)' ) ).toEqual( {
			type: 'book',
			title: 'A Handbook of Bookbinding',
			publisher: 'Guild Press',
		} );
	} );

	it( 'reads journal articles, round and square bracketed', () => {
		expect(
			read(
				'Green S, ‘Metadata Drift in Institutional Repositories’ (2020) 27 Journal of Library Systems 97'
			)
		).toEqual( {
			type: 'article-journal',
			title: 'Metadata Drift in Institutional Repositories',
			author: [ { family: 'Green', given: 'S' } ],
			'container-title': 'Journal of Library Systems',
			issued: { 'date-parts': [ [ 2020 ] ] },
			volume: '27',
			page: '97',
		} );
		expect(
			read(
				"Ashworth A, 'Testing Fidelity to Legal Values' [2000] Crim LR 225, 230"
			)
		).toEqual( {
			type: 'article-journal',
			title: 'Testing Fidelity to Legal Values',
			author: [ { family: 'Ashworth', given: 'A' } ],
			'container-title': 'Crim LR',
			issued: { 'date-parts': [ [ 2000 ] ] },
			page: '225',
		} );
	} );

	it( 'keeps an apostrophe inside a quoted title', () => {
		expect(
			read(
				'Smith J, ‘Hart’s Concept of Law’ (2001) 21(3) Legal Studies 400'
			)
		).toMatchObject( {
			title: 'Hart’s Concept of Law',
			volume: '21',
			issue: '3',
		} );
	} );

	it( 'reads a chapter with editors given name first', () => {
		expect(
			read(
				'Dubois C, ‘Indexing the Infinite’ in Chidi Okafor and Anna Lindqvist (eds), Essays on Classification (Delta Academic 2018) 45'
			)
		).toEqual( {
			type: 'chapter',
			title: 'Indexing the Infinite',
			author: [ { family: 'Dubois', given: 'C' } ],
			editor: [
				{ given: 'Chidi', family: 'Okafor' },
				{ given: 'Anna', family: 'Lindqvist' },
			],
			'container-title': 'Essays on Classification',
			publisher: 'Delta Academic',
			issued: { 'date-parts': [ [ 2018 ] ] },
			page: '45',
		} );
	} );

	it( 'reads a newspaper article with a link', () => {
		expect(
			read(
				'Tanaka E, ‘The Return of the Card Catalogue’ The Atlantic Review (15 March 2021) https://example.com/magazine/card-catalogue'
			)
		).toEqual( {
			type: 'article-newspaper',
			title: 'The Return of the Card Catalogue',
			author: [ { family: 'Tanaka', given: 'E' } ],
			'container-title': 'The Atlantic Review',
			issued: { 'date-parts': [ [ 2021, 3, 15 ] ] },
			URL: 'https://example.com/magazine/card-catalogue',
		} );
	} );

	it( 'reads a reference work entry', () => {
		expect( read( '‘Isnād’ Encyclopaedia Britannica' ) ).toEqual( {
			type: 'entry-encyclopedia',
			title: 'Isnād',
			'container-title': 'Encyclopaedia Britannica',
		} );
		expect(
			read(
				'Mark JJ, ‘Ancient Egyptian Vizier’ World History Encyclopedia (2017)'
			)
		).toMatchObject( {
			type: 'entry-encyclopedia',
			issued: { 'date-parts': [ [ 2017 ] ] },
		} );
	} );

	it( 'reads a web page with an angle-bracketed link and access date', () => {
		expect(
			read(
				"Doe J, 'A Blog Post' (Legal Blog, 3 March 2019) <https://example.com/post> accessed 4 March 2019"
			)
		).toEqual( {
			type: 'webpage',
			title: 'A Blog Post',
			author: [ { family: 'Doe', given: 'J' } ],
			'container-title': 'Legal Blog',
			issued: { 'date-parts': [ [ 2019, 3, 3 ] ] },
			URL: 'https://example.com/post',
			accessed: { 'date-parts': [ [ 2019, 3, 4 ] ] },
		} );
	} );

	it( 'reads a thesis, a preprint, and a conference paper', () => {
		expect(
			read(
				"Brown J, 'Law and Order' (DPhil thesis, University of Oxford 2010)"
			)
		).toMatchObject( {
			type: 'thesis',
			genre: 'DPhil thesis',
			publisher: 'University of Oxford',
		} );
		expect(
			read(
				'Young G and Zhao W, ‘Learning Citation Formats from Examples’ (arXiv 2024) https://doi.org/10.48550/arXiv.2401.01234'
			)
		).toMatchObject( {
			type: 'article',
			genre: 'Preprint',
			publisher: 'arXiv',
			DOI: '10.48550/arXiv.2401.01234',
		} );
		expect(
			read(
				'Weber J and Xu L, ‘Fast Deduplication of Bibliographic Records’ (Proceedings of the Conference on Digital Libraries, ACM 2019)'
			)
		).toMatchObject( {
			type: 'paper-conference',
			'container-title':
				'Proceedings of the Conference on Digital Libraries',
			publisher: 'ACM',
		} );
	} );

	it( 'reads software with a version', () => {
		expect(
			read(
				'WordPress.org, Migrate to WordPress.com (version 1.0) https://wordpress.org/plugins/wpcom-migration/ accessed 24 November 2026'
			)
		).toMatchObject( {
			type: 'software',
			title: 'Migrate to WordPress.com',
			version: '1.0',
			author: [ { literal: 'WordPress.org' } ],
		} );
	} );

	it.each( [
		// Chicago notes: a colon, or a comma before the year.
		[ 'Jane Smith, The Book (London: Boyars, 1997), 12.' ],
		[ 'Jane Smith, The Book (Boyars, 1997)' ],
		// Cases and legislation are out of scope.
		[ 'R v Smith [2001] UKHL 1' ],
		[ 'Human Rights Act 1998, s 3' ],
		// Reviews.
		[
			'Brody R, ‘A Bomb in the Desert’ (review of Oppenheimer) The New Yorker (21 July 2023)',
		],
		// Another style's names and full stops.
		[
			'Seton, M., Gaina, C., 2009, Mid-Cretaceous seafloor spreading pulse: fact or fiction?, Geology, 37, 687-690. (JIF 4.3)',
		],
		[
			'R. Bojanc, A quantitative model for information-security risk management, Eng Manag J, 25 (2013) 25-37.',
		],
		[
			'Branca Martins da Cruz, The Constitutional Right, in CONSTITUTIONAL RIGHTS (2009)',
		],
		// A full stop inside the quotation marks is MLA's or Chicago's.
		[
			'“Metaphor.” Oxford English Dictionary. Oxford University Press, 1992. Web. Accessed 29 Nov. 2011.',
		],
	] )( 'declines %s', ( input ) => {
		expect( parseOscolaCitation( input ) ).toBeNull();
	} );

	it( 'runs first with the OSCOLA hint, through the parser', () => {
		expect(
			parseFreeTextCitation(
				'Hart HLA, Punishment and Responsibility (OUP 1968)',
				{ styleKey: 'oscola' }
			)
		).toEqual( {
			csl: expect.objectContaining( {
				type: 'book',
				publisher: 'OUP',
			} ),
			confidence: 'low',
		} );
	} );
} );
