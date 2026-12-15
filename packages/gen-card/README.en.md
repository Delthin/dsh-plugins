# GenCard

[中文](./README.md)

**GenCard brings uploaded photos and generated images together in a gallery inside DSH.** Read illustrated guides and charts, or edit itineraries, fill out forms and send your decisions to the assistant.

**Try it first.** Open the standalone `GenCard.html` in your browser, or extract the [source archive](https://github.com/Delthin/dsh-plugins/archive/refs/heads/main.zip) and open `packages/gen-card/design/index.html`. The playground opens with a gallery. Choose **选择本机图片** to preview local images offline. Submitting only previews a message on this page. Reloading clears your trial data.

## Install and enable GenCard

Use GenCard with DSH Web `0.2.3-alpha.2` or later and a Node.js version supported by your host (at least `22.19.0`).

1. Open **Plugins → Add plugin** and enter `@delthin/dsh-gen-card` or the path to a local `.tgz` package. Galleries and conversation images require GenCard 0.3.0 or later.
2. Enable GenCard, follow the DSH reload prompt, refresh the page and start a conversation. Describe what you want to see or change. No configuration or code is required.

## Collect product photos from the conversation

If your product views are scattered across several messages, try this:

> Make a GenCard gallery from the front view I uploaded and the four detail shots you just generated. Start with the front view and caption each picture.

Each gallery holds 2–30 images. Select a thumbnail, use the arrow keys or swipe on a phone. Open the main image for the original. To change the cover, ask the assistant to move another shot to the front.

![Five views of a Fujifilm X100V](<./design/prototypes/gallery/display.png>)

[Photos](https://commons.wikimedia.org/wiki/Category:Fujifilm_X100V) by 昼落ち, licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The main view preserves the full frame. Thumbnails are cropped to fit.

Use the same images in features, tutorials, recommendations, annotations and comparisons. Attach local images to this conversation or ask the assistant to read a workspace image first.

## Pair each image with its explanation

**Tell a story.** Ask for an illustrated feature on the making of *Earthrise*. The opening photograph sets the scene. A reconstruction of the spacecraft appears next to the paragraph explaining the camera angle. Open an image for the original or follow its source link.

**Point out details.** Upload a picture or share an accessible HTTPS image URL and ask it to mark specific features. In this West Lake example, select the bridge, the trees or the pagoda by number or by description. The corresponding item lights up. Keyboard users can tab to either one and press Enter.

![Numbers on the West Lake photograph link the bridge, tree line and pagoda to the accompanying descriptions](./design/prototypes/annotated-image/display.png)

[Photograph](https://commons.wikimedia.org/wiki/File:Leifeng_Pagoda_and_West_Lake,_Hangzhou_120529_2.jpg) by Daniel Vorndran / DXR, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/), with numbered annotations overlaid.

**Teach a procedure.** Supply screenshots in order and ask for an illustrated guide with an action and a visible result for each step. In the playground, open **分步图解** and follow the link to try the itinerary yourself.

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

GenCard offers 29 card types. Tell the assistant whether you want to see the result or make a choice first.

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

The assistant can read drafts saved in this conversation. Submitted input goes to the conversation’s model. Keep passwords, keys and other secrets out of cards. DSH loads attachments within the current conversation. You do not need a public image host. External images load from their HTTPS sources.

GenCard is licensed under [Apache-2.0](./LICENSE). See [NOTICE](./NOTICE) for third-party licenses.
