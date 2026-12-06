{
/* ============ Konstanty sazby (souřadnice v bodech šablony SŽ; výstup se škáluje na A4) ============ */
const PAGE_W = 841.89, PAGE_H = 1190.55;
// Barvy podle vzoru odboru komunikace: CMYK převedené profilem Coated FOGRA39 (relativní kolorimetrie + kompenzace černého bodu)
const NAVY = '#002c58', RED = '#e52121', GRAY = '#e4e5e5', INK = '#010203';
const L = { x0: 42.52, w: 758.94, top: 199.2, bottom: 1100, kmW: 15, nameW: 113, sideW: 30, maxCols: 15 };
L.labelW = L.kmW + L.nameW + L.sideW;
L.colW = (L.w - L.labelW) / L.maxCols;
/* Hustota tabulky podle formátu (jednotky šablony = body A3).
   A3: stejná hustota jako vzor odboru komunikace (písmo cca 7 pt, řádek 8,6 pt).
   A4: šablona se zmenší na 70,7 %, písmo tabulky je proto větší, aby vytištěné mělo cca 6 pt. */
const DENSITY = { A3: { fs: 7.2, rowH: 8.8, hdrLine: 8.2 }, A4: { fs: 8.6, rowH: 10.4, hdrLine: 9.6 } };
function applyDensity() { Object.assign(L, DENSITY[fmt()]); }
const TFONT = 'Arial, "Liberation Sans", Helvetica, sans-serif';
const HFONT = 'Verdana, "DejaVu Sans", sans-serif';
const BUS_COLORS = { P: RED, R: RED, J: '#2a3e91', Z: '#25a951' };
// Barevné pruhování: svislé čáry linek NAD mají podle vzoru vlastní barvu, střídanou v rámci druhu spoje
const LINE_PALETTE = { R: ['#e52121', '#f18522', '#e8318a', '#f6a544'], J: ['#2a3e91', '#7d4f9e'], P: ['#e52121'], Z: ['#25a951'], '*': ['#e52121', '#2a3e91', '#f18522', '#7d4f9e', '#e8318a', '#25a951'] };
let LINE_COLORS = new WeakMap();
function assignLineColors(d) {
  const seen = {}, byNum = {};
  d.sloupce.forEach(c => c.spoje.forEach(s => {
    if (!s || s.typ !== 'bus') return;
    const k = LINE_PALETTE[s.druh] ? s.druh : '*', key = k + '|' + s.cislo;
    if (!(key in byNum)) { seen[k] = (seen[k] || 0); byNum[key] = LINE_PALETTE[k][seen[k]++ % LINE_PALETTE[k].length]; }
    LINE_COLORS.set(s, byNum[key]);
  }));
}
const lineColor = s => s.cara || LINE_COLORS.get(s) || spColor(s);
/* ikona místa ze šablony SŽ se kreslí zvlášť, aby se dala posunout za volitelný čas výluky */
const SZ_PIN = (SZ_TPL.match(/<path[^>]*d="M 370\.820 117\.554[^>]*\/>/) || [''])[0];
const SZ_TPL_NOPIN = SZ_PIN ? SZ_TPL.replace(SZ_PIN, '') : SZ_TPL;
const PIN_X = 354.58;
const UVOD = 'Na této trati právě probíhají stavební práce, díky kterým budou vaše cesty vlakem bezpečnější a pohodlnější.\nS tím souvisí i dočasné změny v jízdním řádu. Před cestou si prosím ověřte aktuální spojení.';
const FORMATS = { A4: { w: 210, h: 297, px: 2480 }, A3: { w: 297, h: 420, px: 3508 } };
const fmt = () => FORMATS[P.meta.format] ? P.meta.format : 'A4';
let STANICE = null;
function autoTrate(nazev, trat) { STANICE ||= new Map(KJR_STANICE.map(o => [norm(o.n), o])); const o = STANICE.get(norm(nazev)); if (!o) return null; const ex = String(trat || '').match(/\d{3}/g) || []; return o.t.filter(t => !ex.includes(t)).join(', '); }
const ICONS = [...Object.keys(KJR_GLYFY), 'prac'];
/* Katalog značek JŘ podle „Obecné poznámky KJŘ“ (SŽ). kód = co se píše do pole Značky, kjr = kód značky KJŘ, t = text do vysvětlivek */
const ZNACKY = [
  { k: 'prac', t: 'jede v pracovních dnech', g: 'Dny provozu' },
  { k: '†', t: 'jede v neděli a ve státem uznané svátky', g: 'Dny provozu' },
  { k: '1', t: 'jede v pondělí', g: 'Dny provozu' }, { k: '2', t: 'jede v úterý', g: 'Dny provozu' }, { k: '3', t: 'jede ve středu', g: 'Dny provozu' },
  { k: '4', t: 'jede ve čtvrtek', g: 'Dny provozu' }, { k: '5', t: 'jede v pátek', g: 'Dny provozu' }, { k: '6', t: 'jede v sobotu', g: 'Dny provozu' }, { k: '7', t: 'jede v neděli', g: 'Dny provozu' },
  { k: 'bus', kjr: 32, t: 'náhradní autobusová doprava', g: 'Vozy a třídy' },
  { k: '1.2.', kjr: 10, t: 've vlaku řazeny k sezení i vozy 1. vozové třídy', g: 'Vozy a třídy' },
  { k: '1.', kjr: 11, t: 've vlaku řazeny k sezení pouze vozy 1. vozové třídy', g: 'Vozy a třídy' },
  { k: '2.', kjr: 12, t: 've vlaku řazeny k sezení pouze vozy 2. vozové třídy', g: 'Vozy a třídy' },
  { k: 'luzko', kjr: 13, t: 'lůžkový vůz', g: 'Vozy a třídy' },
  { k: 'lehatko', kjr: 14, t: 'lehátkový vůz', g: 'Vozy a třídy' },
  { k: 'vagon', kjr: 15, t: 'přímý vůz', g: 'Vozy a třídy' },
  { k: 'auta', kjr: 16, t: 'vůz pro přepravu osobních automobilů a motocyklů', g: 'Vozy a třídy' },
  { k: 'hist', kjr: 37, t: 'historický vlak', g: 'Vozy a třídy' },
  { k: 'vozik', kjr: 17, t: 'nízkopodlažní vůz vhodný pro přepravu cestujících na vozíku, nebo vůz se zvedací plošinou, doporučeno objednání přepravy', g: 'Cestující na vozíku' },
  { k: 'vozik!', kjr: 34, t: 'vůz vhodný pro přepravu cestujících na vozíku, je nutné objednání přepravy', g: 'Cestující na vozíku' },
  { k: 'R', kjr: 19, t: 'do označených vozů možno zakoupit místenku', g: 'Místenky a rezervace' },
  { k: '[R]', kjr: 20, t: 'povinná rezervace míst', g: 'Místenky a rezervace' },
  { k: 'kufr', kjr: 21, t: 'úschova během přepravy (do vyčerpání kapacity)', g: 'Zavazadla a kola' },
  { k: 'kufrR', kjr: 26, t: 'úschova během přepravy s možností rezervace místa pro jízdní kolo', g: 'Zavazadla a kola' },
  { k: '[kufrR]', kjr: 27, t: 'úschova během přepravy s povinnou rezervací místa pro jízdní kolo', g: 'Zavazadla a kola' },
  { k: 'kolo', kjr: 22, t: 'přeprava spoluzavazadel (do vyčerpání kapacity)', g: 'Zavazadla a kola' },
  { k: 'koloR', kjr: 28, t: 'přeprava spoluzavazadel s možností rezervace místa pro jízdní kolo a cestujícího, v některých vlacích pouze pro jízdní kolo', g: 'Zavazadla a kola' },
  { k: '[koloR]', kjr: 29, t: 'přeprava spoluzavazadel s povinnou rezervací místa pro jízdní kolo a cestujícího, v některých vlacích pouze pro jízdní kolo', g: 'Zavazadla a kola' },
  { k: 'bezkol', kjr: 36, t: 'přeprava jízdních kol jako spoluzavazadel je vyloučena', g: 'Zavazadla a kola' },
  { k: 'restaurace', kjr: 18, t: 'restaurační vůz', g: 'Služby ve vlaku' },
  { k: 'obcerstveni', kjr: 24, t: 'občerstvení (roznášková služba nebo samoobslužný automat)', g: 'Služby ve vlaku' },
  { k: 'bistro', kjr: 25, t: 'bistrovůz', g: 'Služby ve vlaku' },
  { k: 'zasuvka', kjr: 30, t: 've vlaku řazen vůz s přípojkou 230 V', g: 'Služby ve vlaku' },
  { k: 'wifi', kjr: 40, t: 've vlaku je řazen vůz s bezdrátovým připojením k internetu', g: 'Služby ve vlaku' },
  { k: 'portal', kjr: 41, t: 'palubní portál', g: 'Služby ve vlaku' },
  { k: 'kino', kjr: 42, t: 'dětské kino', g: 'Služby ve vlaku' },
  { k: 'D', kjr: 33, t: 'vůz nebo oddíly vyhrazené pro cestující s dětmi do 10 let', g: 'Oddíly' },
  { k: 'damy', kjr: 38, t: 'dámský oddíl (oddíl pro samostatně cestující ženy)', g: 'Oddíly' },
  { k: 'ticho', kjr: 39, t: 'tichý oddíl', g: 'Oddíly' },
  { k: 'bezWC', kjr: 46, t: 'vlak není vybaven WC', g: 'Oddíly' },
  { k: 'samoobsluha', kjr: 35, t: 'samoobslužný způsob odbavování cestujících', g: 'Odbavení a jízdné' },
  { k: 'nastup', kjr: 45, t: 'usměrněný nástup', g: 'Odbavení a jízdné' },
  { k: 'sleva', kjr: 43, t: 've vlaku neplatí zvláštní jízdné pro žáky a studenty 18 - 26 let a pro cestující 65+', g: 'Odbavení a jízdné' },
  { k: 'IDS', kjr: 44, t: 'vlak kategorie R a vyšší zařazený v integrovaném dopravním systému', g: 'Odbavení a jízdné' },
  { k: 'neceka', t: 'vlak v celé trase nečeká na přípoje', g: 'Úkony' },
];
const ZN_POPIS = Object.fromEntries(ZNACKY.map(z => [z.k, z.t]));
const znPopis = k => (P.meta.znacky && P.meta.znacky[k]) || ZN_POPIS[k] || '';
const tokBold = k => k.length <= 2 && /^[A-Z0-9†]+$/.test(k);

/* ============ Pomocné ============ */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let idc = 0;
const uid = p => p + Date.now().toString(36) + (idc++).toString(36);
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const msg = (t) => { const m = $('#msg'); m.textContent = t; m.hidden = !t; clearTimeout(msg.t); if (t) msg.t = setTimeout(() => m.hidden = true, 9000); };
function parseTime(v) {
  const m = String(v || '').match(/(\d{1,2})\s*[:. ]\s*(\d{2})/);
  return m ? (+m[1]) * 60 + (+m[2]) : null;
}
function fmtTime(v) {
  const s = String(v || '').trim();
  if (!s || s === '|') return { t: s, flag: '' };
  let flag = '';
  let r = s;
  if (/^[x×]/i.test(r)) { flag = '×'; r = r.slice(1).trim(); }
  const m = r.match(/^(\d{1,2})\s*[:. ]\s*(\d{2})$/);
  return { t: m ? (+m[1]) + ' ' + m[2] : r, flag };
}
function fmtDate(d) { if (!d) return null; const [y, m, dd] = d.split('-').map(Number); return { y, s: dd + '. ' + m + '.' }; }
function dateRange(od, dd) {
  const a = fmtDate(od), b = fmtDate(dd);
  if (!a && !b) return 'Datum od – do';
  if (a && b && od === dd) return `${a.s} ${a.y}`;  // jeden den
  if (a && b) return a.y === b.y ? `${a.s} – ${b.s} ${b.y}` : `${a.s} ${a.y} – ${b.s} ${b.y}`;
  return a ? `od ${a.s} ${a.y}` : `do ${b.s} ${b.y}`;
}
const ctx = document.createElement('canvas').getContext('2d');
function tw(text, size, bold, fam) { ctx.font = `${bold ? 'bold ' : ''}${size}px ${fam || TFONT}`; return ctx.measureText(text).width; }

/* Knihovna log: vestavěná (KJR_LOGA) + loga nahraná uživatelem, pamatovaná v prohlížeči */
let USER_LOGA = {};
try { USER_LOGA = JSON.parse(localStorage.getItem('vjr-loga') || '{}') || {}; } catch (e) { USER_LOGA = {}; }
function rememberLogo(z, lg) { if (!z) return; USER_LOGA[z] = lg; try { localStorage.setItem('vjr-loga', JSON.stringify(USER_LOGA)); } catch (e) { } }
const LIB_LOGA = Object.assign({ 'ČD': { ...CD_LOGO, lib: true } }, typeof KJR_LOGA !== 'undefined' ? KJR_LOGA : {});
/* Najde logo v knihovně podle zkratky nebo názvu dopravce (i bez diakritiky, i podle názvu z číselníku KJŘ) */
function libLogo(z, nazev) {
  if (z && USER_LOGA[z]) return USER_LOGA[z];
  if (z && LIB_LOGA[z]) return LIB_LOGA[z];
  const keys = [z, nazev].map(norm).filter(Boolean);
  if (!keys.length) return null;
  for (const k of Object.keys(USER_LOGA)) if (keys.includes(norm(k))) return USER_LOGA[k];
  for (const k of Object.keys(LIB_LOGA)) if (keys.includes(norm(k))) return LIB_LOGA[k];
  const strip = t => (' ' + norm(t) + ' ').replace(/ (s r o|a s|se|o p s|spol|cz) /g, ' ').trim();
  const sk = [z, nazev].map(strip).filter(k => k.length >= 3);
  const hit = x => { const a = strip(x.zkratka), b = strip(x.nazev); return keys.includes(norm(x.zkratka)) || sk.some(k => k === a || k === b || (k.length >= 5 && (b.startsWith(k) || k.startsWith(b)))); };
  const d = KJR_DOPRAVCI.find(hit);
  return d ? (USER_LOGA[d.zkratka] || LIB_LOGA[d.zkratka] || null) : null;
}
/* Doplní chybějící loga všem dopravcům v projektu (po otevření, importu, ukázce i ruční změně zkratky) */
function fillLogos() { for (const d of P.dopravci) if (!d.logo && !d.bezLoga) { const lg = libLogo(d.zkratka || d.kod, d.nazev); if (lg) d.logo = lg; } }
function carrierFromList(z) { const d = KJR_DOPRAVCI.find(x => x.zkratka === z); if (!d) return null; return { kod: d.zkratka.replace(/\s+/g, ''), zkratka: d.zkratka, nazev: d.nazev, kontakt: [d.tel && 'tel. ' + d.tel, d.web].filter(Boolean).join(', '), adresa: d.adresa, email: d.email, logo: libLogo(d.zkratka) }; }

/* ============ Ukázková data (přepsáno ze vzoru odboru komunikace SŽ) ============ */
function demoProject() {
  const stops = (arr, bus) => arr.map(([km, nazev, tucne, nad]) => ({ id: uid('z'), km: km == null ? '' : String(km), nazev, tucne: !!tucne, nad: !!nad }));
  const b1 = { id: uid('p'), typ: 'vlak', zastavky: stops([['', 'Chlumec nad Cidlinou, ŽST', 0, 1], [0, 'Pardubice centrum'], [1, 'Pardubice hl. n.'], [2, 'Pardubice-Rosice nad Labem'], [22, 'Hradec Králové hl. n.', 1]]), trat: '031' };
  const b2 = { id: uid('p'), typ: 'bus', zastavky: stops([['', 'Hradec Králové hl. n. zastávka MHD „F“', 1], [26, 'Předměřice n.L. zastávka MHD „Na Staré“'], [28, 'Lochenice zastávka MHD „Kostel“'], [32, 'Smiřice ŽST'], [34, 'Černožice v ulici Sehnoutkova, Rotexim'], [37, 'Semonice – Bus'], [39, 'Jaroměř ŽST', 1]]) };
  const b3 = { id: uid('p'), typ: 'vlak', zastavky: stops([[17, 'Jaroměř', 1], [69, 'Trutnov hl. n.', 1]]), trat: '032' };
  b1.zastavky[0].trate = '020';
  for (const b of [b1, b3]) for (const z of b.zastavky) { const t = autoTrate(z.nazev, b.trat); if (t != null) z.trate = t; }
  const bands = [b1, b2, b3];
  const sp = (bi, typ, druh, cislo, znacky, times) => {
    const casy = {}; bands[bi].zastavky.forEach((z, i) => { if (times[i] != null && times[i] !== '') casy[z.id] = times[i]; });
    return { typ, druh, cislo, dopravce: 'CD', znacky, barva: '', casy };
  };
  const P = (c, t0, t1) => ({ ze: '', do: '', spoje: [sp(0, 'bus', 'P', c, 'bus kolo', [t0, '|', '|', '|', '|']), sp(1, 'bus', 'P', c, 'bus kolo', ['|', '|', '|', '|', '|', '|', t1]), null] });
  const osJ = (os, t, j, a, b) => ({ ze: '', do: '', spoje: [sp(0, 'vlak', 'Os', os, '1.2. kolo', ['', ...t]), sp(1, 'bus', 'J', j, 'bus kolo', [a, '', '', '', '', '', b]), null] });
  const spZ = (spc, t, z, zt) => ({ ze: '', do: '', spoje: [sp(0, 'vlak', 'Sp', spc, '1.2. vozik kolo', ['', ...t]), sp(1, 'bus', 'Z', z, 'bus vozik kolo', zt), null] });
  const Rb = (c, a, b) => ({ ze: '', do: '', spoje: [null, sp(1, 'bus', 'R', c, 'bus vozik kolo', [a, '', '', '', '', '', b]), null] });
  const R = (r, ze, hk, rb, a, b, sp3, s3, j, t) => ({ ze, do: 'Svoboda n.Ú.', spoje: [sp(0, 'vlak', 'R', r, 'vozik obcerstveni R', ['', '|', '|', '|', hk]), sp(1, 'bus', 'R', rb, 'bus vozik kolo', [a, '', '', '', '', '', b]), sp(2, 'vlak', sp3, s3, '1.2. vozik kolo', [j, t])] });
  const cols = [
    P('300921', '7:32', '8:12'),
    { ze: '', do: '', spoje: [sp(0, 'vlak', 'Sp', '2004', '1.2. vozik kolo', ['', '7:35', '7:39', '7:43', '7:57']), sp(1, 'bus', 'J', '301474', 'bus kolo', ['8:05', '', '', '', '', '', '8:30']), null] },
    spZ('1474', ['8:05', '8:09', '8:12', '8:25'], '1474', ['8:35', '8:44', 'x8:47', '8:54', '8:59', 'x9:01', '9:10']),
    Rb('401474', '8:35', '9:00'),
    R('943', 'Praha hl. n.', '8:50', '1382', '8:50', '9:15', 'Sp', '1382', '9:18', '10:19'),
    P('300943', '8:32', '9:12'),
    osJ('6230', ['8:26', '8:30', '8:33', '8:53'], '301382', '9:05', '9:30'),
    R('923', 'Praha hl. n.', '9:50', '90923', '9:50', '10:15', 'R', '923', '10:19', '11:20'),
    P('300923', '9:32', '10:12'),
    osJ('6232', ['9:26', '9:30', '9:33', '9:53'], '301476', '10:05', '10:30'),
    spZ('1476', ['', '', '10:12', '10:25'], '1476', ['10:35', '10:44', 'x10:47', '10:54', '10:59', 'x11:01', '11:10']),
    Rb('401476', '10:35', '11:00'),
    R('945', 'Praha hl. n.', '10:50', '1384', '10:50', '11:15', 'Sp', '1384', '11:18', '12:19'),
    P('300945', '10:32', '11:12'),
    osJ('6234', ['10:26', '10:30', '10:33', '10:53'], '301384', '11:05', '11:30'),
    spZ('1478', ['11:05', '11:09', '11:12', '11:25'], '1478', ['11:35', '11:44', 'x11:47', '11:54', '11:59', 'x12:01', '12:10']),
    R('925', 'Praha hl. n.', '11:50', '1386', '11:50', '12:15', 'Sp', '1386', '12:18', '13:19'),
    P('300925', '11:32', '12:12'),
    osJ('6236', ['11:26', '11:30', '11:33', '11:53'], '301386', '12:05', '12:30'),
  ];
  cols.forEach(c => c.id = uid('c'));
  return {
    verze: 1,
    verze: 2,
    meta: { format: 'A4', od: '2026-10-20', do: '2026-12-12', trasa: 'Hradec Králové – Jaroměř', uvod: UVOD, poznamka: 'V náhradní autobusové dopravě platí jízdní doklady ČD a IDS IREDO. Přeprava jízdních kol v NAD je omezena kapacitou zavazadlového prostoru.', ukazka: true },
    dopravci: [{ ...carrierFromList('ČD'), kod: 'CD', logo: CD_LOGO }],
    smery: [{ id: uid('s'), nazev: 'Pardubice → Hradec Králové → Jaroměř → Trutnov', pasma: bands, sloupce: cols }],
  };
}
function demoProject2() { const p = demoProject(); p.meta.znacky = {}; p.smery.push(mirrorOf(p.smery[0])); syncMirrors(p); return p; }

/* ============ Stav ============ */
/* Prázdný projekt: po otevření aplikace vždy začíná čistý projekt (vlak – NAD – vlak, bez spojů). */
function emptyProject() {
  const band = (typ, nazev) => ({ id: uid('p'), typ, zastavky: [{ id: uid('z'), km: '', nazev, tucne: false, nad: typ === 'bus' }] });
  return {
    verze: 2,
    meta: { format: 'A4', od: '', do: '', trasa: '', uvod: UVOD, poznamka: '', ukazka: false },
    dopravci: [],
    smery: [],
  };
}
/* Výchozí projekt má dvě tabulky: směr A – B a zpětný směr B – A (zastávky se přebírají obráceně) */
function emptyProject2() {
  const p = emptyProject();
  const band = (typ) => ({ id: uid('p'), typ, zastavky: [{ id: uid('z'), km: '', nazev: '', tucne: false, nad: typ === 'bus' }] });
  const a = { id: uid('s'), nazev: '', trat: '', poznamka: '', vlastniPozn: false, pasma: [band('vlak'), band('bus'), band('vlak')], sloupce: [] };
  p.smery = [a, mirrorOf(a)];
  syncMirrors(p);
  return p;
}
function mirrorOf(src) { return { id: uid('s'), nazev: '', trat: src.trat || '', linky: src.linky || '', poznamka: '', vlastniPozn: false, zrcadlo: src.id, pasma: [], sloupce: [] }; }
/* Zpětný směr: pásma a zastávky zdrojového směru v obráceném pořadí; id zastávek a časy spojů zůstávají */
function syncMirrors(p) {
  p = p || P;
  for (const d of p.smery) {
    if (!d.zrcadlo) continue;
    const src = p.smery.find(x => x.id === d.zrcadlo);
    if (!src || src === d) { delete d.zrcadlo; continue; }
    if (!d.trat && src.trat) d.trat = src.trat;
    if (!d.linky && src.linky) d.linky = src.linky;
    const allKm = src.pasma.flatMap(b => b.zastavky.map(z => String(z.km ?? '').trim()));
    const nums = allKm.filter(Boolean).map(v => parseFloat(v.replace(',', '.')));
    const kmOk = nums.length && nums.every((n, i) => !isNaN(n) && (i === 0 || n >= nums[i - 1])); // jen souvislá rostoucí kilometráž
    const maxKm = kmOk ? Math.max(...nums) : 0;
    const oldB = new Map(d.pasma.map((b, i) => [b.src, { b, i }]));
    const pasma = src.pasma.slice().reverse().map(sb => {
      const ob = oldB.get(sb.id)?.b;
      const oldZ = new Map((ob?.zastavky || []).map(z => [z.src, z]));
      return { id: ob?.id || uid('p'), src: sb.id, typ: sb.typ, trat: sb.trat || '', zastavky: sb.zastavky.slice().reverse().map(z => {
        const k = String(z.km ?? '').trim(); const km = kmOk && k ? String(Math.round((maxKm - parseFloat(k.replace(',', '.'))) * 10) / 10).replace('.', ',') : '';
        return { id: oldZ.get(z.id)?.id || uid('z'), src: z.id, km, nazev: z.nazev, tucne: z.tucne, nad: z.nad, trate: z.trate };
      }) };
    });
    d.sloupce.forEach(c => { c.spoje = pasma.map(nb => { const o = oldB.get(nb.src); return o ? (c.spoje[o.i] || null) : null; }); });
    d.pasma = pasma;
  }
}
/* Rozpracovaný projekt z minula se nenačítá sám; nabídne se tlačítkem „Obnovit rozpracovaný“. */
let SAVED = null;
try { const s = localStorage.getItem('vjr-projekt-v2'); const j = s ? JSON.parse(s) : null; if (j && j.smery) SAVED = j; } catch (e) { SAVED = null; }
let P = emptyProject2();
let cur = 0;
function persist() {
  if (isEmptyProject(P)) return; // prázdný projekt nepřepíše zálohu rozpracovaného
  try { localStorage.setItem('vjr-projekt-v2', JSON.stringify(P)); } catch (e) { }
  if (SAVED) { SAVED = null; const b = document.getElementById('btnRestore'); if (b) b.hidden = true; }
}
function isEmptyProject(p) { return !p.dopravci.length && p.smery.every(s => !s.sloupce.length) && !p.meta.trasa && !p.meta.od && !p.meta.do; }
const dir = () => P.smery[Math.min(cur, P.smery.length - 1)];
const carrier = k => P.dopravci.find(d => d.kod === k);

/* ============ CSV / XLSX import a export ============ */
function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/)[0] || '';
  const sep = (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length ? ';' : ',';
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"' && f === '') q = true;
    else if (c === sep) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows;
}
/* Formát šablony: sloupce pasmo;km;zastavka;spoj1;spoj2…  Řádky se zastávkou začínající # jsou vlastnosti. */
function rowsToDirection(rows, defCarrier) {
  const d = { id: uid('s'), nazev: '', pasma: [], sloupce: [] };
  let band = null, seenStops = false, ncols = 0;
  const colData = []; // per column: {ze,do, spoje:[]}
  const getCol = j => (colData[j] ||= { id: uid('c'), ze: '', do: '', spoje: [] });
  const getSp = (j, bi) => { const c = getCol(j); c.spoje[bi] ||= { typ: d.pasma[bi].typ, druh: '', cislo: '', dopravce: defCarrier || '', znacky: '', barva: '', casy: {} }; return c.spoje[bi]; };
  const newBand = typ => { band = { id: uid('p'), typ: typ === 'bus' ? 'bus' : 'vlak', zastavky: [] }; d.pasma.push(band); seenStops = false; };
  for (const r0 of rows) {
    const r = r0.map(v => String(v ?? '').trim());
    if (!r.some(v => v)) continue;
    const [pas, km, zast, ...vals] = r;
    if (norm(pas) === 'pasmo') continue;
    ncols = Math.max(ncols, vals.length);
    const key = zast.startsWith('#') ? norm(zast.slice(1)).replace(/ /g, '_') : null;
    if (key === 'smer') { d.nazev = vals.find(v => v) || ''; continue; }
    if (key === 'trat') { d.trat = vals.find(v => v) || ''; continue; }
    if (key === 'linky') { d.linky = vals.find(v => v) || ''; continue; }
    if (key === 'poznamka') { const v = vals.find(v => v); if (v) { d.poznamka = v; d.vlastniPozn = true; } continue; }
    if (key === 'vysvetlivka') { const [k, ...t] = vals.filter(v => v); if (k && t.length) (d.vysvetlivky ||= {})[k] = t.join(' '); continue; } // vlastní značka: #vysvetlivka;90;jede dne 3. 12. 2026
    if (key === 'ze_stanice' || key === 'do_stanice') { vals.forEach((v, j) => { if (v) getCol(j)[key === 'ze_stanice' ? 'ze' : 'do'] = v; }); continue; }
    const ptyp = norm(pas) === 'bus' || norm(pas) === 'nad' ? 'bus' : (pas ? 'vlak' : null);
    if (!band || (ptyp && ptyp !== band.typ) || (key && seenStops)) newBand(ptyp || band?.typ || 'vlak');
    const bi = d.pasma.length - 1;
    if (key) {
      const map = { dopravce: 'dopravce', typ: 'typ', druh: 'druh', cislo: 'cislo', znacky: 'znacky', tabule: 'tabule', barva: 'barva', cara: 'cara' };
      const f = map[key]; if (!f) continue;
      vals.forEach((v, j) => { if (!v) return; const s = getSp(j, bi); s[f] = f === 'typ' ? (norm(v) === 'bus' ? 'bus' : 'vlak') : f === 'dopravce' ? carrierKey(v) : f === 'tabule' ? (isTabule({ tabule: v }) ? 'ano' : '') : v; });
    } else {
      seenStops = true;
      const pre = (zast.match(/^[*!]+/) || [''])[0];
      let nm = zast.slice(pre.length).trim(), trate = ''; const tm = nm.match(/\s*\[([^\]]*)\]$/); if (tm) { trate = tm[1].trim(); nm = nm.slice(0, tm.index).trim(); }
      const z = { id: uid('z'), km, nazev: nm, tucne: pre.includes('*'), nad: pre.includes('!'), trate: trate || autoTrate(nm, band.trat) || '' };
      band.zastavky.push(z);
      vals.forEach((v, j) => { if (v) getSp(j, bi).casy[z.id] = v; });
    }
  }
  for (let j = 0; j < ncols; j++) {
    const c = colData[j]; if (!c) continue;
    c.spoje = d.pasma.map((_, bi) => c.spoje[bi] || null);
    if (c.spoje.some(s => s) || c.ze || c.do) d.sloupce.push(c);
  }
  return d;
}
function carrierKey(v) {
  const n = norm(v);
  const f = P.dopravci.find(d => norm(d.kod) === n || norm(d.zkratka) === n || norm(d.nazev) === n);
  if (f) return f.kod;
  const k = KJR_DOPRAVCI.find(d => norm(d.zkratka) === n || norm(d.nazev) === n);
  if (k) { const c = carrierFromList(k.zkratka); P.dopravci.push(c); return c.kod; }
  const kod = v.trim().toUpperCase().replace(/\s+/g, '').slice(0, 12) || 'X';
  P.dopravci.push({ kod, zkratka: v.trim().slice(0, 12), nazev: v.trim(), kontakt: '', logo: null });
  return kod;
}
function directionToRows(d) {
  const n = d.sloupce.length;
  const pad = a => a.concat(Array(Math.max(0, n - a.length)).fill(''));
  const rows = [['pasmo', 'km', 'zastavka', ...d.sloupce.map((_, j) => 'spoj ' + (j + 1))]];
  rows.push(['', '', '#smer', d.nazev]);
  rows.push(['', '', '#trat', d.trat || '']);
  rows.push(['', '', '#linky', d.linky || '']);
  rows.push(['', '', '#ze_stanice', ...pad(d.sloupce.map(c => c.ze || ''))]);
  d.pasma.forEach((b, bi) => {
    const sp = d.sloupce.map(c => c.spoje[bi]);
    for (const [k, f] of [['#dopravce', 'dopravce'], ['#typ', 'typ'], ['#druh', 'druh'], ['#cislo', 'cislo'], ['#znacky', 'znacky'], ['#tabule', 'tabule'], ['#barva', 'barva'], ['#cara', 'cara']])
      rows.push([b.typ, '', k, ...sp.map(s => s ? (f === 'dopravce' ? (carrier(s.dopravce)?.zkratka || s.dopravce) : s[f] || '') : '')]);
    for (const z of b.zastavky) rows.push([b.typ, z.km, (z.tucne ? '*' : '') + (z.nad ? '!' : '') + z.nazev + (z.trate ? ` [${z.trate}]` : ''), ...sp.map(s => s?.casy[z.id] || '')]);
  });
  rows.push(['', '', '#do_stanice', ...pad(d.sloupce.map(c => c.do || ''))]);
  { const used = new Set(d.sloupce.flatMap(c => c.spoje.flatMap(s => String(s?.znacky || '').split(/\s+/)))); for (const [k, t] of Object.entries(P.meta.znacky || {})) if (used.has(k) && t) rows.push(['', '', '#vysvetlivka', k, t]); }
  if (d.vlastniPozn && d.poznamka) rows.push(['', '', '#poznamka', d.poznamka]);
  return rows;
}
const rowsToCSV = rows => '﻿' + rows.map(r => r.map(v => { v = String(v ?? ''); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(';')).join('\r\n');

/* Sloučení směru od dalšího dopravce do projektu */
function mergeDirection(src, dst0) {
  let dst = dst0 || P.smery.find(s => src.nazev && norm(s.nazev) === norm(src.nazev));
  if (!dst && P.smery.length === 1 && !src.nazev) dst = P.smery[0];
  if (!dst && !src.nazev) dst = dir();
  if (!dst) { P.smery.push(src); return { novy: true, spoju: src.sloupce.length }; }
  // do směru ZPĚT (zrcadlo) lze bez rozpojení přidat jen spoje na stávajících zastávkách
  if (dst.zrcadlo && src.pasma.some((sb, bi) => sb.zastavky.some(z => !(dst.pasma[bi]?.zastavky || []).some(x => norm(x.nazev) === norm(z.nazev))) || (sb.zastavky.length && dst.pasma[bi]?.typ !== sb.typ))) detach(dst);
  const idMap = {};
  src.pasma.forEach((sb, bi) => {
    let db = dst.pasma[bi];
    if (!db || db.typ !== sb.typ) { db = { id: uid('p'), typ: sb.typ, zastavky: [] }; dst.pasma.splice(bi, 0, db); dst.sloupce.forEach(c => c.spoje.splice(bi, 0, null)); }
    let pos = -1;
    for (const z of sb.zastavky) {
      const i = db.zastavky.findIndex(x => norm(x.nazev) === norm(z.nazev));
      if (i >= 0) { idMap[z.id] = db.zastavky[i].id; pos = i; if (!db.zastavky[i].km && z.km) db.zastavky[i].km = z.km; }
      else { const nz = { ...z, id: uid('z') }; db.zastavky.splice(pos + 1, 0, nz); pos++; idMap[z.id] = nz.id; }
    }
  });
  for (const c of src.sloupce) {
    const spoje = dst.pasma.map((_, bi) => {
      const s = c.spoje[bi]; if (!s) return null;
      const casy = {}; for (const k in s.casy) casy[idMap[k] || k] = s.casy[k];
      return { ...s, casy };
    });
    const nc = { ...c, id: uid('c'), spoje };
    // vloží spoj mezi existující podle času v úseku NAD; pořadí ostatních spojů se nemění
    const k = colKey(dst, nc);
    const at = dst.sloupce.findIndex(x => colKey(dst, x) > k);
    if (at < 0) dst.sloupce.push(nc); else dst.sloupce.splice(at, 0, nc);
  }
  return { novy: false, spoju: src.sloupce.length };
}
function colKey(d, c) {
  // přednostně první čas v pásmu NAD (společný úsek všech dopravců), jinak první čas spoje
  for (let bi = 0; bi < d.pasma.length; bi++) {
    const s = c.spoje[bi]; if (!s || d.pasma[bi].typ !== 'bus') continue;
    for (const st of d.pasma[bi].zastavky) { const t = parseTime(s.casy[st.id]); if (t != null) return t; }
  }
  const z = parseTime(c.ze); if (z != null) return z;
  for (let bi = 0; bi < d.pasma.length; bi++) {
    const s = c.spoje[bi]; if (!s) continue;
    for (const st of d.pasma[bi].zastavky) { const t = parseTime(s.casy[st.id]); if (t != null) return t + bi * 0.001; }
  }
  return 1e9;
}
function sortCols(d) { d.sloupce.sort((a, b) => colKey(d, a) - colKey(d, b)); }

/* ============ Sazba stránky (SVG ve vizuálu SŽ) ============ */
function iconSVG(name, x, y, s, col) {
  // x,y = levý dolní roh, s = velikost
  const t = `transform="translate(${x.toFixed(2)},${(y - s).toFixed(2)}) scale(${(s / 10).toFixed(3)})"`;
  const st = `fill="none" stroke="${col}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"`;
  switch (name) {
    case 'bus': return `<g ${t}><rect x="1" y="1.2" width="10.5" height="6.6" rx="1.2" fill="${col}"/><rect x="2.1" y="2.3" width="2.5" height="2.2" fill="#fff"/><rect x="5.1" y="2.3" width="2.5" height="2.2" fill="#fff"/><rect x="8.1" y="2.3" width="2.4" height="2.2" fill="#fff"/><circle cx="3.4" cy="8.4" r="1.2" fill="${col}"/><circle cx="9.1" cy="8.4" r="1.2" fill="${col}"/></g>`;
    case 'vozik': return `<g ${t}><circle cx="4.6" cy="1.3" r="1.1" fill="${col}"/><path d="M4.4 3 L4.6 6 L8 6 L9.4 9.2" ${st}/><path d="M3.1 4.6 A3 3 0 1 0 7.2 8.6" ${st}/></g>`;
    case 'kolo': return `<g ${t}><circle cx="2.6" cy="6.8" r="2.4" ${st}/><circle cx="9.4" cy="6.8" r="2.4" ${st}/><path d="M2.6 6.8 L5 3 L8.4 3 L9.4 6.8 M5 3 L6.2 6.8 L8.4 3 M4.2 2.2 L5.8 2.2" ${st}/></g>`;
    case 'bistro': return `<g ${t}><path d="M2 1 L8 1 L5 5 Z M5 5 L5 9 M3 9.2 L7 9.2" ${st}/></g>`;
    case 'kocarek': return `<g ${t}><path d="M1.2 3.2 L9.6 3.2 A4.2 3.6 0 0 1 1.2 3.2 Z" fill="${col}"/><path d="M9.6 3.2 L10.8 1" ${st}/><circle cx="3" cy="8.6" r="1.1" fill="${col}"/><circle cx="7.8" cy="8.6" r="1.1" fill="${col}"/></g>`;
    case 'prac': return `<g ${t}><path d="M1.6 9.2 L8.2 2.6 M8.4 9.2 L1.8 2.6" fill="none" stroke="${col}" stroke-width="1.3" stroke-linecap="round"/><path d="M6.6 1 L10 4.4 L8.8 5.6 L5.4 2.2 Z M3.4 1 L0 4.4 L1.2 5.6 L4.6 2.2 Z" fill="${col}"/></g>`;
  }
  return '';
}
const HS = 0.88;
const TABULE_GRAY = '#a0a0a0';
const isTabule = s => /^(ano|a|1|true|yes)$/i.test(String(s?.tabule ?? '').trim());
const GL = 1060 / 1.08; // jednotky písma SenaKJR na 1 bod velikosti písma
const iconW = (k, fs) => KJR_GLYFY[k] ? KJR_GLYFY[k].w * fs / GL : fs * 0.95;
/* Značka na účaří y (x = levý okraj, fs = velikost písma) */
function glyphSVG(k, x, y, fs, col) {
  const g = KJR_GLYFY[k];
  if (!g) return iconSVG(k, x, y + fs * 0.12, fs * 0.95, col);
  const f = fs / GL;
  return `<g transform="translate(${x.toFixed(2)},${y.toFixed(2)}) scale(${f.toFixed(5)},${(-f).toFixed(5)})" fill="${col}">${g.p.map(([dx, d]) => `<path ${dx ? `transform="translate(${dx},0)" ` : ''}d="${d}"/>`).join('')}</g>`;
}
function tokensWidth(tokens, fs) { let w = 0; for (const k of tokens) w += (ICONS.includes(k) ? iconW(k, fs) : tw(k, fs, tokBold(k))) + 1.2; return w - 1.2; }
function drawTokens(tokens, xRight, y, fs, col) {
  let out = '', x = xRight - tokensWidth(tokens, fs);
  for (const k of tokens) {
    if (ICONS.includes(k)) { const s = iconW(k, fs); out += glyphSVG(k, x, y, fs, col); x += s + 1.2; }
    else { const b = tokBold(k); out += `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${fs}" ${b ? 'font-weight="bold"' : ''} fill="${col}">${esc(k)}</text>`; x += tw(k, fs, b) + 1.2; }
  }
  return out;
}
function spColor(s) { if (!s) return INK; if (s.barva) return s.barva; return s.typ === 'bus' ? (BUS_COLORS[s.druh] || RED) : INK; }
function spTitle(s) { return s.typ === 'bus' ? s.cislo : [s.druh && s.druh !== 'Os' ? s.druh : '', s.cislo].filter(Boolean).join(' '); }

function headerLines(s) {
  const tok = String(s.znacky || '').split(/\s+/).filter(Boolean);
  const line2 = s.typ === 'bus' ? [s.druh, ...tok].filter(Boolean) : tok;
  const max = L.colW - 4;
  const lines = [[]]; let w = 0;
  for (const k of line2) { const kw = tokensWidth([k], L.fs * HS); if (w + kw > max && lines[lines.length - 1].length) { lines.push([]); w = 0; } lines[lines.length - 1].push(k); w += kw; }
  return lines.filter(l => l.length);
}

/* Nadpis tabulky podle knižního JŘ: ikona, číslo tratě, výchozí – cílová stanice */
function headingText(d) {
  if (d.nazev && d.nazev.trim()) return d.nazev.trim().replace(/\s*(→|->|–|—)\s*/g, ' - ');
  const all = d.pasma.flatMap(b => b.zastavky).map(z => z.nazev).filter(Boolean);
  if (!all.length) return '';
  const a = all[0], b = all[all.length - 1];
  return a === b ? a : a + ' - ' + b;
}
const headH = () => L.fs * 2.6;
function headingSVG(d, y0) {
  const t = headingText(d); if (!t) return '';
  const fs = L.fs * 1.75, base = y0 + fs * 1.0, r = fs * 0.36, cx0 = L.x0 + r + 0.5, cy = base - fs * 0.36;
  let o = `<g fill="${INK}" font-family='${TFONT}' font-weight="bold" font-size="${fs.toFixed(2)}">`;
  o += `<circle cx="${cx0.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r.toFixed(2)}" fill="none" stroke="${INK}" stroke-width="${(fs * 0.075).toFixed(2)}"/>`;
  o += `<path d="M${(cx0 - r * 0.5).toFixed(2)} ${cy.toFixed(2)} H${(cx0 + r * 0.45).toFixed(2)} M${(cx0 + r * 0.05).toFixed(2)} ${(cy - r * 0.42).toFixed(2)} L${(cx0 + r * 0.5).toFixed(2)} ${cy.toFixed(2)} L${(cx0 + r * 0.05).toFixed(2)} ${(cy + r * 0.42).toFixed(2)}" fill="none" stroke="${INK}" stroke-width="${(fs * 0.085).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
  let x = L.x0 + 2 * r + fs * 0.35;
  if (d.trat && String(d.trat).trim()) { o += `<text x="${x.toFixed(2)}" y="${base.toFixed(2)}">${esc(String(d.trat).trim())}</text>`; x += tw(String(d.trat).trim(), fs, true) + fs * 0.9; }
  // nepovinné linky za směrem, netučně v závorce: „Praha - Kladno (S5, R45)“
  const lk = String(d.linky || '').trim().replace(/^\((.*)\)$/, '$1'), lt = lk ? ' (' + lk + ')' : '';
  let size = fs; while (size > 5 && tw(t, size, true) + (lt ? tw(lt, size * 0.8) : 0) > L.x0 + L.w - x) size -= 0.2;
  size = +size.toFixed(2);
  o += `<text x="${x.toFixed(2)}" y="${base.toFixed(2)}" font-size="${size}">${esc(t)}${lt ? `<tspan font-weight="normal" font-size="${(size * 0.8).toFixed(2)}">${esc(lt)}</tspan>` : ''}</text></g>`;
  return o;
}

/* Rozvrží směr do bloků po max. 15 spojích a bloky do stránek */
function layoutDirection(d) {
  const blocks = [];
  for (let i = 0; i < Math.max(1, d.sloupce.length); i += L.maxCols) blocks.push(d.sloupce.slice(i, i + L.maxCols));
  const multi = new Set(d.sloupce.flatMap(c => c.spoje.filter(Boolean).map(s => s.dopravce))).size > 1;
  // u jednoho dopravce se zkratka tiskne jen u spojů „Vypsat na tabuli“ (kolečko pak stojí u dopravce, ne mezi značkami)
  return blocks.map(cols => buildBlock(d, cols, multi || (cols.some(c => c.spoje.some(s => s && isTabule(s))) ? 'tabule' : false)));
}
/* Ze / Do stanice ve výstupu: text se zalomí do více řádků místo zmenšování.
   Písmo je o 1 tištěný bod menší než časy, o 2 body jen když se do sloupce nevejde ani jedno slovo; delší slovo se rozdělí. */
function stLines(v) {
  const pt = FORMATS[fmt()].w / FORMATS.A3.w, w = L.colW - 3; // pt = tištěný bod v jednotkách šablony
  const words = String(v).trim().split(/\s+/).filter(Boolean);
  let sz = L.fs - 1 / pt;
  if (words.some(x => tw(x, sz) > w)) sz = L.fs - 2 / pt;
  const toks = [];
  for (const wd of words) {
    if (tw(wd, sz) <= w) { toks.push({ t: wd, sp: true }); continue; }
    wd.split(/(?<=[.\-–\/,])(?=\S)/).forEach((p, i) => {
      if (tw(p, sz) <= w) { toks.push({ t: p, sp: i === 0 }); return; }
      let cur = '', first = i === 0;
      for (const ch of p) { if (cur && tw(cur + ch + '-', sz) > w) { toks.push({ t: cur + '-', sp: first }); first = false; cur = ch; } else cur += ch; }
      if (cur) toks.push({ t: cur, sp: first });
    });
  }
  const lines = []; let line = '';
  for (const k of toks) { const n = line ? line + (k.sp ? ' ' : '') + k.t : k.t; if (line && tw(n, sz) > w) { lines.push(line); line = k.t; } else line = n; }
  if (line) lines.push(line);
  return { sz: +sz.toFixed(2), lines, lh: +(sz * 1.12).toFixed(2) };
}
function stRowH(cols, k) { const n = Math.max(1, ...cols.map(c => String(c[k] || '').trim() ? stLines(c[k]).lines.length : 1)); return n === 1 ? L.rowH : L.rowH + (n - 1) * stLines('x').lh; }
function buildBlock(d, cols, multi) {
  // vrací {h, draw(y)}
  const rows = [];
  const vis = visibleBands(d);
  vis.forEach((bi, vi) => {
    const b = d.pasma[bi];
    let nl = 1;
    cols.forEach((c, j) => { const s = c.spoje[bi]; if (s && showHeader(c, bi)) nl = Math.max(nl, 1 + headerLines(s).length); });
    rows.push({ k: 'hdr', bi, h: L.fs * 0.55 + nl * L.hdrLine + (multi ? L.fs * 0.6 : 0) });
    if (vi === 0 && cols.some(c => String(c.ze || '').trim())) rows.push({ k: 'ze', h: stRowH(cols, 'ze') });
    b.zastavky.forEach((z, zi) => rows.push({ k: 'st', bi, z, zi, h: L.rowH }));
    if (vi === vis.length - 1 && cols.some(c => String(c.do || '').trim())) rows.push({ k: 'do', h: stRowH(cols, 'do') });
  });
  const h = rows.reduce((a, r) => a + r.h, 0), hh = headingText(d) ? headH() : 0;
  return { h: h + hh, cols, draw: y0 => headingSVG(d, y0) + drawBlock(d, cols, rows, y0 + hh, h, multi) };
}
/* Pásma bez jediného času se netisknou (pokud má tabulka aspoň jedno vyplněné pásmo) */
function visibleBands(d) {
  const all = d.pasma.map((_, bi) => bi);
  const filled = all.filter(bi => d.sloupce.some(c => { const s = c.spoje[bi]; return s && Object.values(s.casy || {}).some(v => String(v).trim()); }));
  return filled.length ? filled : all;
}
function showHeader(c, bi) { const s = c.spoje[bi]; if (!s) return false; const p = bi > 0 ? c.spoje[bi - 1] : null; return !(p && p.cislo === s.cislo && p.typ === s.typ); }
function drawBlock(d, cols, rows, y0, H, multi) {
  const x0 = L.x0, xL = x0 + L.labelW, xR = x0 + L.w, fs = L.fs;
  const cx = j => xL + j * L.colW;
  let o = `<g font-family='${TFONT}' font-size="${fs}">`;
  let y = y0;
  const bandTop = [];
  for (const r of rows) {
    if (r.k === 'hdr') {
      bandTop.push(y);
      const b = d.pasma[r.bi];
      const hasBusInVlak = b.typ === 'vlak' && cols.some(c => c.spoje[r.bi]?.typ === 'bus');
      const lab = b.typ === 'bus' ? 'Bus' : hasBusInVlak ? 'Vlak/Bus' : 'Vlak';
      const by = y + L.hdrLine;
      o += `<text x="${x0 + L.kmW - 2}" y="${by}" text-anchor="end">km</text><text x="${x0 + L.kmW + 3}" y="${by}" font-size="${fitSize('Správa železnic, státní organizace', L.nameW + L.sideW - tw(lab, fs) - 9, fs)}">Správa železnic, státní organizace</text><text x="${xL - 3}" y="${by}" text-anchor="end">${lab}</text>`;
      cols.forEach((c, j) => {
        const s = c.spoje[r.bi]; if (!s || !showHeader(c, r.bi)) return;
        const col = spColor(s), right = cx(j) + L.colW - 2;
        let ly = by;
        let dx = cx(j) + 2;
        if (multi === true || (multi && isTabule(s))) { const ct = carrier(s.dopravce)?.zkratka || s.dopravce; o += `<text x="${dx}" y="${(y + L.fs * 0.75).toFixed(2)}" font-size="${(L.fs * 0.62).toFixed(2)}" fill="#555">${esc(ct)}</text>`; dx += tw(ct, L.fs * 0.62) + L.fs * 0.25; ly += L.fs * 0.6; }
        if (isTabule(s)) o += `<circle cx="${(dx + L.fs * 0.22).toFixed(2)}" cy="${(y + L.fs * 0.53).toFixed(2)}" r="${(L.fs * 0.22).toFixed(2)}" fill="${TABULE_GRAY}"/>`;
        o += `<text x="${right}" y="${ly}" text-anchor="end" font-weight="bold" fill="${col}" font-size="${fitSize(spTitle(s), L.colW - 3, fs, true)}">${esc(spTitle(s))}</text>`;
        headerLines(s).forEach((ln, i) => { o += drawTokens(ln, right, ly + (i + 1) * L.hdrLine, HS * fs, col); });
      });
      y += r.h;
      o += `<line x1="${x0}" x2="${xR}" y1="${y}" y2="${y}" stroke="#000" stroke-width="0.6"/>`;
    } else if (r.k === 'ze' || r.k === 'do') {
      o += `<rect x="${x0}" y="${y}" width="${L.w}" height="${r.h}" fill="${GRAY}"/>`;
      o += `<text x="${xL - 3}" y="${(y + L.rowH * 0.76).toFixed(2)}" text-anchor="end">${r.k === 'ze' ? 'Ze stanice' : 'Do stanice'}</text>`;
      cols.forEach((c, j) => { const v = String(c[r.k] || '').trim(); if (!v) return; const s = stLines(v); s.lines.forEach((ln, i) => { o += `<text x="${(cx(j) + 1.5).toFixed(2)}" y="${(y + L.rowH * 0.74 + i * s.lh).toFixed(2)}" font-size="${s.sz}">${esc(ln)}</text>`; }); });
      y += r.h;
      o += `<line x1="${x0}" x2="${xR}" y1="${y}" y2="${y}" stroke="#000" stroke-width="0.6"/>`;
    } else {
      const b = d.pasma[r.bi], z = r.z, bus = b.typ === 'bus';
      const tc = bus || z.nad ? RED : INK, base = y + r.h * 0.76;
      o += `<text x="${x0 + L.kmW - 2}" y="${base}" text-anchor="end" fill="${tc}">${esc(z.km)}</text>`;
      const trate = P.meta.trateUStanic !== false && z.trate ? z.trate : '';
      // název stanice v plné velikosti (zmenší se jen sám příliš dlouhý); čísla přestupních tratí se zmenší, případně zkrátí „…“
      const avail = L.nameW + L.sideW - 8;
      let nfs = fs; while (nfs > 5 && tw(z.nazev, nfs, z.tucne) > avail) nfs -= 0.2;
      let tr = trate, tfs = nfs; const room = () => avail - tw(z.nazev, nfs, z.tucne) - tw(' ', tfs);
      if (tr) {
        while (tfs > Math.max(4.5, nfs * 0.7) && tw(tr, tfs) > room()) tfs -= 0.2;
        if (tw(tr, tfs) > room()) { const parts = tr.split(/\s*,\s*/); while (parts.length > 1 && tw(parts.join(',') + '…', tfs) > room()) parts.pop(); tr = parts.join(',') + '…'; if (tw(tr, tfs) > room()) tr = ''; }
      }
      o += `<text x="${x0 + L.kmW + 3}" y="${base}" fill="${tc}" font-size="${nfs.toFixed(2)}"><tspan ${z.tucne ? 'font-weight="bold"' : ''}>${esc(z.nazev)}</tspan>${tr ? `<tspan${tfs !== nfs ? ` font-size="${tfs.toFixed(2)}"` : ''}> ${esc(tr)}</tspan>` : ''}</text>`;
      cols.forEach((c, j) => {
        const s = c.spoje[r.bi]; if (!s) return;
        const col = spColor(s), raw = s.casy[z.id] || '';
        const lx = cx(j) + L.colW - L.fs * 0.8;
        if (raw.trim() === '|' || (!raw && between(b, s, r.zi))) {
          if (s.typ === 'bus') o += `<line x1="${lx}" x2="${lx}" y1="${y}" y2="${y + r.h}" stroke="${lineColor(s)}" stroke-width="${(L.fs * 0.16).toFixed(2)}"/>`;
          else o += `<path d="${zig(lx, y, r.h)}" fill="none" stroke="${col}" stroke-width="0.6"/>`;
          return;
        }
        if (!raw) return;
        const f = fmtTime(raw);
        const bold = z.tucne && !bus, tfs = fitSize((f.flag ? '× ' : '') + f.t, L.colW - 3, fs, bold);
        o += `<text x="${cx(j) + L.colW - 2}" y="${base}" text-anchor="end" fill="${col}" font-size="${tfs}" ${bold ? 'font-weight="bold"' : ''}>${f.flag ? `<tspan font-size="${(tfs * 0.85).toFixed(2)}">${f.flag} </tspan>` : ''}${esc(f.t)}</text>`;
      });
      y += r.h;
      const next = b.zastavky[r.zi + 1];
      if (next && (r.zi + 1) % 3 === 0) o += `<line x1="${x0}" x2="${xR}" y1="${y}" y2="${y}" stroke="#000" stroke-width="0.4"/>`;
    }
  }
  // svislé čáry
  const vx = [x0, x0 + L.kmW, xL, ...cols.map((_, j) => cx(j + 1)), xR];
  o += [...new Set(vx.map(v => v.toFixed(2)))].map(v => `<line x1="${v}" x2="${v}" y1="${y0}" y2="${y0 + H}" stroke="#000" stroke-width="0.5"/>`).join('');
  // linky SŽ (navy) nahoře, mezi pásmy a dole
  // pruhy podle vzoru: modrá linka SŽ (1,45 pt) nad černou linkou (1,7 pt) na horním okraji bloku a mezi pásmy, dole černá + modrá
  const bar = (yy, h, c) => `<rect x="${x0}" y="${yy.toFixed(2)}" width="${L.w}" height="${h}" fill="${c}"/>`;
  bandTop.forEach((t, i) => {
    if (i === 0) o += bar(t - 1.45 - 0.25, 1.45, NAVY) + bar(t, 1.7, INK);
    else o += bar(t - 1.45, 2.9, INK) + bar(t - 1.45, 1.45, NAVY);
  });
  o += bar(y0 + H - 1.7, 1.7, INK) + bar(y0 + H + 0.25, 1.45, NAVY);
  return o + '</g>';
}
function between(b, s, zi) {
  if (s.typ !== 'bus') return false;
  let before = false, after = false;
  b.zastavky.forEach((z, i) => { const v = (s.casy[z.id] || '').trim(); if (!v) return; if (i < zi) before = true; if (i > zi) after = true; });
  return before && after;
}
function zig(x, y, h) { let p = `M${x} ${y}`; const n = Math.max(2, Math.round(h / (L.fs * 0.32))); for (let i = 1; i <= n; i++) p += ` L${x + (i % 2 ? 1 : -1) * L.fs * 0.13} ${(y + i * h / n).toFixed(2)}`; return p; }
function fitSize(t, w, fs, bold, fam) { let s = fs; while (s > 5 && tw(t, s, bold, fam) > w) s -= 0.2; return +s.toFixed(2); }

function uvodLines() {
  // odstavec, který se na řádek skoro vejde (do +8 %), se mírně zmenší místo zalomení – kvůli rozdílům šířky písma mezi počítači
  const t = P.meta.uvod ?? UVOD;
  return String(t).split(/\n/).flatMap(par => {
    par = par.trim(); if (!par) return [];
    const w = tw(par, 14, false, HFONT);
    if (w <= L.w) return [{ t: par, fs: 14 }];
    if (w <= L.w * 1.08) return [{ t: par, fs: +(14 * L.w / w).toFixed(2) }];
    return wrap(par, L.w, 14, HFONT).map(x => ({ t: x, fs: 14 }));
  });
}
function headerSVG() {
  const m = P.meta;
  const date = dateRange(m.od, m.do);
  const route = m.trasa || 'Místo/trasa výluky';
  // volitelný čas výluky: tiskne se jen vyplněný, mezi datem a místem s ikonou hodin; ikona a text místa se posunou doprava
  const cas = String(m.cas || '').trim();
  const casGap = 29; // ikona hodin + mezera
  const leftW = s => tw(date, s, true, HFONT) + (cas ? 12 * s / 20 + casGap * s / 20 + tw(cas, s, true, HFONT) : 0);
  let ds = 20; while (ds > 10 && leftW(ds) > (cas ? 470 : 365) - 82.2 - 4) ds -= 0.25;
  const dx = cas ? Math.max(0, 82.2 + leftW(ds) + 14 - PIN_X) : 0;
  const rs = Math.min(20, (() => { let s = 20; while (s > 9 && tw(route, s, true, HFONT) > L.x0 + L.w - 379.94 - dx) s -= 0.25; return s; })());
  const uvod = uvodLines();
  let o = `<g font-family='${HFONT}' font-size="14" fill="${NAVY}" letter-spacing="-0.14">${uvod.map((u, i) => `<text x="42.52" y="${(161.16 + i * 20.006).toFixed(2)}" font-size="${u.fs}">${esc(u.t)}</text>`).join('')}</g>`;
  o += `<g font-family='${HFONT}' font-weight="bold" fill="${NAVY}"><text x="82.2" y="127.32" font-size="${ds}">${esc(date)}</text>${cas ? (() => { const k = ds / 20, x0 = 82.2 + tw(date, ds, true, HFONT) + 12 * k, r = 8.2 * k, cx = x0 + r, cy = 127.32 - 7.1 * k; return `<g fill="none" stroke="#ec6707" stroke-width="${(2.1 * k).toFixed(2)}" stroke-linecap="round"><circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r.toFixed(2)}"/><path d="M${cx.toFixed(2)} ${(cy - r * 0.6).toFixed(2)} V${cy.toFixed(2)} L${(cx + r * 0.45).toFixed(2)} ${(cy + r * 0.3).toFixed(2)}"/></g><text x="${(x0 + casGap * k).toFixed(2)}" y="127.32" font-size="${ds}">${esc(cas)}</text>`; })() : ''}<text x="${(379.94 + dx).toFixed(2)}" y="126.56" font-size="${rs}">${esc(route)}</text></g>${dx ? `<g transform="translate(${dx.toFixed(2)},0)">${SZ_PIN}</g>` : SZ_PIN}`;
  // loga dopravců v rámečku vpravo nahoře
  const used = new Set(P.smery.flatMap(d => d.sloupce.flatMap(c => c.spoje.filter(Boolean).map(s => s.dopravce))));
  // loga v pořadí ze sekce Dopravci (▲▼); dokud nemá žádný spoj přiřazeného dopravce, tisknou se všichni dopravci projektu
  const list = P.dopravci.some(d => used.has(d.kod)) ? P.dopravci.filter(d => used.has(d.kod)) : P.dopravci;
  const bx = 597.4, by = 36.8, bw = 206.9, bh = 43.2, gap = 10, gapY = 5;
  // poměr stran: logo podle obrázku, bez loga text zkratky
  const items = list.map(d => ({ d, a: d.logo ? d.logo.w / d.logo.h : tw(d.zkratka || d.nazev, 10, true, HFONT) / 10 * 0.55 + 0.05 }));
  if (!items.length) return o;
  // vybere počet řádků (1–3), při kterém jsou loga největší; všechna loga mají stejnou výšku, řádky se zarovnají vpravo
  let best = null;
  for (let r = 1; r <= Math.min(3, items.length); r++) {
    const per = Math.ceil(items.length / r), rows = [];
    for (let i = 0; i < items.length; i += per) rows.push(items.slice(i, i + per));
    let h = (bh - gapY * (rows.length - 1)) / rows.length;
    for (const row of rows) h = Math.min(h, (bw - gap * (row.length - 1)) / row.reduce((s, it) => s + it.a, 0));
    if (!best || h > best.h + 0.5) best = { h, rows };
  }
  const { h: hh, rows } = best;
  const totalH = rows.length * hh + (rows.length - 1) * gapY;
  rows.forEach((row, ri) => {
    const y = by + (bh - totalH) / 2 + ri * (hh + gapY);
    let x = bx + bw - (row.reduce((s, it) => s + it.a * hh, 0) + gap * (row.length - 1));
    for (const it of row) {
      if (it.d.logo) o += `<image href="${it.d.logo.src}" x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${(it.a * hh).toFixed(2)}" height="${hh.toFixed(2)}" preserveAspectRatio="xMidYMid meet"/>`;
      else { const tt = it.d.zkratka || it.d.nazev; const fz = fitSize(tt, it.a * hh, hh * 0.55, true, HFONT); o += `<text x="${x.toFixed(2)}" y="${(y + hh * 0.5 + fz * 0.36).toFixed(2)}" font-family='${HFONT}' font-weight="bold" font-size="${fz}" fill="${NAVY}">${esc(tt)}</text>`; }
      x += it.a * hh + gap;
    }
  });
  return o;
}
function legendLines(d, cols) {
  const used = new Set(), car = new Set(); let na = false;
  (cols || d.sloupce).forEach(c => c.spoje.forEach(s => { if (!s) return; car.add(s.dopravce); if (isTabule(s)) used.add('tabule'); String(s.znacky || '').split(/\s+/).forEach(k => used.add(k)); if (s.typ === 'bus') used.add('bus'); if (Object.values(s.casy).some(v => /^[x×]/i.test(String(v).trim()))) na = true; }));
  // pořadí: tabule, značky podle katalogu, vlastní značky v pořadí použití
  const order = ['tabule', ...ZNACKY.map(z => z.k)];
  const keys = [...used].filter(Boolean).sort((a, b) => { const ia = order.indexOf(a), ib = order.indexOf(b); return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib); });
  const parts = keys.map(k => ({ k, t: k === 'tabule' ? 'spoj se vypisuje na informační tabuli pro cestující' : znPopis(k) })).filter(p => p.t);
  if (na) parts.push({ k: '×', t: 'zastavuje na znamení' });
  const anyUsed = P.dopravci.some(c => car.has(c.kod));
  const carriers = P.dopravci.filter(c => anyUsed ? car.has(c.kod) : true).map(c => `${c.zkratka || c.kod} – ${c.nazev}${c.kontakt ? ', ' + c.kontakt : ''}`);
  return { parts, carriers };
}
function legendSVG(d, y, cols, withNote = true) {
  const { parts, carriers } = legendLines(d, cols);
  if (!parts.length && !carriers.length && !(withNote && noteOf(d))) return { svg: '', h: 0 };
  const fs = L.fs * 1.05, lh = fs * 1.35;
  let o = `<g font-family='${TFONT}' font-size="${fs}" fill="#000">`;
  let x = L.x0, yy = y + lh;
  o += `<text x="${x}" y="${yy}" font-weight="bold">Vysvětlivky:</text>`; x += tw('Vysvětlivky:', fs, true) + 6;
  for (const p of parts) {
    const w = (p.k === 'tabule' ? fs * 1.4 : ICONS.includes(p.k) ? iconW(p.k, fs) + fs * 0.4 : tw(p.k, fs, true) + 3) + tw(p.t, fs) + fs * 1.4;
    if (x + w > L.x0 + L.w) { x = L.x0; yy += lh; }
    if (p.k === 'tabule') { o += `<circle cx="${(x + fs * 0.4).toFixed(2)}" cy="${(yy - fs * 0.33).toFixed(2)}" r="${(fs * 0.3).toFixed(2)}" fill="${TABULE_GRAY}"/>`; x += fs * 1.1; }
    else if (ICONS.includes(p.k)) { o += glyphSVG(p.k, x, yy, fs, p.k === 'bus' ? RED : INK); x += iconW(p.k, fs) + fs * 0.4; }
    else { o += `<text x="${x}" y="${yy}" font-weight="bold">${esc(p.k)}</text>`; x += tw(p.k, fs, true) + 3; }
    o += `<text x="${x}" y="${yy}">${esc(p.t)}</text>`; x += tw(p.t, fs) + fs * 1.4;
  }
  if (carriers.length) {
    const pre = 'Dopravce: ', lines = wrap(carriers.join(' · '), L.w - tw(pre, fs, true), fs);
    lines.forEach((ln, i) => { yy += lh; o += i === 0 ? `<text x="${L.x0}" y="${yy}"><tspan font-weight="bold">${pre}</tspan>${esc(ln)}</text>` : `<text x="${(L.x0 + tw(pre, fs, true)).toFixed(2)}" y="${yy}">${esc(ln)}</text>`; });
  }
  const pozn = withNote ? noteOf(d) : '';
  if (pozn) for (const para of String(pozn).split(/\n/)) for (const line of wrap(para, L.w, fs)) { yy += lh; o += `<text x="${L.x0}" y="${yy}">${esc(line)}</text>`; }
  return { svg: o + '</g>', h: yy - y + 4 };
}
function noteOf(d) { return d.vlastniPozn ? (d.poznamka || '') : (P.meta.poznamka || ''); }
function wrap(t, w, fs, fam) { const out = []; let line = ''; for (const word of String(t).split(/\s+/)) { const n = line ? line + ' ' + word : word; if (tw(n, fs, false, fam) > w && line) { out.push(line); line = word; } else line = n; } if (line) out.push(line); return out; }

