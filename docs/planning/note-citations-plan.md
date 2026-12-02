# Note citations: design plan

| | |
|---|---|
| Drafted | 2026-11-29, against `main` at `49aac55` (1.22.0 plus #314, #316) |
| Status | Approved 2026-11-29 with D1–D6 as recommended (§9). Build not scheduled: no code until Dan asks for it |
| Owner | TBD |
| Tracks | [#243](https://github.com/newlocalmedia/Borges/issues/243) (Stages 2–3 and the Stage 1 back-links); the roadmap entry "Note and footnote mode (to consider)" in `.planning/ROADMAP.md` |
| Builds on | Stage 1, the **Cite** rich-text format (#256, 1.19.0); SPEC.md, "In-Text and Margin Citations" |

## TL;DR

- **What users get.** In a post whose bibliography uses Chicago Notes-Bibliography or OSCOLA, **Cite** can put the citation in a footnote instead of in the sentence. Borges adds a real WordPress core footnote and fills it with the note: the full note the first time a work is cited, the short form after that (Chicago), or the short form with a cross-reference to the first note, "Hart (n 1) 135" (OSCOLA 5). The writer can keep typing in the note, and one note can cite several sources.
- **One citation, two places.** A note citation is the same `bibliography-builder-citation` link Stage 1 writes, sitting inside the footnote's text instead of a paragraph. **Update citations** and the style-change notice learn to read footnotes, so notes stay current the same way in-text citations do.
- **Core Footnotes, not a second footnote system.** Core already numbers, renumbers, stores (post meta, with revisions), and renders footnotes, and keeps working when Borges is off. Borges only writes the note's text.
- **Both #243 blockers shrink.** Borges works out note positions itself (first, subsequent, and optionally ibid.) in note order, the way it already builds short forms in JS, so citeproc-php's position bug does not matter and no upstream fix is needed. That leaves one real job: write `<citation>` (full-note) layouts for the two notes styles, from the manuals, as the bibliography layouts were.
- **ibid.** OSCOLA 5 dropped it (§1.2), so OSCOLA never uses it. Chicago 18 discourages it in favour of short notes. Recommendation: no ibid. in the first release, then an opt-in Chicago setting, off by default.
- **`save()` does not change** in Phases 1–3. Notes live in core's `footnotes` post meta, and the citation links inside them are the Stage 1 markup. Only Phase 4's optional "notes only" bibliography would touch `save()`.
- **Phases.** 0: a spike that proves the core-footnote insert and citeproc-php note rendering. 1: small accessibility wins that stand alone (`doc-biblioref`, back-links). 2: notes for Chicago and OSCOLA in the editor. 3: keeping notes current everywhere (server write paths, CLI, ibid. option). 4: reader-facing options (notes-only bibliography, note roles, email and feeds).
- **Effort, roughly.** Phase 0, 2–3 days. Phase 1, 2–3 days. Phase 2, 2–3 weeks (most of it the two note layouts and their tests). Phase 3, 1.5–2 weeks. Phase 4, 1–2 weeks.

## 1. What note citations do

### 1.1 For the writer

1. In a post with a Chicago Notes-Bibliography or OSCOLA bibliography, the writer places the cursor where the note marker should go and chooses **Cite**.
2. The popover is the one Stage 1 has (search, pick an entry, optional locator), plus a choice: **In a footnote** (the default for notes styles when footnotes are available) or **In the text**.
3. **Insert citation** adds a core footnote marker at the cursor and a matching note at the end of the post, holding the note for that entry: the full form, or the short form if the work was cited in an earlier note. If the post has no Footnotes block yet, core's own behaviour applies: one is added at the end of the post.
4. The note is ordinary footnote text. The writer can add words around the citation ("See …; compare …"), or put the cursor in the note and **Cite** again to add a second source to the same note.
5. When notes move (a paragraph is moved, a note is deleted, the style is changed, an entry is edited), the **Citations in this post** panel counts the note citations that are out of date, and **Update citations** rewrites them, just as it does for in-text citations. A note whose wording the writer changed by hand is left alone unless they tick **Also update citations I edited by hand**.

### 1.2 For the reader

The post reads like a printed article with notes: superscript numbers in the text, and a numbered list of notes after the post (core renders footnotes at the end of the post, so on the web they are endnotes; a theme can style them as sidenotes). Each citation in a note links to its full entry in the bibliography, when the bibliography is shown. With Borges deactivated, the notes stay: core still renders them, and the citation text is plain text inside a plain link.

### 1.3 How the bundled notes styles cite in notes

| | Chicago Notes-Bibliography (CMOS 18, ch. 13) | OSCOLA 5 (§1.2) |
|---|---|---|
| First citation of a work | Full note. Names in natural order, commas between parts, publication facts in parentheses: Ivan Illich, *Tools for Conviviality* (Harper & Row, 1973), 12. | Full citation: HLA Hart, *The Concept of Law* (3rd edn, OUP 2012) 135. |
| Later citations | Short note: Illich, *Tools for Conviviality*, 40. (Stage 1 already builds this form.) | Short form plus a cross-reference to the note with the full citation: Hart (n 1) 140. Two works by one author are told apart by the note number: Williams (n 1) 240; Williams (n 5) 472. |
| Same source as the note just before | Short note again, which Chicago prefers. ibid. is discouraged but allowed (CMOS 18 §13.37); the 18th edition also allows a shorter "Author, page" for a run of consecutive notes. | Short form plus cross-reference again. OSCOLA 5 removed ibid. throughout; supra, infra, op cit and loc cit are discouraged too. |
| Pinpoint (locator) | After a comma: ", 12" | After a space, no "p.": " 135"; case paragraphs in brackets: " [47]" |
| Several sources in one note | Separated by semicolons | Separated by semicolons |
| Bibliography | Usual, and may be left out when the notes give full details | Expected in theses and books (tables of cases and legislation, then secondary sources); often left out of short articles |

Two consequences for the design:

- **OSCOLA's short form is not Chicago's.** Stage 1 gives both notes styles the Chicago short note (`Family, Short Title, 12`), which is wrong for OSCOLA in the text and in notes. OSCOLA needs its own short form: the author's surname (or a case's short name) with the pinpoint after a space and no comma. This is a fix to Stage 1's short form for OSCOLA, and a prerequisite for OSCOLA notes (ticket N2.4).
- **Positions need the note numbers.** OSCOLA's "(n 1)" is the number of the note where the work was first cited, so the computed positions must carry that number and change when notes are renumbered.

### 1.4 What it does not do

- **No note mode for author-date or numeric styles.** APA, Harvard, MLA, Chicago Author-Date, ABNT, IEEE, and Vancouver cite in the text. A writer can still put a Stage 1 citation inside a footnote by hand (it works today, because core's footnote text accepts any rich-text format); it gets the style's in-text form, as it does now.
- **No footnotes outside core's.** Themes and plugins with their own footnote syntax (shortcodes, Markdown footnotes, Modern Footnotes, Easy Footnotes) are not supported. Where core footnotes are not available (D2), **Cite** inserts the in-text form, as today, and the popover says why.
- **No `near-note`, `supra`, or "above" and "below" cross-references** other than OSCOLA's "(n X)".
- **No in-note commentary generation.** Borges writes the citation; the writer writes "See", "Compare", and any discussion.

## 2. Core Footnotes: what Borges can rely on

Read from `@wordpress/block-library` 12.2.0 and `@wordpress/core-data` (footnotes support, WordPress 6.3+; meta registration moved to the block in 6.5).

| Fact | Source | What it means for Borges |
|---|---|---|
| The marker is a rich-text **object**, `core/footnote`: `<sup data-fn="fn-{uuid}" class="fn"><a href="#fn-{uuid}" id="fn-{uuid}-link">1</a></sup>`, not editable, with only `data-fn` as an attribute | `footnotes/format.jsx` | Borges cannot put `data-bibliography-ref` on the marker. The citation goes in the note text instead (§3) |
| Notes are stored as a JSON string in the `footnotes` post meta: `[{ "id": "fn-…", "content": "HTML" }]` | `footnotes/index.php`, `core-data/footnotes` | Notes are post data, outside every block, so the block-attribute walk in `citation-update.js` does not see them |
| The meta is registered only for post types that support `editor`, `custom-fields`, and `revisions`, and the format offers itself only when `meta.footnotes` is a string, the Footnotes block is allowed, and the cursor is not in a synced pattern | `footnotes/index.php`, `format.jsx` | "Footnotes available" is the same test, and Borges should read the same conditions rather than its own (D2) |
| The editor recomputes note order from the markers in document order on every change and renumbers the markers' text; meta entries are matched by id and their content kept | `core-data/footnotes/index.ts` (`updateFootnotesFromMeta`) | Borges does not number notes. It reads core's order to work out positions and OSCOLA's "(n X)" |
| The Footnotes block's editor gives each note a plain `RichText` with no `allowedFormats` limit | `footnotes/edit.jsx` | The Stage 1 **Cite** format already works inside a note; no new format is needed |
| The front end renders notes in a `render_callback`: `<ol class="wp-block-footnotes"><li id="fn-…">{wp_kses_post(content)} <a href="#fn-…-link" aria-label="Jump to footnote reference 1">↩︎</a></li></ol>`; on save the meta is filtered with `wp_filter_post_kses` | `footnotes/index.php`; `wp-includes/blocks.php` | `class`, `href`, and `data-*` on the citation link survive kses, as they do in post content (checked for Stage 1). Borges output filters (`render_block` on `core/footnotes`) can see the notes |
| One Footnotes block per post (`multiple: false`), not in the inserter; it appears when the first note is added | `block.json`, `format.jsx` | No placement decision for Borges |
| Revisions store the meta (`revisions_enabled`) | `footnotes/index.php` | Restoring a revision restores notes; nothing for Borges to do |

To confirm in Phase 0, on WordPress 6.4 (the plugin's minimum) through 7.2: that a third-party format can insert a `core/footnote` object and write the matching meta entry in one undo step; that core keeps the content Borges wrote when it reorders the meta; how previews and autosaves treat the meta (core has had bugs there); and that a user without `unfiltered_html` keeps the link attributes in a note.

## 3. Data model

### 3.1 Where a note citation lives

Inside the note's content in the `footnotes` meta, as the Stage 1 link:

```html
<a class="bibliography-builder-citation h-cite" href="#ref-{id}" data-bibliography-ref="{id}" data-locator="12">Ivan Illich, <em>Tools for Conviviality</em> (Harper &amp; Row, 1973), 12</a>
```

Why the same link and not a new element:

- **It is already safe and portable.** It survives kses, reads correctly with Borges off, and links to the entry.
- **The update code already understands it** (generated vs reworded, legacy locator recovery, attribute preservation). Notes add a place to look, not a new kind of thing.
- **A note may hold several citations and prose.** Storing citations as links inside free note text, rather than one citation per note, matches how Chicago and OSCOLA notes are written.

Open detail (N0.3): whether the link text should be the whole note form or only the part that names the work. A whole full note as one link is long for screen-reader link lists; linking only the title would mean the generated text spans link and non-link text, which the generated-vs-reworded test would need to handle. The plan assumes the whole form, as Stage 1 does, unless the spike shows a problem.

### 3.2 What is stored and what is worked out

| Stored | Worked out each time |
|---|---|
| The note's HTML in core meta, including the citation link's text, `data-bibliography-ref`, `data-locator` | The note order (from core's markers) |
| | Each citation's position: first, subsequent, (optionally) ibid., and for OSCOLA the number of the first note |
| | Whether a citation is generated or reworded, and whether it is out of date |

No new attribute on the bibliography block, no new post meta, and no `data-position` on the link: positions change whenever notes move, so storing them would only create a second thing to keep in step. A `data-note-form` attribute could make the generated-vs-reworded test cheaper; leave it out unless Phase 2 shows the comparison is too slow or ambiguous.

### 3.3 Position rules (`src/lib/note-positions.js`, new)

Input: the post's notes in core's order, each with the citation links in it, in text order. For each citation of entry *E* in note *k*:

- **first** if no earlier citation (in an earlier note, or earlier in the same note) cites *E*. Record *first(E) = k*.
- **ibid.** (Chicago, only with the D4 setting on) if note *k − 1* cites exactly one work, that work is *E*, and this is the first citation in note *k*. With a locator, "Ibid., 40."; without, "Ibid."
- **subsequent** otherwise. Chicago: the short note. OSCOLA: the OSCOLA short form with "(n *first(E)*)".

In-text (Stage 1) citations in the body do not count toward note positions: a work cited in the text and then in a note gets a full first note. Pure function, unit-tested like `citation-short-form.js`, and ported to PHP in Phase 3.

### 3.4 Note forms

| Form | Chicago | OSCOLA | Built by |
|---|---|---|---|
| Full (first) | From a new `<citation>` layout in `chicago-notes-bibliography.csl` | From a new `<citation>` layout in `oscola.csl` | citeproc-php, through `/format` (§5) |
| Short (subsequent) | Stage 1's notes short form | New OSCOLA short form plus " (n X)" | JS, `citation-short-form.js` |
| ibid. | "Ibid." / "Ibid., 40." | none | JS |

The full form renders each item on its own as a first citation, so the CSL layout needs no `position` tests at all. That is why citeproc-php's position bug stops mattering.

## 4. Editor UX

- **Cite popover.** A two-option control, **Where** (In a footnote / In the text), shown only when the bibliography's style is a notes style and footnotes are available. Default: In a footnote. Remember the writer's last choice per post in the editor session only (no setting is stored).
- **Insert.** One undo step: insert the `core/footnote` object at the cursor (with core's id scheme, `fn-{uuid}`), add the Footnotes block if missing, and write the note entry `{ id, content }` with the citation link. The note's content is chosen by position (§3.3): full or short. Then move the cursor into the note, as core's Footnote button does, so the writer can keep typing.
- **Full form while it loads.** The full form needs a `/format` round trip. Insert immediately with the short form and replace it when the response comes back, in the same undo step if possible (spike N0.1). If the request fails, keep the short form and show the existing inline warning style.
- **Cite inside a note.** With the cursor in a note, **Cite** adds a citation there (no Where choice: it is already in a note), separated from earlier text by "; " when the note already holds a citation.
- **Re-pointing and removing.** As in Stage 1, with the cursor in a note citation: Update citation / Remove citation. Deleting a marker deletes the note, which is core's behaviour.
- **Citations in this post panel.** Counts and updates note citations with the in-text ones, with one line added: "N in notes". The update runs over block attributes (as now) and the footnotes meta in one `registry.batch()`, so Undo reverses both.
- **Plain words.** UI text says "footnote" and "note", never "position", "meta", or "ibid. mode" (see the panel wording decision from #269).

## 5. Rendering the full form (PHP)

- **`/format` gains `layout`** (`bibliography`, the default, or `citation`). With `citation`, the formatter calls citeproc-php's `render( $items, 'citation' )` per item and returns the same entry list shape. The cache keys gain the layout; the per-style entry map is kept per layout. Older editors that send no `layout` get today's output.
- **Locator.** The CSL `locator` and `label` variables carry the pinpoint into the layout, so the full form ends with it ("…, 12"). Stage 1's `data-locator` is typed text ("p. 12", "chap. 3"); passing it as `locator` with `label` "page" when it is all digits, else putting it in as typed, is the simplest rule (N2.2).
- **Sentence case and italics.** The full form goes through the same sanitizer and the same `caseFoldedItalics` matching the bibliography uses. Chicago does not sentence-case; OSCOLA's title rules are the bibliography's.
- **The layouts.** `<citation>` layouts for Chicago Notes-Bibliography and OSCOLA, written from CMOS 18 ch. 13 and OSCOLA 5, project-authored like the bibliography layouts, with golden fixtures in `tests/fixtures/csl-styles/` per CSL type the bibliography fixtures already cover, and checked against citeproc-js with the official styles by the style-verification tools (`tools/style-reference/`). This is the largest single piece of work.

## 6. Rendering on the front end

- **No `save()` change.** The bibliography block's markup is unchanged; notes are rendered by core.
- **Links into the bibliography** work as they do for Stage 1: `#ref-{id}` lands on the entry, which `li:target` outlines.
- **Render-time enrichment** already matches entries by citation ID; nothing new is needed for JSON-LD, COinS, or microformats in Phases 1–3. The `h-cite` class on links in notes stays.
- **Email and feeds** (`includes/email-output.php`): check in Phase 4 how each email renderer treats `core/footnotes` (it may drop the dynamic block), and make sure note citations keep their text, and drop the link when the bibliography is not in the email.

## 7. Accessibility

DPUB-ARIA 1.1 roles, and where each could go:

| Role | On | Borges can add it | Notes |
|---|---|---|---|
| `doc-biblioref` | A link to a bibliography entry | Yes, on its own links, in a `render_block` filter (Phase 1). Applies to in-text and note citations | Today the Cite links have no role. A filter keeps `save()` and stored posts unchanged |
| `doc-noteref` | The link to a note (core's `<a>` inside `<sup class="fn">`) | Only by changing core's markup for every footnote on the site | Phase 4, behind a filter that is off by default; better proposed upstream to Gutenberg |
| `doc-endnotes` | A section that holds the notes | Not on core's `<ol>`: the role would replace the list's semantics | Needs a wrapper (`<section role="doc-endnotes" aria-label="Notes">`), which themes may not expect. Phase 4, behind the same filter, or upstream |
| `doc-backlink` | The ↩︎ link from a note back to its marker | Same as `doc-noteref` | Core already gives it an `aria-label`, "Jump to footnote reference 1" |
| `doc-bibliography` | The bibliography section | Already implied by its labelled region; consider in Phase 1 | Check with VoiceOver and NVDA that it adds something before adding it |

Other points:

- **Back-links** from bibliography entries to their citations (Stage 1 follow-up): a render filter gives each citation link an `id` unique per occurrence (`cite-{id}-{n}`) and adds after each entry a small "Back to citation" link (or "Cited in notes 1, 4" in note mode). Phase 1. The links need visible text or an accessible name that says where they go.
- **Superscript markers** are core's. Borges must not make them harder to hit; no change there.
- **The long-link concern** (§3.1) is checked with a screen reader in Phase 0.

## 8. Keeping notes current outside the editor

Phase 3. Today the reformat write route, `POST /bulk/reformat`, `wp borges reformat`, and the matching abilities re-render the bibliography block only; in-text citations are not touched there either. For notes:

- **Report first.** The read model and `wp borges validate` report note citations that are out of date (position or style), without changing them.
- **Then update**, behind the same filter and checks as the write routes: a PHP port of `note-positions.js`, of the short forms, and of the generated-vs-reworded test, writing the `footnotes` meta in the same `wp_update_post()` as the block splice. Save-parity style fixtures pin the JS and PHP ports to each other.
- **ETag.** The write routes' `If-Match` hash covers post content only; it must also cover the `footnotes` meta once routes write it.

## 9. Decisions for Dan

Decided 2026-11-29: all six as recommended.

| | Question | Options | Recommendation |
|---|---|---|---|
| D1 | Build on core Footnotes, or write Borges's own note list? | Core / Borges's own | **Core.** Numbering, renumbering, revisions, rendering, and "works with Borges off" come free; own notes would duplicate all of it and clash with core's Footnote button |
| D2 | Where core footnotes are not available (post type without custom fields or revisions, synced patterns, locked templates) | Fall back to in-text, with a note in the popover / Refuse | **Fall back**, and say why |
| D3 | Should a note citation be the whole note as a link, or link only part of it? | Whole / Title only | **Whole**, unless the Phase 0 screen-reader check shows it is a problem |
| D4 | ibid. for Chicago | Never / Opt-in block setting, off by default / On by default | **Opt-in, off**, and not in the first release (OSCOLA never) |
| D5 | Chicago 18's shorter "Author, page" for a run of consecutive notes | Include with D4 / Leave out | **Leave out** at first; check the manual's wording before offering it |
| D6 | Note roles (`doc-noteref`, `doc-endnotes`, `doc-backlink`) on core's footnote markup | Borges adds them site-wide / Behind a filter, off / Propose upstream only | **Propose upstream, and offer a filter, off by default**, since Borges should not change core's markup for footnotes it did not write |

## 10. Phases and tickets

### Phase 0: spike (2–3 days, nothing shipped)

- **N0.1** Insert a `core/footnote` object and its meta entry from the Cite format, in one undo step, on WordPress 6.4 and 7.2; replace the note text after an async response. Record what works.
- **N0.2** Render a hand-written Chicago `<citation>` layout through citeproc-php `render( …, 'citation' )` for a book and an article, with a locator.
- **N0.3** Screen-reader check (VoiceOver, NVDA) of a full note as one link (D3).
- **N0.4** Check kses (Author role), previews, and autosaves with a note citation in the meta.

Exit: a short note in this plan's revision history with the findings, and any change to the design.

### Phase 1: standalone accessibility (2–3 days, can ship before notes)

- **N1.1** `role="doc-biblioref"` on Cite links, in a `render_block` filter (post content and core footnotes). `save()` unchanged.
- **N1.2** Back-links from entries to citations, with per-occurrence `id`s added in a render filter. Copy reviewed for plain wording.
- **N1.3** Playground demo: show a back-link on the demo page (standing rule: user-facing changes update the demo in the same PR).

### Phase 2: notes in the editor (2–3 weeks)

- **N2.1** `<citation>` layouts for Chicago Notes-Bibliography and OSCOLA, with goldens and style-reference checks.
- **N2.2** `/format` `layout` parameter, cache keys, locator mapping, timing and tests.
- **N2.3** `note-positions.js` (first, subsequent, OSCOLA's first-note number), with tests.
- **N2.4** OSCOLA short form in `citation-short-form.js` (also corrects Stage 1's in-text OSCOLA form), with tests and an update-detection rule so citations made with the old form still count as generated.
- **N2.5** Cite popover: Where control, insert as footnote, Cite inside a note.
- **N2.6** Update citations over the footnotes meta, in one batch with block attributes; panel count "in notes".
- **N2.7** Docs (SPEC.md section "Note Citations", readme FAQ), CHANGELOG, Playground demo with a short notes-style essay.

### Phase 3: keeping notes current everywhere (1.5–2 weeks)

- **N3.1** Report out-of-date note citations in the read model and `wp borges validate`.
- **N3.2** PHP ports (positions, short forms, generated test) with parity fixtures.
- **N3.3** Reformat route, bulk reformat, CLI, and abilities update notes; ETag covers the meta.
- **N3.4** Chicago ibid. setting (D4), if chosen.

### Phase 4: reader-facing options (1–2 weeks)

- **N4.1** Optional "notes only" bibliography (hide the list but keep the records and structured data; render filter turns note links into spans when the list is hidden). This is the one item that may touch `save()`, so it needs its own design note and parity fixtures.
- **N4.2** Note roles filter (D6), and an upstream Gutenberg issue.
- **N4.3** Email and feed output for notes.

## 11. Risks

- **Core changes.** The footnotes format and meta handling are core internals that have changed between releases (the `fn-` id prefix, meta registration in 6.5, the meta parsing guard). Pin the behaviour with E2E tests in Playground on the oldest and newest supported WordPress, and keep Borges's use to the public shape (object type, `data-fn`, the meta JSON).
- **Two writers of one meta value.** Core's editor and Borges both write `footnotes`. Borges must always read the latest value inside the batch and change only the entries it touches.
- **Note layouts are real work.** Two styles, every CSL type, from the manuals. Budget for review against the printed manuals, as the OSCOLA grouping plan did.
- **OSCOLA in-text change.** N2.4 changes the text new in-text OSCOLA citations get. Existing ones stay as written until the writer runs Update citations; the detection rule keeps them from being counted as reworded.

## Sources

- The Chicago Manual of Style, 18th ed. (2024), ch. 13, "Source Citations: Notes and Bibliography", including §13.37 on ibid. Check the section numbers against the printed manual before N2.1.
- OSCOLA, 5th edition (Faculty of Law, University of Oxford, 2026), §1.2, "Subsequent citations, cross-references and Latin 'gadgets'": <https://www.law.ox.ac.uk/sites/default/files/2026-03/OSCOLA%205.pdf>
- IALS, "OSCOLA 5th edition: Cross referencing": <https://libguides.ials.sas.ac.uk/referencing/crossref>
- WAI-ARIA Digital Publishing Module 1.1 (DPUB-ARIA): <https://www.w3.org/TR/dpub-aria-1.1/>
- Gutenberg core Footnotes: `packages/block-library/src/footnotes/` and `packages/core-data/src/footnotes/` (read from `@wordpress/block-library` 12.2.0)
- The ia.net study (2026-11-09), summarized in the `.planning/ROADMAP.md` entry "Note and footnote mode (to consider)"
- #243 (blockers: no `<citation>` layouts; citeproc-php's single "last cited?" position test)

## Revision history

| Date | Change | Author |
| --- | --- | --- |
| 2026-11-29 | First draft, from #243, the roadmap entry, Stage 1's code, core Footnotes 12.2.0, CMOS 18, and OSCOLA 5 | Plan synthesis |
| 2026-11-29 | Dan approved the plan with D1–D6 as recommended; build waits until he schedules it | Dan |
