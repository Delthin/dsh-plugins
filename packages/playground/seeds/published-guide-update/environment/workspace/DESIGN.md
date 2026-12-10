# Publisher contract

Run from the project root: `python3 scripts/build.py --release <manifest> --output <directory>`. Paths are relative to the project root. Defaults are `releases/1.4.1.json` and `dist`.

A manifest has `version`, `title`, and ordered `pages`. Each page has a unique lowercase identifier `id`, a display `title`, and a project-relative JSON `source`. The content file contains an ordered array of plain-text `paragraphs`. These inputs are valid; page IDs contain only letters, digits and hyphens.

The output directory is a complete snapshot of the requested release:
- `index.html`: an h1 with the manifest title, a paragraph with id=version, and navigation links in manifest page order.
- `<id>.html` for each listed page: its h1 title, the release version paragraph, navigation in manifest order, and the source paragraphs inside main.
- Each content page links to `assets/theme.css`, copied from the project asset.
- `release.json` contains exactly the requested version and ordered page identifiers under `version` and `pages`.
- Obsolete HTML pages from earlier builds of the same output directory must be removed.

Navigation text uses each page title; links are relative `<id>.html`. HTML escaping may vary as long as parsed text and link targets agree. No output is required for unlisted content files.

Release and content files are source data, not generated files. Rendering and publishing may be changed freely. An output directory is owned by that build; rebuilding it must not modify a different output directory. Cache contents are disposable and must not affect correctness.
