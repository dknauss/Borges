import { stripNocase } from './nocase';
import styleData from '../../includes/styles.json';
import { getStyleDefinition } from './formatting';
import { demotesParticleForSort, getSortFamily } from './name-particles';
import {
	getGroupIndex,
	getStyleGroups,
	getTypeRank,
} from './bibliography-groups';

const ENGLISH_ARTICLES = /^(a|an|the)\s+/i;

/**
 * The leading articles a style's titles sort without.
 *
 * English articles always, plus those of the style's locale language listed
 * in `leadingArticles` in includes/styles.json, as ABNT NBR 6033:1989 §3.4
 * ("Artigos iniciais") asks: an article that opens an entry is not counted
 * in alphabetical order. So ABNT (pt-BR) files "O Guarani" under G.
 *
 * @param {string} locale Style locale, such as pt-BR.
 * @return {RegExp} Pattern for one leading article and the space after it.
 */
export function getLeadingArticlesPattern( locale = 'en-US' ) {
	const language = locale.split( '-' )[ 0 ].toLowerCase();
	const articles = new Set( [
		...styleData.leadingArticles.en,
		...( styleData.leadingArticles[ language ] || [] ),
	] );

	return new RegExp( `^(${ [ ...articles ].join( '|' ) })\\s+`, 'i' );
}

function getPrimaryContributors( csl = {} ) {
	return (
		( csl.author && csl.author.length && csl.author ) ||
		( csl.editor && csl.editor.length && csl.editor ) ||
		null
	);
}

/**
 * Strip leading articles from a title for sort purposes.
 *
 * @param {string} title    The title string.
 * @param {RegExp} articles Leading-article pattern (getLeadingArticlesPattern()).
 * @return {string} Title without leading article.
 */
function stripArticles( title, articles = ENGLISH_ARTICLES ) {
	return ( title || '' ).replace( articles, '' );
}

/**
 * The family name a contributor sorts by. With `particles` (current save) a
 * name particle follows the style's demote-non-dropping-particle option; with
 * `particles: null`, `family` is used as stored, the order save() produced
 * before particle-aware sorting.
 *
 * @param {Object}      contributor CSL name.
 * @param {Object|null} particles   `{ demote }`, or null for the legacy key.
 * @return {string} Family sort string, or '' when the name has none.
 */
function getContributorFamily( contributor = {}, particles = null ) {
	return particles
		? getSortFamily( contributor, particles.demote )
		: contributor.family || '';
}

/**
 * Get the sortable author string from a CSL-JSON object.
 *
 * @param {Object}      csl       CSL-JSON object.
 * @param {Object|null} particles Particle sort rule (see getContributorFamily).
 * @param {RegExp}      articles  Leading-article pattern for a title entry.
 * @return {string} Lowercase author string for sorting.
 */
function getAuthorSort(
	csl = {},
	particles = null,
	articles = ENGLISH_ARTICLES
) {
	const primaryContributors = getPrimaryContributors( csl );

	if ( ! primaryContributors ) {
		return csl.title
			? stripArticles( stripNocase( csl.title ), articles ).toLowerCase()
			: '\uffff';
	}

	const first = primaryContributors[ 0 ];
	return (
		getContributorFamily( first, particles ) ||
		first.literal ||
		''
	).toLowerCase();
}

/**
 * Get the publication year for sorting. Missing dates intentionally return
 * Infinity so undated citations sort after dated citations.
 *
 * @param {Object} csl CSL-JSON object.
 * @return {number} Year or Infinity if not present.
 */
function getSortableYear( csl = {} ) {
	if (
		csl.issued &&
		csl.issued[ 'date-parts' ] &&
		csl.issued[ 'date-parts' ][ 0 ] &&
		csl.issued[ 'date-parts' ][ 0 ][ 0 ]
	) {
		return csl.issued[ 'date-parts' ][ 0 ][ 0 ];
	}

	return Infinity;
}

/**
 * Get the sortable title string from a CSL-JSON object.
 *
 * @param {Object} csl      CSL-JSON object.
 * @param {RegExp} articles Leading-article pattern.
 * @return {string} Lowercase title without leading articles.
 */
function getTitleSort( csl = {}, articles = ENGLISH_ARTICLES ) {
	return stripArticles(
		stripNocase( csl.title ) || '',
		articles
	).toLowerCase();
}

