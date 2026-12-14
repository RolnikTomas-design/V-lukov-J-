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
const COLLAB_RE = /^(tarifní|pásmo|zóna|km|vlak|vlaku|spoj|spoje|číslo)$/i; // popisky sloupců vlevo v řádku s čísly spojů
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
/* Kódy dnů a vybavení v linkovém JŘ autobusu (CIS JŘ): X = pracovní dny, 1–7, + = neděle a svátky, H = bezbariérové vozidlo; dvoupísmenné (ib, jb) = časové poznámky pod tabulkou */
const LIN_ZN = s => s === '+' ? ['†'] : s.split('').flatMap((c, i, a) => c === 'X' ? ['prac'] : c === 'H' ? ['vozik'] : c === '+' ? ['†'] : /\d/.test(c) ? [c] : i === 0 && /^[a-z]{2}$/.test(s) ? [s] : []);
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
    l.toks.forEach((t, ti) => {
      const p = out[out.length - 1], gap = p ? t.x - p.r : 99;
      // dvě čísla na začátku řádku, za nimi název stanice a dál časy: jsou to dva sloupce km (KODIS „18 13 Polanka … 9:04“), ne čas
      const wi = [1, 2, 3].find(k => /\p{L}{2,}/u.test(l.toks[ti + k]?.s || '') && l.toks.slice(ti + 1, ti + k).every(x => /^(\p{Lu}|[⟨<]|\d{1,2})$/u.test(x.s))); // název může začínat značkou „D“ / „⟨“ (linkový JŘ)
      const word = out.length <= 2 && wi != null && l.toks.slice(ti + wi + 1).filter(x => TIME_RE.test(x.s) || x.s.startsWith("§") || x.s === 'J').length >= 2;
      if (p && !isSym(p) && !isSym(t) && gap < t.h * 0.12 && !TIME_RE.test(p.s) && !TIME_RE.test(t.s)) {
        p.s += t.s; p.r = t.r; p.c = (p.x + p.r) / 2;
        // „7“ „0“„3“ → po slepení „03“ zkusit ještě čas s předchozí hodinou
        const q = out[out.length - 2];
        // (ne na začátku řádku před názvem zastávky: „12 12 D Lužná“ jsou dva sloupce km linkového JŘ)
        if (q && /^\d{1,2}$/.test(q.s) && /^\d{2}$/.test(p.s) && p.x - q.r < p.h * 1.1 && TIME_RE.test(q.s + ':' + p.s) && !(out.length === 2 && l.toks.slice(ti + 1, ti + 4).some(x => /\p{L}{2,}/u.test(x.s)))) { q.s += ':' + p.s; q.r = p.r; q.c = (q.x + q.r) / 2; out.pop(); }
        return;
      }
      if (p && /^\d$/.test(p.s) && /^\d[:.]\d{2}$/.test(t.s) && gap < t.h * 0.3 && TIME_RE.test(p.s + t.s)) { p.s += t.s; p.r = t.r; p.c = (p.x + p.r) / 2; return; }
      if (p && /^\d{1,2}$/.test(p.s) && /^\d{2}$/.test(t.s) && gap < t.h * 1.1 && !word && TIME_RE.test(p.s + ':' + t.s)) { p.s += ':' + t.s; p.r = t.r; p.c = (p.x + p.r) / 2; return; }
      out.push({ ...t });
    });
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
    nm = nm.replace(/^[x×]?[SRUVL]\d{1,3}\s+(?=\p{Lu})/u, '');        // linka před názvem („S41 Brno“, „xS41 Ivančice“ = expresní linka, „U13 Most“)
    nm = nm.replace(/(\d)\s+[a-zA-Z]$/u, '$1');                          // písmeno za čísly linek („Benešov nad Ploučnicí 331, 4062 o“)
    nm = nm.replace(/(\p{L})\d{3}(?:,\s*\d{3})*(?=\p{Lu})/u, '$1 ');       // čísla linek vlepená do názvu („Město127, 129, 134Albrechtice“)
    nm = nm.replace(/(\p{L}\.)\d{3}$/u, '$1');                           // … nebo za ním („Krnov, žel. st.310“)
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
function pdfTables(page, cast) {
  const { lines, hMed } = pdfLines(page.toks);
  // dvě (i více) tabulky vedle sebe (Trilex, Arriva R24): popisek „km“ se v řádku opakuje → stránka se rozdělí na svislé pruhy
  if (!cast) {
    const kmL = lines.find(ln => { const k = ln.toks.filter(t => /^km$/i.test(t.s)); return k.length >= 2 && k[k.length - 1].x - k[0].x > hMed * 20; });
    if (kmL) {
      const cuts = kmL.toks.filter(t => /^km$/i.test(t.s)).slice(1).map(t => { const L = Math.max(-Infinity, ...page.toks.filter(o => TIME_RE.test(o.s) && o.r < t.x - hMed).map(o => o.r)); return Math.min(t.x - hMed * 0.5, L + (t.x - L) * 0.5); }); // řez mezi posledním časem levé tabulky a popiskem km (dvě čísla km pod ním mohou začínat vlevo od něj)
      const parts = [...cuts, Infinity].map((c, i) => page.toks.filter(t => t.x >= (i ? cuts[i - 1] : -Infinity) && t.x < c));
      // každý pruh musí mít vlastní názvy stanic vlevo od časů (ne JŘ s názvy uprostřed a časy po stranách)
      const named = toks => pdfLines(toks).lines.filter(ln => { const k = ln.toks.findIndex(t => TIME_RE.test(t.s)); return k > 0 && ln.toks.slice(0, k).some(t => /\p{L}{3,}/u.test(t.s)); }).length >= 3;
      if (parts.every(named)) return parts.flatMap(toks => pdfTables({ ...page, toks }, true));
    }
  }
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
    } else if (cur && ln.toks.filter(t => /^[KJ]$/.test(t.s)).length >= 3 && !ln.toks.some(isSym) && ln.toks.some(t => /\p{L}{3,}/u.test(t.s)) && ln.y - lastY <= hMed * 4) lastY = ln.y; // zastávky, které spoje objíždějí (K) nebo projíždějí (J), tabulku nepřerušují
    else if (cur && isHeadLine(ln)) cur = null; // záhlaví dalšího směru pod tabulkou („Vlak  Os 7760  Os 7762 …“) začíná novou tabulku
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
    // linkový JŘ autobusu (CIS JŘ, např. IDZK): nad tabulkou řádek „číslo spoje“, v buňkách J = projíždí, K = jiná trasa, D před názvem = na znamení
    const linL = lines.find(ln => ln.y < tb.lines[0].y && ln.y > tb.lines[0].y - hMed * 8 && /číslo\s+spoje/i.test(ln.toks.filter(t => t.r <= leftEdge + hMed).map(t => t.s).join(' ')));
    const lin = !!linL;
    const cellOf = t => { const v = timeOf(t); if (v || !lin) return v; return t.s === 'J' ? '|' : null; };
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
      let name = (textG[0]?.txt || '').replace(lin ? /(\s+[xz]+)+$/ : /$^/, '').replace(lin ? /\s+(příj|odj)\.(?=\s)/g : /$^/, '').replace(lin ? /^(?:[^\p{L}\d]+\s*)?(?:D\s+)?/u : /$^/, '').replace(/\s+(příj|odj|př|od)\.?$/i, '').trim();
      const linD = lin && name && ln.toks.some(t => t.s === 'D' && t.r <= leftEdge);
      const busSym = ln.toks.some(t => t.s === '§bus' && t.r > leftEdge); // piktogram autobusu v buňkách řádku
      const xSym = name && ln.toks.some((t, k) => t.s === '§×' && t.r <= leftEdge + hMed * 0.2 && /\p{L}{2,}/u.test(ln.toks[k + 1]?.s || '')); // značka „na znamení“ písmem před názvem (ne před časem)
      const altT = textG.length > 1 ? textG[textG.length - 1].txt : '';
      const alt = altT.replace(/[^\p{L}]/gu, '').length >= 3 ? pretty(altT) : '';
      const cells = cols.map(() => ''), kol = [];
      ln.toks.forEach((t, k) => {
        const v0 = cellOf(t); if (!v0) return; const j = colOf(t); if (j < 0) return;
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
      { const cl = pdfCleanName(name); name = cl.name; var trate = lin ? '' : cl.trate; if (cl.x || xSym || linD) cells.forEach((v, j) => { if (v && v !== '|' && !/^x/.test(v)) cells[j] = 'x' + v; }); }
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
        for (const ln of lines.filter(l => l.y < lab[0].y && l.y > pb0 + hMed * 0.5 && l.y > lab[0].y - hMed * 5).reverse()) {
          const right = ln.toks.filter(t => t.r > leftEdge && !isSym(t) && !COLLAB_RE.test(t.s)).map(t => ({ ...t, s: t.s.replace(/^\//, '') })); // „/Sp 3054“ = číslo vlaku v protisměru; popisky („Tarifní“ i u druhé tabulky vpravo) se nepočítají
          if (!right.length && ln.toks.some(t => isSym(t) && t.r > leftEdge)) continue; // řádek jen se značkami (♿) mezi čísly spojů a popiskem
          if (right.length && right.every(t => NUM_RE.test(t.s) || DRUH_RE.test(t.s)) && right.some(t => NUM_RE.test(t.s)) && !ln.toks.some(t => t.r <= leftEdge && /\p{L}{3,}/u.test(t.s) && !COLLAB_RE.test(t.s))) y0 = ln.y; else break;
        }
        if (linL && linL.y < y0) y0 = linL.y;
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
        if (t.r <= leftEdge) { // druh vlaku těsně vlevo od prvního sloupce („Sp 3361“, KODIS)
          const nx = ln.toks[ln.toks.indexOf(t) + 1];
          if (DRUH_RE.test(t.s) && nx && nx.r > leftEdge && NUM_RE.test(nx.s) && nx.x - t.r < t.h * 1.5 && ln.y < top - 0.1 && ln.y >= Math.max(prevBottom + hMed * 1.5, top - hMed * 14)) { const jn = colOf(nx); if (jn >= 0) head[jn].druh ||= t.s; }
          continue;
        }
        if (zeYs.includes(ln.y) || doYs.includes(ln.y)) { // text zarovnaný vlevo v buňce: sloupec podle začátku slova
          const j = colOf({ c: t.x + colW * 0.45 }); if (j < 0 || isSym(t)) continue;
          txtAdd(head[j], zeYs.includes(ln.y) ? 'ze' : 'do', t.s); continue;
        }
        const j = colOf(t); if (j < 0) continue; const hd = head[j]; let m2;
        { const k = ln.toks.indexOf(t), pv = ln.toks[k - 1]; if (/^\//.test(t.s) || (pv && /^\/\p{L}+$/u.test(pv.s) && NUM_RE.test(t.s))) continue; } // „/Sp 3054“: druhé číslo vlaku se nepřebírá
        if (ln.y >= top - 0.1 || ln.y < Math.max(prevBottom + hMed * 1.5, top - hMed * 14)) continue;
        if (isSym(t) && symCols(ln) < 2) continue; // osamocený symbol (např. tarif v nadpisu) není značka spoje
        if (lin && ln === linL && /^\d{1,6}[a-z]?$/.test(t.s)) { hd.cislo = t.s.replace(/[a-z]$/, ''); continue; }
        if (lin && ln !== linL && ln.toks.some(x => /^(X|XH|H|[1-7]*\+)$/.test(x.s)) && /^(X|H|XH|[1-7]+\+?|\+|[a-z]{2})$/.test(t.s)) { for (const k of LIN_ZN(t.s)) if (!hd.zn.includes(k)) hd.zn.push(k); continue; }
        if (isSym(t)) { const k = t.s.slice(1); if (k === 'bus') hd.typ = 'bus'; else if (k === 'vlak') hd.typ ||= 'vlak'; if ((KJR_GLYFY[k] || ZN_POPIS[k]) && !hd.zn.includes(k)) hd.zn.push(k); }
        else if ((m2 = NUM_RE.exec(t.s))) { const d = Math.abs(cols[j].c - t.c); if (hd._cy !== ln.y || d < hd._cd) { hd.cislo = m2[1]; hd._cd = d; hd._cy = ln.y; } } // dvě čísla v jednom řádku u téhož sloupce (sousední spoj v této části nejede): platí bližší
        else if ((m2 = /^(\p{L}{1,3}\d{0,2}?)(\d{3,6})$/u.exec(t.s)) && DRUH_RE.test(m2[1])) { hd.druh = m2[1]; hd.cislo = m2[2]; }
        else if (DRUH_RE.test(t.s)) { // „R 96664“: druh patří ke sloupci čísla, které za ním hned následuje
          const nx = ln.toks[ln.toks.indexOf(t) + 1], jn = nx && /^\d{3,6}$/.test(nx.s) && nx.x - t.r < t.h * 1.5 ? colOf(nx) : -1;
          (jn >= 0 ? head[jn] : hd).druh = t.s;
        }
        else if (ZN_POPIS[t.s] && !/^\d$/.test(t.s) && !hd.zn.includes(t.s)) hd.zn.push(t.s);
      }
    }
    // tabulka začíná níž než její záhlaví (spoj jede jen v dolní části): číslo přesně nad sloupcem v řádku „vlak / Zug“ od konce předchozí tabulky
    if (!lin && head.every(h => !h.cislo)) for (const ln of lines) {
      if (ln.y >= top || ln.y <= prevBottom || !/\b(vlak|zug|spoj|bus)\b/i.test(ln.toks.filter(t => t.r <= leftEdge).map(t => t.s).join(' '))) continue;
      for (const t of ln.toks) { if (t.r <= leftEdge || !NUM_RE.test(t.s)) continue; const j = cols.findIndex(k => Math.abs(k.c - t.c) < hMed * 1.5); if (j >= 0 && !head[j].cislo) head[j].cislo = NUM_RE.exec(t.s)[1]; }
    }
    head.forEach(h => { delete h._cd; delete h._cy; });
    // když tabulka rozlišuje autobusy značkou, sloupce bez ní jsou vlaky
    if (lin) head.forEach(h => { h.typ = 'bus'; });
    if (head.some(h => h.typ === 'bus')) head.forEach(h => { if (!h.typ) h.typ = 'vlak'; });
    const keep = cols.map((_, j) => rows.some(r => r.cells[j] && r.cells[j] !== '|'));
    const fr = rows.map(r => { return { ...r, cells: r.cells.filter((_, j) => keep[j]), kol: (r.kol || []).filter(j => keep[j]).map(j => keep.slice(0, j).filter(Boolean).length) }; }).filter(r => r.name || r.cells.some(Boolean));
    // úsek NAD podle piktogramu autobusu (GW Train, Arriva): od prvního po poslední řádek s piktogramem, zbytek tabulky je vlak
    const bx = fr.map((r, i) => r.bus ? i : -1).filter(i => i >= 0);
    if (bx.length >= 2 && (bx[0] > 0 || bx[bx.length - 1] < fr.length - 1)) fr.forEach((r, i) => { r.pt = i >= bx[0] && i <= bx[bx.length - 1] ? 'bus' : 'vlak'; });
    fr.forEach(r => delete r.bus);
    out.push({ page: page.n, top, ...(lin ? { lin: true } : {}), head: head.filter((_, j) => keep[j]).map(h => ({ ...h, zn: h.zn.join(' ') })), rows: fr });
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
  let w = win.replace(/\b\d{1,2}\s*[:]\s*\d{2}\s*(?:hod\.?|h\.?)?/gi, ' ').replace(/\b\d{1,2}\s*\.\s*\d{2}\s*(?:hod\.?|h\.)/gi, ' ');
  // „od 14. prosince 2026 do 8. listopadu 2027 mimo 29. března …“: výjimky za „mimo / kromě / vyjma“ nejsou konec platnosti (od 1.8.0, O10)
  const ex = w.search(/[\s,(](?:mimo|kromě|vyjma|s\s+výjimkou)(?!\p{L})/iu);
  if (ex > 0 && /(?<!\p{L})od(?!\p{L})[^]*?\d[^]*?(?<!\p{L})do(?!\p{L})\s*\d{1,2}\s*\.\s*(?:\d{1,2}\s*\.|\p{L}{3,})/iu.test(w.slice(0, ex))) w = w.slice(0, ex);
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
  // JŘ po dnech: každá strana má v nadpisu jiné datum („Výlukový jízdní řád 01.12.2026“, „… 03. – 04.12. + 07. – 11.12.2026“) → platnost od prvního do posledního dne
  if (v && heads.length > 1) {
    const ds = heads.map(h => { const s = all.slice(h, h + 70).replace(/^výlukov[ýé]\s+jízdní\s+řád\s*/i, ''); return /^\d/.test(s) ? pdfValidity(cut(s.slice(0, 50))) : null; }).filter(Boolean);
    if (new Set(ds.map(x => x.od + x.do)).size > 1 && ds.some(x => x.od === v.od)) v = { od: ds.map(x => x.od).sort()[0], do: ds.map(x => x.do).sort().pop() };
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
        // časové poznámky linkového JŘ (ib, jb …): text z legendy pod tabulkou („ib – jede jen 5.12.26“) do vysvětlivek
        if (t.lin) for (const h of t.head) for (const k of String(h.zn).split(' ')) if (/^[a-z]{2}$/.test(k) && !(IMPMETA.znacky ||= {})[k]) {
          const m = pages.find(p => p.n === t.page).text.match(new RegExp(`(?:^|\\s)${k}\\s+[–-]\\s+(.+?)(?=\\s+\\S{1,3}\\s+[–-]\\s|$)`));
          if (m) IMPMETA.znacky[k] = m[1].trim();
        }
        IMP.push({ id: uid('i'), file: f.name, page: t.page, use: true, carrier: car, typ: bus || t.lin ? 'bus' : 'vlak', dir: String(dirIdx), band: '', split: t.rows.some(r => r.pt), head: t.head, rows: t.rows, trat: hd.trat, linky: hd.linky });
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
        <label>Úseky vlak / NAD<button class="small" data-isplit="${k}" title="${it.split ? 'Celá tabulka půjde do jednoho pásma' : 'U každé stanice zvolíte, zda patří do úseku vlaku, nebo náhradní autobusové dopravy (tabulka se rozdělí na pásma)'}">${it.split ? 'zrušit rozdělení' : 'rozdělit podle stanic'}</button></label>
        <label>Číslo tratě<input type="text" data-itrat="${k}" value="${esc(it.trat || '')}"></label>
        <label>Linky (nepovinné)<input type="text" data-ilinky="${k}" value="${esc(it.linky || '')}"></label>
      </div>
      ${it.split ? `<p class="note">${it.splitRucne ? 'U každé stanice zvolte vlak nebo NAD' : 'Úsek NAD je určený podle piktogramu autobusu v tabulce'}: řádky označené NAD půjdou do pásma náhradní dopravy, ostatní do pásma vlaku. U každé stanice to jde změnit.</p>` : ''}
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
  if (ds.isplit) { const it = IMP[+ds.isplit]; it.split = !it.split; if (it.split) { it.splitRucne = true; it.rows.forEach(r => { r.pt ||= it.typ; }); } renderImp(); return; }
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
  if (IMPMETA.znacky) P.meta.znacky = { ...IMPMETA.znacky, ...(P.meta.znacky || {}) };
  syncMirrors();
  $('#pdfDlg').close(); IMP = [];
  renderAll();
  msg(`Z PDF převzato ${spoju} spojů. Spoje jsou zařazené podle času; zkontrolujte tabulky a náhled.`);
};

