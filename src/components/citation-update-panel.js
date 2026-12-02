import { __, _n, sprintf } from '@wordpress/i18n';
import { useEffect, useMemo, useState } from '@wordpress/element';
import { useSelect } from '@wordpress/data';
import { store as blockEditorStore } from '@wordpress/block-editor';
import { Button, CheckboxControl, PanelBody } from '@wordpress/components';

import {
	planAllCitationUpdates,
	readPostFootnotes,
} from '../hooks/use-citation-updates';
import { fetchFullNotes } from '../lib/note-citations';

/**
 * Sidebar panel: how many in-text citations in the post link to this
 * bibliography, and a button that updates them to its current style and
 * numbering.
 *
 * The wording is for authors, not developers: "in-text citations" are the
 * links the Cite tool (the paragraph toolbar's More menu) inserts, "out of
 * date" is the `stale` count, and "edited by hand" is the `reworded` count
 * (src/lib/citation-update.js). Citations in footnotes count too, and the
 * panel says how many of them there are; the full notes they are checked
 * against are fetched in the background (src/lib/note-citations.js).
 *
 * It lives in its own component so only the panel, not the whole block,
 * re-renders as the post is edited.
 *
 * @param {Object}                     props
 * @param {string}                     props.clientId Bibliography block.
 * @param {(include: boolean) => void} props.onUpdate Runs the update.
 * @return {Element} Panel.
 */
export function CitationUpdatePanel( { clientId, onUpdate } ) {
	const [ includeReworded, setIncludeReworded ] = useState( false );
	// Bumped when full notes arrive, so the plan is worked out again.
	const [ notesVersion, setNotesVersion ] = useState( 0 );
	const { blocks, footnotes } = useSelect(
		( select ) => ( {
			blocks: select( blockEditorStore ).getBlocks(),
			footnotes: readPostFootnotes( { select } ).footnotes,
		} ),
		[]
	);
	const { counts, noteCounts, missing } = useMemo(
		() => planAllCitationUpdates( blocks, footnotes, clientId ),
		// notesVersion: the full-note cache is outside React.
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[ blocks, footnotes, clientId, notesVersion ]
	);
	const missingKey = missing.length ? JSON.stringify( missing ) : '';

	useEffect( () => {
		if ( ! missingKey ) {
			return undefined;
		}

		let live = true;

		fetchFullNotes( JSON.parse( missingKey ) )
			.catch( () => {} )
			.finally( () => {
				if ( live ) {
					setNotesVersion( ( version ) => version + 1 );
				}
			} );

		return () => {
			live = false;
		};
	}, [ missingKey ] );
	const lines = [];

	if ( counts.total ) {
		lines.push(
			noteCounts.total
				? sprintf(
						/* translators: %d: number of citations, in the text and in footnotes. */
						_n(
							'%d citation in this post links to this bibliography.',
							'%d citations in this post link to this bibliography.',
							counts.total,
							'borges-bibliography-builder'
						),
						counts.total
					)
				: sprintf(
						/* translators: %d: number of citations. */
						_n(
							'%d in-text citation in this post links to this bibliography.',
							'%d in-text citations in this post link to this bibliography.',
							counts.total,
							'borges-bibliography-builder'
						),
						counts.total
					)
		);

		if ( noteCounts.total ) {
			lines.push(
				sprintf(
					/* translators: %d: number of citations in footnotes. */
					_n(
						'%d is in a footnote.',
						'%d are in footnotes.',
						noteCounts.total,
						'borges-bibliography-builder'
					),
					noteCounts.total
				)
			);
		}

		lines.push(
			counts.stale
				? sprintf(
						/* translators: %d: number of citations. */
						_n(
							'%d is out of date with the current style or numbering.',
							'%d are out of date with the current style or numbering.',
							counts.stale,
							'borges-bibliography-builder'
						),
						counts.stale
					)
				: __( 'None need updating.', 'borges-bibliography-builder' )
		);

		if ( counts.reworded ) {
			lines.push(
				sprintf(
					/* translators: %d: number of citations. */
					_n(
						'%d was edited by hand.',
						'%d were edited by hand.',
						counts.reworded,
						'borges-bibliography-builder'
					),
					counts.reworded
				)
			);
		}
	} else {
		lines.push(
			__(
				"No in-text citations in this post link to this bibliography yet. To add one, select text in a paragraph, then choose Cite from the block toolbar's More menu.",
				'borges-bibliography-builder'
			)
		);
	}

	return (
		<PanelBody
			title={ __(
				'Citations in this post',
				'borges-bibliography-builder'
			) }
			className="bibliography-builder-citation-update-panel"
		>
			<p>{ lines.join( ' ' ) }</p>
			{ counts.total ? (
				<>
					<CheckboxControl
						__nextHasNoMarginBottom
						label={ __(
							'Also update citations I edited by hand',
							'borges-bibliography-builder'
						) }
						help={ __(
							'Your wording is replaced with the standard citation. Leave this unticked to keep it.',
							'borges-bibliography-builder'
						) }
						checked={ includeReworded }
						onChange={ setIncludeReworded }
					/>
					<Button
						__next40pxDefaultSize
						variant="secondary"
						onClick={ () => onUpdate( includeReworded ) }
					>
						{ __(
							'Update citations',
							'borges-bibliography-builder'
						) }
					</Button>
				</>
			) : null }
		</PanelBody>
	);
}
