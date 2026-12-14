# Moduly aplikace a testy, které k nim patří

Logika aplikace je v `src/app/`. Soubory se při sestavení (`python3 build.py`) spojí podle čísla v názvu do `index.html`.
Při chybě nebo návratu zpět se dá vrátit jen jeden soubor (modul). Sady testů viz [testy/README.md](testy/README.md).

| Modul | Soubor | Co obsahuje | Sady testů |
| --- | --- | --- | --- |
| M0 Základ | `00-zaklad.js` | konstanty sazby, pomocné funkce, ukázková data, stav projektu, ukládání do prohlížeče | komplexní |
| M3 CSV/XLSX | `10-csv.js` | import a export šablony dopravce, sloučení směrů | T-Editor |
| M5 Sazba | `20-sazba.js` | stránka ve vizuálu SŽ: záhlaví, tabulky, pásma, vysvětlivky, loga, náhled | T-Výstup, T-ČD |
| M4 Formulář | `30-formular.js` | údaje výluky, dopravci | T-Editor |
| M4 Editor | `40-editor.js` | editor tabulky (pásma, zastávky, spoje, posuvníky, časy spoje: kopie s posunem a dopočet), nový projekt, ukázka | T-Editor |
| M3 Soubory | `50-soubory.js` | otevření, uložení projektu, šablona, export XLSX | T-Editor |
| M1+M2 Import PDF | `60-import-pdf.js` | jádro (`pdfLines`, `pdfTables`) a pravidla (`pdfCleanName`, `pdfValidity`, `pdfMeta`, dopravce, směr), dialog importu | T-ČD, T-Dopravci, T-Organizátoři, T-Výstup |
| M5 Výstup PDF | `65-vystup-pdf.js` | převod stran na PDF A4/A3, tisk | kouřový test |
| M4 Značky, našeptávač | `70-znacky-zastavky.js` | výběr značek JŘ, našeptávač zastávek NAD | T-Editor |
| M6 CIS JŘ | `80-cisjr.js` + `nastroje/vlaky.py`, `nastroje/linky.py` | předvyplnění tabulky z JŘ vlaků (roční JŘ / aktuální stav, rozpětí dnů, linka, značky, průjezdné vlaky, skupiny, úsek NAD na vlak, donačtení do tabulky, skupina podle dopravce a linky, pásmo NAD bez spojů, km do hotové tabulky) | T-CIS, T-VlnaB, T-1.10 |
| M8 ASW JŘ | `85-asw.js` | import NAD z exportů ASW JŘ (tam, zpět, celkový), párování s vlaky podle čísla | T-ASW |
| M7 Vzhled | `90-vzhled.js` | číslo verze, tmavý režim, tlačítko Poslat připomínku | kouřový test, T-ASW |
| Start | `99-start.js` | první vykreslení | kouřový test |

Sdílené části, po jejichž změně je vždy potřeba komplexní test: `pdfLines`/`pdfTables` (M1), `buildPages`/`drawBlock` (M5), formát projektu (M0).
