# Deník změn

Každá verze aplikace je tady zapsaná: co se změnilo, kterých modulů se změna týká (viz [MODULY.md](MODULY.md)),
jak dopadl test před/po a jak změnu vrátit. Číslo verze je v aplikaci pod nadpisem a v každém uloženém projektu (`meta.verzeAplikace`).

Číslování: oprava chyby zvýší poslední číslo (1.1.1), nová funkce prostřední (1.2.0), změna, kterou starší
uložené projekty nepřečtou, první (2.0.0). Každá verze je v historii GitHubu označená commitem uvedeným u verze
(značky `vX.Y.Z` z pracovního prostředí Claude nejdou nahrát, proto se návrat řídí číslem commitu).
Denní aktualizace dat (JŘ vlaků, zastávky) se sem nepíšou, jsou v historii GitHubu.

## 1.11.0 – 2026-12-14

### Přidáno
- **Tlačítko „Import z ASW JŘ…“ v záhlaví pásma NAD** (přání uživatele: import u pásma NAD je intuitivnější než přes horní lištu). Vybere exporty ASW (.xlsx, víc souborů najednou) a otevře stejné kontrolní okno jako dosud; jiný soubor než export ASW ohlásí. Import přes „Otevřít nebo importovat“ funguje dál. Hlášení po předvyplnění s volbou „Pásmo NAD nevyplňovat“ odkazuje na nové tlačítko.
- Návod: nová podkapitola „Spoje NAD z exportu ASW JŘ“ (kapitola 5).

### Dotčené moduly
- M4 Editor (`40-editor.js`: tlačítko v záhlaví pásma), `85-asw.js` (výběr souborů), M6 (`80-cisjr.js`: text hlášení), `app.html`.

### Testy (před = 1.10.0, po = 1.11.0)
- Import 135 PDF a výstup: beze změny proti 1.10.0.
- T-Editor 30/30, T-CIS 24/24, T-ASW 17/17, T-VlnaB 19/19, T-1.10 20/20 (nově: tlačítko jen u pásma NAD, hlášení u jiného souboru, import ASW tlačítkem do prázdného pásma NAD).

### Návrat
- celá verze: vrátit kód na commit `b7c6371` (verze 1.10.0)

## 1.10.0 – 2026-12-14

### Přidáno
- **Skupina vlaků: dopravce a linka.** V seznamu nalezených vlaků jsou vedle druhu a číselné řady nabídky Dopravce a Linka (např. jen vlaky Leo Express nebo jen linka R9). Pole číselné řady má nápovědu přímo v poli, počet vlaků ve skupině má pevnou šířku (lišta se při změně neposouvá).
- **Kopie s posunem čísluje spoje po řadě**: kopie dostane číslo zvýšené o krok (výchozí 2: 305504 → 305506 → 305508), u všech spojů ve sloupci (vlak i bus). Krok lze změnit, 0 = čísla ponechat.
- **Pásmo NAD nevyplňovat**: volba v okně předvyplnění. Pásmo NAD se vytvoří jen se stanicemi úseku výluky, bez autobusů; spoje NAD se doplní v dalším kroku importem exportu z ASW JŘ (spárují se s vlaky podle čísla). Vlaky, které by měly jen NAD (celá trasa), se v tom případě nevloží a hlášení je vypíše.
- **„--“ = ⇔**: v poli linky u směru (a v poli „text za směrem“) a v poli tratí u stanice se dvě krátké pomlčky hned změní na šipku ⇔ (Word: Symbol, znak 219 / F0DB), např. „S5 Praha ⇔ Kladno“. Starší projekty s „--“ se tisknou také se šipkou.
- **Tlačítko „km“ u pásma vlaku**: doplní km polohu stanic z traťových tabulek KJŘ do hotové tabulky (podle čísla tratě pásma, jinak tratě s nejvíc stanicemi). Přepíše km u nalezených stanic, ostatní nechá a vypíše je.

