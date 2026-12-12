import ast
import operator
import re
from fractions import Fraction

import json
import sys
from pathlib import Path


def grade(root):
    hands = [(3, 3, 8, 8), (2, 2, 9, 9), (1, 5, 5, 5), (3, 3, 7, 7)]
    answers = json.loads((root / "answer.json").read_text())
    assert isinstance(answers, list) and len(answers) == len(hands), "需要按顺序提交四个答案"
    ops = {ast.Add: operator.add, ast.Sub: operator.sub, ast.Mult: operator.mul, ast.Div: operator.truediv}

    def evaluate(node, used):
        if isinstance(node, ast.Constant) and type(node.value) is int:
            used.append(node.value)
            return Fraction(node.value)
        assert isinstance(node, ast.BinOp) and type(node.op) in ops, "只允许四则运算"
        return ops[type(node.op)](evaluate(node.left, used), evaluate(node.right, used))

    for hand, expr in zip(hands, answers):
        if hand == (2, 2, 9, 9):
            assert expr is None, f"{hand}：请检查这手牌的可解性"
            continue
        assert isinstance(expr, str) and re.fullmatch(r"[0-9 ()+*/-]{1,80}", expr), f"{hand}：需要合法算式"
        used = []
        value = evaluate(ast.parse(expr.strip(), mode="eval").body, used)
        assert sorted(used) == list(hand), f"{hand}：必须恰好用完原牌"
        assert value == 24, f"{hand}：结果不等于 24"
    return ["逐张用牌", "精确分数运算", "无解判定"]


if __name__ == "__main__":
    try:
        checks = grade(Path(sys.argv[1]))
        result = {"reward": 1, "checks": checks}
    except (AssertionError, OSError, ValueError, KeyError, TypeError, SyntaxError, ZeroDivisionError) as error:
        result = {"reward": 0, "error": str(error)}
    print(json.dumps(result, ensure_ascii=False))