function buildPages() {
  applyDensity();
  L.top = 199.2 + Math.max(0, uvodLines().length - 2) * 20.006;
  LINE_COLORS = new WeakMap(); P.smery.forEach(assignLineColors);
  syncMirrors();
  const pages = [];
  let body = '', y = L.top, first = true;
  const flush = () => { pages.push({ body }); body = ''; y = L.top; first = true; };
  // prázdné tabulky (směr bez spojů) se netisknou, pokud má projekt jinde nějaké spoje
  const smery = P.smery.some(s => s.sloupce.length) ? P.smery.filter(s => s.sloupce.length) : P.smery;
  for (const d of smery) {
    const blocks = layoutDirection(d);
    // vysvětlivky: pod poslední tabulkou směru, a když směr pokračuje na další stranu, i na konci strany (za značky z tabulek na ní)
    let acc = [];
    const emitLeg = last => { if (!acc.length) return; const lg = legendSVG(d, y + 2, acc, last); if (lg.h) { body += lg.svg; y += 2 + lg.h; } acc = []; };
    blocks.forEach((b, i) => {
      const last = i === blocks.length - 1;
      const gap = first ? 0 : (i === 0 ? 16 : 7.3);
      const legH = legendSVG(d, 0, [...acc, ...b.cols], last).h;
      if (!first && y + gap + b.h + legH + 6 > L.bottom) { emitLeg(false); flush(); }
      y += first ? 0 : gap;
      body += b.draw(y); y += b.h; first = false; acc.push(...b.cols);
    });
    emitLeg(true);
  }
  if (body || !pages.length) flush();
  return pages.map(p => pageSVG(p.body));
}
function pageSVG(body) {
  const demo = P.meta.ukazka ? `<text x="${L.x0 + L.w}" y="${L.bottom + 6}" text-anchor="end" font-family='${TFONT}' font-size="8" fill="${RED}">UKÁZKOVÁ DATA podle vzoru odboru komunikace SŽ – nejde o platný jízdní řád</text>` : '';
  const F = FORMATS[fmt()];
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${F.w}mm" height="${F.h}mm" viewBox="0 0 ${PAGE_W} ${PAGE_H}"><rect width="${PAGE_W}" height="${PAGE_H}" fill="#fff"/>${SZ_TPL_NOPIN}${headerSVG()}${body}${demo}</svg>`;
}

