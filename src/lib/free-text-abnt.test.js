import {
	parseAbntCitation,
	parseAbntDate,
	readAbntNames,
	toNameCase,
} from './free-text-abnt';
import { parseFreeTextCitation } from './free-text-parser';

/**
 * The record `parseAbntCitation()` returns for an input, or null.
 *
 * @param {string} input Citation.
 * @return {Object|null} CSL-JSON.
 */
const read = ( input ) => parseAbntCitation( input )?.csl ?? null;

describe( 'toNameCase', () => {
	it.each( [
		[ 'ALVAREZ', 'Alvarez' ],
		[ 'GARCÍA MÁRQUEZ', 'García Márquez' ],
		[ "O'BRIEN", "O'Brien" ],
		[ 'SILVA DA COSTA', 'Silva da Costa' ],
		[ 'MacFarlane', 'MacFarlane' ],
	] )( '%s → %s', ( text, expected ) => {
		expect( toNameCase( text ) ).toBe( expected );
	} );

	it( 'keeps short acronyms in organizations when asked', () => {
		expect(
			toNameCase( 'ACM SPECIAL INTEREST GROUP', { keepAcronyms: true } )
		).toBe( 'ACM Special Interest Group' );
	} );
} );

describe( 'parseAbntDate', () => {
	it.each( [
		[ '2019', [ 2019 ] ],
		[ 'abr. 2020', [ 2020, 4 ] ],
		[ '15 mar. 2021', [ 2021, 3, 15 ] ],
		[ 'maio 2015', [ 2015, 5 ] ],
		[ 'set./dez. 2007', [ 2007, 9 ] ],
		[ '[ca. 2019]', [ 2019 ] ],
		[ '1962a', [ 1962 ] ],
	] )( '%s', ( text, parts ) => {
		expect( parseAbntDate( text ) ).toEqual( { 'date-parts': [ parts ] } );
	} );

	it( 'rejects what is not a date', () => {
		expect( parseAbntDate( 'Atlas' ) ).toBeUndefined();
		expect( parseAbntDate( 'foo. 2020' ) ).toBeUndefined();
		expect( parseAbntDate( '12 2020' ) ).toBeUndefined();
	} );
} );

describe( 'readAbntNames', () => {
	it( 'reads surnames in capitals, joined by semicolons', () => {
		expect(
			readAbntNames( 'SILVA, José da; SOUZA, Maria. Estudo.' )
		).toEqual( {
			names: [
				{ family: 'Silva', given: 'José da' },
				{ family: 'Souza', given: 'Maria' },
			],
			editors: false,
			rest: 'Estudo.',
		} );
	} );

	it( 'ends a name at an initial unless a word closes it', () => {
		expect( readAbntNames( 'SMITH, J. The Title.' ).names ).toEqual( [
			{ family: 'Smith', given: 'J.' },
		] );
		expect(
			readAbntNames( 'FENSHAM, F. Charles. Widow, Orphan.' ).names
		).toEqual( [ { family: 'Fensham', given: 'F. Charles' } ] );
	} );

	it( 'reads et al. and an editor role', () => {
		expect( readAbntNames( 'KIM, Ji-woo et al. Title.' ).names ).toEqual( [
			{ family: 'Kim', given: 'Ji-woo' },
			{ literal: 'et al.' },
		] );
		expect(
			readAbntNames( 'OKAFOR, Chidi; LINDQVIST, Anna (org.). Essays.' )
				.editors
		).toBe( true );
	} );

	it( 'reads an organization in capitals, but not initials', () => {
		expect(
			readAbntNames( 'OPEN RESEARCH ALLIANCE. Guide.' ).names
		).toEqual( [ { literal: 'Open Research Alliance' } ] );
		expect( readAbntNames( 'M. C. Speer, L. H. Yamaoka. Title.' ) ).toBe(
			null
		);
		expect( readAbntNames( 'S.J. Anderson. Title.' ) ).toBe( null );
	} );
} );

