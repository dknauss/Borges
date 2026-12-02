/**
 * OSCOLA secondary sources pasted as text, in the bibliography form Borges's
 * `oscola` style prints (OSCOLA 5), and in the footnote form, whose names
 * come given name first:
 *
 *     Alvarez MI, The Architecture of Small Libraries (3rd edn, Northfield University Press 2019)
 *     Green S, ‘Metadata Drift in Institutional Repositories’ (2020) 27 Journal of Library Systems 97
 *     Dubois C, ‘Indexing the Infinite’ in Chidi Okafor and Anna Lindqvist (eds), Essays on Classification (Delta Academic 2018)
 *     HLA Hart, Punishment and Responsibility (OUP 1968) 12
 *
 * What tells OSCOLA from the other styles is the punctuation: no full stops,
 * a book's publisher and year together in parentheses with no comma between
 * them (`(OUP 1968)`), and an article's year before its volume and journal
 * (`(2020) 27 Journal 97`). Parentheses holding a colon (`(London: Boyars,
 * 1997)`, Chicago's notes) are not OSCOLA, and are left alone. Everything
 * here returns `low` confidence, so the editor asks the author to check the
 * fields.
 *
 * Not read: cases, legislation, and treaties (`R v Smith [2001] UKHL 1`,
 * `Human Rights Act 1998, s 3`), which are a grammar of their own, and
 * reviews (`(review of …)`).
 */

import { getMonthNumber, normalizeDoi, trimUrlEnd } from './free-text-common';
import { parseVancouverNames } from './free-text-vancouver';

/**
 * A quoted title at the start, closed by a quotation mark followed by white
 * space, a comma, or the end, so an apostrophe inside it ("Hart’s") does not
 * close it.
 */
const QUOTED_TITLE = /^[‘'“"](?<title>.+?)[’'”"](?=[\s,]|$)\s*(?<after>.*)$/u;

/**
 * An article's tail: `(2020) 27 Journal 97`, `(2020) 27(2) Journal 97`,
 * `[2004] PL 123`, `[2004] 2 WLR 123`, with an optional pinpoint after a
 * comma.
 */
const ARTICLE =
	/^(?:\((?<year>\d{4})\)\s+(?<volume>\d+)(?:\((?<issue>[^)]+)\))?|\[(?<squareYear>\d{4})\](?:\s+(?<squareVolume>\d+)(?:\((?<squareIssue>[^)]+)\))?)?)\s+(?<journal>\D.*?)\s+(?<page>\d+)(?:\s*,\s*\d+(?:[-–]\d+)?)?$/u;

/**
 * A chapter's tail: `in Editor and Editor (eds), Book (Publisher Year) 45`.
 */
const CHAPTER =
	/^in\s+(?<editors>.+?)\s+\((?:eds?|ed)\.?\),\s+(?<book>.+?)\s+\((?<details>[^()]*)\)(?:\s+(?<page>\d+(?:[-–]\d+)?)(?:\s*,\s*\d+)?)?$/u;

/**
 * A newspaper or magazine article's tail: `The Daily Courier (2 November
 * 2022) 3`.
 */
const NEWSPAPER =
	/^(?<paper>[^()]+?)\s+\((?<date>(?:(?:\d{1,2}\s+)?\p{L}+\s+)?\d{4})\)(?:\s+(?<page>\d+))?$/u;

/**
 * Words that mark a container as a reference work: `‘Isnād’ Encyclopaedia
 * Britannica`, `‘Theatrum Orbis Terrarum’ Wikipedia`.
 */
const REFERENCE_WORK =
	/\b(?:Encyclop(?:a|ae|e)dia|Wikipedia|Dictionary|Lexicon)\b/u;

/**
 * Words that mark a name as an organization's ("National Library Council").
 */
