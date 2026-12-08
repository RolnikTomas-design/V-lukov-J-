import json,re,os,sys,unicodedata
D='/home/user/work'
OUT=sys.argv[1] if len(sys.argv)>1 else 'out'
src=open('/home/user/repo/src/data.js',encoding='utf-8').read()
m=re.search(r'KJR_STANICE=(\[.*?\])\s*[;\n]',src,re.S)
def norm(s): return ''.join(c for c in unicodedata.normalize('NFD',s.lower()) if unicodedata.category(c)!='Mn').replace(' ','').replace('.','').replace('-','')
ST={norm(x['n']) for x in json.loads(m.group(1))}
T=re.compile(r'^x?(\d{1,2}):(\d{2})$')
def tm(v):
    mm=T.match(v or ''); 
    return int(mm[1])*60+int(mm[2]) if mm and int(mm[1])<24 and int(mm[2])<60 else None
rep={}
for f in sorted(os.listdir(D+'/'+OUT)):
    j=json.load(open(f'{D}/{OUT}/{f}/import.json'))
    txt=open(f'{D}/orig/{f}.txt',encoding='utf-8',errors='ignore').read()
    # odhad časů v originálu: řádky se ≥2 časy
    ot=0
    for ln in txt.splitlines():
        ts=re.findall(r'(?<![\d.])\d{1,2}[ :]\d{2}(?![\d.])',ln)
        if len(ts)>=2: ot+=len(ts)
    r={'tabulek':len(j['imp']),'meta':j['meta'],'dopravce':sorted({i['carrier'] for i in j['imp']}),'typ':sorted({i['typ'] for i in j['imp']}),'orig_casu':ot}
    rows=cols=cas=bad=nonmono=0; heads=cis=druh=ze=do=zn=0; names=unk=0; unkn=[]; trat=set(); emptycols=0; tiny=0; bustypcols=0
    for it in j['imp']:
        rows+=len(it['rows']); cols+=len(it['head']); trat.add(it.get('trat',''))
        if len(it['rows'])<2 or len(it['head'])<1: tiny+=1
        for h in it['head']:
            heads+=1; cis+=bool(h['cislo']); druh+=bool(h['druh']); ze+=bool(h.get('ze')); do+=bool(h.get('do')); zn+=bool(h.get('zn')); bustypcols+=h.get('typ')=='bus'
        for r_ in it['rows']:
            if r_['name']:
                names+=1
                n=norm(r_['name'])
                if n not in ST and not any(n.startswith(s) and len(s)>4 for s in ()): unk+=1; unkn.append(r_['name'])
            for v in r_['cells']:
                if v and v!='|':
                    cas+=1
                    if tm(v) is None: bad+=1
        for c in range(len(it['head'])):
            seq=[tm(r_['cells'][c]) for r_ in it['rows'] if c<len(r_['cells']) and tm(r_['cells'][c]) is not None]
            for a,b in zip(seq,seq[1:]):
                if b<a and not (a>1200 and b<240): nonmono+=1
    r.update(dict(radku=rows,spoju=cols,casu=cas,spatnych=bad,neklesajici_poruseni=nonmono,cislo_spoje=f'{cis}/{heads}',druh=f'{druh}/{heads}',ze=f'{ze}/{heads}',do=f'{do}/{heads}',znacky=f'{zn}/{heads}',bus_sloupcu=bustypcols,
      stanic_mimo_KJR=f'{unk}/{names}',priklady_mimo=sorted(set(unkn))[:12],trate=sorted(trat),male_tabulky=tiny,
      vystup_pdf=os.path.exists(f'{D}/{OUT}/{f}/vystup.pdf'),chyby=open(f'{D}/{OUT}/{f}/errors.txt').read().strip()))
    r['pokryti']=round(cas/ot,2) if ot else None
    rep[f]=r
json.dump(rep,open(D+'/eval.json','w'),ensure_ascii=False,indent=1)
for f,r in rep.items():
    print(f"{f[3:]:22} tab{r['tabulek']:3} ř{r['radku']:4} sp{r['spoju']:4} č{r['casu']:5}/{r['orig_casu']:5} pokr={r['pokryti']} bad={r['spatnych']} mono={r['neklesajici_poruseni']} čís={r['cislo_spoje']} druh={r['druh']} bus={r['bus_sloupcu']} mimoKJR={r['stanic_mimo_KJR']} tr={r['trate']} car={r['dopravce']} typ={r['typ']}")
    print('    meta',r['meta'], '| mimo:',r['priklady_mimo'][:8])
