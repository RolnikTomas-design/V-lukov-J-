/* T-CIS: pevné dotazy předvyplnění z JŘ vlaků nad zmrazenou kopií dat CIS JŘ (Playwright).
   Spuštění: node testy/t-cis.js [cesta k vlaky-jr.json] [složka pro snímky]
   Zmrazená data: Test_VJR/kolo4/vlaky-jr-zmrazeno-2026-12-08.json (bez nich se použije vlaky-jr.json z repa – výsledky se pak mohou lišit).
   Výsledek je výpis počtů; při změně kódu se porovná s předchozím během (soubor t-cis-vysledek.txt). */
const { chromium } = require('playwright');
const http = require('http'), path = require('path'), fs = require('fs');
const NM = process.env.VJR_NM || '/home/user/tools/node_modules/';
const MAP = { 'jspdf/2.5.1/jspdf.umd.min.js': NM + 'jspdf/dist/jspdf.umd.min.js', 'xlsx/0.18.5/xlsx.full.min.js': NM + 'xlsx/dist/xlsx.full.min.js' };
const root = path.join(__dirname, '..'), data = path.resolve(process.argv[2] || path.join(root, 'vlaky-jr.json'));
const shots = process.argv[3]; if (shots) fs.mkdirSync(shots, { recursive: true });
const res = []; const ok = (name, cond, info = '') => { res.push([cond ? 'OK ' : 'CHYBA', name, info]); };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = u.endsWith('/vlaky-jr.json') ? data : path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); r.end(b); }); });
(async () => {
  await new Promise(r => srv.listen(0, r)); const port = srv.address().port;
  const br = await chromium.launch(); const page = await br.newPage({ viewport: { width: 1400, height: 950 }, locale: 'cs-CZ' }); const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.route(/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)/, r => { const k = Object.keys(MAP).find(k => r.request().url().includes(k)); return k ? r.fulfill({ path: MAP[k], contentType: 'application/javascript' }) : r.abort(); });
  await page.goto(`http://localhost:${port}/index.html`); await page.waitForTimeout(300);
  await page.click('#btnJr'); await page.waitForFunction(() => /Data CIS/.test(document.querySelector('#jrStatus').textContent), null, { timeout: 60000 });
  const find = (q) => page.evaluate(async q => {
    for (const [k, v] of Object.entries(q)) { const el = document.querySelector(k); if (el.type === 'checkbox') el.checked = v; else el.value = v; }
    document.querySelector('#jrFind').click();
    const r = window.__jrRes(); if (!r) return { err: document.querySelector('#jrStatus').textContent };
    const s = l => ({ n: l.length, prime: l.filter(x => !x.cast).length, cast: l.filter(x => x.cast && !x.odb).length, odb: l.filter(x => x.odb).length, zm: l.filter(x => x.zm).length, odr: l.filter(x => x.zm === 'odr').length, nekazdy: l.filter(x => !x.jede.every(Boolean)).length });
    return { tam: s(r.tam), zpet: r.zpet && s(r.zpet) };
  }, q);
  const base = { '#jrOd': 'Hradec Králové hl. n.', '#jrKam': 'Trutnov hl. n.', '#jrPres': '', '#jrDen': '2027-01-12', '#jrDenDo': '', '#jrCasOd': '', '#jrCasDo': '', '#jrVOd': '', '#jrVDo': '', '#jrZpet': true, '#jrCast': true, '#jrOdboc': true, '#jrStav': 'rocni' };
  ok('odbočující vlaky ve výchozím stavu vypnuté', await page.evaluate(() => !document.querySelector('#jrOdboc').checked));
  const out = [];
  const Q = async (name, q) => { const r = await find({ ...base, ...q }); out.push(`${name}: ${JSON.stringify(r)}`); return r; };
  let r = await Q('HK–Trutnov 12. 1. 2027 roční JŘ', {});
  ok('HK–Trutnov: přímé vlaky', r.tam.prime >= 10, JSON.stringify(r.tam));
  ok('HK–Trutnov: odbočující vlaky (Pardubice–Liberec, HK–Meziměstí)', r.tam.odb >= 5, `${r.tam.odb} odbočujících`);
  const r0 = await Q('HK–Trutnov bez odbočujících', { '#jrOdboc': false });
  ok('bez volby odbočujících jako dřív', r0.tam.odb === 0 && r0.tam.n === r.tam.n - r.tam.odb);
  const ra = await Q('HK–Trutnov aktuální stav', { '#jrStav': 'aktualni' });
  ok('aktuální stav najde vlaky', ra.tam.n > 0, JSON.stringify(ra.tam));
  const rr = await Q('HK–Trutnov 11.–17. 1. 2027 (rozpětí)', { '#jrDenDo': '2027-01-17' });
  ok('rozpětí dnů: víc vlaků než jeden den', rr.tam.n >= r.tam.n, `${rr.tam.n} vlaků, ${rr.tam.nekazdy} nejede každý den`);
  ok('rozpětí dnů: vlaky jen v některé dny', rr.tam.nekazdy > 0);
  await Q('Pardubice–HK 12. 1. 2027', { '#jrOd': 'Pardubice hl. n.', '#jrKam': 'Hradec Králové hl. n.', '#jrOdboc': false });
  await Q('Praha hl. n.–Kolín 13. 12. 2026 roční vs. aktuální', { '#jrOd': 'Praha hl. n.', '#jrKam': 'Kolín', '#jrDen': '2026-12-13', '#jrOdboc': false });
  await Q('Praha hl. n.–Kolín 13. 12. 2026 aktuální', { '#jrOd': 'Praha hl. n.', '#jrKam': 'Kolín', '#jrDen': '2026-12-13', '#jrOdboc': false, '#jrStav': 'aktualni' });
  // vložení s výlukou Jaroměř – Česká Skalice, rozpětí týdne, jeden vlak jako NAD celá trasa
  await find({ ...base, '#jrDenDo': '2027-01-17', '#jrVOd': 'Jaroměř', '#jrVDo': 'Česká Skalice', '#jrZpet': false, '#jrOdboc': false });
  await page.selectOption('[data-jrm="tam:0"]', 'cela');
  if (shots) await page.screenshot({ path: path.join(shots, 'predvyplneni-seznam.png') });
  await page.click('#jrGo'); await page.waitForTimeout(400);
  const P = await page.evaluate(() => JSON.parse(JSON.stringify(__vjr.P)));
  const D = P.smery.length - 1, d = P.smery[D], bus = d.pasma.findIndex(b => b.typ === 'bus');
  ok('pásma vlak – NAD – vlak', d.pasma.map(b => b.typ).join('-') === 'vlak-bus-vlak', d.pasma.map(b => b.typ).join('-'));
  ok('NAD celá trasa: první vlak autobusem ve všech pásmech', d.sloupce[0].spoje.filter(Boolean).every(s => s.typ === 'bus'), d.sloupce[0].spoje.map(s => s?.typ).join(','));
  const vl = d.sloupce.flatMap(c => c.spoje.filter(s => s?.typ === 'vlak'));
  ok('linka vlaku z CIS JŘ', vl.some(s => s.linka), [...new Set(vl.map(s => s.linka))].join(' '));
  ok('značky vlaku z CIS JŘ', vl.filter(s => s.znacky).length >= vl.length / 2, [...new Set(vl.map(s => s.znacky))].slice(0, 4).join(' | '));
  ok('za stanici u zastávek NAD', d.pasma[bus].zastavky.every(z => z.za) && d.pasma[bus].stanice?.length === d.pasma[bus].zastavky.length);
  out.push('značky dnů: ' + [...new Set(d.sloupce.flatMap(c => c.spoje.map(s => (s?.znacky || '').split(' ').filter(k => /^(prac|†|\d+)$/.test(k)).join(' '))))].join(' | ') + ' · vlastní: ' + JSON.stringify(P.meta.znacky || {}));
  // náhradní zastávky: přejmenovat zastávku NAD → seznam pod tabulkou
  await page.evaluate(bi => { const b = __vjr.P.smery[__vjr.P.smery.length - 1].pasma[bi]; b.zastavky[0].nazev = b.zastavky[0].za + ', žel. st.'; b.zastavky.splice(1, 1); }, bus);
  const svg = await page.evaluate(() => __vjr.buildPages().join(''));
  ok('seznam náhradních zastávek ve výstupu', svg.includes('Náhradní zastávky:') && svg.includes('není obsluhována'));
  if (shots) {
    const pages = await page.evaluate(() => __vjr.buildPages()), last = pages[pages.length - 1];
    const pg = await br.newPage({ viewport: { width: 1240, height: 1754 } }); await pg.setContent(`<body style="margin:0">${last.replace(/width="[^"]*mm" height="[^"]*mm"/, 'width="1240" height="1754"')}</body>`);
    await pg.screenshot({ path: path.join(shots, 'nahradni-zastavky.png') }); await pg.close();
  }
  // přenos značek a čísla do dalších pásem vlaku
  await page.evaluate(() => { const c = __vjr.P.smery[__vjr.P.smery.length - 1].sloupce.find(c => c.spoje.filter(s => s?.typ === 'vlak').length === 2); window.__col = __vjr.P.smery[__vjr.P.smery.length - 1].sloupce.indexOf(c); });
  const col = await page.evaluate(() => window.__col);
  if (col >= 0) {
    await page.evaluate(() => { document.querySelector('#jrDlg').close(); }); await page.evaluate(() => { __vjr.renderEditor?.(); });
    if (!(await page.evaluate(() => document.querySelector('#ed').classList.contains('zahl')))) await page.click('[data-zahl] >> nth=0'); // rozbalit záhlaví spoje
    const inp = page.locator(`[data-sp="${col}:0:linka"]`); await inp.fill('R99');
    const P2 = await page.evaluate(() => JSON.parse(JSON.stringify(__vjr.P)));
    ok('linka se přenese do dalšího pásma vlaku', P2.smery[P2.smery.length - 1].sloupce[col].spoje[2]?.linka === 'R99', P2.smery[P2.smery.length - 1].sloupce[col].spoje.map(s => s?.linka).join(','));
    if (shots) { await page.locator(`[data-sp="${col}:0:linka"]`).scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(shots, 'linka-znacky.png') }); }
  } else ok('linka se přenese do dalšího pásma vlaku', false, 'žádný vlak ve dvou pásmech');
  // poznámky CIS JŘ (omezení jízdy, tarif, nástup) → vysvětlivky; poznámka s vlastním kalendářem jen v dny, kdy platí (data od verze 1.3.0)
  const pz = await page.evaluate(() => {
    const J = window.__vjr.jrData(); if (!J?.texty) return null;
    const iso = (o, d) => new Date(Date.parse(o + 'T12:00:00Z') + d * 864e5).toISOString().slice(0, 10), dnes = new Date().toISOString().slice(0, 10);
    const runs = (v, d) => ((BigInt('0x' + v.b) >> BigInt(d)) & 1n) === 1n, kal = (c, x) => { const d = Math.round((Date.parse(x) - Date.parse(c[0])) / 864e5); return d >= 0 && ((BigInt('0x' + c[1]) >> BigInt(d)) & 1n) === 1n; };
    const days = v => { const out = []; for (let d = 0; d < v.n && out.length < 400; d++) if (runs(v, d) && iso(v.o, d) >= dnes) out.push(iso(v.o, d)); return out; };
    const zkus = (v, x, pozn) => {
      const a = J.stanice[v.z[0][0]][1], b = J.stanice[v.z[v.z.length - 1][0]][1];
      const r = window.__vjr.jrFind(a, b, { dates: [x], cast: false, odboc: false, stav: 'aktualni' }).find(y => y.v === v || (y.v.c === v.c && y.ia === 0));
      if (!r) return null; const extra = { used: new Set(), byText: new Map(), def: {}, pozn };
      window.__vjr.jrDirection([r], a, b, null, [x], extra); return Object.values(extra.def);
    };
    const res = {};
    const v1 = J.vlaky.find(v => v.q?.some(q => q.length === 3 && /Poláky/.test(J.texty[q[0]])) && days(v).length) || J.vlaky.find(v => v.q?.some(q => q.length === 3) && days(v).length);
    if (v1) { const t = J.texty[v1.q.find(q => q.length === 3)[0]], x = days(v1)[0]; res.text = t; res.vlak = v1.d + ' ' + v1.c + ' ' + x; res.s = (zkus(v1, x, true) || []).includes(t); res.bez = !(zkus(v1, x, false) || []).includes(t); }
    for (const v of J.vlaky) { const q = v.q?.find(q => q.length > 3); if (!q) continue; const ds = days(v), on = ds.find(x => kal(q.slice(3), x)), off = ds.find(x => !kal(q.slice(3), x)); if (!on || !off) continue;
      const t = J.texty[q[0]]; res.kal = v.d + ' ' + v.c + ' ' + on + '/' + off; res.kalOn = (zkus(v, on, true) || []).some(y => y.startsWith(t)); res.kalOff = !(zkus(v, off, true) || []).some(y => y.startsWith(t)); break; }
    return res;
  });
  if (pz) {
    out.push('poznámky CIS: ' + JSON.stringify(pz));
    ok('poznámka CIS jako vysvětlivka', pz.s, pz.vlak + ': ' + pz.text);
    ok('poznámky CIS lze vypnout', pz.bez);
    if (pz.kal) ok('poznámka s kalendářem jen v dny platnosti', pz.kalOn && pz.kalOff, pz.kal);
  }
  // 1.7.0: km poloha z traťových tabulek KJŘ (km-trati.json)
  const km = await page.evaluate(() => {
    const s = (k, v) => { document.querySelector(k).value = v; };
    s('#jrOd', 'Pardubice hl.n.'); s('#jrKam', 'Hradec Králové hl.n.'); s('#jrPres', ''); s('#jrDen', '2027-01-12'); s('#jrDenDo', ''); s('#jrVOd', ''); s('#jrVDo', ''); s('#jrCasOd', ''); s('#jrCasDo', ''); document.querySelector('#jrZpet').checked = true;
    document.querySelector('#jrFind').click(); if (!window.__jrRes()) return null;
    const P0 = JSON.stringify(__vjr.P), n0 = __vjr.P.smery.filter(x => x.sloupce.length).length; document.querySelector('#jrGo').click();
    const d = __vjr.P.smery.slice(n0 ? -2 : 0).map(x => x.pasma.flatMap(b => b.zastavky.map(z => z.km)));
    Object.assign(__vjr.P, JSON.parse(P0)); return d;
  });
  out.push(`km Pardubice–HK: ${JSON.stringify(km)}`);
  const mono = (a, up) => a.every((x, i) => !i || (up ? +x >= +a[i - 1] : +x <= +a[i - 1]));
  ok('km poloha z traťových tabulek: TAM vzestupně, ZPĚT sestupně', km && km[0].every(x => x !== '') && mono(km[0], true) && mono(km[1], false) && km[0][km[0].length - 1] === km[1][0], JSON.stringify(km));
  // 1.5.0: srozumitelná hlášení místo „nejede žádný vlak“
  const e1 = await find({ ...base, '#jrDen': '2027-01-20', '#jrDenDo': '2027-01-12' });
  ok('obrácené datum: hlášení s tlačítkem Prohodit data', /dřív než datum od/.test(e1.err || '') && /Prohodit data/.test(e1.err), e1.err);
  const e2 = await find({ ...base, '#jrDen': '2020-01-12' });
  ok('datum mimo období dat: hlášení s obdobím', /platí od .* do /.test(e2.err || '') && /špatný rok/.test(e2.err), e2.err);
  // 1.8.0: vlaky po části úseku, které stojí i tam, kde přímé vlaky projíždějí (Os Vyškov na Moravě – Nezamyslice při výluce Brno – Nezamyslice)
  const q18 = q => page.evaluate(q => {
    for (const [k, v] of Object.entries(q)) { const el = document.querySelector(k); if (el.type === 'checkbox') el.checked = v; else el.value = v; }
    document.querySelector('#jrFind').click(); const r = window.__jrRes(); if (!r) return { err: document.querySelector('#jrStatus').textContent };
    return { n: r.tam.length, os: r.tam.filter(x => x.v.d === 'Os').length, t: r.tam.map(x => x.t), jede: r.tam.map(x => x.jede.map(Number).join('')) };
  }, { ...base, '#jrNepr': false, '#jrZpet': false, '#jrOdboc': false, ...q });
  const bn = await q18({ '#jrOd': 'Brno hl. n.', '#jrKam': 'Nezamyslice' });
  out.push('Brno–Nezamyslice: ' + JSON.stringify({ n: bn.n, os: bn.os }));
  ok('vlaky po části úseku: Os Vyškov na Moravě – Nezamyslice', bn.os >= 10, `${bn.n} vlaků, z toho ${bn.os} Os`);
  // 1.8.0: noční výluka přes půlnoc (čas do menší než od)
  const nc = await q18({ '#jrOd': 'Praha hl. n.', '#jrKam': 'Kolín', '#jrDen': '2026-12-13', '#jrCasOd': '22:00', '#jrCasDo': '04:00' });
  out.push('Praha–Kolín noc 22:00–4:00: ' + JSON.stringify({ n: nc.n }));
  ok('noční výluka 22:00–4:00 najde vlaky jen v noci', nc.n > 0 && nc.t.every(m => m >= 1320 || m <= 240), `${nc.n} vlaků`);
  // 1.8.0: nepřetržitá výluka 12. 1. 6:00 – 13. 1. 10:00 (denní výluka by brala jen 6:00–10:00 v oba dny)
  const den = await q18({ '#jrDenDo': '2027-01-13', '#jrCasOd': '06:00', '#jrCasDo': '10:00' });
  const nep = await q18({ '#jrDenDo': '2027-01-13', '#jrCasOd': '06:00', '#jrCasDo': '10:00', '#jrNepr': true });
  out.push('HK–Trutnov 12. 1. 6:00 – 13. 1. 10:00: ' + JSON.stringify({ denni: den.n, nepretrzita: nep.n }));
  ok('nepřetržitá výluka: odpolední vlaky jen první den', nep.n > den.n && nep.jede.includes('10') && nep.jede.every((j, i) => nep.t[i] >= 360 || j[0] === '0') && nep.jede.every((j, i) => nep.t[i] <= 600 || j[1] === '0'), `denní ${den.n}, nepřetržitá ${nep.n}`);
  await page.evaluate(() => { document.querySelector('#jrNepr').checked = false; });
  ok('bez chyb v konzoli', !errs.length, errs.join(' | '));
  await br.close(); srv.close();
  for (const l of out) console.log(l);
  console.log('');
  for (const [s, n, i] of res) console.log(s, n, i);
  console.log(`\nT-CIS: ${res.filter(r => r[0] === 'OK ').length} z ${res.length} OK`);
  process.exit(res.every(r => r[0] === 'OK ') ? 0 : 1);
})();