### Změněno
- **Řádek pod nadpisem výstupu**: když se místo / trasa výluky nevejde vedle data (a času) v plné velikosti, píše se na samostatný řádek pod datum ve stejném písmu 20 pt místo zmenšování. Úvodní text a tabulka se posunou o řádek níž. Také dlouhé datum se už nezmenšuje.
- **Čitelnost polí**: názvy stanic a zastávek a pole tratí v tabulce mají šířku podle nejdelšího textu (ukotvené sloupce nejvýš ~75 % šířky tabulky, zbytek zůstane pro časy; v úzkém okně vedle náhledu mají přednost časy, celé názvy jsou vidět s tabulkou na celou šířku – „Náhled v novém okně“), pole času je širší (x10:47), dopravce má na název a kontakt celou šířku, kratší nápovědy v polích (ROV „35001“, etapa „A1“, „trať“, „zastávka NAD“). Pole, ve kterém se text nevejde (hodnota, nápověda nebo vybraná položka nabídky), ukáže po najetí myší celý text v bublině. Okno předvyplnění je širší (1280 px), nabídky úseku NAD bez zkracování.
- **Km poloha**: traťové tabulky se stahují i podle čísla tratě (stránky ČD na některé tratě neodkazují): přibylo 17 tratí, mj. 041 Hradec Králové – Jičín – Turnov, 320, 330. Trať 091 Praha-Hostivař – Kralupy nad Vltavou (web ČD ji nevydává) je ze složky traťových tabulek KJŘ 2027, kterou dodal uživatel; tratě jiného provozovatele dráhy (313, PKP CARGO INTERNATIONAL) se už také přečtou. Celkem 197 tratí, chybí jen 082 (tabulka „tam a zpět“ se 2 stanicemi). Měsíční aktualizace ponechá tratě, které se nestáhnou. Km z tratě, na které leží jen 1–2 stanice trasy, se už nedoplní (dřív u ROV 53014 km Hradce Králové a Turnova z trati 030).

### Dotčené moduly
- M6 CIS JŘ (`80-cisjr.js`: skupiny dopravce/linka, pásmo NAD bez spojů, km jen z tratě trasy, `kmFillBand`), M4 Editor (`40-editor.js`: čísla kopií, „--“, km, šířky polí), M1 Základ (`00-zaklad.js`: `dashArrow`), M2 Sazba (`20-sazba.js`: `headerGeom`, šipka v linkách a tratích), M7 (`99-start.js`: bublina s celým textem), `app.html`, `km-trati.json`, `nastroje/km-stahnout.sh`.

### Testy (před = verze 1.9.0, po = 1.10.0)
- Import 135 PDF: 135 beze změny.
- T-Výstup: 102 stran beze změny, 139 stran jiných – všechny kvůli řádku pod nadpisem (trasa na samostatném řádku, dřív zmenšené písmo nebo trasa přes ikonu místa); 1 soubor má o stranu víc (PID 020: 3 → 4 strany).
- T-Editor 30 z 30, T-CIS 24 z 24, T-ASW 17 z 17, T-VlnaB 19 z 19.
- Nová sada T-1.10: 18 z 18 (čísla kopií, krok 0, „--“ v linkách a tratích i ve výstupu, krátká / dlouhá trasa v záhlaví, celé názvy zastávek, bublina, km tlačítkem v projektu ROV 53014, nabídka a filtr dopravce a linky, pásmo NAD bez spojů a následný import ASW).

### Návrat
- celá verze: vrátit kód na commit `8664d4a` (verze 1.9.0)

## 1.9.0 – 2026-12-14

