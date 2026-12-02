/**
 * Note citations in the real block editor.
 *
 * In an OSCOLA post, Cite adds a core footnote holding the citation: the full
 * note for the first one (from the formatter's citation layout), and
 * "Hart (n 1) 140" after that. Unit tests pin the module; this spec checks
 * what only a real editor shows: core's footnote marker, the `footnotes`
 * meta, the Footnotes block, and the published page.
 *
 * Run via: npm run test:e2e:playground
 */
const { test, expect } = require( '@playwright/test' );
const { waitForEditorReady, getEditorCanvas } = require( './helpers/editor' );

const HART = {
	id: 'hart',
	csl: {
		id: 'hart',
		type: 'book',
		title: 'The Concept of Law',
		publisher: 'Clarendon Press',
		author: [ { family: 'Hart', given: 'H. L. A.' } ],
		issued: { 'date-parts': [ [ 1961 ] ] },
	},
	formattedText: 'Hart HLA, The Concept of Law (Clarendon Press 1961)',
	displayOverride: null,
};

// What `/format` returns for HART's OSCOLA full note, before the pinpoint:
// plain text, which the editor italicizes. CslNoteGoldenTest pins the formatter.
const HART_FULL_NOTE = 'HLA Hart, The Concept of Law (Clarendon Press 1961)';

async function ensurePluginActivated( page ) {
	await page.goto( '/wp-admin/plugins.php' );

	const row = page
		.locator( 'tr[data-plugin$="/bibliography-builder.php"]' )
		.first();

	await expect( row ).toBeVisible();

	const activate = row.locator( 'a[href*="action=activate"]' );

	if ( await activate.count() ) {
		await activate.click();
		await page.waitForLoadState( 'networkidle' );
	}
}

async function dismissEditorOverlay( page ) {
	for ( let attempt = 0; attempt < 3; attempt += 1 ) {
		const dialog = page.getByRole( 'dialog' ).first();
		const close = dialog
			.getByRole( 'button', { name: /Close|Dismiss|Got it|Skip/i } )
			.first();

		if (
			( await dialog.isVisible().catch( () => false ) ) &&
			( await close.isVisible().catch( () => false ) )
		) {
			await close.click( { force: true } );
		}

		await page.keyboard.press( 'Escape' ).catch( () => {} );
	}
}

/**
 * Put the caret at the end of a paragraph and cite the entry in a footnote.
 *
 * @param {import('@playwright/test').Page} page     Page.
 * @param {Object}                          canvas   Editor canvas.
 * @param {string}                          clientId Paragraph block.
 * @param {string}                          locator  Pinpoint.
 */
async function citeInFootnote( page, canvas, clientId, locator ) {
	const paragraph = canvas.locator( `[data-block="${ clientId }"]` );

	await paragraph.click();
	await page.keyboard.press( 'End' );
	await page
		.getByRole( 'toolbar', { name: 'Block tools' } )
		.getByRole( 'button', { name: 'More' } )
		.click();
	await page.getByRole( 'menuitem', { name: 'Cite' } ).click();

	const popover = page.locator( '.bibliography-builder-citation-popover' );

	await popover.getByRole( 'button', { name: /Hart/ } ).click();
	await expect( popover.getByLabel( 'In a footnote' ) ).toBeChecked();
	await popover
		.getByLabel( 'Page, chapter or section (optional)' )
		.fill( locator );
	await popover.getByRole( 'button', { name: 'Add footnote' } ).click();
	await expect( popover ).toBeHidden( { timeout: 15_000 } );
}

function readFootnotes( page ) {
	return page.evaluate( () =>
		JSON.parse(
			window.wp.data
				.select( 'core/editor' )
				.getEditedPostAttribute( 'meta' ).footnotes || '[]'
		)
	);
}

/**
 * Answer the editor's full-note request (`/format` with `layout: "citation"`)
 * with what the formatter returns for HART, and let every other request reach
 * WordPress.
 *
 * CI's Playground mounts the checkout without `vendor/` (the Playwright job
 * runs no `composer install`), so citeproc-php is missing there and the real
 * route fails; the editor would then fall back to the short form. PHPUnit
 * (`CslNoteGoldenTest`) pins the formatter's notes, so this spec checks what
 * only the editor does with one: the footnote, its marker, and the page.
 *
 * @param {import('@playwright/test').Page} page Page.
 * @return {Promise<Array<Object>>} The request bodies answered.
 */
async function answerFullNotes( page ) {
	const answered = [];

	// apiFetch may send the path as /wp-json/… or as an encoded ?rest_route=,
	// depending on permalinks, so match on the decoded URL.
	await page.route(
		( url ) =>
			decodeURIComponent( url.href ).includes(
				'/bibliography/v1/format'
			),
		( route ) => {
			const body = route.request().postDataJSON() || {};

			if ( body.layout !== 'citation' ) {
				return route.continue();
			}

			answered.push( body );

			return route.fulfill( {
				json: {
					entries: ( body.locators || [] ).map( ( locator ) => ( {
						text: `${ HART_FULL_NOTE } ${ locator }`.trim(),
					} ) ),
				},
			} );
		}
	);

	return answered;
}