/* ============ Náhled ============ */
let pagesCache = [];
let rt;
function renderPreview() {
  clearTimeout(rt);
  rt = setTimeout(() => {
    try {
      pagesCache = buildPages();
      $('#pages').innerHTML = pagesCache.map((s, i) => `<div><div class="pagelabel">Strana ${i + 1} z ${pagesCache.length} · ${fmt()}</div><img alt="Náhled strany ${i + 1}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}"></div>`).join('');
    } catch (e) { console.error(e); msg('Náhled se nepodařilo vykreslit: ' + e.message); }
    persist();
  }, 150);
}

/* ============ Formulář výluky a dopravci ============ */
function renderMeta() {
  $('#fOd').value = P.meta.od || ''; $('#fDo').value = P.meta.do || '';
  $('#fTrasa').value = P.meta.trasa || ''; $('#fCas').value = P.meta.cas || ''; $('#fUvod').value = P.meta.uvod ?? UVOD;
  $('#fUkazka').checked = !!P.meta.ukazka;
  $('#fTrate').checked = P.meta.trateUStanic !== false;
}
[['#fOd', 'od'], ['#fDo', 'do'], ['#fCas', 'cas'], ['#fTrasa', 'trasa'], ['#fUvod', 'uvod']].forEach(([s, k]) => $(s).addEventListener('input', e => { P.meta[k] = e.target.value; renderPreview(); }));
$('#fUkazka').addEventListener('change', e => { P.meta.ukazka = e.target.checked; renderPreview(); });
$('#fTrate').addEventListener('change', e => { P.meta.trateUStanic = e.target.checked; renderPreview(); });
{ const dlist = $('#kjrStanice'); const frag = document.createDocumentFragment(); for (const o of KJR_STANICE) { const op = document.createElement('option'); op.value = o.n; frag.appendChild(op); } dlist.appendChild(frag); }

