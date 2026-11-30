/**
 * The Playground demo page (playground/demo-content.json) promises that each
 * sample works and that the example bibliographies open without unsaved
 * changes. These tests hold it to that, and keep the generated blueprints in
 * sync with their source.
 */

import { parsePastedInput, extractEmbeddedIdentifier } from './lib/parser';
import { computeExportStrings } from './hooks/compute-export-strings';
import {
	findCitationLinks,
	updateCitationsInHtml,
} from './lib/citation-update';
import {
	cacheFullNotes,
	getNotesForPositions,
	planNoteCitationUpdates,
} from './lib/note-citations';
import { getNotePositions } from './lib/note-positions';

// No network: every resolver fails, so an identifier sample surfaces the error
// of the backend it was routed to. BibTeX, RIS, CSL-JSON, and free text parse
// locally.
jest.mock( '@wordpress/api-fetch', () =>
	jest.fn( () => Promise.reject( new Error( 'offline' ) ) )
);
jest.mock( '@citation-js/plugin-doi', () => ( {} ) );

const demo = require( '../playground/demo-content.json' );
const { buildBlueprints } = require( '../scripts/build-playground-blueprints' );

const offlineFetch = () => Promise.reject( new Error( 'offline' ) );

const BACKEND_ERRORS = {
	doi: /DOI/,
	pmid: /PMID/,
	pmcid: /PMCID/,
	arxiv: /arXiv/,
	isbn: /ISBN/,
	catalog: /catalog number/,
	archive: /Internet Archive/,
};

const samples = demo.sampleGroups.flatMap( ( group ) =>
	group.samples.map( ( sample ) => [ group.title, sample ] )
);

describe( 'Playground demo samples', () => {
	it( 'covers every supported input format', () => {
		const formats = new Set(
			samples.map( ( [ , sample ] ) => sample.format )
		);

		expect( [ ...formats ].sort() ).toEqual(
			[
				'archive',
				'arxiv',
				'bibtex',
				'catalog',
				'csl-json',
				'doi',
				'freetext',
				'isbn',
				'pmcid',
				'pmid',
				'ris',
			].sort()
		);
	} );

	it( 'fits in a single paste', () => {
		expect( samples.length ).toBeLessThanOrEqual( 50 );
	} );

	const LOCAL_FORMATS = [ 'bibtex', 'csl-json', 'freetext', 'ris' ];

	it.each(
		samples.filter(
			( [ , s ] ) => ! s.embedded && LOCAL_FORMATS.includes( s.format )
		)
	)( '%s: %p parses locally', async ( group, { format, input } ) => {
		const result = await parsePastedInput( input, undefined, {
			fetchFn: offlineFetch,
		} );

		expect( result.errors ).toEqual( [] );
		expect( result.entries ).toHaveLength( 1 );
		expect( result.entries[ 0 ].inputFormat ).toBe( format );
	} );

	it.each(
		samples.filter(
			( [ , s ] ) => ! s.embedded && ! LOCAL_FORMATS.includes( s.format )
		)
	)( '%s: %p reaches its resolver', async ( group, { format, input } ) => {
		const result = await parsePastedInput( input, undefined, {
			fetchFn: offlineFetch,
		} );

		expect( result.entries ).toEqual( [] );
		expect( result.errors ).toHaveLength( 1 );
		expect( result.errors[ 0 ] ).toMatch( BACKEND_ERRORS[ format ] );
	} );

	it.each( samples.filter( ( [ , s ] ) => s.embedded ) )(
		'%s: %p is looked up by its embedded identifier',
		async ( group, { format, input } ) => {
			expect( extractEmbeddedIdentifier( input ) ).toMatchObject( {
				format,
			} );

			// Offline, the lookup fails and the citation text still parses.
			const result = await parsePastedInput( input, undefined, {
				fetchFn: offlineFetch,
			} );
			expect( result.errors ).toEqual( [] );
			expect( result.entries ).toHaveLength( 1 );
		}
	);
} );

