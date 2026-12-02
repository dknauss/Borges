# Bundled citation styles

Borges formats bibliographies with `citeproc-php` against nine CSL styles and three locales that live in this repository:

- styles: `packages/citation-style-language-styles/`
- locales: `packages/citation-style-language-locales/`

## Why they are project-authored

The CSL project's official styles and locales are licensed CC BY-SA 3.0, which is not GPL-compatible. WordPress.org requires GPL-compatible code and assets, so Borges must not bundle them (see `THIRD-PARTY-NOTICES.txt` and `SPEC.md`).

Instead, every style here was written for Borges from its style manual's own rules, and is licensed GPL-2.0-or-later. Style rules themselves are not copyrightable. The official CSL files were not used as a source.

Earlier releases shipped about 2 KB stand-ins. Those initialized every given name, dropped volume, issue and pages, and ignored editors, translators, editions and access dates. The locales had no month names or quotation marks, and pt-BR was a copy of English.

## Styles

| Key | File | Source | Notes |
| --- | --- | --- | --- |
| `chicago-notes-bibliography` | `chicago-notes-bibliography.csl` | Chicago Manual of Style, 18th ed. (2024), ch. 14 (bibliography entries) | First author inverted, "and" before the last name, 7+ authors cut to 3 + "et al."; publisher without place; no month when a journal has volume and issue |
| `chicago-author-date` | `chicago-author-date.csl` | Chicago Manual of Style, 18th ed. (2024), ch. 15 | Year after the author; 7+ authors cut to 3 + "et al."; publisher without place; journal form `27 (2): 97–111` |
| `apa-7` | `apa.csl` | APA Publication Manual, 7th ed., ch. 9–10 | Initials, `&`, up to 20 authors, 21+ as the first 19, "…", and the last; no publisher place |
| `mla-9` | `modern-language-association.csl` | MLA Handbook, 9th ed., ch. 5 | 3+ authors as "First, et al."; MLA month abbreviations (June, July, Sept.) |
| `harvard` | `harvard1.csl` | Cite Them Right, 13th ed. (2025) | en-GB; publisher without place; `article 108125` for numbered articles; initials without spaces, 4+ authors "et al.", `(eds)`, `edn`, single quotes, "Available at: … (Accessed: …)" |
| `ieee` | `ieee.csl` | IEEE Reference Guide (2023) | Initials first; 7+ authors as first + "et al."; `doi:` form; "[Online]. Available:" |
| `vancouver` | `vancouver.csl` | NLM *Citing Medicine*, 2nd ed. (ICMJE) | `Green S`; 7+ authors as 6 + "et al."; `2020 Apr;27(2):97-111`; "[Internet] … [cited …]" |
| `oscola` | `oscola.csl` | OSCOLA, 5th ed. (2026) (bibliography) | en-GB; a DOI is preferred and needs no access date; `Alvarez MI`, 4+ "and others"; `(2020) 27 Journal 97`; `Smith v Jones [2019] UKSC 12`; no final full stop |
| `abnt` | `abnt.csl` | ABNT NBR 6023:2025 | pt-BR; a DOI needs no access date; SURNAMES in capitals, `;` between authors, 4+ "et al."; `3. ed.`, `(org.)`, `In:`, `[S. l.]`, `[s. d.]`, "Disponível em: … Acesso em: …" |

Each style follows its manual's current edition, last checked on 2026-10-05. When a manual publishes a new edition, update the style's rules, the edition named in its header comment, this table, and the goldens in `tests/fixtures/csl-styles/` (review every changed line), in one change. Already-saved bibliographies keep their text until an entry is added or edited, or the style is changed.

