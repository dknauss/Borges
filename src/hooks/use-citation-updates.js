import { useCallback } from '@wordpress/element';
import { useRegistry } from '@wordpress/data';
import { store as blockEditorStore } from '@wordpress/block-editor';
import { store as noticesStore } from '@wordpress/notices';
import { __, _n, sprintf } from '@wordpress/i18n';

import { emptyCounts, planCitationUpdates } from '../lib/citation-update';
import {
	fetchFullNotes,
	parseFootnotes,
	planNoteCitationUpdates,
} from '../lib/note-citations';

/**
 * The post being edited and its footnotes, read from the edited record.
 *
 * @param {Object} registry Data registry.
 * @return {{postType: string, postId: number, meta: Object,
 *     footnotes: Array|null}} The post and its notes (null when the post
 *     type has no footnotes).
 */
export function readPostFootnotes( registry ) {
	const editor = registry.select( 'core/editor' );
	const none = { postType: '', postId: 0, meta: {}, footnotes: null };

	if (
		! editor ||
		typeof editor.getCurrentPostType !== 'function' ||
		typeof editor.getCurrentPostId !== 'function'
	) {
		return none;
	}

	const postType = editor.getCurrentPostType();
	const postId = editor.getCurrentPostId();
	const core = registry.select( 'core' );
	const meta =
		( typeof core?.getEditedEntityRecord === 'function' &&
			core.getEditedEntityRecord( 'postType', postType, postId )
				?.meta ) ||
		{};

	return { postType, postId, meta, footnotes: parseFootnotes( meta ) };
}

/**
 * Add one set of counts to another.
 *
 * @param {import('../lib/citation-update').CitationUpdateCounts} a First.
 * @param {import('../lib/citation-update').CitationUpdateCounts} b Second.
 * @return {import('../lib/citation-update').CitationUpdateCounts} The sums.
 */
function sumCounts( a, b ) {
	return Object.fromEntries(
		Object.keys( a ).map( ( key ) => [ key, a[ key ] + b[ key ] ] )
	);
}

/**
 * Plan the updates to one bibliography's citations, in the text and in
 * footnotes.
 *
 * @param {Array}   blocks          Block tree.
 * @param {Array}   footnotes       Footnotes from the meta, or null.
 * @param {string}  clientId        The bibliography block.
 * @param {boolean} includeReworded Replace reworded citations too.
 * @return {Object} `updates` (block attributes), `footnotes` (the new notes,
 *     or null), `counts` (both together), `noteCounts` (notes alone), and
 *     `missing` (full notes to fetch before the note plan is complete).
 */
export function planAllCitationUpdates(
	blocks,
	footnotes,
	clientId,
	includeReworded = false
) {
	const text = planCitationUpdates( blocks, clientId, { includeReworded } );
	const notes = Array.isArray( footnotes )
		? planNoteCitationUpdates( {
				blocks,
				footnotes,
				clientId,
				includeReworded,
			} )
		: { footnotes: null, counts: emptyCounts(), missing: [] };

	return {
		updates: text.updates,
		footnotes: notes.footnotes,
		counts: sumCounts( text.counts, notes.counts ),
		noteCounts: notes.counts,
		missing: notes.missing,
	};
}

/**
 * The notice that reports an update.
 *
 * @param {import('../lib/citation-update').CitationUpdateCounts} counts          Counts.
 * @param {boolean}                                               includeReworded Whether reworded citations were replaced.
 * @return {string} Message.
 */
export function getCitationUpdateMessage( counts, includeReworded ) {
	const parts = [
		counts.updated
			? sprintf(
					/* translators: %d: number of citations updated. */
					_n(
						'Updated %d citation.',
						'Updated %d citations.',
						counts.updated,
						'borges-bibliography-builder'
					),
					counts.updated
				)
			: __(
					'No citations needed updating.',
					'borges-bibliography-builder'
				),
	];

	if ( counts.reworded && ! includeReworded ) {
		parts.push(
			sprintf(
				/* translators: %d: number of hand-edited citations left alone. */
				_n(
					'Left %d hand-edited citation as it is.',
					'Left %d hand-edited citations as they are.',
					counts.reworded,
					'borges-bibliography-builder'
				),
				counts.reworded
			)
		);
	}

	if ( counts.missing ) {
		parts.push(
			sprintf(
				/* translators: %d: number of citations whose entry is gone. */
				_n(
					'%d citation points at an entry no longer in the bibliography.',
					'%d citations point at entries no longer in the bibliography.',
					counts.missing,
					'borges-bibliography-builder'
				),
				counts.missing
			)
		);
	}

	return parts.join( ' ' );
}

