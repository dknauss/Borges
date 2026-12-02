/**
 * Editor component for the Bibliography block.
 */

import { __, _n, sprintf } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	BlockControls,
} from '@wordpress/block-editor';
import {
	BaseControl,
	Button,
	Notice,
	PanelBody,
	Placeholder,
	SelectControl,
	TextControl,
	ToggleControl,
	ToolbarButton,
	ToolbarGroup,
} from '@wordpress/components';
import {
	useState,
	useRef,
	useCallback,
	useEffect,
	useMemo,
} from '@wordpress/element';
import { useDispatch } from '@wordpress/data';
import { store as noticesStore } from '@wordpress/notices';
import { EditorCanvasNotices } from './components/editor-canvas-notices';
import { CitationUpdatePanel } from './components/citation-update-panel';
import { useCitationUpdates } from './hooks/use-citation-updates';
import { CitationEntryBody } from './components/citation-entry-body';
import { RepeatedAuthorMarkControl } from './components/repeated-author-mark-control';
import { HeadingAlignControl } from './components/heading-align-control';
import { SNACKBAR_NOTICE_ID, useBlockNotices } from './hooks/use-block-notices';
import { useCitationEditorState } from './hooks/use-citation-editor-state';
import { useEntryFocus } from './hooks/use-entry-focus';
import { useEntryScrollAnchor } from './hooks/use-entry-scroll-anchor';
import { useCitationReorder } from './hooks/use-citation-reorder';
import { useBibliographyExportActions } from './hooks/use-bibliography-export-actions';
import { useCitationImportActions } from './hooks/use-citation-import-actions';
import { useManualCitationActions } from './hooks/use-manual-citation-actions';
import { useStableIds } from './hooks/use-stable-ids';
import { useOutputDefaults } from './hooks/use-output-defaults';
import {
	getHeadingPlaceholder,
	getListSemantics,
	getSelectableStyles,
	getStyleDefinition,
} from './lib/formatting';
import {
	HEADING_LEVELS,
	getHeadingAlignClass,
	getHeadingTag,
} from './lib/heading-level';
import {
	FREE_TEXT_LOW_CONFIDENCE_WARNING,
	SUPPORTED_INPUT_MESSAGE,
} from './lib/input-support';
import { sortCitations } from './lib/sorter';
import { getGroupLabelTag, groupCitations } from './lib/bibliography-groups';
import { computeExportStrings } from './hooks/compute-export-strings';
import {
	MAX_CITATIONS_PER_BIBLIOGRAPHY,
	SOFT_CAP_CITATIONS_PER_BIBLIOGRAPHY,
	getBibliographyOverLimitMessage,
	getBibliographySoftCapWarningMessage,
} from './lib/citation-limits';
import { StructuredCitationEditor } from './components/structured-citation-editor';
import {
	ChevronDownIcon,
	ChevronUpIcon,
	ManualEntryIcon,
	PasteImportIcon,
} from './lib/wp-icons';

const WARNING_MESSAGES = {
	'review-metadata-incomplete': __(
		'Imported metadata may be incomplete. Verify before publishing.',
		'borges-bibliography-builder'
	),
	[ FREE_TEXT_LOW_CONFIDENCE_WARNING ]: __(
		'Read from pasted text without an identifier. Check the fields before publishing.',
		'borges-bibliography-builder'
	),
};

const CITATION_FORM_LABEL = __(
	'Add citations',
	'borges-bibliography-builder'
);
const PASTE_IMPORT_TAB_LABEL = __(
	'Paste / Import',
	'borges-bibliography-builder'
);
const MANUAL_ENTRY_TAB_LABEL = __(
	'Manual Entry',
	'borges-bibliography-builder'
);
const FORMATTER_FALLBACK_MESSAGE = __(
	'Formatter unavailable; added fallback citation text.',
	'borges-bibliography-builder'
);

