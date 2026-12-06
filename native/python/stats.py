import json
import sys

try:
    raw = sys.stdin.buffer.read(8193)
    if len(raw) > 8192:
        raise ValueError()
    a = json.loads(raw)
    if not isinstance(a, list) or not 1 <= len(a) <= 200 or any(type(x) is not int or abs(x) > 1000000000 for x in a):
        raise ValueError()
    a.sort()
    n = len(a)
    print(n, sum(a), a[0], a[-1], a[(n-1)//2] + a[n//2])
except (ValueError, TypeError, OverflowError):
    sys.exit(2)
