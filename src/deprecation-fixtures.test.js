/**
 * Deprecation fixture regression test.
 *
 * Borges is a static-save block: its markup is baked into post content, and the
 * editor re-validates that markup against `save()` every time a post is opened.
 * When `save()` changes, previously saved posts only keep working because an
 * entry in `deprecated` still reproduces the old markup byte-for-byte. Break one
 * of those and every affected post shows "Attempt Block Recovery" — the worst
 * regression this plugin can ship, and one no unit test of `save()` in isolation
 * can catch.
 *
 * This test runs the real Gutenberg block registry: it registers the block with
 * its current `save` plus the full `deprecated` chain, then parses committed
 * markup fixtures — one per shipped save() shape — and asserts each still
 * validates.
 *
 * The fixtures are FROZEN ON DISK deliberately. Generating them at test time
 * from the same `deprecated` array under test would be circular: editing a
 * deprecation would rewrite its own expectation and the test would still pass,
 * which is precisely the regression it exists to catch.
 *
 * Adding a deprecation:
 *   1. Add the entry to src/deprecated.js.
 *   2. Regenerate: BORGES_WRITE_DEPRECATION_FIXTURES=1 npm test -- deprecation-fixtures
 *   3. Review the new file, and confirm the pre-existing files are UNCHANGED.
 *      A diff in an existing fixture means you altered history, not added to it.
 */

import {
	existsSync,
	mkdirSync,
	readFileSync,
	readdirSync,
	writeFileSync,
} from 'fs';
import { join } from 'path';
import {
	createBlock,
	getBlockTypes,
	parse,
	registerBlockType,
	serialize,
	unregisterBlockType,
} from '@wordpress/blocks';

import metadata from '../block.json';
import save from './save';
import { deprecated } from './deprecated';

// The real useBlockProps.save() is editor-side; in Node it only contributes the
// generated class name, which is what the saved markup actually carries.
jest.mock( '@wordpress/block-editor', () => ( {
	useBlockProps: {
		save: () => ( {
			className: 'wp-block-bibliography-builder-bibliography',
		} ),
	},
} ) );

const FIXTURE_DIR = join(
	__dirname,
	'..',
	'tests',
	'fixtures',
	'deprecations'
);
const WRITE_MODE = Boolean( process.env.BORGES_WRITE_DEPRECATION_FIXTURES );

/**
 * Attributes exercised by every fixture.
 *
 * Deliberately not the defaults: a heading, two citations that sort differently
 * from their input order (so the `migrate`-bearing deprecations actually do
 * something), and every metadata output enabled so JSON-LD, COinS and CSL-JSON
 * all appear in the markup.
 *
 * One `formattedText` carries a literal URL. `linkVisibleUrls` splits the
 * rendered citation text on URL substrings — it never reads the CSL `URL` field
 * — so without a URL in the text itself the `linkVisibleUrls: true` and `false`
 * deprecations serialize identically on that dimension and the fixtures cannot
 * catch a regression in link rendering.
 *
 * `outputCiteExport` is on for the same reason. `deprecated[0]` exists purely to
 * freeze the shape from before per-entry cite/export panels were added, so with
 * the panels off it and the current `save()` emit identical markup — and
 * breaking or deleting that entry would leave its fixture validating against the
 * current save anyway, silently uncovering the newest compatibility boundary.
 */
