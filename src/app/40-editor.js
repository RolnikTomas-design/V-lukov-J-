/* Záhlaví spoje v pásmu: ve výchozím stavu jen řádek s číslem spoje, ostatní řádky po rozbalení (pamatuje se jako připnutí pásu karet) */
let ED_ZAHL = false; try { ED_ZAHL = localStorage.getItem('vjr-zahlavi') === '1'; } catch (e) { }
/* ============ Editor tabulky ============ */
function dirLabel(d, i) { if (i === 0) return 'Směr TAM'; if (d.zrcadlo || (i === 1 && P.smery.length === 2)) return 'Směr ZPĚT'; return 'Směr ' + (i + 1); }
function renderTabs() {
  $('#dirTabs').innerHTML = P.smery.map((d, i) => `<button class="small" aria-pressed="${i === cur}" data-dir="${i}"><b>${esc(dirLabel(d, i))}</b>${headingText(d) ? ' · ' + esc(headingText(d)) : ''}</button>`).join('') + (dir()?.zrcadlo ? `<span class="note">Zastávky se přebírají ze směru TAM v obráceném pořadí. Změna zastávky zde směry rozpojí.</span>` : '');
}
/* Poznámka pod tabulkou: ve výchozím stavu společná pro všechny směry, lze ji pro směr rozvázat */
function renderNote() {
  const d = dir(); if (!d) return;
  const own = !!d.vlastniPozn;
  $('#fPozn').value = own ? (d.poznamka || '') : (P.meta.poznamka || '');
  $('#fPoznVlastni').checked = own;
  $('#fDirText').value = d.linky || '';
  $('#poznInfo').textContent = P.smery.length < 2 ? 'Text se tiskne pod tabulkou. Přidáte-li další směr, poznámka se k němu zkopíruje.' : own ? 'Vlastní poznámka jen pro tento směr.' : 'Společná poznámka – stejný text se tiskne pod tabulkami všech směrů, které nemají vlastní.';
}
$('#fDirText').addEventListener('input', e => { const d = dir(); if (!d) return; dashArrow(e.target); d.linky = e.target.value; const f = $('[data-dirlinky]'); if (f) f.value = d.linky; renderPreview(); });
$('#fPozn').addEventListener('input', e => { const d = dir(); if (d.vlastniPozn) d.poznamka = e.target.value; else P.meta.poznamka = e.target.value; renderPreview(); });
$('#fPoznVlastni').addEventListener('change', e => { const d = dir(); if (e.target.checked) { d.vlastniPozn = true; d.poznamka = P.meta.poznamka || ''; } else { d.vlastniPozn = false; } renderNote(); renderPreview(); });
$('#dirTabs').addEventListener('click', e => { const i = e.target.dataset.dir; if (i == null) return; cur = +i; renderTabs(); renderEditor(); });

