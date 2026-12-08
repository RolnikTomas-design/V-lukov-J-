# Deník změn

Každá verze aplikace je tady zapsaná: co se změnilo, kterých modulů se změna týká (viz [MODULY.md](MODULY.md)),
jak dopadl test před/po a jak změnu vrátit. Číslo verze je v aplikaci pod nadpisem a v každém uloženém projektu (`meta.verzeAplikace`).

Číslování: oprava chyby zvýší poslední číslo (1.1.1), nová funkce prostřední (1.2.0), změna, kterou starší
uložené projekty nepřečtou, první (2.0.0). Každá verze má na GitHubu značku (tag) `vX.Y.Z`.
Denní aktualizace dat (JŘ vlaků, zastávky) se sem nepíšou, jsou v historii GitHubu.

## 1.1.0 – 2026-12-08

### Změněno
- Vlna 0: logika aplikace rozdělená z jednoho souboru `src/app.js` do 11 modulů v `src/app/` (sestavená aplikace byla po rozdělení bajt po bajtu stejná). Číslo verze v záhlaví a v uloženém projektu. Deník změn, mapa modulů, testy v repozitáři (`testy/`).
- Import: JŘ z Excelu se dvěma sloupci km a zónami „1-2-10-19“ (KODIS S8, ČD Ostravsko) se načte (dřív 18 časů, nově 237 a čísla vlaků).
- Import: druh vlaku u prvního sloupce („Sp 3361“ těsně u okraje tabulky) se načte (u 67 spojů ve všech sadách).
- Import: z názvů stanic pryč označení linek a čísla navazujících linek („S41 Brno“, „xS41 Ivančice“, „U13 Most“, „Benešov nad Ploučnicí 331, 4062 o“, „Krnov, žel. st.310“).
- Import: platnost u JŘ, který má na každé straně jiné datum (DÚK L2 Děčín – Česká Lípa: 1. 12. → 1.–12. 12.).
- Editor: posuvník spojů v záhlaví každého pásma a plovoucí posuvník u spodního okraje okna; posuvníky jsou vidět i na Macu.
- Editor: ▲ ▼ posun zastávky, + vložení zastávky pod vybranou.
- Editor: „smazat časy“ spoje v jednom pásmu (s potvrzením).
- Vzhled: přepínač Auto / světlý / tmavý režim.
- Návod: nové odstavce a obrázky 08-pasma-zastavky.png, 09-vzhled.png.

### Dotčené moduly
- M1+M2 Import PDF (`60-import-pdf.js`: `pdfLines`, `pdfTables`, `pdfCleanName`, `pdfMeta`) – komplexní test
- M4 Editor (`40-editor.js`), M3 Soubory (`50-soubory.js`), M7 Vzhled (`90-vzhled.js`), `src/app.html`, `build.py`

### Testy (před = verze 1.0.0, po = 1.1.0)
- T-ČD 38 PDF: časy 12 013 → 12 013, čísla spojů 1 615 → 1 615, platnost 38 → 38, beze zhoršení; druh vlaku u 17 spojů navíc.
- Nová PDF ČD (12): časy a čísla beze změny; druh u 8 spojů navíc.
- T-Dopravci 15 PDF: časy a čísla beze změny; druh vlaku u 12 spojů Arrivy navíc.
- T-Organizátoři 40 PDF: časy 14 968 → 15 187, čísla 1 534 → 1 550 (KODIS), platnost DÚK L2 opravena, druh u 30 spojů navíc, beze zhoršení.
- T-Výstup: 135 stran beze změny, 45 stran jiných jen u 29 PDF, kde se změnil import (výše).
- T-Editor: 19 z 19 scénářů OK.

### Návrat
- celá verze: vrátit kód na značku `v1.0.0` (stav 8. 12. 2026 před touto změnou)
- jen import: vrátit soubor `src/app/60-import-pdf.js` z verze 1.1.0 na stav po rozdělení (commit „Vlna 0“) a sestavit `python3 build.py`

## 1.0.0 – 2026-12-06
Výchozí stav před zavedením deníku (PR #2–#12): import PDF, předvyplnění z CIS JŘ, našeptávač zastávek NAD, loga dopravců, návod.
