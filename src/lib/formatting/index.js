export {
	DEFAULT_CITATION_STYLE,
	STYLE_DEFINITIONS,
	getDefaultHeadingText,
	getHeadingPlaceholder,
	getStyleDefinition,
	getListSemantics,
	getSelectableStyles,
} from './style-registry';

/**
 * An HTML tag: a name that starts with a letter, then anything but angle
 * brackets. "a < b" and "<3" are not tags. Mirrored in includes/save-markup.php.
 */
const INLINE_TAG_PATTERN = /<\/?([A-Za-z][A-Za-z0-9]*)\b[^<>]*>/g;
const ITALIC_TAGS = new Set( [ 'i', 'em' ] );

/**
 * Split text that may carry inline HTML into plain text and italic ranges.
 *
 * Formatted text and titles are stored as plain text, but HTML can reach them
 * through the code editor, pasted block markup, the REST write routes, or a
 * reference source (CrossRef titles often carry `<i>` for taxon names). This
 * keeps `<i>` and `<em>` as italics and drops every other tag, so no tag is
 * ever shown as text.
 *
 * @param {string} text Text that may contain inline HTML.
 * @return {{text: string, ranges: Array<{start: number, end: number}>}} Plain
 *     text, and the italic ranges in it.
 *
 * @since 1.8.1
 */
export function parseInlineMarkup( text ) {
	const value = String( text ?? '' );
	const ranges = [];
	let plain = '';
	let cursor = 0;
	let depth = 0;
	let start = 0;

	for ( const match of value.matchAll( INLINE_TAG_PATTERN ) ) {
		plain += value.slice( cursor, match.index );
		cursor = match.index + match[ 0 ].length;

		if ( ! ITALIC_TAGS.has( match[ 1 ].toLowerCase() ) ) {
			continue;
		}

		if ( match[ 0 ][ 1 ] === '/' ) {
			if ( depth > 0 ) {
				depth -= 1;

				if ( depth === 0 && plain.length > start ) {
					ranges.push( { start, end: plain.length } );
				}
			}
		} else if ( ! match[ 0 ].endsWith( '/>' ) ) {
			if ( depth === 0 ) {
				start = plain.length;
			}

			depth += 1;
		}
	}

	plain += value.slice( cursor );

	// An unclosed <i> runs to the end, as it would in a browser.
	if ( depth > 0 && plain.length > start ) {
		ranges.push( { start, end: plain.length } );
	}

	return { text: plain, ranges };
}

/**
 * Text with any inline HTML tags removed.
 *
 * @param {string} text Text that may contain inline HTML.
 * @return {string} Plain text.
 *
 * @since 1.8.1
 */
export function stripInlineMarkup( text ) {
	return parseInlineMarkup( text ).text;
}

/**
 * Display text as plain text: what a reader sees, without markup.
 *
 * @param {Object} citation Citation object.
 * @return {string} Plain display text.
 *
 * @since 1.8.1
 */
export function getPlainDisplayText( citation ) {
	return stripInlineMarkup( getDisplayText( citation ) );
}

export function getAutoFormattedText( citation ) {
	return citation.formattedText || citation.csl.title || '';
}

/**
 * Get the display text for a citation, preferring displayOverride if set.
 *
 * @param {Object} citation Citation object.
 * @return {string} Display text for the citation.
 *
 * @since 0.1.0
 */
export function getDisplayText( citation ) {
	return citation.displayOverride || getAutoFormattedText( citation );
}

const URL_PATTERN = /https?:\/\/\S+/gu;

/**
 * Schemes that may appear in a generated `href`.
 *
 * Linked text is baked into `post_content` as static HTML, and React does not
 * sanitize href schemes — a `javascript:` href would execute for every reader.
 * URL_PATTERN happens to require a literal `http(s)://` prefix, so today no
 * other scheme can reach here, but that makes the safety an accident of the
 * regex rather than a rule. State it explicitly, so broadening URL_PATTERN
 * later (to catch bare `www.`, `doi:`, or protocol-relative `//`) cannot
 * silently turn this into a scheme-injection sink.
 */
const ALLOWED_LINK_SCHEMES = [ 'http:', 'https:' ];

/**
 * Whether a candidate URL may be emitted as a link.
 *
 * @param {string} candidate Detected URL text.
 * @return {boolean} True when the scheme is allowed.
 */
