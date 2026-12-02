const { test, expect } = require( '@playwright/test' );
const { insertBlock, waitForEditorReady } = require( './helpers/editor' );
// What the arXiv route returns for 1706.03762: the PHP Atom mapping's output
// for that entry (see bibliography_builder_arxiv_atom_to_csl()).
const ARXIV_FIXTURE = require( '../fixtures/e2e/arxiv-1706.03762.json' );

const DOI_SAMPLES = [ '10.1145/3368089.3409742', '10.1038/s41586-020-2649-2' ];
const DEMO_IMPORT_INPUT = `${ DOI_SAMPLES.join( '\n\n' ) }

PMID:26673779

@article{knuth1984literate,
  author = {Knuth, Donald E.},
  title = {Literate Programming},
  journal = {The Computer Journal},
  year = {1984},
  volume = {27},
  number = {2},
  pages = {97--111},
  doi = {10.1093/comjnl/27.2.97}
}`;

function getPluginRow( page ) {
	return page
		.locator(
			[
				'tr[data-slug="borges-bibliography-builder"]:not(.plugin-update-tr)',
				'tr[data-slug="Borges"]:not(.plugin-update-tr)',
				'tr[data-plugin="borges-bibliography-builder/bibliography-builder.php"]:not(.plugin-update-tr)',
				'tr[data-plugin="Borges/bibliography-builder.php"]:not(.plugin-update-tr)',
				'tr[data-plugin$="/bibliography-builder.php"]:not(.plugin-update-tr)',
			].join( ', ' )
		)
		.first();
}

async function ensurePluginActivated( page ) {
	await page.goto( '/wp-admin/plugins.php' );
	await expect(
		page.getByRole( 'heading', { level: 1, name: 'Plugins' } )
	).toBeVisible();

	const pluginRow = getPluginRow( page );

	await expect( pluginRow ).toBeVisible();

	const activateLink = pluginRow.getByRole( 'link', { name: /^Activate$/i } );

	if ( await activateLink.count() ) {
		await activateLink.click();
		await page.waitForLoadState( 'networkidle' );
	}

	await expect( pluginRow ).toContainText( 'Bibliography' );
	await expect(
		pluginRow.getByRole( 'link', { name: /Activate|Deactivate/i } ).first()
	).toBeVisible();
}

test( 'plugin is active in WordPress Playground', async ( { page } ) => {
	await ensurePluginActivated( page );

	await expect( getPluginRow( page ) ).toBeVisible();
} );

async function dismissEditorOverlay( page ) {
	for ( let attempt = 0; attempt < 3; attempt += 1 ) {
		const dialog = page.getByRole( 'dialog' ).first();
		const dialogCloseButton = dialog
			.getByRole( 'button', {
				name: /Close|Dismiss|Got it|Okay|OK|Done|Skip/i,
			} )
			.first();

		if (
			( await dialog.isVisible().catch( () => false ) ) &&
			( await dialogCloseButton.isVisible().catch( () => false ) )
		) {
			await dialogCloseButton.click( { force: true } );
			await dialog
				.waitFor( { state: 'hidden', timeout: 5000 } )
				.catch( () => {} );
		}

		await page.keyboard.press( 'Escape' ).catch( () => {} );

		const overlay = page.locator( '.components-modal__screen-overlay' );
		if ( ! ( await overlay.count() ) ) {
			return;
		}

		await overlay
			.first()
			.waitFor( { state: 'hidden', timeout: 2000 } )
			.catch( () => {} );
	}
}

async function openInserterAndSearch( page, query ) {
	await page
		.getByRole( 'button', {
			name: /Block Inserter|Toggle block inserter/i,
		} )
		.click( { force: true } );

	const inserterSearch = page
		.locator(
			'input[placeholder*="Search" i], input[aria-label*="Search" i], [role="searchbox"], .block-editor-inserter__search input'
		)
		.first();

	if (
		! ( await inserterSearch
			.isVisible( { timeout: 3000 } )
			.catch( () => false ) )
	) {
		const browseAllButton = page
			.getByRole( 'button', {
				name: /Browse all|See all|Open block inserter/i,
			} )
			.first();

		if ( await browseAllButton.isVisible().catch( () => false ) ) {
			await browseAllButton.click( { force: true } );
		}
	}

	await expect( inserterSearch ).toBeVisible();
	await inserterSearch.fill( query );
}