const FIXTURE_ATTRIBUTES = {
	citationStyle: 'chicago-notes-bibliography',
	headingText: 'References',
	outputJsonLd: true,
	outputCoins: true,
	outputCslJson: true,
	outputCiteExport: true,
	bibliographyId: 'bib-fixture',
	citations: [
		{
			id: 'zeta2020',
			csl: {
				id: 'zeta2020',
				type: 'article-journal',
				title: 'Zeta: a later work that sorts second',
				'container-title': 'Journal of Block Testing',
				volume: '4',
				issue: '2',
				page: '10-20',
				URL: 'https://example.com/zeta',
				author: [ { family: 'Zeta', given: 'Zoe' } ],
				issued: { 'date-parts': [ [ 2020 ] ] },
			},
			formattedText:
				'Zeta, Zoe. "Zeta: a later work that sorts second." Journal of Block Testing 4, no. 2 (2020): 10-20. https://example.com/zeta.',
			displayOverride: null,
		},
		{
			id: 'alpha2018',
			csl: {
				id: 'alpha2018',
				type: 'book',
				title: 'Alpha: an earlier work that sorts first',
				publisher: 'Test University Press',
				'publisher-place': 'Cambridge',
				author: [ { family: 'Alpha', given: 'Ada' } ],
				issued: { 'date-parts': [ [ 2018 ] ] },
			},
			formattedText:
				'Alpha, Ada. Alpha: an earlier work that sorts first. Cambridge: Test University Press, 2018.',
			displayOverride: null,
		},
	],
};

/**
 * Attributes for fixtures whose save() shape FIXTURE_ATTRIBUTES cannot show,
 * keyed by fixture version (the NN in vNN-deprecated.html).
 *
 * v08 froze save() from before MLA 9 repeated authors became three hyphens.
 * That only changes an MLA list with two entries by the same author in a row,
 * so its fixture is one; under FIXTURE_ATTRIBUTES it would match v00 exactly.
 */
