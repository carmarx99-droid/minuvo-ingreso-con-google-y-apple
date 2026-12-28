"""Las canciones de El Museo, tocadas por instrumentos reales grabados (FluidR3 GM, licencia MIT). Un género por video: ninguno se repite.
musica(id, bpm, pulsos) devuelve el audio estéreo; `python banda.py 01 [bpm pulsos]` deja solo la canción en salida/."""
import numpy as np, subprocess, tempfile, os, mido, json, sys
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; SF = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
AC = dict(M=(0,4,7), m=(0,3,7), M7=(0,4,7,11), m7=(0,3,7,10), d7=(0,4,7,10), m9=(0,3,7,10,14), M9=(0,4,7,11,14), p=(0,7,12), sus=(0,5,7), a9=(0,4,7,14))
# batería: letra -> nota GM
BAT = dict(b=36, r=38, R=40, p=39, h=42, H=46, c=49, C=57, d=51, a=37, t=45, T=50, q=54, v=56, s=70, k=75, o=63, O=62, l=64, w=60, W=61, m=65, M=66, g=69, z=82, n=53, u=41)
S16 = lambda s: [(i/4, x) for i, x in enumerate(s) if x != '.']
off = [(.5+i, .22) for i in range(4)]; och = [(i/2, .42) for i in range(8)]; largo = [(0, 3.9)]
# k tónica · m tiempo doble · sw swing · kit · prog · bat {pieza: compás de 16} · bajo (programa, [(pulso, dur, intervalo)]) · arm [(programa, ritmo, octava, volumen, paneo)] · mel (programas, [(pulso, semitono, dur)], compases)
# duck: cuánto respira con el bombo · extra: capa que entra en la segunda mitad · corte: False = sin pausa
E = {
'01': dict(gen='Disco funk', k=57, kit=0, prog=[(0,'m7'),(5,'d7'),(-4,'M7'),(-2,'d7')], bat=dict(b='x...x...x...x...', p='....x.......x...', r='....x..o....x.o.', H='..x...x...x...x.', h='x.o.x.o.x.o.x.o.'),
  bajo=(36,[(0,.2,0),(.5,.2,12),(.75,.2,0),(1.25,.2,10),(1.5,.2,12),(2,.2,0),(2.5,.2,12),(3,.2,7),(3.25,.2,10),(3.5,.4,12)]), arm=[(28,[(0,.1),(.25,.1),(.75,.1),(1.5,.1),(1.75,.1),(2.25,.1),(2.75,.1),(3.5,.1),(3.75,.1)],12,.8,.5),(48,largo,12,.45,-.3)],
  mel=((61,56),[(0,12,.3),(.75,12,.2),(1,15,.4),(1.75,12,.6),(3,10,.3),(3.5,12,.4),(4,14,.3),(4.75,14,.2),(5,17,.4),(5.75,14,.9),(8,15,.3),(8.75,15,.2),(9,19,.4),(9.75,15,.6),(11,14,.3),(11.5,15,.4),(12,17,.6),(13,14,.6),(14,10,.5),(14.75,14,.9)],4), extra=(48,24)),
'02': dict(gen='Electro swing', k=60, sw=.17, kit=0, prog=[(0,'m'),(0,'m'),(-4,'M'),(-5,'d7')], bat=dict(b='x...x...x...x...', p='....x.......x...', h='..x...x...x...x.', q='x.xxx.xxx.xxx.xx'),
  bajo=(32,[(0,.5,0),(1,.5,7),(2,.5,0),(3,.5,-5)]), arm=[(3,[(.5,.2),(1.5,.2),(2.5,.2),(3.5,.2)],12,1,.3)],
  mel=((71,59),[(0,12,.4),(.5,15,.4),(1,19,.4),(1.5,18,.4),(2,19,.9),(3,15,.4),(3.5,12,.4),(4,14,.4),(4.5,15,.4),(5,12,.9),(6.5,7,.4),(7,11,.4),(7.5,12,.4),(8,15,.4),(8.5,12,.4),(9,20,.4),(9.5,19,.4),(10,15,.9),(11,12,.4),(11.5,15,.4),(12,14,.4),(12.5,11,.4),(13,17,.4),(13.5,14,.4),(14,11,.4),(14.5,7,.4),(15,11,.8)],4), extra=(66,12), duck=.35),
'03': dict(gen='Pop punk', k=50, kit=16, prog=[(0,'M'),(7,'M'),(9,'m'),(5,'M')], bat=dict(b='x..xx...x..xx...', r='....x.......x...', H='x.x.x.x.x.x.x.x.', c='x...............'),
  bajo=(34,[(i/2,.45,0) for i in range(8)]), arm=[(30,och,0,1,-.9),(29,och,0,.9,.9)], pot=True,
  mel=((30,81),[(0,24,.9),(1,26,.45),(1.5,28,.9),(2.5,26,.45),(3,24,.9),(4,23,.9),(5,26,.9),(6,31,1.4),(7.5,28,.45),(8,28,.9),(9,26,.45),(9.5,24,.9),(10.5,21,.45),(11,24,.9),(12,26,.9),(13,24,.45),(13.5,21,.9),(15,26,.9)],4), extra=(18,12)),
'04': dict(gen='Eurodance', k=57, kit=24, prog=[(-4,'M'),(-2,'M'),(0,'m'),(3,'M')], bat=dict(b='x...x...x...x...', p='....x.......x...', H='..x...x...x...x.', h='xxxxxxxxxxxxxxxx'),
  bajo=(38,[(.5,.4,0),(1.5,.4,0),(2.5,.4,0),(3.25,.2,0),(3.5,.4,12)]), arm=[(1,[(0,.3),(.75,.3),(1.5,.3),(2.5,.3),(3.25,.3)],12,1,-.2),(50,largo,12,.5,.2)],
  mel=((81,80),[(0,15,.4),(.75,15,.4),(1.5,17,.4),(2,19,.9),(3,15,.9),(4,14,.4),(4.75,14,.4),(5.5,15,.4),(6,17,.9),(7,14,.9),(8,12,.4),(8.75,12,.4),(9.5,14,.4),(10,15,.9),(11,19,.9),(12,22,.9),(13,19,.45),(13.5,17,.9),(14.5,15,.4),(15,14,.9)],4), extra=(81,24), duck=.6),
'05': dict(gen='Himno de cine', k=52, m=2, kit=0, prog=[(0,'M'),(7,'M'),(9,'m'),(5,'a9')], bat=dict(u='x.....x.x.....x.', b='x.......x.......', T='............x.x.', r='............oxxx', c='x...............'),
  bajo=(48,[(0,3.9,0)]), arm=[(0,[(i/2,.48) for i in range(8)],12,1.1,0,'arp'),(48,[(i/2,.3) for i in range(8)],12,.6,.4),(52,largo,12,.6,-.3)],
  mel=((48,60),[(0,19,1.9),(2,16,.9),(3,19,.9),(4,23,2.9),(7,21,.9),(8,24,1.9),(10,21,.9),(11,24,.9),(12,28,1.9),(14,26,1.9)],4), extra=(61,12)),
'06': dict(gen='Himno de estadio', k=55, kit=16, prog=[(0,'M'),(5,'M'),(9,'m'),(7,'M')], bat=dict(b='x.x.....x.x.....', u='x.x.....x.x.....', p='....x.......x...', R='....x.......x...', s='..x...x...x...x.'),
  bajo=(34,[(0,.4,0),(.5,.4,0),(2,.4,0),(2.5,.9,0)]), arm=[(29,[(0,.4),(.5,1.2),(2,.4),(2.5,1.2)],0,1,.6),(18,largo,12,.7,-.5)], pot=True,
  mel=((52,53,61),[(0,19,.9),(1,19,.45),(1.5,16,.9),(3,19,.9),(4,21,1.9),(6,17,.9),(7,16,.9),(8,16,.9),(9,19,.45),(9.5,24,.9),(11,19,.9),(12,23,1.4),(13.5,21,.45),(14,19,1.9)],4), extra=(30,12)),
'07': dict(gen='Reggae de playa', k=60, kit=8, prog=[(0,'M'),(5,'M'),(0,'M'),(7,'M')], bat=dict(b='x...x...x...x...', a='....x.......x...', h='x.xxx.xxx.xxx.xx', o='...x..x....x.xx.'),
  bajo=(33,[(0,.7,0),(1,.3,4),(1.5,.4,7),(2.5,.4,4),(3,.3,0),(3.5,.4,-5)]), arm=[(17,[(.5,.2),(.75,.12),(1.5,.2),(2.5,.2),(2.75,.12),(3.5,.2)],12,1,.4),(28,off,12,.9,-.5)],
  mel=((114,73),[(0,19,.4),(.5,16,.4),(1,19,.4),(1.5,24,.9),(3,21,.4),(3.5,19,.4),(4,21,.4),(4.5,17,.4),(5,21,.4),(5.5,24,.9),(7,23,.4),(7.5,21,.4),(8,19,.4),(8.5,16,.4),(9,19,.4),(9.5,28,.9),(11,26,.4),(11.5,24,.4),(12,26,.7),(13,23,.4),(13.5,19,.9)],4), extra=(12,12), corte=False),
'08': dict(gen='Drum and bass con lluvia', k=54, m=2, kit=24, prog=[(-4,'M9'),(-2,'a9'),(0,'m9'),(3,'M7')], bat=dict(b='x.........x.....', r='....x.......x...', R='.......o.o.....o', h='x.x.x.x.x.x.x.x.', d='..x...x...x...x.'),
  bajo=(38,[(0,1.4,0),(1.5,.4,0),(2.5,1.4,0)]), arm=[(4,[(0,1.4),(1.5,1),(2.75,1.2)],12,1.1,-.2),(89,largo,12,.8,.2)],
  mel=((11,10),[(0,19,.9),(1.5,22,.9),(3,24,.9),(4.5,22,.9),(6,19,1.8),(8,15,.9),(9.5,19,.9),(11,22,.9),(12.5,26,.9),(14,24,1.8)],4), extra=(48,12), duck=.3),
'09': dict(gen='Banda de marcha', k=58, kit=0, prog=[(0,'M'),(5,'M'),(0,'M'),(7,'d7')], bat=dict(b='x...x...x...x.x.', u='x.......x.......', r='xoxxxoxoxoxxxxxx', C='x...............', n='x...x...x...x...'),
  bajo=(58,[(0,.45,0),(1,.45,7),(2,.45,0),(3,.45,7)]), arm=[(61,[(.5,.2),(1.5,.2),(2.5,.2),(3.5,.2)],0,1,-.3),(9,[(0,.3),(1,.3),(2,.3),(3,.3)],24,.35,.5)],
  mel=((56,57,72),[(0,12,.45),(.5,12,.2),(.75,12,.2),(1,16,.9),(2,19,.9),(3,24,.9),(4,21,.45),(4.5,21,.2),(4.75,21,.2),(5,24,.9),(6,21,.9),(7,17,.9),(8,19,.45),(8.5,19,.2),(8.75,19,.2),(9,24,.9),(10,28,.9),(11,24,.9),(12,26,.45),(12.5,24,.45),(13,23,.45),(13.5,21,.45),(14,19,.9),(15,23,.9)],4), extra=(60,12)),
'10': dict(gen='Ska', k=65, kit=8, prog=[(0,'M'),(9,'m'),(5,'M'),(7,'M')], bat=dict(b='x.......x.......', r='....x.......x..o', a='..x...x...x...x.', h='x.x.x.x.x.x.x.x.', v='..x...x...x...x.'),
  bajo=(33,[(0,.45,0),(.5,.45,4),(1,.45,7),(1.5,.45,9),(2,.45,12),(2.5,.45,9),(3,.45,7),(3.5,.45,4)], -12), arm=[(27,off,0,1.2,-.5),(17,off,0,.8,.5)],
  mel=((66,56,57),[(0,7,.4),(.5,7,.2),(1,12,.4),(1.5,12,.2),(2,16,.4),(2.5,14,.4),(3,12,.9),(4.5,9,.2),(5,12,.4),(5.5,16,.7),(6.5,14,.4),(7,12,.9),(8,17,.4),(8.5,17,.2),(9,16,.4),(9.5,14,.2),(10,12,.4),(10.5,9,.4),(11,12,.9),(12,14,.4),(12.5,14,.2),(13,19,.9),(14,17,.4),(14.5,14,.4),(15,11,.8)],4), extra=(57,0)),
'11': dict(gen='Reguetón', k=57, kit=25, prog=[(0,'m'),(-4,'M'),(3,'M'),(-2,'M')], bat=dict(b='x...x...x...x...', R='...x..x....x..x.', a='...x..x....x..x.', s='x.x.x.x.x.x.x.x.', p='......x.......x.'),
  bajo=(38,[(0,.65,0),(.75,.6,0),(1.5,.4,0),(2,.65,0),(2.75,.6,0),(3.5,.4,7)]), arm=[(45,[(0,.2),(.75,.2),(1.5,.2),(2,.2),(2.75,.2),(3.5,.2)],12,1.1,.3),(50,largo,12,.4,-.2)],
  mel=((12,80),[(0,12,.2),(.5,15,.2),(.75,19,.2),(1.5,19,.4),(2,17,.2),(2.5,15,.2),(3,17,.2),(3.5,15,.4),(4,12,.2),(4.5,15,.2),(4.75,20,.2),(5.5,19,.4),(6,17,.2),(6.5,15,.2),(7,12,.7),(8,15,.2),(8.5,19,.2),(8.75,22,.2),(9.5,22,.4),(10,24,.2),(10.5,22,.2),(11,19,.7),(12,17,.2),(12.5,14,.2),(12.75,17,.2),(13.5,22,.4),(14,19,.2),(14.5,17,.2),(15,14,.7)],4), extra=(54,12), duck=.35),
'12': dict(gen='Afro house', k=51, kit=25, prog=[(0,'m9'),(0,'m9'),(-4,'M7'),(-2,'sus')], bat=dict(b='x...x...x...x...', s='xoxxxoxxxoxxxoxx', w='..x..x....x..x..', W='x.....xx....x..x', k='x..x..x...x.x...', H='..x...x...x...x.'),
  bajo=(39,[(.75,.3,0),(1.5,.5,0),(2.25,.3,-5),(2.75,.3,0),(3.5,.4,3)]), arm=[(4,[(0,.5),(1.5,.4),(2.5,.9)],12,1,-.3),(52,[(2,1.9)],12,.5,.3)],
  mel=((108,12),[(0,24,.3),(.75,27,.3),(1.5,31,.3),(2.25,29,.3),(3,27,.3),(3.5,24,.3),(4,22,.3),(4.75,24,.3),(5.5,27,.3),(6.25,24,.3),(7,19,.8),(8,24,.3),(8.75,27,.3),(9.5,32,.3),(10.25,31,.3),(11,27,.3),(11.5,31,.3),(12,29,.3),(12.75,27,.3),(13.5,24,.3),(14.25,22,.3),(15,24,.8)],4), extra=(73,12), duck=.4),
'13': dict(gen='Folk pop con palmas', k=62, kit=0, prog=[(0,'M'),(5,'M'),(9,'m'),(7,'M')], bat=dict(b='x...x...x...x...', p='....x..x....x...', q='x.x.x.x.x.x.x.x.', u='x.......x.......'),
  bajo=(32,[(0,.9,0),(1.5,.4,0),(2,.9,7),(3.5,.4,0)], -24), arm=[(25,[(0,.45),(1,.2),(1.5,.4),(2.5,.4),(3,.2),(3.5,.4)],0,1.2,-.5),(24,[(0,.2),(.5,.2),(.75,.2),(1.5,.2),(2,.2),(2.5,.2),(2.75,.2),(3.5,.2)],12,1,.5)],
  mel=((78,9),[(0,19,.45),(.5,21,.45),(1,24,.9),(2,21,.45),(2.5,19,.9),(4,21,.45),(4.5,24,.45),(5,26,.45),(5.5,24,1.4),(8,28,.45),(8.5,26,.45),(9,24,.9),(10,21,.45),(10.5,24,.9),(12,26,.9),(13,23,.45),(13.5,19,1.4)],4), extra=(54,12)),
'14': dict(gen='Trap con metales', k=50, m=2, kit=25, prog=[(0,'m'),(0,'m'),(-4,'M'),(-5,'M')], bat=dict(b='x.....x...x.....', p='........x.......', R='........x.......', h='x.x.x.xxx.x.xxxx', H='..............x.'),
  bajo=(38,[(0,1.4,0),(1.5,.9,0),(2.5,1.4,0)]), arm=[(61,[(0,.35),(1.5,.35),(3,.35)],0,1.2,0),(48,[(i/2,.2) for i in range(8)],12,.6,.5)],
  mel=((56,60),[(0,12,.9),(1.5,12,.4),(2,15,.9),(3,14,.9),(4,12,.9),(5.5,7,.4),(6,12,1.8),(8,15,.9),(9.5,15,.4),(10,20,.9),(11,15,.9),(12,14,.9),(13.5,11,.4),(14,11,.9),(15,7,.9)],4), extra=(52,12), duck=.3),
'15': dict(gen='Salsa', k=62, kit=0, prog=[(0,'m'),(5,'m'),(7,'d7'),(0,'m')], bat=dict(k='x..x..x...x.x...', v='x.o.x.o.x.o.x.o.', W='....x.......x...', O='....x.......x...', w='......xx......xx', m='............x.xx', b='......x.......x.', g='x.oxx.oxx.oxx.ox'),
  bajo=(32,[(0,.4,0),(1.5,.9,7),(3,.9,12)], -12), arm=[(61,[(0,.15),(1.5,.15),(3.5,.4)],0,1.1,-.3)],
  piano=(1,[(0,0),(.5,1),(.75,2),(1.25,0),(1.75,1),(2.25,2),(2.5,0),(3,1),(3.5,2)]),
  mel=((56,57),[(0,12,.4),(.5,15,.4),(1,19,.9),(2.5,17,.4),(3,15,.4),(3.5,14,.4),(4,17,.9),(5.5,20,.4),(6,19,.4),(6.5,17,.4),(7,12,.7),(8,16,.4),(8.5,19,.4),(9,22,.9),(10.5,20,.4),(11,19,.4),(11.5,16,.4),(12,15,.4),(12.5,14,.4),(13,12,1.4)],4), extra=(66,12)),
'16': dict(gen='House que respira', k=49, kit=24, prog=[(9,'m7'),(5,'M7'),(0,'a9'),(7,'M')], bat=dict(b='x...x...x...x...', p='....x.......x...', H='..x...x...x...x.', s='xoxoxoxoxoxoxoxo'),
  bajo=(38,[(.5,.4,0),(1.5,.4,0),(2.5,.4,0),(3.5,.4,7)], -24), arm=[(1,[(0,.6),(.75,.6),(1.5,.9),(2.75,.9)],0,1.1,0),(89,largo,0,.8,.2)],
  mel=((46,11),[(0,24,.4),(.5,28,.4),(1,31,.9),(2,28,.4),(2.5,24,.4),(3,28,.9),(4,24,.4),(4.5,29,.4),(5,33,.9),(6,31,.4),(6.5,29,.4),(7,24,.9),(8,28,.4),(8.5,31,.4),(9,36,.9),(10,35,.4),(10.5,31,.4),(11,28,.9),(12,26,.4),(12.5,31,.4),(13,35,.9),(14,31,.9),(15,26,.9)],4), extra=(48,12), duck=.55, calma=(8,28)),
}
TONO = {'01':0,'02':3,'03':2,'04':0,'05':4,'06':7,'07':0,'08':9,'09':10,'10':5,'11':0,'12':6,'13':2,'14':5,'15':5,'16':1}
def toca(pistas, bpm, L):
    """pistas: {nombre: [(canal, programa, pulso, nota, dur, vel, paneo)]} -> {nombre: audio}"""
    def una(par):
        n, ev = par; f = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); f.tracks.append(tr); q = [(0, 0, mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(bpm)))]; visto = {}
        for can, pr, b, no, d, v, pan in ev:
            if can != 9:
                if (pr, pan) not in visto: visto[(pr, pan)] = [x for x in range(16) if x != 9][len(visto)]
                can = visto[(pr, pan)]
            q += [(int(b*480), 2, mido.Message('note_on', channel=can, note=int(np.clip(no,0,127)), velocity=int(np.clip(v,1,127)))), (int((b+d)*480), 1, mido.Message('note_off', channel=can, note=int(np.clip(no,0,127))))]
        for (pr, pan), can in visto.items(): q += [(0, 1, mido.Message('program_change', channel=can, program=pr)), (0, 1, mido.Message('control_change', channel=can, control=10, value=int(64+pan*60)))]
        if ev and ev[0][0] == 9: q.append((0, 1, mido.Message('program_change', channel=9, program=ev[0][1])))
        q.sort(key=lambda x: (x[0], x[1])); u = 0
        for t, _, m in q: tr.append(m.copy(time=t-u)); u = t
        with tempfile.TemporaryDirectory() as d:
            f.save(d+'/a.mid'); subprocess.run(['fluidsynth','-ni','-q','-g','.6','-r',str(SR),'-o','synth.reverb.active='+('0' if n in ('bat','bajo') else '1'),'-o','synth.reverb.room-size=0.45','-o','synth.reverb.level=0.35','-o','synth.chorus.active=0','-O','float','-T','raw','-F',d+'/a.raw',SF,d+'/a.mid'], check=True, capture_output=True)
            x = np.fromfile(d+'/a.raw', np.float32).reshape(-1, 2).astype(float)
        return n, np.pad(x, ((0, max(0, L-len(x))), (0, 0)))[:L]
    with ThreadPoolExecutor(6) as p: return dict(p.map(una, [(n, e) for n, e in pistas.items() if e]))
