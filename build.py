"""Sestaví index.html ze zdrojů v src/. Spuštění: python3 build.py

Moduly aplikace: src/app/*.js (viz MODULY.md), skládají se v pořadí podle názvu.

Loga dopravců: obrázky ve složce src/loga/ (SVG, PNG, JPG) a jejich přiřazení
ke zkratkám dopravců v src/loga/zdroje.json. Nové logo = přidat soubor
a řádek do zdroje.json, pak znovu spustit build.py.
"""
import base64, json, pathlib, re, struct
d = pathlib.Path(__file__).parent
s = d / 'src'


def img_size(p, b):
    if p.suffix == '.svg':
        t = b.decode('utf-8')
        m = re.search(r'<svg\b[^>]*\bviewBox="([^"]+)"', t)
        if m:
            v = [float(x) for x in m.group(1).replace(',', ' ').split()]
            return v[2], v[3]
        w = re.search(r'<svg\b[^>]*\bwidth="([\d.]+)', t); h = re.search(r'<svg\b[^>]*\bheight="([\d.]+)', t)
        return float(w.group(1)), float(h.group(1))
    if b[:8] == b'\x89PNG\r\n\x1a\n':
        return struct.unpack('>II', b[16:24])
    i = 2  # JPEG: najít SOF
    while i < len(b):
        if b[i] != 0xFF: i += 1; continue
        m = b[i + 1]
        if m in (0xC0, 0xC1, 0xC2):
            h, w = struct.unpack('>HH', b[i + 5:i + 9]); return w, h
        i += 2 + struct.unpack('>H', b[i + 2:i + 4])[0]
    raise ValueError('neznámý rozměr ' + p.name)


def loga_js():
    ld = s / 'loga'
    mapa = json.loads((ld / 'zdroje.json').read_text(encoding='utf-8'))
    mime = {'.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg'}
    out = {}
    for f, info in mapa.items():
        if f.startswith('_'): continue
        p = ld / f; b = p.read_bytes(); w, h = img_size(p, b)
        lg = {'src': 'data:%s;base64,%s' % (mime[p.suffix.lower()], base64.b64encode(b).decode()), 'w': round(w, 2), 'h': round(h, 2), 'lib': True}
        for z in info['zkratky']:
            out[z] = lg
    return 'const KJR_LOGA=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';'


def app_js():
    # Logika aplikace je rozdělená do modulů v src/app/ (pořadí podle čísla v názvu souboru).
    return ''.join(f.read_text(encoding='utf-8') for f in sorted((s / 'app').glob('*.js')))


h = (s / 'app.html').read_text(encoding='utf-8')
parts = {'TPL': (s / 'tpl.js').read_text(encoding='utf-8'), 'DATA': (s / 'data.js').read_text(encoding='utf-8'),
         'LOGO': (s / 'logo.js').read_text(encoding='utf-8'), 'LOGA': loga_js(), 'ZNACKY': (s / 'znacky.js').read_text(encoding='utf-8'), 'APP': app_js()}
for key, val in parts.items():
    h = h.replace('/*%s*/' % key, val)
full = ('<!doctype html>\n<html lang="cs"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1">\n</head><body>\n'
        + h + '\n</body></html>\n')
(d / 'index.html').write_text(full, encoding='utf-8')
print('index.html', len(full), 'znaků')