async function insertBibliographyBlock( page ) {
	const { canvas } = await insertBlock(
		page,
		'bibliography-builder/bibliography'
	);

	return canvas;
}

async function createPostWithBibliographyBlock( page ) {
	await ensurePluginActivated( page );
	await page.goto( '/wp-admin/post-new.php' );
	await page.waitForLoadState( 'domcontentloaded' );
	await waitForEditorReady( page );
	await dismissEditorOverlay( page );

	return insertBibliographyBlock( page );
}

/**
 * Paste input, add it, and check the result and its confirmation.
 *
 * @param {import('@playwright/test').Page} page          Page (the editor's snackbar list is here, outside the canvas).
 * @param {Object}                          editorFrame   Editor canvas.
 * @param {string}                          inputValue    Text to paste.
 * @param {number}                          expectedCount Entries expected afterwards.
 * @return {Promise<Object>} Entry text locator.
 */
async function importCitations( page, editorFrame, inputValue, expectedCount ) {
	const textarea = editorFrame
		.locator( '#bibliography-builder-paste-input' )
		.first();
	await expect( textarea ).toBeVisible( { timeout: 20_000 } );
	await textarea.fill( inputValue );

	await editorFrame.getByRole( 'button', { name: /^Add$/i } ).click();

	const entries = editorFrame.locator( '.bibliography-builder-entry-text' );
	await expect( entries.first() ).toBeVisible( { timeout: 45_000 } );
	await expect( entries ).toHaveCount( expectedCount, { timeout: 45_000 } );

	// A clean import is confirmed in the editor's snackbar list, outside the
	// canvas; one with warnings in the block's own notice, next to the form.
	// Playwright cannot combine a page locator and a canvas (frame) locator
	// with or(), so poll both.
	const snackbar = page
		.locator( '.components-snackbar' )
		.filter( { hasText: /^Added / } )
		.first();
	const inlineNotice = editorFrame
		.locator( '.bibliography-builder-inline-notice' )
		.first();
	await expect
		.poll(
			async () =>
				( await snackbar.isVisible() ) ||
				( await inlineNotice.isVisible() ),
			{ timeout: 20_000 }
		)
		.toBe( true );
	const notice = ( await snackbar.isVisible() ) ? snackbar : inlineNotice;
	await expect( notice ).toContainText(
		`Added ${ expectedCount } ${
			expectedCount === 1 ? 'citation' : 'citations'
		}.`
	);
	await expect( notice ).not.toContainText( "Couldn't parse" );
	await expect( notice ).not.toContainText( 'Unparsed items remain' );

	return entries;
}

// Live upstreams (arXiv, Open Library, Google Books) rate-limit or drop the
// shared addresses CI and the Playground CORS proxy use. When the proxy
// answers with its own structured upstream error for one of those cases, the
// REST route and the PHP resolver demonstrably ran, so a test records a
// warning and stops instead of failing on someone else's outage. 429 and 503
// are the documented rate-limit answers, arXiv has also answered 406, and no
// upstream_status means the host could not be reached at all. Every other
// error, and any wrong data, still fails. A caller can name further statuses
// that mean "unavailable" for its one upstream (arXiv's robot detection answers
// 403), without loosening the check for the others.
const UPSTREAM_UNAVAILABLE_STATUSES = [ 406, 429, 503 ];

/**
 * Record a warning and report true when a live upstream refused or dropped
 * the proxy's request, so the calling test can stop instead of failing.
 *
 * @param {string}   label         Upstream name for the warning.
 * @param {Object}   proxyResult   `{ ok, code, message, data }` from apiFetch.
 * @param {number[]} extraStatuses Upstream statuses that also mean
 *                                 "unavailable" for this upstream only.
 * @return {boolean} Whether the upstream was unavailable.
 */
function skipWhenUpstreamUnavailable( label, proxyResult, extraStatuses = [] ) {
	if (
		proxyResult.ok ||
		! /_upstream_error$/.test( proxyResult.code || '' )
	) {
		return false;
	}

	const status = proxyResult.data?.upstream_status;
	if (
		undefined !== status &&
		! UPSTREAM_UNAVAILABLE_STATUSES.includes( status ) &&
		! extraStatuses.includes( status )
	) {
		return false;
	}

	test.info().annotations.push( {
		type: 'warning',
		description: `${ label } upstream unavailable (${
			status ?? 'unreachable'
		}); route and resolver reached: ${ JSON.stringify( proxyResult ) }`,
	} );
	return true;
}