**OSCOLA tables.** OSCOLA 5 (§§1.6–1.7) lists primary sources in tables before the bibliography. When an OSCOLA block holds a `legal_case`, `legislation`, `bill`, `regulation`, or `treaty`, `save()` splits it into groups declared in `includes/styles.json` (`groups`): Cases ("Re X" and "In re X" filed under X), Legislation (`legislation` and `bill`, then `regulation`, so statutory instruments follow statutes), Treaties, and Secondary Sources (every other type, one list). Case names, the short titles of Acts and statutory instruments, and treaty names stay roman (each group's `romanTitles`); secondary sources italicize titles as usual. A statutory instrument (`regulation`) prints its SI number after the title: "Air Navigation Order 2016, SI 2016/765" (OSCOLA 5 §2.5). Each group is a `<div>` with a label one level below the block heading (a `<p>` when the heading is a paragraph or an `h6`) and a list named by it. A block of secondary sources alone stays one list. Not yet done: tables split by jurisdiction, statute sections as sub-entries, and "R v" cases filed under the defendant's name (they file under R). See `docs/planning/oscola-grouping-plan.md`.

**Software.** A `software` entry prints its `version` and, when it has no `issued` date, its `accessed` date wherever the manual gives one, rather than falling through to the book form, which dropped both: APA 7 `Title (Version 1.0) [Computer software]` (§10.10); Chicago `Title. Version 1.0. Publisher, year.`, or `Accessed …` in place of "n.d." when undated (14.169, 14.175); MLA 9 version as a core element after the container; Cite Them Right `Title (Version 1.0) [Computer program]`; IEEE `Title, Version 1.0. Publisher, year. Accessed: …`; *Citing Medicine* `Title [computer program]. Version 1.0. … [cited …]`; OSCOLA `(version 1.0, Publisher year)`; ABNT `Versão 1.0.` The version label is each locale's `version` term.

**Reviews.** A `review` or `review-book` entry prints the work it reviews (`reviewed-title`, and `reviewed-author` when there is one) after its own title, rather than falling through to the journal form, which dropped both. A review with a `volume` or `issue` keeps its style's journal form; any other review takes the newspaper and magazine form, so a newspaper review keeps its full date (Chicago used to print "New York Times (October 2023)"). The manual forms are Chicago 18 `Review of Title, by Author.` before the periodical (chapter 14, and the same in author-date); APA 7 `[Review of the book Title, by A. Author]` after the review's title (§10.7), or `[Review of Title, by A. Author]` for a `review`, since CSL does not record what kind of work it reviews; and MLA 9 `Review of Title, by Author.` Cite Them Right, the IEEE Reference Guide, *Citing Medicine*, OSCOLA 5, and NBR 6023 give no review form Borges follows, so their styles use a plain one: Harvard and IEEE `…, review of Title, by A. Author, Periodical`; Vancouver `Title [review of Title, by Author A].`, after *Citing Medicine*'s bracketed notes; OSCOLA `‘Title’ (review of Title, by Author)`, bracketed because OSCOLA has no full stops to set the words apart; and ABNT `Resenha da obra de: AUTHOR, Given. Title.` (`Resenha da obra: Title.` with no reviewed author), the form Brazilian university guides give. With no `reviewed-author` the words end at the title, with no dangling "by"; with no `reviewed-title` nothing is added. The reviewed title is italicized as a book title (save()'s `reviewedTitleItalics`), and the `works` sentence-case styles (APA, Harvard, Vancouver) case it as they do any other work's title.

