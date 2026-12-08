/* ============ Předvyplnění z JŘ vlaků (CIS JŘ) ============
   Data: vlaky-jr.json (GitHub Action každý den převede JŘ vlaků SŽ z portal.cisjr.cz, viz nastroje/vlaky.py).
   Vlak = {c: číslo, d: druh, r: kód dopravce, o: první den kalendáře, b: bitmapa dnů (hex, bit 0 = den o), n: délka,
           z: [[stanice, příjezd, odjezd, úkony], …]} – časy v minutách od půlnoci prvního dne vlaku. */
// Kódy dopravců v datech SŽ (ResponsibleRU) → zkratka v číselníku dopravců KJŘ. Neznámý kód zůstane bez dopravce.
const JR_RU = { '1154': 'ČD', '3189': 'ARRIVA', '3246': 'RegioJet', '3752': 'RJ ÚK', '3288': 'GWTR', '3736': 'DLB CZ', '3616': 'LE', '3332': 'KŽC' };
const JR_RU_CIZI = { '1156': 'ZSSK', '1181': 'ÖBB', '1251': 'PKP Intercity' }; // zahraniční dopravci (jen pro seznam vlaků)
let JR = null, JR_P = null, JR_RES = null;
function loadJr() {
  return JR_P ||= fetch('vlaky-jr.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => {
    j.byName = new Map();
    j.stanice.forEach((s, i) => { const k = norm(s[1]); if (!j.byName.has(k)) j.byName.set(k, []); j.byName.get(k).push(i); if (s[2]) { const k2 = norm(s[2]); if (!j.byName.has(k2)) j.byName.set(k2, [i]); } });
    return (JR = j);
  }).catch(() => { JR_P = null; return null; });
}
const jrDays = (a, b) => Math.round((Date.UTC(...b.split('-').map((v, i) => i === 1 ? v - 1 : +v)) - Date.UTC(...a.split('-').map((v, i) => i === 1 ? v - 1 : +v))) / 864e5);
function jrRuns(v, day) { if (day < 0 || day >= v.n) return false; v._b ??= BigInt('0x' + v.b); return ((v._b >> BigInt(day)) & 1n) === 1n; }
const jrHM = m => m == null ? '' : `${Math.floor(((m % 1440) + 1440) % 1440 / 60)}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`;
const jrMin = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
/* Najde vlaky ze stanice a do stanice b, které jedou v daný den (podle odjezdu z první stanice úseku).
   S volbou cast se přidají i vlaky, které jedou jen po části úseku (alespoň dvě zastávky úseku ve stejném směru). */
