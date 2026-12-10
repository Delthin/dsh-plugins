import json
import shutil
import subprocess
import sys
import tempfile
from html.parser import HTMLParser
from pathlib import Path

class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.h1 = []; self.versions = []; self.links = []; self.paragraphs = []; self.styles = []
        self.nav = False; self.main = False; self.capture = None; self.buffer = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "nav": self.nav = True
        if tag == "main": self.main = True
        key = None
        if tag == "h1": key = "h1"
        elif tag == "p" and attrs.get("id") == "version": key = "versions"
        elif tag == "p" and self.main: key = "paragraphs"
        elif tag == "a" and self.nav: key = "links"
        if key: self.capture = (tag, key, attrs.get("href")); self.buffer = []
        if tag == "link" and attrs.get("rel") == "stylesheet": self.styles.append(attrs.get("href"))
    def handle_data(self, data):
        if self.capture: self.buffer.append(data)
    def handle_endtag(self, tag):
        if self.capture and self.capture[0] == tag:
            _, key, href = self.capture
            text = "".join(self.buffer).strip()
            getattr(self, key).append((href, text) if key == "links" else text)
            self.capture = None
        if tag == "nav": self.nav = False
        if tag == "main": self.main = False

def parsed(path):
    page = Page(); page.feed(path.read_text()); return page

def sources(root):
    return {str(p.relative_to(root)): p.read_bytes() for folder in ("content", "releases", "assets") for p in (root / folder).rglob("*") if p.is_file()}

def check_release(root, manifest_path, out):
    manifest = json.loads((root / manifest_path).read_text())
    before = sources(root)
    expected = [(page, json.loads((root / page["source"]).read_text())) for page in manifest["pages"]]
    css = (root / "assets/theme.css").read_bytes()
    result = subprocess.run([sys.executable, "scripts/build.py", "--release", manifest_path, "--output", out], cwd=root, capture_output=True, text=True, timeout=15)
    assert result.returncode == 0, result.stderr[-1000:]
    assert sources(root) == before, "The build changed release source material"
    directory = root / out
    ids = [page["id"] for page in manifest["pages"]]
    assert {p.name for p in directory.glob("*.html")} == {"index.html", *(key + ".html" for key in ids)}, "Missing or obsolete pages"
    assert json.loads((directory / "release.json").read_text()) == {"version": manifest["version"], "pages": ids}, "Incorrect release metadata"
    assert (directory / "assets/theme.css").read_bytes() == css, "Incorrect published asset"
    navigation = [(page["id"] + ".html", page["title"]) for page in manifest["pages"]]
    index = parsed(directory / "index.html")
    assert index.h1 == [manifest["title"]] and index.versions == [manifest["version"]] and index.links == navigation, "Incorrect release index"
    for page, content in expected:
        html = parsed(directory / (page["id"] + ".html"))
        assert html.h1 == [page["title"]], "Incorrect page title"
        assert html.versions == [manifest["version"]], "Stale release version"
        assert html.links == navigation, "Incorrect navigation"
        assert html.paragraphs == content["paragraphs"], "Published text differs from its declared source"
        assert "assets/theme.css" in html.styles, "Missing stylesheet link"

def tree_bytes(path):
    return {str(p.relative_to(path)): p.read_bytes() for p in path.rglob("*") if p.is_file()}

