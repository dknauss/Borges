import { __, sprintf } from '@wordpress/i18n';
import { useCallback, useMemo, useRef, useState } from '@wordpress/element';
import { findDuplicateCitation } from '../lib/deduplicate';
import {
	buildManualCsl,
	createEmptyManualEntryFields,
	createManualCitationFromCsl,
	hasManualEntryDraft,
	MANUAL_ENTRY_TYPE_OPTIONS,
	validateManualEntry,
} from '../lib/manual-entry';
import { sortCitations } from '../lib/sorter';
import { computeExportStrings } from './compute-export-strings';
import { createCitationId } from '../lib/citation-id';
import { ANNOTATION_FIELD_DEFINITION } from '../lib/annotation';
import {
	MAX_CITATIONS_PER_BIBLIOGRAPHY,
	getBibliographyLimitReachedMessage,
} from '../lib/citation-limits';

const FORMATTER_FALLBACK_MESSAGE = __(
	'Formatter unavailable; added fallback citation text.',
	'borges-bibliography-builder'
);

/**
 * Own manual-entry form state and add/clear mutations.
 *
 * The shared async-operation guard is still injected from `edit.js` so manual
 * add remains coordinated with paste, delete, structured edit, and style
 * changes.
 *
 * @param {Object}                                                      options                         Hook options.
 * @param {(status: string, message: string, options?: Object) => void} options.announce                Notice announcer.
 * @param {() => number}                                                options.beginAsyncOperation     Latest-operation starter.
 * @param {string}                                                      options.citationStyle           Current citation style.
 * @param {Object}                                                      options.citationsRef            Mutable citations ref.
 * @param {() => void}                                                  options.clearNotice             Notice clearer.
 * @param {Object}                                                      options.currentNotice           Current block notice.
 * @param {(operationId: number) => boolean}                            options.isCurrentAsyncOperation Latest-operation checker.
 * @param {boolean}                                                     options.outputCiteExport        Whether Cite/Export is on.
 * @param {Object}                                                      options.pasteZoneRef            First field/focus ref.
 * @param {(target: Object) => void}                                    options.queueFocus              Focus queue helper.
 * @param {(attributes: Object) => void}                                options.setAttributes           Block attribute setter.
 * @return {Object} Manual-entry state and handlers, plus `prefillManualFields()`.
 */