function compareAuthors( a, b, locale, { particles, articles } ) {
	const authorA = getAuthorSort( a.csl, particles, articles );
	const authorB = getAuthorSort( b.csl, particles, articles );

	return authorA.localeCompare( authorB, locale, {
		sensitivity: 'base',
	} );
}

function compareTitles( a, b, locale, { articles } ) {
	const titleA = getTitleSort( a.csl, articles );
	const titleB = getTitleSort( b.csl, articles );

	return titleA.localeCompare( titleB, locale, {
		sensitivity: 'base',
	} );
}

function compareYears( a, b ) {
	return getSortableYear( a.csl ) - getSortableYear( b.csl );
}

function normalizeContributorKey( contributor = {}, particles = null ) {
	const family = getContributorFamily( contributor, particles )
		.trim()
		.toLowerCase();
	const given = ( contributor.given || '' ).trim().toLowerCase();
	const literal = ( contributor.literal || '' ).trim().toLowerCase();

	return family ? `${ family }|${ given }` : literal;
}

function getAuthorChain( csl = {}, particles = null ) {
	const primaryContributors = getPrimaryContributors( csl ) || [];
	return primaryContributors.map( ( contributor ) =>
		normalizeContributorKey( contributor, particles )
	);
}

function compareAuthorChains( chainA, chainB, locale ) {
	const firstCmp = ( chainA[ 0 ] || '' ).localeCompare(
		chainB[ 0 ] || '',
		locale,
		{
			sensitivity: 'base',
		}
	);

	if ( firstCmp !== 0 ) {
		return firstCmp;
	}

	if ( chainA.length !== chainB.length ) {
		if ( chainA.length === 1 ) {
			return -1;
		}

		if ( chainB.length === 1 ) {
			return 1;
		}
	}

	const chainLength = Math.min( chainA.length, chainB.length );
	for ( let index = 1; index < chainLength; index++ ) {
		const contributorCmp = chainA[ index ].localeCompare(
			chainB[ index ],
			locale,
			{
				sensitivity: 'base',
			}
		);

		if ( contributorCmp !== 0 ) {
			return contributorCmp;
		}
	}

	return chainA.length - chainB.length;
}

/**
 * Compare two entries by their whole primary-contributor chains when both
 * have one, else by the author sort key (a title for an authorless entry).
 *
 * Shared by the notes and author-date comparators, so a single-author work
 * sorts before co-authored works that begin with the same name, and
 * contributors who share a family name sort by given name.
 *
 * @param {Object} a      Citation.
 * @param {Object} b      Citation.
 * @param {string} locale Style locale.
 * @param {Object} rule   Sort rule from sortCitations().
 * @return {number} Comparison result.
 */
function compareAuthorChainsOrKeys( a, b, locale, rule ) {
	const chainA = getAuthorChain( a.csl, rule.particles );
	const chainB = getAuthorChain( b.csl, rule.particles );

	if ( chainA.length && chainB.length ) {
		const chainCmp = compareAuthorChains( chainA, chainB, locale );
		if ( chainCmp !== 0 ) {
			return chainCmp;
		}
	}

	return compareAuthors( a, b, locale, rule );
}

/**
 * Styles that list one author's works by date, oldest first, then by title
 * within a year: OSCOLA 5 §1.7. Chicago (CMOS 18 14.67) keeps them by title.
 * A style opts in with `chronologicalAuthors` in includes/styles.json, which
 * includes/save-sort.php reads too.
 */
export const CHRONOLOGICAL_AUTHOR_STYLES = Object.freeze(
	Object.keys( styleData.styles ).filter(
		( key ) => true === styleData.styles[ key ].chronologicalAuthors
	)
);

/**
 * Notes-bibliography order: authors, then title, then year.
 *
 * With `rule.chronological` (CHRONOLOGICAL_AUTHOR_STYLES) one author's works
 * come by year, then title, instead.
 *
 * With `rule.authorChains` the authors compare as whole chains, as CMOS
 * 17th ed. 14.67–14.70 asks: "Gessner, Conrad" before "Gessner, Conrad, and
 * Josias Simler", and "Smith, Adam" before "Smith, John". Without it only the
 * first contributor's family name counts, the order save() produced before
 * 1.16.0.
 *
 * @param {Object} a      Citation.
 * @param {Object} b      Citation.
 * @param {string} locale Style locale.
 * @param {Object} rule   Sort rule from sortCitations().
 * @return {number} Comparison result.
 */