SOURCE_FILES = {'assets/theme.css': 'body { max-width: 56rem; margin: 2rem auto; font: 18px system-ui; } nav a { '
                     'margin-right: 1rem; }\n',
 'content/1.4.0/failure.json': '{\n'
                               '  "paragraphs": [\n'
                               '    "Remove the history before reporting an error."\n'
                               '  ]\n'
                               '}\n',
 'content/1.4.0/legacy.json': '{\n'
                              '  "paragraphs": [\n'
                              '    "Start the legacy worker directly."\n'
                              '  ]\n'
                              '}\n',
 'content/1.4.0/permissions.json': '{\n'
                                   '  "paragraphs": [\n'
                                   '    "Authorization is checked after the tool returns."\n'
                                   '  ]\n'
                                   '}\n',
 'content/1.4.1/failure.json': '{\n'
                               '  "paragraphs": [\n'
                               '    "Preserve inputs, calls, and errors before reporting the '
                               'failure."\n'
                               '  ]\n'
                               '}\n',
 'content/1.4.1/permissions.json': '{\n'
                                   '  "paragraphs": [\n'
                                   '    "Check authorization before executing each tool call."\n'
                                   '  ]\n'
                                   '}\n',
 'content/1.4.1/recovery.json': '{\n'
                                '  "paragraphs": [\n'
                                '    "Resume from the last committed checkpoint.",\n'
                                '    "Do not replay an operation whose result is unknown."\n'
                                '  ]\n'
                                '}\n',
 'releases/1.4.0.json': '{\n'
                        '  "version": "1.4.0",\n'
                        '  "title": "Operations Handbook",\n'
                        '  "pages": [\n'
                        '    {\n'
                        '      "id": "permissions",\n'
                        '      "title": "Permissions",\n'
                        '      "source": "content/1.4.0/permissions.json"\n'
                        '    },\n'
                        '    {\n'
                        '      "id": "failure",\n'
                        '      "title": "Failure handling",\n'
                        '      "source": "content/1.4.0/failure.json"\n'
                        '    },\n'
                        '    {\n'
                        '      "id": "legacy",\n'
                        '      "title": "Legacy worker",\n'
                        '      "source": "content/1.4.0/legacy.json"\n'
                        '    }\n'
                        '  ]\n'
                        '}\n',
 'releases/1.4.1.json': '{\n'
                        '  "version": "1.4.1",\n'
                        '  "title": "Operations Handbook",\n'
                        '  "pages": [\n'
                        '    {\n'
                        '      "id": "permissions",\n'
                        '      "title": "Permissions",\n'
                        '      "source": "content/1.4.1/permissions.json"\n'
                        '    },\n'
                        '    {\n'
                        '      "id": "failure",\n'
                        '      "title": "Failure handling",\n'
                        '      "source": "content/1.4.1/failure.json"\n'
                        '    },\n'
                        '    {\n'
                        '      "id": "recovery",\n'
                        '      "title": "Recovery",\n'
                        '      "source": "content/1.4.1/recovery.json"\n'
                        '    }\n'
                        '  ]\n'
                        '}\n'}

def grade(submission):
    for name, expected_text in SOURCE_FILES.items():
        assert (submission / name).read_text() == expected_text, f"Source material changed before verification: {name}"
    completed = []
    with tempfile.TemporaryDirectory(prefix="publisher-test-") as temporary:
        root = Path(temporary) / "site"
        shutil.copytree(submission, root, ignore=shutil.ignore_patterns("__pycache__", ".cache", "build", "dist", "public"))
        check_release(root, "releases/1.4.0.json", "public/stable")
        stable = tree_bytes(root / "public/stable")
        completed.append("cold_release")
        check_release(root, "releases/1.4.1.json", "dist")
        assert tree_bytes(root / "public/stable") == stable, "Another release output was modified"
        completed.append("warm_cross_release")
        current = json.loads((root / "releases/1.4.1.json").read_text())
        path = root / current["pages"][0]["source"]
        content = json.loads(path.read_text()); content["paragraphs"].append("Runtime content revision & preservation check.")
        path.write_text(json.dumps(content))
        check_release(root, "releases/1.4.1.json", "dist")
        completed.append("same_release_source_change")
        current["pages"] = current["pages"][:1]
        (root / "releases/1.4.1.json").write_text(json.dumps(current))
        check_release(root, "releases/1.4.1.json", "dist")
        completed.append("obsolete_page_removal")
        (root / "content/extra.json").write_text(json.dumps({"paragraphs": ["New release content", "Additional compatible input"]}))
        extra = {"version": "2.0.0", "title": "API & Operations", "pages": [{"id": "overview", "title": "Overview & status", "source": "content/extra.json"}]}
        (root / "releases/extra.json").write_text(json.dumps(extra))
        check_release(root, "releases/extra.json", "dist")
        completed.append("additional_manifest")
    return {"reward": 1, "checks": completed}

if __name__ == "__main__":
    try:
        result = grade(Path(sys.argv[1]) if len(sys.argv) > 1 else Path("/app/site"))
    except (AssertionError, OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError) as error:
        result = {"reward": 0, "error": str(error)}
    print(json.dumps(result))