function jrFind(a, b, den, od, doo, cast, pres) {
  const A = new Set(JR.byName.get(norm(a)) || []), B = new Set(JR.byName.get(norm(b)) || []), V = pres ? new Set(JR.byName.get(norm(pres)) || []) : null;
  const ok = (v, ia) => {
    const dep = v.z[ia][2] ?? v.z[ia][1]; if (dep == null) return null;
    if (!jrRuns(v, jrDays(v.o, den) - Math.floor(dep / 1440))) return null;  // odjezd po půlnoci = vlak vyjel předchozí den
    const t = ((dep % 1440) + 1440) % 1440;
    if ((od != null && t < od) || (doo != null && t > doo)) return null;
    return t;
  };
  const res = [], direct = [];
  for (const v of JR.vlaky) {
    const ia = v.z.findIndex(z => A.has(z[0])); if (ia < 0) continue;
    const ib = v.z.findIndex((z, i) => i > ia && B.has(z[0])); if (ib < 0) continue;
    if (V && !v.z.some((z, i) => i > ia && i < ib && V.has(z[0]))) continue;  // „přes“: vlak musí v této stanici zastavit
    direct.push([v, ia, ib]);
  }
  const used = new Set();
  for (const [v, ia, ib] of direct) { used.add(v); const t = ok(v, ia); if (t != null) res.push({ v, ia, ib, t }); }
  if (cast && direct.length) {
    // stanice úseku a jejich pořadí podle přímých vlaků
    const pos = new Map(); jrOrder(direct.map(([v, ia, ib]) => ({ v, ia, ib }))).forEach((st, k) => pos.set(st, k));
    for (const v of JR.vlaky) {
      if (used.has(v)) continue;
      let best = null;
      for (let i = 0; i < v.z.length; i++) {
        if (!pos.has(v.z[i][0])) continue;
        let j = i; while (j + 1 < v.z.length && pos.has(v.z[j + 1][0]) && pos.get(v.z[j + 1][0]) > pos.get(v.z[j][0])) j++;
        if (j > i && (!best || j - i > best[1] - best[0])) best = [i, j];
        i = j;
      }
      if (!best) continue;
      // jen vlaky, které v úseku začínají nebo končí (ne vlaky jiných tratí, které úsek jen zkříží nebo sdílí krajní stanici)
      const inner = st => pos.has(st) && !A.has(st) && !B.has(st);
      if (!(best[0] === 0 && inner(v.z[0][0])) && !(best[1] === v.z.length - 1 && inner(v.z[v.z.length - 1][0]))) continue;
      const t = ok(v, best[0]); if (t != null) res.push({ v, ia: best[0], ib: best[1], t, cast: true });
    }
  }
  return res.sort((x, y) => x.t - y.t);
}
/* Pořadí stanic ze všech vlaků (sloučení posloupností; rychlíky, které některé stanice projíždějí, se doplní „|“). */
function jrOrder(list) {
  const seqs = list.map(r => [r.cast ? 1 : 0, r.v.z.slice(r.ia, r.ib + 1).map(z => z[0])]).sort((x, y) => x[0] - y[0] || y[1].length - x[1].length).map(x => x[1]);
  let order = [];
  for (const s of seqs) {
    if (!order.length) { order = s.slice(); continue; }
    let pos = 0;
    for (const st of s) { const k = order.indexOf(st); if (k >= 0) pos = k + 1; else { order.splice(pos, 0, st); pos++; } }
  }
  return order;
}
/* Sestaví směr z vybraných vlaků. vyl = [stanice od, stanice do] úseku výluky: tabulka se rozdělí na pásma
   vlak – náhradní autobusová doprava – vlak (krajní stanice úseku jsou v obou sousedních pásmech). */
