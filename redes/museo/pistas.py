"""Una composición original para cada video de El Museo: cada una con su estilo, su melodía y sus instrumentos.
Todo se sintetiza aquí: no hay grabaciones, bucles ni música de nadie más."""
import numpy as np, zlib, functools
import suena as s
from suena import SR, PI2, T, hz, filtra, ruido, pon, baja, sala, sierra, bombo, palma, chasquido, aro, plato, sacude, marimba, rhodes, bajo
from scipy.signal import butter, sosfilt
R = np.random.default_rng(11)
def nor(x): return x/max(1e-9, np.abs(x).max())
def puerta(t, d, a=.005, c=18): return np.minimum(1, t/a)*np.where(t < d, 1, np.exp(-(t-d)*c))
def ks(n, d, brillo=.5, caida=3., dureza=5200, perd=.996):
    f = hz(n); N = max(2, int(SR/f)); m = int(d*SR); r = np.random.default_rng(n); x = np.zeros(m+N); x[:N] = filtra(ruido(N, r), dureza); x[:N] -= x[:N].mean()
    for i in range(N, m, N):
        a = x[i-N:i]; y = perd*(brillo*a+(1-brillo)*np.roll(a, 1)); x[i:i+N] = y[:len(x[i:i+N])]
    return baja(x[:m]*np.exp(-T(d)[:m]*caida), 25)
