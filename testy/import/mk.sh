#!/bin/sh
# sestaví index.html z repa a vytvoří testovací kopii s háčkem __T
cd "${VJR_REPO:-/home/user/repo}" && python3 build.py >/dev/null && python3 - <<'PY'
t=open("index.html",encoding='utf-8').read()
k="let IMPMETA = { od: '', do: '', cas: '', trasa: '', use: true };"
assert t.count(k)==1
t=t.replace(k,k+"\nwindow.__T={get IMP(){return IMP},get IMPMETA(){return IMPMETA},get P(){return P},pdfPages,pdfTables,pdfMeta,pdfLines,pdfValidity,pdfCleanName};")
open('/home/user/work/app-test.html','w',encoding='utf-8').write(t)
PY
