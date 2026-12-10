import html

def render_page(root, manifest, page, content):
    cache = root / ".cache"
    cache.mkdir(exist_ok=True)
    entry = cache / (page["id"] + ".html")
    if entry.exists():
        return entry.read_text()
    nav = ''.join('<a href="' + html.escape(x['id'], quote=True) + '.html">' + html.escape(x['title']) + '</a>' for x in manifest['pages'])
    text = '<html><head><link rel="stylesheet" href="assets/theme.css"></head><body>'
    text += '<h1>' + html.escape(page['title']) + '</h1><p id="version">' + html.escape(manifest['version']) + '</p><nav>' + nav + '</nav>'
    text += "<main>" + "".join("<p>" + html.escape(x) + "</p>" for x in content["paragraphs"]) + "</main></body></html>"
    entry.write_text(text)
    return text
