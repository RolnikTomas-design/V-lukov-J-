async function svgToJpeg(svg, wpx) {
  const img = new Image();
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await new Promise((ok, ko) => { img.onload = ok; img.onerror = () => ko(new Error('stránku nelze převést na obrázek')); img.src = url; });
  const c = document.createElement('canvas'); c.width = wpx; c.height = Math.round(wpx * PAGE_H / PAGE_W);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.92);
}
$('#btnPdf').onclick = async () => {
  if (!window.jspdf) { msg('Knihovna pro PDF se nenačetla. Zkontrolujte připojení k internetu.'); return; }
  const b = $('#btnPdf'); b.disabled = true; b.textContent = 'Připravuji PDF…';
  try {
    const pages = buildPages();
    const f = fmt(), F = FORMATS[f];
    const pdf = new jspdf.jsPDF({ unit: 'mm', format: f.toLowerCase(), orientation: 'portrait', compress: true });
    for (let i = 0; i < pages.length; i++) { if (i) pdf.addPage(f.toLowerCase(), 'portrait'); pdf.addImage(await svgToJpeg(pages[i], F.px), 'JPEG', 0, 0, F.w, F.h); }
    pdf.setProperties({ title: `Výlukový jízdní řád ${P.meta.trasa || ''}`, creator: 'Výlukové JŘ – prototyp SŽ' });
    await saveFile(rovName() ? `${rovName()}.pdf` : `vylukovy-jr-${slug(P.meta.trasa)}-${f}.pdf`, pdf.output('blob'), 'application/pdf');
  } catch (e) { msg('PDF se nepodařilo vytvořit: ' + e.message); }
  b.disabled = false; b.textContent = `Stáhnout PDF (${fmt()})`;
};
$('#btnPrint').onclick = () => { const F = FORMATS[fmt()]; $('#pageSize').textContent = `@media print{@page{size:${fmt()} portrait;margin:0}#printArea svg{width:${F.w}mm;height:${F.h}mm}}`; $('#printArea').innerHTML = buildPages().join(''); window.print(); };
function renderFormat() { document.querySelectorAll('[data-format]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.format === fmt()))); $('#btnPdf').textContent = `Stáhnout PDF (${fmt()})`; }
document.querySelectorAll('[data-format]').forEach(b => b.addEventListener('click', () => { P.meta.format = b.dataset.format; renderFormat(); renderPreview(); }));