function renderCarriers() {
  $('#carriers').innerHTML = P.dopravci.map((d, i) => `<div class="carrier" data-i="${i}">
    <div>${d.logo ? `<img alt="logo" src="${esc(d.logo.src)}">` : '<span class="note">bez loga</span>'}</div>
    <div><label>Zkratka<input type="text" data-f="zkratka" value="${esc(d.zkratka || d.kod)}"></label></div>
    <div><label>Název a kontakt<input type="text" data-f="nazev" value="${esc(d.nazev)}"></label><input type="text" data-f="kontakt" placeholder="web, telefon" value="${esc(d.kontakt || '')}" style="margin-top:4px"></div>
    <div class="btns"><label class="filebtn" style="min-height:30px;padding:6px 9px;font-size:12px">Logo…<input type="file" accept="image/png,image/jpeg,image/svg+xml" data-logo="${i}"></label>${d.logo ? `<button class="small" data-nologo="${i}" title="Netisknout logo tohoto dopravce">Bez loga</button>` : (d.bezLoga && libLogo(d.zkratka || d.kod, d.nazev) ? `<button class="small" data-relogo="${i}" title="Vrátit logo z knihovny">Logo zpět</button>` : '')}<button class="small" data-up="${i}" title="Posunout výš (pořadí log vpravo nahoře)" ${i === 0 ? 'disabled' : ''}>▲</button><button class="small" data-down="${i}" title="Posunout níž" ${i === P.dopravci.length - 1 ? 'disabled' : ''}>▼</button><button class="small danger" data-del="${i}">Odebrat</button></div>
  </div>`).join('');
}
$('#carriers').addEventListener('input', e => {
  const f = e.target.dataset.f; if (!f) return; const i = +e.target.closest('.carrier').dataset.i; const d = P.dopravci[i]; d[f] = e.target.value;
  if ((f === 'zkratka' || f === 'nazev') && !d.bezLoga && (!d.logo || d.logo.lib)) {
    const lg = libLogo(d.zkratka || d.kod, d.nazev) || null;
    if (lg !== d.logo) { d.logo = lg; const box = e.target.closest('.carrier').firstElementChild; box.innerHTML = lg ? `<img alt="logo" src="${esc(lg.src)}">` : '<span class="note">bez loga</span>'; }
  }
  renderPreview(); renderEditor();
});
$('#carriers').addEventListener('change', e => {
  const i = e.target.dataset.logo; if (i == null || !e.target.files[0]) return;
  const r = new FileReader(); r.onload = () => { const img = new Image(); img.onload = () => { const lg = { src: r.result, w: img.naturalWidth || 300, h: img.naturalHeight || 100 }; P.dopravci[+i].logo = lg; P.dopravci[+i].bezLoga = false; rememberLogo(P.dopravci[+i].zkratka, lg); renderCarriers(); renderPreview(); msg(`Logo dopravce ${P.dopravci[+i].zkratka} je uložené v knihovně tohoto prohlížeče a příště se doplní samo.`); }; img.src = r.result; }; r.readAsDataURL(e.target.files[0]);
});
$('#carriers').addEventListener('click', e => {
  if (e.target.dataset.nologo != null) { const d = P.dopravci[+e.target.dataset.nologo]; d.logo = null; d.bezLoga = true; renderCarriers(); renderPreview(); return; }
  if (e.target.dataset.relogo != null) { const d = P.dopravci[+e.target.dataset.relogo]; d.bezLoga = false; d.logo = libLogo(d.zkratka || d.kod, d.nazev); renderCarriers(); renderPreview(); return; }
  const mv = e.target.dataset.up ?? e.target.dataset.down;
  if (mv != null) { const a = +mv, b = a + (e.target.dataset.up != null ? -1 : 1); if (b < 0 || b >= P.dopravci.length) return; [P.dopravci[a], P.dopravci[b]] = [P.dopravci[b], P.dopravci[a]]; renderCarriers(); renderPreview(); return; }
  const i = e.target.dataset.del; if (i == null) return;
  const k = P.dopravci[+i].kod;
  if (P.smery.some(d => d.sloupce.some(c => c.spoje.some(s => s?.dopravce === k)))) { msg('Dopravce má v tabulce spoje. Nejdřív je odeberte nebo přeřaďte jinému dopravci.'); return; }
  P.dopravci.splice(+i, 1); renderCarriers(); renderEditor(); renderPreview();
});
$('#selCar').innerHTML = '<option value="">+ Přidat dopravce ze seznamu KJŘ…</option>' + KJR_DOPRAVCI.map(d => `<option value="${esc(d.zkratka)}">${esc(d.zkratka)} – ${esc(d.nazev)}</option>`).join('') + '<option value="*">Jiný dopravce (vyplním ručně)</option>';
$('#selCar').addEventListener('change', e => {
  const v = e.target.value; e.target.value = ''; if (!v) return;
  if (v === '*') { const kod = 'D' + (P.dopravci.length + 1); P.dopravci.push({ kod, zkratka: kod, nazev: 'Nový dopravce', kontakt: '', logo: null }); }
  else if (P.dopravci.some(d => d.zkratka === v)) { msg(`Dopravce ${v} už v projektu je.`); return; }
  else P.dopravci.push(carrierFromList(v));
  // spoje zadané dřív, než byl v projektu nějaký dopravce, dostanou prvního přidaného dopravce
  const k0 = P.dopravci[0].kod; P.smery.forEach(d => d.sloupce.forEach(c => c.spoje.forEach(s => { if (s && !s.dopravce) s.dopravce = k0; })));
  renderCarriers(); renderEditor(); renderPreview();
});

/* ============ Editor tabulky ============ */
function dirLabel(d, i) { if (i === 0) return 'Směr TAM'; if (d.zrcadlo || (i === 1 && P.smery.length === 2)) return 'Směr ZPĚT'; return 'Směr ' + (i + 1); }
function renderTabs() {
  $('#dirTabs').innerHTML = P.smery.map((d, i) => `<button class="small" aria-pressed="${i === cur}" data-dir="${i}"><b>${esc(dirLabel(d, i))}</b>${headingText(d) ? ' · ' + esc(headingText(d)) : ''}</button>`).join('') + (dir()?.zrcadlo ? `<span class="note">Zastávky se přebírají ze směru TAM v obráceném pořadí. Změna zastávky zde směry rozpojí.</span>` : '');
}
/* Poznámka pod tabulkou: ve výchozím stavu společná pro všechny směry, lze ji pro směr rozvázat */
function renderNote() {
  const d = dir(); if (!d) return;
  const own = !!d.vlastniPozn;
  $('#fPozn').value = own ? (d.poznamka || '') : (P.meta.poznamka || '');
  $('#fPoznVlastni').checked = own;
  $('#poznInfo').textContent = P.smery.length < 2 ? 'Text se tiskne pod tabulkou. Přidáte-li další směr, poznámka se k němu zkopíruje.' : own ? 'Vlastní poznámka jen pro tento směr.' : 'Společná poznámka – stejný text se tiskne pod tabulkami všech směrů, které nemají vlastní.';
}
$('#fPozn').addEventListener('input', e => { const d = dir(); if (d.vlastniPozn) d.poznamka = e.target.value; else P.meta.poznamka = e.target.value; renderPreview(); });
$('#fPoznVlastni').addEventListener('change', e => { const d = dir(); if (e.target.checked) { d.vlastniPozn = true; d.poznamka = P.meta.poznamka || ''; } else { d.vlastniPozn = false; } renderNote(); renderPreview(); });
$('#dirTabs').addEventListener('click', e => { const i = e.target.dataset.dir; if (i == null) return; cur = +i; renderTabs(); renderEditor(); });

function renderEditor() {
  const d = dir(); if (!d) { $('#ed').innerHTML = ''; return; }
  assignLineColors(d);
  const n = d.sloupce.length;
  const carOpts = sel => P.dopravci.map(c => `<option value="${esc(c.kod)}" ${c.kod === sel ? 'selected' : ''}>${esc(c.zkratka || c.kod)}</option>`).join('');
  renderNote();
  syncMirrors();
  let h = `<tr><th colspan="3" class="stk stkend"><div class="nm"><span class="dirlab">Směr</span><input type="text" data-dirtrat value="${esc(d.trat || '')}" placeholder="č. tratě" title="Číslo tratě v nadpisu tabulky (nepovinné)" style="width:70px;border-right:1px dashed var(--line)"><input type="text" data-dirname value="${esc(d.nazev)}" placeholder="${esc(headingText(d) || 'odkud - kam')}" title="Směr = nadpis tabulky „odkud - kam“. Prázdné = první a poslední stanice."><input type="text" data-dirlinky value="${esc(d.linky || '')}" placeholder="linky (nepovinné)" title="Linky za směrem, tisknou se netučně v závorce, např. S5 Praha – Kladno, R45" style="width:150px;border-left:1px dashed var(--line)"></div></th>${d.sloupce.map((c, j) => `<th><div class="ops"><button class="small" data-mv="${j}:-1" title="Posunout vlevo">◀</button><button class="small" data-mv="${j}:1" title="Posunout vpravo">▶</button><button class="small" data-dup="${j}:0" title="Kopírovat spoj vlevo (vznikne kopie, kterou přepíšete)">⧉◀</button><button class="small" data-dup="${j}:1" title="Kopírovat spoj vpravo (vznikne kopie, kterou přepíšete)">▶⧉</button><button class="small danger" data-delcol="${j}" title="Smazat sloupec">✕</button></div></th>`).join('')}</tr>`;
  h += `<tr class="chain"><th colspan="3" class="stk stkend">Ze stanice (výchozí stanice spoje)</th>${d.sloupce.map((c, j) => `<td><input type="text" data-chain="${j}:ze" value="${esc(c.ze)}"></td>`).join('')}</tr>`;
  d.pasma.forEach((b, bi) => {
    h += `<tr class="band ${b.typ}"><th colspan="${3 + n}" class="bandth"><div class="bandin">Pásmo ${bi + 1}: <select data-btyp="${bi}" style="width:auto;display:inline-block;padding:2px 4px"><option value="vlak" ${b.typ === 'vlak' ? 'selected' : ''}>vlak</option><option value="bus" ${b.typ === 'bus' ? 'selected' : ''}>náhradní autobusová doprava</option></select> <label style="display:inline;color:inherit">trať č. <input type="text" data-btrat="${bi}" value="${esc(b.trat || '')}" style="width:70px;display:inline-block;padding:2px 4px"></label> <button class="small" data-addst="${bi}">+ zastávka</button> <button class="small danger" data-delband="${bi}">smazat pásmo</button></div></th></tr>`;
    const attr = (label, f, cell) => `<tr class="attr"><th colspan="3" class="stk stkend">${label}</th>${d.sloupce.map((c, j) => { const s = c.spoje[bi]; return `<td>${cell(s, j)}</td>`; }).join('')}</tr>`;
    h += attr('Dopravce', 'dopravce', (s, j) => `<select data-sp="${j}:${bi}:dopravce"><option value="">—</option>${carOpts(s?.dopravce)}</select>`);
    h += attr('Vlak / bus', 'typ', (s, j) => `<select data-sp="${j}:${bi}:typ"><option value="">—</option><option ${s?.typ === 'vlak' ? 'selected' : ''} value="vlak">vlak</option><option ${s?.typ === 'bus' ? 'selected' : ''} value="bus">bus</option></select>`);
    const druhLabel = b.typ === 'bus' ? 'Označení spoje (volí dopravce)' : 'Druh (Os, Sp, R, …)';
    for (const [label, f] of [[druhLabel, 'druh'], ['Číslo spoje', 'cislo']]) h += attr(label, f, (s, j) => `<input type="text" data-sp="${j}:${bi}:${f}" value="${esc(s?.[f] || '')}">`);
    h += attr('Značky (klikněte)', 'znacky', (s, j) => `<div class="zn"><input type="text" data-sp="${j}:${bi}:znacky" value="${esc(s?.znacky || '')}" title="Klikněte pro výběr značek; lze psát i ručně, oddělené mezerou"><button class="small" data-znpick="${j}:${bi}" title="Vybrat značky" aria-label="Vybrat značky">▾</button></div>`);
    h += attr('Vypsat na tabuli', 'tabule', (s, j) => `<select data-sp="${j}:${bi}:tabule" title="Spoj se vypisuje na informační (odjezdové) tabuli; v hlavičce spoje se vytiskne šedé kolečko"><option value="" ${isTabule(s) ? '' : 'selected'}>NE</option><option value="ano" ${isTabule(s) ? 'selected' : ''}>ANO</option></select>`);
    h += attr('Barva čísla a časů', 'barva', (s, j) => `<input type="color" data-sp="${j}:${bi}:barva" value="${s ? (s.barva || spColor(s)) : '#000000'}">`);
    h += attr('Barva čáry linky (NAD)', 'cara', (s, j) => s && s.typ === 'bus' ? `<input type="color" data-sp="${j}:${bi}:cara" value="${lineColor(s)}">` : '');
    b.zastavky.forEach((z, zi) => {
      h += `<tr class="${b.typ === 'bus' ? 'busstop' : ''}"><td class="km stk"><input type="text" data-st="${bi}:${zi}:km" value="${esc(z.km)}" aria-label="km"></td><td class="nm stk"><div class="nm"><input type="text" ${b.typ === 'bus' ? 'data-bus autocomplete="off"' : 'list="kjrStanice"'} data-st="${bi}:${zi}:nazev" value="${esc(z.nazev)}" placeholder="${b.typ === 'bus' ? 'zastávka NAD (nabídka z CIS JŘ)' : 'název stanice'}" aria-label="zastávka"><input type="text" class="tr" data-st="${bi}:${zi}:trate" value="${esc(z.trate || '')}" placeholder="tratě" aria-label="přestupní tratě"></div></td><td class="op3 stk stkend"><div class="ops"><label title="tučně (hlavní stanice)"><input type="checkbox" data-st="${bi}:${zi}:tucne" ${z.tucne ? 'checked' : ''}>B</label><label title="zastávka NAD (červeně)"><input type="checkbox" data-st="${bi}:${zi}:nad" ${z.nad ? 'checked' : ''}>N</label><button class="small danger" data-delst="${bi}:${zi}" title="Smazat zastávku">✕</button></div></td>${d.sloupce.map((c, j) => `<td class="t"><input type="text" data-t="${j}:${bi}:${zi}" value="${esc(c.spoje[bi]?.casy[z.id] || '')}"></td>`).join('')}</tr>`;
    });
  });
  h += `<tr class="chain"><th colspan="3" class="stk stkend">Do stanice (cílová stanice spoje)</th>${d.sloupce.map((c, j) => `<td><input type="text" data-chain="${j}:do" value="${esc(c.do)}"></td>`).join('')}</tr>`;
  $('#ed').innerHTML = h;
  edLayout();
}
// Ukotvení stanic: odsazení 2. a 3. sloupce podle skutečné šířky; horní posuvník kopíruje spodní
function edLayout() {
  const ed = $('#ed'), sc = $('#edScroll'), top = $('#edTop');
  ed.classList.toggle('compact', sc.clientWidth < 900);
  const km = ed.querySelector('td.km'), nm = ed.querySelector('td.nm'), op = ed.querySelector('td.op3');
  if (km && nm) { const l1 = km.offsetWidth, l2 = l1 + nm.offsetWidth; ed.style.setProperty('--l1', l1 + 'px'); ed.style.setProperty('--l2', l2 + 'px'); sc.style.setProperty('--l3', (l2 + (op ? op.offsetWidth : 0)) + 'px'); }
  else { const th = ed.querySelector('th.stk'); sc.style.setProperty('--l3', (th ? th.offsetWidth : 0) + 'px'); }
  top.firstElementChild.style.width = sc.scrollWidth + 'px';
  top.hidden = sc.scrollWidth <= sc.clientWidth + 1;
  if (!top.hidden) top.scrollLeft = sc.scrollLeft;
}
{
  let lock = false;
  const sc = $('#edScroll'), top = $('#edTop');
  const sync = (a, b) => () => { if (lock) { lock = false; return; } if (b.scrollLeft !== a.scrollLeft) { lock = true; b.scrollLeft = a.scrollLeft; } };
  sc.addEventListener('scroll', sync(sc, top)); top.addEventListener('scroll', sync(top, sc));
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => edLayout()); ro.observe(sc); ro.observe($('#ed')); } else addEventListener('resize', edLayout);
}
function detach(d) { if (!d.zrcadlo) return; delete d.zrcadlo; d.pasma.forEach(b => { delete b.src; b.zastavky.forEach(z => delete z.src); }); renderTabs(); msg('Směr ZPĚT je teď samostatný: zastávky se už nepřebírají ze směru TAM.'); }
function ensureSp(c, bi) { const d = dir(); return c.spoje[bi] ||= { typ: d.pasma[bi].typ, druh: '', cislo: '', dopravce: P.dopravci[0]?.kod || '', znacky: d.pasma[bi].typ === 'bus' ? 'bus' : '', barva: '', casy: {} }; }
function cleanSp(c, bi) { const s = c.spoje[bi]; if (s && !s.cislo && !s.druh && !Object.values(s.casy).some(v => v)) c.spoje[bi] = null; }
$('#ed').addEventListener('input', e => {
  const t = e.target, d = dir();
  if (t.dataset.dirname != null) { d.nazev = t.value; renderTabs(); }
  else if (t.dataset.dirtrat != null) { d.trat = t.value; }
  else if (t.dataset.dirlinky != null) { d.linky = t.value; }
  else if (t.dataset.btrat) { d.pasma[+t.dataset.btrat].trat = t.value; return; }
  else if (t.dataset.chain) { const [j, f] = t.dataset.chain.split(':'); d.sloupce[+j][f] = t.value; }
  else if (t.dataset.sp) { const [j, bi, f] = t.dataset.sp.split(':'); const c = d.sloupce[+j]; const s = ensureSp(c, +bi); s[f] = t.value; if (f === 'typ' && !t.value) c.spoje[+bi] = null; }
  else if (t.dataset.st) { detach(d); const [bi, zi, f] = t.dataset.st.split(':'); const z = d.pasma[+bi].zastavky[+zi]; z[f] = (f === 'tucne' || f === 'nad') ? t.checked : t.value;
    if (f === 'nazev') { const at = autoTrate(t.value, d.pasma[+bi].trat); if (at != null && !z.trate) { z.trate = at; const ti = t.parentElement.querySelector('.tr'); if (ti) ti.value = at; } } }
  else if (t.dataset.t) { const [j, bi, zi] = t.dataset.t.split(':').map(Number); const c = d.sloupce[j]; const z = d.pasma[bi].zastavky[zi]; const s = ensureSp(c, bi); if (t.value.trim()) s.casy[z.id] = t.value.trim(); else delete s.casy[z.id]; cleanSp(c, bi); }
  else return;
  renderPreview();
});
$('#ed').addEventListener('change', e => {
  const t = e.target, d = dir();
  if (t.dataset.btyp) { detach(d); d.pasma[+t.dataset.btyp].typ = t.value; renderEditor(); renderPreview(); }
  else if (t.type === 'checkbox' || t.tagName === 'SELECT' || t.type === 'color') renderPreview();
});
$('#ed').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return; const d = dir();
  if (t.dataset.delcol) { d.sloupce.splice(+t.dataset.delcol, 1); }
  else if (t.dataset.dup) { const [j, k] = t.dataset.dup.split(':').map(Number); const c = JSON.parse(JSON.stringify(d.sloupce[j])); c.id = uid('c'); d.sloupce.splice(j + k, 0, c); msg('Spoj zkopírován ' + (k ? 'vpravo' : 'vlevo') + '. Přepište číslo a časy kopie.'); }
  else if (t.dataset.mv) { const [j, k] = t.dataset.mv.split(':').map(Number); const to = j + k; if (to < 0 || to >= d.sloupce.length) return; const [c] = d.sloupce.splice(j, 1); d.sloupce.splice(to, 0, c); }
  else if (t.dataset.addst) { detach(d); d.pasma[+t.dataset.addst].zastavky.push({ id: uid('z'), km: '', nazev: '', tucne: false, nad: d.pasma[+t.dataset.addst].typ === 'bus' }); }
  else if (t.dataset.delst) { detach(d); const [bi, zi] = t.dataset.delst.split(':').map(Number); const [z] = d.pasma[bi].zastavky.splice(zi, 1); d.sloupce.forEach(c => { if (c.spoje[bi]) delete c.spoje[bi].casy[z.id]; }); }
  else if (t.dataset.delband) { detach(d); const bi = +t.dataset.delband; if (d.pasma.length <= 1) { msg('Směr musí mít alespoň jedno pásmo.'); return; } d.pasma.splice(bi, 1); d.sloupce.forEach(c => c.spoje.splice(bi, 1)); }
  else return;
  renderEditor(); renderPreview();
});
$('#btnAddCol').onclick = () => { const d = dir(); d.sloupce.push({ id: uid('c'), ze: '', do: '', spoje: d.pasma.map(() => null) }); renderEditor(); renderPreview(); };
$('#btnAddBand').onclick = () => { const d = dir(); detach(d); d.pasma.push({ id: uid('p'), typ: 'vlak', zastavky: [{ id: uid('z'), km: '', nazev: '', tucne: false }] }); d.sloupce.forEach(c => c.spoje.push(null)); renderEditor(); renderPreview(); };
$('#btnSort').onclick = () => { sortCols(dir()); renderEditor(); renderPreview(); msg('Spoje seřazeny podle prvního času.'); };
$('#btnAddDir').onclick = () => { P.smery.push({ id: uid('s'), nazev: '', trat: dir()?.trat || '', poznamka: '', vlastniPozn: false, pasma: [{ id: uid('p'), typ: 'vlak', zastavky: [{ id: uid('z'), km: '', nazev: '', tucne: false }] }], sloupce: [] }); cur = P.smery.length - 1; renderTabs(); renderEditor(); renderPreview(); };
$('#btnAddBack').onclick = () => { const src = dir(); const src0 = src.zrcadlo ? P.smery.find(x => x.id === src.zrcadlo) || src : src; const m = mirrorOf(src0); P.smery.splice(P.smery.indexOf(src) + 1, 0, m); syncMirrors(); cur = P.smery.indexOf(m); renderTabs(); renderEditor(); renderPreview(); msg('Přidán směr ZPĚT. Zastávky se převzaly v obráceném pořadí, doplňte spoje.'); };
$('#btnDelDir').onclick = () => { if (P.smery.length <= 1) { msg('Projekt musí mít alespoň jeden směr.'); return; } if (!$('#btnDelDir').dataset.armed) { $('#btnDelDir').dataset.armed = 1; $('#btnDelDir').textContent = 'Opravdu smazat?'; setTimeout(() => { delete $('#btnDelDir').dataset.armed; $('#btnDelDir').textContent = 'Smazat směr'; }, 4000); return; } P.smery.splice(cur, 1); cur = 0; delete $('#btnDelDir').dataset.armed; $('#btnDelDir').textContent = 'Smazat směr'; renderTabs(); renderEditor(); renderPreview(); };

/* ============ Nový projekt, ukázka, obnovení ============ */
function armed(btn, label, fn) {
  if (!btn.dataset.armed) { btn.dataset.armed = 1; const o = btn.textContent; btn.textContent = 'Opravdu? Neuložené změny se ztratí'; setTimeout(() => { delete btn.dataset.armed; btn.textContent = o; }, 4000); return; }
  delete btn.dataset.armed; btn.textContent = label; fn();
}
$('#btnNew').onclick = e => armed(e.currentTarget, 'Vynulovat formulář', () => { P = emptyProject2(); cur = 0; jrReset(); renderAll(); msg('Formulář je vynulovaný, můžete začít nový projekt.'); });
$('#btnDemo').onclick = e => armed(e.currentTarget, 'Ukázka', () => { P = demoProject2(); cur = 0; renderAll(); msg('Načtena ukázková data Hradec Králové – Jaroměř.'); });
if (SAVED) $('#btnRestore').hidden = false;
$('#btnRestore').onclick = () => { if (!SAVED) return; P = SAVED; SAVED = null; cur = 0; $('#btnRestore').hidden = true; renderAll(); msg('Obnoven naposledy rozpracovaný projekt.'); };

/* ============ Ukázka sloučení: druhý (fiktivní) dopravce ============ */
$('#btnDemoMerge').onclick = () => {
  if (!P.meta.ukazka) { msg('Ukázka sloučení funguje nad ukázkovými daty. Nejdřív klikněte na „Ukázka“.'); return; }
  if (!P.dopravci.find(d => d.kod === 'UKZ')) P.dopravci.push({ kod: 'UKZ', zkratka: 'UKÁZKA', nazev: 'Ukázkový dopravce (fiktivní)', kontakt: 'tel. 555 000 000', logo: null });
  const rows = [
    ['pasmo', 'km', 'zastavka', 'spoj 1', 'spoj 2'],
    ['', '', '#smer', dir().nazev],
    ['bus', '', '#dopravce', 'UKZ', 'UKZ'], ['bus', '', '#typ', 'bus', 'bus'], ['bus', '', '#druh', 'P', 'P'], ['bus', '', '#cislo', '700101', '700103'], ['bus', '', '#znacky', 'bus vozik', 'bus vozik'], ['bus', '', '#barva', '#7a2d8f', '#7a2d8f'],
    ['bus', '', '*Hradec Králové hl. n. zastávka MHD „F“', '7:45', '9:45'], ['bus', '32', 'Smiřice ŽST', '8:02', '10:02'], ['bus', '39', '*Jaroměř ŽST', '8:15', '10:15'],
  ];
  // pásmo 1 (vlak) prázdné, aby autobusy padly do pásma NAD
  const d = rowsToDirection([['vlak', '', 'Hradec Králové hl. n.'], ...rows.slice(1)], 'UKZ');
  d.pasma[0].zastavky = []; // jen zarovnání pásem
  const r = mergeDirection(d);
  renderCarriers(); renderTabs(); renderEditor(); renderPreview();
  msg(`Přidány ${r.spoju} spoje fiktivního dopravce, zařazené podle času mezi spoje ČD. V záhlaví přibylo jeho označení.`);
};

