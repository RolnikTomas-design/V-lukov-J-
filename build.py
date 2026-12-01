"""Sestaví index.html ze zdrojů v src/. Spuštění: python3 build.py"""
import pathlib
d = pathlib.Path(__file__).parent
s = d / 'src'
h = (s / 'app.html').read_text(encoding='utf-8')
for key, f in (('TPL', 'tpl.js'), ('DATA', 'data.js'), ('LOGO', 'logo.js'), ('APP', 'app.js')):
    h = h.replace('/*%s*/' % key, (s / f).read_text(encoding='utf-8'))
full = ('<!doctype html>\n<html lang="cs"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width,initial-scale=1">\n</head><body>\n'
        + h + '\n</body></html>\n')
(d / 'index.html').write_text(full, encoding='utf-8')
print('index.html', len(full), 'znaků')
