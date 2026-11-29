import { Button } from '@wordpress/components';
import { CancelIcon, ConfirmIcon } from '../lib/wp-icons';
import { useEffect, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { ANNOTATION_FIELD_DEFINITION } from '../lib/annotation';

export const STRUCTURED_FIELD_DEFINITIONS = [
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
		// CSL `container-title-short`: printed by IEEE and Vancouver.
		key: 'containerTitleShort',
		label: __( 'Journal abbreviation', 'borges-bibliography-builder' ),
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
		// CSL `number`: a journal's article number, used in place of pages.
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
		// CSL `custom`: APA, Harvard, Vancouver, and IEEE print titles in
		// sentence case unless the entry keeps them as entered.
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
];

// Field-by-field citation form, for editing an entry or for Manual Entry.
//
// Besides the fields and their handlers, it takes an optional `label`, the
// form's accessible name as a group, and an optional `description`, a short
// visible instruction shown above the fields and read as the group's
// description. The description takes the place of a notice above the list,
// which moved the list when it came and went.
export function StructuredCitationEditor( {
	citation = { id: 'manual-entry' },
	description,
	label: groupLabel,
	fields,
	fieldDefinitions = STRUCTURED_FIELD_DEFINITIONS,
	getStructuredFieldId,
	firstFieldRef,
	onCancelLabel,
	onFieldChange,
	onSave,
	onCancel,
	showTypeSelector = false,
	submitLabel,
	typeOptions = [],
	onTypeChange,
} ) {
	const firstInteractiveFieldRef = useRef( null );
	const descriptionId = getStructuredFieldId( citation.id, 'description' );
	// Type-specific fields follow the type being entered, else the citation's.
	const entryType = showTypeSelector ? fields.type : citation.csl?.type;

	useEffect( () => {
		firstInteractiveFieldRef.current?.focus();
	}, [] );

	const setFirstFieldNode = ( node ) => {
		firstInteractiveFieldRef.current = node;

		if ( ! firstFieldRef ) {
			return;
		}

		if ( typeof firstFieldRef === 'function' ) {
			firstFieldRef( node );
			return;
		}

		firstFieldRef.current = node;
	};

	const handleKeyDown = ( event ) => {
		if ( event.key === 'Escape' ) {
			event.preventDefault();
			event.stopPropagation();
			onCancel();
		}
	};

	return (
		<div
			className="bibliography-builder-structured-edit"
			onKeyDownCapture={ handleKeyDown }
			role={ groupLabel ? 'group' : undefined }
			aria-label={ groupLabel || undefined }
			aria-describedby={ description ? descriptionId : undefined }
		>
			{ description && (
				<p
					id={ descriptionId }
					className="bibliography-builder-structured-edit-description"
				>
					{ description }
				</p>
			) }
			{ showTypeSelector && (
				<div className="bibliography-builder-structured-field">
					<label
						htmlFor={ getStructuredFieldId( citation.id, 'type' ) }
					>
						{ __(
							'Publication Type',
							'borges-bibliography-builder'
						) }
					</label>
					<select
						id={ getStructuredFieldId( citation.id, 'type' ) }
						ref={ setFirstFieldNode }
						value={ fields.type || '' }
						onChange={ ( event ) =>
							onTypeChange( event.target.value )
						}
						onKeyDown={ handleKeyDown }
					>
						<option value="">
							{ __(
								'Select a publication type',
								'borges-bibliography-builder'
							) }
						</option>
						{ typeOptions.map( ( option ) => (
							<option key={ option.value } value={ option.value }>
								{ option.label }
							</option>
						) ) }
					</select>
				</div>
			) }
			{ fieldDefinitions
				.filter(
					( { types } ) => ! types || types.includes( entryType )
				)
				.map( ( { key, label, help, control }, index ) => {
					if ( control === 'textarea' ) {
						return (
							<div
								key={ key }
								className="bibliography-builder-structured-field bibliography-builder-structured-textarea"
							>
								<label
									htmlFor={ getStructuredFieldId(
										citation.id,
										key
									) }
								>
									{ label }
								</label>
								<textarea
									id={ getStructuredFieldId(
										citation.id,
										key
									) }
									rows={ 4 }
									value={ fields[ key ] || '' }
									aria-describedby={
										help
											? getStructuredFieldId(
													citation.id,
													`${ key }-help`
												)
											: undefined
									}
									onChange={ ( event ) =>
										onFieldChange( key, event.target.value )
									}
									onKeyDown={ handleKeyDown }
								/>
								{ help && (
									<p
										id={ getStructuredFieldId(
											citation.id,
											`${ key }-help`
										) }
										className="bibliography-builder-structured-help"
									>
										{ help }
									</p>
								) }
							</div>
						);
					}

					return control === 'checkbox' ? (
						<div
							key={ key }
							className="bibliography-builder-structured-field bibliography-builder-structured-checkbox"
						>
							<input
								id={ getStructuredFieldId( citation.id, key ) }
								type="checkbox"
								checked={ Boolean( fields[ key ] ) }
								aria-describedby={
									help
										? getStructuredFieldId(
												citation.id,
												`${ key }-help`
											)
										: undefined
								}
								onChange={ ( event ) =>
									onFieldChange( key, event.target.checked )
								}
								onKeyDown={ handleKeyDown }
							/>
							<label
								htmlFor={ getStructuredFieldId(
									citation.id,
									key
								) }
							>
								{ label }
							</label>
							{ help && (
								<p
									id={ getStructuredFieldId(
										citation.id,
										`${ key }-help`
									) }
									className="bibliography-builder-structured-help"
								>
									{ help }
								</p>
							) }
						</div>
					) : (
						<div
							key={ key }
							className="bibliography-builder-structured-field"
						>
							<label
								htmlFor={ getStructuredFieldId(
									citation.id,
									key
								) }
							>
								{ label }
							</label>
							<input
								id={ getStructuredFieldId( citation.id, key ) }
								ref={
									! showTypeSelector && index === 0
										? setFirstFieldNode
										: undefined
								}
								type="text"
								value={ fields[ key ] || '' }
								onChange={ ( event ) =>
									onFieldChange( key, event.target.value )
								}
								onKeyDown={ handleKeyDown }
							/>
						</div>
					);
				} ) }
			<div className="bibliography-builder-structured-actions">
				<Button
					variant="primary"
					className="bibliography-builder-form-button"
					onClick={ onSave }
				>
					<ConfirmIcon className="bibliography-builder-action-icon" />
					{ submitLabel ||
						__( 'Save', 'borges-bibliography-builder' ) }
				</Button>
				<Button
					variant="secondary"
					className="bibliography-builder-form-button"
					onClick={ onCancel }
				>
					<CancelIcon className="bibliography-builder-action-icon" />
					{ onCancelLabel ||
						__( 'Cancel', 'borges-bibliography-builder' ) }
				</Button>
			</div>
		</div>
	);
}