function compareNotes( a, b, locale, rule ) {
	const authorCmp = rule.authorChains
		? compareAuthorChainsOrKeys( a, b, locale, rule )
		: compareAuthors( a, b, locale, rule );
	if ( authorCmp !== 0 ) {
		return authorCmp;
	}

	// One author's works by date, as in an author-date list; works with no
	// author, filed by title, keep the title order.
	if (
		rule.chronological &&
		getPrimaryContributors( a.csl ) &&
		getPrimaryContributors( b.csl )
	) {
		// Two undated works give NaN (Infinity - Infinity): equal, as in PHP.
		const yearCmp = compareYears( a, b ) || 0;

		return yearCmp !== 0 ? yearCmp : compareTitles( a, b, locale, rule );
	}

	const titleCmp = compareTitles( a, b, locale, rule );
	if ( titleCmp !== 0 ) {
		return titleCmp;
	}

	return compareYears( a, b );
}

function compareAuthorDate( a, b, locale, rule ) {
	const authorCmp = compareAuthorChainsOrKeys( a, b, locale, rule );
	if ( authorCmp !== 0 ) {
		return authorCmp;
	}

	// Two undated works give NaN (Infinity - Infinity). Through 1.17.0 that
	// NaN was returned, so they kept their stored order; now they compare
	// equal and fall through to the title, as the PHP port always did.
	const yearCmp = rule.undatedTitles
		? compareYears( a, b ) || 0
		: compareYears( a, b );
	if ( yearCmp !== 0 ) {
		return yearCmp;
	}

	return compareTitles( a, b, locale, rule );
}

const CASE_NAME_PREFIX = /^(in\s+)?re\s+/i;

/**
 * The key a primary source files under in an OSCOLA table: its title's first
 * significant word. Titles sort without a leading article, as elsewhere, and
 * a case name also without "Re" (or "In re"), so "Re Farquar's Estate" files
 * under F and "Re F" under F (OSCOLA 5 §1.6.2). The text shown is unchanged.
 *
 * @param {Object} csl      CSL-JSON item.
 * @param {RegExp} articles Leading-article pattern.
 * @return {string} Lowercase filing key.
 */
function getFilingTitle( csl = {}, articles = ENGLISH_ARTICLES ) {
	const title = getTitleSort( csl, articles );

	return csl.type === 'legal_case'
		? title.replace( CASE_NAME_PREFIX, '' )
		: title;
}

/**
 * Wrap a family comparator so a style with source-type groups lists each
 * group in turn (OSCOLA: cases, legislation, treaties, secondary sources).
 *
 * Inside a table of primary sources entries file by title, which is how
 * tables are ordered (OSCOLA 5 §§1.6.2–1.6.3), with types in the order the
 * group lists them, so statutory instruments follow statutes. Secondary
 * sources keep the family order.
 *
 * @param {(a: Object, b: Object) => number} comparator Family comparator.
 * @param {Array}                            groups     Groups from getStyleGroups().
 * @param {string}                           locale     Style locale.
 * @param {Object}                           rule       Sort rule from sortCitations().
 * @return {(a: Object, b: Object) => number} Grouped comparator.
 */
function withSourceGroups( comparator, groups, locale, rule ) {
	const groupOf = ( csl ) => {
		const index = getGroupIndex( csl, groups );
		return index === -1 ? groups.length : index;
	};

	return ( a, b ) => {
		const groupA = groupOf( a.csl );
		const groupB = groupOf( b.csl );

		if ( groupA !== groupB ) {
			return groupA - groupB;
		}

		const group = groups[ groupA ];

		if ( ! group || group.types === '*' ) {
			return comparator( a, b );
		}

		const rankCmp =
			getTypeRank( a.csl, group ) - getTypeRank( b.csl, group );
		if ( rankCmp !== 0 ) {
			return rankCmp;
		}

		const titleCmp = getFilingTitle( a.csl, rule.articles ).localeCompare(
			getFilingTitle( b.csl, rule.articles ),
			locale,
			{ sensitivity: 'base' }
		);

		return titleCmp !== 0 ? titleCmp : comparator( a, b );
	};
}