**Full notes.** Chicago Notes-Bibliography and OSCOLA also carry a `<citation>` layout (since 1.24.0): the full form of a note, used the first time a footnote cites a work (#243, `docs/planning/note-citations-plan.md`). `POST /bibliography/v1/format` renders it with `"layout": "citation"`, each item on its own as a first citation, with its pinpoint from the request's `locators` list (passed to citeproc-php as the CSL `locator`, printed as typed with no label). Borges works out note positions itself and builds later, short notes in the editor (`src/lib/note-positions.js`, `src/lib/citation-short-form.js`), so the layouts need no `position` tests, and citeproc-php's single "last cited?" test does not matter. Neither layout ends with a period: the editor finishes the note. The other styles have no `<citation>`, and the route refuses the layout for them. The goldens are `tests/fixtures/csl-styles/notes/<style-key>.txt` (`CslNoteGoldenTest`), each item without and with a pinpoint.

- **Chicago** (CMOS 18, ch. 13): names in natural order, "and" between two, a comma before "and" with three, four or more as the first and "et al."; parts joined by commas; publication facts in parentheses, `Ivan Illich, Tools for Conviviality (Harper & Row, 1973), 12`; `ed.` and `trans.` before the names; an article's pinpoint after the colon in place of its page range, `Journal 27, no. 2 (2020): 100`; magazines, newspapers, and web pages `“Title,” Site, Month Day, Year, URL`, with `accessed …` when undated; theses and preprints `“Title” (PhD diss., University, 2017)`; cases `Name, Reporter Number (Year)`; Acts `Title (Year)`; statutory instruments `Title, Number`.
- **OSCOLA** (OSCOLA 5, §1.2 and the source chapters): the bibliography's forms with names given first, as in the work, with the full stops after initials removed (`HLA Hart`, `Thomas J Becker`; `bibliography_builder_oscola_note_names()`, since citeproc-php ignores `initialize="false"`), four or more as the first and "and others"; the pinpoint after a space, `(OUP 2012) 135`, or after a comma following an article's first page, `(2020) 27 Journal 97, 100`, and a statute's or instrument's title, `Human Rights Act 1998, s 6`. No full stop at the end.

Deviations shared by every style, all forced by how the block stores and renders entries:

- **Titles keep their stored capitalization** in Chicago, MLA, OSCOLA, and ABNT. APA, Harvard, IEEE, and Vancouver print a converted copy in sentence case (next items but one). ABNT's capitalized first word for title-first entries is not applied. The block re-applies italics by finding the stored title text in the formatted entry, so a case-transformed title would lose its italics.
- **URLs and DOIs stay linkable.** The block links `https://` URLs up to the next space. So OSCOLA prints URLs without angle brackets, and ABNT prints DOIs as `https://doi.org/` links.
- **Repeated authors are written out in full,** as Chicago 18, Cite Them Right, ABNT (since 2018), APA, IEEE, and Vancouver all ask. OSCOLA 5 is the second exception, described after this list. MLA 9 is the first: an entry by exactly the same author or authors as the entry before it starts with three hyphens (`---. Title`). The hyphens depend on list order, which the block sets when it sorts, so `save()` adds them (`src/lib/repeated-authors.js`, mirrored in `includes/save-markup.php`), not the CSL style. Screen readers hear the names, not the hyphens. The hyphens are saved as U+2011 non-breaking hyphens, because WordPress's typography filter turns ASCII hyphens into dashes on the front end, and the hidden names carry WordPress's `screen-reader-text` class, so both still display correctly if the plugin is deactivated. The rule is strict, and any doubt keeps the full names:
  - the two author lists must match field for field, so "Borges, Jorge Luis" and "Borges, J. L." stay apart;
  - an entry with manually edited display text is never shortened, nor is one whose text does not start with its own author names;
  - an entry with editors but no author keeps its names (MLA's `---, editor.` form is not applied).

  Only the saved bibliography carries the hyphens. The editor's list, copied text, and the exports keep the full names, so each entry still stands on its own.
- **OSCOLA 5 replaces a repeated first author with a double em dash** (§1.7). One author's works come oldest first, then by title within a year, then the works they wrote with others, by co-author; after the first, the first author's name becomes `——` (two U+2014 characters, which wptexturize leaves alone): "—— Punishment and Responsibility (OUP 1968)", with the comma before the title dropped, and "—— and Honoré AM, Causation in the Law (OUP 1959)". `save()` applies it as it does MLA's hyphens, with the name hidden for screen readers, and as strictly: the first authors must match field for field, both entries must start with the name as OSCOLA writes it (family name, with any non-dropping particle, then initials, or a literal name), and a name with a suffix or a dropping particle, or an entry with manual display text, keeps the full name. The dash never crosses from one of OSCOLA's tables to the next. Both rules are switched on per style in `includes/styles.json`: `repeatedAuthors` (`allAuthors` for MLA, `firstAuthor` for OSCOLA) and `chronologicalAuthors` (OSCOLA's date order).
- **A block can choose its repeated-author mark** (`repeatedAuthorMark`, the sidebar's "Repeated authors", since 1.20.0). `style`, the default, applies the rules above. `none` writes every name out, even in MLA and OSCOLA, for readers who find the marks unclear. A style can also offer the mark its earlier edition used, listed in its `repeatedAuthorMarks` in `includes/styles.json`:
  - `dash`, for both Chicago styles: the 3-em dash of the 17th edition, saved as three U+2014 em dashes (`———. Labyrinths.`), which run together in nearly every font, unlike U+2E3B. Chicago 18 (§13.72) now prefers repeating the names.
  - `underscore`, for ABNT: the line of six underscores and a period (`______. Labyrinths.`) of NBR 6023:2002, which the 2018 revision dropped in favour of repeating the names.

  Both replace the whole author list under the same strict rules as MLA's hyphens, with the names written the way the bundled CSL file writes them: Chicago inverts the first author, joins the rest with a comma before "and", and shortens seven or more to three and "et al."; ABNT writes every name as `FAMILY, Given`, separated by semicolons, shortens four or more to the first and "et al.", and skips any name with a particle or suffix, whose capitals the CSL processor decides. An entry with editors and no author keeps its names (Chicago 17's `———, ed.` form is not applied), and the title is never replaced. A mark the style does not offer is ignored, so switching a Chicago block with the dash to APA prints names, and switching it back restores the dash. The setting changes only the saved bibliography; the editor's list, copied text, and exports keep the full names.
- **Chicago keeps no place of publication for pre-1900 books.** The 18th edition still gives a place for books published before 1900, but CSL cannot compare years, so the place is dropped for every book.
- **No citation numbers.** Numeric styles number with the list element.
- **Journal abbreviations come from the record.** IEEE and Vancouver print a journal article's `container-title-short` when it has one (Vancouver without periods, as NLM writes them; citeproc-php ignores `strip-periods`, so `bibliography_builder_format_csl_items()` removes them for a style that asks for it on that element), and the full title otherwise. Borges does not look abbreviations up: they come from CrossRef, PubMed, RIS `J2`, BibLaTeX `shortjournal`, Zotero's `journalAbbreviation`, or the entry editor's "Journal abbreviation" field. Conference proceedings titles are not abbreviated.
- **Sentence case is applied by the formatter, not the CSL.** APA 7, Harvard (Cite Them Right: "only capitalise the first letter of the first word of the title and any proper nouns"), Vancouver, and IEEE print titles in sentence case, but none of the bundled CSL files uses `text-case`, since CSL's sentence case cannot keep proper nouns. `includes/sentence-case.php` converts a copy of the title before citeproc-php renders it, per the `sentenceCase` entry in `includes/styles.json`: `scope` is `works` (APA, Harvard, Vancouver: every work's title, the book a chapter or entry is in, and the work a review reviews, but not journals, proceedings, legal sources, or software) or `parts` (IEEE: only the titles it quotes), and `subtitle` says whether the first word after a colon is capitalized (APA, IEEE) or not (NLM, Cite Them Right). It converts only a title that reads as title case, keeps acronyms and words with inner capitals, keeps the words English always capitalizes (languages and nationalities, countries and continents, Canadian provinces and territories, US states, months, days, and well-known cities and places of history and legend such as Paris and Babel, from `includes/sentence-case-proper-nouns.php`; names that are also common words, such as May, March, Turkey, China, Reading, and Bath, are left out, and the `bibliography_builder_sentence_case_proper_nouns` filter adds or removes words), keeps words a reference manager protected (CSL-JSON’s `<span class="nocase">`, Zotero’s form, and BibTeX braces such as `{Madonna}`, which import as it; braces around a whole title, which Mendeley adds to every title, protect nothing), skips a non-English `language`, and skips an entry whose CSL `custom` object sets `borges-keep-title-case` (the editor's "Keep title capitalization as entered" checkbox). The stored CSL never changes. The nocase span is the only markup a title keeps in storage, in `title`, `container-title`, and `reviewed-title`: `src/lib/nocase.js` and its PHP mirror in `includes/csl-sanitize.php` strip it wherever a title is read as text (the formatter’s input, display and italic matching, sorting, duplicates, COinS, JSON-LD, microformats, RIS, plain text, filenames, and the editor’s title field), and only CSL-JSON output keeps it. BibTeX export writes it back as braces (citation-js maps it). Zotero’s built-in BibTeX export braces every capitalized word after the first, so its titles keep their capitals in sentence-case styles, as they would in LaTeX. `save()` finds a title that is not in the text as stored without regard to case, so the converted title is still italicized.

## Writing or changing a style

Follow these conventions. Each one works around citeproc-php 2.7 behavior (see `docs/external-eccentricities.md`):

1. **Suffix each part with `.` or `,` inside a space-delimited group.** citeproc-php moves punctuation inside a closing quote, and drops a doubled period ("eds.."), only for an element's own suffix, and only when it is exactly `.`, `,` or `;`. It never does this for a group delimiter.
2. **Use `<text term="editor" form="verb"/>` before the names for role phrases.** A `<label>` placed before a name loses its trailing space ("Translated byHelen").
3. **Choose creators explicitly when later conditions test them.** After `<substitute>`, citeproc-php treats the substituted variable as absent in every later `<if variable>`, so an edited book lost its title. Substitution is safe only when no later condition tests the substituted variable.
4. **Wrap the children of a nested `<choose>` in a delimited `<group>`.** A `<choose>` inside another branch joins its children with no delimiter ("15.Available").
5. **Omit `page-range-format` for en-dash styles.** Any `page-range-format` makes citeproc-php join the range with a hyphen, while none gives a full en-dash range ("97–111"). Vancouver (`minimal`) and ABNT (`expanded`) set one because they want hyphens.
6. **Use explicit `<date-part>` children.** Never use `form="text"` dates. See the "localized dates" entry.
7. **Put `<text variable="year-suffix"/>` right after the year, in a `<group>` with its `<date>`,** in every date macro a style with `"yearSuffix": true` in `includes/styles.json` prints. Split a date that continues past the year (APA's "2020a, March 3") into a year-only `<date>`, the suffix, and a second `<date>` for the rest. `StyleDataTest` checks that only the flagged styles have the slot.
8. **Keep sort keys in separate `sort-*` macros.** The `<sort>` blocks exist for the PHP/JS sort-coordination tests (`tests/phpunit/SortCoordinationTest.php`). Rendering a display macro as a sort key corrupts its name state, so the "and" disappears.

The formatter (`bibliography_builder_format_csl_items()`) also adapts input and output:

- **Per-entry rendering.** Each entry is rendered with its own formatter, because citeproc-php keeps name state across entries: once one entry is cut to "et al.", later entries lose their "and".
- **Year suffixes.** citeproc-php never disambiguates, and per-entry rendering would hide the other entries from it anyway, so for the styles flagged `yearSuffix` (APA, Chicago author-date, Harvard, ABNT) `bibliography_builder_assign_year_suffixes()` sets CSL's `year-suffix` variable: works with the same primary contributors and the same year get a, b, c, … in the order save() lists them (the save port's comparator). Undated works get none. The write routes format only the entries they add or edit, so `bibliography_builder_write_refresh_year_suffixes()` also reformats the stored siblings in each group a write touched (including the group an edited work left).
- **`bibliography_builder_prepare_csl_for_formatter()`**:
  - maps `{ "literal": … }` names to family-only names, because citeproc-php drops names without a family part;
  - derives `page-first`, for OSCOLA.
  - turns a date with a year below 1000 into a year-only literal ("334 BCE", "731"), because citeproc-php renders none of them (`bibliography_builder_early_date_literal()`).
- **`bibliography_builder_normalize_formatted_text()`**:
  - removes the space citeproc-php puts before a label's comma;
  - fully initializes hyphenated given names ("J.-W.", not "J.- woo");
  - moves commas and periods inside closing quotes for `en-US` styles.

## Testing

`tests/phpunit/CslStyleGoldenTest.php` renders `tests/fixtures/csl-styles/items.json` in every style and compares the result with `tests/fixtures/csl-styles/<style-key>.txt`.

The corpus covers:

- books with one or two authors, a translator, and editors only;
- a chapter;
- journal articles with 1, 3, 8 and 22 authors;
- a magazine and a newspaper article;
- webpages with and without a date;
- a thesis, a report, a conference paper and a preprint;
- an entry with no author and no date;
- a case and a statute;
- software with a version, online with an access date and no date, dated with a publisher and a host, and offline with no date.
- a book review in a newspaper and one in a journal, and a review with no reviewed author.

After an intended change:

```sh
BORGES_WRITE_STYLE_GOLDENS=1 composer test:php -- --filter CslStyleGolden
```

Then review the golden diff against the manual.

The same test fails when `vendor/citation-style-language/` is out of date with `packages/`. The formatter reads the vendor copy, so run `composer install` after editing a style.