export default function Edit( { attributes, setAttributes, clientId } ) {
	const {
		citations,
		citationStyle,
		headingText,
		headingLevel = 0,
		headingAlign = 'center',
		outputJsonLd = true,
		outputCoins = false,
		outputCslJson = false,
		outputCiteExport = false,
		showAnnotations = false,
		repeatedAuthorMark = 'style',
	} = attributes;
	const selectableStyles = useMemo( () => getSelectableStyles(), [] );
	const captureScrollAnchor = useEntryScrollAnchor();
	const blockProps = useBlockProps( {
		onPointerDownCapture: captureScrollAnchor,
		onKeyDownCapture: captureScrollAnchor,
	} );
	const headingPlaceholder = getHeadingPlaceholder( citationStyle );
	const HeadingTag = getHeadingTag( headingLevel );
	const listStyleDefinition = getStyleDefinition( citationStyle );
	const isNumericFamily = listStyleDefinition.family === 'numeric';
	const ListTag = getListSemantics( citationStyle );
	const listClassName = `bibliography-builder-list bibliography-builder-list-${
		listStyleDefinition.listType === 'ol' ? 'numeric' : 'unordered'
	} bibliography-builder-list-${ citationStyle }`;
	const [ inputValue, setInputValue ] = useState( '' );
	const [ isLoading, setIsLoading ] = useState( false );
	const [ softCapNoticeDismissed, setSoftCapNoticeDismissed ] =
		useState( false );
	const atSoftCap =
		citations.length >= SOFT_CAP_CITATIONS_PER_BIBLIOGRAPHY &&
		citations.length < MAX_CITATIONS_PER_BIBLIOGRAPHY;
	const [ isFormOpen, setIsFormOpen ] = useState( true );
	const [ activeAddMode, setActiveAddMode ] = useState( 'paste' );
	const sortedCitations = useMemo(
		() => sortCitations( citations, citationStyle ),
		[ citationStyle, citations ]
	);
	const citationGroups = useMemo(
		() => groupCitations( sortedCitations, citationStyle ),
		[ citationStyle, sortedCitations ]
	);
	const GroupLabelTag = getGroupLabelTag( HeadingTag );
	const citationsRef = useRef( citations );
	const asyncOperationRef = useRef( 0 );
	const { announce, clearNotice, currentNotice, noticeVersion } =
		useBlockNotices();
	const beginAsyncOperation = useCallback( () => {
		asyncOperationRef.current += 1;
		return asyncOperationRef.current;
	}, [] );
	const isCurrentAsyncOperation = useCallback(
		( operationId ) => asyncOperationRef.current === operationId,
		[]
	);
	const { noticeRef, pasteZoneRef, queueFocus, setEntryRef } = useEntryFocus(
		{
			citations,
			noticeVersion,
		}
	);
	const {
		editText,
		editingId,
		getEntryLabel,
		getStructuredFieldId,
		handleCitationStyleChange,
		handleEditConfirm,
		handleEditKeyDown,
		handleEditStart,
		handleResetAutoFormat,
		handleStructuredEditCancel,
		handleStructuredEditSave,
		handleStructuredEditStart,
		handleStructuredFieldChange,
		setEditText,
		structuredEditingId,
		structuredFields,
	} = useCitationEditorState( {
		announce,
		beginAsyncOperation,
		citationStyle,
		citationsRef,
		clearNotice,
		headingText,
		isCurrentAsyncOperation,
		outputCiteExport,
		queueFocus,
		setAttributes,
	} );
	const { moveCitationDown, moveCitationUp } = useCitationReorder( {
		announce,
		citationsRef,
		isCurrentAsyncOperation,
		queueFocus,
		setAttributes,
	} );
	const {
		handleCopyBibliography,
		handleCopyCitation,
		handleDownloadBiblatex,
		handleDownloadBibtex,
		handleDownloadCslJson,
		handleDownloadRis,
	} = useBibliographyExportActions( {
		announce,
		citationStyle,
		citationsRef,
		queueFocus,
	} );

	const { getPlan, prepareNotes, updateCitations } =
		useCitationUpdates( clientId );
	const { createNotice, removeNotice } = useDispatch( noticesStore );

	// After a style change, offer to bring the post's citations along.
	const handleStyleSelect = useCallback(
		async ( nextStyle ) => {
			await handleCitationStyleChange( nextStyle );

			// Citations in footnotes are judged against full notes, which
			// may have to be fetched first; without them, count the rest.
			try {
				await prepareNotes();
			} catch {}

			const { counts } = getPlan();

			if ( ! counts.stale ) {
				return;
			}

			// This snackbar says the style changed too, so it replaces the
			// block's "Style changed to …" confirmation rather than stacking
			// a second snackbar under it.
			removeNotice( SNACKBAR_NOTICE_ID );
			createNotice(
				'info',
				sprintf(
					/* translators: %d: number of citations. */
					_n(
						'Citation style changed. %d citation in this post still uses the old style.',
						'Citation style changed. %d citations in this post still use the old style.',
						counts.stale,
						'borges-bibliography-builder'
					),
					counts.stale
				),
				{
					id: `borges-citation-style-${ clientId }`,
					type: 'snackbar',
					actions: [
						{
							label: __(
								'Update citations',
								'borges-bibliography-builder'
							),
							onClick: () => updateCitations( false ),
						},
					],
				}
			);
		},
		[
			clientId,
			createNotice,
			getPlan,
			handleCitationStyleChange,
			prepareNotes,
			removeNotice,
			updateCitations,
		]
	);

	useEffect( () => {
		citationsRef.current = citations;
	}, [ citations ] );

	useStableIds( { clientId, attributes, setAttributes } );
	useOutputDefaults( { attributes, setAttributes } );

	// When Cite/Export is enabled, ensure existing citations have their async
	// BibTeX/BibLaTeX export strings (RIS/CSL-JSON are computed in save()).
	// Editing actions only pre-compute these while the feature is on, so this
	// backfills citations that were added before it was toggled on.
	useEffect( () => {
		if ( ! outputCiteExport ) {
			return undefined;
		}
		const needsExportStrings = citations.some(
			( citation ) => citation.exportBibtex === undefined
		);
		if ( ! needsExportStrings ) {
			return undefined;
		}

		let cancelled = false;
		( async () => {
			const exportStrings = await computeExportStrings(
				citations.map( ( citation ) => citation.csl ),
				citationStyle
			);
			if ( cancelled ) {
				return;
			}
			setAttributes( {
				citations: citations.map( ( citation, index ) => ( {
					...citation,
					exportBibtex: exportStrings[ index ]?.exportBibtex ?? '',
					exportBiblatex:
						exportStrings[ index ]?.exportBiblatex ?? '',
				} ) ),
			} );
		} )();

		return () => {
			cancelled = true;
		};
	}, [ outputCiteExport, citations, citationStyle, setAttributes ] );

	useEffect( () => {
		if ( isNumericFamily ) {
			return;
		}

		const sortedIds = sortedCitations.map( ( citation ) => citation.id );
		const currentIds = citations.map( ( citation ) => citation.id );

		if (
			sortedIds.length === currentIds.length &&
			sortedIds.every( ( id, index ) => id === currentIds[ index ] )
		) {
			return;
		}

		citationsRef.current = sortedCitations;
		setAttributes( { citations: sortedCitations } );
	}, [ citations, isNumericFamily, setAttributes, sortedCitations ] );

	const updatePasteInput = useCallback(
		( nextValue, { syncDom = false } = {} ) => {
			setInputValue( nextValue );

			if (
				syncDom &&
				pasteZoneRef.current &&
				pasteZoneRef.current.value !== nextValue
			) {
				pasteZoneRef.current.value = nextValue;
			}
		},
		[ pasteZoneRef ]
	);
	const {
		handleManualAdd,
		handleManualClear,
		handleManualFieldChange,
		manualFieldDefinitions,
		manualFields,
		manualTypeOptions,
		prefillManualFields,
	} = useManualCitationActions( {
		announce,
		beginAsyncOperation,
		citationStyle,
		citationsRef,
		clearNotice,
		currentNotice,
		isCurrentAsyncOperation,
		outputCiteExport,
		pasteZoneRef,
		queueFocus,
		setAttributes,
	} );
	// A lone pasted link Borges can't read moves to Manual Entry with the
	// link filled in, as a webpage, so the author only has to add a title
	// (#293). The import hook announces why after calling this. An unfinished
	// manual entry is kept, and the link stays in the paste box instead.
	const openManualEntryWithUrl = useCallback(
		( url ) => {
			if ( ! prefillManualFields( { type: 'webpage', url } ) ) {
				return false;
			}

			setActiveAddMode( 'manual' );
			setIsFormOpen( true );
			return true;
		},
		[ prefillManualFields ]
	);
	const { handleParse } = useCitationImportActions( {
		announce,
		beginAsyncOperation,
		citationStyle,
		citationsRef,
		clearNotice,
		inputValue,
		isCurrentAsyncOperation,
		onBareUrl: openManualEntryWithUrl,
		outputCiteExport,
		queueFocus,
		setAttributes,
		setIsLoading,
		updatePasteInput,
	} );

	const handleDelete = useCallback(
		async ( id ) => {
			const currentCitations = citationsRef.current;
			const deletedIndex = currentCitations.findIndex(
				( c ) => c.id === id
			);
			const entry = currentCitations[ deletedIndex ];
			let formatterFallback = false;
			let overLimitAfterDelete = false;

			if ( ! entry ) {
				return;
			}

			const operationId = beginAsyncOperation();
			let updated = currentCitations.filter( ( c ) => c.id !== id );

			if ( updated.length > MAX_CITATIONS_PER_BIBLIOGRAPHY ) {
				overLimitAfterDelete = true;
			} else if ( updated.length > 0 && ! isNumericFamily ) {
				try {
					const { formatBibliographyEntries } =
						await import( './lib/formatting/csl' );
					const formattedTexts = await formatBibliographyEntries(
						updated.map( ( citation ) => citation.csl ),
						citationStyle,
						{
							onFallback: () => {
								formatterFallback = true;
							},
						}
					);

					updated = sortCitations(
						updated.map( ( citation, index ) => ( {
							...citation,
							formattedText: formattedTexts[ index ] || '',
						} ) ),
						citationStyle
					);
				} catch {
					formatterFallback = true;
				}
			}

			if ( ! isCurrentAsyncOperation( operationId ) ) {
				return;
			}

			citationsRef.current = updated;
			setAttributes( { citations: updated } );
			let noticeMessage = __(
				'Citation removed.',
				'borges-bibliography-builder'
			);
			if ( overLimitAfterDelete ) {
				noticeMessage = sprintf(
					/* translators: %s: follow-up status message after removing a citation. */
					__( 'Citation removed. %s', 'borges-bibliography-builder' ),
					getBibliographyOverLimitMessage( updated.length )
				);
			} else if ( formatterFallback ) {
				noticeMessage = sprintf(
					/* translators: %s: follow-up status message after removing a citation. */
					__( 'Citation removed. %s', 'borges-bibliography-builder' ),
					FORMATTER_FALLBACK_MESSAGE
				);
			}

			announce(
				formatterFallback || overLimitAfterDelete
					? 'warning'
					: 'success',
				noticeMessage,
				formatterFallback || overLimitAfterDelete
					? {}
					: { type: 'snackbar' }
			);

			if ( ! updated.length ) {
				queueFocus( { type: 'paste' } );
				return;
			}

			const nextEntry =
				updated[ deletedIndex ] || updated[ deletedIndex - 1 ];

			if ( nextEntry ) {
				queueFocus( { type: 'entry', id: nextEntry.id } );
			}
		},
		[
			setAttributes,
			announce,
			beginAsyncOperation,
			queueFocus,
			isCurrentAsyncOperation,
			isNumericFamily,
			citationStyle,
		]
	);

	const handleInputChange = useCallback(
		( valueOrEvent ) => {
			const nextValue =
				typeof valueOrEvent === 'string'
					? valueOrEvent
					: valueOrEvent?.target?.value || '';

			updatePasteInput( nextValue );
			if ( currentNotice ) {
				clearNotice();
			}
		},
		[ clearNotice, currentNotice, updatePasteInput ]
	);

	const handleInputFocus = useCallback( () => {
		// Notice is cleared on typing (handleInputChange), not on focus,
		// to avoid a race where programmatic focus after parse clears
		// the notice that was just announced.
	}, [] );

	const handlePasteInputKeyDown = useCallback( ( event ) => {
		const isUndoRedoShortcut =
			( event.metaKey || event.ctrlKey ) &&
			[ 'z', 'Z', 'y', 'Y' ].includes( event.key );

		if ( isUndoRedoShortcut ) {
			event.stopPropagation();
		}
	}, [] );

	useEffect( () => {
		if ( citations.length < SOFT_CAP_CITATIONS_PER_BIBLIOGRAPHY ) {
			setSoftCapNoticeDismissed( false );
		}
	}, [ citations.length ] );

	const handleAddModeChange = useCallback(
		( mode ) => {
			setActiveAddMode( mode );
			setIsFormOpen( true );
			clearNotice();
		},
		[ clearNotice ]
	);

	const getCitationWarnings = useCallback(
		( citation ) =>
			( citation.parseWarnings || [] )
				.map( ( warningCode ) => WARNING_MESSAGES[ warningCode ] )
				.filter( Boolean ),
		[]
	);

	const handleEntryActivate = useCallback(
		( citation ) => {
			if (
				editingId === citation.id ||
				structuredEditingId === citation.id
			) {
				return;
			}

			// Every entry is structured CSL-JSON, so a click opens the field
			// form; the formatted line can still be overridden with Edit
			// citation.
			handleStructuredEditStart( citation.id );
		},
		[ editingId, handleStructuredEditStart, structuredEditingId ]
	);

	const handleEntryReorderKeyDown = useCallback(
		( event, citation ) => {
			if (
				! isNumericFamily ||
				event.target !== event.currentTarget ||
				! event.altKey
			) {
				return;
			}

			const label = getEntryLabel( citation );

			if ( event.key === 'ArrowUp' ) {
				event.preventDefault();
				moveCitationUp( citation.id, label );
				return;
			}

			if ( event.key === 'ArrowDown' ) {
				event.preventDefault();
				moveCitationDown( citation.id, label );
			}
		},
		[ getEntryLabel, isNumericFamily, moveCitationDown, moveCitationUp ]
	);

	const getEntryClassName = ( citation ) => {
		if ( structuredEditingId === citation.id ) {
			return 'bibliography-builder-entry is-structured-editing';
		}

		if ( editingId === citation.id ) {
			return 'bibliography-builder-entry is-inline-editing';
		}

		return 'bibliography-builder-entry';
	};

	const renderAddForm = () => (
		<>
			{ activeAddMode === 'paste' ? (
				<>
					<BaseControl
						id="bibliography-builder-paste-input"
						label={ CITATION_FORM_LABEL }
						hideLabelFromVision
						className="bibliography-builder-textarea"
					>
						{ /* Keep this as a native uncontrolled textarea so browser undo/redo
							behaves normally before submission. */ }
						<textarea
							ref={ pasteZoneRef }
							id="bibliography-builder-paste-input"
							aria-label={ CITATION_FORM_LABEL }
							className="bibliography-builder-native-textarea"
							defaultValue={ inputValue }
							onChange={ handleInputChange }
							onFocus={ handleInputFocus }
							onKeyDown={ handlePasteInputKeyDown }
							placeholder={ __(
								'Add DOI(s), PubMed/PMID or PMCID records, arXiv IDs, ISBNs, OCLC/LCCN/Open Library numbers, Internet Archive links, BibTeX entries, CSL-JSON, and citations in supported styles for books, articles, chapters, and webpages. Separate multiple formatted citations with a blank line.',
								'borges-bibliography-builder'
							) }
							rows={ 4 }
							disabled={ isLoading }
						/>
					</BaseControl>
					<div className="bibliography-builder-form-actions">
						<Button
							variant="primary"
							className="bibliography-builder-parse-button"
							onClick={ handleParse }
							disabled={ isLoading || ! inputValue.trim() }
						>
							{ isLoading
								? __(
										'Resolving…',
										'borges-bibliography-builder'
									)
								: __( 'Add', 'borges-bibliography-builder' ) }
						</Button>
					</div>
				</>
			) : (
				<StructuredCitationEditor
					citation={ { id: 'manual-entry' } }
					fields={ manualFields }
					fieldDefinitions={ manualFieldDefinitions }
					firstFieldRef={ pasteZoneRef }
					getStructuredFieldId={ getStructuredFieldId }
					onFieldChange={ handleManualFieldChange }
					onSave={ handleManualAdd }
					onCancel={ handleManualClear }
					onCancelLabel={ __(
						'Clear',
						'borges-bibliography-builder'
					) }
					showTypeSelector
					submitLabel={ __( 'Add', 'borges-bibliography-builder' ) }
					typeOptions={ manualTypeOptions }
					onTypeChange={ ( value ) =>
						handleManualFieldChange( 'type', value )
					}
				/>
			) }
		</>
	);

	const formToggleLabel = isFormOpen
		? __( 'Hide citation form', 'borges-bibliography-builder' )
		: __( 'Show citation form', 'borges-bibliography-builder' );

	const renderEntry = ( citation, index, romanTitles = false ) => (
		/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */
		<li
			key={ citation.id }
			ref={ ( node ) => setEntryRef( citation.id, node ) }
			className={ getEntryClassName( citation ) }
			tabIndex={ -1 }
			onKeyDown={ ( event ) =>
				handleEntryReorderKeyDown( event, citation )
			}
		>
			<CitationEntryBody
				citation={ citation }
				citationWarnings={ getCitationWarnings( citation ) }
				editText={ editText }
				editingId={ editingId }
				getEntryLabel={ getEntryLabel }
				getStructuredFieldId={ getStructuredFieldId }
				handleDelete={ handleDelete }
				handleCopyCitation={ handleCopyCitation }
				handleEntryActivate={ () => handleEntryActivate( citation ) }
				handleEditConfirm={ handleEditConfirm }
				handleEditKeyDown={ handleEditKeyDown }
				handleEditStart={ handleEditStart }
				handleResetAutoFormat={ handleResetAutoFormat }
				handleStructuredEditCancel={ handleStructuredEditCancel }
				handleStructuredEditSave={ handleStructuredEditSave }
				handleStructuredEditStart={ handleStructuredEditStart }
				handleStructuredFieldChange={ handleStructuredFieldChange }
				isNumericFamily={ isNumericFamily }
				romanTitles={ romanTitles }
				showAnnotations={ showAnnotations }
				canMoveUp={ index > 0 }
				canMoveDown={ index < sortedCitations.length - 1 }
				onMoveUp={ () =>
					moveCitationUp( citation.id, getEntryLabel( citation ) )
				}
				onMoveDown={ () =>
					moveCitationDown( citation.id, getEntryLabel( citation ) )
				}
				onEditTextChange={ setEditText }
				structuredEditingId={ structuredEditingId }
				structuredFields={ structuredFields }
			/>
		</li>
	);

	return (
		<div { ...blockProps }>
			<BlockControls>
				<ToolbarGroup>
					<ToolbarButton
						aria-label={ PASTE_IMPORT_TAB_LABEL }
						icon={ PasteImportIcon }
						label={ PASTE_IMPORT_TAB_LABEL }
						title={ PASTE_IMPORT_TAB_LABEL }
						isPressed={ isFormOpen && activeAddMode === 'paste' }
						onClick={ () => handleAddModeChange( 'paste' ) }
					/>
					<ToolbarButton
						aria-label={ MANUAL_ENTRY_TAB_LABEL }
						icon={ ManualEntryIcon }
						label={ MANUAL_ENTRY_TAB_LABEL }
						title={ MANUAL_ENTRY_TAB_LABEL }
						isPressed={ isFormOpen && activeAddMode === 'manual' }
						onClick={ () => handleAddModeChange( 'manual' ) }
					/>
					{ citations.length > 0 && (
						<ToolbarButton
							aria-label={ formToggleLabel }
							icon={
								isFormOpen ? ChevronUpIcon : ChevronDownIcon
							}
							label={ formToggleLabel }
							title={ formToggleLabel }
							onClick={ () =>
								setIsFormOpen( ( open ) => ! open )
							}
						/>
					) }
				</ToolbarGroup>
				{ headingText ? (
					<HeadingAlignControl
						value={ headingAlign }
						onChange={ ( value ) =>
							setAttributes( { headingAlign: value } )
						}
					/>
				) : null }
			</BlockControls>
			<InspectorControls>
				<PanelBody
					title={
						citations.length
							? `${ __(
									'Settings',
									'borges-bibliography-builder'
								) } (${ citations.length } ${
									citations.length === 1
										? __(
												'source',
												'borges-bibliography-builder'
											)
										: __(
												'sources',
												'borges-bibliography-builder'
											)
								})`
							: __( 'Settings', 'borges-bibliography-builder' )
					}
				>
					<SelectControl
						label={ __(
							'Citation Style',
							'borges-bibliography-builder'
						) }
						value={ citationStyle }
						options={ selectableStyles }
						onChange={ handleStyleSelect }
						help={
							isNumericFamily
								? __(
										"IEEE/Vancouver: arrange entries to match the order they're first cited in your text.",
										'borges-bibliography-builder'
									)
								: __(
										'Changing styles reformats auto-generated citations and keeps manual overrides intact.',
										'borges-bibliography-builder'
									)
						}
					/>
					<RepeatedAuthorMarkControl
						citationStyle={ citationStyle }
						value={ repeatedAuthorMark }
						onChange={ ( value ) =>
							setAttributes( { repeatedAuthorMark: value } )
						}
					/>
					<TextControl
						label={ __(
							'Visible Heading',
							'borges-bibliography-builder'
						) }
						value={ headingText }
						onChange={ ( value ) =>
							setAttributes( { headingText: value } )
						}
						placeholder={ headingPlaceholder }
						help={ __(
							'Optional heading shown above the bibliography on the site front end when at least one citation exists.',
							'borges-bibliography-builder'
						) }
					/>
					<SelectControl
						label={ __(
							'Heading Level',
							'borges-bibliography-builder'
						) }
						value={ String(
							HEADING_LEVELS.includes( headingLevel )
								? headingLevel
								: 0
						) }
						options={ [
							{
								label: __(
									'Paragraph (not a heading)',
									'borges-bibliography-builder'
								),
								value: '0',
							},
							...HEADING_LEVELS.map( ( level ) => ( {
								label: sprintf(
									/* translators: %d: heading level, 2 to 6. */
									__(
										'Heading %d',
										'borges-bibliography-builder'
									),
									level
								),
								value: String( level ),
							} ) ),
						] }
						onChange={ ( value ) =>
							setAttributes( { headingLevel: Number( value ) } )
						}
						help={ __(
							'Choose a heading level to put the visible heading in the page outline, where screen reader users navigate by headings. The size does not change with the level.',
							'borges-bibliography-builder'
						) }
					/>
					<ToggleControl
						label={ __(
							'Show annotations',
							'borges-bibliography-builder'
						) }
						checked={ showAnnotations }
						onChange={ ( value ) =>
							setAttributes( { showAnnotations: value } )
						}
						help={ __(
							'Display each entry’s annotation under it, for an annotated bibliography. Add annotations with the Edit fields button.',
							'borges-bibliography-builder'
						) }
					/>
					<ToggleControl
						label={ __(
							'Output JSON-LD',
							'borges-bibliography-builder'
						) }
						checked={ outputJsonLd }
						onChange={ ( value ) =>
							setAttributes( { outputJsonLd: value } )
						}
						help={ __(
							'Helps search engines and other tools understand the bibliography.',
							'borges-bibliography-builder'
						) }
					/>
					<ToggleControl
						label={ __(
							'Output COinS',
							'borges-bibliography-builder'
						) }
						checked={ outputCoins }
						onChange={ ( value ) =>
							setAttributes( { outputCoins: value } )
						}
						help={ __(
							'Lets Zotero and similar tools detect citations on the page.',
							'borges-bibliography-builder'
						) }
					/>
					<ToggleControl
						label={ __(
							'Output CSL-JSON',
							'borges-bibliography-builder'
						) }
						checked={ outputCslJson }
						onChange={ ( value ) =>
							setAttributes( { outputCslJson: value } )
						}
						help={ __(
							'Makes citation data reusable by scholarly tools and services.',
							'borges-bibliography-builder'
						) }
					/>
					<ToggleControl
						label={ __(
							'Per-entry Cite / Export',
							'borges-bibliography-builder'
						) }
						checked={ outputCiteExport }
						onChange={ ( value ) =>
							setAttributes( { outputCiteExport: value } )
						}
						help={ __(
							'Add per-entry disclosure panels with copy and download links for BibTeX, RIS, and CSL-JSON.',
							'borges-bibliography-builder'
						) }
					/>
				</PanelBody>
				<CitationUpdatePanel
					clientId={ clientId }
					onUpdate={ updateCitations }
				/>
				<PanelBody
					title={ __( 'Exports', 'borges-bibliography-builder' ) }
				>
					<Button
						variant="secondary"
						onClick={ handleCopyBibliography }
						disabled={ ! citations.length }
					>
						{ __(
							'Copy bibliography',
							'borges-bibliography-builder'
						) }
					</Button>
					<p>
						{ __(
							'Copies the current bibliography as plain text in the current order and style.',
							'borges-bibliography-builder'
						) }
					</p>
					<Button
						variant="secondary"
						onClick={ handleDownloadCslJson }
						disabled={ ! citations.length }
					>
						{ __(
							'Download CSL-JSON',
							'borges-bibliography-builder'
						) }
					</Button>
					<p>
						{ __(
							'Downloads the current bibliography as structured citation data.',
							'borges-bibliography-builder'
						) }
					</p>
					<Button
						variant="secondary"
						onClick={ handleDownloadBibtex }
						disabled={ ! citations.length }
					>
						{ __(
							'Download BibTeX',
							'borges-bibliography-builder'
						) }
					</Button>
					<p>
						{ __(
							'Downloads the current bibliography as BibTeX for reference-manager and scholarly-writing workflows.',
							'borges-bibliography-builder'
						) }
					</p>
					<Button
						variant="secondary"
						onClick={ handleDownloadBiblatex }
						disabled={ ! citations.length }
					>
						{ __(
							'Download BibLaTeX',
							'borges-bibliography-builder'
						) }
					</Button>
					<p>
						{ __(
							'Downloads the current bibliography as BibLaTeX for LaTeX/Biber workflows with full Unicode support.',
							'borges-bibliography-builder'
						) }
					</p>
					<Button
						variant="secondary"
						onClick={ handleDownloadRis }
						disabled={ ! citations.length }
					>
						{ __( 'Download RIS', 'borges-bibliography-builder' ) }
					</Button>
					<p>
						{ __(
							'Downloads the current bibliography as RIS for citation managers and import/export workflows.',
							'borges-bibliography-builder'
						) }
					</p>
				</PanelBody>
			</InspectorControls>

			{ /* Heading */ }
			{ headingText ? (
				<HeadingTag
					className={ [
						'bibliography-builder-heading',
						'bibliography-builder-heading-preview',
						getHeadingAlignClass( headingAlign ),
					]
						.filter( Boolean )
						.join( ' ' ) }
				>
					{ headingText }
				</HeadingTag>
			) : null }

			{ /* Add form */ }
			<div className="bibliography-builder-paste-zone">
				{ sortedCitations.length === 0 ? (
					<Placeholder
						label={ CITATION_FORM_LABEL }
						instructions={ SUPPORTED_INPUT_MESSAGE }
						notices={
							<EditorCanvasNotices
								currentNotice={ currentNotice }
								noticeRef={ noticeRef }
								onDismiss={ clearNotice }
							/>
						}
						className="bibliography-builder-placeholder"
					>
						{ renderAddForm() }
					</Placeholder>
				) : (
					<>
						{ isFormOpen && renderAddForm() }
						<EditorCanvasNotices
							currentNotice={ currentNotice }
							noticeRef={ noticeRef }
							onDismiss={ clearNotice }
						/>
					</>
				) }
			</div>

			{ /* Soft-cap warning */ }
			{ atSoftCap && ! softCapNoticeDismissed && (
				<Notice
					status="warning"
					isDismissible
					onRemove={ () => setSoftCapNoticeDismissed( true ) }
				>
					{ getBibliographySoftCapWarningMessage( citations.length ) }
				</Notice>
			) }

			{ /* Citation list */ }
			{ sortedCitations.length > 0 &&
				( citationGroups ? (
					citationGroups.map( ( group ) => (
						<div
							key={ group.key }
							className={ `bibliography-builder-group bibliography-builder-group-${ group.key }` }
						>
							<GroupLabelTag
								className="bibliography-builder-group-heading"
								id={ `bibliography-group-${ group.key }-${ group.citations[ 0 ].id }` }
							>
								{ group.label }
							</GroupLabelTag>
							<ListTag
								className={ listClassName }
								// Markers are hidden, so Safari needs the role to keep it a list.
								role="list"
								aria-busy={ isLoading }
								aria-labelledby={ `bibliography-group-${ group.key }-${ group.citations[ 0 ].id }` }
							>
								{ group.citations.map( ( citation ) =>
									renderEntry(
										citation,
										sortedCitations.indexOf( citation ),
										group.romanTitles
									)
								) }
							</ListTag>
						</div>
					) )
				) : (
					<ListTag
						className={ listClassName }
						role="list"
						aria-busy={ isLoading }
					>
						{ sortedCitations.map( ( citation, index ) =>
							renderEntry( citation, index )
						) }
					</ListTag>
				) ) }
		</div>
	);
}