function renderEditor() {
  const d = dir(); if (!d) { $('#ed').innerHTML = ''; return; }
  assignLineColors(d);
  const n = d.sloupce.length;
  const carOpts = sel => P.dopravci.map(c => `<option value="${esc(c.kod)}" ${c.kod === sel ? 'selected' : ''}>${esc(c.zkratka || c.kod)}</option>`).join('');
  renderNote();
  $('#fNahradni').checked = !P.meta.bezNahradnich;
  syncMirrors();
  let h = `<tr><th colspan="3" class="stk stkend"><div class="nm"><span class="dirlab">Směr</span><input type="text" data-dirtrat value="${esc(d.trat || '')}" placeholder="trať" title="Číslo tratě v nadpisu tabulky (nepovinné)" style="width:70px;border-right:1px dashed var(--line)"><input type="text" data-dirname value="${esc(d.nazev)}" placeholder="${esc(headingText(d) || 'odkud - kam')}" title="Směr = nadpis tabulky „odkud - kam“. Prázdné = první a poslední stanice."><input type="text" data-dirlinky value="${esc(d.linky || '')}" placeholder="linky (nepovinné)" title="Linky za směrem, tisknou se netučně v závorce, např. S5 Praha – Kladno, R45" style="width:150px;border-left:1px dashed var(--line)"></div></th>${d.sloupce.map((c, j) => `<th><div class="ops"><button class="small" data-mv="${j}:-1" title="Posunout vlevo">◀</button><button class="small" data-mv="${j}:1" title="Posunout vpravo">▶</button><button class="small" data-dup="${j}:0" title="Kopírovat spoj vlevo (vznikne kopie, kterou přepíšete)">⧉◀</button><button class="small" data-dup="${j}:1" title="Kopírovat spoj vpravo (vznikne kopie, kterou přepíšete)">▶⧉</button><button class="small" data-shift="${j}" title="Časy: kopie s posunem (např. +60 min), posun spoje, dopočet časů podle sousedního spoje">±</button><button class="small danger" data-delcol="${j}" title="Smazat sloupec">✕</button></div></th>`).join('')}</tr>`;
  h += `<tr class="chain"><th colspan="3" class="stk stkend">Ze stanice (výchozí stanice spoje)</th>${d.sloupce.map((c, j) => `<td><input type="text" data-chain="${j}:ze" value="${esc(c.ze)}"></td>`).join('')}</tr>`;
  d.pasma.forEach((b, bi) => {
    h += `<tr class="band ${b.typ}"><th colspan="${3 + n}" class="bandth"><div class="bandin">Pásmo ${bi + 1}: <select data-btyp="${bi}" style="width:auto;display:inline-block;padding:2px 4px"><option value="vlak" ${b.typ === 'vlak' && !b.smis ? 'selected' : ''}>vlak</option><option value="bus" ${b.typ === 'bus' ? 'selected' : ''}>náhradní autobusová doprava</option><option value="smis" ${b.typ === 'vlak' && b.smis ? 'selected' : ''} title="Vlak i NAD v jednom řádku">vlak + NAD (smíšené)</option></select> ${b.typ === 'bus' ? `<button class="small" data-aswimp="${bi}" title="Načíst spoje NAD z exportu ASW JŘ (.xlsx: tam, zpět i celkový, lze vybrat víc souborů). Spoje se spárují s vlaky v tabulce podle čísla vlaku a vloží se do pásma NAD; před vložením se ukáže kontrolní okno.">Import z ASW JŘ…</button> ` : ''} <label style="display:inline;color:inherit">trať č. <input type="text" data-btrat="${bi}" value="${esc(b.trat || '')}" style="width:70px;display:inline-block;padding:2px 4px"></label> <button class="small" data-zahl title="Záhlaví spoje: ve výchozím stavu je vidět jen číslo spoje, ostatní řádky (dopravce, druh, linka, značky, barvy…) se zobrazí po rozbalení. Volba se pamatuje." aria-expanded="${ED_ZAHL}">${ED_ZAHL ? '▾ skrýt záhlaví spoje' : '▸ celé záhlaví spoje'}</button> ${b.typ === 'vlak' ? `<button class="small" data-kmfill="${bi}" title="Doplnit km polohu stanic z traťových tabulek knižního JŘ (podle čísla tratě pásma). Přepíše km u nalezených stanic, ostatní nechá.">km</button>` : ''} <button class="small" data-addst="${bi}">+ zastávka</button> <button class="small danger" data-delband="${bi}">smazat pásmo</button></div>${n ? '<div class="hbar" title="Posuvník spojů (posouvá celou tabulkou)"><div></div></div>' : ''}</th></tr>`;
    const attr = (label, f, cell) => `<tr class="attr${f === 'cislo' ? '' : ' x'}"><th colspan="3" class="stk stkend">${label}</th>${d.sloupce.map((c, j) => { const s = c.spoje[bi]; return `<td>${cell(s, j)}</td>`; }).join('')}</tr>`;
    h += attr('Dopravce', 'dopravce', (s, j) => `<select data-sp="${j}:${bi}:dopravce"><option value="">—</option>${carOpts(s?.dopravce)}</select>`);
    h += attr('Vlak / bus', 'typ', (s, j) => `<select data-sp="${j}:${bi}:typ"><option value="">—</option><option ${s?.typ === 'vlak' ? 'selected' : ''} value="vlak">vlak</option><option ${s?.typ === 'bus' ? 'selected' : ''} value="bus">bus</option></select>`);
    const druhLabel = b.typ === 'bus' ? 'Označení spoje (volí dopravce)' : 'Druh (Os, Sp, R, …)';
    for (const [label, f] of [[druhLabel, 'druh'], ['Číslo spoje', 'cislo']]) h += attr(label, f, (s, j) => `<input type="text" data-sp="${j}:${bi}:${f}" value="${esc(s?.[f] || '')}">`);
    h += attr('Linka (např. R10, V41)', 'linka', (s, j) => `<input type="text" data-sp="${j}:${bi}:linka" value="${esc(s?.linka || '')}" title="Linka spoje podle platného JŘ, tiskne se v hlavičce nad značkami">`);
    h += attr('Značky (klikněte)', 'znacky', (s, j) => `<div class="zn"><input type="text" data-sp="${j}:${bi}:znacky" value="${esc(s?.znacky || '')}" title="Klikněte pro výběr značek; lze psát i ručně, oddělené mezerou"><button class="small" data-znpick="${j}:${bi}" title="Vybrat značky" aria-label="Vybrat značky">▾</button></div>`);
    h += attr('Vypsat na tabuli', 'tabule', (s, j) => `<select data-sp="${j}:${bi}:tabule" title="Spoj se vypisuje na informační (odjezdové) tabuli; v hlavičce spoje se vytiskne šedé kolečko"><option value="" ${isTabule(s) ? '' : 'selected'}>NE</option><option value="ano" ${isTabule(s) ? 'selected' : ''}>ANO</option></select>`);
    h += attr('Časy v pásmu', 'casy', (s, j) => s && Object.keys(s.casy || {}).length ? `<button class="small danger" data-clrt="${j}:${bi}" title="Smazat všechny časy tohoto spoje v pásmu ${bi + 1} (číslo, druh a značky zůstanou)">smazat časy</button>` : '');
    h += attr('Barva čísla a časů', 'barva', (s, j) => s ? `<button class="small barbtn" data-barpick="${j}:${bi}" title="Vybrat barvu z palety (u NAD i pro všechny spoje stejného označení)" aria-label="Barva spoje" style="background:${spColor(s)}"></button>` : '');
    h += attr('Barva čáry linky (NAD)', 'cara', (s, j) => s && s.typ === 'bus' ? `<input type="color" data-sp="${j}:${bi}:cara" value="${lineColor(s)}">` : '');
    b.zastavky.forEach((z, zi) => {
      h += `<tr class="${b.typ === 'bus' ? 'busstop' : ''}"><td class="km stk"><input type="text" data-st="${bi}:${zi}:km" value="${esc(z.km)}" aria-label="km"></td><td class="nm stk"><div class="nm"><input type="text" class="nmv" ${b.typ === 'bus' ? 'data-bus autocomplete="off"' : 'list="kjrStanice"'} data-st="${bi}:${zi}:nazev" value="${esc(z.nazev)}" placeholder="${b.typ === 'bus' ? 'zastávka NAD' : 'název stanice'}" aria-label="zastávka"><input type="text" class="tr" data-st="${bi}:${zi}:trate" value="${esc(z.trate || '')}" placeholder="tratě" aria-label="přestupní tratě">${b.typ === 'bus' ? `<input type="text" class="za" list="kjrStanice" data-st="${bi}:${zi}:za" value="${esc(z.za || '')}" placeholder="za stanici" title="Kterou stanici vlaku tato zastávka NAD nahrazuje (pro seznam náhradních zastávek pod tabulkou)" aria-label="za stanici"><input type="text" class="za um" data-st="${bi}:${zi}:umisteni" value="${esc(z.umisteni || '')}" placeholder="umístění" title="Umístění zastávky NAD (např. u žel. přejezdu, zastávka MHD „Na Staré“). Tiskne se v seznamu náhradních zastávek pod tabulkou; stejně pojmenovaná zastávka v ostatních tabulkách ho dostane také." aria-label="umístění zastávky">` : ''}</div></td><td class="op3 stk stkend"><div class="ops"><label title="tučně (hlavní stanice)"><input type="checkbox" data-st="${bi}:${zi}:tucne" ${z.tucne ? 'checked' : ''}>B</label><label title="zastávka NAD (červeně)"><input type="checkbox" data-st="${bi}:${zi}:nad" ${z.nad ? 'checked' : ''}>N</label><button class="small" data-mvst="${bi}:${zi}:-1" title="Posunout zastávku nahoru" aria-label="Posunout zastávku nahoru" ${zi === 0 ? 'disabled' : ''}>▲</button><button class="small" data-mvst="${bi}:${zi}:1" title="Posunout zastávku dolů" aria-label="Posunout zastávku dolů" ${zi === b.zastavky.length - 1 ? 'disabled' : ''}>▼</button><button class="small" data-insst="${bi}:${zi}" title="Vložit novou zastávku pod tuto" aria-label="Vložit zastávku pod">+</button><button class="small danger" data-delst="${bi}:${zi}" title="Smazat zastávku">✕</button></div></td>${d.sloupce.map((c, j) => `<td class="t"><input type="text" data-t="${j}:${bi}:${zi}" value="${esc(c.spoje[bi]?.casy[z.id] || '')}"></td>`).join('')}</tr>`;
    });
  });
  h += `<tr class="chain"><th colspan="3" class="stk stkend">Do stanice (cílová stanice spoje)</th>${d.sloupce.map((c, j) => `<td><input type="text" data-chain="${j}:do" value="${esc(c.do)}"></td>`).join('')}</tr>`;
  $('#ed').innerHTML = h; $('#ed').classList.toggle('zahl', ED_ZAHL);
  edLayout();
}
// Ukotvení stanic: odsazení 2. a 3. sloupce podle skutečné šířky; horní posuvník kopíruje spodní
function edLayout() {
  const ed = $('#ed'), sc = $('#edScroll'), top = $('#edTop');
  ed.classList.toggle('compact', sc.clientWidth < 900);
  // šířka názvů a tratí podle nejdelšího textu (aby se dlouhé názvy zastávek nezkracovaly), s horní mezí
  const cx = edLayout.c || (edLayout.c = document.createElement('canvas').getContext('2d')), one = ed.querySelector('td .nm input.nmv');
  if (one) {
    const cs = getComputedStyle(one); cx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const mx = sel => Math.max(0, ...[...ed.querySelectorAll(sel)].map(i => cx.measureText(i.value || '').width)) + 30;
    const cmp = ed.classList.contains('compact');
    // ukotvené sloupce (km, název, tratě, za stanici, umístění, ovládání) smí zabrat nejvýš ~75 % šířky tabulky, zbytek je pro časy
    const za = ed.querySelector('td .nm input.za') ? 2 * (cmp ? 80 : 120) : 0, opw = ed.querySelector('td.op3')?.offsetWidth || 120;
    const budget = Math.max(cmp ? 239 : 360, sc.clientWidth * 0.75 - 40 - opw - za);
    const nmw = Math.min(Math.max(cmp ? 175 : 250, mx('td .nm input.nmv')), 380, Math.max(cmp ? 175 : 250, budget - (cmp ? 64 : 110)));
    const trw = Math.min(Math.max(cmp ? 64 : 110, mx('td .nm input.tr')), 200, Math.max(cmp ? 64 : 110, budget - nmw));
    const dn = ed.querySelector('input[data-dirname]'); if (dn) dn.style.width = cmp ? '' : Math.round(Math.min(Math.max(200, cx.measureText(dn.value || dn.placeholder).width + 30), 460)) + 'px';
    ed.style.setProperty('--nmw', Math.round(nmw) + 'px'); ed.style.setProperty('--trw', Math.round(trw) + 'px');
  }
  const km = ed.querySelector('td.km'), nm = ed.querySelector('td.nm'), op = ed.querySelector('td.op3');
  if (km && nm) { const l1 = km.offsetWidth, l2 = l1 + nm.offsetWidth; ed.style.setProperty('--l1', l1 + 'px'); ed.style.setProperty('--l2', l2 + 'px'); sc.style.setProperty('--l3', (l2 + (op ? op.offsetWidth : 0)) + 'px'); }
  else { const th = ed.querySelector('th.stk'); sc.style.setProperty('--l3', (th ? th.offsetWidth : 0) + 'px'); }
  top.firstElementChild.style.width = sc.scrollWidth + 'px';
  const over = sc.scrollWidth > sc.clientWidth + 1;
  for (const hb of [...ed.querySelectorAll('.hbar'), $('#edFloat')]) { hb.hidden = !over; hb.style.width = sc.clientWidth + 'px'; hb.firstElementChild.style.width = sc.scrollWidth + 'px'; if (over) hb.scrollLeft = sc.scrollLeft; }
  top.hidden = sc.scrollWidth <= sc.clientWidth + 1;
  if (!top.hidden) top.scrollLeft = sc.scrollLeft;
}
{
  let lock = false;
  const sc = $('#edScroll'), top = $('#edTop');
  const sync = (a, b) => () => { if (lock) { lock = false; return; } if (b.scrollLeft !== a.scrollLeft) { lock = true; b.scrollLeft = a.scrollLeft; } };
  sc.addEventListener('scroll', sync(sc, top)); top.addEventListener('scroll', sync(top, sc));
  // posuvníky v záhlaví pásem a plovoucí posuvník u spodního okraje okna: kopírují hlavní posuvník
  const bars = () => [...$('#ed').querySelectorAll('.hbar'), $('#edFloat')];
  sc.addEventListener('scroll', () => { for (const hb of bars()) if (Math.abs(hb.scrollLeft - sc.scrollLeft) > 1) hb.scrollLeft = sc.scrollLeft; });
  document.addEventListener('scroll', e => { const hb = e.target; if (hb.classList?.contains('hbar') && Math.abs(hb.scrollLeft - sc.scrollLeft) > 1) sc.scrollLeft = hb.scrollLeft; }, true);
  // plovoucí posuvník jen když spodní posuvník tabulky není vidět
  if (window.IntersectionObserver) new IntersectionObserver(es => { $('#edFloat').classList.toggle('off', es[0].isIntersecting); }).observe($('#edEnd'));
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => edLayout()); ro.observe(sc); ro.observe($('#ed')); } else addEventListener('resize', edLayout);
}
function detach(d) { if (!d.zrcadlo) return; delete d.zrcadlo; d.pasma.forEach(b => { delete b.src; b.zastavky.forEach(z => delete z.src); }); renderTabs(); msg('Směr ZPĚT je teď samostatný: zastávky se už nepřebírají ze směru TAM.'); }
const PROPAG = ['druh', 'cislo', 'linka', 'znacky', 'dopravce', 'tabule'];
function propagSp(j, bi, f, old, val) {
  const c = dir().sloupce[j], s = c?.spoje[bi]; if (!s || s.typ !== 'vlak' || !PROPAG.includes(f)) return;
  c.spoje.forEach((o, k) => { if (k === bi || !o || o.typ !== 'vlak' || (o[f] || '') !== (old || '')) return; o[f] = val; const el = document.querySelector(`[data-sp="${j}:${k}:${f}"]`); if (el) el.value = val; });
}
$('#fNahradni').addEventListener('change', e => { if (e.target.checked) delete P.meta.bezNahradnich; else P.meta.bezNahradnich = true; renderPreview(); });
function ensureSp(c, bi) { const d = dir(); return c.spoje[bi] ||= { typ: d.pasma[bi].typ, druh: '', cislo: '', dopravce: P.dopravci[0]?.kod || '', znacky: d.pasma[bi].typ === 'bus' ? 'bus' : '', barva: '', casy: {} }; }
function cleanSp(c, bi) { const s = c.spoje[bi]; if (s && !s.cislo && !s.druh && !Object.values(s.casy).some(v => v)) c.spoje[bi] = null; }
$('#ed').addEventListener('input', e => {
  const t = e.target, d = dir();
  if (t.dataset.dirname != null) { d.nazev = t.value; renderTabs(); }
  else if (t.dataset.dirtrat != null) { d.trat = t.value; }
  else if (t.dataset.dirlinky != null) { dashArrow(t); d.linky = t.value; $('#fDirText').value = t.value; }
  else if (t.dataset.btrat) { d.pasma[+t.dataset.btrat].trat = t.value; return; }
  else if (t.dataset.chain) { const [j, f] = t.dataset.chain.split(':'); d.sloupce[+j][f] = t.value; }
  else if (t.dataset.sp) {
    const [j, bi, f] = t.dataset.sp.split(':'); const c = d.sloupce[+j]; const s = ensureSp(c, +bi); const old = s[f] || '';
    // vlastnosti vlaku (číslo, druh, linka, značky, dopravce, tabule) se přenesou i do ostatních pásem vlaku ve stejném sloupci, které měly stejnou hodnotu
    propagSp(+j, +bi, f, old, t.value);
    s[f] = t.value; if (f === 'typ' && !t.value) c.spoje[+bi] = null;
  }
  else if (t.dataset.st) { detach(d); const [bi, zi, f] = t.dataset.st.split(':'); if (f === 'trate') dashArrow(t); const z = d.pasma[+bi].zastavky[+zi]; z[f] = (f === 'tucne' || f === 'nad') ? t.checked : t.value;
    if (f === 'nazev') { const at = autoTrate(t.value, d.pasma[+bi].trat); if (at != null && !z.trate) { z.trate = at; const ti = t.parentElement.querySelector('.tr'); if (ti) ti.value = at; } }
    if (f === 'umisteni' && String(z.nazev || '').trim()) P.smery.forEach(dd => dd.pasma.forEach(bb => { if (bb.typ === 'bus') bb.zastavky.forEach(zz => { if (zz !== z && norm(zz.nazev || '') === norm(z.nazev)) zz.umisteni = t.value; }); })); }
  else if (t.dataset.t) { const [j, bi, zi] = t.dataset.t.split(':').map(Number); const c = d.sloupce[j]; const z = d.pasma[bi].zastavky[zi]; const s = ensureSp(c, bi); if (t.value.trim()) s.casy[z.id] = t.value.trim(); else delete s.casy[z.id]; cleanSp(c, bi); }
  else return;
  renderPreview();
});
$('#ed').addEventListener('change', e => {
  const t = e.target, d = dir();
  if (t.dataset.btyp) { detach(d); const b = d.pasma[+t.dataset.btyp]; b.typ = t.value === 'smis' ? 'vlak' : t.value; if (t.value === 'smis') b.smis = true; else delete b.smis; renderEditor(); renderPreview(); }
  else if (t.type === 'checkbox' || t.tagName === 'SELECT' || t.type === 'color') renderPreview();
});
$('#ed').addEventListener('click', e => {
  if (e.target.closest('[data-zahl]')) { ED_ZAHL = !ED_ZAHL; try { localStorage.setItem('vjr-zahlavi', ED_ZAHL ? '1' : '0'); } catch (x) { } renderEditor(); return; }
  const t = e.target.closest('button'); if (!t) return; const d = dir();
  if (t.dataset.delcol) { d.sloupce.splice(+t.dataset.delcol, 1); }
  else if (t.dataset.dup) { const [j, k] = t.dataset.dup.split(':').map(Number); const c = JSON.parse(JSON.stringify(d.sloupce[j])); c.id = uid('c'); d.sloupce.splice(j + k, 0, c); msg('Spoj zkopírován ' + (k ? 'vpravo' : 'vlevo') + '. Přepište číslo a časy kopie.'); }
  else if (t.dataset.mv) { const [j, k] = t.dataset.mv.split(':').map(Number); const to = j + k; if (to < 0 || to >= d.sloupce.length) return; const [c] = d.sloupce.splice(j, 1); d.sloupce.splice(to, 0, c); }
  else if (t.dataset.mvst) { detach(d); const [bi, zi, k] = t.dataset.mvst.split(':').map(Number); const zs = d.pasma[bi].zastavky, to = zi + k; if (to < 0 || to >= zs.length) return; const [z] = zs.splice(zi, 1); zs.splice(to, 0, z); }
  else if (t.dataset.insst) { detach(d); const [bi, zi] = t.dataset.insst.split(':').map(Number); d.pasma[bi].zastavky.splice(zi + 1, 0, { id: uid('z'), km: '', nazev: '', tucne: false, nad: d.pasma[bi].typ === 'bus' }); }
  else if (t.dataset.clrt) {
    if (!t.dataset.armed) { t.dataset.armed = 1; t.textContent = 'Opravdu smazat?'; setTimeout(() => { if (t.isConnected) { delete t.dataset.armed; t.textContent = 'smazat časy'; } }, 4000); return; }
    const [j, bi] = t.dataset.clrt.split(':').map(Number); const s = d.sloupce[j].spoje[bi]; if (s) { s.casy = {}; cleanSp(d.sloupce[j], bi); } msg(`Časy spoje v pásmu ${bi + 1} jsou smazané.`);
  }
  else if (t.dataset.aswimp) { $('#aswIn').click(); return; }
  else if (t.dataset.kmfill) {
    const bi = +t.dataset.kmfill;
    loadKm().then(K => {
      if (!K) { msg('Traťové tabulky s km se nepodařilo načíst.'); return; }
      detach(d); const r = kmFillBand(d, d.pasma[bi]);
      if (!r.t) { msg(`Pásmo ${bi + 1}: stanice jsem v traťových tabulkách KJŘ nenašel, km nevyplněny.`); return; }
      msg(`Pásmo ${bi + 1}: km poloha podle tratě ${r.t} doplněna u ${r.n} stanic.` + (r.chybi.length ? ` Bez km (v tabulce tratě nejsou): ${r.chybi.join(', ')}.` : ''));
      renderEditor(); renderPreview(); persist();
    });
    return;
  }
  else if (t.dataset.addst) { detach(d); d.pasma[+t.dataset.addst].zastavky.push({ id: uid('z'), km: '', nazev: '', tucne: false, nad: d.pasma[+t.dataset.addst].typ === 'bus' }); }
  else if (t.dataset.delst) { detach(d); const [bi, zi] = t.dataset.delst.split(':').map(Number); const [z] = d.pasma[bi].zastavky.splice(zi, 1); d.sloupce.forEach(c => { if (c.spoje[bi]) delete c.spoje[bi].casy[z.id]; }); }
  else if (t.dataset.delband) { detach(d); const bi = +t.dataset.delband; if (d.pasma.length <= 1) { msg('Směr musí mít alespoň jedno pásmo.'); return; } d.pasma.splice(bi, 1); d.sloupce.forEach(c => c.spoje.splice(bi, 1)); }
  else return;
  renderEditor(); renderPreview();
});
$('#btnAddCol').onclick = () => { const d = dir(); d.sloupce.push({ id: uid('c'), ze: '', do: '', spoje: d.pasma.map(() => null) }); renderEditor(); renderPreview(); };
$('#btnAddBand').onclick = () => { const d = dir(); detach(d); d.pasma.push({ id: uid('p'), typ: 'vlak', zastavky: [{ id: uid('z'), km: '', nazev: '', tucne: false }] }); d.sloupce.forEach(c => c.spoje.push(null)); renderEditor(); renderPreview(); };
$('#btnSort').onclick = () => { sortCols(dir()); renderEditor(); renderPreview(); msg('Spoje seřazeny podle prvního času.'); };
$('#btnAddDir').onclick = () => { P.smery.push({ id: uid('s'), nazev: '', trat: dir()?.trat || '', poznamka: '', vlastniPozn: false, pasma: [{ id: uid('p'), typ: 'vlak', zastavky: [{ id: uid('z'), km: '', nazev: '', tucne: false }] }], sloupce: [] }); cur = P.smery.length - 1; renderTabs(); renderEditor(); renderPreview(); };
$('#btnAddBack').onclick = () => { const src = dir(); const src0 = src.zrcadlo ? P.smery.find(x => x.id === src.zrcadlo) || src : src; const m = mirrorOf(src0); P.smery.splice(P.smery.indexOf(src) + 1, 0, m); syncMirrors(); cur = P.smery.indexOf(m); renderTabs(); renderEditor(); renderPreview(); msg('Přidán směr ZPĚT. Zastávky se převzaly v obráceném pořadí, doplňte spoje.'); };
$('#btnDelDir').onclick = () => { if (P.smery.length <= 1) { msg('Projekt musí mít alespoň jeden směr.'); return; } if (!$('#btnDelDir').dataset.armed) { $('#btnDelDir').dataset.armed = 1; $('#btnDelDir').textContent = 'Opravdu smazat?'; setTimeout(() => { delete $('#btnDelDir').dataset.armed; $('#btnDelDir').textContent = 'Smazat směr'; }, 4000); return; } P.smery.splice(cur, 1); cur = 0; delete $('#btnDelDir').dataset.armed; $('#btnDelDir').textContent = 'Smazat směr'; renderTabs(); renderEditor(); renderPreview(); };

