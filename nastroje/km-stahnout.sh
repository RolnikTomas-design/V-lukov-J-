#!/bin/sh
# Stáhne traťové tabulky knižního JŘ (PDF, cz-kNNN-RRMMDD-01.pdf) z www.cd.cz do složky $1 a z nich vytvoří km-trati.json.
# Použití: sh nastroje/km-stahnout.sh /tmp/kjr   (potřebuje curl a python3 s pdfplumber)
set -e
D=${1:-/tmp/kjr}; mkdir -p "$D"
B=https://www.cd.cz/jizdni-rad/tratove-jizdni-rady
for i in "" $(seq 1 40); do curl -fsS "$B/$i" || true; done | grep -oi 'files/cz-k[0-9a-z]*-[0-9]\{6\}-[0-9]*\.pdf' | sort -u > "$D/seznam.txt"
# u každé tratě jen nejnovější vydání
sed 's|.*cz-k\([0-9a-z]*\)-\([0-9]*\)-.*|\1 \2 &|' "$D/seznam.txt" | sort -k1,1 -k2,2r | awk '!s[$1]++ {print $3}' > "$D/nove.txt"
(cd "$D" && sed "s|^|$B/|" nove.txt | xargs -P 8 -n 10 curl -fsS --remote-name-all)
python3 "$(dirname "$0")/km.py" "$(dirname "$0")/../km-trati.json" "$D"
