#!/usr/bin/env python3
"""Pomocný přehled: pro každý kód dopravce (ResponsibleRU) druhy, ukázková čísla vlaků a nejčastější stanice."""
import sys, json, collections
d = json.load(open(sys.argv[1])); st = d["stanice"]
by = collections.defaultdict(list)
for v in d["vlaky"]: by[v["r"]].append(v)
for r, vs in sorted(by.items(), key=lambda x: -len(x[1])):
    dr = collections.Counter(v["d"] for v in vs)
    sc = collections.Counter(st[z[0]][2] for v in vs for z in v["z"])
    print(r, len(vs), dict(dr), "vlaky:", ",".join(sorted({v["c"] for v in vs}, key=lambda x: int(x) if x and x.isdigit() else 0)[:12]), "| stanice:", ", ".join(n for n, _ in sc.most_common(8)))
