# Roadmap

## Phase tracks

The roadmap uses two distinct phase numbering schemes:

-   **Pre-launch product phases (1-7)** — historical product roadmap that
    delivered the `1.0.0` WordPress.org release on 2026-05-04. All complete.
-   **Post-launch GSD phases (`01-`, `02-`, ...)** — milestone-relative phase
    plans tracked under `.planning/phases/` while active and
    `.planning/archive/phases/` after completion. These are the executable units
    used by `/gsd:plan-phase` and `/gsd:execute-phase`.

When a historical doc says "Phase 2" without qualifier, it refers to the
post-launch GSD phase `02-performance-stability-remediation`, now archived
after completion.

### Pre-launch product phases (complete)

1. MVP stabilization and spec alignment
2. Enhanced input support
3. Multi-style foundation and Chicago default realignment
4. Core multi-style bibliography support
5. Remaining specialized style support
6. Structured editing
7. In-text citation integration

### Post-launch GSD phases

-   **Phase 01** — post-launch cleanup and documentation polish (complete)
-   **Phase 02** — performance and stability remediation (complete, committed
    in `3d5d3de` and `539b6b3`)
-   **Phase 03** — 1.3.x release prep (complete; produced the `v1.3.x` line)
-   **Phase 04** — frontend Cite/Export affordances (**shipped** in 1.4.x; merged
    via PR #37 `3995d14`, with follow-up fixes such as #47; deterministic frontend
    behavior covered by E2E in PR #53. **Archived** to
    `.planning/archive/phases/`)
-   **Phase 05** — writable bibliography REST/Abilities (**complete**: M0–M3
    in 1.7.0, M5 in 1.12.0, M4 in 1.15.0; status in the design memo)
-   **Phase 06** — CI optimization (strategy sketch only, never planned into
    executable tasks — active backlog)
-   **Phase 07** — free-text embedded-identifier resolution, Tier 1 (**shipped**;
    verifier passed 13/13, merged via PR #52. **Archived** to
    `.planning/archive/phases/`)

**GSD `v1.3` milestone retired (2026-06-21):** the v1.3 milestone's in-scope
feature work (Phases 04 + 07) shipped in the 1.4.x line; both phase directories are
archived. Phases 05 (deferred) and 06 (sketch) remain active backlog. Future work
is tracked against release versions rather than a GSD milestone label.

**Current release baseline (reconciled 2026-11-01):** `v1.18.0` (2026-11-01).
Releases since the milestone was retired, all outside any GSD phase:

-   **1.4.2** (2026-06-21) — embedded-identifier resolution (Phase 07, PR #52) and
    the cite/export E2E spec (PR #53) reached users.
-   **1.5.0** (2026-08-04) — security hardening of formatter inputs, public
    bibliography reads, generated links, script-block output, and PMID redirects;
    Block Accessibility Checks 4.0 integration; main-build Playground demo; metrics
    doc plus `composer verify:metrics` CI gate; deprecation-chain regression tests.
-   **1.5.1** (2026-08-19) — WordPress 7.1 compatibility; clipboard fallback on
    rejected `navigator.clipboard.writeText`.
-   **1.6.0** (2026-09-24) — PMCID, arXiv, and ISBN resolvers; BibLaTeX import
    pinned and hardened (`langid` → BCP 47); read-only WordPress Abilities;
    i18n template catch-up; External Services disclosure for the new providers.
-   **1.7.0** (2026-09-26) — full GPL CSL styles and locales; Phase 05 M0–M3
    (stable IDs, review routes and abilities, opt-in citation and block write
    routes); save-markup language fix; reference-manager `.bib` fixes; runtime
    matrix on the release package with formatter parity and write-route checks.
-   **1.8.0** (2026-10-05) — Chicago 18, Cite Them Right 13, OSCOLA 5, and ABNT
    NBR 6023:2025; MLA 9 repeated-author hyphens (accessible, deactivation-safe);
    Article number field mapped from CrossRef; formatter cache keyed on style
    contents; nginx runtime-matrix fix.
-   **1.8.1** (2026-10-06) — `<i>`/`<em>` in stored citation text render as
    italics and other tags are dropped instead of shown; GitHub Releases open
    with the CHANGELOG section.
-   **1.8.2** (2026-10-06) — structured-edit text fields saved as plain text.
-   **1.9.0** (2026-10-06) — Heading Level setting: the visible heading can be a
    real heading (`h2`–`h6`); the default stays a paragraph.
-   **1.9.1** (2026-10-07) — CSL-JSON paste; quoted titles no longer also
    italicized; JSON-LD DOI url keeps its slash.
-   **1.10.0** (2026-10-09) — OCLC/LCCN/Open Library and Internet Archive
    import; Edit fields for every citation; optional Google Books API key.
-   **1.11.0** (2026-10-14) — cited works nested in a JSON-LD `ItemList`, so link
    cards no longer credit a cited source as the post's author; 200-entry
    formatter requests.
-   **1.12.0** (2026-10-22) — newsletters and feeds read correctly; particle names sort
    per style; per-entry formatter cache; write abilities; Phases A–E of the
    refactor memo (module split, shared style table, Psalm level 2, `checkJs`).
-   **1.13.0** (2026-10-23) — render-time JSON-LD enrichment (`@id`s,
    identifiers and `sameAs`, periodical chain, closer schema.org types); the
    post's Article cites the works with Yoast SEO or Rank Math; the
    `bibliography_builder_output_defaults` filter.
-   **1.14.0** (2026-10-23) — year suffixes (2020a, 2020b) in APA, Chicago
    author-date, Harvard, and ABNT; read-only WP-CLI commands
    (`wp borges list|export|validate`).
-   **1.15.0** (2026-10-25) — Phase 05 M4: bulk reformat and bulk
    deduplicate across posts (REST, abilities, `wp borges
    reformat|deduplicate`) with a per-user rate limit; edits that would
    create a duplicate are refused.
-   **1.16.0** (2026-10-28) — RIS import; BC dates and years before 1000;
    render-time JSON-LD containers and full COinS author lists; single
    author first in notes styles; ABNT leading articles; reference-manager
    import fixes from the real-export corpus; `wp borges duplicates`;
    `@wordpress/scripts` 37 tooling.
-   **1.17.0** (2026-10-28) — OSCOLA 5 tables; page `citation` node without
    an SEO plugin; no ListItem `url`; COinS item types; `role="list"` for
    VoiceOver; arXiv numbers printed once.
-   **1.18.0** (2026-11-01) — sentence case for APA, Vancouver, and IEEE; IEEE and
    Vancouver journal abbreviations; OSCOLA repeated authors; h2 headings for
    new blocks, styled by the theme; citation links without `nofollow`; the
    section named by its heading.

`CHANGELOG.md` and the live WordPress.org plugin page are canonical for release
contents; this note only anchors the roadmap to them.

## Phase detail

### 3. Multi-style foundation and Chicago default realignment

-   Confirm the intended default style as **Chicago Notes-Bibliography**
-   Keep **Chicago Author-Date** as a supported alternate Chicago mode
-   Update spec, README, tests, fixtures, and UI copy to stop assuming
    Author-Date as the baseline
-   Make style family behavior first-class in the style registry:
    -   `notes`
    -   `author-date`
    -   `numeric`
-   Verify bibliography sort behavior by style family
-   Verify formatter wiring for bundled Chicago templates

### 4. Core multi-style bibliography support

Ship and validate the most important broadly used bibliography styles:

-   Chicago Notes-Bibliography
-   Chicago Author-Date
-   APA 7
-   MLA 9
-   Harvard
-   Vancouver
-   IEEE

Acceptance goals:

-   selectable styles in the editor
-   style-specific bibliography formatting
-   style-specific list semantics (`ul` vs `ol`)
-   style-specific sorting where needed
-   style switching that preserves `displayOverride`
-   save output remains static and valid across style changes
-   keep save/output behavior valid across the full core style set
-   add remaining spec-strength tests, especially around:
    -   corporate-author sorting edge cases
    -   lang omission/save behavior in more combinations
    -   review-record DOI fixtures
-   document the current supported input/style matrix so expectations are clear
    while multi-style support expands

### 5. Remaining specialized style support

Add styles that are important but more specialized or region/domain specific:

-   OSCOLA
-   ABNT

Acceptance goals:

-   style-specific bibliography parity for common source types
-   tests and fixtures for legal and regional edge cases
-   no regression in existing core-style behavior

## Style-track priorities

### Default / primary style

1. Chicago Notes-Bibliography

### Core supported styles

2. Chicago Author-Date
3. APA 7
4. MLA 9
5. Harvard
6. Vancouver
7. IEEE

### Specialized / follow-on styles

8. OSCOLA
9. ABNT

## Product direction notes

-   The plugin should be treated as a **multi-style scholarly bibliography
    platform**, not a Chicago-only formatter.
-   Style behavior includes more than visible citation text:
    -   bibliography formatting
    -   sort rules
    -   list semantics
    -   future inline citation mode
    -   validation expectations
-   The default-style migration should proceed only after the docs/spec/test
    baseline clearly reflects the intended Chicago Notes-Bibliography default.

## Export backlog

Future export work should prioritize practical download/use cases over
additional invisible metadata layers:

Manual Zotero/Mendeley testing confirms this direction. Zotero documents broad
translator/import support, including RDF, CSL-JSON, BibTeX, BibLaTeX, RIS, MODS,
and COinS-derived web metadata. Mendeley documents a narrower web-importer
priority order: DOI and publisher/header metadata first, with COinS treated as a
legacy last-resort path. On the Studio sample page, Mendeley imports the
DOI-bearing journal article but misses the non-DOI thesis even though COinS,
JSON-LD, and CSL-JSON are present in the static bibliography output. Prefer
visible export affordances and direct files over adding more hidden body-level
metadata. Consider page-head Highwire/`citation_*` metadata only for future
single-work pages where page-level metadata is semantically correct; it is not a
clean fit for multi-entry bibliography blocks.

Completed:

1. **CSL-JSON export**
2. **BibTeX export**
3. **RIS export**
4. **BibLaTeX export** — ships as "Download BibLaTeX" in the inspector Exports
   panel; uses `@citation-js/plugin-bibtex` `biblatex` format; outputs `date`,
   `journaltitle`, and full Unicode natively; filename is
   `bibliography.biblatex.bib` to distinguish from the BibTeX download.

5. **Frontend Cite / Export affordances** — shipped in 1.4.0 (Phase 04, PR #37)
   as `<details>` disclosure panels with BibTeX, BibLaTeX, RIS, and CSL-JSON
   links on the static saved output.

Planned:

6. **BibLaTeX import** — citation-js already parsed BibLaTeX through the
   BibTeX path; import is now documented, pinned by an unmocked test suite,
   and hardened (babel `langid` → BCP 47, arXiv `eprint` → URL). Shipped in 1.6.0.

Deferred / demand-gated:

-   **EndNote XML** — consider export only if EndNote/Mendeley testing shows
    RIS/BibTeX are insufficient; treat as medium/low priority because EndNote
    describes the XML format as proprietary and primarily for EndNote-to-EndNote
    transfer.
-   **NBIB / MEDLINE** — consider import after PMID support if biomedical users
    request batch PubMed workflows; defer export unless there is clear demand.
-   **CIW / Web of Science tagged** — defer until bibliometrics/Web of Science
    users request it; Web of Science already offers RIS/BibTeX paths that the
    plugin supports.
-   **ENL** — keep unsupported; it is an EndNote library/database format rather
    than a clean web bibliography interchange format.

These exports complement the existing metadata-output toggles by giving users
tangible bibliography data files they can download and reuse directly.

## Identifier input and metadata-resolution backlog

Future identifier support should be implemented as a resolver layer, not as
format-specific parser hacks. Each resolver must validate the identifier before
making outbound requests, use fixed upstream hosts or vetted provider adapters,
avoid SSRF-prone arbitrary URL fetches, normalize results to CSL-JSON, and keep
CSL-JSON as the source of truth for save output, exports, JSON-LD, COinS, and
CSL-JSON script blocks.

| Identifier            | Status                       | Evaluation                                                                                                                                                                                                                                                         |
| --------------------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **ISBN-10 / ISBN-13** | Done (1.6.0)                 | Open Library first via `/isbn/<isbn>.json` + `/search.json` for authors (its `/api/books` endpoint returns 404), Google Books fallback (approved 2026-09-24; keyless quota was exhausted in CI, so it is a best-effort fallback). Checksums verified in JS and PHP; ISBN-10 normalized to ISBN-13; bare ISBN-10 not accepted.                                                  |
| **PMCID**             | Done (1.6.0)                 | `GET /bibliography/v1/pmcid/<pmcid>` proxies NCBI's fixed PMC citation exporter through the shared NCBI resolver used by PMID; bare `PMC…`, `PMCID:` labels, and free-text `PMC…` are detected.                                                                   |
| **arXiv ID**          | Done (1.6.0)                 | `GET /bibliography/v1/arxiv?id=<id>` queries the fixed arXiv API and maps Atom to a CSL preprint in PHP; `arXiv:` labels, arxiv.org URLs, and arXiv DOIs are detected, standalone and in free text.                                                           |
| **ISSN**              | Evaluate                     | Identifies a serial, not a specific cited work. Useful for journal/periodical enrichment and validation, but should not create a standalone bibliography entry unless paired with article-level metadata.                                                          |
| **URL**               | Evaluate                     | Useful but risky and unreliable. Consider after fixed-host identifiers; require strict timeout, content-type, size, redirect, and allowlist/denylist controls; prefer standards-based metadata (`citation_*`, Open Graph, JSON-LD, COinS) over arbitrary scraping. |
| **OCLC / WorldCat**   | Done (1.10.0)                | `GET /bibliography/v1/catalog?id=` resolves labeled OCLC numbers (and WorldCat links), LCCNs, and Open Library edition IDs through Open Library's fixed Books API, with no WorldCat API or licence needed. Open Library lacks some OCLC numbers, so a miss suggests the ISBN. Internet Archive items (`/archive`) shipped alongside. |
| **ORCID**             | Evaluate as enrichment only  | Identifies people, not publications. Useful for author enrichment and disambiguation in manual/resolved records, but not a standalone citation import path.                                                                                                        |
| **ISRC**              | Evaluate niche media support | Identifies sound recordings. Could map to CSL `song`/audio records if a reliable resolver is available; lower priority than scholarly text identifiers.                                                                                                            |
| **ISWC**              | Evaluate niche media support | Identifies musical works/compositions. Potentially useful for music scholarship; resolver availability and CSL mapping need investigation.                                                                                                                         |
| **ISAN**              | Evaluate niche media support | Identifies audiovisual works. Could support film/media bibliographies; requires resolver and CSL `motion_picture`/broadcast mapping review.                                                                                                                        |
| **EIDR**              | Evaluate niche media support | Identifies movies/TV and related audiovisual assets. Similar to ISAN; useful for media studies if resolver access and metadata quality are acceptable.                                                                                                             |

## Performance hardening track

Grounded in the 2026-04-04 Xdebug/profile review:

Completed on 2026-04-04 / 2026-04-05:

-   batched duplicate editor-side CSL formatting requests behind a shared
    formatter path
-   deferred eager formatting during paste/import so parsing can finish before
    formatting work begins
-   added a repeatable local benchmark harness (`npm run benchmark:perf`) with
    cold-cache import/style-switch/manual-entry timings

Ongoing performance watchpoints:

1. keep `build/index.asset.php` lean
2. rerun the benchmark harness after major formatter or parser changes
3. use caller-owned / opt-in formatting responsibility as the default model for
   any new parser-adjacent work

### Citation-citeproc investigation and load-strategy reduction

The next performance-planning task is explicitly an investigation phase, not an
immediate rewrite. It should:

-   build a module inventory for `citation-citeproc.js`
-   document every runtime path that triggers it
-   identify which paths could defer citeproc later
-   identify which non-final interactions might avoid citeproc entirely
-   decide whether load-strategy tuning is sufficient before considering deeper
    formatter architecture changes

The expected outcome is a recommendation memo, not a premature library swap.

Investigation outcome on 2026-04-05:

-   `citation-citeproc.js` is effectively the upstream `citeproc_commonjs.js`
    payload
-   caller-owned / opt-in formatting responsibility has now landed in
    `parsePastedInput()` as the default behavior
-   deeper formatter architecture changes are not justified yet

### Performance/stability remediation update — 2026-05-11

Historical planning is archived in
`docs/planning/archive/performance-stability-remediation-plan.md`
and executed through
`.planning/archive/phases/02-performance-stability-remediation/02-PLAN.md`.

Implementation status: committed (`3d5d3de` "stabilize bibliography formatter
workflows", `539b6b3` "address stabilization review notes") and shipped in the
1.3.x release line. The current public release baseline is now `v1.18.0`.

Completed Phase 2 outcomes:

-   The hidden 51-entry formatter cliff is replaced by an explicit 50-total-
    citation policy for 1.x, with editor guards and spec/test coverage.
-   Formatter fallback output no longer poisons successful-format caches.
-   Manual add formats the merged bibliography once in the common path.
-   Paste/import, manual add, delete, style switch, and structured edit share
    latest-operation protection.
-   Benchmarks now detect fallback, report cold/warm and p50/p95 timings, and
    report build footprint.
-   Release packaging prunes non-runtime vendor dead weight and includes the new
    `includes/` runtime module.
-   PMID success/not-found responses and avoidable duplicate DOI work are
    cached/reduced without widening arbitrary-fetch behavior.
-   Formatter caching remains conservative: persistent object cache only on the
    server, bounded hash/byte-budget cache keys in the editor.
-   Maintainability splits landed for paste/import, manual-entry,
    clipboard/export, PMID resolver/caching, and free-text author parsing.

Current fix priority:

1. Keep release, WordPress.org SVN, and Playground demo behavior aligned after
   any DOI/PMID/BibTeX import change.
2. Keep optional deeper splits as follow-up only if review finds a concrete
   blocker.
3. Resume new development (superseded — see "Immediate next-task priorities"
   below; frontend Cite/Export has since shipped in 1.4.0).

## WordPress.org asset follow-up

Completed:

-   added WordPress.org banner assets from the approved banner image in
    `.wordpress-org/`

Completed:

-   added WordPress.org plugin-directory screenshots in `.wordpress-org/`

Low-priority polish:

-   align screenshot order in `README.md` and `readme.txt` so both readmes show
    the front-end bibliography output first and the editor-with-citations
    screenshot second
-   keep later screenshot captions/order consistent between GitHub and
    WordPress.org whenever screenshots are refreshed
-   add localized WordPress.org banner variants (`banner-772x250-{locale}.png`
    and `banner-1544x500-{locale}.png`, including RTL where useful) after
    localized branding/copy and official language-pack availability justify them

Completed (2026-11-23):

-   **Minimalist "Folio" rebrand of the banner, icon, and favicon.** Following
    the restraint of the Keel banner (a hairline frame, a divider, an icon
    panel, a wordmark, a short accent rule, one tagline), with its own fonts
    and colours: BORGES in Cormorant Garamond letterspaced to the EB Garamond
    Italic tagline "Structured bibliographies and inline citations in any
    style.", and three book spines in ink and oxblood on warm paper.
    `scripts/build_brand_assets.py` (`npm run assets:brand`) builds every file.
    The alternatives Dan considered are in `docs/design/banner-mockups/`; the
    retired art is in `docs/design/archive/original-art/`, outside the release
    package and the WordPress.org deploy.

## Compatibility and runtime coverage backlog

Completed:

-   expanded the GitHub Actions runtime matrix across additional
    Apache/Nginx/PHP/WordPress combinations
-   added an Apache/PHP 8.3/latest-WordPress Multisite runtime smoke lane with
    network activation and artifact capture

Planned next:

-   keep runtime lanes stable and add new coverage only when compatibility risk
    justifies it
-   consider a SQLite lane if a concrete compatibility risk appears

Under consideration: **raising the PHP floor from 7.4 to 8.x.** Research
first; no decision. See the pending todo
`2026-10-14-research-php-8x-floor.md` for the brief and the first findings.
In short, the 2026-10-14 check found almost no gain: no PHP 8 syntax would
simplify the current code, and only one helper exists because of 7.4.
WordPress core still supports 7.4. Revisit when core raises its own minimum
or 7.4 falls below about 5% of WordPress.org installs; if the floor is
raised, go straight to 8.1. Meanwhile, the refactor memo's Phase D (Psalm
tightening) gets most of the maintainability benefit with nobody left behind.

## WordPress.org launch status

Completed release and launch work:

1. **Codecov badge** — badge resolves and CI upload is wired.
2. **Playground** — the published Playground link installs the plugin from the
   latest GitHub Release artifact.
3. **Plugin-directory assets** — banner, icon, and screenshots are present in
   `.wordpress-org/`.
4. **Release asset** — `borges-bibliography-builder.zip` is the canonical
   first-release asset for the `v1.0.0` GitHub Release.
5. **Public WordPress.org deployment** — `1.0.0` is live at
   `https://wordpress.org/plugins/borges-bibliography-builder/`.

Submitted 2026-04-11. Approved and deployed 2026-05-04.

Current operational note (2026-05-04):

-   `main` CI was restored to green after the branding/changelog cleanup.
-   GitHub repository branding is `dknauss/Borges`; WordPress.org release
    packaging remains normalized around `borges-bibliography-builder.zip`.
-   The first public WordPress.org release does not need a transition zip.
-   Post-launch cleanup should keep GitHub README, WordPress.org `readme.txt`,
    SPEC, release assets, and SVN output aligned.

## Release QA carried over from 1.18.0

Checked before release (2026-11-01, in the workspace, not a browser):
citeproc ran (APA 7, Chicago notes, IEEE, and MLA 9 give different text);
1.17.0 and older saved markup renders with `rel="noopener"` and
`aria-labelledby` through the new filters, and the deprecation tests keep it
valid. Still to do by hand:

-   **Sentence case on real bibliographies.** Re-format a few real APA
    bibliographies and list the proper nouns that still come out lowercase.
    The workspace check lowercased "english", "alberta and british columbia",
    and "canada"; 1.18.0 added an always-capitalized list (languages,
    nationalities, countries, provinces, states, months, days) that keeps
    them. Personal and other names ("gutenberg", "wallace") still need the
    checkbox or the `bibliography_builder_sentence_case_proper_nouns` filter;
    note which ones recur.
-   **Heading styles in themes.** With the heading now styled by the theme,
    look at Twenty Twenty-Five and an Ollie child theme: Notes and Sources
    headings should match and stay centred.
-   **Upgrade path in a browser.** Open a post saved with 1.17.0: no
    invalid-block warning in the editor; on the front end, links show
    `rel="noopener"` and the section uses `aria-labelledby`.
-   **Formatter notice.** In the editor, no "Formatter unavailable" notice
    while switching among three styles.

## Immediate next-task priorities (2026-10-29, after 1.17.0)

Epic-OSCOLA shipped in 1.17.0 (#220), with the markup-value fixes from the
same round (#223, #225, #227); OSCOLA 5 §1.7's repeated-author dash and
chronological order followed on 2026-10-29. On 2026-10-29 the owner put the
most-used styles first. Usage share, from Mendeley Cite's October 2023 data
(skewed to the sciences, so MLA and Chicago notes are under-counted): APA 56%,
IEEE 10%, Vancouver 8%, Nature 3%, AMA 2%, Cite Them Right Harvard 2%, ABNT 1%,
Chicago author-date 1%.

1. **Keep CI, runtime, and Playground hygiene green** (standing)
    - release-package output, WordPress.org artifact alignment, citeproc-php
      PHP deprecations, runtime smoke lanes, the `main-preview` Playground
      build, and the live resolver checks (DOI, PMID, PMCID, arXiv, ISBN,
      catalog, Internet Archive, Abilities)
2. **Style conformance for the most-used styles**, in this order:
    1. **Journal abbreviations for IEEE and Vancouver** (both manuals require
       them; about 19% of use). **Built 2026-10-29**: the record's
       `container-title-short` when it has one, the full title otherwise.
       Follow-ups done 2026-11-02 (#249): RIS `J2` in the per-entry export
       and the RIS download (behind a 1.18.0 deprecation), and a Playground
       E2E test that a live CrossRef DOI and PubMed ID keep
       `container-title-short`.
    2. **APA sentence case** for article, chapter, and book titles (56% of
       use; Vancouver and IEEE need it too). **Built 2026-10-29**, as the
       owner chose: the formatter converts a copy of the title
       (`includes/sentence-case.php`), the stored title never changes, and a
       per-entry "Keep title capitalization as entered" checkbox covers the
       proper nouns the heuristic cannot see. Harvard joined on 2026-11-02
       (#249): Cite Them Right capitalizes only the first word and proper
       nouns, with the subtitle in lowercase. ABNT is unchanged: the guides
       to NBR 6023 show Portuguese titles, already in sentence case, and no
       rule for English ones; NBR 6023's own text is still to be checked.
       Follow-up if users ask: a way to protect one word rather than the
       whole title.
    3. **Nature and AMA**, the most-used styles Borges does not ship. Written
       from their manuals, as the other styles were; AMA is close to
       Vancouver.
    4. **Smaller manual gaps found on 2026-10-29** by reading the goldens
       against the manuals: Chicago and MLA print page ranges in full
       ("301–322", where CMOS 9.64 and MLA 9 abbreviate to "301–22"; needs a
       post-process, since any `page-range-format` makes citeproc-php join
       with a hyphen); Chicago web pages put a period before the date where
       CMOS uses a comma; thesis labels ("[Doctoral dissertation, …]" in APA,
       "PhD dissertation" in MLA, "PhD thesis" in Cite Them Right); cases and
       statutes in non-OSCOLA styles print in UK form, not Bluebook.
    5. **An independent check of the goldens**: a dev-only tool that renders
       the golden corpus with citeproc-js and the official CSL styles (CC
       BY-SA, so downloaded at a pinned commit and never bundled, like the
       Zotero COinS check in `tools/markup-value`) and reports differences
       for review.
3. **Free-text parser: Harvard, IEEE, Vancouver, OSCOLA, and ABNT input**
   ([#231](https://github.com/newlocalmedia/Borges/issues/231)). The parser reads
   only Chicago and APA-like citations; `docs/free-text-parsing.md` has the
   measurements. Phased, stopping wherever `npm run sweep` shows collisions:
   (1) pass the block's style to `parseFreeTextCitation()` as a hint, plus
   Harvard; (2) IEEE and Vancouver; (3) ABNT; (4) OSCOLA secondary sources.
   The risk is degrading APA and Chicago, not size: the parser is in the lazy
   import chunk, never on the front end. Scoped in
   `docs/planning/free-text-styles-plan.md`, which adds a Phase 0 first: the
   parser misreads labelled IEEE and ABNT articles as books today, and drops
   the confidence it computes. Phases 0 (#267) and 1 (#274) are merged and
   Phase 2 (IEEE and Vancouver) is built; that is the stop-or-go point, and
   ABNT and OSCOLA wait for demand
4. **Decide whether the write routes should ever be on by default.** The
   Phase 05 memo left this open; today they need the
   `bibliography_builder_enable_write_routes` filter
5. **Remaining WP-CLI commands**: `preview`, and the per-citation write
   commands. See "WP-CLI commands" below
6. **Phase 06 CI optimization**: measure first
7. **First-wave official language packs** — pending todo
   `2026-06-14-coordinate-first-wave-language-packs.md`
    - push fr_FR, de_DE, es_ES, pt_BR, and ja on translate.wordpress.org
      against the current Stable strings. Human-translator work, not code

Still parked: EndNote's own exports (#200, needs a trial license), Papers,
RefWorks, and BibDesk exports once samples exist, NBIB (PubMed's MEDLINE
format), a URL resolver, Option B child blocks, the remaining "Evaluate"
identifiers (ISSN, ORCID enrichment), niche media identifiers, the PHP 8.x
floor (todo `2026-10-14-research-php-8x-floor.md`), and the Secrets API key
lookup.

## Code quality backlog

Identified in the 2026-04-08 post-release review.

Completed in the 2026-05-04 post-launch cleanup:

-   consolidated `getPrimaryIdentifierValue` into `src/lib/csl-utils.js` with
    shared tests
-   upgraded the formatting cache from FIFO eviction to simple LRU semantics
-   renamed/documented the export and sorter year helpers so their missing-date
    semantics are clear at call sites

Remaining non-blocking maintainability items:

-   continue module-scope i18n and prop-drilling cleanup where it buys
    testability or clarity
-   review corporate-author sorting behavior for records that include both
    `family` and `literal`, and add fixture coverage if needed

## Backlog / architecture investigations

### Secrets API lookup for the Google Books key (deferred, added 2026-10-21)

WordPress 7.2 adds a core Secrets API (`wp_get_secret()` returns a masked
`WP_Secret`, `null` when unset, or `WP_Error` when unreadable; `@since 7.2.0`
in trunk). Borges's optional Google Books API key is read today from the
`BIBLIOGRAPHY_BUILDER_GOOGLE_BOOKS_API_KEY` constant, then the
`bibliography_builder_google_books_api_key` filter
(`includes/google-books-key.php`).

Possible change: add a **read-only** `wp_get_secret( 'borges/google-books-api-key' )`
lookup between the constant and the filter, guarded by
`function_exists( 'wp_get_secret' )`, and use the value only when it returns a
`WP_Secret` (ignore `null`; treat `WP_Error` as "no key" rather than an error).
Borges never writes the secret. Site owners set it with core's tooling. That
keeps the "plugin persists no settings" rule enforced by `verify-metrics.sh`.

Deferred on purpose: let the Two Factor team (WordPress/two-factor PR #1010,
TOTP secrets) lead on Secrets API conventions and failure handling first.
Revisit after WordPress 7.2 ships and those conventions settle.

### WP-CLI commands (to consider, added 2026-10-21)

Borges has no WP-CLI commands. Platform teams that run large networks
(Multisite installs, WordPress VIP, academic commons) script maintenance with
WP-CLI more than with authenticated REST calls, and a command set would let
them audit and maintain bibliographies network-wide without application
passwords or an MCP client.

Possible shape: a `wp borges` command group that calls the same callbacks as
the read, review, and write routes, the way the write abilities already do, so
validation and output stay identical across REST, Abilities, and CLI, and
permissions do too whenever a command runs as a user (`--user`).

-   Read and review: `list` (bibliographies in a post), `export`
    (`--format=json|text|csl-json`), `validate`, `duplicates`, and
    `preview --style=<key>`.
-   Writes: the citation and settings writes and `reformat`, only when the
    `bibliography_builder_enable_write_routes` filter is on, as dry runs unless
    `--yes` is given, and through the same block-range splice and revisions.
-   Network use: `--url=` per site, and a documented loop over
    `wp site list --field=url` rather than a bespoke network command.
-   Cross-post commands (validate or restyle every post with a bibliography)
    belong with Phase 05 M4; `wp borges reformat` shipped with it. Resolver
    lookups at volume would need the NCBI API key and Crossref contact settings
    first.
-   No new settings or options, so `verify-metrics.sh` stays green.

Status: `list`, `export`, and `validate` shipped (1.14.0, 2026-10-23;
`docs/wp-cli.md`). Permissions (Dan, 2026-10-23): without `--user` they
check no capabilities, like core's commands, since shell access already reads
the database; with `--user` they apply the same checks as the REST routes and
abilities. Write commands will check `edit_post` and the write-routes filter
either way. `wp borges reformat` and `deduplicate` came with M4 (1.15.0):
they need `--user`, `edit_others_posts`, and the write-routes filter, and
spend no rate-limit budget. `wp borges duplicates` (1.16.0) reports what
`deduplicate` would remove. `preview` and the per-citation write commands
are still to do.

### Translation and language-pack backlog

Current status as of 2026-06-14:

-   English (US) is the plugin source language and is not counted by
    WordPress.org as a translated locale.
-   The live WordPress.org plugin page is the canonical public source for
    official generated language packs. At the 2026-06-14 audit it reported one
    translated locale and showed English (US) plus Russian in the Languages
    list.
-   The repository/package includes seed PO/MO files for translator review and
    import in `fr_FR`, `de_DE`, `nl_NL`, `sv_SE`, `es_ES`, `it_IT`, `pt_PT`,
    `pl_PL`, `ru_RU`, `ja`, `zh_CN`, `ko_KR`, `sr_RS`, `hr`, `pt_BR`, `hi_IN`,
    `bn_BD`, `ta_IN`, and `te`. These are not the same as official WordPress.org
    language-pack availability.
-   The 2026-06-14 i18n refresh regenerated the POT from current PHP, JS, and
    block metadata, then merged all 19 seed PO files and rebuilt all 19 MO files.
    The current POT has 93 non-empty source strings. Seed translations remain
    partial/import material with fuzzy or untranslated entries pending review.
-   Official language packs are generated from translate.wordpress.org only
    after the Stable plugin translations are approved/current for a locale. The
    first pack for a plugin/theme locale requires the Stable sub-project to
    reach the WordPress.org approval threshold.

Planned language-pack work:

1. **Keep i18n artifacts current with source strings** — regenerate the POT and
   merge/rebuild seed PO/MO files whenever PHP, JS, or block metadata strings
   change; generate/verify JS JSON translation files only if bundled
   translations are intentionally shipped for a locale. `npm run lint:i18n`
   guards the checked-in POT/PO/MO set and stale availability wording in CI.
2. **Maintain bundled-vs-official translation policy** — prefer WordPress.org
   language packs as the public availability signal; keep bundled PO/MO files
   only as seed/import material unless there is a strong support reason to ship
   reviewed local translations.
3. **Prioritize official language-pack expansion** — pick a small first wave
   rather than trying to complete all 19 seed locales at once.
4. **Coordinate approval path** — work through locale teams/PTEs, or request the
   appropriate PTE/CLPTE workflow for professionally reviewed translations. Do
   not submit unreviewed machine translations.
5. **Document availability accurately** — keep GitHub and WordPress.org readmes
   pointing to the live WordPress.org Languages list and translate.wordpress.org
   project status.

Recommended first-wave official locale candidates, balancing existing seed
files, WordPress usage, and likely academic/research audiences:

-   `fr_FR`
-   `de_DE`
-   `es_ES`
-   `pt_BR`
-   `ja`

Additional backlog candidates after the first wave:

-   `it_IT`
-   `nl_NL`
-   `pl_PL`
-   `zh_CN`
-   `ko_KR`
-   `sv_SE`
-   `ar`
-   `tr_TR`
-   `id_ID`
-   `he_IL`
-   `vi`
-   `uk`
-   `ro_RO`
-   `cs_CZ`

### Writable bibliography API and Abilities integration

Explore a future enterprise/automation track for authenticated remote
bibliography management across posts, sites, or Multisite networks.

Potential value:

-   remote citation cleanup and DOI normalization across a large publication
    network
-   editorial tooling that can add, update, remove, reorder, or reformat
    bibliography entries without opening each post manually
-   AI-assisted citation management through discoverable, schema-described
    WordPress Abilities
-   network-scale auditing of duplicate, incomplete, or malformed citation data

Architecture constraints:

-   Borges bibliography data is stored in static block markup inside
    `post_content`; a write path must update both block attributes and saved
    static output
-   index-based bibliography targeting is too fragile for mutation; writable
    routes need stable `bibliographyId` and citation IDs
-   every mutation must parse blocks, validate CSL-JSON, regenerate
    formatted/static output, serialize blocks, and save via WordPress
    revision-aware APIs
-   use optimistic locking, such as expected post modified date, content hash,
    or revision ID, to avoid overwriting concurrent editor changes
-   require `edit_post` or a dedicated capability for all mutations; do not
    expose public write routes
-   preserve plugin-deactivation resilience: the frontend bibliography remains
    readable after every remote write

Phased approach:

1. **Read/validate/preview first** — validate citation payloads, preview
   formatting, return diffs, and export data without writing.
2. **Controlled writes later** — add authenticated
   add/update/remove/reorder/reformat endpoints only after static-output
   regeneration and revision behavior are proven.
3. **Abilities integration** — feature-detect the WordPress Abilities API and
   register AI/automation-facing abilities only when available, preserving
   WordPress 6.4+ compatibility.

Candidate REST routes:

-   `POST /bibliography/v1/posts/{post_id}/bibliographies/{bibliography_id}/preview`
-   `PATCH /bibliography/v1/posts/{post_id}/bibliographies/{bibliography_id}`
-   `POST /bibliography/v1/posts/{post_id}/bibliographies/{bibliography_id}/citations`
-   `PATCH /bibliography/v1/posts/{post_id}/bibliographies/{bibliography_id}/citations/{citation_id}`
-   `DELETE /bibliography/v1/posts/{post_id}/bibliographies/{bibliography_id}/citations/{citation_id}`

Candidate Abilities:

-   `borges/get-bibliographies`
-   `borges/export-bibliography`
-   `borges/validate-citations`
-   `borges/validate-bibliography`, `borges/find-duplicate-citations`,
    `borges/preview-bibliography-style` (shipped with M1, unreleased)
-   `borges/preview-bibliography-update`
-   `borges/apply-bibliography-update`
-   `borges/add-citation`
-   `borges/update-citation`
-   `borges/remove-citation`
-   `borges/reformat-bibliography`

Status:

-   backlog architecture investigation
-   design memo drafted: `.planning/phases/05-writable-bibliography-rest/05-DESIGN-MEMO.md`
-   2026-09-24: re-check whether the memo's core-Abilities-stability gate is
    now met; a read-only Abilities cut is the proposed first step
-   do not include in the current post-launch cleanup phase
-   prefer a design memo before implementation because this changes Borges from
    read-mostly output tooling into remote content management infrastructure

### Note and footnote mode (to consider, added 2026-11-09)

**Consider together with [#243](https://github.com/newlocalmedia/Borges/issues/243)**
(note citations: first notes in core footnotes, then shortened notes and
ibid.). #243 is the working plan for Stages 2 and 3 and records the two
blockers below; this entry adds the reader-facing side (an optional
bibliography, accessibility roles, email and feeds) from the ia.net study.
Design them as one feature, not two.

Many writers cite with numbered notes rather than a bibliography: a
superscript number in the text and the note at the foot of the post. iA's
essays (ia.net, studied 2026-11-09) are a clean example: Markdown-style
endnotes, `role="doc-noteref"` on each marker, a `role="doc-endnotes"` list
after a rule, and a ↩ `role="doc-backlink"` from each note to its marker, but
no bibliography, no structured data, and sources only as links inside the
notes. Borges today has the bibliography and the in-text **Cite** format, whose
short forms (including the Chicago short note) appear in the text itself, not
in a numbered note. A note mode would give notes-family users (Chicago
Notes-Bibliography, OSCOLA) the form their manuals expect, and give everyone
else footnotes that carry real citation records.

Possible shape, to decide before building:

-   **Build on core's Footnotes block** (WordPress 6.3+), not a second footnote
    system. Core stores notes in the `footnotes` post meta and writes
    `<sup data-fn="…" class="fn"><a href="#…" id="…-link">n</a></sup>` markers
    with a `core/footnotes` list and ↩ backlinks. A Borges citation could be
    inserted as, or inside, a core footnote, with the note's text the full
    note form for the first citation of a work and the short form after it.
    Check how core numbers, renumbers, and sanitizes notes before relying on
    it, and whether its markup can carry `data-bibliography-ref`.
-   **Note text by style.** Chicago: full note on first citation, short note
    after; OSCOLA: full citation first, then the short form with a
    cross-reference ("n 3"). Two blockers, from #243: none of the nine
    bundled CSL styles has a `<citation>` layout (each needs note forms
    written from its manual), and the bundled citeproc-php cannot tell
    `subsequent` from `ibid` (one "last cited?" test for both), so Borges
    must work out note positions itself or fix it upstream in
    pkp/citeproc-php.
-   **Bibliography optional.** In a note mode the bibliography block could be
    hidden or omitted, with the notes still carrying JSON-LD and COinS through
    the render-time enrichment, or kept as a "Works cited" list.
-   **Accessibility.** `role="doc-noteref"` and `doc-endnotes` on the notes,
    `role="doc-biblioref"` on links into the bibliography, and backlinks from
    note to marker. Two smaller items stand on their own and could come
    first, both in render-time filters so `save()` is unchanged:
    `role="doc-biblioref"` on the **Cite** format's links (they have no role
    today), and the bibliography back-links already listed in SPEC.md
    ("Future: In-Text Citation Integration").

Open questions: whether to depend on core Footnotes or write Borges's own
note list; how note numbering interacts with numeric styles' `[n]`; whether to use ibid. at
all (Chicago prefers short notes to it; check OSCOLA 5's rule); and how notes appear in
email and feeds (`includes/email-output.php`).

Status: design proposed in `docs/planning/note-citations-plan.md` (2026-11-29), approved with its recommended decisions; build not scheduled. Track the work in #243.

### Self-hosted Playground for the demos (to consider, added 2026-11-09)

Some cold loads of the README demos never reach the editor because
Playground's own service worker fails to serve WordPress's core scripts
(WordPress/wordpress-playground#4419). The daily probe (#282) reports it, but
cannot prevent it. Serving our own build of Playground might: in a first CI
experiment a same-origin copy on localhost booted 30 of 30 loads against 27 of
30 for the public site, and faster. Findings, constraints, and how to rerun it
are in `docs/playground-self-hosting.md`.

Next steps, in order:

1.  **Rerun with more loads** (10 or more per browser and blueprint, at a
    busier hour) to see whether the gap holds.
2.  **Pick a host** (Dan's call): a new GitHub user or organization Pages site
    at a domain root, a custom subdomain, or Netlify. The build must sit at a
    domain root and must be trimmed to one WordPress and one PHP version to fit
    GitHub Pages' 1 GB cap. Cloudflare Pages is ruled out (25 MB per file).
3.  **Build and deploy a trimmed copy** from CI, pinned to a Playground commit,
    with a scheduled rebuild so it picks up Playground fixes.
4.  **Probe it beside the public site** with `PROBE_PLAYGROUND` for a week
    before pointing any README link at it, and keep the public links as the
    fallback.

Drop it if the rerun shows no real gap, or if #4419 is fixed upstream.

### More Storybook stories (added 2026-11-09)

Storybook shipped in #287 with stories for the five components that read no
data store, and the `main` build is published at
<https://newlocalmedia.github.io/Borges/storybook/>. Every new story is rendered and
axe-checked in CI by `npm run test:storybook`, so each one below adds an
accessibility check as well as documentation. How to write one is in
`docs/storybook.md`.

In order:

1.  **`CitationEntryBody`** (`src/components/citation-entry-body.js`). The
    entry row in its states: display, hover and focus with the row actions,
    editing, an annotation, a keep-title-case entry, a parse warning, and a
    long title that wraps. It reads no store but takes about 25 handlers from
    `useCitationEditorState`; writing the stories will show which of them
    group naturally, which feeds the prop-drilling item under "Editor and
    formatting maintainability follow-ups" above.
2.  **`CitationPicker`** (`src/formats/citation.js`). The "Cite" format's
    picker takes its bibliographies as props: one bibliography, several, none
    (the empty message), and a locator. `CitationEdit` around it calls
    `useSelect`, so it waits for item 4.
3.  **Saved bibliography, by style.** Stories that render `save()` output from
    the `tests/fixtures/save-parity/` fixtures with `src/style.scss`, one per
    style family and the special cases (MLA's repeated-author hyphens, OSCOLA's
    tables, annotations shown and hidden, a numeric list). This is the
    front-end view: a visual catalogue of the styles, and an axe check of the
    markup readers get. It needs its own decorator, because the editor wrapper
    in `.storybook/preview.jsx` loads the editor styles.
4.  **Components that read a store**: `CitationUpdatePanel` and the "Cite"
    format's `CitationEdit`. Both need a mocked registry (`RegistryProvider`
    from `@wordpress/data` with the block editor store and a few blocks), set
    up once as a shared decorator.
5.  **The Cite / Export panel** (`src/view.js`). Not React: a story renders a
    saved fixture and runs `buildCiteExportPanels()` and `attachCiteCopy()`
    on it, so the panel and its copy buttons can be tried and axe-checked.

Not planned: stories for `edit.js` as a whole. It is the composition of the
pieces above plus the inspector panels, and the Playwright E2E tests already
cover it in a real editor.

When a step lands, update the table in `docs/storybook.md`.

### Option B: citation child blocks

Explore a future architecture where each citation becomes a child block instead
of an item in a parent `citations` array.

Potential benefits:

-   more Gutenberg-native item selection and toolbars
-   block-editor history/undo may align better with citation-level delete/edit
    actions
-   clearer List View representation for individual citations

Known costs and risks:

-   major data-model refactor
-   parent/child coordination for sorting, deduplication, and style switching
-   save/migration complexity for JSON-LD, COinS, CSL-JSON, and static
    bibliography output
-   likely requires a dedicated migration phase rather than an incremental UI
    tweak

Status:

-   backlog only
-   do not start before current single-block UX, sorting, and multi-style
    behavior are stable

### Input workflow progress

Completed in manual-entry v1:

-   added an alternate **Manual entry** mode alongside the default paste/import
    flow
-   kept paste/import as the default path; manual entry remains a secondary
    input path
-   shipped v1 with the current 8 structured fields plus a required Publication
    Type selector
-   used this curated v1 type list: book, journal article, chapter, edited
    collection, thesis / dissertation, webpage
-   required only title + type in v1; all other fields remain optional
-   created canonical CSL directly from the manual form, then formatted, sorted,
    and style-switched through the existing citation pipeline

Follow-on hardening:

-   add broader save-path/output coverage for manual citations where helpful
-   evaluate bundle-size impact from manual-entry formatting imports and
    optimize if needed

### Editor and formatting maintainability follow-ups

Track the following as non-blocking cleanup / maintainability work:

-   evaluate whether module-scope `__()` calls should be moved behind functions
    for better test portability and i18n initialization safety
-   reduce prop drilling into `CitationEntryBody`, likely by grouping
    callbacks/state or introducing a narrower editing/actions interface
-   review corporate-author sorting behavior for records that include both
    `family` and `literal`, and add fixture coverage if needed
-   evaluate a later semantic enhancement to wrap visible bibliography authors
    individually in HTML; JSON-LD and CSL-JSON already preserve separate author
    objects, while COinS currently flattens to first-author fields only
-   keep the current native Gutenberg notification split: block-local inline
    notices for contextual validation and mixed-result feedback, with
    block-local snackbars reserved for pure success states
-   low-priority follow-up: periodically verify accessibility of the
    citation-row interaction model (click-to-edit, row action reveal, focus
    recovery) as Gutenberg/editor behavior evolves
-   ~~low-priority follow-up: add a soft compatibility layer for Troy Chaplin's
    Block Accessibility Checks framework~~ — shipped as an optional integration
    and updated for BAC 4.0 in 1.5.0 (requires BAC 4.0+; dormant otherwise)
-   low-priority follow-up: reconsider global snackbars for pure success-only
    cases if future UX testing shows they improve clarity without weakening
    block-local validation feedback

### Bibliographic interoperability, semantic markup, and accessibility (to consider)

Evaluate how Borges could exchange and expose bibliographic records across
reference managers, scholarly indexes, and accessible reading systems. This is
research and architecture evaluation only; it does not commit to implementing
any format or metadata layer.

Questions to investigate:

-   **JATS XML:** What import and export use cases do scholarly publishers and
    repositories need, and which JATS article and reference elements can be
    mapped reliably to Borges records?
-   **CSL-JSON:** How should existing CSL-JSON exports and imports fit into a
    broader interchange model, including validation and round-trip fidelity?
-   **Canonical data model:** Evaluate a canonical bibliographic model that
    preserves the citation's original text alongside normalized metadata and
    distinguishes works, editions, translations, and versions. How should
    identifiers and relationships survive imports, edits, and exports?
-   **Semantic HTML and accessibility:** Should rendered entries use semantic
    HTML5 elements, and where are native HTML semantics sufficient? Evaluate
    WAI-ARIA and DPUB-ARIA, including `doc-bibliography` for the bibliography
    and `doc-biblioref` for links to cited works, without adding roles where
    native semantics already express the relationship.
-   **Discovery metadata:** What use cases justify Schema.org structured data
    and COinS, and how should their coverage and precedence relate to the
    canonical record and visible citation?
-   **Identifiers and registries:** Assess DOI, PMID, PMCID, ISBN, and ISSN
    handling across import, resolution, validation, and export. Evaluate
    Crossref and DataCite as metadata sources, including coverage, field
    quality, licensing, and identifier-to-record matching.
-   **Biomedical interoperability:** What citation metadata and exchange paths
    should be evaluated for PubMed and PubMed Central, including existing PMID
    and PMCID support, batch workflows, and NBIB / MEDLINE interchange?

Compare the candidate formats and metadata sources for fidelity, accessibility,
maintenance cost, and fit with Borges's static saved-output architecture.
Record recommendations and unresolved questions before proposing any
implementation work.

Status: assessed 2026-11-29 in
[`docs/planning/interoperability-assessment.md`](../docs/planning/interoperability-assessment.md).
Recommended order, none committed:

1.  DataCite (and mEDRA) DOI lookup after a Crossref miss: datasets,
    software, and Zenodo/figshare/Dryad DOIs fail today.
2.  `role="doc-biblioref"` on in-text citation links (small).
3.  A CSL-JSON round-trip test and a list of the fields Borges rewrites.
4.  PubMed NBIB import only on request (one PMID per line already works).
5.  Schema.org/COinS precedence: settled (the CSL record is canonical; every
    layer derives from it). No ISSN lookup.
6.  JATS: defer export until a WordPress-hosted journal asks; no import.
7.  No separate works/editions/versions model; CSL's `original-*` fields and
    `custom` cover it.

### Metadata output progress

Completed:

-   kept **JSON-LD** enabled by default
-   made **COinS** opt-in
-   made **CSL-JSON** opt-in
-   exposed metadata layers as explicit user-selectable output controls

### Completed hardening work (2026-04-03 / 2026-04-04)

-   enabled Harvard, Vancouver, IEEE, and MLA 9 as selectable core styles
-   shipped per-entry Copy citation actions in the editor
-   shipped a Copy bibliography action in the editor
-   shipped read-only bibliography REST endpoints for programmatic access
-   added formatter coverage for Harvard, Vancouver, IEEE, and MLA 9
-   shipped OSCOLA as the first remaining specialized legal style
-   shipped ABNT as the current specialized regional style
-   added save-path coverage for manually entered citations and metadata-layer
    toggles
-   optimized manual-entry formatting import so the main editor entrypoint stays
    small

-   synced `SPEC.md`, `README.md`, QA checklists, and planning docs with the
    current implementation
-   reduced persisted citation payload for new entries by dropping `inputRaw`,
    `parsedAt`, and `parseConfidence`
-   improved batch DOI performance with bounded-concurrency parsing while
    preserving stable result ordering
-   tightened CSL field validation for additional scalar and structured fields
-   improved JSON-LD typing for literal-only corporate/institutional authors so
    they can emit `Organization`

### Phase 1: Post-launch cleanup and documentation polish

-   **Goal:** Bring docs, planning state, compatibility wording, release tooling,
    and small maintainability items into alignment now that `1.0.0` is live on
    WordPress.org.
-   **Requirements:** post-launch status cleanup; reciprocal
    GitHub/WordPress.org links; Playground demo link evaluation; detailed GitHub
    REST API docs; screenshot order alignment; SPEC testing-gap cleanup;
    WordPress 7.0 compatibility wording; manual deploy trigger; small
    helper/cache refactors.
-   **Depends on:** WordPress.org `1.0.0` publication.
-   **Plans:** 1 plan.

Plans:

-   [x] `.planning/archive/phases/01-post-launch-cleanup-and-documentation-polish/01-PLAN.md`
    — post-launch cleanup and documentation polish

### Phase 2: Performance and stability remediation

-   **Goal:** Remove the hidden 51-entry formatter cliff and harden
    editor/formatter behavior before broader feature work.
-   **Requirements:** total bibliography size policy; fallback cache correctness;
    manual-entry single-format path; latest-operation guards across async editor
    flows; authoritative benchmarks; release-package pruning; PMID/DOI network
    hardening; cautious formatter/cache improvements.
-   **Depends on:** post-launch cleanup baseline and current 2026-05-09
    performance/stability review.
-   **Plans:** 1 plan.

Plans:

-   [x] `.planning/archive/phases/02-performance-stability-remediation/02-PLAN.md`
    — performance and stability remediation (committed in `3d5d3de`, `539b6b3`)

### Phase 3: 1.3.x release prep

-   **Goal:** Ship the Phase 2 stabilization work and follow-up DOI Playground
    fixes as versioned releases so WordPress.org users receive the explicit
    50-citation total cap, async stale-result guards, manual-entry
    single-format path, smaller release zip, PMID/DOI network hardening, and
    reliable DOI imports in browser-based WordPress Playground.
-   **Requirements:** maintain package/header/readme version alignment, write
    changelog entries for each 1.3.x release, package the release ZIP, publish
    the GitHub Release, and deploy the WordPress.org SVN release.
-   **Depends on:** Phase 2 committed to `main`.
-   **Plans:** 1 plan.

Plans:

-   [x] `.planning/archive/phases/03-1-3-0-release-prep/03-01-PLAN.md` —
    1.3.x release prep; current public baseline is now `v1.6.0`

### Phase 4: Frontend Cite/Export affordances

-   **Goal:** Add optional Scholar-style citation and export controls to the
    public bibliography output so readers can copy or download individual
    citations as BibTeX, RIS, and CSL-JSON without requiring plugin activation
    on the frontend. Preserve the static-save, zero-JS architecture as the
    baseline; enhancements are progressive.
-   **Requirements:** per-entry Cite and Export affordances visible on the
    saved bibliography; at minimum BibTeX, RIS, and CSL-JSON download targets;
    no JS required for the readable bibliography itself; no regression in
    plugin-deactivation resilience or static-save contract.
-   **Depends on:** Phase 3 released.
-   **Plans:** 4 plans (all complete).
-   **Status:** **shipped** in 1.4.x (merged via PR #37 `3995d14`, plus follow-up
    fixes such as #47). Deterministic frontend behavior now covered by the E2E
    spec in PR #53; the visual layout row remains a manual pass.

Plans:

-   [x] 04-01-PLAN.md — foundation: outputCiteExport attribute, cslToRisEntry export, deprecated entry
-   [x] 04-02-PLAN.md — save markup: <details> disclosure panels with RIS/CSL-JSON/BibTeX/BibLaTeX data URI links
-   [x] 04-03-PLAN.md — editor pre-computation of BibTeX and BibLaTeX per-citation export strings
-   [x] 04-04-PLAN.md — CSS reset for hanging-indent, editor inspector toggle, human verification