# ---------- instrumentos melódicos (todos quedan con pico 1)
def metal(n, d): t = T(d+.15); f = hz(n); x = sum(sierra(f*2**(c/1200), t, int(min(18, 9000//f))) for c in (-6, 5)); l = filtra(x, 850); k = np.minimum(1, t/.03)*np.exp(-t*2.2); return (l+(filtra(x, 3800)-l)*k)*puerta(t, d, .012, 30)
def organo(n, d): t = T(d+.05); f = hz(n); return sum(g*np.sin(PI2*f*h*t) for h, g in ((.5, .5), (1, 1), (1.5, .45), (2, .7), (3, .4), (4, .35), (6, .15)))*puerta(t, d, .003, 90)
def chip(n, d): t = T(d+.02); f = hz(n); return sum(np.sin(PI2*f*k*t)*np.sin(np.pi*k*.25)/k for k in range(1, int(min(24, 12000//f))+1))*puerta(t, d, .001, 200)*np.exp(-t*3)
def cajita(n, d): t = T(max(d, 1.3)); f = hz(n); return (np.sin(PI2*f*t)*np.exp(-t*3)+.4*np.sin(PI2*f*2.76*t)*np.exp(-t*9)+.22*np.sin(PI2*f*5.4*t)*np.exp(-t*22))*np.minimum(1, t/.001)
def neon(n, d): t = T(d+.12); f = hz(n); x = sum(sierra(f*2**(c/1200), t, int(min(16, 10000//f))) for c in (-14, -5, 6, 13)); return (filtra(x, 1400)+.5*x*np.exp(-t*12))*puerta(t, d, .004, 25)
def colchon(n, d): t = T(d+.5); f = hz(n); x = sum(sierra(f*2**(c/1200), t, 10) for c in (-9, 8)); return filtra(x, 1100)*np.minimum(1, t/.12)*np.where(t < d, 1, np.exp(-(t-d)*7))
def nailon(n, d): return ks(n, max(d, .7), .5, 2.6, 3200)
def ukelele(n, d): return ks(n, max(d, .45), .5, 5.5, 6500)
def pizz(n, d): x = ks(n, .34, .5, 13, 3000, .985); return x+.6*np.sin(PI2*hz(n)*T(.34))[:len(x)]*np.exp(-T(.34)*16)
def piano(n, d):
    t = T(max(d, 1.6)); f = hz(n); return filtra(sum(np.sin(PI2*f*k*np.sqrt(1+.0004*k*k)*t+k)/k**1.5*np.exp(-t*(1.3+.7*k)) for k in range(1, 9)), 2600)*np.minimum(1, t/.006)
def twang(n, d): t = T(max(d, .9)); x = ks(n, max(d, .9), .5, 1.9, 9000, .998); return np.tanh(2.2*nor(x))*(1-.38*(.5+.5*np.sin(PI2*6.2*t[:len(x)])))
def acordeon(n, d):
    t = T(d+.06); f = hz(n); return sum(sum(np.sin(PI2*f*2**(c/1200)*k*t)*(1/k**.85)*(1 if k % 2 else .7) for k in range(1, int(min(14, 9000//f))+1)) for c in (-8, 7))*puerta(t, d, .018, 45)
def flauta(n, d): t = T(d+.1); f = hz(n); v = 1+.006*np.sin(PI2*5.4*t)*np.clip(t/.25, 0, 1); q = PI2*np.cumsum(f*v)/SR; return (np.sin(q)+.32*np.sin(2*q)+.12*np.sin(3*q)+.5*filtra(ruido(len(t), R), (min(f*.9, 9000), min(f*2.4, 12000)), 'band')*np.exp(-t*9))*puerta(t, d, .025, 28)
def silbido(n, d): t = T(d+.08); f = hz(n)*(1-.05*np.exp(-t*28))*(1+.009*np.sin(PI2*5.8*t)*np.clip(t/.2, 0, 1)); return (np.sin(PI2*np.cumsum(f)/SR)+.05*filtra(ruido(len(t), R), (1500, 6000), 'band'))*puerta(t, d, .03, 40)
def tuba(n, d): t = T(d+.08); f = hz(n); return filtra(sierra(f, t, 14), 620)*puerta(t, d, .018, 35)
def contra(n, d): t = T(d+.12); f = hz(n); return (np.sin(PI2*f*t)+.45*np.sin(PI2*2*f*t)*np.exp(-t*6)+.2*np.sin(PI2*3*f*t)*np.exp(-t*11)+.3*filtra(ruido(len(t), R), 1500)*np.exp(-t*90))*puerta(t, d, .004, 22)*np.exp(-t*1.6)
def acido(n, d): t = T(d+.03); f = hz(n); x = np.tanh(2*sierra(f, t, 24)); return (filtra(x, 500)+filtra(x, 2600)*np.exp(-t*16))*puerta(t, d, .002, 70)
def salon(n, d): t = T(max(d, .7)); f = hz(n); return sum(np.sin(PI2*f*c*k*np.sqrt(1+.0003*k*k)*t+k)/k**1.05*np.exp(-t*(2.4+1.1*k)) for k in range(1, 11) if f*k < 11000 for c in (.9985, 1.0018))*np.minimum(1, t/.002)*np.where(t < d, 1, np.exp(-(t-d)*14))
def sordina(n, d): t = T(d+.05); f = hz(n)*(1+.006*np.sin(PI2*5.6*t)*np.clip(t/.18, 0, 1)); q = PI2*np.cumsum(f)/SR; x = sum(np.sin(q*k)/k**.6 for k in range(1, int(min(16, 10000//hz(n)))+1)); return (filtra(x, (1100, 3400), 'band')+.25*filtra(x, 900))*puerta(t, d, .01, 40)
def arpa(n, d): x = ks(n, max(d, 1.5), .5, 1.5, 4200, .998); return x+.3*np.sin(PI2*hz(n)*T(max(d, 1.5)))[:len(x)]*np.exp(-T(max(d, 1.5))[:len(x)]*3)
def coro(n, d):  # voces sintéticas cantando «aah»: tres filtros de vocal sobre varias cuerdas apenas desafinadas
    t = T(d+.5); f = hz(n); x = sum(sum(np.sin(PI2*f*2**(c/1200)*k*t+k*.09*np.sin(PI2*(4.6+j*.35)*t+j)*np.clip(t/.4, 0, 1))/k for k in range(1, int(min(20, 9000//f))+1)) for j, c in enumerate((-11, -3, 4, 12)))
    x = filtra(x, (620, 980), 'band')+.6*filtra(x, (1000, 1500), 'band')+.22*filtra(x, (2400, 3200), 'band')+.18*filtra(x, 500); return x*np.minimum(1, t/.16)*np.where(t < d, 1, np.exp(-(t-d)*6))
INS = dict(salon=salon, sordina=sordina, arpa=arpa, coro=coro, metal=metal, organo=organo, chip=chip, cajita=cajita, neon=neon, colchon=colchon, nailon=nailon, ukelele=ukelele, pizz=pizz, piano=piano, twang=twang, acordeon=acordeon, flauta=flauta, silbido=silbido, tuba=tuba, contra=contra, acido=acido, marimba=lambda n, d: marimba(n), rhodes=rhodes, bajo=lambda n, d: bajo(n, d))
@functools.lru_cache(4000)
def nota(i, n, d): return nor(INS[i](n, d))
# ---------- percusión
def tarola(r): t = T(.2); return filtra(ruido(len(t), r)*np.exp(-t*24), 1500, 'high')+.8*np.sin(PI2*205*t)*np.exp(-t*30)
def tambora(r): t = T(.34); return np.sin(PI2*np.cumsum(82+60*np.exp(-t*45))/SR)*np.exp(-t*11)+.25*filtra(ruido(len(t), r)*np.exp(-t*120), 2500)
def alegre(r): t = T(.18); return np.sin(PI2*np.cumsum(330+90*np.exp(-t*70))/SR)*np.exp(-t*26)+.4*filtra(ruido(len(t), r)*np.exp(-t*150), (900, 5000), 'band')
def guira(r): t = T(.11); return filtra(ruido(len(t), r)*(.5+.5*np.sign(np.sin(PI2*95*t)))*np.sin(np.pi*np.clip(t/.105, 0, 1))**.7, (3500, 11000), 'band')
def cencerro(r): t = T(.22); return (np.sign(np.sin(PI2*562*t))+np.sign(np.sin(PI2*845*t)))*np.exp(-t*17)*.5
def reloj(r): t = T(.05); return np.sin(PI2*2100*t)*np.exp(-t*170)+.6*np.sin(PI2*3650*t)*np.exp(-t*230)
def tac(r): t = T(.05); return np.sin(PI2*1450*t)*np.exp(-t*170)+.6*np.sin(PI2*2500*t)*np.exp(-t*230)
def escobilla(r): t = T(.2); return filtra(ruido(len(t), r)*np.sin(np.pi*np.clip(t/.19, 0, 1))**1.5, (2500, 9000), 'band')
def golpemesa(r): t = T(.16); return np.sin(PI2*np.cumsum(150+80*np.exp(-t*60))/SR)*np.exp(-t*24)+.5*filtra(ruido(len(t), r)*np.exp(-t*80), (300, 2400), 'band')
def crash(r): t = T(1.1); return filtra(ruido(len(t), r)*np.exp(-t*4.2), 4200, 'high')
def clave(r): t = T(.1); return (np.sin(PI2*2480*t)+.35*np.sin(PI2*4100*t))*np.exp(-t*52)
def conga(r): t = T(.24); return np.sin(PI2*np.cumsum(205+45*np.exp(-t*60))/SR)*np.exp(-t*17)+.35*filtra(ruido(len(t), r)*np.exp(-t*140), (700, 4200), 'band')
PER = dict(clave=clave, conga=conga, bombo=lambda r: bombo(r), suave=lambda r: bombo(r, .3, 46, 60, 6), palma=palma, chasq=chasquido, aro=aro, hat=lambda r: plato(r, 95), hatab=lambda r: plato(r, 22), sacude=sacude, tarola=tarola, tambora=tambora, alegre=alegre, guira=guira, cencerro=cencerro, reloj=reloj, tac=tac, escobilla=escobilla, mesa=golpemesa, crash=crash)
CH = {'M': (0, 4, 7), 'm': (0, 3, 7), 'M7': (0, 4, 7, 11), 'm7': (0, 3, 7, 10), '7': (0, 4, 7, 10), 'M9': (0, 4, 11, 14), 'm9': (0, 3, 10, 14), 'm6': (0, 3, 7, 9), 'd': (0, 3, 6, 9), 'sus': (0, 5, 7)}
# k: tónica (midi) · prog: acorde de cada compás · bat: 16 pasos por compás (x fuerte, o suave) · bajo: (instrumento, octava, [(pulso, dura, intervalo)])
# arm: (instrumento, octava, [(pulso, dura)], modo) · mel: (instrumento, octava, [(pulso, semitono, dura)], compases que ocupa) · pesos: batería, bajo, armonía, melodía
E = {
'01': dict(nombre='Funk de gimnasio con trompetas', k=43, sw=0, prog=[(0,'7'),(0,'7'),(5,'7'),(0,'7')],
  bat=dict(bombo='x..x..x...x..x..', tarola='....x..o.o..x..o', hat='x.xxx.xxx.xxx.xx', palma='....x.......x...'), bajo=('acido',0,[(0,.3,0),(.75,.2,0),(1.5,.2,10),(1.75,.3,12),(2.5,.2,7),(3,.2,10),(3.5,.3,12)]),
  arm=('metal',12,[(0,.18),(1.5,.14),(1.75,.4)],'golpe'), mel=('metal',24,[(0,7,.2),(.25,7,.2),(.5,10,.45),(2,12,.2),(2.5,10,.2),(3,7,.6),(4,3,.2),(4.25,4,.6),(6,7,.2),(6.5,4,.2),(7,0,.8)],2), pesos=(1.1,1,.7,.95)),
'02': dict(nombre='Pizzicato travieso, de puntillas', k=52, sw=.06, prog=[(0,'m'),(0,'m6'),(0,'m'),(7,'7')],
  bat=dict(chasq='....x.......x...', mesa='x.......x..o....', reloj='..x...x...x...x.', suave='x.......x.......'), bajo=('pizz',-12,[(0,.3,0),(1,.3,7),(2,.3,12),(3,.3,7)]),
  arm=('pizz',12,[(.5,.2),(1.5,.2),(2.5,.2),(3.5,.2)],'golpe'), mel=('pizz',24,[(0,0,.2),(.5,2,.2),(1,3,.2),(1.5,6,.2),(2,7,.3),(3,6,.2),(3.5,7,.2),(4,12,.2),(5,11,.2),(5.5,10,.2),(6,9,.2),(6.5,8,.2),(7,7,.4)],2), pesos=(.8,.9,.7,1.25)),
'03': dict(nombre='Ska alegre con órgano para un funeral', k=45, sw=0, prog=[(0,'m'),(7,'7'),(8,'M'),(7,'7')],
  bat=dict(bombo='....x.......x...', aro='....x.......x...', hat='..x...x...x...x.', tarola='..............oo'), bajo=('contra',-12,[(0,.8,0),(1,.8,3),(2,.8,7),(3,.8,9)]),
  arm=('organo',12,[(.5,.16),(1.5,.16),(2.5,.16),(3.5,.16)],'golpe'), mel=('metal',24,[(0,0,.9),(1,0,.6),(1.75,0,.2),(2,3,.9),(3,2,.4),(3.5,0,.4),(4,5,1.3),(5.5,3,.4),(6,2,.4),(6.5,-1,.4),(7,0,.9)],2), pesos=(.95,1,.95,1)),
'04': dict(nombre='Videojuego acelerado de 8 bits', k=48, sw=0, prog=[(0,'m'),(8,'M'),(3,'M'),(10,'M')],
  bat=dict(bombo='x.....x...x.....', tarola='....x..o.o..x..o', hat='xxxxxxxxxxxxxxxx'), bajo=('chip',-12,[(i/2,.2,12*(i%2)) for i in range(8)]),
  arm=('chip',24,None,'arpegio'), mel=('chip',36,[(0,12,.2),(.25,7,.2),(.5,12,.2),(.75,15,.7),(2,14,.2),(2.5,10,.2),(3,7,.7),(4,8,.2),(4.5,10,.2),(5,12,.7),(6,10,.4),(6.5,7,.4),(7,3,.7)],2), pesos=(1.1,.9,.55,1)),
'05': dict(nombre='Cajita de música para recordar', k=53, sw=.05, prog=[(0,'M7'),(9,'m7'),(5,'M7'),(7,'7')],
  bat=dict(suave='x.........x.....', escobilla='....x.......x...', hat='..o...o...o...o.'), bajo=('contra',-24,[(0,1.7,0),(2.5,1.2,7)]),
  arm=('colchon',0,[(0,3.7)],'golpe'), mel=('cajita',24,[(0,7,1),(.5,12,1),(1,16,1),(2,14,1),(2.5,12,1),(3,11,1),(3.5,7,1),(4,9,1),(5,12,1),(5.5,11,1),(6,7,2),(7,4,1)],2), pesos=(.5,.75,.6,1.35)),
'06': dict(nombre='Neón de medianoche, en cuenta regresiva', k=50, sw=0, prog=[(9,'m'),(5,'M'),(0,'M'),(7,'M')],
  bat=dict(bombo='x...x...x...x...', palma='....x.......x...', hatab='..x...x...x...x.', hat='x..xx..xx..xx..x'), bajo=('neon',-12,[(i/2+.25,.2,0) for i in range(8)]),
  arm=('colchon',12,[(0,3.8)],'golpe'), mel=('neon',24,[(0,4,.2),(.25,7,.2),(.5,12,.2),(.75,16,.2),(1,12,.2),(1.25,7,.2),(1.5,14,.4),(2,4,.2),(2.25,7,.2),(2.5,12,.2),(2.75,16,.2),(3,19,.6)],1), pesos=(1.1,.9,.6,.95)),
'07': dict(nombre='Bossa de hamaca', k=50, sw=0, prog=[(0,'M9'),(9,'m9'),(2,'m9'),(7,'7')],
  bat=dict(aro='x..x..x...x..x..', sacude='xoxoxoxoxoxoxoxo', suave='x.....x.x.....x.'), bajo=('contra',-12,[(0,1.3,0),(1.5,.4,7),(2,1.3,7),(3.5,.4,0)]),
  arm=('nailon',12,[(0,.7),(1,.4),(1.75,.8),(2.5,.6),(3.25,.6)],'golpe'), mel=('flauta',24,[(0,11,1.4),(1.5,9,.4),(2,7,1.6),(4,12,.9),(5,11,.4),(5.5,9,.4),(6,4,1.7)],2), pesos=(.7,.9,1,.8)),
'08': dict(nombre='Piano suave bajo la lluvia', k=51, sw=0, prog=[(0,'M9'),(5,'M7'),(9,'m7'),(5,'M9')],
  bat=dict(), bajo=('piano',-12,[(0,3.6,0)]), arm=('piano',0,[(.5,1.6),(1.5,1.6),(2.5,1.6)],'vuelo'), mel=('piano',24,[(0,7,2),(1.5,9,1),(2,11,2),(4,12,2),(5.5,11,1),(6,7,2)],2), pesos=(0,.7,.8,1.1)),
'09': dict(nombre='Reloj y marimbas que se van sumando', k=50, sw=0, prog=[(0,'sus'),(0,'M'),(5,'M'),(7,'M')],
  bat=dict(reloj='x...x...x...x...', tac='..x...x...x...x.', bombo='x...x...x...x...', sacude='..o...o...o...o.'), bajo=('contra',-12,[(0,.5,0),(1.5,.4,0),(3,.5,7)]),
  arm=('marimba',12,[(b/4,.2) for b in (0,3,6,8,11,14)],'rueda'), mel=('marimba',24,[(b*.75,[0,4,7,12,9,7,4,2,7,4][b],.3) for b in range(10)],2), pesos=(.9,.8,.9,1.1), suma=True),
'10': dict(nombre='Duelo del oeste con guitarra', k=40, sw=0, prog=[(0,'m'),(5,'m'),(8,'M'),(0,'m')],
  bat=dict(mesa='x..xx...x..xx...', sacude='x.xxx.xxx.xxx.xx', tarola='............x.oo', palma='........x.......'), bajo=('contra',0,[(0,.4,0),(.75,.2,0),(1,.4,7),(2,.4,0),(2.75,.2,0),(3,.4,-5)]),
  arm=('nailon',12,[(1,.3),(1.5,.2),(3,.3),(3.5,.2)],'golpe'), mel=('twang',12,[(0,0,.7),(.75,3,.2),(1,7,1.9),(3,8,.4),(3.5,7,.4),(4,3,1.4),(5.5,2,.4),(6,0,1.8)],2), pesos=(.95,.9,.6,1.2)),
'11': dict(nombre='Cumbia para saltarse la fila', k=45, sw=0, prog=[(0,'m'),(7,'7'),(0,'m'),(7,'7')],
  bat=dict(guira='x.ooX.oox.oox.oo'.lower(), tambora='x.......x.....x.', alegre='..xo..xx..xo..xx', cencerro='x...x...x...x...'), bajo=('bajo',-12,[(0,.8,0),(1,.4,7),(1.5,.4,12),(2,.8,0),(3,.4,7),(3.5,.4,12)]),
  arm=('acordeon',12,[(.5,.2),(1.5,.2),(2.5,.2),(3.5,.2)],'golpe'), mel=('acordeon',24,[(0,12,.4),(.5,12,.2),(.75,10,.2),(1,8,.4),(1.5,7,.4),(2,3,.4),(2.5,5,.2),(2.75,7,.7),(4,7,.4),(4.5,3,.2),(4.75,2,.2),(5,-1,.9),(6.5,7,.2),(6.75,8,.2),(7,10,.4),(7.5,11,.4)],2), pesos=(1.05,.95,.75,1)),
'12': dict(nombre='Boom bap de biblioteca', k=46, sw=.085, prog=[(2,'m9'),(7,'7'),(0,'M9'),(9,'m7')],
  bat=dict(bombo='x......x..x.....', tarola='....x.......x..o', hat='x.x.x.xxx.x.x.x.'), bajo=('contra',-12,[(0,.9,0),(1.75,.3,0),(2.5,.6,7),(3.5,.4,12)]),
  arm=('rhodes',12,[(0,1.3),(1.75,.5),(2.75,.9)],'golpe'), mel=('nailon',24,[(.5,9,.4),(1,12,.4),(1.5,14,.7),(2.5,12,.3),(3,9,.8),(4.5,11,.4),(5,7,.7),(6,4,.4),(6.5,7,1)],2), pesos=(1.05,.95,.95,.9), vinilo=True),
'13': dict(nombre='Ukelele y silbido en el jardín', k=48, sw=.05, prog=[(0,'M'),(7,'M'),(9,'m'),(5,'M')],
  bat=dict(suave='x...x...x...x...', palma='....x.......x..x', sacude='x.x.x.x.x.x.x.x.'), bajo=('tuba',-12,[(0,.5,0),(2,.5,7)]),
  arm=('ukelele',12,[(0,.4),(1,.3),(1.5,.3),(2.5,.3),(3,.3),(3.5,.3)],'rasgueo'), mel=('silbido',24,[(0,4,.4),(.5,7,.9),(1.5,9,.4),(2,7,.9),(3,4,.8),(4,2,.4),(4.5,7,.9),(5.5,11,.4),(6,9,.4),(6.5,7,1.2)],2), pesos=(.85,.8,1,.85)),
'14': dict(nombre='Tango dramático de cierre', k=43, sw=0, prog=[(0,'m'),(5,'m'),(7,'7'),(0,'m')],
  bat=dict(mesa='x...x...x...x.o.', escobilla='..............x.'), bajo=('contra',-12,[(0,.45,0),(1,.45,0),(2,.45,7),(3,.45,7)]),
  arm=('piano',12,[(0,.3),(1,.3),(2,.3),(3,.3),(3.5,.3)],'golpe'), mel=('acordeon',24,[(0,7,.9),(1,8,.2),(1.25,7,.2),(1.5,6,.2),(1.75,7,.2),(2,3,1.4),(3.5,2,.2),(3.75,3,.2),(4,5,.9),(5,3,.4),(5.5,2,.4),(6,0,.4),(6.5,-1,.4),(7,0,.8)],2), pesos=(.8,.95,.8,1.15)),
# 15: el piano se atraviesa y las cosas se acumulan, como los «ahorita». 16: el arpa sube al tomar aire y baja al soltarlo.
'15': dict(nombre='Salsa de los pendientes, con piano montuno', k=44, sw=0, prog=[(0,'m'),(5,'m'),(7,'7'),(5,'m')],
  bat=dict(clave='x..x..x...x.x...', conga='o.xoo.xxo.xoo.xx', cencerro='x.o.x.o.x.o.x.o.', suave='x.....x...x.....', tarola='..............oo'), bajo=('bajo',-12,[(0,.4,0),(1.5,.8,7),(3,.9,12)]),
  arm=('sordina',12,[(0,.16),(1.75,.16),(2.25,.5)],'golpe'), mel=('salon',24,[(0,12,.2),(.5,7,.2),(.75,12,.2),(1.25,3,.2),(1.5,15,.2),(2,12,.2),(2.25,7,.2),(2.75,12,.2),(3.25,8,.2),(3.5,14,.4),(4.25,11,.2),(4.5,14,.2),(5,7,.2),(5.25,17,.2),(5.75,14,.2),(6,11,.2),(6.5,15,.2),(6.75,14,.2),(7.25,12,.2),(7.5,11,.3)],2), pesos=(1.1,.95,.7,1.15)),
'16': dict(nombre='Arpa y voces que respiran', k=49, sw=0, prog=[(9,'m9'),(5,'M9'),(0,'M9'),(5,'M7'),(0,'M9'),(7,'sus'),(0,'M9'),(5,'M9'),(0,'M9')],
  bat=dict(suave='x.....x.........', escobilla='........x.......'), bajo=('contra',-12,[(0,2,0),(2.5,1,7)]),
  arm=('arpa',12,[(i/2,1.4) for i in range(8)],'ola'), mel=('coro',12,[(0,16,3.6),(4,14,1.8),(6,12,1.8)],2), pesos=(.6,.8,1.15,.95)),
}
TONO = {'01':7,'02':7,'03':0,'04':3,'05':5,'06':2,'07':2,'08':3,'09':2,'10':7,'11':0,'12':10,'13':0,'14':10,'15':11,'16':1}  # mayor relativo: afina los efectos con la música
def musica(idv, bpm, pulsos):
    e = E[idv]; r = np.random.default_rng(zlib.crc32(idv.encode())); sp = 60/bpm; L = int((pulsos*sp+2.2)*SR); fin = pulsos-1; k = e['k']; sw = e['sw']; B = {q: np.zeros((L, 2)) for q in 'tbam'}; patada = []
    cuando = lambda b: (b+(sw if round(b*4) % 4 == 2 else sw*.5 if round(b*4) % 2 else 0))*sp
    pausa = 4*(int(pulsos*.6)//4)  # un compás respira y luego entra todo otra vez
    for c in range(0, pulsos, 4):
        i = c//4; q, ti = e['prog'][i % len(e['prog'])]; ac = [k+q-(12 if q > 7 else 0)+x for x in CH[ti]]; aire = c == pausa and pulsos > 24; capa = (lambda n: i >= n) if e.get('suma') else (lambda n: True)
        for j, (n, pat) in enumerate(e['bat'].items()):
            if aire and n not in ('reloj', 'hat', 'sacude', 'guira', 'chasq'): continue
            if e.get('suma') and n in ('bombo', 'sacude') and not capa(2): continue
            for u, h in enumerate(pat):
                b = c+u/4
                if h != '.' and b < fin:
                    pon(B['t'], cuando(b), nor(PER[n](r)), {'bombo':.95,'suave':.7,'tarola':.55,'palma':.45,'hat':.17,'hatab':.24,'sacude':.2,'chasq':.45,'aro':.42,'tambora':.85,'alegre':.42,'guira':.25,'cencerro':.13,'reloj':.3,'tac':.26,'escobilla':.25,'mesa':.6,'clave':.4,'conga':.5}[n]*(1 if h == 'x' else .45)*r.uniform(.86, 1), (0 if n in ('bombo','suave','tambora','mesa') else .35*(-1)**j))
                    if n in ('bombo', 'suave', 'tambora'): patada.append(b)
        if not aire and capa(1):
            for b, d, x in e['bajo'][2]:
                if c+b < fin: pon(B['b'], cuando(c+b), nota(e['bajo'][0], ac[0]+e['bajo'][1]+x, round(d*sp, 3)), .8)
        n, o, pat, modo = e['arm']
        if modo == 'arpegio':
            for u in range(16):
                if c+u/4 < fin: pon(B['a'], cuando(c+u/4), nota(n, ac[u % 3]+o-12*(u % 8 > 5), round(.2*sp, 3)), .4, .5*(-1)**u)
        else:
            for u, (b, d) in enumerate(pat):
                if c+b >= fin: continue
                if modo == 'rueda' and capa(1): pon(B['a'], cuando(c+b), nota(n, ac[u % len(ac)]+o, .3), .5, -.4)
                elif modo == 'ola': esc = [x+12*z for z in (0, 1, 2) for x in ac][:8]; va = i in (0, 2, 3, 7, 8); pon(B['a'], cuando(c+b), nota(n, (esc if va else esc[::-1])[u % 8]+o, round(d*sp, 3)), .5, (u/7-.5)*(1 if va else -1))
                elif modo == 'vuelo': pon(B['a'], cuando(c+b), nota(n, ac[(u+1) % len(ac)]+o+12, round(d*sp, 3)), .5, (-.4, .4, 0)[u % 3])
                elif modo != 'rueda':
                    for j, m in enumerate(ac if u % 2 == 0 or modo != 'rasgueo' else ac[::-1]): pon(B['a'], cuando(c+b)+j*(.012 if modo == 'rasgueo' else .004), nota(n, m+o, round(d*sp, 3)), .32, (-.45, .4, -.15, .25)[j % 4])
        n, o, mel, nc = e['mel']
        if i % nc == 0:
            for b, x, d in mel:
                v = c+b
                if v < fin and not (e.get('suma') and i == 0 and b > 3.5): pon(B['m'], cuando(v), nota(n, k+x+o-(12 if k+x+o > 88 else 0), round(d*sp, 3)), .55, .08)
    # remate: el último pulso cae en la tónica, con los instrumentos de este video
    q, ti = (0, 'm' if e['prog'][0][1] in ('m', 'm6') else 'M'); t0 = fin*sp; pon(B['b'], t0, nota(e['bajo'][0], k+e['bajo'][1], round(1.1*sp, 3)), .9); pon(B['m'], t0, nota(e['mel'][0], k+12+e['mel'][1]-(12 if k+12+e['mel'][1] > 88 else 0), round(1.1*sp, 3)), .6)
    for j, x in enumerate(CH[ti]+(12,)): pon(B['a'], t0+j*.01, nota(e['arm'][0], k+x+e['arm'][1], round(1.1*sp, 3)), .4, (-.4, .4, -.2, .2)[j])
    if e['bat']: pon(B['t'], t0, nor(bombo(r, .5, 46, 110, 4)), .9); pon(B['t'], 0, nor(crash(r)), .16 if idv not in ('02','05','07','16') else .05); pon(B['t'], t0, nor(crash(r)), .14)
    duck = np.ones(L)
    for b in patada:
        i = int(cuando(b)*SR); m = min(int(.16*SR), L-i); duck[i:i+m] = np.minimum(duck[i:i+m], 1-(.5 if idv in ('06', '04') else .22)*(1-np.linspace(0, 1, m))**1.4)
    n = int(fin*sp*SR); eq = lambda x: x/max(1e-9, np.sqrt((x[:n]**2).mean())); pt, pb, pa, pm = e['pesos']
    bj = eq(B['b']); bj = bj*.75+.45*eq(sosfilt(butter(2, [300/(SR/2), 2200/(SR/2)], 'band', output='sos'), np.tanh(bj*1.5), axis=0))  # para que el bajo se oiga en un teléfono
    x = (.1*pt*eq(B['t']) if e['bat'] else 0)+(.075*pb*bj+.075*pa*eq(B['a'])+.115*pm*eq(B['m']))*duck[:, None]
    x = x+sala((.075*pa*eq(B['a'])+.115*pm*eq(B['m'])), {'05':2.2,'08':2.4,'10':1.7,'07':1.2,'14':1.3,'16':2.6}.get(idv, .8))*{'05':.4,'08':.4,'10':.3,'16':.4}.get(idv, .16)
    if e.get('vinilo'): z = np.zeros(L); z[r.integers(0, L, int(L/SR*14))] = r.uniform(-1, 1, int(L/SR*14)); x = x+(filtra(z, (900, 6000), 'band')*.12+filtra(ruido(L, r), (400, 3000), 'band')*.002)[:, None]
    x -= sosfilt(butter(1, 30/(SR/2), output='sos'), x, axis=0); return np.tanh(x*.95/max(1e-9, np.percentile(np.abs(x), 99.7)))