function jrDirection(list, a, b, vyl) {
  const order = jrOrder(list), stName = i => JR.stanice[i][1];
  // trať: číslo, které sdílí nejvíc stanic úseku (číselník KJŘ)
  const cnt = {}; for (const i of order) for (const t of (KJR_STANICE.find(o => norm(o.n) === norm(stName(i)))?.t || [])) cnt[t] = (cnt[t] || 0) + 1;
  const trat = Object.entries(cnt).sort((x, y) => y[1] - x[1])[0]?.[0] || '';
  // úseky (pásma) jako rozsahy indexů v order
  let segs = [[0, order.length - 1, 'vlak']], warn = '';
  if (vyl) {
    const find = n => { const ids = new Set(JR.byName.get(norm(n)) || []); return order.findIndex(i => ids.has(i)); };
    let x = find(vyl[0]), y = find(vyl[1]);
    if (x < 0 || y < 0 || x === y) warn = `Úsek výluky ${vyl[0]} – ${vyl[1]} neleží na trase ${a} – ${b}, tabulka není rozdělena.`;
    else {
      if (x > y) [x, y] = [y, x];
      segs = [];
      if (x > 0) segs.push([0, x, 'vlak']);
      segs.push([x, y, 'bus']);
      if (y < order.length - 1) segs.push([y, order.length - 1, 'vlak']);
    }
  }
  const bands = segs.map(([s0, s1, typ]) => {
    const zast = order.slice(s0, s1 + 1).map((i, k) => ({ id: uid('z'), km: '', nazev: stName(i), tucne: k === 0 || k === s1 - s0, nad: typ === 'bus' }));
    if (typ === 'vlak') for (const z of zast) z.trate = autoTrate(z.nazev, trat) || '';
    return { id: uid('p'), typ, zastavky: zast, ...(typ === 'vlak' ? { trat } : {}) };
  });
  const unknown = new Set();
  const cols = list.map(r => {
    const v = r.v, stops = new Map(v.z.slice(r.ia, r.ib + 1).map(z => [z[0], z]));
    const first = order.indexOf(v.z[r.ia][0]), last = order.indexOf(v.z[r.ib][0]);
    const zk = JR_RU[v.r]; let dop = '';
    if (zk && KJR_DOPRAVCI.some(d => d.zkratka === zk)) dop = carrierKey(zk); else unknown.add(v.r);
    const spoje = segs.map(([s0, s1, typ], bi) => {
      const lo = Math.max(s0, first), hi = Math.min(s1, last), casy = {}; let n = 0;
      for (let k = lo; k <= hi; k++) {
        const zid = bands[bi].zastavky[k - s0].id, z = stops.get(order[k]);
        if (!z) { if (typ === 'vlak') casy[zid] = '|'; continue; }
        const [, arr, dep, uk] = z; n++;
        const m = k === hi ? (arr ?? dep) : (dep ?? arr);
        casy[zid] = (typ === 'vlak' && (uk || '').includes('z') ? 'x' : '') + jrHM(m);
      }
      if (n < 2) return null;
      return typ === 'bus'
        ? { typ: 'bus', druh: '', cislo: v.c || '', dopravce: dop, znacky: 'bus', barva: '', casy }
        : { typ: 'vlak', druh: v.d || '', cislo: v.c || '', dopravce: dop, znacky: '', barva: '', casy };
    });
    const origin = stName(v.z[0][0]), dest = stName(v.z[v.z.length - 1][0]);
    return { id: uid('c'), ze: r.ia > 0 ? origin : '', do: r.ib < v.z.length - 1 ? dest : '', spoje };
  }).filter(c => c.spoje.some(Boolean));
  return { d: { id: uid('s'), nazev: '', trat, poznamka: '', vlastniPozn: false, pasma: bands, sloupce: cols }, unknown, warn };
}
function jrRender() {
  const r = JR_RES; if (!r) { $('#jrList').innerHTML = ''; $('#jrGo').disabled = true; return; }
  const row = (x, i, smer) => `<tr><td><input type="checkbox" data-jr="${smer}:${i}" ${x.off ? '' : 'checked'}></td><td>${esc([x.v.d, x.v.c].filter(Boolean).join(' '))}</td><td>${esc(JR_RU[x.v.r] || JR_RU_CIZI[x.v.r] || 'kód ' + x.v.r)}</td><td class="t">${jrHM(x.v.z[x.ia][2] ?? x.v.z[x.ia][1])}</td><td class="t">${jrHM(x.v.z[x.ib][1] ?? x.v.z[x.ib][2])}</td><td>${esc(JR.stanice[x.v.z[0][0]][1])} → ${esc(JR.stanice[x.v.z[x.v.z.length - 1][0]][1])}${x.cast ? ' <i>(jen část úseku)</i>' : ''}</td></tr>`;
  const tbl = (list, smer, t) => `<h3 style="margin:12px 0 4px">${esc(t)} – ${list.length} vlaků</h3><table><tr><th></th><th>Vlak</th><th>Dopravce</th><th>Odjezd</th><th>Příjezd</th><th>Celá trasa vlaku</th></tr>${list.map((x, i) => row(x, i, smer)).join('')}</table>`;
  $('#jrList').innerHTML = tbl(r.tam, 'tam', `${r.a} → ${r.b}`) + (r.zpet ? tbl(r.zpet, 'zpet', `${r.b} → ${r.a}`) : '');
  $('#jrGo').disabled = !(r.tam.length || r.zpet?.length);
}
$('#btnJr').onclick = async () => {
  const dlg = $('#jrDlg'); dlg.showModal();
  if (!$('#jrDen').value) $('#jrDen').value = P.meta.od || '';
  if (!JR) {
    $('#jrStatus').textContent = 'Načítám jízdní řády vlaků (asi 1–2 MB)…';
    const j = await loadJr();
    if (!j) { $('#jrStatus').textContent = 'Jízdní řády vlaků se nepodařilo načíst (soubor vlaky-jr.json). Zkuste to později.'; return; }
    $('#jrStanice').innerHTML = [...new Set(j.stanice.map(s => s[1]))].sort((x, y) => x.localeCompare(y, 'cs')).map(n => `<option value="${esc(n)}">`).join('');
  }
  $('#jrStatus').textContent = `Data CIS JŘ (Ministerstvo dopravy, JŘ vlaků Správy železnic), stav ke dni ${JR.vytvoreno.slice(0, 10).split('-').reverse().map(Number).join('. ')}.`;
};
$('#jrCancel').onclick = () => { $('#jrDlg').close(); };
/* Vynulování okna předvyplnění (při „Vynulovat formulář“) */
function jrReset() {
  for (const id of ['#jrOd', '#jrKam', '#jrPres', '#jrDen', '#jrCasOd', '#jrCasDo', '#jrVOd', '#jrVDo']) $(id).value = '';
  $('#jrZpet').checked = true; $('#jrCast').checked = true;
  JR_RES = null; jrRender(); $('#jrStatus').textContent = '';
}
$('#jrFind').onclick = () => {
  if (!JR) return;
  const a = $('#jrOd').value.trim(), b = $('#jrKam').value.trim(), den = $('#jrDen').value;
  const miss = [!a && 'Odkud', !b && 'Kam', !den && 'datum'].filter(Boolean);
  if (miss.length) { $('#jrStatus').textContent = 'Doplňte: ' + miss.join(', ') + '.'; return; }
  for (const s of [a, b, $('#jrPres').value.trim(), $('#jrVOd').value.trim(), $('#jrVDo').value.trim()]) if (s && !JR.byName.has(norm(s))) { $('#jrStatus').textContent = `Stanici „${s}“ v jízdních řádech vlaků nenacházím. Vyberte ji z nabídky.`; return; }
  const od = jrMin($('#jrCasOd').value), doo = jrMin($('#jrCasDo').value);
  const cast = $('#jrCast').checked, pres = $('#jrPres').value.trim(), vod = $('#jrVOd').value.trim(), vdo = $('#jrVDo').value.trim();
  if ((vod && !vdo) || (!vod && vdo)) { $('#jrStatus').textContent = 'Úsek výluky: vyplňte obě stanice (od i do), nebo nechte obě prázdné.'; return; }
  JR_RES = { a, b, den, pres, vyl: vod ? [vod, vdo] : null, tam: jrFind(a, b, den, od, doo, cast, pres), zpet: $('#jrZpet').checked ? jrFind(b, a, den, od, doo, cast, pres) : null };
  const n = JR_RES.tam.length + (JR_RES.zpet?.length || 0);
  $('#jrStatus').textContent = n ? 'Zkontrolujte seznam, nepotřebné vlaky odškrtněte a klikněte na „Vložit do projektu“.' : 'V zadaný den a čas nejede v tomto úseku žádný přímý vlak.';
  jrRender();
};
$('#jrList').addEventListener('change', e => { const k = e.target.dataset.jr; if (!k) return; const [smer, i] = k.split(':'); JR_RES[smer][+i].off = !e.target.checked; });
$('#jrGo').onclick = () => {
  const r = JR_RES; if (!r) return;
  const out = [], unknown = new Set(), warns = [];
  for (const [list, a, b] of [[r.tam, r.a, r.b], [r.zpet, r.b, r.a]]) {
    const sel = (list || []).filter(x => !x.off); if (!sel.length) continue;
    const { d, unknown: u, warn: w } = jrDirection(sel, a, b, r.vyl); u.forEach(x => unknown.add(x)); if (w) warns.push(w); out.push(d);
  }
  if (!out.length) return;
  const empty = P.smery.every(s => !s.sloupce.length);
  if (empty) { P.smery = out; cur = 0; } else { P.smery.push(...out); cur = P.smery.length - out.length; }
  if (!P.meta.trasa) P.meta.trasa = r.vyl ? `${r.vyl[0]} – ${r.vyl[1]}` : `${r.a} – ${r.b}`;
  if (!P.meta.od) P.meta.od = r.den;
  if (!P.meta.do) P.meta.do = r.den;
  $('#jrDlg').close(); JR_RES = null; jrRender();
  renderAll(); persist();
  msg(`Vloženo ${out.reduce((s, d) => s + d.sloupce.length, 0)} vlaků. ` + (r.vyl && !warns.length ? 'V pásmu NAD jsou zatím názvy stanic a časy vlaků: přepište je na zastávky a časy autobusů.' : 'Označte úsek NAD: rozdělte pásmo nebo přidejte pásmo „náhradní autobusová doprava“.') + (warns.length ? ' ' + [...new Set(warns)].join(' ') : '') + (unknown.size ? ` U vlaků dopravce s kódem ${[...unknown].join(', ')} doplňte dopravce ručně.` : ''));
};

