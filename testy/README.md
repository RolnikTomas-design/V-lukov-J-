# Testy aplikace (modulární regresní testy)

Každá změna aplikace se testuje **před a po** úpravě. Podle toho, které moduly změna zasáhne
(mapa modulů a sad je v [../MODULY.md](../MODULY.md)), stačí spustit jen část sad.
Výsledek testu se zapisuje do [../CHANGELOG.md](../CHANGELOG.md) k dané verzi.

## Sady

| Sada | Co obsahuje | Jak spustit |
| --- | --- | --- |
| Kouřový test | aplikace se načte, ukázka, uložení a otevření projektu, export PDF | `node testy/t-editor.js` (je součástí T-Editor) |
| T-ČD | 38 PDF ČD (regresní korpus `Test_VJR/pdf`, prefix `cz-`) + nová PDF ČD z hlídání (`zy-`) | `import/` níže |
| T-Dopravci | Arriva, GW Train, KŽC, Länderbahn, Railway Capital (prefix `zz-`) | `import/` níže |
| T-Organizátoři | PID, IDSOK, DÚK, IDZK, Vysočina, IDS JMK, IDOL, KODIS (prefix `zo-`) | `import/` níže |
| T-Editor | 25 automatických scénářů ovládání editoru (posun zastávek, mazání časů, posuvníky, tmavý režim, smíšené pásmo, sbalené záhlaví spoje, uložení a otevření projektu, PDF) | `node testy/t-editor.js index.html [složka na snímky]` |
| T-Výstup | obrázky stran výstupu z běhů importu, porovnání bajt po bajtu | `python3 cmp-vystup.py out-base out-new` |
| T-CIS | 14 pevných dotazů (+ 3 kontroly poznámek CIS nad daty od 1.3.0: `Test_VJR/kolo5/vlaky-jr-zmrazeno-2026-12-08b.json`) předvyplnění z JŘ vlaků nad zmrazenou kopií dat (`Test_VJR/kolo4/vlaky-jr-zmrazeno-2026-12-08.json`): roční JŘ / aktuální stav, odbočující vlaky, rozpětí dnů, NAD celá trasa, linka a značky, seznam náhradních zastávek | `node testy/t-cis.js <zmrazená data> [složka na snímky]` |
| T-VlnaB | 19 kontrol verze 1.9.0: průjezdné vlaky (Brno – Nezamyslice), výběr skupin, číselné řady, úsek NAD pro skupinu, donačtení do tabulky, smíšené pásmo, kopie s posunem, dopočet časů, export XLSX a zpětný import | `node testy/t-vlnab.js <zmrazená data> [složka na snímky]` |
| T-1.10 | 20 kontrol verzí 1.10.0 a 1.11.0 (tlačítko Import z ASW JŘ u pásma NAD): čísla spojů u kopií, „--“ → ⇔, řádek pod nadpisem, čitelnost polí, tlačítko km (projekt ROV 53014), skupina podle dopravce a linky, pásmo NAD bez spojů + import ASW | `node testy/t-v110.js <zmrazená data> [složka ASW] [složka na snímky]` |
| T-ASW | 17 kontrol: import NAD z exportů ASW JŘ (pilot ROV 53014, `Test_VJR/ASW`) do předvyplněných vlaků HK – Turnov, pořadí sloupců jako ve Wordu, R/Z, ×, K, seznam všech zastávek NAD s umístěním, stránkování, paleta barev, nepřetržitá výluka, náhled v okně, připomínka | `node testy/t-asw.js <Test_VJR/ASW> <zmrazená data> [složka na snímky]` |

## Import (T-ČD, T-Dopravci, T-Organizátoři)

Testovací PDF nejsou v repozitáři (jsou to dokumenty dopravců), leží ve sdílené složce projektu `Test_VJR`.
Nástroje potřebují Node.js, Playwright s Chromiem, `pdftotext` a npm balíčky `pdfjs-dist@3.11.174 jspdf@2.5.1 xlsx@0.18.5`
(knihovny z cdnjs se v testu podstrkují z npm).

```sh
sh testy/import/pripravit.sh                 # zkopíruje PDF do /home/user/work, převede texty, rozdělí do 4 dávek
cd /home/user/work
git -C /home/user/repo stash; sh mk.sh; cp app-test.html app-base.html; git -C /home/user/repo stash pop   # verze PŘED
sh runall.sh app-base.html out-base && python3 eval.py out-base && cp eval.json eval-base.json
sh mk.sh; cp app-test.html app-new.html                                                                   # verze PO
sh runall.sh app-new.html out-new && python3 eval.py out-new && cp eval.json eval-new.json
python3 cmp.py out-base out-new      # rozdíly v načtených tabulkách (názvy, časy, čísla, platnost)
python3 comp.py                      # souhrnné metriky po skupinách a seznam zhoršení
python3 cmp-vystup.py out-base out-new
```

Celý běh 105 PDF trvá asi 2 minuty. Jen vybrané soubory: `node run.js $PWD/app-new.html pdf out-try KODIS k244`.

Pomůcky pro ladění jednoho PDF: `node lines.js soubor.pdf [strana]` (řádky textu se souřadnicemi),
`node dbg.js soubor.pdf "výraz"` (vyhodnotí výraz nad `pages` a funkcemi importu `__T`).

## Kdy stačí dílčí test a kdy komplexní

- **Dílčí:** změna v jednom nebo dvou modulech, které nejsou sdílené. Spustí se kouřový test + sady dotčených modulů.
- **Komplexní (všechny sady):** změna v jádru importu (M1) nebo v sazbě (M5), změna formátu uloženého projektu,
  změna ve 3 a více modulech, 30 dní od posledního komplexního testu, přechod na nový roční JŘ, před předáním aplikace.
