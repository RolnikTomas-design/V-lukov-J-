const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const NM = '/home/user/tools/node_modules/';
const MAP = {
  'pdf.js/3.11.174/pdf.min.js': NM + 'pdfjs-dist/build/pdf.min.js',
  'pdf.js/3.11.174/pdf.worker.min.js': NM + 'pdfjs-dist/build/pdf.worker.min.js',
  'jspdf/2.5.1/jspdf.umd.min.js': NM + 'jspdf/dist/jspdf.umd.min.js',
  'xlsx/0.18.5/xlsx.full.min.js': NM + 'xlsx/dist/xlsx.full.min.js',
};
const [,, app, pdfDir, outDir, ...only] = process.argv;
(async () => {
  const br = await chromium.launch();
  let files = fs.readdirSync(pdfDir).filter(f => f.endsWith('.pdf')).sort();
  if (only.length) files = files.filter(f => only.some(o => f.includes(o)));
  for (const f of files) {
    const base = f.replace(/\.pdf$/, ''), od = path.join(outDir, base); fs.mkdirSync(od, { recursive: true });
    const ctx = await br.newContext({ viewport: { width: 1500, height: 1000 }, acceptDownloads: true });
    const page = await ctx.newPage();
    const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.route(/cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)/, r => {
      const k = Object.keys(MAP).find(k => r.request().url().includes(k));
      if (k) return r.fulfill({ path: MAP[k], contentType: 'application/javascript' });
      return r.abort();
    });
    await page.goto('file://' + app);
    await page.waitForTimeout(500);
    await page.setInputFiles('#fileIn', path.join(pdfDir, f));
    await page.waitForFunction(() => { const s = document.querySelector('#pdfStatus')?.textContent || ''; return s && s !== 'Čtu PDF…'; }, null, { timeout: 60000 }).catch(e => errs.push('timeout'));
    const res = await page.evaluate(() => ({ status: document.querySelector('#pdfStatus').textContent, meta: __T.IMPMETA, imp: __T.IMP }));
    fs.writeFileSync(path.join(od, 'import.json'), JSON.stringify(res, null, 1));
    await page.locator('#pdfDlg').screenshot({ path: path.join(od, 'dialog.png') }).catch(() => {});
    let ok = !(await page.locator('#pdfGo').isDisabled());
    if (ok) {
      await page.click('#pdfGo'); await page.waitForTimeout(800);
      const P = await page.evaluate(() => __T.P); fs.writeFileSync(path.join(od, 'projekt.json'), JSON.stringify(P, null, 1));
      const pgs = page.locator('#pages > *'); const n = await pgs.count();
      for (let i = 0; i < Math.min(n, 6); i++) await pgs.nth(i).screenshot({ path: path.join(od, `vystup-${i + 1}.png`) }).catch(() => {});
      try { const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.click('#btnPdf')]); await dl.saveAs(path.join(od, 'vystup.pdf')); } catch (e) { errs.push('pdf export: ' + e.message); }
      const msg = await page.locator('#msg').textContent().catch(() => '');
      fs.writeFileSync(path.join(od, 'msg.txt'), msg || '');
    }
    fs.writeFileSync(path.join(od, 'errors.txt'), errs.join('\n'));
    console.log(f, '|', res.status.slice(0, 120), '| tabulek', res.imp.length, '| chyb', errs.length);
    await ctx.close();
  }
  await br.close();
})();
