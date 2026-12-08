#!/usr/bin/env python3
"""Značky linek vlaků (R10, V41, S1 …) z číselníku SŽ „Popis datové komunikace IS KADR – Doplněk číselníky“
(kapitola Linky: Kód, Zkratka, Značka, Název). Vstup = text z pdftotext -layout, výstup JSON {kód: značka}.
Použití: python3 nastroje/linky.py CISELNIKY.txt VYSTUP.json"""
import sys, re, json
txt = open(sys.argv[1], encoding="utf-8", errors="ignore").read().splitlines()
out, on = {}, False
ZN = re.compile(r"^[A-Za-z]{1,3}\d{1,3}[A-Za-z]?$")
for l in txt:
    if re.match(r"^\s*2\.17\.?\s+Linky\s*$", l): on = True; continue
    if on and re.match(r"^\s*2\.18\.?\s+\S+\s*$", l): break
    if not on: continue
    m = re.match(r"^\s*(\d{1,5})\s+(\S+)\s+(\S+)(?:\s+(.*))?$", l)
    if not m: continue
    kod, a, b = m.group(1), m.group(2), m.group(3)
    zn = b if ZN.match(b) else (a.rsplit("-", 1)[-1] if ZN.match(a.rsplit("-", 1)[-1]) else None)
    if zn: out[kod] = zn
json.dump(out, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=0)
print(len(out), "linek")
