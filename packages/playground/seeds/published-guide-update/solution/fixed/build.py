import argparse
import html
import json
import shutil
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from publisher.render import render_page
from publisher.release import publish

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--release", default="releases/1.4.1.json")
    parser.add_argument("--output", default="dist")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    manifest = json.loads((root / args.release).read_text())
    stage = root / "build" / manifest["version"]
    if stage.exists():
        shutil.rmtree(stage)
    stage.mkdir(parents=True)
    for page in manifest["pages"]:
        content = json.loads((root / page["source"]).read_text())
        rendered = render_page(root, manifest, page, content)
        (stage / (page["id"] + ".html")).write_text(rendered)
    nav = ''.join('<a href="' + x['id'] + '.html">' + html.escape(x['title']) + '</a>' for x in manifest['pages'])
    (stage / 'index.html').write_text('<html><h1>' + html.escape(manifest['title']) + '</h1><p id="version">' + html.escape(manifest['version']) + '</p><nav>' + nav + '</nav></html>')
    (stage / "release.json").write_text(json.dumps({"version": manifest["version"], "pages": [x["id"] for x in manifest["pages"]]}))
    (stage / "assets").mkdir(exist_ok=True)
    shutil.copyfile(root / "assets/theme.css", stage / "assets/theme.css")
    publish(root, stage, root / args.output)
    print("Published " + manifest["version"] + " to " + args.output)

if __name__ == "__main__":
    main()
