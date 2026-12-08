# Výlukové jízdní řády

**Návod pro uživatele: [NAVOD.md](NAVOD.md)** (v aplikaci tlačítko „Návod“, stránka `navod.html`) · **Deník změn: [CHANGELOG.md](CHANGELOG.md)** · Moduly a testy: [MODULY.md](MODULY.md), [testy/README.md](testy/README.md)

Pilotní projekt: otevřená webová aplikace pro sjednocené výlukové jízdní řády s NAD ve vizuálu Správy železnic. Vychází z veřejně dostupných podkladů.

Webová aplikace, která běží celá v prohlížeči (bez serveru). Sloučí podklady více dopravců
do jednoho sloupcového výlukového JŘ a vydá PDF A4 nebo A3 (přepínač v záhlaví) ve vizuálu Správy železnic podle vzoru odboru komunikace.

## Soubory

| Soubor | Co to je |
| --- | --- |
| `index.html` | Aplikace (běží na GitHub Pages, nebo ji otevřete dvojklikem v prohlížeči Edge, Chrome či Firefox). Pro import XLSX a export PDF je potřeba internet (knihovny SheetJS a jsPDF z cdnjs). |
| `ukazky/ukazka-vylukovy-jr-A4.pdf` | Ukázkový výstup (vektorové PDF A4) z ukázkových dat podle vzoru SŽ. |
| `ukazky/ukazka-cd-pardubice-trutnov.csv` | Ukázková data ve formátu šablony pro dopravce. |
| `src/` | Zdrojové kódy: `app.html` (rozhraní), `app/*.js` (logika a sazba rozdělená do modulů, viz [MODULY.md](MODULY.md)), `tpl.js` (šablona stránky SŽ jako SVG), `data.js` (číselník 2 768 stanic s čísly tratí a 21 dopravců s kontakty podle KJŘ 2027), `logo.js` (logo ČD ze vzoru), `loga/` (loga dalších dopravců + `zdroje.json` s přiřazením ke zkratkám a odkazem na zdroj). |

## Jak to funguje

1. Vyplňte údaje výluky (platnost, trasa, text nad tabulkou, poznámka pod tabulkou) a dopravce (zkratka, název, kontakt, logo).
2. Tlačítkem **Šablona pro dopravce** stáhněte XLSX šablonu předvyplněnou zastávkami. Dopravce vyplní spoje.
3. **Otevřít nebo importovat** načte vyplněnou šablonu (CSV/XLSX). Spoje se zařadí podle času mezi existující spoje, zastávky se spárují podle názvu.
4. Zkontrolujte a upravte tabulku v editoru; náhled A4 se překresluje průběžně.
5. **Stáhnout PDF (A4)** vytvoří PDF k tisku (300 dpi). V samostatné verzi je i **Tisk**, který dá vektorové PDF přes „Uložit jako PDF“.
6. **Uložit projekt** uloží vše do souboru JSON, který lze poslat e-mailem nebo uložit do SharePointu a později znovu otevřít.

## Import PDF od dopravců

Tlačítko „Otevřít nebo importovat“ přijme i PDF (lze vybrat více souborů od různých dopravců najednou). PDF se čte v prohlížeči knihovnou PDF.js; z textové vrstvy se poskládají stanice, čísla spojů a časy. Dopravce se odhadne podle názvu v PDF, směr TAM/ZPĚT podle pořadí stanic. Před převzetím jde vše opravit, řádky a sloupce vynechat. Spoje se sloučí do zvoleného směru a pásma a seřadí podle času. Naskenované PDF (bez textu) převést nelze.

## Našeptávač zastávek NAD

