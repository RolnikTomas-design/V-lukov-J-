/* T-ASW (od 1.8.0): import NAD z exportů ASW JŘ a novinky verze 1.8.0 v editoru a výstupu (Playwright).
   Spuštění: node testy/t-asw.js <složka s exporty ASW> [zmrazená data vlaků] [složka pro snímky]
   Exporty: Test_VJR/ASW (tam.xlsx, zpet.xlsx, celkovy.xlsx – pilot ROV 53014 Hněvčeves – Hořice v Podkrkonoší, 20.–21. 1. 2027).
   Vzor pro srovnání: Test_VJR/ASW/VJR_041_Hnevceves-Horice_ROV_53014_Word.pdf (ruční zpracování ve Wordu). */
const { chromium } = require('playwright');
const http = require('http'), path = require('path'), fs = require('fs');
const NM = process.env.VJR_NM || '/home/user/tools/node_modules/';
const MAP = { 'jspdf/2.5.1/jspdf.umd.min.js': NM + 'jspdf/dist/jspdf.umd.min.js', 'xlsx/0.18.5/xlsx.full.min.js': NM + 'xlsx/dist/xlsx.full.min.js' };
const root = path.join(__dirname, '..'), dir = path.resolve(process.argv[2] || '/mnt/project-files/Test_VJR/ASW');
const data = path.resolve(process.argv[3] || '/mnt/project-files/Test_VJR/kolo5/vlaky-jr-zmrazeno-2026-12-08b.json'), shots = process.argv[4];
if (shots) fs.mkdirSync(shots, { recursive: true });
const res = []; const ok = (name, cond, info = '') => { res.push([cond ? 'OK ' : 'CHYBA', name, info]); };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = u.endsWith('/vlaky-jr.json') ? data : path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/json' }); r.end(b); }); });
const shot = async (br, svg, file) => { const p = await br.newPage({ viewport: { width: 1240, height: 1754 } }); await p.setContent(`<body style="margin:0">${svg.replace(/width="[^"]*mm" height="[^"]*mm"/, 'width="1240" height="1754"')}</body>`); await p.screenshot({ path: file }); await p.close(); };
(async () => {
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1500, height: 1000 }, locale: 'cs-CZ' }); const page = await ctx.newPage();
  const errs = []; page.on('pageerror', e => errs.push(String(e)));
  await ctx.route(/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)/, r => { const k = Object.keys(MAP).find(k => r.request().url().includes(k)); return k ? r.fulfill({ path: MAP[k], contentType: 'application/javascript' }) : r.abort(); });
  await page.goto(`http://localhost:${port}/index.html`); await page.waitForTimeout(300);
  const P = () => page.evaluate(() => JSON.parse(JSON.stringify(__vjr.P)));
  // předvyplnění vlaků Hradec Králové hl. n. – Turnov s výlukou Hněvčeves – Hořice v Podkrkonoší (jen vlaky z exportu ASW)
  await page.fill('#fTrasa', 'Hněvčeves – Hořice v Podkrkonoší'); await page.fill('#fOd', '2027-01-20'); await page.fill('#fDo', '2027-01-21');
  await page.click('#btnJr'); await page.waitForFunction(() => /Data CIS/.test(document.querySelector('#jrStatus').textContent), null, { timeout: 60000 });
  const keep = ['5504', '5506', '5508', '5510', '5512', '5514', '5503', '5535', '5505', '5507', '5509', '5511'];
  const nv = await page.evaluate(keepA => {
    const keep = new Set(keepA), set = (k, v) => { const el = document.querySelector(k); if (el.type === 'checkbox') el.checked = v; else el.value = v; };
    set('#jrOd', 'Hradec Králové hl. n.'); set('#jrKam', 'Turnov'); set('#jrDen', '2027-01-20'); set('#jrDenDo', '2027-01-21'); set('#jrVOd', 'Hněvčeves'); set('#jrVDo', 'Hořice v Podkrkonoší'); set('#jrZpet', true); set('#jrOdboc', false);
    document.querySelector('#jrFind').click(); const r = window.__jrRes(); if (!r) return 0;
    for (const l of [r.tam, r.zpet]) l.forEach(x => { x.off = !keep.has(String(x.v.c)); });
    const n = [...r.tam, ...r.zpet].filter(x => !x.off).length; document.querySelector('#jrGo').click(); return n;
  }, keep);
  ok('předvyplnění 12 vlaků HK – Turnov', nv === 12, `${nv} vlaků`);
  // import všech tří exportů najednou (stejné spoje se nezdvojí)
  await page.setInputFiles('#fileIn', ['tam.xlsx', 'zpet.xlsx', 'celkovy.xlsx'].map(f => path.join(dir, f)));
  await page.waitForSelector('#aswDlg[open]', { timeout: 10000 });
  const dlg = await page.textContent('#aswList');
  ok('kontrolní okno: 2 tabulky, platnost a dopravce', /12 spojů/.test(dlg) && /13 spojů/.test(dlg) && /20\. 1\. – 21\. 1\. 2027/.test(dlg) && /ČD BUS/.test(dlg));
  if (shots) await page.screenshot({ path: path.join(shots, 'asw-okno.png') });
  await page.click('#aswGo'); await page.waitForTimeout(400);
  let p = await P();
  const bus = d => d.pasma.findIndex(b => b.typ === 'bus');
  const [tam, zpet] = p.smery, bt = bus(tam), bz = bus(zpet);
  const cisla = d => d.sloupce.map(c => c.spoje[bus(d)]?.cislo || '');
  ok('pořadí sloupců TAM jako ve Wordu', cisla(tam).join(',') === '5504,305504,5506,305506,5508,305508,5510,305510,5512,305512,5514,305514', cisla(tam).join(','));
  ok('pořadí sloupců ZPĚT jako ve Wordu (dřívější autobus před vlakem)', cisla(zpet).join(',') === '305503,5503,305535,5535,305505,5505,305507,5507,305509,5509,305511,5511,405511', cisla(zpet).join(','));
  const zn = tam.pasma[bt].zastavky.map(z => z.nazev);
  ok('zastávky NAD z celkového JŘ (čitelné názvy)', zn.length === 7 && zn[0] === 'Hněvčeves' && zn[6] === 'Hořice,žel.st.', zn.join(' | '));
  ok('krajní zastávky nahrazují krajní stanice úseku', tam.pasma[bt].zastavky[0].za === 'Hněvčeves' && tam.pasma[bt].zastavky[6].za === 'Hořice v Podkrkonoší');
  const s5504 = tam.sloupce[0].spoje[bt], s305504 = tam.sloupce[1].spoje[bt], ids = tam.pasma[bt].zastavky.map(z => z.id);
  ok('druh R (nikde nestaví) a Z (zastávkový)', s5504.druh === 'R' && s305504.druh === 'Z');
  ok('K = projíždí, x = na znamení', ids.slice(1, 6).every(i => s5504.casy[i] === '|') && s305504.casy[ids[1]] === 'x8:32' && s5504.casy[ids[0]] === '8:27' && s305504.casy[ids[6]] === '8:49', JSON.stringify(ids.map(i => [s5504.casy[i], s305504.casy[i]])));
  ok('vlakové části sloupce 5504 beze změny', tam.sloupce[0].spoje[0]?.cislo === '5504' && tam.sloupce[1].spoje[0] === null);
  // seznam náhradních zastávek: všech 7 zastávek NAD, umístění
  await page.evaluate(() => { const z = __vjr.P.smery[0].pasma.find(b => b.typ === 'bus').zastavky[1]; z.umisteni = 'u žel. přejezdu'; });
  let svg = await page.evaluate(() => __vjr.buildPages().join(''));
  const vse = ['Cerekvice n.Bystř.,Třebovětice', 'Jeřice,Dolní Černůtky', 'Třebovětice', 'Jeřice', 'Hořice,žel.st.'].every(n => svg.split('Náhradní zastávky:')[1]?.includes(n.replace(/,/g, ',')));
  ok('seznam náhradních zastávek: všechny zastávky NAD a umístění', vse && svg.includes('Cerekvice nad Bystřicí, u žel. přejezdu'));
  // stránkování
  const pages = await page.evaluate(() => __vjr.buildPages());
  ok('stránkování: Strana 1 z N – pokračování', pages.length > 1 && pages[0].includes(`Strana 1 z ${pages.length} – pokračování na další straně`) && pages[pages.length - 1].includes(`Strana ${pages.length} z ${pages.length}<`));
  if (shots) for (let i = 0; i < pages.length; i++) await shot(br, pages[i], path.join(shots, `vystup-${i + 1}.png`));
  // barva z palety pro všechny spoje Z (i ve ZPĚT)
  if (!(await page.evaluate(() => document.querySelector('[data-zahl]').getAttribute('aria-expanded') === 'true'))) await page.click('[data-zahl] >> nth=0');
  await page.click(`[data-barpick="1:${bt}"]`); await page.waitForSelector('#barPop:not([hidden])');
  if (shots) await page.screenshot({ path: path.join(shots, 'paleta.png') });
  await page.click('#barPop [data-barset="#25a951"]'); await page.waitForTimeout(200);
  p = await P();
  svg = await page.evaluate(() => __vjr.buildPages().join(''));
  ok('paleta: barva pro všechny spoje Z i ve ZPĚT', p.meta.barvyDruhu?.Z === '#25a951' && p.smery[1].sloupce[0].spoje[bz].druh === 'Z' && !p.smery[1].sloupce[0].spoje[bz].barva && svg.includes('#25a951'));
  // nepřetržitá výluka v záhlaví
  await page.check('#fNepr'); await page.fill('#fCasOd', '06:00'); await page.fill('#fCasDo', '14:00'); await page.waitForTimeout(250);
  svg = await page.evaluate(() => __vjr.buildPages()[0]);
  ok('nepřetržitá výluka: záhlaví „20. 1. 6:00 – 21. 1. 2027 14:00“', svg.includes('20. 1. 6:00 – 21. 1. 2027 14:00'));
  await page.uncheck('#fNepr');
  // náhled v novém okně
  const [w] = await Promise.all([ctx.waitForEvent('page'), page.click('#btnNahledOkno')]);
  await page.waitForTimeout(400);
  ok('náhled v novém okně: strany v okně, editor na celou šířku', (await w.locator('img').count()) === pages.length && await page.evaluate(() => document.body.classList.contains('nahledOkno')));
  await w.close(); await page.waitForTimeout(1800);
  ok('po zavření okna se náhled vrátí', await page.evaluate(() => !document.body.classList.contains('nahledOkno')));
  // připomínka: e-mail s předmětem a verzí
  const mail = await page.evaluate(() => __vjr.pripominkaUrl());
  ok('Poslat připomínku: předmět „[VJŘ připomínka] v<verze>“', /^mailto:Rolnik@spravazeleznic\.cz\?subject=/.test(mail) && decodeURIComponent(mail).match(/\[VJŘ připomínka\] v\d+\.\d+\.\d+ – /) && decodeURIComponent(mail).includes('Hněvčeves – Hořice v Podkrkonoší'), decodeURIComponent(mail).slice(0, 120));
  ok('bez chyb v konzoli', !errs.length, errs.join(' | '));
  await br.close(); srv.close();
  for (const [s, n, i] of res) console.log(s, n, i);
  console.log(`\nT-ASW: ${res.filter(r => r[0] === 'OK ').length} z ${res.length} OK`);
  process.exit(res.every(r => r[0] === 'OK ') ? 0 : 1);
})();
