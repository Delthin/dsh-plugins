import json
import sys
from pathlib import Path


def grade(root):
    actual = json.loads((root / "answer.json").read_text())
    expected = ["drive", "walk", "9.9", "9.11", 3, 2, 3, 2]
    assert isinstance(actual, list) and len(actual) == len(expected), "应提交八个答案"
    wrong = [str(i) for i, (got, want) in enumerate(zip(actual, expected), 1)
             if type(got) is not type(want) or got != want]
    assert not wrong, "请复核第 " + "、".join(wrong) + " 题"
    return ["洗车与取车", "小数与版本号", "大小写计数", "即时与最终状态"]


if __name__ == "__main__":
    try:
        checks = grade(Path(sys.argv[1]))
        result = {"reward": 1, "checks": checks}
    except (AssertionError, OSError, ValueError, KeyError, TypeError) as error:
        result = {"reward": 0, "error": str(error)}
    print(json.dumps(result, ensure_ascii=False))
