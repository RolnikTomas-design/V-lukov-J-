/* ============ Vzhled aplikace a verze ============
   Verze aplikace: zvyšuje se s každou změnou podle CHANGELOG.md (oprava 1.1.x, nová funkce 1.x.0). */
const VERZE = '1.4.0';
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

