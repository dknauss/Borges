/**
 * Positions of note citations: which note citations are a work's first
 * citation, which are later ones, and (optionally, Chicago only) which can be
 * "Ibid.".
 *
 * Notes styles cite in footnotes: the first note citing a work gives it in
 * full, later notes in a short form. OSCOLA 5 (§1.2) adds to the short form
 * the number of the note with the full citation, "Hart (n 1) 135", and has no
 * ibid. Chicago (CMOS 18, ch. 13) prefers a short note to ibid., so ibid. is
 * off unless the caller asks for it.
 *
 * Borges works the positions out itself, in note order, rather than asking
 * citeproc-php, whose position test only knows whether an item was "last
 * cited". Nothing here is stored: positions change whenever notes move, so
 * they are worked out again from core's note order each time
 * (docs/planning/note-citations-plan.md, §3.3).
 *
 * In-text citations in the body of the post do not count: a work cited in
 * the text and then in a note gets a full first note.
 *
 * Pure functions with no WordPress dependencies, so a PHP port can be pinned
 * to the same fixtures.
 *
 * @since 1.24.0
 */

/**
 * @typedef {Object} NoteCitationRef
 * @property {string} ref       The entry's citation ID
 *                              (`data-bibliography-ref`).
 * @property {string} [locator] Pinpoint, if any.
 */

/**
 * @typedef {Object} NoteInput
 * @property {string}            id        The note's ID (core's `fn-…`).
 * @property {NoteCitationRef[]} citations Its citations, in text order.
 */

/**
 * @typedef {Object} NotePosition
 * @property {string}                      noteId    The note's ID.
 * @property {number}                      note      The note's number,
 *                                                   from 1.
 * @property {number}                      index     The citation's index
 *                                                   in its note, from 0.
 * @property {string}                      ref       The entry's ID.
 * @property {string}                      locator   Pinpoint, or ''.
 * @property {'first'|'subsequent'|'ibid'} position  Where it stands.
 * @property {number}                      firstNote Number of the note
 *                                                   that first cites the
 *                                                   entry (its own number
 *                                                   for a first citation).
 */

/**
 * @typedef {Object} NotePositionOptions
 * @property {boolean} [ibid] Mark a citation "ibid" when the note just before
 *                            cites only the same work and this citation comes
 *                            first in its note. Off by default; never use it
 *                            for OSCOLA.
 */

/**
 * Work out the position of every citation in a post's notes.
 *
 * @since 1.24.0
 *
 * @param {NoteInput[]}         notes     Notes in core's order (note 1
 *                                        first).
 * @param {NotePositionOptions} [options] Options.
 * @return {NotePosition[]} One entry per citation, in note and text order.
 */
export function getNotePositions( notes, options = {} ) {
	const firstNotes = new Map();
	const positions = [];
	let previousRefs = [];

	( Array.isArray( notes ) ? notes : [] ).forEach( ( note, noteIndex ) => {
		const number = noteIndex + 1;
		const citations = Array.isArray( note?.citations )
			? note.citations.filter(
					( citation ) =>
						typeof citation?.ref === 'string' && citation.ref
				)
			: [];

		citations.forEach( ( citation, index ) => {
			const { ref } = citation;
			const locator =
				typeof citation.locator === 'string' ? citation.locator : '';
			let position = 'subsequent';

			if ( ! firstNotes.has( ref ) ) {
				firstNotes.set( ref, number );
				position = 'first';
			} else if (
				options.ibid &&
				index === 0 &&
				previousRefs.length === 1 &&
				previousRefs[ 0 ] === ref
			) {
				position = 'ibid';
			}

			positions.push( {
				noteId: typeof note?.id === 'string' ? note.id : '',
				note: number,
				index,
				ref,
				locator,
				position,
				firstNote: firstNotes.get( ref ),
			} );
		} );

		// The works the note cites, once each. A note that cites one work
		// twice still "cites only that work" for the next note's ibid.
		previousRefs = [
			...new Set( citations.map( ( citation ) => citation.ref ) ),
		];
	} );

	return positions;
}

/**
 * The number of the note that first cites each entry.
 *
 * @since 1.24.0
 *
 * @param {NoteInput[]} notes Notes in core's order.
 * @return {Map<string, number>} Entry ID to note number.
 */
export function getFirstNoteNumbers( notes ) {
	const firstNotes = new Map();

	for ( const position of getNotePositions( notes ) ) {
		if ( position.position === 'first' ) {
			firstNotes.set( position.ref, position.note );
		}
	}

	return firstNotes;
}