export function useManualCitationActions( {
	announce,
	beginAsyncOperation,
	citationStyle,
	citationsRef,
	clearNotice,
	currentNotice,
	isCurrentAsyncOperation,
	outputCiteExport = false,
	pasteZoneRef,
	queueFocus,
	setAttributes,
} ) {
	const manualTypeOptions = useMemo( () => MANUAL_ENTRY_TYPE_OPTIONS, [] );
	const manualFieldDefinitions = useMemo(
		() => [
			{
				key: 'authors',
				label: __( 'Author(s)', 'borges-bibliography-builder' ),
			},
			{
				key: 'title',
				label: __( 'Title', 'borges-bibliography-builder' ),
			},
			{
				key: 'containerTitle',
				label: __( 'Container', 'borges-bibliography-builder' ),
			},
			{
				key: 'containerTitleShort',
				label: __(
					'Journal abbreviation',
					'borges-bibliography-builder'
				),
				types: [ 'article-journal' ],
			},
			{
				key: 'publisher',
				label: __( 'Publisher', 'borges-bibliography-builder' ),
			},
			{
				key: 'year',
				label: __( 'Year', 'borges-bibliography-builder' ),
			},
			{
				key: 'page',
				label: __( 'Pages', 'borges-bibliography-builder' ),
			},
			{
				key: 'articleNumber',
				label: __( 'Article number', 'borges-bibliography-builder' ),
				types: [ 'article-journal' ],
			},
			{
				key: 'doi',
				label: __( 'DOI', 'borges-bibliography-builder' ),
			},
			{
				key: 'url',
				label: __( 'URL', 'borges-bibliography-builder' ),
			},
			{
				key: 'keepTitleCase',
				label: __(
					'Keep title capitalization as entered',
					'borges-bibliography-builder'
				),
				help: __(
					'APA, Harvard, IEEE, and Vancouver otherwise display the title in sentence case.',
					'borges-bibliography-builder'
				),
				control: 'checkbox',
			},
			ANNOTATION_FIELD_DEFINITION,
		],
		[]
	);
	const [ manualFields, setManualFields ] = useState( () =>
		createEmptyManualEntryFields()
	);
	// The latest fields, for callbacks that outlive a render: a paste that
	// resolves after the author has started a manual draft must see that
	// draft, not the form as it was when the paste began (#293).
	const manualFieldsRef = useRef( manualFields );
	manualFieldsRef.current = manualFields;

	const handleManualFieldChange = useCallback(
		( field, value ) => {
			setManualFields( ( currentFields ) => ( {
				...currentFields,
				[ field ]: value,
			} ) );
			if ( currentNotice ) {
				clearNotice();
			}
		},
		[ clearNotice, currentNotice ]
	);

	/**
	 * Start a fresh manual entry from known fields, such as a pasted link
	 * Borges could not read (#293). Unlike a field change, it leaves the
	 * current notice alone, since that notice explains the prefill.
	 *
	 * An unfinished draft is never replaced: the call does nothing and
	 * returns false, so the caller can leave the link where it was.
	 *
	 * @param {Object} fields Manual entry fields to set over empty ones.
	 * @return {boolean} True when the fields were set.
	 */
	const prefillManualFields = useCallback( ( fields ) => {
		if ( hasManualEntryDraft( manualFieldsRef.current ) ) {
			return false;
		}

		const nextFields = {
			...createEmptyManualEntryFields(),
			...fields,
		};

		manualFieldsRef.current = nextFields;
		setManualFields( nextFields );
		return true;
	}, [] );

	const handleManualClear = useCallback( () => {
		setManualFields( createEmptyManualEntryFields() );
		clearNotice();

		if ( pasteZoneRef.current?.focus ) {
			pasteZoneRef.current.focus();
		}
	}, [ clearNotice, pasteZoneRef ] );

	const handleManualAdd = useCallback( async () => {
		const validationMessage = validateManualEntry( manualFields );

		if ( validationMessage ) {
			announce( 'warning', validationMessage );
			queueFocus( { type: 'notice' } );
			return;
		}

		if ( citationsRef.current.length >= MAX_CITATIONS_PER_BIBLIOGRAPHY ) {
			announce( 'warning', getBibliographyLimitReachedMessage() );
			queueFocus( { type: 'notice' } );
			return;
		}

		try {
			const csl = buildManualCsl( manualFields );

			if ( findDuplicateCitation( { csl }, citationsRef.current ) ) {
				announce(
					'warning',
					__(
						'No new citations added. Skipped 1 duplicate.',
						'borges-bibliography-builder'
					)
				);
				queueFocus( { type: 'notice' } );
				return;
			}

			const operationId = beginAsyncOperation();

			let formatterFallback = false;
			const entry = await createManualCitationFromCsl(
				csl,
				citationStyle,
				{
					deferFormatting: true,
				}
			);
			const { formatBibliographyEntries } =
				await import( '../lib/formatting/csl' );
			const mergedEntries = [ ...citationsRef.current, entry ];
			const formattedTexts = await formatBibliographyEntries(
				mergedEntries.map( ( citation ) => citation.csl ),
				citationStyle,
				{
					onFallback: () => {
						formatterFallback = true;
					},
				}
			);
			if ( ! isCurrentAsyncOperation( operationId ) ) {
				return;
			}

			// Pre-compute async BibTeX/BibLaTeX strings only when the
			// Cite/Export feature is enabled (RIS/CSL-JSON build in save()).
			let exportStrings = null;
			if ( outputCiteExport ) {
				exportStrings = await computeExportStrings(
					mergedEntries.map( ( citation ) => citation.csl ),
					citationStyle
				);
				if ( ! isCurrentAsyncOperation( operationId ) ) {
					return;
				}
			}

			const updated = sortCitations(
				mergedEntries.map( ( citation, index ) => ( {
					...citation,
					id: citation.id || createCitationId(),
					formattedText: formattedTexts[ index ] || '',
					...( exportStrings
						? {
								exportBibtex:
									exportStrings[ index ]?.exportBibtex ?? '',
								exportBiblatex:
									exportStrings[ index ]?.exportBiblatex ??
									'',
							}
						: {} ),
				} ) ),
				citationStyle
			);

			citationsRef.current = updated;
			setAttributes( { citations: updated } );
			setManualFields(
				createEmptyManualEntryFields( manualFields.type )
			);
			announce(
				formatterFallback ? 'warning' : 'success',
				formatterFallback
					? sprintf(
							/* translators: %s: formatter fallback message. */
							__(
								'Added 1 citation. %s',
								'borges-bibliography-builder'
							),
							FORMATTER_FALLBACK_MESSAGE
						)
					: __( 'Added 1 citation.', 'borges-bibliography-builder' ),
				formatterFallback ? {} : { type: 'snackbar' }
			);
			queueFocus(
				formatterFallback
					? { type: 'notice' }
					: { type: 'entry', id: entry.id }
			);
		} catch {
			announce(
				'error',
				__(
					'Something went wrong while adding the citation. Please try again.',
					'borges-bibliography-builder'
				)
			);
			queueFocus( { type: 'notice' } );
		}
	}, [
		announce,
		beginAsyncOperation,
		citationStyle,
		citationsRef,
		isCurrentAsyncOperation,
		manualFields,
		outputCiteExport,
		queueFocus,
		setAttributes,
	] );

	return {
		handleManualAdd,
		handleManualClear,
		handleManualFieldChange,
		manualFieldDefinitions,
		manualFields,
		manualTypeOptions,
		prefillManualFields,
	};
}
