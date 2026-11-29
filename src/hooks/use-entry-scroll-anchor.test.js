import { renderHook } from '@testing-library/react';
import {
	getScrollParent,
	useEntryScrollAnchor,
} from './use-entry-scroll-anchor';

jest.mock( '@wordpress/element', () => {
	const React = require( 'react' );
	return {
		useCallback: React.useCallback,
		useLayoutEffect: React.useLayoutEffect,
		useRef: React.useRef,
	};
} );

// Entries with a settable top, since jsdom does no layout.
function makeList( count ) {
	const list = document.createElement( 'ol' );
	const tops = new Map();

	for ( let index = 0; index < count; index++ ) {
		const entry = document.createElement( 'li' );
		entry.className = 'bibliography-builder-entry';
		const button = document.createElement( 'button' );
		entry.appendChild( button );
		list.appendChild( entry );
		tops.set( entry, 100 * index );
		// On-screen top: the layout position less the scroll offset.
		entry.getBoundingClientRect = () => ( {
			top: tops.get( entry ) - document.documentElement.scrollTop,
		} );
	}

	document.body.appendChild( list );

	return { list, entries: [ ...list.children ], tops };
}

describe( 'useEntryScrollAnchor', () => {
	afterEach( () => {
		document.body.innerHTML = '';
		document.documentElement.scrollTop = 0;
		jest.restoreAllMocks();
	} );

	it( 'scrolls by however far the clicked entry moved on the next render', () => {
		const { entries, tops } = makeList( 3 );
		const { result, rerender } = renderHook( () => useEntryScrollAnchor() );

		result.current( {
			type: 'pointerdown',
			target: entries[ 1 ].firstChild,
		} );
		// Selecting the block put the paste box above the list.
		entries.forEach( ( entry ) =>
			tops.set( entry, tops.get( entry ) + 250 )
		);
		rerender();

		expect( document.documentElement.scrollTop ).toBe( 250 );
	} );

	it( 'keeps the next entry in a deleted entry’s place', () => {
		const { entries, tops } = makeList( 3 );
		const { result, rerender } = renderHook( () => useEntryScrollAnchor() );

		result.current( { type: 'pointerdown', target: entries[ 1 ] } );
		entries[ 1 ].remove();
		// The next entry moved up into the gap, and a notice opened above.
		tops.set( entries[ 2 ], 100 + 40 );
		rerender();

		expect( document.documentElement.scrollTop ).toBe( 40 );
	} );

	it( 'anchors on Enter and Space, not on other keys', () => {
		const { entries, tops } = makeList( 2 );
		const { result, rerender } = renderHook( () => useEntryScrollAnchor() );

		result.current( {
			type: 'keydown',
			key: 'ArrowDown',
			target: entries[ 0 ],
		} );
		tops.set( entries[ 0 ], 60 );
		rerender();
		expect( document.documentElement.scrollTop ).toBe( 0 );

		result.current( {
			type: 'keydown',
			key: 'Enter',
			target: entries[ 0 ],
		} );
		tops.set( entries[ 0 ], 90 );
		rerender();
		expect( document.documentElement.scrollTop ).toBe( 30 );
	} );

	it( 'does nothing for a click outside an entry or after the hold ends', () => {
		const { entries, tops } = makeList( 2 );
		const { result, rerender } = renderHook( () => useEntryScrollAnchor() );

		result.current( { type: 'pointerdown', target: document.body } );
		tops.set( entries[ 0 ], 50 );
		rerender();
		expect( document.documentElement.scrollTop ).toBe( 0 );

		const now = Date.now();
		jest.spyOn( Date, 'now' ).mockReturnValue( now );
		result.current( { type: 'pointerdown', target: entries[ 0 ] } );
		Date.now.mockReturnValue( now + 5000 );
		tops.set( entries[ 0 ], 200 );
		rerender();
		expect( document.documentElement.scrollTop ).toBe( 0 );
	} );

	it( 'holds the entry through shifts that happen between this block’s renders', () => {
		jest.useFakeTimers();
		const { entries, tops } = makeList( 2 );
		const { result } = renderHook( () => useEntryScrollAnchor() );

		result.current( { type: 'pointerdown', target: entries[ 1 ] } );
		// The block editor showed the paste box without re-rendering the block.
		tops.set( entries[ 1 ], tops.get( entries[ 1 ] ) + 300 );
		jest.advanceTimersByTime( 50 );

		expect( document.documentElement.scrollTop ).toBe( 300 );
		jest.useRealTimers();
	} );

	it( 'lets go when the person scrolls', () => {
		jest.useFakeTimers();
		const { entries, tops } = makeList( 2 );
		const { result } = renderHook( () => useEntryScrollAnchor() );

		result.current( { type: 'pointerdown', target: entries[ 1 ] } );
		document.dispatchEvent( new Event( 'wheel' ) );
		tops.set( entries[ 1 ], tops.get( entries[ 1 ] ) + 300 );
		jest.advanceTimersByTime( 50 );

		expect( document.documentElement.scrollTop ).toBe( 0 );
		jest.useRealTimers();
	} );
} );

describe( 'getScrollParent', () => {
	it( 'finds the nearest scrolling ancestor, else the document', () => {
		const outer = document.createElement( 'div' );
		const entry = document.createElement( 'li' );
		outer.appendChild( entry );
		document.body.appendChild( outer );

		expect( getScrollParent( entry ) ).toBe( document.documentElement );

		outer.style.overflowY = 'auto';
		Object.defineProperty( outer, 'scrollHeight', { value: 500 } );
		Object.defineProperty( outer, 'clientHeight', { value: 100 } );

		expect( getScrollParent( entry ) ).toBe( outer );
	} );
} );