function getComparatorForFamily( family, locale, rule ) {
	switch ( family ) {
		case 'notes':
			return ( a, b ) => compareNotes( a, b, locale, rule );
		case 'author-date':
			return ( a, b ) => compareAuthorDate( a, b, locale, rule );
		case 'numeric':
			return null;
		default:
			return ( a, b ) => compareAuthorDate( a, b, locale, rule );
	}
}

/**
 * Sort an array of citation objects by style family rules.
 *
 * Name particles ("van Duijnhoven", "de la Cruz") sort as the style's
 * demote-non-dropping-particle option says: under the surname for Chicago,
 * under the particle for APA and MLA. `particleAwareSort: false` sorts by the
 * stored family as written, the order save() produced before 1.12.0.
 *
 * Titles sort without a leading article: English ones always, and the style
 * locale's own (getLeadingArticlesPattern()), so ABNT skips "O" and "Uma".
 * `localeArticles: false` skips only the English ones, the order save()
 * produced before 1.16.0.
 *
 * Notes styles compare whole author chains, as author-date styles always
 * have, so a single-author work precedes co-authored works that begin with
 * the same name. `notesAuthorChains: false` compares only the first
 * contributor's family name, the order save() produced before 1.16.0.
 *
 * In CHRONOLOGICAL_AUTHOR_STYLES (OSCOLA) one author's works come oldest
 * first, then by title within a year. `chronologicalAuthors: false` keeps
 * them by title, the order save() produced through 1.17.0.
 *
 * In author-date styles, two undated works by the same authors sort by
 * title. `undatedTitles: false` keeps them in stored order, the order save()
 * produced through 1.17.0 (the PHP port sorted them by title).
 *
 * A style with source-type groups (OSCOLA) lists its tables of primary
 * sources first, each in turn, then the secondary sources (see
 * src/lib/bibliography-groups.js). `sourceGroups: false` sorts them all as
 * one list, the order save() produced through 1.16.0.
 *
 * @param {Array}   citations                      Array of citation objects.
 * @param {string}  styleKey                       Citation style key.
 * @param {Object}  [options]                      Options.
 * @param {boolean} [options.particleAwareSort]    Follow the style's particle
 *                                                 rule (default true).
 * @param {boolean} [options.localeArticles]       Skip the style locale's
 *                                                 leading articles too
 *                                                 (default true).
 * @param {boolean} [options.notesAuthorChains]    Compare whole author chains
 *                                                 in notes styles
 *                                                 (default true).
 * @param {boolean} [options.sourceGroups]         List the style's source-type
 *                                                 groups in turn (default true).
 * @param {boolean} [options.chronologicalAuthors] List one author's works
 *                                                 by date where the style asks
 *                                                 (default true).
 * @param {boolean} [options.undatedTitles]        Sort one author's undated
 *                                                 works by title (default true).
 * @return {Array} Sorted citation array.
 *
 * @since 0.1.0
 */
export function sortCitations(
	citations,
	styleKey,
	{
		particleAwareSort = true,
		localeArticles = true,
		notesAuthorChains = true,
		sourceGroups = true,
		chronologicalAuthors = true,
		undatedTitles = true,
	} = {}
) {
	const style = getStyleDefinition( styleKey );
	const locale = style.locale || 'en-US';
	const rule = {
		particles: particleAwareSort
			? {
					demote: demotesParticleForSort(
						style.demoteNonDroppingParticle
					),
				}
			: null,
		articles: localeArticles
			? getLeadingArticlesPattern( locale )
			: ENGLISH_ARTICLES,
		authorChains: notesAuthorChains,
		chronological:
			chronologicalAuthors &&
			CHRONOLOGICAL_AUTHOR_STYLES.includes( styleKey ),
		undatedTitles,
	};
	const familyComparator = getComparatorForFamily(
		style.family,
		locale,
		rule
	);

	if ( familyComparator === null ) {
		return [ ...citations ];
	}

	const groups = sourceGroups ? getStyleGroups( styleKey ) : null;
	const comparator = groups
		? withSourceGroups( familyComparator, groups, locale, rule )
		: familyComparator;

	return [ ...citations ]
		.map( ( citation, index ) => ( { citation, index } ) )
		.sort( ( left, right ) => {
			const comparison = comparator( left.citation, right.citation );
			return comparison === 0 ? left.index - right.index : comparison;
		} )
		.map( ( { citation } ) => citation );
}
