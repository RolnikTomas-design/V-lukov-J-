#!/usr/bin/env python3
"""Otevře docx v LibreOffice, obnoví pole a rejstříky (obsah, seznam obrázků) a uloží PDF."""
import sys, time, subprocess, uno, os
from com.sun.star.beans import PropertyValue
src, pdf = map(os.path.abspath, sys.argv[1:3])
proc = subprocess.Popen(['soffice', '--headless', '--invisible', '--norestore',
                         '--accept=socket,host=localhost,port=2002;urp;'])
ctx = None
for _ in range(60):
    try:
        local = uno.getComponentContext()
        res = local.ServiceManager.createInstanceWithContext('com.sun.star.bridge.UnoUrlResolver', local)
        ctx = res.resolve('uno:socket,host=localhost,port=2002;urp;StarOffice.ComponentContext')
        break
    except Exception:
        time.sleep(0.5)
smgr = ctx.ServiceManager
desk = smgr.createInstanceWithContext('com.sun.star.frame.Desktop', ctx)
def pv(n, v):
    p = PropertyValue(); p.Name = n; p.Value = v; return p
doc = desk.loadComponentFromURL(uno.systemPathToFileUrl(src), '_blank', 0, (pv('Hidden', True),))
for _ in range(2):
    doc.getTextFields().refresh()
    ix = doc.getDocumentIndexes()
    for i in range(ix.getCount()):
        ix.getByIndex(i).update()
    doc.refresh()
doc.storeToURL(uno.systemPathToFileUrl(pdf), (pv('FilterName', 'writer_pdf_Export'),))
doc.close(True)
try:
    desk.terminate()
except Exception:
    pass
proc.wait(timeout=30)
print('ok', pdf)