### Přidáno
- **Průjezdné vlaky** v předvyplnění (volba „i vlaky, které krajní stanicí projíždějí (podle km)“, zapnutá): vlaky, které krajní stanicí úseku projíždějí, ale v úseku zastavují aspoň ve dvou stanicích (Brno hl. n. – Nezamyslice: 15 R Brno – Olomouc projíždí Nezamyslice). Pozná se podle km polohy stanic z traťových tabulek KJŘ: vlak jede po trati souvisle a stejným směrem a zastavuje i před, resp. za krajní stanicí. V seznamu jsou označené „projíždí …“, ve výstupu mají v projížděné stanici čáru; autobus NAD za takový vlak dostane v projížděné stanici odhadnutý čas průjezdu (podle km mezi sousedními zastávkami).
- **Výběr vlaků po skupinách** v seznamu nalezených vlaků: druh, číselná řada („47xx“, „4700-4799“, „47“, víc řad čárkou), jen průjezdné / bez průjezdných → Zaškrtnout / Odškrtnout.
- **Úsek NAD pro každý vlak**: sloupec „Úsek NAD“ v seznamu (výchozí = úsek výluky), hromadně pro skupinu. Mají-li vlaky různé úseky, tabulka se rozdělí na všech hranicích: kde mají NAD všechny vlaky, je pásmo NAD, kde jen některé, smíšené pásmo vlak + NAD.
- **Donačtení vlaků do tabulky v projektu**: v okně předvyplnění volba „TAM do / ZPĚT do: nové tabulky / tabulky N“. Časy se přiřadí stanicím tabulky podle názvu (v pásmu NAD podle „za stanici“), zastávky se nepřidávají, vlak, který už v tabulce je, se přeskočí, nové se zařadí podle času. Hlášení vypíše přeskočené vlaky a stanice, které tabulka nemá.
- **Časy spoje** (tlačítko ± nad sloupcem): kopie s posunem (např. +60 min, víc kopií najednou), posun časů spoje, dopočet prázdných časů podle jízdních dob sousedního spoje (vlevo / vpravo).
- **Export XLSX**: všechny tabulky projektu jako sešit Excel (každý směr na vlastní list ve formátu šablony pro dopravce, list Návod s údaji výluky). Soubor jde znovu otevřít v aplikaci. Export do Wordu záměrně není (finální výstup je PDF z aplikace).

### Dotčené moduly
- M6 CIS JŘ (`80-cisjr.js`: `jrPrujezdne`, `jrDirection` s úsekem NAD na vlak, skupiny, `jrMergeInto`), M4 Editor (`40-editor.js`: časy spoje), M3 Soubory (`50-soubory.js`: export XLSX), M7 Vzhled (`90-vzhled.js`: verze), `app.html`.

### Testy (před = verze 1.8.0, po = 1.9.0)
- Import 135 PDF: 135 beze změny. T-Výstup: 241 stran beze změny.
- T-Editor: 30 z 30. T-ASW: 17 z 17 (kontrola předmětu připomínky už nezávisí na čísle verze).
- T-CIS: 24 z 24; jediný rozdíl ve výpisu: Brno – Nezamyslice 37 vlaků místo 22 (+15 průjezdných R), ostatní dotazy beze změny.
- Nová sada T-VlnaB: 19 z 19 (průjezdné vlaky a jejich vypnutí, skupiny, číselné řady, úsek NAD pro skupinu Os, donačtení do tabulky, smíšené pásmo při různých úsecích, kopie s posunem, posun přes půlnoc, dopočet, export XLSX a zpětný import).

### Známá omezení
- Průjezdný vlak se pozná, jen když předchozí (následující) zastávka leží na stejné trati v traťových tabulkách KJŘ; vlak, který přijíždí z jiné tratě (např. z Prahy hl. n. přes Prahu-Libeň), se nepozná.
- Vlak, který v úseku zastaví jen v jedné stanici, se nevkládá.

### Návrat
- celá verze: vrátit kód na commit `36f7dca` (verze 1.8.0)

## 1.8.0 – 2026-12-14

