#!/bin/sh
# Připraví pracovní složku /home/user/work pro sady T-ČD, T-Dopravci, T-Organizátoři (viz testy/README.md).
# Testovací PDF nejsou v repozitáři (jsou to dokumenty dopravců); leží ve sdílené složce projektu Test_VJR.
set -e
R=$(cd "$(dirname "$0")/../.." && pwd); W=/home/user/work; T=${VJR_TESTDATA:-/mnt/project-files/Test_VJR}
mkdir -p $W/pdf $W/orig /home/user/tools
cp "$R"/testy/import/*.js "$R"/testy/import/*.py "$R"/testy/import/*.sh $W/
[ -d /home/user/tools/node_modules/pdfjs-dist ] || (cd /home/user/tools && npm init -y >/dev/null && npm i pdfjs-dist@3.11.174 jspdf@2.5.1 xlsx@0.18.5)
python3 - "$T" "$W" <<'PY'
import os,shutil,unicodedata,re,glob,sys
B,W=sys.argv[1],sys.argv[2]
asc=lambda s: re.sub(r'[^A-Za-z0-9._-]+','_',unicodedata.normalize('NFD',s).encode('ascii','ignore').decode())
for f in glob.glob(B+'/pdf/*.pdf'): shutil.copy(f,f'{W}/pdf/'+asc(os.path.basename(f)))                      # cz-  = 38 PDF ČD
for f in glob.glob(B+'/CD-nove/pdf/*.pdf'): shutil.copy(f,f'{W}/pdf/zy-CDnove-'+asc(os.path.basename(f)))    # zy-  = nové PDF ČD z hlídání
for d in ['Arriva','GWTR','KZC','Laenderbahn','RailwayCapital']:                                              # zz-  = ostatní dopravci
  for f in glob.glob(f'{B}/{d}/pdf/*.pdf'): shutil.copy(f,f'{W}/pdf/zz-{d}-'+asc(os.path.basename(f)))
for d in glob.glob(B+'/Organizatori/*/'):                                                                     # zo-  = krajští organizátoři
  o=os.path.basename(d.rstrip('/'))
  for f in glob.glob(d+'pdf/*.pdf'): shutil.copy(f,f'{W}/pdf/zo-{o}-'+asc(os.path.basename(f)))
PY
cd $W && for f in pdf/*.pdf; do pdftotext -layout "$f" "orig/$(basename "$f" .pdf).txt" 2>/dev/null; done
rm -rf sh0 sh1 sh2 sh3 && mkdir sh0 sh1 sh2 sh3 && i=0 && for f in pdf/*.pdf; do ln -s ../$f sh$((i%4))/; i=$((i+1)); done
echo "PDF: $(ls pdf | wc -l)"
