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
// Barevné pruhování: svislé čáry linek NAD mají podle vzoru vlastní barvu, střídanou v rámci druhu spoje.
// Od 1.5.0 jen se zapnutou volbou „Barevně rozlišit linky NAD“ (P.meta.barvyLinek); ve výchozím stavu je celé NAD červené.
const barvyLinek = () => !!P.meta.barvyLinek;
const LINE_PALETTE = { R: ['#e52121', '#f18522', '#e8318a', '#f6a544'], J: ['#2a3e91', '#7d4f9e'], P: ['#e52121'], Z: ['#25a951'], '*': ['#e52121', '#2a3e91', '#f18522', '#7d4f9e', '#e8318a', '#25a951'] };
let LINE_COLORS = new WeakMap();
function assignLineColors(d) {
  if (!barvyLinek()) { d.sloupce.forEach(c => c.spoje.forEach(s => s && LINE_COLORS.delete(s))); return; }  // výchozí stav: čára = barva spoje (červená)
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
/* Nepřetržitá výluka: „18. 1. 6:00 – 19. 1. 2027 10:00“ (rok u začátku jen při přechodu roku) */
function dateRangeNepr(m) {
  const a = fmtDate(m.od), b = fmtDate(m.do), ca = String(m.casOd || '').replace(/^0(\d)/, '$1'), cb = String(m.casDo || '').replace(/^0(\d)/, '$1');
  if (!a || !b) return dateRange(m.od, m.do);
  const sa = a.y === b.y ? a.s : `${a.s} ${a.y}`;
  return `${sa}${ca ? ' ' + ca : ''} – ${b.s} ${b.y}${cb ? ' ' + cb : ''}`;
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


/* Linky a tratě: „--“ (dvě krátké pomlčky) = šipka ⇔ jako ve Wordu (Symbol 219, F0DB), např. „S5 Praha ⇔ Kladno“ (od 1.10.0) */
const dashToArrow = v => String(v ?? '').replace(/--/g, '⇔');
function dashArrow(el) {
  if (!el.value.includes('--')) return;
  const p = el.selectionStart, before = el.value.slice(0, p ?? el.value.length);
  el.value = dashToArrow(el.value);
  if (p != null) { const q = dashToArrow(before).length; el.setSelectionRange(q, q); }
}