/* ============ Nový projekt, ukázka, obnovení ============ */
function armed(btn, label, fn) {
  if (!btn.dataset.armed) { btn.dataset.armed = 1; const o = btn.textContent; btn.textContent = 'Opravdu? Neuložené změny se ztratí'; setTimeout(() => { delete btn.dataset.armed; btn.textContent = o; }, 4000); return; }
  delete btn.dataset.armed; btn.textContent = label; fn();
}
$('#btnNew').onclick = e => armed(e.currentTarget, 'Vynulovat formulář', () => { P = emptyProject2(); cur = 0; jrReset(); renderAll(); msg('Formulář je vynulovaný, můžete začít nový projekt.'); });
$('#btnDemo').onclick = e => armed(e.currentTarget, 'Ukázka', () => { P = demoProject2(); cur = 0; renderAll(); msg('Načtena ukázková data Hradec Králové – Jaroměř.'); });
if (SAVED) $('#btnRestore').hidden = false;
$('#btnRestore').onclick = () => { if (!SAVED) return; P = SAVED; SAVED = null; cur = 0; $('#btnRestore').hidden = true; renderAll(); msg('Obnoven naposledy rozpracovaný projekt.'); };

/* ============ Ukázka sloučení: druhý (fiktivní) dopravce ============ */
$('#btnDemoMerge').onclick = () => {
  if (!P.meta.ukazka) { msg('Ukázka sloučení funguje nad ukázkovými daty. Nejdřív klikněte na „Ukázka“.'); return; }
  if (!P.dopravci.find(d => d.kod === 'UKZ')) P.dopravci.push({ kod: 'UKZ', zkratka: 'UKÁZKA', nazev: 'Ukázkový dopravce (fiktivní)', kontakt: 'tel. 555 000 000', logo: null });
  const rows = [
    ['pasmo', 'km', 'zastavka', 'spoj 1', 'spoj 2'],
    ['', '', '#smer', dir().nazev],
    ['bus', '', '#dopravce', 'UKZ', 'UKZ'], ['bus', '', '#typ', 'bus', 'bus'], ['bus', '', '#druh', 'P', 'P'], ['bus', '', '#cislo', '700101', '700103'], ['bus', '', '#znacky', 'bus vozik', 'bus vozik'], ['bus', '', '#barva', '#7a2d8f', '#7a2d8f'],
    ['bus', '', '*Hradec Králové hl. n. zastávka MHD „F“', '7:45', '9:45'], ['bus', '32', 'Smiřice ŽST', '8:02', '10:02'], ['bus', '39', '*Jaroměř ŽST', '8:15', '10:15'],
  ];
  // pásmo 1 (vlak) prázdné, aby autobusy padly do pásma NAD
  const d = rowsToDirection([['vlak', '', 'Hradec Králové hl. n.'], ...rows.slice(1)], 'UKZ');
  d.pasma[0].zastavky = []; // jen zarovnání pásem
  const r = mergeDirection(d);
  renderCarriers(); renderTabs(); renderEditor(); renderPreview();
  msg(`Přidány ${r.spoju} spoje fiktivního dopravce, zařazené podle času mezi spoje ČD. V záhlaví přibylo jeho označení.`);
};


