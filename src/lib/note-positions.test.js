import { getFirstNoteNumbers, getNotePositions } from './note-positions';

const note = ( id, ...citations ) => ( {
	id,
	citations: citations.map( ( citation ) =>
		typeof citation === 'string' ? { ref: citation } : citation
	),
} );

const summary = ( positions ) =>
	positions.map( ( { note: number, ref, position, firstNote } ) => [
		number,
		ref,
		position,
		firstNote,
	] );

describe( 'getNotePositions', () => {
	it( 'marks first and later citations, with the first note number', () => {
		const positions = getNotePositions( [
			note( 'fn-a', 'hart' ),
			note( 'fn-b', 'williams' ),
			note( 'fn-c', { ref: 'hart', locator: '140' } ),
			note( 'fn-d', 'williams', 'hart' ),
		] );

		expect( summary( positions ) ).toEqual( [
			[ 1, 'hart', 'first', 1 ],
			[ 2, 'williams', 'first', 2 ],
			[ 3, 'hart', 'subsequent', 1 ],
			[ 4, 'williams', 'subsequent', 2 ],
			[ 4, 'hart', 'subsequent', 1 ],
		] );
		expect( positions[ 2 ] ).toMatchObject( {
			noteId: 'fn-c',
			index: 0,
			locator: '140',
		} );
	} );

	it( 'treats a second citation in the same note as subsequent', () => {
		expect(
			summary( getNotePositions( [ note( 'fn-a', 'hart', 'hart' ) ] ) )
		).toEqual( [
			[ 1, 'hart', 'first', 1 ],
			[ 1, 'hart', 'subsequent', 1 ],
		] );
	} );

	it( 'counts notes without citations toward the numbering', () => {
		expect(
			summary(
				getNotePositions( [
					note( 'fn-a' ),
					note( 'fn-b', 'hart' ),
					note( 'fn-c', 'hart' ),
				] )
			)
		).toEqual( [
			[ 2, 'hart', 'first', 2 ],
			[ 3, 'hart', 'subsequent', 2 ],
		] );
	} );

	it( 'gives no ibid. unless asked', () => {
		const positions = getNotePositions( [
			note( 'fn-a', 'hart' ),
			note( 'fn-b', 'hart' ),
		] );

		expect( positions[ 1 ].position ).toBe( 'subsequent' );
	} );

	describe( 'with ibid. on', () => {
		const ibid = { ibid: true };

		it( 'uses ibid. after a note citing only the same work', () => {
			expect(
				summary(
					getNotePositions(
						[
							note( 'fn-a', 'hart' ),
							note( 'fn-b', 'hart' ),
							note( 'fn-c', 'hart', 'williams' ),
						],
						ibid
					)
				)
			).toEqual( [
				[ 1, 'hart', 'first', 1 ],
				[ 2, 'hart', 'ibid', 1 ],
				[ 3, 'hart', 'ibid', 1 ],
				[ 3, 'williams', 'first', 3 ],
			] );
		} );

		it( 'does not use ibid. after a note citing several works', () => {
			const positions = getNotePositions(
				[ note( 'fn-a', 'hart', 'williams' ), note( 'fn-b', 'hart' ) ],
				ibid
			);

			expect( positions[ 2 ].position ).toBe( 'subsequent' );
		} );

		it( 'counts a work cited twice in one note as one work', () => {
			const positions = getNotePositions(
				[ note( 'fn-a', 'hart', 'hart' ), note( 'fn-b', 'hart' ) ],
				ibid
			);

			expect( positions[ 2 ].position ).toBe( 'ibid' );
		} );

		it( 'does not use ibid. for a later citation in the note', () => {
			const positions = getNotePositions(
				[ note( 'fn-a', 'hart' ), note( 'fn-b', 'williams', 'hart' ) ],
				ibid
			);

			expect( positions[ 2 ].position ).toBe( 'subsequent' );
		} );

		it( 'does not reach past a note without citations', () => {
			const positions = getNotePositions(
				[
					note( 'fn-a', 'hart' ),
					note( 'fn-b' ),
					note( 'fn-c', 'hart' ),
				],
				ibid
			);

			expect( positions[ 1 ].position ).toBe( 'subsequent' );
		} );
	} );

	it( 'ignores bad input', () => {
		expect( getNotePositions( null ) ).toEqual( [] );
		expect(
			getNotePositions( [
				null,
				{ id: 'fn-b', citations: [ { ref: '' }, null, { ref: 'x' } ] },
			] )
		).toEqual( [
			{
				noteId: 'fn-b',
				note: 2,
				index: 0,
				ref: 'x',
				locator: '',
				position: 'first',
				firstNote: 2,
			},
		] );
	} );
} );

describe( 'getFirstNoteNumbers', () => {
	it( 'maps each entry to the note that first cites it', () => {
		expect(
			getFirstNoteNumbers( [
				note( 'fn-a', 'hart' ),
				note( 'fn-b', 'williams', 'hart' ),
			] )
		).toEqual(
			new Map( [
				[ 'hart', 1 ],
				[ 'williams', 2 ],
			] )
		);
	} );
} );
