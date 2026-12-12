import json
import sys
from pathlib import Path


def grade(root):
    expected = json.loads(Path(__file__).with_name("expected.json").read_text())
    got = json.loads((root / "answer.json").read_text())
    assert isinstance(got, dict) and got.keys() == expected.keys(), "三个题号必须完整且唯一"
    wrong = [key for key, grid in expected.items() if json.dumps(got[key]) != json.dumps(grid)]
    assert not wrong, "网格尺寸或颜色错误：" + "、".join(wrong)
    return list(expected)


if __name__ == "__main__":
    try:
        checks = grade(Path(sys.argv[1]))
        result = {"reward": 1, "checks": checks}
    except (AssertionError, OSError, ValueError, KeyError, TypeError) as error:
        result = {"reward": 0, "error": str(error)}
    print(json.dumps(result, ensure_ascii=False))