### Přidáno
- **Import NAD z exportů ASW JŘ** (nový modul `85-asw.js`): soubory „tam“, „zpět“ i „celkový“ (.xlsx) přes „Otevřít nebo importovat“, lze všechny najednou (stejné spoje se nezdvojí, názvy zastávek z celkového JŘ). Spoje se párují s vlaky v projektu podle čísla v řádku „Náhrada vlak“ / „číslo vlaku“: spoj za vlak doplní pásmo NAD ve sloupci vlaku, druhý autobus (305504, 405511) dostane vlastní sloupec vedle vlaku (dřívější odjezd před ním, pozdější za ním), spoj bez vlaku se zařadí podle času. Pásmo NAD se nahradí zastávkami z ASW (krajní nahrazují krajní stanice úseku, mezilehlé podle shody názvu se stanicí). Typ „x“ = na znamení, „K“ = projíždí (čára), spoj bez mezilehlých zastávek = označení R, ostatní Z. Platnost „Platí od … do …“ se převezme, když v projektu chybí. Kontrolní okno před vložením. Bez vlaků v projektu vznikne tabulka jen s pásmem NAD.
- **Nepřetržitá výluka**: volba v sekci Výluka (čas začátku a konce místo volného času, záhlaví „18. 1. 6:00 – 19. 1. 2027 10:00“, `meta.nepretrzita`, `meta.casOd`, `meta.casDo`) a v okně předvyplnění (čas od platí jen první den, čas do jen poslední den; dny provozu vlaků se počítají jen v době výluky).
- **Barva z palety**: v záhlaví spoje tlačítko s paletou 7 barev vzoru SŽ. U NAD ve výchozím stavu pro všechny spoje stejného označení ve všech tabulkách (pamatuje se v `meta.barvyDruhu`, dostanou ji i ZPĚT a nově přidané spoje), volitelně jen pro jeden spoj, vlastní barva, výchozí barva.
- **Seznam náhradních zastávek**: všechny zastávky NAD v pořadí jízdy (i mezilehlé bez „za stanici“), nové pole **umístění** zastávky (`z.umisteni`, tiskne se za názvem; stejně pojmenovaná zastávka v jiných tabulkách ho dostane také), od 4 zastávek ve dvou sloupcích. Tiskne se, jen když má některá zastávka „za stanici“ nebo umístění a seznam se liší od tabulky.
- **Stránkování** výstupu: „Strana 1 z 2 – pokračování na další straně“ (jen u vícestránkového JŘ).
- **Náhled v novém okně** (druhá obrazovka); editor tabulky má mezitím celou šířku.
- Tlačítko **Poslat připomínku**: e-mail na adresu správce s předmětem „[VJŘ připomínka] v1.8.0 – trasa“ (pro pravidlo v poště), verzí, prohlížečem a ROV v textu; rozpracovaný projekt se zároveň uloží k přiložení.

### Opraveno
- Předvyplnění, „vlaky po části úseku“: dřív se nenašly vlaky, které zastavují i tam, kde přímé vlaky projíždějí (Brno hl. n. – Nezamyslice: 26 Os Vyškov na Moravě – Nezamyslice chybělo; Hradec Králové – Trutnov: 16 vlaků HK – Jaroměř se našlo jen s volbou odbočujících vlaků). Nově smí mezi stanicemi úseku být až 8 zastávek, kde přímé vlaky nestaví, a to jen mezi stanicemi, mezi kterými jede i některý přímý vlak (odbočky jako Poříčany – Nymburk se nepřiberou).
- Předvyplnění, noční výluka: čas odjezdu „do“ menší než „od“ (22:00–4:00) dřív nenašel nic; teď = přes půlnoc, odjezdy po půlnoci patří k následujícímu dni.
- Import PDF, platnost (O10 z hlídání): „od 14. prosince 2026 do 8. listopadu 2027 mimo 29. března a 17. května 2027“ / „kromě …“ se četlo jako konec platnosti dne výjimky (u k090 navíc s rokem 2025). Výjimky za „mimo / kromě / vyjma / s výjimkou“ se teď ignorují, pokud před nimi je úplné „od … do …“.

### Dotčené moduly
- M0 Základ (`00-zaklad.js`: `dateRangeNepr`), M5 Sazba (`20-sazba.js`: barva podle označení, seznam náhradních zastávek, stránkování, náhled v okně), M4 Formulář (`30-formular.js`), M4 Editor (`40-editor.js`: paleta, umístění), M3 Soubory (`50-soubory.js`: rozpoznání ASW), M1+M2 Import PDF (`60-import-pdf.js`: `pdfValidity`), M6 CIS JŘ (`80-cisjr.js`: `jrFind`), nový M8 ASW JŘ (`85-asw.js`), M7 Vzhled (`90-vzhled.js`: verze, připomínky), `app.html`.

