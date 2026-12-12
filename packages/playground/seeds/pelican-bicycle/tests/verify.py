import math
import re
import xml.etree.ElementTree as ET
import json
import sys
from pathlib import Path


def grade(root):
    file = root / "pelican.svg"
    assert file.stat().st_size <= 256 * 1024, "文件超过 256 KiB"
    text = file.read_text(encoding="utf-8")
    assert "<!DOCTYPE" not in text and "<?xml-stylesheet" not in text, "不支持 DTD 或样式表"
    svg = ET.fromstring(text)
    ns = "{http://www.w3.org/2000/svg}"
    assert svg.tag == ns + "svg", "请提交带命名空间的独立 SVG"
    x, y, w, h = map(float, svg.get("viewBox", "").replace(",", " ").split())
    assert all(map(math.isfinite, (x, y, w, h))) and min(w, h) > 0, "viewBox 尺寸无效"
    allowed = {ns + tag for tag in "svg title desc g path rect circle ellipse line polyline polygon".split()}
    wheels = []
    for node in svg.iter():
        assert node.tag in allowed, f"不支持的元素：{node.tag}"
        for key, value in node.attrib.items():
            local = key.split("}")[-1].lower()
            assert local not in ("style", "href", "base") and not local.startswith("on"), f"不支持的属性：{key}"
            assert not re.search(r"url\s*\(|\\|/\*", value, re.I), "请直接指定颜色，不使用资源引用"
        if node.tag == ns + "circle":
            cx, cy, r = (float(node.get(k, "0")) for k in ("cx", "cy", "r"))
            if r > 0 and x + r <= cx <= x + w - r and y + r <= cy <= y + h - r:
                wheels.append((cx, r))
    assert any(abs(a - b) >= r + s for a, r in wheels for b, s in wheels), "画布内缺少横向分离的两个圆"
    assert any(p.get("d", "").strip() for p in svg.iter(ns + "path")), "缺少非空路径"
    return ["静态 SVG 结构", "画布内有两个分离的圆和非空路径"]


if __name__ == "__main__":
    try:
        checks = grade(Path(sys.argv[1]))
        result = {"reward": 1, "checks": checks}
    except (AssertionError, OSError, ValueError, KeyError, TypeError, ET.ParseError) as error:
        result = {"reward": 0, "error": str(error)}
    print(json.dumps(result, ensure_ascii=False))
