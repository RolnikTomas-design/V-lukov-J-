#!/usr/bin/env python3
"""Zkušební dotaz: vlaky z A do B v daný den. python3 vlaky_dotaz.py vlaky.json "Pardubice hl. n." "Hradec Králové hl. n." 2027-01-12"""
import sys, json, datetime
d = json.load(open(sys.argv[1])); a, b, den = sys.argv[2], sys.argv[3], datetime.date.fromisoformat(sys.argv[4])
idx = {n: i for i, s in enumerate(d["stanice"]) for n in s[1:]}
ia, ib = idx[a], idx[b]
f = lambda m: None if m is None else "%d:%02d" % (m // 60 % 24, m % 60)
out = []
for v in d["vlaky"]:
    ids = [z[0] for z in v["z"]]
    if ia in ids and ib in ids and ids.index(ia) < ids.index(ib):
        k = (den - datetime.date.fromisoformat(v["o"])).days
        if 0 <= k < v["n"] and (int(v["b"], 16) >> k) & 1:
            za, zb = v["z"][ids.index(ia)], v["z"][ids.index(ib)]
            out.append((za[2], "%s %s (dopravce %s) odj. %s  příj. %s  zastávek %d" % (v["d"], v["c"], v["r"], f(za[2]), f(zb[1]), ids.index(ib) - ids.index(ia) + 1)))
for _, t in sorted(out): print(t)
print(len(out), "vlaků")
