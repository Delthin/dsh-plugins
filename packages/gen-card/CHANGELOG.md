# Changelog

## 0.3.2

### Patch Changes

- 修复 DSH 0.3.0-alpha.1 中从对话卡片打开本地文件失败的问题。

  Fix opening local files from cards in DSH 0.3.0-alpha.1.

## 0.3.1

- Long conversations load less data. Only tool calls linked to progress and results cards are sent with the chat.

## 0.3.0

- Open a gallery of 2–30 product shots or generated images. Choose a thumbnail, swipe or use the arrow keys, then open the full image.
- Reuse photos uploaded or generated in this conversation in guides, annotations, comparisons and recommendations. The offline playground can also preview your local pictures.
- Read illustrated features, follow step-by-step screenshots and match numbered details to their locations on a photo.
- Edit examples in the playground and preview the message an assistant would receive.
- Read summaries, fact sheets, key metrics, breakdowns, timelines and heatmaps directly in a conversation.
- Fifteen card types now support both reading and follow-up actions. View photos, inspect charts, sort tables and explore diagrams without saving a draft or starting a turn.
- Drag activities or use the arrow buttons to reorder a plan. Confirmed stops stay fixed. Renaming an activity keeps the gaps in your schedule, and you can remove a stop you added.
- New cards no longer claim a draft was saved. A submitted confirmation cannot be sent twice with the same input.
- Two-branch diagrams adapt to the available width. Text comparisons only mark lines that are actually hidden.
- Narrowing a chart range clears points outside it. Plot labels, CSV exports and submissions use the same reference series.
- Cost breakdowns keep decimal totals, and small shares and fractional weights stay visible. If a card changes while saving, you can review it before submitting again.

## 0.2.1

- Component specifications match runtime validation: selections require candidates, select fields require options, and forms reject unrelated component fields.

- Reload now combines independent edits from different windows and asks which value to retain when the same field changed in both.
- Slow saves skip superseded drafts, and submissions wait for the latest input. Unconfirmed submissions keep their original content across windows and retries.
- Number fields accept decimals; chart details preserve small values and full source precision. Submitted table, chart and tradeoff data include their labels, units and selection scope.
- Comments whose source moved remain available for reattachment. Updated plans use the new effective order while retaining confirmed activities and explicit user ordering.
- Invalid cards show a specific field diagnostic that can be copied. Progress cards are read-only unless an explicit follow-up action is provided.

## 0.2.0

- Added weighted tradeoffs, linked checklists, evidence and source selection, observed tool progress, batch results, trend and bar charts, text annotations, image comparisons, relation graphs, trees and sortable tables.
- Added CSV export, explicit image downloads, keyboard navigation and host file actions.
- Added saved weights, checklist edits, selected chart ranges and line-bound comments, with clear feedback when an update removes their source.
- Expanded assistant guidance with an on-demand component catalog.
- Fixed card loading and input recovery after a page refresh.

## 0.1.0

- Added interactive selections, forms, media recommendations, attribute comparisons, editable time plans and confirmations inside conversations.
- Added persistent input, stable in-place card updates and retained confirmed arrangements.
- Added field validation, submission feedback and duplicate-request protection.
