#!/usr/bin/env python3
"""Sonda do dat CIS JŘ (jednorázově, vlna 2): jaké parametry vlaků XML obsahuje.
Použití: python3 nastroje/sonda_cis.py VYSTUPNI_SLOZKA JR.zip [ZMENY_SLOZKA]"""
import sys, os, re, json, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import vlaky
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
nsp = collections.Counter(); nspv = collections.defaultdict(collections.Counter)
tags = collections.Counter(); svc = collections.Counter(); psn = collections.Counter(); names = collections.Counter()
chce = {"6836", "940", "941", "5300", "5301", "5302", "945", "3361", "5163", "5162"}
vzorky = 0; n = 0
def walk(src, label):
    global vzorky, n
    for name, data in vlaky.iter_xml(src):
        n += 1
        t = data.decode("utf-8", "ignore")
        for m in re.finditer(r"<NetworkSpecificParameter>\s*<Name>([^<]*)</Name>\s*<Value>([^<]*)</Value>", t):
            nsp[m.group(1)] += 1
            if len(nspv[m.group(1)]) < 40: nspv[m.group(1)][m.group(2)[:120]] += 1
        for m in re.finditer(r"<(CZ[A-Za-z]+)[ >]", t): tags[m.group(1)] += 1
        for m in re.finditer(r"<CZService>(.*?)</CZService>", t, re.S): svc[re.sub(r"\s+", " ", m.group(1))[:160]] += 1
        for m in re.finditer(r"<CZPassengerServiceNumber>([^<]*)<", t): psn[m.group(1)] += 1
        for m in re.finditer(r"<CZTrainName>([^<]*)<", t): names[m.group(1)] += 1
        num = re.search(r"<OperationalTrainNumber>(\d+)<", t)
        if num and num.group(1) in chce and vzorky < 30:
            vzorky += 1; open(os.path.join(out, f"{label}-{num.group(1)}-{vzorky}.xml"), "w", encoding="utf-8").write(t)
        if label == "zmena" and vzorky < 36 and n % 500 == 0:
            vzorky += 1; open(os.path.join(out, f"zmena-vzorek-{vzorky}.xml"), "w", encoding="utf-8").write(t)
        if n > 400000: break
walk(sys.argv[2], "rocni")
if len(sys.argv) > 3: walk(sys.argv[3], "zmena")
json.dump({"souboru": n, "NetworkSpecificParameter": nsp, "hodnoty": {k: dict(v) for k, v in nspv.items()}, "CZ_tagy": tags,
           "CZService": dict(svc.most_common(80)), "CZPassengerServiceNumber": dict(psn.most_common(80)), "CZTrainName": dict(names.most_common(30))},
          open(os.path.join(out, "souhrn.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(n, "souborů")