test( 'bibliography block is discoverable in the editor inserter', async ( {
	page,
} ) => {
	await ensurePluginActivated( page );
	await page.goto( '/wp-admin/post-new.php' );
	await page.waitForLoadState( 'domcontentloaded' );
	await waitForEditorReady( page );

	await dismissEditorOverlay( page );

	await expect(
		page.getByRole( 'button', {
			name: /Block Inserter|Toggle block inserter/i,
		} )
	).toBeVisible( { timeout: 20_000 } );
	await openInserterAndSearch( page, 'Bibliography' );
	await expect( page.getByText( 'Bibliography' ).first() ).toBeVisible();
} );

test( 'bibliography block imports a DOI in the Playground editor', async ( {
	page,
} ) => {
	test.setTimeout( 90_000 );

	const editorFrame = await createPostWithBibliographyBlock( page );
	const entries = await importCitations(
		page,
		editorFrame,
		DOI_SAMPLES[ 1 ],
		1
	);

	await expect
		.poll(
			async () => ( await entries.first().textContent() )?.trim() || '',
			{
				timeout: 45_000,
			}
		)
		.not.toBe( '' );
} );

test( 'bibliography block imports two pasted DOIs together', async ( {
	page,
} ) => {
	test.setTimeout( 120_000 );

	const editorFrame = await createPostWithBibliographyBlock( page );

	await importCitations( page, editorFrame, DOI_SAMPLES.join( '\n\n' ), 2 );
} );

test( 'bibliography block imports the demo DOI, PMID, and BibTeX content', async ( {
	page,
} ) => {
	test.setTimeout( 150_000 );

	const editorFrame = await createPostWithBibliographyBlock( page );

	await importCitations( page, editorFrame, DEMO_IMPORT_INPUT, 4 );
} );

// Live check of the PMCID proxy against NCBI's PMC citation exporter. Kept
// separate from the demo import so a PMC-side failure is attributed to PMCID.
test( 'bibliography block imports a PubMed Central PMCID', async ( {
	page,
} ) => {
	test.setTimeout( 120_000 );

	const editorFrame = await createPostWithBibliographyBlock( page );

	// Hit the proxy route directly first. If NCBI rejects the request, the
	// failure message carries the proxy's error code and upstream status
	// instead of only "no entry appeared" from the UI assertion below.
	const proxyResult = await page.evaluate( async () => {
		try {
			const data = await window.wp.apiFetch( {
				path: '/bibliography/v1/pmcid/PMC3531190',
			} );
			return { ok: true, title: data?.title, type: data?.type };
		} catch ( error ) {
			return {
				ok: false,
				code: error?.code,
				message: error?.message,
				data: error?.data,
			};
		}
	} );

	expect(
		proxyResult.ok,
		`PMCID proxy failed: ${ JSON.stringify( proxyResult ) }`
	).toBe( true );
	expect( typeof proxyResult.title ).toBe( 'string' );

	await importCitations( page, editorFrame, 'PMCID: PMC3531190', 1 );
} );

// Live check that CrossRef (through the DOI) and PubMed (through the PMID
// proxy) records keep their journal abbreviation, which IEEE and Vancouver
// print and the RIS export writes as J2. Read from the block's stored CSL,
// so it covers the resolvers, normalization, and both sanitizers.
test( 'imported DOI and PMID records keep the journal abbreviation', async ( {
	page,
} ) => {
	test.setTimeout( 150_000 );

	const editorFrame = await createPostWithBibliographyBlock( page );

	await importCitations(
		page,
		editorFrame,
		`${ DOI_SAMPLES[ 1 ] }\n\nPMID:26673779`,
		2
	);

	const records = await page.evaluate( () =>
		window.wp.data
			.select( 'core/block-editor' )
			.getBlocks()
			.filter(
				( block ) => block.name === 'bibliography-builder/bibliography'
			)
			.flatMap( ( block ) => block.attributes.citations || [] )
			.map( ( citation ) => ( {
				DOI: citation.csl?.DOI,
				PMID: citation.csl?.PMID,
				containerTitle: citation.csl?.[ 'container-title' ],
				short: citation.csl?.[ 'container-title-short' ],
			} ) )
	);

	test.info().annotations.push( {
		type: 'journal abbreviations',
		description: JSON.stringify( records ),
	} );

	expect( records ).toHaveLength( 2 );

	for ( const record of records ) {
		expect(
			typeof record.short === 'string' && record.short !== '',
			`no container-title-short: ${ JSON.stringify( record ) }`
		).toBe( true );
	}
} );

