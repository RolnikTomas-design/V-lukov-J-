/* ============ Soubory: import, uložení, šablona, PDF ============ */
let dl = null;
(async () => { try { dl = await window.claude?.use?.('downloads'); } catch (e) { dl = null; } })();
const inSandbox = !!window.claude;
if (!inSandbox) $('#btnPrint').hidden = false;
async function saveFile(filename, data, mime) {
  if (dl) { try { await dl.save({ filename, data }); return true; } catch (e) { if (e?.code === 'declined') return false; msg('Soubor se nepodařilo uložit: ' + (e?.message || e?.code)); return false; } }
  if (inSandbox) { msg('Ukládání souborů tady není dostupné. Otevřete aplikaci jako samostatný soubor HTML.'); return false; }
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); return true;
}
const slug = s => norm(s).replace(/ /g, '-') || 'vyluka';
$('#btnSave').onclick = () => { P.meta.verzeAplikace = VERZE; saveFile(rovName() ? `${rovName()}.json` : `vyluka-${slug(P.meta.trasa)}.json`, JSON.stringify(P, null, 1), 'application/json'); };
$('#btnTpl').onclick = () => {
  const d = dir();
  const tpl = { ...d, sloupce: [{ id: 'x', ze: '', do: '', spoje: d.pasma.map(b => ({ typ: b.typ, druh: '', cislo: '', dopravce: '', znacky: b.typ === 'bus' ? 'bus' : '', barva: '', casy: {} })) }] };
  const rows = directionToRows(tpl);
  if (window.XLSX) {
    const wb = XLSX.utils.book_new(); const ws = XLSX.utils.aoa_to_sheet(rows); ws['!cols'] = [{ wch: 7 }, { wch: 5 }, { wch: 44 }, { wch: 12 }];
    XLSX.utils.book_append_sheet(wb, ws, 'Směr 1');
    const help = [['Jak vyplnit šablonu výlukového JŘ'], ['Každý sloupec vpravo od „zastavka“ je jeden spoj (vlak nebo autobus NAD). Přidávejte sloupce doprava.'], ['Řádky začínající # jsou vlastnosti spoje: #dopravce (zkratka), #typ (vlak/bus), #druh (vlak: Os, Sp, R, …; autobus: označení spoje podle dopravce, např. P, J, Z), #cislo, #znacky (1.2. vozik kolo bus bistro R D), #tabule (ano = spoj se vypisuje na informační tabuli), #barva (#RRGGBB).'], ['Nahoře: #smer = nadpis tabulky (odkud - kam), #trat = číslo tratě v nadpisu; dole #poznamka = vlastní poznámka pod tabulkou tohoto směru.'], ['Časy pište 8:05; na znamení x8:47; projíždí |.'], ['Vlastní značka dnů provozu: do #znacky napište např. 90 a pod tabulku přidejte řádek #vysvetlivka; 90; jede dne 3. 12. 2026 (značka do sloupce spoj 1, vysvětlení do spoj 2).'], ['Hvězdička před názvem zastávky = tučně (hlavní stanice), vykřičník = zastávka NAD (červeně) i v pásmu vlaku.'], ['Druhý směr dejte na další list.']];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(help), 'Návod');
    const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
    saveFile(`sablona-${rovName() || `vyluky-${slug(P.meta.trasa)}`}.xlsx`, new Blob([buf]), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  } else saveFile(`sablona-${rovName() || `vyluky-${slug(P.meta.trasa)}`}.csv`, rowsToCSV(rows), 'text/csv');
};
/* Export projektu do XLSX (od 1.9.0): každý směr na list ve formátu šablony pro dopravce, takže jde znovu naimportovat */
$('#btnXlsx').onclick = () => {
  if (!window.XLSX) { msg('Knihovna pro XLSX se nenačetla, export nejde.'); return; }
  const dirs = P.smery.filter(d => d.sloupce.length); if (!dirs.length) { msg('Projekt nemá žádné spoje k exportu.'); return; }
  const wb = XLSX.utils.book_new(), used = new Set();
  dirs.forEach((d, i) => {
    const ws = XLSX.utils.aoa_to_sheet(directionToRows(d)); ws['!cols'] = [{ wch: 7 }, { wch: 5 }, { wch: 44 }, ...d.sloupce.map(() => ({ wch: 9 }))];
    let n = `Směr ${i + 1} ${headingText(d)}`.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31).trim(); while (used.has(n)) n = n.slice(0, 28) + ' ' + i; used.add(n);
    XLSX.utils.book_append_sheet(wb, ws, n);
  });
  const m = P.meta, info = [['Výlukový jízdní řád – export z aplikace'], ['Verze aplikace', VERZE], ['Trasa', m.trasa || ''], ['Platí od', m.od || ''], ['Platí do', m.do || ''], ['ROV', m.rov || ''], ['Etapa', m.etapa || ''], [], ['Listy „Směr …“ mají stejný formát jako šablona pro dopravce. Upravený soubor jde znovu otevřít v aplikaci (Otevřít nebo importovat).'], ['Finální výstup je PDF z aplikace; tabulky upravujte v aplikaci, ne v Excelu.']];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(info), 'Návod');
  const buf = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
  saveFile(`${rovName() || `vyluka-${slug(m.trasa)}`}.xlsx`, new Blob([buf]), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
};
$('#fileIn').addEventListener('change', async e => {
  const files = [...e.target.files]; e.target.value = '';
  let added = 0, dirs = 0, cleared = false; const pdfs = [], imgs = [], asw = [], aswNames = [];
  // nový (prázdný) projekt: importovaná šablona nahradí výchozí prázdné tabulky Směr TAM / ZPĚT, nepřidá se za ně
  const fresh = P.smery.every(s => !s.sloupce.length && s.pasma.every(b => b.zastavky.every(z => !z.nazev)));
  for (const f of files) {
    try {
      const ext = f.name.split('.').pop().toLowerCase();
      if (ext === 'pdf') { pdfs.push(f); continue; }
      if (/^(png|jpe?g|gif|webp|bmp|tiff?|heic)$/.test(ext)) { imgs.push(f.name); continue; }
      if (ext === 'json') { const j = JSON.parse(await f.text()); if (!j.smery) throw new Error('není to projekt výluky'); P = j; cur = 0; msg(`Načten projekt ${f.name}.`); continue; }
      let sheets = [];
      if (ext === 'csv' || ext === 'txt') sheets = [parseCSV(await f.text())];
      else {
        if (!window.XLSX) throw new Error('knihovna pro XLSX se nenačetla'); const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
        sheets = wb.SheetNames.filter(n => norm(n) !== 'navod').map(n => XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: false, defval: '' }));
        // export z ASW JŘ (plánování NAD): zvláštní import, páruje spoje s vlaky v projektu (od 1.8.0)
        const named = sheets.map((rows, i) => ({ name: wb.SheetNames[i], rows }));
        if (aswDetect(named)) { asw.push(...named); aswNames.push(f.name); continue; }
      }
      for (const rows of sheets) {
        const d = rowsToDirection(rows, ''); if (!d.sloupce.length) continue;
        if (d.vysvetlivky) { P.meta.znacky = { ...(P.meta.znacky || {}), ...d.vysvetlivky }; delete d.vysvetlivky; }
        if (fresh && !cleared) { P.smery = []; cur = 0; cleared = true; }
        const r = fresh && !d.nazev ? (P.smery.push(d), { spoju: d.sloupce.length }) : mergeDirection(d); added += r.spoju; dirs++;
      }
    } catch (err) { msg(`Soubor ${f.name} se nepodařilo načíst: ${err.message}`); return; }
  }
  if (dirs) msg(`Importováno ${added} spojů. Spoje jsou zařazené podle času mezi existující; zkontrolujte náhled.`);
  if (imgs.length) msg(`${imgs.join(', ')}: jízdní řád je obrázek, aplikace z něj data nepřečte. Požádejte dopravce o PDF s textem nebo vyplněnou šablonu XLSX (tlačítko „Šablona pro dopravce“), případně spoje opište ručně.`);
  if (dirs || files.length > pdfs.length) renderAll();
  if (pdfs.length) openPdfImport(pdfs);
  if (asw.length) {
    const parsed = aswParse(asw);
    if (!parsed.bloky.length) msg(`${aswNames.join(', ')}: v exportu ASW JŘ se nenašla tabulka spojů.`); else openAswImport(parsed, aswNames.join(', '));
  }
});