function isLinkableUrl( candidate ) {
	try {
		return ALLOWED_LINK_SCHEMES.includes( new URL( candidate ).protocol );
	} catch {
		return false;
	}
}

function splitTrailingUrlPunctuation( url ) {
	let href = url;
	let trailing = '';

	while ( href.length ) {
		const lastCharacter = href[ href.length - 1 ];

		if ( /[.,;:!?]/u.test( lastCharacter ) ) {
			trailing = lastCharacter + trailing;
			href = href.slice( 0, -1 );
			continue;
		}

		if ( lastCharacter === ')' ) {
			const openingCount = ( href.match( /\(/gu ) || [] ).length;
			const closingCount = ( href.match( /\)/gu ) || [] ).length;

			if ( closingCount > openingCount ) {
				trailing = lastCharacter + trailing;
				href = href.slice( 0, -1 );
				continue;
			}
		}

		break;
	}

	return { href, trailing };
}

/**
 * Split text into segments with URL detection for linking.
 *
 * @param {string} text                Text to parse.
 * @param {Object} [options]           Options.
 * @param {string} [options.linkLabel] Accessible label for link segments.
 * @return {Array<{text: string, href?: string, link: boolean, label?: string}>} Segments.
 *
 * @since 0.1.0
 */
export function splitTextIntoLinkParts( text, options = {} ) {
	if ( ! text ) {
		return [ { text: '', link: false } ];
	}

	const { linkLabel } = options;
	const parts = [];
	let cursor = 0;

	for ( const match of text.matchAll( URL_PATTERN ) ) {
		const matchedUrl = match[ 0 ];
		const start = match.index;

		if ( start > cursor ) {
			parts.push( {
				text: text.slice( cursor, start ),
				link: false,
			} );
		}

		const { href, trailing } = splitTrailingUrlPunctuation( matchedUrl );

		if ( ! isLinkableUrl( href ) ) {
			// Emit as plain text rather than dropping it: the reader still sees
			// what the citation says, but it never becomes a clickable href.
			parts.push( {
				text: matchedUrl,
				link: false,
			} );
			cursor = start + matchedUrl.length;
			continue;
		}

		parts.push( {
			text: href,
			href,
			link: true,
			...( linkLabel !== undefined ? { label: linkLabel } : {} ),
		} );

		if ( trailing ) {
			parts.push( {
				text: trailing,
				link: false,
			} );
		}

		cursor = start + matchedUrl.length;
	}

	if ( cursor < text.length ) {
		parts.push( {
			text: text.slice( cursor ),
			link: false,
		} );
	}

	return parts;
}

function isOpeningQuote( character ) {
	return character === '"' || character === '“';
}

function isClosingQuote( character ) {
	return character === '"' || character === '”';
}

/**
 * Punctuation a style may place between a quoted title and its closing quote:
 * American styles put the element's period or comma inside the quotes
 * (Chicago's `"Usage Statistics for Drupal Core."`).
 */
const PUNCTUATION_INSIDE_QUOTES = /^[.,;:!?]+/u;

/**
 * Whether the text puts quotation marks around this occurrence of a title.
 * A quoted title is never also italicized.
 *
 * @param {string}  text                    Display text.
 * @param {number}  start                   Start of the occurrence.
 * @param {number}  end                     End of the occurrence.
 * @param {boolean} punctuationInsideQuotes Allow punctuation before the
 *                                          closing quote. Off reproduces the
 *                                          check save() made before 1.9.1.
 * @return {boolean} True when the occurrence is quoted.
 */
function isQuotedAt( text, start, end, punctuationInsideQuotes = false ) {
	const before = text[ start - 1 ];
	let closeAt = end;

	if ( punctuationInsideQuotes ) {
		const punctuation = text
			.slice( end )
			.match( PUNCTUATION_INSIDE_QUOTES );
		closeAt += punctuation ? punctuation[ 0 ].length : 0;
	}

	return isOpeningQuote( before ) && isClosingQuote( text[ closeAt ] );
}

/**
 * Where the text's URLs are, so a title match never lands inside a link. A
 * journal name can be part of its own DOI (eLife's `10.7554/eLife.83254`),
 * and italicizing it there splits the URL and breaks the link.
 *
 * @param {string} text Display text.
 * @return {Array<{start: number, end: number}>} URL ranges.
 */
function getUrlRanges( text ) {
	return [ ...text.matchAll( URL_PATTERN ) ].map( ( match ) => ( {
		start: match.index,
		end: match.index + match[ 0 ].length,
	} ) );
}

