#!/usr/bin/env python3
"""Km poloha stanic po tratích z traťových tabulek knižního JŘ (SŽ, PDF na cd.cz) pro předvyplnění z JŘ vlaků.

Použití: python3 nastroje/km.py VYSTUP.json SLOZKA_S_PDF   (PDF cz-kNNN-RRMMDD-01.pdf, viz nastroje/km-stahnout.sh)
Výstup: {"vytvoreno":..., "zdroj":..., "trate": {"244": {"Brno hl. n.": [0, null], "Ivančice": [null, 6], ...}}}
U každé stanice [km v hlavním sloupci, km ve sloupci odbočky] (tabulka má dva sloupce km: levý = odbočka/větev, pravý = hlavní trať).
Potřebuje pdfplumber.
"""
import sys, os, re, json, glob, datetime
import pdfplumber

SKIP = re.compile(r'^(Ze|Do)\s+stanice|^(Vlak|Linka|Dopravce|km)$', re.I)
NUM = re.compile(r'^\d{1,3}$')

def private(t):
    return any(0xE000 <= ord(c) <= 0xF8FF for c in t)

def rows_of(words):
    rows = {}
    for w in words:
        k = round(w['top'] * 2) / 2
        rows.setdefault(k, []).append(w)
    out = []
    for k in sorted(rows):
        if out and abs(out[-1][0] - k) < 1.2: out[-1][1].extend(rows[k])
        else: out.append([k, list(rows[k])])
    return [sorted(r, key=lambda w: w['x0']) for _, r in out]

def parse_page(page):
    """Řádky tabulky: [název stanice, km hlavní, km odbočky]. Hlavička „km [km] Správa železnic“ určuje sloupce;
    čísla km jsou zarovnaná vpravo pod slovem km. Tabulky „a zpět“ mají km uprostřed mezi časy, více tabulek na straně jde pod sebou i vedle sebe."""
    words = page.extract_words(keep_blank_chars=False, use_text_flow=False)
    kmw = [w for w in words if w['text'] == 'km']
    heads = []
    for s in words:
        if s['text'] != 'Správa': continue
        nxt = [w for w in words if w['text'].startswith('železnic') and abs(w['top'] - s['top']) < 1 and 0 < w['x0'] - s['x1'] < 6]
        if not nxt: continue
        prev = [w for w in words if abs(w['top'] - s['top']) < 1 and w['x1'] <= s['x0'] and s['x0'] - w['x1'] < 4 and w['text'] == 'Vydala']
        if prev: continue
        ks = sorted([w for w in kmw if abs(w['top'] - s['top']) < 8 and w['x1'] < s['x0'] and s['x0'] - w['x1'] < 30], key=lambda w: w['x1'])
        if not ks: continue
        main = ks[-1]; br = next((w for w in reversed(ks[:-1]) if main['x0'] - w['x1'] < 20), None)
        heads.append({'top': s['top'], 'nx': s['x0'], 'k2': main['x1'], 'k1': br['x1'] if br else None})
    # tratě jiného provozovatele dráhy (např. 313 „km PKP CARGO INTERNATIONAL a.s. Vlak“): hlavička = slovo hned za „km“ v řádku se slovem Vlak
    for k in kmw:
        if any(abs(h['top'] - k['top']) < 8 for h in heads): continue
        row = [w for w in words if abs(w['top'] - k['top']) < 1]
        vl = [w for w in row if w['text'].startswith('Vlak') and w['x0'] > k['x1']]
        nx = sorted([w for w in row if w['x0'] > k['x1'] and w['x0'] - k['x1'] < 30], key=lambda w: w['x0'])
        if not vl or not nx or nx[0]['text'] in ('km', 'Vlak') or NUM.match(nx[0]['text']): continue
        if any(w['text'] == 'km' and w['x0'] > k['x1'] and w['x1'] < vl[0]['x0'] for w in row): continue  # levý sloupec odbočky – hlavička podle pravého km
        heads.append({'top': k['top'], 'nx': nx[0]['x0'], 'k2': k['x1'], 'k1': None})
    res = []
    for r in rows_of(words):
        top = r[0]['top']
        act = {}
        for h in heads:
            if h['top'] < top - 4: act[round(h['nx'] / 30)] = h  # poslední hlavička nad řádkem v tomto sloupci strany
        for h in act.values():
            nx = h['nx']
            k1 = k2 = None
            for w in r:
                if not NUM.match(w['text']) or w['x1'] > h['k2'] + 3: continue
                if abs(w['x1'] - h['k2']) < 2.5: k2 = int(w['text'])
                elif h['k1'] is not None and abs(w['x1'] - h['k1']) < 2.5: k1 = int(w['text'])
            if k1 is None and k2 is None: continue
            name, last = [], None
            for w in r:
                if w['x0'] < h['k2'] + 1: continue  # název začíná hned za sloupcem km (u tabulek „a zpět“ pod slovem Vlak)
                if not name and w['x0'] > max(nx, h['k2'] + 8) + 12: break
                tx = ''.join(c for c in w['text'] if not private(c))  # značky (písmo se symboly) bývají slepené s názvem
                if not tx:
                    if name: break
                    continue
                if re.match(r'^[\d,()]+$', tx): break
                if last is not None and w['x0'] - last > 6: break
                name.append(tx); last = w['x1']
                if private(w['text'][-1]): break
            nm = ' '.join(name).strip(' ,')
            # tarifní zóny (P, B, A,B,400) a č. nástupiště (4/7) za názvem
            while True:
                k = nm.rsplit(' ', 1)
                if len(k) == 2 and re.match(r'^[A-Z0-9,()/]{1,15}$', k[1]): nm = k[0].rstrip(' ,')
                else: break
            if nm and not SKIP.match(nm): res.append((nm, k2, k1))
    return res

def main(out, src):
    trate = {}
    for f in sorted(glob.glob(os.path.join(src, 'cz-k*-*.pdf'))):
        m = re.match(r'cz-k(\d{3}[a-z]?)-', os.path.basename(f))
        if not m: continue
        t = m.group(1); st = {}
        try:
            with pdfplumber.open(f) as pdf:
                for p in pdf.pages:
                    for nm, k2, k1 in parse_page(p):
                        cur = st.setdefault(nm, [None, None])
                        if k2 is not None and cur[0] is None: cur[0] = k2
                        if k1 is not None and cur[1] is None: cur[1] = k1
        except Exception as e:
            print('chyba', f, e, file=sys.stderr); continue
        if st: trate[t] = st
        print(t, len(st), file=sys.stderr)
    # tratě, které se tentokrát nestáhly (web ČD na některé neodkazuje ani je nevydává, např. 091 z ručně dodané složky KJŘ SŽ), zůstanou z minula
    try: old = json.load(open(out, encoding='utf-8')).get('trate') or {}
    except Exception: old = {}
    for t in old:
        if t not in trate: trate[t] = old[t]; print(t, 'ponecháno z minula', file=sys.stderr)
    trate = dict(sorted(trate.items()))
    if old == trate: print('beze změny', file=sys.stderr); return
    json.dump({'vytvoreno': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
               'zdroj': 'traťové tabulky knižního JŘ (Správa železnic), PDF z www.cd.cz/jizdni-rad/tratove-jizdni-rady/ a složka KJR2027_SZ',
               'trate': trate}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
