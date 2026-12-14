# Výlukové jízdní řády: stručný návod

Aplikace sloučí výlukové jízdní řády dopravců do jednoho tiskového PDF ve vizuálu Správy železnic. Běží v prohlížeči na adrese https://rolniktomas-design.github.io/V-lukov-J-/, nic se neinstaluje. Červená čísla na obrázcích odpovídají bodům pod nimi.

## Co je nového ve verzi 1.10.0 (14. 12. 2026)

- **Skupina vlaků podle dopravce a linky**: V okně předvyplnění z JŘ vlaků vyberete skupinu vlaků nově i podle **dopravce** a **linky** (vedle druhu a číselné řady) a tlačítky **Zaškrtnout** / **Odškrtnout** ji zahrnete nebo vyřadíte.
- **Pásmo NAD nevyplňovat**: Zaškrtnutá volba v okně předvyplnění vytvoří pásmo NAD jen se stanicemi úseku výluky, bez autobusů. Spoje NAD pak doplníte importem exportu z ASW JŘ (tlačítko **Otevřít nebo importovat**), spárují se s vlaky podle čísla.
- **Kopie spoje čísluje po řadě**: Tlačítko ± → **Kopie s posunem vpravo** zvýší u každé kopie i číslo spoje (výchozí krok 2: 305504 → 305506 → 305508). Krok lze změnit, 0 = čísla ponechat.
- **Šipka ⇔ v linkách a tratích**: Napíšete-li do pole linky u směru nebo do pole tratí u stanice dvě krátké pomlčky „--“, změní se na šipku ⇔ (jako znak 219 písma Symbol ve Wordu), např. „S5 Praha ⇔ Kladno“.
- **Trasa na samostatném řádku**: Dlouhé místo / trasa výluky se ve výstupu už nezmenšuje: když se nevejde vedle data a času, napíše se na samostatný řádek pod datum ve stejném písmu.
- **Km poloha**: Doplněny traťové tabulky dalších tratí (mj. 041 a 091, celkem 197). Nové tlačítko **km** u pásma vlaku doplní km polohu stanic do hotové tabulky. Km z tratě, na které leží jen jedna dvě stanice trasy, se už nedoplní.
- **Čitelnost**: Pole názvů zastávek a tratí se rozšíří podle nejdelšího textu, kratší nápovědy v polích, a když se text do pole přesto nevejde, ukáže se po najetí myší celý v bublině.

![Skupina vlaků podle druhu, dopravce, linky a číselné řady](docs/navod/18-skupina-dopravce-linka.png)

Předchozí verze:

- **1.9.0**: průjezdné vlaky, výběr vlaků po skupinách, úsek NAD pro každý vlak, donačtení vlaků do tabulky, časy spoje (kopie s posunem, posun, dopočet), export XLSX.
- **1.8.0**: import NAD z ASW JŘ, nepřetržitá a noční výluka, vlaky po části úseku, barva z palety, seznam všech zastávek NAD s umístěním, stránkování, náhled v novém okně, tlačítko Poslat připomínku.
- **1.7.0**: km poloha stanic z traťových tabulek knižního JŘ při předvyplnění z JŘ vlaků.
- **1.6.0**: pole ROV a etapa (název souborů VJR_35001_A1_15-2), text za směrem v sekci Tabulka, opravené zalomení symbolů v hlavičce vlaku.
- **1.5.0**: spoje NAD ve výchozím stavu červeně, upozornění na obrácené datum a opačný směr trasy, srozumitelná hlášení předvyplnění.
- **1.4.0**: sbalené záhlaví spoje, odbočující vlaky v předvyplnění ve výchozím stavu vypnuté, širší pole stanic, kratší název smíšeného pásma.
- **1.3.0**: import dvou tabulek vedle sebe (Trilex, PID) a linkových JŘ autobusů (IDZK), ruční rozdělení tabulky na vlak / NAD, poznámky k vlakům z CIS JŘ jako vysvětlivky, smíšené pásmo vlak + NAD.
- **1.2.0**: předvyplnění na rozpětí dnů, roční JŘ / aktuální stav, volba „Vložit jako“, linka a značky vlaků, pole „za stanici“ a seznam náhradních zastávek ve výstupu.
- **1.1.0**: lepší import (zóny, druh vlaku, platnost), posuvníky v každém pásmu, posun a vkládání zastávek, mazání časů v pásmu, tmavý režim, číslo verze v záhlaví.

