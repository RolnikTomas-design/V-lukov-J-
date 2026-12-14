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
function spColor(s) { if (!s) return INK; if (s.barva) return s.barva; if (s.typ !== 'bus') return INK; const m = P.meta.barvyDruhu?.[String(s.druh || '').trim()]; return m || (barvyLinek() && BUS_COLORS[s.druh]) || RED; }
function spTitle(s) { return s.typ === 'bus' ? s.cislo : [s.druh && s.druh !== 'Os' ? s.druh : '', s.cislo].filter(Boolean).join(' '); }

function headerLines(s) {
  const tok = String(s.znacky || '').split(/\s+/).filter(Boolean);
  const line2 = s.typ === 'bus' ? [s.druh, ...tok].filter(Boolean) : tok;
  const max = L.colW - 4;
  const lines = [[]];
  if (String(s.linka || '').trim()) { lines.unshift([String(s.linka).trim()]); }
  // šířka řádku včetně mezer mezi symboly (dřív se mezery nepočítaly a dlouhý řádek přetékal do sousedního sloupce)
  for (const k of line2) { const cur = lines[lines.length - 1]; if (cur.length && tokensWidth([...cur, k], L.fs * HS) > max) lines.push([]); lines[lines.length - 1].push(k); }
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
  const lk = dashToArrow(d.linky || '').trim().replace(/^\((.*)\)$/, '$1'), lt = lk ? ' (' + lk + ')' : '';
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
      const trate = P.meta.trateUStanic !== false && z.trate ? dashToArrow(z.trate) : '';
      // název stanice v plné velikosti (zmenší se jen sám příliš dlouhý); čísla přestupních tratí se zmenší, případně zkrátí „…“
      // smíšené pásmo (vlak i NAD v jednom řádku): u stanice, kde v řádku zastavuje i NAD, malý symbol autobusu za názvem
      const busHere = b.smis && cols.some(c => { const s = c.spoje[r.bi], v = s?.casy[z.id]; return s?.typ === 'bus' && v && v.trim() !== '|'; });
      const bw = busHere ? iconW('bus', fs * 0.8) + fs * 0.35 : 0;
      const avail = L.nameW + L.sideW - 8 - bw;
      let nfs = fs; while (nfs > 5 && tw(z.nazev, nfs, z.tucne) > avail) nfs -= 0.2;
      let tr = trate, tfs = nfs; const room = () => avail - tw(z.nazev, nfs, z.tucne) - tw(' ', tfs);
      if (tr) {
        while (tfs > Math.max(4.5, nfs * 0.7) && tw(tr, tfs) > room()) tfs -= 0.2;
        if (tw(tr, tfs) > room()) { const parts = tr.split(/\s*,\s*/); while (parts.length > 1 && tw(parts.join(',') + '…', tfs) > room()) parts.pop(); tr = parts.join(',') + '…'; if (tw(tr, tfs) > room()) tr = ''; }
      }
      o += `<text x="${x0 + L.kmW + 3}" y="${base}" fill="${tc}" font-size="${nfs.toFixed(2)}"><tspan ${z.tucne ? 'font-weight="bold"' : ''}>${esc(z.nazev)}</tspan>${tr ? `<tspan${tfs !== nfs ? ` font-size="${tfs.toFixed(2)}"` : ''}> ${esc(tr)}</tspan>` : ''}</text>`;
      if (busHere) o += glyphSVG('bus', x0 + L.kmW + 3 + tw(z.nazev, nfs, z.tucne) + fs * 0.3, base, fs * 0.8, RED);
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
/* Geometrie řádku pod nadpisem (datum, čas, místo). Od 1.10.0: když se místo/trasa nevejde vedle data v plné velikosti,
   píše se na samostatný řádek pod datum (stejné písmo 20 pt) místo zmenšování; úvodní text a tabulka se posunou níž. */
const HDR_ROW2 = 26;
function headerGeom() {
  const m = P.meta, date = m.nepretrzita ? dateRangeNepr(m) : dateRange(m.od, m.do), route = m.trasa || 'Místo/trasa výluky';
  const cas = m.nepretrzita ? '' : String(m.cas || '').trim();
  const casGap = 29; // ikona hodin + mezera
  const leftW = s => tw(date, s, true, HFONT) + (cas ? 12 * s / 20 + casGap * s / 20 + tw(cas, s, true, HFONT) : 0);
  const fitDate = lim => { let ds = 20; while (ds > 10 && leftW(ds) > lim - 82.2 - 4) ds -= 0.25; return ds; };
  let ds = fitDate(cas ? 470 : 365);
  let dx = cas ? Math.max(0, 82.2 + leftW(ds) + 14 - PIN_X) : 0;
  const fitRoute = w => { let s = 20; while (s > 9 && tw(route, s, true, HFONT) > w) s -= 0.25; return s; };
  let rs = fitRoute(L.x0 + L.w - 379.94 - dx), wr = false;
  if (rs < 20 || ds < 20) {
    wr = true; ds = fitDate(L.x0 + L.w); dx = 0; rs = fitRoute(L.x0 + L.w - 82.2);
  }
  return { date, route, cas, casGap, ds, dx, rs, wr, extra: wr ? HDR_ROW2 : 0 };
}
function headerSVG() {
  const m = P.meta;
  const date = m.nepretrzita ? dateRangeNepr(m) : dateRange(m.od, m.do);
  const route = m.trasa || 'Místo/trasa výluky';
  // volitelný čas výluky: tiskne se jen vyplněný, mezi datem a místem s ikonou hodin; ikona a text místa se posunou doprava
  // (u nepřetržité výluky jsou časy přímo u data)
  const { cas, casGap, ds, dx, rs, wr, extra } = headerGeom();
  const uvod = uvodLines();
  let o = `<g font-family='${HFONT}' font-size="14" fill="${NAVY}" letter-spacing="-0.14">${uvod.map((u, i) => `<text x="42.52" y="${(161.16 + extra + i * 20.006).toFixed(2)}" font-size="${u.fs}">${esc(u.t)}</text>`).join('')}</g>`;
  o += `<g font-family='${HFONT}' font-weight="bold" fill="${NAVY}"><text x="82.2" y="127.32" font-size="${ds}">${esc(date)}</text>${cas ? (() => { const k = ds / 20, x0 = 82.2 + tw(date, ds, true, HFONT) + 12 * k, r = 8.2 * k, cx = x0 + r, cy = 127.32 - 7.1 * k; return `<g fill="none" stroke="#ec6707" stroke-width="${(2.1 * k).toFixed(2)}" stroke-linecap="round"><circle cx="${cx.toFixed(2)}" cy="${cy.toFixed(2)}" r="${r.toFixed(2)}"/><path d="M${cx.toFixed(2)} ${(cy - r * 0.6).toFixed(2)} V${cy.toFixed(2)} L${(cx + r * 0.45).toFixed(2)} ${(cy + r * 0.3).toFixed(2)}"/></g><text x="${(x0 + casGap * k).toFixed(2)}" y="127.32" font-size="${ds}">${esc(cas)}</text>`; })() : ''}${wr ? `<text x="82.2" y="${(126.56 + extra).toFixed(2)}" font-size="${rs}">${esc(route)}</text>` : `<text x="${(379.94 + dx).toFixed(2)}" y="126.56" font-size="${rs}">${esc(route)}</text>`}</g>${wr ? `<g transform="translate(${(82.2 - 379.94).toFixed(2)},${extra})">${SZ_PIN}</g>` : dx ? `<g transform="translate(${dx.toFixed(2)},0)">${SZ_PIN}</g>` : SZ_PIN}`;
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
/* Seznam náhradních zastávek NAD (pod poslední tabulkou). Od 1.8.0 obsahuje VŠECHNY zastávky NAD v pořadí jízdy (i mezilehlé, které
   žádnou stanici nenahrazují), u každé stanici vlaku, kterou nahrazuje (pole „za stanici“, z.za), a umístění zastávky (z.umisteni).
   Stanice úseku bez náhradní zastávky (b.stanice, vzniká při předvyplnění z JŘ vlaků) = není obsluhována.
   Seznam se tiskne, jen když má aspoň jedna zastávka NAD vyplněné „za stanici“ nebo umístění (jinak by opakoval tabulku). */
function nahradniRows() {
  if (P.meta.bezNahradnich) return [];
  const rows = [], seen = new Set(), seenSt = new Set();
  const smery = P.smery.some(s => s.sloupce.length) ? P.smery.filter(s => s.sloupce.length) : P.smery;
  const bands = smery.flatMap(d => d.pasma.filter(b => b.typ === 'bus'));
  if (!bands.some(b => b.zastavky.some(z => String(z.nazev || '').trim() && (String(z.za || '').trim() || String(z.umisteni || '').trim())))) return [];
  for (const b of bands) {
    const st = (b.stanice || []).map(s => s.trim()).filter(Boolean);
    const served = new Set(b.zastavky.filter(z => String(z.nazev || '').trim()).map(z => norm(String(z.za || '').trim())).filter(Boolean));
    const emitUnserved = upto => { for (const s of st.slice(0, upto)) { const k = norm(s); if (!served.has(k) && !seenSt.has(k)) { seenSt.add(k); rows.push({ st: s, nad: '', um: '' }); } } };
    for (const z of b.zastavky) {
      const n = String(z.nazev || '').trim(); if (!n) continue;
      const za = String(z.za || '').trim(), i = za ? st.findIndex(s => norm(s) === norm(za)) : -1;
      if (i >= 0) emitUnserved(i);
      const key = norm(n); if (seen.has(key)) continue; seen.add(key);
      const kSt = norm(za), first = za && !seenSt.has(kSt); if (za) seenSt.add(kSt);
      rows.push({ st: first ? za : '', nad: n, um: String(z.umisteni || '').trim() });
    }
    emitUnserved(st.length);
  }
  // samé dvojice „stanice = zastávka stejného názvu“ (hned po předvyplnění z JŘ vlaků) nic neříkají
  return rows.some(r => !r.nad || r.um || !r.st || norm(r.st) !== norm(r.nad)) ? rows : [];
}
const NAHR_FS = () => L.fs * 1.05;
const nahrDvaSloupce = rows => rows.length >= 4;
/* řádky sazby: při 4 a víc zastávkách dva sloupce vedle sebe (čte se shora dolů, pak vpravo) */
function nahradniVis(rows) {
  if (!nahrDvaSloupce(rows)) return rows.map(a => ({ a, b: null, two: false }));
  const h = Math.ceil(rows.length / 2); return rows.slice(0, h).map((a, i) => ({ a, b: rows[i + h] || null, two: true }));
}
const nahrTxt = r => r.nad ? r.nad + (r.um ? ', ' + r.um : '') : 'není obsluhována náhradní dopravou';
function nahrGeom(two) { const half = two ? (L.w - 14) / 2 : L.w; return { half, stW: half * 0.38, nadW: half * 0.62 - 4 }; }
function nahradniHeadH() { return NAHR_FS() * 1.35 * 2.2; }
function nahradniRowH(v) {
  const fs = NAHR_FS(), lh = fs * 1.35, g = nahrGeom(v.two);
  const n = r => r ? Math.max(wrap(nahrTxt(r), g.nadW, fs).length, wrap(r.st || ' ', g.stW - 4, fs).length) : 1;
  return lh * Math.max(1, n(v.a), n(v.b));
}
function nahradniSVG(vis, y, head) {
  const fs = NAHR_FS(), lh = fs * 1.35, two = vis[0]?.two, g = nahrGeom(two), xs = two ? [L.x0, L.x0 + g.half + 14] : [L.x0];
  let o = `<g font-family='${TFONT}' font-size="${fs}" fill="#000">`, yy = y;
  if (head) {
    yy += lh; o += `<text x="${L.x0}" y="${yy}" font-weight="bold">Náhradní zastávky:</text>`;
    yy += lh * 1.2;
    for (const x of xs) {
      o += `<text x="${x}" y="${yy}" font-weight="bold">Stanice (zastávka) vlaku</text><text x="${(x + g.stW).toFixed(2)}" y="${yy}" font-weight="bold">Zastávka autobusu NAD</text>`;
      o += `<line x1="${x}" x2="${(x + g.half).toFixed(2)}" y1="${(yy + fs * 0.35).toFixed(2)}" y2="${(yy + fs * 0.35).toFixed(2)}" stroke="#000" stroke-width="0.5"/>`;
    }
  }
  for (const v of vis) {
    yy += lh; const h = nahradniRowH(v) - lh;
    [v.a, v.b].forEach((r, c) => {
      if (!r || c >= xs.length) return; const x = xs[c];
      wrap(r.st || '', g.stW - 4, fs).forEach((ln, i) => { o += `<text x="${x}" y="${(yy + i * lh).toFixed(2)}">${esc(ln)}</text>`; });
      wrap(nahrTxt(r), g.nadW, fs).forEach((ln, i) => { o += `<text x="${(x + g.stW).toFixed(2)}" y="${(yy + i * lh).toFixed(2)}" fill="${r.nad ? RED : '#000'}" ${r.nad ? '' : 'font-style="italic"'}>${esc(ln)}</text>`; });
    });
    yy += h;
    for (let c = 0; c < xs.length; c++) if (c === 0 || v.b) o += `<line x1="${xs[c]}" x2="${(xs[c] + g.half).toFixed(2)}" y1="${(yy + fs * 0.35).toFixed(2)}" y2="${(yy + fs * 0.35).toFixed(2)}" stroke="#999" stroke-width="0.3"/>`;
  }
  return { svg: o + '</g>', h: yy - y + 4 };
}
function noteOf(d) { return d.vlastniPozn ? (d.poznamka || '') : (P.meta.poznamka || ''); }
function wrap(t, w, fs, fam) { const out = []; let line = ''; for (const word of String(t).split(/\s+/)) { const n = line ? line + ' ' + word : word; if (tw(n, fs, false, fam) > w && line) { out.push(line); line = word; } else line = n; } if (line) out.push(line); return out; }

function buildPages() {
  applyDensity();
  L.top = 199.2 + Math.max(0, uvodLines().length - 2) * 20.006 + headerGeom().extra;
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
  // seznam náhradních zastávek pod poslední tabulkou (při nedostatku místa pokračuje na další straně)
  const nr = nahradniVis(nahradniRows());
  if (nr.length) {
    let i = 0, head = true;
    while (i < nr.length) {
      const gap = first ? 0 : 10; let k = i, h = head ? nahradniHeadH() : 0;
      while (k < nr.length && y + gap + h + nahradniRowH(nr[k]) + 4 <= L.bottom) { h += nahradniRowH(nr[k]); k++; }
      if (k === i || (head && k - i < Math.min(3, nr.length))) { if (first) k = Math.max(k, i + 1); else { flush(); continue; } }
      y += gap; const r = nahradniSVG(nr.slice(i, k), y, head); body += r.svg; y += r.h; first = false; head = false; i = k;
      if (i < nr.length) flush();
    }
  }
  if (body || !pages.length) flush();
  return pages.map((p, i) => pageSVG(p.body, i, pages.length));
}
/* Stránkování (od 1.8.0): u vícestránkového JŘ „Strana 1 z 2 – pokračování na další straně“ */
function pageNoSVG(i, n) {
  if (!(n > 1)) return '';
  const t = `Strana ${i + 1} z ${n}` + (i < n - 1 ? ' – pokračování na další straně' : '');
  return `<text x="${L.x0 + L.w}" y="${L.bottom + 18}" text-anchor="end" font-family='${TFONT}' font-size="${(L.fs * 1.15).toFixed(2)}" font-weight="bold" fill="${NAVY}">${esc(t)}</text>`;
}
function pageSVG(body, i, n) {
  const demo = P.meta.ukazka ? `<text x="${L.x0 + L.w}" y="${L.bottom + 6}" text-anchor="end" font-family='${TFONT}' font-size="8" fill="${RED}">UKÁZKOVÁ DATA podle vzoru odboru komunikace SŽ – nejde o platný jízdní řád</text>` : '';
  const F = FORMATS[fmt()];
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${F.w}mm" height="${F.h}mm" viewBox="0 0 ${PAGE_W} ${PAGE_H}"><rect width="${PAGE_W}" height="${PAGE_H}" fill="#fff"/>${SZ_TPL_NOPIN}${headerSVG()}${body}${demo}${pageNoSVG(i, n)}</svg>`;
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
      nahledOknoObnov();
    } catch (e) { console.error(e); msg('Náhled se nepodařilo vykreslit: ' + e.message); }
    persist();
  }, 150);
}


