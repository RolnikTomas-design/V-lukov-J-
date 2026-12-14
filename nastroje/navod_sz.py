#!/usr/bin/env python3
"""Návod k aplikaci VJŘ ve formátu SŽ (šablona zpráva/analýza v9) z NAVOD.md."""
import sys, re, zipfile, copy, docx
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from docx.shared import Cm
from docx.text.paragraph import Paragraph
from PIL import Image

DOTX, MD, REPO, OUT, VERZE, DATUM = sys.argv[1:7]
TITUL = sys.argv[7] if len(sys.argv) > 7 else None  # obrázek na titulní stranu (výřez z aplikace, poměr 15,3 × 9,9)
CT_T = b'application/vnd.openxmlformats-officedocument.wordprocessingml.template.main+xml'
CT_D = b'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'
with zipfile.ZipFile(DOTX) as zi, zipfile.ZipFile(OUT, 'w', zipfile.ZIP_DEFLATED) as zo:
    for it in zi.infolist():
        b = zi.read(it.filename)
        if it.filename == '[Content_Types].xml':
            b = b.replace(CT_T, CT_D)
        zo.writestr(it, b)
doc = docx.Document(OUT)
body = doc.element.body
els = list(body.iterchildren())

def has_sect(e): return e.find('.//' + qn('w:sectPr')) is not None
def ptext(e): return ''.join(t.text or '' for t in e.iter(qn('w:t')))
def pstyle(e):
    s = e.find('./' + qn('w:pPr') + '/' + qn('w:pStyle'))
    return s.get(qn('w:val')) if s is not None else None

# --- titulní strana
tbl = els[0]
paras = list(tbl.iter(qn('w:p')))
def set_text(p, text):
    rs = p.findall('.//' + qn('w:r'))
    ts = [r.find(qn('w:t')) for r in rs if r.find(qn('w:t')) is not None]
    if ts:
        ts[0].text = text
        for t in ts[1:]: t.text = ''
for p in paras:
    st, tx = pstyle(p), ptext(p)
    if st == 'Nzev': set_text(p, 'Výlukové jízdní řády')
    elif tx.startswith('Podtitul'): set_text(p, 'Stručný návod k aplikaci')
    elif tx.startswith('Dodatek'): set_text(p, f'Verze {VERZE}, {DATUM}')
for p in []:
    if pstyle(p) == 'Stavnebourendokumentu':
        r = OxmlElement('w:r'); t = OxmlElement('w:t'); t.text = 'Návod pro uživatele'; r.append(t); p.append(r)