function overlapsAny( ranges, start, end ) {
	return ranges.some( ( range ) => start < range.end && end > range.start );
}

/**
 * Quotation marks a formatter may change, each mapped to its straight form.
 * citeproc prints a stored straight apostrophe as ’ (and straight double
 * quotes as “ ”), so a title is searched for with these folded on both sides.
 * Every mark is one UTF-16 code unit, so folded offsets are the text's own.
 */
const FOLDED_QUOTES = {
	'‘': "'",
	'’': "'",
	'“': '"',
	'”': '"',
};

/**
 * Fold curly quotation marks to straight ones, keeping the text's length.
 *
 * @param {string} text Text.
 * @return {string} Text with ‘ ’ as ' and “ ” as ".
 */
function foldQuotes( text ) {
	return text.replace( /[‘’“”]/gu, ( mark ) => FOLDED_QUOTES[ mark ] );
}

/**
 * Lowercase each character whose lowercase is one character, keeping the
 * text's length, so a title is found however the style capitalized it.
 *
 * @param {string} text Text.
 * @return {string} Text with each character lowercased where that keeps one character.
 */
function foldCase( text ) {
	let folded = '';

	for ( const character of text ) {
		const lower = character.toLowerCase();

		folded += [ ...lower ].length === 1 ? lower : character;
	}

	return folded;
}

function findLastRange(
	text,
	value,
	ranges,
	punctuationInsideQuotes,
	urlRanges = [],
	searchText = text
) {
	let start = searchText.lastIndexOf( value );

	while ( start !== -1 ) {
		const end = start + value.length;

		if (
			! isQuotedAt( text, start, end, punctuationInsideQuotes ) &&
			! overlapsAny( ranges, start, end ) &&
			! overlapsAny( urlRanges, start, end )
		) {
			return { start, end };
		}

		// lastIndexOf( value, -1 ) searches from 0 again: a rejected match at
		// the start is the last one (the PHP port stops the same way).
		if ( start === 0 ) {
			return null;
		}

		start = searchText.lastIndexOf( value, start - 1 );
	}

	return null;
}

function addRange(
	ranges,
	text,
	value,
	punctuationInsideQuotes = false,
	urlRanges = [],
	searchText = null
) {
	if ( ! value ) {
		return;
	}

	// A folded search text means the value is folded too (quoteFoldedItalics).
	const range = findLastRange(
		text,
		searchText ? foldQuotes( String( value ) ) : value,
		ranges,
		punctuationInsideQuotes,
		urlRanges,
		searchText ?? text
	);

	if ( ! range ) {
		return;
	}

	ranges.push( range );
}

// Types whose container title, not their own title, is italicized.
const CONTAINER_TITLE_TYPES = [
	'article-journal',
	'article-magazine',
	'article-newspaper',
	'chapter',
	'entry',
	'paper-conference',
	'post',
	'post-weblog',
	'review',
	'review-book',
];

// Types whose `reviewed-title` names the work under review.
const REVIEW_TYPES = [ 'review', 'review-book' ];

/**
 * The title of the work a review discusses, or null when the citation is not
 * a review or names none.
 *
 * @param {Object} citation Citation object.
 * @return {string|null} The reviewed work's title.
 */
function getReviewedTitle( citation ) {
	const value = citation.csl?.[ 'reviewed-title' ];

	return REVIEW_TYPES.includes( citation.csl?.type ) &&
		typeof value === 'string' &&
		value.trim()
		? value
		: null;
}

function getItalicizedFields( citation ) {
	const type = citation.csl.type;

	if (
		[
			'book',
			'broadcast',
			'collection',
			'dataset',
			'entry-dictionary',
			'entry-encyclopedia',
			'graphic',
			'interview',
			'legal_case',
			'legislation',
			'manuscript',
			'map',
			'motion_picture',
			'musical_score',
			'pamphlet',
			'patent',
			'performance',
			'periodical',
			'regulation',
			'report',
			'software',
			'song',
			'speech',
			'standard',
			'thesis',
			'treaty',
			'webpage',
		].includes( type )
	) {
		return [ citation.csl.title ];
	}

	if ( CONTAINER_TITLE_TYPES.includes( type ) ) {
		return [ citation.csl[ 'container-title' ] ];
	}

	return [];
}