/* ============ Barva spoje z palety (od 1.8.0) ============
   NAD: barva se ve výchozím stavu nastaví všem spojům se stejným označením (R, Z, …) ve všech tabulkách projektu a pamatuje se
   v P.meta.barvyDruhu, takže ji dostane i zpětný směr a nově přidané spoje. Volbou „jen tento spoj“ se nastaví jen jednomu spoji. */
const PALETA = [['#e52121', 'červená'], ['#2a3e91', 'modrá'], ['#f18522', 'oranžová'], ['#7d4f9e', 'fialová'], ['#e8318a', 'růžová'], ['#25a951', 'zelená'], ['#010203', 'černá']];
let BP = null;
function openBarPicker(j, bi, anchor) {
  const s = dir().sloupce[j]?.spoje[bi]; if (!s) return;
  BP = { j, bi };
  const bus = s.typ === 'bus', dr = String(s.druh || '').trim(), cur = spColor(s);
  const pop = $('#barPop');
  pop.innerHTML = `<div class="znhead"><b>Barva spoje${s.cislo ? ' ' + esc(s.cislo) : ''}</b><button class="small" data-barclose>Zavřít</button></div>
    <div class="barsw">${PALETA.map(([c, n]) => `<button class="small" data-barset="${c}" title="${n}" aria-label="${n}" aria-pressed="${c === cur}" style="background:${c}"></button>`).join('')}</div>
    ${bus ? `<p class="note" style="margin:8px 0 0"><label style="display:block"><input type="radio" name="barRozsah" value="druh" checked> všem spojům NAD ${dr ? `s označením „${esc(dr)}“` : 'bez označení'} ve všech tabulkách (i ZPĚT a nově přidaným)</label><label style="display:block"><input type="radio" name="barRozsah" value="spoj"> jen tomuto spoji</label></p>` : ''}
    <p class="note" style="margin:8px 0 0">Vlastní barva: <input type="color" data-barown value="${cur}" style="width:48px;height:26px;padding:0 2px;vertical-align:middle"> <button class="small" data-barreset>Výchozí barva</button></p>`;
  pop.hidden = false;
  const r = anchor.getBoundingClientRect(), w = Math.min(340, window.innerWidth - 16);
  pop.style.width = w + 'px';
  pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + window.scrollX + 'px';
  pop.style.top = r.bottom + window.scrollY + 4 + 'px';
}
function setBarva(c) {
  if (!BP) return;
  const s = dir().sloupce[BP.j]?.spoje[BP.bi]; if (!s) return;
  const rozsah = document.querySelector('#barPop input[name=barRozsah]:checked')?.value || 'spoj';
  if (s.typ === 'bus' && rozsah === 'druh') {
    const dr = String(s.druh || '').trim();
    P.meta.barvyDruhu ||= {};
    if (c) P.meta.barvyDruhu[dr] = c; else delete P.meta.barvyDruhu[dr];
    P.smery.forEach(d => d.sloupce.forEach(col => col.spoje.forEach(x => { if (x && x.typ === 'bus' && String(x.druh || '').trim() === dr) x.barva = ''; })));
  } else s.barva = c || '';
  BP = null; $('#barPop').hidden = true; renderEditor(); renderPreview(); persist();
}
$('#ed').addEventListener('click', e => { const b = e.target.closest('[data-barpick]'); if (!b) return; const [j, bi] = b.dataset.barpick.split(':').map(Number); openBarPicker(j, bi, b); });
$('#barPop').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.barclose != null) { BP = null; $('#barPop').hidden = true; }
  else if (t.dataset.barset) setBarva(t.dataset.barset);
  else if (t.dataset.barreset != null) setBarva('');
});
$('#barPop').addEventListener('change', e => { if (e.target.dataset.barown != null) setBarva(e.target.value); });
document.addEventListener('mousedown', e => { if (BP && !e.target.closest('#barPop') && !e.target.closest('[data-barpick]')) { BP = null; $('#barPop').hidden = true; } });

