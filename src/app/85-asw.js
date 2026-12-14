/* ============ Import NAD z exportů ASW JŘ (od 1.8.0) ============
   ASW JŘ (program na plánování náhradní autobusové dopravy) exportuje do XLSX dva tvary:
   - linkový JŘ „tam“ / „zpět“: řádky Pořadí, Číslo spoje NAD, Náhrada vlak, Časový kód…, pak zastávky (Uzel, Zast., Název, CIS, Pikt., Typ, Pásmo)
     a časy po sloupcích spojů; Typ „x“ = na znamení;
   - „celkový“: bloky s nadpisem trasy, „Platí od … do …“, „Dopravce: …“, řádky pořadí / číslo spoje / číslo vlaku a zastávky.
   V buňce „K“ = spoj zastávkou nejede (zrychlený autobus „Nikde nestaví“).
   Spoje se párují s vlaky v projektu podle čísla v řádku „Náhrada vlak“ / „číslo vlaku“: spoj 5504 doplní pásmo NAD sloupce vlaku 5504,
   spoj 305504 nebo 405511 (druhý autobus za vlak 5504 / 5511) se vloží jako další sloupec hned vedle. */
const ASW_TIME = /^\d{1,2}:\d{2}$/;
const aswCell = v => String(v ?? '').replace(/ /g, ' ').trim();
/* „HOŘICE,ŽEL.ST.“ → „Hořice,žel.st.“ (uzly jsou v exportu verzálkami) */
function aswName(s) {
  s = aswCell(s).replace(/\s+/g, ' ');
  if (s && s === s.toLocaleUpperCase('cs') && /\p{Lu}{3}/u.test(s)) { const l = s.toLocaleLowerCase('cs'); s = l.charAt(0).toLocaleUpperCase('cs') + l.slice(1); }
  return s;
}
/* Je to export ASW JŘ? (list s řádkem „Náhrada vlak“, nebo „číslo vlaku“ + „číslo spoje“) */
function aswDetect(sheets) {
  return sheets.some(({ rows }) => {
    const lab = rows.map(r => norm(aswCell(r[0]) || aswCell(r[1])));
    return lab.includes('nahrada vlak') || (lab.includes('cislo vlaku') && lab.includes('cislo spoje'));
  });
}
/* Rozbor listů → bloky {nazev, zast: [{nazev, cis, x}], spoje: [{vlak, poradi, casy: [čas | 'K' | '']}]} a meta {od, do, dopravce} */
function aswParse(sheets) {
  const bloky = [], meta = {};
  for (const { rows } of sheets) {
    const txt = rows.map(r => r.map(aswCell).join(' ')).join(' ');
    const pl = txt.match(/Plat[íi]\s+od\s+(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\s+do\s+(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})/i);
    if (pl && !meta.od) { const iso = (d, m, y) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; meta.od = iso(pl[1], pl[2], pl[3]); meta.do = iso(pl[4], pl[5], pl[6]); }
    const dp = txt.match(/Dopravce:\s*([^,]+?)\s*(?:,|$)/); if (dp && !meta.dopravce) meta.dopravce = dp[1].trim();
    let nameCol = 1, xCol = 0, title = '';
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i].map(aswCell), lab = norm(r[0] || r[1]);
      const h = r.map(norm); if (h.includes('nazev')) { nameCol = h.indexOf('nazev'); xCol = h.indexOf('typ'); }
      // nadpis trasy celkového JŘ: „Hněvčeves - Hořice,žel.st.“ vedle označení linky (H041)
      if (/^[a-z]?\d{3}$/i.test(r[0]) && r[2] && / - /.test(r[2])) title = r[2];
      if (lab !== 'nahrada vlak' && lab !== 'cislo vlaku') continue;
      const cols = r.map((v, j) => /^\d{3,6}$/.test(v) && j > 1 ? j : -1).filter(j => j >= 0); if (!cols.length) continue;
      const por = (rows.slice(Math.max(0, i - 3), i).find(x => /^poradi$/.test(norm(aswCell(x[0]) || aswCell(x[1])))) || []).map(aswCell);
      const zast = [], casy = cols.map(() => []);
      let k = i + 1;
      for (; k < rows.length; k++) {
        const z = rows[k].map(aswCell), n = z[nameCol];
        const t = cols.map(j => z[j].replace(/\s+/g, ''));
        const any = t.some(v => ASW_TIME.test(v) || v === 'K');
        if (!any) { if (zast.length) break; continue; }
        if (!n) break;
        zast.push({ nazev: aswName(n), cis: z[nameCol + 1] && /^\d+$/.test(z[nameCol + 1]) && z[nameCol + 1] !== '0' ? z[nameCol + 1] : '', x: xCol >= 0 && /^x$/i.test(z[xCol]) });
        t.forEach((v, c) => casy[c].push(ASW_TIME.test(v) || v === 'K' ? v : ''));
      }
      i = k - 1;
      if (zast.length < 2) continue;
      const nazev = title || `${zast[0].nazev} - ${zast[zast.length - 1].nazev}`; title = '';
      bloky.push({ nazev, zast, spoje: cols.map((j, c) => ({ vlak: r[j], poradi: por[j] && por[j] !== '0' ? por[j] : '', casy: casy[c] })) });
    }
  }
  // stejný blok z více souborů (tam / zpět i celkový) jen jednou; přednost má ten s hezčími názvy (ne verzálkami)
  const out = [];
  for (const b of bloky) {
    const key = b.spoje.map(s => s.vlak).join(',');
    const i = out.findIndex(o => o.spoje.map(s => s.vlak).join(',') === key);
    if (i < 0) out.push(b); else if (b.zast.length === out[i].zast.length && !b.zast.some(z => z.cis) && out[i].zast.some(z => z.cis)) {
      // celkový JŘ má čitelnější názvy, tam/zpět čísla CIS: názvy převzít, CIS ponechat
      out[i].zast.forEach((z, k) => { z.nazev = b.zast[k].nazev; }); out[i].nazev = b.nazev;
    }
  }
  return { bloky: out, meta };
}
/* Číslo vlaku, za který autobus jede: 5504 → 5504, 305504 → 5504, 405511 → 5511 */
const aswBase = v => { const n = +v; return n >= 100000 ? String(n % 100000) : String(n); };
/* Plán vložení: ke každému bloku cílová tabulka (směr) a pásmo NAD podle čísel vlaků */
function aswPlan(parsed) {
  const plan = [];
  for (const b of parsed.bloky) {
    let best = null;
    P.smery.forEach((d, di) => {
      const bi = d.pasma.findIndex(p => p.typ === 'bus');
      const nums = new Set(d.sloupce.flatMap(c => c.spoje.filter(Boolean).map(s => String(s.cislo || '').trim())));
      const hit = b.spoje.filter(s => nums.has(aswBase(s.vlak))).length;
      if (hit && (!best || hit > best.hit)) best = { di, bi, hit };
    });
    const sp = b.spoje.map(s => {
      const base = aswBase(s.vlak);
      const j = best ? P.smery[best.di].sloupce.findIndex(c => c.spoje.some(x => x && String(x.cislo || '').trim() === base)) : -1;
      return { ...s, base, col: j, extra: s.vlak !== base };
    });
    plan.push({ b, di: best ? best.di : -1, bi: best ? best.bi : -1, sp });
  }
  return plan;
}
/* Časy spoje do pásma: první zastávka odjezd, ostatní příjezd; K = projíždí (|); na znamení „x“ před časem */
function aswCasy(b, s, zids) {
  const casy = {};
  s.casy.forEach((v, k) => { if (!v) return; casy[zids[k]] = v === 'K' ? '|' : (b.zast[k].x && k > 0 && k < b.zast.length - 1 ? 'x' : '') + v; });
  return casy;
}
/* Druh spoje NAD: projíždí všechny mezilehlé zastávky → R (zrychlený), jinak Z (zastávkový) – jako ve výlukových JŘ ČD */
const aswDruh = s => s.casy.length > 2 && s.casy.slice(1, -1).every(v => v === 'K' || !v) ? 'R' : 'Z';
function aswApply(plan, parsed) {
  let nPar = 0, nExtra = 0, nBez = 0, nNove = 0; const warn = [];
  for (const p of plan) {
    const b = p.b;
    if (p.di < 0 || p.bi < 0) {
      // v projektu není vlak, za který spoje jedou (nebo tabulka nemá pásmo NAD): nová tabulka jen s pásmem NAD
      if (p.di >= 0) warn.push(`Tabulka s vlaky ${b.spoje.map(s => s.base).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3).join(', ')}… nemá pásmo NAD, spoje NAD z ASW jsou v nové tabulce.`);
      const zast = b.zast.map((z, k) => ({ id: uid('z'), km: '', nazev: z.nazev, tucne: k === 0 || k === b.zast.length - 1, nad: true }));
      const band = { id: uid('p'), typ: 'bus', zastavky: zast };
      const dop = P.dopravci[0]?.kod || '';
      const sloupce = b.spoje.map(s => ({ id: uid('c'), ze: '', do: '', spoje: [{ typ: 'bus', druh: aswDruh(s), cislo: s.vlak, dopravce: dop, znacky: 'bus', barva: '', casy: aswCasy(b, s, zast.map(z => z.id)) }] }));
      const d = { id: uid('s'), nazev: b.nazev.replace(/\s+-\s+/, ' - '), trat: '', poznamka: '', vlastniPozn: false, pasma: [band], sloupce };
      if (P.smery.every(s => !s.sloupce.length && s.pasma.every(x => x.zastavky.every(z => !z.nazev)))) P.smery = [];
      P.smery.push(d); nNove += sloupce.length; continue;
    }
    const d = P.smery[p.di]; detach(d);
    const band = d.pasma[p.bi], old = band.zastavky;
    const st = (band.stanice && band.stanice.length ? band.stanice : old.map(z => String(z.za || z.nazev || '').trim())).filter(Boolean);
    // nové zastávky NAD; „za stanici“: krajní zastávky = krajní stanice úseku, mezilehlé podle shody názvu se stanicí
    const zast = b.zast.map((z, k) => {
      const last = k === b.zast.length - 1;
      const byName = st.find(s => norm(s) === norm(z.nazev));
      const prev = old.find(o => norm(o.nazev) === norm(z.nazev));
      return { id: uid('z'), km: '', nazev: z.nazev, tucne: k === 0 || last, nad: true, za: k === 0 ? st[0] || '' : last ? st[st.length - 1] || '' : byName || '', ...(prev?.umisteni ? { umisteni: prev.umisteni } : {}) };
    });
    if (!band.stanice && st.length) band.stanice = st;
    // spoje, které ASW nemá (vlak bez autobusu v exportu): časy převést podle názvu zastávky / stanice, ostatní zahodit
    const map = {}; old.forEach(o => { const n = zast.find(z => norm(z.nazev) === norm(o.nazev) || (z.za && norm(z.za) === norm(o.za || o.nazev))); if (n) map[o.id] = n.id; });
    const matched = new Set(p.sp.filter(s => s.col >= 0 && !s.extra).map(s => s.col));
    let ztrata = 0;
    d.sloupce.forEach((c, j) => {
      const s = c.spoje[p.bi]; if (!s || matched.has(j)) return;
      const casy = {}; for (const k in s.casy) { if (map[k]) casy[map[k]] = s.casy[k]; else ztrata++; }
      s.casy = casy;
    });
    band.zastavky = zast;
    const zids = zast.map(z => z.id);
    const busOf = (c, s) => {
      const vz = c.spoje.find(x => x && x.typ === 'vlak'), prev = c.spoje[p.bi];
      return { typ: 'bus', druh: aswDruh(s), cislo: s.vlak, dopravce: prev?.dopravce || vz?.dopravce || P.dopravci[0]?.kod || '', linka: prev?.linka || vz?.linka || '', znacky: prev?.znacky || 'bus', barva: prev?.barva || '', casy: aswCasy(b, s, zids) };
    };
    // nejdřív spoje za vlak (sloupec vlaku), pak druhé autobusy hned vedle
    for (const s of p.sp) if (s.col >= 0 && !s.extra) { d.sloupce[s.col].spoje[p.bi] = busOf(d.sloupce[s.col], s); nPar++; }
    const ids = d.sloupce.map(c => c.id);
    for (const s of p.sp) {
      if (s.col >= 0 && !s.extra) continue;
      const base = s.col >= 0 ? d.sloupce.find(c => c.id === ids[s.col]) : null;
      const nc = { id: uid('c'), ze: '', do: '', spoje: d.pasma.map(() => null) };
      nc.spoje[p.bi] = busOf(base || nc, s);
      if (base) {
        // za sloupec vlaku a za jeho dříve vložené druhé autobusy
        // autobus s dřívějším odjezdem než autobus za vlak (305503 v 8:05, 5503 v 8:12) jde před sloupec vlaku, jinak za něj
        const t0 = x => parseTime(Object.entries(x?.casy || {}).sort((a, b) => zids.indexOf(a[0]) - zids.indexOf(b[0])).map(e => e[1]).find(v => parseTime(v) != null));
        const driv = t0(nc.spoje[p.bi]) < t0(base.spoje[p.bi]);
        let at = d.sloupce.indexOf(base) + (driv ? 0 : 1);
        if (driv) while (at > 0 && d.sloupce[at - 1].aswZa === base.id) at--; else while (at < d.sloupce.length && d.sloupce[at].aswZa === base.id) at++;
        nc.aswZa = base.id; d.sloupce.splice(at, 0, nc); nExtra++;
      } else {
        const k = colKey(d, nc), at = d.sloupce.findIndex(x => colKey(d, x) > k);
        if (at < 0) d.sloupce.push(nc); else d.sloupce.splice(at, 0, nc); nBez++;
      }
    }
    d.sloupce.forEach(c => delete c.aswZa);
    if (ztrata) warn.push(`V tabulce ${d.nazev || p.di + 1} mají některé vlaky bez autobusu v ASW časy u zastávek, které v ASW nejsou; zkontrolujte je.`);
  }
  if (!P.meta.od && parsed.meta.od) { P.meta.od = parsed.meta.od; P.meta.do = parsed.meta.do; }
  return { nPar, nExtra, nBez, nNove, warn };
}
/* Kontrolní okno před vložením */
let ASW = null;
function openAswImport(parsed, fname) {
  const plan = aswPlan(parsed); ASW = { parsed, plan };
  const smer = p => p.di >= 0 ? `do tabulky ${esc(P.smery[p.di].nazev || (p.di === 0 ? 'Směr TAM' : p.di === 1 ? 'Směr ZPĚT' : `č. ${p.di + 1}`))}` : 'jako nová tabulka (vlaky v projektu nejsou)';
  let h = `<p class="note">Soubor ${esc(fname)}${parsed.meta.od ? ` · platí ${esc(dateRange(parsed.meta.od, parsed.meta.do))}` : ''}${parsed.meta.dopravce ? ` · dopravce ${esc(parsed.meta.dopravce)}` : ''}. Pásmo NAD vybraných tabulek se nahradí zastávkami a časy z ASW.</p>`;
  for (const p of plan) {
    h += `<h3 style="margin:12px 0 4px">${esc(p.b.nazev)} – ${p.b.zast.length} zastávek, ${p.b.spoje.length} spojů, ${smer(p)}</h3><table><tr><th>Spoj NAD</th><th>Druh</th><th>Odjezd</th><th>Příjezd</th><th>Vloží se</th></tr>`;
    for (const s of p.sp) {
      const t = s.casy.filter(v => ASW_TIME.test(v));
      h += `<tr><td>${esc(s.vlak)}</td><td>${aswDruh(s)}</td><td>${esc(t[0] || '')}</td><td>${esc(t[t.length - 1] || '')}</td><td>${p.di < 0 ? 'nová tabulka' : s.col >= 0 && !s.extra ? `k vlaku ${esc(s.base)}` : s.col >= 0 ? `nový sloupec vedle vlaku ${esc(s.base)}` : '<b class="jrwarn">vlak v tabulce není, zařadí se podle času</b>'}</td></tr>`;
    }
    h += '</table>';
  }
  $('#aswList').innerHTML = h;
  $('#aswDlg').showModal();
}
$('#aswCancel').onclick = () => { ASW = null; $('#aswDlg').close(); };
$('#aswGo').onclick = () => {
  if (!ASW) return;
  const r = aswApply(ASW.plan, ASW.parsed); ASW = null; $('#aswDlg').close();
  cur = Math.min(cur, P.smery.length - 1); renderAll(); persist();
  msg(`Import z ASW JŘ: ${r.nPar} spojů NAD doplněno k vlakům` + (r.nExtra ? `, ${r.nExtra} dalších autobusů ve vlastních sloupcích` : '') + (r.nBez ? `, ${r.nBez} spojů bez vlaku zařazeno podle času` : '') + (r.nNove ? `, ${r.nNove} spojů v nových tabulkách` : '') + '. Doplňte u zastávek umístění a zkontrolujte náhled.' + (r.warn.length ? ' ' + r.warn.join(' ') : ''));
};

