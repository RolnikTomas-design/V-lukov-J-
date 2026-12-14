/* ============ Vzhled aplikace a verze ============
   Verze aplikace: zvyšuje se s každou změnou podle CHANGELOG.md (oprava 1.1.x, nová funkce 1.x.0). */
const VERZE = '1.10.0';
$('#appVer').textContent = 'verze ' + VERZE;
/* Tmavý režim: Automaticky (podle systému) / Světlý / Tmavý; volba se pamatuje v prohlížeči.
   Náhled stránky a PDF zůstávají vždy bílé (tisk). */
function setTheme(v) {
  if (v === 'light' || v === 'dark') document.documentElement.dataset.theme = v; else { v = 'auto'; delete document.documentElement.dataset.theme; }
  try { localStorage.setItem('vjr-vzhled', v); } catch (e) { }
  document.querySelectorAll('[data-theme-set]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.themeSet === v)));
}
document.querySelectorAll('[data-theme-set]').forEach(b => b.addEventListener('click', () => setTheme(b.dataset.themeSet)));
{ let v = 'auto'; try { v = localStorage.getItem('vjr-vzhled') || 'auto'; } catch (e) { } setTheme(v); }


/* Připomínky testerů (od 1.8.0): e-mail s pevným začátkem předmětu „[VJŘ připomínka]“ (pro pravidlo v poště), verzí a trasou.
   Přílohu e-mailový odkaz vložit neumí, proto se projekt zároveň nabídne k uložení. */
const PRIPOMINKY = 'Rolnik@spravazeleznic.cz';
function pripominkaUrl() {
  const m = P.meta, trasa = String(m.trasa || '').trim();
  const predmet = `[VJŘ připomínka] v${VERZE}${trasa ? ' – ' + trasa : ''}`;
  const maData = P.smery.some(d => d.sloupce.length);
  const telo = [`Verze aplikace: ${VERZE}`, `Prohlížeč: ${navigator.userAgent}`, `Datum: ${new Date().toLocaleString('cs-CZ')}`,
    ...(m.rov ? [`ROV: ${m.rov}${m.etapa ? ' ' + m.etapa : ''}`] : []), ...(trasa ? [`Výluka: ${trasa}${m.od ? ', ' + dateRange(m.od, m.do) : ''}`] : []),
    '', 'Popis připomínky nebo podnětu (co jste dělali, co se stalo, co jste čekali):', '', '',
    maData ? 'Přiložte prosím uložený soubor projektu (.json), který se právě stáhl.' : ''].join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return `mailto:${PRIPOMINKY}?subject=${encodeURIComponent(predmet)}&body=${encodeURIComponent(telo)}`;
}
$('#btnPripominka').onclick = async () => {
  const url = pripominkaUrl();
  if (P.smery.some(d => d.sloupce.length)) { P.meta.verzeAplikace = VERZE; await saveFile(rovName() ? `${rovName()}-pripominka.json` : `vyluka-${slug(P.meta.trasa)}-pripominka.json`, JSON.stringify(P, null, 1), 'application/json'); }
  location.href = url;
};
