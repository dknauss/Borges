import '@testing-library/jest-dom';
import React from 'react';
import {
	render,
	screen,
	waitFor,
	fireEvent,
	createEvent,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Edit from './edit';
import { parsePastedInput } from './lib/parser';
import {
	buildPlainTextBibliographyContent,
	downloadBibtexExport,
	downloadBiblatexExport,
	downloadCslJsonExport,
	downloadRisExport,
} from './lib/export';
import { copyTextToClipboard } from './lib/clipboard';
import {
	formatBibliographyEntries,
	formatBibliographyEntry,
} from './lib/formatting/csl';

jest.mock( '@wordpress/i18n', () => ( {
	__: ( text ) => text,
	isRTL: () => false,
	_n: ( single, plural, count ) => ( count === 1 ? single : plural ),
	sprintf: ( template, ...values ) =>
		template.replace( /%((\d+)\$)?[sd]/g, ( match, _pos, index ) => {
			const valueIndex = index ? Number( index ) - 1 : 0;
			return String( values[ valueIndex ] ?? '' );
		} ),
} ) );

jest.mock( '@wordpress/notices', () => ( {
	store: 'core/notices',
} ) );

jest.mock( '@wordpress/data', () =>
	require( './test-utils/wordpress-data-notices-mock' ).createWordpressDataNoticesMock()
);

jest.mock( '@wordpress/block-editor', () => {
	const ReactLocal = require( 'react' );

	return {
		useBlockProps: () => ( {
			className: 'wp-block-bibliography-builder-bibliography',
		} ),
		InspectorControls: ( { children } ) =>
			ReactLocal.createElement( ReactLocal.Fragment, null, children ),
		BlockControls: ( { children } ) =>
			ReactLocal.createElement( ReactLocal.Fragment, null, children ),
	};
} );

jest.mock( '@wordpress/components', () => {
	const ReactLocal = require( 'react' );

	return {
		PanelBody: ( { title, children } ) =>
			ReactLocal.createElement(
				'section',
				null,
				ReactLocal.createElement( 'h2', null, title ),
				children
			),
		SelectControl: ( { label, value, options, onChange, help } ) =>
			ReactLocal.createElement(
				ReactLocal.Fragment,
				null,
				ReactLocal.createElement(
					'label',
					null,
					label,
					ReactLocal.createElement(
						'select',
						{
							'aria-label': label,
							value,
							onChange: ( event ) =>
								onChange?.( event.target.value ),
						},
						options.map( ( option ) =>
							ReactLocal.createElement(
								'option',
								{
									key: option.value,
									value: option.value,
								},
								option.label
							)
						)
					)
				),
				help ? ReactLocal.createElement( 'p', null, help ) : null
			),
		Placeholder: ( {
			label,
			instructions,
			notices,
			className,
			children,
		} ) =>
			ReactLocal.createElement(
				'section',
				{ className },
				label ? ReactLocal.createElement( 'h2', null, label ) : null,
				instructions
					? ReactLocal.createElement( 'p', null, instructions )
					: null,
				notices || null,
				children
			),
		Notice: ( { status = 'info', onRemove, children, className } ) =>
			ReactLocal.createElement(
				'div',
				{
					role: 'status',
					className: `${
						className || ''
					} components-notice is-${ status }`.trim(),
				},
				children,
				onRemove
					? ReactLocal.createElement(
							'button',
							{
								type: 'button',
								'aria-label': 'Dismiss',
								onClick: onRemove,
							},
							'Dismiss'
						)
					: null
			),
		Snackbar: ( { onRemove, children, className } ) =>
			ReactLocal.createElement(
				'div',
				{
					role: 'status',
					className:
						`${ className || '' } components-snackbar`.trim(),
				},
				children,
				onRemove
					? ReactLocal.createElement(
							'button',
							{
								type: 'button',
								'aria-label': 'Dismiss',
								onClick: onRemove,
							},
							'Dismiss'
						)
					: null
			),
		BaseControl: ( { label, children } ) =>
			ReactLocal.createElement( 'label', null, label, children ),
		Button: ( { label, className, onClick, children, ...rest } ) =>
			ReactLocal.createElement(
				'button',
				{
					type: 'button',
					className,
					'aria-label': label,
					'aria-expanded': rest[ 'aria-expanded' ],
					disabled: rest.disabled,
					onClick,
				},
				children || 'icon'
			),
		TextControl: ( { label, value, disabled, onChange } ) =>
			ReactLocal.createElement( 'input', {
				'aria-label': label,
				value,
				disabled,
				readOnly: ! onChange,
				onChange: ( event ) => onChange?.( event.target.value ),
			} ),
		ToggleControl: ( { label, checked, onChange, help } ) =>
			ReactLocal.createElement(
				ReactLocal.Fragment,
				null,
				ReactLocal.createElement(
					'label',
					null,
					ReactLocal.createElement( 'input', {
						type: 'checkbox',
						'aria-label': label,
						checked,
						onChange: ( event ) =>
							onChange?.( event.target.checked ),
					} ),
					label
				),
				help ? ReactLocal.createElement( 'p', null, help ) : null
			),
		ToolbarGroup: ( { children } ) =>
			ReactLocal.createElement( 'div', null, children ),
		ToolbarButton: ( { label, isPressed, onClick, icon } ) =>
			ReactLocal.createElement(
				'button',
				{
					type: 'button',
					'aria-label': label,
					'aria-pressed': isPressed ? 'true' : 'false',
					onClick,
				},
				icon ? ReactLocal.createElement( icon ) : label
			),
		ToolbarDropdownMenu: ( { label, controls } ) =>
			ReactLocal.createElement(
				'div',
				{ role: 'menu', 'aria-label': label },
				controls.map( ( control ) =>
					ReactLocal.createElement(
						'button',
						{
							key: control.title,
							type: 'button',
							role: control.role,
							'aria-checked': control.isActive ? 'true' : 'false',
							onClick: control.onClick,
						},
						control.title
					)
				)
			),
	};
} );

jest.mock( '@wordpress/icons', () => ( {
	alignCenter: 'align-center',
	alignLeft: 'align-left',
	alignRight: 'align-right',
	chevronDown: 'chevron-down',
	chevronUp: 'chevron-up',
} ) );

jest.mock( './lib/wp-icons', () => {
	const ReactLocal = require( 'react' );
	const MockIcon = () =>
		ReactLocal.createElement( 'span', { 'aria-hidden': 'true' } );

	return {
		ChevronDownIcon: MockIcon,
		ChevronUpIcon: MockIcon,
		PasteImportIcon: MockIcon,
		ManualEntryIcon: MockIcon,
		StructuredEditIcon: MockIcon,
		EditIcon: MockIcon,
		CopyIcon: MockIcon,
		ResetIcon: MockIcon,
		DeleteIcon: MockIcon,
		ConfirmIcon: MockIcon,
		CancelIcon: MockIcon,
	};
} );
jest.mock( '@wordpress/element', () => {
	const ReactLocal = require( 'react' );
	const ReactDOMLocal = require( 'react-dom' );

	return {
		createElement: ReactLocal.createElement,
		createPortal: ReactDOMLocal.createPortal,
		Fragment: ReactLocal.Fragment,
		useState: ReactLocal.useState,
		useRef: ReactLocal.useRef,
		useCallback: ReactLocal.useCallback,
		useEffect: ReactLocal.useEffect,
		useLayoutEffect: ReactLocal.useLayoutEffect,
		useMemo: ReactLocal.useMemo,
	};
} );

jest.mock( './lib/parser', () => ( {
	parsePastedInput: jest.fn(),
	validateAndSanitizeCsl: jest.fn( ( csl ) => csl ),
} ) );

jest.mock( './lib/export', () => ( {
	buildPlainTextBibliographyContent: jest.fn(
		() => 'Alpha citation\nBeta citation\n'
	),
	downloadBibtexExport: jest.fn(),
	downloadBiblatexExport: jest.fn(),
	downloadCslJsonExport: jest.fn(),
	downloadRisExport: jest.fn(),
} ) );

jest.mock( './lib/clipboard', () => ( {
	copyTextToClipboard: jest.fn(),
} ) );

jest.mock( './lib/formatting/csl', () => {
	const getFormattedCitation = ( item ) =>
		item.title || item[ 'container-title' ] || 'Formatted citation';

	return {
		__esModule: true,
		formatBibliographyEntries: jest.fn( ( cslItems ) =>
			cslItems.map( getFormattedCitation )
		),
		formatBibliographyEntry: jest.fn( getFormattedCitation ),
	};
} );

jest.mock( './lib/formatting', () => ( {
	getAutoFormattedText: jest.fn(
		( citation ) =>
			citation.formattedText || citation.csl.title || 'Formatted citation'
	),
	getDisplayText: jest.fn(
		( citation ) =>
			citation.displayOverride ||
			citation.formattedText ||
			citation.csl.title ||
			'Formatted citation'
	),
	getPlainDisplayText: jest.fn(
		( citation ) =>
			citation.displayOverride ||
			citation.formattedText ||
			citation.csl.title ||
			'Formatted citation'
	),
	getDisplaySegments: jest.fn( ( citation ) => [
		{
			text:
				citation.displayOverride ||
				citation.formattedText ||
				citation.csl.title ||
				'Formatted citation',
			italic: false,
		},
	] ),
	getStyleDefinition: jest.fn( ( styleKey ) => {
		const definitions = {
			'chicago-notes-bibliography': {
				label: 'Chicago Notes-Bibliography',
				family: 'notes',
				listType: 'ul',
			},
			'chicago-author-date': {
				label: 'Chicago Author-Date',
				family: 'author-date',
				listType: 'ul',
			},
			'apa-7': {
				label: 'APA 7',
				family: 'author-date',
				listType: 'ul',
			},
			'mla-9': {
				label: 'MLA 9',
				family: 'author-date',
				listType: 'ul',
			},
			harvard: {
				label: 'Harvard',
				family: 'author-date',
				listType: 'ul',
			},
			ieee: {
				label: 'IEEE',
				family: 'numeric',
				listType: 'ol',
			},
			vancouver: {
				label: 'Vancouver',
				family: 'numeric',
				listType: 'ol',
			},
			oscola: {
				label: 'OSCOLA',
				family: 'notes',
				listType: 'ul',
			},
			abnt: {
				label: 'ABNT',
				family: 'author-date',
				listType: 'ul',
			},
		};

		const resolved =
			definitions[ styleKey ] ||
			definitions[ 'chicago-notes-bibliography' ];

		return {
			key: styleKey,
			...resolved,
		};
	} ),
	getSelectableStyles: jest.fn( () => [
		{
			label: 'Chicago Notes-Bibliography',
			value: 'chicago-notes-bibliography',
		},
		{
			label: 'Chicago Author-Date',
			value: 'chicago-author-date',
		},
		{
			label: 'APA 7',
			value: 'apa-7',
		},
		{
			label: 'MLA 9',
			value: 'mla-9',
		},
		{
			label: 'Harvard',
			value: 'harvard',
		},
		{
			label: 'IEEE',
			value: 'ieee',
		},
		{
			label: 'Vancouver',
			value: 'vancouver',
		},
		{
			label: 'OSCOLA',
			value: 'oscola',
		},
		{
			label: 'ABNT',
			value: 'abnt',
		},
	] ),
	getHeadingPlaceholder: jest.fn( ( styleKey ) => {
		const placeholders = {
			'chicago-notes-bibliography': 'Bibliography',
			'chicago-author-date': 'References',
			'apa-7': 'References',
			'mla-9': 'Works Cited',
			harvard: 'References',
			ieee: 'References',
			vancouver: 'References',
			oscola: 'Bibliography',
			abnt: 'Referências',
		};

		return placeholders[ styleKey ] || 'Bibliography';
	} ),
	getDefaultHeadingText: jest.fn(
		( styleKey = 'chicago-notes-bibliography' ) => {
			const placeholders = {
				'chicago-notes-bibliography': 'Bibliography',
				'chicago-author-date': 'References',
				'apa-7': 'References',
				'mla-9': 'Works Cited',
				harvard: 'References',
				ieee: 'References',
				vancouver: 'References',
				oscola: 'Bibliography',
				abnt: 'Referências',
			};

			return placeholders[ styleKey ] || 'Bibliography';
		}
	),
	getListSemantics: jest.fn( ( styleKey ) =>
		[ 'ieee', 'vancouver' ].includes( styleKey ) ? 'ol' : 'ul'
	),
} ) );

function EditHarness( {
	initialCitations = [],
	initialStyle = 'chicago-notes-bibliography',
	initialHeadingText = '',
	initialHeadingLevel = 0,
	initialOutputJsonLd = true,
	initialOutputCoins = false,
	initialOutputCslJson = false,
} ) {
	const [ attributes, setAttributes ] = React.useState( {
		citationStyle: initialStyle,
		headingText: initialHeadingText,
		headingLevel: initialHeadingLevel,
		outputJsonLd: initialOutputJsonLd,
		outputCoins: initialOutputCoins,
		outputCslJson: initialOutputCslJson,
		citations: initialCitations,
	} );

	return (
		<>
			<Edit
				attributes={ attributes }
				setAttributes={ ( nextAttributes ) =>
					setAttributes( ( previousAttributes ) => ( {
						...previousAttributes,
						...nextAttributes,
					} ) )
				}
			/>
			<EditorSnackbars />
		</>
	);
}

/**
 * Stand-in for the editor's own snackbar list, outside the block, which
 * shows the notices sent to the `global` context.
 */
function EditorSnackbars() {
	const { useSelect } = require( '@wordpress/data' );
	const notices = useSelect(
		( select ) => select( 'core/notices' ).getNotices( 'global' ) || [],
		[]
	);

	return (
		<div className="test-editor-snackbars">
			{ notices.map( ( notice ) => (
				<div
					key={ notice.id }
					role="status"
					className="components-snackbar"
				>
					{ notice.content }
				</div>
			) ) }
		</div>
	);
}

function createCitation( {
	id,
	family,
	year,
	title,
	rendered = title,
	formattedText = rendered,
	displayOverride = null,
	inputFormat = 'doi',
	parseConfidence,
	type = 'article-journal',
	containerTitle,
	publisher,
	page,
	doi,
	parseWarnings = [],
} ) {
	return {
		id,
		csl: {
			type,
			title,
			rendered,
			...( containerTitle
				? {
						'container-title': containerTitle,
					}
				: {} ),
			...( publisher
				? {
						publisher,
					}
				: {} ),
			...( page
				? {
						page,
					}
				: {} ),
			...( doi
				? {
						DOI: doi,
					}
				: {} ),
			author: family
				? [
						{
							family,
						},
					]
				: [],
			issued: year
				? {
						'date-parts': [ [ year ] ],
					}
				: undefined,
		},
		formattedText,
		displayOverride,
		inputRaw: title,
		inputFormat,
		parseConfidence,
		parseWarnings,
		parsedAt: '2026-03-31T00:00:00Z',
	};
}

// The mocked notices store is module-level state shared by every render in
// this file; reset it per test so a notice left by one test (and its Dismiss
// button) never leaks into another under --randomize.
beforeEach( () => {
	require( '@wordpress/data' ).__unstableResetNotices();
} );

describe( 'Edit focus management', () => {
	beforeEach( () => {
		jest.clearAllMocks();
		buildPlainTextBibliographyContent.mockReset();
		buildPlainTextBibliographyContent.mockReturnValue(
			'Alpha citation\nBeta citation\n'
		);
		downloadBibtexExport.mockReset();
		downloadBiblatexExport.mockReset();
		downloadCslJsonExport.mockReset();
		downloadRisExport.mockReset();
		copyTextToClipboard.mockReset();
	} );

	it( 'shows DOI/BibTeX-only guidance when parsing fails without entries', async () => {
		parsePastedInput.mockResolvedValue( {
			entries: [],
			errors: [],
			truncated: false,
		} );

		render( <EditHarness /> );

		expect(
			screen.getByPlaceholderText(
				'Add DOI(s), PubMed/PMID or PMCID records, arXiv IDs, ISBNs, OCLC/LCCN/Open Library numbers, Internet Archive links, BibTeX entries, CSL-JSON, and citations in supported styles for books, articles, chapters, and webpages. Separate multiple formatted citations with a blank line.'
			)
		).toBeInTheDocument();

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'Some free-text citation'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Paste a DOI, PMID (PubMed ID), PMCID, arXiv ID, ISBN, OCLC or LCCN number, Open Library ID, Internet Archive link, BibTeX entry, RIS record, CSL-JSON, or supported citation for a book, article, chapter, or webpage. Separate multiple formatted citations with a blank line.'
		);
	} );

	it( 'does not replay pasted citation text in parse failure feedback', async () => {
		parsePastedInput.mockResolvedValue( {
			entries: [],
			errors: [
				'Paste a DOI, PMID (PubMed ID), PMCID, arXiv ID, ISBN, OCLC or LCCN number, Open Library ID, Internet Archive link, BibTeX entry, RIS record, CSL-JSON, or supported citation for a book, article, chapter, or webpage. Separate multiple formatted citations with a blank line.',
			],
			truncated: false,
			remainingInput: 'Private Draft Citation',
		} );

		render( <EditHarness /> );

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'Private Draft Citation'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		const status = await screen.findByRole( 'status' );

		expect( status ).toHaveTextContent(
			'Paste a DOI, PMID (PubMed ID), PMCID, arXiv ID, ISBN, OCLC or LCCN number, Open Library ID, Internet Archive link, BibTeX entry, RIS record, CSL-JSON, or supported citation for a book, article, chapter, or webpage. Separate multiple formatted citations with a blank line.'
		);
		expect( status ).not.toHaveTextContent( 'Private Draft Citation' );
		expect( screen.getByLabelText( 'Add citations' ) ).toHaveValue(
			'Private Draft Citation'
		);
	} );

	it( 'retains unparsed items in the add form after a partial paste succeeds', async () => {
		parsePastedInput.mockResolvedValue( {
			entries: [
				createCitation( {
					id: 'entry-a',
					family: 'Alpha',
					year: 2024,
					title: 'Alpha citation',
				} ),
			],
			errors: [
				'Paste a DOI, PMID (PubMed ID), PMCID, arXiv ID, ISBN, OCLC or LCCN number, Open Library ID, Internet Archive link, BibTeX entry, RIS record, CSL-JSON, or supported citation for a book, article, chapter, or webpage. Separate multiple formatted citations with a blank line.',
			],
			truncated: false,
			remainingInput: 'Unparsed citation chunk',
		} );

		render( <EditHarness /> );

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'Alpha citation\nBad chunk'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			"Added 1 citation. Couldn't parse 1 item. Unparsed items remain in the form."
		);
		expect( screen.getByLabelText( 'Add citations' ) ).toHaveValue(
			'Unparsed citation chunk'
		);
	} );

	it( 'reformats the full bibliography when parsed entries are appended', async () => {
		parsePastedInput.mockResolvedValue( {
			entries: [
				createCitation( {
					id: 'entry-b',
					family: 'Alpha',
					year: 2023,
					title: 'Alpha citation',
				} ),
			],
			errors: [],
			truncated: false,
			remainingInput: '',
		} );

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Zulu',
						year: 2024,
						title: 'Zulu citation',
					} ),
				] }
			/>
		);

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'10.1234/context-aware'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		await waitFor( () => {
			expect( formatBibliographyEntries ).toHaveBeenCalledWith(
				[
					expect.objectContaining( { title: 'Zulu citation' } ),
					expect.objectContaining( { title: 'Alpha citation' } ),
				],
				'chicago-notes-bibliography',
				expect.objectContaining( {
					onFallback: expect.any( Function ),
				} )
			);
		} );
	} );

	it( 'passes existing DOI values to the parser and reports skipped duplicate DOI input', async () => {
		parsePastedInput.mockResolvedValue( {
			entries: [],
			errors: [],
			truncated: false,
			remainingInput: '',
			skippedDuplicateCount: 1,
		} );

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
						doi: '10.1234/already-present',
					} ),
				] }
			/>
		);

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'https://doi.org/10.1234/already-present'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( parsePastedInput ).toHaveBeenCalledWith(
			'https://doi.org/10.1234/already-present',
			'chicago-notes-bibliography',
			expect.objectContaining( {
				deferFormatting: true,
				existingDoiValues: [ '10.1234/already-present' ],
			} )
		);
		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'No new citations added. Skipped 1 duplicate.'
		);
		expect( formatBibliographyEntries ).not.toHaveBeenCalled();
	} );

	it( 'does not parse when the bibliography already has 200 citations', async () => {
		render(
			<EditHarness
				initialCitations={ Array.from( { length: 200 }, ( _, index ) =>
					createCitation( {
						id: `entry-${ index }`,
						family: `Author ${ index }`,
						year: 2024,
						title: `Citation ${ index }`,
					} )
				) }
			/>
		);

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'10.1234/too-many'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'This bibliography already has the maximum of 200 citations. Remove a citation before adding another.'
		);
		expect( parsePastedInput ).not.toHaveBeenCalled();
		expect( formatBibliographyEntries ).not.toHaveBeenCalled();
	} );

	it( 'does not append parsed entries that would exceed the 200 citation total limit', async () => {
		// 201 entries returned by the mock — only 199 slots are available (200 - 1 existing).
		// Use 1 initial entry so the test renders quickly and stays below the soft cap.
		parsePastedInput.mockResolvedValue( {
			entries: Array.from( { length: 201 }, ( _, index ) =>
				createCitation( {
					id: `entry-new-${ index }`,
					family: `New ${ index }`,
					year: 2024,
					title: `New citation ${ index }`,
				} )
			),
			errors: [],
			truncated: false,
			remainingInput: '',
		} );

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-0',
						family: 'Existing',
						year: 2024,
						title: 'Existing citation',
					} ),
				] }
			/>
		);

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'10.1234/overflow'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Adding 201 citations would exceed the supported limit of 200 citations per bibliography. 199 slots remain; add fewer items or remove citations first.'
		);
		expect( formatBibliographyEntries ).not.toHaveBeenCalled();
		expect(
			screen.queryByText( 'New citation 0' )
		).not.toBeInTheDocument();
	} );

	it( 'keeps fallback and truncation details in the parse result notice', async () => {
		parsePastedInput.mockResolvedValue( {
			entries: [
				createCitation( {
					id: 'entry-fallback',
					family: 'Fallback',
					year: 2026,
					title: 'Fallback citation',
				} ),
			],
			errors: [],
			truncated: true,
			remainingInput: '',
		} );
		formatBibliographyEntries.mockImplementationOnce(
			( cslItems, style, options ) => {
				options.onFallback();
				return cslItems.map( () => 'Fallback formatted citation' );
			}
		);

		render( <EditHarness /> );

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'10.1234/fallback'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Added 1 citation. Only the first 50 items were processed. Formatter unavailable; added fallback citation text.'
		);
	} );

	it( 'does not commit parsed entries after delete supersedes a pending parse', async () => {
		let resolveParse;
		parsePastedInput.mockReturnValueOnce(
			new Promise( ( resolve ) => {
				resolveParse = resolve;
			} )
		);

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'existing',
						family: 'Alpha',
						year: 2024,
						title: 'Existing citation',
					} ),
				] }
			/>
		);

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'10.1234/pending'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );
		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Delete citation: Alpha 2024',
			} )
		);

		resolveParse( {
			entries: [
				createCitation( {
					id: 'pending-entry',
					family: 'Pending',
					year: 2025,
					title: 'Pending citation',
				} ),
			],
			errors: [],
			truncated: false,
			remainingInput: '',
		} );

		await waitFor( () => {
			expect(
				screen.queryByText( 'Pending citation' )
			).not.toBeInTheDocument();
		} );
		expect(
			screen.queryByText( 'Existing citation' )
		).not.toBeInTheDocument();
	} );

	it( 'shows a persistent error notice when parsing throws', async () => {
		parsePastedInput.mockRejectedValueOnce( new Error( 'parser failed' ) );

		render( <EditHarness /> );

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'10.1234/parser-failure'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Something went wrong while parsing. Please try again.'
		);
	} );

	it( 'moves focus to the first newly added entry after a successful parse', async () => {
		parsePastedInput.mockResolvedValue( {
			entries: [
				createCitation( {
					id: 'entry-b',
					family: 'Zulu',
					year: 2025,
					title: 'Zulu citation',
				} ),
				createCitation( {
					id: 'entry-a',
					family: 'Alpha',
					year: 2024,
					title: 'Alpha citation',
				} ),
			],
			errors: [],
			truncated: false,
		} );

		render( <EditHarness /> );

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'10.1234/example-doi'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		const firstEntry = await screen.findByText( 'Alpha citation' );

		await waitFor( () => {
			expect( firstEntry.closest( 'li' ) ).toHaveFocus();
		} );
	} );

	it( 're-sorts existing loaded citations into bibliography order', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'marks',
						family: 'Marks',
						year: 2023,
						title: 'The Book by Design',
					} ),
					createCitation( {
						id: 'borel',
						family: 'Borel',
						year: 2023,
						title: 'The Chicago Guide to Fact-Checking',
					} ),
				] }
			/>
		);

		const entries = screen.getAllByRole( 'listitem' );

		expect( entries[ 0 ] ).toHaveTextContent(
			'The Chicago Guide to Fact-Checking'
		);
		expect( entries[ 1 ] ).toHaveTextContent( 'The Book by Design' );
	} );

	it( 'preserves numeric-family order on load and re-sorts when switching to author-date', async () => {
		render(
			<EditHarness
				initialStyle="ieee"
				initialCitations={ [
					createCitation( {
						id: 'zulu',
						family: 'Zulu',
						year: 2024,
						title: 'Zulu citation',
					} ),
					createCitation( {
						id: 'alpha',
						family: 'Alpha',
						year: 2023,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		let entries = screen.getAllByRole( 'listitem' );
		expect( entries[ 0 ] ).toHaveTextContent( 'Zulu citation' );
		expect( entries[ 1 ] ).toHaveTextContent( 'Alpha citation' );

		await userEvent.selectOptions(
			screen.getByLabelText( 'Citation Style' ),
			'chicago-author-date'
		);

		await waitFor( () => {
			entries = screen.getAllByRole( 'listitem' );
			expect( entries[ 0 ] ).toHaveTextContent( 'Alpha citation' );
			expect( entries[ 1 ] ).toHaveTextContent( 'Zulu citation' );
		} );
	} );

	it( 'does not re-sort when switching from author-date to numeric', async () => {
		render(
			<EditHarness
				initialStyle="chicago-author-date"
				initialCitations={ [
					createCitation( {
						id: 'a',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
					createCitation( {
						id: 'z',
						family: 'Zulu',
						year: 2020,
						title: 'Zulu citation',
					} ),
				] }
			/>
		);

		const beforeSwitch = screen
			.getAllByRole( 'listitem' )
			.map( ( entry ) => entry.textContent );

		await userEvent.selectOptions(
			screen.getByLabelText( 'Citation Style' ),
			'ieee'
		);

		await waitFor( () => {
			const afterSwitch = screen
				.getAllByRole( 'listitem' )
				.map( ( entry ) => entry.textContent );
			expect( afterSwitch ).toEqual( beforeSwitch );
		} );
	} );

	it( 'shows numeric reorder controls and inspector guidance for IEEE', () => {
		render(
			<EditHarness
				initialStyle="ieee"
				initialCitations={ [
					createCitation( {
						id: 'zulu',
						family: 'Zulu',
						year: 2024,
						title: 'Zulu citation',
					} ),
					createCitation( {
						id: 'alpha',
						family: 'Alpha',
						year: 2023,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		expect(
			screen.getByText(
				"IEEE/Vancouver: arrange entries to match the order they're first cited in your text."
			)
		).toBeInTheDocument();
		expect(
			screen.getByRole( 'button', { name: "Move 'Zulu 2024' up" } )
		).toBeDisabled();
		expect(
			screen.getByRole( 'button', { name: "Move 'Zulu 2024' down" } )
		).toBeEnabled();
		expect(
			screen.getByRole( 'button', { name: "Move 'Alpha 2023' up" } )
		).toBeEnabled();
		expect(
			screen.getByRole( 'button', { name: "Move 'Alpha 2023' down" } )
		).toBeDisabled();
	} );

	it( 'does not render numeric reorder controls for author-date styles', () => {
		render(
			<EditHarness
				initialStyle="chicago-author-date"
				initialCitations={ [
					createCitation( {
						id: 'alpha',
						family: 'Alpha',
						year: 2023,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		expect(
			screen.queryByRole( 'button', { name: /Move '.*' up/ } )
		).not.toBeInTheDocument();
		expect(
			screen.queryByText(
				"IEEE/Vancouver: arrange entries to match the order they're first cited in your text."
			)
		).not.toBeInTheDocument();
	} );

	it( 'reorders numeric citations with arrow controls and keeps focus on moved entry', async () => {
		render(
			<EditHarness
				initialStyle="ieee"
				initialCitations={ [
					createCitation( {
						id: 'zulu',
						family: 'Zulu',
						year: 2024,
						title: 'Zulu citation',
					} ),
					createCitation( {
						id: 'alpha',
						family: 'Alpha',
						year: 2023,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: "Move 'Zulu 2024' down" } )
		);

		await waitFor( () => {
			const entries = screen.getAllByRole( 'listitem' );
			expect( entries[ 0 ] ).toHaveTextContent( 'Alpha citation' );
			expect( entries[ 1 ] ).toHaveTextContent( 'Zulu citation' );
			expect( entries[ 1 ] ).toHaveFocus();
		} );
	} );

	it( 'moves numeric citations up with arrow controls', async () => {
		render(
			<EditHarness
				initialStyle="ieee"
				initialCitations={ [
					createCitation( {
						id: 'zulu',
						family: 'Zulu',
						year: 2024,
						title: 'Zulu citation',
					} ),
					createCitation( {
						id: 'alpha',
						family: 'Alpha',
						year: 2023,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: "Move 'Alpha 2023' up" } )
		);

		await waitFor( () => {
			const entries = screen.getAllByRole( 'listitem' );
			expect( entries[ 0 ] ).toHaveTextContent( 'Alpha citation' );
			expect( entries[ 1 ] ).toHaveTextContent( 'Zulu citation' );
			expect( entries[ 0 ] ).toHaveFocus();
		} );
	} );

	it( 'supports Alt+ArrowDown reorder shortcut for numeric styles', async () => {
		render(
			<EditHarness
				initialStyle="ieee"
				initialCitations={ [
					createCitation( {
						id: 'zulu',
						family: 'Zulu',
						year: 2024,
						title: 'Zulu citation',
					} ),
					createCitation( {
						id: 'alpha',
						family: 'Alpha',
						year: 2023,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		const firstEntry = screen.getAllByRole( 'listitem' )[ 0 ];
		firstEntry.focus();
		fireEvent.keyDown( firstEntry, { key: 'ArrowDown', altKey: true } );

		await waitFor( () => {
			const entries = screen.getAllByRole( 'listitem' );
			expect( entries[ 0 ] ).toHaveTextContent( 'Alpha citation' );
			expect( entries[ 1 ] ).toHaveTextContent( 'Zulu citation' );
		} );
	} );

	it( 'supports Alt+ArrowUp reorder shortcut for numeric styles', async () => {
		render(
			<EditHarness
				initialStyle="ieee"
				initialCitations={ [
					createCitation( {
						id: 'alpha',
						family: 'Alpha',
						year: 2023,
						title: 'Alpha citation',
					} ),
					createCitation( {
						id: 'zulu',
						family: 'Zulu',
						year: 2024,
						title: 'Zulu citation',
					} ),
				] }
			/>
		);

		const secondEntry = screen.getAllByRole( 'listitem' )[ 1 ];
		secondEntry.focus();
		fireEvent.keyDown( secondEntry, { key: 'ArrowUp', altKey: true } );

		await waitFor( () => {
			const entries = screen.getAllByRole( 'listitem' );
			expect( entries[ 0 ] ).toHaveTextContent( 'Zulu citation' );
			expect( entries[ 1 ] ).toHaveTextContent( 'Alpha citation' );
		} );
	} );

	it( 'ignores Alt+ArrowDown reorder shortcut for non-numeric styles', async () => {
		render(
			<EditHarness
				initialStyle="chicago-author-date"
				initialCitations={ [
					createCitation( {
						id: 'alpha',
						family: 'Alpha',
						year: 2023,
						title: 'Alpha citation',
					} ),
					createCitation( {
						id: 'zulu',
						family: 'Zulu',
						year: 2024,
						title: 'Zulu citation',
					} ),
				] }
			/>
		);

		const firstEntry = screen.getAllByRole( 'listitem' )[ 0 ];
		firstEntry.focus();
		fireEvent.keyDown( firstEntry, { key: 'ArrowDown', altKey: true } );

		await waitFor( () => {
			const entries = screen.getAllByRole( 'listitem' );
			expect( entries[ 0 ] ).toHaveTextContent( 'Alpha citation' );
			expect( entries[ 1 ] ).toHaveTextContent( 'Zulu citation' );
		} );
	} );

	it( 'allows selecting APA style before any citations are added', async () => {
		render( <EditHarness /> );

		await userEvent.selectOptions(
			screen.getByLabelText( 'Citation Style' ),
			'apa-7'
		);

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Style changed to APA 7.'
		);
		expect( screen.getByLabelText( 'Citation Style' ) ).toHaveValue(
			'apa-7'
		);
	} );

	it( 'updates the visible bibliography heading from inspector settings', async () => {
		render( <EditHarness /> );

		await userEvent.type(
			screen.getByLabelText( 'Visible Heading' ),
			'Works Cited'
		);

		expect( screen.getByLabelText( 'Visible Heading' ) ).toHaveValue(
			'Works Cited'
		);
	} );

	it( 'starts a new block with an h2 heading that Paragraph turns back into a paragraph', async () => {
		const { container } = render(
			<EditHarness initialHeadingText="Sources" />
		);

		expect( screen.getByLabelText( 'Heading Level' ) ).toHaveValue( '2' );
		expect(
			container.querySelector( 'h2.bibliography-builder-heading-preview' )
		).toHaveTextContent( 'Sources' );

		await userEvent.selectOptions(
			screen.getByLabelText( 'Heading Level' ),
			'0'
		);

		expect( screen.getByLabelText( 'Heading Level' ) ).toHaveValue( '0' );
		expect(
			container.querySelector( 'p.bibliography-builder-heading-preview' )
		).toHaveTextContent( 'Sources' );
		expect(
			container.querySelector( 'h2.bibliography-builder-heading-preview' )
		).toBeNull();
	} );

	it( 'stores the heading level as a number', async () => {
		const setAttributes = jest.fn();

		render(
			<Edit
				attributes={ {
					citationStyle: 'chicago-notes-bibliography',
					headingText: 'Sources',
					citations: [],
				} }
				setAttributes={ setAttributes }
				clientId="heading-level"
			/>
		);

		await userEvent.selectOptions(
			screen.getByLabelText( 'Heading Level' ),
			'3'
		);

		expect( setAttributes ).toHaveBeenCalledWith( { headingLevel: 3 } );
	} );

	it( 'offers heading alignment in the toolbar only when there is a heading', () => {
		render(
			<Edit
				attributes={ {
					citationStyle: 'apa-7',
					headingText: '',
					citations: [],
				} }
				setAttributes={ jest.fn() }
				clientId="heading-align-empty"
			/>
		);

		expect(
			screen.queryByRole( 'menu', { name: 'Align heading' } )
		).toBeNull();
	} );

	it( 'centers the heading preview until the toolbar aligns it to the start', async () => {
		const setAttributes = jest.fn();
		const props = {
			citationStyle: 'apa-7',
			headingText: 'References',
			citations: [],
		};
		const { container, rerender } = render(
			<Edit
				attributes={ props }
				setAttributes={ setAttributes }
				clientId="heading-align"
			/>
		);

		expect( screen.queryByLabelText( 'Heading Alignment' ) ).toBeNull();
		expect(
			screen.getByRole( 'menuitemradio', { name: 'Center heading' } )
		).toHaveAttribute( 'aria-checked', 'true' );
		expect(
			container.querySelector( '.bibliography-builder-heading-preview' )
		).not.toHaveClass( 'bibliography-builder-heading-align-start' );

		await userEvent.click(
			screen.getByRole( 'menuitemradio', {
				name: 'Align heading to the start (in line with the entries)',
			} )
		);

		expect( setAttributes ).toHaveBeenCalledWith( {
			headingAlign: 'start',
		} );

		rerender(
			<Edit
				attributes={ { ...props, headingAlign: 'start' } }
				setAttributes={ setAttributes }
				clientId="heading-align"
			/>
		);

		expect(
			container.querySelector( '.bibliography-builder-heading-preview' )
		).toHaveClass( 'bibliography-builder-heading-align-start' );
	} );

	it( 'sends confirmations to the editor snackbar list, not into the block', async () => {
		render( <EditHarness /> );

		await userEvent.selectOptions(
			screen.getByLabelText( 'Citation Style' ),
			'apa-7'
		);

		const notice = await screen.findByRole( 'status' );
		const blockRoot = document.querySelector(
			'.wp-block-bibliography-builder-bibliography'
		);

		// An inline confirmation above the list moved the list when it timed
		// out, so the scroll jumped.
		expect( notice ).toHaveTextContent( 'Style changed to' );
		expect( blockRoot ).not.toContainElement( notice );
		expect(
			document.querySelector( '.test-editor-snackbars' )
		).toContainElement( notice );
	} );

	it( 'defaults metadata output toggles to JSON-LD on and COinS / CSL-JSON off', () => {
		render( <EditHarness /> );

		expect( screen.getByLabelText( 'Output JSON-LD' ) ).toBeChecked();
		expect( screen.getByLabelText( 'Output COinS' ) ).not.toBeChecked();
		expect( screen.getByLabelText( 'Output CSL-JSON' ) ).not.toBeChecked();
	} );

	it( 'downloads a CSL-JSON export from the inspector when citations are present', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'citation-1',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Download CSL-JSON' } )
		);

		expect( downloadCslJsonExport ).toHaveBeenCalledWith(
			expect.arrayContaining( [
				expect.objectContaining( { id: 'citation-1' } ),
			] ),
			'chicago-notes-bibliography'
		);
		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Downloaded CSL-JSON export.'
		);
	} );

	it( 'disables the CSL-JSON export button when there are no citations', () => {
		render( <EditHarness /> );

		expect(
			screen.getByRole( 'button', { name: 'Download CSL-JSON' } )
		).toBeDisabled();
	} );

	it( 'reports a CSL-JSON download failure without clearing citations', async () => {
		downloadCslJsonExport.mockImplementationOnce( () => {
			throw new Error( 'download failed' );
		} );

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'citation-1',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Download CSL-JSON' } )
		);

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Could not download CSL-JSON export in this browser.'
		);
		expect( screen.getByText( 'Alpha citation' ) ).toBeInTheDocument();
	} );

	it( 'downloads a BibTeX export from the inspector when citations are present', async () => {
		downloadBibtexExport.mockResolvedValue( 'blob:bib' );

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'citation-1',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Download BibTeX' } )
		);

		await waitFor( () => {
			expect( downloadBibtexExport ).toHaveBeenCalledWith(
				expect.arrayContaining( [
					expect.objectContaining( { id: 'citation-1' } ),
				] ),
				'chicago-notes-bibliography'
			);
		} );
		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Downloaded BibTeX export.'
		);
	} );

	it( 'disables the BibTeX export button when there are no citations', () => {
		render( <EditHarness /> );

		expect(
			screen.getByRole( 'button', { name: 'Download BibTeX' } )
		).toBeDisabled();
	} );

	it( 'reports a BibTeX download failure', async () => {
		downloadBibtexExport.mockRejectedValueOnce(
			new Error( 'download failed' )
		);

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'citation-1',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Download BibTeX' } )
		);

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Could not download BibTeX export in this browser.'
		);
	} );

	it( 'downloads an RIS export from the inspector when citations are present', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'citation-1',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Download RIS' } )
		);

		expect( downloadRisExport ).toHaveBeenCalledWith(
			expect.arrayContaining( [
				expect.objectContaining( { id: 'citation-1' } ),
			] ),
			'chicago-notes-bibliography'
		);
		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Downloaded RIS export.'
		);
	} );

	it( 'disables the RIS export button when there are no citations', () => {
		render( <EditHarness /> );

		expect(
			screen.getByRole( 'button', { name: 'Download RIS' } )
		).toBeDisabled();
	} );

	it( 'reports an RIS download failure', async () => {
		downloadRisExport.mockImplementationOnce( () => {
			throw new Error( 'download failed' );
		} );

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'citation-1',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Download RIS' } )
		);

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Could not download RIS export in this browser.'
		);
	} );

	it( 'downloads a BibLaTeX export from the inspector when citations are present', async () => {
		downloadBiblatexExport.mockResolvedValue( 'blob:biblatex' );

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'citation-1',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Download BibLaTeX' } )
		);

		await waitFor( () => {
			expect( downloadBiblatexExport ).toHaveBeenCalledWith(
				expect.arrayContaining( [
					expect.objectContaining( { id: 'citation-1' } ),
				] ),
				'chicago-notes-bibliography'
			);
		} );
		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Downloaded BibLaTeX export.'
		);
	} );

	it( 'disables the BibLaTeX export button when there are no citations', () => {
		render( <EditHarness /> );

		expect(
			screen.getByRole( 'button', { name: 'Download BibLaTeX' } )
		).toBeDisabled();
	} );

	it( 'shows an error notice when BibLaTeX export fails', async () => {
		downloadBiblatexExport.mockRejectedValueOnce(
			new Error( 'download failed' )
		);

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'citation-1',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Download BibLaTeX' } )
		);

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Could not download BibLaTeX export in this browser.'
		);
	} );

	it( 'copies the full bibliography from the inspector export controls', async () => {
		copyTextToClipboard.mockResolvedValue( true );

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'citation-1',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Copy bibliography' } )
		);

		expect( buildPlainTextBibliographyContent ).toHaveBeenCalledWith(
			expect.arrayContaining( [
				expect.objectContaining( { id: 'citation-1' } ),
			] ),
			'chicago-notes-bibliography'
		);
		expect( copyTextToClipboard ).toHaveBeenCalledWith(
			'Alpha citation\nBeta citation'
		);
		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Copied bibliography.'
		);
	} );

	it( 'reports a full-bibliography copy failure', async () => {
		copyTextToClipboard.mockRejectedValueOnce( new Error( 'copy failed' ) );

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'citation-1',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Copy bibliography' } )
		);

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Could not copy bibliography in this browser.'
		);
	} );

	it( 'copies the visible citation text from the row action', async () => {
		copyTextToClipboard.mockResolvedValue( true );

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'citation-1',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
						displayOverride: 'Edited display citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Copy citation: Alpha 2024',
			} )
		);

		expect( copyTextToClipboard ).toHaveBeenCalledWith(
			'Edited display citation'
		);
		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Copied citation.'
		);
	} );

	it( 'reports a row-level citation copy failure', async () => {
		copyTextToClipboard.mockRejectedValueOnce( new Error( 'copy failed' ) );

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'citation-1',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Copy citation: Alpha 2024',
			} )
		);

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Could not copy citation in this browser.'
		);
	} );

	it( 'stops Gutenberg-level undo propagation inside the add-citations textarea', () => {
		render( <EditHarness /> );

		const textarea = screen.getByLabelText( 'Add citations' );
		const event = createEvent.keyDown( textarea, {
			key: 'z',
			metaKey: true,
		} );

		event.stopPropagation = jest.fn();

		fireEvent( textarea, event );

		expect( event.stopPropagation ).toHaveBeenCalled();
	} );

	it( 'does not stop propagation for ordinary textarea keys', () => {
		render( <EditHarness /> );

		const textarea = screen.getByLabelText( 'Add citations' );
		const event = createEvent.keyDown( textarea, {
			key: 'a',
		} );

		event.stopPropagation = jest.fn();
		fireEvent( textarea, event );

		expect( event.stopPropagation ).not.toHaveBeenCalled();
	} );

	it( 'defaults to Paste / Import mode and can switch modes from the toolbar or fallback link', async () => {
		render( <EditHarness /> );

		expect(
			screen.getByRole( 'button', { name: 'Paste / Import' } )
		).toHaveAttribute( 'aria-pressed', 'true' );
		expect( screen.getByLabelText( 'Add citations' ) ).toBeInTheDocument();
		expect(
			screen.queryByLabelText( 'Publication Type' )
		).not.toBeInTheDocument();

		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		);

		expect(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		).toHaveAttribute( 'aria-pressed', 'true' );
		expect(
			screen.getByLabelText( 'Publication Type' )
		).toBeInTheDocument();
		expect( screen.getByLabelText( 'Author(s)' ) ).toBeInTheDocument();
		expect( screen.getByLabelText( 'Title' ) ).toBeInTheDocument();
		expect(
			screen.getAllByRole( 'button', { name: 'Paste / Import' } ).length
		).toBeGreaterThan( 0 );

		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Paste / Import' } )[ 0 ]
		);

		expect( screen.getByLabelText( 'Add citations' ) ).toBeInTheDocument();
		expect(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		).toBeInTheDocument();
	} );

	it( 'moves a lone pasted link to Manual Entry with the link filled in (#293)', async () => {
		const pdfUrl = 'https://example.org/files/report-2023.pdf';
		parsePastedInput.mockResolvedValue( {
			entries: [],
			errors: [ "A link alone isn't enough for a citation." ],
			truncated: false,
			remainingInput: pdfUrl,
			unreadableLinks: [ pdfUrl ],
		} );

		render( <EditHarness /> );

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			pdfUrl
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Manual Entry is open with the link filled in.'
		);
		expect(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		).toHaveAttribute( 'aria-pressed', 'true' );
		expect( screen.getByLabelText( 'Publication Type' ) ).toHaveValue(
			'webpage'
		);
		expect( screen.getByLabelText( 'URL' ) ).toHaveValue( pdfUrl );
		expect( screen.getByLabelText( 'Title' ) ).toHaveValue( '' );

		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Paste / Import' } )[ 0 ]
		);

		expect( screen.getByLabelText( 'Add citations' ) ).toHaveValue( '' );
	} );

	it( 'keeps an unfinished Manual Entry draft when a lone link is pasted (#293)', async () => {
		const pdfUrl = 'https://example.org/files/report-2023.pdf';
		parsePastedInput.mockResolvedValue( {
			entries: [],
			errors: [ "A link alone isn't enough for a citation." ],
			truncated: false,
			remainingInput: pdfUrl,
			unreadableLinks: [ pdfUrl ],
		} );

		render( <EditHarness /> );

		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		);
		await userEvent.type( screen.getByLabelText( 'Title' ), 'Draft' );
		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Paste / Import' } )[ 0 ]
		);
		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			pdfUrl
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			"A link alone isn't enough for a citation."
		);
		expect( screen.getByLabelText( 'Add citations' ) ).toHaveValue(
			pdfUrl
		);

		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		);

		expect( screen.getByLabelText( 'Title' ) ).toHaveValue( 'Draft' );
		expect( screen.getByLabelText( 'URL' ) ).toHaveValue( '' );
	} );

	it( 'hides and shows the citation form when citations already exist', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'citation-1',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Hide citation form' } )
		);

		expect(
			screen.queryByLabelText( 'Add citations' )
		).not.toBeInTheDocument();

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Show citation form' } )
		);

		expect( screen.getByLabelText( 'Add citations' ) ).toBeInTheDocument();
	} );

	it( 'adds a manual citation with only type and title, then focuses the new entry', async () => {
		render( <EditHarness initialStyle="apa-7" /> );

		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		);
		await userEvent.selectOptions(
			screen.getByLabelText( 'Publication Type' ),
			'book'
		);
		await userEvent.type( screen.getByLabelText( 'Title' ), 'Manual Book' );
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		await waitFor( () => {
			expect(
				screen.getByText( 'Manual Book' ).closest( 'li' )
			).toHaveFocus();
		} );

		expect( screen.getByRole( 'status' ) ).toHaveTextContent(
			'Added 1 citation.'
		);
		expect( screen.getByLabelText( 'Publication Type' ) ).toHaveValue(
			'book'
		);
		expect( screen.getByLabelText( 'Title' ) ).toHaveValue( '' );
	} );

	it( 'reformats the full bibliography when adding a manual citation', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'existing',
						family: 'Zulu',
						year: 2024,
						title: 'Zulu citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		);
		await userEvent.selectOptions(
			screen.getByLabelText( 'Publication Type' ),
			'book'
		);
		await userEvent.type(
			screen.getByLabelText( 'Author(s)' ),
			'Alpha, Ada'
		);
		await userEvent.type(
			screen.getByLabelText( 'Title' ),
			'Alpha citation'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		await waitFor( () => {
			expect( formatBibliographyEntries ).toHaveBeenCalledWith(
				[
					expect.objectContaining( { title: 'Zulu citation' } ),
					expect.objectContaining( { title: 'Alpha citation' } ),
				],
				'chicago-notes-bibliography',
				expect.objectContaining( {
					onFallback: expect.any( Function ),
				} )
			);
		} );
	} );

	it( 'adds a manual citation without single-entry pre-formatting', async () => {
		render( <EditHarness /> );

		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		);
		await userEvent.selectOptions(
			screen.getByLabelText( 'Publication Type' ),
			'book'
		);
		await userEvent.type( screen.getByLabelText( 'Title' ), 'Manual Book' );
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Added 1 citation.'
		);
		expect( formatBibliographyEntry ).not.toHaveBeenCalled();
		expect( formatBibliographyEntries ).toHaveBeenCalledTimes( 1 );
	} );

	it( 'keeps a persistent notice when manual bibliography reformatting falls back', async () => {
		formatBibliographyEntries.mockImplementationOnce(
			( cslItems, style, options ) => {
				options.onFallback();
				return cslItems.map( ( item ) => item.title );
			}
		);

		render( <EditHarness /> );

		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		);
		await userEvent.selectOptions(
			screen.getByLabelText( 'Publication Type' ),
			'book'
		);
		await userEvent.type( screen.getByLabelText( 'Title' ), 'Manual Book' );
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Added 1 citation. Formatter unavailable; added fallback citation text.'
		);
	} );

	it( 'shows an error notice when manual citation creation fails', async () => {
		formatBibliographyEntries.mockRejectedValueOnce(
			new Error( 'format failed' )
		);

		render( <EditHarness /> );

		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		);
		await userEvent.selectOptions(
			screen.getByLabelText( 'Publication Type' ),
			'book'
		);
		await userEvent.type( screen.getByLabelText( 'Title' ), 'Manual Book' );
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Something went wrong while adding the citation. Please try again.'
		);
	} );

	it( 'shows a validation notice for incomplete manual entries and focuses the notice', async () => {
		render( <EditHarness /> );

		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		);
		await userEvent.selectOptions(
			screen.getByLabelText( 'Publication Type' ),
			'book'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Enter a title before adding.'
		);

		await waitFor( () => {
			expect(
				screen
					.getByRole( 'status' )
					.closest( '.bibliography-builder-editor-notices' )
			).toHaveFocus();
		} );
	} );

	it( 'clears a manual validation notice when the user edits a manual field', async () => {
		render( <EditHarness /> );

		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		);
		await userEvent.selectOptions(
			screen.getByLabelText( 'Publication Type' ),
			'book'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Enter a title before adding.'
		);

		await userEvent.type( screen.getByLabelText( 'Title' ), 'Manual Book' );

		await waitFor( () => {
			expect( screen.queryByRole( 'status' ) ).not.toBeInTheDocument();
		} );
	} );

	it( 'clears manual entry fields with the Clear action', async () => {
		render( <EditHarness /> );

		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		);
		await userEvent.type( screen.getByLabelText( 'Title' ), 'Manual Book' );
		await userEvent.click(
			screen.getByRole( 'button', { name: 'Clear' } )
		);

		expect( screen.getByLabelText( 'Title' ) ).toHaveValue( '' );
	} );

	it( 'skips duplicate manual entries before formatting them', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-manual-book',
						title: 'Manual Book',
						type: 'book',
						inputFormat: 'manual',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		);
		await userEvent.selectOptions(
			screen.getByLabelText( 'Publication Type' ),
			'book'
		);
		await userEvent.type( screen.getByLabelText( 'Title' ), 'Manual Book' );
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'No new citations added. Skipped 1 duplicate.'
		);
		expect( formatBibliographyEntry ).not.toHaveBeenCalled();
		expect( screen.getAllByRole( 'listitem' ) ).toHaveLength( 1 );

		await waitFor( () => {
			expect(
				screen
					.getByRole( 'status' )
					.closest( '.bibliography-builder-editor-notices' )
			).toHaveFocus();
		} );
	} );

	it( 'sorts manual entries with existing citations and reformats them on style change', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-z',
						family: 'Zulu',
						year: 2024,
						title: 'Zulu citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getAllByRole( 'button', { name: 'Manual Entry' } )[ 0 ]
		);
		await userEvent.selectOptions(
			screen.getByLabelText( 'Publication Type' ),
			'article-journal'
		);
		await userEvent.type(
			screen.getByLabelText( 'Author(s)' ),
			'Alpha, Ada'
		);
		await userEvent.type(
			screen.getByLabelText( 'Title' ),
			'Alpha citation'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		await waitFor( () => {
			const entries = screen.getAllByRole( 'listitem' );
			expect( entries[ 0 ] ).toHaveTextContent( 'Alpha citation' );
			expect( entries[ 1 ] ).toHaveTextContent( 'Zulu citation' );
		} );

		await userEvent.selectOptions(
			screen.getByLabelText( 'Citation Style' ),
			'apa-7'
		);

		await waitFor( () => {
			expect( screen.getByText( 'Alpha citation' ) ).toBeInTheDocument();
		} );
	} );

	it( 'does not reformat legacy over-limit bibliographies on style change', async () => {
		render(
			<EditHarness
				initialCitations={ Array.from( { length: 201 }, ( _, index ) =>
					createCitation( {
						id: `legacy-${ index }`,
						family: `Legacy ${ index }`,
						year: 2024,
						title: `Legacy citation ${ index }`,
					} )
				) }
			/>
		);

		await userEvent.selectOptions(
			screen.getByLabelText( 'Citation Style' ),
			'apa-7'
		);

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'This bibliography has 201 citations, which exceeds the supported limit of 200. Remove citations until it is within the supported limit before reformatting.'
		);
		expect( formatBibliographyEntries ).not.toHaveBeenCalled();
	} );

	it( 'allows toggling metadata output layers in block settings', async () => {
		render( <EditHarness /> );

		await userEvent.click( screen.getByLabelText( 'Output JSON-LD' ) );
		await userEvent.click( screen.getByLabelText( 'Output COinS' ) );
		await userEvent.click( screen.getByLabelText( 'Output CSL-JSON' ) );

		expect( screen.getByLabelText( 'Output COinS' ) ).toBeChecked();
		expect( screen.getByLabelText( 'Output CSL-JSON' ) ).toBeChecked();
		expect( screen.getByLabelText( 'Output JSON-LD' ) ).not.toBeChecked();
	} );

	it( 'turns annotations on and off in block settings', async () => {
		render( <EditHarness /> );

		const toggle = screen.getByLabelText( 'Show annotations' );

		expect( toggle ).not.toBeChecked();
		await userEvent.click( toggle );
		expect( screen.getByLabelText( 'Show annotations' ) ).toBeChecked();
	} );

	it( 'clears the current notice when typing into the add form again', async () => {
		copyTextToClipboard.mockRejectedValueOnce( new Error( 'copy failed' ) );

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'citation-1',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Copy citation: Alpha 2024',
			} )
		);

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Could not copy citation in this browser.'
		);

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'10.1234'
		);

		await waitFor( () => {
			expect( screen.queryByRole( 'status' ) ).not.toBeInTheDocument();
		} );
	} );

	it( 'reformats citations when the selected style changes and preserves display overrides', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
						formattedText:
							'chicago-notes-bibliography:Alpha citation',
					} ),
					createCitation( {
						id: 'entry-b',
						family: 'Bravo',
						year: 2025,
						title: 'Bravo citation',
						formattedText:
							'chicago-notes-bibliography:Bravo citation',
						displayOverride: 'Manual Bravo',
						inputFormat: 'freetext',
					} ),
				] }
			/>
		);

		await userEvent.selectOptions(
			screen.getByLabelText( 'Citation Style' ),
			'apa-7'
		);

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Style changed to APA 7. Reformatted 2 citations.'
		);
		expect( screen.getByText( 'Alpha citation' ) ).toBeInTheDocument();
		expect( screen.getByText( 'Manual Bravo' ) ).toBeInTheDocument();
		expect( formatBibliographyEntries ).toHaveBeenCalledWith(
			[
				expect.objectContaining( {
					title: 'Alpha citation',
				} ),
				expect.objectContaining( {
					title: 'Bravo citation',
				} ),
			],
			'apa-7',
			expect.objectContaining( {
				onFallback: expect.any( Function ),
			} )
		);

		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Reset edits',
			} )
		);

		await waitFor( () => {
			expect( screen.getByText( 'Bravo citation' ) ).toBeInTheDocument();
		} );
	} );

	it( 'uses singular wording when one citation is reformatted during a style change', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
						formattedText:
							'chicago-notes-bibliography:Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.selectOptions(
			screen.getByLabelText( 'Citation Style' ),
			'apa-7'
		);

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Style changed to APA 7. Reformatted 1 citation.'
		);
	} );

	it( 'skips duplicate citations that are already present in the block', async () => {
		parsePastedInput.mockResolvedValue( {
			entries: [
				createCitation( {
					id: 'entry-b',
					family: 'Alpha',
					year: 2024,
					title: 'Alpha citation',
					doi: '10.1234/example-doi',
				} ),
			],
			errors: [],
			truncated: false,
		} );

		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
						doi: '10.1234/example-doi',
					} ),
				] }
			/>
		);

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'10.1234/example-doi'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'No new citations added. Skipped 1 duplicate.'
		);
		expect( screen.getAllByText( 'Alpha citation' ) ).toHaveLength( 1 );
	} );

	it( 'skips duplicate citations within the same pasted batch', async () => {
		parsePastedInput.mockResolvedValue( {
			entries: [
				createCitation( {
					id: 'entry-a',
					family: 'Alpha',
					year: 2024,
					title: 'Alpha citation',
					doi: '10.1234/example-doi',
				} ),
				createCitation( {
					id: 'entry-b',
					family: 'Alpha',
					year: 2024,
					title: 'Alpha citation',
					doi: '10.1234/example-doi',
				} ),
			],
			errors: [],
			truncated: false,
		} );

		render( <EditHarness /> );

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'10.1234/example-doi\n10.1234/example-doi'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Added 1 citation. Skipped 1 duplicate.'
		);
		expect( screen.getAllByText( 'Alpha citation' ) ).toHaveLength( 1 );
	} );

	it( 'moves focus to the notice for partial parse results', async () => {
		parsePastedInput.mockResolvedValue( {
			entries: [
				createCitation( {
					id: 'entry-a',
					family: 'Alpha',
					year: 2024,
					title: 'Alpha citation',
				} ),
			],
			errors: [ 'Could not resolve one DOI.' ],
			truncated: false,
		} );

		render( <EditHarness /> );

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'10.1234/example-doi'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		await waitFor( () => {
			expect(
				screen
					.getByRole( 'status' )
					.closest( '.bibliography-builder-editor-notices' )
			).toHaveFocus();
		} );
	} );

	it( 'moves focus to the next entry after deleting a citation', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
					createCitation( {
						id: 'entry-b',
						family: 'Bravo',
						year: 2025,
						title: 'Bravo citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Delete citation: Alpha 2024',
			} )
		);

		await waitFor( () => {
			expect(
				screen.getByText( 'Bravo citation' ).closest( 'li' )
			).toHaveFocus();
		} );
	} );

	it( 'reformats remaining citations after deletion in author-date styles', async () => {
		render(
			<EditHarness
				initialStyle="chicago-author-date"
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Alpha',
						year: 2020,
						title: 'Alpha citation',
					} ),
					createCitation( {
						id: 'entry-b',
						family: 'Alpha',
						year: 2020,
						title: 'Beta citation',
					} ),
				] }
			/>
		);

		const deleteButtons = screen.getAllByRole( 'button', {
			name: 'Delete citation: Alpha 2020',
		} );
		await userEvent.click( deleteButtons[ 0 ] );

		await waitFor( () => {
			expect( formatBibliographyEntries ).toHaveBeenCalledWith(
				[ expect.objectContaining( { title: 'Beta citation' } ) ],
				'chicago-author-date',
				expect.objectContaining( {
					onFallback: expect.any( Function ),
				} )
			);
		} );
	} );

	it( 'skips deletion reformatting in numeric styles because list markers provide numbering', async () => {
		render(
			<EditHarness
				initialStyle="ieee"
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Alpha',
						year: 2020,
						title: 'Alpha citation',
					} ),
					createCitation( {
						id: 'entry-b',
						family: 'Bravo',
						year: 2021,
						title: 'Bravo citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Delete citation: Alpha 2020',
			} )
		);

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Citation removed.'
		);
		expect( formatBibliographyEntries ).not.toHaveBeenCalled();
		expect( screen.getByText( 'Bravo citation' ) ).toBeInTheDocument();
	} );

	it( 'keeps a persistent notice when deletion reformatting falls back', async () => {
		formatBibliographyEntries.mockImplementationOnce(
			( cslItems, style, options ) => {
				options.onFallback();
				return cslItems.map( ( item ) => item.title );
			}
		);

		render(
			<EditHarness
				initialStyle="chicago-author-date"
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Alpha',
						year: 2020,
						title: 'Alpha citation',
					} ),
					createCitation( {
						id: 'entry-b',
						family: 'Alpha',
						year: 2020,
						title: 'Beta citation',
					} ),
				] }
			/>
		);

		const deleteButtons = screen.getAllByRole( 'button', {
			name: 'Delete citation: Alpha 2020',
		} );
		await userEvent.click( deleteButtons[ 0 ] );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Citation removed. Formatter unavailable; added fallback citation text.'
		);
	} );

	it( 'keeps a persistent notice when deletion reformatting throws', async () => {
		formatBibliographyEntries.mockRejectedValueOnce(
			new Error( 'format failed' )
		);

		render(
			<EditHarness
				initialStyle="chicago-author-date"
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Alpha',
						year: 2020,
						title: 'Alpha citation',
					} ),
					createCitation( {
						id: 'entry-b',
						family: 'Alpha',
						year: 2020,
						title: 'Beta citation',
					} ),
				] }
			/>
		);

		const deleteButtons = screen.getAllByRole( 'button', {
			name: 'Delete citation: Alpha 2020',
		} );
		await userEvent.click( deleteButtons[ 0 ] );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Citation removed. Formatter unavailable; added fallback citation text.'
		);
	} );

	it( 'moves focus back to the add-citations textarea after deleting the last citation', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Delete citation: Alpha 2024',
			} )
		);

		await waitFor( () => {
			expect( screen.getByLabelText( 'Add citations' ) ).toHaveFocus();
		} );
	} );

	it( 'does not show a visible Undo button after deletion', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
					createCitation( {
						id: 'entry-b',
						family: 'Bravo',
						year: 2025,
						title: 'Bravo citation',
					} ),
				] }
			/>
		);

		expect(
			screen.queryByRole( 'button', { name: 'Undo' } )
		).not.toBeInTheDocument();

		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Delete citation: Alpha 2024',
			} )
		);

		expect( screen.getByRole( 'status' ) ).toHaveTextContent(
			'Citation removed.'
		);

		expect(
			screen.queryByRole( 'button', { name: 'Undo' } )
		).not.toBeInTheDocument();
	} );

	it( 'does not show a confidence pill for low-confidence free-text entries', () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						title: 'Responses API',
						type: 'webpage',
						inputFormat: 'freetext',
						parseConfidence: 'low',
					} ),
				] }
			/>
		);

		expect( screen.queryByText( 'Review' ) ).not.toBeInTheDocument();
	} );

	it( 'supports structured field editing and reset for heuristic free-text entries', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Smith',
						title: 'Learning Blocks',
						type: 'article-journal',
						containerTitle: 'Journal of WordPress Studies',
						page: '117-134',
						doi: '10.1234/example-doi',
						year: 2024,
						inputFormat: 'freetext',
						parseConfidence: 'low',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Edit fields for Smith 2024',
			} )
		);

		const authorInput = screen.getByLabelText( 'Author(s)' );
		fireEvent.change( authorInput, {
			target: {
				value: 'Smith, Ada; Scholar, Jane',
			},
		} );

		const titleInput = screen.getByLabelText( 'Title' );
		fireEvent.change( titleInput, {
			target: {
				value: 'Learning Blocks Revised',
			},
		} );

		await userEvent.click( screen.getByRole( 'button', { name: 'Save' } ) );

		await waitFor( () => {
			expect(
				screen.getByText( 'Learning Blocks Revised' )
			).toBeInTheDocument();
		} );

		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Edit citation: Smith 2024',
			} )
		);

		const displayInput = screen.getByLabelText( 'Editing: Smith 2024' );
		fireEvent.change( displayInput, {
			target: {
				value: 'Manual override',
			},
		} );
		fireEvent.keyDown( displayInput, { key: 'Enter' } );

		expect( screen.getByText( 'Manual override' ) ).toBeInTheDocument();

		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Reset edits',
			} )
		);

		await waitFor( () => {
			expect(
				screen.getByText( 'Learning Blocks Revised' )
			).toBeInTheDocument();
		} );
	} );

	it( 'keeps an imported record intact when only some fields are edited', async () => {
		const saved = [];
		const citation = createCitation( {
			id: 'entry-a',
			family: 'King',
			year: 2019,
			title: 'Letter from Birmingham Jail',
			type: 'article-journal',
			containerTitle: 'Liberation',
			inputFormat: 'doi',
		} );
		citation.csl.author = [
			{ family: 'King', given: 'Martin Luther', suffix: 'Jr.' },
			{ literal: 'Southern Christian Leadership Conference' },
		];
		citation.csl.issued = { 'date-parts': [ [ 2019, 5, 3 ] ] };
		citation.csl.volume = '12';
		citation.csl.issue = '3';
		citation.csl.ISSN = '0024-2004';

		function RecordingHarness() {
			const [ attributes, setAttributes ] = React.useState( {
				citationStyle: 'chicago-notes-bibliography',
				headingText: '',
				citations: [ citation ],
			} );

			return (
				<Edit
					attributes={ attributes }
					setAttributes={ ( next ) => {
						saved.push( next );
						setAttributes( ( previous ) => ( {
							...previous,
							...next,
						} ) );
					} }
				/>
			);
		}

		render( <RecordingHarness /> );

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Edit fields for King 2019' } )
		);
		fireEvent.change( screen.getByLabelText( 'Title' ), {
			target: { value: 'Letter from a Birmingham Jail' },
		} );
		await userEvent.click( screen.getByRole( 'button', { name: 'Save' } ) );

		await waitFor( () => {
			expect(
				saved.some( ( next ) =>
					next.citations?.some(
						( entry ) =>
							entry.csl.title === 'Letter from a Birmingham Jail'
					)
				)
			).toBe( true );
		} );

		const csl = saved
			.filter( ( next ) => next.citations )
			.pop()
			.citations.find( ( entry ) => entry.id === 'entry-a' ).csl;

		expect( csl.title ).toBe( 'Letter from a Birmingham Jail' );
		expect( csl.author ).toEqual( [
			{ family: 'King', given: 'Martin Luther', suffix: 'Jr.' },
			{ literal: 'Southern Christian Leadership Conference' },
		] );
		expect( csl.issued ).toEqual( { 'date-parts': [ [ 2019, 5, 3 ] ] } );
		expect( csl ).toMatchObject( {
			volume: '12',
			issue: '3',
			ISSN: '0024-2004',
			'container-title': 'Liberation',
		} );
	} );

	it( 'removes the authors and date when they are cleared, and leaves an undated record undated', async () => {
		const saved = [];
		const dated = createCitation( {
			id: 'entry-a',
			family: 'King',
			year: 2019,
			title: 'Dated',
			inputFormat: 'doi',
		} );
		dated.csl.issued = { 'date-parts': [ [ 2019, 5, 3 ] ] };
		const undated = createCitation( {
			id: 'entry-b',
			family: 'Zeta',
			title: 'Undated',
			inputFormat: 'doi',
		} );
		delete undated.csl.issued;

		function RecordingHarness() {
			const [ attributes, setAttributes ] = React.useState( {
				citationStyle: 'chicago-notes-bibliography',
				headingText: '',
				citations: [ dated, undated ],
			} );

			return (
				<Edit
					attributes={ attributes }
					setAttributes={ ( next ) => {
						saved.push( next );
						setAttributes( ( previous ) => ( {
							...previous,
							...next,
						} ) );
					} }
				/>
			);
		}

		const latest = ( id ) =>
			saved
				.filter( ( next ) => next.citations )
				.pop()
				?.citations.find( ( entry ) => entry.id === id )?.csl;

		render( <RecordingHarness /> );

		await userEvent.click( screen.getByText( 'Dated' ) );
		fireEvent.change( screen.getByLabelText( 'Year' ), {
			target: { value: '' },
		} );
		fireEvent.change( screen.getByLabelText( 'Author(s)' ), {
			target: { value: '' },
		} );
		await userEvent.click( screen.getByRole( 'button', { name: 'Save' } ) );

		await waitFor( () => {
			expect( latest( 'entry-a' )?.issued ).toBeUndefined();
		} );
		expect( latest( 'entry-a' ).author ).toBeUndefined();

		await userEvent.click( screen.getByText( 'Undated' ) );
		fireEvent.change( screen.getByLabelText( 'Title' ), {
			target: { value: 'Undated, revised' },
		} );
		await userEvent.click( screen.getByRole( 'button', { name: 'Save' } ) );

		await waitFor( () => {
			expect( latest( 'entry-b' )?.title ).toBe( 'Undated, revised' );
		} );
		expect( latest( 'entry-b' ).issued ).toBeUndefined();
		expect( latest( 'entry-b' ).author ).toEqual( [
			expect.objectContaining( { family: 'Zeta' } ),
		] );
	} );

	it( 'replaces the year and authors when they are edited', async () => {
		const saved = [];
		const citation = createCitation( {
			id: 'entry-a',
			family: 'King',
			year: 2019,
			title: 'Letter',
			inputFormat: 'doi',
		} );
		citation.csl.issued = { 'date-parts': [ [ 2019, 5, 3 ] ] };

		function RecordingHarness() {
			const [ attributes, setAttributes ] = React.useState( {
				citationStyle: 'chicago-notes-bibliography',
				headingText: '',
				citations: [ citation ],
			} );

			return (
				<Edit
					attributes={ attributes }
					setAttributes={ ( next ) => {
						saved.push( next );
						setAttributes( ( previous ) => ( {
							...previous,
							...next,
						} ) );
					} }
				/>
			);
		}

		render( <RecordingHarness /> );

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Edit fields for King 2019' } )
		);
		fireEvent.change( screen.getByLabelText( 'Year' ), {
			target: { value: '1963' },
		} );
		fireEvent.change( screen.getByLabelText( 'Author(s)' ), {
			target: { value: 'King, Martin Luther' },
		} );
		await userEvent.click( screen.getByRole( 'button', { name: 'Save' } ) );

		// A corrected year keeps the month and day.
		await waitFor( () => {
			const last = saved.filter( ( next ) => next.citations ).pop();
			expect( last?.citations[ 0 ].csl.issued ).toEqual( {
				'date-parts': [ [ 1963, 5, 3 ] ],
			} );
		} );

		const csl = saved.filter( ( next ) => next.citations ).pop()
			.citations[ 0 ].csl;
		expect( csl.author ).toEqual( [
			{ family: 'King', given: 'Martin Luther' },
		] );
	} );

	it( 'cancels structured field editing with Escape', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Smith',
						title: 'Learning Blocks',
						type: 'article-journal',
						containerTitle: 'Journal of WordPress Studies',
						year: 2024,
						inputFormat: 'freetext',
						parseConfidence: 'low',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Edit fields for Smith 2024',
			} )
		);

		const titleInput = screen.getByLabelText( 'Title' );
		fireEvent.keyDown( titleInput, { key: 'Escape' } );

		await waitFor( () => {
			expect(
				screen.getByText( 'Learning Blocks' ).closest( 'li' )
			).toHaveFocus();
		} );

		expect( screen.queryByLabelText( 'Title' ) ).not.toBeInTheDocument();
	} );

	it( 'shows an Author(s) field in structured editing and uses it when saving', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Smith',
						title: 'Learning Blocks',
						type: 'article-journal',
						year: 2024,
						inputFormat: 'freetext',
						parseConfidence: 'low',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Edit fields for Smith 2024',
			} )
		);

		const authorInput = screen.getByLabelText( 'Author(s)' );
		expect( authorInput ).toHaveValue( 'Smith' );

		fireEvent.change( authorInput, {
			target: {
				value: 'Smith, Ada; Scholar, Jane',
			},
		} );

		await userEvent.click( screen.getByRole( 'button', { name: 'Save' } ) );

		await waitFor( () => {
			expect( formatBibliographyEntries ).toHaveBeenCalledWith(
				[
					expect.objectContaining( {
						author: [
							{ family: 'Smith', given: 'Ada' },
							{ family: 'Scholar', given: 'Jane' },
						],
					} ),
				],
				'chicago-notes-bibliography',
				expect.objectContaining( {
					onFallback: expect.any( Function ),
				} )
			);
		} );
	} );

	it( 'shows review warnings and structured field editing for flagged DOI records', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-review',
						family: 'King',
						year: 2025,
						title: 'Review record title',
						type: 'article-journal',
						containerTitle: 'Administrative Science Quarterly',
						doi: '10.1177/00018392251368878',
						inputFormat: 'doi',
						parseWarnings: [ 'review-metadata-incomplete' ],
					} ),
				] }
			/>
		);

		expect(
			screen.getByText(
				'Imported metadata may be incomplete. Verify before publishing.'
			)
		).toBeInTheDocument();
		expect(
			screen.getByRole( 'button', {
				name: 'Edit fields for King 2025',
			} )
		).toBeInTheDocument();
	} );

	it( 'surfaces review-needed records in the top notice after parsing', async () => {
		parsePastedInput.mockResolvedValue( {
			entries: [
				createCitation( {
					id: 'entry-review',
					family: 'King',
					year: 2025,
					title: 'Review record title',
					type: 'article-journal',
					containerTitle: 'Administrative Science Quarterly',
					doi: '10.1177/00018392251368878',
					inputFormat: 'doi',
					parseWarnings: [ 'review-metadata-incomplete' ],
				} ),
			],
			errors: [],
			truncated: false,
		} );

		render( <EditHarness /> );

		await userEvent.type(
			screen.getByLabelText( 'Add citations' ),
			'https://doi.org/10.1177/00018392251368878'
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Add' } ) );

		expect( await screen.findByRole( 'status' ) ).toHaveTextContent(
			'Added 1 citation. Review 1 imported record before publishing.'
		);
	} );

	it( 'does not create resettable edits when saving an unchanged citation', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Edit citation: Alpha 2024' } )
		);

		const input = screen.getByLabelText( 'Editing: Alpha 2024' );
		fireEvent.keyDown( input, { key: 'Enter' } );

		await waitFor( () => {
			expect(
				screen.getByText( 'Alpha citation' ).closest( 'li' )
			).toHaveFocus();
		} );

		expect(
			screen.queryByRole( 'button', { name: 'Reset edits' } )
		).not.toBeInTheDocument();
	} );

	it( 'opens structured field editing when a structured-editable citation row is clicked', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Smith',
						title: 'Learning Blocks',
						type: 'article-journal',
						year: 2024,
						inputFormat: 'freetext',
						parseConfidence: 'low',
					} ),
				] }
			/>
		);

		await userEvent.click( screen.getByText( 'Learning Blocks' ) );

		expect( screen.getByLabelText( 'Author(s)' ) ).toBeInTheDocument();
		expect( screen.getByLabelText( 'Title' ) ).toBeInTheDocument();
	} );

	it( 'opens the field form when a resolved citation row is clicked, and keeps the line edit', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
						inputFormat: 'doi',
					} ),
				] }
			/>
		);

		await userEvent.click( screen.getByText( 'Alpha citation' ) );

		expect( screen.getByLabelText( 'Title' ) ).toHaveValue(
			'Alpha citation'
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Cancel' } )
		);
		await userEvent.click(
			screen.getByRole( 'button', { name: 'Edit citation: Alpha 2024' } )
		);

		expect(
			screen.getByLabelText( 'Editing: Alpha 2024' )
		).toBeInTheDocument();
	} );

	it.each( [ 'doi', 'manual', 'isbn', 'bibtex', 'csl-json', 'archive' ] )(
		'offers Edit fields for a %s entry',
		( inputFormat ) => {
			render(
				<EditHarness
					initialCitations={ [
						createCitation( {
							id: 'entry-a',
							family: 'Alpha',
							year: 2024,
							title: 'Alpha citation',
							inputFormat,
						} ),
					] }
				/>
			);

			expect(
				screen.getByRole( 'button', {
					name: 'Edit fields for Alpha 2024',
				} )
			).toBeInTheDocument();
		}
	);

	it( 'restores focus to the entry after confirming or cancelling an edit', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Edit citation: Alpha 2024' } )
		);

		const input = screen.getByLabelText( 'Editing: Alpha 2024' );
		fireEvent.change( input, {
			target: {
				value: 'Updated citation',
			},
		} );
		fireEvent.keyDown( input, { key: 'Enter' } );

		await waitFor( () => {
			expect(
				screen.getByText( 'Updated citation' ).closest( 'li' )
			).toHaveFocus();
		} );

		expect(
			screen.queryAllByText( 'Editing citation. Press Escape to cancel.' )
		).toHaveLength( 0 );

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Edit citation: Alpha 2024' } )
		);

		const secondInput = screen.getByLabelText( 'Editing: Alpha 2024' );
		fireEvent.keyDown( secondInput, { key: 'Escape' } );

		await waitFor( () => {
			expect(
				screen.getByText( 'Updated citation' ).closest( 'li' )
			).toHaveFocus();
		} );

		expect(
			screen.queryAllByText( 'Editing citation. Press Escape to cancel.' )
		).toHaveLength( 0 );
	} );

	it( 'does not blank the citation when Escape is followed by blur during inline editing', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Alpha',
						year: 2024,
						title: 'Alpha citation',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Edit citation: Alpha 2024' } )
		);

		const input = screen.getByLabelText( 'Editing: Alpha 2024' );
		fireEvent.change( input, {
			target: {
				value: '',
			},
		} );
		fireEvent.keyDown( input, { key: 'Escape' } );
		fireEvent.blur( input );

		await waitFor( () => {
			expect( screen.getByText( 'Alpha citation' ) ).toBeInTheDocument();
		} );

		expect(
			screen.queryByRole( 'button', { name: 'Reset edits' } )
		).not.toBeInTheDocument();
	} );

	it( 'restores focus to the entry after confirming or cancelling structured field edits', async () => {
		render(
			<EditHarness
				initialCitations={ [
					createCitation( {
						id: 'entry-a',
						family: 'Smith',
						title: 'Learning Blocks',
						type: 'article-journal',
						year: 2024,
						inputFormat: 'freetext',
						parseConfidence: 'low',
					} ),
				] }
			/>
		);

		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Edit fields for Smith 2024',
			} )
		);

		const titleInput = screen.getByLabelText( 'Title' );
		fireEvent.change( titleInput, {
			target: {
				value: 'Learning Blocks Revised',
			},
		} );

		await userEvent.click( screen.getByRole( 'button', { name: 'Save' } ) );

		await waitFor( () => {
			expect(
				screen.getByText( 'Learning Blocks Revised' ).closest( 'li' )
			).toHaveFocus();
		} );

		await userEvent.click(
			screen.getByRole( 'button', {
				name: 'Edit fields for Smith 2024',
			} )
		);

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Cancel' } )
		);

		await waitFor( () => {
			expect(
				screen.getByText( 'Learning Blocks Revised' ).closest( 'li' )
			).toHaveFocus();
		} );
	} );
} );

