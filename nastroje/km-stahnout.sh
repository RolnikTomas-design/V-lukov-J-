#!/bin/sh
# Stáhne traťové tabulky knižního JŘ (PDF, cz-kNNN-RRMMDD-01.pdf) z www.cd.cz do složky $1 a z nich vytvoří km-trati.json.
# Použití: sh nastroje/km-stahnout.sh /tmp/kjr   (potřebuje curl a python3 s pdfplumber)
set -e
D=${1:-/tmp/kjr}; mkdir -p "$D"
B=https://www.cd.cz/jizdni-rad/tratove-jizdni-rady
for i in "" $(seq 1 40); do curl -fsS "$B/$i" || true; done | grep -oi 'files/cz-k[0-9a-z]*-[0-9]\{6\}-[0-9]*\.pdf' | sort -u > "$D/seznam.txt"
# u každé tratě jen nejnovější vydání
sed 's|.*cz-k\([0-9a-z]*\)-\([0-9]*\)-.*|\1 \2 &|' "$D/seznam.txt" | sort -k1,1 -k2,2r | awk '!s[$1]++ {print $3}' > "$D/nove.txt"
# stránky se seznamem neodkazují na všechny tratě (např. 041, 024, 082): ostatní čísla 001–349 zkusit přímo s datem nejnovějšího vydání
V=$(sed 's|.*cz-k[0-9a-z]*-\([0-9]*\)-.*|\1|' "$D/nove.txt" | sort | tail -1)
for n in $(seq -w 1 349); do grep -q "cz-k$n-" "$D/nove.txt" || echo "files/cz-k$n-$V-01.pdf"; done > "$D/zkusit.txt"
(cd "$D" && sed "s|^|$B/|" nove.txt | xargs -P 8 -n 10 curl -fsS --remote-name-all)
# co se v dávce nestáhlo (výpadek spojení), zkusit ještě jednou po jednom
(cd "$D" && while read f; do [ -s "$(basename "$f")" ] || curl -fsS --retry 3 -O "$B/$f" || true; done < nove.txt)
# neexistující tratě vrací přesměrování (302) – stáhnout jen odpověď 200 s PDF
(cd "$D" && while read f; do curl -fsS -o "$(basename "$f")" -w '' --max-redirs 0 "$B/$f" 2>/dev/null || rm -f "$(basename "$f")"; done < zkusit.txt)
for f in "$D"/cz-k*.pdf; do head -c 4 "$f" | grep -q '%PDF' || rm -f "$f"; done
python3 "$(dirname "$0")/km.py" "$(dirname "$0")/../km-trati.json" "$D"
