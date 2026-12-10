# GenCard

[中文](./README.md)

**Turn choices, plans and data in a conversation into cards you can use directly.** Fill in details, compare options, check items or add annotations. Submit your input and the assistant continues from it; later updates appear in the original card.

## Install and start

Requires DSH `0.2.3-alpha.2` or a later stable release and Node.js 22.19.0 or newer.

1. In **Plugins → Add plugin**, enter the package name `@delthin/dsh-gen-card`, a local package directory or a `.tgz` package path.
2. Enable the plugin and start a new conversation. No extra configuration or handwritten JSON is required.
3. Ask for a task, for example:

> Use GenCard to offer three weekend destinations. Let me choose one and enter a budget, then turn my submission into an editable day plan.

Make your choices or fill in fields, then use the card's submit button. Editing, expanding details and filtering do not start an assistant turn. Submission sends the current card and input to its own conversation.

## Choose, compare and plan

- **Selections, media recommendations and forms** let you choose one option, keep several candidates, or enter text, numbers and dates.
- **Attribute comparisons and weighted tradeoffs** let you focus on differences or adjust weights. Tradeoffs show raw values, units, direction and the scoring basis.
- **Time plans and checklists** let you edit times and order, retain confirmed arrangements and check related tasks together. Checklist progress counts top-level tasks.
- **Confirmations with receipts** show the target and impact before submission, then display the reported outcome.

## Inspect sources and changes

- **Evidence cards and source lists** connect claims to excerpts and originals, and let you select material to cite or discuss.
- **Text diffs** offer side-by-side and unified views, expandable context and comments attached to specific lines. You can reply to or resolve comments. When the source moves or changes, comments remain under **Needs relocation**. Choose **Reattach**, select a current source line, or explicitly delete the comment.
- **Image comparisons** offer side-by-side and adjustable overlay views, synchronized zoom, original-image links and explicit downloads.
- **Relation graphs and trees** connect selected nodes to details, support keyboard navigation and provide file-path actions when available.

## Follow progress and explore data

- **Stage progress** reads actual tool-call running, returned and failed states from the conversation. It is read-only by default; the assistant can add an explicit follow-up action such as **Analyze failures**.
- **Batch results** keep totals for the full batch while you filter by status and select items to handle.
- **Trend and bar charts** link metric or range selection to values and data rows. Different units use separate scales; bars include a zero baseline.
- **Tables** support filtering, sorting, visible-row selection and CSV export. Filtering keeps selections on hidden rows.

Chart details and point readings retain original values, including small costs and errors. Chart and table exports contain the currently visible data. Text that could be interpreted as a spreadsheet formula is escaped as text in CSV exports.

## Save, update and retry

Valid input is saved to DSH automatically. After **Saved** appears, you can refresh or switch conversations and return to your draft. Model updates retain valid choices and confirmed arrangements; removed options, fields or comment anchors are reported.

A pending submission cannot be sent twice. After a connection failure, retry reuses the original request. Input remains locked while that request needs confirmation so its content stays consistent. If a version conflict appears, choose **Refresh**. Changes to different fields are combined. When both windows changed the same field, choose which content to keep before submitting.

## Permissions and privacy

Cards accept fixed component types and known fields and do not execute generated scripts. A confirmation expresses your request; tool execution still follows DSH's permission and approval flow.

Do not enter passwords or keys. Input is stored in the current DSH installation's plugin storage. The assistant's card-reading tool can inspect saved input. Submitted input also becomes part of the conversation and is sent to its selected model.

Images load from their stated HTTPS sources. Browser downloads depend on the source's cross-origin policy; use **View original** if a download is blocked. File opening uses the host's desktop capability and opens the file on the computer running DSH. On a headless deployment, you can copy the path.

## Troubleshooting

**Card colors differ from the examples:** colors follow the current DSH theme and light/dark mode. The default theme uses blue; other themes supply their own accent color.

**The reply is still a code block:** check that GenCard is enabled, refresh the page, start a new conversation and ask for a GenCard card.

**Card format issue:** choose **Copy error details** and send them to the assistant. They include the command line, field path and reason so the specific field can be corrected. Complete items appear progressively; submission becomes available after the reply is committed.

**Saving or submitting failed:** current input stays available. Check the connection and retry as prompted. Use **Refresh** first if the error reports a version conflict.

**A progress stage is waiting:** it has not yet been linked to an observed tool call. The assistant can read the conversation's actual call records and update the card.

Licensed under [Apache-2.0](./LICENSE). Bundled third-party license notices are in [NOTICE](./NOTICE).