// arXiv's robot detection answers HTTP 403 ("Access Denied") to addresses it
// has flagged, and GitHub's runners share addresses with every other job on
// them, so a 403 here says nothing about Borges. The live check treats it like
// a rate limit: a warning, not a failure.
const ARXIV_UNAVAILABLE_STATUSES = [ 403 ];

// Live check of the arXiv proxy against export.arxiv.org: the REST route, the
// PHP resolver's request, and its Atom-to-CSL mapping on a real response. An
// upstream outage, rate limit, or robot block is a warning, not a failure: see
// skipWhenUpstreamUnavailable(). The editor import is checked separately below
// against a fixture, so it runs whatever arXiv answers today.
test( 'arXiv proxy resolves a preprint from the live arXiv API', async ( {
	page,
} ) => {
	test.setTimeout( 90_000 );

	await ensurePluginActivated( page );
	await page.goto( '/wp-admin/post-new.php' );
	await page.waitForFunction(
		() => typeof window.wp?.apiFetch === 'function'
	);

	const proxyResult = await page.evaluate( async () => {
		try {
			const data = await window.wp.apiFetch( {
				path: '/bibliography/v1/arxiv?id=1706.03762',
			} );
			return { ok: true, title: data?.title, doi: data?.DOI };
		} catch ( error ) {
			return {
				ok: false,
				code: error?.code,
				message: error?.message,
				data: error?.data,
			};
		}
	} );

	if (
		skipWhenUpstreamUnavailable(
			'arXiv',
			proxyResult,
			ARXIV_UNAVAILABLE_STATUSES
		)
	) {
		return;
	}

	expect(
		proxyResult.ok,
		`arXiv proxy failed: ${ JSON.stringify( proxyResult ) }`
	).toBe( true );
	expect( proxyResult.title ).toBe( ARXIV_FIXTURE.title );
	expect( proxyResult.doi ).toBe( ARXIV_FIXTURE.DOI );
} );

// The editor side of an arXiv import: detecting "arXiv:…" input, calling the
// plugin's arXiv route, formatting the record through /format, and showing
// the entry. The browser's request to the arXiv route is answered with the
// fixture, so this test never depends on export.arxiv.org; the live check
// above covers the PHP side. Every other request, /format included, still
// reaches the Playground WordPress.
test( 'bibliography block imports an arXiv preprint', async ( { page } ) => {
	test.setTimeout( 90_000 );

	const arxivRequests = [];
	// apiFetch may send the path as /wp-json/… or as an encoded ?rest_route=,
	// depending on permalinks, so match on the decoded URL.
	await page.route(
		( url ) =>
			decodeURIComponent( url.href ).includes( '/bibliography/v1/arxiv' ),
		( route ) => {
			arxivRequests.push( route.request().url() );
			return route.fulfill( { json: ARXIV_FIXTURE } );
		}
	);

	const editorFrame = await createPostWithBibliographyBlock( page );
	const entries = await importCitations(
		page,
		editorFrame,
		'arXiv:1706.03762',
		1
	);

	expect( arxivRequests ).toHaveLength( 1 );
	expect( decodeURIComponent( arxivRequests[ 0 ] ) ).toContain(
		'id=1706.03762'
	);
	await expect( entries.first() ).toContainText(
		'Attention Is All You Need'
	);

	// The block stores the fixture's record: the arXiv DOI, the preprint
	// number, and every author. Checked on the stored CSL rather than the entry
	// text, which shows only the bare title until the block has formatted text.
	const storedCsl = await page.evaluate( () => {
		const block = window.wp.data
			.select( 'core/block-editor' )
			.getBlocks()
			.find(
				( { name } ) => name === 'bibliography-builder/bibliography'
			);
		return block?.attributes?.citations?.[ 0 ]?.csl ?? null;
	} );

	expect( storedCsl ).toMatchObject( {
		DOI: ARXIV_FIXTURE.DOI,
		number: ARXIV_FIXTURE.number,
		author: ARXIV_FIXTURE.author,
	} );
} );