fil = lambda x, f, t: sosfilt(butter(2, np.array(f)/(SR/2), t, output='sos'), x, axis=0)
def musica(idv, bpm, pulsos):
    e = E[idv]; mu = e.get('m', 1); bpm *= mu; N = pulsos*mu; sp = 60/bpm; L = int((N*sp+2.2)*SR); r = np.random.default_rng(int(idv)); k = e['k']; sw = e.get('sw', 0); fin = N-(2 if mu == 1 else 4); calma = e.get('calma')
    col = lambda b: b+(sw if abs(b % 1-.5) < .01 else 0); P = {q: [] for q in ('bat','bajo','arm','mel','ext')}; comp = int(np.ceil(fin/4)); corte = -1 if e.get('corte') is False or calma else max(2, round(comp*.42)); golpes = []
    for c in range(comp):
        ra, ti = e['prog'][c % len(e['prog'])]; ac = [k+ra+x for x in AC[ti]]; b0 = c*4; sua = calma and calma[0] <= b0 < calma[1]; roto = c == corte; lleno = c > corte
        for n, pat in e['bat'].items():
            for u, x in S16(pat):
                if b0+u >= fin: continue
                if n in 'cC' and c % 4 and c != corte+1: continue
                if sua and not (n == 'b' and u == 0): continue
                if roto and (n in 'bBuv' and u >= 2 or n in 'pr' and u >= 1): continue
                v = (112 if x == 'x' else 62)*(.8 if n in 'hHsqzg' else 1)*(.6 if sua else 1)*r.uniform(.92, 1); P['bat'].append((9, e['kit'], col(b0+u), BAT[n], .2, v, 0))
                if n == 'b' and not sua: golpes.append(col(b0+u))
        if roto:
            for i in range(8): P['bat'].append((9, e['kit'], b0+2+i/4, 38, .1, 50+9*i, 0))
        if (lleno and c == corte+1) or c == 0 or (calma and b0 == calma[1]): P['bat'].append((9, e['kit'], b0, 49, 3, 112, 0))
        pr, pat, *o = e['bajo']; o = o[0] if o else (-12 if k+ra < 64 else -24)
        if not sua:
            for b, d, x in pat:
                if b0+b < fin and not (roto and b >= 2): P['bajo'].append((0, pr, col(b0+b), k+ra+x+o-(12 if k+ra+x+o > 57 else 0), d, 112, 0))
        for a in e['arm']:
            pr, ri, oc, vo, pan, *mo = a; no = [k+ra+x+oc for x in (0,7,12)] if e.get('pot') and pr in (29,30) else [x+oc for x in ac]
            if sua and pr not in (89, 1): continue
            for i, (b, d) in enumerate(ri):
                if b0+b >= fin: continue
                if mo: P['arm'].append((0, pr, b0+b, (no+[no[0]+12, no[1]+12])[[0,2,3,2,4 if len(no) > 3 else 3,2,3,2][i % 8] % (len(no)+2)], .9, 96*vo, pan)); continue
                if sua and pr == 1 and i: continue
                for x in no: P['arm'].append((0, pr, col(b0+b), x, 3.8 if sua else d, min(120, 88*vo)*(.7 if sua else 1), pan))
        if 'piano' in e:
            pr, fi = e['piano']; tr = [ac[0], ac[1], ac[2]]
            for b, i in fi:
                if b0+b < fin:
                    for oc in (12, 24): P['arm'].append((0, pr, b0+b, tr[i]+oc, .3, 108, .3))
        if lleno or (calma and b0 >= calma[1]):
            pr, oc = e['extra']; largo_ = pr in (48, 52, 54, 60, 73, 18, 24)
            for x in ac[:3]:
                if largo_: P['ext'].append((0, pr, b0, x+oc-(12 if oc == 24 else 0), min(3.8, fin-b0), 80, -.4))
                else:
                    for b in (0, 1.5, 3): P['ext'].append((0, pr, b0+b, x+oc, .4, 90, -.4)) if b0+b < fin else None
    prs, me, cs = e['mel']
    for c in range(0, comp, cs):
        for b, x, d in me:
            bb = c*4+b
            if bb >= fin: continue
            sua = calma and calma[0] <= bb < calma[1]
            if sua and b % 1: continue
            for j, pr in enumerate(prs): P['mel'].append((0, pr, col(bb), k+x-(12 if k+x > 90 else 0), d*(1.6 if sua else 1), (118 if j == 0 else 88)*(.65 if sua else 1), .12*(-1)**j))
    ra, ti = e['prog'][0] if e['prog'][0][0] in (0,) else (0, 'm' if any(q == (0, t) for q in e['prog'] for t in ('m','m7','m9')) else 'M')  # acorde final: tónica
    for x in AC[ti][:3]:
        P['arm'].append((0, e['arm'][0][0], fin, k+x+e['arm'][0][2], 2.2, 112, 0)); P['mel'].append((0, e['mel'][0][0], fin, k+x+12, 1.6, 100, .1))
    P['bajo'].append((0, e['bajo'][0], fin, k-(12 if k < 57 else 24), 2, 118, 0)); P['bat'] += [(9, e['kit'], fin, q, 2, 118, 0) for q in (36, 49, 38)]; golpes.append(fin)
    S = toca(P, bpm, L); t = np.arange(L)/SR; el = e.get('duck', 0); niv = dict(bat=1, bajo=.62, arm=.52, mel=.72, ext=.3)
    corta = dict(bat=30, bajo=35, arm=170, mel=260, ext=220); mz = np.zeros((L, 2)); baj = np.ones(L)
    for g in golpes: d = t-g*sp; baj = np.minimum(baj, np.where(d >= 0, 1-el*np.exp(-np.maximum(d,0)*9), 1))
    for n, x in S.items():
        x = fil(x, corta[n], 'highpass'); a = np.sqrt((x**2).mean(1)); a = np.sqrt((a[a > a.max()*.05]**2).mean()) or 1; x = x/a*.12*niv[n]
        if n == 'bat': x = np.tanh(x*2.2)/1.7; x += .22*fil(x, 5000, 'highpass')
        if n == 'bajo': x = np.repeat(x.mean(1)[:, None], 2, 1); x = np.tanh(x*3)/2.6
        mz += x*(1 if n == 'bat' else baj[:, None])
    bom = np.zeros(L); n = int(.3*SR); q = np.arange(n)/SR; kk = np.sin(2*np.pi*np.cumsum(47+150*np.exp(-q*38))/SR)*np.exp(-q*(9 if el else 16))+.25*np.exp(-q*400)
    for g in golpes: i = int(g*sp*SR); bom[i:i+n] += kk[:max(0, L-i)]
    mz += bom[:, None]*(.34 if el else .2)
    mz /= np.abs(mz).max(); mz = np.tanh(mz*2.1)/np.tanh(2.1)  # pegada de disco
    mz *= .27/np.sqrt((mz[:int(fin*sp*SR)]**2).mean()); return np.where(np.abs(mz) > .7, np.sign(mz)*(.7+.3*np.tanh((np.abs(mz)-.7)/.3)), mz)
if __name__ == '__main__':
    i = sys.argv[1]; m = json.load(open(f'salida/{i}.json')); x = musica(i, m['bpm'], round(m['dur']*m['bpm']/60))[:int(m['dur']*SR)]; __import__('suena').guarda(f'salida/{i}-cancion.wav', x); print(i, E[i]['gen'])