/* Tlačítko „Import z ASW JŘ…“ v záhlaví pásma NAD (od 1.11.0): totéž jako import přes „Otevřít nebo importovat“, jen pro exporty ASW */
$('#aswIn').addEventListener('change', async e => {
  const files = [...e.target.files]; e.target.value = ''; if (!files.length) return;
  if (!window.XLSX) { msg('Knihovna pro XLSX se nenačetla, zkuste stránku obnovit.'); return; }
  const asw = [], names = [], jine = [];
  for (const f of files) {
    try {
      const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
      const named = wb.SheetNames.map(n => ({ name: n, rows: XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '' }) }));
      if (aswDetect(named)) { asw.push(...named); names.push(f.name); } else jine.push(f.name);
    } catch (err) { jine.push(f.name); }
  }
  if (jine.length) msg(`${jine.join(', ')}: není to export z ASW JŘ (chybí řádek „Náhrada vlak“ nebo „číslo vlaku“). Jízdní řády dopravců načtěte tlačítkem „Otevřít nebo importovat“ nahoře.`);
  if (!asw.length) return;
  const parsed = aswParse(asw);
  if (!parsed.bloky.length) msg(`${names.join(', ')}: v exportu ASW JŘ se nenašla tabulka spojů.`); else openAswImport(parsed, names.join(', '));
});
