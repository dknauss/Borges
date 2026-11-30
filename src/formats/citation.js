/**
 * "Cite": a rich-text format that links text to a bibliography entry.
 *
 * Works in any rich text (paragraphs, headings, list items, quotes), so a
 * theme's margin-note paragraph style can hold one too. The saved markup is a
 * plain fragment link, which needs no script on the page:
 *
 *     <a class="bibliography-builder-citation h-cite"
 *        href="#ref-{id}" data-bibliography-ref="{id}"
 *        data-locator="{locator}">…</a>
 *
 * `#ref-{id}` is the `<li>` ID save() writes for the entry. `data-locator`
 * holds the page or other locator, when there is one, so the citation can be
 * rebuilt after a style change (src/lib/citation-update.js). The text is
 * ordinary post content; the short form inserted here is only a starting
 * point (src/lib/citation-short-form.js).
 *
 * For the notes styles, Cite can also put the citation in a core footnote,
 * and inside a note it inserts the note form: the full note for a work's
 * first citation, the short form after that (./note-insert.js).
 */

import { __, sprintf } from '@wordpress/i18n';
import { useMemo, useState } from '@wordpress/element';
import { useRegistry, useSelect } from '@wordpress/data';
import { store as noticesStore } from '@wordpress/notices';
import {
	RichTextToolbarButton,
	store as blockEditorStore,
} from '@wordpress/block-editor';
import {
	applyFormat,
	concat,
	create,
	insert,
	registerFormatType,
	removeFormat,
	useAnchor,
} from '@wordpress/rich-text';
import {
	Button,
	CheckboxControl,
	Popover,
	RadioControl,
	SearchControl,
	TextControl,
} from '@wordpress/components';

import {
	collectCitableBibliographies,
	filterCitableBibliographies,
	findCitableEntry,
	getEntryHref,
} from '../lib/citation-entries';
import {
	getShortFormSegments,
	getShortFormText,
	normalizeLocator,
} from '../lib/citation-short-form';
import {
	getNoteCitationSegments,
	isNoteStyle,
	parseFootnotes,
} from '../lib/note-citations';
import {
	citeInNewFootnote,
	countCitationsBefore,
	countMarkersBefore,
	getFootnoteContext,
	getSegmentsInNote,
	placeNoteCitation,
} from './note-insert';

export const CITATION_FORMAT_NAME = 'bibliography-builder/citation';
export const CITATION_CLASS_NAME = 'bibliography-builder-citation';

// The microformat class rides along as an extra class; the format is matched
// by CITATION_CLASS_NAME alone.
const MICROFORMAT_CLASS = 'h-cite';

// What useAnchor() needs to find an active citation's element.
const ANCHOR_SETTINGS = {
	tagName: 'a',
	className: CITATION_CLASS_NAME,
};

/**
 * The format object for one entry.
 *
 * @param {string} id        Citation ID.
 * @param {string} [locator] Locator; saved as `data-locator` when not empty.
 * @return {Object} Rich-text format.
 */
export function getCitationFormat( id, locator = '' ) {
	const cleanLocator = normalizeLocator( locator );

	return {
		type: CITATION_FORMAT_NAME,
		// In the order of the format's `attributes` setting, which is the
		// order saved markup is read back in.
		attributes: {
			href: getEntryHref( id ),
			ref: id,
			...( cleanLocator ? { locator: cleanLocator } : {} ),
		},
		// Written first, as it is when saved markup is read back, so the
		// attribute order does not change when a post is saved again.
		unregisteredAttributes: {
			class: MICROFORMAT_CLASS,
		},
	};
}