/* ============ Časy spoje: kopie s posunem, posun, dopočet podle sousedního spoje (od 1.9.0) ============ */
let SP = null;
/* Posun času o m minut; zachová „x“ (na znamení), „|“ a prázdné nechá */
function shiftTime(v, m) {
  const s = String(v ?? ''); const t = parseTime(s); if (t == null) return s;
  const x = ((t + m) % 1440 + 1440) % 1440, pre = /^\s*[x×]/i.test(s) ? 'x' : '';
  return `${pre}${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
}
const shiftCol = (c, m) => { c.spoje.forEach(sp => { if (sp) for (const k in sp.casy) sp.casy[k] = shiftTime(sp.casy[k], m); }); return c; };
function openShift(j, anchor) {
  SP = { j };
  const pop = $('#shiftPop'), d = dir();
  pop.innerHTML = `<div class="znhead"><b>Časy spoje ${esc(d.sloupce[j]?.spoje.find(Boolean)?.cislo || j + 1)}</b><button class="small" data-spclose>Zavřít</button></div>
    <p class="note" style="margin:4px 0">Posun o <input type="number" id="spMin" value="60" step="1" style="width:70px;display:inline-block;padding:2px 4px"> min (záporné číslo = dříve)</p>
    <p style="margin:4px 0"><button class="small" data-spcopy>Kopie s posunem vpravo</button> počet kopií <input type="number" id="spPocet" value="1" min="1" max="30" style="width:56px;display:inline-block;padding:2px 4px"></p>
    <p class="note" style="margin:4px 0">Číslo spoje u každé kopie zvýšit o <input type="number" id="spKrok" value="2" step="1" style="width:56px;display:inline-block;padding:2px 4px"> (např. 305504 → 305506 → 305508; 0 = ponechat)</p>
    <p style="margin:4px 0"><button class="small" data-spmove>Posunout časy tohoto spoje</button></p>
    <hr style="border:0;border-top:1px solid var(--line);margin:8px 0">
    <p class="note" style="margin:4px 0">Dopočet: u spoje stačí vyplnit jeden čas (např. odjezd z první zastávky), prázdné časy se doplní podle jízdních dob sousedního spoje.</p>
    <p style="margin:4px 0"><button class="small" data-spcalc="-1" ${j > 0 ? '' : 'disabled'}>podle spoje vlevo</button> <button class="small" data-spcalc="1" ${j < d.sloupce.length - 1 ? '' : 'disabled'}>podle spoje vpravo</button></p>`;
  pop.hidden = false;
  const r = anchor.getBoundingClientRect(), w = Math.min(360, window.innerWidth - 16);
  pop.style.width = w + 'px';
  pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + window.scrollX + 'px';
  pop.style.top = r.bottom + window.scrollY + 4 + 'px';
}
/* Další číslo spoje v řadě: každé číslo o aspoň 2 číslicích zvýší o krok, zachová počet číslic (305504 +2 → 305506) */
function nextCislo(c, krok) {
  return String(c).replace(/\d{2,}/g, n => { const v = +n + krok; return v < 0 ? n : String(v).padStart(n.length, '0'); });
}
/* Dopočet časů spoje t podle spoje ref: rozdíl na první zastávce, kde mají čas oba; doplní jen prázdné časy */
function calcFrom(d, t, ref) {
  let delta = null;
  d.pasma.forEach((b, bi) => { const a = t.spoje[bi], r = ref.spoje[bi]; if (!a || !r || delta != null) return;
    for (const z of b.zastavky) { const x = parseTime(a.casy[z.id]), y = parseTime(r.casy[z.id]); if (x != null && y != null) { delta = x - y; break; } } });
  if (delta == null) return -1;
  const meta = t.spoje.find(Boolean); let n = 0;
  d.pasma.forEach((b, bi) => {
    const r = ref.spoje[bi]; if (!r) return;
    let a = t.spoje[bi];
    if (!a) a = t.spoje[bi] = { ...JSON.parse(JSON.stringify(r)), cislo: meta?.cislo || '', casy: {} };
    for (const z of b.zastavky) { const v = r.casy[z.id]; if (v == null || v === '' || (a.casy[z.id] ?? '') !== '') continue; a.casy[z.id] = String(v).trim() === '|' ? '|' : shiftTime(v, delta); n++; }
  });
  return n;
}
$('#ed').addEventListener('click', e => { const b = e.target.closest('[data-shift]'); if (!b) return; openShift(+b.dataset.shift, b); });
$('#shiftPop').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t || !SP) return;
  const d = dir(), j = SP.j, c = d.sloupce[j]; if (!c) return;
  const m = Math.round(+$('#spMin').value || 0);
  if (t.dataset.spclose != null) { SP = null; $('#shiftPop').hidden = true; return; }
  if (t.dataset.spcopy != null) {
    const k = Math.max(1, Math.min(30, Math.round(+$('#spPocet').value || 1)));
    if (!m) { msg('Zadejte posun v minutách (např. 60).'); return; }
    const krok = Math.round(+$('#spKrok').value || 0);
    const copies = []; for (let i = 1; i <= k; i++) { const x = shiftCol(JSON.parse(JSON.stringify(c)), m * i); x.id = uid('c'); if (krok) x.spoje.forEach(s => { if (s && s.cislo) s.cislo = nextCislo(s.cislo, krok * i); }); copies.push(x); }
    d.sloupce.splice(j + 1, 0, ...copies);
    msg(`Vytvořeno ${k} ${k === 1 ? 'kopie' : k < 5 ? 'kopie' : 'kopií'} spoje s posunem ${m > 0 ? '+' : ''}${m} min${krok ? `, čísla spojů po ${krok > 0 ? '+' : ''}${krok}` : '. Přepište čísla spojů kopií'}.`);
  } else if (t.dataset.spmove != null) {
    if (!m) { msg('Zadejte posun v minutách.'); return; }
    shiftCol(c, m); msg(`Časy spoje posunuty o ${m > 0 ? '+' : ''}${m} min.`);
  } else if (t.dataset.spcalc) {
    const ref = d.sloupce[j + +t.dataset.spcalc]; if (!ref) return;
    const n = calcFrom(d, c, ref);
    if (n < 0) { msg('Dopočet: spoj a sousední spoj nemají žádnou zastávku, kde by byl vyplněný čas u obou. Vyplňte u spoje aspoň jeden čas.'); return; }
    msg(n ? `Doplněno ${n} časů podle jízdních dob sousedního spoje.` : 'Žádný prázdný čas k doplnění.');
  }
  SP = null; $('#shiftPop').hidden = true; renderEditor(); renderPreview(); persist();
});
document.addEventListener('mousedown', e => { if (SP && !e.target.closest('#shiftPop') && !e.target.closest('[data-shift]')) { SP = null; $('#shiftPop').hidden = true; } });
