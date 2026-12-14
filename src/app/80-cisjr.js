/* ============ Předvyplnění z JŘ vlaků (CIS JŘ) ============
   Data: vlaky-jr.json (GitHub Action každý den převede JŘ vlaků SŽ z portal.cisjr.cz, viz nastroje/vlaky.py).
   Vlak = {c: číslo, d: druh, r: kód dopravce, o: první den kalendáře, b: bitmapa dnů (hex, bit 0 = den o), n: délka,
           z: [[stanice, příjezd, odjezd, úkony], …]} – časy v minutách od půlnoci prvního dne vlaku. */
// Kódy dopravců v datech SŽ (ResponsibleRU) → zkratka v číselníku dopravců KJŘ. Neznámý kód zůstane bez dopravce.
const JR_RU = { '1154': 'ČD', '3189': 'ARRIVA', '3246': 'RegioJet', '3752': 'RJ ÚK', '3288': 'GWTR', '3736': 'DLB CZ', '3616': 'LE', '3332': 'KŽC' };
const JR_RU_CIZI = { '1156': 'ZSSK', '1181': 'ÖBB', '1251': 'PKP Intercity' }; // zahraniční dopravci (jen pro seznam vlaků)
let JR = null, JR_P = null, JR_RES = null, KMT = null, KM_P = null;
/* Km poloha stanic po tratích z traťových tabulek knižního JŘ (km-trati.json, nastroje/km.py): {trať: {stanice: [km hlavní, km odbočka]}}.
   Nepovinné: když se soubor nenačte, km zůstanou prázdné. */
const kmKey = s => norm(s).replace(/ /g, '');
function loadKm() {
  return KM_P ||= fetch('km-trati.json').then(r => r.ok ? r.json() : null).then(j => {
    if (!j) return null;
    KMT = {};
    for (const [t, st] of Object.entries(j.trate || {})) KMT[t] = Object.entries(st).map(([n, v]) => ({ k: kmKey(n), w: norm(n).split(' '), m: v[0], b: v[1] }));
    return KMT;
  }).catch(() => null);
}
/* Km poloha do existujícího pásma (tlačítko „km“ u pásma vlaku, od 1.10.0): trať pásma / tabulky, jinak trať s nejvíc stanicemi */
function kmFillBand(d, b) {
  const names = b.zastavky.map(z => String(z.nazev || '').trim());
  const cover = t => KMT[t] ? names.filter(n => n && kmFind(KMT[t], n)).length : 0;
  let t = [b.trat, d.trat].map(x => String(x || '').trim()).find(x => KMT[x] && cover(x) >= Math.min(3, names.filter(Boolean).length));
  if (!t) { let best = 0; for (const x in KMT) { const c = cover(x); if (c > best) { best = c; t = x; } } if (best < Math.min(3, names.filter(Boolean).length)) t = null; }
  if (!t) return { t: null, n: 0 };
  const km = jrKm(names, t); let n = 0;
  b.zastavky.forEach((z, k) => { if (km[k] !== '') { z.km = km[k]; n++; } });
  return { t, n, chybi: names.filter((x, k) => x && km[k] === '') };
}
/* Stanice v tabulce tratě: přesná shoda názvu, jinak zkratky (KJŘ „Hrušovany n.J.-Šanov“ = CIS „Hrušovany nad Jevišovkou-Šanov“) */
function kmFind(rows, name) {
  const k = kmKey(name), x = rows.find(r => r.k === k); if (x) return x;
  const w = norm(name).split(' ');
  return rows.find(r => r.w.length === w.length && r.w.every((p, i) => w[i].startsWith(p))) || null;
}
/* Km pro stanice trasy (pořadí jízdy) na trati t. Jen hlavní sloupec, nebo jen sloupec odbočky → hodnoty z tabulky;
   trasa přes odbočku → km hlavní trati v místě odbočení + vzdálenost po odbočce. Neznámé stanice zůstanou prázdné. */
function jrKm(names, t) {
  const rows = KMT?.[t]; if (!rows) return names.map(() => '');
  const v = names.map(n => kmFind(rows, n));
  const has = v.filter(Boolean); if (has.length < 2) return names.map(() => '');
  if (has.every(r => r.m != null)) return v.map(r => r ? String(r.m) : '');
  if (has.every(r => r.b != null)) return v.map(r => r ? String(r.b) : '');
  // smíšená trasa: vzdálenost od začátku po úsecích hlavní trať / odbočka, přechod jen přes stanici s oběma km
  const c = names.map(() => null); let prev = null, col = null, d = 0;
  for (let i = 0; i < v.length; i++) {
    const r = v[i]; if (!r) continue;
    if (!prev) { col = r.m != null ? 'm' : 'b'; c[i] = 0; prev = r; continue; }
    if (r[col] == null) { const o = col === 'm' ? 'b' : 'm'; if (prev[o] == null || r[o] == null) break; col = o; }
    if (prev[col] == null) break;
    d += Math.abs(r[col] - prev[col]); c[i] = d; prev = r;
  }
  const idx = c.map((x, i) => x == null ? -1 : i).filter(i => i >= 0); if (idx.length < 2) return names.map(() => '');
  const i0 = idx[0], iN = idx[idx.length - 1], C = c[iN];
  let km;
  const mNext = (from, step) => { for (let i = from + step; i >= 0 && i < v.length; i += step) if (v[i]?.m != null && c[i] != null) return v[i].m; return null; };
  if (v[i0].m != null) { const n = mNext(i0, 1), s = n == null || n >= v[i0].m ? 1 : -1; km = c.map(x => x == null ? null : v[i0].m + s * x); }
  else if (v[iN].m != null) { const n = mNext(iN, -1), s = n == null || n >= v[iN].m ? 1 : -1; km = c.map(x => x == null ? null : v[iN].m + s * (C - x)); }
  else km = c;
  if (km.some(x => x != null && x < 0)) km = c;
  return km.map(x => x == null ? '' : String(x));
}
function loadJr() {
  return JR_P ||= fetch('vlaky-jr.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => {
    j.byName = new Map();
    j.stanice.forEach((s, i) => { const k = norm(s[1]); if (!j.byName.has(k)) j.byName.set(k, []); j.byName.get(k).push(i); if (s[2]) { const k2 = norm(s[2]); if (!j.byName.has(k2)) j.byName.set(k2, [i]); } });
    // období, pro které data platí (první a poslední den kalendářů vlaků)
    let o0 = '9999', o1 = '';
    for (const v of j.vlaky) { if (v.o < o0) o0 = v.o; const e = jrIsoAdd(v.o, v.n - 1); if (e > o1) o1 = e; }
    j.rozsah = [o0, o1];
    return (JR = j);
  }).catch(() => { JR_P = null; return null; });
}
const jrDays = (a, b) => Math.round((Date.UTC(...b.split('-').map((v, i) => i === 1 ? v - 1 : +v)) - Date.UTC(...a.split('-').map((v, i) => i === 1 ? v - 1 : +v))) / 864e5);
/* Jede vlak v den (pořadí dne od v.o)? stav 'rocni' = podle ročního JŘ (b0, když se liší od aktuálního stavu b), jinak aktuální stav. */
function jrRuns(v, day, stav) {
  if (day < 0 || day >= v.n) return false;
  const roc = stav === 'rocni' && v.b0 != null;
  const B = roc ? (v._b0 ??= BigInt('0x' + v.b0)) : (v._b ??= BigInt('0x' + v.b));
  return ((B >> BigInt(day)) & 1n) === 1n;
}
const jrHM = m => m == null ? '' : `${Math.floor(((m % 1440) + 1440) % 1440 / 60)}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`;
const jrMin = t => { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + m; };
/* Dny v rozpětí od–do (ISO řetězce) */
function jrDates(od, doo) { const n = doo && doo > od ? jrDays(od, doo) : 0, d0 = new Date(od + 'T12:00:00Z'), out = []; for (let k = 0; k <= n; k++) out.push(new Date(d0.getTime() + k * 864e5).toISOString().slice(0, 10)); return out; }
/* Státní svátky ČR (pevné + Velký pátek a Velikonoční pondělí) */
function jrSvatky(rok) {
  const a = rok % 19, b = Math.floor(rok / 100), c = rok % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mes = Math.floor((h + l - 7 * m + 114) / 31), den = ((h + l - 7 * m + 114) % 31) + 1;
  const ve = Date.UTC(rok, mes - 1, den), iso = t => new Date(t).toISOString().slice(0, 10);
  return new Set(['01-01', '05-01', '05-08', '07-05', '07-06', '09-28', '10-28', '11-17', '12-24', '12-25', '12-26'].map(x => `${rok}-${x}`).concat([iso(ve - 2 * 864e5), iso(ve + 864e5)]));
}
const jrWd = iso => { const w = new Date(iso + 'T12:00:00Z').getUTCDay(); return w === 0 ? 7 : w; };
const jrSv = iso => jrSvatky(+iso.slice(0, 4)).has(iso);
const jrDM = iso => `${+iso.slice(8)}. ${+iso.slice(5, 7)}.`;
/* Značky dnů provozu pro vlak, který v rozpětí nejede každý den: prac, †, 1–7, jinak vlastní značka s výčtem dnů. */
function jrDayTokens(dates, jede, extra) {
  if (dates.length < 2 || jede.every(Boolean)) return [];
  const S = dates.filter((_, i) => jede[i]), set = new Set(S), eq = arr => arr.length === S.length && arr.every(x => set.has(x));
  const prac = dates.filter(x => jrWd(x) <= 5 && !jrSv(x)), sv = dates.filter(x => jrWd(x) === 7 || jrSv(x));
  if (prac.length && eq(prac)) return ['prac'];
  if (sv.length && eq(sv)) return ['†'];
  if (eq(dates.filter(x => (jrWd(x) === 6 || jrWd(x) === 7 || jrSv(x))))) return ['6', '†'];
  const wds = [...new Set(S.map(jrWd))].sort();
  if (wds.length < 7 && eq(dates.filter(x => wds.includes(jrWd(x))))) return wds.map(String);
  // nepravidelně: vlastní značka (číslo 90, 91, …) s výčtem dnů do vysvětlivek
  const ne = dates.filter((_, i) => !jede[i]), rok = dates[dates.length - 1].slice(0, 4);
  const t = ne.length < S.length ? `nejede ${ne.map(jrDM).join(', ')} ${rok}` : `jede ${S.map(jrDM).join(', ')} ${rok}`;
  return [jrExtraKey(t, extra)];
}
/* Vlastní značka (číslo 90, 91, …) pro text vysvětlivky; stejný text = stejná značka */
function jrExtraKey(t, extra) {
  let k = extra.byText.get(t);
  if (!k) { let n = 90; while (extra.used.has(String(n))) n++; k = String(n); extra.used.add(k); extra.byText.set(t, k); extra.def[k] = t; }
  return k;
}
/* Kalendář poznámky [od data, bitmapa hex]: platí v den (ISO)? */
const jrKal = (c, iso) => { const d = jrDays(c[0], iso); return d >= 0 && ((BigInt('0x' + c[1]) >> BigInt(d)) & 1n) === 1n; };
const jrIsoAdd = (iso, k) => new Date(Date.parse(iso + 'T12:00:00Z') + k * 864e5).toISOString().slice(0, 10);
/* Najde vlaky ze stanice a do stanice b, které jedou aspoň v jeden ze zadaných dnů (podle odjezdu z první stanice úseku).
   o = {dates: [ISO…], casOd, casDo (minuty), cast: i vlaky po části úseku, odboc: i vlaky přijíždějící z jiné trati / odbočující, pres, stav: 'rocni'|'aktualni'} */
