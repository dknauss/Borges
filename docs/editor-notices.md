# Editor Notices

How the block surfaces in-editor notices, and why their **appearance varies
between sites** (a common "did this change?" question — it didn't).

## How notices are rendered

All notices go through the Gutenberg **`core/notices`** store, in two places:

- **Short confirmations** ("Added 3 citations.", "Moved … to position 2 of
  5.", "Copied citation.", "Fields saved.", "Style changed to APA 7.") are
  sent with `type: 'snackbar'` to the editor's own snackbar list (the
  `global` context), which WordPress renders fixed at the bottom of the
  editor, outside the canvas. They share one ID
  (`SNACKBAR_NOTICE_ID`), so a new one replaces the last, and core times them
  out and announces them to screen readers.
- **Warnings, errors, and instructions** (mixed import results, validation,
  copy or download failures) stay **block-local**, via the
  `bibliography/editor` context, as a `<Notice>` next to the add-citations
  form (`src/components/editor-canvas-notices.js`). They need reading, focus
  can move to them, and they stay until dismissed or replaced; nothing removes
  them on a timer.

Until 1.22.0 confirmations were also shown inside the block, as a
`<Snackbar>` above the list that the block removed after five seconds. A
person working further down the list never saw it, and when it went the list
moved up by its height, so the scroll jumped. Keep anything that comes and
goes on a timer out of the block's layout. For the same reason, the hints
shown when an edit starts are help text in the edit form ("Press Enter to
save or Escape to cancel." under the edit field, a one-line description on
the field-by-field form), not notices above the list.

The logic is `src/hooks/use-block-notices.js` (`announce( status, message,
{ type } )`).

## Why the look varies (and why it's not our bug)

Because these are **native components**, their visual style (border radius,
spacing, colors) is inherited from whatever `@wordpress/components` version the
site is running — not from this plugin:

- With the **Gutenberg plugin active**, notices render with Gutenberg's current
  design — e.g. **rounded corners**.
- On **stock WordPress core** (Gutenberg plugin deactivated), the same
  components render with core's bundled (often squarer/older) styling. This was
  confirmed by toggling the Gutenberg plugin off.

These differ again from the **classic `wp-admin` PHP notices** (the flat
banners with a colored left border, e.g. plugin-activation messages) — those
are a separate, older notice layer entirely and are unrelated to the block.

Our own editor styles (`src/editor.scss`) only set the notice **wrapper margin,
a focus ring, and 13px notice text** — they never set a `border-radius`. So the
rounded/square difference is purely upstream component styling.

## Takeaway for QA / reviewers

Notice appearance differing between environments (or from memory) is **expected
and not a regression**. If verifying visual consistency, note which
`@wordpress/components` source is active (Gutenberg plugin vs core WordPress)
before flagging a difference. Confirmations moved to the editor snackbar list after 1.22.0 (see above).
