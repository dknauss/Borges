# Bibliographic interoperability: value and priority assessment

| | |
|---|---|
| Drafted | 2026-11-29 |
| State | Research only. Recommends an order; commits to no implementation. |
| Owner | TBD |
| Stakeholders | Dan (product), WordPress bloggers and scholars who cite works |
| Answers | `.planning/ROADMAP.md`, "Bibliographic interoperability, semantic markup, and accessibility (to consider)" (#310) |

## TL;DR

Most of the roadmap entry is either done already or serves a small audience.
One item fixes a real failure that users hit today.

| Rank | Item | Verdict | Effort |
|---|---|---|---|
| 1 | DataCite (and mEDRA) DOI lookup | **Do next.** DOIs for datasets, software, and Zenodo/figshare/Dryad deposits fail today because Borges asks only Crossref. | Small to medium |
| 2 | DPUB-ARIA `doc-biblioref` on in-text citations | **Do, cheaply.** One attribute on the Cite format's link, plus a render filter for older posts. Modest screen reader gain, real gain for EPUB and semantic consumers. | Small |
| 3 | CSL-JSON round-trip contract | **Do as a test, not a feature.** Import and export already exist; pin them with a round-trip test and document which fields are kept. | Small |
| 4 | PubMed NBIB / MEDLINE import | **Wait for demand.** A line-per-PMID paste already covers PubMed batches. | Small to medium |
| 5 | Schema.org vs COinS precedence | **Done; write the rule down** (below). | None |
| 6 | ISSN lookup | **Don't.** An ISSN names a journal, not a work. Keep carrying it in output. | — |
| 7 | JATS XML export | **Defer** until a WordPress-hosted journal asks. Narrow audience, real mapping cost. | Medium |
| 7 | JATS XML import | **Don't.** Every source that offers JATS also offers a DOI, PMID, or PMCID that Borges already resolves. | — |
| 8 | Canonical works/editions/versions model | **Don't.** CSL's `original-*` fields and `custom` cover the cases bloggers meet; a new model would force block deprecations. | Large |

The starting hunch was that JATS is narrow and that CSL-JSON, DOI lookup, and
DPUB-ARIA have broader value. That holds for JATS and DOI lookup. It holds
for DPUB-ARIA only in part (the landmark role already ships; what remains is
small). CSL-JSON's value is real but already delivered, so what is left is a
regression test.

## Who Borges serves

Borges's users write in WordPress: bloggers, essayists, and scholars who keep
a site, plus a few small open-access journals and course sites. They paste
identifiers or citations, pick a style, and publish. They are not running a
journal production pipeline, depositing to PubMed Central, or managing a
library catalog. Each item below is judged against that audience first.

## What Borges already does

Recorded here so later work does not redo it.

-   **Identifiers resolved:** DOI (Crossref only, `src/lib/parser-resolvers.js`),
    PMID and PMCID (NCBI's CSL endpoint through a PHP proxy), arXiv (including
    arXiv's own DataCite DOIs, `10.48550/arXiv.*`, special-cased to the arXiv
    route), ISBN (Open Library, then Google Books), OCLC, LCCN, Open Library
    IDs, and Internet Archive items. Every resolver calls a fixed host.
-   **Formats read:** BibTeX and BibLaTeX, RIS, CSL-JSON (arrays or single
    items, `src/lib/parser-csl-json.js`), and free text in several styles.
-   **Formats written:** CSL-JSON, BibTeX, BibLaTeX, and RIS downloads; the
    Cite / Export panel on the front end.
-   **Front-end metadata:** schema.org JSON-LD (on by default, enriched at
    render time), COinS (opt-in, enriched for Zotero), microformats `h-cite`,
    and the Yoast/Rank Math `citation` links. The markup-value study (#203,
    `tools/markup-value/`) measured 65 of 67 fields recovered under labels with
    defaults and 67 of 67 with every layer on; the Yoast/NLWeb trace (#253,
    #254) carries every field through Yoast's graph.
-   **Accessibility semantics:** `<section role="doc-bibliography">` named by
    its heading, native list semantics with `role="list"` restored for WebKit,
    and `lang` on entries. `doc-biblioentry` was dropped on purpose: DPUB-ARIA
    1.1 deprecates it, and the native `<li>` already says what it is.
-   **Network policy:** pasted bare URLs open Manual Entry and are never
    fetched (#293, #296), because an arbitrary host brings SSRF, size, and
    rate-limit risks. Any new lookup should keep to fixed hosts.

## Item by item

### 1. DataCite and mEDRA DOIs

**Gap.** `resolveDoiViaCrossRef()` calls
`api.crossref.org/works/{doi}/transform/…csl+json` and nothing else. Crossref
registers most journal and book DOIs, but DataCite registers the DOIs that
scholars use for datasets, software (every Zenodo GitHub release), figshare
and Dryad deposits, many institutional repositories, and some preprints.
mEDRA registers a share of European publishers' DOIs. Today a pasted DataCite
DOI that is not an arXiv DOI fails with a Crossref 404.

**Who benefits.** Any scholar citing data or code, which journals and
funders now expect. This is the one item in the list that fixes an error a
user can hit this week.

**How.** DOI content negotiation (`Accept: application/vnd.citationstyles.csl+json`)
returns CSL-JSON for Crossref, DataCite, and mEDRA DOIs alike
(<https://citation.doi.org/docs.html>). Two options, both fixed-host:

-   Fall back to DataCite's API (`api.datacite.org/dois/{doi}` with the CSL
    `Accept` header) after a Crossref 404, keeping Crossref first because its
    CSL is the best tested.
-   Ask `doi.org` with content negotiation after a Crossref 404. It covers
    mEDRA too, but follows a redirect to the registration agency, so the
    allowed hosts must be pinned.

A PHP route beside the others in `includes/resolvers.php` fits the existing
pattern (fixed host, timeout, cache, `edit_posts`) and avoids depending on
DataCite's CORS headers from the editor. DataCite's CSL needs the same kind
of normalization Crossref's gets (`normalizeCrossRefCsl()`): types such as
`dataset` and `software` are valid CSL, but DataCite often sends a
`publisher` that is a repository name and a bare year in `issued`.

**Licensing.** Crossref and DataCite both publish their metadata under CC0.

**Risks.** Low. A new fixed host, a normalization table, and tests. It must
not change results for DOIs Crossref already resolves.

### 2. `doc-biblioref` on in-text citations

**State.** The bibliography already carries `doc-bibliography`. The Cite
format (`src/formats/citation.js`) saves
`<a class="bibliography-builder-citation h-cite" href="#ref-{id}" …>` with no
role.

**Value.** `doc-biblioref` is a subclass of `link`, so a screen reader still
announces a link; most do not announce the DPUB role differently today. The
gain is for EPUB checkers (Ace by DAISY), reading systems, and any tool that
looks for the reference relation in the markup. It is also the role DPUB-ARIA
defines for exactly this link, so there is no native element it would
duplicate. Modest but nearly free.

**How.** Add `role="doc-biblioref"` to the format's saved attributes for new
citations, and add it at render time to older anchors (the class is unique
enough to match), as the list-semantics and heading-label filters do. `role`
is in KSES's global attributes, so authors without `unfiltered_html` keep it.
Update the Playground demo per the project rule.

**Risks.** Low. The anchor lives in paragraph content, not in the
bibliography block's `save()`, so no block deprecation is involved, but
`citation-update.js`, which finds anchors by class, should be checked to
rewrite both shapes.

### 3. CSL-JSON round trips

**State.** Borges reads and writes CSL-JSON, and stores it as the block's
record. `validateAndSanitizeCsl()` checks types, names, dates, and a set of
string fields, and passes other fields through its generic sanitizer, so
`original-date`, `translator`, `abstract`, and similar fields survive.

**Gap.** No test pins import → store → export → import as lossless. A future
sanitizer change could drop a field silently.

**Recommendation.** One Jest round-trip test over the reference-manager
corpus (`src/lib/__fixtures__`) and the Zotero/Mendeley exports already in
the repository, asserting field-for-field equality after normalization, plus
a short list in `SPEC.md` of fields Borges rewrites on purpose (HTML stripped
from strings, `container-title-short` flattened, `annote` cleaned). That is
the whole "interchange model" Borges needs.

### 4. PubMed NBIB / MEDLINE

**State.** PMIDs and PMCIDs resolve, and a paste with one `PMID: 123` per
line becomes one entry per line. PubMed's "Send to → Citation manager" saves
`.nbib` (MEDLINE tag format, `PMID- …`, `AU  - …`), which Borges does not
read.

**Value.** Some biomedical writers export a search result as NBIB. They can
already get the same records by pasting the PMIDs, at the cost of one lookup
each. A MEDLINE reader would be close to `ris-fields.js` in shape, but the
gain is convenience for one field.

**Recommendation.** Wait for a request. If one comes, the cheapest version
reads the `PMID-` lines out of a pasted NBIB and resolves them, which reuses
the NCBI path and its normalization instead of mapping MEDLINE fields by hand.

### 5. Schema.org, COinS, and the visible citation

**Settled rule (already how the code works):** the stored CSL record is
canonical. The visible citation, JSON-LD, COinS, microformats, the Cite /
Export data, and the SEO-plugin `citation` links are all derived from it;
none is read back. JSON-LD is on by default because search engines and the
Yoast/NLWeb path read it; COinS is opt-in because only Zotero-family readers
use it. When two layers disagree, fix the derivation, not the record.

Nothing to build. This section is the write-up the roadmap asked for.

### 6. ISSN

An ISSN identifies a serial, not an article, so it cannot resolve a citation.
Borges already carries it from Crossref and BibTeX into JSON-LD
(`isPartOf.issn`), COinS, and RIS. The ISSN Portal's API is not a free,
fixed-host CSL source. No work recommended.

### 7. JATS XML

**What it is.** JATS (ANSI/NISO Z39.96) is the XML that journals deposit to
PubMed Central and that OJS and production vendors exchange. A JATS
`<ref-list>` holds `<ref>` elements with either structured
`<element-citation>` or formatted `<mixed-citation>` content.

**Who would benefit.**

-   *Export:* a small open-access journal that publishes on WordPress and
    needs a JATS reference list for PMC, DOAJ, or Crossref's reference
    deposit. That is a real but small group, and such a journal needs a whole
    article in JATS (front matter, body, figures), which a bibliography block
    cannot supply. Pressbooks, the main WordPress-based scholarly publishing
    tool, does not list JATS among its exports either.
-   *Import:* someone copying a reference list out of a JATS file. In practice
    those references come with DOIs or PMIDs, which Borges already resolves,
    and PMC's own CSL endpoint is already the PMCID path.

**Precedent.** Annotum, a WordPress theme for authoring JATS (then NLM) XML
articles, launched around 2011 and has not been maintained for years, which
suggests WordPress authors did not pull for it.

**Cost.** A CSL → `element-citation` mapping per type (names to
`<person-group>`, dates, `<pub-id pub-id-type="doi">`, pages to `fpage` and
`lpage`), XML escaping, validation against the JATS DTD or JATS4R
recommendations, and fixtures. Medium, with a long tail for books, chapters,
conference papers, and data.

**Recommendation.** Defer export until a WordPress-hosted journal asks; if one
does, offer it as one more editor download beside RIS and BibTeX (editor-only,
like the others, so `save()` is untouched). Do not build import.

### 8. A canonical works / editions / versions model

**Idea.** Separate a work from its editions, translations, and versions, and
keep the citation's original text beside normalized fields.

**Why not.** CSL already covers what bloggers and scholars cite: `original-date`,
`original-title`, `original-publisher`, `translator`, `edition`, `version`,
and `custom` for anything else. A FRBR-style model would change the block's
stored attributes, which means deprecations for every saved post, a second
mapping into every output layer, and UI to edit relationships few users want.
The cost is large and the audience is catalogers, who are not Borges's users.

**Smaller question worth keeping:** whether to store the user's pasted source
text beside the parsed record, so a misparse can be corrected later. That is
an editor question, separate from interoperability.

## Unresolved questions

-   Does DataCite's API send CORS headers the editor could use directly, or
    should the lookup always go through PHP? (The PHP route is the safer
    default either way.)
-   Should a DataCite record's `publisher` (often a repository such as
    "Zenodo") print as publisher, or should `container-title` hold it? Check
    APA 7 and Chicago guidance for datasets and software before mapping.
-   Do NVDA, JAWS, and VoiceOver announce `doc-biblioref` differently from a
    plain link in current versions? Test before claiming a screen reader gain.

## Revision history

| Date | Change |
|---|---|
| 2026-11-29 | First draft: assessment and ranking of the #310 roadmap items. |
