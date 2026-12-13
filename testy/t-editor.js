/* T-Editor: automatické scénáře ovládání editoru tabulky (Playwright).
   Spuštění: node testy/t-editor.js [cesta k index.html] [složka pro snímky]
   Knihovny z cdnjs se v testu podstrkují z npm (pdfjs-dist@3.11.174, jspdf@2.5.1, xlsx@0.18.5), viz testy/README.md. */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const NM = process.env.VJR_NM || '/home/user/tools/node_modules/';
const MAP = { 'jspdf/2.5.1/jspdf.umd.min.js': NM + 'jspdf/dist/jspdf.umd.min.js', 'xlsx/0.18.5/xlsx.full.min.js': NM + 'xlsx/dist/xlsx.full.min.js' };
const app = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const shots = process.argv[3]; if (shots) fs.mkdirSync(shots, { recursive: true });
const res = []; const ok = (name, cond, info = '') => { res.push([cond ? 'OK ' : 'CHYBA', name, info]); };
(async () => {
  const br = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] }); // posuvníky viditelné i na snímcích
  const ctx = await br.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true, locale: 'cs-CZ' });
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.route(/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)/, r => { const k = Object.keys(MAP).find(k => r.request().url().includes(k)); return k ? r.fulfill({ path: MAP[k], contentType: 'application/javascript' }) : r.abort(); });
  await page.goto('file://' + app); await page.waitForTimeout(300);
  const P = () => page.evaluate(() => JSON.parse(JSON.stringify(__vjr.P)));
  // 1 verze v záhlaví
  ok('verze v záhlaví', /verze \d+\.\d+\.\d+/.test(await page.textContent('#appVer')), await page.textContent('#appVer'));
  // 2 ukázka
  await page.click('#btnDemo'); await page.click('#btnDemo'); await page.waitForTimeout(200);
  let p = await P(); const d0 = p.smery[0];
  ok('ukázka načtena', d0.sloupce.length > 3 && d0.pasma.length >= 2, `${d0.sloupce.length} spojů, ${d0.pasma.length} pásem`);
  // 2b záhlaví spoje: ve výchozím stavu jen řádek s číslem spoje, rozbalení se pamatuje
  const viditelnych = () => page.evaluate(() => [...document.querySelectorAll('#ed tr.attr')].filter(r => r.offsetParent).length);
  const v0 = await viditelnych();
  ok('záhlaví spoje sbalené: jen číslo spoje', v0 === d0.pasma.length, `${v0} viditelných řádků záhlaví, pásem ${d0.pasma.length}`);
  await page.click('[data-zahl] >> nth=0'); const v1 = await viditelnych();
  ok('záhlaví spoje rozbalené', v1 > v0 * 5, `${v1} řádků`);
  ok('rozbalení se pamatuje', await page.evaluate(() => localStorage.getItem('vjr-zahlavi') === '1'));
  // 3 posun zastávky dolů a zpět, časy jdou se zastávkou
  const z0 = d0.pasma[0].zastavky[0], z1 = d0.pasma[0].zastavky[1];
  await page.click('[data-mvst="0:0:1"]'); p = await P();
  ok('posun zastávky dolů', p.smery[0].pasma[0].zastavky[1].id === z0.id && p.smery[0].pasma[0].zastavky[0].id === z1.id);
  const cas0 = d0.sloupce.map(c => c.spoje[0]?.casy[z0.id] || '').join(','), cas1 = p.smery[0].sloupce.map(c => c.spoje[0]?.casy[z0.id] || '').join(',');
  ok('časy zůstaly u zastávky', cas0 === cas1);
  ok('šipka nahoru u první zastávky vypnutá', await page.isDisabled('[data-mvst="0:0:-1"]'));
  await page.click('[data-mvst="0:1:-1"]'); p = await P();
  ok('posun zastávky nahoru', p.smery[0].pasma[0].zastavky[0].id === z0.id);
  // 4 vložit zastávku pod
  const nz = p.smery[0].pasma[0].zastavky.length;
  await page.click('[data-insst="0:0"]'); p = await P();
  ok('vložit zastávku pod', p.smery[0].pasma[0].zastavky.length === nz + 1 && !p.smery[0].pasma[0].zastavky[1].nazev && p.smery[0].pasma[0].zastavky[0].id === z0.id);
  await page.click('[data-delst="0:1"]');
  // 5 smazat časy spoje v pásmu (dvojklik s potvrzením)
  p = await P(); const j = p.smery[0].sloupce.findIndex(c => c.spoje[0] && Object.keys(c.spoje[0].casy).length);
  const cislo = p.smery[0].sloupce[j].spoje[0].cislo;
  await page.click(`[data-clrt="${j}:0"]`); p = await P();
  ok('smazat časy: první klik jen potvrzuje', Object.keys(p.smery[0].sloupce[j].spoje[0].casy).length > 0, await page.textContent(`[data-clrt="${j}:0"]`));
  await page.click(`[data-clrt="${j}:0"]`); p = await P();
  const sp = p.smery[0].sloupce[j].spoje[0];
  ok('smazat časy: časy pryč, číslo zůstalo', sp && !Object.keys(sp.casy).length && sp.cislo === cislo, JSON.stringify(sp && { cislo: sp.cislo, n: Object.keys(sp.casy).length }));
  const other = p.smery[0].sloupce[j].spoje.slice(1).filter(Boolean).every(s => Object.keys(s.casy).length);
  ok('smazat časy: jiná pásma beze změny', other);
  // 6 posuvníky u pásem
  await page.setViewportSize({ width: 900, height: 900 }); await page.waitForTimeout(300);
  const nb = await page.locator('#ed .hbar').count(), npas = (await P()).smery[0].pasma.length;
  ok('posuvník u každého pásma', nb === npas, `${nb} posuvníků, ${npas} pásem`);
  await page.locator('#ed .hbar').nth(1).evaluate(el => { el.scrollLeft = 150; el.dispatchEvent(new Event('scroll')); }); await page.waitForTimeout(150);
  const sl = await page.evaluate(() => [document.querySelector('#edScroll').scrollLeft, ...[...document.querySelectorAll('#ed .hbar')].map(x => Math.round(x.scrollLeft))]);
  ok('posuvníky se pohybují spolu', sl.every(v => Math.abs(v - sl[0]) <= 2) && sl[0] > 0, sl.join(','));
  if (shots) { await page.locator('#ed tr.band').nth(1).scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(shots, 'posuvniky.png') }); }
  await page.setViewportSize({ width: 1400, height: 900 });
  // 7 tmavý režim
  await page.click('[data-theme-set="dark"]');
  ok('tmavý režim', await page.evaluate(() => document.documentElement.dataset.theme === 'dark' && getComputedStyle(document.body).backgroundColor !== 'rgb(255, 255, 255)'));
  if (shots) await page.screenshot({ path: path.join(shots, 'tmavy-rezim.png') });
  await page.reload(); await page.waitForTimeout(300);
  ok('tmavý režim se pamatuje', await page.evaluate(() => document.documentElement.dataset.theme === 'dark'));
  await page.click('[data-theme-set="auto"]');
  ok('režim Auto', await page.evaluate(() => !document.documentElement.dataset.theme));
  // 8 uložit projekt (verze v souboru) a znovu otevřít
  await page.click('#btnDemo'); await page.click('#btnDemo'); await page.waitForTimeout(200);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#btnSave')]);
  const f = await dl.path(); const saved = JSON.parse(fs.readFileSync(f, 'utf-8'));
  ok('uložený projekt nese verzi aplikace', /^\d+\.\d+\.\d+$/.test(saved.meta.verzeAplikace || ''), saved.meta.verzeAplikace);
  await page.click('#btnNew'); await page.click('#btnNew');
  const tmp = path.join(require('os').tmpdir(), 'vjr-test-projekt.json'); fs.writeFileSync(tmp, JSON.stringify(saved));
  await page.setInputFiles('#fileIn', tmp); await page.waitForTimeout(400);
  p = await P(); ok('projekt znovu otevřen', p.smery[0].sloupce.length === saved.smery[0].sloupce.length);
  // 9 PDF A4 vznikne
  const [pdf] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.click('#btnPdf')]);
  ok('export PDF', (fs.statSync(await pdf.path()).size) > 50000);
  // 20 smíšené pásmo (vlak i NAD v jednom řádku): symbol autobusu u stanice, kde zastavuje i NAD
  await page.click('#btnDemo'); await page.click('#btnDemo'); await page.waitForTimeout(200);
  const busy = () => page.evaluate(() => __vjr.buildPages().join('').split('<g transform').length);
  const nb0 = await busy();
  await page.selectOption('[data-btyp="0"]', 'smis'); p = await P();
  ok('smíšené pásmo: volba v editoru', p.smery[0].pasma[0].typ === 'vlak' && p.smery[0].pasma[0].smis === true);
  await page.evaluate(() => { const d = __vjr.P.smery[0], b = d.pasma[0], c = d.sloupce.find(c => c.spoje[0]); c.spoje[0].typ = 'bus'; c.spoje[0].casy[b.zastavky[1].id] ||= '5:55'; });
  const nb1 = await busy();
  ok('smíšené pásmo: symbol autobusu u stanic s NAD', nb1 > nb0, `${nb0} → ${nb1}`);
  await page.selectOption('[data-btyp="0"]', 'vlak'); p = await P();
  ok('smíšené pásmo: zpět na vlak', !p.smery[0].pasma[0].smis);
  // 1.5.0: barvy NAD – výchozí vše červené, barevné linky jen s volbou
  const cary = () => page.evaluate(() => [...new Set((__vjr.buildPages().join('').match(/<line [^>]*stroke="(#[0-9a-f]{6})"/gi) || []).map(x => x.match(/stroke="(#[0-9a-f]{6})"/i)[1].toLowerCase()))]);
  await page.evaluate(() => { const d = __vjr.P.smery[0]; d.sloupce.forEach((c, i) => c.spoje.forEach(s => { if (s && s.typ === 'bus') { s.cislo = '7001' + i; s.druh = ''; } })); });
  const c0 = await cary();
  ok('barvy NAD: ve výchozím stavu jen červená', c0.length && c0.every(c => c === '#e52121'), c0.join(' '));
  await page.check('#fBarvyLinek'); const c1 = await cary();
  ok('barvy NAD: volba „barevně rozlišit linky“', c1.length > 1, c1.join(' ')); await page.uncheck('#fBarvyLinek');
  // 1.5.0: obráceně zadané datum výluky – upozornění a prohození
  await page.fill('#fOd', '2027-03-20'); await page.fill('#fDo', '2027-03-14');
  const dw = await page.isVisible('#fDatWarn'); await page.click('#fDatSwap'); p = await P();
  ok('obrácené datum: upozornění a prohození', dw && p.meta.od === '2027-03-14' && p.meta.do === '2027-03-20' && !(await page.isVisible('#fDatWarn')));
  // 1.6.0: ROV a etapa – kontrola a název souboru
  await page.fill('#fRov', '3500'); const rw = await page.isVisible('#fRovWarn');
  await page.fill('#fRov', '35001'); await page.fill('#fEtapa', 'A1'); await page.fill('#fOd', '2027-02-15');
  const [dlr] = await Promise.all([page.waitForEvent('download'), page.click('#btnSave')]);
  ok('ROV: upozornění na 4 číslice, název souboru VJR_35001_A1_15-2', rw && !(await page.isVisible('#fRovWarn')) && dlr.suggestedFilename() === 'VJR_35001_A1_15-2.json', dlr.suggestedFilename());
  await page.fill('#fRov', ''); await page.fill('#fEtapa', '');
  // 1.6.0: text za směrem z panelu Tabulka
  await page.fill('#fDirText', 'S5, R45'); p = await P();
  ok('text za směrem (linky) z panelu Tabulka', p.smery[0].linky === 'S5, R45' && (await page.inputValue('[data-dirlinky]')) === 'S5, R45');
  await page.fill('#fDirText', '');
  ok('bez chyb v konzoli', !errs.length, errs.join(' | '));
  await br.close();
  for (const r of res) console.log(r[0], r[1], r[2] ? '– ' + r[2] : '');
  const bad = res.filter(r => r[0] !== 'OK ').length;
  console.log(`\nT-Editor: ${res.length - bad} z ${res.length} OK`); process.exit(bad ? 1 : 0);
})();