function jrFind(a, b, o) {
  const A = new Set(JR.byName.get(norm(a)) || []), B = new Set(JR.byName.get(norm(b)) || []), V = o.pres ? new Set(JR.byName.get(norm(o.pres)) || []) : null;
  const dates = o.dates, od = o.casOd, doo = o.casDo;
  // noční výluka: čas „do“ menší než „od“ (22:00–4:00) = přes půlnoc; odjezdy po půlnoci patří k následujícímu dni (od 1.8.0)
  const noc = !o.neprer && od != null && doo != null && doo < od;
  const last = dates.length - 1;
  const ok = (v, ia) => {
    const dep = v.z[ia][2] ?? v.z[ia][1]; if (dep == null) return null;
    const t = ((dep % 1440) + 1440) % 1440;
    let posun = 0, okDen = null;
    if (o.neprer) {
      // nepřetržitá výluka: čas od platí jen první den, čas do jen poslední den, mezi tím celý den
      okDen = k => (k > 0 || od == null || t >= od) && (k < last || doo == null || t <= doo);
    } else if (noc) { if (t > doo && t < od) return null; if (t <= doo) posun = 1; }
    else if ((od != null && t < od) || (doo != null && t > doo)) return null;
    const d0 = jrDays(v.o, dates[0]) - Math.floor(dep / 1440) + posun;  // odjezd po půlnoci = vlak vyjel předchozí den
    const jede = dates.map((_, k) => (!okDen || okDen(k)) && jrRuns(v, d0 + k, o.stav));
    if (!jede.some(Boolean)) return null;
    // rozdíl proti druhému stavu (roční JŘ vs. aktuální stav) v zadané dny
    const jine = dates.map((_, k) => (!okDen || okDen(k)) && jrRuns(v, d0 + k, o.stav === 'rocni' ? 'aktualni' : 'rocni'));
    return { t, jede, zm: jede.some((x, k) => x !== jine[k]) ? jede.filter((x, k) => x && !jine[k]).length ? 'odr' : 'jine' : '' };
  };
  const res = [], direct = [];
  for (const v of JR.vlaky) {
    const ia = v.z.findIndex(z => A.has(z[0])); if (ia < 0) continue;
    const ib = v.z.findIndex((z, i) => i > ia && B.has(z[0])); if (ib < 0) continue;
    if (V && !v.z.some((z, i) => i > ia && i < ib && V.has(z[0]))) continue;  // „přes“: vlak musí v této stanici zastavit
    direct.push([v, ia, ib]);
  }
  const used = new Set();
  for (const [v, ia, ib] of direct) { used.add(v); const r = ok(v, ia); if (r) res.push({ v, ia, ib, ...r }); }
  if (o.cast && direct.length) {
    // stanice úseku a jejich pořadí podle přímých vlaků
    const pos = new Map(); jrOrder(direct.map(([v, ia, ib]) => ({ v, ia, ib }))).forEach((st, k) => pos.set(st, k));
    // dvojice stanic, mezi kterými jede některý přímý vlak (pro přeskočení zastávek, kde přímé vlaky nestaví)
    const pary = new Set(); for (const [v, ia, ib] of direct) for (let x = ia; x < ib; x++) for (let y = x + 1; y <= ib; y++) pary.add(v.z[x][0] + '>' + v.z[y][0]);
    for (const v of JR.vlaky) {
      if (used.has(v)) continue;
      let best = null;
      // souvislý běh zastávek v pořadí úseku; mezi nimi smí být zastávky, kde přímé vlaky nestaví (rychlíky menší zastávky projíždějí),
      // nejvýš 8 za sebou a jen mezi stanicemi, mezi kterými jede i některý přímý vlak – odbočky (Poříčany – Nymburk) se tak nepřiberou
      // (od 1.8.0, dřív musely všechny zastávky ležet na trase přímých vlaků)
      for (let i = 0; i < v.z.length; i++) {
        if (!pos.has(v.z[i][0])) continue;
        let j = i;
        for (;;) {
          let k = j + 1; while (k < v.z.length && !pos.has(v.z[k][0]) && k - j <= 8) k++;
          if (k < v.z.length && pos.has(v.z[k][0]) && pos.get(v.z[k][0]) > pos.get(v.z[j][0]) && (k === j + 1 || pary.has(v.z[j][0] + '>' + v.z[k][0]))) j = k; else break;
        }
        if (j > i && (!best || j - i > best[1] - best[0])) best = [i, j];
        i = j;
      }
      if (!best) continue;
      // vlaky, které v úseku začínají nebo končí; s volbou odboc i vlaky jiných tratí, které po trase jedou aspoň mezi dvěma zastávkami
      const inner = st => pos.has(st) && !A.has(st) && !B.has(st);
      const zde = (best[0] === 0 && inner(v.z[0][0])) || (best[1] === v.z.length - 1 && inner(v.z[v.z.length - 1][0]));
      if (!zde && !o.odboc) continue;
      const r = ok(v, best[0]); if (r) res.push({ v, ia: best[0], ib: best[1], ...r, cast: true, odb: !zde });
    }
  }
  if (o.pruj && KMT) jrPrujezdne(a, b, A, B, res, ok);
  // stejný vlak ve více variantách kalendáře (stejné číslo a časy v úseku) = jeden spoj, dny provozu se sloučí
  const seen = new Map(), out = [];
  for (const x of res) {
    const sec = x.v.z.slice(x.ia, x.ib + 1), n = sec.length - 1;
    const k = x.v.c + '|' + JSON.stringify(sec.map((z, i) => [z[0], i ? z[1] : null, i < n ? z[2] : null, z[3] || '']));
    const y = seen.get(k);
    if (!y) { seen.set(k, x); out.push(x); continue; }
    y.jede = y.jede.map((j, i) => j || x.jede[i]); if (x.zm === 'odr' || !y.zm) y.zm = x.zm || y.zm;
    // jiná výchozí / cílová stanice v jiné dny: ve sloupci „Ze stanice“ / „Do stanice“ se nevyplní
    if (x.v.z[0][0] !== y.v.z[0][0] || (x.ia > 0) !== (y.ia > 0)) y.zeJine = true;
    const lx = x.v.z[x.v.z.length - 1][0], ly = y.v.z[y.v.z.length - 1][0];
    if (lx !== ly || (x.ib < x.v.z.length - 1) !== (y.ib < y.v.z.length - 1)) y.doJine = true;
  }
  return out.sort((x, y) => x.t - y.t);
}
/* Průjezdné vlaky (od 1.9.0): vlaky, které krajní stanicí úseku a nebo b projíždějí (data CIS JŘ mají jen zastavení).
   Podle km polohy z traťových tabulek KJŘ: vlak jede po trati souvisle a stejným směrem jako úsek, zastaví v úseku aspoň
   ve dvou stanicích a zastavuje i před stanicí a (projíždí a) nebo za stanicí b (projíždí b). Výsledek má r.pruj = [a | null, b | null]. */