/**
 * The extent of the citation at or around the selection.
 *
 * A citation is a run of characters linked to the same entry, so italics
 * inside it do not split it, and two citations side by side stay apart: the
 * run grows only over characters that cite the same `ref` with the same
 * `locator`, so "[1][2]" and "[1, 12][1, 20]" are each two citations.
 *
 * @param {Object} value Rich-text value.
 * @param {string} [ref] The active citation's entry ID, when known. With a
 *                       caret between two citations, it picks the one the
 *                       toolbar shows as active.
 * @return {{start: number, end: number}|null} Range, or null when the
 *     selection is not in a citation.
 */
export function getCitationRange( value, ref ) {
	const { formats = [], start = 0, end = 0 } = value;
	const formatAt = ( index ) =>
		Array.isArray( formats[ index ] )
			? formats[ index ].find(
					( candidate ) => candidate.type === CITATION_FORMAT_NAME
				)
			: undefined;
	const refAt = ( index ) => {
		const format = formatAt( index );

		return format ? String( format.attributes?.ref ?? '' ) : null;
	};
	// What makes a citation itself: its entry and its locator.
	const keyAt = ( index ) => {
		const format = formatAt( index );

		return format
			? JSON.stringify( [
					String( format.attributes?.ref ?? '' ),
					String( format.attributes?.locator ?? '' ),
				] )
			: null;
	};
	const candidates =
		start === end ? [ start, start - 1 ] : [ start, end - 1 ];
	let anchor = -1;
	let anchorRef = null;

	for ( const index of candidates ) {
		const found = index >= 0 ? refAt( index ) : null;

		if ( found !== null && ( ref === undefined || found === ref ) ) {
			anchor = index;
			anchorRef = found;
			break;
		}
	}

	if ( anchorRef === null ) {
		return start === end ? null : { start, end };
	}

	const anchorKey = keyAt( anchor );
	const isSame = ( index ) => keyAt( index ) === anchorKey;
	let from = start === end ? anchor : start;
	let to = start === end ? anchor + 1 : end;

	while ( from > 0 && isSame( from - 1 ) ) {
		from -= 1;
	}

	while ( to < formats.length && isSame( to ) ) {
		to += 1;
	}

	return { start: from, end: to };
}

/**
 * The short form (or given segments) as a rich-text value, italics included,
 * linked to the entry.
 *
 * @param {Object} entry      Citable entry.
 * @param {string} locator    Locator.
 * @param {Array}  [segments] Text segments to use instead of the short form
 *                            (a note form).
 * @return {Object} Rich-text value.
 */
function buildCitationValue( entry, locator, segments = null ) {
	let value = create();

	for ( const segment of segments ||
		getShortFormSegments( entry.csl, entry.styleKey, {
			locator,
			number: entry.number,
		} ) ) {
		let part = create( { text: segment.text } );

		if ( segment.italic ) {
			part = applyFormat(
				part,
				{ type: 'core/italic' },
				0,
				segment.text.length
			);
		}

		value = concat( value, part );
	}

	return applyFormat(
		value,
		getCitationFormat( entry.id, locator ),
		0,
		value.text.length
	);
}

/**
 * Core's link format, which a citation replaces over the text it cites.
 */
const LINK_FORMAT_NAME = 'core/link';

/**
 * Apply a citation to a rich-text value.
 *
 * @param {Object}  value                 Rich-text value.
 * @param {Object}  entry                 Citable entry.
 * @param {Object}  options               Options.
 * @param {string}  [options.locator]     Locator. Saved as `data-locator`,
 *                                        also when the selected text is kept.
 * @param {boolean} [options.replaceText] Replace the text with the short form.
 * @param {Object}  [options.range]       Range to cite (an existing citation's
 *                                        extent); defaults to the selection.
 * @param {Array}   [options.segments]    Text to insert instead of the short
 *                                        form (a note form).
 * @return {Object} New value.
 */
