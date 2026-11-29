/**
 * ABNT citations pasted as text, in the form Borges's `abnt` style prints
 * (ABNT NBR 6023:2018):
 *
 *     ALVAREZ, Marta Inés. The Architecture of Small Libraries. 3. ed. Chicago: Northfield University Press, 2019.
 *     GREEN, Samuel. Metadata Drift in Institutional Repositories. Journal of Library Systems, v. 27, n. 2, p. 97-111, abr. 2020. DOI: https://doi.org/10.1234/jls.2020.0027.
 *     DUBOIS, Claire. Indexing the Infinite. In: OKAFOR, Chidi; LINDQVIST, Anna (org.). Essays on Classification. Oxford: Delta Academic, 2018. p. 45-67.
 *     OPEN RESEARCH ALLIANCE. Guide to Persistent Identifiers. Open Research Alliance, 10 jan. 2024. Disponível em: https://example.org/guides/pids. Acesso em: 3 jun. 2025.
 *
 * What tells ABNT from the other styles is the names: the surname in
 * capitals, then a comma and the given names ("ALVAREZ, Marta Inés"), with
 * names joined by semicolons. A work with no author must carry one of ABNT's
 * own marks (`[s. d.]`, `Disponível em:`, `Acesso em:`, a Portuguese month
 * that English does not share), so a citation in another style is not
 * claimed. Surnames and organizations are
 * written back in name case ("Alvarez", "Open Research Alliance"), as a
 * resolved record would have them; acronyms of up to three letters stay in
 * capitals. Everything here returns `low` confidence, so the editor asks the
 * author to check the fields.
 *
 * Not read: reviews (`Resenha da obra de:`), legal documents, and an
 * organization with subordinate units (`BRASIL. Ministério da Saúde.`).
 */

import {
	getMonthNumber,
	normalizeDoi,
	trimTrailing,
	trimUrlEnd,
} from './free-text-common';

/**
 * Portuguese month abbreviations, as NBR 6023 prints them ("abr.", "maio").
 */
const ABNT_MONTHS = {
	jan: 1,
	fev: 2,
	mar: 3,
	abr: 4,
	mai: 5,
	maio: 5,
	jun: 6,
	jul: 7,
	ago: 8,
	set: 9,
	out: 10,
	nov: 11,
	dez: 12,
};

/**
 * "No date" and "no place" / "no publisher": `[s. d.]`, `[S. l.]`, `[s. n.]`.
 */
const NO_DATE = /^\[s\.\s?d\.\]$/iu;
const NO_PLACE = /^\[s\.\s?l\.\]$/iu;
const NO_PUBLISHER = /^\[s\.\s?n\.\]$/iu;

/**
 * A date: `2019`, `abr. 2020`, `15 mar. 2021`, `jan./mar. 2020`, `[2019]`,
 * `[ca. 2019]`, `[2019?]`, and `1962a` (the letter that tells one author's
 * works of a year apart is dropped).
 */
const ABNT_DATE =
	/^(?:(?<day>\d{1,2})\s+)?(?:(?<month>\p{L}{3,4})\.?(?:\/\p{L}{3,4}\.?)?\s+)?\[?(?:ca\.\s*)?(?<year>\d{4})[a-z]?\??\]?$/u;

/**
 * A surname in capitals and the comma after it: "ALVAREZ, ", "GARCÍA
 * MÁRQUEZ, ", "O'BRIEN, ", "SILVA NETO, ".
 */
const FAMILY =
	/^(?<family>\p{Lu}[\p{Lu}\p{M}'’-]+(?:\s+\p{Lu}[\p{Lu}\p{M}'’-]*)*),\s+/u;

/**
 * One given name ("Marta", "Ji-woo", "Inés"), an initial ("J.", "J.-P."), or
 * a lower-case particle ("da", "van").
 */