/* ============ Soubory: import, uložení, šablona, PDF ============ */
let dl = null;
(async () => { try { dl = await window.claude?.use?.('downloads'); } catch (e) { dl = null; } })();
const inSandbox = !!window.claude;
if (!inSandbox) $('#btnPrint').hidden = false;
async function saveFile(filename, data, mime) {
  if (dl) { try { await dl.save({ filename, data }); return true; } catch (e) { if (e?.code === 'declined') return false; msg('Soubor se nepodařilo uložit: ' + (e?.message || e?.code)); return false; } }
  if (inSandbox) { msg('Ukládání souborů tady není dostupné. Otevřete aplikaci jako samostatný soubor HTML.'); return false; }
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); return true;
}
const slug = s => norm(s).replace(/ /g, '-') || 'vyluka';
$('#btnSave').onclick = () => saveFile(`vyluka-${slug(P.meta.trasa)}.json`, JSON.stringify(P, null, 1), 'application/json');
$('#btnTpl').onclick = () => {
  const d = dir();
  const tpl = { ...d, sloupce: [{ id: 'x', ze: '', do: '', spoje: d.pasma.map(b => ({ typ: b.typ, druh: '', cislo: '', dopravce: '', znacky: b.typ === 'bus' ? 'bus' : '', barva: '', casy: {} })) }] };
  const rows = directionToRows(tpl);
  if (window.XLSX) {
    const wb = XLSX.utils.book_new(); const ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols'] = [{ wch: 7 }, { wch: 5 }, { wch: 44 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Směr 1');
    const help = [['Jak vyplnit šablonu výlukového JŘ'], ['Každý sloupec vpravo od „zastavka“ je jeden spoj (vlak nebo autobus NAD). Přidávejte sloupce doprava.'], ['Řádky začínající # jsou vlastnosti spoje: #dopravce (zkratka), #typ (vlak/bus), #druh (vlak: Os, Sp, R, …; autobus: označení spoje podle dopravce, např. P, J, Z), #cislo, #znacky (1.2. vozik kolo bus bistro R D), #tabule (ano = spoj se vypisuje na informační tabuli), #barva (#RRGGBB).'], ['Nahoře: #smer = nadpis tabulky (odkud - kam), #trat = číslo tratě v nadpisu; dole #poznamka = vlastní poznámka pod tabulkou tohoto směru.'], ['Časy pište 8:05; na znamení x8:47; projíždí |.'], ['Vlastní značka dnů provozu: do #znacky napište např. 90 a pod tabulku přidejte řádek #vysvetlivka; 90; jede dne 3. 12. 2026 (značka do sloupce spoj 1, vysvětlení do spoj 2).'], ['Hvězdička před názvem zastávky = tučně (hlavní stanice), vykřičník = zastávka NAD (červeně) i v pásmu vlaku.'], ['Druhý směr dejte na další list.']];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(help), 'Návod');
    const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
    saveFile(`sablona-vyluky-${slug(P.meta.trasa)}.xlsx`, new Blob([buf]), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  } else saveFile(`sablona-vyluky-${slug(P.meta.trasa)}.csv`, rowsToCSV(rows), 'text/csv');
};
$('#fileIn').addEventListener('change', async e => {
  const files = [...e.target.files]; e.target.value = '';
  let added = 0, dirs = 0, cleared = false; const pdfs = [], imgs = [];
  // nový (prázdný) projekt: importovaná šablona nahradí výchozí prázdné tabulky Směr TAM / ZPĚT, nepřidá se za ně
  const fresh = P.smery.every(s => !s.sloupce.length && s.pasma.every(b => b.zastavky.every(z => !z.nazev)));
  for (const f of files) {
    try {
      const ext = f.name.split('.').pop().toLowerCase();
      if (ext === 'pdf') { pdfs.push(f); continue; }
      if (/^(png|jpe?g|gif|webp|bmp|tiff?|heic)$/.test(ext)) { imgs.push(f.name); continue; }
      if (ext === 'json') { const j = JSON.parse(await f.text()); if (!j.smery) throw new Error('není to projekt výluky'); P = j; cur = 0; msg(`Načten projekt ${f.name}.`); continue; }
      let sheets = [];
      if (ext === 'csv' || ext === 'txt') sheets = [parseCSV(await f.text())];
      else { if (!window.XLSX) throw new Error('knihovna pro XLSX se nenačetla'); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' }); sheets = wb.SheetNames.filter(n => norm(n) !== 'navod').map(n => XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '' })); }
      for (const rows of sheets) {
        const d = rowsToDirection(rows, ''); if (!d.sloupce.length) continue;
        if (d.vysvetlivky) { P.meta.znacky = { ...(P.meta.znacky || {}), ...d.vysvetlivky }; delete d.vysvetlivky; }
        if (fresh && !cleared) { P.smery = []; cur = 0; cleared = true; }
        const r = fresh && !d.nazev ? (P.smery.push(d), { spoju: d.sloupce.length }) : mergeDirection(d); added += r.spoju; dirs++;
      }
    } catch (err) { msg(`Soubor ${f.name} se nepodařilo načíst: ${err.message}`); return; }
  }
  if (dirs) msg(`Importováno ${added} spojů. Spoje jsou zařazené podle času mezi existující; zkontrolujte náhled.`);
  if (imgs.length) msg(`${imgs.join(', ')}: jízdní řád je obrázek, aplikace z něj data nepřečte. Požádejte dopravce o PDF s textem nebo vyplněnou šablonu XLSX (tlačítko „Šablona pro dopravce“), případně spoje opište ručně.`);
  if (dirs || files.length > pdfs.length) renderAll();
  if (pdfs.length) openPdfImport(pdfs);
});
/* ============ Import PDF od dopravců ============
   PDF se čte přímo v prohlížeči (PDF.js). Z textové vrstvy se poskládají řádky a sloupce,
   časy se přiřadí ke stanicím a spojům. Výsledek jde před převzetím ručně opravit. */
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
let pdfjsP = null;
function loadPdfJs() {
  return pdfjsP ||= new Promise((ok, ko) => {
    if (window.pdfjsLib) { pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; return ok(pdfjsLib); }
    const s = document.createElement('script'); s.src = PDFJS + 'pdf.min.js';
    s.onload = () => { if (!window.pdfjsLib) { pdfjsP = null; return ko(new Error('knihovna PDF.js se nenačetla')); } pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; ok(pdfjsLib); };
    s.onerror = () => { pdfjsP = null; ko(new Error('knihovnu pro čtení PDF se nepodařilo stáhnout (připojení k internetu?)')); };
    document.head.appendChild(s);
  });
}
const median = a => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[b.length >> 1]; };
const TIME_RE = /^[x×]?(?:[01]?\d|2[0-4])[:.][0-5]\d$/i; // jen platné časy 0:00–24:59 (ne „88:00“)
const isTimeTok = s => TIME_RE.test(s) || s === '|';
const NUM_RE = /^(\d{3,6})[¹²³⁴⁵⁶⁷⁸⁹⁰]*$/; // číslo spoje, případně s odkazem na poznámku („17552¹“)
const COLLAB_RE = /^(tarifní|pásmo|zóna|km|vlak|spoj|číslo)$/i; // popisky sloupců vlevo v řádku s čísly spojů
const DRUH_RE = /^(Os|Sp|R|Rx|Ex|EC|IC|EN|NJ|RJ|rj|LE|AEx|SC|Bus|NAD|P|J|Z|L|S\d{1,2}|R\d{1,2}|U\d{1,2})$/;
/* Symbolová písma v PDF dopravců: soukromé kódy znaků → kódy značek aplikace.
   Timetable = písmo ČD, SenaKJR = písmo KJŘ (kódy podle podkladu „Obecné poznámky KJŘ“). */
const PUA_FONTS = {
  timetable: { F044: '×', F048: 'vozik', F04B: '|', F078: 'vlak', F07A: 'bus' },
  senakjr: { F0A5: '1.', F0A6: '2.', F062: 'luzko', F079: 'lehatko', F066: 'vagon', F064: 'auta', F061: 'vozik', F05F: 'restaurace', F077: 'R', F047: '[R]', F05E: 'kufr', F063: 'kolo', F0A1: 'obcerstveni', F0B7: 'bistro', F0B1: 'kufrR', F0B0: '[kufrR]', F0B3: 'koloR', F0B2: '[koloR]', F0B4: 'zasuvka', F065: 'bus', F078: 'D', F07E: 'vozik!', F0B6: 'samoobsluha', F0B9: 'bezkol', F067: 'hist', F0BC: 'damy', F0BF: 'ticho', F0BD: 'wifi', F0BE: 'portal', F0C7: 'kino', F030: 'sleva', F068: 'IDS', F056: 'nastup', F0D0: 'bezWC', F04B: 'neceka', F053: 'jenvystup', F054: 'jennastup', F07B: '×', F06D: '' },
};
/* SenaKJR uložené v kódování WinAnsi (GW Train, Arriva): běžná písmena místo soukromých kódů, kód značky = 0xF000 + kód písmene.
   Navíc značky, které tito dopravci používají (podle jejich vysvětlivek): W pracovní dny, % neděle a svátky,
   n svislá klikatá čára autobusu (v buňce bez času = projíždí), g spoj zajištěn vlakem. */
PUA_FONTS.senawin = { ...PUA_FONTS.senakjr, F057: 'prac', F025: '†', F06E: '|', F067: 'vlak' };
const isPUA = ch => ch >= '' && ch <= '';
const isSym = t => t.s.startsWith('§');
async function pdfPages(buf) {
  const lib = await loadPdfJs();
  const doc = await lib.getDocument({ data: buf }).promise;
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const pg = await doc.getPage(n); const vp = pg.getViewport({ scale: 1 }), rot = vp.rotation % 360 !== 0;
    try { await pg.getOperatorList(); } catch (e) { } // načte písma, aby šlo zjistit jejich jména
    const fontKind = {}, kindOf = fn => { if (fn in fontKind) return fontKind[fn]; let nm = ''; try { nm = pg.commonObjs.get(fn)?.name || ''; } catch (e) { } return fontKind[fn] = /timetable/i.test(nm) ? 'timetable' : /sena/i.test(nm) ? 'senakjr' : ''; };
    const tc = await pg.getTextContent();
    const toks = [];
    for (const it of tc.items) {
      const str = it.str; if (!str || !str.trim()) continue;
      // stránka uložená otočená (na šířku jako „na výšku + otočení o 90°“): souřadnice převést do pohledu stránky
      const [a, b, c, d, e, f] = rot ? lib.Util.transform(vp.transform, it.transform) : it.transform;
      if (Math.abs(b) > Math.abs(a) + 0.01) continue; // svislý text (popisky) vynechat
      const h = Math.hypot(c, d) || it.height || 8, w = it.width || str.length * h * 0.5, y = rot ? f : vp.height - f;
      const kind = kindOf(it.fontName), map = PUA_FONTS[kind] || {}, win = kind === 'senakjr';
      const symAt = k => { const cc = str.charCodeAt(k); return isPUA(str[k]) || (win && cc > 32 && cc < 0x100); };
      // rozdělení na slova; znaky symbolových písem jsou samostatné tokeny „§kód“
      let i = 0;
      while (i < str.length) {
        const ch = str[i];
        if (/\s/.test(ch) || ch === '') { i++; continue; }
        if (symAt(i)) {
          const k = isPUA(ch) ? map[ch.charCodeAt(0).toString(16).toUpperCase()] : PUA_FONTS.senawin['F0' + ch.charCodeAt(0).toString(16).toUpperCase().padStart(2, '0')];
          const x = e + w * i / str.length;
          if (k) toks.push({ s: '§' + k, x, r: x + w / str.length, c: x + w / str.length / 2, y, h });
          i++; continue;
        }
        let j = i; while (j < str.length && !/\s/.test(str[j]) && !symAt(j) && str[j] !== '') j++;
        const x = e + w * i / str.length, cw = w * (j - i) / str.length;
        toks.push({ s: str.slice(i, j), x, r: x + cw, c: x + cw / 2, y, h });
        i = j;
      }
    }
    pages.push({ n, toks, text: pdfItemsText(tc.items) });
  }
  return pages;
}
/* Souvislý text stránky: kousky textu těsně za sebou na stejném řádku se spojí bez mezery
   (Word ukládá slova i čísla po písmenech: „202 6“, „1 7 : 15“, „Č eské dráhy“) */
function pdfItemsText(items) {
  let out = '', prev = null;
  for (const it of items) {
    const s = it.str || ''; if (!s) { if (it.hasEOL) { out += ' '; prev = null; } continue; }
    const [a, b, c, d, e, f] = it.transform, h = Math.hypot(c, d) || it.height || 8;
    if (prev) {
      const sameLine = Math.abs(f - prev.f) < h * 0.4, gap = e - prev.end;
      out += sameLine && gap > -h * 0.3 && gap < h * 0.12 && !/\s$/.test(out) && !/^\s/.test(s) ? '' : ' ';
    }
    out += s;
    prev = { f, end: e + (it.width || 0) };
    if (it.hasEOL) { out += ' '; prev = null; }
  }
  return out.replace(/\s+/g, ' ');
}
function pdfLines(toks) {
  const hMed = median(toks.map(t => t.h)) || 8;
  const lines = [];
  for (const t of [...toks].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const ln = lines[lines.length - 1];
    if (ln && Math.abs(t.y - ln.y) < hMed * 0.45) ln.toks.push(t); else lines.push({ y: t.y, toks: [t] });
  }
  for (const l of lines) {
    l.toks.sort((a, b) => a.x - b.x);
    // slepí kousky slov rozdělené písmem („Neratovic e“, „Ž EL.ST.“) a časy psané s mezerou („9 06“)
    const out = [];
    for (const t of l.toks) {
      const p = out[out.length - 1], gap = p ? t.x - p.r : 99;
      if (p && !isSym(p) && !isSym(t) && gap < t.h * 0.12 && !TIME_RE.test(p.s) && !TIME_RE.test(t.s)) {
        p.s += t.s; p.r = t.r; p.c = (p.x + p.r) / 2;
        // „7“ „0“„3“ → po slepení „03“ zkusit ještě čas s předchozí hodinou
        const q = out[out.length - 2];
        if (q && /^\d{1,2}$/.test(q.s) && /^\d{2}$/.test(p.s) && p.x - q.r < p.h * 1.1 && TIME_RE.test(q.s + ':' + p.s)) { q.s += ':' + p.s; q.r = p.r; q.c = (q.x + q.r) / 2; out.pop(); }
        continue;
      }
      if (p && /^\d$/.test(p.s) && /^\d[:.]\d{2}$/.test(t.s) && gap < t.h * 0.3 && TIME_RE.test(p.s + t.s)) { p.s += t.s; p.r = t.r; p.c = (p.x + p.r) / 2; continue; }
      if (p && /^\d{1,2}$/.test(p.s) && /^\d{2}$/.test(t.s) && gap < t.h * 1.1 && TIME_RE.test(p.s + ':' + t.s)) { p.s += ':' + t.s; p.r = t.r; p.c = (p.x + p.r) / 2; continue; }
      out.push({ ...t });
    }
    l.toks = out;
  }
  return { lines, hMed };
}
/* Název stanice z PDF bez „příměsí“: km na začátku („102 Svitavy“), značka na znamení „x“,
   čísla tratí a tarifních zón za názvem („Jaroměř 030,032 4,5,310“, „Hrobce 663“), uvozovky „…“ a „,,“.
   Vrací název, přestupní tratě (jen první skupina trojmístných čísel tratí) a příznak „na znamení“. */
