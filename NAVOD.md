# Výlukové jízdní řády: stručný návod

Aplikace sloučí výlukové jízdní řády dopravců do jednoho tiskového PDF ve vizuálu Správy železnic. Běží v prohlížeči na adrese https://rolniktomas-design.github.io/V-lukov-J-/, nic se neinstaluje. Červená čísla na obrázcích odpovídají bodům pod nimi.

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

Vedle formátu A4 / A3 je přepínač vzhledu **Auto / ☀ / ☾**: Auto se řídí nastavením počítače, ☀ je světlý a ☾ tmavý (noční) režim. Prohlížeč si volbu pamatuje. Náhled a PDF zůstávají vždy bílé, jak se tisknou. Pod nadpisem aplikace je číslo verze; když něco nefunguje, uveďte ho při nahlášení chyby (změny mezi verzemi jsou v [deníku změn](https://github.com/RolnikTomas-design/V-lukov-J-/blob/main/CHANGELOG.md)).

![Lišta s přepínačem vzhledu a číslem verze](docs/navod/09-vzhled.png)

## 2. Import jízdního řádu dopravce

Po výběru PDF se otevře okno, kde aplikace ukáže, co z PDF přečetla. Než data převezmete, zkontrolujte je.

![Okno Import jízdních řádů z PDF](docs/navod/02-import.png)

1. Kolik tabulek se našlo. Naskenované PDF bez textu převést nejde, takové přepište do šablony XLSX.
2. Údaje o výluce přečtené z PDF (platnost, místo). Zaškrtnutím je převezmete do sekce Výluka.
3. U každé tabulky zkontrolujte **dopravce**, **směr** (TAM / ZPĚT) a **pásmo**. Pod tím jdou opravit stanice, čísla spojů a časy; křížkem ✕ vynecháte řádek nebo sloupec.
4. **Převzít do projektu** vloží spoje do tabulky a seřadí je podle času. Data dalšího dopravce přidáte stejně, spoje se sloučí.

## 3. Předvyplnit z jízdního řádu vlaků

Když podklad od dopravce nemáte, aplikace umí tabulku předvyplnit z celostátních dat vlaků (CIS JŘ). Otevřete ji tlačítkem **Předvyplnit z JŘ vlaků…** v sekci Tabulka.

![Okno Předvyplnit z jízdního řádu vlaků](docs/navod/03-predvyplnit.png)

1. **Odkud**: první stanice úseku.
2. **Kam**: poslední stanice úseku.
3. **Přes** (nepovinné): když mezi stanicemi vede víc tratí.
4. **Datum** (povinné): den, podle kterého se vlaky hledají.
5. **Odjezd od / do** (nepovinné): omezí vlaky na část dne.
6. **Výluka v úseku od / do**: tabulka se sama rozdělí na pásma vlak – náhradní autobusová doprava – vlak.
7. **Najít vlaky** ukáže seznam. Vlaky, které nechcete, odškrtněte.
8. **Vložit do projektu** vyplní tabulku, při zaškrtnutí „Vyplnit i směr ZPĚT“ i opačný směr. Časy autobusů NAD pak doplníte ručně.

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
7. **Pásmo**: v rozbalovacím seznamu zvolíte vlak nebo náhradní autobusovou dopravu, tlačítkem **+ zastávka** přidáte řádek.
8. **Vypsat na tabuli**: ANO znamená, že se spoj ukazuje na informační tabuli ve stanici. Ve výstupu se u něj vytiskne šedé kolečko.
### Zastávky a časy v pásmu

![Pásmo s posuvníkem, posunem zastávek a mazáním časů](docs/navod/08-pasma-zastavky.png)

1. **Posuvník pásma** posouvá sloupce spojů stejně jako posuvník pod tabulkou.
2. **▲ ▼** posune zastávku o řádek nahoru nebo dolů. Časy spojů se posunou se zastávkou.
3. **+** vloží novou prázdnou zastávku hned pod tuto (tlačítko **+ zastávka** v záhlaví pásma ji přidá na konec). **✕** zastávku smaže.
4. **smazat časy** smaže všechny časy spoje jen v tomto pásmu, číslo, druh a značky zůstanou. Klikněte dvakrát (první klik se zeptá „Opravdu smazat?“).

> Zápis časů: `8:05` běžný čas · `x8:47` zastavuje na znamení · `|` projíždí. Značky spoje (kolo, vozík, bus…) vyberete klepnutím do řádku **Značky**.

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
> Data zůstávají jen ve vašem prohlížeči a v souborech, které stáhnete. Nic se neodesílá na server.

_Snímky obrazovky jsou z aplikace k 5. 12. 2026 s ukázkovými daty. Podrobný popis formátů a šablony je v [README](README.md)._
