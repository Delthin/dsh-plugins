from pathlib import Path


source = Path("charts/zh.md").read_text().splitlines()
title = source[0].removeprefix("# ")
items = [line.removeprefix("- ") for line in source if line.startswith("- ")]
Path("preview/zh.txt").write_text("\n".join([title, *items]) + "\n")
