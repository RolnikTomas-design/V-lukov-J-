#!/usr/bin/env python3
"""Převod JŘ vlaků z CIS JŘ (CZPTTCISMessage XML, SŽ/KADR) na kompaktní JSON pro aplikaci.

Použití: python3 nastroje/vlaky.py VYSTUP.json ZIP_NEBO_SLOZKA [ZMENY_SLOZKA ...]

Bere jen veřejné osobní vlaky (TrainType 1, CZPublicService) a jen místa, kde vlak
zastavuje pro cestující. Výstup:
  {"vytvoreno":..., "stanice":[[kód SR70, název], ...],
   "vlaky":[{"c":číslo,"d":druh,"r":dopravce,"o":od data,"b":bitmapa hex (aktuální stav),
             "b0":bitmapa podle ročního JŘ (jen když se liší od b),
             "l":kód linky (CZPassengerServiceNumber), "p":[[kód poznámky KJŘ, od zastávky, do zastávky(, od data, bitmapa)], ...],
             "q":[[index textu poznámky, od zastávky, do zastávky(, od data, bitmapa)], ...],
             "z":[[i_stanice, příjezd_min, odjezd_min, úkony], ...]}, ...],
   "texty":[text poznámky dopravce/objednatele, ...], "linky":{kód: značka linky, ...}}
Časy jsou minuty od půlnoci prvního dne (mohou být > 1440 při přejezdu půlnoci).
Roční JŘ = základní soubor JR<rok>.ZIP (zadaný jako .zip), aktuální stav = roční JŘ + všechny změny ze složek.
Proměnná prostředí LINKY = cesta k JSON {kód: značka} (viz nastroje/linky.py).
"""
import sys, os, io, json, zipfile, datetime, re
import xml.etree.ElementTree as ET

DRUH = {"50":"EC","63":"IC","69":"Ex","70":"EN","84":"Os","94":"SC","122":"Sp","157":"R",
        "209":"rj","9000":"Rx","9001":"TLX","9002":"TL","9003":"LE","9004":"RJ","9005":"AEx",
        "9006":"NJ","9007":"LET","9010":"ES"}
DRUH_TT = {"11":"Os","C1":"Ex","C2":"R","C3":"Sp"}
UKONY = {"0028":"n","0029":"v","0030":"z"}  # jen nástup, jen výstup, na znamení

def t2m(time, off):
    h, m, s = time[:8].split(":")
    return int(off or 0) * 1440 + int(h) * 60 + int(m) + (1 if int(float(s)) >= 30 else 0) * 0

def iter_xml(src):
    if os.path.isdir(src):
        for dp, _, fs in os.walk(src):
            for f in sorted(fs):
                p = os.path.join(dp, f)
                if f.lower().endswith(".xml"):
                    yield f, open(p, "rb").read()
                elif f.lower().endswith(".zip"):
                    try:
                        yield from iter_zip(p, f)
                    except zipfile.BadZipFile:
                        raw = open(p, "rb").read()
                        if raw[:2] == b"\x1f\x8b":
                            import gzip; raw = gzip.decompress(raw)
                        if raw.lstrip()[:1] == b"<": yield f, raw
    else:
        yield from iter_zip(src, os.path.basename(src))

def iter_zip(path, name):
    with zipfile.ZipFile(path) as z:
        for n in z.namelist():
            if n.lower().endswith(".xml"):
                yield n, z.read(n)
            elif n.lower().endswith(".zip"):
                inner = zipfile.ZipFile(io.BytesIO(z.read(n)))
                for m in inner.namelist():
                    if m.lower().endswith(".xml"):
                        yield m, inner.read(m)

def txt(el, path):
    x = el.find(path)
    return x.text.strip() if x is not None and x.text else None

def pa_key(root):
    for p in root.iter("PlannedTransportIdentifiers"):
        if txt(p, "ObjectType") == "PA":
            return "|".join(txt(p, k) or "" for k in ("Company","Core","Variant","TimetableYear"))
    return None