/* ============ Náhled v samostatném okně (od 1.8.0) ============
   Okno se obnovuje při každé změně; dokud je otevřené, editor má celou šířku. Po zavření okna se náhled vrátí do stránky. */
let NAHLED_OKNO = null;
function nahledOknoObnov() {
  const w = NAHLED_OKNO;
  if (!w) return;
  if (w.closed) { NAHLED_OKNO = null; document.body.classList.remove('nahledOkno'); return; }
  const box = w.document.getElementById('pages'); if (!box) return;
  box.innerHTML = pagesCache.map((s, i) => `<figure><figcaption>Strana ${i + 1} z ${pagesCache.length} · ${fmt()}</figcaption><img alt="Náhled strany ${i + 1}" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}"></figure>`).join('');
}
$('#btnNahledOkno').onclick = () => {
  if (NAHLED_OKNO && !NAHLED_OKNO.closed) { NAHLED_OKNO.focus(); return; }
  const w = window.open('', 'vjr-nahled', 'width=900,height=1100');
  if (!w) { msg('Okno náhledu se neotevřelo. Povolte v prohlížeči vyskakovací okna pro tuto stránku.'); return; }
  w.document.open();
  w.document.write(`<!DOCTYPE html><html lang="cs"><head><meta charset="utf-8"><title>Náhled – Výlukový jízdní řád</title><style>body{margin:0;background:#5a6472;font:14px system-ui,sans-serif}#pages{display:flex;flex-direction:column;align-items:center;gap:16px;padding:16px}figure{margin:0;width:min(100%,1000px)}figcaption{color:#fff;margin-bottom:4px}img{width:100%;background:#fff;box-shadow:0 2px 12px rgba(0,0,0,.4)}</style></head><body><div id="pages"></div></body></html>`);
  w.document.close();
  NAHLED_OKNO = w; document.body.classList.add('nahledOkno');
  w.addEventListener('pagehide', () => setTimeout(nahledOknoObnov, 100));
  nahledOknoObnov();
};
setInterval(() => { if (NAHLED_OKNO && NAHLED_OKNO.closed) nahledOknoObnov(); }, 1500);
