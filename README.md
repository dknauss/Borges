# Borges Bibliography Builder for WordPress

![](.wordpress-org/banner-1544x500.png)

[![License: GPL v2+](https://img.shields.io/badge/License-GPLv2%2B-blue.svg)](https://www.gnu.org/licenses/gpl-2.0.html) [![Latest Release](https://img.shields.io/github/v/release/dknauss/Borges)](https://github.com/newlocalmedia/Borges/releases) [![Security Policy](https://img.shields.io/badge/security-policy-4c1)](SECURITY.md) [![Docs](https://img.shields.io/badge/docs-available-0a7ea4.svg)](docs/)
[![WordPress tested](https://img.shields.io/badge/WordPress-6.4%E2%80%937.1-21759b.svg?logo=wordpress&logoColor=white)](https://github.com/newlocalmedia/Borges/actions/workflows/runtime-matrix.yml)
[![PHP tested](https://img.shields.io/badge/PHP-8.1%E2%80%938.5-777bb4.svg?logo=php&logoColor=white)](https://github.com/newlocalmedia/Borges/actions/workflows/runtime-matrix.yml)
[![CI](https://github.com/newlocalmedia/Borges/actions/workflows/ci.yml/badge.svg)](https://github.com/newlocalmedia/Borges/actions/workflows/ci.yml)
[![Runtime matrix](https://github.com/newlocalmedia/Borges/actions/workflows/runtime-matrix.yml/badge.svg)](https://github.com/newlocalmedia/Borges/actions/workflows/runtime-matrix.yml)
[![CodeQL](https://github.com/newlocalmedia/Borges/actions/workflows/codeql.yml/badge.svg)](https://github.com/newlocalmedia/Borges/actions/workflows/codeql.yml)
[![codecov](https://codecov.io/gh/dknauss/Borges/branch/main/graph/badge.svg?token=2MSXL46VTF)](https://codecov.io/gh/dknauss/Borges)
[![Playground: Release](https://img.shields.io/badge/Playground-Release-3858e9.svg?logo=wordpress&logoColor=white)](https://playground.wordpress.net/?blueprint-url=https://raw.githubusercontent.com/newlocalmedia/Borges/main/playground/blueprint.json)
[![Playground: Main build](https://img.shields.io/badge/Playground-Main%20build-8858e9.svg?logo=wordpress&logoColor=white)](https://playground.wordpress.net/?blueprint-url=https://raw.githubusercontent.com/newlocalmedia/Borges/main/playground/blueprint-main.json)
[![WordPress.org](https://img.shields.io/badge/WordPress.org-Install-21759b.svg?logo=wordpress&logoColor=white)](https://wordpress.org/plugins/borges-bibliography-builder/)
[![Storybook](https://img.shields.io/badge/Storybook-Components-ff4785.svg?logo=storybook&logoColor=white)](https://newlocalmedia.github.io/Borges/storybook/)

Borges Bibliography Builder is named after Jorge Luis Borges (1899–1986), the Argentine writer, essayist, poet, and librarian whose work imagined infinite libraries, invented books, and self-referential labyrinths.

Borges, the plugin, adds a single bibliography builder block to the WordPress editor. It transforms pasted scholarly references — DOI numbers/URLs, PubMed/PMID and PubMed Central/PMCID identifiers, arXiv IDs, ISBNs, BibTeX and BibLaTeX entries, RIS records, and supported formatted citations — into a semantically rich, auto-sorted bibliography with static saved output. Export your work as CSL-JSON, BibTeX, BibLaTeX, and RIS for Zotero, Mendeley, EndNote, JabRef, BibDesk, and similar tools.

No shortcodes. No citation database tables or long-lived settings. Static HTML output survives plugin deactivation.

Just write out your citations or paste DOIs, PubMed/PMID identifiers, and BibTeX code, up to 50 at a time. Easily build a formatted, auto-sorted bibliography in any supported style.

## Try it in WordPress Playground

Install the public release from [WordPress.org](https://wordpress.org/plugins/borges-bibliography-builder/), or launch a disposable WordPress instance with the plugin preinstalled — no setup, no database, and gone when you close the tab. Two Playground demos are available:

- **[Try the released version](https://playground.wordpress.net/?blueprint-url=https://raw.githubusercontent.com/newlocalmedia/Borges/main/playground/blueprint.json)** — installs the latest GitHub Release ZIP (the same build published to WordPress.org) through the WordPress Playground CORS proxy. Use this to try the current stable plugin.
- **[Try the current main build](https://playground.wordpress.net/?blueprint-url=https://raw.githubusercontent.com/newlocalmedia/Borges/main/playground/blueprint-main.json)** — installs the development build of the `main` branch from the rolling `main-preview` pre-release, which CI refreshes on every push to `main`. Use this to preview unreleased changes ahead of the next release; it is not a stable build.

If Playground stops with “Ooops! WordPress Playground had a hiccup!” or the editor opens blank, choose **Try again** or reload. That comes from Playground itself in Chrome and other Chromium browsers ([WordPress/wordpress-playground#4419](https://github.com/WordPress/wordpress-playground/issues/4419)), not from the demo; in Chrome, DevTools → Application → Service Workers → **Update** clears it for good, and Firefox and Safari aren't affected.

Every demo opens the block editor on a ready-made demo page, with the Welcome Guide out of the way:

- Copy-ready samples of every accepted input: DOIs (bare, `doi:`, and doi.org links), PMIDs, PMCIDs, arXiv IDs (modern, legacy, arxiv.org links, and arXiv DOIs), ISBN-13 and ISBN-10, BibTeX and BibLaTeX entries, and formatted book, article, chapter, and webpage citations. An empty Bibliography block waits below them.
- Short notes on the key features: styles, editing, manual entry, duplicates, ordering, exports, per-entry Cite / Export, machine-readable output, and the REST data.
- Three example bibliographies: Chicago notes-bibliography with Cite / Export, APA 7, and IEEE. These need a release with the PHP port of `save()` (1.7.0 or later); older releases show a note in their place.

Both demo Blueprints explicitly request PHP `intl` support because editor-time CSL formatting runs through the plugin's local PHP formatter. The WordPress.org Preview blueprint is separate; WordPress.org installs Borges automatically there, and the blueprint only seeds demo content and auxiliary plugin setup.

## Screenshots

| Front-end output | Block inserter |
|---|---|
| ![](.wordpress-org/screenshot-1.png) | ![](.wordpress-org/screenshot-2.png) |
| The rendered bibliography on the site front end with hanging indents, italic titles, and linked DOIs — all styled by the active theme. | Discover the Bibliography block in the block inserter by searching for "Bibliography." |

| Import form | Cite in a paragraph | Manual entry |
|---|---|---|
| ![](.wordpress-org/screenshot-3.png) | ![](.wordpress-org/screenshot-4.png) | ![](.wordpress-org/screenshot-5.png) |
| Paste DOIs, PubMed/PMID identifiers, BibTeX, RIS, or free-text citations into the import form. Hover any entry to reveal copy, edit, and delete actions. | Choose Cite in any paragraph, pick an entry, and add a page or chapter. Borges inserts a short citation in the bibliography's style, such as "(Illich 1973, 12)", that links to its entry. | Switch to Manual Entry to build a citation field by field: Publication Type, Author, Title, Container, Publisher, Year, Pages, DOI, and URL. These fields are populated automatically from DOIs, PubMed/PMID records, and any pasted input that can be parsed. |

| Structured field editor | Numeric reorder | Settings sidebar |
|---|---|---|
| ![](.wordpress-org/screenshot-6.png) | ![](.wordpress-org/screenshot-7.png) | ![](.wordpress-org/screenshot-8.png) |
| Correct imported or free-text citations in place with the structured field editor — fix individual fields without retyping the whole entry. | For numbered styles such as IEEE and Vancouver, reorder entries with the up and down controls (or Alt+Arrow keys) to set citation numbering. | Choose the citation style, the visible heading and its heading level, and toggle metadata output — JSON-LD, COinS, CSL-JSON, and the per-entry Cite / Export panel — from the block settings sidebar. |

| Exports | Reader Cite / Export |
|---|---|
| ![](.wordpress-org/screenshot-9.png) | ![](.wordpress-org/screenshot-10.png) |
| Export the whole bibliography from the sidebar: copy as plain text, or download CSL-JSON, BibTeX, BibLaTeX, or RIS. | Readers can expand the per-entry Cite / Export panel on the published page to copy a citation or download it as RIS, CSL-JSON, BibTeX, or BibLaTeX. |

## Installation

1. Upload the plugin files to `/wp-content/plugins/borges-bibliography-builder/`, or install directly through the WordPress plugin screen.
2. Activate the plugin through the **Plugins** screen in WordPress.
3. Add the **Bibliography** block to any post or page.
4. Paste DOI(s), PubMed/PMID identifiers, BibTeX entries, RIS records, or supported citations.

## Compatibility

- **WordPress** 6.4+; tested up to WordPress 7.1.
- **PHP** 8.1+.
- **Multisite** — supported and covered by CI smoke testing.

Developer-facing CI/runtime coverage details are listed in the development section below.

## Footprint & Performance

Borges is a static-output block: formatted bibliography HTML, JSON-LD, and COinS are baked into post content at save time, so **published pages add zero database queries and zero server-side formatting** — the citeproc engine and metadata lookups run only while you edit. All figures below are hand-verified; re-derivation commands live in [`docs/current-metrics.md`](docs/current-metrics.md).

| Metric | Value |
|---|---|
| First-party PHP | ~2,077 LOC main plugin file; ~8,005 LOC total with `includes/` |
| JS source (`src/`) | ~9,956 LOC |
| Frontend runtime shipped to visitors | `view.js` ~1.4 KB + `style-index.css` ~2.9 KB, no script dependencies, enqueued only when the block is present |
| Installed footprint | ~1.9 MB (`vendor/` ~792 KB, translations 724 KB, build assets ~324 KB) |
| Distributed ZIP (latest v1.7.0 release) | ~541 KB (553,699 bytes) |
| **Added DB queries per page** | **0** — regardless of block or citation count |
| Autoloaded options / registered settings / cron / custom tables / custom post types | none |
| `render_callback` on the frontend | none (static `save()` only) |

The only per-visitor cost is the small `view.js`/`style-index.css` pair, loaded solely on pages that contain a bibliography. Deactivating the plugin leaves the rendered bibliographies intact as static HTML.

Editor-time PMID and formatting results are cached in the object cache and in short-lived, non-autoloaded `_transient_bbb_*` transients — written only while editing, never on a visitor request. (DOI imports are deduped in a browser-session cache, not stored server-side.)

## Recent Release Highlights

- **1.23.1** — Fixes an editor freeze on pastes with a very long run of initials.
- **1.23.0** — Italic titles in annotations, which are now set off from their citations; DataCite DOIs for datasets and software; ABNT and OSCOLA citations paste as text.
- **1.22.0** — Requires PHP 8.1; software entries print their version and access date in every style; a link pasted on its own opens Manual Entry; webpage citations keep a day-less date; no PHP 8.5 deprecation notices from formatting.
- **1.21.0** — Bibliographies in emails built from the saved post (WordPress.com and Jetpack newsletters) without bullets; heading alignment in the block toolbar.
- **1.20.0** — A Repeated authors setting (names written out, Chicago's 3-em dash, ABNT's underscore line); Harvard, IEEE, and Vancouver citations paste as text; the heading centered again, with a Heading Alignment setting; cleaner PubMed records; `/format` answers `400` without `cslItems`.
- **1.19.1** — OSCOLA tables of legislation and treaties in roman and statutory instruments with their SI number; name particles kept in JSON-LD author names; the style-change notice dismissed after Update citations.
- **1.19.0** — In-text and margin citations with a Cite control, page locators, and Update citations after a style change; annotated bibliographies; microformats (`h-cite`) for each entry; full citation records in Yoast SEO’s graph; journal abbreviations in RIS; sentence case in Harvard.
- **1.18.0** — Sentence case in APA 7, Vancouver, and IEEE, with a per-entry opt-out; journal abbreviations in IEEE and Vancouver; OSCOLA repeated authors; new bibliographies start with an h2 that takes the theme's heading styles; citation links without `nofollow` or `noreferrer`; the bibliography named by its visible heading.
- **1.17.0** — OSCOLA 5 tables of cases, legislation, and treaties; JSON-LD that passes Google's Rich Results Test, with cited works linked from the page on every site; COinS item types for Zotero; VoiceOver reads the bibliography as a list again in Safari; arXiv numbers print once in APA 7 and IEEE.
- **1.16.0** — RIS import from Zotero, Mendeley, EndNote, and other reference managers; BC dates and years before 1000 in every style; fuller JSON-LD containers and COinS author lists as published posts render; single-author-first sorting in Chicago notes and OSCOLA and Portuguese leading articles skipped in ABNT; `wp borges duplicates`.
- **1.15.0** — Opt-in bulk reformat and bulk deduplicate across posts through REST, abilities, and `wp borges reformat` / `deduplicate`, with a per-user rate limit; editing a citation can no longer turn it into a duplicate.
- **1.14.0** — Same-author, same-year works are lettered (2020a, 2020b) in APA, Chicago author-date, Harvard, and ABNT; read-only WP-CLI commands `wp borges list`, `export`, and `validate`.
- **1.13.0** — Richer JSON-LD for each cited work (an `@id`, identifiers and `sameAs` links, the periodical chain, pages, and a closer schema.org type), added as published posts render; with Yoast SEO or Rank Math the post's Article lists the works under `citation`; a filter sets site-wide output defaults for new bibliographies.
- **1.12.0** — Bibliographies read correctly in newsletters and feeds (no blanket italics or broken Cite / Export panel); names with particles sort per style; no period after a "?" or "!" title; reformatting after an edit renders only the changed entries; opt-in write abilities (WordPress 6.9+) wrap the write routes.
- **1.11.0** — Cited works are nested in one JSON-LD `ItemList`, so link previews such as Mastodon's no longer credit a cited source as the post's author (published posts are corrected as they render); bibliographies over 50 citations format again.
- **1.10.0** — Imports library catalog numbers (OCLC, LCCN, Open Library edition IDs) and Internet Archive items and ARKs through Open Library and the Internet Archive; "Edit fields" works on every citation and saves only the fields you change; an optional Google Books API key (constant or filter) for the ISBN fallback; "Place: Publisher" and CJK author names parse correctly.
- **1.9.1** — Pasted CSL-JSON (a reference manager's CSL JSON export) imports as citations; a quoted title, such as a Chicago web page, is no longer also italicized; the JSON-LD DOI link keeps its slash.
- **1.9.0** — A Heading Level setting prints the block's visible heading as a real heading (`<h2>`–`<h6>`), so the bibliography appears in the page's heading outline; the default stays a paragraph.
- **1.8.2** — The structured edit form stores every text field as plain text, dropping markup typed or pasted into it.
- **1.8.1** — Renders `<i>`/`<em>` in stored citation text as italics and drops other tags instead of printing them; GitHub Releases now open with the version's CHANGELOG section.
- **1.8.0** — Moves Chicago (18th ed.), Harvard (Cite Them Right 13), OSCOLA (5th ed.), and ABNT (NBR 6023:2025) to their current editions; adds MLA 9's three hyphens for repeated authors, accessible and stable without the plugin; adds an Article number field for journal articles, filled from DOI imports; keys the formatter cache on each style's contents.
- **1.7.0** — Rewrites all nine citation styles in full from their manuals (GPL, project-authored); fixes organization authors, invalid blocks across editor languages, mistranslated strings, and reference-manager `.bib` imports; adds review routes and abilities plus opt-in write routes for citations, block settings, and style changes; the runtime matrix now tests the release package, formatter parity, and the write routes on every PHP version.
- **1.6.0** — Adds PubMed Central (PMCID), arXiv, and ISBN import (Open Library with a Google Books fallback), test-pinned BibLaTeX import, and three read-only WordPress Abilities on WordPress 6.9+; fixes invalid `lang` attributes from BibTeX/BibLaTeX language fields.
- **1.5.1** — Adds WordPress 7.1 compatibility and fixes clipboard fallback behavior when the browser exposes clipboard access but rejects the write.
- **1.5.0** — Security release that hardens public bibliography reads, formatter inputs, generated links, script-block output, and PubMed redirect handling; it also adds the current Block Accessibility Checks 4.0 integration.
- **1.3.4** — Refreshes the translation template plus 19 seed PO/MO locale pairs, adds CI validation for i18n artifacts, clarifies the bundled seed versus official language-pack policy, and archives historical planning notes out of active docs.
- **1.3.3** — Restores DOI imports in WordPress Playground with direct CrossRef CSL transform lookups, serializes DOI requests for CrossRef's public concurrency limit, and adds a PubMed sample to the demo starter content.
- **1.3.0** — Enforces an explicit 50-citation cap with editor warnings, guards all editor mutation flows against stale async results, removes a redundant formatter call in the manual-entry path, prunes non-runtime vendor dead weight from the release zip, and caches successful PMID responses while deduplicating concurrent DOI requests.
- **1.2.0** — Adds PubMed/PMID import through an authenticated REST proxy, BibLaTeX export, manual reordering for numeric styles, full-bibliography reformat parity, and compact matrix coverage across all nine styles.
- **ABNT / NBR 6023:2025** — Brazilian bibliography output is available as ABNT (Associação Brasileira de Normas Técnicas) with `pt-BR` defaults and the `Referências` heading.
- **1.1.x accessibility** — Adds optional Block Accessibility Checks integration and restores visible keyboard focus on editor row actions.

## Features

- **Multiple input paths** — Add bare DOIs, DOI URLs, PubMed/PMID and PubMed Central/PMCID records, arXiv IDs and links, ISBNs, BibTeX and BibLaTeX entries, and supported formatted citations.
- **Nine citation styles** — Chicago Notes-Bibliography by default, with Chicago Author-Date, APA 7, Harvard, Vancouver, IEEE, MLA 9, OSCOLA, and ABNT (Associação Brasileira de Normas Técnicas / NBR 6023:2025) selectable, each following its manual's current edition (see [docs/csl-styles.md](./docs/csl-styles.md)). Each style is a [Citation Style Language](https://citationstyles.org/) (CSL) file written for Borges and rendered by [citeproc-php](https://github.com/pkp/citeproc-php), which the [Public Knowledge Project](https://pkp.sfu.ca/) maintains.
- **In-text and margin citations** — A **Cite** control in any paragraph (including a theme's margin-note style) links a short citation, such as "Illich, *Tools for Conviviality*, 12", "(Illich 1973, 12)", or "[2]", to its entry in a bibliography on the same post. It is a plain anchor link, so it works without JavaScript. After a style change, **Update citations** rewrites them in the new style, keeping each page number.
- **Structured editing** — Per-field editing for every citation, whatever its source, plus a plain-text override for the displayed line.
- **Annotated bibliographies** — Add your own note to any entry (stored in its CSL `annote`) and turn on "Show annotations" to print the notes under their entries. Annotations travel with CSL-JSON, BibTeX, BibLaTeX, and RIS exports and imports.
- **Repeated authors** — MLA 9's three hyphens and OSCOLA 5's double em dash apply by default. The "Repeated authors" setting can write the names out instead, or bring back Chicago 17's 3-em dash or ABNT's pre-2018 underscore line; screen readers always hear the names.
- **Semantic output** — `role="doc-bibliography"`, `lang` attributes, and hanging-indent styling without deprecated bibliography-entry ARIA roles.
- **JSON-LD** — Schema.org structured data for search engines, AI systems, and semantic consumers (on by default). The cited works are nested in one `ItemList`, so none is mistaken for the page itself.
- **Microformats** — Each entry is an `h-cite` with its title, authors, date, DOI, URL, and container, so IndieWeb tools read the bibliography as citations. Added as the page renders; the `bibliography_builder_enrich_microformats` filter turns it off.
- **COinS** — Optional OpenURL spans for browser-based citation manager detection, especially Zotero and legacy OpenURL workflows.
- **CSL-JSON output** — Optional machine-readable metadata for citation-manager, citeproc, and scholarly-service interoperability.
- **Export** — Download the current bibliography as CSL-JSON, UTF-8 BibTeX, BibLaTeX, or RIS; copy individual citations or the full bibliography as plain text.
- **Static save** — Bibliography HTML and metadata are baked into post content at save time.
- **Accessible editor UX** — Focus management, block-local Gutenberg notices, keyboard escape/cancel flows, and row action controls.
- **Block Accessibility Checks integration** — Optional. With [Block Accessibility Checks](https://wordpress.org/plugins/block-accessibility-checks/) **4.0 or later** active, the block registers four configurable authoring-time checks (empty bibliography, missing heading, raw URL link text, all metadata outputs disabled). Version 4.0 replaced that plugin's registration API, so on 3.x the integration stays dormant and no checks appear; Borges works normally either way.
- **Translation-ready interface** — strings use the `borges-bibliography-builder` text domain; WordPress.org publishes language packs as community translations are approved. (See **Language Support** below.)

## Reference Manager Compatibility

Borges is reference-manager-friendly by design. It outputs portable CSL-JSON, BibTeX, BibLaTeX, RIS, DOI links, Schema.org JSON-LD, and optional COinS metadata so your bibliographies can be imported directly into the most widely used bibliography management and academic publishing software.

| Tool or workflow | How Borges supports it |
|---|---|
| **Zotero** | Strong compatibility through DOI links, BibTeX, RIS, CSL-JSON, and optional COinS metadata. Tested with the [@zotero](https://github.com/zotero) SaaS, macOS app, and Chrome browser extension from [@digitalscholar](https://github.com/digitalscholar). |
| **Mendeley** | Compatible with Elsevier's [@Mendeley](https://github.com/Mendeley) SaaS, macOS app, and Chrome browser extension through BibTeX/RIS exports; DOI-backed entries are also browser-importer friendly. Use export/copy actions for non-DOI entries rather than relying on extension autodetection. |
| **EndNote** | Compatible through RIS and BibTeX imports. EndNote XML is deferred as a Borges export format unless user feedback and/or future testing show a practical gap that RIS and BibTeX do not cover. |
| **JabRef, BibDesk, LaTeX** | Compatible through UTF-8 BibTeX and BibLaTeX exports for BibTeX/Biber and LaTeX-family workflows. |
| **CSL / citeproc tools** | Compatible through CSL-JSON, which is the plugin's canonical structured data model. |

## Language Support

WordPress.org language packs are generated from [translate.wordpress.org](https://translate.wordpress.org/projects/wp-plugins/borges-bibliography-builder/) after the Stable translation project reaches the approval threshold for a locale. The live WordPress.org plugin page's **Languages** list is the canonical list of currently published language packs; English (US) is the source language and is not counted as a translated locale.

This repository/package currently includes seed PO/MO files for translator review and import in `fr_FR`, `de_DE`, `nl_NL`, `sv_SE`, `es_ES`, `it_IT`, `pt_PT`, `pl_PL`, `ru_RU`, `ja`, `zh_CN`, `ko_KR`, `sr_RS`, `hr`, `pt_BR`, `hi_IN`, `bn_BD`, `ta_IN`, and `te`. These files cover plugin interface strings only, not user-provided citation content. They should not be described as official WordPress.org language-pack availability until the corresponding locale is approved and listed on WordPress.org.

## Supported Input

### First-Class Inputs

- **Bare DOI** — `10.1000/xyz123`
- **DOI URL** — `https://doi.org/10.1000/xyz123`
- **PubMed/PMID** — `PMID:26673779` or `pmid:26673779`, resolved through the authenticated WordPress REST proxy
- **BibTeX** — `@article{key, title={...}, ...}`

### Supported Formatted Citation Coverage

The free-text parser currently supports a growing set of formatted citations for:

- books
- journal articles
- chapters
- webpages and social media posts
- reviews
- theses and dissertations

in Chicago, APA, Harvard, IEEE, Vancouver, ABNT, and OSCOLA (secondary sources) forms. The block's style is tried first.

Support is heuristic rather than universal. Unsupported inputs fail closed with a block-local inline Gutenberg notice. Manual entry is now available as a fallback for unsupported formats. A link pasted on its own, such as a PDF or a web page with no DOI in its address, opens Manual Entry with the link filled in, since a link alone has no title, author, or date to cite; Borges does not fetch it.

## REST API

Borges exposes read-only bibliography data routes under `/wp-json/bibliography/v1` for published content, integrations, and export workflows.

### List bibliographies in a post

```http
GET /wp-json/bibliography/v1/posts/<post_id>/bibliographies
```

Returns every Borges Bibliography block found in the post, including nested blocks. `bibliographyId` is the block's stable ID, which stays the same when blocks before it are added or removed; it is `null` for a block saved before IDs were assigned, until that post is next edited. Each citation carries a stable `id`, unique within its block:

```json
{
  "postId": 123,
  "bibliographies": [
    {
      "bibliographyId": "3f1c2b7e-9a4d-4c1e-8f2a-5b6c7d8e9f01",
      "index": 0,
      "entryCount": 2,
      "citationStyle": "chicago-notes-bibliography",
      "headingText": "References",
      "headingLevel": 0,
      "headingAlign": "center",
      "outputJsonLd": true,
      "outputCoins": false,
      "outputCslJson": false,
      "citations": []
    }
  ]
}
```

### Get one bibliography

```http
GET /wp-json/bibliography/v1/posts/<post_id>/bibliographies/<ref>
```

`<ref>` is the block's zero-based index within the post, or its `bibliographyId`. The ID keeps pointing at the same block when others are added or removed, so prefer it where you have it. Supported formats:

- `?format=json` — normalized bibliography block data. This is the default.
- `?format=text` — one visible citation per line, stripped to plain text.
- `?format=csl-json` — CSL-JSON array with `application/vnd.citationstyles.csl+json` content type.

### Review a bibliography (editors)

Three read-only checks on one block, for users who can edit the post (`edit_post`). `<ref>` is the zero-based index or the block's `bibliographyId`, which keeps pointing at the same block when others are added or removed:

```http
GET /wp-json/bibliography/v1/posts/<post_id>/bibliographies/<ref>/validate
GET /wp-json/bibliography/v1/posts/<post_id>/bibliographies/<ref>/duplicates
GET /wp-json/bibliography/v1/posts/<post_id>/bibliographies/<ref>/preview?style=apa-7
```

- `validate` checks each entry's stored CSL-JSON. Errors (`invalid-csl`, `missing-csl`, `missing-title`, `malformed-doi`) mean the entry can't be formatted as stored or a reader couldn't find the work. Warnings (`missing-author`, `missing-issued`, `missing-container-title`, `invalid-isbn`, `empty-doi`, `missing-id`) are gaps some works legitimately have. The response carries `valid`, `errorCount`, `warningCount`, and per-entry `issues` with `severity`, `code`, `field`, and `message`.
- `duplicates` lists pairs the editor's own duplicate check would treat as one work, with a `reason`: `doi` (same DOI, ignoring case and a `doi.org` prefix), or the same normalized title with the same year (`title-year`), the same first author (`title-author`), or neither (`title`).
- `preview` formats each entry in another supported style (the `citationStyle` keys, such as `apa-7`, `mla-9`, or `ieee`) and returns it next to the current text as `current`, `preview`, and `changed`. Entries the formatter rejects get a `null` preview and an `error`. Nothing is saved. Blocks of more than 50 entries return a 400, the same limit as the formatter endpoint.

### Permissions and limitations

- Published, non-password-protected posts are publicly readable.
- Password-protected, draft, private, or otherwise non-public posts require `edit_post` permission.
- Missing posts, forbidden posts, and missing bibliography indexes return explicit REST errors.
- The public bibliography data routes are read-only. They do not add, update, delete, reorder, or persist citations.

Sites that opt in can also write bibliographies over REST. The routes add, change, remove, and reorder citations, change a block's settings, and switch its citation style. They require `edit_post`, are dry runs by default, and need `If-Match`. They are off unless the `bibliography_builder_enable_write_routes` filter returns true. See [docs/rest-write-routes.md](./docs/rest-write-routes.md).

The separate editor-only formatter endpoint accepts `POST /wp-json/bibliography/v1/format`, requires `edit_posts`, and returns formatted citation text for submitted CSL-JSON. It does not save changes.

The editor-only PubMed resolver accepts `GET /wp-json/bibliography/v1/pmid/<pmid>`, requires `edit_posts`, validates the PMID as numeric input, and returns normalized CSL-JSON from the fixed NCBI/PMC citation exporter endpoint. It is used for pasted `PMID:` input and does not persist citations by itself.

The editor-only PubMed Central resolver accepts `GET /wp-json/bibliography/v1/pmcid/<pmcid>` (with or without the `PMC` prefix), has the same `edit_posts` requirement and numeric validation, and returns CSL-JSON from NCBI's fixed PMC citation exporter endpoint. It is used for pasted `PMC…` / `PMCID:` input.

The editor-only arXiv resolver accepts `GET /wp-json/bibliography/v1/arxiv?id=<arxiv-id>` (modern or legacy IDs, optional version), requires `edit_posts`, validates the ID pattern before any outbound request, queries the fixed arXiv API, and returns a CSL-JSON preprint record. It is used for pasted `arXiv:` IDs, arxiv.org links, and arXiv DOIs.

The editor-only ISBN resolver accepts `GET /wp-json/bibliography/v1/isbn/<isbn>` (ISBN-10 or ISBN-13, no hyphens), requires `edit_posts`, verifies the checksum before any outbound request, queries Open Library's fixed ISBN edition and search endpoints with a fixed Google Books fallback, and returns a CSL-JSON book record. The Google Books request carries the site's API key when one is set (the `BIBLIOGRAPHY_BUILDER_GOOGLE_BOOKS_API_KEY` constant in `wp-config.php`, or the `bibliography_builder_google_books_api_key` filter); without one it uses Google's shared anonymous quota. It is used for pasted `ISBN` labels and bare 978/979 ISBN-13s.

The editor-only library catalog resolver accepts `GET /wp-json/bibliography/v1/catalog?id=<key>`, where the key is `OCLC:<number>`, `LCCN:<normalized lccn>`, or `OLID:OL<digits>M`, requires `edit_posts`, validates the key before any outbound request, queries Open Library's fixed Books API, and returns a CSL-JSON book record. It is used for labelled OCLC numbers (`OCLC 4134656`, `(OCoLC)ocm04134656`, `urn:oclc:record:…`, WorldCat links), labelled LCCNs and lccn.loc.gov links, and Open Library edition IDs and links. An Open Library work ID (`OL…W`) is refused with a message asking for the edition.

The editor-only Internet Archive resolver accepts `GET /wp-json/bibliography/v1/archive?id=<identifier or ark:/13960/…>`, requires `edit_posts`, validates the identifier before any outbound request, and reads the item's metadata from the fixed Internet Archive host. If the item lists its Open Library edition, ISBN, or LCCN, that edition record is used (tried in that order); otherwise the scan's own metadata is mapped, with library headings tidied (life dates dropped from creators, ISBD `Place : Publisher` split). The citation URL is always the item's archive.org page. It is used for archive.org item links, `ia:` identifiers, and Internet Archive ARKs.

Every resolver request identifies itself with the User-Agent `BorgesBibliographyBuilder (WordPress plugin; +https://wordpress.org/plugins/borges-bibliography-builder/)` rather than WordPress's default, which names the site's address but not the software asking. arXiv's robot detection refuses anonymous-looking clients with HTTP 403, and arXiv, NCBI, and Open Library ask API clients to identify themselves. The `bibliography_builder_resolver_user_agent` filter changes the header (for example, to add a contact address); an empty result keeps the default.

## WordPress Abilities

On WordPress 6.9 and later, Borges registers six read-only abilities with the core Abilities API, in a `bibliography` category. Automation tools and AI agents can discover them and run them through `/wp-json/wp-abilities/v1`. On earlier WordPress versions nothing is registered and nothing else changes.

| Ability | Input | Returns | Permission |
|---|---|---|---|
| `borges/get-bibliographies` | `post_id` | Every bibliography block in the post (same shape as the list route above) | Same as the public read routes |
| `borges/export-bibliography` | `post_id`, `index` (default `0`) or `bibliography_id`, `format` (`csl-json` or `text`) | The block as a CSL-JSON array or plain text | Same as the public read routes |
| `borges/validate-citations` | `items`: 1–50 CSL-JSON records | Per-item validity, the rejection reason, or the sanitized record | `edit_posts` |
| `borges/validate-bibliography` | `post_id`, `index` or `bibliography_id` | Per-entry errors and warnings (same as the `validate` route) | `edit_post` on the post |
| `borges/find-duplicate-citations` | `post_id`, `index` or `bibliography_id` | Likely duplicate pairs with a reason (same as the `duplicates` route) | `edit_post` on the post |
| `borges/preview-bibliography-style` | `post_id`, `index` or `bibliography_id`, `style` | Each entry in another style next to its current text (same as the `preview` route) | `edit_post` on the post |

`bibliography_id` takes precedence over `index` when both are given. All six are annotated `readonly`, non-destructive, and idempotent. None of them writes post content or any other stored data. Writable abilities remain a separate, later design decision; see the Phase 05 memo.

## External Services

This plugin connects to fixed scholarly metadata services only when you explicitly add an identifier in the block editor — no citation data is sent automatically or in the background. No account or API key is required for any of the supported DOI, PMID, PMCID, arXiv, ISBN, library catalog, or Internet Archive lookups.

### DOI metadata

DOI input connects to the [CrossRef REST API](https://api.crossref.org/) to resolve citation metadata.

- [CrossRef](https://www.crossref.org/)
- [CrossRef REST API documentation](https://api.crossref.org/swagger-ui/index.html)
- [CrossRef privacy policy](https://www.crossref.org/privacy/)
- [CrossRef terms of service](https://www.crossref.org/terms/)

When Crossref has no record for a DOI, as for most datasets, software releases, and repository deposits (Zenodo, figshare, Dryad), the DOI is looked up through the plugin's authenticated WordPress REST proxy in [DataCite's content negotiation service](https://support.datacite.org/docs/datacite-content-resolver) (`api.datacite.org/dois/`). The proxy uses a fixed upstream host and validates the DOI before making the outbound request. Only the DOI is sent.

- [DataCite content negotiation](https://support.datacite.org/docs/datacite-content-resolver)
- [DataCite privacy policy](https://datacite.org/privacy-policy/)
- [DataCite terms and conditions](https://datacite.org/terms-and-conditions/)

### PubMed/PMID and PubMed Central/PMCID metadata

PubMed/PMID and PubMed Central/PMCID input connects through the plugin's authenticated WordPress REST proxy to the [NCBI/PMC Literature Citation Exporter](https://pmc.ncbi.nlm.nih.gov/api/ctxp/) CSL endpoints. The proxy uses a fixed upstream host and validates the identifier as numeric before making the outbound request. Only the identifier is sent.

- [NCBI APIs](https://www.ncbi.nlm.nih.gov/home/develop/api/)
- [NCBI/PMC Literature Citation Exporter](https://pmc.ncbi.nlm.nih.gov/api/ctxp/)
- [NLM Web Policies](https://www.nlm.nih.gov/web_policies.html)

### arXiv metadata

arXiv IDs, arxiv.org links, and arXiv DOIs connect through the plugin's authenticated WordPress REST proxy to the [arXiv API](https://info.arxiv.org/help/api/index.html) (`export.arxiv.org/api/query`). The proxy uses a fixed upstream host and validates the arXiv ID pattern before making the outbound request. Only the arXiv ID is sent.

- [arXiv API](https://info.arxiv.org/help/api/index.html)
- [arXiv API Terms of Use](https://info.arxiv.org/help/api/tou.html)
- [arXiv privacy policy](https://info.arxiv.org/help/policies/privacy_policy.html)

### ISBN metadata

ISBN input connects through the plugin's authenticated WordPress REST proxy to [Open Library](https://openlibrary.org), run by the Internet Archive: its ISBN edition endpoint (`openlibrary.org/isbn/<isbn>.json`) for the book record and its [search API](https://openlibrary.org/dev/docs/api/search) (`openlibrary.org/search.json`) for author names. If Open Library has no record or cannot be reached, the proxy falls back to the [Google Books API](https://developers.google.com/books) (`www.googleapis.com/books/v1/volumes`). All upstream hosts are fixed, and the ISBN checksum is verified before any outbound request. Only the ISBN is sent.

- [Open Library Books API (ISBN endpoint)](https://openlibrary.org/dev/docs/api/books)
- [Open Library Search API](https://openlibrary.org/dev/docs/api/search)
- [Internet Archive terms of use](https://archive.org/about/terms.php)
- [Google Books APIs](https://developers.google.com/books)
- [Google APIs Terms of Service](https://developers.google.com/terms)
- [Google Privacy Policy](https://policies.google.com/privacy)

### Library catalog numbers and Internet Archive items

OCLC numbers, LCCNs, and Open Library edition IDs connect through the plugin's authenticated WordPress REST proxy to [Open Library's Books API](https://openlibrary.org/dev/docs/api/books) (`openlibrary.org/api/books`). Internet Archive item links, `ia:` identifiers, and Internet Archive ARKs connect to the Internet Archive's item metadata API (`archive.org/metadata/<identifier>`); an ARK is first matched to its item through the Internet Archive's advanced search (`archive.org/advancedsearch.php`). When the item lists its Open Library edition, ISBN, or LCCN, that identifier is then looked up through Open Library (with the Google Books fallback for an ISBN). All upstream hosts are fixed, and each identifier is validated before any outbound request. Only the identifier is sent.

- [Open Library Books API](https://openlibrary.org/dev/docs/api/books)
- [Internet Archive developer documentation](https://archive.org/developers/)
- [Internet Archive terms of use](https://archive.org/about/terms.php)

## Development

Requires Node.js 22+, npm 9+, and Composer.

```bash
npm install                  # Install dependencies
composer install             # Install PHP tooling
npm run build                # Production build
npm run start                # Development mode with file watching
npm run lint:js              # ESLint
npm run lint:css             # Stylelint
npm run lint:php             # WPCS/PHPCS
npm run test                 # Unit tests
npm run test:js:coverage     # JS coverage for Codecov
npm run test:rest:local      # Local REST endpoint smoke test (Studio site)
npm run test:e2e             # Playwright smoke suite against local site
npm run test:e2e:playground  # Playground-based Playwright smoke suite
npm run test:e2e:lifecycle   # Plugin lifecycle e2e tests (activate/deactivate/delete)
npm run storybook            # Storybook for the editor components, at localhost:6006
npm run test:storybook       # Build Storybook, then render and axe-check every story
npm run test:runtime:local   # Docker-based runtime smoke environment
npm run test:interop:zotero  # Zotero + citation format interoperability checks
composer test:php            # PHPUnit REST and bootstrap tests
composer test:php:coverage   # PHP coverage for Codecov
composer analyze:php         # Psalm static analysis
```

GitHub Actions currently runs:

- Node quality/build checks
- PHPUnit and PHPCS on PHP 8.3
- Psalm static analysis
- CodeQL for JavaScript and PHP
- Codecov uploads from JS + PHP coverage
- Playwright smoke and lifecycle tests against WordPress Playground

The GitHub Actions runtime matrix currently covers:

- Apache + PHP 8.1 + WordPress 6.4
- Apache + PHP 8.1 + WordPress 6.7
- Apache + PHP 8.2 + latest WordPress
- Apache + PHP 8.3 + latest WordPress
- Apache + PHP 8.4 + latest WordPress
- Apache + PHP 8.5 + latest WordPress
- Apache + PHP 8.3 + latest WordPress + Multisite
- Nginx + PHP 8.1 + WordPress 6.7
- Nginx + PHP 8.2 + latest WordPress
- Nginx + PHP 8.3 + latest WordPress

Pull requests run a four-cell subset: Apache with PHP 8.1 and WordPress 6.4, Apache with PHP 8.3 and latest WordPress (single site and Multisite), and Nginx with PHP 8.3. Pushes to `main` run all ten.

Every cell tests the packaged release, built with `npm run package:release` and including its production `vendor/`, not the source checkout. Each cell:

- activates the plugin and checks the front-end render and the read routes;
- formats the style corpus (`tests/fixtures/csl-styles/`) in all nine styles on that PHP version, and compares the output with the reviewed goldens byte for byte;
- turns on the write routes with a test-only mu-plugin, then authenticates with an application password and, over real HTTP:
  - runs a dry run;
  - expects `428` without `If-Match` and `412` with a stale ETag;
  - makes a real write, then changes the block's settings and reformats it in APA;
  - checks that the rewritten block's markup is exactly what `save()` renders.

Each runtime smoke job uploads artifacts, including Docker logs, service status, HTTP responses, and environment summaries under `output/runtime-matrix/<matrix-name>`.

Multisite runtime smoke coverage is included in CI. SQLite is not currently part of the GitHub runtime matrix; add it when a compatibility risk justifies the extra lane.

### Releasing

Versions and `CHANGELOG.md` entries come from changesets ([wp-release](https://wpelevator.github.io/docs/js/wp-release/latest/changesets.html), pinned in `bin/changeset`). Pull requests don't edit the version or `CHANGELOG.md`.

1. In each pull request, add a note: `bin/changeset add --bump patch --summary "**What changed.** Details."` Use `--bump minor` for new features, or `bin/changeset add --empty` when nothing ships. CI fails a pull request without one.
2. To release, on a branch: `bin/changeset version --dry-run`, then `bin/changeset version`. This bumps the plugin header, the `readme.txt` Stable tag, `package.json`, `package-lock.json`, and `block.json`, adds the release to `CHANGELOG.md`, and deletes the notes. Write the `readme.txt` changelog and Upgrade Notice entries by hand, then open it as the release pull request.
3. Merging it releases it: `release.yml` sees the new version on `main`, creates the tag and GitHub Release, and dispatches the WordPress.org deploy, which waits for approval on the `wordpress-org` environment.

A patch from a release branch, such as `release/1.23`, works the same way: cherry-pick the fix and its changeset onto the branch, run `bin/changeset version` there, and tag the release. Then merge the release branch back into `main`, so `main` has the new version and the changeset is gone from it, and the next version is planned from there.

## Project Documentation and Operational Files

- [Plugin specification](./SPEC.md)
- [Changelog](./CHANGELOG.md)
- [WordPress.org plugin listing](https://wordpress.org/plugins/borges-bibliography-builder/)
- [GitHub releases](https://github.com/newlocalmedia/Borges/releases)
- [Release readiness checklist](./docs/release-readiness-checklist.md)
- [WordPress.org SVN deploy checklist](./docs/wporg-svn-checklist.md) — maintainer-facing notes
- [Playground blueprint](./playground/blueprint.json) — GitHub demo Blueprint (released version); keep its `features.intl` and `phpExtensionBundles` settings aligned with `.wordpress-org/blueprints/blueprint.json` for WordPress.org previews.
- [Playground main-build blueprint](./playground/blueprint-main.json) — GitHub demo Blueprint that runs the current `main` branch from the main-preview ZIP on GitHub Pages ([hosting options](./docs/playground-main-preview-hosting.md)).
- [Runtime matrix smoke script](./scripts/runtime-matrix/smoke.sh)
- [Brand assets](./.wordpress-org/)

WordPress.org branding assets live in [.wordpress-org](./.wordpress-org/), and their SVG masters and the favicon set live in [.wordpress-org/source](./.wordpress-org/source/). All of them are built by `npm run assets:brand` ([scripts/build_brand_assets.py](./scripts/build_brand_assets.py)). The art they replaced in November 2026 is archived in [docs/design/archive/original-art](./docs/design/archive/original-art/), and maintainer-facing deploy notes live in [docs/wporg-svn-checklist.md](./docs/wporg-svn-checklist.md).

### Playground Blueprint maintenance

The Playground demos and WordPress.org Preview all rely on the PHP formatter used by the editor REST endpoint. That formatter uses `citeproc-php`, which requires PHP `intl`. Keep the Blueprint files in sync:

- `playground/blueprint.json` powers the GitHub README (Release badge) and WordPress.org readme demo link; it installs the latest GitHub Release ZIP through the WordPress Playground CORS proxy so the demo exercises the packaged release artifact without direct GitHub asset CORS failures.
- `playground/blueprint-write-api.json` is for development only and is not linked from any badge. It boots the main build with the opt-in citation write routes enabled, and adds a `borgesWrite` helper to the block editor's browser console (`playground/dev/`, fetched from `main`). Open it with `https://playground.wordpress.net/?blueprint-url=https://raw.githubusercontent.com/newlocalmedia/Borges/main/playground/blueprint-write-api.json`.
- `playground/blueprint-main.json` powers the GitHub README Main-build badge; it installs `borges-bibliography-builder.zip` directly from GitHub Pages (`https://newlocalmedia.github.io/Borges/main-preview/`), which sends CORS headers, so it does not go through the CORS proxy. CI's `publish-main-preview` job refreshes the rolling `main-preview` pre-release on every push to `main` — after the full CI suite passes, and only when the commit is still `main`'s tip — and `publish-main-preview-pages` then deploys the same ZIP to Pages; the `package-release` job just builds and uploads the artifact both consume (`git:directory` is unavailable in live Playground). The release asset, through the proxy, remains a fallback; [docs/playground-main-preview-hosting.md](./docs/playground-main-preview-hosting.md) compares the two and says how to switch.
- `.wordpress-org/blueprints/blueprint.json` deploys to WordPress.org SVN as `assets/blueprints/blueprint.json` for the plugin-directory Preview button. WordPress.org installs the plugin automatically in that preview, so this blueprint does not install Borges itself.
- All three files intentionally declare `phpExtensionBundles: ["kitchen-sink"]` and `features: { "networking": true, "intl": true }`. The bundle form follows WordPress.org Preview documentation; the `features.intl` flag is required by the live browser Playground runtime so formatter requests do not fall back with `bibliography_builder_formatter_extension_missing`.

The demo page is defined once, in `playground/demo-content.json` (samples, feature notes, example bibliographies) and `playground/demo-content.php` (the script that writes post 1 and turns off the Welcome Guide). Blueprints cannot load repository files, so `npm run playground:build` inlines both into each Blueprint's `runPHP` step; edit those two files, not the Blueprints' `runPHP` code. The example bibliographies are formatted by the plugin's own formatter and rendered by its PHP port of `save()` at boot, so they validate against whichever version the demo installs.

Run `npm run test -- --runTestsByPath src/blueprint.test.js src/playground-demo.test.js` after editing any Blueprint or the demo content. The second file fails if a Blueprint is stale, if a sample stops reaching the parser backend it claims, or if an example's stored export strings drift from what the editor computes.

### Plugin File Structure

```text
borges-bibliography-builder/
├── bibliography-builder.php      # Plugin bootstrap
├── block.json                    # Block metadata & attributes
├── src/
│   ├── index.js                  # Block registration
│   ├── edit.js                   # Editor component
│   ├── save.js                   # Static save entrypoint
│   ├── save-markup.js            # Shared static save markup
│   ├── editor.scss               # Editor-only styles
│   ├── style.scss                # Frontend bibliography styles
│   └── lib/
│       ├── parser.js             # Input detection & parsing orchestration
│       ├── sorter.js             # Style-family bibliography sort comparator
│       ├── coins.js              # CSL-JSON → COinS builder
│       ├── jsonld.js             # CSL-JSON → Schema.org JSON-LD mapper
│       └── formatting/           # Style registry + CSL-backed formatting
├── package.json
└── readme.txt                    # WordPress.org readme
```

See [SPEC.md](SPEC.md) for the authoritative behavior specification and future plans.

## Known Limitations

- **OSCOLA tables** — An OSCOLA bibliography that cites cases, legislation, or treaties lists them in a table of cases, a table of legislation, and a table of treaties before the secondary sources, as OSCOLA 5 (§§1.6–1.7) asks. The tables are not divided by jurisdiction, statutes have no sub-entries for the sections cited, and "R v" cases file under R, which is OSCOLA's rule for works other than criminal-law works. See [`docs/planning/oscola-grouping-plan.md`](docs/planning/oscola-grouping-plan.md).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup, coding standards, and PR process.

## Security

See [SECURITY.md](SECURITY.md) for reporting vulnerabilities.

## License

GPL-2.0-or-later. See [LICENSE](LICENSE) for the full text.

## Component ownership

See [component editing contracts](docs/COMPONENTS.md) and the
[design/content workflow](docs/COMPONENT-WORKFLOW.md). Validate with
`python3 tools/check-components.py`.
