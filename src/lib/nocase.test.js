/**
 * Case protection: BibTeX braces import as CSL-JSON's
 * `<span class="nocase">`, the sanitizer keeps only that span, and every
 * reader but CSL-JSON output sees the plain title.
 */
import { buildCoins } from './coins';
import { validateAndSanitizeCsl } from './csl-sanitize';
import { findDuplicateCitation } from './deduplicate';
import {
	buildBibtexExportContent,
	cslToRisEntry,
	getCitationExportBasename,
} from './export';
import { getDisplaySegments } from './formatting';
import { cslToJsonLd } from './jsonld';
import { markBibtexCaseProtection } from './bibtex-fields';
import { stripNocase, withoutNocase } from './nocase';
import { parsePastedInput } from './parser';
import { sortCitations } from './sorter';

jest.mock( '@wordpress/api-fetch', () => jest.fn() );

const MADONNA = 'The Muchness of <span class="nocase">Madonna</span>';

const madonna = {
	type: 'book',
	title: MADONNA,
	author: [ { family: 'Jacobs', given: 'Alexandra' } ],
	publisher: 'P',
	issued: { 'date-parts': [ [ 2023 ] ] },
};

async function importTitle( bibtex ) {
	const result = await parsePastedInput( bibtex );

	expect( result.errors ).toEqual( [] );

	return result.entries[ 0 ].csl.title;
}

describe( 'stripNocase() and withoutNocase()', () => {
	it( 'drop the span and keep its text', () => {
		expect( stripNocase( MADONNA ) ).toBe( 'The Muchness of Madonna' );
		expect( stripNocase( 'Plain' ) ).toBe( 'Plain' );
		expect( stripNocase( undefined ) ).toBeUndefined();
	} );

	it( 'return the same item when there is nothing to strip', () => {
		const plain = { type: 'book', title: 'Plain' };

		expect( withoutNocase( plain ) ).toBe( plain );
		expect( withoutNocase( madonna ) ).toEqual( {
			...madonna,
			title: 'The Muchness of Madonna',
		} );
		expect( madonna.title ).toBe( MADONNA );
	} );
} );

describe( 'BibTeX import', () => {
	it( 'turns braces around a word into a nocase span', async () => {
		expect(
			await importTitle(
				'@book{a, title = {The Muchness of {Madonna}}, author = {Jacobs, Alexandra}, year = {2023}, publisher = {P}}'
			)
		).toBe( MADONNA );
	} );

	it( 'protects phrases, decodes TeX inside them, and leaves commands alone', async () => {
		expect(
			await importTitle(
				'@book{a, title = {A {NASA} Story of {Velvet Underground} in {{\\"O}sterreich}, {\\"O}l, and \\textit{Procolophon}}, year = {2023}}'
			)
		).toBe(
			'A <span class="nocase">NASA</span> Story of <span class="nocase">Velvet Underground</span> in <span class="nocase">Österreich</span>, Öl, and Procolophon'
		);
	} );

	it( 'reads quoted values and the book title too', async () => {
		const result = await parsePastedInput(
			'@incollection{a, title = "On {Paris}", booktitle = {Essays on {Rome}}, year = {2023}}'
		);

		expect( result.entries[ 0 ].csl ).toMatchObject( {
			title: 'On <span class="nocase">Paris</span>',
			'container-title': 'Essays on <span class="nocase">Rome</span>',
		} );
	} );

	it( 'treats braces around the whole title as no protection', async () => {
		expect(
			await importTitle(
				'@book{a, title = {{The Muchness of {Madonna}}}, year = {2023}}'
			)
		).toBe( MADONNA );
	} );

	it( 'changes only title fields', () => {
		const entry =
			'@book{a, note = {A {B} c}, title = {A {B} c}, year = {2023}}';

		expect( markBibtexCaseProtection( entry ) ).toBe(
			'@book{a, note = {A {B} c}, title = {A B c}, year = {2023}}'
		);
	} );
} );

describe( 'validateAndSanitizeCsl()', () => {
	it( 'keeps the exact nocase span in title fields and strips other markup', () => {
		const csl = validateAndSanitizeCsl( {
			type: 'chapter',
			title: '<b>A</b> <span class="nocase" onclick="x()">B</span> <span class="nocase"><i>C</i></span> <span class="nocase">D</span>',
			'container-title': 'Essays on <span class="nocase">Rome</span>',
			publisher: 'Press <span class="nocase">Ltd</span>',
		} );

		expect( csl.title ).toBe( 'A B C <span class="nocase">D</span>' );
		expect( csl[ 'container-title' ] ).toBe(
			'Essays on <span class="nocase">Rome</span>'
		);
		expect( csl.publisher ).toBe( 'Press Ltd' );
	} );
} );

describe( 'readers', () => {
	const citation = {
		id: 'madonna',
		csl: madonna,
		formattedText: 'Jacobs, A. (2023). The muchness of Madonna. P.',
	};

	it( 'find the italic title in sentence-case text', () => {
		expect(
			getDisplaySegments( citation, { caseFoldedItalics: true } )
		).toEqual( [
			{ text: 'Jacobs, A. (2023). ', italic: false },
			{ text: 'The muchness of Madonna', italic: true },
			{ text: '. P.', italic: false },
		] );
	} );

	it( 'write the plain title to COinS, JSON-LD, RIS, and filenames', () => {
		const untitled = { ...madonna, author: undefined };

		expect( buildCoins( madonna ) ).toContain(
			'rft.btitle=The%20Muchness%20of%20Madonna'
		);
		expect( cslToJsonLd( madonna ).name ).toBe( 'The Muchness of Madonna' );
		expect( cslToRisEntry( madonna ) ).toContain(
			'TI  - The Muchness of Madonna'
		);
		expect( getCitationExportBasename( untitled ) ).toBe(
			getCitationExportBasename( {
				...untitled,
				title: 'The Muchness of Madonna',
			} )
		);
	} );

	it( 'sort and match duplicates by the plain title', () => {
		const protectedFirst = {
			id: 'a',
			csl: { type: 'book', title: '<span class="nocase">Zebra</span>' },
		};
		const plain = { id: 'b', csl: { type: 'book', title: 'Apple' } };

		expect(
			sortCitations(
				[ protectedFirst, plain ],
				'chicago-notes-bibliography'
			).map( ( entry ) => entry.id )
		).toEqual( [ 'b', 'a' ] );
		expect(
			findDuplicateCitation(
				{
					id: 'c',
					csl: { ...madonna, title: 'The Muchness of Madonna' },
				},
				[ citation ]
			)
		).toBe( citation );
	} );

	it( 'write braces back in BibTeX export', async () => {
		const bibtex = await buildBibtexExportContent(
			[ { csl: { ...madonna, id: 'jacobs' } } ],
			'apa-7'
		);

		expect( bibtex ).toContain( '{Madonna}' );
		expect( bibtex ).not.toContain( 'nocase' );
	} );
} );
