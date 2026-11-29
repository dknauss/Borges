import { parseFreeTextCitation } from './free-text-parser';

describe( 'parseFreeTextCitation', () => {
	it( 'returns null for empty or whitespace-only input', () => {
		expect( parseFreeTextCitation( '' ) ).toBeNull();
		expect( parseFreeTextCitation( '   \n\t' ) ).toBeNull();
	} );

	it( 'parses supported free-text book citations into CSL-JSON', () => {
		const citation = parseFreeTextCitation(
			'Amy J. Binder and Jeffrey L. Kidder, The Channels of Student Activism: How the Left and Right Are Winning (and Losing) in Campus Politics Today (University of Chicago Press, 2022), 117–18.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'book',
				title: 'The Channels of Student Activism: How the Left and Right Are Winning (and Losing) in Campus Politics Today',
				publisher: 'University of Chicago Press',
				issued: {
					'date-parts': [ [ 2022 ] ],
				},
				page: '117–18',
				author: [
					{
						given: 'Amy J.',
						family: 'Binder',
					},
					{
						given: 'Jeffrey L.',
						family: 'Kidder',
					},
				],
			},
			confidence: 'medium',
		} );
	} );

	it( 'parses sentence-style book citations with publisher and year', () => {
		const citation = parseFreeTextCitation(
			'Binder, Amy J., and Jeffrey L. Kidder. The Channels of Student Activism: How the Left and Right Are Winning (and Losing) in Campus Politics Today. University of Chicago Press, 2022.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'book',
				title: 'The Channels of Student Activism: How the Left and Right Are Winning (and Losing) in Campus Politics Today',
				publisher: 'University of Chicago Press',
				issued: {
					'date-parts': [ [ 2022 ] ],
				},
				author: [
					{
						given: 'Amy J.',
						family: 'Binder',
					},
					{
						given: 'Jeffrey L.',
						family: 'Kidder',
					},
				],
			},
			confidence: 'medium',
		} );
	} );

	it( 'parses supported free-text journal article citations into CSL-JSON', () => {
		const citation = parseFreeTextCitation(
			'Ada Smith, "Learning Blocks," Journal of WordPress Studies 12, no. 3 (2024): 117-134. https://doi.org/10.1234/example-doi'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'article-journal',
				title: 'Learning Blocks',
				'container-title': 'Journal of WordPress Studies',
				volume: '12',
				issue: '3',
				page: '117-134',
				DOI: '10.1234/example-doi',
				issued: {
					'date-parts': [ [ 2024 ] ],
				},
				author: [
					{
						given: 'Ada',
						family: 'Smith',
					},
				],
			},
			confidence: 'medium',
		} );
	} );

	it( 'parses Chicago journal citations with literal one-name authors and no issue', () => {
		const citation = parseFreeTextCitation(
			'Borges, “Labyrinths,” Journal of Examples 5 (1962): 1-9.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'article-journal',
				title: 'Labyrinths',
				'container-title': 'Journal of Examples',
				volume: '5',
				page: '1-9',
				issued: {
					'date-parts': [ [ 1962 ] ],
				},
				author: [
					{
						literal: 'Borges',
					},
				],
			},
			confidence: 'medium',
		} );
	} );

	it( 'parses sentence-style Chicago journal citations with inverted first author and inline DOI', () => {
		const citation = parseFreeTextCitation(
			'Dittmar, Emily L., and Douglas W. Schemske. “Temporal Variation in Selection Influences Microgeographic Local Adaptation.” American Naturalist 202, no. 4 (2023): 471–85. https://doi.org/10.1086/725865.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'article-journal',
				title: 'Temporal Variation in Selection Influences Microgeographic Local Adaptation',
				'container-title': 'American Naturalist',
				volume: '202',
				issue: '4',
				page: '471–85',
				DOI: '10.1086/725865',
				issued: {
					'date-parts': [ [ 2023 ] ],
				},
				author: [
					{
						given: 'Emily L.',
						family: 'Dittmar',
					},
					{
						given: 'Douglas W.',
						family: 'Schemske',
					},
				],
			},
			confidence: 'medium',
		} );
	} );

	it( 'parses sentence-style Chicago journal citations without a DOI', () => {
		const citation = parseFreeTextCitation(
			'Dittmar, Emily L., and Douglas W. Schemske. “Temporal Variation in Selection Influences Microgeographic Local Adaptation.” American Naturalist 202, no. 4 (2023): 471–85.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'article-journal',
				title: 'Temporal Variation in Selection Influences Microgeographic Local Adaptation',
				'container-title': 'American Naturalist',
				volume: '202',
				issue: '4',
				page: '471–85',
				issued: {
					'date-parts': [ [ 2023 ] ],
				},
				author: [
					{
						given: 'Emily L.',
						family: 'Dittmar',
					},
					{
						given: 'Douglas W.',
						family: 'Schemske',
					},
				],
			},
			confidence: 'medium',
		} );
	} );

	it( 'parses listed co-authors in comma-separated Chicago journal citations with et al.', () => {
		const citation = parseFreeTextCitation(
			'Snyder, Carl D., Manuel Bedrossian, Casey Barr, et al. “Extant Life Detection Using Label-Free Video Microscopy in Analog Aquatic Environments.” PLOS ONE 20, no. 3 (2025): e0318239. https://doi.org/10.1371/journal.pone.0318239.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'article-journal',
				title: 'Extant Life Detection Using Label-Free Video Microscopy in Analog Aquatic Environments',
				'container-title': 'PLOS ONE',
				volume: '20',
				issue: '3',
				page: 'e0318239',
				DOI: '10.1371/journal.pone.0318239',
				issued: {
					'date-parts': [ [ 2025 ] ],
				},
				author: [
					{
						given: 'Carl D',
						family: 'Snyder',
					},
					{
						given: 'Manuel',
						family: 'Bedrossian',
					},
					{
						given: 'Casey',
						family: 'Barr',
					},
					{
						literal: 'et al.',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	it( 'parses APA journal citations with multiple inverted authors and a doi: URL form', () => {
		const citation = parseFreeTextCitation(
			'Ginsberg, J. P., Ayers, E., Burriss, L., & Powell, D. A. (2008). Discriminative delay Pavlovian eye-blink conditioning in veterans with and without post-traumatic stress disorder. Journal of Anxiety Disorders, 22, 809-823. https://doi:10.1016/j.janxdis.2007.08.009'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'article-journal',
				title: 'Discriminative delay Pavlovian eye-blink conditioning in veterans with and without post-traumatic stress disorder',
				'container-title': 'Journal of Anxiety Disorders',
				volume: '22',
				page: '809-823',
				DOI: '10.1016/j.janxdis.2007.08.009',
				issued: {
					'date-parts': [ [ 2008 ] ],
				},
				author: [
					{
						family: 'Ginsberg',
						given: 'J. P.',
					},
					{
						family: 'Ayers',
						given: 'E.',
					},
					{
						family: 'Burriss',
						given: 'L.',
					},
					{
						family: 'Powell',
						given: 'D. A',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	it( 'falls back from uneven APA author parts to heuristic author parsing', () => {
		const citation = parseFreeTextCitation(
			'Ginsberg, J. P., Ayers (2008). Heuristic title. Journal of Examples, 22, 10-11.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'article-journal',
				title: 'Heuristic title',
				'container-title': 'Journal of Examples',
				volume: '22',
				page: '10-11',
				issued: {
					'date-parts': [ [ 2008 ] ],
				},
				author: [
					{
						family: 'Ginsberg',
						given: 'J. P',
					},
					{
						literal: 'Ayers',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	it( 'parses APA-style book citations with publisher-only tails', () => {
		const citation = parseFreeTextCitation(
			"Ginsberg, J. P. (2009). The war comes home: Washington's battle against America's veterans. University of California Press."
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'book',
				title: "The war comes home: Washington's battle against America's veterans",
				publisher: 'University of California Press',
				issued: {
					'date-parts': [ [ 2009 ] ],
				},
				author: [
					{
						family: 'Ginsberg',
						given: 'J. P',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	it( 'parses APA-style corporate-author book citations with perioded publishers', () => {
		const citation = parseFreeTextCitation(
			'United States. Congress. House Committee on Foreign Affairs. Subcommittee on the Middle East and South Asia. (2007). Working in a war zone: Post traumatic stress disorder in civilians returning from Iraq. G.P.O.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'book',
				title: 'Working in a war zone: Post traumatic stress disorder in civilians returning from Iraq',
				publisher: 'G.P.O',
				issued: {
					'date-parts': [ [ 2007 ] ],
				},
				author: [
					{
						literal:
							'United States. Congress. House Committee on Foreign Affairs. Subcommittee on the Middle East and South Asia',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	it.each( [
		[ 'Ph.D. diss.', 'Ph.D. diss.' ],
		[ 'PhD dissertation', 'PhD dissertation' ],
		[ 'Master’s thesis', 'Master’s thesis' ],
	] )(
		'keeps a dissertation genre as written (%s), abbreviation period included (#307)',
		( genre, expected ) => {
			const citation = parseFreeTextCitation(
				`Lopez, Maria. “Citation Practices in Digital Humanities.” ${ genre }, University of Toronto, 2019.`
			);

			expect( citation?.csl ).toMatchObject( {
				type: 'thesis',
				genre: expected,
				publisher: 'University of Toronto',
			} );
		}
	);

	it( 'parses Chicago-style dissertation citations with institutional and database tails', () => {
		const citation = parseFreeTextCitation(
			'Blajer de la Garza, Yuna. “A House Is Not a Home: Citizenship and Belonging in Contemporary Democracies.” PhD diss., University of Chicago, 2019. ProQuest (13865986).'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'thesis',
				title: 'A House Is Not a Home: Citizenship and Belonging in Contemporary Democracies',
				genre: 'PhD diss.',
				publisher: 'University of Chicago',
				issued: {
					'date-parts': [ [ 2019 ] ],
				},
				medium: 'ProQuest (13865986)',
				author: [
					{
						family: 'Blajer de la Garza',
						given: 'Yuna',
					},
				],
			},
			confidence: 'medium',
		} );
	} );

	it( 'parses webpage citations with invalid effective dates without an issued date', () => {
		const citation = parseFreeTextCitation(
			'Google. “Privacy Policy.” Effective Nonsense. https://policies.google.com/privacy.'
		);

		expect( citation ).toMatchObject( {
			csl: {
				type: 'webpage',
				title: 'Privacy Policy',
				URL: 'https://policies.google.com/privacy',
				author: [
					{
						literal: 'Google',
					},
				],
			},
			confidence: 'low',
		} );
		expect( citation.csl.issued ).toBeUndefined();
	} );

	it( 'ignores trailing punctuation-only sentence tails', () => {
		const citation = parseFreeTextCitation(
			'Smith, Ada. Example Title. Example Press, 2024. ...'
		);

		expect( citation ).toMatchObject( {
			csl: {
				type: 'book',
				title: 'Example Title',
				publisher: 'Example Press',
				issued: {
					'date-parts': [ [ 2024 ] ],
				},
				author: [
					{
						given: 'Ada',
						family: 'Smith',
					},
				],
			},
			confidence: 'medium',
		} );
		expect( citation.csl ).not.toHaveProperty( 'medium' );
		expect( citation.csl ).not.toHaveProperty( 'URL' );
	} );

	it( 'returns null for unsupported free-text citations', () => {
		expect(
			parseFreeTextCitation( 'This input is not a parseable citation.' )
		).toBeNull();
	} );

	it.each( [
		'., “Broken Chapter,” in Container, ed. Jane Editor (Example Press, 2024).',
		'Ada Smith. “Broken Chapter.” In Container without an editor.',
		'Ada Smith. “Broken Chapter.” In Container, edited by Jane Editor without publication.',
		'. “Broken Chapter.” In Container, edited by Jane Editor. Example Press, 2024.',
		'., Title (Example Press, 2024).',
		'., eds. Edited Collection. Example Press, 2024.',
		'. “A House Is Not a Home.” PhD diss., University of Chicago, 2019.',
		'. “The Muchness.” Review of Book, by Mary Gabriel. New York Times, October 8, 2023.',
		'Ada Smith, “Seasonal Learning,” Journal of Examples, Monsoon 2024, 12-18.',
		'. “Title.” https://example.com/page.',
	] )(
		'returns null for malformed supported-shape citation %#',
		( input ) => {
			expect( parseFreeTextCitation( input ) ).toBeNull();
		}
	);

	it( 'parses semicolon-delimited journal authors as a lower-confidence heuristic match', () => {
		const citation = parseFreeTextCitation(
			'Ada Smith; Jane Scholar; Chris Editor, "Learning Blocks," Journal of WordPress Studies 12, no. 3 (2024): 117-134.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'article-journal',
				title: 'Learning Blocks',
				'container-title': 'Journal of WordPress Studies',
				volume: '12',
				issue: '3',
				page: '117-134',
				issued: {
					'date-parts': [ [ 2024 ] ],
				},
				author: [
					{
						given: 'Ada',
						family: 'Smith',
					},
					{
						given: 'Jane',
						family: 'Scholar',
					},
					{
						given: 'Chris',
						family: 'Editor',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	it( 'parses simple webpage citations as a lower-confidence heuristic match', () => {
		const citation = parseFreeTextCitation(
			'OpenAI, “Responses API,” https://platform.openai.com/docs/api-reference/responses.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'webpage',
				title: 'Responses API',
				URL: 'https://platform.openai.com/docs/api-reference/responses',
				author: [
					{
						literal: 'OpenAI',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	it( 'parses organization-authored webpage citations with site names and effective dates', () => {
		const citation = parseFreeTextCitation(
			'Google. “Privacy Policy.” Privacy & Terms. Effective November 15, 2023. https://policies.google.com/privacy.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'webpage',
				title: 'Privacy Policy',
				'container-title': 'Privacy & Terms',
				URL: 'https://policies.google.com/privacy',
				issued: {
					'date-parts': [ [ 2023, 11, 15 ] ],
				},
				author: [
					{
						literal: 'Google',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	it( 'parses organization-authored webpage citations with last-modified dates', () => {
		const citation = parseFreeTextCitation(
			'Wikimedia Foundation. “Wikipedia: Manual of Style.” Last modified December 19, 2023, at 21:54 (UTC). https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'webpage',
				title: 'Wikipedia: Manual of Style',
				URL: 'https://en.wikipedia.org/wiki/Wikipedia:Manual_of_Style',
				issued: {
					'date-parts': [ [ 2023, 12, 19 ] ],
				},
				author: [
					{
						literal: 'Wikimedia Foundation',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	it( 'parses organization-authored webpage citations with accessed dates', () => {
		const citation = parseFreeTextCitation(
			'Yale University. “About Yale: Yale Facts.” Accessed March 8, 2022. https://www.yale.edu/about-yale/yale-facts.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'webpage',
				title: 'About Yale: Yale Facts',
				URL: 'https://www.yale.edu/about-yale/yale-facts',
				accessed: {
					'date-parts': [ [ 2022, 3, 8 ] ],
				},
				author: [
					{
						literal: 'Yale University',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	describe( 'webpage dates (#294)', () => {
		const URL =
			'https://clinicalgenome.org/site/assets/files/3635/clingen_vcep_protocol_version_11_november2023-1.pdf';

		it( 'reads a last sentence of "Month YYYY" as the issued date, not the site name', () => {
			const citation = parseFreeTextCitation(
				`ClinGen. "ClinGen Variant Curation Expert Panel Protocol, Version 11." November 2023. ${ URL }`
			);

			expect( citation ).toEqual( {
				csl: {
					type: 'webpage',
					title: 'ClinGen Variant Curation Expert Panel Protocol, Version 11',
					URL,
					issued: { 'date-parts': [ [ 2023, 11 ] ] },
					author: [ { literal: 'ClinGen' } ],
				},
				confidence: 'low',
			} );
		} );

		it.each( [
			[ 'November 15, 2023', [ 2023, 11, 15 ] ],
			[ '15 November 2023', [ 2023, 11, 15 ] ],
			[ 'November 2023', [ 2023, 11 ] ],
			[ '2023', [ 2023 ] ],
		] )(
			'reads a bare "%s" sentence as the issued date',
			( date, parts ) => {
				const citation = parseFreeTextCitation(
					`ClinGen. “Protocol.” ${ date }. ${ URL }`
				);

				expect( citation.csl.issued ).toEqual( {
					'date-parts': [ parts ],
				} );
				expect( citation.csl[ 'container-title' ] ).toBeUndefined();
			}
		);

		it.each( [
			[ 'November 15, 2023', [ 2023, 11, 15 ] ],
			[ '15 November 2023', [ 2023, 11, 15 ] ],
			[ 'November 2023', [ 2023, 11 ] ],
			[ '2023', [ 2023 ] ],
		] )(
			'splits "Site, %s" into the site name and the issued date',
			( date, parts ) => {
				const citation = parseFreeTextCitation(
					`ClinGen. “Protocol.” Clinical Genome Resource, ${ date }. ${ URL }`
				);

				expect( citation.csl ).toMatchObject( {
					'container-title': 'Clinical Genome Resource',
					issued: { 'date-parts': [ parts ] },
				} );
			}
		);

		it( 'reads "Accessed Month YYYY" as the accessed date', () => {
			const citation = parseFreeTextCitation(
				`ClinGen. “Protocol.” Clinical Genome Resource. Accessed November 2023. ${ URL }`
			);

			expect( citation.csl ).toMatchObject( {
				'container-title': 'Clinical Genome Resource',
				accessed: { 'date-parts': [ [ 2023, 11 ] ] },
			} );
			expect( citation.csl.issued ).toBeUndefined();
		} );

		it( 'reads "Effective Month YYYY" as the issued date', () => {
			const citation = parseFreeTextCitation(
				`Google. “Privacy Policy.” Effective November 2023. https://policies.google.com/privacy.`
			);

			expect( citation.csl.issued ).toEqual( {
				'date-parts': [ [ 2023, 11 ] ],
			} );
		} );

		it( 'keeps a site name that only looks like a date', () => {
			const citation = parseFreeTextCitation(
				`NASA. “Mission Overview.” Mars 2030. https://example.org/mars`
			);

			expect( citation.csl[ 'container-title' ] ).toBe( 'Mars 2030' );
			expect( citation.csl.issued ).toBeUndefined();
		} );

		it( 'rejects an impossible day', () => {
			const citation = parseFreeTextCitation(
				`ClinGen. “Protocol.” 40 November 2023. ${ URL }`
			);

			expect( citation.csl.issued ).toBeUndefined();
		} );
	} );

	it( 'parses organization-authored social media citations as webpages with literal authors', () => {
		const citation = parseFreeTextCitation(
			'Chicago Manual of Style. “Is the world ready for singular they? We thought so back in 1993.” Facebook, April 17, 2015. https://www.facebook.com/ChicagoManual/posts/10152906193679151.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'webpage',
				title: 'Is the world ready for singular they? We thought so back in 1993',
				'container-title': 'Facebook',
				URL: 'https://www.facebook.com/ChicagoManual/posts/10152906193679151',
				issued: {
					'date-parts': [ [ 2015, 4, 17 ] ],
				},
				author: [
					{
						literal: 'Chicago Manual of Style',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	it( 'parses season-based Chicago journal citations', () => {
		const citation = parseFreeTextCitation(
			'Ada Smith, “Seasonal Learning,” Journal of Examples, Spring 2024, 12-18.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'article-journal',
				title: 'Seasonal Learning',
				'container-title': 'Journal of Examples',
				page: '12-18',
				issued: {
					'date-parts': [ [ 2024 ] ],
				},
				author: [
					{
						given: 'Ada',
						family: 'Smith',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	it( 'parses Chicago-style review citations', () => {
		const citation = parseFreeTextCitation(
			'Jacobs, Alexandra. “The Muchness of Madonna.” Review of Madonna: A Rebel Life, by Mary Gabriel. New York Times, October 8, 2023.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'review-book',
				title: 'The Muchness of Madonna',
				'reviewed-title': 'Madonna: A Rebel Life',
				'reviewed-author': [
					{
						given: 'Mary',
						family: 'Gabriel',
					},
				],
				'container-title': 'New York Times',
				issued: {
					'date-parts': [ [ 2023, 10, 8 ] ],
				},
				author: [
					{
						given: 'Alexandra',
						family: 'Jacobs',
					},
				],
			},
			confidence: 'medium',
		} );
	} );

	it( 'treats APA-like volume/page citations as journal articles, not generic articles', () => {
		expect(
			parseFreeTextCitation(
				'Einstein, A. (1905). the true about tree (Vol. 322, pp. 891–921).'
			)
		).toMatchObject( {
			csl: {
				type: 'article-journal',
				title: 'the true about tree',
				volume: '322',
				page: '891–921',
			},
			confidence: 'low',
		} );
	} );

	it( 'parses simple chapter citations as a lower-confidence heuristic match', () => {
		const citation = parseFreeTextCitation(
			'Amy J. Binder and Jeffrey L. Kidder, “Student Politics and Institutional Change,” in The Channels of Student Activism, ed. Carla Reyes (University of Chicago Press, 2022), 117–18.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'chapter',
				title: 'Student Politics and Institutional Change',
				'container-title': 'The Channels of Student Activism',
				editor: [
					{
						given: 'Carla',
						family: 'Reyes',
					},
				],
				publisher: 'University of Chicago Press',
				page: '117–18',
				issued: {
					'date-parts': [ [ 2022 ] ],
				},
				author: [
					{
						given: 'Amy J.',
						family: 'Binder',
					},
					{
						given: 'Jeffrey L.',
						family: 'Kidder',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	it( 'parses sentence-style chapter citations with edited by phrasing', () => {
		const citation = parseFreeTextCitation(
			'Doyle, Kathleen. “The Queen Mary Psalter.” In The Book by Design: The Remarkable Story of the World’s Greatest Invention, edited by P. J. M. Marks and Stephen Parkin. University of Chicago Press, 2023.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'chapter',
				title: 'The Queen Mary Psalter',
				'container-title':
					'The Book by Design: The Remarkable Story of the World’s Greatest Invention',
				editor: [
					{
						given: 'P. J. M.',
						family: 'Marks',
					},
					{
						given: 'Stephen',
						family: 'Parkin',
					},
				],
				publisher: 'University of Chicago Press',
				issued: {
					'date-parts': [ [ 2023 ] ],
				},
				author: [
					{
						given: 'Kathleen',
						family: 'Doyle',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	it( 'parses sentence-style chapter citations with trailing page ranges', () => {
		const citation = parseFreeTextCitation(
			'Doyle, Kathleen. “The Queen Mary Psalter.” In The Book by Design, edited by P. J. M. Marks. University of Chicago Press, 2023, 21-25.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'chapter',
				title: 'The Queen Mary Psalter',
				'container-title': 'The Book by Design',
				editor: [
					{
						given: 'P. J. M.',
						family: 'Marks',
					},
				],
				publisher: 'University of Chicago Press',
				page: '21-25',
				issued: {
					'date-parts': [ [ 2023 ] ],
				},
				author: [
					{
						given: 'Kathleen',
						family: 'Doyle',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	it( 'parses sentence-style edited book citations into editor-based CSL', () => {
		const citation = parseFreeTextCitation(
			'Marks, P. J. M., and Stephen Parkin, eds. The Book by Design: The Remarkable Story of the World’s Greatest Invention. University of Chicago Press, 2023.'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'collection',
				title: 'The Book by Design: The Remarkable Story of the World’s Greatest Invention',
				editor: [
					{
						given: 'P. J. M.',
						family: 'Marks',
					},
					{
						given: 'Stephen',
						family: 'Parkin',
					},
				],
				publisher: 'University of Chicago Press',
				issued: {
					'date-parts': [ [ 2023 ] ],
				},
			},
			confidence: 'medium',
		} );
	} );

	it( 'parses sentence-style books with text editions, page ranges, and URLs', () => {
		expect(
			parseFreeTextCitation(
				'Smith, Ada. Example Title. Revised ed. Example Press, 2026, 12-15. https://example.com/book.'
			)
		).toEqual( {
			csl: {
				type: 'book',
				title: 'Example Title',
				edition: 'Revised',
				publisher: 'Example Press',
				issued: {
					'date-parts': [ [ 2026 ] ],
				},
				page: '12-15',
				URL: 'https://example.com/book',
				author: [
					{
						given: 'Ada',
						family: 'Smith',
					},
				],
			},
			confidence: 'medium',
		} );
	} );

	it( 'parses sentence-style books with editions and database/platform tails', () => {
		expect(
			parseFreeTextCitation(
				'Borel, Brooke. The Chicago Guide to Fact-Checking. 2nd ed. University of Chicago Press, 2023. EBSCOhost.'
			)
		).toEqual( {
			csl: {
				type: 'book',
				title: 'The Chicago Guide to Fact-Checking',
				edition: '2',
				publisher: 'University of Chicago Press',
				issued: {
					'date-parts': [ [ 2023 ] ],
				},
				medium: 'EBSCOhost',
				author: [
					{
						given: 'Brooke',
						family: 'Borel',
					},
				],
			},
			confidence: 'medium',
		} );

		expect(
			parseFreeTextCitation(
				'Roy, Arundhati. The God of Small Things. Random House, 2008. Kindle.'
			)
		).toEqual( {
			csl: {
				type: 'book',
				title: 'The God of Small Things',
				publisher: 'Random House',
				issued: {
					'date-parts': [ [ 2008 ] ],
				},
				medium: 'Kindle',
				author: [
					{
						given: 'Arundhati',
						family: 'Roy',
					},
				],
			},
			confidence: 'medium',
		} );
	} );

	it( 'parses sentence-style books with URL tails and place-year publication data', () => {
		expect(
			parseFreeTextCitation(
				'Kurland, Philip B., and Ralph Lerner, eds. The Founders’ Constitution. University of Chicago Press, 1987. https://press-pubs.uchicago.edu/founders/.'
			)
		).toEqual( {
			csl: {
				type: 'collection',
				title: 'The Founders’ Constitution',
				editor: [
					{
						given: 'Philip B.',
						family: 'Kurland',
					},
					{
						given: 'Ralph',
						family: 'Lerner',
					},
				],
				publisher: 'University of Chicago Press',
				issued: {
					'date-parts': [ [ 1987 ] ],
				},
				URL: 'https://press-pubs.uchicago.edu/founders/',
			},
			confidence: 'medium',
		} );

		expect(
			parseFreeTextCitation(
				'Melville, Herman. Moby-Dick; or, The Whale. New York, 1851. https://melville.electroniclibrary.org/moby-dick-side-by-side.'
			)
		).toEqual( {
			csl: {
				type: 'book',
				title: 'Moby-Dick; or, The Whale',
				'publisher-place': 'New York',
				issued: {
					'date-parts': [ [ 1851 ] ],
				},
				URL: 'https://melville.electroniclibrary.org/moby-dick-side-by-side',
				author: [
					{
						given: 'Herman',
						family: 'Melville',
					},
				],
			},
			confidence: 'medium',
		} );
	} );

	it( 'parses APA-like journal review citations with volume, issue, and DOI', () => {
		const citation = parseFreeTextCitation(
			'King, B. G. (2025). Amy J. Binder and Jeffrey L. Kidder. The Channels of Student Activism: How the Left and Right Are Winning (and Losing) in Campus Politics Today BinderAmy J.KidderJeffrey L.The Channels of Student Activism: How the Left and Right Are Winning (and Losing) in Campus Politics Today. University of Chicago Press, 2022. 224 pp. $25, paper. Administrative Science Quarterly, 71(1). https://doi.org/10.1177/00018392251368878'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'article-journal',
				title: 'Amy J. Binder and Jeffrey L. Kidder. The Channels of Student Activism: How the Left and Right Are Winning (and Losing) in Campus Politics Today BinderAmy J.KidderJeffrey L.The Channels of Student Activism: How the Left and Right Are Winning (and Losing) in Campus Politics Today. University of Chicago Press, 2022. 224 pp. $25, paper',
				'container-title': 'Administrative Science Quarterly',
				volume: '71',
				issue: '1',
				DOI: '10.1177/00018392251368878',
				issued: {
					'date-parts': [ [ 2025 ] ],
				},
				author: [
					{
						given: 'B. G',
						family: 'King',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	it( 'parses low-confidence APA-like citations with only title, volume, and pages', () => {
		const citation = parseFreeTextCitation(
			'Einstein, A. (1905). the true about tree (Vol. 322, pp. 891–921).'
		);

		expect( citation ).toEqual( {
			csl: {
				type: 'article-journal',
				title: 'the true about tree',
				volume: '322',
				page: '891–921',
				issued: {
					'date-parts': [ [ 1905 ] ],
				},
				author: [
					{
						given: 'A',
						family: 'Einstein',
					},
				],
			},
			confidence: 'low',
		} );
	} );

	describe( 'labelled articles in styles the parser does not read', () => {
		it.each( [
			[
				'MLA',
				'Hayes, Tom. “William Blake’s Androgynous Ego-Ideal.” ELH, vol. 71, no. 1, 2004, pp. 141-65.',
			],
			[
				'an article title quoted inside a book title',
				'Andrews, Victor L. "Captive Finance Companies," Harvard Business Review, Volume 42 (July-August, 1964).',
			],
			[
				'a second ABNT author read as the title',
				'BERNARD, Paul. TROUVE, Simone. Sémiologie psychiatrique. Paris : MASSON, 1997. 259 p.',
			],
			[
				'a page range read as the publisher',
				'J. P. Callan, "Document Filtering With Inference Networks," Proceedings of SIGIR, 262-269, 1996.',
			],
		] )(
			'declines %s instead of returning a wrong record',
			( _, input ) => {
				expect( parseFreeTextCitation( input ) ).toBeNull();
			}
		);

		it( 'reads the ABNT one with the ABNT pattern, not as a book', () => {
			expect(
				parseFreeTextCitation(
					'SMITH, João. Estudo das coisas. Revista de Coisas, v. 12, n. 3, p. 34-43, 2001.'
				)?.csl
			).toMatchObject( {
				type: 'article-journal',
				title: 'Estudo das coisas',
				'container-title': 'Revista de Coisas',
				volume: '12',
				issue: '3',
				page: '34-43',
			} );
		} );

		it( 'reads the IEEE ones with the IEEE pattern, not as books', () => {
			expect(
				parseFreeTextCitation(
					'A. B. Smith and C. D. Jones, "A study of things," IEEE Trans. Softw. Eng., vol. 12, no. 3, pp. 34–43, 2001.'
				)?.csl
			).toMatchObject( {
				type: 'article-journal',
				title: 'A study of things',
				'container-title': 'IEEE Trans. Softw. Eng.',
				volume: '12',
				issue: '3',
			} );
			expect(
				parseFreeTextCitation(
					'“citation.” Schema.org. Accessed: Oct. 27, 2026. [Online]. Available: https://schema.org/citation'
				)?.csl
			).toMatchObject( {
				type: 'webpage',
				title: 'citation',
				'container-title': 'Schema.org',
				URL: 'https://schema.org/citation',
			} );
		} );

		it( 'keeps a book whose title names a volume', () => {
			expect(
				parseFreeTextCitation(
					'Karl Marx, Capital, vol. 1 (Penguin, 1976), 125.'
				)?.csl
			).toMatchObject( {
				type: 'book',
				title: 'Capital, vol. 1',
				publisher: 'Penguin',
			} );
		} );
	} );

	describe( 'list numbering', () => {
		const book =
			'Binder, Amy J., and Jeffrey L. Kidder. The Channels of Student Activism. University of Chicago Press, 2022.';

		it.each( [ '[1] ', '12. ', '3) ', '(40) ' ] )(
			'ignores a leading "%s"',
			( prefix ) => {
				expect( parseFreeTextCitation( book ) ).not.toBeNull();
				expect( parseFreeTextCitation( prefix + book ) ).toEqual(
					parseFreeTextCitation( book )
				);
			}
		);
	} );

	describe( 'Chicago "Place: Publisher" publication data', () => {
		it( 'splits the place from the publisher before a URL tail', () => {
			expect(
				parseFreeTextCitation(
					'Illich, Ivan. Limits to Medicine. London: Boyars, 1976. https://archive.org/details/limitstomedicine00illi'
				)?.csl
			).toEqual( {
				type: 'book',
				title: 'Limits to Medicine',
				'publisher-place': 'London',
				publisher: 'Boyars',
				issued: { 'date-parts': [ [ 1976 ] ] },
				URL: 'https://archive.org/details/limitstomedicine00illi',
				author: [ { given: 'Ivan', family: 'Illich' } ],
			} );
		} );

		it( 'keeps a colon that does not split as the place', () => {
			const csl = parseFreeTextCitation(
				'Doe, Jane. A Title. [s.l.]: 2 vols, 1990. https://example.com/a-title'
			)?.csl;

			expect( csl ).toMatchObject( {
				'publisher-place': '[s.l.]: 2 vols',
			} );
			expect( csl ).not.toHaveProperty( 'publisher' );
		} );

		it( 'splits the place from the publisher without a URL', () => {
			expect(
				parseFreeTextCitation(
					'Ostrom, Elinor. Governing the Commons. Cambridge: Cambridge University Press, 1990.'
				)?.csl
			).toMatchObject( {
				type: 'book',
				'publisher-place': 'Cambridge',
				publisher: 'Cambridge University Press',
			} );
		} );

		it( 'splits the place from the publisher in a parenthesized note', () => {
			expect(
				parseFreeTextCitation(
					'Elinor Ostrom, Governing the Commons (Cambridge: Cambridge University Press, 1990), 12.'
				)?.csl
			).toMatchObject( {
				'publisher-place': 'Cambridge',
				publisher: 'Cambridge University Press',
			} );
		} );

		it( 'keeps a publisher without a place whole', () => {
			const csl = parseFreeTextCitation(
				'Ostrom, Elinor. Governing the Commons. Cambridge University Press, 1990.'
			)?.csl;

			expect( csl ).toMatchObject( {
				publisher: 'Cambridge University Press',
			} );
			expect( csl ).not.toHaveProperty( 'publisher-place' );
		} );

		it( 'keeps a place without a publisher as the place', () => {
			const csl = parseFreeTextCitation(
				'Melville, Herman. Moby-Dick. New York, 1851. https://example.org/moby-dick'
			)?.csl;

			expect( csl ).toMatchObject( { 'publisher-place': 'New York' } );
			expect( csl ).not.toHaveProperty( 'publisher' );
		} );
	} );
} );
