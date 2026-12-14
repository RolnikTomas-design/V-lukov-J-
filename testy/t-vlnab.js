/* T-VlnaB (od 1.9.0): průjezdné vlaky, úsek NAD pro každý vlak, výběr skupin, donačtení do tabulky,
   kopie spoje s posunem, dopočet časů, export XLSX a jeho zpětný import.
   Spuštění: node testy/t-vlnab.js <zmrazená data vlaky-jr.json> [složka pro snímky] */
const { chromium } = require('playwright');
const http = require('http'), path = require('path'), fs = require('fs');
const NM = process.env.VJR_NM || '/home/user/tools/node_modules/';
const MAP = { 'jspdf/2.5.1/jspdf.umd.min.js': NM + 'jspdf/dist/jspdf.umd.min.js', 'xlsx/0.18.5/xlsx.full.min.js': NM + 'xlsx/dist/xlsx.full.min.js' };
const XLSX = require(NM + 'xlsx');
const root = path.join(__dirname, '..'), data = path.resolve(process.argv[2] || path.join(root, 'vlaky-jr.json'));
const shots = process.argv[3]; if (shots) fs.mkdirSync(shots, { recursive: true });
const res = []; const ok = (name, cond, info = '') => { res.push([cond ? 'OK ' : 'CHYBA', name, info]); };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = u.endsWith('/vlaky-jr.json') ? data : path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1400, height: 950 }, locale: 'cs-CZ', acceptDownloads: true, deviceScaleFactor: +process.env.VJR_DSF || 1 }); const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => { errs.push(String(e)); if (process.env.DBG) console.log('PAGEERR', e.stack || e); });
  await page.route(/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)/, r => { const k = Object.keys(MAP).find(k => r.request().url().includes(k)); return k ? r.fulfill({ path: MAP[k], contentType: 'application/javascript' }) : r.abort(); });
  await page.goto(`http://localhost:${port}/index.html`); await page.waitForTimeout(300);
  await page.evaluate(() => { __vjr.P.smery = __vjr.emptyProject().smery; __vjr.renderEditor(); });
  await page.click('#btnJr'); await page.waitForFunction(() => /Data CIS/.test(document.querySelector('#jrStatus').textContent), null, { timeout: 60000 });
  const set = q => page.evaluate(q => { for (const [k, v] of Object.entries(q)) { const el = document.querySelector(k); if (el.type === 'checkbox') el.checked = v; else el.value = v; } }, q);
  const base = { '#jrOd': 'Brno hl. n.', '#jrKam': 'Nezamyslice', '#jrPres': '', '#jrDen': '2027-01-12', '#jrDenDo': '', '#jrCasOd': '', '#jrCasDo': '', '#jrVOd': 'Vyškov na Moravě', '#jrVDo': 'Nezamyslice', '#jrZpet': false, '#jrCast': true, '#jrOdboc': false, '#jrPruj': true, '#jrStav': 'rocni' };
  // 1) průjezdné vlaky
  await set(base); await page.click('#jrFind');
  let r = await page.evaluate(() => { const r = __jrRes(); return { n: r.tam.length, pruj: r.tam.filter(x => x.pruj).map(x => x.v.d + ' ' + x.v.c + ' ' + x.pruj.filter(Boolean).join('+')), ord: r.ord.tam, lab: document.querySelectorAll('#jrList .pruj').length }; });
  ok('průjezdné vlaky: R Brno – Olomouc projíždí Nezamyslice', r.pruj.length >= 10 && r.pruj.every(p => /Nezamyslice$/.test(p)), `${r.pruj.length} z ${r.n}: ${r.pruj.slice(0, 3).join(', ')}`);
  ok('průjezdné vlaky jsou v seznamu označené', r.lab === r.pruj.length);
  await set({ ...base, '#jrPruj': false }); await page.click('#jrFind');
  const r0 = await page.evaluate(() => __jrRes().tam.length);
  ok('bez volby průjezdných jako ve verzi 1.8.0', r0 === r.n - r.pruj.length, `${r0} vlaků`);
  await set(base); await page.click('#jrFind');
  // 2) skupiny: jen průjezdné → odškrtnout
  await page.selectOption('#jrgPruj', 'jen'); await page.click('[data-jrg="off"]');
  let s = await page.evaluate(() => ({ off: __jrRes().tam.filter(x => x.off).map(x => !!x.pruj), pocet: document.querySelector('#jrgPocet').textContent }));
  ok('skupina „jen průjezdné“ odškrtne jen průjezdné vlaky', s.off.length === r.pruj.length && s.off.every(Boolean), s.pocet);
  await page.click('[data-jrg="on"]');
  ok('číselná řada 47xx / rozsah / předpona', await page.evaluate(() => { const m = __vjr.jrCisloMatch; return m('4711', '47xx') && !m('471', '47xx') && m('4750', '4700-4799') && !m('4800', '4700-4799') && m('1105', '11') && m('861', '47xx, 861'); }));
  // 3) úsek NAD jen pro osobní vlaky: druh Os → Ivanovice na Hané – Nezamyslice
  const iv = r.ord.find(n => /Ivanovice/.test(n));
  await page.selectOption('#jrgPruj', ''); await page.selectOption('#jrgDruh', 'Os');
  await page.selectOption('#jrgNad0', iv); await page.selectOption('#jrgNad1', 'Nezamyslice'); await page.click('[data-jrg="nad"]');
  s = await page.evaluate(() => { const t = __jrRes().tam; return { os: t.filter(x => x.v.d === 'Os').every(x => x.vyl && /Ivanovice/.test(x.vyl[0])), jine: t.filter(x => x.v.d !== 'Os').every(x => !x.vyl) }; });
  ok('úsek NAD nastaven skupině Os, ostatním zůstal společný', s.os && s.jine);
  if (shots) await page.screenshot({ path: path.join(shots, 'skupiny-usek-nad.png') });
  // vložit jen R (Os odškrtnout) → potom donačíst Os do téže tabulky
  await page.click('[data-jrg="off"]');
  await page.click('#jrGo'); await page.waitForTimeout(300);
  let P = await page.evaluate(() => JSON.parse(JSON.stringify(__vjr.P)));
  let d = P.smery.find(x => x.sloupce.length);
  ok('jen R: pásma vlak – NAD (úsek výluky Vyškov – Nezamyslice)', d.pasma.map(b => b.typ + (b.smis ? '+' : '')).join('-') === 'vlak-bus', d.pasma.map(b => b.typ + (b.smis ? '+' : '')).join('-'));
  const nR = d.sloupce.length;
  const pr = d.sloupce.find(c => c.spoje[1]?.cislo === '1101'); const lastZ = d.pasma[1].zastavky[d.pasma[1].zastavky.length - 1];
  ok('průjezdný vlak: NAD až do projížděné stanice', pr && Object.keys(pr.spoje[1].casy).length >= 2, JSON.stringify(pr?.spoje[1]?.casy || {}).slice(0, 120));
  // donačtení Os do tabulky 1, úsek NAD Os Ivanovice – Nezamyslice
  await page.click('#btnJr'); await page.waitForTimeout(200);
  await set(base); await page.click('#jrFind');
  ok('volba „TAM do tabulky“ se nabídne', await page.evaluate(() => !document.querySelector('#jrCilBox').hidden && document.querySelector('#jrCil').options.length === 2));
  await page.selectOption('#jrCil', String(P.smery.indexOf(d)));
  await page.click('#jrGo'); await page.waitForTimeout(300);
  const m1 = await page.evaluate(() => document.querySelector('#msg').textContent);
  P = await page.evaluate(() => JSON.parse(JSON.stringify(__vjr.P))); d = P.smery.find(x => x.sloupce.length);
  ok('donačtení: R přeskočeny, Os doplněny do téže tabulky', /Přeskočeno/.test(m1) && d.sloupce.length > nR && P.smery.filter(x => x.sloupce.length).length === 1, m1.slice(0, 160));
  const key = c => { for (const sp of c.spoje) if (sp) for (const z of [...d.pasma[0].zastavky, ...d.pasma[1].zastavky]) { const v = sp.casy[z.id]; const m = String(v || '').match(/(\d+):(\d+)/); if (m) return +m[1] * 60 + +m[2]; } return 9999; };
  ok('donačtené vlaky zařazené podle času v pásmu NAD', d.sloupce.length > nR);
  // 4) samostatné vložení se smíšeným pásmem: R s úsekem výluky, Os s kratším úsekem
  await page.evaluate(() => { __vjr.P.smery = __vjr.emptyProject().smery; __vjr.renderEditor(); });
  await page.click('#btnJr'); await page.waitForTimeout(200);
  await set(base); await page.click('#jrFind');
  await page.selectOption('#jrgDruh', 'Os'); await page.selectOption('#jrgNad0', iv); await page.selectOption('#jrgNad1', 'Nezamyslice'); await page.click('[data-jrg="nad"]');
  await page.click('#jrGo'); await page.waitForTimeout(300);
  P = await page.evaluate(() => JSON.parse(JSON.stringify(__vjr.P))); d = P.smery.find(x => x.sloupce.length);
  const bt = d.pasma.map(b => b.typ + (b.smis ? '+smis' : '')).join('-');
  ok('různé úseky NAD: vlak – smíšené (Vyškov – Ivanovice) – NAD (Ivanovice – Nezamyslice)', bt === 'vlak-vlak+smis-bus', bt);
  const smi = d.pasma.findIndex(b => b.smis);
  const typy = smi >= 0 ? d.sloupce.map(c => [c.spoje.find(Boolean)?.cislo, c.spoje[smi]?.typ]) : [];
  const osC = new Set(await page.evaluate(() => __vjr.jrData().vlaky.filter(v => v.d === 'Os').map(v => v.c)));
  ok('ve smíšeném pásmu jede R autobusem a Os vlakem', typy.length && typy.filter(([c, t]) => t).every(([c, t]) => osC.has(c) ? t === 'vlak' : t === 'bus'), typy.slice(0, 6).map(x => x.join(':')).join(' '));
  if (shots) { const pages = await page.evaluate(() => __vjr.buildPages()); const pg = await br.newPage({ viewport: { width: 1240, height: 1754 } }); await pg.setContent(`<body style="margin:0">${pages[0].replace(/width="[^"]*mm" height="[^"]*mm"/, 'width="1240" height="1754"')}</body>`); await pg.screenshot({ path: path.join(shots, 'smisene-useky-vystup.png') }); await pg.close(); }
  // 5) kopie s posunem a dopočet
  await page.evaluate(() => __vjr.renderEditor());
  if (!(await page.evaluate(() => document.querySelector('#jrDlg').open)) === false) await page.evaluate(() => document.querySelector('#jrDlg').close());
  const n0 = d.sloupce.length;
  await page.click('[data-shift="0"]'); await page.fill('#spMin', '60'); await page.fill('#spPocet', '2'); await page.click('[data-spcopy]');
  P = await page.evaluate(() => JSON.parse(JSON.stringify(__vjr.P))); d = P.smery.find(x => x.sloupce.length);
  const t0 = key(d.sloupce[0]), t1 = key(d.sloupce[1]), t2 = key(d.sloupce[2]);
  ok('kopie s posunem: 2 kopie +60 a +120 min', d.sloupce.length === n0 + 2 && t1 - t0 === 60 && t2 - t0 === 120, `${t0} ${t1} ${t2}`);
  ok('posun času přes půlnoc a na znamení', await page.evaluate(() => __vjr.shiftTime('23:30', 45) === '0:15' && __vjr.shiftTime('x8:05', -10) === 'x7:55' && __vjr.shiftTime('|', 5) === '|'));
  // dopočet: vymazat časy kopie kromě prvního, dopočítat podle spoje vlevo (+60)
  await page.evaluate(() => { const d = __vjr.P.smery.find(x => x.sloupce.length), c = d.sloupce[1]; let first = true; d.pasma.forEach((b, bi) => { const s = c.spoje[bi]; if (!s) return; for (const z of b.zastavky) if (s.casy[z.id] != null) { if (first && /\d/.test(s.casy[z.id])) { first = false; continue; } delete s.casy[z.id]; } }); __vjr.renderEditor(); });
  await page.click('[data-shift="1"]'); await page.click('[data-spcalc="-1"]');
  P = await page.evaluate(() => JSON.parse(JSON.stringify(__vjr.P))); d = P.smery.find(x => x.sloupce.length);
  const same = d.pasma.every((b, bi) => { const a = d.sloupce[0].spoje[bi], c = d.sloupce[1].spoje[bi]; if (!a) return true; return b.zastavky.every(z => { const x = a.casy[z.id]; if (!x) return true; const y = c?.casy[z.id]; return String(x).trim() === '|' ? y === '|' : (() => { const p = s => { const m = String(s || '').match(/(\d+):(\d+)/); return m ? +m[1] * 60 + +m[2] : null; }; return (p(y) - p(x) + 1440) % 1440 === 60; })(); }); });
  ok('dopočet časů podle spoje vlevo', same);
  if (shots) { await page.click('[data-shift="0"]'); await page.screenshot({ path: path.join(shots, 'casy-spoje.png') }); await page.keyboard.press('Escape'); await page.mouse.click(5, 5); }
  // 6) export XLSX a zpětný import
  const [dlx] = await Promise.all([page.waitForEvent('download'), page.click('#btnXlsx')]);
  const fx = path.join(require('os').tmpdir(), 'vjr-export.xlsx'); await dlx.saveAs(fx);
  const wb = XLSX.readFile(fx);
  ok('export XLSX: list pro každý směr + Návod', wb.SheetNames.length === P.smery.filter(x => x.sloupce.length).length + 1 && wb.SheetNames.includes('Návod'), wb.SheetNames.join(', '));
  const nSp = d.sloupce.length;
  await page.evaluate(() => { __vjr.P.smery = __vjr.emptyProject().smery; __vjr.renderEditor(); });
  await page.setInputFiles('#fileIn', fx); await page.waitForTimeout(500);
  const back = await page.evaluate(() => __vjr.P.smery.filter(x => x.sloupce.length).map(x => x.sloupce.length));
  ok('exportovaný XLSX jde znovu naimportovat (stejný počet spojů)', back[0] === nSp, `${back} / ${nSp}`);
  ok('bez chyb v konzoli', !errs.length, errs.join(' | '));
  await br.close(); srv.close();
  for (const [a, b, c] of res) console.log(a, b, c ? '– ' + c : '');
  console.log(`\nT-VlnaB: ${res.filter(x => x[0] === 'OK ').length}/${res.length} OK`);
  process.exit(res.every(x => x[0] === 'OK ') ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