/**
 * Update the post's citations of one bibliography to its current style and
 * numbering (src/lib/citation-update.js).
 *
 * The block changes go in as one `updateBlockAttributes()` call, and
 * citations in footnotes as one edit of the post's `footnotes` meta, in one
 * batch. The result is reported in an editor snackbar.
 *
 * Citations in notes may need full notes from the server first
 * (src/lib/note-citations.js): `prepareNotes()` fetches them, and
 * `updateCitations()` does so itself, returning a promise when it has to.
 *
 * @param {string} clientId The bibliography block's client ID.
 * @return {{
 *     getPlan: (includeReworded?: boolean) => ReturnType<typeof planAllCitationUpdates>,
 *     prepareNotes: () => Promise<void>,
 *     updateCitations: (includeReworded?: boolean) => Object|Promise<Object>,
 * }} Plan reader, note fetcher, and updater.
 */
export function useCitationUpdates( clientId ) {
	const registry = useRegistry();

	const getPlan = useCallback(
		( includeReworded = false ) =>
			planAllCitationUpdates(
				registry.select( blockEditorStore ).getBlocks(),
				readPostFootnotes( registry ).footnotes,
				clientId,
				includeReworded
			),
		[ clientId, registry ]
	);

	const prepareNotes = useCallback( async () => {
		const { missing } = getPlan();

		if ( missing.length ) {
			await fetchFullNotes( missing );
		}
	}, [ getPlan ] );

	const applyUpdates = useCallback(
		( includeReworded, notesFailed = false ) => {
			const { updates, footnotes, counts } = getPlan( includeReworded );
			const apply = () => {
				if ( footnotes ) {
					const post = readPostFootnotes( registry );

					registry
						.dispatch( 'core' )
						.editEntityRecord(
							'postType',
							post.postType,
							post.postId,
							{
								meta: {
									...post.meta,
									footnotes: JSON.stringify( footnotes ),
								},
							}
						);
				}

				if ( updates.length ) {
					registry.dispatch( blockEditorStore ).updateBlockAttributes(
						updates.map( ( update ) => update.clientId ),
						Object.fromEntries(
							updates.map( ( update ) => [
								update.clientId,
								update.attributes,
							] )
						),
						true
					);
				}
			};

			if ( typeof registry.batch === 'function' ) {
				registry.batch( apply );
			} else {
				apply();
			}

			// The style-change snackbar (edit.js) says citations still use the
			// old style; once they are updated it is out of date, so drop it.
			registry
				.dispatch( noticesStore )
				.removeNotice( `borges-citation-style-${ clientId }` );

			const message = getCitationUpdateMessage( counts, includeReworded );

			registry
				.dispatch( noticesStore )
				.createNotice(
					counts.missing || notesFailed ? 'warning' : 'success',
					notesFailed
						? `${ message } ${ __(
								'Full citations for footnotes could not be loaded, so those were left as they are.',
								'borges-bibliography-builder'
							) }`
						: message,
					{
						id: `borges-citation-update-${ clientId }`,
						type: 'snackbar',
					}
				);

			return counts;
		},
		[ clientId, getPlan, registry ]
	);

	const updateCitations = useCallback(
		( includeReworded = false ) => {
			if ( ! getPlan( includeReworded ).missing.length ) {
				return applyUpdates( includeReworded );
			}

			return prepareNotes().then(
				() => applyUpdates( includeReworded ),
				() => applyUpdates( includeReworded, true )
			);
		},
		[ applyUpdates, getPlan, prepareNotes ]
	);

	return { getPlan, prepareNotes, updateCitations };
}