export function applyCitation(
	value,
	entry,
	{ locator = '', replaceText = false, range = null, segments = null } = {}
) {
	const { start, end } = range || { start: value.start, end: value.end };
	const hasText = end > start;

	if ( hasText && ! replaceText ) {
		// A citation is a link, and links cannot nest: drop any ordinary
		// link over the cited text first, or the saved markup would hold an
		// `<a>` inside an `<a>`, which browsers split apart on reload.
		return applyFormat(
			removeFormat( value, LINK_FORMAT_NAME, start, end ),
			getCitationFormat( entry.id, locator ),
			start,
			end
		);
	}

	const next = insert(
		value,
		buildCitationValue( entry, locator, segments ),
		start,
		end
	);

	// Typing after the citation should not extend the link.
	next.start = next.end;
	next.activeFormats = [];

	return next;
}

/**
 * Remove the citation at the selection, keeping its text.
 *
 * @param {Object} value Rich-text value.
 * @param {string} [ref] The active citation's entry ID, when known.
 * @return {Object} New value.
 */
export function removeCitation( value, ref ) {
	const range = getCitationRange( value, ref );

	return range
		? removeFormat( value, CITATION_FORMAT_NAME, range.start, range.end )
		: value;
}

/**
 * One entry as a line in the picker.
 *
 * @param {Object} entry  Citable entry.
 * @param {string} family Style family.
 * @return {string} Label.
 */
function getEntryLabel( entry, family ) {
	const parts = [
		family === 'numeric' ? `[${ entry.number }]` : '',
		entry.author,
		entry.year,
	].filter( Boolean );
	const lead = parts.join( ' ' );
	const title =
		entry.title || __( 'Untitled', 'borges-bibliography-builder' );

	// "n.d." already ends with a period.
	return lead ? `${ lead.replace( /\.$/, '' ) }. ${ title }` : title;
}

// Where the last citation went, "footnote" or "text", for the rest of the
// session: a writer citing in notes keeps citing in notes.
let lastPlacement = 'footnote';

/**
 * @typedef {Object} NotePickerOptions
 * @property {boolean}                                             [canFootnote] Footnotes can be added at the caret.
 * @property {boolean}                                             [inNote]      The caret is inside a note.
 * @property {(entry: Object, locator: string, inNote: boolean) =>
 *     ({number: number, text: string|null}|null)} [describe] The note a
 *                                                                               citation would get: its number and text, or null text while the full
 *                                                                               note is not fetched yet.
 */

/**
 * The preview line for a citation in a note.
 *
 * @param {{number: number, text: string|null}|null} note   describe()'s
 *                                                          result.
 * @param {boolean}                                  inNote In a note.
 * @return {string} Preview.
 */
function getNotePreview( note, inNote ) {
	if ( ! note ) {
		return '';
	}

	if ( note.text ) {
		return inNote
			? sprintf(
					/* translators: %s: the citation that will be inserted in the footnote. */
					__( 'Inserts: %s', 'borges-bibliography-builder' ),
					note.text
				)
			: sprintf(
					/* translators: 1: footnote number, 2: the citation the new footnote will hold. */
					__(
						'Adds footnote %1$d: %2$s',
						'borges-bibliography-builder'
					),
					note.number,
					note.text
				);
	}

	return inNote
		? __(
				'Inserts the full citation, as this is the first note citing the work.',
				'borges-bibliography-builder'
			)
		: sprintf(
				/* translators: %d: footnote number. */
				__(
					'Adds footnote %d with the full citation, as this is the first note citing the work.',
					'borges-bibliography-builder'
				),
				note.number
			);
}