function pdfCleanName(s) {
  let nm = String(s || '').replace(/\s+/g, ' ').trim(), x = false, trate = '';
  for (;;) {
    const o = nm;
    nm = nm.replace(/^\d{1,3}(?:[.,]\d)?\s+(?=\p{L})/u, '');            // km
    nm = nm.replace(/^[x×]\s+(?=\p{L})/u, () => { x = true; return ''; }); // na znamení před názvem
    nm = nm.replace(/\s+[x×]$/u, () => { x = true; return ''; });        // … i za názvem
    nm = nm.replace(/^\d{3}(?:\s*,\s*\d{3})*(?:\s*\(\d{3}(?:\s*,\s*\d{3})*\))?\s+(?=\p{L})/u, ''); // tarifní zóna před názvem („052, 054 Žichovice“, „054 (069) Mokrosuky“)
    nm = nm.replace(/\s+Z[0-9PB]$/u, '');                                // zóna PID za názvem („Praha-Kbely ZB“)
    if (nm === o) break;
  }
  const m = nm.match(/^(.*?\p{L}[^\d]*?)((?:\s+\(?\d[\d\s,()/]*)+)$/u);
  if (m && m[1].replace(/[^\p{L}]/gu, '').length >= 2) {
    nm = m[1].trim().replace(/[,\s]+$/, '');
    const g = m[2].trim().split(/(?<!,)\s+(?=\(?\d)/)[0].replace(/[()]/g, '');
    const nums = g.split(/\s*,\s*/).filter(Boolean);
    if (nums.length && nums.every(n => /^\d{3}$/.test(n) && +n >= 1 && +n <= 340)) trate = nums.join(', ');
  }
  if (/^[„"“]/.test(nm)) nm = nm.replace(/^[„"“]+\s*/, '').replace(/\s*[“"”]+$/, '');
  nm = nm.replace(/,\s*,/g, ',').replace(/,(?=\S)/g, ', ').replace(/\s+/g, ' ').trim();
  if (!/\p{Ll}/u.test(nm)) nm = pretty(nm);
  // trojmístné číslo může být i tarifní zóna (DÚK 171, 201): známé stanici nechat jen tratě z číselníku KJŘ
  if (trate) { STANICE ||= new Map(KJR_STANICE.map(o => [norm(o.n), o])); const o = STANICE.get(norm(nm)); if (o) trate = trate.split(', ').filter(n => o.t.includes(n)).join(', '); }
  return { name: nm, trate, x };
}
const pretty = s => /\p{Ll}/u.test(s) ? s.replace(/,(?=\S)/g, ', ') : s.toLowerCase().replace(/(^|[\s,.(-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()).replace(/,(?=\S)/g, ', ').replace(/Žel\. ?St\./i, 'žel. st.');
/* Najde na stránce tabulky jízdního řádu: souvislé řádky s časy */
function pdfTables(page) {
  const { lines, hMed } = pdfLines(page.toks);
  const timeOf = t => TIME_RE.test(t.s) ? t.s : (t.s === '|' || t.s === '§|') ? '|' : null;
  const tables = []; let cur = null, lastY = -1e9;
  const isHeadLine = ln => { const w = ln.toks.filter(t => !isSym(t)); return w.filter(t => /^\d{3,6}[¹²³⁴⁵⁶⁷⁸⁹⁰]*$/.test(t.s)).length >= 3 && w.every(t => /^\d{3,6}[¹²³⁴⁵⁶⁷⁸⁹⁰]*$/.test(t.s) || DRUH_RE.test(t.s) || /^(km|vlak|vlaky|spoj|autobus|bus|číslo|č\.)$/i.test(t.s)); };
  lines.forEach((ln, i) => {
    const nt = ln.toks.filter(t => TIME_RE.test(t.s)).length;
    const firstTime = ln.toks.findIndex(t => timeOf(t));
    const hasName = firstTime > 0 && ln.toks.slice(0, firstTime).some(t => /\p{L}{2,}/u.test(t.s));
    if (nt >= 2 || (nt >= 1 && hasName)) {
      if (!cur || ln.y - lastY > hMed * 4) { cur = { lines: [] }; tables.push(cur); }
      cur.lines.push(ln); lastY = ln.y;
    } else if (cur && isHeadLine(ln)) cur = null; // záhlaví dalšího směru pod tabulkou („Vlak  Os 7760  Os 7762 …“) začíná novou tabulku
  });
  const out = [];
  const proc = (tb, ti) => {
    const tt = tb.lines.flatMap(l => l.toks.filter(t => TIME_RE.test(t.s)));
    if (tt.length < 3) return;
    const tol = hMed * 1.1, cs = [...tt].sort((a, b) => a.c - b.c), cl = [];
    for (const t of cs) { const k = cl[cl.length - 1]; if (k && t.c - k.max <= tol) { k.sum += t.c; k.n++; k.max = t.c; k.min = Math.min(k.min, t.x); } else cl.push({ sum: t.c, n: 1, max: t.c, min: t.x }); }
    const cols = cl.map(k => ({ c: k.sum / k.n, x: k.min }));
    const leftEdge = Math.min(...cols.map(k => k.x)) - hMed * 0.3;
    const colW = cols.length > 1 ? median(cols.slice(1).map((k, j) => k.c - cols[j].c)) : hMed * 4;
    // řádek bez stanice na začátku tabulky (např. „platí … do 24:00“ v nadpisu) do tabulky nepatří
    const named = tb.lines.some(l => l.toks.some(t => t.r <= leftEdge && /\p{L}{2,}/u.test(t.s)));
    if (named && tb.lines.length > 1 && !tb.lines[0].toks.some(t => t.r <= leftEdge) && tb.lines[0].toks.filter(t => TIME_RE.test(t.s)).length < 2) { tb.lines.shift(); return proc(tb, ti); }
    const colOf = t => { let best = -1, bd = Math.max(tol * 1.6, colW * 0.5); cols.forEach((k, j) => { const d = Math.abs(k.c - t.c); if (d < bd) { bd = d; best = j; } }); return best; };
    // názvy: skupiny slov vlevo od časů (stanice vlaku, tarifní pásmo, zastávka autobusu)
    const nameGroups = ln => {
      const nt = ln.toks.filter(t => t.r <= leftEdge + hMed * 0.2 && !timeOf(t));
      const gs = []; for (const t of nt) { const g = gs[gs.length - 1]; if (g && t.x - g.r < hMed * 1.2) { g.t.push(t); g.r = t.r; } else gs.push({ t: [t], r: t.r }); }
      return gs.map(g => ({ txt: g.t.filter(t => !isSym(t) && !/^\d{1,2}$/.test(t.s)).map(t => t.s).join(' ').replace(/\s+([,.])/g, '$1').trim(), sym: g.t.filter(isSym).map(t => t.s.slice(1)) })).filter(g => g.txt || g.sym.length);
    };
    const rows = [];
    for (const ln of tb.lines) {
      const gs = nameGroups(ln).filter(g => g.txt && g.txt.replace(/[^\p{L}]/gu, '').length >= 2 && !/^\d{1,3}([.,]\d)?$/.test(g.txt) || g.sym.length);
      const textG = gs.filter(g => g.txt);
      let km = '';
      const fl = ln.toks.findIndex(t => /\p{L}/u.test(t.s)), kmKey = ln.toks.slice(0, fl < 0 ? 0 : fl).filter(t => /^\d{1,3}([.,]\d)?$/.test(t.s)).map(t => t.s).join(' '); // km na začátku řádku (odbočky mají vlastní km)
      const kmT = ln.toks.find(t => t.r <= leftEdge && /^\d{1,3}([.,]\d)?$/.test(t.s));
      let name = (textG[0]?.txt || '').replace(/\s+(příj|odj|př|od)\.?$/i, '').trim();
      const busSym = ln.toks.some(t => t.s === '§bus' && t.r > leftEdge); // piktogram autobusu v buňkách řádku
      const xSym = name && ln.toks.some((t, k) => t.s === '§×' && t.r <= leftEdge + hMed * 0.2 && /\p{L}{2,}/u.test(ln.toks[k + 1]?.s || '')); // značka „na znamení“ písmem před názvem (ne před časem)
      const altT = textG.length > 1 ? textG[textG.length - 1].txt : '';
      const alt = altT.replace(/[^\p{L}]/gu, '').length >= 3 ? pretty(altT) : '';
      const cells = cols.map(() => ''), kol = [];
      ln.toks.forEach((t, k) => {
        const v0 = timeOf(t); if (!v0) return; const j = colOf(t); if (j < 0) return;
        const prev = ln.toks[k - 1]; let v = v0.replace('.', ':').replace('×', 'x');
        // „x“ těsně před časem = na znamení; samostatné „X“ ve vlastní buňce = spoj tam nejede (KŽC), k dalšímu času nepatří
        if (prev && (/^[x×]$/i.test(prev.s) || prev.s === '§×') && v !== '|' && !(prev.s === 'X' && t.x - prev.r > t.h * 0.8)) v = 'x' + v;
        if (v === '|' && cells[j]) return;
        if (cells[j] && cells[j] !== '|' && cells[j] !== v) kol.push(j); // dva časy v jedné buňce: ponechá se poslední, buňka se zvýrazní
        cells[j] = v;
      });
      const last = rows[rows.length - 1];
      if (last && name && norm(name) === norm(last.name) && norm(alt) === norm(last.alt) && !(kmKey && last.kmKey && kmKey !== last.kmKey) && !(last.bus && !busSym)) { last.bus ||= busSym; last.kol = [...(last.kol || []), ...kol]; cells.forEach((v, j) => { if (v && v !== '|') last.cells[j] = v; else if (v && !last.cells[j]) last.cells[j] = v; }); continue; } // příjezd a odjezd téže stanice
      if (!last && !name && named) continue; // řádek bez názvu stanice na začátku tabulky
      if (last && !name) { last.bus ||= busSym; cells.forEach((v, j) => { if (v && v !== '|') last.cells[j] = v; else if (v && !last.cells[j]) last.cells[j] = v; }); continue; } // druhý řádek téže stanice
      { const cl = pdfCleanName(name); name = cl.name; var trate = cl.trate; if (cl.x || xSym) cells.forEach((v, j) => { if (v && v !== '|' && !/^x/.test(v)) cells[j] = 'x' + v; }); }
      rows.push({ name, alt, km, cells, trate, kmKey, kol, bus: busSym });
    }
    // stejný název stanice vlaku u dvou zastávek NAD (Tišice / Tišice, Chrást) → použít název zastávky autobusu
    rows.forEach((r, i) => { const same = rows.some((o, k) => k !== i && norm(o.name) === norm(r.name)); if (same && r.alt) r.name = r.alt; });
    // záhlaví nad tabulkou: čísla, druhy, značky, výchozí stanice
    const top = tb.lines[0].y, bottom = tb.lines[tb.lines.length - 1].y;
    let prevBottom = ti > 0 ? tables[ti - 1].lines[tables[ti - 1].lines.length - 1].y : -1e9;
    // záhlaví tabulky začíná řádkem s popiskem „km / Vlak / Autobus“; nadpis a text nad ním se nečtou
    { const lab = lines.filter(ln => ln.y < top && ln.y > prevBottom && ln.y > top - hMed * 14 && /^(km|vlak|autobus|bus|spoj|linka|č\.?)$/i.test(ln.toks.find(t => !isSym(t))?.s || '') || ln.y < top && ln.y > prevBottom && ln.y > top - hMed * 14 && /\b(vlak|autobus)\b/i.test(ln.toks.filter(t => t.r <= leftEdge).map(t => t.s).join(' '))); if (lab.length) {
        // čísla spojů bývají i nad popiskem („6904  6944“ nad řádkem „stanice / zastávka – vlak“)
        let y0 = lab[0].y; const pb0 = prevBottom;
        for (const ln of lines.filter(l => l.y < lab[0].y && l.y > pb0 + hMed * 0.5 && l.y > lab[0].y - hMed * 4).reverse()) {
          const right = ln.toks.filter(t => t.r > leftEdge && !isSym(t));
          if (right.length && right.every(t => NUM_RE.test(t.s) || DRUH_RE.test(t.s)) && right.some(t => NUM_RE.test(t.s)) && !ln.toks.some(t => t.r <= leftEdge && /\p{L}{3,}/u.test(t.s) && !COLLAB_RE.test(t.s))) y0 = ln.y; else break;
        }
        prevBottom = y0 - hMed * 0.3 - hMed * 1.5; // popisek leží až za předchozí tabulkou, záhlaví tedy začíná u něj
      } }
    const head = cols.map(() => ({ cislo: '', druh: '', zn: [], typ: '', ze: '', do: '' }));
    const nextTop = ti < tables.length - 1 ? tables[ti + 1].lines[0].y : 1e9;
    let zeLine = null, doLine = null;
    for (const ln of lines) {
      if (ln.y < top - 0.1 && ln.y > Math.max(prevBottom + hMed * 1.5, top - hMed * 14)) {
        const label = norm(ln.toks.filter(t => t.r <= leftEdge).map(t => t.s).join(' '));
        if (/ze stanice/.test(label)) zeLine = ln.y;
      }
      if (ln.y > bottom + 0.1 && ln.y < Math.min(nextTop, bottom + hMed * 4) && /do stanice/.test(norm(ln.toks.filter(t => t.r <= leftEdge).map(t => t.s).join(' ')))) doLine = ln.y;
    }
    const labelOf = ln => ln.toks.filter(t => t.r <= leftEdge).length;
    const block = (y0, yMax) => { const ys = []; for (const ln of lines) { if (ln.y < y0 - 0.2 * hMed || ln.y >= yMax) continue; if (ys.length && labelOf(ln)) break; ys.push(ln.y); if (ys.length >= 4) break; } return ys; };
    const zeYs = zeLine != null ? block(zeLine, top - 0.3 * hMed) : [], doYs = doLine != null ? block(doLine, nextTop - hMed) : [];
    const txtAdd = (o, f, s) => { s = s.replace(/^[^\p{L}\d]+/u, ''); if (s) o[f] = o[f] ? o[f] + (/-$/.test(o[f]) ? '' : ' ') + s : s; };
    const symCols = ln => new Set(ln.toks.filter(t => isSym(t) && t.r > leftEdge).map(colOf).filter(j => j >= 0)).size;
    for (const ln of lines) {
      for (const t of ln.toks) {
        if (t.r <= leftEdge) continue;
        if (zeYs.includes(ln.y) || doYs.includes(ln.y)) { // text zarovnaný vlevo v buňce: sloupec podle začátku slova
          const j = colOf({ c: t.x + colW * 0.45 }); if (j < 0 || isSym(t)) continue;
          txtAdd(head[j], zeYs.includes(ln.y) ? 'ze' : 'do', t.s); continue;
        }
        const j = colOf(t); if (j < 0) continue; const hd = head[j]; let m2;
        if (ln.y >= top - 0.1 || ln.y < Math.max(prevBottom + hMed * 1.5, top - hMed * 14)) continue;
        if (isSym(t) && symCols(ln) < 2) continue; // osamocený symbol (např. tarif v nadpisu) není značka spoje
        if (isSym(t)) { const k = t.s.slice(1); if (k === 'bus') hd.typ = 'bus'; else if (k === 'vlak') hd.typ ||= 'vlak'; if ((KJR_GLYFY[k] || ZN_POPIS[k]) && !hd.zn.includes(k)) hd.zn.push(k); }
        else if ((m2 = NUM_RE.exec(t.s))) hd.cislo = m2[1];
        else if ((m2 = /^(\p{L}{1,3}\d{0,2}?)(\d{3,6})$/u.exec(t.s)) && DRUH_RE.test(m2[1])) { hd.druh = m2[1]; hd.cislo = m2[2]; }
        else if (DRUH_RE.test(t.s)) { // „R 96664“: druh patří ke sloupci čísla, které za ním hned následuje
          const nx = ln.toks[ln.toks.indexOf(t) + 1], jn = nx && /^\d{3,6}$/.test(nx.s) && nx.x - t.r < t.h * 1.5 ? colOf(nx) : -1;
          (jn >= 0 ? head[jn] : hd).druh = t.s;
        }
        else if (ZN_POPIS[t.s] && !/^\d$/.test(t.s) && !hd.zn.includes(t.s)) hd.zn.push(t.s);
      }
    }
    // když tabulka rozlišuje autobusy značkou, sloupce bez ní jsou vlaky
    if (head.some(h => h.typ === 'bus')) head.forEach(h => { if (!h.typ) h.typ = 'vlak'; });
    const keep = cols.map((_, j) => rows.some(r => r.cells[j] && r.cells[j] !== '|'));
    const fr = rows.map(r => { return { ...r, cells: r.cells.filter((_, j) => keep[j]), kol: (r.kol || []).filter(j => keep[j]).map(j => keep.slice(0, j).filter(Boolean).length) }; }).filter(r => r.name || r.cells.some(Boolean));
    // úsek NAD podle piktogramu autobusu (GW Train, Arriva): od prvního po poslední řádek s piktogramem, zbytek tabulky je vlak
    const bx = fr.map((r, i) => r.bus ? i : -1).filter(i => i >= 0);
    if (bx.length >= 2 && (bx[0] > 0 || bx[bx.length - 1] < fr.length - 1)) fr.forEach((r, i) => { r.pt = i >= bx[0] && i <= bx[bx.length - 1] ? 'bus' : 'vlak'; });
    fr.forEach(r => delete r.bus);
    out.push({ page: page.n, top, head: head.filter((_, j) => keep[j]).map(h => ({ ...h, zn: h.zn.join(' ') })), rows: fr });
  };
  tables.forEach(proc);
  return out;
}
function pdfGuessCarrier(text) {
  const n = ' ' + norm(text) + ' ';
  let best = null;
  for (const d of KJR_DOPRAVCI) {
    const cands = [d.nazev, d.nazev.replace(/,?\s*(a\.\s*s\.|s\.\s*r\.\s*o\.|spol\..*|se|o\.\s*p\.\s*s\.)$/i, ''), d.zkratka].map(norm).filter(x => x.length >= 3);
    for (const c of cands) {
      // poznámka u jednoho vlaku ve vysvětlivkách („… jede v pracovní dny · dopravce GWTR · jede v sobotu“) neurčuje dopravce celého JŘ
      let k = -1, strong = false;
      while (!strong && (k = n.indexOf(' ' + c + ' ', k + 1)) >= 0) strong = !(/\b(ne)?jede\b/.test(n.slice(Math.max(0, k - 40), k)) && /\b(ne)?jede\b/.test(n.slice(k + c.length + 2, k + c.length + 42)));
      if (strong && (!best || c.length > best.len)) best = { z: d.zkratka, len: c.length };
    }
  }
  return best?.z || '';
}
/* Odhad směru: pořadí stanic proti směru TAM */
function pdfGuessDir(rows, idx) {
  const tam = P.smery[0]; if (!tam) return 0;
  let names = tam.pasma.flatMap(b => b.zastavky.map(z => norm(z.nazev))).filter(Boolean);
  // prázdný projekt: vzorem pro směr TAM je první tabulka z importu
  if (names.length < 2) { const tam = IMP.filter(i => i.dir === '0'); if (tam.length) names = tam.flatMap(t => t.rows.map(r => norm(r.name))); else return 0; } // všechny dosavadní tabulky směru TAM (i jeho pokračování)
  const pos = rows.map(r => names.indexOf(norm(r.name))).filter(i => i >= 0);
  // hlasování po dvojicích sousedních stanic (odolné vůči stanici, která je ve vzoru víckrát nebo chybí)
  let vote = 0; for (let k = 1; k < pos.length; k++) vote += Math.sign(pos[k] - pos[k - 1]);
  if (vote) return vote > 0 ? 0 : Math.min(1, P.smery.length - 1);
  if (pos.length >= 2) return pos[pos.length - 1] > pos[0] ? 0 : Math.min(1, P.smery.length - 1);
  return Math.min(idx % 2, P.smery.length - 1);
}
let IMP = [];
let IMPMETA = { od: '', do: '', cas: '', trasa: '', use: true };
const MESICE = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];
const mesic = w => { const n = norm(w); const i = MESICE.findIndex(m => norm(m) === n); return i >= 0 ? i + 1 : (/^\d{1,2}$/.test(w) && +w >= 1 && +w <= 12 ? +w : 0); };
/* římské měsíce „22.XII.2026“ → „22. 12. 2026“ */
const romanMonths = t => t.replace(/(\d{1,2}\s*\.\s*)(XII|XI|IX|X|VIII|VII|VI|IV|V|III|II|I)\s*\.(?![\p{L}])/gu, (m, d, r) => d + (['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'].indexOf(r) + 1) + '.');
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
/* Datum, čas a místo výluky z textu PDF (záhlaví „platí …“ a průvodní text).
   Zápisy dopravců se liší: „od 14. 6. 2026 do 12. 12. 2026“, „1.11. – 12.12.2026“, „5. a 6. prosince 2026“,
   noci „2./3. až 11./12. prosince 2026“, výčty „26., 27., 30. listopadu, 1. - 4. prosince 2026“.
   Bere se první a poslední den; když si import není jistý, nechá pole prázdné. */
function pdfValidity(win, lim = 1e9) {
  if (!win) return null;
  // časy (8:00, 0:01 h., 16.00 hod.) pryč, ať se nepletou s daty
  const w = win.replace(/\b\d{1,2}\s*[:]\s*\d{2}\s*(?:hod\.?|h\.?)?/gi, ' ').replace(/\b\d{1,2}\s*\.\s*\d{2}\s*(?:hod\.?|h\.)/gi, ' ');
  const MES = MESICE.map(m => norm(m)).join('|');
  const re = new RegExp('(\\d{1,2})\\s*\\.(?:\\s*\\/\\s*(\\d{1,2})\\s*\\.)?(?:\\s*(\\d{1,2})\\s*\\.(?!\\s*\\/)(?=\\s*(?:\\d{4}|[^\\d\\s]|$))|\\s*(\\p{L}+))?(?:\\s*(\\d{4}))?', 'gu');
  const items = []; let m;
  while ((m = re.exec(w))) {
    let mon = m[3] ? +m[3] : 0;
    if (m[4]) { const k = mesic(m[4]); if (k) mon = k; else if (m[5] && !mon) { /* slovo mezi dnem a rokem */ } }
    const d1 = +m[1], d2 = m[2] ? +m[2] : 0;
    if (d1 < 1 || d1 > 31 || (m[3] && (mon < 1 || mon > 12))) continue;
    if (!items.length && m.index > lim) return null; // datum musí následovat hned za slovem „platný“
    items.push({ d1, d2, m: mon, y: m[5] ? +m[5] : 0 });
  }
  if (!items.length || !items.some(i => i.m)) return null;
  if (!items.some(i => i.y)) { // „10. a 11. 12.“ bez roku: letošní, jen pokud by to bylo víc než 2 měsíce zpátky, tak příští
    const now = new Date(), fm = items.find(i => i.m).m; let y = now.getFullYear(); if (fm < now.getMonth() + 1 - 2) y++;
    items[items.length - 1].y = y;
  }
  for (let i = items.length - 1, nm = 0, ny = 0; i >= 0; i--) { if (items[i].m) nm = items[i].m; else items[i].m = nm; if (items[i].y) ny = items[i].y; else items[i].y = ny; }
  let ly = 0; for (const it of items) { if (it.y) ly = it.y; else it.y = ly; }
  const ok = items.filter(i => i.m && i.y); if (!ok.length) return null;
  const s = ok[0], e = ok[ok.length - 1];
  let ys = s.y; const de = e.d2 || e.d1;
  if (s.m > e.m && ys === e.y) ys--;
  const od = iso(ys, s.m, s.d1), dd = iso(e.y, e.m, de);
  const valid = x => { const [y, mo, d] = x.split('-').map(Number); const dt = new Date(y, mo - 1, d); return dt.getMonth() === mo - 1 && dt.getDate() === d; };
  if (!valid(od) || !valid(dd) || od > dd) return null;
  return { od, do: dd };
}
function pdfMeta(pages) {
  const all = pages.map(p => p.text).join(' ').replace(/\s+/g, ' ').replace(/(\d)\s*:\s*(\d{2})/g, '$1:$2').replace(/\s+([,.])/g, '$1');
  // úsek s platností: od „platný/platí/platnost“ po poslední letopočet v dosahu (dál bývá „mimo …“ nebo jiný text)
  const cut = s => { const ys = [...s.matchAll(/\b20\d{2}\b/g)]; return ys.length ? s.slice(0, ys[ys.length - 1].index + 4) : s.slice(0, 60).replace(/\s(?:od|vždy|v\s+době|denně)\s.*$/i, ''); }; // bez letopočtu jen krátký úsek
  // kandidáti: „platný …“ hned za nadpisem „Výlukový jízdní řád“, pak jakékoli „platný …“, nakonec text za nadpisem
  const heads = [...all.matchAll(/výlukov[ýé]\s+jízdní\s+řád/gi)].map(x => x.index);
  const plats = [...all.matchAll(/plat(?:n[ýáé]|í|nost)\b/gi)].map(x => x.index);
  let v = null, i = -1;
  for (const p of plats) { v = pdfValidity(cut(all.slice(p, p + 220)), 45); if (v) { i = p; break; } }
  if (!v) for (const h of heads) { v = pdfValidity(cut(all.slice(h, h + 200)), 60); if (v) { i = h; break; } }
  if (!v) for (const p of plats) { const b = all.slice(Math.max(0, p - 120), p), k = b.search(/\d{1,2}\s*\.[^.]{0,80}20\d{2}\s*(?:\([^)]*\)\s*)?$/); if (k >= 0 && (v = pdfValidity(b.slice(k)))) { i = p; break; } }
  if (!v) { // další zápisy: „platí:“, „Od: Sobota 14. 11. 2026 Do: …“, „ve dnech 05. – 06.12.2026“, „od 8.prosince 2026“, „potrvá až do 22.XII.2026“; nejdřív úseky s letopočtem
    const cands = [...all.matchAll(/plat(?:n[ýáé]|í|nost)(?!\p{L})|(?<!\p{L})Od\s*:|(?<!\p{L})ve\s+dnech(?!\p{L})|potrvá\s+(?:až\s+)?do(?!\p{L})|(?<!\p{L})od\s+\d{1,2}\s*\.\s*(?:\d{1,2}\s*\.|[IVX]{1,4}\s*\.|\p{L}{4,})/giu)].map(x => x.index);
    const seg = p => cut(all.slice(p, p + 220).replace(/(?<!\p{L})(?:pond\s*ě\s*lí|úterý|střed[ay]|č\s*tvrt(?:ek|ka)|pát(?:ek|ku)|sobot[ay]|neděl[ei])(?!\p{L}),?/giu, ' '));
    for (const pass of [1, 2]) { for (const p of cands) { const t = seg(p); if ((pass === 1) !== /\b20\d{2}\b/.test(t)) continue; const w = romanMonths(t); v = pdfValidity(w, 60); if (v && /^\S*(?:\s+až)?\s+do\s+\d/i.test(w) && !/(?<!\p{L})od(?!\p{L})/iu.test(w)) v = { od: '', do: v.do }; if (v) { i = p; break; } } if (v) break; }
  }
  if (i < 0) i = plats.find(p => heads.some(h => p > h && p - h < 120)) ?? plats[0] ?? -1;
  // čas výluky: „od 8:00 do 16:00“, „v době 17:15 – 05:15“, „16.00 hod“
  const T = '(\\d{1,2})\\s*[:.]\\s*(\\d{2})';
  const tm = (h, mi) => +h < 25 && +mi < 60 ? `${+h}:${mi}` : '';
  const scope = (i >= 0 ? all.slice(i, i + 320) : all.slice(0, 600));
  let c = scope.match(new RegExp('\\b(?:vždy\\s+|denně\\s+|v\\s+čase\\s+)*od\\s+(cca\\s+)?' + T + '\\s*(?:hod\\.?|h\\.?)?\\s*do\\s+(?:cca\\s+)?' + T, 'i')), cas = '';
  if (c) { const a = tm(c[2], c[3]), b = tm(c[4], c[5]); if (a && b) cas = `od ${c[1] ? 'cca ' : ''}${a} do ${b} hod.`; }
  if (!cas && (c = scope.match(new RegExp('(?:v\\s+době|v\\s+čase|vždy)\\s+(?:od\\s+)?' + T + '\\s*(?:hod\\.?)?\\s*[–-]\\s*' + T, 'i')))) { const a = tm(c[1], c[2]), b = tm(c[3], c[4]); if (a && b) cas = `${a} – ${b} hod.`; }
  // datum a čas v jednom („od 9. 12. 2026 8:00 do 10. 12. 2026 17:00“) – denní čas výluky to není
  if (cas && v && v.od !== v.do && new RegExp('20\\d{2},?\\s*' + T + '.{0,12}do\\b', 'i').test(scope.slice(0, 120))) cas = '';
  // místo: „v úseku A – B“, „mezi stanicemi A a B“, „ve stanici A“; tečka za zkratkou (hl. n., žel. st.) není konec
  const STOP = /\s(?:a\s+opačně|a\s+zpět|na\s+trati|proběhn|probíh|bud[eou]|dojde|je\s+|jsou|nahrazen|musí|ve?\s+dne|ve?\s+dnech|v\s+době|v\s+čase|v\s+termínu|z\s+důvodu|vždy|o\s+nocích|od\s+\d|dopravce|vlaky|spoje|zavedena|zavedena|organizována|nahrazují|\(?Výlukový|bez\s)/i;
  let pl = '';
  const pm = all.match(/v\s+úseku\s+(.{3,140})/i) || all.match(/mezi\s+stanicemi\s+(.{3,140})/i) || all.match(/ve?\s+stanici\s+(.{3,100})/i);
  if (pm) {
    let s = pm[1]; const st = s.search(STOP); if (st > 0) s = s.slice(0, st);
    const pe = [...s.matchAll(/[,;:]|\.(?=\s|$)/g)].find(x => x[0] !== '.' || !/(?:^|[\s.-])(?:hl|n|st|žel|nám|zast|aut|nádr|stan|Mor|Čech|Slez|Lab|Odr|Úp|Ohř|Vlt|Sáz|Svit|ul|č|sv|Hor|Dol|Nov|Star|Vel|Mal)$/i.test(s.slice(0, x.index)));
    if (pe) s = s.slice(0, pe.index);
    pl = s.trim().replace(/\s+[–-]$/, '');
    if (pl.length > 90) pl = '';
  }
  if (!IMPMETA.od && !IMPMETA.do && v) { IMPMETA.od = v.od; IMPMETA.do = v.do; }
  if (!IMPMETA.cas && cas) IMPMETA.cas = cas;
  if (!IMPMETA.trasa && pl.length >= 3) IMPMETA.trasa = pl;
}
/* Nadpis nad tabulkou „120 Praha - Kladno (S5 Praha – Kladno, R45 …)“ → číslo tratě a linky */
function pdfHeading(page, top) {
  if (!page) return { trat: '', linky: '' };
  const { lines } = pdfLines(page.toks);
  const cand = lines.filter(l => l.y < top).reverse().map(l => l.toks.filter(t => !isSym(t)).map(t => t.s).join(' ')).find(x => /^\d{3}\s+\p{L}/u.test(x));
  if (!cand) return { trat: '', linky: '' };
  const trat = cand.slice(0, 3), k = cand.indexOf('(');
  let linky = '';
  if (k > 0) { let dpt = 0, e = -1; for (let i = k; i < cand.length; i++) { if (cand[i] === '(') dpt++; else if (cand[i] === ')' && --dpt === 0) { e = i; break; } } const inner = cand.slice(k + 1, e > 0 ? e : undefined).trim(); if (/\b[SRLUTPE][xX]?\d{1,3}\b/.test(inner)) linky = inner; }
  return { trat, linky };
}
async function pdfAddFiles(files) {
  const st = $('#pdfStatus'); st.textContent = 'Čtu PDF…';
  let n = 0, empty = [];
  for (const f of files) {
    try {
      const pages = await pdfPages(await f.arrayBuffer());
      const text = pages.map(p => p.text).join(' ');
      if (!pages.some(p => p.toks.length)) { empty.push(f.name); continue; }
      const car = pdfGuessCarrier(text), bus = /náhradní\s+autobusov/i.test(text) || /\bNAD\b/.test(text);
      pdfMeta(pages);
      let found = 0, prevT = null, prevDir = 0;
      for (const p of pages) for (const t of pdfTables(p)) {
        // pokračování téhož směru pod předchozí tabulkou (nový řádek čísel spojů, stejná stanice i km na rozhraní) → stejný směr
        const a = prevT?.rows[prevT.rows.length - 1], b = t.rows[0];
        const kmTrend = rr => { const k = rr.map(r => parseFloat(String(r.kmKey || '').replace(',', '.'))).filter(x => !isNaN(x)); return k.length >= 2 ? Math.sign(k[k.length - 1] - k[0]) : 0; };
        const seen = new Set((prevT?.rows || []).map(r => norm(r.name)));
        const cont = a && b && prevT.page === t.page && a.name && norm(a.name) === norm(b.name) && t.rows.length > 1 &&
          ((a.kmKey && a.kmKey === b.kmKey && kmTrend(prevT.rows) !== 0 && kmTrend(prevT.rows) === kmTrend(t.rows)) || t.rows.slice(1).every(r => !seen.has(norm(r.name))));
        const dirIdx = cont ? prevDir : pdfGuessDir(t.rows, found);
        prevT = t; prevDir = dirIdx;
        const hd = pdfHeading(pages.find(p => p.n === t.page), t.top);
        IMP.push({ id: uid('i'), file: f.name, page: t.page, use: true, carrier: car, typ: bus ? 'bus' : 'vlak', dir: String(dirIdx), band: '', split: t.rows.some(r => r.pt), head: t.head, rows: t.rows, trat: hd.trat, linky: hd.linky });
        found++; n++;
      }
      if (!found) empty.push(f.name);
    } catch (err) { empty.push(f.name + ' (' + err.message + ')'); }
  }
  IMP.forEach(it => { if (!it.band) it.band = defaultBand(it); });
  st.textContent = (n ? `Nalezeno tabulek: ${IMP.length}. Zkontrolujte stanice, čísla spojů a časy, pak klikněte na Převzít.` : '') + (empty.length ? ` V souborech ${empty.join(', ')} se nenašla čitelná tabulka (naskenované PDF bez textu nelze převést, přepište je do šablony XLSX).` : '');
  renderImp();
}
function defaultBand(it) {
  const d = P.smery[+it.dir]; if (!d) return 'new';
  const i = d.pasma.findIndex(b => b.typ === it.typ);
  return i >= 0 ? String(i) : 'new';
}
function carrierOptions(sel) {
  const seen = new Set(); let o = `<option value="">— vyberte —</option>`;
  for (const c of P.dopravci) { seen.add(c.zkratka); o += `<option value="${esc(c.zkratka)}" ${c.zkratka === sel ? 'selected' : ''}>${esc(c.zkratka)} – ${esc(c.nazev)}</option>`; }
  for (const c of KJR_DOPRAVCI) if (!seen.has(c.zkratka)) o += `<option value="${esc(c.zkratka)}" ${c.zkratka === sel ? 'selected' : ''}>${esc(c.zkratka)} – ${esc(c.nazev)}</option>`;
  return o;
}
/* Podezřelá místa v importované tabulce: čas menší než předchozí ve sloupci, dva časy v jedné buňce,
   spoj bez čísla, stanice mimo číselník KJŘ (u vlaku). Zvýrazní se a vypíšou nad tabulkou. */
function impWarn(it) {
  const cells = new Set(), cols = new Set(), names = new Set(), msgs = [];
  const tm = v => { const m = /^x?(\d{1,2}):(\d{2})$/.exec(v || ''); return m ? +m[1] * 60 + +m[2] : null; };
  let back = 0, kol = 0;
  it.head.forEach((h, j) => {
    if (!h.cislo) cols.add(j);
    let prev = null, pi = -1;
    it.rows.forEach((r, ri) => { const t = tm(r.cells[j]); if (t == null) return; if (prev != null && t < prev && !(prev >= 20 * 60 && t < 5 * 60)) { cells.add(ri + ':' + j); back++; } prev = t; pi = ri; });
  });
  it.rows.forEach((r, ri) => (r.kol || []).forEach(j => { if (j < it.head.length) { cells.add(ri + ':' + j); kol++; } }));
  const st = new Set(KJR_STANICE.map(s => norm(s.n)));
  if (it.typ !== 'bus') it.rows.forEach((r, ri) => { if (r.name && !st.has(norm(r.name))) names.add(ri); });
  if (back) msgs.push(`${back}× čas menší než předchozí ve stejném sloupci`);
  if (kol) msgs.push(`${kol}× dva časy v jedné buňce (ponechán poslední)`);
  if (cols.size) msgs.push(`${cols.size} ${cols.size === 1 ? 'spoj' : cols.size < 5 ? 'spoje' : 'spojů'} bez čísla`);
  if (names.size) msgs.push(`${names.size}× stanice není v číselníku KJŘ`);
  return { cells, cols, names, msgs };
}
function renderImp() {
  const box = $('#pdfList');
  if (!IMP.length) { box.innerHTML = '<p class="note">Zatím žádná tabulka. Přidejte PDF od dopravců.</p>'; $('#pdfGo').disabled = true; return; }
  $('#pdfGo').disabled = !IMP.some(i => i.use);
  const M = IMPMETA;
  box.innerHTML = `<div class="imp"><label style="display:inline;color:var(--ink);font-weight:600"><input type="checkbox" data-imeta="use" ${M.use ? 'checked' : ''}> Převzít údaje o výluce z PDF</label> <span class="note">(přepíší datum, čas a místo v sekci Výluka; prázdné se nepřebírají)</span>
    <div class="impctl"><label>Platí od<input type="date" data-imeta="od" value="${esc(M.od)}"></label><label>Platí do<input type="date" data-imeta="do" value="${esc(M.do)}"></label><label>Čas výluky<input type="text" data-imeta="cas" value="${esc(M.cas)}"></label><label>Místo / trasa výluky<input type="text" data-imeta="trasa" value="${esc(M.trasa)}"></label></div></div>` + IMP.map((it, k) => {
    const d = P.smery[+it.dir];
    const dirOpts = P.smery.map((s, i) => `<option value="${i}" ${String(i) === it.dir ? 'selected' : ''}>${esc(dirLabel(s, i))}${headingText(s) ? ' · ' + esc(headingText(s)) : ''}</option>`).join('') + `<option value="new" ${it.dir === 'new' ? 'selected' : ''}>nový směr</option>`;
    const bandOpts = (d ? d.pasma.map((b, i) => `<option value="${i}" ${String(i) === it.band ? 'selected' : ''}>Pásmo ${i + 1} – ${b.typ === 'bus' ? 'NAD' : 'vlak'}</option>`).join('') : '') + `<option value="new" ${it.band === 'new' ? 'selected' : ''}>nové pásmo</option>`;
    const nc = it.head.length, W = impWarn(it), ex = it.split ? '<th></th>' : '';
    let g = `<tr><th></th>${ex}<th>Číslo spoje</th>${it.head.map((h, j) => `<td><input data-ih="${k}:${j}:cislo" value="${esc(h.cislo)}"${W.cols.has(j) ? ' class="warn" title="Chybí číslo spoje"' : ''}></td>`).join('')}</tr>`;
    g += `<tr><th></th>${ex}<th>Druh / označení</th>${it.head.map((h, j) => `<td><input data-ih="${k}:${j}:druh" value="${esc(h.druh)}"></td>`).join('')}</tr>`;
    g += `<tr><th></th>${ex}<th>Vlak / bus</th>${it.head.map((h, j) => `<td><select data-ih="${k}:${j}:typ"><option value="">(${it.typ === 'bus' ? 'bus' : 'vlak'})</option><option value="vlak" ${h.typ === 'vlak' ? 'selected' : ''}>vlak</option><option value="bus" ${h.typ === 'bus' ? 'selected' : ''}>bus</option></select></td>`).join('')}</tr>`;
    g += `<tr><th></th>${ex}<th>Značky</th>${it.head.map((h, j) => `<td><input data-ih="${k}:${j}:zn" value="${esc(h.zn || '')}" title="${esc((h.zn || '').split(' ').map(znPopis).filter(Boolean).join('; '))}"></td>`).join('')}</tr>`;
    g += `<tr><th></th>${ex}<th>Ze stanice</th>${it.head.map((h, j) => `<td><input data-ih="${k}:${j}:ze" value="${esc(h.ze || '')}"></td>`).join('')}</tr>`;
    g += `<tr><th></th>${ex}<th>Do stanice</th>${it.head.map((h, j) => `<td><input data-ih="${k}:${j}:do" value="${esc(h.do || '')}"></td>`).join('')}</tr>`;
    g += `<tr><th></th>${ex}<th></th>${it.head.map((_, j) => `<td><button class="small danger" data-idc="${k}:${j}" title="Vynechat sloupec">✕</button></td>`).join('')}</tr>`;
    it.rows.forEach((r, ri) => { g += `<tr><td><button class="small danger" data-idr="${k}:${ri}" title="Vynechat řádek">✕</button></td><th><input class="nm${W.names.has(ri) ? ' warn' : ''}" data-ir="${k}:${ri}" value="${esc(r.name)}" placeholder="stanice"${W.names.has(ri) ? ' title="Stanice není v číselníku KJŘ – zkontrolujte název"' : ''}></th>${it.split ? `<td><select data-ipt="${k}:${ri}" title="Úsek: vlak nebo náhradní autobusová doprava"><option value="vlak" ${r.pt !== 'bus' ? 'selected' : ''}>vlak</option><option value="bus" ${r.pt === 'bus' ? 'selected' : ''}>NAD</option></select></td>` : ''}${r.cells.map((v, j) => `<td><input data-ic="${k}:${ri}:${j}" value="${esc(v)}"${W.cells.has(ri + ':' + j) ? ' class="warn" title="Zkontrolujte čas (pořadí nebo dva časy v buňce)"' : ''}></td>`).join('')}</tr>`; });
    return `<details class="imp" open><summary><label><input type="checkbox" data-iuse="${k}" ${it.use ? 'checked' : ''}> ${esc(it.file)}, str. ${it.page}</label> · ${it.rows.length} stanic, ${nc} spojů</summary>
      <div class="impctl">
        <label>Dopravce<select data-icar="${k}"${it.carrier ? '' : ' class="warn" title="Dopravce se v PDF nenašel – vyberte ho (podle webu, odkud PDF pochází)"'}>${carrierOptions(it.carrier)}</select></label>
        <label>Vlak / bus<select data-ityp="${k}"><option value="vlak" ${it.typ === 'vlak' ? 'selected' : ''}>vlak</option><option value="bus" ${it.typ === 'bus' ? 'selected' : ''}>náhradní autobusová doprava</option></select></label>
        <label>Do směru<select data-idir="${k}">${dirOpts}</select></label>
        ${it.split ? '' : `<label>Do pásma<select data-iband="${k}">${bandOpts}</select></label>`}
        <label>Číslo tratě<input type="text" data-itrat="${k}" value="${esc(it.trat || '')}"></label>
        <label>Linky (nepovinné)<input type="text" data-ilinky="${k}" value="${esc(it.linky || '')}"></label>
      </div>
      ${it.split ? '<p class="note">Úsek NAD je určený podle piktogramu autobusu v tabulce: řádky označené NAD půjdou do pásma náhradní dopravy, ostatní do pásma vlaku. U každé stanice to jde změnit.</p>' : ''}
      ${it.carrier ? '' : '<p class="impwarn">Jméno dopravce v PDF chybí. Vyberte dopravce podle webu, odkud PDF pochází (výběr se použije pro všechny tabulky z tohoto souboru).</p>'}
      ${W.msgs.length ? `<p class="impwarn">Zkontrolujte zvýrazněná pole: ${esc(W.msgs.join(', '))}.</p>` : ''}
      <div class="scroll"><table class="ed impg">${g}</table></div></details>`;
  }).join('');
}
function openPdfImport(files) {
  const dlg = $('#pdfDlg'); if (!dlg.open) { IMP = []; IMPMETA = { od: '', do: '', cas: '', trasa: '', use: true }; dlg.showModal(); }
  renderImp();
  if (files?.length) pdfAddFiles(files);
}
$('#pdfList').addEventListener('input', e => {
  const t = e.target, ds = t.dataset;
  if (ds.imeta && t.type !== 'checkbox') { IMPMETA[ds.imeta] = t.value.trim(); return; }
  if (ds.itrat) { IMP[+ds.itrat].trat = t.value.trim(); return; }
  if (ds.ilinky) { IMP[+ds.ilinky].linky = t.value.trim(); return; }
  if (ds.ih) { const [k, j, f] = ds.ih.split(':'); IMP[+k].head[+j][f] = t.value.trim(); }
  else if (ds.ir) { const [k, ri] = ds.ir.split(':').map(Number); IMP[k].rows[ri].name = t.value; }
  else if (ds.ic) { const [k, ri, j] = ds.ic.split(':').map(Number); IMP[k].rows[ri].cells[j] = t.value.trim(); }
});
$('#pdfList').addEventListener('change', e => {
  const t = e.target, ds = t.dataset;
  if (ds.imeta === 'use') { IMPMETA.use = t.checked; return; }
  if (ds.ipt) { const [k, ri] = ds.ipt.split(':').map(Number); IMP[k].rows[ri].pt = t.value; return; }
  if (ds.ih && t.tagName === 'SELECT') { const [k, j, f] = ds.ih.split(':'); IMP[+k].head[+j][f] = t.value; }
  else if (ds.iuse) { IMP[+ds.iuse].use = t.checked; $('#pdfGo').disabled = !IMP.some(i => i.use); }
  else if (ds.icar) { // dopravce nenalezený v PDF: výběr platí pro všechny tabulky téhož souboru
    const it = IMP[+ds.icar], old = it.carrier; it.carrier = t.value;
    if (!old) { IMP.forEach(o => { if (o.file === it.file && !o.carrier) o.carrier = t.value; }); renderImp(); }
  }
  else if (ds.ityp) { const it = IMP[+ds.ityp]; it.typ = t.value; it.band = defaultBand(it); renderImp(); }
  else if (ds.idir) { const it = IMP[+ds.idir]; it.dir = t.value; it.band = defaultBand(it); renderImp(); }
  else if (ds.iband) IMP[+ds.iband].band = t.value;
});
$('#pdfList').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const ds = b.dataset;
  if (ds.idc) { const [k, j] = ds.idc.split(':').map(Number); IMP[k].head.splice(j, 1); IMP[k].rows.forEach(r => r.cells.splice(j, 1)); renderImp(); }
  else if (ds.idr) { const [k, ri] = ds.idr.split(':').map(Number); IMP[k].rows.splice(ri, 1); renderImp(); }
});
$('#pdfMore').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) pdfAddFiles(f); });
$('#pdfCancel').onclick = () => { $('#pdfDlg').close(); IMP = []; };
$('#pdfGo').onclick = () => {
  const items = IMP.filter(i => i.use && i.rows.length && i.head.length);
  // nejdřív směr TAM (zastávky se z něj přebírají do směru ZPĚT), pak ostatní
  items.sort((a, b) => (a.dir === 'new') - (b.dir === 'new') || (+a.dir || 0) - (+b.dir || 0));
  let spoju = 0, newDirs = {};
  for (const it of items) {
    syncMirrors();
    let dst;
    if (it.dir === 'new') { dst = { id: uid('s'), nazev: '', trat: '', poznamka: '', vlastniPozn: false, pasma: [{ id: uid('p'), typ: it.typ, zastavky: [] }], sloupce: [] }; P.smery.push(dst); it.band = '0'; }
    else dst = P.smery[+it.dir];
    if (!dst) continue;
    const kod = it.carrier ? carrierKey(it.carrier) : (P.dopravci[0]?.kod || '');
    const rows = it.rows.filter(r => r.name.trim());
    // úseky vlak / NAD: podle piktogramu autobusu v řádcích (it.split), jinak celá tabulka do jednoho pásma
    const segs = [];
    for (const r of rows) { const ty = it.split ? (r.pt || it.typ) : it.typ; const g = segs[segs.length - 1]; if (g && g.typ === ty) g.rows.push(r); else segs.push({ typ: ty, rows: [r] }); }
    const pas = dst.pasma.map(b => ({ id: uid('p'), typ: b.typ, zastavky: [] }));
    if (segs.length <= 1) { let bi = it.band === 'new' ? dst.pasma.length : +it.band; if (bi >= pas.length) { bi = pas.length; pas.push({ id: uid('p'), typ: it.typ, zastavky: [] }); } if (segs[0]) segs[0].bi = bi; }
    else { let p0 = 0; for (const g of segs) { let i = pas.findIndex((b, k) => k >= p0 && b.typ === g.typ); if (i < 0) { i = pas.length; pas.push({ id: uid('p'), typ: g.typ, zastavky: [] }); } g.bi = i; p0 = i + 1; } }
    for (const g of segs) {
      // prázdné předvyplněné zastávky cílového pásma (bez názvu a bez časů) uvolní místo importovaným
      const db = dst.pasma[g.bi];
      if (db && !dst.zrcadlo) db.zastavky = db.zastavky.filter(z => z.nazev || dst.sloupce.some(c => c.spoje[g.bi]?.casy[z.id]));
      const sb = pas[g.bi];
      // přestupní tratě psané za názvem stanice („Hostivice 121,122“) patří do pole tratí
      sb.zastavky = g.rows.map(r => { const m = r.name.trim().match(/^(.*?\p{L}.*?)\s+(\d{3}(?:\s*,\s*\d{3})*)$/u); const nm = m ? m[1] : r.name.trim(); return { id: uid('z'), km: r.km || '', nazev: nm, tucne: false, nad: sb.typ === 'bus', trate: r.trate || (m ? m[2].replace(/\s*,\s*/g, ', ') : (autoTrate(nm, it.trat) || '')) }; });
    }
    const src = { id: uid('s'), nazev: '', pasma: pas, sloupce: it.head.map((h, j) => {
      const spoje = pas.map(() => null);
      for (const g of segs) {
        const sb = pas[g.bi], casy = {}; g.rows.forEach((r, ri) => { if (r.cells[j]) casy[sb.zastavky[ri].id] = r.cells[j]; });
        if (!Object.keys(casy).length) continue;
        const typ = segs.length > 1 ? (sb.typ === 'vlak' ? 'vlak' : (h.typ || 'bus')) : (h.typ || sb.typ);
        let zn = String(h.zn || '').split(/\s+/).filter(Boolean); if (typ === 'bus' && !zn.includes('bus')) zn.unshift('bus'); if (typ !== 'bus') zn = zn.filter(z => z !== 'bus');
        spoje[g.bi] = { typ, druh: typ === 'bus' && /^(bus|nad|autobus)$/i.test(h.druh) ? '' : h.druh || '', cislo: h.cislo || '', dopravce: kod, znacky: zn.join(' '), barva: '', casy };
      }
      return { id: uid('c'), ze: h.ze || '', do: h.do || '', spoje };
    }).filter(c => c.spoje.some(Boolean)) };
    if (it.trat) dst.trat = it.trat;
    if (it.linky) dst.linky = it.linky;
    const r = mergeDirection(src, dst); spoju += r.spoju;
  }
  if (IMPMETA.use) for (const f of ['od', 'do', 'cas', 'trasa']) if (IMPMETA[f]) P.meta[f] = IMPMETA[f];
  syncMirrors();
  $('#pdfDlg').close(); IMP = [];
  renderAll();
  msg(`Z PDF převzato ${spoju} spojů. Spoje jsou zařazené podle času; zkontrolujte tabulky a náhled.`);
};

async function svgToJpeg(svg, wpx) {
  const img = new Image();
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await new Promise((ok, ko) => { img.onload = ok; img.onerror = () => ko(new Error('stránku nelze převést na obrázek')); img.src = url; });
  const c = document.createElement('canvas'); c.width = wpx; c.height = Math.round(wpx * PAGE_H / PAGE_W);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.92);
}
$('#btnPdf').onclick = async () => {
  if (!window.jspdf) { msg('Knihovna pro PDF se nenačetla. Zkontrolujte připojení k internetu.'); return; }
  const b = $('#btnPdf'); b.disabled = true; b.textContent = 'Připravuji PDF…';
  try {
    const pages = buildPages();
    const f = fmt(), F = FORMATS[f];
    const pdf = new jspdf.jsPDF({ unit: 'mm', format: f.toLowerCase(), orientation: 'portrait', compress: true });
    for (let i = 0; i < pages.length; i++) { if (i) pdf.addPage(f.toLowerCase(), 'portrait'); pdf.addImage(await svgToJpeg(pages[i], F.px), 'JPEG', 0, 0, F.w, F.h); }
    pdf.setProperties({ title: `Výlukový jízdní řád ${P.meta.trasa || ''}`, creator: 'Výlukové JŘ – prototyp SŽ' });
    await saveFile(`vylukovy-jr-${slug(P.meta.trasa)}-${f}.pdf`, pdf.output('blob'), 'application/pdf');
  } catch (e) { msg('PDF se nepodařilo vytvořit: ' + e.message); }
  b.disabled = false; b.textContent = `Stáhnout PDF (${fmt()})`;
};
$('#btnPrint').onclick = () => { const F = FORMATS[fmt()]; $('#pageSize').textContent = `@media print{@page{size:${fmt()} portrait;margin:0}#printArea svg{width:${F.w}mm;height:${F.h}mm}}`; $('#printArea').innerHTML = buildPages().join(''); window.print(); };
function renderFormat() { document.querySelectorAll('[data-format]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.format === fmt()))); $('#btnPdf').textContent = `Stáhnout PDF (${fmt()})`; }
document.querySelectorAll('[data-format]').forEach(b => b.addEventListener('click', () => { P.meta.format = b.dataset.format; renderFormat(); renderPreview(); }));

/* ============ Výběr značek JŘ ============ */
let ZP = null; // {j, bi}
function iconPreview(k) { if (!ICONS.includes(k)) return `<b>${esc(k)}</b>`; const w = iconW(k, 10); return `<svg viewBox="-0.5 -9.5 ${(w + 1).toFixed(2)} 12" height="16" style="width:${((w + 1) * 16 / 12).toFixed(1)}px;flex:none" aria-hidden="true">${glyphSVG(k, 0, 0, 10, k === 'bus' ? RED : 'currentColor')}</svg>`; }
function openZnPicker(j, bi, anchor) {
  ZP = { j, bi };
  const pop = $('#znPop');
  pop.hidden = false;
  renderZnPicker();
  const r = anchor.getBoundingClientRect(), w = Math.min(380, window.innerWidth - 16);
  pop.style.width = w + 'px';
  pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + window.scrollX + 'px';
  pop.style.top = r.bottom + window.scrollY + 4 + 'px';
}
function znTokens() { const s = dir().sloupce[ZP.j]?.spoje[ZP.bi]; return String(s?.znacky || '').split(/\s+/).filter(Boolean); }
function setZnTokens(tok) {
  const d = dir(), c = d.sloupce[ZP.j]; if (!c) return;
  const s = ensureSp(c, ZP.bi); s.znacky = tok.join(' ');
  const inp = document.querySelector(`[data-sp="${ZP.j}:${ZP.bi}:znacky"]`); if (inp) inp.value = s.znacky;
  renderZnPicker(); renderPreview();
}
function renderZnPicker() {
  if (!ZP) return;
  const on = new Set(znTokens());
  const vlastni = { ...(P.meta.znacky || {}) };
  for (const k of on) if (!ZN_POPIS[k] && !(k in vlastni)) vlastni[k] = '';
  const groups = {};
  ZNACKY.forEach(z => (groups[z.g] ||= []).push(z));
  let h = `<div class="znhead"><b>Značky spoje</b><button class="small" data-znclose>Hotovo</button></div>`;
  for (const [g, arr] of Object.entries(groups)) h += `<div class="zng">${g}</div><div class="zngrid">${arr.map(z => `<button class="small" aria-pressed="${on.has(z.k)}" data-zntog="${esc(z.k)}" title="${esc(z.t)}">${iconPreview(z.k)}<span>${esc(z.t)}</span></button>`).join('')}</div>`;
  h += `<div class="zng">Vlastní značky a poznámky</div>`;
  const vk = Object.keys(vlastni);
  h += vk.length ? `<div class="znv">${vk.map(k => `<div><button class="small" aria-pressed="${on.has(k)}" data-zntog="${esc(k)}" title="Zapnout/vypnout u spoje"><b>${esc(k)}</b></button><input type="text" data-znpopis="${esc(k)}" value="${esc(vlastni[k])}" placeholder="popis do vysvětlivek"><button class="small danger" data-zndel="${esc(k)}" title="Odebrat ze seznamu">✕</button></div>`).join('')}</div>` : '';
  h += `<div class="znadd"><input type="text" id="znNewK" placeholder="značka, např. a" maxlength="6"><input type="text" id="znNewT" placeholder="popis, např. nejede 24. 12."><button class="small" data-znadd>Přidat</button></div>`;
  h += `<p class="note">Vybrané značky se vytisknou v hlavičce spoje a s popisem ve vysvětlivkách pod tabulkou.</p>`;
  $('#znPop').innerHTML = h;
}
function closeZnPicker() { ZP = null; $('#znPop').hidden = true; }
$('#ed').addEventListener('click', e => {
  const b = e.target.closest('[data-znpick]');
  const inp = e.target.closest('input[data-sp$=":znacky"]');
  if (b) { const [j, bi] = b.dataset.znpick.split(':').map(Number); openZnPicker(j, bi, b.closest('td')); }
  else if (inp) { const [j, bi] = inp.dataset.sp.split(':').map(Number); if (!ZP || ZP.j !== j || ZP.bi !== bi) openZnPicker(j, bi, inp.closest('td')); }
});
$('#ed').addEventListener('input', e => { if (ZP && e.target.matches('input[data-sp$=":znacky"]')) renderZnPicker(); });
$('#znPop').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || !ZP) return;
  if (t.dataset.znclose != null) { closeZnPicker(); return; }
  if (t.dataset.zntog != null) { const k = t.dataset.zntog, tok = znTokens(); const i = tok.indexOf(k); if (i >= 0) tok.splice(i, 1); else tok.push(k); setZnTokens(tok); return; }
  if (t.dataset.zndel != null) { const k = t.dataset.zndel; if (P.meta.znacky) delete P.meta.znacky[k]; setZnTokens(znTokens().filter(x => x !== k)); return; }
  if (t.dataset.znadd != null) {
    const k = $('#znNewK').value.trim().replace(/\s+/g, ''), tx = $('#znNewT').value.trim();
    if (!k) { msg('Napište značku (např. a, b, ●).'); return; }
    P.meta.znacky ||= {}; P.meta.znacky[k] = tx || P.meta.znacky[k] || '';
    const tok = znTokens(); if (!tok.includes(k)) tok.push(k); setZnTokens(tok);
  }
});
$('#znPop').addEventListener('input', e => { const k = e.target.dataset.znpopis; if (k == null) return; P.meta.znacky ||= {}; P.meta.znacky[k] = e.target.value; renderPreview(); });
document.addEventListener('mousedown', e => { if (ZP && !e.target.closest('#znPop') && !e.target.closest('.zn')) closeZnPicker(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ZP) closeZnPicker(); });