describe( 'parseAbntCitation', () => {
	it( 'reads a book with an edition', () => {
		expect(
			read(
				'ALVAREZ, Marta Inés. The Architecture of Small Libraries. 3. ed. Chicago: Northfield University Press, 2019.'
			)
		).toEqual( {
			type: 'book',
			title: 'The Architecture of Small Libraries',
			author: [ { family: 'Alvarez', given: 'Marta Inés' } ],
			edition: '3',
			publisher: 'Northfield University Press',
			'publisher-place': 'Chicago',
			issued: { 'date-parts': [ [ 2019 ] ] },
		} );
	} );

	it( 'reads a translator, series, page count, and ISBN', () => {
		expect(
			read(
				'GARCÍA MÁRQUEZ, Gabriel. Cem anos de solidão. Tradução de Eliane Zagury. 5. ed. Rio de Janeiro: Record, 2009. 448 p. (Coleção Grandes Romances, 3). ISBN 978-85-01-01234-5.'
			)
		).toEqual( {
			type: 'book',
			title: 'Cem anos de solidão',
			author: [ { family: 'García Márquez', given: 'Gabriel' } ],
			translator: [ { given: 'Eliane', family: 'Zagury' } ],
			edition: '5',
			publisher: 'Record',
			'publisher-place': 'Rio de Janeiro',
			issued: { 'date-parts': [ [ 2009 ] ] },
			'number-of-pages': '448',
			'collection-title': 'Coleção Grandes Romances',
			'collection-number': '3',
			ISBN: '9788501012345',
		} );
	} );

	it( 'reads an edited book', () => {
		expect(
			read(
				'OKAFOR, Chidi; LINDQVIST, Anna (org.). Essays on Classification. Oxford: Delta Academic, 2018.'
			)
		).toMatchObject( {
			type: 'book',
			editor: [
				{ family: 'Okafor', given: 'Chidi' },
				{ family: 'Lindqvist', given: 'Anna' },
			],
		} );
	} );

	it( 'reads a chapter', () => {
		expect(
			read(
				'DUBOIS, Claire. Indexing the Infinite. In: OKAFOR, Chidi; LINDQVIST, Anna (org.). Essays on Classification. Oxford: Delta Academic, 2018. p. 45-67.'
			)
		).toEqual( {
			type: 'chapter',
			title: 'Indexing the Infinite',
			author: [ { family: 'Dubois', given: 'Claire' } ],
			editor: [
				{ family: 'Okafor', given: 'Chidi' },
				{ family: 'Lindqvist', given: 'Anna' },
			],
			'container-title': 'Essays on Classification',
			publisher: 'Delta Academic',
			'publisher-place': 'Oxford',
			issued: { 'date-parts': [ [ 2018 ] ] },
			page: '45-67',
		} );
	} );

	it( 'reads a conference paper with no place', () => {
		expect(
			read(
				'DEVLIN, Jacob et al. BERT. In: Proceedings of the 2019 Conference. [S. l.]: Association for Computational Linguistics, 2019. p. 4171-4186.'
			)
		).toEqual( {
			type: 'paper-conference',
			title: 'BERT',
			author: [
				{ family: 'Devlin', given: 'Jacob' },
				{ literal: 'et al.' },
			],
			'container-title': 'Proceedings of the 2019 Conference',
			publisher: 'Association for Computational Linguistics',
			issued: { 'date-parts': [ [ 2019 ] ] },
			page: '4171-4186',
		} );
	} );

	it( 'reads a journal article with a DOI', () => {
		expect(
			read(
				'GREEN, Samuel. Metadata Drift in Institutional Repositories. Journal of Library Systems, v. 27, n. 2, p. 97-111, abr. 2020. DOI: https://doi.org/10.1234/jls.2020.0027.'
			)
		).toEqual( {
			type: 'article-journal',
			title: 'Metadata Drift in Institutional Repositories',
			author: [ { family: 'Green', given: 'Samuel' } ],
			'container-title': 'Journal of Library Systems',
			volume: '27',
			issue: '2',
			page: '97-111',
			issued: { 'date-parts': [ [ 2020, 4 ] ] },
			DOI: '10.1234/jls.2020.0027',
		} );
	} );

	it( 'reads a page range spaced around its dash', () => {
		expect(
			read(
				'SMITH, Ana. Estudo. Revista de Coisas, v. 12, n. 3, p. 34 - 43, 2001.'
			).page
		).toBe( '34-43' );
	} );

	it( 'declines long label runs quickly (no catastrophic backtracking)', () => {
		const input =
			'SMITH, Ana. T. a, v.' + '!-!, n.'.repeat( 5000 ) + '\u0001';
		const start = Date.now();

		expect( parseAbntCitation( input ) ).toBeNull();
		expect( Date.now() - start ).toBeLessThan( 1000 );
	} );

	it( 'keeps an abbreviated journal whole and reads its place', () => {
		expect(
			read(
				'SMITH, João. Estudo das coisas. Rev. Bras. Educ., Rio de Janeiro, v. 12, n. 3, p. 34-43, 2001.'
			)
		).toMatchObject( {
			title: 'Estudo das coisas',
			'container-title': 'Rev. Bras. Educ.',
			'publisher-place': 'Rio de Janeiro',
		} );
	} );

	it( 'reads a work with no author, its first word in capitals', () => {
		expect(
			read(
				'ESTUDO das coisas. Revista de Coisas, v. 12, n. 3, p. 34-43, set. 2001.'
			)
		).toMatchObject( {
			type: 'article-journal',
			title: 'Estudo das coisas',
		} );
	} );

	it( 'reads a magazine article and a web page', () => {
		expect(
			read(
				'TANAKA, Emi. The Return of the Card Catalogue. The Atlantic Review, 15 mar. 2021. Disponível em: https://example.com/magazine/card-catalogue.'
			)
		).toMatchObject( {
			type: 'article-magazine',
			'container-title': 'The Atlantic Review',
			issued: { 'date-parts': [ [ 2021, 3, 15 ] ] },
			URL: 'https://example.com/magazine/card-catalogue',
		} );
		expect(
			read(
				'About the Collection. Museum of Printed Books, [s. d.]. Disponível em: https://example.org/about. Acesso em: 14 fev. 2025.'
			)
		).toEqual( {
			type: 'webpage',
			title: 'About the Collection',
			'container-title': 'Museum of Printed Books',
			URL: 'https://example.org/about',
			accessed: { 'date-parts': [ [ 2025, 2, 14 ] ] },
		} );
	} );

	it( 'reads a thesis', () => {
		expect(
			read(
				'VARGA, Dóra. Controle de autoridade. 2017. 210 f. Tese (Doutorado em Ciência da Informação) – Universidade de São Paulo, São Paulo, 2017.'
			)
		).toEqual( {
			type: 'thesis',
			title: 'Controle de autoridade',
			author: [ { family: 'Varga', given: 'Dóra' } ],
			genre: 'Tese (Doutorado em Ciência da Informação)',
			publisher: 'Universidade de São Paulo',
			'publisher-place': 'São Paulo',
			issued: { 'date-parts': [ [ 2017 ] ] },
		} );
	} );

	it( 'reads a preprint, a report number, and software', () => {
		expect(
			read(
				'YOUNG, Grace; ZHAO, Wei. Learning Citation Formats from Examples. arXiv, 2024. Preprint.'
			)
		).toMatchObject( { type: 'article', genre: 'Preprint' } );
		expect(
			read(
				'NATIONAL LIBRARY COUNCIL. State of Open Metadata. Washington, DC: National Library Council, 2020. (NLC-2020-4).'
			)
		).toMatchObject( {
			author: [ { literal: 'National Library Council' } ],
			'publisher-place': 'Washington, DC',
			number: 'NLC-2020-4',
		} );
		expect(
			read(
				'MACFARLANE, John. Pandoc. Versão 3.1.11. [S. l.]: Pandoc, 2024. Disponível em: https://github.com/jgm/pandoc. Acesso em: 24 nov. 2026.'
			)
		).toMatchObject( {
			type: 'software',
			version: '3.1.11',
			publisher: 'Pandoc',
		} );
	} );

	it.each( [
		// Reviews and legal documents are not read.
		[
			'BRODY, Richard. A Bomb in the Desert. Resenha da obra: Oppenheimer. The New Yorker, 21 jul. 2023.',
		],
		[ 'Smith v Jones. UKSC 12, 2019.' ],
		// No ABNT names and no ABNT marks: another style's citation.
		[
			'W. H. Enright. Improving the efficiency of matrix operations. ACM Trans. Math. Softw., 4(2), 127-136, June 1978.',
		],
		[
			'Lund, C. E., Roberts, R.G. and Lindgren, J., Deep crustal structure. In: Boden, A., eds., Deep Drilling, v. 1, Springer-Verlag, New York, pp. 355-364. 1988.',
		],
		// A chapter that does not read is not read as a book.
		[ 'SMITH, Ana. Capítulo. In: Livro sem data.' ],
	] )( 'declines %s', ( input ) => {
		expect( parseAbntCitation( input ) ).toBeNull();
	} );

	it( 'reads a surname in capitals first in any bibliography', () => {
		// Without this, a Chicago book pattern keeps "17. ed. Rio de
		// Janeiro: Paz e Terra" as the publisher.
		expect(
			parseFreeTextCitation(
				'FREIRE, Paulo. Pedagogia do oprimido. 17. ed. Rio de Janeiro: Paz e Terra, 1987.',
				{ styleKey: 'chicago-notes-bibliography' }
			)?.csl
		).toMatchObject( {
			author: [ { family: 'Freire', given: 'Paulo' } ],
			edition: '17',
			publisher: 'Paz e Terra',
			'publisher-place': 'Rio de Janeiro',
		} );
	} );

	it( 'runs first with the ABNT hint, through the parser', () => {
		expect(
			parseFreeTextCitation(
				'SMITH, João. Estudo das coisas. Revista de Coisas, v. 12, n. 3, p. 34-43, 2001.',
				{ styleKey: 'abnt' }
			)
		).toEqual( {
			csl: expect.objectContaining( {
				type: 'article-journal',
				volume: '12',
			} ),
			confidence: 'low',
		} );
	} );
} );