export function CitationPicker( {
	bibliographies,
	initialRef,
	initialLocator = '',
	hasText,
	isActive,
	onApply,
	onRemove,
	notes = {},
} ) {
	const [ query, setQuery ] = useState( '' );
	const [ selectedId, setSelectedId ] = useState( initialRef || '' );
	const [ locator, setLocator ] = useState( initialLocator );
	const [ replaceText, setReplaceText ] = useState( isActive );
	const [ placement, setPlacement ] = useState( lastPlacement );
	const [ isBusy, setIsBusy ] = useState( false );
	const shown = filterCitableBibliographies( bibliographies, query );
	const selected = findCitableEntry( bibliographies, selectedId );
	const isNoteEntry = Boolean( selected ) && isNoteStyle( selected.styleKey );
	// The footnote choice is for new citations in the text, in notes styles.
	const offerFootnote =
		isNoteEntry &&
		Boolean( notes.canFootnote ) &&
		! notes.inNote &&
		! isActive;
	const inFootnote = offerFootnote && placement === 'footnote';
	const inNoteForm = isNoteEntry && Boolean( notes.inNote );
	const willInsert = inFootnote || ! hasText || replaceText;
	let preview = '';

	if ( selected && willInsert ) {
		preview =
			( inFootnote || inNoteForm ) && notes.describe
				? getNotePreview(
						notes.describe( selected, locator, inNoteForm ),
						inNoteForm
					)
				: sprintf(
						/* translators: %s: the short citation that will be inserted. */
						__( 'Inserts: %s', 'borges-bibliography-builder' ),
						getShortFormText( selected.csl, selected.styleKey, {
							locator,
							number: selected.number,
						} )
					);
	}

	if ( ! bibliographies.length ) {
		return (
			<div className="bibliography-builder-citation-picker">
				<p>
					{ __(
						'Add a Bibliography block with at least one entry to this post, then cite its entries here.',
						'borges-bibliography-builder'
					) }
				</p>
			</div>
		);
	}

	return (
		<form
			className="bibliography-builder-citation-picker"
			onSubmit={ ( event ) => {
				event.preventDefault();

				if ( ! selected || isBusy ) {
					return;
				}

				if ( offerFootnote ) {
					lastPlacement = placement;
				}

				// The locator field shows only when the text is replaced;
				// otherwise keep the citation's saved locator, if any.
				const result = onApply( selected, {
					locator: willInsert ? locator : initialLocator,
					replaceText: inFootnote ? false : replaceText,
					placement: inFootnote ? 'footnote' : 'text',
				} );

				// A full note is fetched first; wait for it.
				if ( result && typeof result.then === 'function' ) {
					setIsBusy( true );
					result.finally( () => setIsBusy( false ) );
				}
			} }
		>
			<SearchControl
				__nextHasNoMarginBottom
				label={ __(
					'Search bibliography entries',
					'borges-bibliography-builder'
				) }
				placeholder={ __(
					'Search by author, year, or title',
					'borges-bibliography-builder'
				) }
				value={ query }
				onChange={ setQuery }
			/>
			<div
				className="bibliography-builder-citation-picker__results"
				role="group"
				aria-label={ __(
					'Bibliography entries',
					'borges-bibliography-builder'
				) }
			>
				{ shown.length === 0 ? (
					<p className="bibliography-builder-citation-picker__empty">
						{ __(
							'No entries match.',
							'borges-bibliography-builder'
						) }
					</p>
				) : null }
				{ shown.map( ( bibliography ) => (
					<div
						key={ bibliography.clientId }
						className="bibliography-builder-citation-picker__group"
					>
						{ bibliographies.length > 1 ? (
							<p className="bibliography-builder-citation-picker__group-label">
								{ bibliography.label }
							</p>
						) : null }
						<ul>
							{ bibliography.entries.map( ( entry ) => (
								<li key={ entry.id }>
									<Button
										__next40pxDefaultSize
										className="bibliography-builder-citation-picker__entry"
										isPressed={ entry.id === selectedId }
										onClick={ () =>
											setSelectedId( entry.id )
										}
									>
										{ getEntryLabel(
											entry,
											bibliography.family
										) }
									</Button>
								</li>
							) ) }
						</ul>
					</div>
				) ) }
			</div>
			{ offerFootnote ? (
				<RadioControl
					label={ __( 'Cite', 'borges-bibliography-builder' ) }
					selected={ placement }
					options={ [
						{
							label: __(
								'In a footnote',
								'borges-bibliography-builder'
							),
							value: 'footnote',
						},
						{
							label: __(
								'In the text',
								'borges-bibliography-builder'
							),
							value: 'text',
						},
					] }
					onChange={ setPlacement }
				/>
			) : null }
			{ willInsert ? (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __(
						'Page, chapter or section (optional)',
						'borges-bibliography-builder'
					) }
					help={ __(
						'Added to the end of the citation as typed, e.g. 22, chap. 3, § 4.',
						'borges-bibliography-builder'
					) }
					value={ locator }
					onChange={ setLocator }
				/>
			) : null }
			{ hasText && ! inFootnote ? (
				<CheckboxControl
					__nextHasNoMarginBottom
					label={ __(
						'Replace the text with a short citation',
						'borges-bibliography-builder'
					) }
					checked={ replaceText }
					onChange={ setReplaceText }
				/>
			) : null }
			<p
				className="bibliography-builder-citation-picker__preview"
				aria-live="polite"
			>
				{ preview || null }
			</p>
			<div className="bibliography-builder-citation-picker__actions">
				{ isActive ? (
					<Button
						__next40pxDefaultSize
						variant="tertiary"
						isDestructive
						onClick={ onRemove }
					>
						{ __(
							'Remove citation',
							'borges-bibliography-builder'
						) }
					</Button>
				) : null }
				<Button
					__next40pxDefaultSize
					variant="primary"
					type="submit"
					accessibleWhenDisabled
					disabled={ ! selected || isBusy }
					isBusy={ isBusy }
				>
					{ isActive
						? __( 'Update citation', 'borges-bibliography-builder' )
						: null }
					{ ! isActive && inFootnote
						? __( 'Add footnote', 'borges-bibliography-builder' )
						: null }
					{ ! isActive && ! inFootnote
						? __( 'Insert citation', 'borges-bibliography-builder' )
						: null }
				</Button>
			</div>
		</form>
	);
}