const FIXTURE_ATTRIBUTES_BY_VERSION = {
	// v21 froze save() from before a review's reviewed title was italicized
	// (#308). Only a review whose text prints that title changes, so its
	// fixture is a book review beside a book; under FIXTURE_ATTRIBUTES it
	// would match v00 exactly.
	21: {
		...FIXTURE_ATTRIBUTES,
		citations: [
			{
				id: 'jacobs2023',
				csl: {
					id: 'jacobs2023',
					type: 'review-book',
					title: 'The Muchness of Madonna',
					'reviewed-title': 'Madonna: A Rebel Life',
					'reviewed-author': [ { family: 'Gabriel', given: 'Mary' } ],
					'container-title': 'New York Times',
					author: [ { family: 'Jacobs', given: 'Alexandra' } ],
					issued: { 'date-parts': [ [ 2023, 10, 8 ] ] },
				},
				formattedText:
					'Jacobs, Alexandra. “The Muchness of Madonna.” Review of Madonna: A Rebel Life, by Mary Gabriel. New York Times, October 8, 2023.',
				displayOverride: null,
			},
			FIXTURE_ATTRIBUTES.citations[ 1 ],
		],
	},
	// v19 froze save() from before OSCOLA's tables of legislation and of
	// treaties left their titles roman (#246). Only an OSCOLA list holding a
	// statute, a statutory instrument, or a treaty changes, so its fixture is
	// one of each beside an article; under FIXTURE_ATTRIBUTES it would match
	// v00 exactly.
	19: {
		...FIXTURE_ATTRIBUTES,
		citationStyle: 'oscola',
		headingText: 'Bibliography',
		citations: [
			{
				id: 'craig2005',
				csl: {
					id: 'craig2005',
					type: 'article-journal',
					title: 'Theory, “Pure Theory” and Values in Public Law',
					'container-title': 'Public Law',
					page: '440',
					author: [ { family: 'Craig', given: 'Paul' } ],
					issued: { 'date-parts': [ [ 2005 ] ] },
				},
				formattedText:
					'Craig P, ‘Theory, “Pure Theory” and Values in Public Law’ [2005] PL 440',
				displayOverride: null,
			},
			{
				id: 'hra1998',
				csl: {
					id: 'hra1998',
					type: 'legislation',
					title: 'Human Rights Act',
					issued: { 'date-parts': [ [ 1998 ] ] },
				},
				formattedText: 'Human Rights Act 1998',
				displayOverride: null,
			},
			{
				id: 'ano2016',
				csl: {
					id: 'ano2016',
					type: 'regulation',
					title: 'Air Navigation Order 2016',
					number: 'SI 2016/765',
				},
				formattedText: 'Air Navigation Order 2016, SI 2016/765',
				displayOverride: null,
			},
			{
				id: 'echr1950',
				csl: {
					id: 'echr1950',
					type: 'treaty',
					title: 'Convention for the Protection of Human Rights and Fundamental Freedoms',
					issued: { 'date-parts': [ [ 1950 ] ] },
				},
				formattedText:
					'Convention for the Protection of Human Rights and Fundamental Freedoms (1950)',
				displayOverride: null,
			},
		],
	},
	// v18 froze save() from before the Cite / Export RIS carried a `J2` line
	// with the journal abbreviation. Only an entry with one changes, so its
	// fixture gives the article a `container-title-short`; under
	// FIXTURE_ATTRIBUTES it would match v00 exactly.
	18: {
		...FIXTURE_ATTRIBUTES,
		citations: [
			{
				...FIXTURE_ATTRIBUTES.citations[ 0 ],
				csl: {
					...FIXTURE_ATTRIBUTES.citations[ 0 ].csl,
					'container-title-short': 'J. Block Test.',
				},
			},
			FIXTURE_ATTRIBUTES.citations[ 1 ],
		],
	},
	// v17 froze save() from before OSCOLA listed one author's works oldest
	// first and replaced the name with a double em dash after the first
	// (OSCOLA 5 §1.7). Only an OSCOLA list with two works by one author
	// changes, so its fixture is three works by Hart; under
	// FIXTURE_ATTRIBUTES it would match v00 exactly.
	17: {
		...FIXTURE_ATTRIBUTES,
		citationStyle: 'oscola',
		headingText: 'Bibliography',
		citations: [
			{
				id: 'hart1968',
				csl: {
					id: 'hart1968',
					type: 'book',
					title: 'Punishment and Responsibility',
					publisher: 'OUP',
					author: [ { family: 'Hart', given: 'H. L. A.' } ],
					issued: { 'date-parts': [ [ 1968 ] ] },
				},
				formattedText:
					'Hart HLA, Punishment and Responsibility (OUP 1968)',
				displayOverride: null,
			},
			{
				id: 'hart1961',
				csl: {
					id: 'hart1961',
					type: 'book',
					title: 'The Concept of Law',
					publisher: 'Clarendon Press',
					author: [ { family: 'Hart', given: 'H. L. A.' } ],
					issued: { 'date-parts': [ [ 1961 ] ] },
				},
				formattedText:
					'Hart HLA, The Concept of Law (Clarendon Press 1961)',
				displayOverride: null,
			},
			{
				id: 'hart1959',
				csl: {
					id: 'hart1959',
					type: 'book',
					title: 'Causation in the Law',
					publisher: 'OUP',
					author: [
						{ family: 'Hart', given: 'H. L. A.' },
						{ family: 'Honoré', given: 'A. M.' },
					],
					issued: { 'date-parts': [ [ 1959 ] ] },
				},
				formattedText:
					'Hart HLA and Honoré AM, Causation in the Law (OUP 1959)',
				displayOverride: null,
			},
		],
	},
	// v16 froze save() from before OSCOLA listed cases and legislation in
	// tables of their own (OSCOLA 5 §§1.6–1.7). Only an OSCOLA list holding a
	// primary source changes, so its fixture is a case, a statute, and an
	// article; under FIXTURE_ATTRIBUTES it would match v00 exactly.
	16: {
		...FIXTURE_ATTRIBUTES,
		citationStyle: 'oscola',
		headingText: 'Bibliography',
		citations: [
			{
				id: 'craig2005',
				csl: {
					id: 'craig2005',
					type: 'article-journal',
					title: 'Theory, “Pure Theory” and Values in Public Law',
					'container-title': 'Public Law',
					page: '440',
					author: [ { family: 'Craig', given: 'Paul' } ],
					issued: { 'date-parts': [ [ 2005 ] ] },
				},
				formattedText:
					'Craig P, ‘Theory, “Pure Theory” and Values in Public Law’ [2005] PL 440',
				displayOverride: null,
			},
			{
				id: 'donoghue1932',
				csl: {
					id: 'donoghue1932',
					type: 'legal_case',
					title: 'Donoghue v Stevenson',
					issued: { 'date-parts': [ [ 1932 ] ] },
				},
				formattedText: 'Donoghue v Stevenson [1932] AC 562 (HL)',
				displayOverride: null,
			},
			{
				id: 'hra1998',
				csl: {
					id: 'hra1998',
					type: 'legislation',
					title: 'Human Rights Act 1998',
				},
				formattedText: 'Human Rights Act 1998',
				displayOverride: null,
			},
		],
	},
	// v15 froze save() from before ABNT skipped Portuguese leading articles
	// (NBR 6033 §3.4). Only a title entry opening with one sorts differently,
	// so its fixture is an ABNT list of two; under FIXTURE_ATTRIBUTES it would
	// match v00 exactly.
	15: {
		...FIXTURE_ATTRIBUTES,
		citationStyle: 'abnt',
		headingText: 'Referências',
		citations: [
			{
				id: 'guarani',
				csl: {
					id: 'guarani',
					type: 'book',
					title: 'O Guarani',
					publisher: 'Empresa Nacional do Diário',
					issued: { 'date-parts': [ [ 1857 ] ] },
				},
				formattedText:
					'O GUARANI. Rio de Janeiro: Empresa Nacional do Diário, 1857.',
				displayOverride: null,
			},
			{
				id: 'iracema',
				csl: {
					id: 'iracema',
					type: 'book',
					title: 'Iracema',
					publisher: 'Typ. de Viana & Filhos',
					issued: { 'date-parts': [ [ 1865 ] ] },
				},
				formattedText:
					'IRACEMA. Rio de Janeiro: Typ. de Viana & Filhos, 1865.',
				displayOverride: null,
			},
		],
	},
	8: {
		...FIXTURE_ATTRIBUTES,
		citationStyle: 'mla-9',
		headingText: 'Works Cited',
		citations: [
			{
				id: 'borges1944',
				csl: {
					id: 'borges1944',
					type: 'book',
					title: 'Ficciones',
					publisher: 'Sur',
					author: [ { family: 'Borges', given: 'Jorge Luis' } ],
					issued: { 'date-parts': [ [ 1944 ] ] },
				},
				formattedText: 'Borges, Jorge Luis. Ficciones. Sur, 1944.',
				displayOverride: null,
			},
			{
				id: 'borges1949',
				csl: {
					id: 'borges1949',
					type: 'book',
					title: 'El Aleph',
					publisher: 'Losada',
					author: [ { family: 'Borges', given: 'Jorge Luis' } ],
					issued: { 'date-parts': [ [ 1949 ] ] },
				},
				formattedText: 'Borges, Jorge Luis. El Aleph. Losada, 1949.',
				displayOverride: null,
			},
		],
	},
	// v09 froze save() from before inline HTML was read, when a tag in stored
	// text was escaped and shown. FIXTURE_ATTRIBUTES carry no tags, so under
	// them it would match v00 exactly; this entry has the counterfoil.org case,
	// an <i> title in formatted text, plus a CrossRef-style tagged CSL title.
	9: {
		...FIXTURE_ATTRIBUTES,
		citationStyle: 'chicago-notes-bibliography',
		citations: [
			{
				id: 'ostrom1990',
				csl: {
					id: 'ostrom1990',
					type: 'book',
					title: 'Governing the Commons',
					publisher: 'Cambridge University Press',
					author: [ { family: 'Ostrom', given: 'Elinor' } ],
					issued: { 'date-parts': [ [ 1990 ] ] },
				},
				formattedText:
					'Ostrom, Elinor. <i>Governing the Commons</i>. Cambridge University Press, 1990.',
				displayOverride: null,
			},
			{
				id: 'lee2021',
				csl: {
					id: 'lee2021',
					type: 'book',
					title: 'Growth of <i>Escherichia coli</i> in Soil',
					publisher: 'Test Press',
					author: [ { family: 'Lee', given: 'Kim' } ],
					issued: { 'date-parts': [ [ 2021 ] ] },
				},
				formattedText:
					'Lee, Kim. Growth of Escherichia coli in Soil. Test Press, 2021.',
				displayOverride: null,
			},
		],
	},
	// v10 froze save() from before 1.9.1, when a title quoted with
	// punctuation inside the closing quote (Chicago's web page) was also
	// italicized and the JSON-LD url encoded the DOI's slash. FIXTURE_ATTRIBUTES
	// have neither, so under them it would match v00 exactly.
	10: {
		...FIXTURE_ATTRIBUTES,
		citations: [
			{
				id: 'drupal',
				csl: {
					id: 'drupal',
					type: 'webpage',
					title: 'Usage Statistics for Drupal Core',
					'container-title': 'Drupal.org',
					URL: 'https://www.drupal.org/project/usage/drupal',
				},
				formattedText:
					'Drupal.org. “Usage Statistics for Drupal Core.” Accessed October 6, 2026. https://www.drupal.org/project/usage/drupal.',
				displayOverride: null,
			},
			{
				id: 'ndss',
				csl: {
					id: 'ndss',
					type: 'paper-conference',
					title: 'A Conference Paper',
					DOI: '10.14722/ndss.2019.23386',
					author: [ { family: 'Moss', given: 'Ann' } ],
				},
				formattedText:
					'Moss, Ann. “A Conference Paper.” NDSS Symposium, 2019.',
				displayOverride: null,
			},
		],
	},
	// v11 froze save() from before 1.10.0, when the last occurrence of a
	// journal name could be inside a URL: eLife is part of its own DOIs, so
	// the italic landed in the DOI link and split it. FIXTURE_ATTRIBUTES have
	// no title inside a URL, so under them it would match v00 exactly.
	11: {
		...FIXTURE_ATTRIBUTES,
		citations: [
			{
				id: 'elife2023',
				csl: {
					id: 'elife2023',
					type: 'article-journal',
					title: 'A Study of Cell Signalling',
					'container-title': 'eLife',
					volume: '12',
					page: 'e83254',
					DOI: '10.7554/eLife.83254',
					author: [ { family: 'Kim', given: 'Lee' } ],
					issued: { 'date-parts': [ [ 2023 ] ] },
				},
				formattedText:
					'Kim, Lee. “A Study of Cell Signalling.” eLife 12 (2023): e83254. https://doi.org/10.7554/eLife.83254.',
				displayOverride: null,
			},
			{
				id: 'alpha2018',
				csl: {
					id: 'alpha2018',
					type: 'book',
					title: 'Alpha: an earlier work that sorts first',
					publisher: 'Test University Press',
					author: [ { family: 'Alpha', given: 'Ada' } ],
					issued: { 'date-parts': [ [ 2018 ] ] },
				},
				formattedText:
					'Alpha, Ada. Alpha: an earlier work that sorts first. Test University Press, 2018.',
				displayOverride: null,
			},
		],
	},
	// v13 froze the save() of 1.11.0, when entries sorted by the family name
	// as stored, so "van Duijnhoven" filed under V even in Chicago, which
	// files it under D. FIXTURE_ATTRIBUTES have no particle names.
	//
	// v14 (unreleased `main`: `<cite>` entries and a saved Cite / Export
	// panel) needs no entry: FIXTURE_ATTRIBUTES have the panel on.
	13: {
		...FIXTURE_ATTRIBUTES,
		citations: [
			{
				id: 'edwards2019',
				csl: {
					id: 'edwards2019',
					type: 'book',
					title: 'Edwards: a work that sorts after the particle name',
					publisher: 'Test University Press',
					author: [ { family: 'Edwards', given: 'Ann' } ],
					issued: { 'date-parts': [ [ 2019 ] ] },
				},
				formattedText:
					'Edwards, Ann. Edwards: a work that sorts after the particle name. Test University Press, 2019.',
				displayOverride: null,
			},
			{
				id: 'duijnhoven2025',
				csl: {
					id: 'duijnhoven2025',
					type: 'book',
					title: 'Specialized Orthotic Care',
					publisher: 'Test University Press',
					author: [ { family: 'van Duijnhoven', given: 'Elza' } ],
					issued: { 'date-parts': [ [ 2025 ] ] },
				},
				formattedText:
					'Duijnhoven, Elza van. Specialized Orthotic Care. Test University Press, 2025.',
				displayOverride: null,
			},
		],
	},
};