Podrobný seznam všech změn je v [deníku změn](https://github.com/RolnikTomas-design/V-lukov-J-/blob/main/CHANGELOG.md).

## 1. Začátek: hlavní lišta

Po otevření je formulář vždy prázdný. Všechny hlavní akce jsou v liště nahoře.

![Horní lišta aplikace s očíslovanými tlačítky](docs/navod/01-hlavicka.png)

1. **Vynulovat formulář** smaže vše a začne nový projekt. Klikněte dvakrát (první klik se zeptá „Opravdu?“).
2. **Obnovit rozpracovaný** vrátí poslední práci z tohoto prohlížeče. Tlačítko se ukáže, jen když nějaká rozpracovaná práce existuje.
3. **Ukázka** načte ukázková data Hradec Králové – Jaroměř (také dvojklik). Hodí se na vyzkoušení.
4. **Otevřít nebo importovat** načte uložený projekt (.json) nebo jízdní řády dopravců (PDF, XLSX, CSV). Lze vybrat více souborů najednou.
5. **Uložit projekt** stáhne soubor .json, který později znovu otevřete tlačítkem 4 nebo pošlete kolegovi.
6. **Šablona pro dopravce** stáhne tabulku XLSX předvyplněnou zastávkami. Dopravce do ní doplní spoje a vy ji pak naimportujete tlačítkem 4.
7. **Návod** otevře tento návod v nové záložce.
8. **A4 / A3** přepíná formát výstupu.
9. **Stáhnout PDF** vytvoří hotový výlukový jízdní řád k tisku a zveřejnění. Tlačítko **Tisk** vedle něj tiskne přímo z prohlížeče.

Vedle tlačítka **Šablona pro dopravce** je tlačítko **Export XLSX**: uloží všechny tabulky projektu do sešitu Excel (každý směr na vlastní list). Soubor jde znovu otevřít tlačítkem 4, upravujte ale tabulky v aplikaci, finálním výstupem je PDF.

Vedle formátu A4 / A3 je přepínač vzhledu **Auto / ☀ / ☾**: Auto se řídí nastavením počítače, ☀ je světlý a ☾ tmavý (noční) režim. Prohlížeč si volbu pamatuje. Náhled a PDF zůstávají vždy bílé, jak se tisknou. Pod nadpisem aplikace je číslo verze; když něco nefunguje, uveďte ho při nahlášení chyby (změny mezi verzemi jsou v [deníku změn](https://github.com/RolnikTomas-design/V-lukov-J-/blob/main/CHANGELOG.md)).

![Lišta s přepínačem vzhledu a číslem verze](docs/navod/09-vzhled.png)

## 2. Import jízdního řádu dopravce

Po výběru PDF se otevře okno, kde aplikace ukáže, co z PDF přečetla. Než data převezmete, zkontrolujte je.

![Okno Import jízdních řádů z PDF](docs/navod/02-import.png)

1. Kolik tabulek se našlo. Naskenované PDF bez textu převést nejde, takové přepište do šablony XLSX.
2. Údaje o výluce přečtené z PDF (platnost, místo). Zaškrtnutím je převezmete do sekce Výluka.
3. U každé tabulky zkontrolujte **dopravce**, **směr** (TAM / ZPĚT) a **pásmo**. Pod tím jdou opravit stanice, čísla spojů a časy; křížkem ✕ vynecháte řádek nebo sloupec.
4. **Úseky vlak / NAD – rozdělit podle stanic**: když je ve stejné tabulce vlak i náhradní autobus a import to sám nepozná, klikněte na tlačítko a u každé stanice zvolte vlak, nebo NAD. Tabulka se při převzetí rozdělí na pásma. Tlačítkem **zrušit rozdělení** se vrátíte k jednomu pásmu.
5. **Převzít do projektu** vloží spoje do tabulky a seřadí je podle času. Data dalšího dopravce přidáte stejně, spoje se sloučí.

Import umí i stránku se **dvěma tabulkami vedle sebe** (Trilex, PID) a **linkový JŘ autobusu** (IDZK, Zlínský kraj); ten jde celý do pásma NAD i se značkami dnů a vysvětlivkami z legendy.

## 3. Předvyplnit z jízdního řádu vlaků

Když podklad od dopravce nemáte, aplikace umí tabulku předvyplnit z celostátních dat vlaků (CIS JŘ). Otevřete ji tlačítkem **Předvyplnit z JŘ vlaků…** v sekci Tabulka.

![Okno Předvyplnit z jízdního řádu vlaků](docs/navod/03-predvyplnit.png)

1. **Odkud**: první stanice úseku.
2. **Kam**: poslední stanice úseku.
3. **Přes** (nepovinné): když mezi stanicemi vede víc tratí.
4. **Datum od / Datum do**: den, nebo rozpětí dnů (nejvýše 62). Vlak, který v rozpětí nejede každý den, dostane značku dnů provozu (⚒, †, 1–7); nepravidelné dny dostanou vlastní značku 90, 91 … s výčtem dnů ve vysvětlivkách.
5. **Stav jízdního řádu**: **roční JŘ** (výchozí) = jízdní řád od změny JŘ bez pozdějších změn; **aktuální stav** = se všemi zveřejněnými změnami, tedy bez vlaků odřeknutých kvůli jiným výlukám. V ročním JŘ je takový vlak v seznamu označený.
6. **Odjezd od / do** (nepovinné): omezí vlaky na část dne.
7. **Výluka v úseku od / do**: tabulka se sama rozdělí na pásma vlak – náhradní autobusová doprava – vlak.
8. **Najít vlaky**: ukáže seznam. Zaškrtávátko „i vlaky, které na trasu přijíždějí nebo z ní odbočují“ přidá vlaky jiných tratí, které po trase jedou aspoň mezi dvěma zastávkami (v seznamu jsou označené). Ve výchozím stavu je vypnuté, zapněte ho, jen když takové vlaky opravdu chcete. Vlaky, které nechcete, odškrtněte.
9. **Vložit jako**: u každého vlaku: **vlak, ve výluce NAD** (běžně), **NAD celá trasa** (autobus ve všech pásmech) nebo **jen vlak** (v pásmu NAD bez spoje).
10. **Vložit do projektu**: vyplní tabulku včetně km polohy stanic (z traťových tabulek knižního JŘ), linky (R10, V4 …) a značek vlaku (1.2., vozík, kolo …) ve všech pásmech, při zaškrtnutí „Vyplnit i směr ZPĚT“ i opačný směr. Časy autobusů NAD pak doplníte ručně.
11. **Poznámky k vlakům z CIS JŘ** (zaškrtávátko vedle „Vyplnit i směr ZPĚT“, zapnuté): omezení a podmínky jízdy z jízdního řádu (např. „nástup a výstup pouze u prvního vozu“, „v úseku Kadaň – Poláky … autobusová linka 415“, „neplatí tarif PID“) se vloží jako značka 90, 91 … s textem ve vysvětlivkách, jen v úseku, kde platí. Poznámka s vlastním kalendářem se vloží, jen když platí v zadané dny. Počet poznámek je u vlaku v seznamu, text se ukáže po najetí myší.

**Průjezdné vlaky, skupiny a úsek NAD u vlaku.** Se zaškrtnutou volbou „i vlaky, které krajní stanicí projíždějí (podle km)“ se najdou i vlaky, které krajní stanicí úseku projíždějí, ale v úseku zastavují. V seznamu mají oranžové označení „projíždí …“. Nad seznamem je řádek **Skupina vlaků**: zvolte druh, řadu čísel (47xx = čtyřmístná čísla začínající 47, 4700-4799 = rozsah) nebo „jen průjezdné“ a tlačítky **Zaškrtnout** / **Odškrtnout** skupinu zahrnete nebo vyřadíte. Při vyplněném úseku výluky má každý vlak ve sloupci **Úsek NAD** vlastní úsek náhradní dopravy (výchozí = úsek výluky); celé skupině ho nastavíte tlačítkem **Nastavit**. Mají-li vlaky různé úseky, tabulka dostane smíšené pásmo vlak + NAD tam, kde autobusem jedou jen některé.

![Výběr skupiny vlaků a úsek NAD u každého vlaku](docs/navod/16-skupiny-usek-nad.png)

**Kam vložit.** Když už projekt tabulky má, nabídne okno vpravo nahoře **TAM do** a **ZPĚT do**: nové tabulky, nebo některou existující tabulku. Do existující tabulky se vlaky zařadí podle času, časy se přiřadí stanicím podle názvu a zastávky se nepřidávají. Vlak, který v tabulce už je, se přeskočí; hlášení vypíše i stanice, které tabulka nemá.

Když aplikace žádný vlak nenajde, napíše proč: obrácená data, datum mimo období dat (jízdní řády vlaků platí vždy pro jeden jízdní řád, např. od 13. 12. 2026), vlaky jen v opačném směru, nebo vlaky v jiné dny či čas. U obrácených dat a směru nabídne tlačítko, které údaje prohodí a hledá znovu. Je-li zadaný směr opačný než tabulky, které už v projektu jsou, upozorní a nabídne **Otočit směr**.

## 4. Úpravy tabulky

Každý sloupec je jeden spoj, každý řádek zastávka. Tabulka je rozdělená do pásem: modré pásmo je vlak, červené náhradní autobusová doprava. Náhled vpravo se překresluje hned po každé změně.

Levá část se stanicemi zůstává při vodorovném posunu na místě, posouvají se jen sloupce spojů. Posuvník je pod tabulkou, nahoře pod tlačítkem **Smazat směr** a v záhlaví každého pásma. Dokud není spodní posuvník vidět, drží se další posuvník u spodního okraje okna. Všechny se pohybují spolu, takže při práci v pásmu ho nemusíte opouštět.

![Editor tabulky s nástroji](docs/navod/04-tabulka.png)

1. **Směr TAM / ZPĚT**: záložky směrů. Směr ZPĚT přebírá zastávky v obráceném pořadí.
2. **Předvyplnit z JŘ vlaků…** (viz bod 3 návodu).
3. **+ Spoj (sloupec)** přidá prázdný spoj. Vedle je **+ Pásmo** pro další úsek vlak / bus.
4. **Seřadit spoje podle času** srovná sloupce podle prvního odjezdu.
5. **⧉◀** zkopíruje spoj doleva.
6. **▶⧉** zkopíruje spoj doprava. Kopii pak jen přepíšete (číslo, časy). Šipky ◀ ▶ spoj posunou, ✕ ho smaže.
7. **Pásmo**: v rozbalovacím seznamu zvolíte vlak, náhradní autobusovou dopravu nebo vlak + NAD (smíšené), tlačítkem **+ zastávka** přidáte řádek.
8. **Vypsat na tabuli**: ANO znamená, že se spoj ukazuje na informační tabuli ve stanici. Ve výstupu se u něj vytiskne šedé kolečko. Řádek je vidět po rozbalení záhlaví spoje (níže).

**Záhlaví spoje** (obrázek výše je rozbalený): v každém pásmu je ve výchozím stavu vidět jen řádek **Číslo spoje**. Ostatní řádky záhlaví (dopravce, vlak / bus, druh, linka, značky, tabule, smazat časy, barvy) zobrazíte tlačítkem **▸ celé záhlaví spoje** v záhlaví pásma a skryjete tlačítkem **▾ skrýt záhlaví spoje**. Aplikace si volbu pamatuje i po zavření (podobně jako připnutí pásu karet).

![Tlačítko celé záhlaví spoje](docs/navod/14-zahlavi-spoje.png)

**Text za směrem:** do pole vedle tlačítka **+ Směr ZPĚT** (sekce Tabulka) můžete napsat např. linky (S5, R45). Vytiskne se netučně za popisem směru nad tabulkou; když pole necháte prázdné, nic se netiskne. Platí pro směr, který je právě zobrazený.

**Časy spoje (±):** tlačítko ± nad sloupcem otevře okno s posunem v minutách. **Kopie s posunem vpravo** vytvoří zadaný počet kopií (např. 3 kopie po 60 minutách pro hodinový takt), **Posunout časy tohoto spoje** posune celý spoj. **Dopočet** doplní prázdné časy podle jízdních dob sousedního spoje vlevo nebo vpravo: u nového spoje stačí vyplnit jeden čas.

![Okno Časy spoje](docs/navod/17-casy-spoje.png)

### Zastávky a časy v pásmu

![Pásmo s posuvníkem, posunem zastávek a mazáním časů](docs/navod/08-pasma-zastavky.png)

1. **Posuvník pásma** posouvá sloupce spojů stejně jako posuvník pod tabulkou.
2. **▲ ▼** posune zastávku o řádek nahoru nebo dolů. Časy spojů se posunou se zastávkou.
3. **+** vloží novou prázdnou zastávku hned pod tuto (tlačítko **+ zastávka** v záhlaví pásma ji přidá na konec). **✕** zastávku smaže.
4. **smazat časy** smaže všechny časy spoje jen v tomto pásmu, číslo, druh a značky zůstanou. Klikněte dvakrát (první klik se zeptá „Opravdu smazat?“).

> Zápis časů: `8:05` běžný čas · `x8:47` zastavuje na znamení · `|` projíždí. Značky spoje (kolo, vozík, bus…) vyberete klepnutím do řádku **Značky**.

### Linka, značky a náhradní zastávky

![Řádky Linka a Značky u vlaku](docs/navod/10-linka-znacky.png)

1. **Linka**: linka spoje podle platného JŘ (R10, V41 …). Tiskne se v hlavičce spoje nad značkami.
2. **Značky**: když upravíte číslo, druh, linku, značky, dopravce nebo „Vypsat na tabuli“ u vlaku v jednom pásmu, změna se přenese i do ostatních pásem téhož vlaku (tam, kde byla stejná hodnota).

![Pole „za stanici“ u zastávky NAD](docs/navod/11-za-stanici.png)

3. **za stanici**: u zastávky NAD napište, kterou stanici vlaku nahrazuje (po předvyplnění z JŘ vlaků je vyplněná sama). Pod poslední tabulkou se pak vytiskne seznam náhradních zastávek; stanice bez náhradní zastávky má „není obsluhována náhradní dopravou“. Seznam lze vypnout zaškrtávátkem pod poznámkou.

![Seznam náhradních zastávek ve výstupu](docs/navod/12-nahradni-vystup.png)

### Smíšené pásmo: vlak i NAD v jednom řádku

Když část vlaků jede a část je nahrazena autobusy po stejné trase, nemusíte zakládat zvláštní pásmo NAD. V záhlaví pásma zvolte typ **vlak + NAD (smíšené)** a u autobusových spojů nastavte v řádku **Vlak / bus** hodnotu *bus*. Časy vlaků se tisknou černě, časy NAD červeně a u stanice, kde v řádku zastavuje i NAD, se vytiskne malý červený autobus.

![Smíšené pásmo ve výstupu](docs/navod/13-smisene-pasmo.png)

## 5. Zastávky náhradní dopravy

V červeném pásmu NAD stačí do názvu zastávky napsat první dvě písmena a aplikace nabídne zastávky z celostátního seznamu autobusových zastávek.

![Našeptávač zastávek NAD](docs/navod/06-naseptavac.png)

1. Pište název zastávky, diakritika nevadí.
2. Vyberte zastávku ze seznamu. Nabídka je jen pomoc, název můžete vždy napsat nebo upravit ručně; klávesa Esc ji zavře.

## 6. Dopravci a loga

![Sekce Dopravci](docs/navod/05-dopravci.png)

1. **Přidat dopravce ze seznamu**: název, kontakt a u většiny dopravců i logo se doplní samo.
2. **Logo…**: nahraje vlastní logo (PNG, JPG, SVG), když ho aplikace nemá. Prohlížeč si ho zapamatuje.
3. **Bez loga**: logo dopravce se netiskne (tlačítko **Logo zpět** ho vrátí).
4. **▲ ▼**: pořadí dopravců a jejich log vpravo nahoře ve výstupu.

## 7. Náhled a stažení PDF

Vpravo vidíte přesně to, co se vytiskne. Zkontrolujte platnost, místo výluky a text nad tabulkou (sekce **Výluka** nahoře vlevo) a poznámku pod tabulkou.

![Náhled výlukového jízdního řádu A4](docs/navod/07-nahled.png)

1. Nahoře zvolte **A4** nebo **A3**.
2. Klikněte na **Stáhnout PDF**. Soubor najdete ve složce Stažené soubory.
3. Projekt si uložte tlačítkem **Uložit projekt**, abyste mohli výluku později upravit.
4. Barvy NAD: ve výchozím stavu jsou všechny spoje náhradní dopravy červené. Chcete-li linky NAD rozlišit barvami (každá linka vlastní barvu čáry), zaškrtněte v sekci **Výluka** volbu **Barevně rozlišit linky NAD**. Barvu jednoho spoje změníte v rozbaleném záhlaví spoje (řádky Barva čísla a časů, Barva čáry linky).

Když je v sekci Výluka datum **Platí do** dřív než **Platí od**, objeví se pod poli červené upozornění s tlačítkem **Prohodit data**.

Vyplníte-li v sekci **Výluka** pole **ROV a etapa** (např. 35001 a A1), stažené PDF i uložený projekt se pojmenují **VJR_35001_A1_15-2** (VJR = výlukový jízdní řád, číslo ROV, etapa, den a měsíc platnosti od). Bez ROV zůstávají dosavadní názvy souborů.
> Data zůstávají jen ve vašem prohlížeči a v souborech, které stáhnete. Nic se neodesílá na server.

_Návod odpovídá verzi 1.10.0 (14. 12. 2026). Snímky obrazovky jsou z aplikace s ukázkovými daty. Podrobný popis formátů a šablony je v [README](README.md)._