function jrPrujezdne(a, b, A, B, res, ok) {
  const have = new Set(res.map(x => x.v)), ida = [...A][0], idb = [...B][0];
  for (const [t, rows] of Object.entries(KMT)) {
    const ra = kmFind(rows, a), rb = kmFind(rows, b); if (!ra || !rb) continue;
    const col = ra.m != null && rb.m != null ? 'm' : ra.b != null && rb.b != null ? 'b' : null; if (!col) continue;
    const kA = ra[col], kB = rb[col], s = Math.sign(kB - kA); if (!s) continue;
    const kmOf = new Map();
    JR.stanice.forEach((st, i) => { const r = kmFind(rows, st[1]); if (r && r[col] != null) kmOf.set(i, s * r[col]); });
    const lo = s * kA, hi = s * kB;
    for (const v of JR.vlaky) {
      if (have.has(v)) continue;
      // souvislé běhy zastávek na trati se stoupající polohou ve směru úseku
      for (let i = 0; i < v.z.length; i++) {
        if (!kmOf.has(v.z[i][0])) continue;
        let j = i; while (j + 1 < v.z.length && kmOf.has(v.z[j + 1][0]) && kmOf.get(v.z[j + 1][0]) > kmOf.get(v.z[j][0])) j++;
        let ia = -1, ib = -1;
        for (let k = i; k <= j; k++) { const x = kmOf.get(v.z[k][0]); if (x >= lo && x <= hi) { if (ia < 0) ia = k; ib = k; } }
        const pa = ia > i && !A.has(v.z[ia][0]), pb = ib >= 0 && ib < j && !B.has(v.z[ib][0]);
        if (ia >= 0 && ib > ia && (pa || pb)) {
          const r = ok(v, ia);
          // odhad času průjezdu krajní stanicí podle km mezi sousedními zastávkami (pro autobus NAD, který tam končí / začíná)
          const est = (i0, i1, k) => { const t0 = v.z[i0][2] ?? v.z[i0][1], t1 = v.z[i1][1] ?? v.z[i1][2], k0 = kmOf.get(v.z[i0][0]), k1 = kmOf.get(v.z[i1][0]); return t0 == null || t1 == null || k1 === k0 ? null : Math.round(t0 + (t1 - t0) * (k - k0) / (k1 - k0)); };
          if (r) { res.push({ v, ia, ib, ...r, cast: true, pruj: [pa ? a : null, pb ? b : null], prujId: [pa ? ida : null, pb ? idb : null], prujT: [pa ? est(ia - 1, ia, lo) : null, pb ? est(ib, ib + 1, hi) : null] }); have.add(v); }
          break;
        }
        i = j;
      }
    }
  }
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
/* Značky KJŘ z poznámek vlaku (CIS JŘ: kód poznámky = kód značky KJŘ) v úseku zastávek i0–i1 vlaku */
const JR_ZN = new Map(ZNACKY.filter(z => z.kjr && z.k !== 'bus').map(z => [z.kjr, z.k]));
const jrVUseku = (a, b, i0, i1) => a < i1 && b > i0 || (a === b && a >= i0 && a <= i1);
/* dny = dny jízdy vlaku (ISO, podle kalendáře vlaku); poznámka s vlastním kalendářem platí jen v ty z nich, které kalendář obsahuje */
function jrZnacky(v, i0, i1, dny) {
  const set = new Set((v.p || []).filter(([k, a, b, ...c]) => jrVUseku(a, b, i0, i1) && (!c.length || !dny?.length || dny.some(d => jrKal(c, d)))).map(([k]) => JR_ZN.get(k)).filter(Boolean));
  return ZNACKY.map(z => z.k).filter(k => set.has(k));
}
/* Textové poznámky vlaku z CIS JŘ (omezení jízdy, tarif, nástup…) v úseku i0–i1 → vlastní značky s vysvětlivkou.
   Poznámka s vlastním kalendářem, která v zadané dny neplatí, se vynechá; platí-li jen v některé, doplní se výčet dnů. */
function jrPozn(v, i0, i1, dny, extra) {
  const out = [];
  for (const [ti, a, b, ...c] of v.q || []) {
    let t = JR.texty?.[ti]; if (!t || !jrVUseku(a, b, i0, i1)) continue;
    if (c.length && dny?.length) {
      const on = dny.filter(d => jrKal(c, d)); if (!on.length) continue;
      if (on.length < dny.length) t += ` (platí ${on.map(jrDM).join(', ')} ${on[on.length - 1].slice(0, 4)})`;
    }
    const k = jrExtraKey(t, extra); if (!out.includes(k)) out.push(k);
  }
  return out;
}
const jrLinka = v => (v.l && JR.linky?.[v.l]) || '';
/* Sestaví směr z vybraných vlaků. vyl = [stanice od, stanice do] úseku výluky: tabulka se rozdělí na pásma
   vlak – náhradní autobusová doprava – vlak (krajní stanice úseku jsou v obou sousedních pásmech).
   r.mode: 'vyl' = vlak, v úseku výluky NAD; 'cela' = NAD po celé trase; 'vlak' = jen vlak (v pásmu NAD bez spoje).
   dates + r.jede: rozpětí dnů → značky dnů provozu (extra = vlastní značky s výčtem dnů). */
function jrDirection(list, a, b, vyl, dates, extra) {
  dates ||= []; extra ||= { used: new Set(), byText: new Map(), def: {} };
  const order = jrOrder(list), stName = i => JR.stanice[i][1];
  // projížděná krajní stanice, ve které žádný vybraný vlak nezastavuje, se doplní na začátek / konec trasy
  for (const r of list) { const [pa, pb] = r.prujId || []; if (pa != null && !order.includes(pa)) order.unshift(pa); if (pb != null && !order.includes(pb)) order.push(pb); }
  // trať: číslo, které sdílí nejvíc stanic úseku (číselník KJŘ)
  const cnt = {}; for (const i of order) for (const t of (KJR_STANICE.find(o => norm(o.n) === norm(stName(i)))?.t || [])) cnt[t] = (cnt[t] || 0) + 1;
  const trat = Object.entries(cnt).sort((x, y) => y[1] - x[1])[0]?.[0] || '';
  // km poloha (traťové tabulky KJŘ): trať s nejvíc nalezenými stanicemi, při shodě trať podle číselníku KJŘ
  let kmT = trat, kmBest = -1;
  if (KMT) for (const t of [trat, ...Object.keys(cnt)]) { if (!KMT[t]) continue; const n = order.filter(i => kmFind(KMT[t], stName(i))).length; if (n > kmBest) { kmBest = n; kmT = t; } }
  // trať, ve které se našly jen 1–2 stanice dlouhé trasy (např. jen krajní uzly jiné tratě), km nedává: raději prázdné (od 1.10.0)
  const kmArr = kmBest >= Math.min(3, order.length) ? jrKm(order.map(stName), kmT) : order.map(() => '');
  // úseky (pásma) jako rozsahy indexů v order. Úsek NAD může mít každý vlak vlastní (r.vyl, od 1.9.0): tabulka se rozdělí
  // na všech hranicích úseků; část, kde mají NAD všechny vlaky, je pásmo NAD, kde jen některé, smíšené pásmo vlak + NAD.
  let segs = [[0, order.length - 1, 'vlak', '']], warn = '';
  const find = n => { const ids = new Set(JR.byName.get(norm(n)) || []); return order.findIndex(i => ids.has(i)); };
  const pair = p => { if (!p) return null; let x = find(p[0]), y = find(p[1]); if (x < 0 || y < 0 || x === y) return null; return x < y ? [x, y] : [y, x]; };
  const g = pair(vyl);
  if (vyl && !g) warn = `Úsek výluky ${vyl[0]} – ${vyl[1]} neleží na trase ${a} – ${b}, tabulka není rozdělena.`;
  const colPair = list.map(r => {
    if (!vyl || (r.mode || 'vyl') !== 'vyl') return null;
    if (!r.vyl) return g;
    const p = pair(r.vyl); if (!p) warn ||= `Úsek NAD ${r.vyl[0]} – ${r.vyl[1]} u vlaku ${r.v.c} neleží na trase, použit společný úsek výluky.`;
    return p || g;
  });
  const pairs = colPair.some(Boolean) ? colPair.filter(Boolean) : g ? [g] : [];
  if (pairs.length) {
    const bnd = [...new Set([0, order.length - 1, ...pairs.flat()])].sort((x, y) => x - y);
    segs = [];
    for (let k = 0; k + 1 < bnd.length; k++) {
      const s0 = bnd[k], s1 = bnd[k + 1], cov = pairs.map(p => p[0] <= s0 && s1 <= p[1]);
      const typ = cov.every(Boolean) ? 'bus' : cov.some(Boolean) ? 'smis' : 'vlak', sig = cov.map(Number).join('');
      const prev = segs[segs.length - 1];
      if (prev && prev[2] === typ && (typ !== 'smis' || prev[3] === sig)) prev[1] = s1; else segs.push([s0, s1, typ, sig]);
    }
  }
  const bands = segs.map(([s0, s1, typ]) => {
    const bus = typ === 'bus', zast = order.slice(s0, s1 + 1).map((i, k) => ({ id: uid('z'), km: bus ? '' : kmArr[s0 + k], nazev: stName(i), tucne: k === 0 || k === s1 - s0, nad: bus, ...(bus ? { za: stName(i) } : {}) }));
    if (!bus) for (const z of zast) z.trate = autoTrate(z.nazev, trat) || '';
    return { id: uid('p'), typ: bus ? 'bus' : 'vlak', ...(typ === 'smis' ? { smis: true } : {}), zastavky: zast, ...(bus ? { stanice: zast.map(z => z.nazev) } : { trat }) };
  });
  const unknown = new Set();
  const cols = list.map((r, ci) => {
    const v = r.v, stops = new Map(v.z.slice(r.ia, r.ib + 1).map((z, k) => [z[0], [z, r.ia + k]]));
    // průjezdný vlak: od / do projížděné krajní stanice úseku (tiskne se „|“)
    let first = order.indexOf(v.z[r.ia][0]), last = order.indexOf(v.z[r.ib][0]);
    if (r.prujId?.[0] != null && order.indexOf(r.prujId[0]) >= 0) first = Math.min(first, order.indexOf(r.prujId[0]));
    if (r.prujId?.[1] != null && order.indexOf(r.prujId[1]) >= 0) last = Math.max(last, order.indexOf(r.prujId[1]));
    const zk = JR_RU[v.r]; let dop = '';
    if (zk && KJR_DOPRAVCI.some(d => d.zkratka === zk)) dop = carrierKey(zk); else unknown.add(v.r);
    const dny = r.jede ? jrDayTokens(dates, r.jede, extra) : [];
    const posun = Math.floor((v.z[r.ia][2] ?? v.z[r.ia][1] ?? 0) / 1440), dnyVlaku = dates.filter((_, k) => !r.jede || r.jede[k]).map(d => jrIsoAdd(d, -posun));
    const mode = r.mode || (vyl ? 'vyl' : 'vlak');
    const cp = colPair[ci];
    const spoje = segs.map(([s0, s1, typ], bi) => {
      const bus = mode === 'cela' || (mode === 'vyl' && (typ === 'bus' || (typ === 'smis' && cp && cp[0] <= s0 && s1 <= cp[1])));
      if (typ === 'bus' && mode === 'vlak') return null;
      const lo = Math.max(s0, first), hi = Math.min(s1, last), casy = {}; let n = 0, i0 = null, i1 = null;
      for (let k = lo; k <= hi; k++) {
        const zid = bands[bi].zastavky[k - s0].id, hit = stops.get(order[k]);
        if (!hit) {
          // autobus za průjezdný vlak končí / začíná v projížděné krajní stanici: odhadnutý čas průjezdu
          const pi = r.prujId ? r.prujId.indexOf(order[k]) : -1;
          if (bus && pi >= 0 && r.prujT[pi] != null) { casy[zid] = jrHM(r.prujT[pi]); n++; } else if (!bus) casy[zid] = '|';
          continue;
        }
        const [[, arr, dep, uk], zi] = hit; n++; i0 ??= zi; i1 = zi;
        const m = k === hi ? (arr ?? dep) : (dep ?? arr);
        casy[zid] = (!bus && (uk || '').includes('z') ? 'x' : '') + jrHM(m);
      }
      // autobus průjezdného vlaku, který pokračuje do sousedního pásma, stačí s jedním časem (od 1.9.0)
      if (n < 2 && !(bus && n === 1 && r.pruj && (first < s0 || last > s1))) return null;
      // pásmo NAD bez spojů: autobusy se doplní importem z ASW JŘ (od 1.10.0)
      if (bus && extra.bezNad) return null;
      return bus
        ? { typ: 'bus', druh: '', cislo: v.c || '', dopravce: dop, znacky: [...dny, 'bus'].join(' '), barva: '', casy }
        : { typ: 'vlak', druh: v.d || '', cislo: v.c || '', linka: jrLinka(v), dopravce: dop, znacky: [...dny, ...jrZnacky(v, i0, i1, dnyVlaku), ...(extra.pozn === false ? [] : jrPozn(v, i0, i1, dnyVlaku, extra))].join(' '), barva: '', casy };
    });
    const origin = stName(v.z[0][0]), dest = stName(v.z[v.z.length - 1][0]);
    return { id: uid('c'), ze: r.ia > 0 && !r.zeJine ? origin : '', do: r.ib < v.z.length - 1 && !r.doJine ? dest : '', spoje };
  }).filter((c, ci) => { if (c.spoje.some(Boolean)) return true; if (extra.bezNad) extra.bezNadDrop.push(list[ci].v.c); return false; });
  return { d: { id: uid('s'), nazev: '', trat, poznamka: '', vlastniPozn: false, pasma: bands, sloupce: cols }, unknown, warn, extra };
}
function jrRender() {
  const r = JR_RES; if (!r) { $('#jrList').innerHTML = ''; $('#jrGo').disabled = true; return; }
  const modes = r.vyl ? [['vyl', 'vlak, ve výluce NAD'], ['cela', 'NAD celá trasa'], ['vlak', 'jen vlak (bez NAD)']] : [['vlak', 'vlak'], ['cela', 'NAD celá trasa']];
  const zmTxt = x => !x.zm ? '' : r.stav === 'rocni' ? (x.zm === 'odr' ? ' <i class="warn">(podle aktuálního stavu v zadané dny nejede nebo je změněn)</i>' : ' <i>(aktuální stav se liší)</i>') : ' <i>(změna proti ročnímu JŘ)</i>';
  const dnyTxt = x => r.dates.length > 1 && !x.jede.every(Boolean) ? ` <i>(jede ${x.jede.filter(Boolean).length} z ${r.dates.length} dnů)</i>` : '';
  const opts = (names, val) => names.map(n => `<option ${norm(n) === norm(val || '') ? 'selected' : ''}>${esc(n)}</option>`).join('');
  // úsek NAD u vlaku (od 1.9.0): ve výchozím stavu společný úsek výluky
  const nadSel = (x, i, smer) => !r.vyl ? '' : `<td style="white-space:nowrap"><select class="jrnad" data-jrnad="${smer}:${i}:0" aria-label="NAD od" title="${esc((x.vyl || r.vyl)[0])}">${opts(r.ord[smer], (x.vyl || r.vyl)[0])}</select> – <select class="jrnad" data-jrnad="${smer}:${i}:1" aria-label="NAD do" title="${esc((x.vyl || r.vyl)[1])}">${opts(r.ord[smer], (x.vyl || r.vyl)[1])}</select></td>`;
  const row = (x, i, smer) => `<tr><td><input type="checkbox" data-jr="${smer}:${i}" ${x.off ? '' : 'checked'} aria-label="vložit vlak"></td><td><select data-jrm="${smer}:${i}" aria-label="vložit jako" style="width:auto;padding:1px 2px">${modes.map(([k, t]) => `<option value="${k}" ${(x.mode || modes[0][0]) === k ? 'selected' : ''}>${t}</option>`).join('')}</select></td>${nadSel(x, i, smer)}<td>${esc([x.v.d, x.v.c].filter(Boolean).join(' '))}${jrLinka(x.v) ? ' <small>' + esc(jrLinka(x.v)) + '</small>' : ''}</td><td>${esc(JR_RU[x.v.r] || JR_RU_CIZI[x.v.r] || 'kód ' + x.v.r)}</td><td class="t">${jrHM(x.v.z[x.ia][2] ?? x.v.z[x.ia][1])}</td><td class="t">${jrHM(x.v.z[x.ib][1] ?? x.v.z[x.ib][2])}</td><td>${esc(JR.stanice[x.v.z[0][0]][1])} → ${esc(JR.stanice[x.v.z[x.v.z.length - 1][0]][1])}${x.pruj ? ` <i class="pruj">(projíždí ${esc(x.pruj.filter(Boolean).join(' a '))})</i>` : x.odb ? ' <i>(přijíždí z jiné trati / odbočuje)</i>' : x.cast ? ' <i>(jen část úseku)</i>' : ''}${dnyTxt(x)}${zmTxt(x)}${x.v.q?.length && JR.texty ? ` <i title="${esc(x.v.q.map(q => JR.texty[q[0]]).join(' · '))}">(poznámky CIS: ${x.v.q.length})</i>` : ''}</td></tr>`;
  const tbl = (list, smer, t) => `<h3 style="margin:12px 0 4px">${esc(t)} – ${list.length} vlaků${list.some(x => x.pruj) ? `, z toho ${list.filter(x => x.pruj).length} projíždí krajní stanicí` : ''}</h3><table><tr><th></th><th>Vložit jako</th>${r.vyl ? '<th title="Úsek náhradní dopravy tohoto vlaku. Výchozí = úsek výluky.">Úsek NAD</th>' : ''}<th>Vlak</th><th>Dopravce</th><th>Odjezd</th><th>Příjezd</th><th>Celá trasa vlaku</th></tr>${list.map((x, i) => row(x, i, smer)).join('')}</table>`;
  const all = [...r.tam, ...(r.zpet || [])], druhy = [...new Set(all.map(x => x.v.d).filter(Boolean))].sort();
  const g = JR_GRP;
  // výběr vlaků po skupinách (od 1.9.0): druh, číselná řada, průjezdné → zaškrtnout / odškrtnout / nastavit úsek NAD
  const dopr = x => JR_RU[x.v.r] || JR_RU_CIZI[x.v.r] || 'kód ' + x.v.r;
  const uniq = f => [...new Set(all.map(f).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'cs', { numeric: true }));
  const sel = (id, lab, vals, cur, prazdne) => `<label class="jrgl">${lab} <select id="${id}" aria-label="${lab}"><option value="">${prazdne}</option>${vals.map(d => `<option ${cur === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select></label>`;
  // výběr vlaků po skupinách (od 1.9.0; dopravce a linka od 1.10.0): druh, dopravce, linka, číselná řada, průjezdné → zaškrtnout / odškrtnout / nastavit úsek NAD
  const grp = `<div class="jrgrp"><b>Skupina vlaků:</b> ${sel('jrgDruh', 'druh', druhy, g.druh, 'všechny')} ${sel('jrgDopr', 'dopravce', uniq(dopr), g.dopr, 'všichni')} ${sel('jrgLinka', 'linka', uniq(x => jrLinka(x.v)), g.linka, 'všechny')} <label class="jrgl">čísla <input id="jrgCislo" placeholder="47xx, 4700-4799" value="${esc(g.cislo)}" style="width:150px"></label> <select id="jrgPruj" aria-label="průjezdné vlaky"><option value="">průjezdné i ostatní</option><option value="jen" ${g.pr === 'jen' ? 'selected' : ''}>jen průjezdné</option><option value="bez" ${g.pr === 'bez' ? 'selected' : ''}>bez průjezdných</option></select> <span id="jrgPocet" style="display:inline-block;min-width:80px">${all.filter(jrGrpMatch).length} vlaků</span> <button class="small" data-jrg="on">Zaškrtnout</button> <button class="small" data-jrg="off">Odškrtnout</button>${r.vyl ? `<span class="jrgl">Úsek NAD skupině: <select id="jrgNad0" aria-label="NAD od">${opts(r.ord.tam, r.vyl[0])}</select> – <select id="jrgNad1" aria-label="NAD do">${opts(r.ord.tam, r.vyl[1])}</select> <button class="small" data-jrg="nad">Nastavit</button></span>` : ''}<div class="note" style="flex-basis:100%;margin:0">Čísla: 47xx = čtyřmístná čísla začínající 47, 4700-4799 = rozsah, 47 = čísla začínající 47; víc řad oddělte čárkou.</div></div>`;
  $('#jrList').innerHTML = grp + tbl(r.tam, 'tam', `${r.a} → ${r.b}`) + (r.zpet ? tbl(r.zpet, 'zpet', `${r.b} → ${r.a}`) : '');
  $('#jrGo').disabled = !(r.tam.length || r.zpet?.length);
  jrCilFill();
}
/* Kam vložit (od 1.9.0): nové tabulky, nebo donačíst do tabulky v projektu */
function jrCilFill() {
  const t = P.smery.map((d, i) => [i, d]).filter(([, d]) => d.sloupce.length);
  $('#jrCilBox').hidden = !t.length || !JR_RES;
  if (!t.length || !JR_RES) return;
  const o = t.map(([i, d]) => `<option value="${i}">tabulky ${i + 1}: ${esc(headingText(d) || 'bez názvu')}</option>`).join('');
  for (const id of ['#jrCil', '#jrCilZ']) { const v = $(id).value || 'new'; $(id).innerHTML = `<option value="new">nové tabulky</option>${o}`; $(id).value = [...$(id).options].some(x => x.value === v) ? v : 'new'; }
  $('#jrCilZBox').hidden = !JR_RES.zpet?.length;
}
/* Donačtení vlaků do existující tabulky: časy se přiřadí stanicím tabulky podle názvu (v pásmu NAD podle „za stanici“),
   zastávky se nepřidávají. Vlak, jehož číslo už v tabulce je, se přeskočí. Vrátí {n, dup, chybi}. */
function jrMergeInto(dst, src) {
  const key = (b, z) => norm(b.typ === 'bus' ? (z.za || z.nazev) : z.nazev).replace(/ /g, '');
  const have = new Set(dst.sloupce.flatMap(c => c.spoje.filter(Boolean).map(s => s.cislo)).filter(Boolean));
  const out = { n: 0, dup: [], mimo: [], chybi: new Set() };
  for (const c of src.sloupce) {
    const cis = c.spoje.find(Boolean)?.cislo;
    if (cis && have.has(cis)) { out.dup.push(cis); continue; }
    // časy nového spoje podle stanice: zvlášť z pásma vlak a z pásma NAD
    const tv = new Map(), tb = new Map(); let sv = null, sb = null;
    src.pasma.forEach((b, bi) => { const s = c.spoje[bi]; if (!s) return; if (s.typ === 'bus') sb ||= s; else sv ||= s;
      for (const z of b.zastavky) { const v = s.casy[z.id]; if (v) (s.typ === 'bus' ? tb : tv).set(key(b, z), v); } });
    const used = new Set();
    const spoje = dst.pasma.map(b => {
      const bus = b.typ === 'bus', meta = bus ? (sb || sv) : (sv || sb); if (!meta) return null;
      const casy = {}; let n = 0;
      for (const z of b.zastavky) {
        const k = key(b, z); let v = bus ? (tb.get(k) ?? tv.get(k)) : (tv.get(k) ?? tb.get(k)); if (v == null) continue;
        if (bus) { v = v.replace(/^x/, ''); if (v.trim() === '|') continue; }
        casy[z.id] = v; used.add(k); if (v.trim() !== '|') n++;
      }
      if (n < 2) return null;
      return bus && meta.typ !== 'bus' ? { typ: 'bus', druh: '', cislo: meta.cislo, dopravce: meta.dopravce, znacky: 'bus', barva: '', casy } : { ...meta, casy };
    });
    for (const k of [...tv.keys(), ...tb.keys()]) if (!used.has(k)) { const nm = src.pasma.flatMap(b => b.zastavky.filter(z => key(b, z) === k).map(z => z.za || z.nazev))[0]; out.chybi.add(nm); }
    if (!spoje.some(Boolean)) { out.mimo.push(cis || '?'); continue; }
    const nc = { id: uid('c'), ze: c.ze, do: c.do, spoje };
    const k = colKey(dst, nc), at = dst.sloupce.findIndex(x => colKey(dst, x) > k);
    if (at < 0) dst.sloupce.push(nc); else dst.sloupce.splice(at, 0, nc);
    if (cis) have.add(cis); out.n++;
  }
  return out;
}
let JR_GRP = { druh: '', dopr: '', linka: '', cislo: '', pr: '' };
/* Číslo vlaku odpovídá řadě: „47xx“ (předpona a počet číslic), „4700-4799“ (rozsah), „47“ (předpona); víc řad čárkou */
function jrCisloMatch(c, pat) {
  return pat.split(/[,;]/).map(p => p.trim()).filter(Boolean).some(p => {
    let m = p.match(/^(\d+)\s*[-–]\s*(\d+)$/); if (m) return /^\d+$/.test(c) && +c >= +m[1] && +c <= +m[2];
    m = p.match(/^(\d*)([xX*]+)$/); if (m) return c.length === m[1].length + m[2].length && c.startsWith(m[1]);
    return c.startsWith(p);
  });
}
function jrGrpMatch(x) {
  const g = JR_GRP;
  if (g.druh && (x.v.d || '') !== g.druh) return false;
  if (g.dopr && (JR_RU[x.v.r] || JR_RU_CIZI[x.v.r] || 'kód ' + x.v.r) !== g.dopr) return false;
  if (g.linka && jrLinka(x.v) !== g.linka) return false;
  if (g.pr === 'jen' && !x.pruj) return false;
  if (g.pr === 'bez' && x.pruj) return false;
  return !g.cislo.trim() || jrCisloMatch(String(x.v.c || ''), g.cislo);
}
function jrGrpRead() { JR_GRP = { druh: $('#jrgDruh')?.value || '', dopr: $('#jrgDopr')?.value || '', linka: $('#jrgLinka')?.value || '', cislo: $('#jrgCislo')?.value || '', pr: $('#jrgPruj')?.value || '' }; }
$('#jrList').addEventListener('input', e => {
  if (!['jrgDruh', 'jrgDopr', 'jrgLinka', 'jrgCislo', 'jrgPruj'].includes(e.target.id) || !JR_RES) return;
  jrGrpRead(); $('#jrgPocet').textContent = [...JR_RES.tam, ...(JR_RES.zpet || [])].filter(jrGrpMatch).length + ' vlaků';
});
$('#jrList').addEventListener('click', e => {
  const k = e.target.dataset?.jrg; if (!k || !JR_RES) return;
  jrGrpRead();
  const sel = [...JR_RES.tam, ...(JR_RES.zpet || [])].filter(jrGrpMatch);
  if (k === 'on') sel.forEach(x => { x.off = false; });
  if (k === 'off') sel.forEach(x => { x.off = true; });
  if (k === 'nad') { const p = [$('#jrgNad0').value, $('#jrgNad1').value]; if (norm(p[0]) === norm(p[1])) { $('#jrStatus').innerHTML = '<b class="jrwarn">Úsek NAD: vyberte dvě různé stanice.</b>'; return; } sel.forEach(x => { x.vyl = p; if (!x.mode || x.mode === 'vyl') x.mode = 'vyl'; }); }
  jrRender();
  $('#jrStatus').textContent = k === 'nad' ? `Úsek NAD ${$('#jrgNad0').value} – ${$('#jrgNad1').value} nastaven ${sel.length} vlakům.` : `${k === 'on' ? 'Zaškrtnuto' : 'Odškrtnuto'} ${sel.length} vlaků.`;
});
$('#btnJr').onclick = async () => {
  const dlg = $('#jrDlg'); dlg.showModal();
  if (!$('#jrDen').value) $('#jrDen').value = P.meta.od || '';
  if (!JR) {
    $('#jrStatus').textContent = 'Načítám jízdní řády vlaků (asi 1–2 MB)…';
    const [j] = await Promise.all([loadJr(), loadKm()]);
    if (!j) { $('#jrStatus').textContent = 'Jízdní řády vlaků se nepodařilo načíst (soubor vlaky-jr.json). Zkuste to později.'; return; }
    $('#jrStanice').innerHTML = [...new Set(j.stanice.map(s => s[1]))].sort((x, y) => x.localeCompare(y, 'cs')).map(n => `<option value="${esc(n)}">`).join('');
  }
  if (!$('#jrDenDo').value && P.meta.do && P.meta.do !== $('#jrDen').value) $('#jrDenDo').value = P.meta.do;
  if (P.meta.nepretrzita) { $('#jrNepr').checked = true; if (!$('#jrCasOd').value && P.meta.casOd) $('#jrCasOd').value = P.meta.casOd; if (!$('#jrCasDo').value && P.meta.casDo) $('#jrCasDo').value = P.meta.casDo; }
  $('#jrDenDo').min = $('#jrDen').value;
  $('#jrStatus').textContent = `Data CIS JŘ (Ministerstvo dopravy, JŘ vlaků Správy železnic), stažena ${JR.vytvoreno.slice(0, 10).split('-').reverse().map(Number).join('. ')}.` + (JR.vlaky.some(v => v.b0 != null) ? ' Ve výchozím stavu se hledá podle ročního JŘ (bez pozdějších změn); přepnout lze v poli „Stav jízdního řádu“.' : '');
};
$('#jrCancel').onclick = () => { $('#jrDlg').close(); };
/* Vynulování okna předvyplnění (při „Vynulovat formulář“) */
function jrReset() {
  $('#jrStav').value = 'rocni'; $('#jrOdboc').checked = false; $('#jrPruj').checked = true; $('#jrPozn').checked = true; $('#jrBezNad').checked = false;
  for (const id of ['#jrOd', '#jrKam', '#jrPres', '#jrDen', '#jrDenDo', '#jrCasOd', '#jrCasDo', '#jrVOd', '#jrVDo']) $(id).value = ''; $('#jrNepr').checked = false;
  $('#jrZpet').checked = true; $('#jrCast').checked = true;
  JR_RES = null; jrRender(); $('#jrStatus').textContent = '';
}
$('#jrFind').onclick = () => {
  if (!JR) return;
  const a = $('#jrOd').value.trim(), b = $('#jrKam').value.trim(), den = $('#jrDen').value, denDo = $('#jrDenDo').value;
  const miss = [!a && 'Odkud', !b && 'Kam', !den && 'datum'].filter(Boolean);
  if (miss.length) { $('#jrStatus').textContent = 'Doplňte: ' + miss.join(', ') + '.'; return; }
  for (const s of [a, b, $('#jrPres').value.trim(), $('#jrVOd').value.trim(), $('#jrVDo').value.trim()]) if (s && !JR.byName.has(norm(s))) { $('#jrStatus').textContent = `Stanici „${s}“ v jízdních řádech vlaků nenacházím. Vyberte ji z nabídky.`; return; }
  const od = jrMin($('#jrCasOd').value), doo = jrMin($('#jrCasDo').value);
  const cast = $('#jrCast').checked, pres = $('#jrPres').value.trim(), vod = $('#jrVOd').value.trim(), vdo = $('#jrVDo').value.trim();
  if ((vod && !vdo) || (!vod && vdo)) { $('#jrStatus').textContent = 'Úsek výluky: vyplňte obě stanice (od i do), nebo nechte obě prázdné.'; return; }
  if (denDo && denDo < den) { jrChyba(`Datum do (${jrDMY(denDo)}) je dřív než datum od (${jrDMY(den)}). <button class="small" data-jrfix="data">Prohodit data</button>`); return; }
  const dates = jrDates(den, denDo);
  if (dates.length > 62) { jrChyba('Rozpětí dnů může být nejvýše 62 dnů. U delší výluky zadejte typický týden nebo ji rozdělte.'); return; }
  const [r0, r1] = JR.rozsah || [];
  if (r0 && (dates[0] < r0 || dates[dates.length - 1] > r1)) { jrChyba(`Jízdní řády vlaků v aplikaci platí od ${jrDMY(r0)} do ${jrDMY(r1)}. ${dates[0] > r1 || dates[dates.length - 1] < r0 ? 'Zadané datum' : 'Část zadaných dnů'} je mimo toto období${(dates[0] < r0 ? jrDays(dates[0], r0) : jrDays(r1, dates[dates.length - 1])) > 300 ? ' (není zadán špatný rok?)' : ''}. Zadejte dny v tomto období.`); return; }
  const neprer = $('#jrNepr').checked;
  if (neprer && dates.length === 1 && od != null && doo != null && doo < od) { jrChyba('Nepřetržitá výluka v jednom dni: čas konce je dřív než čas začátku. Vyplňte i Datum do, nebo zrušte volbu nepřetržité výluky (pak se hledá noční výluka přes půlnoc).'); return; }
  const stav = $('#jrStav').value, o = { dates, casOd: od, casDo: doo, cast, pres, odboc: $('#jrOdboc').checked, pruj: $('#jrPruj').checked, stav, neprer };
  JR_RES = { a, b, den, denDo: dates[dates.length - 1], dates, stav, pres, vyl: vod ? [vod, vdo] : null, tam: jrFind(a, b, o), zpet: $('#jrZpet').checked ? jrFind(b, a, o) : null };
  // stanice trasy v pořadí jízdy (pro volbu úseku NAD u vlaku)
  const ordN = (list, x, y) => { const o = list.length ? jrOrder(list).map(i => JR.stanice[i][1]) : []; if (!o.some(n => norm(n) === norm(x))) o.unshift(x); if (!o.some(n => norm(n) === norm(y))) o.push(y); return o; };
  JR_RES.ord = { tam: ordN(JR_RES.tam, a, b), zpet: JR_RES.zpet ? ordN(JR_RES.zpet, b, a) : [] };
  if (vod) for (const o of [JR_RES.ord.tam, JR_RES.ord.zpet]) for (const v of [vod, vdo]) if (o.length && !o.some(n => norm(n) === norm(v))) o.push(v);
  const n = JR_RES.tam.length + (JR_RES.zpet?.length || 0);
  const smer = n ? jrSmerProjektu(a, b, [vod, pres, vdo]) : null;
  $('#jrStatus').innerHTML = n ? `Nalezeno ${n} vlaků (${stav === 'rocni' ? 'podle ročního JŘ' : 'podle aktuálního stavu'}). Zkontrolujte seznam, nepotřebné vlaky odškrtněte, u každého zvolte, jak se vloží, a klikněte na „Vložit do projektu“.`
    + (!JR_RES.tam.length ? ` <b class="jrwarn">Ve směru ${esc(a)} → ${esc(b)} v zadané dny nejede žádný vlak, nalezené vlaky jedou opačně.</b> <button class="small" data-jrfix="smer">Prohodit Odkud a Kam</button>` : '')
    + (smer ? ` <b class="jrwarn">Pozor: zadaný směr ${esc(a)} → ${esc(b)} je opačný než základní směr tabulek v projektu (${esc(smer)}). Tabulka TAM by vznikla obráceně.</b> <button class="small" data-jrfix="smer">Otočit směr</button>` : '')
    : jrProcNic(a, b, o);
  if (!n) JR_RES = null;
  jrRender();
};
/* Chybové hlášení v okně: zvýrazněné, starý seznam vlaků zmizí (aby nešel omylem vložit) */
const jrDMY = iso => `${+iso.slice(8)}. ${+iso.slice(5, 7)}. ${iso.slice(0, 4)}`;
function jrChyba(html) { JR_RES = null; jrRender(); $('#jrStatus').innerHTML = `<b class="jrwarn">${html}</b>`; }
/* Proč se nenašel žádný vlak: jezdí vlaky mezi stanicemi vůbec? Jen opačně? Jen v jiné dny nebo čas? */
function jrProcNic(a, b, o) {
  const tam = jrPrimy(a, b, o.pres), zpet = jrPrimy(b, a, o.pres);
  if (!tam && zpet) return `<b class="jrwarn">Ve směru ${esc(a)} → ${esc(b)} nejede žádný přímý vlak, vlaky jezdí jen opačně (${esc(b)} → ${esc(a)}).</b> <button class="small" data-jrfix="smer">Prohodit Odkud a Kam</button>`;
  if (!tam) return `<b class="jrwarn">Mezi stanicemi ${esc(a)} a ${esc(b)} nejede žádný přímý vlak${o.pres ? ` přes ${esc(o.pres)}` : ''}.</b> Zkontrolujte stanice${o.pres ? ' a pole Přes' : ''}, případně zadejte kratší úsek na jedné trati.`;
  const casy = o.casOd != null || o.casDo != null;
  return `<b class="jrwarn">Mezi stanicemi vlaky jezdí, ale ne v zadané dny${casy ? ' a čas odjezdu' : ''}.</b> Zkontrolujte datum (${jrDMY(o.dates[0])}${o.dates.length > 1 ? ' – ' + jrDMY(o.dates[o.dates.length - 1]) : ''})${casy ? ', čas odjezdu od / do' : ''}${o.stav === 'aktualni' ? ' a zkuste stav „roční JŘ“ (v aktuálním stavu mohou být vlaky výlukou odřeknuté)' : ''}.`;
}
/* Počet vlaků, které (v kterýkoli den) jedou ze stanice a do stanice b, případně přes stanici pres */
function jrPrimy(a, b, pres) {
  const A = new Set(JR.byName.get(norm(a)) || []), B = new Set(JR.byName.get(norm(b)) || []), V = pres ? new Set(JR.byName.get(norm(pres)) || []) : null;
  let n = 0;
  for (const v of JR.vlaky) {
    const ia = v.z.findIndex(z => A.has(z[0])); if (ia < 0) continue;
    const ib = v.z.findIndex((z, i) => i > ia && B.has(z[0])); if (ib < 0) continue;
    if (V && !v.z.some((z, i) => i > ia && i < ib && V.has(z[0]))) continue;
    n++;
  }
  return n;
}
/* Je zadaný směr a → b opačný než základní směr projektu (první tabulka s vlastními zastávkami)? Vrátí popis základního směru, jinak null. */
function jrSmerProjektu(a, b, mezi) {
  const d = P.smery.find(s => !s.zrcadlo && s.sloupce.length && s.pasma.some(p => p.zastavky.length)); if (!d) return null;
  const k = s => norm(s).replace(/ /g, ''), names = d.pasma.flatMap(p => p.zastavky.map(z => k(z.za || z.nazev)));
  const idx = [a, ...mezi, b].filter(Boolean).map(s => names.indexOf(k(s))).filter(i => i >= 0);
  if (idx.length < 2) return null;
  let up = 0, down = 0; for (let i = 1; i < idx.length; i++) { if (idx[i] > idx[i - 1]) up++; else if (idx[i] < idx[i - 1]) down++; }
  if (down <= up) return null;
  const st = d.pasma.flatMap(p => p.zastavky);
  return `${st[0].nazev} → ${st[st.length - 1].nazev}`;
}
/* Tlačítka v hlášení: prohodit data / otočit směr a hledat znovu */
$('#jrStatus').addEventListener('click', e => {
  const f = e.target.dataset?.jrfix; if (!f) return;
  const sw = (x, y) => { const v = $(x).value; $(x).value = $(y).value; $(y).value = v; $(x).title = $(x).value; $(y).title = $(y).value; };
  if (f === 'data') sw('#jrDen', '#jrDenDo');
  if (f === 'smer') { sw('#jrOd', '#jrKam'); if ($('#jrVOd').value && $('#jrVDo').value) sw('#jrVOd', '#jrVDo'); }
  $('#jrFind').click();
});
/* V kalendáři „Datum do“ nejdou vybrat dny před „Datum od“ */
$('#jrDen').addEventListener('input', () => { $('#jrDenDo').min = $('#jrDen').value; });
$('#jrList').addEventListener('change', e => {
  const k = e.target.dataset.jr, m = e.target.dataset.jrm;
  if (k) { const [smer, i] = k.split(':'); JR_RES[smer][+i].off = !e.target.checked; }
  if (m) { const [smer, i] = m.split(':'); JR_RES[smer][+i].mode = e.target.value; }
  const nd = e.target.dataset.jrnad;
  if (nd) { const [smer, i, k] = nd.split(':'), x = JR_RES[smer][+i]; x.vyl = [...(x.vyl || JR_RES.vyl)]; x.vyl[+k] = e.target.value; if (norm(x.vyl[0]) === norm(JR_RES.vyl[0]) && norm(x.vyl[1]) === norm(JR_RES.vyl[1])) delete x.vyl; }
});
$('#jrGo').onclick = () => {
  const r = JR_RES; if (!r) return;
  const out = [], unknown = new Set(), warns = [];
  const extra = { used: new Set([...Object.keys(P.meta.znacky || {}), ...P.smery.flatMap(d => d.sloupce.flatMap(c => c.spoje.flatMap(s => String(s?.znacky || '').split(/\s+/))))]), byText: new Map(Object.entries(P.meta.znacky || {}).map(([k, t]) => [t, k])), def: {}, pozn: $('#jrPozn').checked, bezNad: $('#jrBezNad').checked, bezNadDrop: [] };
  const cile = $('#jrCilBox').hidden ? ['new', 'new'] : [$('#jrCil').value, $('#jrCilZ').value], merged = [];
  [[r.tam, r.a, r.b], [r.zpet, r.b, r.a]].forEach(([list, a, b], si) => {
    const sel = (list || []).filter(x => !x.off); if (!sel.length) return;
    const { d, unknown: u, warn: w } = jrDirection(sel, a, b, r.vyl, r.dates, extra); u.forEach(x => unknown.add(x)); if (w) warns.push(w);
    const dst = cile[si] !== 'new' && P.smery[+cile[si]];
    if (dst) merged.push([+cile[si], jrMergeInto(dst, d)]); else out.push(d);
  });
  if (Object.keys(extra.def).length) P.meta.znacky = { ...(P.meta.znacky || {}), ...extra.def };
  if (merged.length && !out.length) {
    $('#jrDlg').close(); JR_RES = null; jrRender(); cur = merged[0][0]; renderAll(); persist();
    msg(merged.map(([i, m]) => `Do tabulky ${i + 1} doplněno ${m.n} vlaků.` + (m.dup.length ? ` Přeskočeno (vlak už v tabulce je): ${m.dup.join(', ')}.` : '') + (m.mimo.length ? ` Vlaky bez společné stanice s tabulkou (nevloženy): ${m.mimo.join(', ')}.` : '') + (m.chybi.size ? ` Stanice, které tabulka nemá (časy se nevložily): ${[...m.chybi].join(', ')}.` : '')).join(' ') + (unknown.size ? ` U vlaků dopravce s kódem ${[...unknown].join(', ')} doplňte dopravce ručně.` : ''));
    return;
  }
  if (!out.length) return;
  const empty = P.smery.every(s => !s.sloupce.length);
  if (empty) { P.smery = out; cur = 0; } else { P.smery.push(...out); cur = P.smery.length - out.length; }
  if (!P.meta.trasa) P.meta.trasa = r.vyl ? `${r.vyl[0]} – ${r.vyl[1]}` : `${r.a} – ${r.b}`;
  if (!P.meta.od) P.meta.od = r.den;
  if (!P.meta.do) P.meta.do = r.denDo;
  $('#jrDlg').close(); JR_RES = null; jrRender();
  renderAll(); persist();
  msg((merged.length ? merged.map(([i, m]) => `Do tabulky ${i + 1} doplněno ${m.n} vlaků.` + (m.dup.length ? ` Přeskočeno: ${m.dup.join(', ')}.` : '') + (m.mimo.length ? ` Bez společné stanice: ${m.mimo.join(', ')}.` : '') + (m.chybi.size ? ` Stanice, které tabulka nemá: ${[...m.chybi].join(', ')}.` : '')).join(' ') + ' ' : '') + `Vloženo ${out.reduce((s, d) => s + d.sloupce.length, 0)} vlaků. ` + (r.vyl && !warns.length ? (extra.bezNad ? 'Pásmo NAD má zatím jen stanice úseku, bez spojů: doplňte je tlačítkem „Import z ASW JŘ…“ v záhlaví pásma NAD.' + (extra.bezNadDrop.length ? ` Vlaky jen s NAD (${[...new Set(extra.bezNadDrop)].join(', ')}) se nevložily, doplní je import z ASW.` : '') : 'V pásmu NAD jsou zatím názvy stanic a časy vlaků: přepište je na zastávky a časy autobusů.') : 'Označte úsek NAD: rozdělte pásmo nebo přidejte pásmo „náhradní autobusová doprava“.') + (warns.length ? ' ' + [...new Set(warns)].join(' ') : '') + (unknown.size ? ` U vlaků dopravce s kódem ${[...unknown].join(', ')} doplňte dopravce ručně.` : ''));
};


/* dlouhé názvy stanic: celý název i v bublině nad polem */
for (const id of ['#jrOd', '#jrKam', '#jrPres', '#jrVOd', '#jrVDo']) $(id).addEventListener('input', e => { e.target.title = e.target.value; });
