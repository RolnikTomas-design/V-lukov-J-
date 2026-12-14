/* T-1.10 (od 1.10.0): filtr skupiny podle dopravce a linky, čísla spojů u kopií, „--“ → ⇔, pásmo NAD bez spojů + import ASW,
   řádek pod nadpisem (dlouhá trasa na samostatném řádku), km poloha (tlačítko km, žádné km z cizí tratě), čitelnost polí.
   Spuštění: node testy/t-v110.js <zmrazená data vlaky-jr.json> [složka s exporty ASW] [složka pro snímky] */
const { chromium } = require('playwright');
const http = require('http'), path = require('path'), fs = require('fs');
const NM = process.env.VJR_NM || '/home/user/tools/node_modules/';
const MAP = { 'jspdf/2.5.1/jspdf.umd.min.js': NM + 'jspdf/dist/jspdf.umd.min.js', 'xlsx/0.18.5/xlsx.full.min.js': NM + 'xlsx/dist/xlsx.full.min.js' };
const root = path.join(__dirname, '..'), data = path.resolve(process.argv[2] || path.join(root, 'vlaky-jr.json'));
const asw = path.resolve(process.argv[3] || '/mnt/project-files/Test_VJR/ASW');
const shots = process.argv[4]; if (shots) fs.mkdirSync(shots, { recursive: true });
const res = []; const ok = (name, cond, info = '') => { res.push([cond ? 'OK ' : 'CHYBA', name, info]); };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = u.endsWith('/vlaky-jr.json') ? data : path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1400, height: 950 }, locale: 'cs-CZ', deviceScaleFactor: +process.env.VJR_DSF || 1 }); const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => { errs.push(String(e)); if (process.env.DBG) console.log('PAGEERR', e.stack || e); });
  await page.route(/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)/, r => { const k = Object.keys(MAP).find(k => r.request().url().includes(k)); return k ? r.fulfill({ path: MAP[k], contentType: 'application/javascript' }) : r.abort(); });
  await page.goto(`http://localhost:${port}/index.html`); await page.waitForTimeout(300);
  const P = () => page.evaluate(() => JSON.parse(JSON.stringify(__vjr.P)));
  const set = q => page.evaluate(q => { for (const [k, v] of Object.entries(q)) { const el = document.querySelector(k); if (el.type === 'checkbox') el.checked = v; else el.value = v; } }, q);

  // 1) čísla spojů u kopií
  ok('další číslo v řadě', await page.evaluate(() => { const n = __vjr.nextCislo; return n('305504', 2) === '305506' && n('305504', 4) === '305508' && n('5504', 2) === '5506' && n('0815', 2) === '0817' && n('305504/405511', 2) === '305506/405513'; }));
  await page.evaluate(() => __vjr.reset()); await page.waitForTimeout(200);
  let p0 = await P(); const d0 = p0.smery[0], c0 = d0.sloupce[0], n0 = d0.sloupce.length;
  await page.evaluate(() => document.querySelector('[data-shift="0"]').click()); await page.fill('#spMin', '60'); await page.fill('#spPocet', '2'); await page.click('[data-spcopy]'); await page.waitForTimeout(200);
  let p1 = await P(); const d1 = p1.smery[0];
  const num = c => c.spoje.map(s => s?.cislo || '').join('|');
  const inc = (c, k) => c.spoje.map(s => s?.cislo ? String(s.cislo).replace(/\d{2,}/g, n => String(+n + k).padStart(n.length, '0')) : '').join('|');
  ok('kopie s posunem: čísla spojů +2 a +4', d1.sloupce.length === n0 + 2 && num(d1.sloupce[1]) === inc(c0, 2) && num(d1.sloupce[2]) === inc(c0, 4), `${num(c0)} → ${num(d1.sloupce[1])} → ${num(d1.sloupce[2])}`);
  await page.evaluate(() => document.querySelector('[data-shift="0"]').click()); await page.fill('#spKrok', '0'); await page.fill('#spPocet', '1'); await page.click('[data-spcopy]'); await page.waitForTimeout(200);
  ok('krok 0 = čísla ponechat', num((await P()).smery[0].sloupce[1]) === num(c0));

  // 2) „--“ → ⇔ v linkách a tratích
  await page.fill('[data-dirlinky]', 'S5 Praha -- Kladno'); await page.dispatchEvent('[data-dirlinky]', 'input');
  const tr = page.locator('input.tr').first(); await tr.fill('030 --'); await tr.dispatchEvent('input');
  let p2 = await P();
  ok('„--“ v poli linky = ⇔', p2.smery[0].linky === 'S5 Praha ⇔ Kladno' && (await page.inputValue('#fDirText')) === 'S5 Praha ⇔ Kladno', p2.smery[0].linky);
  ok('„--“ v poli tratě u stanice = ⇔', p2.smery[0].pasma[0].zastavky.some(z => z.trate === '030 ⇔'));
  const svg = await page.evaluate(() => __vjr.buildPages()[0]);
  ok('⇔ se tiskne ve výstupu', /S5 Praha ⇔ Kladno/.test(svg) && /030 ⇔/.test(svg));

  // 3) řádek pod nadpisem: krátká trasa na jednom řádku, dlouhá na samostatném řádku ve 20 pt
  const hdr = () => page.evaluate(() => { const s = __vjr.buildPages()[0]; const m = [...s.matchAll(/<text x="([\d.]+)" y="([\d.]+)" font-size="([\d.]+)">([^<]*)<\/text>/g)].map(x => ({ x: +x[1], y: +x[2], fs: +x[3], t: x[4] })); return m; });
  await page.fill('#fTrasa', 'Hněvčeves – Hořice'); await page.fill('#fCas', ''); await page.dispatchEvent('#fTrasa', 'input');
  let h = await hdr(), rt = h.find(x => x.t === 'Hněvčeves – Hořice');
  ok('krátká trasa vedle data', rt && rt.y < 127 && rt.fs === 20, JSON.stringify(rt));
  await page.fill('#fTrasa', 'Hněvčeves - Hořice v Podkrkonoší'); await page.fill('#fCas', '08:00 - 15:00'); await page.dispatchEvent('#fCas', 'input'); await page.dispatchEvent('#fTrasa', 'input');
  h = await hdr(); rt = h.find(x => x.t === 'Hněvčeves - Hořice v Podkrkonoší'); const dt = h.find(x => /\d{4}$/.test(x.t));
  ok('dlouhá trasa s časem: samostatný řádek, písmo 20 pt', rt && rt.y > 140 && rt.fs === 20 && dt && dt.fs === 20, JSON.stringify(rt) + ' ' + JSON.stringify(dt));
  if (shots) await page.locator('aside.preview').screenshot({ path: path.join(shots, 'hlavicka-dlouha-trasa.png') });

  // 4) čitelnost: názvy stanic se nezkracují, zkrácené pole ukáže celý text v bublině
  // v úzkém okně (náhled vedle tabulky) mají přednost časy; s tabulkou na celou šířku (náhled v novém okně) jsou názvy celé
  const trunc = await page.evaluate(async () => { document.body.classList.add('nahledOkno'); __vjr.renderEditor(); await new Promise(r => setTimeout(r, 300));
    const t = [...document.querySelectorAll('#ed td .nm input.nmv')].filter(i => i.scrollWidth > i.clientWidth + 1).map(i => i.value);
    document.body.classList.remove('nahledOkno'); __vjr.renderEditor(); return t; });
  ok('názvy zastávek celé při tabulce na celou šířku', !trunc.length, trunc.join(', '));
  await page.fill('[data-dirlinky]', 'S5 Praha ⇔ Kladno, R45 Praha ⇔ Hradec Králové ⇔ Jaroměř ⇔ Trutnov'); await page.hover('[data-dirlinky]');
  ok('zkrácené pole: celý text v bublině', /Trutnov/.test(await page.getAttribute('[data-dirlinky]', 'title')));

  // 5) km poloha: tlačítko km u pásma vlaku (projekt ROV 53014 měl km z cizí tratě)
  const proj = '/mnt/project-files/Test_VJR/ROV53014/projekt-uzivatel.json';
  if (fs.existsSync(proj)) {
    await page.setInputFiles('#fileIn', proj); await page.waitForTimeout(500);
    await page.evaluate(() => document.querySelector('[data-kmfill="0"]').click()); await page.waitForTimeout(800);
    const z = (await P()).smery[0].pasma[0].zastavky.map(z => z.nazev + '=' + z.km);
    ok('km podle tratě 041 (HK 0, Hněvčeves 17)', z[0] === 'Hradec Králové hl. n.=0' && z.includes('Hněvčeves=17') && z.includes('Všestary=6'), z.join(', '));
  }

  // 6) skupina vlaků: filtr dopravce a linky; pásmo NAD bez spojů a import ASW
  await page.evaluate(() => { __vjr.P.smery = __vjr.emptyProject().smery; __vjr.P.meta.trasa = ''; __vjr.renderEditor(); });
  await page.click('#btnJr'); await page.waitForFunction(() => /Data CIS/.test(document.querySelector('#jrStatus').textContent), null, { timeout: 60000 });
  await set({ '#jrOd': 'Praha hl. n.', '#jrKam': 'Kolín', '#jrPres': '', '#jrDen': '2027-01-12', '#jrDenDo': '', '#jrCasOd': '', '#jrCasDo': '', '#jrVOd': '', '#jrVDo': '', '#jrZpet': false, '#jrCast': true, '#jrOdboc': false, '#jrPruj': true, '#jrStav': 'rocni', '#jrBezNad': false });
  await page.click('#jrFind');
  const g = await page.evaluate(() => ({ dop: [...document.querySelectorAll('#jrgDopr option')].map(o => o.value).filter(Boolean), lin: [...document.querySelectorAll('#jrgLinka option')].map(o => o.value).filter(Boolean) }));
  ok('nabídka dopravců a linek ve skupině', g.dop.length >= 2 && g.lin.length >= 2, `${g.dop.join(', ')} | ${g.lin.slice(0, 6).join(', ')}`);
  if (g.dop.length >= 2) {
    await page.selectOption('#jrgDopr', g.dop[0]); await page.click('[data-jrg="off"]');
    const s = await page.evaluate(() => { const t = __jrRes().tam; return { off: t.filter(x => x.off).length, all: t.length }; });
    await page.click('[data-jrg="on"]'); await page.selectOption('#jrgDopr', '');
    ok('filtr dopravce odškrtne jen jeho vlaky', s.off > 0 && s.off < s.all, `${s.off} z ${s.all}`);
  }
  if (g.lin.length) {
    await page.selectOption('#jrgLinka', g.lin[0]); const pc = await page.textContent('#jrgPocet'); await page.selectOption('#jrgLinka', '');
    ok('filtr linky počítá vlaky', /\d/.test(pc), `${g.lin[0]}: ${pc}`);
  }
  if (shots) { await page.selectOption('#jrgDopr', g.dop[1] || ''); await page.locator('#jrDlg .jrgrp').screenshot({ path: path.join(shots, 'skupina-dopravce-linka.png') }); await page.selectOption('#jrgDopr', ''); }
  // pásmo NAD nevyplňovat → import ASW doplní spoje
  const keep = ['5504', '5506', '5508', '5510', '5512', '5514', '5503', '5535', '5505', '5507', '5509', '5511'];
  await set({ '#jrOd': 'Hradec Králové hl. n.', '#jrKam': 'Turnov', '#jrDen': '2027-01-20', '#jrDenDo': '2027-01-21', '#jrVOd': 'Hněvčeves', '#jrVDo': 'Hořice v Podkrkonoší', '#jrZpet': true, '#jrBezNad': true });
  await page.click('#jrFind');
  await page.evaluate(keepA => { const k = new Set(keepA), r = __jrRes(); for (const l of [r.tam, r.zpet]) l.forEach(x => { x.off = !k.has(String(x.v.c)); }); }, keep);
  await page.click('#jrGo'); await page.waitForTimeout(300);
  let p6 = await P(); const bus = d => d.pasma.findIndex(b => b.typ === 'bus');
  ok('pásmo NAD jen se stanicemi, bez spojů', p6.smery.length === 2 && p6.smery.every(d => bus(d) > 0 && d.pasma[bus(d)].zastavky.length >= 2 && d.sloupce.every(c => !c.spoje[bus(d)])), p6.smery.map(d => d.pasma.map(b => b.typ).join('-') + ' ' + d.sloupce.length).join(' / '));
  ok('vlakové pásmo má km z tratě 041', p6.smery[0].pasma[0].zastavky[0].km === '0', p6.smery[0].pasma[0].zastavky.map(z => z.km).join(','));
  if (fs.existsSync(path.join(asw, 'tam.xlsx'))) {
    // od 1.11.0 tlačítkem „Import z ASW JŘ…“ v záhlaví pásma NAD
    ok('tlačítko Import z ASW JŘ jen u pásma NAD', await page.evaluate(() => [...document.querySelectorAll('[data-aswimp]')].every(b => b.closest('tr.band').classList.contains('bus')) && document.querySelectorAll('[data-aswimp]').length === 1));
    if (shots) await page.locator('tr.band.bus').first().screenshot({ path: path.join(shots, 'pasmo-nad-import-asw.png') });
    let fc = page.waitForEvent('filechooser'); await page.evaluate(() => document.querySelector('[data-aswimp]').click());
    await (await fc).setFiles([path.join(root, 'km-trati.json')]); await page.waitForTimeout(400);
    ok('jiný soubor než export ASW: hlášení', /není to export z ASW JŘ/.test(await page.textContent('#msg')));
    fc = page.waitForEvent('filechooser'); await page.evaluate(() => document.querySelector('[data-aswimp]').click());
    await (await fc).setFiles(['tam.xlsx', 'zpet.xlsx'].map(f => path.join(asw, f)));
    await page.waitForSelector('#aswDlg[open]', { timeout: 10000 }); await page.click('#aswGo'); await page.waitForTimeout(400);
    p6 = await P(); const [tam] = p6.smery;
    const cisla = tam.sloupce.map(c => c.spoje[bus(tam)]?.cislo || '').join(',');
    ok('import ASW do prázdného pásma NAD', cisla === '5504,305504,5506,305506,5508,305508,5510,305510,5512,305512,5514,305514', cisla);
  }
  ok('bez chyb v konzoli', !errs.length, errs.join(' | '));
  await br.close(); srv.close();
  for (const [a, b, c] of res) console.log(a, b, c ? '– ' + c : '');
  console.log(`\nT-1.10: ${res.filter(x => x[0] === 'OK ').length}/${res.length} OK`);
  process.exit(res.every(x => x[0] === 'OK ') ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
