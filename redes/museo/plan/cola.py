"""Cola local para Buffer: texto adaptado a cada red y fecha propuesta (hora de Colombia). python3 -I cola.py"""
import json, re, os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'textos.py')).read().split("DIAS=")[0])
T.update({
'41':'9 pendientes y no haces ninguno.\n\nEscoge uno: tu misión de hoy. Lo demás puede esperar.\n\n¿Cuál es la tuya? minuvo.app\n\n#productividad #pendientes #enfoque',
'42':'Te acuestas pensando en lo que no hiciste.\n\nAntes de dormir, cierra el día: cómo te fue y algo bueno. Toma medio minuto.\n\n¿Qué te salió bien hoy? minuvo.app\n\n#gratitud #dormir #hábitos',
'43':'¿En qué se te fue la semana?\n\nMírala en un minuto: lo que sí hiciste, lo que más repetiste y tus horas de enfoque. Tu semana en un minuto es parte de Plus.\n\n¿Qué hiciste esta semana? minuvo.app\n\n#productividad #logros #semana',
'44':'Suena la alarma y abres redes.\n\nCon una rutina guiada vas un paso a la vez, cada uno con su tiempo. Las rutinas guiadas son parte de Plus.\n\n¿Qué haces al despertar? minuvo.app\n\n#rutinademañana #mañanas #hábitos',
'45':'Mi planta se fue de viaje y me trajo una postal.\n\nCumples tus 3 misiones del día y llega un lugar nuevo. Hay 12. Las postales son parte de Plus.\n\n¿Qué lugar te gustaría? minuvo.app\n\n#mascotavirtual #postales #hábitos',
'46':'«Solo miro un segundito».\n\nEn modo estricto, si sales más de 15 segundos, la planta de esa sesión se seca. Tus minutos cuentan igual.\n\n¿Aguantas 25 minutos? minuvo.app\n\n#concentración #estudiar #enfoque',
})
def redes(txt):
    partes = txt.split('\n\n'); tags = partes[-1].split() if partes[-1].startswith('#') else []; cuerpo = partes[:-1] if tags else partes
    txt_ = '\n\n'.join(cuerpo)
    pregunta = next((p for p in reversed(cuerpo) if '?' in p), '')
    corto = [cuerpo[0]] + ([re.sub(r'\s+', ' ', re.sub(r'\.?\s*(?:Siémbrala en|Entra a|Entra en)?\s*minuvo\.app\.?', '.', pregunta)).replace('?.', '?').strip(' .') + ('' if pregunta.rstrip().endswith('minuvo.app') and '?' in pregunta else '.')] if pregunta and pregunta != cuerpo[0] else [])
    plus = [f for p in cuerpo for f in re.split(r'(?<=\.)\s+', p) if 'Plus' in f]
    if plus and not any('Plus' in c for c in corto): corto.append(plus[0])
    return dict(
        instagram=txt_.replace('minuvo.app\n', 'minuvo.app (enlace en el perfil)\n') + ('' if 'perfil' in txt_ else '\n\nEnlace en el perfil.') + '\n\n' + ' '.join(tags),
        tiktok='\n\n'.join(corto) + '\n\nEnlace en el perfil.\n\n' + ' '.join(tags[:3]),
        facebook=re.sub(r'(?<![./\w])(app\.)?minuvo\.app', lambda m: 'https://' + m.group(0), txt_) + '\n\n' + ' '.join(tags[:2]))
# Propuesta: solo el 11 y el 12 están aprobados para programar; lo demás espera el sí.
CAL = [('2026-12-29','01','02'),('2026-12-30','03','04'),('2026-12-31','05','06'),('2027-01-01','07','08'),('2027-01-02','11','12'),('2027-01-03','15','16'),('2027-01-04','13','14'),('2027-01-05','09','10'),('2027-01-06','46','45'),('2027-01-07','41','44'),('2027-01-08','43','42')]
cola = []
for dia, a, b in CAL:
    for hora, i in (('11:30', a), ('18:30', b)):
        archivo = f'listo/nuevos/minuvo-{i}.mp4' if int(i) > 40 else f'listo/museo2/minuvo-{i}.mp4'
        cola.append(dict(video=i, fecha=f'{dia}T{hora}:00-05:00', archivo=archivo, textos=redes(T[i])))
for i in (str(n) for n in range(21, 34) if n != 25):
    cola.append(dict(video=i, fecha=None, archivo=f'listo/viejos/minuvo-{i}.mp4', textos=redes(T[i])))
malas = [(c['video'], r) for c in cola for r, x in c['textos'].items() if re.search('gratis|sin cuenta|sin crear|te mando|te cuento|te contesto|https://https', x, re.I)]
json.dump(cola, open('cola-buffer.json', 'w'), ensure_ascii=False, indent=1)
print(len(cola), 'videos; textos con problema:', malas)
