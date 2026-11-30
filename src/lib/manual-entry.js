import { __ } from '@wordpress/i18n';
import { validateAndSanitizeCsl } from './csl-sanitize';
import { annotationFromEditorText } from './annotation';
import { createCitationId } from './citation-id';
import { setKeepTitleCase } from './keep-title-case';

export const MANUAL_ENTRY_TYPE_OPTIONS = [
	{
		label: __( 'Book', 'borges-bibliography-builder' ),
		value: 'book',
	},
	{
		label: __( 'Journal article', 'borges-bibliography-builder' ),
		value: 'article-journal',
	},
	{
		label: __( 'Chapter', 'borges-bibliography-builder' ),
		value: 'chapter',
	},
	{
		label: __( 'Edited collection', 'borges-bibliography-builder' ),
		value: 'collection',
	},
	{
		label: __( 'Thesis / dissertation', 'borges-bibliography-builder' ),
		value: 'thesis',
	},
	{
		label: __( 'Webpage', 'borges-bibliography-builder' ),
		value: 'webpage',
	},
];

export const DEFAULT_MANUAL_ENTRY_FIELDS = {
	type: '',
	authors: '',
	title: '',
	containerTitle: '',
	containerTitleShort: '',
	publisher: '',
	year: '',
	page: '',
	articleNumber: '',
	doi: '',
	url: '',
	keepTitleCase: false,
	annotation: '',
};

function normalizeFieldValue( value ) {
	return typeof value === 'string' ? value.trim() : '';
}

export function normalizeDoiValue( value ) {
	const normalized = normalizeFieldValue( value )
		.replace( /[).,;:\s]+$/u, '' )
		.replace( /^(?:https?:\/\/)?doi:/iu, '' );

	if ( ! normalized ) {
		return '';
	}

	return /^10\.\d{4,}\/[^\s]+$/iu.test( normalized ) ? normalized : null;
}

export function normalizeUrlValue( value ) {
	const normalized = normalizeFieldValue( value ).replace( /[).,;]+$/u, '' );

	if ( ! normalized ) {
		return '';
	}

	return /^https?:\/\/\S+$/iu.test( normalized ) ? normalized : null;
}

export function validateIdentifierFields( fields ) {
	if (
		normalizeFieldValue( fields.doi ) &&
		normalizeDoiValue( fields.doi ) === null
	) {
		return __(
			'Enter a valid DOI before adding.',
			'borges-bibliography-builder'
		);
	}

	if (
		normalizeFieldValue( fields.url ) &&
		normalizeUrlValue( fields.url ) === null
	) {
		return __(
			'Enter a valid URL beginning with http:// or https:// before adding.',
			'borges-bibliography-builder'
		);
	}

	return null;
}

function parseAuthorFieldEntry( value ) {
	const normalized = value.trim().replace( /[.;]\s*$/u, '' );

	if ( ! normalized ) {
		return null;
	}

	if ( normalized.includes( ',' ) ) {
		const [ family, given ] = normalized.split( /\s*,\s*/, 2 );

		if ( ! family || ! given ) {
			return {
				literal: normalized,
			};
		}

		return {
			family: family.trim(),
			given: given.trim(),
		};
	}

	const parts = normalized.split( /\s+/u );

	if ( parts.length === 1 ) {
		return {
			literal: normalized,
		};
	}

	return {
		given: parts.slice( 0, -1 ).join( ' ' ),
		family: parts.at( -1 ),
	};
}

function parseAuthorFieldList( value ) {
	return value
		.split( /\s*;\s*/u )
		.map( parseAuthorFieldEntry )
		.filter( Boolean );
}

export function createEmptyManualEntryFields( preservedType = '' ) {
	return {
		...DEFAULT_MANUAL_ENTRY_FIELDS,
		type: preservedType,
	};
}

/**
 * Whether the manual entry form holds anything the author typed or ticked.
 * The publication type alone does not count, since the form starts with one.
 *
 * @param {Object} fields Manual entry fields.
 * @return {boolean} True when replacing the fields would lose the author's work.
 */
export function hasManualEntryDraft( fields ) {
	return Object.entries( fields || {} ).some( ( [ key, value ] ) => {
		if ( key === 'type' ) {
			return false;
		}

		return typeof value === 'string' ? value.trim() !== '' : value === true;
	} );
}

export function validateManualEntry( fields ) {
	if ( ! normalizeFieldValue( fields.type ) ) {
		return __(
			'Choose a publication type before adding.',
			'borges-bibliography-builder'
		);
	}

	if ( ! normalizeFieldValue( fields.title ) ) {
		return __(
			'Enter a title before adding.',
			'borges-bibliography-builder'
		);
	}

	return validateIdentifierFields( fields );
}

export function buildManualCsl( fields ) {
	const type = normalizeFieldValue( fields.type );
	const title = normalizeFieldValue( fields.title );
	const contributors = parseAuthorFieldList(
		normalizeFieldValue( fields.authors )
	);
	const csl = {
		type,
		title,
	};

	if ( contributors.length > 0 ) {
		if ( type === 'collection' ) {
			csl.editor = contributors;
		} else {
			csl.author = contributors;
		}
	}

	if ( normalizeFieldValue( fields.containerTitle ) ) {
		csl[ 'container-title' ] = normalizeFieldValue( fields.containerTitle );
	}

	if (
		type === 'article-journal' &&
		normalizeFieldValue( fields.containerTitleShort )
	) {
		csl[ 'container-title-short' ] = normalizeFieldValue(
			fields.containerTitleShort
		);
	}

	if ( normalizeFieldValue( fields.publisher ) ) {
		csl.publisher = normalizeFieldValue( fields.publisher );
	}

	if ( normalizeFieldValue( fields.page ) ) {
		csl.page = normalizeFieldValue( fields.page );
	}

	if (
		type === 'article-journal' &&
		normalizeFieldValue( fields.articleNumber )
	) {
		csl.number = normalizeFieldValue( fields.articleNumber );
	}

	const normalizedDoi = normalizeDoiValue( fields.doi );
	if ( normalizedDoi ) {
		csl.DOI = normalizedDoi;
	}

	const normalizedUrl = normalizeUrlValue( fields.url );
	if ( normalizedUrl ) {
		csl.URL = normalizedUrl;
	}

	if ( /^\d{4}$/u.test( normalizeFieldValue( fields.year ) ) ) {
		csl.issued = {
			'date-parts': [ [ Number( normalizeFieldValue( fields.year ) ) ] ],
		};
	}

	// CSL `annote`, with `*Title*` as `<i>Title</i>`; validateAndSanitizeCsl()
	// cleans it or drops it.
	if ( typeof fields.annotation === 'string' && fields.annotation.trim() ) {
		csl.annote = annotationFromEditorText( fields.annotation );
	}

	return validateAndSanitizeCsl(
		setKeepTitleCase( csl, Boolean( fields.keepTitleCase ) )
	);
}

export async function createManualCitationFromCsl(
	csl,
	styleKey,
	options = {}
) {
	let formattedText = null;

	if ( ! options.deferFormatting ) {
		const { formatBibliographyEntry } = await import( './formatting/csl' );

		formattedText = await formatBibliographyEntry( csl, styleKey, {
			onFallback: options.onFormatFallback,
		} );
	}

	return {
		id: createCitationId(),
		csl,
		formattedText,
		displayOverride: null,
		inputFormat: 'manual',
		parseWarnings: [],
	};
}

export async function createManualCitation( fields, styleKey, options = {} ) {
	return createManualCitationFromCsl(
		buildManualCsl( fields ),
		styleKey,
		options
	);
}