function fixtureAttributes( version ) {
	return FIXTURE_ATTRIBUTES_BY_VERSION[ version ] || FIXTURE_ATTRIBUTES;
}

/**
 * Register the block under a throwaway name with a specific save implementation,
 * serialize one instance, then unregister. Used only to mint fixtures.
 *
 * @param {(props: Object) => Object} saveImplementation The save function to serialize with.
 * @param {Object}                    attributes         Block attributes.
 * @return {string} Serialized block markup.
 */
function serializeWith( saveImplementation, attributes = FIXTURE_ATTRIBUTES ) {
	const name = metadata.name;
	if ( getBlockTypes().some( ( type ) => type.name === name ) ) {
		unregisterBlockType( name );
	}
	registerBlockType( name, {
		...metadata,
		save: saveImplementation,
	} );
	const markup = serialize( createBlock( name, attributes ) );
	unregisterBlockType( name );
	return markup;
}

/**
 * Register the block as it actually ships: current save plus deprecations.
 */
function registerCurrentBlock() {
	const name = metadata.name;
	if ( getBlockTypes().some( ( type ) => type.name === name ) ) {
		unregisterBlockType( name );
	}
	registerBlockType( name, {
		...metadata,
		save,
		deprecated,
	} );
}

/**
 * Run `fn` with the console muted.
 *
 * Walking the deprecation chain is a normal part of parsing older markup:
 * Gutenberg tries the current save first, logs a full validation diff when it
 * does not match, then falls through to the deprecation that does. For a
 * passing run that is tens of kilobytes of expected noise per fixture. Failures
 * still surface through the assertions.
 *
 * @template T
 * @param {() => T} fn Function to run.
 * @return {T} Whatever `fn` returns.
 */