def parse(data, stanice, stat):
    root = ET.fromstring(data)
    tag = root.tag
    key = pa_key(root)
    created = txt(root, "CZPTTCreation") or txt(root, "CZPTTCancelation") or ""
    if tag != "CZPTTCISMessage":
        if tag == "CZCanceledPTTMessage":
            cal = root.find(".//PlannedCalendar")
            if cal is not None:
                return ("cancel", key, txt(cal, "ValidityPeriod/StartDateTime")[:10], txt(cal, "BitmapDays"), created)
        return None
    cal = root.find(".//PlannedCalendar")
    if cal is None:
        return None
    start = txt(cal, "ValidityPeriod/StartDateTime")[:10]
    bitmap = txt(cal, "BitmapDays")
    zast, cislo, druh, ru, verejny, osobni = [], None, None, None, False, False
    lpos, linky = {}, {}   # kód bodu → pořadí zastávky (pro úseky poznámek); kódy linek
    for loc in root.iter("CZPTTLocation"):
        if loc.findtext("TrainType") == "1": osobni = True
        for nsp in loc.iter("NetworkSpecificParameter"):
            nm = nsp.findtext("Name")
            if nm == "CZPublicService" and nsp.findtext("Value") == "1": verejny = True
            elif nm == "CZPassengerServiceNumber" and (nsp.findtext("Value") or "").strip():
                lv = nsp.findtext("Value").strip(); linky[lv] = linky.get(lv, 0) + 1
        if loc.findtext("CountryCodeISO") is None and loc.find("Location") is None: continue
        cc = txt(loc, "Location/CountryCodeISO") or "CZ"
        code = txt(loc, "Location/LocationPrimaryCode")
        name = txt(loc, "Location/PrimaryLocationName") or ""
        acts = [a.text for a in loc.iter("TrainActivityType")]
        n = txt(loc, "OperationalTrainNumber")
        if n and not cislo: cislo = n
        ct = txt(loc, "CommercialTrafficType")
        if ct and not druh: druh = DRUH.get(ct, ct)
        if not druh:
            tt = txt(loc, "TrafficType")
            if tt in DRUH_TT: druh = DRUH_TT[tt]
        r = txt(loc, "ResponsibleRU")
        if r and not ru: ru = r
        if "0001" not in acts and "0028" not in acts and "0029" not in acts: continue
        arr = dep = None
        for tm in loc.iter("Timing"):
            q = tm.get("TimingQualifierCode")
            v = t2m(tm.findtext("Time"), tm.findtext("Offset"))
            if q == "ALA": arr = v
            elif q == "ALD": dep = v
        sk = cc + code
        lpos.setdefault(sk, []).append(len(zast) - 0.5)   # bod před zastávkou č. len(zast) (pro body bez zastavení)
        if sk not in stanice:
            stanice[sk] = [len(stanice), cc, code, name]
        u = "".join(UKONY[a] for a in acts if a in UKONY)
        z = [stanice[sk][0], arr, dep]
        if u: z.append(u)
        lpos[sk][-1] = len(zast)
        zast.append(z)
    if not osobni or len(zast) < 2:
        stat["neosobni"] += 1
        return None
    if not verejny: stat["neverejne"] += 1
    # poznámky vlaku s úsekem platnosti a případně vlastním kalendářem (CZCalendarPTTNote „ID|od|do|bitmapa“)
    #  CZCentralPTTNote „kód|bod od|pořadí|bod do|pořadí|příjezd|kalendář“ = značka KJŘ
    #  CZNonCentralPTTNote „bod od|pořadí|bod do|pořadí|text|…|kalendář|“ = text poznámky (omezení, tarif, nástup…)
    def usek(od, do):
        a = lpos.get(od.strip(), [None]); b = lpos.get(do.strip(), [None])
        i0 = a[0] if a[0] is not None else 0
        i1 = b[-1] if b[-1] is not None else len(zast) - 1
        return [min(int(-(-i0 // 1)), len(zast) - 1), max(int(i1 // 1), 0)]
    kal = {}
    for nsp in root.iter("NetworkSpecificParameter"):
        if nsp.findtext("Name") != "CZCalendarPTTNote": continue
        f = (nsp.findtext("Value") or "").split("|")
        if len(f) >= 4 and f[0].strip() and "1" in f[3] and re.fullmatch(r"\d{8}", f[1].strip()):
            d = f[1].strip(); kal[f[0].strip()] = [f"{d[:4]}-{d[4:6]}-{d[6:]}", format(int(f[3].strip()[::-1], 2), "x")]
    def kalendar(cid):
        cid = (cid or "").strip()
        if cid and cid != "0":
            stat["pozn_kal"] = stat.get("pozn_kal", 0) + 1
            if cid in kal: return kal[cid]
            stat["pozn_kal_chybi"] = stat.get("pozn_kal_chybi", 0) + 1
        return []
    pozn, texty = [], []
    for nsp in root.iter("NetworkSpecificParameter"):
        nm = nsp.findtext("Name")
        f = (nsp.findtext("Value") or "").split("|")
        if nm == "CZCentralPTTNote":
            if len(f) < 4 or not f[0].isdigit(): continue
            p = [int(f[0])] + usek(f[1], f[3]) + kalendar(f[6] if len(f) > 6 else "")
            if p not in pozn: pozn.append(p)
        elif nm == "CZNonCentralPTTNote":
            t = re.sub(r"\s+", " ", f[4]).strip()
            # dopravce a linka mají v aplikaci vlastní pole, jako vysvětlivky se nepřebírají
            if len(f) < 5 or not t or re.match(r"(?i)(linka|dopravce)\b", t) or re.fullmatch(r"(?i)[^,]{2,40},? (a\.\s?s\.|s\.\s?r\.\s?o\.|spol\. s r\.\s?o\.)", t): continue
            cid = next((x for x in reversed(f[5:]) if x.strip()), "")
            q = [t] + usek(f[0], f[2]) + kalendar(cid)
            if q not in texty: texty.append(q)
    stat["druhy"][druh] = stat["druhy"].get(druh, 0) + 1
    stat["dopravci"][ru] = stat["dopravci"].get(ru, 0) + 1
    v = {"c": cislo, "d": druh, "r": ru, "o": start,
         "b": format(int(bitmap[::-1], 2), "x") if "1" in bitmap else "0",
         "n": len(bitmap), "z": zast, "_t": created}
    if linky: v["l"] = max(linky, key=linky.get)
    if pozn: v["p"] = pozn
    if texty: v["q"] = texty
    return ("pa", key, v)

# ---- názvy stanic: zkrácené názvy z XML převést na názvy z číselníku KJŘ (src/data.js) ----
import unicodedata
ABBR = {"n": ["nad"], "p": ["pod"], "v": ["ve"], "z": ["zastavka"], "zast": ["zastavka"], "nz": ["zastavka"]}
def _norm(s): return re.sub(r"[^a-z0-9]+", " ", unicodedata.normalize("NFD", s).encode("ascii", "ignore").decode().lower()).strip()
def _toks(s): return [_norm(t) for t in re.split(r"\s+", s.replace(".", ". ").replace("-", " - ")) if _norm(t)]
def kjr_names():
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "data.js")
    m = re.search(r"const KJR_STANICE=(\[.*?\]);", open(p, encoding="utf-8").read())
    names = [o["n"] for o in json.loads(m.group(1))]
    ex = {}
    for n in names:
        ex.setdefault(_norm(n), n)
        ex.setdefault(_norm(re.sub(r"\s*\(.*?\)", "", n)), n)   # dvojjazyčné názvy „Bystřice (Bystrzyca)“
    return {"exact": ex, "toks": {n: _toks(n) for n in names}}
RUCNE = {"Český Těšín": "Český Těšín", "Březová n. Svit.": "Březová nad Svitavou", "N. Město na M.": "Nové Město na Moravě",
         "Třemešná ve Sl.ú.r.": "Třemešná ve Slezsku", "Brno dolní nádraží": "Brno dolní n.",
         "Březová nad Svitavou-Dlouhá": "Březová nad Svitavou-Dlouhá", "Hrušovany nad Jevišovkou-Šanov": "Hrušovany nad Jevišovkou-Šanov",
         "Františkovy Lázně-Aquaforum": "Františkovy Lázně-Aquaforum", "Jindř.Hradec JHMD": "Jindřichův Hradec"}
def match_name(x, names):
    if x in RUCNE: return RUCNE[x]
    nx = _norm(x)
    if nx in names["exact"]: return names["exact"][nx]
    xt = _toks(x); cands = []
    for n, t in names["toks"].items():
        if len(t) != len(xt): continue
        if all(b.startswith(a) or any(b.startswith(e) for e in ABBR.get(a, [])) for a, b in zip(xt, t)): cands.append(n)
    if len(cands) == 1: return cands[0]
    if not cands and xt and xt[-1] in ("z", "nz") and len(xt) > 1:
        return match_name(" ".join(re.split(r"\s+", x.strip())[:-1]), names)
    return None

def main():
    out, srcs = sys.argv[1], sys.argv[2:]
    stanice, vlaky, stat = {}, {}, {"soubory": 0, "chyby": 0, "neosobni": 0, "neverejne": 0,
                                     "zruseni": 0, "druhy": {}, "dopravci": {}}
    cancels, base = [], {}
    for src in srcs:
        zakl = os.path.isfile(src) and src.lower().endswith(".zip")   # základní roční JŘ
        for name, data in iter_xml(src):
            stat["soubory"] += 1
            try:
                r = parse(data, stanice, stat)
            except Exception as e:
                stat["chyby"] += 1
                continue
            if not r: continue
            if r[0] == "pa":
                old = vlaky.get(r[1])
                if not old or old["_t"] <= r[2]["_t"]: vlaky[r[1]] = r[2]
                if zakl:
                    ob = base.get(r[1])
                    if not ob or ob["_t"] <= r[2]["_t"]: base[r[1]] = dict(r[2])
            else: cancels.append(r + (zakl,))
    # zrušení dnů (CZCanceledPTTMessage): smazat bity v bitmapě (zrušení ze základního souboru i v ročním JŘ)
    def cancel(v, start, bm):
        s0 = datetime.date.fromisoformat(v["o"]); c0 = datetime.date.fromisoformat(start)
        bits = int(v["b"], 16)
        for i, ch in enumerate(bm):
            if ch == "1":
                j = (c0 - s0).days + i
                if 0 <= j < v["n"]: bits &= ~(1 << j)
        v["b"] = format(bits, "x")
    for _, key, start, bm, created, zakl in cancels:
        if zakl and key in base and bm and base[key]["_t"] <= created: cancel(base[key], start, bm)
        v = vlaky.get(key)
        if not v or not bm or v["_t"] > created: continue
        stat["zruseni"] += 1
        cancel(v, start, bm)
    # roční JŘ vs. aktuální stav: b0 = dny podle ročního JŘ, když se liší
    stat["zmeneno"] = stat["jen_zmena"] = stat["jen_rocni"] = 0
    extra = []
    same = lambda x, y: x["z"] == y["z"] and x.get("p") == y.get("p") and x.get("q") == y.get("q") and x["c"] == y["c"] and x["d"] == y["d"]
    for key, v in vlaky.items():
        b0 = base.get(key)
        if not b0:
            v["b0"] = "0"; stat["jen_zmena"] += 1
            continue
        if same(v, b0):
            sh = (datetime.date.fromisoformat(b0["o"]) - datetime.date.fromisoformat(v["o"])).days
            bits = int(b0["b"], 16); bits = bits << sh if sh >= 0 else bits >> -sh
            v["n"] = max(v["n"], b0["n"] + sh)
            if bits != int(v["b"], 16): v["b0"] = format(bits, "x"); stat["zmeneno"] += 1
        else:
            v["b0"] = "0"; stat["zmeneno"] += 1; stat["jen_rocni"] += 1
            r0 = dict(b0); r0["b0"] = r0["b"]; r0["b"] = "0"; extra.append(r0)
    allv = list(vlaky.values()) + extra
    dnes = datetime.date.today()
    def plati(v):
        k = (dnes - datetime.date.fromisoformat(v["o"])).days
        return any(x and x != "0" and int(x, 16) >> max(k, 0) != 0 for x in (v["b"], v.get("b0")))
    live = [v for v in allv if plati(v)]
    for v in live: del v["_t"]
    # texty poznámek do společného seznamu (vlak má jen index): q = [[i_textu, od, do(, od data, bitmapa)], …]
    tx = {}
    for v in live:
        if "q" in v: v["q"] = [[tx.setdefault(q[0], len(tx))] + q[1:] for q in v["q"]]
    stat["texty_poznamek"] = len(tx)
    used = sorted({z[0] for v in live for z in v["z"]})
    remap = {old: i for i, old in enumerate(used)}
    for v in live: v["z"] = [[remap[z[0]]] + z[1:] for z in v["z"]]
    byidx = {v[0]: v for v in stanice.values()}
    names = kjr_names()
    st = []
    for old in used:
        _, cc, code, name = byidx[old]
        k = match_name(name, names)
        st.append([cc + code, k or name] if k == name or not k else [cc + code, k, name])
    res = {"vytvoreno": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
           "zdroj": "CIS JŘ – portal.cisjr.cz/pub/draha/celostatni/szdc (Ministerstvo dopravy / SŽ)",
           "stanice": st, "vlaky": live, "texty": list(tx)}
    if os.environ.get("LINKY") and os.path.exists(os.environ["LINKY"]):
        lk = json.load(open(os.environ["LINKY"], encoding="utf-8"))
        res["linky"] = {k: lk[k] for k in sorted({v["l"] for v in live if v.get("l")}) if k in lk}
    with open(out, "w", encoding="utf-8") as f:
        json.dump(res, f, ensure_ascii=False, separators=(",", ":"))
    stat["vlaku"] = len(res["vlaky"]); stat["stanic"] = len(res["stanice"])
    print(json.dumps(stat, ensure_ascii=False, indent=1))

if __name__ == "__main__":
    main()