/* Našeptávač zastávek NAD: nepovinná nabídka z číselníku zastávek CIS JŘ (zastavky-bus.json,
   aktualizuje se týdně přes GitHub Action). Ruční zápis zůstává, nabídka nic nevynucuje. */
let BUSZ = null, BUSZ_P = null, busSugI = -1, busSugT = null;
function loadBusZ() {
  return BUSZ_P ||= fetch('zastavky-bus.json').then(r => { if (!r.ok) throw 0; return r.json(); })
    .then(j => (BUSZ = j.zastavky.map(n => { const h = ' ' + norm(n); return [n, / zel ?(st|zast)\b/.test(h) ? h + ' | nadrazi' : h]; })))
    .catch(() => { BUSZ_P = null; return null; });
}
function busFind(q) {
  const nq = norm(q); if (nq.length < 2 || !BUSZ) return [];
  const tok = nq.split(' ').map(w => ' ' + w), res = [];
  for (const [n, h] of BUSZ) if (tok.every(w => h.includes(w))) res.push([h.startsWith(' ' + nq) ? 0 : 1, n]);
  res.sort((a, b) => a[0] - b[0] || a[1].length - b[1].length || a[1].localeCompare(b[1], 'cs'));
  return res.slice(0, 30).map(r => r[1]);
}
const busSug = document.createElement('div'); busSug.id = 'busSug'; busSug.hidden = true; busSug.setAttribute('role', 'listbox'); document.body.appendChild(busSug);
function busSugHide() { busSug.hidden = true; busSugI = -1; busSugT = null; }
function busSugMark() { [...busSug.querySelectorAll('.o')].forEach((el, i) => { el.classList.toggle('on', i === busSugI); if (i === busSugI) el.scrollIntoView({ block: 'nearest' }); }); }
function busSugShow(t) {
  const list = busFind(t.value);
  if (!list.length) { busSugHide(); return; }
  busSugT = t; busSugI = -1;
  busSug.innerHTML = list.map(n => `<div class="o" role="option">${esc(n)}</div>`).join('') + '<div class="src">Zastávky: CIS JŘ (MD) · lze psát i ručně · Esc zavře</div>';
  const r = t.getBoundingClientRect();
  busSug.style.left = Math.max(4, Math.min(r.left, innerWidth - 344)) + 'px'; busSug.style.minWidth = r.width + 'px';
  const below = innerHeight - r.bottom; busSug.style.maxHeight = Math.max(160, Math.min(320, Math.max(below, r.top) - 12)) + 'px';
  if (below >= 180 || below >= r.top) { busSug.style.top = r.bottom + 2 + 'px'; busSug.style.bottom = ''; } else { busSug.style.top = ''; busSug.style.bottom = innerHeight - r.top + 2 + 'px'; }
  busSug.hidden = false;
}
function busSugPick(i) { const t = busSugT, el = busSug.querySelectorAll('.o')[i]; if (!t || !el) return; t.value = el.textContent; busSugHide(); t.dispatchEvent(new Event('input', { bubbles: true })); }
busSug.addEventListener('mousedown', e => { e.preventDefault(); const el = e.target.closest('.o'); if (el) busSugPick([...busSug.querySelectorAll('.o')].indexOf(el)); });
$('#ed').addEventListener('input', e => {
  const t = e.target; if (!t.matches('input[data-bus]')) return;
  if (e.isTrusted === false) return;
  if (BUSZ) busSugShow(t); else if (norm(t.value).length >= 2) loadBusZ().then(() => { if (document.activeElement === t) busSugShow(t); });
});
$('#ed').addEventListener('keydown', e => {
  if (busSug.hidden || e.target !== busSugT) return;
  const n = busSug.querySelectorAll('.o').length;
  if (e.key === 'ArrowDown') { busSugI = (busSugI + 1) % n; busSugMark(); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { busSugI = (busSugI - 1 + n) % n; busSugMark(); e.preventDefault(); }
  else if (e.key === 'Enter' && busSugI >= 0) { busSugPick(busSugI); e.preventDefault(); }
  else if (e.key === 'Escape') { busSugHide(); e.preventDefault(); }
});
$('#ed').addEventListener('focusout', e => { if (e.target === busSugT) busSugHide(); });
addEventListener('scroll', e => { if (!busSug.hidden && e.target !== busSug) busSugHide(); }, true);
addEventListener('resize', () => { if (!busSug.hidden) busSugHide(); });

/* ============ Předvyplnění z JŘ vlaků (CIS JŘ) ============
   Data: vlaky-jr.json (GitHub Action každý den převede JŘ vlaků SŽ z portal.cisjr.cz, viz nastroje/vlaky.py).
   Vlak = {c: číslo, d: druh, r: kód dopravce, o: první den kalendáře, b: bitmapa dnů (hex, bit 0 = den o), n: délka,
           z: [[stanice, příjezd, odjezd, úkony], …]} – časy v minutách od půlnoci prvního dne vlaku. */
// Kódy dopravců v datech SŽ (ResponsibleRU) → zkratka v číselníku dopravců KJŘ. Neznámý kód zůstane bez dopravce.
const JR_RU = { '1154': 'ČD', '3189': 'ARRIVA', '3246': 'RegioJet', '3752': 'RJ ÚK', '3288': 'GWTR', '3736': 'DLB CZ', '3616': 'LE', '3332': 'KŽC' };
const JR_RU_CIZI = { '1156': 'ZSSK', '1181': 'ÖBB', '1251': 'PKP Intercity' }; // zahraniční dopravci (jen pro seznam vlaků)
let JR = null, JR_P = null, JR_RES = null;
function loadJr() {
  return JR_P ||= fetch('vlaky-jr.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => {
    j.byName = new Map();
    j.stanice.forEach((s, i) => { const k = norm(s[1]); if (!j.byName.has(k)) j.byName.set(k, []); j.byName.get(k).push(i); if (s[2]) { const k2 = norm(s[2]); if (!j.byName.has(k2)) j.byName.set(k2, [i]); } });
    return (JR = j);
  }).catch(() => { JR_P = null; return null; });
}
const jrDays = (a, b) => Math.round((Date.UTC(...b.split('-').map((v, i) => i === 1 ? v - 1 : +v)) - Date.UTC(...a.split('-').map((v, i) => i === 1 ? v - 1 : +v))) / 864e5);
function jrRuns(v, day) { if (day < 0 || day >= v.n) return false; v._b ??= BigInt('0x' + v.b); return ((v._b >> BigInt(day)) & 1n) === 1n; }
const jrHM = m => m == null ? '' : `${Math.floor(((m % 1440) + 1440) % 1440 / 60)}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`;
const jrMin = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
/* Najde vlaky ze stanice a do stanice b, které jedou v daný den (podle odjezdu z první stanice úseku).
   S volbou cast se přidají i vlaky, které jedou jen po části úseku (alespoň dvě zastávky úseku ve stejném směru). */
