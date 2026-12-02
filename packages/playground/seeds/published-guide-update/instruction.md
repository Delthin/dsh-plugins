The documentation publisher in `/app/site` reports successful builds, but published releases sometimes contain old pages. Rebuilding after a source change can also leave the previous content in place.

Repair the publishing pipeline so `python3 scripts/build.py --release releases/1.4.1.json --output dist` produces the release described by the manifest, including page content, navigation, assets, and release metadata. Builds must work with empty or populated caches, remove obsolete pages from the requested output directory, and leave other release outputs and source material unchanged.

The manifest format and output contract are documented in `/app/site/DESIGN.md`. Keep the existing command-line interface. The fix must work for the bundled releases and other valid manifests and content using the same format.
