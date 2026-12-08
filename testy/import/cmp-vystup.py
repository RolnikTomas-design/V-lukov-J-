# T-Výstup: porovná obrázky stran výstupu (vystup-N.png) dvou běhů importu. Použití: python3 cmp-vystup.py out-base out-new
import os,sys
A,B=sys.argv[1],sys.argv[2]; same=0; diff=[]
for f in sorted(os.listdir(A)):
  for g in sorted(os.listdir(f'{A}/{f}')):
    if g.startswith('vystup-') and g.endswith('.png'):
      p=f'{B}/{f}/{g}'
      if os.path.exists(p) and open(f'{A}/{f}/{g}','rb').read()==open(p,'rb').read(): same+=1
      else: diff.append(f)
print('stejných stran',same,'| jiných',len(diff)); print('soubory s jiným výstupem:',sorted(set(diff)))
