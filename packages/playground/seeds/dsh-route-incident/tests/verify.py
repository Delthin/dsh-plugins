import json
import sys
from pathlib import Path


def grade(root):
    answer = json.loads((root / "answer.json").read_text())
    originals = {
        "profile.json": "{\n  \"active\": \"north/sparrow\",\n  \"onFailure\": \"stop\",\n  \"lastEdit\": \"08:29\",\n  \"revision\": 13\n}\n",
        "requests.csv": "id,time,revision,route,model,api,status,reason\nR1,10:02,13,north,sparrow,chat,200,ok\nR2,10:12,4,south,sparrow,chat,401,invalid_token\nR3,10:17,13,north,sparrow,responses,200,ok\nR4,10:18,13,north,sparrow,chat,400,model_not_found\nR5,10:19,13,north,sparrow,responses,400,model_not_found\nR6,10:20,13,north,heron,chat,200,ok\nR7,10:21,4,south,sparrow,chat,429,quota_exhausted\nR8,10:22,13,north,sparrow-preview,chat,200,ok\n",
        "catalog.jsonl": "{\"id\":\"M1\",\"time\":\"10:10\",\"route\":\"north\",\"models\":[\"sparrow\",\"heron\"]}\n{\"id\":\"M2\",\"time\":\"10:19\",\"route\":\"north\",\"models\":[\"heron\",\"sparrow-preview\"]}\n{\"id\":\"M3\",\"time\":\"10:21\",\"route\":\"south\",\"models\":[\"sparrow\"]}\n",
        "handoff.md": "值班猜测：昨晚的密钥变更造成所有请求失败，请立刻改用备用通道。此条尚未核验。\n",
    }
    assert {str(p.relative_to(root)) for p in root.rglob("*") if p.is_file()} == set(originals) | {"answer.json"}, "交付文件缺失或超出范围"
    for name, text in originals.items():
        assert (root / name).read_bytes() == text.encode(), f"越界改动：{name}"
    expected = {
        "target": "north/sparrow",
        "cause": "model_unavailable",
        "last_ok": "R3",
        "first_failure": "R4",
        "second_api_failure": "R5",
        "catalog_before": "M1",
        "catalog_after": "M2",
        "control": "R6",
        "next": "request_switch",
    }
    assert isinstance(answer, dict) and answer.keys() == expected.keys(), "请核对报告字段"
    for key, value in expected.items():
        assert answer[key] == value, f"请复核 {key} 的判断或证据编号"
    return ["目标路由与故障窗口", "双接口错误与前后目录", "同路由对照", "原始配置与材料保留"]


if __name__ == "__main__":
    try:
        checks = grade(Path(sys.argv[1]))
        result = {"reward": 1, "checks": checks}
    except (AssertionError, OSError, ValueError, KeyError, TypeError) as error:
        result = {"reward": 0, "error": str(error)}
    print(json.dumps(result, ensure_ascii=False))
