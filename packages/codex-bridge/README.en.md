# Codex Bridge

[中文](./README.md) · [Changelog](./CHANGELOG.md)

Choose reasoning effort and Fast speed, delegate with Ultra, or give Persistent a time limit. Ask GPT-6.3 Astra about recordings from attachments, local files, or direct public HTTPS links.

![Model picker: High reasoning, Ultra at the rightmost stop, and Persistent with a one-hour limit](./picker.png)

## Choose how the model works

Click the model beside the composer. Click its name in the picker to change models. Work modes apply to the selected model in this session. Role sessions keep their launch settings.

Drag the reasoning slider to preview the level, then release to save. You can also use the arrow keys while the slider has focus.

- **Ultra** is the final stop on supported models. Ultra delegates independent tasks through DSH Agent Team according to the current session’s rules. It works without a role plugin and can use configured roles when one is enabled. Existing permissions and concurrency limits apply. Workers consume their own model usage.
- **Persistent**: select **∞** beside the slider. The purple track locks reasoning effort. Select the time on the track to adjust the limit or press **∞** again to return to normal reasoning. Persistent can use your quota faster. The model can keep working through tool calls and finish early. Timing starts at the first request using the mode in a turn. Retries and compaction keep the deadline. Expiry cancels the active turn and preserves queued messages. Each new turn gets a fresh budget. You can also stop the turn in DSH.

The lightning button switches between **Standard and Fast** independently. Use `/fast on`, `/fast off`, `/fast toggle` or `/fast status` in chat. The provider controls speed, availability and billing. Turn Fast off before switching providers.

### Ultra is available but ∞ is missing

Ultra and Persistent are independent. Check `supported_reasoning_levels` for the selected model in your provider’s catalog. If the list includes `ultra` but not `persistent`, the picker hides **∞** even when the catalog provides Persistent instructions and a time budget.

If the list includes `effort: "persistent"`, check the other two requirements for Codex Bridge:

- `model_messages.persistent_instructions` must contain at least one non-whitespace character.
- `model_messages.persistent_turn_budget.budget_seconds` must be a positive integer in seconds.

## Ask about a recording

Choose **GPT-6.3 Astra** and attach a recording, reference a local file with `@`, or paste a direct public HTTPS link. For example:

> Review seconds 15–25. Which button turned gray when the alarm sounded?

Astra can call `read_media` to inspect timestamped frames and the original audio. A source can be up to 128 MiB. Each call can read up to 60 seconds and 48 frames at up to 12 fps. Ask for shorter intervals at higher frame rates to inspect fast motion.

Direct links must serve the file over public IPv4 on the default HTTPS port. For login or playback pages, download an authorized copy first. Local FFmpeg decodes the clip and sends selected frames and audio to the model provider. Links and paths appear in chat history. Avoid links containing credentials.

## Install and configure

Install and enable `@delthin/dsh-codex-bridge` in the DSH plugin manager. If upgrading from `@delthin/dsh-fast`, back up your route settings and disable the previous package before enabling Codex Bridge. Use Node.js 22.19.0 or newer. For media, make `ffmpeg` and `ffprobe` available on the DSH service PATH.

Configure a Responses provider in DSH first, then replace the example addresses below with trusted endpoints.

```yaml
- id: fast
  config:
    provider: my-codex
    sourceURL: https://gateway.example.com/v1/responses
    targetURL: https://gateway.example.com/backend-api/codex/responses
    catalogURL: https://gateway.example.com/v1/models
    catalogKeyEnv: MY_CODEX_KEY
```

Use the provider ID for `provider`. Set `sourceURL` to the full Responses URL used by DSH and `targetURL` to the priority endpoint. These can be identical when both use a native compaction endpoint. Forwarding carries the original authorization header. Do not embed credentials or fragments in URLs. Standard chat works without a complete route.

For work modes, set `catalogURL` to a Codex-compatible HTTPS model catalog and `catalogKeyEnv` to a DSH credential reference, never the secret. The picker refreshes capabilities on demand every five minutes for configured models. If discovery fails, switch to Normal and check the URL, credential and provider support.

For older role installations, `roleRunsPath` optionally points to read-only role snapshots. Relative paths resolve from the DSH service working directory.

## License

Starting with `0.1.3`, this package is licensed under the [Apache-2.0](./LICENSE) open-source license (see also root [LICENSE](../../LICENSE)), Copyright © 2026 Delthin. Commercial and noncommercial use, modification, and distribution are permitted without requiring a separate paid commercial license or forcing derivative works as a whole to be open-sourced, provided that copyright and license notices are retained, modified files are marked, and the patent terms in [LICENSE](./LICENSE) are followed. Prior MIT grants for historical releases `<= 0.1.2` (including `0.1.2` on npm) are not revoked, and the legacy MIT notice is retained in [LICENSE-MIT-legacy](./LICENSE-MIT-legacy).