/**
 * The journal abbreviation a style can print in place of the container
 * title (IEEE, Vancouver), for a type whose container title is italicized.
 *
 * @param {Object} citation Citation record.
 * @return {string|undefined} CSL `container-title-short`.
 */
function getShortContainerTitle( citation ) {
	const { journalAbbreviation } = citation.csl;

	if ( ! CONTAINER_TITLE_TYPES.includes( citation.csl.type ) ) {
		return undefined;
	}

	// A record stored before the sanitizers mapped Zotero's name for it.
	return (
		citation.csl[ 'container-title-short' ] ||
		( typeof journalAbbreviation === 'string'
			? journalAbbreviation
			: undefined )
	);
}

/**
 * @typedef {Object} DisplaySegment
 * @property {string}  text   The text content of the segment.
 * @property {boolean} italic Whether the segment should be italicized.
 */

/**
 * Get display segments for a citation with italic formatting.
 *
 * With `inlineMarkup`, `<i>`/`<em>` in the display text become italic and
 * other tags are dropped (see parseInlineMarkup()), and titles are matched
 * without their tags. Without it, text is used as stored: the shape save()
 * had before 1.8.1, which the deprecations reproduce.
 *
 * With `quoteAwareItalics`, a title the formatted text quotes is not
 * italicized even when the style puts punctuation inside the closing quote
 * (`"Title."`); without it, only a title directly followed by the quote
 * counts as quoted, the shape save() had before 1.9.1.
 *
 * With `urlAwareItalics`, a title is never matched inside a URL, so a journal
 * name that is part of its own DOI (eLife) keeps its link whole; without it,
 * the shape save() had before 1.10.0.
 *
 * With `quoteFoldedItalics`, a title is matched with its quotation marks
 * folded (' ‘ ’ alike, " “ ” alike), so a stored straight apostrophe still
 * finds the curly one citeproc printed; without it, the shape save() had
 * through 1.15.0, when such a title stayed roman.
 *
 * With `shortContainerItalics`, a container title that is not in the text is
 * looked for as its abbreviation (`container-title-short`), which IEEE and
 * Vancouver print; without it, the shape save() had through 1.17.0.
 *
 * With `caseFoldedItalics`, a title that is not in the text as stored is
 * looked for without regard to case, since APA, Harvard, Vancouver, and
 * IEEE print titles in sentence case (see includes/sentence-case.php); without it, the
 * shape save() had through 1.17.0.
 *
 * With `reviewedTitleItalics`, a review's `reviewed-title` (the work under
 * review, which Chicago prints as "Review of *Title*, by Author") is
 * italicized too, after the container title; without it, the shape save()
 * had through 1.21.0, when no style printed the reviewed work (#308).
 *
 * With `romanTitles`, no title is italicized; only inline `<i>`/`<em>` in the
 * text is. OSCOLA's table of cases uses it: case names there are not
 * italicised (OSCOLA 5 §1.6.2).
 *
 * @param {Object}  citation                        Citation object.
 * @param {Object}  [options]                       Options.
 * @param {boolean} [options.inlineMarkup]          Read inline HTML in the text.
 * @param {boolean} [options.quoteAwareItalics]     Skip quoted titles that end in
 *                                                  punctuation.
 * @param {boolean} [options.urlAwareItalics]       Skip title matches inside URLs.
 * @param {boolean} [options.quoteFoldedItalics]    Match titles with quotation
 *                                                  marks folded.
 * @param {boolean} [options.shortContainerItalics] Italicize a journal
 *                                                  abbreviation.
 * @param {boolean} [options.caseFoldedItalics]     Match a title without
 *                                                  regard to case.
 * @param {boolean} [options.reviewedTitleItalics]  Italicize a review's
 *                                                  reviewed work.
 * @param {boolean} [options.romanTitles]           Leave titles roman.
 * @return {DisplaySegment[]} Array of text segments with italic flags.
 *
 * @since 0.1.0
 */