describe( 'OSCOLA tables', () => {
	const oscolaCitations = [
		{
			id: 'craig',
			csl: {
				type: 'article-journal',
				title: 'Theory',
				author: [ { family: 'Craig', given: 'Paul' } ],
			},
			formattedText: 'Craig P, ‘Theory’ [2005] PL 440',
			displayOverride: null,
		},
		{
			id: 'donoghue',
			csl: { type: 'legal_case', title: 'Donoghue v Stevenson' },
			formattedText: 'Donoghue v Stevenson [1932] AC 562 (HL)',
			displayOverride: null,
		},
	];

	it( 'no longer shows the single-list limitation notice', () => {
		render( <EditHarness initialStyle="oscola" /> );

		expect(
			screen.queryByText( /OSCOLA convention groups bibliographies/i )
		).not.toBeInTheDocument();
	} );

	it( 'lists the table of cases before the secondary sources, as save() does', () => {
		const { container } = render(
			<EditHarness
				initialStyle="oscola"
				initialHeadingText="Bibliography"
				initialHeadingLevel={ 2 }
				initialCitations={ oscolaCitations }
			/>
		);

		const labels = [
			...container.querySelectorAll(
				'.bibliography-builder-group-heading'
			),
		];
		expect( labels.map( ( label ) => label.tagName ) ).toEqual( [
			'H3',
			'H3',
		] );
		expect( labels.map( ( label ) => label.textContent ) ).toEqual( [
			'Table of Cases',
			'Secondary Sources',
		] );

		const cases = screen.getByRole( 'list', { name: 'Table of Cases' } );
		expect( cases ).toHaveTextContent( 'Donoghue v Stevenson' );
		expect( cases.querySelector( 'i' ) ).toBeNull();
		expect(
			screen.getByRole( 'list', { name: 'Secondary Sources' } )
		).toHaveTextContent( 'Craig P' );
	} );

	it( 'keeps one list for OSCOLA secondary sources alone', () => {
		const { container } = render(
			<EditHarness
				initialStyle="oscola"
				initialCitations={ [ oscolaCitations[ 0 ] ] }
			/>
		);

		expect(
			container.querySelector( '.bibliography-builder-group' )
		).toBeNull();
		expect(
			container.querySelectorAll( '.bibliography-builder-list' )
		).toHaveLength( 1 );
		expect(
			container
				.querySelector( '.bibliography-builder-list' )
				.getAttribute( 'role' )
		).toBe( 'list' );
	} );
} );

