# GenCard

[中文](./README.md)

**GenCard turns DSH replies into cards you can read or interact with.** Start with a simple itinerary. If you want to stay longer at one stop, change the duration, keep lunch fixed and send the revised plan to the assistant.

## Install and enable GenCard

Use the DSH web interface with DSH `0.2.3-alpha.2` or a later stable release and Node.js `22.19.0` or newer.

1. Open **Plugins → Add plugin**. For the features in this guide, enter the path to the local `.tgz` package or plugin directory. Installing `@delthin/dsh-gen-card` from npm at version `0.2.1` gives you the original interactive cards.
2. Enable GenCard, follow the DSH reload prompt, refresh the page and start a conversation. Describe what you want to see or change. No configuration or code is required.

## Read an itinerary, then change it

**Start with a timetable.** Send this prompt:

> Use GenCard to show a morning itinerary at West Lake, for reading only. Start at Changqiao Park at 08:30 for 30 minutes, walk 20 minutes to Leifeng Pagoda, spend 60 minutes there, then have lunch near Jingci Temple at 11:15 for 45 minutes.

![The original visit ends at 10:20, with lunch at 11:15](./docs/itinerary/display.en.png)

**Ask for an editable copy.** Say “Make this a GenCard itinerary I can edit and submit.”

Check **Confirm** next to lunch to keep the 11:15 start. Change the pagoda visit from 60 to 75 minutes. It now ends at 10:35, leaving 40 minutes before lunch.

![The visit now lasts 75 minutes. Lunch is confirmed and the draft is saved.](./docs/itinerary/interactive.en.png)

**Draft saved** means you can refresh and keep editing. Choose **Use this itinerary** to send the revised plan to the assistant. The button label depends on the task.

- **Reorder stops.** Drag the six-dot handle or use the up and down buttons. Press Esc to cancel a drag. To move a confirmed stop or move another stop past it, uncheck it first.
- **Adjust times.** Changing a start time or duration puts the following stops back to back until the next confirmed stop. Renaming a stop leaves times alone.
- **Add a stop.** Choose **Add activity** to append one after the last stop. Use the × on a new row to remove it. Keep all stops within one day, without overlaps.

## Use the same information to read or decide

GenCard offers 25 card types. Tell the assistant whether you want to see the result or make a choice first.

| Task | To read the answer | To continue with your input |
| --- | --- | --- |
| Compare plans | Show the specifications and monthly prices side by side. | Show only the differences and let me pick a plan before you calculate the annual cost. |
| Explore data | Summarize this week’s metrics and plot the daily trend. | Let me choose a date range and metrics, then analyze the points I pick. |
| Check sources | Put each claim next to the supporting quote. | Let me choose which sources to cite before you write the summary. |
| Review changes | Show both configurations and highlight changes. | Let me comment on individual lines before you revise the file. |
| Follow a task | Show tool activity by stage and the result for each item. | Let me choose which items need follow-up. |

Ask for a summary or fact sheet when reading a long document. Use a breakdown for shares of a total, or a heatmap to compare values across two dimensions. A dash marks missing data. Timelines suit events across dates; graphs and trees show relationships and hierarchies.

Ask for a form to collect dates, budget and preferences together. For a multi-step task, ask for a checklist. Checking a parent checks its children, and progress counts top-level items.

## Browse, save and submit

**Display cards** let you open original images, sort a table or inspect nodes. Trends show the latest values first. Move the pointer or focus the chart and press the left and right arrow keys to inspect other points. Browsing affects only your current view.

**Interactive cards** save valid edits as drafts in DSH. Submitting adds your choices, field values or comments to the conversation. You can edit and submit a new version.

- Table filters keep hidden rows selected. Check the selection count before submitting. **Export CSV** writes the visible rows in their current order.
- In a text diff, add comments to individual lines, then submit the card. If a line moves, choose **Reattach** under **Needs relocation** and pick the new line.
- A confirmation card shows the target and impact. **Submitted** means the request was sent. Look for the receipt on the card for the outcome. DSH manages tool permissions.

## Troubleshooting

**The reply shows code or always asks for input.** Check that GenCard is enabled and that your installed version supports display cards. Reload, start a new conversation and ask for a display card without a submission step. If you see a format error, choose **Copy error details** and send them to the assistant.

**Another window changed the card.** Choose **Refresh** on the card. Changes to different fields merge automatically. For conflicting changes to the same field, choose which value to keep.

**The connection dropped during submission.** Reconnect and choose **Retry last submission**. The retry uses the original input. Submit later edits separately.

**An image won’t download or a file won’t open.** If the source blocks downloads, use **View original** and save it there. Files open on the computer running DSH. If it has no desktop, copy the path instead.

## Privacy and license

The assistant can read drafts saved in this conversation. Submitted input goes to the conversation’s model. Keep passwords, keys and other secrets out of cards. Your browser loads images from the HTTPS sources shown in the card.

GenCard is licensed under [Apache-2.0](./LICENSE). See [NOTICE](./NOTICE) for third-party licenses.
