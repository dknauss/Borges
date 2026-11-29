import { Notice } from '@wordpress/components';
import { __ } from '@wordpress/i18n';

/**
 * The block's own notice area, next to the add-citations form.
 *
 * Only warnings, errors, and instructions are shown here; they stay until
 * dismissed or replaced, so nothing in the block moves on a timer. Short
 * confirmations go to the editor's snackbar list instead (see
 * `useBlockNotices()`).
 *
 * @param {Object}      props               Component props.
 * @param {Object|null} props.currentNotice Notice from `useBlockNotices()`, or null.
 * @param {Object}      props.noticeRef     Ref for the region, so focus can move to it.
 * @param {Function}    props.onDismiss     Called when the notice is dismissed.
 * @return {Element} Notice region.
 */
export function EditorCanvasNotices( { currentNotice, noticeRef, onDismiss } ) {
	return (
		<div
			ref={ noticeRef }
			className={ `bibliography-builder-editor-notices${
				currentNotice ? ' has-notice' : ''
			}` }
			tabIndex={ currentNotice ? -1 : undefined }
			role={ currentNotice ? 'region' : undefined }
			aria-label={
				currentNotice
					? __( 'Notification', 'borges-bibliography-builder' )
					: undefined
			}
		>
			{ currentNotice ? (
				<Notice
					status={ currentNotice.status }
					onRemove={ onDismiss }
					className="bibliography-builder-inline-notice"
					isDismissible
					politeness="polite"
				>
					<p>{ currentNotice.message }</p>
				</Notice>
			) : null }
		</div>
	);
}