export function getDisplaySegments(
	citation,
	{
		inlineMarkup = false,
		quoteAwareItalics = false,
		urlAwareItalics = false,
		quoteFoldedItalics = false,
		shortContainerItalics = false,
		caseFoldedItalics = false,
		reviewedTitleItalics = false,
		romanTitles = false,
	} = {}
) {
	const rawText = getDisplayText( citation );
	const { text: displayText, ranges: markupRanges } = inlineMarkup
		? parseInlineMarkup( rawText )
		: { text: rawText, ranges: [] };

	if ( ! displayText || citation.displayOverride ) {
		return markupRanges.length
			? buildSegments( displayText, markupRanges )
			: [ { text: displayText || '', italic: false } ];
	}

	const titleRanges = [];
	const urlRanges = urlAwareItalics ? getUrlRanges( displayText ) : [];
	const searchText = quoteFoldedItalics ? foldQuotes( displayText ) : null;

	const caseFoldedText = caseFoldedItalics
		? foldCase( searchText ?? displayText )
		: null;

	for ( const value of romanTitles ? [] : getItalicizedFields( citation ) ) {
		const needle =
			inlineMarkup && value ? stripInlineMarkup( value ) : value;
		const found = titleRanges.length;

		addRange(
			titleRanges,
			displayText,
			needle,
			quoteAwareItalics,
			urlRanges,
			searchText
		);

		// Not as stored: perhaps as the style cased it ("The origin of
		// species" for a stored "The Origin of Species").
		if (
			caseFoldedText !== null &&
			needle &&
			titleRanges.length === found
		) {
			const range = findLastRange(
				displayText,
				foldCase(
					searchText
						? foldQuotes( String( needle ) )
						: String( needle )
				),
				titleRanges,
				quoteAwareItalics,
				urlRanges,
				caseFoldedText
			);

			if ( range ) {
				titleRanges.push( range );
			}
		}
	}

	const shortTitle =
		shortContainerItalics && ! romanTitles && titleRanges.length === 0
			? getShortContainerTitle( citation )
			: null;

	// As stored ("J. Libr. Syst."), else without its periods, as Vancouver
	// prints NLM abbreviations ("J Libr Syst").
	if ( shortTitle ) {
		const short = inlineMarkup
			? stripInlineMarkup( shortTitle )
			: shortTitle;

		for ( const value of [ short, short.replace( /\./g, '' ) ] ) {
			if ( titleRanges.length === 0 ) {
				addRange(
					titleRanges,
					displayText,
					value,
					quoteAwareItalics,
					urlRanges,
					searchText
				);
			}
		}
	}

	// The reviewed work, looked for after the container title so the
	// abbreviation fallback above is unchanged. It is matched as stored:
	// only Chicago prints it, and Chicago does not change a title's case.
	const reviewedTitle =
		reviewedTitleItalics && ! romanTitles
			? getReviewedTitle( citation )
			: null;

	if ( reviewedTitle ) {
		addRange(
			titleRanges,
			displayText,
			inlineMarkup ? stripInlineMarkup( reviewedTitle ) : reviewedTitle,
			quoteAwareItalics,
			urlRanges,
			searchText
		);
	}

	const italicRanges = mergeRanges( [ ...titleRanges, ...markupRanges ] );

	if ( ! italicRanges.length ) {
		return [ { text: displayText, italic: false } ];
	}

	return buildSegments( displayText, italicRanges );
}

/**
 * Sort ranges and join the ones that overlap. Ranges that only touch stay
 * apart, so title matches render exactly as they did before inline markup.
 *
 * @param {Array<{start: number, end: number}>} ranges Ranges.
 * @return {Array<{start: number, end: number}>} Sorted, non-overlapping ranges.
 */
function mergeRanges( ranges ) {
	const merged = [];

	for ( const range of [ ...ranges ].sort(
		( left, right ) => left.start - right.start
	) ) {
		const last = merged[ merged.length - 1 ];

		if ( last && range.start < last.end ) {
			last.end = Math.max( last.end, range.end );
		} else {
			merged.push( { ...range } );
		}
	}

	return merged;
}

/**
 * @param {string}                              displayText  Plain display text.
 * @param {Array<{start: number, end: number}>} italicRanges Sorted ranges.
 * @return {DisplaySegment[]} Segments.
 */
function buildSegments( displayText, italicRanges ) {
	const segments = [];
	let cursor = 0;

	for ( const range of italicRanges ) {
		if ( range.start > cursor ) {
			segments.push( {
				text: displayText.slice( cursor, range.start ),
				italic: false,
			} );
		}

		segments.push( {
			text: displayText.slice( range.start, range.end ),
			italic: true,
		} );
		cursor = range.end;
	}

	if ( cursor < displayText.length ) {
		segments.push( {
			text: displayText.slice( cursor ),
			italic: false,
		} );
	}

	return segments;
}
