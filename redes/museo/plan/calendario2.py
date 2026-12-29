import json
B='/tmp/claude-0/s/051668647228/scratchpad/entrega/'
cola={x['video']:x['textos'] for x in json.load(open(B+'cola-buffer.json'))}
old={x['video']:x for x in json.load(open(B+'calendario.json'))}
dias=['Mar 29 dic','Mié 30 dic','Jue 31 dic','Vie 1 ene','Sáb 2 ene','Dom 3 ene','Lun 4 ene','Mar 5 ene','Mié 6 ene','Jue 7 ene','Vie 8 ene','Sáb 9 ene','Dom 10 ene','Lun 11 ene','Mar 12 ene','Mié 13 ene','Jue 14 ene']
iso=['2026-12-29','2026-12-30','2026-12-31']+['2027-01-%02d'%d for d in range(1,15)]
pares='21 03|04 23|05 30|07 06|26 14|24 16|22 27|28 42|41 45|46 29|32 10|33 13|43 44|12 08|15 31|09 11'.split('|')
ig=[p.split() for p in pares]
assert sorted(sum(ig,[]))==sorted(old) and len(old)==32
tf=[['01','02']]+ig[1:]+[['21','03']]
info=dict(old); info['01']={'titulo':'Tu mancuerna','asset':'6b32fb2f720ff4eb2bf0c805'}; info['02']={'titulo':'No tocar','asset':'6b32fb2f720ff4eb2bf0c806'}
out=[]
for red,cal in (('instagram',ig),('tiktok',tf),('facebook',tf)):
  for d,p in enumerate(cal):
    for v,h in zip(p,('12:30','18:30')):
      out.append(dict(red=red,dueAt=f'{iso[d]}T{h}:00-05:00',video=v,titulo=info[v]['titulo'],asset=info[v]['asset'],texto=cola[v][red]))
json.dump(out,open(B+'calendario-2-diarios.json','w'),ensure_ascii=False,indent=1)
md=['# Calendario: 2 videos diarios (Instagram, TikTok y Facebook)','','| Día | 12:30 p. m. | 6:30 p. m. |','|---|---|---|']
for d,p in enumerate(ig): md.append(f"| {dias[d]}{'*' if d==0 else ''} | {info[p[0]]['titulo']} | {info[p[1]]['titulo']} |")
md+=['','\\* El 29 sale eso en Instagram. En TikTok y Facebook salen «Tu mancuerna» y «No tocar», que ya están en Instagram; «Meta a medias» y «Agenda» salen allá el jueves 14 de enero.']
open(B+'calendario-2-diarios.md','w').write('\n'.join(md)+'\n'); print('\n'.join(md))
for o in out:
  if o['video'] in('06','26','14','30','07') and not(o['red']=='instagram' and o['video'] in('30','07')): print(o['red'],o['video'],o['asset'],json.dumps(o['texto'],ensure_ascii=False))
