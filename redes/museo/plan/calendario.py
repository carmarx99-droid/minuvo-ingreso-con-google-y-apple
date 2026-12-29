import json,os
S=os.path.dirname(os.path.abspath(__file__))
A={'01':'6b32fb2f720ff4eb2bf0c805','02':'6b32fb2f720ff4eb2bf0c806','03':'6b32ff4dad5661ec9cd6d05a','04':'6b32ff4e720ff4eb2bf0cee0','05':'6b32ff4e720ff4eb2bf0cee2','06':'6b32ff4e6955cd1255327199','07':'6b32ff4fb9f28b2a71446507','08':'6b32ff4f4fa709dd83883dfc','09':'6b32ff506955cd125532719b','10':'6b32ff50720ff4eb2bf0cee7','11':'6b32ea006955cd1255324c58','12':'6b32ea016955cd1255324c59','13':'6b32ff50720ff4eb2bf0cee9','14':'6b32ff51174c323f51e2fa7a','15':'6b32ff51ad5661ec9cd6d060','16':'6b32ff526955cd12553271a1','21':'6b32e818720ff4eb2bf0a5b9','22':'6b32e818720ff4eb2bf0a5ba','23':'6b32e819366ceb3c11b377d5','24':'6b32e8196955cd12553248e5','26':'6b32e81a366ceb3c11b377d8','27':'6b32e81aad5661ec9cd6a72b','28':'6b32e81b4fa709dd83881523','29':'6b32e81b720ff4eb2bf0a5be','30':'6b32e81b720ff4eb2bf0a5c0','31':'6b32e81c366ceb3c11b377dc','32':'6b32e81c720ff4eb2bf0a5c2','33':'6b32e81d4fa709dd83881529','41':'6b32ff52720ff4eb2bf0ceec','42':'6b32ff53366ceb3c11b3a0ae','43':'6b32ff536955cd12553271a5','44':'6b32ff5338c905d7d84a1e1b','45':'6b32ff54174c323f51e2fa80','46':'6b32ff54b9f28b2a71446510'}
N={'03':'Agenda','04':'Tu energía','05':'Color de 2026','06':'Tu vitrina','07':'Sofá','08':'Lluvia u olas','09':'61 horas','10':'Celular en la mesa','11':'Sin tienda','12':'Tarjetas de repaso','13':'Qué flor','14':'Tú o tu mancuerna','15':'Ahorita','16':'Lunes','21':'Meta a medias','22':'Para después','23':'App que regaña','24':'Sin energía','26':'Meta 2027','27':'Año en píxeles','28':'Fallaste ayer','29':'Estudien juntos','30':'Mañana empiezo','31':'Celular cada 5 min','32':'Instalar','33':'La ropa','41':'Misión del día','42':'Cierre del día','43':'Tu semana','44':'Rutinas','45':'Postales','46':'Modo estricto'}
D=[('2026-12-29','Mar 29',['21','03','23']),('2026-12-30','Mié 30',['04','22','05']),('2026-12-31','Jue 31',['41','28','30']),('2027-01-01','Vie 1',['07','06','27']),('2027-01-02','Sáb 2',['26','46','14']),('2027-01-03','Dom 3',['45','24','16']),('2027-01-04','Lun 4',['32','12','08']),('2027-01-05','Mar 5',['15','29','42']),('2027-01-06','Mié 6',['33','43','31']),('2027-01-07','Jue 7',['09','10','11']),('2027-01-08','Vie 8',['13','44'])]
rows=[];md=['# Calendario: 3 videos diarios (Instagram, TikTok y Facebook)','','| Día | 8:15 a. m. | 12:30 p. m. | 6:30 p. m. |','|---|---|---|---|']
seen=[]
for i,(f,lab,v) in enumerate(D):
    hs=['14:40','16:30','18:30'] if i==0 else ['08:15','12:30','18:30']
    for h,x in zip(hs,v): rows.append({'dueAt':f'{f}T{h}:00-05:00','video':x,'titulo':N[x],'asset':A[x]}); seen.append(x)
    c=[N[x] for x in v]+['—']*(3-len(v))
    if i==0: md.append(f'| {lab}* | {c[0]} (2:40) | {c[1]} (4:30) | {c[2]} (6:30) |')
    else: md.append(f'| {lab} | '+' | '.join(c)+' |')
md+=['','\\* Mar 29 además: «Tu mancuerna» y «No tocar» a las 8:15 en TikTok y Facebook (ya salieron en Instagram).']
assert len(seen)==len(set(seen))==32
json.dump(rows,open(f'{S}/calendario.json','w'),ensure_ascii=False,indent=1)
open(f'{S}/calendario.md','w').write('\n'.join(md)+'\n')
print(len(rows))
print(' | '.join(f"{r['dueAt'][5:16]} v{r['video']} {r['asset']}" for r in rows))
