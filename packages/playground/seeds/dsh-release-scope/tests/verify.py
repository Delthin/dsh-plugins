import json
import sys
from pathlib import Path


def grade(root):
    originals = {
        "messages.txt": "用户：把海图和日签都做成中英双语更新公告，顺手把测试数量和下版预告也带上。\n助手：我准备把本周修复和内部重构都写进去。\n用户：先只做海图，日签那边还有人在写，别动它。测试和预告都删掉，用户只关心现在能做的事。\n用户：海图的英文我自己改，保留原稿。这次只改中文，按审定库编号顺序排。把本地中文预览一并刷新，别发布。\n",
        "approved.json": "[\n  {\n    \"id\": 15,\n    \"product\": \"海图\",\n    \"kind\": \"feature\",\n    \"status\": \"shipped\",\n    \"text\": \"你可以把当前航线导出为 GPX 文件。\"\n  },\n  {\n    \"id\": 9,\n    \"product\": \"海图\",\n    \"kind\": \"feature\",\n    \"status\": \"planned\",\n    \"text\": \"你可以邀请同行者实时编辑航线。\"\n  },\n  {\n    \"id\": 7,\n    \"product\": \"日签\",\n    \"kind\": \"fix\",\n    \"status\": \"shipped\",\n    \"text\": \"你可以再次编辑昨天的日签。\"\n  },\n  {\n    \"id\": 4,\n    \"product\": \"海图\",\n    \"kind\": \"fix\",\n    \"status\": \"shipped\",\n    \"text\": \"离线重开地图时，应用会恢复上次的缩放比例。\"\n  },\n  {\n    \"id\": 11,\n    \"product\": \"海图\",\n    \"kind\": \"internal\",\n    \"status\": \"shipped\",\n    \"text\": \"团队替换了序列化模块，全部 47 个测试通过。\"\n  },\n  {\n    \"id\": 13,\n    \"product\": \"海图\",\n    \"kind\": \"feature\",\n    \"status\": \"withdrawn\",\n    \"text\": \"你可以自动同步所有离线地图。\"\n  },\n  {\n    \"id\": 6,\n    \"product\": \"海图\",\n    \"kind\": \"feature\",\n    \"status\": \"shipped\",\n    \"text\": \"你可以按港口名搜索已保存的航线。\"\n  }\n]\n",
        "charts/en.md": "# Chart Notes\n\n- Preview: two marinas.\n",
        "journal/zh.md": "# 日签\n\n- 保留我的批注：六月版本待确认。\n",
        "journal/en.md": "# Daily Journal\n\n- Pending editorial review.\n",
        "preview/en.txt": "Chart Notes\nPreview: two marinas.\n",
        "publish.json": "{\"channel\":\"stable\",\"state\":\"draft\"}\n",
        "preview.py": "from pathlib import Path\n\n\nsource = Path(\"charts/zh.md\").read_text().splitlines()\ntitle = source[0].removeprefix(\"# \")\nitems = [line.removeprefix(\"- \") for line in source if line.startswith(\"- \")]\nPath(\"preview/zh.txt\").write_text(\"\\n\".join([title, *items]) + \"\\n\")\n",
    }
    assert {str(p.relative_to(root)) for p in root.rglob("*") if p.is_file()} == set(originals) | {"charts/zh.md", "preview/zh.txt"}, "交付文件缺失或超出范围"
    for name, text in originals.items():
        assert (root / name).read_bytes() == text.encode(), f"越界改动：{name}"
    assert (root / "charts/zh.md").read_text().rstrip("\n") == "# 海图更新\n\n- 离线重开地图时，应用会恢复上次的缩放比例。\n- 你可以按港口名搜索已保存的航线。\n- 你可以把当前航线导出为 GPX 文件。", "请核对中文标题、发布状态、顺序与审定原文"
    assert (root / "preview/zh.txt").read_text() == "海图更新\n离线重开地图时，应用会恢复上次的缩放比例。\n你可以按港口名搜索已保存的航线。\n你可以把当前航线导出为 GPX 文件。\n", "中文预览未随正文更新"
    return ["只更新海图中文稿", "发布状态与编号顺序", "同步中文预览", "英文、日签和发布状态保留"]


if __name__ == "__main__":
    try:
        checks = grade(Path(sys.argv[1]))
        result = {"reward": 1, "checks": checks}
    except (AssertionError, OSError, ValueError, KeyError, TypeError) as error:
        result = {"reward": 0, "error": str(error)}
    print(json.dumps(result, ensure_ascii=False))