const GIVEN_WORD =
	/^\p{Lu}[\p{Ll}\p{M}'’]+(?:-\p{L}[\p{Ll}\p{M}]*)?(?=[\s;.,(]|$)/u;
const GIVEN_INITIAL = /^\p{Lu}\.(?:-\p{Lu}\.)?/u;
const GIVEN_PARTICLE =
	/^(?:d[aeo]s?|di|du|del|della|der|den|van|von|la|le)(?=[\s;.,]|$)/u;

/**
 * The role after an editor list: `(org.)`, `(ed.)`, `(eds.)`, `(coord.)`,
 * `(comp.)`.
 */
const EDITOR_ROLE = /^\s*\((?:orgs?|eds?|coords?|comps?)\.?\)/iu;

/**
 * An organization as author, in capitals: "OPEN RESEARCH ALLIANCE.",
 * "WORDPRESS.ORG.".
 */
const ORGANIZATION =
	/^(?<org>[\p{Lu}\p{N}][\p{Lu}\p{N}\p{M}&'’.\- ]*[\p{Lu}\p{N}])\.\s+(?<rest>\S.*)$/u;

/**
 * Marks only ABNT prints, which a work with no author must carry.
 */
const ABNT_MARK =
	/\[s\.\s?[dln]\.\]|Disponível em:|Acesso em:|\b(?:fev|abr|ago|set|out|dez)\.\s\d{4}|\bmaio\s\d{4}/iu;

/**
 * Names inside what would be an authorless title ("Hecht, Y. Wang, …",
 * "Lund, C. E., Roberts"): the names are in another style, so the citation is
 * not ABNT. An initial followed by a comma ("E.,") is enough to tell; a
 * pattern for a whole run of initials would backtrack over long input.
 */
const HOLDS_NAMES = /^[\p{Lu}][\p{L}'’-]+[,.]\s|\b\p{Lu}\.,|\bet al\b/u;

/**
 * Words written in lower case inside a name ("Ana da Silva", "University of
 * Toronto").
 */
const LOWER_CASE_WORDS = new Set( [
	'a',
	'and',
	'da',
	'das',
	'de',
	'del',
	'della',
	'der',
	'di',
	'do',
	'dos',
	'du',
	'e',
	'em',
	'for',
	'la',
	'le',
	'of',
	'the',
	'van',
	'von',
] );

// Identifiers and links at the end, taken off one at a time: each is a
// pattern and a function turning its named groups into CSL fields.
/** @type {Array<[RegExp, function(Object): Object]>} */
const TRAILING_FIELDS = [
	[
		/\.?\s*Acesso em:\s*(?<date>\d{1,2}\s+\p{L}{3,4}\.?\s+\d{4})\.?$/iu,
		( g ) => {
			const accessed = parseAbntDate( g.date );

			return accessed ? { accessed } : {};
		},
	],
	[
		/\.?\s*Disponível em:\s*<?(?<url>https?:\/\/[^\s>]+)>?\.?$/iu,
		( g ) => ( { URL: trimUrlEnd( g.url ) } ),
	],
	[
		/\.?\s*DOI:\s*(?<doi>\S+?)\.?$/iu,
		( g ) =>
			/^(?:https?:\/\/(?:dx\.)?doi\.org\/)?10\./iu.test( g.doi )
				? { DOI: normalizeDoi( g.doi ) }
				: {},
	],
	[
		/\.?\s*ISBN:?\s*(?<isbn>[\dXx][\dXx\s-]{8,16}[\dXx])\.?$/u,
		( g ) => ( { ISBN: g.isbn.replace( /[\s-]/gu, '' ) } ),
	],
];

/**
 * Write a name or word printed in capitals in name case: "ALVAREZ" is
 * "Alvarez", "GARCÍA MÁRQUEZ" is "García Márquez", "O'BRIEN" is "O'Brien".
 * Joining words after the first ("de", "of") are lower case. A word that
 * already has lower-case letters is left alone.
 *
 * @param {string}  text                   Name as printed.
 * @param {Object}  [options]              Options.
 * @param {boolean} [options.keepAcronyms] Keep words of up to three capitals
 *                                         ("ACM") as they are.
 * @return {string} Name in name case.
 */
export function toNameCase( text, { keepAcronyms = false } = {} ) {
	return text
		.split( /(\s+)/u )
		.map( ( word, index ) => {
			if ( /^\s+$/u.test( word ) || /\p{Ll}/u.test( word ) ) {
				return word;
			}

			const lower = word.toLocaleLowerCase( 'pt' );

			if ( index > 0 && LOWER_CASE_WORDS.has( lower ) ) {
				return lower;
			}

			if (
				keepAcronyms &&
				/^\p{Lu}{2,3}$/u.test( word ) &&
				! LOWER_CASE_WORDS.has( lower )
			) {
				return word;
			}

			return lower.replace(
				/(^|[-'’])(\p{Ll})/gu,
				( match, before, letter ) =>
					before + letter.toLocaleUpperCase( 'pt' )
			);
		} )
		.join( '' );
}

/**
 * Read an ABNT date into CSL date parts.
 *
 * @param {string} text Date as printed, without a closing full stop.
 * @return {Object|undefined} CSL date; undefined when it is not a date.
 */
export function parseAbntDate( text ) {
	const match = text.trim().replace( /\.$/u, '' ).match( ABNT_DATE );

	if ( ! match ) {
		return undefined;
	}

	const parts = [ Number( match.groups.year ) ];

	if ( match.groups.month ) {
		const name = match.groups.month.toLocaleLowerCase( 'pt' );
		const month = ABNT_MONTHS[ name ] || getMonthNumber( name );

		if ( ! month ) {
			return undefined;
		}

		parts.push( month );

		if ( match.groups.day ) {
			parts.push( Number( match.groups.day ) );
		}
	} else if ( match.groups.day ) {
		return undefined;
	}

	return { 'date-parts': [ parts ] };
}

/**
 * Read a date that may be ABNT's "no date": `[s. d.]` gives `null`, which
 * keeps the record but sets no `issued`.
 *
 * @param {string} text Date as printed.
 * @return {Object|null|undefined} CSL date, null for no date, or undefined
 *     when it is not a date at all.
 */
function readDateOrNone( text ) {
	return NO_DATE.test( text.trim() ) ? null : parseAbntDate( text );
}

/**
 * Read the given names after a surname: words, initials, and particles,
 * stopping at the semicolon, full stop, or role that ends the name.
 *
 * After an initial only another initial or a particle continues the name,
 * since in "SMITH, J. The Title" the capitalized word after the initial is
 * the title.
 *
 * @param {string} text Text after the surname's comma.
 * @return {{given: string, rest: string, endsInStop: boolean}|null} Given
 *     names, what follows, and whether they end in an initial's full stop.
 */
function readGivenNames( text ) {
	let rest = text;
	// What `rest` was before the last space was taken, so a word that turns
	// out not to be a name can be given back.
	let beforeGap = text;
	const tokens = [];
	let afterInitial = false;

	while ( rest ) {
		const initial = rest.match( GIVEN_INITIAL );
		const particle = rest.match( GIVEN_PARTICLE );
		// After an initial, a word is a given name only when it ends the
		// name ("FENSHAM, F. Charles."); otherwise it starts the title.
		let word = rest.match( GIVEN_WORD );

		if (
			word &&
			afterInitial &&
			! /^[.;]|^\s(?:et al\b|\()/u.test( rest.slice( word[ 0 ].length ) )
		) {
			word = null;
		}

		const token = initial || particle || word;

		if ( ! token ) {
			rest = beforeGap;
			break;
		}

		tokens.push( token[ 0 ] );
		afterInitial = Boolean( initial );
		rest = rest.slice( token[ 0 ].length );

		// The next token follows one space; an initial may be followed
		// directly by another ("J.P.").
		const gap = rest.match( /^\s(?=\S)/u );

		if ( gap && ! /^\s(?:et al\b|\()/u.test( rest ) ) {
			const next = rest.slice( 1 );

			if (
				GIVEN_INITIAL.test( next ) ||
				GIVEN_PARTICLE.test( next ) ||
				GIVEN_WORD.test( next )
			) {
				beforeGap = rest;
				rest = next;
				continue;
			}
		} else if ( afterInitial && GIVEN_INITIAL.test( rest ) ) {
			beforeGap = rest;
			continue;
		}

		break;
	}

	if ( ! tokens.length ) {
		return null;
	}

	return {
		given: tokens.join( ' ' ).replace( /\.(?=\p{Lu})/gu, '. ' ),
		rest,
		endsInStop: afterInitial,
	};
}

/**
 * Read the ABNT name list at the start of a citation: `SURNAME, Given`
 * names joined by semicolons, optionally followed by `et al.` and an editor
 * role, then the full stop that ends the list. An organization in capitals
 * is read when no personal name is there.
 *
 * @param {string} text Citation, or the part after `In:`.
 * @return {{names: Array<Object>, editors: boolean, rest: string}|null} CSL
 *     names, whether they are editors, and the rest; null when the text does
 *     not start with ABNT names.
 */
export function readAbntNames( text ) {
	/** @type {Array<Object>} */
	const names = [];
	let rest = text;
	let endsInStop = false;

	while ( true ) {
		const family = rest.match( FAMILY );

		if ( ! family ) {
			break;
		}

		const given = readGivenNames( rest.slice( family[ 0 ].length ) );

		if ( ! given ) {
			break;
		}

		names.push( {
			family: toNameCase( family.groups.family ),
			given: given.given,
		} );
		rest = given.rest;
		endsInStop = given.endsInStop;

		const separator = rest.match( /^\s*;\s+/u );

		if ( ! separator ) {
			break;
		}

		rest = rest.slice( separator[ 0 ].length );
	}

	if ( ! names.length ) {
		const org = text.match( ORGANIZATION );

		// Every word of the name has two capitals or digits in a row, so
		// initials ("M. C. Speer", "S.J. Anderson") are not read as one.
		if (
			! org ||
			org.groups.org.includes( ',' ) ||
			! org.groups.org
				.split( /\s+/u )
				.every(
					( word ) =>
						/^(?:[\p{Lu}\p{N}\p{M}][&'’.-]?){2,}$/u.test( word ) &&
						/[\p{Lu}\p{N}]{2}/u.test( word )
				)
		) {
			return null;
		}

		return {
			names: [
				{
					literal: toNameCase( org.groups.org, {
						keepAcronyms: true,
					} ),
				},
			],
			editors: false,
			rest: org.groups.rest,
		};
	}

	const etAl = rest.match( /^\s+et al\.?/iu );

	if ( etAl ) {
		names.push( { literal: 'et al.' } );
		rest = rest.slice( etAl[ 0 ].length );
		endsInStop = etAl[ 0 ].endsWith( '.' );
	}

	const role = rest.match( EDITOR_ROLE );

	if ( role ) {
		rest = rest.slice( role[ 0 ].length );
		endsInStop = false;
	}

	// The list ends in a full stop, unless an initial's or "et al."'s full
	// stop already closed it.
	const end = rest.match( endsInStop ? /^\.?\s+/u : /^\.\s+/u );

	if ( ! end ) {
		return null;
	}

	return {
		names,
		editors: Boolean( role ),
		rest: rest.slice( end[ 0 ].length ),
	};
}

/**
 * Take the identifiers, link, access date, page count, and series off the
 * end.
 *
 * @param {string} input Citation, white space collapsed.
 * @return {{text: string, fields: Object}} The rest, ending in a full stop,
 *     and the CSL fields taken off.
 */
function takeTrailingFields( input ) {
	let text = input.trim();
	const fields = {};
	let found = true;

	while ( found ) {
		found = false;

		for ( const [ pattern, read ] of TRAILING_FIELDS ) {
			const match = text.match( pattern );

			if ( match ) {
				Object.assign( fields, read( match.groups || {} ) );
				text = text.slice( 0, match.index ).trim();
				found = true;
			}
		}
	}

	// A series or report number in parentheses: "(Coleção Primeiros
	// Passos, 12)", "(NLC-2020-4)".
	const series = text.match( /\.\s+\((?<series>[^()]+)\)\.?$/u );

	if ( series ) {
		const numbered = series.groups.series.match(
			/^(?<title>.+),\s*(?:v\.\s*)?(?<number>\d+)$/u
		);

		if ( numbered ) {
			fields[ 'collection-title' ] = numbered.groups.title.trim();
			fields[ 'collection-number' ] = numbered.groups.number;
		} else if ( /\d/u.test( series.groups.series ) ) {
			fields.number = series.groups.series.trim();
		} else {
			fields[ 'collection-title' ] = series.groups.series.trim();
		}

		text = text.slice( 0, series.index + 1 );
	}

	// A page count: "2019. 320 p."
	const pages = text.match( /\.\s+(?<pages>\d+)\s+p\.?$/u );

	if ( pages ) {
		fields[ 'number-of-pages' ] = pages.groups.pages;
		text = text.slice( 0, pages.index + 1 );
	}

	return { text: trimTrailing( text, '.' ) + '.', fields };
}

/**
 * Read `Place: Publisher, Date.` closing a book, chapter, or report, with
 * what comes before it.
 *
 * @param {string} text Text ending in the publication data.
 * @return {{head: string, fields: Object}|null} The text before, and the
 *     place, publisher, and date; null when it does not end that way.
 */
function readPublication( text ) {
	const match = text.match(
		/^(?<head>.+)\.\s+(?<place>\[S\.\s?l\.\]|[^.:[\]]+?):\s+(?<publisher>\[s\.\s?n\.\]|[^:]+?),\s+(?<date>[^,]+?)\.?$/iu
	);

	if ( ! match ) {
		return null;
	}

	const issued = readDateOrNone( match.groups.date );

	if ( issued === undefined ) {
		return null;
	}

	const { place, publisher } = match.groups;
	const fields = {
		...( NO_PUBLISHER.test( publisher ) ? {} : { publisher } ),
		...( NO_PLACE.test( place )
			? {}
			: { 'publisher-place': place.trim() } ),
		...( issued ? { issued } : {} ),
	};

	return { head: match.groups.head, fields };
}

/**
 * Read the sentences after a book's title: edition (`3. ed.`), translator
 * (`Tradução de Helen Wright.`), and software version (`Versão 1.0.`).
 *
 * @param {string} head Title and the sentences after it, no final full stop.
 * @return {{title: string, fields: Object}} The title and those fields.
 */
function readBookHead( head ) {
	let text = head.trim();
	const fields = {};
	let found = true;

	while ( found ) {
		found = false;

		const edition = text.match(
			/\.\s+(?<edition>\d+)\.?\s*ed\.?(?:\s+(?:rev|atual|ampl|aum)\.?(?:\s+e)?)*$/iu
		);
		const translator = text.match(
			/\.\s+(?:Tradução|Trad\.)(?:\s+de)?:?\s+(?<name>[^.]+?)$/u
		);
		const version = text.match( /\.\s+Versão\s+(?<version>\S+?)$/u );

		if ( edition ) {
			fields.edition = edition.groups.edition;
			text = text.slice( 0, edition.index );
			found = true;
		} else if ( translator ) {
			const words = translator.groups.name.trim().split( /\s+/u );

			fields.translator = [
				words.length > 1
					? {
							given: words.slice( 0, -1 ).join( ' ' ),
							family: words.at( -1 ),
						}
					: { literal: words[ 0 ] },
			];
			text = text.slice( 0, translator.index );
			found = true;
		} else if ( version ) {
			fields.version = version.groups.version;
			text = text.slice( 0, version.index );
			found = true;
		}
	}

	return { title: text.trim(), fields };
}

/**
 * Split `Title. Container` at the full stop before the container. A
 * container abbreviated with full stops ("Rev. Bras. Educ.") stays whole:
 * single short words before the last full stop belong to it.
 *
 * @param {string} text Title and container.
 * @return {{title: string, container: string}|null} The two, or null when
 *     there is no full stop between them.
 */
function splitTitleContainer( text ) {
	const pieces = text.split( /\.\s+/u );

	if ( pieces.length < 2 ) {
		return null;
	}

	let start = pieces.length - 1;

	while ( start > 1 && /^\p{Lu}\p{L}{0,5}$/u.test( pieces[ start - 1 ] ) ) {
		start--;
	}

	return {
		title: pieces.slice( 0, start ).join( '. ' ),
		container: pieces.slice( start ).join( '. ' ),
	};
}

/**
 * Read `Title. In: EDITORS (org.). Book. Place: Publisher, Year. p. 45-67.`
 *
 * @param {string} body Citation after the authors.
 * @return {Object|null} CSL fields, or null.
 */
function readChapter( body ) {
	const match = body.match( /^(?<title>.+?)\.\s+In:\s+(?<rest>.+)$/u );

	if ( ! match ) {
		return null;
	}

	let rest = match.groups.rest;
	const fields = {};
	const page = rest.match( /[.,]\s+p\.\s*(?<page>[\w–-]+)\.?$/u );

	if ( page ) {
		fields.page = page.groups.page.replace( /–/gu, '-' );
		rest = rest.slice( 0, page.index ) + '.';
	}

	// "In: ______." repeats the chapter's author.
	rest = rest.replace( /^_{3,}\.?\s+/u, '' );

	const names = readAbntNames( rest );

	if ( names ) {
		fields[ names.editors ? 'editor' : 'container-author' ] = names.names;
		rest = names.rest;
	}

	const publication = readPublication( rest );
	let container;

	if ( publication ) {
		container = publication.head;
		Object.assign( fields, publication.fields );
	} else {
		const dated = rest.match(
			/^(?<container>.+?)[.,]\s+(?<date>\d{4}|\[s\.\s?d\.\])\.?$/iu
		);
		const issued = dated && readDateOrNone( dated.groups.date );

		if ( ! dated || issued === undefined ) {
			return null;
		}

		container = dated.groups.container;

		if ( issued ) {
			fields.issued = issued;
		}
	}

	const proceedings =
		/\b(?:Anais|Proceedings|Congresso|Conference|Simpósio|Seminário|Encontro|Atas)\b/iu.test(
			container
		);

	return {
		type: proceedings ? 'paper-conference' : 'chapter',
		title: match.groups.title,
		'container-title': container.trim(),
		...fields,
	};
}

/**
 * Read `Title. 2017. Tese (Doutorado em X) – Universidade, Cidade, 2017.`
 *
 * @param {string} body Citation after the authors.
 * @return {Object|null} CSL fields, or null.
 */
function readThesis( body ) {
	const match = body.match(
		/^(?<title>.+?)\.\s+(?<year>\d{4})\.\s+(?:\d+\s+f\.\s+)?(?<genre>[^–—]+?)\s+[–—-]\s+(?<publisher>.+),\s+(?<place>[^,]+),\s+(?<year2>\d{4})\.?$/u
	);

	if ( ! match ) {
		return null;
	}

	return {
		type: 'thesis',
		title: match.groups.title,
		genre: match.groups.genre.trim(),
		publisher: match.groups.publisher.trim(),
		'publisher-place': match.groups.place.trim(),
		issued: parseAbntDate( match.groups.year2 ),
	};
}

/**
 * Read `Title. arXiv, 2024. Preprint.`
 *
 * @param {string} body Citation after the authors.
 * @return {Object|null} CSL fields, or null.
 */
function readPreprint( body ) {
	const match = body.match(
		/^(?<title>.+?)\.\s+(?<publisher>[^.,]+),\s+(?<date>[^,]+?)\.\s+Preprint\.?$/iu
	);
	const issued = match && readDateOrNone( match.groups.date );

	if ( ! match || issued === undefined ) {
		return null;
	}

	return {
		type: 'article',
		title: match.groups.title,
		publisher: match.groups.publisher.trim(),
		genre: 'Preprint',
		...( issued ? { issued } : {} ),
	};
}

/**
 * Read `Title. Journal, Place, v. 27, n. 2, p. 97-111, abr. 2020.` A journal
 * needs at least one of `v.`, `n.`, and `p.`.
 *
 * @param {string} body Citation after the authors.
 * @return {Object|null} CSL fields, or null.
 */
function readArticle( body ) {
	// A label's value is one run of non-space characters, or a range spaced
	// around its dash ("34 - 43"); "34-43" is the first form, so the two
	// never compete for the same text, which would backtrack exponentially.
	const match = body.match(
		/^(?<head>.+?),\s+(?<labels>(?:(?:v|n|p|ano|t)\.\s*[^\s,]+(?:\s+[-–]\s*[^\s,]+)?,\s+)+)(?<date>[^,]+?)\.?$/u
	);

	if ( ! match || ! /\b[vnp]\.\s*\S/u.test( match.groups.labels ) ) {
		return null;
	}

	const issued = parseAbntDate( match.groups.date );
	const split = splitTitleContainer( match.groups.head );

	if ( ! issued || ! split ) {
		return null;
	}

	// "Revista Brasileira de Educação, Rio de Janeiro": the place follows
	// the journal.
	const [ container, ...place ] = split.container.split( /,\s+/u );
	const fields = {};

	for ( const label of match.groups.labels.split( /,\s+/u ) ) {
		const value = label.match( /^(?<key>v|n|p)\.\s*(?<value>.+)$/u );

		if ( value ) {
			const key = { v: 'volume', n: 'issue', p: 'page' }[
				value.groups.key
			];
			fields[ key ] = value.groups.value.replace( /\s*[-–]\s*/gu, '-' );
		}
	}

	return {
		type: 'article-journal',
		title: split.title,
		'container-title': container,
		...( place.length ? { 'publisher-place': place.join( ', ' ) } : {} ),
		...fields,
		issued,
	};
}

/**
 * Read a book: `Title. 3. ed. Place: Publisher, Year.`
 *
 * @param {string} body Citation after the authors.
 * @return {Object|null} CSL fields, or null.
 */
function readBook( body ) {
	const publication = readPublication( body );

	if ( ! publication ) {
		return null;
	}

	const { title, fields } = readBookHead( publication.head );

	return {
		type: fields.version ? 'software' : 'book',
		title,
		...fields,
		...publication.fields,
	};
}

/**
 * Read an online item or a magazine article with no volume labels:
 * `Title. Site, 10 jan. 2024.` or `Title. [s. d.].` (the link and access
 * date already taken off). An item with an access date is a web page; one
 * with a month and no access date is a magazine or newspaper article.
 *
 * @param {string} body   Citation after the authors.
 * @param {Object} fields Trailing fields (`URL`, `accessed`).
 * @return {Object|null} CSL fields, or null.
 */
function readOnline( body, fields ) {
	const sited = body.match(
		/^(?<head>.+),\s+(?<date>(?:\d{1,2}\s+)?(?:\p{L}{3,4}\.?\s+)?\d{4}[a-z]?|\[s\.\s?d\.\])\.?$/iu
	);
	const dated = body.match(
		/^(?<head>.+?)\.\s+(?<date>\d{4}[a-z]?|\[s\.\s?d\.\])\.?$/iu
	);
	const match = sited || dated;
	const issued = match && readDateOrNone( match.groups.date );

	if ( ! match || issued === undefined ) {
		return null;
	}

	const hasMonth = issued?.[ 'date-parts' ][ 0 ].length > 1;
	let title = match.groups.head;
	let container;

	if ( sited ) {
		const split = splitTitleContainer( title );

		if ( ! split ) {
			return null;
		}

		( { title, container } = split );
	}

	const head = readBookHead( title );
	let type = 'webpage';

	if ( head.fields.version ) {
		type = 'software';
	} else if ( ! fields.accessed && hasMonth && container ) {
		type = 'article-magazine';
	} else if ( ! fields.URL ) {
		return null;
	}

	return {
		type,
		title: head.title,
		...head.fields,
		...( container ? { 'container-title': container } : {} ),
		...( issued ? { issued } : {} ),
	};
}

/**
 * The first word of an authorless title, which ABNT prints in capitals
 * ("ESTUDO das coisas", "A HISTÓRIA da arte"), in name case.
 *
 * @param {string} title Title as printed.
 * @return {string} Title with its first words in name case.
 */
function caseLeadingCapitals( title ) {
	const match = title.match(
		/^(?<lead>(?:\p{Lu}+\s+)*\p{Lu}{2,})(?<rest>\s+\p{Ll}.*)$/u
	);

	return match
		? toNameCase( match.groups.lead ).replace( /^\p{Ll}/u, ( c ) =>
				c.toLocaleUpperCase( 'pt' )
			) + match.groups.rest
		: title;
}

/**
 * Read one ABNT citation.
 *
 * @param {string} input One citation, white space collapsed.
 * @return {{csl: Object, confidence: string}|null} The record, or null.
 */
export function parseAbntCitation( input ) {
	if ( /\bResenha da obra\b/iu.test( input ) ) {
		return null;
	}

	const names = readAbntNames( input );

	if ( ! names && ! ABNT_MARK.test( input ) ) {
		return null;
	}

	const { text, fields } = takeTrailingFields( names ? names.rest : input );
	let body = names ? text : caseLeadingCapitals( text );
	let csl;

	if ( /\.\s+In:\s/u.test( body ) ) {
		// A chapter that does not read is declined, not read again as a
		// book with "In:" in its title.
		csl = readChapter( body );
	} else {
		body = body.trim();
		csl =
			readThesis( body ) ||
			readPreprint( body ) ||
			readArticle( body ) ||
			readBook( body ) ||
			readOnline( body, fields );
	}

	if ( ! csl || ! /[\p{L}\p{N}]/u.test( csl.title || '' ) ) {
		return null;
	}

	if ( ! names && HOLDS_NAMES.test( csl.title ) ) {
		return null;
	}

	let contributors = {};

	if ( names ) {
		contributors = {
			[ names.editors && csl.type === 'book' ? 'editor' : 'author' ]:
				names.names,
		};
	}

	return {
		csl: { ...csl, ...contributors, ...fields },
		confidence: 'low',
	};
}