V pásmu náhradní autobusové dopravy se po napsání dvou písmen nabídnou zastávky z celostátního seznamu zastávek CIS JŘ (Ministerstvo dopravy, https://portal.cisjr.cz/pub/seznamy/zastavky.csv). Hledá se bez ohledu na diakritiku, slovo „nádr“ najde i zastávky „žel.st.“. Nabídka je nepovinná, název lze vždy napsat nebo upravit ručně.

Seznam je v souboru `zastavky-bus.json`. Každé úterý ráno ho GitHub Action (`.github/workflows/zastavky.yml`) stáhne znovu a převede skriptem `nastroje/zastavky.py`; ručně lze spustit v záložce Actions → „Aktualizace seznamu zastávek CIS JŘ“ → Run workflow. Při otevření aplikace přímo ze souboru (bez webu) se nabídka nezobrazí.

## Formát šablony (CSV/XLSX, jeden list = jeden směr)

- Sloupce: `pasmo;km;zastavka;spoj 1;spoj 2;…`. Každý sloupec vpravo je jeden spoj (vlak nebo autobus NAD).
- `pasmo` = `vlak` nebo `bus`; změna hodnoty začíná nové pásmo (vlak před výlukou, NAD, vlak za výlukou).
- Řádky se zastávkou začínající `#` jsou vlastnosti: `#smer` (nadpis tabulky odkud - kam), `#trat` (číslo tratě v nadpisu), `#ze_stanice`, `#do_stanice`, `#dopravce`, `#typ`, `#druh` (vlak: Os, Sp, R, …; autobus: označení spoje podle dopravce, např. P, J, Z), `#cislo`, `#znacky`, `#tabule` (ano = spoj se vypisuje na informační tabuli, v hlavičce spoje šedé kolečko), `#barva` (barva čísla a časů), `#cara` (barva svislé čáry linky NAD), `#poznamka` (vlastní poznámka pod tabulkou směru).
- Časy `8:05`, na znamení `x8:47`, projíždí `|`. Hvězdička před názvem = tučně, vykřičník = zastávka NAD (červeně), přestupní tratě v hranatých závorkách za názvem, např. `*Jaroměř [030, 031]`.
- Značky podle podkladu SŽ „Obecné poznámky KJŘ“ (symboly jsou obrysy z písma KJŘ, soubor `src/znacky.js`): `1.2.`, `1.`, `2.`, `luzko`, `lehatko`, `vagon`, `auta`, `hist`, `vozik`, `vozik!`, `R` (místenka možná), `[R]` (povinná rezervace), `kufr`, `kufrR`, `[kufrR]`, `kolo`, `koloR`, `[koloR]`, `bezkol`, `restaurace`, `obcerstveni`, `bistro`, `zasuvka`, `wifi`, `portal`, `kino`, `D` (oddíl pro cestující s dětmi), `damy`, `ticho`, `bezWC`, `samoobsluha`, `nastup`, `sleva`, `IDS`, `bus`, `neceka`; dny provozu `prac`, `†`, `1`–`7`. V aplikaci se vybírají klepnutím do pole Značky. Vlastní značky s popisem (např. `a` = nejede 24. 12.) se ukládají v projektu a tisknou ve vysvětlivkách.

## Tabulky, poznámky a loga

- Nový projekt má dvě tabulky: Směr TAM a Směr ZPĚT. Směr ZPĚT přebírá zastávky v obráceném pořadí, dokud v něm zastávky neupravíte ručně. Obě tabulky se tisknou na stejnou stranu, pokud se vejdou.
- Nad každou tabulkou je nadpis jako v knižním JŘ: ikona směru, číslo tratě a „odkud - kam“. Prázdný nadpis = první a poslední stanice.
- Poznámka pod tabulkou je ve výchozím stavu společná pro všechny směry; u směru ji lze rozvázat a napsat vlastní.
- Loga: aplikace má vestavěná loga 13 dopravců (ČD, ARRIVA, AŽD, Die Länderbahn, Gepard Express, Gerhát Train, GW Train Regio, Leo Express včetně LEB a LET, OÚD, Railway Capital, RegioJet včetně RJ ÚK, Východočeská dráha, Zubačka). Logo se doplní samo, jakmile dopravce vyberete ze seznamu, napíšete jeho zkratku nebo název, importujete jeho data nebo otevřete projekt. Tlačítko „Bez loga“ logo u dopravce vypne, „Logo zpět“ ho vrátí. Logo nahrané ručně má přednost a prohlížeč si ho zapamatuje. Pořadí log vpravo nahoře odpovídá pořadí dopravců (šipky ▲▼); pro tři a více dopravců se loga skládají do řádků tak, aby byla co největší a stejně vysoká.
- Po otevření aplikace je formulář vždy prázdný; „Ukázka“ načte ukázková data, „Obnovit rozpracovaný“ vrátí poslední práci z tohoto prohlížeče, „Vynulovat formulář“ začne znovu.

## Barvy a formát

- Barvy jsou převzaté ze vzoru (PDF/X-1, CMYK) převodem profilem Coated FOGRA39, stejně jako je zobrazí Acrobat: modrá SŽ C100 M65 Y0 K60 = `#002C58`, oranžová C0 M70 Y100 K0 = `#EC6707`, šedé podbarvení řádků `#E4E5E5`, červená NAD `#E52121`, linky J `#2A3E91`, Z `#25A951`.
- Svislé čáry linek NAD mají jako ve vzoru vlastní barvy (barevné pruhování): R střídá červenou, oranžovou, růžovou a žlutooranžovou, J modrou a fialovou, P červenou. Barvu lze u každého spoje změnit.
- Tabulka má vždy 15 sloupců pevné šířky; další spoje se sází do další tabulky pod ní, případně na další stranu. Písmo se počtem spojů nemění.
- A3 má stejnou hustotu tabulky jako vzor (písmo cca 7 pt). A4 je stejná stránka zmenšená na 70,7 %; tabulka má relativně větší písmo, aby vytištěná měla cca 6 pt.

## Omezení prototypu

- Grafika stránky (titulek, ikony, úvodní text, patička, QR kód) je převzatá vektorově ze vzoru odboru komunikace. Písmo Verdana a Arial bere aplikace ze systému (Windows je má).
- Export PDF v prohlížeči je rastrový 300 dpi; vektorové PDF dává tisk ze samostatné verze.
- Zatím bez účtů, schvalování a AI převodu PDF dopravců (etapy 2 a 3 podle zadání).
- Data se ukládají jen do souboru projektu a do prohlížeče uživatele.

## Úpravy

Zdrojové kódy jsou v `src/`. Po úpravě spusťte `python3 build.py`, který z nich sestaví `index.html`.

Nové logo dopravce: vložte soubor (SVG, PNG nebo JPG) do `src/loga/`, doplňte řádek do `src/loga/zdroje.json` (soubor, zkratky dopravce podle číselníku KJŘ, zdroj) a spusťte `python3 build.py`.

## Licence

Kód je pod licencí EUPL-1.2 (soubor `LICENSE`). Logo a vizuální identita SŽ a loga dopravců nejsou součástí otevřené licence. Loga dopravců jsou ochranné známky svých vlastníků; v aplikaci slouží jen k označení dopravce na výlukovém jízdním řádu. Zdroj každého loga je v `src/loga/zdroje.json`.