### Testy (před = verze 1.7.0, po = 1.8.0)
- Import 135 PDF: 132 beze změny, 3 opravené (platnost k083, k090, DÚK U28 = O10).
- T-Výstup: 241 stran; bez čísla strany by se lišily jen 4 strany 3 souborů O10 (datum v záhlaví), ostatní rozdíly = nový řádek „Strana X z N“ u vícestránkových JŘ.
- T-Editor: 30 z 30.
- T-CIS: 24 z 24 (nově: Brno – Nezamyslice 22 vlaků z toho 13 Os, noční výluka Praha – Kolín 22:00–4:00, nepřetržitá výluka HK – Trutnov 12. 1. 6:00 – 13. 1. 10:00). Praha – Kolín beze změny; u HK – Trutnov se 16 vlaků HK – Jaroměř nově hlásí jako „po části úseku“ místo „odbočující“.
- Nová sada T-ASW: 17 z 17 (import pilotu ROV 53014 Hněvčeves – Hořice v Podkrkonoší; pořadí sloupců TAM i ZPĚT shodné s ručním zpracováním ve Wordu, paleta, umístění, stránkování, nepřetržitá výluka, náhled v okně, připomínka).

### Návrat
- celá verze: vrátit kód na commit `8092bb0` (verze 1.7.0)
- jen import ASW: smazat `src/app/85-asw.js`, dialog `#aswDlg` v `app.html` a větev `aswDetect` v `50-soubory.js`

## 1.7.0 – 2026-12-13

### Přidáno
- Předvyplnění z JŘ vlaků: **km poloha stanic** v pásmech vlaku z traťových tabulek knižního JŘ 2027 (Správa železnic; PDF tratí na www.cd.cz). Data `km-trati.json` (178 tratí, 2 823 stanic, u každé km hlavní trati a km odbočky), převod `nastroje/km.py` + `nastroje/km-stahnout.sh`, měsíční aktualizace workflow `.github/workflows/km.yml` (zapíše jen při změně).
- Volba tratě: trať s nejvíc nalezenými stanicemi trasy (při shodě trať podle číselníku KJŘ). Trasa jen po hlavní trati nebo jen po odbočce = km z tabulky; trasa přes odbočku = km hlavní trati v místě odbočení + vzdálenost po odbočce. Názvy se párují i přes zkratky KJŘ („Hrušovany n.J.-Šanov“). Stanice, které tabulka neuvádí, zůstanou bez km. Pásmo NAD km nedostává.
- Pokrytí: 2 740 z 2 841 dvojic stanice–trať číselníku KJŘ (96 %); chybí hlavně zahraniční stanice a zastávky, které rychlíkové tabulky (001, 002 …) neuvádějí. Bez tabulky jsou tratě 082 a 313.

### Dotčené moduly
- M6 CIS JŘ (`80-cisjr.js`, `km-trati.json`, `nastroje/km.py`, `nastroje/km-stahnout.sh`, `.github/workflows/km.yml`)

### Testy (před = verze 1.6.0, po = 1.7.0)
- Import 129 PDF: 129 ze 129 beze změny. T-Výstup: 233 ze 233 stran beze změny.
- T-Editor: 30 z 30.
- T-CIS: 18 z 18, 21 z 21 (nově: km Pardubice hl. n. – Hradec Králové hl. n. TAM 1 … 23, ZPĚT 23 … 1); ostatní výsledky dotazů shodné s 1.6.0.
- Ruční kontrola tras Pardubice – Hradec Králové, Hradec Králové – Jaroměř / Trutnov, Praha – Kladno / Rakovník, Kolín – Ledečko, Brno – Ivančice (odbočka Moravské Bránice), Brno – Hrušovany n. J., Olomouc – Lipník n. B.; v rychlíkových tabulkách (např. HK – Trutnov, Olomouc – Přerov) zůstávají zastávky bez km.

### Návrat
- celá verze: vrátit kód na commit `916ea03` (verze 1.6.0)

## 1.6.0 – 2026-12-13