describe( 'soft-cap notice', () => {
	it( 'shows warning when citation count is at or above 100 but below 200', () => {
		render(
			<EditHarness
				initialCitations={ Array.from( { length: 100 }, ( _, index ) =>
					createCitation( {
						id: `entry-${ index }`,
						family: `Author ${ index }`,
						year: 2024,
						title: `Citation ${ index }`,
					} )
				) }
			/>
		);

		expect(
			screen.getByText( /above the 100-entry threshold/i )
		).toBeInTheDocument();
	} );

	it( 'does not show warning when citation count is below 100', () => {
		render(
			<EditHarness
				initialCitations={ Array.from( { length: 99 }, ( _, index ) =>
					createCitation( {
						id: `entry-${ index }`,
						family: `Author ${ index }`,
						year: 2024,
						title: `Citation ${ index }`,
					} )
				) }
			/>
		);

		expect(
			screen.queryByText( /above the 100-entry threshold/i )
		).not.toBeInTheDocument();
	} );

	it( 'hides warning after dismissal', () => {
		render(
			<EditHarness
				initialCitations={ Array.from( { length: 100 }, ( _, index ) =>
					createCitation( {
						id: `entry-${ index }`,
						family: `Author ${ index }`,
						year: 2024,
						title: `Citation ${ index }`,
					} )
				) }
			/>
		);

		expect(
			screen.getByText( /above the 100-entry threshold/i )
		).toBeInTheDocument();

		fireEvent.click( screen.getByRole( 'button', { name: /dismiss/i } ) );

		expect(
			screen.queryByText( /above the 100-entry threshold/i )
		).not.toBeInTheDocument();
	} );
} );

