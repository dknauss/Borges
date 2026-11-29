# Planning Documents

Forward-looking engineering plans, sprint roadmaps, and area-specific
specifications that supplement the authoritative `SPEC.md` at the repo root.

## What goes here

-   Multi-sprint roadmaps for major areas of work (e.g., sort conformance,
    accessibility hardening, performance refactors)
-   Area-specific specifications that elaborate on `SPEC.md` without replacing
    it
-   Ticket-style requirement breakdowns ready for the issue tracker
-   Options analyses and architectural decision records related to in-flight
    planning

## What does NOT go here

-   The authoritative plugin specification → `SPEC.md` at repo root
-   QA checklists and matrices → flat `docs/` (e.g., `qa-matrix-checklist.md`)
-   Manual test artifacts and samples → flat `docs/` (e.g.,
    `free-text-samples.md`)
-   Audit records → `docs/a11y-audit-records/` and similar category folders
-   Release operational checklists → flat `docs/` (e.g.,
    `release-readiness-checklist.md`, `wporg-svn-checklist.md`)

## Current plans

| Document                                               | Status                                                                                                                                                                                       | Owner |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| [sort-conformance-plan.md](./sort-conformance-plan.md) | Sprints 1–4 shipped in 1.2.0; the remaining test items closed 2026-10-23 (Appendix C, "Follow-up audit"). Year suffixes added the same day. ABNT leading articles followed 2026-10-26 (NBR 6033 §3.4). Sprint 5 and Epic-OSCOLA unscheduled | TBD   |
| [oscola-grouping-plan.md](./oscola-grouping-plan.md) | Proposed 2026-10-28: OSCOLA 5 tables of cases, legislation, and treaties, then one bibliography of secondary sources; replaces the Epic-OSCOLA sketch; decisions D1–D3 open | TBD |
| [style-verification-plan.md](./style-verification-plan.md) | Proposed 2026-10-29: correctness and completeness checks for every bundled style; outside references (citeproc-js with the official styles, AnyStyle, pandoc, EndNote/Word), a coverage matrix, and manual-sourced cases. Phase 1 (the `tools/style-reference/` checks) in progress | TBD |
| [free-text-styles-plan.md](./free-text-styles-plan.md) | Proposed 2026-11-09: scope for #231, reading Harvard, IEEE, Vancouver, ABNT, and OSCOLA as free-text input; a Phase 0 that fails closed on the IEEE and ABNT inputs misread today, then the issue's phases behind sweep and precision gates. Phases 0 to 2 (Harvard, IEEE, Vancouver) built; ABNT and OSCOLA wait for demand | In progress |
| [note-citations-plan.md](./note-citations-plan.md) | Proposed 2026-11-29: note citations for Chicago Notes-Bibliography and OSCOLA (#243 Stages 2–3) built on core Footnotes, with Borges working out note positions itself; Phase 0 spike, then phases 1–4; approved 2026-11-29 (D1–D6 as recommended), build not scheduled | TBD |
| [interoperability-assessment.md](./interoperability-assessment.md) | Drafted 2026-11-29: value and priority of the #310 interop items (JATS, CSL-JSON, DPUB-ARIA, DOI registries, NBIB, record model). Ranks DataCite DOI lookup first, defers JATS export, rejects JATS import and a works/editions model | TBD |
| [refactor-and-standards-memo.md](./refactor-and-standards-memo.md) | Done: Phases A–E merged and shipped in 1.12.0 (root-file split, shared JS/PHP style data, Psalm level 2, `checkJs`, large-file splits); answers the leaner-root-file todo | TBD |

## Archived plans

| Document                                                                                         | Archived because                                                                 |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| [performance-stability-remediation-plan.md](./archive/performance-stability-remediation-plan.md) | Implemented through the 1.3.x release line; keep as historical remediation record |

## Conventions

Each planning document should include:

1. A status header (drafted date, current state, owner, stakeholders)
2. A TL;DR summary
3. Sprint or phase breakdown when work spans multiple iterations
4. Self-contained ticket-style requirements that can be lifted to the issue
   tracker
5. A revision history table at the bottom

When a plan is fully delivered, archive it by moving to `docs/planning/archive/`
rather than deleting, so the historical context remains accessible.