describe( 'Playground demo examples', () => {
	const withCiteExport = demo.examples.filter(
		( example ) => example.attributes.outputCiteExport
	);

	it( 'has an example with Cite / Export', () => {
		expect( withCiteExport.length ).toBeGreaterThan( 0 );
	} );

	it.each( withCiteExport.map( ( example ) => [ example.title, example ] ) )(
		'%s stores the export strings the editor computes',
		async ( title, example ) => {
			expect( example.exports ).toEqual(
				await computeExportStrings(
					example.citations,
					example.attributes.citationStyle
				)
			);
		}
	);

	const withProse = demo.examples.filter(
		( example ) => example.prose?.length
	);

	it.each( withProse.map( ( example ) => [ example.title, example ] ) )(
		'%s cites its entries in their current short form',
		( title, example ) => {
			const { bibliographyId, citationStyle } = example.attributes;
			const bibliography = {
				entries: example.citations.map( ( csl, index ) => ( {
					id: `${ bibliographyId }-${ index + 1 }`,
					csl,
					styleKey: citationStyle,
				} ) ),
			};

			for ( const html of example.prose ) {
				const { counts } = updateCitationsInHtml( html, bibliography );

				expect( counts.total ).toBeGreaterThan( 0 );
				expect( counts ).toMatchObject( {
					unchanged: counts.total,
					missing: 0,
				} );
			}
		}
	);

	const withNotes = demo.examples.filter(
		( example ) => example.notesProse?.length
	);

	it.each( withNotes.map( ( example ) => [ example.title, example ] ) )(
		'%s cites its entries in footnotes in their current note form',
		( title, example ) => {
			const { bibliographyId, citationStyle } = example.attributes;
			const footnotes = [];
			// As demo-content.php writes them.
			const html = example.notesProse
				.join( ' ' )
				.replace( /\{\{fn\}\}/g, () => {
					const id = `borges-demo-fn-${ footnotes.length + 1 }`;

					footnotes.push( {
						id,
						content: example.notes[ footnotes.length ],
					} );

					return `<sup data-fn="${ id }" class="fn"><a href="#${ id }" id="${ id }-link">${ footnotes.length }</a></sup>`;
				} );
			const citations = example.citations.map( ( csl, index ) => ( {
				id: `${ bibliographyId }-${ index + 1 }`,
				csl,
			} ) );
			const byId = new Map(
				citations.map( ( citation ) => [ citation.id, citation.csl ] )
			);

			expect( footnotes ).toHaveLength( example.notes.length );

			// The full notes are the formatter's (CslNoteGoldenTest checks
			// them in PHP); take them from the demo so the later notes, the
			// part worked out in the editor, are what this checks.
			const positions = getNotePositions(
				getNotesForPositions(
					footnotes.map( ( note ) => note.id ),
					footnotes
				)
			);

			for ( const position of positions.filter(
				( item ) => item.position === 'first'
			) ) {
				const note = footnotes.find(
					( item ) => item.id === position.noteId
				);
				const link = findCitationLinks( note.content )[
					position.index
				];

				cacheFullNotes( citationStyle, [
					{
						csl: byId.get( position.ref ),
						locator: position.locator,
						text: link.text,
					},
				] );
			}

			const plan = planNoteCitationUpdates( {
				blocks: [
					{
						clientId: 'p',
						name: 'core/paragraph',
						attributes: { content: html },
						innerBlocks: [],
					},
					{
						clientId: 'bib',
						name: 'bibliography-builder/bibliography',
						attributes: { citationStyle, citations },
						innerBlocks: [],
					},
				],
				footnotes,
				clientId: 'bib',
			} );

			expect( plan.counts.total ).toBe( positions.length );
			expect( plan.counts ).toMatchObject( {
				unchanged: plan.counts.total,
				reworded: 0,
				missing: 0,
			} );
			expect( plan.footnotes ).toBeNull();
		}
	);

	it( 'stores no export strings where Cite / Export is off', () => {
		demo.examples
			.filter( ( example ) => ! example.attributes.outputCiteExport )
			.forEach( ( example ) =>
				expect( example.exports ).toBeUndefined()
			);
	} );
} );

describe( 'Playground demo blueprints', () => {
	it.each(
		buildBlueprints().map( ( blueprint ) => [ blueprint.file, blueprint ] )
	)(
		'%s is built from the current demo content (npm run playground:build)',
		( file, { current, expected } ) => {
			expect( current ).toBe( expected );
		}
	);
} );
