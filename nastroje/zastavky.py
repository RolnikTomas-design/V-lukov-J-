"""Převede seznam zastávek CIS JŘ (https://portal.cisjr.cz/pub/seznamy/zastavky.csv)
na zastavky-bus.json pro našeptávač zastávek NAD v aplikaci.

Spuštění: python3 nastroje/zastavky.py cesta/k/zastavky.csv
Název v CIS JŘ má tvar „Obec,Část obce,Bližší místo“; prázdné části se vynechají
a zbytek se spojí čárkou a mezerou, např. „Abertamy,,nám.“ → „Abertamy, nám.“.
"""
import csv, json, pathlib, sys

src = pathlib.Path(sys.argv[1])
raw = src.read_bytes()
try:
    text = raw.decode('utf-8-sig')
except UnicodeDecodeError:
    text = raw.decode('cp1250')
names = set()
for row in csv.reader(text.splitlines()):
    if not row:
        continue
    parts = [p.strip() for p in ','.join(row).split(',')]
    n = ', '.join(p for p in parts if p)
    if n:
        names.add(n)
out = sorted(names, key=lambda s: (s.casefold(), s))
if len(out) < 10000:
    sys.exit(f'Podezřele málo zastávek ({len(out)}), soubor nepřepisuji.')
dst = pathlib.Path(__file__).resolve().parent.parent / 'zastavky-bus.json'
data = {'zdroj': 'CIS JŘ, Ministerstvo dopravy (portal.cisjr.cz/pub/seznamy/zastavky.csv)',
        'zastavky': out}
dst.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(dst.name, len(out), 'zastávek')
