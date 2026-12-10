# DSH Session Search Index

[中文](./README.md)

Let your agent search earlier conversations after a DSH restart without rebuilding the full-text index on the first question. Ask about a previous error as usual: the native search tools keep their existing workspace permissions.

## Enable

1. Use DSH 0.2.3-alpha.4 or a later compatible version. Enable the official **Session search** bundle (`@deepseek-ai/dsh-experimental-session-search`) first.
2. In the same profile, open **Plugins → Add plugin**, install `@delthin/dsh-session-search-index`, and enable it.
3. The first activation indexes stored sessions locally, one at a time. A large history can take several minutes. Search once preparation finishes; subsequent starts reuse completed work.

## Updates and storage

Search checks for changes on each request. Open sessions use their live contents; saved sessions update by revision. Cross-session results stay within the caller’s workspace and return up to 100 hits. Sidebar search works as before.

The index contains searchable conversation text and lives under `cache/session-search-index/` in the active profile. Protect it like the original history. Keep it out of shared drives and public repositories. The plugin neither uploads history nor calls a model.

To return to default search, disable this plugin and leave **Session search** enabled. To reclaim disk space, remove the cache directory after disabling the plugin. Original sessions remain intact; enabling it again rebuilds the index. If your profile manually overrides the official search provider, remove the conflicting override before using this plugin.
