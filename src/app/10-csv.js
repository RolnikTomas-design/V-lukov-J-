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
      const map = { dopravce: 'dopravce', typ: 'typ', druh: 'druh', cislo: 'cislo', linka: 'linka', znacky: 'znacky', tabule: 'tabule', barva: 'barva', cara: 'cara' };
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
    for (const [k, f] of [['#dopravce', 'dopravce'], ['#typ', 'typ'], ['#druh', 'druh'], ['#cislo', 'cislo'], ['#linka', 'linka'], ['#znacky', 'znacky'], ['#tabule', 'tabule'], ['#barva', 'barva'], ['#cara', 'cara']])
      if (f !== 'linka' || sp.some(s => s?.linka)) rows.push([b.typ, '', k, ...sp.map(s => s ? (f === 'dopravce' ? (carrier(s.dopravce)?.zkratka || s.dopravce) : s[f] || '') : '')]);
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