describe( 'Edit fields keeps what the user did not change', () => {
	function renderRecording( citations ) {
		const saved = [];

		function RecordingHarness() {
			const [ attributes, setAttributes ] = React.useState( {
				citationStyle: 'chicago-notes-bibliography',
				headingText: '',
				citations,
			} );

			return (
				<Edit
					attributes={ attributes }
					setAttributes={ ( next ) => {
						saved.push( next );
						setAttributes( ( previous ) => ( {
							...previous,
							...next,
						} ) );
					} }
				/>
			);
		}

		render(
			<>
				<RecordingHarness />
				<EditorSnackbars />
			</>
		);

		return ( id ) =>
			saved
				.filter( ( next ) => next.citations )
				.pop()
				?.citations.find( ( entry ) => entry.id === id );
	}

	async function editTitle( label, title ) {
		await userEvent.click(
			screen.getByRole( 'button', { name: `Edit fields for ${ label }` } )
		);
		fireEvent.change( screen.getByLabelText( 'Title' ), {
			target: { value: title },
		} );
		await userEvent.click( screen.getByRole( 'button', { name: 'Save' } ) );
	}

	it( 'does not trim an untouched URL that ends in a parenthesis', async () => {
		const citation = createCitation( {
			id: 'entry-a',
			family: 'Wiki',
			year: 2024,
			title: 'Mercury',
			type: 'webpage',
			inputFormat: 'csl-json',
		} );
		citation.csl.URL = 'https://en.wikipedia.org/wiki/Mercury_(planet)';
		const latest = renderRecording( [ citation ] );

		await editTitle( 'Wiki 2024', 'Mercury, the planet' );

		await waitFor( () => {
			expect( latest( 'entry-a' )?.csl.title ).toBe(
				'Mercury, the planet'
			);
		} );
		expect( latest( 'entry-a' ).csl.URL ).toBe(
			'https://en.wikipedia.org/wiki/Mercury_(planet)'
		);
	} );

	it( 'saves an entry whose untouched DOI is stored as a doi.org link', async () => {
		const citation = createCitation( {
			id: 'entry-a',
			family: 'Ross',
			year: 2020,
			title: 'Imported',
			inputFormat: 'csl-json',
		} );
		citation.csl.DOI = 'https://doi.org/10.1234/abc';
		const latest = renderRecording( [ citation ] );

		await editTitle( 'Ross 2020', 'Imported, revised' );

		await waitFor( () => {
			expect( latest( 'entry-a' )?.csl.title ).toBe(
				'Imported, revised'
			);
		} );
		expect( latest( 'entry-a' ).csl.DOI ).toBe(
			'https://doi.org/10.1234/abc'
		);
		expect(
			screen.queryByText( 'Enter a valid DOI before adding.' )
		).not.toBeInTheDocument();
	} );

	it( 'keeps the other authors as they were when one name is edited', async () => {
		const citation = createCitation( {
			id: 'entry-a',
			family: 'Smith',
			year: 2020,
			title: 'Report',
			inputFormat: 'doi',
		} );
		citation.csl.author = [
			{ family: 'Smith', given: 'J.', suffix: 'Jr.' },
			{ literal: 'University of California, Berkeley' },
			{ family: 'Doe', given: 'Jane' },
		];
		const latest = renderRecording( [ citation ] );

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Edit fields for Smith 2020' } )
		);
		fireEvent.change( screen.getByLabelText( 'Author(s)' ), {
			target: {
				value: 'Smith, J.; University of California, Berkeley; Doe, Janet',
			},
		} );
		await userEvent.click( screen.getByRole( 'button', { name: 'Save' } ) );

		await waitFor( () => {
			expect( latest( 'entry-a' )?.csl.author?.[ 2 ]?.given ).toBe(
				'Janet'
			);
		} );
		expect( latest( 'entry-a' ).csl.author ).toEqual( [
			{ family: 'Smith', given: 'J.', suffix: 'Jr.' },
			{ literal: 'University of California, Berkeley' },
			{ family: 'Doe', given: 'Janet' },
		] );
	} );

	it( 'keeps a hand-edited display line when no field changed, and says when an edit replaces it', async () => {
		const citation = createCitation( {
			id: 'entry-a',
			family: 'Alpha',
			year: 2024,
			title: 'Alpha citation',
			inputFormat: 'doi',
			displayOverride: 'My own wording of this citation.',
		} );
		const latest = renderRecording( [ citation ] );

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Edit fields for Alpha 2024' } )
		);
		await userEvent.click( screen.getByRole( 'button', { name: 'Save' } ) );

		await waitFor( () => {
			expect( latest( 'entry-a' ) ).toBeDefined();
		} );
		expect( latest( 'entry-a' ).displayOverride ).toBe(
			'My own wording of this citation.'
		);

		await editTitle( 'Alpha 2024', 'Alpha citation, revised' );

		await waitFor( () => {
			expect( latest( 'entry-a' )?.displayOverride ).toBeNull();
		} );
		expect(
			await screen.findByText(
				'Fields updated. The edited display text was replaced with the reformatted citation.'
			)
		).toBeInTheDocument();
	} );

	it( 'warns instead of dropping the date when the year is not a number, and clears it for n.d.', async () => {
		const citation = createCitation( {
			id: 'entry-a',
			family: 'Alpha',
			year: 2024,
			title: 'Alpha citation',
			inputFormat: 'doi',
		} );
		const latest = renderRecording( [ citation ] );

		await userEvent.click(
			screen.getByRole( 'button', { name: 'Edit fields for Alpha 2024' } )
		);
		fireEvent.change( screen.getByLabelText( 'Year' ), {
			target: { value: 'c. 1850' },
		} );
		await userEvent.click( screen.getByRole( 'button', { name: 'Save' } ) );

		expect(
			await screen.findByText(
				'Enter the year as a number, such as 1977, or leave it empty.'
			)
		).toBeInTheDocument();
		expect( latest( 'entry-a' ) ).toBeUndefined();

		fireEvent.change( screen.getByLabelText( 'Year' ), {
			target: { value: 'n.d.' },
		} );
		await userEvent.click( screen.getByRole( 'button', { name: 'Save' } ) );

		await waitFor( () => {
			expect( latest( 'entry-a' ) ).toBeDefined();
		} );
		expect( latest( 'entry-a' ).csl.issued ).toBeUndefined();
	} );
} );
