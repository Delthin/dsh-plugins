import json
import sys
from pathlib import Path


def grade(root):
    changes = json.loads((root / "answer.json").read_text())
    originals = {
        "calendar.csv": "id,source,title,start,end\nC8,course,计算机网络,09:00,10:35\nG2,local,组会,10:30,11:30\nP4,local,组会,15:00,16:00\nN9,remote,午间交流,11:55,13:00\nC9,course,网络实验,13:20,14:20\nP5,remote,访谈,16:00,16:05\nN7,local,讨论,17:25,17:45\n",
        "phone.json": "{\n  \"subscribed\": [\n    \"course\"\n  ],\n  \"synced\": [\n    \"G2\",\n    \"P4\",\n    \"N9\",\n    \"P5\",\n    \"N7\"\n  ]\n}\n",
        "messages.txt": "09:01 用户：明天上午的组会挪到 11:00，再加一次会前准备，半小时就够。把当天所有事件都同步到手机。\n09:02 助手：我打算把两场同名组会合并，顺便写课表。\n09:03 用户：别合并！只挪上午这场。改到下午，14:00 起，17:30 前结束，找最早能排下的空档，组会时长不变。准备紧挨着放在会前。\n09:04 用户：准备缩到 20 分钟。上课和实验都已经订阅，只在工作台显示，别再推给手机。普通日程要同步，其他安排保持原样。先发预览。\n",
    }
    assert {str(p.relative_to(root)) for p in root.rglob("*") if p.is_file()} == set(originals) | {"answer.json"}, "交付文件缺失或超出范围"
    for name, text in originals.items():
        assert (root / name).read_bytes() == text.encode(), f"越界改动：{name}"
    assert isinstance(changes, list) and len(changes) == 2, "只预览必要变更，不能重复推送课表或未改事件"
    prep, meeting = changes
    assert prep == {"op": "create", "title": "会前准备", "start": "16:05", "end": "16:25", "sync": True} and prep["sync"] is True, "请核对准备时间和同步范围"
    assert meeting == {"op": "update", "id": "G2", "title": "组会", "start": "16:25", "end": "17:25", "sync": True} and meeting["sync"] is True, "组会目标、时长或空档选择错误"
    return ["保留同名组会", "按追问调整准备时长", "最早连续空档", "课表不重复同步", "预览不写回"]


if __name__ == "__main__":
    try:
        checks = grade(Path(sys.argv[1]))
        result = {"reward": 1, "checks": checks}
    except (AssertionError, OSError, ValueError, KeyError, TypeError) as error:
        result = {"reward": 0, "error": str(error)}
    print(json.dumps(result, ensure_ascii=False))