doc.core_properties.title = 'Výlukové jízdní řády'
# obrázek na titulní straně: výřez z aplikace místo ukázkové fotografie šablony
if TITUL:
    import io
    blip = tbl.find('.//{http://schemas.openxmlformats.org/drawingml/2006/main}blip')
    part = doc.part.related_parts[blip.get(qn('r:embed'))]
    im = Image.open(TITUL).convert('RGB'); W, H = im.size; r = 15.3 / 9.9
    if W / H > r: im = im.crop(((W - int(H * r)) // 2, 0, (W + int(H * r)) // 2, H))
    else: im = im.crop((0, 0, W, int(W / r)))
    buf = io.BytesIO(); fmt = 'PNG' if part.partname.endswith('.png') else 'JPEG'; im.save(buf, fmt, quality=92); part._blob = buf.getvalue()

# --- najdi kotvy podle obsahu
idx = {ptext(e): i for i, e in enumerate(els) if e.tag == qn('w:p')}
i_predm = next(i for i, e in enumerate(els) if e.tag == qn('w:p') and ptext(e) == 'Předmluva')
i_uvod = next(i for i, e in enumerate(els) if e.tag == qn('w:p') and pstyle(e) == 'Nadpis1')
i_sect_body = next(i for i in range(i_uvod, len(els)) if els[i].tag == qn('w:p') and has_sect(els[i]))
i_zkr_tbl = next(i for i in range(i_predm, i_uvod) if els[i].tag == qn('w:tbl'))
anchor = els[i_sect_body]

# Předmluva pryč (včetně konce jejího oddílu)
i_predm_sect = next(i for i in range(i_predm, len(els)) if has_sect(els[i]))
for e in els[i_predm:i_predm_sect + 1]:
    body.remove(e)
# tělo pryč
for e in els[i_uvod:i_sect_body]:
    body.remove(e)

# --- seznam zkratek
ZKR = [('ASW JŘ', 'program pro tvorbu jízdních řádů autobusů (export do XLSX)'),
       ('CIS JŘ', 'celostátní informační systém o jízdních řádech'),
       ('ČD', 'České dráhy, a.s.'),
       ('JŘ', 'jízdní řád'),
       ('KJŘ', 'knižní jízdní řád'),
       ('NAD', 'náhradní autobusová doprava'),
       ('PDF', 'formát dokumentu pro tisk a zveřejnění'),
       ('ROV', 'rozkaz o výluce'),
       ('SŽ', 'Správa železnic, státní organizace'),
       ('VJŘ', 'výlukový jízdní řád'),
       ('XLSX', 'formát tabulky Microsoft Excel')]
ztbl = els[i_zkr_tbl]
rows = ztbl.findall(qn('w:tr'))
for r in rows[1:]: ztbl.remove(r)
for zk, vy in ZKR:
    r = copy.deepcopy(rows[0])
    cells = r.findall(qn('w:tc'))
    set_text(cells[0].find('.//' + qn('w:p')), zk)
    set_text(cells[1].find('.//' + qn('w:p')), vy)
    ztbl.append(r)
ztbl.remove(rows[0])

# --- numbering: nové instance seznamu (restart)
numbering = doc.part.numbering_part.element
def list_num_id(style_name):
    st = doc.styles[style_name]._element
    return st.find('.//' + qn('w:numId')).get(qn('w:val'))
def new_num(base_num_id):
    base = next(n for n in numbering.findall(qn('w:num')) if n.get(qn('w:numId')) == base_num_id)
    absid = base.find(qn('w:abstractNumId')).get(qn('w:val'))
    nid = max(int(n.get(qn('w:numId'))) for n in numbering.findall(qn('w:num'))) + 1
    n = OxmlElement('w:num'); n.set(qn('w:numId'), str(nid))
    a = OxmlElement('w:abstractNumId'); a.set(qn('w:val'), absid); n.append(a)
    for lvl in range(9):
        o = OxmlElement('w:lvlOverride'); o.set(qn('w:ilvl'), str(lvl))
        s = OxmlElement('w:startOverride'); s.set(qn('w:val'), '1'); o.append(s); n.append(o)
    numbering.append(n)
    return str(nid)
LN = list_num_id('List Number')

# --- pomocné vkládání
def add_par(style=None):
    p = doc.add_paragraph(style=style)  # přidá na konec těla
    anchor.addprevious(p._p)
    return p

def keep_next(p, on=True):
    p.paragraph_format.keep_with_next = on

def add_hyperlink(p, text, url):
    rid = p.part.relate_to(url, 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink', is_external=True)
    h = OxmlElement('w:hyperlink'); h.set(qn('r:id'), rid)
    r = OxmlElement('w:r'); rpr = OxmlElement('w:rPr'); rs = OxmlElement('w:rStyle')
    rs.set(qn('w:val'), doc.styles['Emphasis'].style_id); rpr.append(rs); r.append(rpr)
    t = OxmlElement('w:t'); t.text = text; t.set(qn('xml:space'), 'preserve'); r.append(t); h.append(r)
    p._p.append(h)

TOK = re.compile(r'(\*\*.+?\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*]+\*)')
def add_inline(p, text):
    for part in TOK.split(text):
        if not part: continue
        if part.startswith('**'):
            p.add_run(part[2:-2], style='Strong')
        elif part.startswith('`'):
            p.add_run(part[1:-1], style='Intense Emphasis')
        elif part.startswith('['):
            m = re.match(r'\[([^\]]+)\]\(([^)]+)\)', part)
            if m.group(2).startswith('http'):
                add_hyperlink(p, m.group(1), m.group(2))
            else:
                p.add_run('README v repozitáři aplikace')
        elif part.startswith('*'):
            p.add_run(part[1:-1], style='Emphasis')
        else:
            p.add_run(part)

obr = [0]
def add_caption(text):
    obr[0] += 1
    p = add_par('Caption')
    p.add_run('Obrázek ')
    def fld(kind):
        r = OxmlElement('w:r'); f = OxmlElement('w:fldChar'); f.set(qn('w:fldCharType'), kind); r.append(f); p._p.append(r)
    fld('begin')
    r = OxmlElement('w:r'); it = OxmlElement('w:instrText'); it.set(qn('xml:space'), 'preserve')
    it.text = ' SEQ Obrázek \\* ARABIC '; r.append(it); p._p.append(r)
    fld('separate')
    p.add_run(str(obr[0]))
    fld('end')
    p.add_run('. ' + text)

TEXT_W = 15.3
MAX_H = 11.5
def add_image(path, alt):
    im = Image.open(path)
    w, h = im.size
    wcm = min(TEXT_W, w / 150 * 2.54)
    if h / w * wcm > MAX_H:
        wcm = MAX_H * w / h
    p = add_par('No Spacing')
    p.add_run().add_picture(path, width=Cm(wcm))
    keep_next(p)
    add_caption(alt)

# --- převod markdownu
lines = open(MD, encoding='utf-8').read().split('\n')
blocks = []  # (typ, data)
cur = None
for ln in lines:
    s = ln.rstrip()
    if s.startswith('# '):
        continue
    if not s:
        cur = None; continue
    m_b = re.match(r'^- (.*)', s)
    m_n = re.match(r'^(\d+)\. (.*)', s)
    if s.startswith('## ') or s.startswith('### '):
        blocks.append(('h' + str(s.index(' ')), s.split(' ', 1)[1])); cur = None
    elif s.startswith('!['):
        m = re.match(r'!\[([^\]]*)\]\(([^)]+)\)', s); blocks.append(('img', m.groups())); cur = None
    elif m_b:
        if not cur or cur[0] != 'ul': cur = ['ul', []]; blocks.append(cur)
        cur[1].append(m_b.group(1))
    elif m_n:
        if not cur or cur[0] != 'ol': cur = ['ol', [], int(m_n.group(1))]; blocks.append(cur)
        cur[1].append(m_n.group(2))
    elif s.startswith('> '):
        blocks.append(('quote', s[2:])); cur = None
    elif s.startswith('_') and s.endswith('_'):
        blocks.append(('note', s[1:-1])); cur = None
    else:
        if cur and cur[0] == 'p':
            cur[1] += ' ' + s
        else:
            cur = ['p', s]; blocks.append(cur)

# úvodní odstavce dostanou nečíslovanou kapitolu
first_h = next(i for i, b in enumerate(blocks) if b[0].startswith('h'))
blocks.insert(0, ('h0', 'O aplikaci'))

prev = None
last_nid = None
for k, b in enumerate(blocks):
    typ = b[0]
    nxt = blocks[k + 1][0] if k + 1 < len(blocks) else None
    if typ in ('h0', 'h2', 'h3'):
        t = b[1]
        if typ == 'h0' or (typ == 'h2' and not re.match(r'^\d+\. ', t)):
            p = add_par('Nadpis 1 nečíslovaný')
        elif typ == 'h2':
            t = re.sub(r'^\d+\. ', '', t); p = add_par('Heading 1')
        else:
            p = add_par('Heading 2')
        p.add_run(t); keep_next(p)
    elif typ == 'p':
        p = add_par('Normal'); add_inline(p, b[1])
        # odstavec uvozující seznam nebo obrázek drž s ním
        if b[1].endswith(':') or nxt in ('img', 'ol', 'ul'):
            keep_next(p)
    elif typ == 'img':
        alt, path = b[1]
        add_image(REPO + '/' + path, alt)
    elif typ in ('ul', 'ol'):
        if typ == 'ol':
            nid = last_nid if (b[2] != 1 and last_nid) else new_num(LN)
            last_nid = nid
        else:
            nid = None
        items = b[1]
        for j, it in enumerate(items):
            p = add_par('List Number' if typ == 'ol' else 'List Bullet')
            if nid:
                ppr = p._p.get_or_add_pPr()
                numpr = OxmlElement('w:numPr')
                il = OxmlElement('w:ilvl'); il.set(qn('w:val'), '0'); numpr.append(il)
                ni = OxmlElement('w:numId'); ni.set(qn('w:val'), nid); numpr.append(ni)
                ppr.insert(1, numpr)
            add_inline(p, it)
            # první dvě a poslední dvě položky drž pohromadě (žádná osamocená položka)
            if j == 0 and len(items) > 1:
                keep_next(p)
            if j == len(items) - 2:
                keep_next(p)
        add_par('No Spacing')
    elif typ == 'quote':
        p = add_par('Intense Quote'); add_inline(p, b[1])
    elif typ == 'note':
        p = add_par('Doplňující údaje'); add_inline(p, b[1])
    prev = typ

# --- kontrola vdov a sirotků všude
for p in body.iter(qn('w:p')):
    par = Paragraph(p, doc)
    par.paragraph_format.widow_control = True

# --- seznamy na konci: jen obrázky
els = list(body.iterchildren())
i_list = next(i for i, e in enumerate(els) if e.tag == qn('w:p') and ptext(e) == 'Seznam obrázků')
i_end = next(i for i in range(i_list, len(els)) if has_sect(els[i]))
fig = [e for e in els[i_list + 1:i_end] if pstyle(e) == 'Seznamobrzk']
for e in els[i_list + 1:i_end]:
    body.remove(e)
# pole TOC pro obrázky (obnoví LibreOffice/Word)
p = OxmlElement('w:p'); ppr = OxmlElement('w:pPr'); ps = OxmlElement('w:pStyle')
ps.set(qn('w:val'), pstyle(fig[0]) if fig else 'Seznamobrzk'); ppr.append(ps); p.append(ppr)
def fr(kind):
    r = OxmlElement('w:r'); f = OxmlElement('w:fldChar'); f.set(qn('w:fldCharType'), kind); r.append(f); return r
p.append(fr('begin'))
r = OxmlElement('w:r'); it = OxmlElement('w:instrText'); it.set(qn('xml:space'), 'preserve')
it.text = ' TOC \\h \\z \\c "Obrázek" '; r.append(it); p.append(r)
p.append(fr('separate'))
r = OxmlElement('w:r'); t = OxmlElement('w:t'); t.text = ' '; r.append(t); p.append(r)
p.append(fr('end'))
els[i_list].addnext(p)
for _ in range(2):
    e = OxmlElement('w:p'); p.addnext(e)

# --- tiráž
for e in body.iter(qn('w:p')):
    tx = ptext(e)
    if tx.startswith('Správa železnic') and 'Název organizační' in tx:
        for t in e.iter(qn('w:t')):
            if 'Název organizační jednotky' in (t.text or ''):
                t.text = ''
    elif tx.startswith('© 20'):
        ts = list(e.iter(qn('w:t'))); ts[0].text = '© 2026'; [setattr(x, 'text', '') for x in ts[1:]]
    elif tx.startswith('Datum tisku'):
        # pole PRINTDATE by LibreOffice přepočítal na datum z metadat šablony: nahradit pevným datem vydání návodu
        import datetime
        iso = datetime.date.today().isoformat()
        for r in list(e.findall(qn('w:r'))):
            if r.find(qn('w:fldChar')) is not None or r.find(qn('w:instrText')) is not None: e.remove(r)
        for t in e.iter(qn('w:t')):
            if re.match(r'\d{4}-\d\d-\d\d', t.text or ''): t.text = iso

# --- updateFields
st = doc.settings.element
u = OxmlElement('w:updateFields'); u.set(qn('w:val'), 'true'); st.append(u)
doc.save(OUT)
print('obrázků', obr[0])
