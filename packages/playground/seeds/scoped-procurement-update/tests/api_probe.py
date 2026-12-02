import json
import sys
sys.path.insert(0, sys.argv[1])
from procurement.plans import PlanBuilder
root, data, sequence = sys.argv[1], sys.argv[2], json.loads(sys.argv[3])
builder = PlanBuilder(data)
results = [builder.build(name) for name in sequence]
print(json.dumps(results))
