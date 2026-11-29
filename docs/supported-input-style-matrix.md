# Supported Input and Style Matrix

This document describes the current real support boundary for the block.

It separates:

-   **first-class structured inputs**
-   **supported formatted citation patterns**
-   **heuristic / review-needed patterns**
-   **unsupported inputs**
-   **selectable bibliography styles**

## Input support tiers

### 1. First-class inputs

These are the most reliable import paths and should be treated as primary supported input.

| Input                                    | Status    | Notes                                                                    |
| ---------------------------------------- | --------- | ------------------------------------------------------------------------ |
| Bare DOI                                 | Supported | Example: `10.1000/xyz123`                                                |
| DOI URL                                  | Supported | Example: `https://doi.org/10.1000/xyz123`                                |
| Partial DOI URL                          | Supported | Example: `doi.org/10.1000/xyz123`                                        |
| `doi:` form                              | Supported | Common malformed-but-encountered variants are normalized where practical |
| BibTeX                                   | Supported | Standard BibTeX entry types                                              |
| BibLaTeX                                 | Supported | `date`, `journaltitle`, `location`, `urldate`, `@online`, `@report`, etc. |
| PMCID                                    | Supported | `PMC3531190`, `PMCID: PMC3531190`; free text with `PMC` + 4 or more digits |
| arXiv                                    | Supported | `arXiv:1706.03762`, arxiv.org abs/pdf URLs, `10.48550/arXiv.…` DOIs; legacy IDs too |
| ISBN                                     | Supported | `ISBN 978-0-14-032872-1`, `ISBN-10: 0140328726`, bare 978/979 ISBN-13; checksum required |
| BibTeX/BibLaTeX language fields          | Normalized | Babel names (`ngerman`, `british`) → BCP 47 (`de`, `en-GB`); others dropped |
| BibTeX/BibLaTeX arXiv eprints            | Normalized | `eprint` + `eprinttype`/`archiveprefix = arxiv` → arXiv abstract URL     |
| Reference-manager `.bib` exports (whole file) | Supported | Zotero (BibTeX, BibLaTeX), Mendeley, EndNote, JabRef. Entries stay whole across blank lines inside fields; `@string` macros resolve; `@comment`, `@preamble`, and `%` lines outside entries are ignored, and in a file with any `@string`, `@comment`, or `@preamble` block all other text between entries is ignored too, as BibTeX does. Corpus: `src/lib/__fixtures__/reference-manager-exports/`, hand-authored files plus real Better BibTeX and JabRef output |
| CSL-JSON (array or single item)          | Supported | A reference manager's CSL JSON export, or Borges's own CSL-JSON download; invalid items are skipped by position |
| BibTeX entries with no cite key          | Supported | EndNote's `@article{` straight into the fields, and Mendeley's `@misc{,`; export builds a key from the author and year |
| EndNote `type` field                     | Normalized | EndNote reference-type names (`Journal Article`, `Book Section`, …) are dropped instead of becoming CSL `genre` |
| RIS records and whole `.ris` exports     | Supported | Zotero, Mendeley, EndNote. Each `TY` … `ER` record is lifted out of the paste, so records mix with DOIs and formatted citations; CRLF line endings are fine. Read by `@citation-js/plugin-ris` with the RIS specification's type tables, as Zotero reads them (`T2` on a conference paper is its event title, `A2` on a book a series editor); `Y2` on a web page is its access date. Corpus: the Zotero and Mendeley `.ris` files in `contributed/` |
| Multiple DOI / BibTeX / RIS entries in one add | Supported | Up to 50 entries per add                                                 |

### 2. Supported formatted citation categories

These are raw formatted citation categories with active parser support.

| Category                  | Status    | Notes                                                                                |
| ------------------------- | --------- | ------------------------------------------------------------------------------------ |
| Books                     | Supported | Includes many Chicago and APA-like book patterns                                     |
| Harvard (Cite Them Right) | Supported | Articles, books, chapters, conference papers, preprints, encyclopedia entries, and web pages; read first in a Harvard bibliography |
| IEEE | Supported | Initials-first names; articles, books, chapters, conference papers, preprints, theses, encyclopedia entries, and web pages; read first in an IEEE bibliography |
| Vancouver (NLM) | Supported | `Surname AB` names; articles, books, chapters, conference papers, preprints, encyclopedia entries, and web pages; PMIDs kept; read first in a Vancouver bibliography |
| ABNT (NBR 6023) | Supported | `SURNAME, Given` names, written back in name case; articles (`v.`, `n.`, `p.`), books, chapters, conference papers, theses, preprints, magazine articles, software, and web pages (`Disponível em:`, `Acesso em:`); read first in an ABNT bibliography or after a surname in capitals |
| OSCOLA (secondary sources) | Supported | `Surname AB` or footnote names; books, articles, chapters, newspaper articles, encyclopedia entries, theses, preprints, conference papers, software, and web pages; read first in an OSCOLA bibliography, where lines ending in a page number paste as separate entries; cases and legislation are not read |
| Journal articles          | Supported | Includes DOI/no-DOI variants and several APA-like forms                              |
| Chapters                  | Supported | Includes common sentence-style chapter citations                                     |
| Webpages                  | Supported | Includes organization-authored pages and common access/modified/effective date forms |
| Social/web platform posts | Supported | Supported where they fit the webpage/social parser patterns                          |
| Reviews                   | Supported | Includes review-book style patterns                                                  |
| Theses / dissertations    | Supported | Includes common Chicago dissertation patterns                                        |

