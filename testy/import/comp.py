import json
A=json.load(open('eval-base.json'));B=json.load(open('eval-new.json'))
def frac(s): a,b=s.split('/'); return int(a),int(b)
rows=[];worse=[]
for f in A:
    a,b=A[f],B[f]
    ca,ta=frac(a['cislo_spoje']); cb,tb=frac(b['cislo_spoje'])
    da=bool(a['meta']['od'] or a['meta']['do']); db=bool(b['meta']['od'] or b['meta']['do'])
    r=(f,a['casu'],b['casu'],a['orig_casu'],ca,ta,cb,tb,a['spatnych'],b['spatnych'],a['neklesajici_poruseni'],b['neklesajici_poruseni'],da,db,a['dopravce'],b['dopravce'],a['vystup_pdf'],b['vystup_pdf'],a['chyby'],b['chyby'])
    rows.append(r)
    w=[]
    if b['casu']<a['casu']: w.append(f"časy {a['casu']}->{b['casu']}")
    if cb<ca: w.append(f'čísla {ca}->{cb}')
    if b['spatnych']>a['spatnych']: w.append('špatné časy')
    if b['neklesajici_poruseni']>a['neklesajici_poruseni']: w.append(f"pořadí {a['neklesajici_poruseni']}->{b['neklesajici_poruseni']}")
    if da and not db: w.append('datum')
    if a['meta']['od'] and a['meta']!=b['meta'] and (a['meta']['od'],a['meta']['do'])!=(b['meta']['od'],b['meta']['do']): w.append(f"datum {a['meta']['od']}..{a['meta']['do']} -> {b['meta']['od']}..{b['meta']['do']}")
    if a['dopravce']!=b['dopravce']: w.append(f"dopravce {a['dopravce']}->{b['dopravce']}")
    if a['vystup_pdf'] and not b['vystup_pdf']: w.append('PDF')
    if b['chyby']: w.append('chyby')
    if w: worse.append((f,w))
json.dump(rows,open('comp.json','w'),ensure_ascii=False)
for f,w in worse: print(f,w)
def tot(pref):
    s=[r for r in rows if r[0].startswith(pref)]
    return dict(n=len(s),casy=(sum(r[1] for r in s),sum(r[2] for r in s),sum(r[3] for r in s)),cisla=(sum(r[4] for r in s),sum(r[5] for r in s),sum(r[6] for r in s),sum(r[7] for r in s)),datum=(sum(r[12] for r in s),sum(r[13] for r in s)),bad=(sum(r[8] for r in s),sum(r[9] for r in s)),mono=(sum(r[10] for r in s),sum(r[11] for r in s)),pdf=(sum(r[16] for r in s),sum(r[17] for r in s)))
for p in ['cz','zy','zz-Arriva','zz-GWTR','zz-KZC','zz-Laender','zz-Railway','zo']: print(p,tot(p))