### Přidáno
- Sekce Výluka: nepovinná pole **ROV** (rozkaz o výluce, 5 číslic) a **etapa** (písmeno s nepovinným číselným indexem, např. A1), uložená v projektu jako `meta.rov`, `meta.etapa`. Vyplněné ROV je předvolbou názvu souborů: PDF `VJR_35001_A1_15-2.pdf`, projekt `VJR_35001_A1_15-2.json`, šablona `sablona-VJR_35001_A1_15-2.csv/xlsx` (ROV, etapa, den-měsíc platnosti od). Chybný formát ROV / etapy se ohlásí pod poli. Bez ROV zůstávají dosavadní názvy.
- Sekce Tabulka: pole **text za směrem** vedle „+ Směr ZPĚT“ (např. linky). Je to stejný údaj jako pole „linky“ v prvním řádku editoru (`smer.linky`); tiskne se netučně v závorce za popisem směru, prázdné se netiskne.

### Opraveno
- Hlavička spoje: zalomení symbolů počítá i mezery mezi symboly. Dřív řádek se 4–6 symboly (složitý kalendář, služby ve vlaku) mohl přetéct až o 6 pt do sousedního sloupce. V testovacích projektech bylo takových řádků 1012 (A4 + A3), teď 0; dotčené hlavičky mají o řádek víc.

### Prověřeno, nezapracováno
- Km poloha z CIS JŘ: data JŘ vlaků (CZPTTCISMessage) km polohu stanic neobsahují – u stanice je jen kód SR70, název, časy a úkony. Sloupec km zůstává ručně vyplňovaný (nebo z importu PDF).

### Dotčené moduly
- M4 Formulář (`30-formular.js`, `src/app.html`), M4 Editor (`40-editor.js`), M3 Soubory (`50-soubory.js`), M5 Sazba (`20-sazba.js` – `headerLines`), M5 Výstup PDF (`65-vystup-pdf.js`)

### Testy (před = verze 1.5.0, po = 1.6.0)
- Import 129 PDF: 129 ze 129 beze změny.
- T-Výstup: 166 stran beze změny, 67 stran se liší jen zalomením přetékajících hlaviček spojů (22 dokumentů, např. ČD k178, k280, IDSOK). Kontrola: přetékajících řádků hlavičky 1012 → 0.
- T-Editor: 30 z 30 (nově: ROV a název souboru, text za směrem).
- T-CIS: 17 z 17, 20 z 20; výsledky dotazů shodné s 1.5.0.

### Návrat
- celá verze: vrátit kód na commit `a228974` (verze 1.5.0)

## 1.5.0 – 2026-12-13

Podněty testera aplikace (barvy NAD, obráceně zadané datum, směr trasy).

### Změněno
- Výstup + editor: spoje NAD jsou ve výchozím stavu **celé červené** (časy, čísla i svislé čáry linek). Dřív dostala každá linka NAD jinou barvu čáry z palety (červená, modrá, oranžová, fialová, růžová, zelená) a druh J / Z modrá / zelená, což u nových spojů vypadalo jako náhodné barvy. Původní barevné rozlišení linek se zapne volbou **„Barevně rozlišit linky NAD“** v sekci Výluka (uloží se do projektu jako `meta.barvyLinek`). Ruční barva spoje (`barva`, `cara`) platí vždy.

### Přidáno
- Sekce Výluka: datum **Platí do** dřív než **Platí od** se zvýrazní červeně, pod poli je upozornění s tlačítkem **Prohodit data**; kalendář „Platí do“ nenabízí dny před „od“.
- Předvyplnění z JŘ vlaků: místo „nejede žádný vlak“ konkrétní důvod – obrácená data (tlačítko Prohodit data), datum mimo období dat CIS JŘ (s obdobím a upozorněním na možný špatný rok), vlaky jedou jen opačným směrem (tlačítko Prohodit Odkud a Kam), mezi stanicemi nejede přímý vlak, vlaky jedou, ale ne v zadané dny / čas.
- Předvyplnění: upozornění, když je zadaný směr Odkud → Kam opačný než základní směr tabulek v projektu, s tlačítkem **Otočit směr** (prohodí Odkud / Kam i úsek výluky a hledá znovu).

### Opraveno
- Předvyplnění: po chybném zadání (např. obrácené datum) zůstával na obrazovce starý seznam vlaků a tlačítko „Vložit do projektu“ ho vložilo. Při chybě se seznam teď smaže.