test( 'Cite adds OSCOLA footnotes: full first note, then the back-reference', async ( {
	page,
} ) => {
	const fullNoteRequests = await answerFullNotes( page );

	await ensurePluginActivated( page );
	await page.goto( '/wp-admin/post-new.php' );
	await waitForEditorReady( page );
	// The Welcome Guide's overlay would take the clicks below.
	await page.evaluate( () =>
		window.wp.data
			.dispatch( 'core/preferences' )
			.set( 'core/edit-post', 'welcomeGuide', false )
	);
	await dismissEditorOverlay( page );

	const ids = await page.evaluate( ( citation ) => {
		const { createBlock } = window.wp.blocks;
		const editor = window.wp.data.dispatch( 'core/block-editor' );
		const first = createBlock( 'core/paragraph', {
			content: 'Law is a union of rules',
		} );
		const second = createBlock( 'core/paragraph', {
			content: 'Officials accept the rule of recognition',
		} );
		const bibliography = createBlock( 'bibliography-builder/bibliography', {
			citationStyle: 'oscola',
			bibliographyId: 'notes-e2e',
			citations: [ citation ],
		} );

		editor.insertBlocks( [ first, second, bibliography ] );

		return [ first.clientId, second.clientId ];
	}, HART );
	const canvas = await getEditorCanvas( page );

	await citeInFootnote( page, canvas, ids[ 0 ], '135' );

	await expect
		.poll( async () => ( await readFootnotes( page ) ).length )
		.toBe( 1 );

	let notes = await readFootnotes( page );

	// One full-note request, for OSCOLA, with the pinpoint.
	expect( fullNoteRequests ).toHaveLength( 1 );
	expect( fullNoteRequests[ 0 ] ).toMatchObject( {
		style: 'oscola',
		locators: [ '135' ],
	} );
	expect( notes[ 0 ].content ).toContain( 'data-locator="135"' );
	expect( notes[ 0 ].content ).toContain(
		'<em>The Concept of Law</em> (Clarendon Press 1961) 135</a>.'
	);
	await expect( canvas.locator( 'sup.fn[data-fn]' ) ).toHaveCount( 1 );
	await expect( canvas.locator( '.wp-block-footnotes li' ) ).toHaveCount( 1 );

	await citeInFootnote( page, canvas, ids[ 1 ], '140' );

	await expect
		.poll( async () => ( await readFootnotes( page ) ).length )
		.toBe( 2 );
	notes = await readFootnotes( page );
	expect( notes[ 1 ].content ).toContain( '>Hart (n 1) 140</a>.' );
	// One Footnotes block, two notes.
	await expect( canvas.locator( '.wp-block-footnotes' ) ).toHaveCount( 1 );
	await expect( canvas.locator( '.wp-block-footnotes li' ) ).toHaveCount( 2 );

	// Inside a note, Cite inserts the note form: a later citation here.
	await canvas
		.locator( '.wp-block-footnotes li' )
		.nth( 1 )
		.locator( '[contenteditable]' )
		.click();
	await page.keyboard.press( 'End' );
	await page.keyboard.type( ' See also ' );
	// Typing hides the block toolbar until the mouse moves.
	await page.mouse.move( 10, 10 );
	await page.mouse.move( 200, 200 );
	await page
		.getByRole( 'toolbar', { name: 'Block tools' } )
		.getByRole( 'button', { name: 'More' } )
		.click();
	await page.getByRole( 'menuitem', { name: 'Cite' } ).click();

	const popover = page.locator( '.bibliography-builder-citation-popover' );

	await popover.getByRole( 'button', { name: /Hart/ } ).click();
	await expect( popover.getByLabel( 'In a footnote' ) ).toHaveCount( 0 );
	await popover
		.getByLabel( 'Page, chapter or section (optional)' )
		.fill( '150' );
	await expect( popover ).toContainText( 'Inserts: Hart (n 1) 150' );
	await popover.getByRole( 'button', { name: 'Insert citation' } ).click();
	await expect
		.poll( async () => ( await readFootnotes( page ) )[ 1 ].content )
		.toContain( '>Hart (n 1) 150</a>' );

	const link = await page.evaluate( async () => {
		const { dispatch, select } = window.wp.data;

		dispatch( 'core/editor' ).editPost( {
			title: 'Note citations',
			status: 'publish',
		} );
		await dispatch( 'core/editor' ).savePost();

		return select( 'core/editor' ).getCurrentPost().link;
	} );

	await page.goto( link );

	const footnotes = page.locator( '.wp-block-footnotes li' );

	await expect( footnotes ).toHaveCount( 2 );
	await expect( footnotes.nth( 0 ) ).toContainText(
		'The Concept of Law (Clarendon Press 1961) 135'
	);
	await expect( footnotes.nth( 1 ) ).toContainText(
		'Hart (n 1) 140. See also Hart (n 1) 150'
	);
	await expect(
		footnotes.nth( 1 ).locator( 'a.bibliography-builder-citation' ).first()
	).toHaveAttribute( 'href', '#ref-hart' );
} );
