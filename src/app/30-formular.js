/* ============ Formulář výluky a dopravci ============ */
function renderMeta() {
  $('#fOd').value = P.meta.od || ''; $('#fDo').value = P.meta.do || '';
  $('#fTrasa').value = P.meta.trasa || ''; $('#fCas').value = P.meta.cas || ''; $('#fRov').value = P.meta.rov || ''; $('#fEtapa').value = P.meta.etapa || ''; $('#fUvod').value = P.meta.uvod ?? UVOD;
  $('#fUkazka').checked = !!P.meta.ukazka;
  $('#fTrate').checked = P.meta.trateUStanic !== false;
  $('#fBarvyLinek').checked = !!P.meta.barvyLinek;
  $('#fNepr').checked = !!P.meta.nepretrzita; $('#fCasOd').value = P.meta.casOd || ''; $('#fCasDo').value = P.meta.casDo || ''; neprUI();
  checkDates(); checkRov();
}
const dmy = iso => `${+iso.slice(8)}. ${+iso.slice(5, 7)}. ${iso.slice(0, 4)}`;
/* Obráceně zadané datum výluky (od je později než do): upozornit a nabídnout prohození */
function checkDates() {
  const od = P.meta.od || '', doo = P.meta.do || '', bad = !!(od && doo && doo < od);
  $('#fDo').min = od; $('#fOd').classList.toggle('chyba', bad); $('#fDo').classList.toggle('chyba', bad);
  const w = $('#fDatWarn'); w.hidden = !bad;
  if (bad) w.innerHTML = `Datum „Platí do“ (${dmy(doo)}) je dřív než „Platí od“ (${dmy(od)}). Výluka by se vytiskla s obráceným obdobím a předvyplnění z JŘ vlaků nenajde vlaky. <button class="small" id="fDatSwap">Prohodit data</button>`;
}
/* ROV = rozkaz o výluce (5 číslic), etapa = písmeno s nepovinným číselným indexem (A, A1, B12) */
function checkRov() {
  const rov = String(P.meta.rov || '').trim(), et = String(P.meta.etapa || '').trim();
  const badR = !!rov && !/^\d{5}$/.test(rov), badE = !!et && !/^[A-Za-z]\d*$/.test(et);
  $('#fRov').classList.toggle('chyba', badR); $('#fEtapa').classList.toggle('chyba', badE);
  const w = $('#fRovWarn'), t = [badR && 'Číslo ROV má mít 5 číslic (např. 35001).', badE && 'Etapa se značí písmenem, případně s číselným indexem (např. A, A1, B12).'].filter(Boolean);
  w.hidden = !t.length; w.textContent = t.join(' ');
}
/* Předvolba názvu souboru z ROV: VJR_35001_A1_15-2 (ROV, etapa, den-měsíc platnosti od); bez ROV null */
function rovName() {
  const rov = String(P.meta.rov || '').replace(/[^0-9A-Za-z]/g, ''); if (!rov) return null;
  const et = String(P.meta.etapa || '').replace(/[^0-9A-Za-z]/g, '').toUpperCase(), od = P.meta.od || '';
  return ['VJR', rov, et, /^\d{4}-\d\d-\d\d$/.test(od) ? `${+od.slice(8)}-${+od.slice(5, 7)}` : ''].filter(Boolean).join('_');
}
$('#fDatWarn').addEventListener('click', e => {
  if (e.target.id !== 'fDatSwap') return;
  [P.meta.od, P.meta.do] = [P.meta.do, P.meta.od]; $('#fOd').value = P.meta.od; $('#fDo').value = P.meta.do;
  // okno předvyplnění převzalo obrácená data: vyprázdnit, při otevření se doplní znovu
  if ($('#jrDen').value === P.meta.do && $('#jrDenDo').value === P.meta.od) { $('#jrDen').value = P.meta.od; $('#jrDenDo').value = P.meta.do; }
  checkDates(); renderPreview();
});
[['#fOd', 'od'], ['#fDo', 'do'], ['#fCas', 'cas'], ['#fRov', 'rov'], ['#fEtapa', 'etapa'], ['#fTrasa', 'trasa'], ['#fUvod', 'uvod']].forEach(([s, k]) => $(s).addEventListener('input', e => { P.meta[k] = e.target.value; if (k === 'od' || k === 'do') checkDates(); if (k === 'rov' || k === 'etapa') checkRov(); renderPreview(); }));
/* Nepřetržitá výluka (od 1.8.0): místo volného textu času dvě pole – čas začátku (první den) a konce (poslední den) */
function neprUI() { const n = !!P.meta.nepretrzita; $('#fNeprBox').hidden = !n; $('#fCasBox').hidden = n; }
$('#fNepr').addEventListener('change', e => { P.meta.nepretrzita = e.target.checked; neprUI(); renderPreview(); });
[['#fCasOd', 'casOd'], ['#fCasDo', 'casDo']].forEach(([s, k]) => $(s).addEventListener('input', e => { P.meta[k] = e.target.value; renderPreview(); }));
$('#fUkazka').addEventListener('change', e => { P.meta.ukazka = e.target.checked; renderPreview(); });
$('#fTrate').addEventListener('change', e => { P.meta.trateUStanic = e.target.checked; renderPreview(); });
$('#fBarvyLinek').addEventListener('change', e => { P.meta.barvyLinek = e.target.checked; renderPreview(); renderEditor(); });
{ const dlist = $('#kjrStanice'); const frag = document.createDocumentFragment(); for (const o of KJR_STANICE) { const op = document.createElement('option'); op.value = o.n; frag.appendChild(op); } dlist.appendChild(frag); }

