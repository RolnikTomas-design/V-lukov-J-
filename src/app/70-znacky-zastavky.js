/* ============ Výběr značek JŘ ============ */
let ZP = null; // {j, bi}
function iconPreview(k) { if (!ICONS.includes(k)) return `<b>${esc(k)}</b>`; const w = iconW(k, 10); return `<svg viewBox="-0.5 -9.5 ${(w + 1).toFixed(2)} 12" height="16" style="width:${((w + 1) * 16 / 12).toFixed(1)}px;flex:none" aria-hidden="true">${glyphSVG(k, 0, 0, 10, k === 'bus' ? RED : 'currentColor')}</svg>`; }
function openZnPicker(j, bi, anchor) {
  ZP = { j, bi };
  const pop = $('#znPop');
  pop.hidden = false;
  renderZnPicker();
  const r = anchor.getBoundingClientRect(), w = Math.min(380, window.innerWidth - 16);
  pop.style.width = w + 'px';
  pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + window.scrollX + 'px';
  pop.style.top = r.bottom + window.scrollY + 4 + 'px';
}
function znTokens() { const s = dir().sloupce[ZP.j]?.spoje[ZP.bi]; return String(s?.znacky || '').split(/\s+/).filter(Boolean); }
function setZnTokens(tok) {
  const d = dir(), c = d.sloupce[ZP.j]; if (!c) return;
  const s = ensureSp(c, ZP.bi); propagSp(ZP.j, ZP.bi, 'znacky', s.znacky, tok.join(' ')); s.znacky = tok.join(' ');
  const inp = document.querySelector(`[data-sp="${ZP.j}:${ZP.bi}:znacky"]`); if (inp) inp.value = s.znacky;
  renderZnPicker(); renderPreview();
}
function renderZnPicker() {
  if (!ZP) return;
  const on = new Set(znTokens());
  const vlastni = { ...(P.meta.znacky || {}) };
  for (const k of on) if (!ZN_POPIS[k] && !(k in vlastni)) vlastni[k] = '';
  const groups = {};
  ZNACKY.forEach(z => (groups[z.g] ||= []).push(z));
  let h = `<div class="znhead"><b>Značky spoje</b><button class="small" data-znclose>Hotovo</button></div>`;
  for (const [g, arr] of Object.entries(groups)) h += `<div class="zng">${g}</div><div class="zngrid">${arr.map(z => `<button class="small" aria-pressed="${on.has(z.k)}" data-zntog="${esc(z.k)}" title="${esc(z.t)}">${iconPreview(z.k)}<span>${esc(z.t)}</span></button>`).join('')}</div>`;
  h += `<div class="zng">Vlastní značky a poznámky</div>`;
  const vk = Object.keys(vlastni);
  h += vk.length ? `<div class="znv">${vk.map(k => `<div><button class="small" aria-pressed="${on.has(k)}" data-zntog="${esc(k)}" title="Zapnout/vypnout u spoje"><b>${esc(k)}</b></button><input type="text" data-znpopis="${esc(k)}" value="${esc(vlastni[k])}" placeholder="popis do vysvětlivek"><button class="small danger" data-zndel="${esc(k)}" title="Odebrat ze seznamu">✕</button></div>`).join('')}</div>` : '';
  h += `<div class="znadd"><input type="text" id="znNewK" placeholder="značka, např. a" maxlength="6"><input type="text" id="znNewT" placeholder="popis, např. nejede 24. 12."><button class="small" data-znadd>Přidat</button></div>`;
  h += `<p class="note">Vybrané značky se vytisknou v hlavičce spoje a s popisem ve vysvětlivkách pod tabulkou.</p>`;
  $('#znPop').innerHTML = h;
}
function closeZnPicker() { ZP = null; $('#znPop').hidden = true; }
$('#ed').addEventListener('click', e => {
  const b = e.target.closest('[data-znpick]');
  const inp = e.target.closest('input[data-sp$=":znacky"]');
  if (b) { const [j, bi] = b.dataset.znpick.split(':').map(Number); openZnPicker(j, bi, b.closest('td')); }
  else if (inp) { const [j, bi] = inp.dataset.sp.split(':').map(Number); if (!ZP || ZP.j !== j || ZP.bi !== bi) openZnPicker(j, bi, inp.closest('td')); }
});
$('#ed').addEventListener('input', e => { if (ZP && e.target.matches('input[data-sp$=":znacky"]')) renderZnPicker(); });
$('#znPop').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || !ZP) return;
  if (t.dataset.znclose != null) { closeZnPicker(); return; }
  if (t.dataset.zntog != null) { const k = t.dataset.zntog, tok = znTokens(); const i = tok.indexOf(k); if (i >= 0) tok.splice(i, 1); else tok.push(k); setZnTokens(tok); return; }
  if (t.dataset.zndel != null) { const k = t.dataset.zndel; if (P.meta.znacky) delete P.meta.znacky[k]; setZnTokens(znTokens().filter(x => x !== k)); return; }
  if (t.dataset.znadd != null) {
    const k = $('#znNewK').value.trim().replace(/\s+/g, ''), tx = $('#znNewT').value.trim();
    if (!k) { msg('Napište značku (např. a, b, ●).'); return; }
    P.meta.znacky ||= {}; P.meta.znacky[k] = tx || P.meta.znacky[k] || '';
    const tok = znTokens(); if (!tok.includes(k)) tok.push(k); setZnTokens(tok);
  }
});
$('#znPop').addEventListener('input', e => { const k = e.target.dataset.znpopis; if (k == null) return; P.meta.znacky ||= {}; P.meta.znacky[k] = e.target.value; renderPreview(); });
document.addEventListener('mousedown', e => { if (ZP && !e.target.closest('#znPop') && !e.target.closest('.zn')) closeZnPicker(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && ZP) closeZnPicker(); });

