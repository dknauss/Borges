# Free-Text Unsupported Citation Samples

Known unsupported or intentionally out-of-scope sample inputs for the current heuristic free-text parser.

Use these to confirm the parser fails closed with a clear message instead of producing unreliable metadata.

Note: a citation that carries an inline DOI (`10.NNNN/...`) or a labeled PMID is no
longer unsupported — as of Phase 7 it is extracted and resolved via the existing
DOI/PMID resolver. Samples remain here only because they lack any embedded
identifier.

## Unsupported samples

### Short-note / footnote style

```text
Binder and Kidder, The Channels of Student Activism, 117–18.
```

Why unsupported right now:

- abbreviated author names
- missing publication year and publisher
- note-style shorthand rather than full bibliography format

### Newspaper-style article with full date

```text
Ada Smith, “Learning Blocks Reach the Mainstream,” WordPress Daily, March 3, 2024, https://example.com/learning-blocks.
```

Why unsupported right now:

- full calendar dates instead of the supported year/season heuristics
- newspaper/news article metadata is not yet modeled separately

### Annotated bibliography entry

```text
Jane Q. Scholar, "Metadata and Meaning," Digital Humanities Review 8, no. 2 (2021): 55-72. Useful overview for classroom discussion.
```

Why unsupported right now:

- annotation text after the citation body
- current heuristics expect a clean citation string only

### Bare URL / titleless webpage reference

```text
OpenAI Docs, https://platform.openai.com/docs/api-reference/responses.
```

Why unsupported right now:

- webpage parsing currently requires a quoted page title
- source-only URL references are too ambiguous to normalize safely

### Labelled journal articles (MLA)

```text
Hayes, Tom. “William Blake’s Androgynous Ego-Ideal.” ELH, vol. 71, no. 1, 2004, pp. 141-65.
```

Why unsupported right now:

- the IEEE pattern reads `vol.`/`no.`/`pp.` labels only after initials-first
  names, and the ABNT pattern reads `v.`/`n.`/`p.` only after a surname in
  capitals or one of ABNT's own marks, so MLA's labels are read by neither
- before Phase 0 of `docs/planning/free-text-styles-plan.md` a book pattern
  read these as books, with the labels in the title and the page range as the
  publisher; they are now declined. IEEE articles
  (`A. B. Smith and C. D. Jones, "A study of things," IEEE Trans. Softw. Eng.,
  vol. 12, no. 3, pp. 34–43, 2001.`) are read since Phase 2, and ABNT articles
  (`SMITH, João. Estudo das coisas. Revista de Coisas, v. 12, n. 3, p. 34-43,
  2001.`) since Phase 3

### OSCOLA primary sources

```text
R v Smith [2001] UKHL 1
```

```text
Human Rights Act 1998, s 3
```

Why unsupported right now:

- cases, legislation, and treaties are a grammar of their own and map to
  `legal_case`, `legislation`, and `treaty`; the OSCOLA reader
  (`src/lib/free-text-oscola.js`) reads secondary sources only

### ABNT and OSCOLA reviews

```text
BRODY, Richard. A Bomb in the Desert. Resenha da obra: Oppenheimer. The New Yorker, 21 jul. 2023.
```

Why unsupported right now:

- a review's second title and author (`Resenha da obra de:`, OSCOLA's
  `(review of …)`) are declined rather than read as part of the review's
  title

## Expected behavior

These inputs should currently:

- fail to parse
- show the limited-support message
- avoid storing partial or guessed CSL data