const ORGANIZATION_WORD =
	/\b(?:Agency|Alliance|Association|Authority|Board|Centre|Center|Commission|Committee|Corporation|Council|Court|Department|Foundation|Government|Group|Institute|Library|Ministry|Museum|Office|Organi[sz]ation|Parliament|Press|Society|Trust|University|Inc|Ltd|plc)\b/u;

/**
 * One name given name first, as footnotes print it: "HLA Hart", "Chidi
 * Okafor", "Mary O’Brien", "Jean-Paul Sartre".
 *
 * A dotted run of initials takes at most four ("J. R. R. R."). Left
 * unbounded, the run and the repeated given-name group around it could split
 * a long line of initials in many ways, and a 2.4 KB paste took seconds
 * (#327).
 */
const GIVEN_FIRST_NAME =
	/^(?<given>(?:(?:\p{Lu}{1,3}|\p{Lu}\.(?:\s?\p{Lu}\.){0,3}|\p{Lu}[\p{Ll}'’]+(?:-\p{Lu}[\p{Ll}'’]+)?)\s+){1,3})(?<family>(?:(?:van der|van|von|de|du|da|di|le|la)\s+)?\p{Lu}[\p{Ll}'’]*(?:[-'’]\p{Lu}[\p{Ll}'’]+)*)$/u;

/**
 * Read a date: `10 January 2024`, `January 2024`, `2024`.
 *
 * @param {string} text Date as printed.
 * @return {Object|undefined} CSL date, or undefined when it is not a date.
 */
function parseOscolaDate( text ) {
	const match = text
		.trim()
		.match(
			/^(?:(?:(?<day>\d{1,2})\s+)?(?<month>\p{L}+)\s+)?(?<year>\d{4})$/u
		);

	if ( ! match ) {
		return undefined;
	}

	const parts = [ Number( match.groups.year ) ];

	if ( match.groups.month ) {
		const month = getMonthNumber( match.groups.month );

		if ( ! month ) {
			return undefined;
		}

		parts.push( month );

		if ( match.groups.day ) {
			parts.push( Number( match.groups.day ) );
		}
	}

	return { 'date-parts': [ parts ] };
}

/**
 * Split a name list on commas and "and", taking `and others` or `et al` off
 * the end.
 *
 * @param {string} text Name list.
 * @return {{parts: Array<string>, others: boolean}} Names, and whether the
 *     list ended in "and others".
 */
function splitNames( text ) {
	const others = /,?\s+(?:and others|et al\.?)$/u;

	return {
		parts: text
			.replace( others, '' )
			.split( /,|\sand\s|&/u )
			.map( ( part ) => part.trim() )
			.filter( Boolean ),
		others: others.test( text ),
	};
}

/**
 * Read the names given name first: "Chidi Okafor and Anna Lindqvist".
 *
 * @param {string} text Name list.
 * @return {Array<Object>} CSL names; empty when the list does not read.
 */
function parseGivenFirstNames( text ) {
	const { parts, others } = splitNames( text );
	const names = parts.map( ( part ) => part.match( GIVEN_FIRST_NAME ) );

	if ( ! names.length || ! names.every( Boolean ) ) {
		return [];
	}

	return [
		...names.map( ( match ) => ( {
			given: match.groups.given.trim(),
			family: match.groups.family,
		} ) ),
		...( others ? [ { literal: 'et al.' } ] : [] ),
	];
}

/**
 * Whether one word cannot be a surname: a capital, then letters with a full
 * stop or another capital among them ("WordPress.org", "GitHub", "UNESCO").
 * Two simple tests, since one pattern for both would backtrack over a long
 * word.
 *
 * @param {string} word One word.
 * @return {boolean} True when it reads as an organization's name.
 */
function isNotSurname( word ) {
	return (
		/^\p{Lu}[\p{L}.]+$/u.test( word ) &&
		/[.\p{Lu}]/u.test( word.slice( 1 ) )
	);
}

/**
 * Read an OSCOLA name list. The bibliography's form comes first ("Hart HLA",
 * "Hughes R, Iqbal O and Jensen L", "Kim J-W and others"); then one
 * organization ("National Library Council", "WordPress.org"); then the
 * footnote's form, given names first ("HLA Hart").
 *
 * A single word is read as an organization only when it cannot be a
 * surname ("WordPress.org", "UNESCO"), or with `allowOneWord`, which the
 * parser sets for a work with a link ("Mozilla, Readability.js (GitHub)
 * <…>"): without one, "Seton, Mid-Cretaceous seafloor … (2009)" would read
 * as a book by an organization called Seton.
 *
 * @param {string}  text                   Name list.
 * @param {Object}  [options]              Options.
 * @param {boolean} [options.allowOneWord] Read any one capitalized word as
 *                                         an organization.
 * @return {Array<Object>} CSL names; empty when the list does not read.
 */
export function parseOscolaNames( text, { allowOneWord = false } = {} ) {
	const trimmed = text.trim();
	const { parts, others } = splitNames( trimmed );
	const surnameFirst = parseVancouverNames( parts.join( ', ' ) );

	if ( parts.length && surnameFirst.length === parts.length ) {
		return [
			...surnameFirst,
			...( others ? [ { literal: 'et al.' } ] : [] ),
		];
	}

	const words = trimmed.split( /\s+/u );

	if (
		! /[,&]/u.test( trimmed ) &&
		words.length <= 6 &&
		/^\p{Lu}/u.test( trimmed ) &&
		( ORGANIZATION_WORD.test( trimmed ) ||
			// One word that is not a surname ("WordPress.org", "UNESCO"),
			// or any one word for an online work ("Adobe", "Mozilla").
			( words.length === 1 &&
				( allowOneWord || isNotSurname( trimmed ) ) ) )
	) {
		return [ { literal: trimmed } ];
	}

	return parseGivenFirstNames( trimmed );
}

/**
 * Take the access date and link off the end: `<https://…> accessed 3 June
 * 2025` (OSCOLA puts a link in angle brackets; Borges prints it bare).
 *
 * @param {string} input Citation.
 * @return {{text: string, fields: Object}} The rest, and URL, DOI, accessed.
 */
function takeTrailingFields( input ) {
	let text = input.trim().replace( /\.$/u, '' );
	const fields = {};
	const accessed = text.match(
		/,?\s+accessed\s+(?<date>\d{1,2}\s+\p{L}+\s+\d{4})$/iu
	);

	if ( accessed ) {
		const date = parseOscolaDate( accessed.groups.date );

		if ( date ) {
			fields.accessed = date;
		}

		text = text.slice( 0, accessed.index );
	}

	const url = text.match( /,?\s+<?(?<url>https?:\/\/[^\s<>]+?)>?$/u );

	if ( url ) {
		fields.URL = trimUrlEnd( url.groups.url );

		if ( /^https?:\/\/(?:dx\.)?doi\.org\/10\./iu.test( fields.URL ) ) {
			fields.DOI = normalizeDoi( fields.URL );
		}

		text = text.slice( 0, url.index );
	}

	return { text: text.trim(), fields };
}

/**
 * Read a book's parentheses: `3rd edn, Helen Wright tr, OUP 2019`. The last
 * part is the publisher and year; the parts before it are an edition, a
 * translator, an editor, or a version.
 *
 * @param {string} details Text inside the parentheses.
 * @return {Object|null} CSL fields, or null when they are not OSCOLA's.
 */
function readPublicationDetails( details ) {
	if ( details.includes( ':' ) ) {
		return null;
	}

	const parts = details
		.split( /\s*,\s*/u )
		.map( ( part ) => part.trim() )
		.filter( Boolean );
	const fields = {};

	// "(version 1.0)": software with no publisher or year.
	const onlyVersion = parts
		.at( -1 )
		?.match( /^version\s+(?<version>\S+)$/iu );

	if ( onlyVersion ) {
		fields.version = onlyVersion.groups.version;
		parts.pop();

		if ( ! parts.length ) {
			return fields;
		}
	}

	const last = parts.pop() || '';
	const publication = last.match(
		/^(?<publisher>.*?\S)??\s*(?<year>\d{4})?$/u
	);

	if (
		! publication ||
		( ! publication.groups.publisher && ! publication.groups.year )
	) {
		return null;
	}

	if ( publication.groups.publisher ) {
		// A publisher's name: capitalized, with no full stops or digits
		// ("(JIF 4.3)" and "(various)" are notes, not publication data).
		if ( ! /^\p{Lu}[^.\d]*$/u.test( publication.groups.publisher ) ) {
			return null;
		}

		fields.publisher = publication.groups.publisher;
	} else if ( parts.length ) {
		// "(Boyars, 1997)": a comma before the year is not OSCOLA.
		return null;
	}

	if ( publication.groups.year ) {
		fields.issued = {
			'date-parts': [ [ Number( publication.groups.year ) ] ],
		};
	}

	for ( const part of parts ) {
		const edition = part.match( /^(?<edition>\d+)(?:st|nd|rd|th)\s+edn$/u );
		const translator = part.match( /^(?<names>.+?)\s+tr$/u );
		const editor = part.match( /^(?<names>.+?)\s+\(?eds?\)?$/u );
		const version = part.match( /^version\s+(?<version>\S+)$/iu );

		if ( edition ) {
			fields.edition = edition.groups.edition;
		} else if ( translator ) {
			fields.translator = parseOscolaNames( translator.groups.names );
		} else if ( editor ) {
			fields.editor = parseOscolaNames( editor.groups.names );
		} else if ( version ) {
			fields.version = version.groups.version;
		} else if ( ! /^first published\b/iu.test( part ) ) {
			return null;
		}
	}

	return fields;
}

/**
 * Read what follows a quoted title.
 *
 * @param {string} title  The title.
 * @param {string} after  Text after the closing quotation mark.
 * @param {Object} fields Trailing fields (`URL`, `accessed`).
 * @return {Object|null} CSL fields, or null.
 */
function readQuoted( title, after, fields ) {
	const article = after.match( ARTICLE );

	if ( article ) {
		const g = article.groups;
		const volume = g.volume || g.squareVolume;
		const issue = g.issue || g.squareIssue;

		return {
			type: 'article-journal',
			title,
			'container-title': g.journal.trim(),
			issued: { 'date-parts': [ [ Number( g.year || g.squareYear ) ] ] },
			...( volume ? { volume } : {} ),
			...( issue ? { issue } : {} ),
			page: g.page,
		};
	}

	const chapter = after.match( CHAPTER );

	if ( chapter ) {
		const details = readPublicationDetails( chapter.groups.details );
		const editor = parseOscolaNames( chapter.groups.editors );

		if ( ! details || ! editor.length ) {
			return null;
		}

		return {
			type: 'chapter',
			title,
			editor,
			'container-title': chapter.groups.book,
			...details,
			...( chapter.groups.page
				? { page: chapter.groups.page.replace( /–/gu, '-' ) }
				: {} ),
		};
	}

	const newspaper = after.match( NEWSPAPER );
	const newspaperDate = newspaper && parseOscolaDate( newspaper.groups.date );

	const container = newspaper?.groups.paper.trim() || after;

	// A reference work's entry, with or without a year.
	if (
		REFERENCE_WORK.test( container ) &&
		! /[.,]/u.test( container ) &&
		( newspaperDate || ! /[()]/u.test( after ) )
	) {
		return {
			type: 'entry-encyclopedia',
			title,
			'container-title': container,
			...( newspaperDate ? { issued: newspaperDate } : {} ),
		};
	}

	// A newspaper or magazine has a month: "(2 November 2022)", "(May 2001)".
	if ( newspaperDate?.[ 'date-parts' ][ 0 ].length > 1 ) {
		return {
			type: 'article-newspaper',
			title,
			'container-title': newspaper.groups.paper.trim(),
			issued: newspaperDate,
			...( newspaper.groups.page ? { page: newspaper.groups.page } : {} ),
		};
	}

	if ( ! after ) {
		return fields.URL ? { type: 'webpage', title } : null;
	}

	const parenthetical = after.match( /^\((?<details>[^()]+)\)$/u );

	if ( ! parenthetical ) {
		return null;
	}

	return readQuotedDetails( title, parenthetical.groups.details, fields );
}

/**
 * Read the parentheses after a quoted title: a thesis (`DPhil thesis,
 * University of Oxford 2010`), a preprint (`arXiv 2024`), a conference paper
 * (`Proceedings of …, ACM 2019`), or a web page (`Site, 10 January 2024`).
 *
 * @param {string} title   The title.
 * @param {string} details Text inside the parentheses.
 * @param {Object} fields  Trailing fields (`URL`, `accessed`).
 * @return {Object|null} CSL fields, or null.
 */
function readQuotedDetails( title, details, fields ) {
	if ( /^review of\b/iu.test( details ) ) {
		return null;
	}

	const thesis = details.match(
		/^(?<genre>[^,]*\b(?:thesis|diss\.?|dissertation)),\s+(?<publisher>.*[^,])\s+(?<year>\d{4})$/iu
	);

	if ( thesis ) {
		return {
			type: 'thesis',
			title,
			genre: thesis.groups.genre,
			publisher: thesis.groups.publisher,
			issued: { 'date-parts': [ [ Number( thesis.groups.year ) ] ] },
		};
	}

	const preprint = details.match(
		/^(?<publisher>arXiv|SSRN|bioRxiv|medRxiv|OSF Preprints)\s+(?<year>\d{4})$/u
	);

	if ( preprint ) {
		return {
			type: 'article',
			title,
			publisher: preprint.groups.publisher,
			genre: 'Preprint',
			issued: { 'date-parts': [ [ Number( preprint.groups.year ) ] ] },
		};
	}

	const conference = details.match(
		/^(?<container>[^,]*\b(?:Proceedings|Conference|Symposium|Workshop)\b[^,]*),\s+(?<publisher>.+?)\s+(?<year>\d{4})$/u
	);

	if ( conference ) {
		return {
			type: 'paper-conference',
			title,
			'container-title': conference.groups.container,
			publisher: conference.groups.publisher,
			issued: { 'date-parts': [ [ Number( conference.groups.year ) ] ] },
		};
	}

	if ( ! fields.URL ) {
		return null;
	}

	const site = details.match( /^(?<site>.+?)(?:,\s+(?<date>[^,]+))?$/u );
	const issued = site.groups.date && parseOscolaDate( site.groups.date );

	if ( site.groups.date && ! issued ) {
		return null;
	}

	return {
		type: 'webpage',
		title,
		'container-title': site.groups.site,
		...( issued ? { issued } : {} ),
	};
}

/**
 * Read a book: `Title (3rd edn, Publisher 2019) 12`.
 *
 * @param {string} text Text after the names.
 * @return {Object|null} CSL fields, or null.
 */
function readBook( text ) {
	const match = text.match(
		/^(?<title>[^‘’“”"`()]+?)\s+\((?<details>[^()]+)\)(?:\s+\d+(?:[-–]\d+)?(?:\s*,\s*\d+)*)?$/u
	);

	if ( ! match ) {
		return null;
	}

	const details = readPublicationDetails( match.groups.details );

	// OSCOLA prints no full stops, so a title holding a sentence's full
	// stop ("2009. Talking Together. Chicago") is another style's citation.
	if ( ! details || /\.(?:\s|$)/u.test( match.groups.title ) ) {
		return null;
	}

	// A title ending in a number before a bare year ("…, Eng Manag J, 25
	// (2013) 25-37") is an article whose volume and journal ran into it, and
	// ", in" starts a chapter's book.
	if (
		/,\s+in\s/u.test( match.groups.title ) ||
		( ! details.publisher && /[\s,(]\d+\)?$/u.test( match.groups.title ) )
	) {
		return null;
	}

	return {
		type: details.version ? 'software' : 'book',
		title: match.groups.title.trim(),
		...details,
	};
}

/**
 * The most commas a name list is read across: twenty names or so, far more
 * than a bibliography prints before "and others".
 */
const MAX_NAME_COMMAS = 20;

/**
 * Split the names from the rest at a comma. A quoted title ends the names at
 * the comma before it; otherwise the longest run of surname-first names
 * wins, so "Hughes R, Iqbal O and Jensen L, Title" keeps all three, and a
 * name list in another form takes the first comma.
 *
 * @param {string} text Citation without trailing fields.
 * @return {{names: string, rest: string}|null} The two parts, or null.
 */
function splitNamesFromRest( text ) {
	const quoted = text.match( /^(?<names>[^‘“"(]+?),\s+(?<rest>[‘'“"].+)$/u );

	if ( quoted ) {
		return { names: quoted.groups.names, rest: quoted.groups.rest };
	}

	const commas = [ ...text.matchAll( /,\s+/gu ) ];

	// A name list is short, so only the first commas can end one; trying
	// every comma would make a long input quadratic.
	for (
		let i = Math.min( commas.length, MAX_NAME_COMMAS ) - 1;
		i >= 0;
		i--
	) {
		const names = text.slice( 0, commas[ i ].index );
		const { parts } = splitNames( names );

		if (
			! /[(‘“"]/u.test( names ) &&
			parts.length &&
			parseVancouverNames( parts.join( ', ' ) ).length === parts.length
		) {
			return {
				names,
				rest: text.slice( commas[ i ].index + commas[ i ][ 0 ].length ),
			};
		}
	}

	return commas.length
		? {
				names: text.slice( 0, commas[ 0 ].index ),
				rest: text.slice( commas[ 0 ].index + commas[ 0 ][ 0 ].length ),
			}
		: null;
}

/**
 * Read one OSCOLA secondary source.
 *
 * @param {string} input One citation, white space collapsed.
 * @return {{csl: Object, confidence: string}|null} The record, or null.
 */
export function parseOscolaCitation( input ) {
	const { text, fields } = takeTrailingFields( input );
	let names = [];
	let editors = false;
	let rest = text;

	// A work with no author starts with its quoted title.
	if ( ! /^[‘'“"]/u.test( text ) ) {
		const split = splitNamesFromRest( text );

		// No comma at all: a book with no author, "A Handbook of
		// Bookbinding (Guild Press)".
		if ( ! split ) {
			const book = readBook( text );

			return book
				? { csl: { ...book, ...fields }, confidence: 'low' }
				: null;
		}

		const role = split.names.match( /^(?<names>.+?)\s+\((?:eds?|ed)\)$/u );

		editors = Boolean( role );
		names = parseOscolaNames( role ? role.groups.names : split.names, {
			allowOneWord: Boolean( fields.URL ),
		} );
		rest = split.rest;

		if ( ! names.length ) {
			return null;
		}
	}

	const quoted = rest.match( QUOTED_TITLE );

	// OSCOLA puts no punctuation inside the quotation marks; “Title.” and
	// "Title," are Chicago's, MLA's, or IEEE's.
	if ( quoted && /[.,]$/u.test( quoted.groups.title.trim() ) ) {
		return null;
	}

	const csl = quoted
		? readQuoted( quoted.groups.title.trim(), quoted.groups.after, fields )
		: readBook( rest );

	if ( ! csl || ! /[\p{L}\p{N}]/u.test( csl.title || '' ) ) {
		return null;
	}

	if ( names.length ) {
		csl[ editors ? 'editor' : 'author' ] = names;
	}

	return {
		csl: { ...csl, ...fields },
		confidence: 'low',
	};
}