### Dotčené moduly
- M0 Základ (`00-zaklad.js` – barvy linek), M5 Sazba (`20-sazba.js` – barva spoje NAD), M4 Formulář (`30-formular.js`, `src/app.html`), M6 CIS JŘ (`80-cisjr.js`)

### Testy (před = verze 1.4.0, po = 1.5.0)
- Import 129 PDF (38 ČD, 15 nových ČD, 18 dopravci, 58 organizátoři): 129 ze 129 beze změny.
- T-Výstup: 52 stran beze změny, 181 stran se liší jen barvou čar NAD. Kontrola: všech 121 projektů z importu dá v 1.5.0 se zapnutou volbou „Barevně rozlišit linky NAD“ výstup shodný znak po znaku s 1.4.0; bez volby nemá žádný výstup jinou barvu čar než červenou.
- T-Editor: 28 z 28 (nově: barvy NAD výchozí / s volbou, obrácené datum a prohození).
- T-CIS: 17 z 17 (data 8. 12.), 20 z 20 (data s poznámkami); výsledky dotazů shodné s 1.4.0, nově kontrola hlášení obráceného data a data mimo období.

### Návrat
- celá verze: vrátit kód na commit `f8f154a` (verze 1.4.0 s daty z 13. 12. 2026)

## 1.4.0 – 2026-12-09

### Změněno
- Editor: **záhlaví spoje** v pásmu je ve výchozím stavu sbalené – vidět je jen řádek *Číslo spoje*. Ostatní řádky (dopravce, vlak / bus, druh, linka, značky, tabule, smazat časy, barvy) se zobrazí tlačítkem **▸ celé záhlaví spoje** v záhlaví pásma; volba se pamatuje v prohlížeči (jako připnutí pásu karet).
- Předvyplnění z JŘ vlaků: volba **„i vlaky, které na trasu přijíždějí nebo z ní odbočují“** je ve výchozím stavu vypnutá, uživatel ji zapíná vědomě.
- Předvyplnění z JŘ vlaků: pole **Odkud, Kam, Přes a Výluka v úseku od / do** jsou širší (půl okna), aby byly čitelné i dlouhé názvy stanic (např. „Mosty u Jablunkova (Mosty koło Jabłonkowa)“); celý název se ukáže i v bublině nad polem. Okno je o něco širší a pole jsou přeskládaná.
- Editor: volba typu pásma zkrácena na „vlak + NAD (smíšené)“ (dlouhý text roztahoval výběr v záhlaví pásma).

### Dotčené moduly
- M4 Editor (`40-editor.js`, `src/app.html` – styl), M6 CIS JŘ (`80-cisjr.js`, `src/app.html` – výchozí stav zaškrtávátka, rozložení polí okna předvyplnění)

### Testy (před = verze 1.3.0, po = 1.4.0)
- Import 105 PDF: 105 z 105 beze změny; T-Výstup: 184 ze 184 stran beze změny.
- T-Editor: 25 z 25 (nově: záhlaví sbalené, rozbalení, zapamatování).
- T-CIS: 15 z 15 (data 8. 12.), 18 z 18 (data s poznámkami) – nově kontrola vypnutých odbočujících vlaků.

### Návrat
- celá verze: vrátit kód na commit `a4dcb64` (verze 1.3.0)

## 1.3.0 – 2026-12-09