/* Našeptávač zastávek NAD: nepovinná nabídka z číselníku zastávek CIS JŘ (zastavky-bus.json,
   aktualizuje se týdně přes GitHub Action). Ruční zápis zůstává, nabídka nic nevynucuje. */
let BUSZ = null, BUSZ_P = null, busSugI = -1, busSugT = null;
function loadBusZ() {
  return BUSZ_P ||= fetch('zastavky-bus.json').then(r => { if (!r.ok) throw 0; return r.json(); })
    .then(j => (BUSZ = j.zastavky.map(n => { const h = ' ' + norm(n); return [n, / zel ?(st|zast)\b/.test(h) ? h + ' | nadrazi' : h]; })))
    .catch(() => { BUSZ_P = null; return null; });
}
function busFind(q) {
  const nq = norm(q); if (nq.length < 2 || !BUSZ) return [];
  const tok = nq.split(' ').map(w => ' ' + w), res = [];
  for (const [n, h] of BUSZ) if (tok.every(w => h.includes(w))) res.push([h.startsWith(' ' + nq) ? 0 : 1, n]);
  res.sort((a, b) => a[0] - b[0] || a[1].length - b[1].length || a[1].localeCompare(b[1], 'cs'));
  return res.slice(0, 30).map(r => r[1]);
}
const busSug = document.createElement('div'); busSug.id = 'busSug'; busSug.hidden = true; busSug.setAttribute('role', 'listbox'); document.body.appendChild(busSug);
function busSugHide() { busSug.hidden = true; busSugI = -1; busSugT = null; }
function busSugMark() { [...busSug.querySelectorAll('.o')].forEach((el, i) => { el.classList.toggle('on', i === busSugI); if (i === busSugI) el.scrollIntoView({ block: 'nearest' }); }); }
function busSugShow(t) {
  const list = busFind(t.value);
  if (!list.length) { busSugHide(); return; }
  busSugT = t; busSugI = -1;
  busSug.innerHTML = list.map(n => `<div class="o" role="option">${esc(n)}</div>`).join('') + '<div class="src">Zastávky: CIS JŘ (MD) · lze psát i ručně · Esc zavře</div>';
  const r = t.getBoundingClientRect();
  busSug.style.left = Math.max(4, Math.min(r.left, innerWidth - 344)) + 'px'; busSug.style.minWidth = r.width + 'px';
  const below = innerHeight - r.bottom; busSug.style.maxHeight = Math.max(160, Math.min(320, Math.max(below, r.top) - 12)) + 'px';
  if (below >= 180 || below >= r.top) { busSug.style.top = r.bottom + 2 + 'px'; busSug.style.bottom = ''; } else { busSug.style.top = ''; busSug.style.bottom = innerHeight - r.top + 2 + 'px'; }
  busSug.hidden = false;
}
function busSugPick(i) { const t = busSugT, el = busSug.querySelectorAll('.o')[i]; if (!t || !el) return; t.value = el.textContent; busSugHide(); t.dispatchEvent(new Event('input', { bubbles: true })); }
busSug.addEventListener('mousedown', e => { e.preventDefault(); const el = e.target.closest('.o'); if (el) busSugPick([...busSug.querySelectorAll('.o')].indexOf(el)); });
$('#ed').addEventListener('input', e => {
  const t = e.target; if (!t.matches('input[data-bus]')) return;
  if (e.isTrusted === false) return;
  if (BUSZ) busSugShow(t); else if (norm(t.value).length >= 2) loadBusZ().then(() => { if (document.activeElement === t) busSugShow(t); });
});
$('#ed').addEventListener('keydown', e => {
  if (busSug.hidden || e.target !== busSugT) return;
  const n = busSug.querySelectorAll('.o').length;
  if (e.key === 'ArrowDown') { busSugI = (busSugI + 1) % n; busSugMark(); e.preventDefault(); }
  else if (e.key === 'ArrowUp') { busSugI = (busSugI - 1 + n) % n; busSugMark(); e.preventDefault(); }
  else if (e.key === 'Enter' && busSugI >= 0) { busSugPick(busSugI); e.preventDefault(); }
  else if (e.key === 'Escape') { busSugHide(); e.preventDefault(); }
});
$('#ed').addEventListener('focusout', e => { if (e.target === busSugT) busSugHide(); });
addEventListener('scroll', e => { if (!busSug.hidden && e.target !== busSug) busSugHide(); }, true);
addEventListener('resize', () => { if (!busSug.hidden) busSugHide(); });

