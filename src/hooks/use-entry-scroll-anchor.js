import { useCallback, useLayoutEffect, useRef } from '@wordpress/element';

// How long after a click or key press the entry is held in place. Long enough
// for the layout changes an action causes (selecting the block shows the
// paste box, a notice or an edit form opens), short enough not to fight a
// scroll.
const ANCHOR_MS = 1000;

const ENTRY_SELECTOR = '.bibliography-builder-entry';

// Input that means the person is scrolling, so the hold ends.
const SCROLL_INPUT_EVENTS = [ 'wheel', 'touchmove' ];
const SCROLL_KEYS = [ 'PageUp', 'PageDown', 'Home', 'End' ];

/**
 * The element that scrolls an entry: the nearest scrollable ancestor, else
 * the document (the editor canvas iframe's).
 *
 * @param {Element} node Entry element.
 * @return {Element} Scrolling element.
 */
export function getScrollParent( node ) {
	const doc = node.ownerDocument;
	const view = doc.defaultView;

	for (
		let element = node.parentElement;
		element && element !== doc.body;
		element = element.parentElement
	) {
		const { overflowY } = view.getComputedStyle( element );

		if (
			/auto|scroll|overlay/u.test( overflowY ) &&
			element.scrollHeight > element.clientHeight
		) {
			return element;
		}
	}

	return doc.scrollingElement || doc.documentElement;
}

/**
 * Scroll so the anchored entry is back where it was, or, when it was
 * deleted, so the entry that took its place is.
 *
 * @param {Object} anchor Anchor from useEntryScrollAnchor().
 */
function restoreAnchor( anchor ) {
	const target = anchor.node.isConnected ? anchor : anchor.fallback;

	if ( ! target?.node?.isConnected ) {
		return;
	}

	const delta = target.node.getBoundingClientRect().top - target.top;

	if ( Math.abs( delta ) >= 1 ) {
		getScrollParent( target.node ).scrollTop += delta;
	}
}

/**
 * Keep the entry a person clicked, or pressed Enter or Space in, where it was
 * on screen while the block changes around it.
 *
 * Selecting the block shows the paste box above the list, and starting an
 * edit shows a notice there, so without this the entry slid down, often out
 * of view, and the editor seemed to jump to the top of the block. Some of
 * those changes come from the block editor's own rendering, not this block's,
 * so the position is checked on every animation frame for a moment, as well
 * as after each of this block's renders. A deleted entry hands its place to
 * the entry after it (or keeps the one before it in place, when it was the
 * last). Scrolling with the wheel, touch, or a scroll key ends the hold.
 *
 * @return {(event: Event) => void} Capture-phase handler for pointerdown and
 *                                  keydown.
 */
export function useEntryScrollAnchor() {
	const anchorRef = useRef( null );

	const releaseAnchor = useCallback( () => {
		const anchor = anchorRef.current;

		if ( ! anchor ) {
			return;
		}

		anchor.view.cancelAnimationFrame( anchor.frame );
		SCROLL_INPUT_EVENTS.forEach( ( type ) =>
			anchor.doc.removeEventListener( type, anchor.onScrollInput, true )
		);
		anchor.doc.removeEventListener( 'keydown', anchor.onKey, true );
		anchorRef.current = null;
	}, [] );

	const captureAnchor = useCallback(
		( event ) => {
			if (
				event.type === 'keydown' &&
				event.key !== 'Enter' &&
				event.key !== ' '
			) {
				return;
			}

			releaseAnchor();

			const entry = event.target?.closest?.( ENTRY_SELECTOR );

			if ( ! entry ) {
				return;
			}

			const doc = entry.ownerDocument;
			const view = doc.defaultView;
			const top = entry.getBoundingClientRect().top;
			const next = entry.nextElementSibling;
			const previous = entry.previousElementSibling;
			let fallback = null;

			if ( next ) {
				fallback = { node: next, top };
			} else if ( previous ) {
				fallback = {
					node: previous,
					top: previous.getBoundingClientRect().top,
				};
			}

			const anchor = {
				node: entry,
				top,
				fallback,
				doc,
				view,
				until: Date.now() + ANCHOR_MS,
				frame: 0,
				onScrollInput: releaseAnchor,
				onKey: ( keyEvent ) => {
					if ( SCROLL_KEYS.includes( keyEvent.key ) ) {
						releaseAnchor();
					}
				},
			};

			const hold = () => {
				if ( anchorRef.current !== anchor ) {
					return;
				}

				if ( Date.now() > anchor.until ) {
					releaseAnchor();
					return;
				}

				restoreAnchor( anchor );
				anchor.frame = view.requestAnimationFrame( hold );
			};

			anchorRef.current = anchor;
			SCROLL_INPUT_EVENTS.forEach( ( type ) =>
				doc.addEventListener( type, anchor.onScrollInput, true )
			);
			doc.addEventListener( 'keydown', anchor.onKey, true );
			anchor.frame = view.requestAnimationFrame( hold );
		},
		[ releaseAnchor ]
	);

	// Correct this block's own re-renders before they paint.
	useLayoutEffect( () => {
		const anchor = anchorRef.current;

		if ( ! anchor ) {
			return;
		}

		if ( Date.now() > anchor.until ) {
			releaseAnchor();
			return;
		}

		restoreAnchor( anchor );
	} );

	useLayoutEffect( () => releaseAnchor, [ releaseAnchor ] );

	return captureAnchor;
}
