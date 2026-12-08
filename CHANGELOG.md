# Deník změn

Každá verze aplikace je tady zapsaná: co se změnilo, kterých modulů se změna týká (viz [MODULY.md](MODULY.md)),
jak dopadl test před/po a jak změnu vrátit. Číslo verze je v aplikaci pod nadpisem a v každém uloženém projektu (`meta.verzeAplikace`).

Číslování: oprava chyby zvýší poslední číslo (1.1.1), nová funkce prostřední (1.2.0), změna, kterou starší
uložené projekty nepřečtou, první (2.0.0). Každá verze je v historii GitHubu označená commitem uvedeným u verze
(značky `vX.Y.Z` z pracovního prostředí Claude nejdou nahrát, proto se návrat řídí číslem commitu).
Denní aktualizace dat (JŘ vlaků, zastávky) se sem nepíšou, jsou v historii GitHubu.

## 1.2.0 – 2026-12-09

### Přidáno
- Předvyplnění z JŘ vlaků: přepínač **Stav jízdního řádu** – *roční JŘ* (výchozí; jízdní řád od změny JŘ bez pozdějších změn) nebo *aktuální stav* (se všemi zveřejněnými změnami). V ročním JŘ se u vlaku, který je v zadané dny podle aktuálního stavu odřeknutý nebo změněný, ukáže upozornění.
- Předvyplnění: **rozpětí dnů** (Datum od – Datum do, nejvýše 62 dnů). Vlaky, které nejedou každý den, dostanou značku dnů provozu (⚒, †, 1–7), nepravidelné dny vlastní značku 90, 91 … s výčtem dnů ve vysvětlivkách. Stejný vlak ve více kalendářních variantách je jeden sloupec.
- Předvyplnění: volba **i vlaky, které na trasu přijíždějí nebo z ní odbočují** (např. HK – Trutnov: R Pardubice – Liberec, Os HK – Meziměstí), v seznamu označené.
- Předvyplnění: u každého vlaku volba **Vložit jako**: vlak, ve výluce NAD / NAD celá trasa / jen vlak (bez NAD).
- Předvyplnění: **linka** (R10, V4, S1 …) a **značky vlaku** (1.2., vozík, kolo, R, Wi-Fi …) z CIS JŘ se vyplní do všech pásem vlaku.
- Editor: řádek **Linka** u spoje (tiskne se v hlavičce nad značkami, uloží se i do CSV/Excelu jako `#linka`).
- Editor: číslo, druh, linka, značky, dopravce a „tabule“ vlaku se při úpravě přenesou do ostatních pásem téhož vlaku (jen tam, kde byla stejná hodnota).
- Editor + výstup: u zastávek NAD pole **za stanici**; pod poslední tabulkou se tiskne **seznam náhradních zastávek** (stanice vlaku → zastávka NAD, stanice bez náhradní zastávky „není obsluhována“). Lze vypnout zaškrtávátkem pod poznámkou.

### Opraveno
- Data JŘ vlaků: zrušení jízdy (zprávy CIS JŘ o zrušení dnů) se dosud nepromítala, protože nesou datum v jiném poli. Aktuální stav teď odřeknuté vlaky opravdu vynechá (při prvním běhu 3 441 zrušení).

### Data (`nastroje/vlaky.py`, `nastroje/linky.py`)
- `vlaky-jr.json` nově u vlaku: `b0` = dny podle ročního JŘ (jen když se liší od aktuálního stavu), `l` = kód linky, `p` = poznámky (značky) s úsekem; `linky` = převod kódu linky na značku podle číselníku SŽ „Popis datové komunikace IS KADR – Doplněk číselníky“ (321 linek).

### Dotčené moduly
- M6 CIS JŘ (`80-cisjr.js`, `nastroje/vlaky.py`, nový `nastroje/linky.py`, `.github/workflows/vlaky.yml`)
- M5 Sazba (`20-sazba.js`: linka v hlavičce, seznam náhradních zastávek) – komplexní test
- M4 Editor (`40-editor.js`), M3 Soubory/CSV (`10-csv.js`), značky (`70-znacky-zastavky.js`), `src/app.html`

### Testy (před = verze 1.1.0, po = 1.2.0)
- T-ČD 38 PDF + 12 nových PDF ČD, T-Dopravci 15 PDF, T-Organizátoři 40 PDF: import 105 z 105 souborů beze změny (časy, čísla, platnost, druh).
- T-Výstup: 180 stran z 180 bajt po bajtu stejných (seznam náhradních zastávek se u importu z PDF netiskne, dokud se nevyplní „za stanici“).
- T-Editor: 19 z 19 scénářů OK.
- T-CIS (nová sada, `testy/t-cis.js`, zmrazená data 8. 12. 2026): 14 z 14 OK. HK hl. n. → Trutnov hl. n. 12. 1. 2027: 16 přímých + 3 po části úseku jako dřív, nově 35 přijíždějících / odbočujících; Pardubice → HK 40 vlaků; Praha hl. n. → Kolín 13. 12. 2026: roční JŘ 139 vlaků, aktuální stav 134 (5 odřeknutých je v ročním JŘ označeno).

### Návrat
- celá verze: vrátit kód na commit `0670d04` (verze 1.1.0); data `vlaky-jr.json` se při dalším denním běhu přegenerují starým `nastroje/vlaky.py` (aplikace 1.1.0 nová pole v datech ignoruje)
- jen seznam náhradních zastávek: zaškrtávátko pod poznámkou (bez zásahu do kódu)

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
- celá verze: vrátit kód na commit `f8d40c3` (verze 1.0.0, stav 8. 12. 2026 před touto změnou); verze 1.1.0 = commit `0670d04`
- jen import: vrátit soubor `src/app/60-import-pdf.js` z verze 1.1.0 na stav po rozdělení (commit „Vlna 0“) a sestavit `python3 build.py`

## 1.0.0 – 2026-12-06
Výchozí stav před zavedením deníku (PR #2–#12): import PDF, předvyplnění z CIS JŘ, našeptávač zastávek NAD, loga dopravců, návod.