function jrFind(a, b, den, od, doo, cast, pres) {
  const A = new Set(JR.byName.get(norm(a)) || []), B = new Set(JR.byName.get(norm(b)) || []), V = pres ? new Set(JR.byName.get(norm(pres)) || []) : null;
  const ok = (v, ia) => {
    const dep = v.z[ia][2] ?? v.z[ia][1]; if (dep == null) return null;
    if (!jrRuns(v, jrDays(v.o, den) - Math.floor(dep / 1440))) return null;  // odjezd po půlnoci = vlak vyjel předchozí den
    const t = ((dep % 1440) + 1440) % 1440;
    if ((od != null && t < od) || (doo != null && t > doo)) return null;
    return t;
  };
  const res = [], direct = [];
  for (const v of JR.vlaky) {
    const ia = v.z.findIndex(z => A.has(z[0])); if (ia < 0) continue;
    const ib = v.z.findIndex((z, i) => i > ia && B.has(z[0])); if (ib < 0) continue;
    if (V && !v.z.some((z, i) => i > ia && i < ib && V.has(z[0]))) continue;  // „přes“: vlak musí v této stanici zastavit
    direct.push([v, ia, ib]);
  }
  const used = new Set();
  for (const [v, ia, ib] of direct) { used.add(v); const t = ok(v, ia); if (t != null) res.push({ v, ia, ib, t }); }
  if (cast && direct.length) {
    // stanice úseku a jejich pořadí podle přímých vlaků
    const pos = new Map(); jrOrder(direct.map(([v, ia, ib]) => ({ v, ia, ib }))).forEach((st, k) => pos.set(st, k));
    for (const v of JR.vlaky) {
      if (used.has(v)) continue;
      let best = null;
      for (let i = 0; i < v.z.length; i++) {
        if (!pos.has(v.z[i][0])) continue;
        let j = i; while (j + 1 < v.z.length && pos.has(v.z[j + 1][0]) && pos.get(v.z[j + 1][0]) > pos.get(v.z[j][0])) j++;
        if (j > i && (!best || j - i > best[1] - best[0])) best = [i, j];
        i = j;
      }
      if (!best) continue;
      // jen vlaky, které v úseku začínají nebo končí (ne vlaky jiných tratí, které úsek jen zkříží nebo sdílí krajní stanici)
      const inner = st => pos.has(st) && !A.has(st) && !B.has(st);
      if (!(best[0] === 0 && inner(v.z[0][0])) && !(best[1] === v.z.length - 1 && inner(v.z[v.z.length - 1][0]))) continue;
      const t = ok(v, best[0]); if (t != null) res.push({ v, ia: best[0], ib: best[1], t, cast: true });
    }
  }
  return res.sort((x, y) => x.t - y.t);
}
/* Pořadí stanic ze všech vlaků (sloučení posloupností; rychlíky, které některé stanice projíždějí, se doplní „|“). */
function jrOrder(list) {
  const seqs = list.map(r => [r.cast ? 1 : 0, r.v.z.slice(r.ia, r.ib + 1).map(z => z[0])]).sort((x, y) => x[0] - y[0] || y[1].length - x[1].length).map(x => x[1]);
  let order = [];
  for (const s of seqs) {
    if (!order.length) { order = s.slice(); continue; }
    let pos = 0;
    for (const st of s) { const k = order.indexOf(st); if (k >= 0) pos = k + 1; else { order.splice(pos, 0, st); pos++; } }
  }
  return order;
}
/* Sestaví směr z vybraných vlaků. vyl = [stanice od, stanice do] úseku výluky: tabulka se rozdělí na pásma
   vlak – náhradní autobusová doprava – vlak (krajní stanice úseku jsou v obou sousedních pásmech). */
function jrDirection(list, a, b, vyl) {
  const order = jrOrder(list), stName = i => JR.stanice[i][1];
  // trať: číslo, které sdílí nejvíc stanic úseku (číselník KJŘ)
  const cnt = {}; for (const i of order) for (const t of (KJR_STANICE.find(o => norm(o.n) === norm(stName(i)))?.t || [])) cnt[t] = (cnt[t] || 0) + 1;
  const trat = Object.entries(cnt).sort((x, y) => y[1] - x[1])[0]?.[0] || '';
  // úseky (pásma) jako rozsahy indexů v order
  let segs = [[0, order.length - 1, 'vlak']], warn = '';
  if (vyl) {
    const find = n => { const ids = new Set(JR.byName.get(norm(n)) || []); return order.findIndex(i => ids.has(i)); };
    let x = find(vyl[0]), y = find(vyl[1]);
    if (x < 0 || y < 0 || x === y) warn = `Úsek výluky ${vyl[0]} – ${vyl[1]} neleží na trase ${a} – ${b}, tabulka není rozdělena.`;
    else {
      if (x > y) [x, y] = [y, x];
      segs = [];
      if (x > 0) segs.push([0, x, 'vlak']);
      segs.push([x, y, 'bus']);
      if (y < order.length - 1) segs.push([y, order.length - 1, 'vlak']);
    }
  }
  const bands = segs.map(([s0, s1, typ]) => {
    const zast = order.slice(s0, s1 + 1).map((i, k) => ({ id: uid('z'), km: '', nazev: stName(i), tucne: k === 0 || k === s1 - s0, nad: typ === 'bus' }));
    if (typ === 'vlak') for (const z of zast) z.trate = autoTrate(z.nazev, trat) || '';
    return { id: uid('p'), typ, zastavky: zast, ...(typ === 'vlak' ? { trat } : {}) };
  });
  const unknown = new Set();
  const cols = list.map(r => {
    const v = r.v, stops = new Map(v.z.slice(r.ia, r.ib + 1).map(z => [z[0], z]));
    const first = order.indexOf(v.z[r.ia][0]), last = order.indexOf(v.z[r.ib][0]);
    const zk = JR_RU[v.r]; let dop = '';
    if (zk && KJR_DOPRAVCI.some(d => d.zkratka === zk)) dop = carrierKey(zk); else unknown.add(v.r);
    const spoje = segs.map(([s0, s1, typ], bi) => {
      const lo = Math.max(s0, first), hi = Math.min(s1, last), casy = {}; let n = 0;
      for (let k = lo; k <= hi; k++) {
        const zid = bands[bi].zastavky[k - s0].id, z = stops.get(order[k]);
        if (!z) { if (typ === 'vlak') casy[zid] = '|'; continue; }
        const [, arr, dep, uk] = z; n++;
        const m = k === hi ? (arr ?? dep) : (dep ?? arr);
        casy[zid] = (typ === 'vlak' && (uk || '').includes('z') ? 'x' : '') + jrHM(m);
      }
      if (n < 2) return null;
      return typ === 'bus'
        ? { typ: 'bus', druh: '', cislo: v.c || '', dopravce: dop, znacky: 'bus', barva: '', casy }
        : { typ: 'vlak', druh: v.d || '', cislo: v.c || '', dopravce: dop, znacky: '', barva: '', casy };
    });
    const origin = stName(v.z[0][0]), dest = stName(v.z[v.z.length - 1][0]);
    return { id: uid('c'), ze: r.ia > 0 ? origin : '', do: r.ib < v.z.length - 1 ? dest : '', spoje };
  }).filter(c => c.spoje.some(Boolean));
  return { d: { id: uid('s'), nazev: '', trat, poznamka: '', vlastniPozn: false, pasma: bands, sloupce: cols }, unknown, warn };
}
function jrRender() {
  const r = JR_RES; if (!r) { $('#jrList').innerHTML = ''; $('#jrGo').disabled = true; return; }
  const row = (x, i, smer) => `<tr><td><input type="checkbox" data-jr="${smer}:${i}" ${x.off ? '' : 'checked'}></td><td>${esc([x.v.d, x.v.c].filter(Boolean).join(' '))}</td><td>${esc(JR_RU[x.v.r] || JR_RU_CIZI[x.v.r] || 'kód ' + x.v.r)}</td><td class="t">${jrHM(x.v.z[x.ia][2] ?? x.v.z[x.ia][1])}</td><td class="t">${jrHM(x.v.z[x.ib][1] ?? x.v.z[x.ib][2])}</td><td>${esc(JR.stanice[x.v.z[0][0]][1])} → ${esc(JR.stanice[x.v.z[x.v.z.length - 1][0]][1])}${x.cast ? ' <i>(jen část úseku)</i>' : ''}</td></tr>`;
  const tbl = (list, smer, t) => `<h3 style="margin:12px 0 4px">${esc(t)} – ${list.length} vlaků</h3><table><tr><th></th><th>Vlak</th><th>Dopravce</th><th>Odjezd</th><th>Příjezd</th><th>Celá trasa vlaku</th></tr>${list.map((x, i) => row(x, i, smer)).join('')}</table>`;
  $('#jrList').innerHTML = tbl(r.tam, 'tam', `${r.a} → ${r.b}`) + (r.zpet ? tbl(r.zpet, 'zpet', `${r.b} → ${r.a}`) : '');
  $('#jrGo').disabled = !(r.tam.length || r.zpet?.length);
}
$('#btnJr').onclick = async () => {
  const dlg = $('#jrDlg'); dlg.showModal();
  if (!$('#jrDen').value) $('#jrDen').value = P.meta.od || '';
  if (!JR) {
    $('#jrStatus').textContent = 'Načítám jízdní řády vlaků (asi 1–2 MB)…';
    const j = await loadJr();
    if (!j) { $('#jrStatus').textContent = 'Jízdní řády vlaků se nepodařilo načíst (soubor vlaky-jr.json). Zkuste to později.'; return; }
    $('#jrStanice').innerHTML = [...new Set(j.stanice.map(s => s[1]))].sort((x, y) => x.localeCompare(y, 'cs')).map(n => `<option value="${esc(n)}">`).join('');
  }
  $('#jrStatus').textContent = `Data CIS JŘ (Ministerstvo dopravy, JŘ vlaků Správy železnic), stav ke dni ${JR.vytvoreno.slice(0, 10).split('-').reverse().map(Number).join('. ')}.`;
};
$('#jrCancel').onclick = () => { $('#jrDlg').close(); };
/* Vynulování okna předvyplnění (při „Vynulovat formulář“) */
function jrReset() {
  for (const id of ['#jrOd', '#jrKam', '#jrPres', '#jrDen', '#jrCasOd', '#jrCasDo', '#jrVOd', '#jrVDo']) $(id).value = '';
  $('#jrZpet').checked = true; $('#jrCast').checked = true;
  JR_RES = null; jrRender(); $('#jrStatus').textContent = '';
}
$('#jrFind').onclick = () => {
  if (!JR) return;
  const a = $('#jrOd').value.trim(), b = $('#jrKam').value.trim(), den = $('#jrDen').value;
  const miss = [!a && 'Odkud', !b && 'Kam', !den && 'datum'].filter(Boolean);
  if (miss.length) { $('#jrStatus').textContent = 'Doplňte: ' + miss.join(', ') + '.'; return; }
  for (const s of [a, b, $('#jrPres').value.trim(), $('#jrVOd').value.trim(), $('#jrVDo').value.trim()]) if (s && !JR.byName.has(norm(s))) { $('#jrStatus').textContent = `Stanici „${s}“ v jízdních řádech vlaků nenacházím. Vyberte ji z nabídky.`; return; }
  const od = jrMin($('#jrCasOd').value), doo = jrMin($('#jrCasDo').value);
  const cast = $('#jrCast').checked, pres = $('#jrPres').value.trim(), vod = $('#jrVOd').value.trim(), vdo = $('#jrVDo').value.trim();
  if ((vod && !vdo) || (!vod && vdo)) { $('#jrStatus').textContent = 'Úsek výluky: vyplňte obě stanice (od i do), nebo nechte obě prázdné.'; return; }
  JR_RES = { a, b, den, pres, vyl: vod ? [vod, vdo] : null, tam: jrFind(a, b, den, od, doo, cast, pres), zpet: $('#jrZpet').checked ? jrFind(b, a, den, od, doo, cast, pres) : null };
  const n = JR_RES.tam.length + (JR_RES.zpet?.length || 0);
  $('#jrStatus').textContent = n ? 'Zkontrolujte seznam, nepotřebné vlaky odškrtněte a klikněte na „Vložit do projektu“.' : 'V zadaný den a čas nejede v tomto úseku žádný přímý vlak.';
  jrRender();
};
$('#jrList').addEventListener('change', e => { const k = e.target.dataset.jr; if (!k) return; const [smer, i] = k.split(':'); JR_RES[smer][+i].off = !e.target.checked; });
$('#jrGo').onclick = () => {
  const r = JR_RES; if (!r) return;
  const out = [], unknown = new Set(), warns = [];
  for (const [list, a, b] of [[r.tam, r.a, r.b], [r.zpet, r.b, r.a]]) {
    const sel = (list || []).filter(x => !x.off); if (!sel.length) continue;
    const { d, unknown: u, warn: w } = jrDirection(sel, a, b, r.vyl); u.forEach(x => unknown.add(x)); if (w) warns.push(w); out.push(d);
  }
  if (!out.length) return;
  const empty = P.smery.every(s => !s.sloupce.length);
  if (empty) { P.smery = out; cur = 0; } else { P.smery.push(...out); cur = P.smery.length - out.length; }
  if (!P.meta.trasa) P.meta.trasa = r.vyl ? `${r.vyl[0]} – ${r.vyl[1]}` : `${r.a} – ${r.b}`;
  if (!P.meta.od) P.meta.od = r.den;
  if (!P.meta.do) P.meta.do = r.den;
  $('#jrDlg').close(); JR_RES = null; jrRender();
  renderAll(); persist();
  msg(`Vloženo ${out.reduce((s, d) => s + d.sloupce.length, 0)} vlaků. ` + (r.vyl && !warns.length ? 'V pásmu NAD jsou zatím názvy stanic a časy vlaků: přepište je na zastávky a časy autobusů.' : 'Označte úsek NAD: rozdělte pásmo nebo přidejte pásmo „náhradní autobusová doprava“.') + (warns.length ? ' ' + [...new Set(warns)].join(' ') : '') + (unknown.size ? ` U vlaků dopravce s kódem ${[...unknown].join(', ')} doplňte dopravce ručně.` : ''));
};

function renderAll() { closeZnPicker(); fillLogos(); renderMeta(); renderFormat(); renderCarriers(); renderTabs(); renderEditor(); renderPreview(); }
window.__vjr = { get P() { return P; }, buildPages, svgToJpeg, rowsToDirection, mergeDirection, parseCSV, directionToRows, rowsToCSV, demoProject, reset: () => { P = demoProject(); cur = 0; renderAll(); }, emptyProject: emptyProject2, syncMirrors, pdfPages, loadJr, jrFind, jrDirection };
renderAll();
}
