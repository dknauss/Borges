import { useCallback, useMemo, useRef } from '@wordpress/element';
import { useDispatch, useSelect } from '@wordpress/data';
import { store as noticesStore } from '@wordpress/notices';

/**
 * Block-scoped notice context.
 *
 * Warnings, errors, and instructions use the Gutenberg core/notices store but
 * stay block-local via this context key: they are shown inside the block,
 * next to the add-citations form, and stay until they are dismissed or
 * replaced, because they need reading (mixed import results, validation) and
 * focus can move to them.
 *
 * Short confirmations (`type: 'snackbar'`: "Moved …", "Copied citation.",
 * "Fields saved.") go to the editor's own snackbar list instead (the default
 * `global` context), which WordPress renders fixed at the bottom of the
 * editor, outside the canvas. Until 1.22.0 they were shown inline above the
 * list and removed after five seconds, so a person working further down the
 * list never saw them, and when they went the list moved up by their height
 * and the scroll jumped. The editor's snackbar is always in view, takes no
 * room in the block, times itself out, and announces itself to screen
 * readers.
 */
export const NOTICE_CONTEXT = 'bibliography/editor';

/**
 * ID shared by every snackbar this block sends to the editor, so a new
 * confirmation replaces the last one instead of stacking under it.
 */
export const SNACKBAR_NOTICE_ID = 'bibliography-builder-snackbar';

function getNoticeId( notice ) {
	return notice?.id || notice?.ID || null;
}

function normalizeNotice( notice ) {
	if ( ! notice ) {
		return null;
	}

	return {
		id: getNoticeId( notice ),
		status: notice.status,
		message: notice.content || notice.message || '',
		type: notice.type || 'default',
	};
}

export function useBlockNotices() {
	const nextNoticeIdRef = useRef( 0 );
	const { createNotice, removeAllNotices, removeNotice } =
		useDispatch( noticesStore );
	const notices = useSelect(
		( select ) => select( noticesStore ).getNotices( NOTICE_CONTEXT ) || [],
		[]
	);
	const currentNotice = useMemo(
		() => normalizeNotice( notices.at( -1 ) ),
		[ notices ]
	);
	const noticeVersion = useMemo(
		() =>
			notices
				.map( ( notice ) => getNoticeId( notice ) )
				.filter( Boolean )
				.join( '|' ),
		[ notices ]
	);

	/**
	 * Show a notice for the action just taken, replacing the current one.
	 *
	 * @param {string}  status                    Notice status: success, info, warning, or error.
	 * @param {string}  message                   Notice text.
	 * @param {Object}  [options]                 Notice options.
	 * @param {string}  [options.id]              Notice ID (block-local notices only).
	 * @param {string}  [options.type]            `snackbar` sends a short confirmation to the
	 *                                            editor's snackbar list; anything else stays
	 *                                            in the block.
	 * @param {boolean} [options.isDismissible]   Whether a block-local notice can be closed.
	 * @param {boolean} [options.explicitDismiss] Whether a block-local notice stays until closed.
	 */
	const announce = useCallback(
		( status, message, options = {} ) => {
			nextNoticeIdRef.current += 1;

			removeAllNotices( 'default', NOTICE_CONTEXT );
			removeAllNotices( 'snackbar', NOTICE_CONTEXT );

			if ( options.type === 'snackbar' ) {
				createNotice( status, message, {
					id: SNACKBAR_NOTICE_ID,
					context: 'global',
					type: 'snackbar',
				} );
				return;
			}

			createNotice( status, message, {
				id:
					options.id ||
					`${ NOTICE_CONTEXT }-${ nextNoticeIdRef.current }`,
				context: NOTICE_CONTEXT,
				type: 'default',
				isDismissible: options.isDismissible ?? true,
				explicitDismiss: options.explicitDismiss,
			} );
		},
		[ createNotice, removeAllNotices ]
	);

	const clearNotice = useCallback( () => {
		if ( ! currentNotice?.id ) {
			return;
		}

		removeNotice( currentNotice.id, NOTICE_CONTEXT );
	}, [ currentNotice, removeNotice ] );

	return {
		announce,
		clearNotice,
		currentNotice,
		noticeContext: NOTICE_CONTEXT,
		noticeVersion,
	};
}