function CitationEdit( {
	isActive,
	activeAttributes,
	value,
	onChange,
	onFocus,
	contentRef,
} ) {
	const [ isOpen, setIsOpen ] = useState( false );
	const registry = useRegistry();
	const { blocks, footnoteContext, footnotes } = useSelect(
		( select ) => {
			if ( ! isOpen ) {
				return {};
			}

			const context = getFootnoteContext( select );

			return {
				blocks: select( blockEditorStore ).getBlocks(),
				footnoteContext: context,
				footnotes: context.postType
					? parseFootnotes(
							select( 'core' ).getEditedEntityRecord(
								'postType',
								context.postType,
								context.postId
							)?.meta
						)
					: null,
			};
		},
		[ isOpen ]
	);
	const bibliographies = useMemo(
		() => ( blocks ? collectCitableBibliographies( blocks ) : [] ),
		[ blocks ]
	);
	const anchor = useAnchor( {
		editableContentElement: contentRef.current,
		value,
		settings: ANCHOR_SETTINGS,
	} );
	const activeRef = isActive ? activeAttributes?.ref : undefined;
	const range = isActive
		? getCitationRange( value, activeRef )
		: { start: value.start, end: value.end };
	const hasText = Boolean( range ) && range.end > range.start;
	const close = () => {
		setIsOpen( false );
		onFocus();
	};
	const inNote = Boolean( footnoteContext?.noteId );
	const noteOptions = {
		canFootnote: Boolean( footnoteContext?.supported ),
		inNote,
		describe: ( entry, locator, citingInNote ) => {
			const cleanLocator = normalizeLocator( locator );
			const place = placeNoteCitation( {
				blocks: blocks || [],
				footnotes: footnotes || [],
				ref: entry.id,
				locator: cleanLocator,
				noteId: citingInNote ? footnoteContext.noteId : '',
				newNoteId: 'borges-new-note',
				clientId: registry
					.select( blockEditorStore )
					.getSelectedBlockClientId(),
				markersBefore: countMarkersBefore( value, value.end ),
				citationsBefore: countCitationsBefore(
					value,
					range ? range.start : value.start
				),
			} );
			const segments = place.position
				? getNoteCitationSegments( entry, cleanLocator, place.position )
				: null;

			return {
				number: place.noteIndex + 1,
				text: segments
					? segments.map( ( segment ) => segment.text ).join( '' )
					: null,
			};
		},
	};
	const warnShortForm = () =>
		registry
			.dispatch( noticesStore )
			.createNotice(
				'warning',
				__(
					'The full citation could not be loaded, so the short form was used. Run Update citations in the Bibliography block to fill it in later.',
					'borges-bibliography-builder'
				),
				{ type: 'snackbar', id: 'borges-note-citation' }
			);
	const reportError = () =>
		registry
			.dispatch( noticesStore )
			.createNotice(
				'error',
				__(
					'The footnote could not be added.',
					'borges-bibliography-builder'
				),
				{ type: 'snackbar', id: 'borges-note-citation' }
			);
	const applyChoice = ( entry, options ) => {
		const locator = normalizeLocator( options.locator );

		if ( options.placement === 'footnote' ) {
			return citeInNewFootnote( {
				registry,
				context: footnoteContext,
				value,
				onChange,
				entry,
				locator,
			} )
				.then( ( { fullNoteFailed } ) => {
					if ( fullNoteFailed ) {
						warnShortForm();
					}
				} )
				.catch( reportError )
				.finally( close );
		}

		const willInsert = ! hasText || options.replaceText;

		if ( inNote && willInsert && isNoteStyle( entry.styleKey ) ) {
			return getSegmentsInNote( {
				registry,
				context: footnoteContext,
				value,
				start: range ? range.start : value.start,
				entry,
				locator,
			} )
				.then( ( { segments, fullNoteFailed } ) => {
					if ( fullNoteFailed ) {
						warnShortForm();
					}

					onChange(
						applyCitation( value, entry, {
							...options,
							locator,
							range,
							segments,
						} )
					);
				} )
				.catch( reportError )
				.finally( close );
		}

		onChange(
			applyCitation( value, entry, {
				...options,
				range,
			} )
		);
		close();

		return undefined;
	};

	return (
		<>
			<RichTextToolbarButton
				icon="book-alt"
				title={ __( 'Cite', 'borges-bibliography-builder' ) }
				onClick={ () => setIsOpen( true ) }
				isActive={ isActive }
			/>
			{ isOpen ? (
				<Popover
					anchor={ anchor }
					placement="bottom"
					focusOnMount="firstElement"
					onClose={ close }
					className="bibliography-builder-citation-popover"
				>
					<CitationPicker
						bibliographies={ bibliographies }
						initialRef={ isActive ? activeAttributes.ref : '' }
						initialLocator={
							isActive ? activeAttributes.locator || '' : ''
						}
						hasText={ hasText }
						isActive={ isActive }
						notes={ noteOptions }
						onApply={ applyChoice }
						onRemove={ () => {
							onChange( removeCitation( value, activeRef ) );
							close();
						} }
					/>
				</Popover>
			) : null }
		</>
	);
}

const citationSettings = {
	title: __( 'Citation', 'borges-bibliography-builder' ),
	tagName: 'a',
	className: CITATION_CLASS_NAME,
	// `locator` is last, so a new data-locator follows the attributes that
	// were already there and older markup keeps its order when saved again.
	attributes: {
		href: 'href',
		ref: 'data-bibliography-ref',
		locator: 'data-locator',
	},
	interactive: true,
	edit: CitationEdit,
};

export function registerCitationFormat() {
	return registerFormatType( CITATION_FORMAT_NAME, citationSettings );
}
