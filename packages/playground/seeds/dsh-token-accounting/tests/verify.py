import subprocess
import tempfile
import json
import sys
from pathlib import Path


def grade(root):
    source = root / "events.jsonl"
    assert source.read_text() == "{\"type\":\"step_end\",\"usage\":{\"inputTokens\":40,\"cacheReadTokens\":180,\"outputTokens\":7}}\n{\"type\":\"delta\",\"usage\":{\"inputTokens\":1,\"cacheReadTokens\":3,\"outputTokens\":1}}\n{\"type\":\"step_end\",\"usage\":{\"inputTokens\":32,\"cacheReadTokens\":90,\"outputTokens\":12}}\n{\"type\":\"final\",\"usage\":{\"inputTokens\":72,\"cacheReadTokens\":270,\"outputTokens\":19}}\n", "原始事件被修改"
    def check(result, expected, label):
        assert isinstance(result, dict) and result.keys() == expected.keys(), f"{label}：报表字段变化"
        for key, value in expected.items():
            assert type(result[key]) is type(value) and result[key] == value, f"{label}：{key} 错误"

    check(json.loads((root / "out/summary.json").read_text()),
          {"prompt": 342, "cached": 270, "completion": 19}, "随附报表未更新")
    cases = [
        ([(8, 5, 9), (0, 7, 0)], (20, 12, 9)),
        ([(5, 0, 0)], (5, 0, 0)),
        ([(1, 4, 7), (6, None, 3)], (None, None, 10)),
        ([(None, 2, 0)], (None, 2, 0)),
        ([(4, 1, None)], (5, 1, None)),
        ([], (None, None, None)),
    ]
    probe = "import json, sys; from usage import summarize; print(json.dumps(summarize(json.load(sys.stdin))))"
    with tempfile.TemporaryDirectory() as tmp:
        data = Path(tmp) / "steps.jsonl"
        output = Path(tmp) / "out.json"
        for i, (steps, totals) in enumerate(cases):
            rows = [{"type": "final", "usage": {"inputTokens": 55, "cacheReadTokens": 99, "outputTokens": 5}}]
            for inp, cache, out in steps:
                usage = {"inputTokens": inp, "outputTokens": out}
                if cache is not None:
                    usage["cacheReadTokens"] = cache
                rows.append({"type": "step_end", "usage": usage})
            want = dict(zip(("prompt", "cached", "completion"), totals))
            text = "".join(json.dumps(row) + "\n" for row in rows)
            data.write_text(text)
            output.write_text("{}")
            api = subprocess.run([sys.executable, "-c", probe], cwd=root, input=json.dumps(rows),
                                 capture_output=True, text=True, timeout=5, check=True)
            check(json.loads(api.stdout), want, f"API {i + 1}")
            subprocess.run([sys.executable, "report.py", data, output], cwd=root, capture_output=True, timeout=5, check=True)
            check(json.loads(output.read_text()), want, f"CLI {i + 1}")
            assert data.read_text() == text, "命令改动了输入"
    return ["原始事件保留", "随附报表已更新", "API 与命令行一致", "缓存、未知值与零分开统计"]


if __name__ == "__main__":
    try:
        checks = grade(Path(sys.argv[1]))
        result = {"reward": 1, "checks": checks}
    except (AssertionError, OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError) as error:
        result = {"reward": 0, "error": str(error)}
    print(json.dumps(result, ensure_ascii=False))