### 3. Heuristic / review-needed support

These are accepted, but the parser may need user review or field cleanup afterward.

| Pattern type                             | Status        | Why                                                            |
| ---------------------------------------- | ------------- | -------------------------------------------------------------- |
| Some APA-like raw citations              | Heuristic     | Accepted via pattern matching rather than a full APA parser    |
| Some free-text webpage/social citations  | Heuristic     | Wide real-world variation means parser confidence may be lower |
| Review-record DOI metadata               | Review needed | Upstream DOI metadata can be incomplete or suspicious          |
| Corporate / institutional author strings | Mixed         | Often supported, but may still need field review in edge cases |

### 4. Unsupported or intentionally limited input

These should fail closed with a notice rather than being treated as supported input.

| Input                                        | Status                         | Notes                                                             |
| -------------------------------------------- | ------------------------------ | ----------------------------------------------------------------- |
| LaTeX documents                              | Unsupported                    | Example: `\\documentclass ... \\printbibliography`                |
| BibLaTeX citation commands                   | Unsupported                    | Example: `\\autocite{einstein}`                                   |
| Arbitrary random prose                       | Unsupported                    | Not all text that looks citation-adjacent is parseable            |
| Broad multimedia / audiovisual raw citations | Limited / mostly unsupported   | Some may parse incidentally, but not yet a declared support class |
| Broad multilingual BibTeX dialects           | Unsupported as a general claim | Only a small tested alias allowlist exists                        |
| JSON that is not CSL-JSON                    | Unsupported as import          | Rejected with its own notice; CSL-JSON arrays and single items import (see section 1) |
| EndNote XML, Word bibliography XML, MODS     | Unsupported as import          | Rejected with its own notice, instead of being read as free text  |

## Non-English BibTeX normalization policy

The plugin treats **standard BibTeX entry types** as the baseline.

It also includes a **small, explicit alias map** for a few non-English entry-type names encountered in testing:

-   `@artikel` → `@article`
-   `@buch` → `@book`
-   `@inbuch` → `@inbook`
-   `@insammlung` → `@incollection`

### Product stance

-   keep **standard BibTeX** as the official baseline
-   keep the current alias map as a **documented convenience layer**
-   expand aliases only through a deliberate, tested allowlist

This avoids overpromising broad multilingual BibTeX support.

## Selectable bibliography styles

These are style outputs, not raw-input parsing promises. Each style is written for Borges from its manual; see [`docs/csl-styles.md`](./csl-styles.md) for sources and deviations.

### Enabled now

| Style                      | Status  | Notes                  |
| -------------------------- | ------- | ---------------------- |
| Chicago Notes-Bibliography | Enabled | Default style          |
| Chicago Author-Date        | Enabled | Alternate Chicago mode |
| APA 7                      | Enabled | Core author-date style |
| MLA 9                      | Enabled | Core author-title style |
| Harvard                    | Enabled | Core author-date style |
| Vancouver                  | Enabled | Core numeric style     |
| IEEE                       | Enabled | Core numeric style     |
| OSCOLA                     | Enabled | Specialized legal style |
| ABNT                       | Enabled | Associação Brasileira de Normas Técnicas / NBR 6023:2025 |

### Planned later

| Style  | Status        |
| ------ | ------------- |

## Important distinction: input style vs output style

A style being selectable for bibliography output does **not** mean the block fully supports arbitrary raw citations written in that style.

Current example:

-   **APA 7 output** is selectable now.
-   **APA-style raw citation parsing** is only partial and pattern-based.

So the safest product wording is:

-   bibliography **styles** may be selectable
-   raw citation **input support** is narrower and category-based

## Metadata output layers

Current defaults:

| Layer    | Default |
| -------- | ------- |
| JSON-LD  | On      |
| COinS    | Off     |
| CSL-JSON | Off     |

Meaning:

-   JSON-LD is the default semantic/discovery layer
-   COinS is optional for citation-manager workflows
-   CSL-JSON is optional for scholarly interoperability workflows

Practical reasons to enable the optional layers:

-   Enable **COinS** if you want Zotero or similar browser-based citation tools to detect and save citations directly from the published page.
-   Enable **CSL-JSON** if you want other scholarly tools, scripts, or services to reuse the bibliography's structured citation data directly.

## Exports

Currently available:

-   **CSL-JSON export** from the editor for downloading the current bibliography as structured citation data
-   **BibTeX export** from the editor for reference-manager and scholarly-writing workflows
-   **RIS export** from the editor for citation-manager interoperability workflows

## Notes

-   Long-term relief for unsupported raw citation formats is planned via **manual citation entry**.
-   Notes-style bibliographies do not necessarily show pinpoint page references for books; those are often note-level rather than bibliography-level data.
-   Heuristic parsing support should be treated as practical and evolving, not as a guarantee of comprehensive style parsing.
