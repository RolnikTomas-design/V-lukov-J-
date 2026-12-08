import json,sys,os
A,B=sys.argv[1],sys.argv[2]
def load(d,f):
    p=f'{d}/{f}/import.json'
    if not os.path.exists(p): return None
    j=json.load(open(p))
    for it in j['imp']:
        it.pop('id',None)
        if not it.get('split'): it.pop('split',None)
    return j
same=0
for f in sorted(os.listdir(A)):
    a,b=load(A,f),load(B,f)
    if a==b: same+=1; continue
    print('DIFF',f)
    if a['meta']!=b['meta']: print('  meta',a['meta'],'->',b['meta'])
    if a['status']!=b['status']: print('  status',a['status'][:80],'->',b['status'][:80])
    if len(a['imp'])!=len(b['imp']): print('  tabulek',len(a['imp']),'->',len(b['imp']))
    for i,(x,y) in enumerate(zip(a['imp'],b['imp'])):
        for k in set(x)|set(y):
            if x.get(k)!=y.get(k):
                if k=='rows':
                    nx=[r['name'] for r in x['rows']]; ny=[r['name'] for r in y['rows']]
                    if nx!=ny: print(f'  t{i} names',[n for n in nx if n not in ny],'->',[n for n in ny if n not in nx])
                    cx=[r['cells'] for r in x['rows']]; cy=[r['cells'] for r in y['rows']]
                    if cx!=cy:
                        n=0
                        for ri,(r1,r2) in enumerate(zip(x['rows'],y['rows'])):
                            for j,(c1,c2) in enumerate(zip(r1['cells'],r2['cells'])):
                                if c1!=c2:
                                    n+=1
                                    if n<=int(os.environ.get('NC','4')): print(f'  t{i} cell {r1["name"][:20]}[{j}] {c1!r}->{c2!r}')
                        print(f'  t{i} cells differ: {n}')
                    for r1,r2 in zip(x['rows'],y['rows']):
                        for kk in ('alt','trate','km'):
                            if r1.get(kk)!=r2.get(kk): print(f'  t{i} {kk}',r1.get(kk),'->',r2.get(kk))
                elif k=='head':
                    for kk in ('cislo','druh','typ','zn','ze','do'):
                        hx=[h.get(kk) for h in x['head']]; hy=[h.get(kk) for h in y['head']]
                        if hx!=hy: print(f'  t{i} head.{kk}',hx,'->',hy)
                else: print(f'  t{i} {k}',x.get(k),'->',y.get(k))
print('stejných',same,'z',len(os.listdir(A)))