function renderCarriers() {
  $('#carriers').innerHTML = P.dopravci.map((d, i) => `<div class="carrier" data-i="${i}">
    <div>${d.logo ? `<img alt="logo" src="${esc(d.logo.src)}">` : '<span class="note">bez loga</span>'}</div>
    <div><label>Zkratka<input type="text" data-f="zkratka" value="${esc(d.zkratka || d.kod)}"></label></div>
    <div><label>Název a kontakt<input type="text" data-f="nazev" value="${esc(d.nazev)}"></label><input type="text" data-f="kontakt" placeholder="web, telefon" value="${esc(d.kontakt || '')}" style="margin-top:4px"></div>
    <div class="btns"><label class="filebtn" style="min-height:30px;padding:6px 9px;font-size:12px">Logo…<input type="file" accept="image/png,image/jpeg,image/svg+xml" data-logo="${i}"></label>${d.logo ? `<button class="small" data-nologo="${i}" title="Netisknout logo tohoto dopravce">Bez loga</button>` : (d.bezLoga && libLogo(d.zkratka || d.kod, d.nazev) ? `<button class="small" data-relogo="${i}" title="Vrátit logo z knihovny">Logo zpět</button>` : '')}<button class="small" data-up="${i}" title="Posunout výš (pořadí log vpravo nahoře)" ${i === 0 ? 'disabled' : ''}>▲</button><button class="small" data-down="${i}" title="Posunout níž" ${i === P.dopravci.length - 1 ? 'disabled' : ''}>▼</button><button class="small danger" data-del="${i}">Odebrat</button></div>
  </div>`).join('');
}
$('#carriers').addEventListener('input', e => {
  const f = e.target.dataset.f; if (!f) return; const i = +e.target.closest('.carrier').dataset.i; const d = P.dopravci[i]; d[f] = e.target.value;
  if ((f === 'zkratka' || f === 'nazev') && !d.bezLoga && (!d.logo || d.logo.lib)) {
    const lg = libLogo(d.zkratka || d.kod, d.nazev) || null;
    if (lg !== d.logo) { d.logo = lg; const box = e.target.closest('.carrier').firstElementChild; box.innerHTML = lg ? `<img alt="logo" src="${esc(lg.src)}">` : '<span class="note">bez loga</span>'; }
  }
  renderPreview(); renderEditor();
});
$('#carriers').addEventListener('change', e => {
  const i = e.target.dataset.logo; if (i == null || !e.target.files[0]) return;
  const r = new FileReader(); r.onload = () => { const img = new Image(); img.onload = () => { const lg = { src: r.result, w: img.naturalWidth || 300, h: img.naturalHeight || 100 }; P.dopravci[+i].logo = lg; P.dopravci[+i].bezLoga = false; rememberLogo(P.dopravci[+i].zkratka, lg); renderCarriers(); renderPreview(); msg(`Logo dopravce ${P.dopravci[+i].zkratka} je uložené v knihovně tohoto prohlížeče a příště se doplní samo.`); }; img.src = r.result; }; r.readAsDataURL(e.target.files[0]);
});
$('#carriers').addEventListener('click', e => {
  if (e.target.dataset.nologo != null) { const d = P.dopravci[+e.target.dataset.nologo]; d.logo = null; d.bezLoga = true; renderCarriers(); renderPreview(); return; }
  if (e.target.dataset.relogo != null) { const d = P.dopravci[+e.target.dataset.relogo]; d.bezLoga = false; d.logo = libLogo(d.zkratka || d.kod, d.nazev); renderCarriers(); renderPreview(); return; }
  const mv = e.target.dataset.up ?? e.target.dataset.down;
  if (mv != null) { const a = +mv, b = a + (e.target.dataset.up != null ? -1 : 1); if (b < 0 || b >= P.dopravci.length) return; [P.dopravci[a], P.dopravci[b]] = [P.dopravci[b], P.dopravci[a]]; renderCarriers(); renderPreview(); return; }
  const i = e.target.dataset.del; if (i == null) return;
  const k = P.dopravci[+i].kod;
  if (P.smery.some(d => d.sloupce.some(c => c.spoje.some(s => s?.dopravce === k)))) { msg('Dopravce má v tabulce spoje. Nejdřív je odeberte nebo přeřaďte jinému dopravci.'); return; }
  P.dopravci.splice(+i, 1); renderCarriers(); renderEditor(); renderPreview();
});
$('#selCar').innerHTML = '<option value="">+ Přidat dopravce ze seznamu KJŘ…</option>' + KJR_DOPRAVCI.map(d => `<option value="${esc(d.zkratka)}">${esc(d.zkratka)} – ${esc(d.nazev)}</option>`).join('') + '<option value="*">Jiný dopravce (vyplním ručně)</option>';
$('#selCar').addEventListener('change', e => {
  const v = e.target.value; e.target.value = ''; if (!v) return;
  if (v === '*') { const kod = 'D' + (P.dopravci.length + 1); P.dopravci.push({ kod, zkratka: kod, nazev: 'Nový dopravce', kontakt: '', logo: null }); }
  else if (P.dopravci.some(d => d.zkratka === v)) { msg(`Dopravce ${v} už v projektu je.`); return; }
  else P.dopravci.push(carrierFromList(v));
  // spoje zadané dřív, než byl v projektu nějaký dopravce, dostanou prvního přidaného dopravce
  const k0 = P.dopravci[0].kod; P.smery.forEach(d => d.sloupce.forEach(c => c.spoje.forEach(s => { if (s && !s.dopravce) s.dopravce = k0; })));
  renderCarriers(); renderEditor(); renderPreview();
});

