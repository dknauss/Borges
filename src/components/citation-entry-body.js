import { Button } from '@wordpress/components';
import { __, sprintf } from '@wordpress/i18n';
import {
	CopyIcon,
	DeleteIcon,
	EditIcon,
	ResetIcon,
	StructuredEditIcon,
} from '../lib/wp-icons';
import { getDisplaySegments } from '../lib/formatting';
import {
	getAnnotationParagraphs,
	getAnnotationSegments,
} from '../lib/annotation';
import { StructuredCitationEditor } from './structured-citation-editor';
import { CitationReorderControls } from './citation-reorder-controls';

export function CitationEntryBody( {
	citation,
	citationWarnings,
	editText,
	editingId,
	getEntryLabel,
	getStructuredFieldId,
	handleDelete,
	handleEntryActivate,
	handleEditConfirm,
	handleEditKeyDown,
	handleEditStart,
	handleCopyCitation,
	handleResetAutoFormat,
	handleStructuredEditCancel,
	handleStructuredEditSave,
	handleStructuredEditStart,
	handleStructuredFieldChange,
	isNumericFamily = false,
	romanTitles = false,
	showAnnotations = false,
	onEditTextChange,
	onMoveDown,
	onMoveUp,
	canMoveDown = false,
	canMoveUp = false,
	structuredEditingId,
	structuredFields,
} ) {
	if ( structuredEditingId === citation.id ) {
		return (
			<StructuredCitationEditor
				citation={ citation }
				fields={ structuredFields }
				getStructuredFieldId={ getStructuredFieldId }
				onFieldChange={ handleStructuredFieldChange }
				onSave={ handleStructuredEditSave }
				onCancel={ handleStructuredEditCancel }
				label={ sprintf(
					/* translators: %s: citation label. */
					__( 'Edit fields: %s', 'borges-bibliography-builder' ),
					getEntryLabel( citation )
				) }
				description={ __(
					'Review the fields, then save to reformat the citation.',
					'borges-bibliography-builder'
				) }
			/>
		);
	}

	if ( editingId === citation.id ) {
		return (
			<>
				<label
					htmlFor={ `bibliography-builder-edit-${ citation.id }` }
					className="bibliography-builder-edit-label"
				>
					{ sprintf(
						/* translators: %s: citation label. */
						__( 'Editing: %s', 'borges-bibliography-builder' ),
						getEntryLabel( citation )
					) }
				</label>
				<input
					id={ `bibliography-builder-edit-${ citation.id }` }
					type="text"
					className="bibliography-builder-edit-input"
					value={ editText }
					onChange={ ( event ) =>
						onEditTextChange( event.target.value )
					}
					onKeyDown={ handleEditKeyDown }
					onBlur={ handleEditConfirm }
					aria-describedby={ `bibliography-builder-edit-${ citation.id }-help` }
					autoFocus // eslint-disable-line jsx-a11y/no-autofocus
				/>
				<p
					id={ `bibliography-builder-edit-${ citation.id }-help` }
					className="bibliography-builder-edit-help"
				>
					{ __(
						'Press Enter to save or Escape to cancel.',
						'borges-bibliography-builder'
					) }
				</p>
			</>
		);
	}

	return (
		<>
			<button
				type="button"
				className="bibliography-builder-entry-trigger"
				onClick={ handleEntryActivate }
				aria-label={ sprintf(
					/* translators: %s: citation label. */
					__( 'Edit fields: %s', 'borges-bibliography-builder' ),
					getEntryLabel( citation )
				) }
			>
				<span className="bibliography-builder-entry-main">
					<span className="bibliography-builder-entry-text">
						{ getDisplaySegments( citation, {
							inlineMarkup: true,
							quoteAwareItalics: true,
							urlAwareItalics: true,
							quoteFoldedItalics: true,
							shortContainerItalics: true,
							caseFoldedItalics: true,
							reviewedTitleItalics: true,
							romanTitles,
						} ).map( ( segment, index ) =>
							segment.italic ? (
								<i key={ `${ citation.id }-${ index }` }>
									{ segment.text }
								</i>
							) : (
								segment.text
							)
						) }
					</span>
					{ showAnnotations &&
						getAnnotationParagraphs( citation.csl ).map(
							( paragraph, index ) => (
								<span
									key={ `${ citation.id }-annotation-${ index }` }
									className="bibliography-builder-annotation"
								>
									{ getAnnotationSegments( paragraph ).map(
										( segment, segmentIndex ) =>
											segment.italic ? (
												<i key={ segmentIndex }>
													{ segment.text }
												</i>
											) : (
												segment.text
											)
									) }
								</span>
							)
						) }
					{ citationWarnings.map( ( warningMessage ) => (
						<span
							key={ `${ citation.id }-${ warningMessage }` }
							className="bibliography-builder-entry-warning"
						>
							{ warningMessage }
						</span>
					) ) }
				</span>
			</button>
			<span className="bibliography-builder-actions">
				{ isNumericFamily && (
					<CitationReorderControls
						label={ getEntryLabel( citation ) }
						canMoveUp={ canMoveUp }
						canMoveDown={ canMoveDown }
						onMoveUp={ onMoveUp }
						onMoveDown={ onMoveDown }
					/>
				) }
				<Button
					label={ sprintf(
						/* translators: %s: citation label. */
						__(
							'Edit fields for %s',
							'borges-bibliography-builder'
						),
						getEntryLabel( citation )
					) }
					showTooltip
					className="bibliography-builder-action-button"
					onClick={ ( event ) => {
						event.stopPropagation();
						handleStructuredEditStart( citation.id );
					} }
				>
					<StructuredEditIcon className="bibliography-builder-action-icon" />
				</Button>
				<Button
					label={ sprintf(
						/* translators: %s: citation label. */
						__(
							'Copy citation: %s',
							'borges-bibliography-builder'
						),
						getEntryLabel( citation )
					) }
					showTooltip
					className="bibliography-builder-action-button"
					onClick={ ( event ) => {
						event.stopPropagation();
						handleCopyCitation( citation );
					} }
				>
					<CopyIcon className="bibliography-builder-action-icon" />
				</Button>
				<Button
					label={ sprintf(
						/* translators: %s: citation label. */
						__(
							'Edit citation: %s',
							'borges-bibliography-builder'
						),
						getEntryLabel( citation )
					) }
					showTooltip
					className="bibliography-builder-action-button"
					onClick={ ( event ) => {
						event.stopPropagation();
						handleEditStart( citation.id );
					} }
				>
					<EditIcon className="bibliography-builder-action-icon" />
				</Button>
				{ citation.displayOverride && (
					<Button
						label={ __(
							'Reset edits',
							'borges-bibliography-builder'
						) }
						showTooltip
						className="bibliography-builder-action-button"
						onClick={ ( event ) => {
							event.stopPropagation();
							handleResetAutoFormat( citation.id );
						} }
					>
						<ResetIcon className="bibliography-builder-action-icon" />
					</Button>
				) }
				<Button
					label={ sprintf(
						/* translators: %s: citation label. */
						__(
							'Delete citation: %s',
							'borges-bibliography-builder'
						),
						getEntryLabel( citation )
					) }
					showTooltip
					className="bibliography-builder-action-button bibliography-builder-action-button-delete"
					onClick={ ( event ) => {
						event.stopPropagation();
						handleDelete( citation.id );
					} }
				>
					<DeleteIcon className="bibliography-builder-action-icon" />
				</Button>
			</span>
		</>
	);
}
