# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- **Full footnote forms for Chicago and OSCOLA.** The next step toward footnote citations ([#243](https://github.com/dknauss/Borges/issues/243)): the two notes styles can now format the full note a footnote gives the first time it cites a work, with its page or other pinpoint, in each style's own form. Chicago: “Ivan Illich, *Tools for Conviviality* (Harper & Row, 1973), 12”, names in natural order, publication facts in parentheses, and an article's page after the colon, “*Journal of Library Systems* 27, no. 2 (2020): 100”. OSCOLA 5: “HLA Hart, *The Concept of Law* (3rd edn, OUP 2012) 135”, initials without full stops, a comma before the pinpoint after an article's first page or a statute's title, and no full stop at the end. For developers, `POST /bibliography/v1/format` takes `"layout": "citation"` and an optional `locators` list for the notes styles (other styles get `400`), and its response names the `layout`. Existing requests, cached bibliographies, and saved blocks are unchanged. The editor starts using the full forms when **Cite** learns to insert footnotes, in a later change.

### Fixed

- **Jetpack Search results no longer show bibliography data.** On sites with Jetpack Search, result excerpts could show the bibliography's structured data instead of the post's prose, such as `"author":[{"@type":"Person","name":"Ivan Illich",…`, or, for posts saved before 1.12.0, the Cite / Export panel's “Cite / Export Copy citation RIS CSL-JSON BibTeX BibLaTeX”, because Jetpack's indexer keeps the text inside `<script>` elements. Borges now removes the JSON-LD and CSL-JSON scripts, COinS, and Cite / Export panel and data from each bibliography block in the copies of posts that Jetpack Sync sends to WordPress.com (`includes/jetpack-search.php`, on the `jetpack_sync_before_enqueue_jetpack_sync_save_post`, `jetpack_sync_before_enqueue_jetpack_published_post`, and `jetpack_sync_before_send_jetpack_full_sync_posts` filters), the same parts email and feeds already leave out. The saved post and the published page, including the structured data search engines read, are unchanged. Posts already indexed are cleaned when they are next saved; to clean them all at once, run a full sync of posts with `wp jetpack sync start --modules=posts`. The `bibliography_builder_clean_jetpack_sync` filter turns it off. ([#290](https://github.com/dknauss/Borges/issues/290))

- **OSCOLA citations use OSCOLA's short form.** **Cite** gave OSCOLA posts the Chicago short note, “Hart, *The Concept of Law*, 135”, which OSCOLA never uses. An OSCOLA citation is now the author's surname with the pinpoint after a space, “Hart 135”, as OSCOLA 5 writes it: no comma, and a leading “p.” or “pp.” dropped. Two or three authors are joined “Hart and Honoré” and “A, B and C”, more than three give “A and others”; a case is cited by its name in italics (its short title, when the record has one), “*Donoghue v Stevenson* 580”; an Act or statutory instrument by its title and year, with a comma before the section, “Human Rights Act 1998, s 6”. This is the first step toward footnote citations for Chicago and OSCOLA ([#243](https://github.com/dknauss/Borges/issues/243)): the editor can now work out which note first cites a work, for OSCOLA's “Hart (n 1) 140”, though footnotes themselves come in a later release. Existing OSCOLA citations keep their text until you choose **Update citations** in the bibliography's *Citations in this post* panel, which counts them as out of date and rewrites them; a surname you linked by hand in another style (“as Hart argues”) is still left alone. The Playground demo's OSCOLA example adds a paragraph that cites four of its sources.

## [1.23.0] - 2026-11-30

### Added

- **Annotations can set titles in italics.** An annotation was plain text, so a book named in a note (“builds on *The Human Condition*”) printed in roman, against every style's rule that titles are italic. In the Annotation field, put a title between asterisks, `*The Human Condition*`, and it prints in italics under the entry, in the editor, and in email. It is stored as `<i>The Human Condition</i>`, CSL-JSON's own rich-text italics, so CSL-JSON keeps it, BibTeX and BibLaTeX write `\textit{…}` (which imports back as italics), and RIS gets the plain words. Pasted CSL-JSON and BibTeX annotations keep their `<i>`, `<em>`, and `\textit{}` italics; all other markup is still stripped. An asterisk next to a space, letter, or digit (`* * *`, `2*3*4`) stays as typed. Saved blocks are unchanged: no stored annotation held `<i>` before. ([#323](https://github.com/dknauss/Borges/pull/323))

- **ABNT and OSCOLA citations paste as text.** Borges already formatted both styles but could not read them back, so a pasted ABNT or OSCOLA citation with no DOI got the "Paste a DOI, PMID…" notice, or worse, came back as a book with "17. ed. Rio de Janeiro: Paz e Terra" as its publisher. ABNT citations (`FREIRE, Paulo. Pedagogia do oprimido. 17. ed. Rio de Janeiro: Paz e Terra, 1987.`) now read as books, chapters, articles (`v. 27, n. 2, p. 97-111, abr. 2020`), theses, preprints, magazine articles, software, and web pages (`Disponível em:`, `Acesso em:`), with surnames in capitals written back as names (Paulo Freire) and Portuguese month abbreviations read as dates. OSCOLA secondary sources (`Hart HLA, Punishment and Responsibility (OUP 1968)`, `Endicott TAO, ‘The Impossibility of the Rule of Law’ (1999) 19 OJLS 1`) read as books, articles, chapters, newspaper articles, encyclopedia entries, theses, preprints, and web pages, in the bibliography's name form or the footnote's (`HLA Hart`). In an OSCOLA bibliography, pasted lines that end in a page number or an access date now become one entry each instead of being joined into one. Each style's reader runs first in its own bibliography, and an ABNT surname in capitals sends a citation to the ABNT reader in any bibliography. Cases, legislation, treaties, and reviews are still declined. Like the other formatted-citation readers, these mark each entry for review. On the plugin's test lists they recover every detail the styles print in the 12-work list and all but one in the 36-work list, and on 7,846 labelled references from AnyStyle they read 30 more with no new wrong titles. The Playground demo's formatted-citation samples add one of each. ([#231](https://github.com/dknauss/Borges/issues/231)) ([#320](https://github.com/dknauss/Borges/pull/320))

- **DOIs for datasets and software resolve.** Borges asked only Crossref for a DOI's metadata, so a DOI registered with DataCite, which covers most datasets, software releases, and repository deposits (every Zenodo record, figshare, Dryad, many university repositories), failed with "Couldn't parse the DOI." When Crossref has no record for a DOI, the editor now asks DataCite through a new editor-only REST route, `GET /bibliography/v1/datacite?doi=…` (`edit_posts`), which calls DataCite's fixed content negotiation host and caches the answer like the other resolvers. Crossref stays first, and only its "not found" falls through, so DOIs it holds resolve exactly as before. The route keeps DataCite's CSL as sent, except that organizations sent as a bare family name (“The pandas development team”) become one name, the DOI is stored in lowercase, and the subject keywords, license, and abstract are dropped. The Playground demo's DOI samples add a Dryad dataset and a Zenodo software release. The readme's External Services section lists DataCite. ([#321](https://github.com/dknauss/Borges/pull/321))

### Changed

- **Annotations are set off from their citations.** In an annotated bibliography an annotation printed in the same size and color as its citation, so the note ran on as if it were more of the reference. Annotations now follow the usual annotated-bibliography convention: each stays a block of its own under the citation, lined up with its wrapped lines, a step smaller (0.9em), in a quieter color (the text color at 72%, so it works on light and dark backgrounds), and in roman type, since italics in a bibliography mark titles. The rule sits under `:where()` like the heading's centering, so a theme's own `.bibliography-builder-annotation` rule overrides it without `!important`. The editor shows annotations the same way, and email output gets the smaller size inline. Saved blocks are unchanged. ([#322](https://github.com/dknauss/Borges/pull/322))

### Fixed

- **Confirmations no longer make the list jump.** After an action, its confirmation (“Moved … to position 2 of 5.”, “Copied citation.”, “Fields saved.”, “Added 3 citations.”, “Style changed to APA 7.”) was a black box at the top of the citation list, out of view when you were working further down, and when it went five seconds later the list moved up by its height and the scroll jumped back. Confirmations now appear in the editor’s own snackbar area at the bottom of the screen, as WordPress’s do (“Post updated.”), where they are always in view, take no room in the block, and are announced to screen readers. Warnings and errors that need reading, such as an import with skipped duplicates or a field that needs fixing, stay next to the add form and never disappear on a timer. The hints shown when an edit starts are now help text in the edit form (“Press Enter to save or Escape to cancel.”, and a one-line description on the field-by-field form) instead of a notice above the list, so starting an edit no longer pushes the list down. ([#316](https://github.com/dknauss/Borges/pull/316))

- **Sentence case keeps the words a reference manager protects.** APA 7, Harvard, IEEE, and Vancouver printed `title = {The Muchness of {Madonna}}` as “The muchness of madonna”, because the BibTeX import dropped the inner braces and the CSL sanitizers dropped Zotero’s `<span class="nocase">`, so the name was lowercased like any other word. Braces around a word or phrase in a BibTeX `title`, `subtitle`, `booktitle`, or `booksubtitle` now import as that span, CSL-JSON pastes keep it, and sentence case leaves the words inside it alone: “The muchness of Madonna”. Braces that belong to a command (`\textit{…}`, `{\"O}`) and braces around a whole title, which Mendeley adds to every title, protect nothing. The span is the only markup a title keeps; display, COinS, JSON-LD, microformats, RIS, plain text, and the editor’s title field show the plain title, CSL-JSON keeps the span, and BibTeX export writes braces back. Zotero’s built-in BibTeX export braces every capitalized word after the first, so titles imported from it keep title case in these styles, as LaTeX would print them; Zotero’s CSL-JSON protects only the words Zotero marks; a new readme FAQ points Zotero users to it, or to Better BibTeX, for sentence case. Saved blocks are unchanged: entries imported earlier lost their braces, so paste them again to protect those words. ([#314](https://github.com/dknauss/Borges/pull/314))

## [1.22.0] - 2026-11-29

### Changed

- **Borges requires PHP 8.1 or later.** PHP 7.4 and 8.0 are end-of-life and get no security fixes. The plugin header, `readme.txt`, and `composer.json` (`require.php`) now declare 8.1, PHPCompatibility checks against 8.1, and the runtime matrix drops its PHP 7.4 cell: pull requests test Apache with PHP 8.1 and WordPress 6.4 in its place, and pushes to `main` run ten cells, from PHP 8.1 through 8.5. Sites below PHP 8.1 stay on 1.21.0, since WordPress does not offer an update whose `Requires PHP` is above the server's. The reusable citeproc-php renderer drops its `setAccessible()` branch for PHP below 8.1. ([#305](https://github.com/dknauss/Borges/pull/305))

- **New WordPress.org banner, icon, and favicon.** A quieter "Folio" design replaces the handwritten-signature banner: BORGES in Cormorant Garamond letterspaced over the tagline "Structured bibliographies and inline citations in any style." in EB Garamond Italic, beside three book spines in ink and oxblood on warm paper. `npm run assets:brand` (`scripts/build_brand_assets.py`) builds the banners, the square icon (SVG, 128, 256, and 512px), and a favicon set. The old art and its scripts are archived in `docs/design/archive/original-art/`, which never ships or deploys. ([#298](https://github.com/dknauss/Borges/pull/298))

- **The WordPress.org readme is rewritten for end users.** The description, installation steps, and FAQ now speak to people adding bibliographies to posts rather than to developers, and the listing screenshots are retaken. ([#303](https://github.com/dknauss/Borges/pull/303))

- **A link pasted on its own opens Manual Entry.** A plain link, such as a PDF (`https://clinicalgenome.org/…/clingen_vcep_protocol_version_11_november2023-1.pdf`) or a web page whose address holds no DOI, arXiv ID, or catalog or archive.org record, used to get the general "Paste a DOI, PMID…" notice and stay in the box. Now Manual Entry opens as a webpage with the URL filled in, and a notice says that a link alone has no title, author, or date and asks for the title. An unfinished Manual Entry draft is never replaced: the link then stays in the paste box with that explanation. A link pasted beside other citations gets that explanation as its own error. Borges does not fetch the link: reading a remote PDF would mean calling any host a user pastes (where every lookup today calls a fixed one), and PDF metadata is rarely good enough to cite. The Playground demo's Manual Entry note shows it. ([#293](https://github.com/dknauss/Borges/issues/293))

- **Clearer help text.** Help text in the block settings, the field editor, and manual entry says “display,” not “print,” for what appears on screen. The Annotation field now reads: “A note about this citation, shown under it when ‘Show annotations’ is on. Leave a blank line between paragraphs. The note is saved with the citation’s data, so CSL-JSON and BibTeX exports include it even when annotations are hidden.” It uses the toggle’s exact label and says what the note belongs to. ([#306](https://github.com/dknauss/Borges/pull/306))

### Fixed

- **The editor stays with the entry you click.** Clicking an entry, or its Copy, Edit, Edit fields, Delete, or Move buttons, made the editor seem to jump to the top of the block: selecting the block shows the paste box above the list, and starting an edit shows a notice there, so the entry slid down, often out of view. The entry you click now stays where it was on screen while the block changes around it; after a delete, the next entry takes its place. Scrolling ends the hold at once. ([#306](https://github.com/dknauss/Borges/pull/306))

- **The “Editing” label no longer overlaps an entry’s number.** In numbered styles (IEEE, Vancouver), “Editing: Roe 2018” was drawn over the “6.”, because the label inherited the entry’s hanging indent. ([#306](https://github.com/dknauss/Borges/pull/306))

- **Reviews print the work they review.** A `review` or `review-book` entry went through each style's journal form, so no style printed its `reviewed-title` or `reviewed-author`, and Chicago dropped the day of a newspaper review: `Jacobs, Alexandra. “The Muchness of Madonna.” New York Times (October 2023).` Every bundled style now has a review form: Chicago's `Review of *Madonna: A Rebel Life*, by Mary Gabriel.` before the periodical, with a newspaper review's full date (`*New York Times*, October 8, 2023`); APA 7's `[Review of the book *Madonna: A rebel life*, by M. Gabriel]` after the review's title, with the full date for a newspaper review; MLA 9's `Review of *Madonna: A Rebel Life*, by Mary Gabriel.`; and a plain `review of *Title*, by Author` in Harvard, IEEE, Vancouver, and OSCOLA, and `Resenha da obra de:` in ABNT, whose manuals give no review form. A review in a journal keeps the journal form. A review with no reviewed author ends at the title, with no dangling `by`. The reviewed title is italicized, and APA, Harvard, and Vancouver print it in sentence case. A new deprecation keeps blocks saved by 1.21.0 valid. The editor and the REST write routes share the formatter, so both are fixed; saved entries change when they are next formatted. ([#308](https://github.com/dknauss/Borges/issues/308))

- **Sentence case keeps the names of well-known places.** APA 7, Harvard, IEEE, and Vancouver printed Borges's "The Library of Babel" as "The library of babel", because a capital alone cannot tell a proper noun from an ordinary word, and the list of words that keep their capitals had no cities or places. It now has about a hundred: world capitals and major cities (London, Paris, Kyoto, Toronto, Chicago) and places of history and legend (Babel, Babylon, Troy, Carthage, Eden, Atlantis). Names that are also common words (Reading, Bath, Nice, Mobile, Phoenix) stay off the list. People's names still need the entry's "Keep title capitalization as entered" checkbox, and the `bibliography_builder_sentence_case_proper_nouns` filter adds a site's own words. The formatter's cache keys include a hash of the list, so affected entries reformat; saved entries change when they are next formatted. The Playground demo's IEEE example adds the Borges chapter. ([#304](https://github.com/dknauss/Borges/pull/304))

- **Software entries print their version and access date.** A `software` entry went through each style's book form, so its `version` was dropped in every style, and an undated online entry printed "n.d." with no access date (and, in Chicago, IEEE, Vancouver, and ABNT, no URL). Every bundled style now has a software form from its manual: APA 7's `Title (Version 1.0) [Computer software]`, Chicago's `Version 1.0` with "Accessed …" in place of "n.d.", Cite Them Right's `[Computer program]`, *Citing Medicine*'s `[computer program]`, and the version element in MLA 9, IEEE, OSCOLA, and ABNT. The editor and the REST write routes share the formatter, so both are fixed; saved entries change when they are next formatted. ([#299](https://github.com/dknauss/Borges/pull/299))

- **A pasted webpage citation keeps its date when the date has no day.** In `ClinGen. "ClinGen Variant Curation Expert Panel Protocol, Version 11." November 2023. https://…`, the "November 2023" became the website's name and the entry had no year, because `parseWebpageCitation()` read only the "November 15, 2023" form. A last sentence that is only a date ("November 15, 2023", "15 November 2023", "November 2023", or "2023") is now the entry's date, and the same forms work after a site name ("Clinical Genome Resource, November 2023"), `Accessed`, and `Effective`. Month names must be written out, so a site called "Mars 2030" keeps its name. The Playground demo's formatted citations include the ClinGen example. ([#294](https://github.com/dknauss/Borges/issues/294))

- **No more PHP 8.5 deprecation notices from formatting.** On PHP 8.5 (WordPress Playground now runs 8.5), each `/format` request logged thousands of notices for `ReflectionProperty::setAccessible()` and `SplObjectStorage::attach()`/`contains()` from the reusable citeproc-php renderer. It no longer calls `setAccessible()`, a no-op since PHP 8.1, and uses `offsetSet()`/`offsetExists()`. Four notices remain, once per request, from citeproc-php 2.7.1 itself ([pkp/citeproc-php#203](https://github.com/pkp/citeproc-php/issues/203)); see `docs/external-eccentricities.md`. The runtime matrix adds Apache with PHP 8.5 and latest WordPress. ([#302](https://github.com/dknauss/Borges/pull/302))

- **A dissertation's genre keeps its period.** "PhD diss., University of Chicago" was stored as `PhD diss` and printed as "PhD diss, University of Chicago" in every style. A genre ending in an abbreviation ("diss.", "Ph.D.") now keeps its period; other genres are trimmed as before. ([#307](https://github.com/dknauss/Borges/issues/307))

- **CSL-JSON pasted among other citations imports as CSL-JSON.** A CSL-JSON item or array separated from other citations by blank lines was read as free text, so the JSON itself became a title. It now imports the same way as when it is pasted alone, and JSON that is not CSL-JSON gets the same notice and stays in the form. ([#309](https://github.com/dknauss/Borges/issues/309))

### Internal

- **A plain `npm ci` installs the dependencies.** It failed on a clean checkout, because `eslint-plugin-import`, `-jsx-a11y`, and `-react` (pulled in by `@wordpress/eslint-plugin`) declare peer ranges that end at ESLint 9, and the repo uses ESLint 10. CI always passed `--legacy-peer-deps`. A new `.npmrc` makes that the default, so local installs resolve the same way as CI; `.distignore` keeps it out of the plugin. ([#300](https://github.com/dknauss/Borges/pull/300))

## [1.21.0] - 2026-11-09

### Added

- **Storybook for the editor components** (development only). `npm run storybook` shows the structured citation editor, the reorder controls, the editor notices, the heading alignment menu, and the repeated-authors setting in their different states, such as a journal article, a book, and manual entry, or each style's repeated-author choices, without a WordPress site. `npm run test:storybook` builds it and renders every story in Chromium, failing on an error or an axe accessibility violation; CI runs it in the a11y job, and on `main` deploys the checked build to GitHub Pages (the README's Storybook badge, https://dknauss.github.io/Borges/storybook/). Nothing ships in the plugin: the release ZIP copies only its runtime files. See `docs/storybook.md`.

### Changed

- **Heading alignment moved to the block toolbar.** The "Heading Alignment" sidebar setting from 1.20.0 is now an "Align heading" menu in the block toolbar, where core blocks such as Heading and Paragraph keep text alignment, which also shortens the block's sidebar. It shows while the block has a visible heading and offers the same two choices, Center (the default) and Start. Only the control moved: the setting is still stored as `headingAlign`, saved markup is unchanged, and the write routes, read routes, and `wp borges list` work as before. Core's `typography.textAlign` support was considered and not used, since it would store the alignment differently and its support key has changed names across the WordPress versions Borges supports.

### Fixed

- **Bibliographies sent by email no longer show bullets.** WordPress.com and Jetpack newsletters build their emails from the saved post, without the block's stylesheet or the plugin's email filters, so unordered bibliographies arrived as bulleted lists with a 40px indent. Saved unordered lists (every style except the numbered IEEE and Vancouver, and each of OSCOLA's tables) now carry `style="list-style:none;padding-left:0;margin-left:0"` inline. WordPress.com's email renderer puts its own list styles first, so these win: no bullets, flush left. Numbered lists keep their numbers. On the web nothing changes, since the stylesheet already sets the same, and the `<li>`s carry no inline style, so the hanging indent is the site's to set. The PHP save port, used by the write routes, writes the same markup. Existing posts keep valid blocks through a deprecation and pick up the change when next saved in the editor; until then, email and feeds the site sends itself (`bibliography_builder_portable_markup()`) add the same style to their lists.

## [1.20.0] - 2026-11-09

### Added

- **Repeated authors setting.** A new block setting, "Repeated authors" (`repeatedAuthorMark`), chooses how an entry by the same authors as the entry before it begins. MLA 9 and OSCOLA 5 blocks can write the names out instead of using their marks; Chicago blocks can use the 17th edition's 3-em dash (`———.`), and ABNT blocks NBR 6023:2002's underscore line (`______.`), for writers and journals that still ask for them. Screen readers hear the names, and copied text and exports keep them. Existing blocks save exactly as before. The write routes' settings `PATCH`, the read routes, the abilities, and `wp borges list` carry the setting. ([#242](https://github.com/dknauss/Borges/issues/242))
- **Harvard citations can be pasted as text.** A Harvard reference with no DOI or other identifier, in the Cite Them Right form Borges's Harvard style prints, is now read into its fields: journal articles, books (with edition and place), chapters in edited books, conference papers, arXiv preprints, encyclopedia entries, and web pages with or without an author, along with their `Available at:` links and access dates. Before, every Harvard reference got the "Paste a DOI…" notice. Pasting into a Harvard bibliography tries the Harvard reading first; in other styles it is tried after the others, so APA citations (with a full stop after the year) are read as before. Like APA, these show "Check the fields before publishing" under the entry. ([#231](https://github.com/dknauss/Borges/issues/231))
- **IEEE and Vancouver citations can be pasted as text.** IEEE references (initials-first names such as "C. R. Harris", quoted titles, `vol.`, `no.`, `pp.`, `[Online]. Available:` links and `Accessed:` dates) and Vancouver references (names such as "Harris CR", `Journal. 2020;585(7825):357-62.`, `In:` chapters, `[Internet]` pages with `[cited …]` dates, `Available from:` links, and PMIDs) with no identifier are now read into their fields: journal articles, books with edition, place, and editors, chapters, conference papers, preprints, theses (IEEE), encyclopedia entries, and web pages. Vancouver's shortened page ranges are written out ("357-62" is stored as 357-362, which the style shortens again). As with Harvard, pasting into an IEEE or Vancouver bibliography tries that style first, these entries ask you to check the fields, and the list numbers ("[1]", "1.") are dropped. ([#231](https://github.com/dknauss/Borges/issues/231))

### Changed

- **The bibliography heading is centered again, with a Heading Alignment setting.** APA 7, MLA 9, Chicago, Turabian, and ABNT all center the reference list heading, so it is centered by default once more, including in bibliographies saved by 1.19.x. A new block setting, "Heading Alignment" (`headingAlign`), sets it back to the start of the line (left in left-to-right languages), in line with the entries and a theme's section headings, as 1.19.0 had it. The centered default uses `:where()` around the block wrapper, so it has the specificity of one class and a theme can set its own alignment with any rule on `.bibliography-builder-heading` (Bad Sector keeps it start-aligned this way); the setting's Start keeps the full selector, so a choice made on the block still wins. Saved markup is unchanged unless you choose Start, so existing blocks stay valid without a deprecation. Email and feed output follow the setting, and an `<h2>`–`<h6>` heading now carries its alignment inline too. The write routes' settings `PATCH`, the read routes, and `wp borges list` carry the setting.
- **Clearer "Citations in this post" panel.** It now says "in-text citations", "out of date with the current style or numbering", and "edited by hand" instead of code-side terms; with no citations yet it says where Cite is (the block toolbar's More menu); and the checkbox, now "Also update citations I edited by hand", says that your wording will be replaced. The update notice says "hand-edited" to match. ([#269](https://github.com/dknauss/Borges/pull/269))

### Fixed

- **`POST /bibliography/v1/format` says when a request sends no citations.** A body without a `cslItems` list (a misspelled key, an empty body, or a value that isn't a list) used to get `200` with no entries, which looked the same as a bibliography with nothing to format. It now gets `400` (`bibliography_builder_formatter_missing_items`) naming the key. `items`, the name the write routes and abilities use, is accepted as an alias, and an empty `cslItems` list still returns `200`. The route's parameters now show in the REST index. The editor always sends `cslItems`, so it is unaffected. ([#272](https://github.com/dknauss/Borges/issues/272))
- **The "Try the current main build" Playground demo no longer fails with "Could not download required files".** Its blueprint fetched the main build's ZIP through Playground's CORS proxy, which sometimes stalls. CI now also deploys that ZIP to GitHub Pages, which sends CORS headers, and the Main build and write-API blueprints install it from there directly. See `docs/playground-main-preview-hosting.md`.
- **PubMed and PubMed Central records print cleanly.** Names NCBI sends as bare initials now get their periods ("Zhao, C, and KG Claeys" reads "Zhao, C., and K. G. Claeys" in Chicago; "Kristien G" becomes "Kristien G."), an issue sent as "Pt 8" prints as "8", and a journal title with an NLM subtitle ("Brain : a journal of neurology") prints as the journal names itself ("Brain") when the record's short title says so. The cleanup runs once, as the record arrives, in the `GET /pmid` and `GET /pmcid` routes (cached records included) and in the editor, so REST clients get the same record. Entries already in a bibliography are unchanged; paste the PMID again to refresh one. ([#270](https://github.com/dknauss/Borges/issues/270), [#271](https://github.com/dknauss/Borges/issues/271))
- **Pasted citations the editor can't read are turned away instead of read wrongly.** A labelled journal article in IEEE, ABNT, or MLA form ("vol. 12, no. 3, pp. 34–43") pasted with no DOI was read as a book, with the volume and issue in its title and the page range as its publisher. ABNT and MLA ones now get the "Paste a DOI…" notice, as other citations the editor doesn't read do, and IEEE ones are read as articles (see Added). A numbered entry ("[1] …", "12. …") is read without its number, which used to end up in the first author's name. Citations read by the parser's less certain patterns (chapters, web pages, APA-style books and articles, and articles with "et al." or semicolon-separated authors) now show "Read from pasted text without an identifier. Check the fields before publishing." under the entry and count toward the import notice's "Review N imported records"; editing the entry's fields clears it. ([#231](https://github.com/dknauss/Borges/issues/231))

## [1.19.1] - 2026-11-09

### Changed

- The `readme.txt` changelog lists 1.10.0 onward and links to this file for earlier versions. At 5,202 words it was over wordpress.org's 5,000-word limit, so the plugin page was silently cutting off the oldest entries.

### Fixed

- **OSCOLA tables of legislation and treaties print titles in roman.** The short titles of Acts and statutory instruments and the names of treaties were italicized in their tables; OSCOLA 5 leaves them roman, as it does case names in the table of cases. OSCOLA blocks saved by 1.17.0 through 1.19.0 still open without a validation error and switch to roman the next time they are saved. ([#246](https://github.com/dknauss/Borges/issues/246))
- **OSCOLA statutory instruments keep their SI number.** A `regulation` printed only its title; it now reads "Air Navigation Order 2016, SI 2016/765" (OSCOLA 5 §2.5). Saved entries keep their text until they are formatted again, for example by switching the style or editing the entry. ([#247](https://github.com/dknauss/Borges/issues/247))
- **JSON-LD author names keep their particles.** A person's `name` in the structured data left out a name particle, so "Sérgio Buarque de Holanda" read "Sérgio Buarque Holanda" and "Ludwig van Beethoven" read "Ludwig Beethoven". As the page renders, `name` now carries the given name, particles, family name, and suffix as the entry shows them, and `familyName` keeps a non-dropping particle ("van Beethoven"); editors and translators get the same. Published posts are corrected without being re-saved, and the saved markup is unchanged. ([#248](https://github.com/dknauss/Borges/issues/248))
- After **Update citations**, the "Citation style changed" snackbar is dismissed, so it no longer sits beside the result still saying citations use the old style.

## [1.19.0] - 2026-11-06

### Added

- **In-text and margin citations.** A new **Cite** control in the rich-text toolbar links a short citation in any paragraph, heading, list item, or quote to an entry in a bibliography on the same post, so it works in a theme's margin-note paragraph style (a sidenote or gloss) as well as in running text. It lists every entry of every bibliography in the post, searchable by author, year, or title, with an optional page or other locator. The short form follows the bibliography's style: a Chicago short note ("Illich, *Tools for Conviviality*, 12") for Chicago notes and OSCOLA, "(Illich 1973, 12)" for author-date styles ("(Illich 12)" in MLA), and "[2]" for IEEE and Vancouver. The citation is a plain link to the entry's `#ref-…` anchor, so it works with no script on the page and survives WordPress's HTML filtering for every role; it is ordinary post text you can edit after inserting it. Selected text can be kept as the link text or replaced. The bibliography block's saved markup is unchanged. A link breaks if its entry is deleted (even if pasted again) or its block is duplicated, since those entries get new IDs; style changes, re-sorting, and edits keep them.

  Citations can be brought up to date after a style change. Each citation saves its page, chapter, or section as `data-locator`, and the Cite popover fills it in again when reopened. The bibliography's sidebar gains a "Citations in this post" panel that counts the citations pointing at it and has an **Update citations** button; changing the style also offers **Update citations** in a notice. The update rewrites every citation the editor wrote, in any block, nested ones included, in the current style and numbering, keeping its locator, as one step you can undo. Citations you reworded are left alone unless you tick "Also replace citations I reworded". Citations made before this change have no saved locator; it is read back from their text when it matches a short form, and saved. Citations whose entry is gone are left alone and counted. With two citations side by side ("[1][2]"), updating or removing one no longer changes the other.

- **Annotated bibliographies.** The entry editor and manual entry gain an "Annotation" field for your own note on a work: what it argues, why it matters, how you used it. Paragraphs are separated by a blank line, and the note is stored as plain text in the entry's CSL `annote` variable ("reader's notes about the item content" in CSL 1.0.2), so editing it never resets a hand-edited display line. A new block setting, "Show annotations" (off by default), prints each note under its entry as one `<p class="bibliography-builder-annotation">` per paragraph, indented to line up with the entry's wrapped lines, and also in newsletters and feeds. Notes stay out of the copied citation text, plain-text copies, COinS, and JSON-LD. CSL-JSON keeps `annote`, BibTeX writes `annote`, BibLaTeX `annotation`, and RIS an `N1` line (in the per-entry Cite / Export RIS only while notes are shown). BibTeX `annote` and BibLaTeX `annotation` import as annotations with their paragraphs kept, as does `annote` in pasted CSL-JSON; RIS `N1` stays a note and abstracts stay abstracts. With the setting off, or with no annotations, a block saves exactly what it did before, so existing blocks need no deprecation. Annotations are part of the entry's data, so the CSL-JSON and BibTeX exports carry them even while they are hidden. The REST read model, the write routes, and `wp borges list` gain `showAnnotations`.

- **Microformats for each entry.** As a page renders, each bibliography entry becomes an `h-cite`, so IndieWeb tools (webmention receivers, readers, and other microformats parsers) read the bibliography as a list of citations: its title, each author as an `h-card` (with an ORCID iD as its link), the date to the precision the record has, the DOI as `https://doi.org/…`, the URL, the journal or book it is in, and the publisher. The values sit in hidden `<data>` elements, so the visible entry and what screen readers announce are unchanged. Published posts get it without being re-saved, and feeds and email leave it out. The new `bibliography_builder_enrich_microformats` filter turns it off.

- **Journal abbreviations in the RIS export.** The per-entry Cite / Export RIS and the bibliography's RIS download now carry a record's journal abbreviation (CSL `container-title-short`, or Zotero's `journalAbbreviation`) as a `J2` line after the journal's full title, where Zotero, Mendeley, and EndNote read it. A record without one has no `J2` line.

- **Sentence case in Harvard.** Cite Them Right asks for titles with only the first word and proper nouns capitalized, the subtitle included ("Cite them right: the essential referencing guide"), so Harvard now prints titles of works and of the book a chapter is in the way APA and Vancouver do, from a converted copy; journal names keep their capitals, and the stored title never changes. The "Keep title capitalization as entered" checkbox covers the proper nouns the conversion can't recognize. Existing blocks keep their stored text until their entries are next formatted.

### Changed

- **Full citation records in Yoast SEO's graph.** With Yoast SEO, the Article's (or WebPage's) schema.org `citation` now carries each cited work's whole record, the same one the bibliography's `ItemList` has: authors, DOI, ISBN, journal, volume, pages, publisher, and `sameAs` links. It used to carry only the type, `@id`, and title, and Yoast's schema aggregator and NLWeb (both the crawler and its WordPress plugin's MCP answers) read only Yoast's graph, so a local trace with nine works found 12 of 78 field values reached them; now all 78 do. Yoast's script grows accordingly (7.6 KB to about 29 KB on the test page). The `bibliography_builder_yoast_citation_records` filter returns to the short references when it returns false. Rank Math and the WebPage node Borges prints without an SEO plugin keep the short references.

- **The bibliography heading is start-aligned.** It was centered by the block's stylesheet, which sat oddly above left-aligned entries and next to a theme's left-aligned section headings. The editor preview and the email output follow. A heading you had styled yourself is unaffected.

- The Cite / Export RIS change alters saved markup for entries with a journal abbreviation, so the block gains a deprecation for the 1.18.0 shape (`tests/fixtures/deprecations/v18-deprecated.html`). Existing blocks stay valid.
- MLA's repeated-author hyphens, OSCOLA's double em dash, and OSCOLA's date order for one author's works are now set per style in `includes/styles.json` (`repeatedAuthors`, `chronologicalAuthors`), which the editor and the PHP port of `save()` both read, instead of being written into the code by style name. Output is unchanged.
- The Playground demo page now has one example bibliography per citation style (nine, adding Chicago Author-Date, MLA 9, Harvard, Vancouver, OSCOLA with its tables of primary sources, and ABNT), and each names the block settings it shows: per-entry Cite / Export, every machine-readable output on and off, heading levels from Paragraph to H4 and an empty heading, and a block font size. The Cite / Export example links straight to its place on the published page. The paste samples add RIS records and a CSL-JSON document, so every input format is there to try.

### Fixed

- **Citations in Yoast SEO graphs built outside the page request.** Borges adds the cited works to Yoast's Article (or WebPage) piece as schema.org `citation`, but it looked the post up from the main query, so a graph Yoast built for another caller came without them. NLWeb's WordPress plugin is one such caller: it asks Yoast for each post's graph (`YoastSEO()->meta->for_post()`) to answer agents over MCP, and its answers carried no citations. Borges now reads the post from the context Yoast passes with each piece. The page's own JSON-LD and Yoast's schema aggregator were not affected. The `bibliography_builder_json_ld_page_url` filter gains the post as a second argument.

## [1.18.0] - 2026-11-01

### Added

- **OSCOLA repeated authors.** In an OSCOLA bibliography, one author's works now come oldest first, then by title within a year, and after the first of them the author's name becomes a double em dash, as OSCOLA 5 §1.7 asks: "—— Punishment and Responsibility (OUP 1968)". Works the author wrote with others follow, by co-author, with the dash for the first author only ("—— and Honoré AM, Causation in the Law (OUP 1959)"). Screen readers hear the name, as with MLA's hyphens. The dash is saved as two U+2014 characters, which WordPress's typography filter leaves alone. It applies only when the entries start with the name exactly as OSCOLA writes it, so manual display text and anything in doubt keep the full name.
- **Journal abbreviations in IEEE and Vancouver.** Both manuals cite a journal article by the journal's abbreviated title, and now Borges does too when the record has one (CSL `container-title-short`): IEEE prints it as stored ("J. Libr. Syst."), Vancouver without periods, as NLM writes them ("J Libr Syst"). A record without one prints the full title, as before. The abbreviation comes from the source when it supplies one (CrossRef and PubMed records, an RIS `J2`, a BibLaTeX `shortjournal`, or Zotero's `journalAbbreviation` in pasted CSL-JSON); Borges does not look it up. A new "Journal abbreviation" field in the entry editor sets it by hand. It is italicized where the full title would be.
- **Sentence case in APA, Vancouver, and IEEE.** All three manuals print the titles of articles and books in sentence case ("The origin of species: A new look"), but CrossRef and most imports supply title case. The formatter now converts a copy of the title for these styles; the stored title is never changed, so switching the block to Chicago or MLA brings the capitals back, and the JSON-LD, COinS, and exports keep the title as entered. APA and Vancouver convert the titles of works and of the book a chapter appears in, but not journal names, proceedings (a conference's name), legal sources, or software; IEEE converts only the titles it quotes (articles, chapters, papers) and leaves book titles in title case; Vancouver lowercases the first word after a colon, as NLM does. Acronyms, words with inner capitals (DNA, COVID-19, iPhone, McCarthy), "I" and its contractions, and single capitals (vitamin A) keep their capitals, a title already in sentence case is left alone, and so is one whose CSL `language` is not English. Languages and nationalities, countries and continents, Canadian provinces and territories, US states, months, and days keep their capitals ("The making of the English working class", "Vaccination in Alberta and British Columbia"), and a site can add its own words with the `bibliography_builder_sentence_case_proper_nouns` filter. Names that are also common words (May, March, Turkey, China) are left out of that list. Any other proper noun that reads like an ordinary word cannot be told apart ("Darwin and Wallace" prints as "Darwin and wallace"), so the entry editor and manual entry gain a "Keep title capitalization as entered" checkbox, stored in the entry's CSL `custom` object. Existing blocks keep their stored text until their entries are next formatted.
- **Server-Timing on the formatter route.** `POST /bibliography/v1/format` (editors only) now reports where its time goes: WordPress before the route, sanitizing, cache lookups (with how many entries the caches answered), rendering, cache writes, and the whole callback. Browser developer tools show it, and `scripts/time-format-route.sh` adds `server_p50_ms` and `wp_p50_ms` to its lines (`SERVER_TIMING=1` prints each header), so a slow round trip on a real host can be split into Borges, WordPress, and the network.

### Changed

- The bibliography heading takes its size and weight from the theme's headings, so a "Sources" h3 matches the theme's other h3s, such as a "Notes" heading above it. It was set to 1.25em at weight 600, which no theme's headings matched. It stays centred, and the block's Typography panel still sets its size.
- List indents use logical properties (`padding-inline-start`, `inset-inline-start`). Right-to-left sites already got mirrored indents from the generated `-rtl.css`; now a right-to-left bibliography on a left-to-right site (a block or container with `dir="rtl"`) indents from the right too.
- The changes above alter saved markup for OSCOLA lists with two works by one author, for author-date lists with two undated works by one author, and for entries whose title is in their text in another case but not marked italic (`save()` now looks for a title without regard to case when it is not there as stored), so the block gains a deprecation for the 1.17.0 shape (`tests/fixtures/deprecations/v17-deprecated.html`). Existing blocks stay valid.
- `tools/markup-value/results/2026-10-28.md` adds OpenAI's GPT-6.1 (through Codex) beside the Claude models, with its answers in `results/2026-10-28-codex/`.
- `tools/markup-value` scores Borges's own free-text parser beside AnyStyle (`npm run borges-parser`, and in `npm run sweep`), and `docs/free-text-parsing.md` records the comparison, what AnyStyle is, and why Borges doesn't run it.
- CI runs the three Playwright suites as parallel jobs that no longer wait for the Quality job, restores `node_modules`, the Playground CLI, Chromium, and WordPress downloads from cache, and cancels a pull request's superseded runs.
- **New bibliographies start with a real heading.** A newly inserted block's visible heading ("Works Cited", "References") is now an `<h2>`, so it appears in the page's heading outline where screen reader users navigate. It was a paragraph unless the author chose a level. Existing blocks keep what they were saved with, and the Heading Level setting can still set any block back to Paragraph or to H3–H6. A site can choose another level for new blocks with the `bibliography_builder_new_block_heading_level` filter (0 for a paragraph, or 2–6).

- **Citation links no longer carry `nofollow` or `noreferrer`.** Links in entries (a DOI, a URL) were saved with `rel="nofollow noopener noreferrer"`, which told search engines not to trust the works the author cites and hid each citation from the cited site's referrer logs. They now carry `rel="noopener"`. Already-saved posts get the new value as they render, so no deprecation is needed. A site that wants the old advice to search engines can return `'nofollow noopener'` from the new `bibliography_builder_citation_link_rel` filter (an empty string drops the attribute).
- **The bibliography is named by its visible heading.** When a block has a heading, the section's accessible name now comes from it through `aria-labelledby`, rather than a copy of the text in `aria-label`, so translation tools and screen readers see one name, not two. The heading gets an `id` built from the block's stable `bibliographyId`. A block with no heading, or one saved before it had an ID, keeps `aria-label`. Already-saved posts are upgraded as they render.

### Fixed

- Two undated works by the same author now sort by title in author-date styles (APA, Chicago author-date, Harvard, ABNT). The editor kept them in the order they were added while the PHP port of `save()` (write routes, bulk reformat, WP-CLI) sorted them by title, so a bibliography written through the REST API could differ from the one the editor saves.
- **Bibliography headings in newsletters and feeds.** The default heading ("Works Cited", "References") is a paragraph the block's stylesheet sets larger, semibold, and centered. Email clients and feed readers show posts without that stylesheet, so it read as plain body text. Email and feed output now carry the same styles inline and set the heading in bold. A heading level of H2–H6 is unchanged; email clients style those themselves.

## [1.17.0] - 2026-10-28

### Added

- **OSCOLA tables of primary sources.** An OSCOLA bibliography that cites cases, legislation, or treaties now lists them as OSCOLA 5 (§§1.6–1.7) asks: a table of cases, then legislation (statutory instruments after statutes), then treaties, then the bibliography of secondary sources. Each table has its own label, one level below the block heading, and the editor, plain-text exports, the write routes, and bulk reformat show the same tables. Case names in the table of cases stay roman, and "Re X" files under X. Existing OSCOLA blocks stay valid and take the new shape the next time they are edited; bibliographies of secondary sources alone, and every other style, are unchanged.
- **Cited works linked from the page on every site.** Without Yoast SEO or Rank Math, Borges now prints the page's own `WebPage` node with the cited works as schema.org `citation`, the link it already adds to those plugins' `Article`. The `bibliography_builder_link_page_citations` switch covers it, and the new `bibliography_builder_page_citation_node` filter can change or drop it.

### Changed

- **COinS says what kind of work each entry is.** Each COinS span now carries its OpenURL genre and the fields that format has room for, so Zotero's browser connector imports a chapter as a book section with its pages, a conference paper or report with its proceedings or report title, publisher, and place, a book with its edition, a journal article with its ISSN, and every entry with its URL. Editors and translators are still left out, since OpenURL has no place for them. Saved posts need no change; `bibliography_builder_enrich_coins` turns this off.
- **Encyclopedia and dictionary entries name their reference work** in the JSON-LD, as `isPartOf`, so a citation of a Britannica or Wikipedia entry keeps its container.

### Fixed

- **Google's Rich Results Test no longer marks bibliographies invalid.** It reads the bibliography's `ItemList` as a carousel, where a `ListItem` may carry `url` or `item` but not both. Entries now carry `item` alone; each work's `@id` still points at its entry when it has no DOI.
- **VoiceOver reads the bibliography as a list again.** Safari stops treating a list as a list when its markers are hidden, so VoiceOver read each entry as plain text, with no "list, 12 items" and no "7 of 12". The lists now carry `role="list"`, added as the block renders, so saved posts need no change ([#226](https://github.com/dknauss/Borges/issues/226)).
- **arXiv numbers print once in APA 7 and IEEE**, not as "arXiv:arXiv:1706.03762". The stored record and its exports keep the prefix; existing citations print correctly the next time they are formatted ([#224](https://github.com/dknauss/Borges/issues/224)).

### Internal

- The OSCOLA change adds a deprecation for the 1.16.0 markup (`src/deprecated.js`, `tests/fixtures/deprecations/v16-deprecated.html`).
- `tools/markup-value` builds its test pages from any corpus, style, and folder (`MV_CORPUS`, `MV_STYLE`, `MV_OUT`); `npm run sweep` measures every style; `corpus-marginalia.json` adds a real reference list of 36 works; real token counts (`o200k_base`) sit beside the estimate; `npm run parser` and `llm-baseline.mjs` score what AnyStyle and language models recover from the plain list; and COinS is read through Zotero's own OpenURL reader, field by field.

## [1.16.0] - 2026-10-28

### Added

- **RIS import.** Paste a reference manager's RIS export, a whole `.ris` file or single records, and each record imports as a citation. Records can sit in one paste with DOIs and formatted citations, and Zotero's CRLF line endings are fine. Borges reads RIS with `@citation-js/plugin-ris` (MIT, editor only), which follows the RIS specification as Zotero does; it also keeps a web page's `Y2` access date, which the plugin drops. Tested against Zotero 10 and Mendeley Reference Manager RIS exports in the reference-manager corpus, the sample library they were made from (checked against Zotero's own CSL JSON of it), and a round trip through Borges's RIS export.
- **`wp borges duplicates`.** A read-only report of repeated citations across the whole site, or in the posts you name: one row per later copy of a work in the same bibliography (what `wp borges deduplicate` would remove) and per work listed in two bibliographies of one post (which deduplicate leaves alone). It changes nothing, and follows the read commands' rules: no `--user` checks no capabilities, and `--user` skips posts that user cannot edit. See `docs/wp-cli.md`.

### Changed

- **Bulk deduplicate keeps every field.** Before it drops a later copy of a work, it copies any field the kept copy lacks, such as a DOI, pages, or a volume, into it, and formats that entry again. A field the kept copy has is never overwritten. Each removed entry lists what it gave in `mergedFields`, and `wp borges deduplicate` gains a `merged` column.
- Development dependencies refreshed to clear the `zod` (GHSA-mrhx-c7xc-m3w5), `qs`, `serialize-javascript`, `katex`, and `smol-toml` advisories. `@wordpress/scripts` moves from 31 to 37, which retires the interim `zod` override, and `tools/markup-value` moves to Lighthouse 13.5.0. None of them ship in the plugin.
- Build tooling: `@wordpress/scripts` 37 lints with ESLint 10, so the repo gains a flat `eslint.config.js` that keeps Jest's rules and globals for tests (the default now assumes Vitest), and `npm test` runs Jest through `wp-scripts test-unit-jest`. Catch bindings that were never read are dropped, JSDoc `Function` and `*` types are spelled out, and the visually hidden styles use `clip-path: inset(50%)` in place of the deprecated `clip`.
- Code style: JavaScript and JSON now follow the WordPress JavaScript coding standards' spacing inside parentheses and brackets (`foo( bar[ 0 ] )`). The repo formats with `wp-prettier`, the fork `@wordpress/scripts` uses, in place of upstream Prettier 2.8. The reformat changes only spaces and line breaks.
- **Containers in JSON-LD for magazines, newspapers, and the web.** As a page renders, a magazine or newspaper article's JSON-LD is now part of a schema.org `Periodical` (with its ISSN, volume, and issue, as journal articles already were), and a web page or blog post part of a `WebSite`, each named by the citation's container title. Before, those container titles were left out of the structured data ([#204](https://github.com/dknauss/Borges/issues/204)).
- **Conference papers in JSON-LD.** A conference paper is now part of its proceedings, a `Book`, rather than an `Event`, which schema.org's `isPartOf` does not accept. The conference itself, from the citation's event title and place, is linked through `recordedAt` ([#205](https://github.com/dknauss/Borges/issues/205)).
- **Every author and the PMID in COinS.** As a page renders, each entry's COinS span now lists every author after the first, in order, as `rft.au`, and a PubMed ID (`rft_id=info:pmid/…`), so Zotero's browser connector and other COinS readers import the whole author list. The first author keeps `rft.aulast` and `rft.aufirst` and is not repeated, which in Zotero listed it twice; when a later author shares its last name, every author is written as `rft.au` instead. Organizations and one-part names after the first author are written as `rft.au` with a trailing comma, so Zotero keeps them whole and in place (it moves every `rft.aucorp` name to the front). Checked against Zotero's own OpenURL reader (`tools/markup-value`, `npm run zotero`). The new `bibliography_builder_enrich_coins` filter turns this off ([#206](https://github.com/dknauss/Borges/issues/206)).

All three apply at render time, like the 1.13.0 JSON-LD enrichment: saved blocks are unchanged and stay valid, and published posts get the fields without being edited.

### Fixed

- **Titles with straight apostrophes are italicized.** A book title or journal name stored with a straight apostrophe or straight double quotes, such as "Ted Nelson's Computer Paradigm", now saves in italics. citeproc prints those marks curly (’ “ ”), so the stored title was not found in the formatted entry and stayed roman; titles are now matched with quotation marks folded, in `save()` and its PHP port alike. A saved bibliography stays valid and takes the italics the next time it is edited ([#192](https://github.com/dknauss/Borges/issues/192)).
- **BC years in CSL-JSON.** A pasted CSL-JSON date whose BC year is a string, as Better CSL JSON writes it (`"date-parts": [["-334"]]`), now imports as the integer -334, on the editor and REST sides alike. Before, the year was dropped: a year-only date was refused, and a full date kept only its month and day. Found in Better BibTeX's own export tests (the reference-manager corpus).
- **Years before 1000 in every style.** The formatter's library (citeproc-php) printed nothing for any year below 1000, so "Aristotle. *Politics*. 334 BCE." and Bede's 731 lost their dates. Such a date is now printed as its year alone, "334 BCE" (ABNT: "334 AEC"), "731", or "100–44 BCE" and "4 BCE–30 CE" for a range; month and day are left out. Saved bibliographies keep their stored text and pick this up the next time they are formatted.
- **Notes styles put a single author first.** In Chicago notes-bibliography and OSCOLA, a single-author work now sorts before co-authored works that begin with the same name, so "Gessner, Conrad" precedes "Gessner, Conrad, and Josias Simler", as CMOS 17th ed. 14.67–14.70 asks. Co-authored works then sort by their next author, and different authors who share a family name (Smith, Adam and Smith, John) sort by given name, not by title. This is the author-chain comparison author-date styles already used, in `save()` and its PHP port alike. A saved bibliography stays valid and takes the new order the next time it is edited ([#212](https://github.com/dknauss/Borges/issues/212)).
- **ABNT sorts titles without Portuguese leading articles.** A reference that opens with its title now files under the first word after O, A, Os, As, Um, Uma, Uns, or Umas, so "O Guarani" sorts under G, as ABNT's alphabetical-order standard NBR 6033 (§3.4, "Artigos iniciais") asks; English A, An, and The were already skipped, in every style. Same-author works with the same year are lettered in that order. Other styles are unchanged. A saved ABNT bibliography stays valid and takes the new order the next time it is edited.
- **Comments in JabRef files.** Pasting a whole `.bib` file that holds `@string`, `@comment`, or `@preamble` blocks no longer reports the plain-text comments between its entries as citations Borges couldn't read, or leaves them in the paste box. BibTeX ignores text outside entries, and JabRef keeps such comments in the files it saves. Pastes without those blocks still read text between entries as citations.
- **Thesis and report types from BibTeX.** A BibTeX `@mastersthesis`, `@phdthesis`, or `@techreport`, or a BibLaTeX `type` holding a standard type key such as `mathesis` or `patentde`, now imports with a readable genre ("Master's thesis", "PhD thesis", "technical report", "German patent"). Before, the bare key was stored, so a style that prints the genre showed "[mathesis]". Found in Zotero's own BibTeX export.
- **EndNote BibTeX without cite keys.** EndNote's BibTeX export can write entries with no key (`@article{` straight into the fields), and Mendeley writes `@misc{,` for an item without one. Borges couldn't read either; it now imports them, and export builds a key from the author and year.
- **Pasted XML exports.** Pasting an EndNote XML or Word bibliography XML file saved the markup as a free-text citation. Borges now says it can't read XML exports and suggests BibTeX or CSL JSON.
- **Place of publication from Mendeley BibTeX.** Mendeley Reference Manager writes the place into a nonstandard `city` field, which was dropped, so its books, chapters, and reports imported with no place. Borges now reads `city` when the entry has no `address` or `location`. Only field names count, never text inside a value, so a title such as "Why city = culture matters" imports unchanged, and a value that mentions `address =` does not block the place.

### Testing

- **Real reference-manager exports.** `src/lib/reference-manager-corpus.test.js` runs real exporter output through the parser: 13 files from Better BibTeX's own tests (Better BibTeX, Better BibLaTeX, and Better CSL JSON) and a JabRef database file, both MIT-licensed. `manifest.json` records each file's source, license, and expected entry and error counts, and the suite snapshots the CSL-JSON every file yields. Maintainers' own exports go in `contributed/`, which now holds Zotero 10's BibTeX, BibLaTeX, CSL JSON, and RIS exports of a 12-work sample library (`contributed/borges-sample.ris`), and Mendeley Reference Manager 2.150's BibTeX and RIS exports of the 9 works its RIS import kept; see the corpus README. Public EndNote samples: a user's EndNote BibTeX export from Better BibTeX's import tests, and an EndNote 20 XML export from JabRef's tests.

## [1.15.0] - 2026-10-25

### Added

- **Bulk reformat across posts.** With the write routes turned on, `POST /bibliography/v1/bulk/reformat` switches every bibliography in up to 25 posts to one citation style, reformatting each as the block sidebar's style picker does and saving each post once. It needs `edit_others_posts` and `edit_post` on each post, previews unless `dry_run=false`, and checks each post's ETag before saving it. A request returns the posts it did not reach as `remaining`, so a client sends those next; there are no background jobs, and Borges still stores no settings or cron events. The `borges/bulk-reformat` ability wraps the route.
- **Rate limit for bulk edits.** Each user may reformat 250 posts per 15 minutes in bulk, dry runs included, and only one saving bulk request runs at a time on a site. Responses carry `RateLimit-Limit`, `RateLimit-Remaining`, and `RateLimit-Reset` headers, and a request over the limit gets `429` with `Retry-After`. Hosts can change the numbers, share one budget across a site, or exempt a user with the `bibliography_builder_bulk_rate_limit`, `…_bulk_rate_limit_key`, `…_bulk_max_posts_per_request`, and `…_bulk_time_budget` filters. See `docs/rest-write-routes.md`.
- **Bulk deduplicate across posts.** `POST /bibliography/v1/bulk/deduplicate` removes repeated citations from every bibliography in up to 25 posts, keeping the first copy of each work by the editor's duplicate rules (the same DOI, or the same title with the same year or first author) and refreshing year suffixes the removal touches. A work listed in two bibliographies of one post is reported in `crossBlockDuplicates` and left in place. It has the same checks, dry run, ETags, batches, and rate-limit budget as bulk reformat. The `borges/bulk-deduplicate` ability and `wp borges deduplicate <post-id>... --user=<user>` do the same.
- **`wp borges reformat`.** `wp borges reformat <post-id>... --style=<key> --user=<user>` does the same from WP-CLI, in batches (`--batch-size`, `--sleep`), previewing unless `--commit` is passed. It always checks the user's capabilities and the write-routes filter, spends no rate-limit budget, and exits 1 when any post fails. See `docs/wp-cli.md`.

### Fixed

- **Editing a citation can no longer create a duplicate.** Pasting, importing, manual entry, and the REST add route already skipped a work the bibliography held, but editing an existing citation's fields could turn it into a copy of another. The block's field editor now refuses such an edit with a notice and keeps the form open, and `PATCH …/citations/<id>` (and the `borges/update-citation` ability) returns `409` naming the matching citation. Repeats across two bibliographies on the same page are still allowed.

## [1.14.0] - 2026-10-23

### Added

- **WP-CLI commands.** `wp borges list <post-id>` lists a post's bibliographies, `wp borges export <post-id>` prints one as CSL-JSON, plain text, or JSON, and `wp borges validate <post-id>` reports errors and warnings for every entry and exits 1 when there are errors. They read the same data as the REST routes and abilities and change nothing. Run with no `--user`, they read any post, as core's commands do; run with `--user=`, they apply that user's capabilities exactly as the REST routes do (`validate` needs `edit_post`). Use `--url=` to pick a site on Multisite. See `docs/wp-cli.md`.

### Fixed

- **Year suffixes for works by the same authors in the same year.** APA, Chicago author-date, Harvard, and ABNT tell such works apart with a letter after the year, and Borges printed "Jones, T. (2020)." for each of them. They now read "Jones, T. (2020a)." and "Jones, T. (2020b).", lettered in the order the bibliography lists them (by title, skipping a leading A, An, or The). The letter is part of the formatted entry, so saved posts stay valid: a bibliography takes its letters the next time it is formatted, when a citation is added, edited, or removed or the style is changed. The REST write routes and abilities keep the letters current too: adding, editing, or removing a citation reformats the other works in its same-author, same-year group and leaves every other entry's saved text alone. Undated works ("n.d.-a") are not lettered yet.

## [1.13.0] - 2026-10-23

### Added

- **Richer JSON-LD for search engines and AI crawlers.** As a bibliography renders, its schema.org `ItemList` gains an `@id`, its heading as `name`, and `numberOfItems`, and each entry a `url` pointing at its visible `#ref-…` anchor. Each cited work gains an `@id` (its DOI URL, else its entry on the page); an `identifier` and `sameAs` links for every DOI, PMID, PMCID, arXiv ID, and ISBN it carries; the issue, volume, and periodical chain for journal articles; pages; editors and translators; edition and page count for books; language; publisher place; and a closer schema.org type for blog posts, newspaper and magazine articles, preprints, datasets, software, films, and other CSL types that used to read as plain `CreativeWork`. Published posts get all of this without being edited, and the stored content is unchanged. The `bibliography_builder_enrich_json_ld` filter turns it off.
- **The post now says it cites the works.** With Yoast SEO or Rank Math, the page's Article (or, without one, its WebPage) lists each cited work under schema.org `citation`, by the same `@id` the bibliography uses. The `bibliography_builder_link_page_citations` filter turns it off.
- **Site-wide output defaults.** The `bibliography_builder_output_defaults` filter sets which outputs (JSON-LD, COinS, CSL-JSON, Cite / Export) a newly inserted bibliography starts with. Existing blocks keep their settings, authors can still change each block, and Borges still stores no settings.

## [1.12.0] - 2026-10-22

### Changed

- **Faster formatting after an edit.** Adding, editing, or removing one citation in a long bibliography reformatted every entry on the server, since the formatter cached whole bibliographies. It now also remembers each formatted entry per style, so it formats only the entries that changed: about 5 ms instead of 65–105 ms for a 200-entry list.
- **Internals, for contributors.** No change to saved markup or output. The main plugin file is split into `includes/` modules (1,607 → about 800 lines), as are `includes/save-markup.php` and `src/lib/parser.js`; JS and PHP read one style table, `includes/styles.json`; Psalm runs at level 2 and `src/lib/` is type-checked with `checkJs` in CI; PHPCS checks PHP 7.4 compatibility; the runtime matrix runs the Abilities API. See `docs/planning/refactor-and-standards-memo.md`.

### Added

- **Write abilities** (Phase 05, M5), on WordPress 6.9+ and only when the write routes are enabled with the `bibliography_builder_enable_write_routes` filter: `borges/add-citations`, `borges/update-citation`, `borges/delete-citation`, `borges/reorder-citations`, `borges/update-bibliography-settings`, and `borges/reformat-bibliography`. Each calls the matching write route's own code, with the same rules: `edit_post` on the post, a preview unless `dry_run` is false, and an `etag` from a read or dry run to save. See `docs/rest-write-routes.md`.

### Fixed

- **Bibliographies in newsletters and feeds.** A post sent by email (Jetpack and WordPress.com newsletters, MailPoet, WooCommerce, Newspack) or read in a feed reader showed every reference in italics, so titles lost their own italics, and with Cite / Export on, each entry was followed by a run-on "Cite / Export", a "Copy citation" button that did nothing, and download links that email clients block. Email and feeds show post content without the block's stylesheet and script, and the saved markup depended on both. Now:
  - each reference is saved in a plain `<span>`, not a `<cite>`, which browsers italicize by default;
  - the Cite / Export panel is no longer saved in the post. Each entry carries its data in `data-cite-*` attributes and the block's view script builds the same panel on the page, so email and feeds get just the bibliography, and post content is smaller (the panel's percent-encoded download links are gone);
  - the block registers a `render_email_callback` for the email renderer those newsletter tools share, and RSS and Atom feeds get the same treatment, so posts saved before this release also arrive clean: the saved panel, scripts, and COinS are dropped and entries are set upright.

  Visitors without JavaScript now get the bibliography without the Cite / Export panel. Posts saved earlier keep validating in the editor and switch to the new markup the next time they are saved.
- **Names with particles sort where each style puts them.** A surname that opens with a lowercase particle, such as "van Duijnhoven", "de la Cruz", "von Neumann", or "d'Alembert", was sorted under the particle in every style. Chicago (both styles) and Vancouver sort by the surname proper, so Chicago lists "Duijnhoven, Elza van" under D, and the formatter now renders it that way. APA, MLA, Harvard, and the other styles keep the particle in front and still sort under V. A capitalized form ("Van Buren") is part of the surname and always sorts under V. Names are stored as entered, so exports and Edit fields are unchanged. Bibliographies saved earlier stay valid in the editor and take the new order the next time they are saved. ([#142](https://github.com/dknauss/Borges/issues/142))
- **No period after a title that ends in "?" or "!".** Chicago (both styles) and MLA rendered a quoted title such as "What Are Reduced Penetrance and Variable Expressivity?" as `“…Expressivity?.”`, with a period inside the closing quote. The title now closes with its own mark: `“…Expressivity?”`. A comma after such a title is kept, as Chicago allows. Bibliographies saved earlier keep the old text until they are reformatted or saved again.

## [1.11.0] - 2026-10-14

### Fixed

- **Link cards credited a cited source as the post's author.** The JSON-LD listed the cited works as top-level objects, so a reader that takes the first top-level `WebPage` on a page to be the page itself saw a cited web page as the post. Mastodon does this for link cards: a post citing a museum's collection page was shared "by Albertina". The cited works are now nested in one schema.org `ItemList` and none is a top-level object. Posts saved earlier keep validating in the editor, and their JSON-LD is nested as the page is rendered, so published posts are corrected without being edited; the stored content changes the next time the post is saved. Mastodon caches link cards by URL, so a card already posted keeps its old byline.
- **Bibliographies over 50 citations.** The editor allows 200 citations per bibliography and formats them all in one request, but the server formatter still refused more than 50, so adding, editing, or restyling in a larger bibliography fell back to plain titles with a "Formatter unavailable" notice. The formatter now takes up to 200 entries per request, matching the editor. The 100-citation slowness notice and the 50-entry paste limit are unchanged.

## [1.10.0] - 2026-10-09

### Added

- **Library catalog numbers.** Paste an OCLC number (`OCLC 4134656`, `(OCoLC)ocm04134656`, `urn:oclc:record:…`, or a WorldCat link), an LCCN (`LCCN 76-28766` or an lccn.loc.gov link; malformed LCCNs are refused rather than guessed), or an Open Library edition ID or link (`OL4288142M`) and the book is looked up through Open Library. Numbers need their label or link: a bare number could be a PMID. Open Library does not hold every OCLC number, so when it has no record Borges says so and suggests the ISBN. An Open Library work ID (`OL…W`) covers every edition, so Borges asks for the edition ID or ISBN instead.
- **Internet Archive items.** Paste an archive.org item link, `ia:<identifier>`, or an Internet Archive ARK (`ark:/13960/…`). Borges reads the item's record and, when it names its Open Library edition, ISBN, or LCCN, cites that edition, keeping the archive.org page as the link. Otherwise it cites the scan's own record, tidied: library punctuation in the title, life dates in author names (`Illich, Ivan, 1926-2002` becomes Ivan Illich), and `Harmondsworth ; New York : Penguin` split into place and publisher, with placeholders such as `[S.l.] : [s.n.]` and trailing years dropped. Only the first of those catalog IDs is tried, and the many OCLC numbers an item lists for other editions are ignored. Item records and catalog responses are capped at 1 MB.
- **Optional Google Books API key.** ISBN lookups fall back to Google Books when Open Library has no record, and without a key they share Google's anonymous daily quota, which runs out. Define your own key as `BIBLIOGRAPHY_BUILDER_GOOGLE_BOOKS_API_KEY` in `wp-config.php`, or supply it with the `bibliography_builder_google_books_api_key` filter. The key is sent only to Google Books and never to the browser. Borges still stores no settings.

### Fixed

- **Journal names inside DOI links.** A citation's journal name was italicized at its last occurrence in the text, and for a journal whose name is part of its own DOIs, such as eLife (`10.7554/eLife.83254`), that occurrence was inside the DOI link: the italics split the URL and the link pointed to `https://doi.org/10.7554/`. Titles are now never matched inside a URL. Bibliographies saved with the broken link stay valid and are fixed the next time they are saved.
- **Author names from book lookups.** A Chinese, Japanese, or Korean name, or one with a gloss in parentheses, is kept whole instead of being cut at the last space ("孙武 (Sun Tzu)" no longer becomes family name "Tzu)"), and a leading Dr., Prof., Mr., Mrs., Ms., Mx., or Rev. is dropped. This applies to ISBN, library catalog, and arXiv lookups. "Sir" stays, as Chicago keeps it ("Scott, Sir Walter").
- **"Place: Publisher" in pasted citations.** `London: Boyars, 1976` is now split into the place (London) and the publisher (Boyars). It used to be stored whole, as the place when a link followed and as the publisher otherwise. Text whose colon doesn't split that way (`[s.l.]: 2 vols`) still stays the place.

### Changed

- **Edit fields for every citation.** The per-field form (authors, title, container, publisher, year, pages, DOI, URL) used to open only for free-text pastes and entries with a parse warning; DOI, PubMed, ISBN, catalog, Internet Archive, BibTeX, and CSL-JSON imports, and even manual entries, could only have their displayed line overwritten, which left exports, JSON-LD, and COinS with the old data. Now every entry has **Edit fields**, and clicking an entry opens it. **Edit citation** still overrides the displayed line, and **Reset edits** now appears whenever a line has been overridden. Saving the form writes only the fields you changed: everything else, including fields the form does not show (volume, issue, edition, place, ISBN, editors), stays exactly as imported, so an untouched DOI or a URL ending in a parenthesis is not rewritten, and a full publication date survives an edit to the title. Editing one author keeps the others as they were (an organization stays an organization, "Jr." stays). Correcting the year keeps the month and day; "n.d." clears the date, and a year that is not a number is refused with a message instead of silently dropping the date. Saving the form without changes keeps a hand-edited display line; saving an edit replaces it and says so.
- **The paste box names every format it reads.** Its placeholder and the instructions under the citation form (also the "couldn't read this" warning) now list CSL-JSON, library catalog numbers, and Internet Archive links alongside DOI, PMID, PMCID, arXiv ID, ISBN, and BibTeX; the LaTeX warning lists CSL-JSON too.

## [1.9.1] - 2026-10-07

### Added

- **CSL-JSON paste.** Pasting a CSL-JSON array, or a single CSL-JSON item, now imports each item as a citation, as the readme and plugin description already said it would. That covers a reference manager's "CSL JSON" export and Borges's own CSL-JSON download. Each item is checked and cleaned like every other import; an item that is not a valid citation is skipped, named by its position, and left in the paste box to correct, and items already in the bibliography by DOI are skipped. JSON that is not CSL-JSON at all now gets its own message instead of the generic help text.

### Fixed

- **A quoted title is no longer also italicized.** Chicago puts a web page's title in quotation marks with the period inside them (`“Usage Statistics for Drupal Core.”`), and the saved bibliography italicized it as well. A title the formatted text quotes is now left upright even when punctuation sits inside the closing quote; an unquoted title is italicized as before.
- **The JSON-LD `url` for a DOI keeps its slash** (`https://doi.org/10.14722/ndss.2019.23386`), matching the visible link, instead of encoding it as `%2F`.

Bibliographies saved with the old output stay valid and pick up both fixes the next time they are saved.

## [1.9.0] - 2026-10-06

### Added

- **Heading Level setting for the block's visible heading.** The heading can now be a real heading element, `<h2>` to `<h6>`, so it appears in the page's heading outline and screen reader users can reach the bibliography by heading navigation. Until now it was always a paragraph, which led sites to add a separate Heading block above the bibliography and left the bibliography section labelled "Bibliography" rather than with its visible heading. The default is still a paragraph, so existing bibliographies are unchanged and stay valid. The level changes the element, not the look: the heading keeps the block's own size, weight, spacing, and centering at every level, though a theme's heading font family, color, or line height may apply to it. The new `headingLevel` attribute (`0` for a paragraph, or `2`–`6`) is reported by the read routes and can be set through the write routes' settings `PATCH`.

## [1.8.2] - 2026-10-06

### Fixed

- The structured edit form now stores its text fields as plain text, as imports and manual entry already do. Markup typed or pasted into Title, Authors, Container title, Publisher, or Pages is dropped on save instead of being stored in the citation, and a field that loaded with tags is cleaned when the entry is saved.

## [1.8.1] - 2026-10-06

### Fixed

- **HTML tags no longer show as text in a bibliography.** A citation whose stored text or title carried HTML, such as `<i>Governing the Commons</i>` (entered through the code editor, pasted block markup, the write routes, or a CrossRef title with an italic taxon name), printed the tags literally. Now `<i>` and `<em>` render as italics and every other tag is dropped, in the saved bibliography, the editor list, copied text, and plain-text export. A title with tags is matched for italics without them. Blocks saved with the old output stay valid and pick up the fix the next time they are saved.

### Changed

- GitHub Releases now open with the version's CHANGELOG section, ahead of the generated list of pull requests. The release workflow stops before publishing if `CHANGELOG.md` has no entry for the tag.
- Development dependencies refreshed to clear security advisories (axios, proxy-addr, qs, basic-ftp, brace-expansion, OpenTelemetry, and others). None of them ship in the plugin; the production audit was already clean.

## [1.8.0] - 2026-10-05

### Added

- **MLA 9 repeated authors.** In an MLA works-cited list, an entry by exactly the same author or authors as the entry before it now starts with three hyphens (`---. Title`), as the MLA Handbook asks. The names stay in the markup for screen readers, and the editor list, copied text, and exports keep them in full. Only exact matches are shortened; see `docs/csl-styles.md`. Existing MLA bibliographies stay valid and pick up the hyphens the next time they are saved from the editor.
- **Article number field.** The edit form and manual entry show an Article number field for journal articles. It sets CSL `number`, which Cite Them Right 13 prints as `article 108125` instead of a page. A DOI import fills it from CrossRef's article number.

### Changed

- Four styles move to their manuals' current editions:
  - **Chicago 18th ed. (2024)**, notes-bibliography and author-date: up to six authors are listed, and seven or more become the first three and "et al." (was eleven or more, cut to seven); books give the publisher without a place; a journal article with both a volume and an issue omits the month.
  - **Cite Them Right 13th ed. (2025)** (Harvard): books give the publisher without a place, and a journal that numbers its articles instead of paging them gives `article 108125`. DOI imports now carry CrossRef's article number into CSL's `number`, where every style can read it.
  - **OSCOLA 5th ed. (2026)**: a DOI is preferred to a URL and needs no access date.
  - **ABNT NBR 6023:2025**: a DOI needs no "Disponível em" or "Acesso em".

  These four editions write a repeated author out in full, as Borges already did for them: Chicago 18 dropped the 3-em dash, and ABNT dropped the underscore line in 2018. `docs/csl-styles.md` lists each style's edition. Already-saved bibliographies keep their text until an entry is added or edited, or the style is changed.

- The formatter cache key now includes a hash of the bundled style's contents, so text cached from an older style edition is never served after an upgrade.

- The runtime matrix's nginx cells pass again. The smoke test sent the write routes' `PATCH`, `PUT`, and `DELETE` requests to `/?rest_route=…`, which nginx answers with its own `405` for those methods, so the request never reached WordPress. It now uses `/index.php?rest_route=…`, the form WordPress itself builds for plain permalinks. Sites were not affected. Pull requests now also run an nginx cell, so a server-specific failure shows up before merge.

## [1.7.0] - 2026-09-26

### Added

- Citation write routes (Phase 05, M2), **off by default**. A site opts in with the `bibliography_builder_enable_write_routes` filter. Under `/wp-json/bibliography/v1/posts/<id>/bibliographies/<ref>/citations`:
  - `POST` adds CSL-JSON items, skipping duplicates;
  - `PATCH …/<citation_id>` changes fields;
  - `DELETE …/<citation_id>` removes one citation and returns it;
  - `PUT …/order` reorders a numeric-style list.

  Each route needs `edit_post` and is a dry run unless `dry_run=false`. A write needs `If-Match` with the post's ETag, which dry runs and the read routes return; it gets `428` without one and `412` when the ETag is stale. A write rebuilds the block's markup with the PHP port of `save()`, replaces only that block's bytes in the post, and saves a normal revision. See `docs/rest-write-routes.md`.

- Block-level write routes (Phase 05, M3), behind the same filter and with the same dry-run, `edit_post`, and `If-Match` rules, under `/wp-json/bibliography/v1/posts/<id>/bibliographies/<ref>`:
  - `PATCH` changes block settings: the visible heading and the JSON-LD, COinS, CSL-JSON, and Cite / Export toggles;
  - `POST …/reformat` switches the citation style the way the editor does. It reformats every entry, keeps manual display text and export strings, re-sorts for the new style, and swaps a heading still set to the old style's default.

- Review routes for editors (Phase 05, Tier 1), all read-only and requiring `edit_post`: `GET …/bibliographies/<ref>/validate` reports per-entry CSL-JSON problems (invalid or missing data, missing title, malformed DOI, and warnings for missing author, date, or container title, or an ISBN with no valid checksum); `…/duplicates` lists likely duplicate pairs using the editor's own duplicate rules; `…/preview?style=<key>` shows each entry reformatted in another citation style next to its current text, without saving. `<ref>` is the block index or its stable `bibliographyId`. The routes live in `includes/review.php`.
- Three matching read-only abilities on WordPress 6.9+, with the same `edit_post` requirement: `borges/validate-bibliography`, `borges/find-duplicate-citations`, and `borges/preview-bibliography-style`. Each takes `post_id` and either `index` or `bibliography_id`.
- Stable IDs (Phase 05, Tier 0). The read-only REST collection and single-bibliography routes, and the `borges/get-bibliographies` ability, now report each block's `bibliographyId`, a UUID that stays put when blocks before it are added or removed, as the future write routes will need. It is `null` for a block saved before IDs were assigned (or with an unusable value) until the post is next edited. Every citation already carried an `id`; the editor now guarantees one, unique within its block.

- The Playground demos (release, main build, and WordPress.org Preview) open on a demo page with copy-ready samples of every accepted input format, an empty Bibliography block to paste them into, brief notes on the key features, and three example bibliographies (Chicago notes-bibliography with Cite / Export, APA 7, IEEE). The Welcome Guide no longer covers the page. The page is defined once in `playground/demo-content.json` and `playground/demo-content.php`, and `npm run playground:build` writes it into every Blueprint.

### Changed

- The runtime matrix now tests the packaged release, including its production `vendor/`, instead of the source checkout, which had no `vendor/`, so the formatter could not run there. Every cell, from PHP 7.4 to 8.4, also:
  - checks all nine styles against the reviewed golden output;
  - exercises the opt-in write routes over real HTTP with an application password: dry run, `428`, `412`, a real write, a settings change and a reformat, and a check that the rewritten block still validates.

  A development-only Playground blueprint (`playground/blueprint-write-api.json`) enables the write routes and adds a `borgesWrite` helper to the editor's browser console.
- The nine citation styles and their locales are rewritten in full from each style manual:
  - Chicago notes-bibliography and author-date (17th ed.);
  - APA 7;
  - MLA 9;
  - Harvard (Cite Them Right);
  - IEEE;
  - Vancouver (*Citing Medicine*);
  - OSCOLA;
  - ABNT NBR 6023.

  The earlier files were about 2 KB stand-ins. They initialized every given name and dropped volume, issue, pages, editors, translators, editions, and access dates. Every manual's author-list rules now apply: "and" or "&", "et al." thresholds, and APA's 21+ ellipsis. So do its journal, chapter, webpage, thesis, report, conference-paper, and preprint forms.

  The en-US, en-GB, and pt-BR locales now carry month names, quotation marks, and role terms. pt-BR was an English copy, so ABNT printed "and" and "accessed"; it is now written in Portuguese. Harvard now uses British conventions.

  The styles are still written for Borges and licensed GPL-2.0-or-later, not copied from the CC BY-SA CSL repository. `docs/csl-styles.md` lists each source and the few deliberate deviations.

  Existing bibliographies keep their saved text until an entry is added or edited or the style is changed.
- Formatting is about 3.5 times faster than in the first full-style builds (about 25 ms instead of 90 ms for 50 entries). Each entry is still formatted on its own, so that no entry affects the next, but the style and locale are now parsed once per request rather than once per entry (`includes/class-bibliography-builder-reusable-citeproc.php`). A new test formats the style corpus in reverse order and requires every entry to match its golden output.

### Fixed

- Organization authors (CSL `literal` names, such as "Open Research Alliance") no longer vanish from formatted entries.
- An entry after one shortened to "et al." no longer loses the "and" before its last author. Each entry is now formatted on its own.
- A bibliography block no longer opens as invalid ("Attempt Block Recovery") when an editor using a different language from the one who saved it opens the post. `save()` used to write the Cite / Export labels ("Cite / Export", "Copy citation", "Copied", "RIS", "CSL-JSON", "BibTeX", "BibLaTeX") and the "Link to publication" link label into post content in the saving editor's language. The editor checks saved markup against `save()` in the *current* editor's language, so the two did not match. Saved markup is now the same in every language: the panel labels are stored in English and translated for visitors on the server as the block renders (`includes/frontend-labels.php`, a `render_block` filter), so they are translated without JavaScript and the view script loads no `wp-i18n`, and a link whose citation has no title or container title carries no `aria-label`, so screen readers announce its visible URL. Existing posts still validate in any language, because the new deprecation reads the labels back from the saved markup. The exception is blocks saved in the oldest markup shapes (before the biblioentry role was removed) that contain a linked URL in a citation with no title or container title: those still validate only in the language they were saved in, as before. They switch to the new markup the next time they are saved. The PHP port of `save()` (`includes/save-markup.php`) matches.
- In all 19 bundled translations, seven strings were compiled as "Add citations" even though they mean something else: "Copy citation", "Copy citation: %s", "Copied citation.", "Edit citation: %s", "Delete citation: %s", "Added 1 citation.", and "Added 1 citation. %s". These were stale fuzzy matches, and `wp i18n make-mo` compiles fuzzy entries. The translations are cleared so these strings fall back to English, and the `.mo` files are rebuilt.
- Pasting a whole reference-manager `.bib` export no longer loses or misreads records:
  - A field containing a blank line, such as a multi-paragraph abstract in a Zotero export, no longer splits its entry in two. Previously the whole record was lost and two errors were shown.
  - `@comment` and `@preamble` blocks, and `%` comment lines outside entries (JabRef's `% Encoding:` header and `jabref-meta` footer), are ignored instead of each producing an error notice.
  - `@string` macros now resolve, so a JabRef entry with `journal = nature` keeps its journal.
- EndNote's BibTeX export writes its reference-type name into `type` (`type = {Journal Article}`), which became CSL `genre` and could print as "Journal Article" or "Book Section" in styles that show genre. Those names are now dropped. Genuine genres such as "Master's thesis" are kept.
- Duplicating or copy-pasting a bibliography block copied its `bibliographyId` and every citation `id`, so two blocks in one post shared an ID and the page carried duplicate `ref-…` element IDs (invalid HTML, and in-page links jumped to the wrong list). The later copy now takes a new block ID and new citation IDs when it is added; the original keeps its own. Citations saved without a usable ID, or with one repeated within the block, get a new one when the post is next edited. These automatic assignments add no undo step.
- Pasting a CSL-JSON (or other JSON) document produced a nonsense webpage citation titled "id". It is now rejected with the standard unsupported-input notice. CSL-JSON remains an export format; the README no longer lists it as pasteable.

### Added

- A reference-manager export corpus (`src/lib/__fixtures__/reference-manager-exports/`) with unmocked tests for Zotero BibTeX and BibLaTeX, Mendeley, EndNote, and JabRef exports and a Zotero CSL-JSON paste. The fixtures are hand-authored models of each manager's export style, to be replaced with real exports as they become available.

### Changed

- Internal: a PHP port of the block's `save()` markup (`includes/save-markup.php`), the groundwork for server-side bibliography writes (Phase 05 M2). It is not called yet. A parity harness (`tests/fixtures/save-parity/`, `SaveMarkupParityTest`, `src/save-parity.test.js`) checks it byte-for-byte against the JS `save()` and the real block validator.
- The single-bibliography route (`GET …/bibliographies/<ref>`) and the `borges/export-bibliography` ability now also accept a block's `bibliographyId` in place of its index. Index requests behave as before; the export ability's output gains `bibliographyId`. Numeric requests are unchanged, including the route's `index` parameter; reads by ID go through a separate route with an `id` parameter.
- An all-digit `bibliographyId` is no longer treated as a stable ID (it would read as an index in `<ref>`): REST output reports `null` for it and the editor replaces it. Review follow-ups: the duplicate check now matches the editor's rules for year types, a year of 0, and a family name of "0"; the ISBN check accepts space-separated lists; the DOI check accepts `doi:` and `www.doi.org` prefixes and dotted registrant codes, and reports an empty DOI as the `empty-doi` warning rather than an error; a blank `literal` or `raw` date now counts as `missing-issued`; and the abilities always look up `bibliography_id` as an ID, never as an index.
- Internal: the PMID, PMCID, arXiv, and ISBN resolvers (route callbacks, provider constants, and NCBI cache helpers) moved from `bibliography-builder.php` into `includes/resolvers.php`, cutting the main plugin file from 2,859 to 1,931 lines. Every function and constant moved verbatim under the same name; route registration and permission callbacks stay in the main file. No behavior change.
- The Playground demo post (release, main-build, and WordPress.org Preview blueprints) now includes PMCID (`PMC3531190`), arXiv (`arXiv:1706.03762`), and ISBN (`ISBN 978-0-14-032872-1`) samples alongside the DOI, PMID, and BibTeX examples, so the identifier types added in 1.6.0 can be tried without looking up an ID.

## [1.6.0] - 2026-09-24

### Added

- BibLaTeX import. BibLaTeX entries (`date`, `journaltitle`, `location`, `urldate`, `@online`, `@report`, `@collection`, and similar) paste through the same path as BibTeX; citation-js already mapped these fields, and a new unmocked test suite (`src/lib/biblatex-import.test.js`) now pins that behavior so a citation-js upgrade cannot silently regress it.
- arXiv preprints pasted as BibTeX or BibLaTeX keep a link: an `eprint` with `eprinttype = {arxiv}` (or BibTeX's `archiveprefix = {arXiv}`) becomes an `https://arxiv.org/abs/…` URL when the entry has no URL of its own. Previously the eprint was dropped. The identifier must match the modern or legacy arXiv ID pattern before a URL is built.
- PubMed Central (PMCID) import. Paste `PMC3531190` or `PMCID: PMC3531190`, alone or one per line alongside DOIs and PMIDs, and Borges resolves it through a new editor-only `GET /bibliography/v1/pmcid/<pmcid>` route that proxies NCBI's fixed PMC citation exporter. Free-text citations that end in a `PMC…` identifier are resolved the same way when they carry no DOI or labeled PMID. The route has the same `edit_posts` requirement, digits-only validation, `wp_safe_remote_get` redirect checks, and success/not-found/failure caching as the PMID route; both now share one NCBI resolver, and PMID behavior, error codes, and cache keys are unchanged.
- arXiv import. Paste `arXiv:1706.03762`, an arxiv.org `/abs/` or `/pdf/` link, or an arXiv DOI (`10.48550/arXiv.1706.03762`), in modern or legacy (`hep-th/9901001`) form, and Borges resolves it through a new editor-only `GET /bibliography/v1/arxiv?id=…` route. The route queries the fixed arXiv API and maps its Atom response to a CSL preprint (type `article`, publisher `arXiv`, number `arXiv:<id>`, the arXiv DOI, and the abstract URL), splitting author display names with particles and generational suffixes kept intact. arXiv DOIs previously went to CrossRef, which does not hold them, and failed. arXiv lookups run one at a time to respect arXiv's request-rate guidance, and an arxiv.org link in free text is recognized only on the real host, not inside a longer hostname such as `evilarxiv.org`. The PMID/PMCID resolver scaffolding now takes a decoder callback so all three share one fetch, cache, and error path.
- Read-only WordPress Abilities (WordPress 6.9+). Borges registers `borges/get-bibliographies`, `borges/export-bibliography` (CSL-JSON or plain text), and `borges/validate-citations` (up to 50 CSL-JSON records, each checked by the formatter's own validator) in a `bibliography` category, discoverable and runnable through `/wp-json/wp-abilities/v1`. They reuse the existing REST routes' data and permission helpers, so no ability exposes more than the matching route; all three are annotated read-only, non-destructive, and idempotent. On earlier WordPress versions nothing is registered.
- ISBN import. Paste `ISBN 978-0-14-032872-1`, `ISBN-10: 0-14-032872-6`, or a bare 978/979 ISBN-13, and Borges resolves the book through a new editor-only `GET /bibliography/v1/isbn/<isbn>` route backed by Open Library (its ISBN edition endpoint for the book record and its search endpoint for author names), falling back to the Google Books API when Open Library has no record or cannot be reached (no account or key for either). A Google Books result is used only if its identifiers contain the requested ISBN, so a near-match search result is never cited. ISBN lookups run one at a time on their own queue, separate from arXiv's, so a large paste does not burst requests at either book service. Checksums are verified in the editor and again on the server before any request, ISBN-10s are converted to ISBN-13 so both forms share one cache entry, and a bare ISBN-10 is never treated as an ISBN because too many ordinary 10-digit numbers pass its checksum. The record maps to a CSL `book` with title and subtitle, authors, publisher, place, year, page count, and ISBN. Free-text citations carrying a labeled ISBN resolve the same way when they have no DOI, PMID, PMCID, or arXiv ID, and fall back to the heuristic parser if the lookup fails.

### Changed

- The paste-box placeholder, the supported-input notice, the LaTeX-detected error, and the block description now list PMCID, arXiv IDs, and ISBNs alongside DOIs, PMIDs, and BibTeX. These are changed source strings: none of the 19 bundled seed locales had translated them, but any official WordPress.org language pack that did will need the new wording re-translated.
- Regenerated the translation template and merged all 19 seed PO/MO files. Beyond the new PMCID strings, the committed POT had fallen behind: it was missing six strings that shipped in 1.5.0 (the CSL field-length error, four Block Accessibility Checks 4.0 messages, and the current plugin description) and still listed 14 strings that no longer exist in the source. No existing translation was lost; every locale keeps the same number of translated strings.
- The External Services sections of `readme.txt` and `README.md`, which WordPress.org requires, now disclose the arXiv API, Open Library's ISBN and search endpoints, and the Google Books API, and note that PMCID lookups use the same NCBI exporter as PMID. They previously listed only Crossref and PubMed.

### Fixed

- BibTeX `language` and BibLaTeX `langid` values were saved verbatim into the bibliography entry's HTML `lang` attribute, so an entry pasted with `langid = {ngerman}` rendered as `lang="ngerman"`, which is not a valid BCP 47 tag and gives assistive technology a language it cannot use. Babel/polyglossia names now map to BCP 47 (`ngerman` → `de`, `british` → `en-GB`); values that are already BCP 47 pass through; anything unmappable is dropped, since an absent `lang` is correct and a wrong one is not. Already-saved entries are unchanged.

## [1.5.1] - 2026-08-19

### Added
- WordPress 7.1 compatibility declaration. Verified against 7.1-RC4: the block
  registers and renders in the always-iframed editor, and CSL formatting was
  exercised through `POST bibliography/v1/format` across five styles with
  `vendor/` present.

### Fixed
- `copyTextToClipboard` reached its `execCommand` fallback only when
  `navigator.clipboard.writeText` was absent, not when it was present and
  rejected. Both "Copy citation" and "Copy bibliography" reported failure in
  that case while an untried option remained.

### Security
- No security content in this release. Dependabot #78 bumped the indirect
  build-tooling packages `brace-expansion` and `ip-address`; neither is a
  runtime dependency and `package-lock.json` is dist-ignored, so nothing from
  it reaches an installed site.

## [1.5.0] - 2026-08-04

### Added

- Add a second WordPress Playground demo that boots the current `main` branch build, alongside the existing released-version demo. CI publishes the freshly built plugin to a rolling `main-preview` pre-release so live Playground has a stable, CORS-reachable URL for main HEAD; the README exposes both as separate Playground badges.
- Add a scheduled Demo Link Monitor (`demo-links.yml` / `npm run test:demo-links`) that verifies each Playground blueprint's install URL stays reachable and guards against reintroducing the hosted-browser-broken `git:directory` resource.
- Add `docs/current-metrics.md`: hand-verified lines-of-code, installed-footprint, and runtime-overhead figures, each paired with the exact command used to re-derive it so the numbers can be re-checked rather than trusted on faith.
- Add a `composer verify:metrics` check (`.github/scripts/verify-metrics.sh`), run in CI, that re-derives the lines-of-code figures in `docs/current-metrics.md` and re-runs the persistence/hook audit, failing when either drifts from the doc. Footprint figures measured with `du` and built-asset byte sizes stay hand-verified, since both vary with the filesystem and toolchain rather than with the repository.
- Add a deprecation regression test that parses committed markup fixtures — one per shipped `save()` shape — through Gutenberg's own block registry and validator, asserting each still validates against the current `save` plus the `deprecated` chain. Breaking a deprecation is how a static-save block turns existing posts into "Attempt Block Recovery", and no unit test of `save()` in isolation can catch it. The fixtures are frozen on disk rather than generated at test time, so editing a deprecation cannot silently rewrite its own expectation.

### Security

- Cap the length of every string in a CSL item sent to the formatter endpoint. Each is run through a looped `wp_strip_all_tags()`, and core's script/style-stripping regex degrades to catastrophic backtracking past roughly 600 KB — measured at ~12.9 seconds of pinned CPU for a 950 KB value of unclosed script tokens. The existing request limit bounds the whole body, so a single value could carry the entire megabyte into that regex, letting any user able to reach the editor hold a CPU core per request. Strings are now rejected above 64 KB, checked once over the whole item before any stripping. The check is deliberately not per call site: stripping is reached from the flat string fields, author name parts, date literal/raw values, and both branches of the string-or-array handler, so a limit on one of them would have left the same cost reachable under a different key.
- Bound the same stripping on the read side, which was the more serious half. `GET /posts/{id}/bibliographies/{index}?format=text` and the formatted-text sanitizer both stripped stored citation text with no limit, so an oversized string saved into a published post made every later read pay ~12 seconds of CPU — on a route that requires no authentication, repeatable at no cost to the caller, and reachable by writing the block markup directly rather than through the formatter. Stored text is now truncated to the same 64 KB bound before stripping; it is not rejected, because refusing to render a bibliography that already exists would break the post rather than protect it.
- Require a post type to be publicly viewable, not merely a published post, before serving its bibliography data without authentication. `publish` status alone was enough, so bibliography blocks stored in a post type registered non-public were readable by anyone — content core's own REST controllers would refuse to expose. Anyone able to edit the post still reaches it.
- Enforce an explicit `http`/`https` allowlist on links generated from citation text. Nothing else prevented a `javascript:` or `data:text/html` href: React does not sanitize href schemes, and the output is baked into `post_content` as static HTML, so the only barrier was the URL-detection pattern happening to require a literal `http(s)://` prefix. Broadening that pattern later — to catch bare `www.`, `doi:`, or protocol-relative `//` — would have silently created a scheme-injection sink. A non-http(s) URL now renders as plain text instead of a link.
- Escape U+2028 and U+2029 in the JSON-LD and CSL-JSON script blocks. Both are legal inside a JSON string, so this is not a cross-site scripting issue — `ld+json` is never executed — but they are line terminators to a JavaScript parser, and a consumer that evaluates the block rather than parsing it would see a broken literal.
- Resolve PubMed/PMID records through `wp_safe_remote_get()` rather than `wp_remote_get()`. The request follows up to three redirects and only the safe variant validates each hop against the site's own network. The PMID is already constrained to digits and the endpoint host is a fixed constant, so the redirect chain was the one part of the request an upstream change could have pointed somewhere unintended.

### Fixed

- The end-to-end test covering the Block Accessibility Checks integration never actually ran. The accessibility Playground environment installed no plugins, so BAC was absent, the test skipped itself, and the suite still reported green — meaning the BAC integration had no end-to-end coverage at all. The environment now installs BAC, and the assertions read the `block-accessibility-checks` data store instead of BAC's markup: v4 replaced the v3 indicator classes the test looked for, and a class-name assertion silently passes once the class no longer exists. Verified in both directions — the test now fails if the editor-side filter is registered under its pre-4.0 name, the exact silent regression BAC's upgrade notes warn about. The test also no longer skips itself in CI: a skip reads as a pass on a green run, which is how it sat dormant in the first place, so an absent BAC now fails the run with a message pointing at the blueprint. It still skips gracefully for local runs without the plugin installed.
- The accessibility suite's publish helper set the post title and published in the same tick. BAC holds an error-level `post_title_required` editor check and locks post saving while the title is empty, so the save raced that lock and was rejected. The helper now waits for the lock to lift and verifies the post actually reached `publish`, instead of returning an auto-draft permalink that 404s later in the test.

### Changed

- Update the Block Accessibility Checks (BAC) integration for BAC 4.0. Checks now register through the top-level `ba11yc_register_block_check()` function with a `namespace` key and explicit `level` / `configurable` severity in place of the v3 registry object and `type` key, and the editor-side validator listens on BAC's renamed `ba11yc.validateBlock` filter. All four checks — `empty_bibliography`, `heading_missing`, `raw_url_link_text`, and `all_metadata_disabled` — are now admin-configurable from BAC's unified settings screen.
- **The BAC integration now requires Block Accessibility Checks 4.0 or later.** On BAC 3.x the v4 registration function is absent, so the integration stays dormant and no bibliography checks appear. Borges itself is unaffected and works normally whether BAC is outdated or not installed at all.

## [1.4.2] - 2026-06-21

### Added

- Resolve DOI and labeled PMID identifiers embedded in free-text citation pastes through the existing CrossRef and PubMed resolver paths.
- Add free-text sample documentation for supported embedded DOI/PMID citation inputs.

### Changed

- Fall back from embedded-identifier resolution to the heuristic free-text parser before showing unsupported-input guidance.
- Make Codecov patch coverage informational while keeping the project coverage gate.

### Fixed

- Stabilize numeric citation reorder E2E coverage against editor readiness races.
- Clarify that RIS is supported for export, not import.

## [1.4.1] - 2026-06-20

### Added

- Clean up after the plugin on uninstall: deleting the plugin now removes its cached data — the `bbb_` formatter and PubMed/PMID transients in the options table (swept across all sites on multisite) and the object-cache groups when the backend supports group flushing. Bibliography blocks stored in your posts are user content and are left untouched.

## [1.3.4] - 2026-06-14

### Changed

- Review and update repository docs for the current DOI resolver path, PubMed/PMID support, Playground blueprint install behavior, runtime matrix coverage, and maintenance planning state.
- Bump development dependency lockfile coverage for `shell-quote` and `webpack-dev-server`; document/dismiss remaining transitive development-only Dependabot alerts where no safe compatible patch is currently available.
- Refresh the POT plus 19 seed PO/MO locale pairs from current source strings, clarify translation coverage docs, and archive historical planning docs out of active planning paths.

### Internal

- Add an i18n artifact validation command and CI gate so POT, PO, MO, and public language-pack wording stay aligned.

## [1.3.3] - 2026-05-11

### Fixed

- Restore DOI imports in browser-based WordPress Playground by resolving DOI metadata through CrossRef's CORS-friendly CSL transform endpoint instead of relying on `doi.org` content negotiation redirects.
- Keep DOI lookups serialized so pasted DOI batches respect CrossRef's public concurrency limit.

### Changed

- Add a PubMed/PMID sample (`PMID:26673779`) to the Playground starter content alongside DOI and BibTeX examples.

## [1.3.2] - 2026-05-10

### Added

- Block Accessibility Checks (BAC) optional compatibility layer: soft-detects the Block Accessibility Checks plugin and registers four editor checks (empty bibliography, missing heading, raw URL link text, all metadata outputs disabled). Borges continues to work normally when BAC is absent.
- Stable `bibliographyId` block attribute and per-citation `id` field — groundwork for the writable bibliography REST API (M0).

### Changed

- Harden E2E plugin-row locator in Playwright specs to exclude WordPress update notice rows, fixing Playwright strict-mode violations in CI.
- Regenerate POT with 81 msgid entries (up from 41); new strings include PHP formatter/PMID error messages, BAC check strings, BibLaTeX export labels, and citation reorder controls.
- Extend `generate_brand_assets.py` with `--locale` and `--all-locales` flags for generating localised WordPress.org banner variants.

### Docs

- Add `docs/i18n-process.md`: POT regeneration, MO compilation, JS JSON artifact guide, bundled-vs-official pack policy.
- Add `docs/a11y-audit-records/1.3.1.md`: Tier 1 and Tier 2 accessibility audit record; all automated checks green.
- Add `.planning/phases/05-writable-bibliography-rest/05-DESIGN-MEMO.md`: five-tier writable REST API design with ETag concurrency, capability matrix, and companion-plugin recommendation.

## [1.3.1] - 2026-05-10

### Added

- Bibliographies between 100 and 199 citations now show a dismissible editor notice warning that formatting may be slower on shared hosting.

### Changed

- Per-bibliography hard cap raised from 50 to 200 citations. The 50-entry per-paste limit is unchanged.

## [1.3.0] - 2026-05-09

### Added

- Explicit 50-citation total cap per bibliography block with inline editor warnings, replacing the silent 51-entry formatter cliff.
- Guard all async editor mutation flows (paste/import, manual add, delete, style switch, structured edit) against stale results from superseded in-flight format requests.
- Cache successful PMID proxy responses and deduplicate pending DOI resolution requests to reduce avoidable network traffic.

### Changed

- Removed redundant formatter call in the manual-entry add path; the merged bibliography is now formatted once instead of twice.
- Pruned non-runtime vendor documentation and images from the release zip and excluded `composer.lock`, reducing release package weight.

### Internal

- Refactored editor side-effects into focused hooks: `useCitationImportActions`, `useManualCitationActions`, and `useBibliographyExportActions`.
- Extracted PHP PMID resolver, cache, and permission logic into `includes/pmid.php`.

## [1.2.0] - 2026-05-08

### Added

- BibLaTeX export is available from the editor exports panel for LaTeX/Biber workflows with full Unicode support.
- PMID input resolution imports PubMed records through the authenticated WordPress REST proxy to the NCBI/PMC Literature Citation Exporter API.
- Numeric citation styles now support manual reordering, including visible move controls and keyboard Alt+Arrow movement.
- New bibliography blocks get style-aware default headings.

### Changed

- Citation mutations now reformat the full bibliography so cached display text, sort order, and metadata stay aligned after edits, deletes, style changes, and structured updates.
- Sorting now uses explicit style-family dispatch, author-date solo-first ordering, contributor-chain tie-breaks, and numeric no-op ordering where appropriate.
- OSCOLA users now see an editor notice explaining the current single-list limitation for grouped bibliographies.
- Readmes and release notes now highlight the 1.2.0 interoperability features, recent 1.1.x accessibility fixes, and ABNT (Associação Brasileira de Normas Técnicas) support targeting NBR 6023:2018.

### Fixed

- PMID resolution now uses an authenticated WordPress REST proxy so PubMed imports work in browsers despite NCBI's missing CORS headers.
- Saved citation URL links and block toolbar controls now expose clearer accessible names.
- Playwright accessibility and Playground smoke tests are more deterministic on GitHub Actions by selecting the block explicitly and serializing tests that share one Playground server.

### Internal

- Added JS/PHP sort-coordination fixtures, citeproc cross-runner conformance checks, targeted Codecov warning coverage, and locale/lock parity audit tests.
- Added compact matrix tests for all nine style save semantics, all nine formatter outputs, export ordering for author-date versus numeric styles, and PMID REST proxy regression coverage before tagging 1.2.0.

## [1.1.1] - 2026-05-07

### Fixed

- Block Accessibility Checks (BAC) integration shipped in 1.1.0 was registered against an outdated Block Accessibility Checks API and did not load reliably. The plugin now registers against the current BAC API, hardens the soft opt-in, and loads validation checks reliably so the `empty_bibliography` error and `heading_missing` warning checks fire as documented when the BAC plugin is active.
- Editor focus-ring regression in `editor.scss` is corrected so keyboard focus on entry actions remains visible.
- Playground demo blueprint installs the plugin from the latest release zip rather than a path that could become stale.

### Internal

- Test infrastructure improvements for BAC and a11y Playwright suites: deterministic setup, robust selectors, fixed strict-mode violations, and extended Tier 2/3 audit coverage. No functional change.
- Added internal sort-conformance development plan to `docs/planning/sort-conformance-plan.md` for upcoming sort-correctness work.

## [1.1.0] - 2026-05-04

### Added

- Block Accessibility Checks (BAC) integration as a soft dependency. When Troy Chaplin's Block Accessibility Checks plugin is active, the bibliography block registers two authoring-time checks: `empty_bibliography` (error — no citations added) and `heading_missing` (warning — no heading set, so screen reader users navigating by landmark heading cannot find the section). No functional change when BAC is not installed.

## [1.0.2] - 2026-05-04

### Fixed

- Explicitly enable Playground `features.intl` in both the GitHub demo blueprint and the WordPress.org Preview blueprint while retaining `phpExtensionBundles: ["kitchen-sink"]`, because the live browser Playground runtime requires the feature flag for `citeproc-php` formatter requests to load PHP `intl` reliably.
- Switch the GitHub demo blueprint to install Borges through the WordPress.org plugin resource instead of a GitHub Release asset URL, avoiding browser CORS failures in live Playground.

### Changed

- Clarify translation documentation so bundled seed PO/MO files are not confused with official WordPress.org language packs.

### Tests

- Add regression coverage that requires both Blueprint files to request `intl` through both supported Playground configuration forms.

## [1.0.1] - 2026-05-04

### Fixed

- Use the WordPress `apiFetch` helper for editor formatter REST requests so authenticated editor sessions include the expected REST nonce handling.
- Add the WordPress.org Playground preview blueprint at `assets/blueprints/blueprint.json` with the `kitchen-sink` PHP extension bundle so the PHP formatter can load `intl` in previews.

## [1.0.0] - 2026-04-07

### Added

- DOI and BibTeX input parsing via citation-js.
- Supported formatted citation input for books, articles, chapters, webpages, reviews, and theses.
- Manual entry with structured fields and per-type validation.
- Nine citation styles: Chicago Notes-Bibliography (default), Chicago Author-Date, APA 7, MLA 9, Harvard, Vancouver, IEEE, OSCOLA, and ABNT (Associação Brasileira de Normas Técnicas) targeting NBR 6023:2018.
- Automatic alphabetical sorting per style rules.
- Duplicate detection across paste and manual entry.
- Static save with semantic HTML (`role="doc-bibliography"`, `<cite>` wrappers, `lang` attributes, and no deprecated bibliography-entry ARIA role in newly saved output).
- Schema.org JSON-LD structured data output (on by default).
- Optional CSL-JSON machine-readable output.
- Optional COinS metadata for citation manager detection.
- Reference-manager friendly metadata and exports for Zotero, Mendeley, EndNote, JabRef, BibDesk, LaTeX, and CSL/citeproc workflows.
- Export: Download CSL-JSON, UTF-8 BibTeX, RIS; copy per-entry or full bibliography.
- Read-only REST API for programmatic bibliography access.
- Editor UI with paste zone, manual entry, per-entry edit/delete, and keyboard accessibility.
- Block-local Gutenberg notices with focus management.
- Structured per-field editing for heuristic or warning-marked citations.
- Lazy-loaded CSL style templates.
- XSS prevention: HTML escaping for citation text, `</` escaping in script blocks, HTML tag stripping from CrossRef metadata.
- Input caps: 50 entries per paste, 1 MB max input size.
- GitHub Actions CI: lint, test, build, PHPUnit, Psalm, CodeQL, Codecov, Playwright Playground smoke tests, runtime matrix.
- Multisite runtime smoke coverage with network activation on an Apache/PHP/latest-WordPress lane.
- Release workflow with tag-triggered GitHub Release and zip artifact, plus WordPress.org release packaging with third-party notices.
- WordPress Playground blueprint for instant evaluation.
- Lifecycle end-to-end tests for activate, deactivate, and delete flows.
- Lifecycle CI coverage.
- Refined WordPress.org branding assets, including updated banner and icon artwork.
- Bundled interface locale files for French, German, Dutch, Swedish, Spanish, Italian, Portuguese, Polish, Russian, Japanese, Simplified Chinese, Korean, Serbian, Croatian, Brazilian Portuguese, Hindi, Bengali, Tamil, and Telugu.
- 25 additional regression tests covering REST defaults, structured-edit cancellation races, focus helper behavior, manuscript/review italics branches, BibTeX aliases, thesis COinS output, and corrected JSON-LD mappings.
- New dedicated hook test files for `use-citation-editor-state` and `use-entry-focus`.
- PHP utility-function tests for REST/export helper behavior, formatter normalization, block collection, and JSON encoding.

### Changed

- Improved reset icon from minus to counterclockwise arrow for clarity.
- BibTeX exports preserve Unicode quotation marks instead of TeX quote ligatures for cleaner Zotero, Mendeley, and BibTeX-family imports.
- `aria-label` on bibliography section now matches custom heading text when set.
- Added an accessible name to citation entry buttons.
- Added `role="region"` and `aria-label` to the editor notice container.
- Added `prefers-reduced-motion` override for action button transitions.
- Added `focus-visible` outline to bibliography list entries.
- Removed the redundant `aria-label` from the inline edit input.
- Aligned WordPress.org-facing package identifiers around the approved `borges-bibliography-builder` slug while preserving the existing block namespace and saved CSS classes for content/theme compatibility.
- Normalized GitHub, Playground, Plugin URI, security-reporting, and language-header URLs around `dknauss/borges-bibliography-builder`.
- Standardized the first public release package on `borges-bibliography-builder.zip` with no transition zip.
- Removed dead exports and branches in the parser and style registry, including the unused `SUPPORTED_INPUT_MESSAGE` re-export and experimental style-picker path.
- Psalm failures now block CI instead of running with `continue-on-error`.
- Playwright smoke tests now use configurable frontend and REST paths through `SMOKE_FRONTEND_PATH` and `SMOKE_REST_PATH`.

### Security

- Overrode the vulnerable transitive development dependency `basic-ftp` to the patched release.

### Fixed

- REST responses now treat `outputJsonLd` as enabled when the attribute is absent from stored block attributes, matching the block default for older or migrated blocks.
- Structured edit cancellation now guards both before and after bibliography formatting resolves, preventing stale formatted data from being committed after a late cancel.
- The PHPUnit `wp_strip_all_tags()` stub now matches WordPress behavior and no longer collapses whitespace, exposing plain-text rendering bugs more accurately.
- `jsonld.js` now maps chapter citations with a container title to `isPartOf: { @type: "Book" }`, and maps `review-book` to `Review`.
- `coins.js` now emits dissertation-specific COinS metadata for thesis citations instead of falling back to the journal format.
- ABNT/NBR 6023:2018 formatter normalization now collapses duplicate page markers such as `p. p.` and `p. pp.`.