/* eslint-disable no-console -- swapping the console methods out is the point. */
function withMutedConsole( fn ) {
	const saved = {
		error: console.error,
		warn: console.warn,
		info: console.info,
		log: console.log,
		groupCollapsed: console.groupCollapsed,
		groupEnd: console.groupEnd,
	};
	Object.keys( saved ).forEach( ( method ) => {
		console[ method ] = () => {};
	} );
	try {
		return fn();
	} finally {
		Object.assign( console, saved );
	}
}
/* eslint-enable no-console */

function fixtureName( index ) {
	// Oldest deprecation first, so the numbering is chronological rather than
	// tied to the array order (which is newest-first by Gutenberg convention).
	const total = deprecated.length;
	return `v${ String( total - index ).padStart( 2, '0' ) }-deprecated.html`;
}

const CURRENT_FIXTURE = 'v00-current.html';

if ( WRITE_MODE ) {
	describe( 'deprecation fixtures (write mode)', () => {
		it( 'writes a fixture for the current save and every deprecation', () => {
			if ( ! existsSync( FIXTURE_DIR ) ) {
				mkdirSync( FIXTURE_DIR, { recursive: true } );
			}

			const written = [];

			const currentPath = join( FIXTURE_DIR, CURRENT_FIXTURE );
			writeFileSync( currentPath, `${ serializeWith( save ).trim() }\n` );
			written.push( CURRENT_FIXTURE );

			deprecated.forEach( ( entry, index ) => {
				const name = fixtureName( index );
				writeFileSync(
					join( FIXTURE_DIR, name ),
					`${ serializeWith(
						entry.save,
						fixtureAttributes( deprecated.length - index )
					).trim() }\n`
				);
				written.push( name );
			} );

			// eslint-disable-next-line no-console
			console.log(
				`Wrote ${
					written.length
				} fixtures to tests/fixtures/deprecations:\n  ${ written.join(
					'\n  '
				) }`
			);
			expect( written ).toHaveLength( deprecated.length + 1 );
		} );
	} );
} else {
	describe( 'deprecation fixtures', () => {
		beforeEach( () => {
			registerCurrentBlock();
		} );

		afterEach( () => {
			const name = metadata.name;
			if ( getBlockTypes().some( ( type ) => type.name === name ) ) {
				unregisterBlockType( name );
			}
		} );

		it( 'has a committed fixture for the current save and every deprecation', () => {
			const expectedCount = deprecated.length + 1;
			const files = existsSync( FIXTURE_DIR )
				? readdirSync( FIXTURE_DIR ).filter( ( file ) =>
						file.endsWith( '.html' )
					)
				: [];

			expect( files ).toHaveLength( expectedCount );
		} );

		it( 'has no two fixtures with identical markup', () => {
			// Structural guard on the fixture data. Two identical fixtures mean
			// their save() shapes do not differ under FIXTURE_ATTRIBUTES, so
			// breaking or deleting one of those deprecations still leaves its
			// fixture validating against another entry and the regression goes
			// unnoticed. Catches the whole class rather than one instance:
			// outputCiteExport: false previously made the current save and
			// deprecated[0] byte-identical.
			const files = readdirSync( FIXTURE_DIR ).filter( ( file ) =>
				file.endsWith( '.html' )
			);
			const byContent = new Map();
			files.forEach( ( file ) => {
				const body = readFileSync( join( FIXTURE_DIR, file ), 'utf8' );
				byContent.set( body, [
					...( byContent.get( body ) || [] ),
					file,
				] );
			} );
			const duplicates = [ ...byContent.values() ].filter(
				( group ) => group.length > 1
			);

			expect( duplicates ).toEqual( [] );
		} );

		it( 'covers both sides of the linkVisibleUrls split', () => {
			// Guards the fixture data itself, not the block. If a future edit
			// drops the literal URL from FIXTURE_ATTRIBUTES, the
			// linkVisibleUrls: true and false deprecations start serializing
			// identically on that dimension and the fixtures quietly stop
			// covering link rendering. Assert the two shapes still differ.
			const files = readdirSync( FIXTURE_DIR ).filter( ( file ) =>
				file.endsWith( '.html' )
			);
			const withAnchor = files.filter( ( file ) =>
				readFileSync( join( FIXTURE_DIR, file ), 'utf8' ).includes(
					'<a href'
				)
			);

			expect( withAnchor.length ).toBeGreaterThan( 0 );
			expect( withAnchor.length ).toBeLessThan( files.length );
		} );

		const cases = [
			{
				label: 'current save()',
				file: CURRENT_FIXTURE,
				citationCount: FIXTURE_ATTRIBUTES.citations.length,
			},
			...deprecated.map( ( entry, index ) => ( {
				label: `deprecation ${
					deprecated.length - index
				} (index ${ index })`,
				file: fixtureName( index ),
				citationCount: (
					FIXTURE_ATTRIBUTES_BY_VERSION[
						deprecated.length - index
					] || FIXTURE_ATTRIBUTES
				).citations.length,
			} ) ),
		];

		it.each( cases )(
			'markup saved by $label still validates',
			( { file, citationCount } ) => {
				const path = join( FIXTURE_DIR, file );
				expect( existsSync( path ) ).toBe( true );

				const markup = readFileSync( path, 'utf8' );
				const blocks = withMutedConsole( () => parse( markup ) );

				expect( blocks ).toHaveLength( 1 );
				const [ block ] = blocks;

				// An unregistered block parses as core/missing and would report
				// "valid" vacuously, so assert identity before validity.
				expect( block.name ).toBe( metadata.name );
				expect( block.isValid ).toBe( true );
				expect( block.attributes.citations ).toHaveLength(
					citationCount
				);
			}
		);
	} );
}