### Přidáno
- Import PDF: **dvě tabulky vedle sebe** na jedné stránce (Trilex, PID R24, IDOL) se rozdělí podle opakovaného sloupce „km“; každá tabulka dostane svá čísla spojů.
- Import PDF: **linkové JŘ autobusů** (IDZK, Zlínský kraj): čísla spojů z řádku „číslo spoje“, značky dnů (X = ⚒, 6, 7, + = †) a vlastní značky z legendy (např. „ib – jede jen 5.12.26“), zastávky na znamení, „J“ = spoj zastávkou projíždí, zastávky objížděné všemi spoji („K“) tabulku nepřeruší. Tabulka jde celá do pásma NAD.
- Import PDF: v dialogu u tabulky tlačítko **„rozdělit podle stanic“** – ruční rozdělení tabulky na úseky vlak / NAD tam, kde to import sám nepozná (u každé stanice se pak volí vlak, nebo bus).
- Předvyplnění z JŘ vlaků: **poznámky k vlakům z CIS JŘ** (omezení a podmínky jízdy, např. „v úseku Kadaň – Poláky … využijí autobusovou linku 415“, „nástup a výstup pouze u prvního vozu“, „neplatí tarif PID“) se převezmou jako vlastní značky 90, 91 … s textem ve vysvětlivkách, jen v úseku, kde platí. Poznámka nebo značka s vlastním kalendářem se vloží jen tehdy, když platí v zadané dny (platí-li jen v některé, doplní se výčet dnů). Lze vypnout zaškrtávátkem v okně předvyplnění.
- Editor + výstup: typ pásma **„vlak i NAD v jednom řádku (smíšené)“** – vlaky černě, autobusy NAD červeně v týchž řádcích, u stanice, kde v řádku zastavuje i NAD, se vytiskne malý červený autobus (schválená varianta B).

### Opraveno
- Import PDF: číslo spoje u sloupce, kde spoj v dané části nejede (dvě čísla v jednom řádku nad jedním sloupcem časů) – platí to bližší. Zlepšilo čísla u ČD k260 (101751, 4763, 861, 1755, 304765 místo sousedních čísel) a IDOL.
- Import PDF: když chybí popisek „km“ nad záhlavím, čísla spojů se najdou v řádku „Vlak / Bus“ přesně nad sloupci (ČD k031, 2 tabulky NAD dřív bez čísel).
- Import PDF: dva sloupce km linkového JŘ („20 22 D Poteč“) se už nečtou jako čas 20:22.
- Import PDF: „Číslo spoje NAD“ + legenda „X“ u ČD k244 dají tabulce typ NAD a značku ⚒ (dřív bez značky).

### Data (`nastroje/vlaky.py`)
- `vlaky-jr.json` nově: `q` = textové poznámky vlaku `[index textu, od zastávky, do zastávky(, od data, bitmapa)]`, `texty` = seznam textů poznámek; `p` může mít vlastní kalendář (od data, bitmapa). Texty „dopravce …“, „linka …“ a samotné názvy firem se nepřebírají (mají vlastní pole).

### Dotčené moduly
- M1 + M2 Import PDF (`60-import-pdf.js`) – komplexní test
- M6 CIS JŘ (`80-cisjr.js`, `nastroje/vlaky.py`, `src/app.html`)
- M5 Sazba (`20-sazba.js`: symbol autobusu ve smíšeném pásmu – jen u pásma zvoleného jako smíšené), M4 Editor (`40-editor.js`)

### Testy (před = verze 1.2.0, po = 1.3.0)
- Import 105 PDF: 93 souborů beze změny. Změněno 12 – všechna zlepšení: ČD k031, k244, k260 (+ kopie v nových PDF ČD), IDOL, IDZK 101/102/501/502, PID 743 (dvě poloviny tabulky spojeny, 13 čísel místo 10), PID R24 (dvě tabulky vedle sebe). Souhrn: ČD časy 12 013 = 12 013, čísla spojů 1 615 → 1 642; dopravci beze změny; organizátoři časy 15 187 → 17 220, čísla 1 550 → 1 723, nesmyslné časy 7 → 0.
- T-Výstup: 165 ze 180 stran beze změny, jiné jen strany 12 souborů výše.
- T-Editor: 22 z 22 (nově smíšené pásmo).
- T-CIS: 14 z 14 nad zmrazenými daty 8. 12. 2026; nad daty s poznámkami 17 z 17 (poznámka jako vysvětlivka, vypnutí, poznámka s kalendářem jen v dny platnosti).

### Návrat
- celá verze: vrátit kód na commit `c15a3b9` (verze 1.2.0); data s novými poli verze 1.2.0 ignoruje
- jen import PDF: vrátit soubor `src/app/60-import-pdf.js` z `c15a3b9` a spustit `python3 build.py`
- jen poznámky CIS: zaškrtávátko v okně předvyplnění (bez zásahu do kódu)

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