// Live check of the read-only Abilities API integration (WordPress 6.9+).
// Discovery first, then a run of borges/validate-citations, which needs no
// post fixture. Read-only abilities run over GET with an `input` argument.
test( 'Borges read-only abilities are discoverable and runnable', async ( {
	page,
} ) => {
	test.setTimeout( 90_000 );

	await ensurePluginActivated( page );
	await page.goto( '/wp-admin/post-new.php' );
	await page.waitForFunction(
		() => typeof window.wp?.apiFetch === 'function'
	);

	const result = await page.evaluate( async () => {
		const call = async ( options ) => {
			try {
				return { ok: true, data: await window.wp.apiFetch( options ) };
			} catch ( error ) {
				return {
					ok: false,
					code: error?.code,
					message: error?.message,
					data: error?.data,
				};
			}
		};

		const names = [
			'borges/get-bibliographies',
			'borges/export-bibliography',
			'borges/validate-citations',
		];
		const discovered = {};
		for ( const name of names ) {
			discovered[ name ] = await call( {
				path: `/wp-abilities/v1/abilities/${ name }`,
			} );
		}

		const query = new URLSearchParams( {
			'input[items][0][type]': 'book',
			'input[items][0][title]': 'Live Ability Check',
			'input[items][1][type]': 'not-a-csl-type',
		} );
		const run = await call( {
			path: `/wp-abilities/v1/abilities/borges/validate-citations/run?${ query }`,
		} );

		return { discovered, run };
	} );

	for ( const [ name, response ] of Object.entries( result.discovered ) ) {
		expect(
			response.ok,
			`${ name } not discoverable: ${ JSON.stringify( response ) }`
		).toBe( true );
		expect( response.data?.category ).toBe( 'bibliography' );
	}

	expect(
		result.run.ok,
		`validate-citations run failed: ${ JSON.stringify( result.run ) }`
	).toBe( true );
	expect( result.run.data.valid ).toBe( false );
	expect( result.run.data.results[ 0 ].valid ).toBe( true );
	expect( result.run.data.results[ 1 ].valid ).toBe( false );
} );

// Live check of the ISBN proxy against Open Library's Books API. The ISBN is
// the example Open Library's API documentation uses.
//
// An upstream outage or rate limit is a warning, not a failure: see
// skipWhenUpstreamUnavailable().
test( 'bibliography block imports a book by ISBN', async ( { page } ) => {
	test.setTimeout( 120_000 );

	const editorFrame = await createPostWithBibliographyBlock( page );

	const proxyResult = await page.evaluate( async () => {
		try {
			const data = await window.wp.apiFetch( {
				path: '/bibliography/v1/isbn/9780140328721',
			} );
			return { ok: true, type: data?.type, title: data?.title };
		} catch ( error ) {
			// Diagnostic only: probe the upstream endpoints directly so one
			// failed run shows which ones answer from CI. Each probe gets a
			// short timeout so a hanging host cannot eat the test's budget.
			const probes = {
				booksApiData:
					'https://openlibrary.org/api/books?bibkeys=ISBN:9780140328721&format=json&jscmd=data',
				edition: 'https://openlibrary.org/isbn/9780140328721.json',
				googleBooks:
					'https://www.googleapis.com/books/v1/volumes?q=isbn:9780140328721',
			};
			const direct = {};
			for ( const [ name, url ] of Object.entries( probes ) ) {
				try {
					const response = await window.fetch( url, {
						signal: AbortSignal.timeout( 5000 ),
					} );
					direct[ name ] = {
						status: response.status,
						body: ( await response.text() ).slice( 0, 200 ),
					};
				} catch ( fetchError ) {
					direct[ name ] = { error: String( fetchError ) };
				}
			}
			return {
				ok: false,
				code: error?.code,
				message: error?.message,
				data: error?.data,
				direct,
			};
		}
	} );

	if ( skipWhenUpstreamUnavailable( 'ISBN', proxyResult ) ) {
		return;
	}

	expect(
		proxyResult.ok,
		`ISBN proxy failed: ${ JSON.stringify( proxyResult ) }`
	).toBe( true );
	expect( proxyResult.type ).toBe( 'book' );
	expect( proxyResult.title ).toMatch( /Fantastic Mr\.? Fox/i );

	await importCitations( page, editorFrame, 'ISBN 978-0-14-032872-1', 1 );
} );
