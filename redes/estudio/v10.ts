import { graba } from './motor2.ts';
const h=process.argv[2]??'A', id='10'+(h==='A'?'':'-'+h);
const noche={bg:'#1F1533',halo:'#34245A',ink:'#F6F1FF',acc:'#F0B06C'};
const dias=['lunes 4 de enero','lunes 11 de enero','lunes 18 de enero','lunes 25 de enero','lunes 1 de febrero'];
const abre:any={A:'«Mañana *empiezo*»',B:'Tu excusa más cara: *«el* *lunes* *empiezo»*',C:'Empezar te toma *dos* *minutos*'};
await graba(id,{datos:true,hora:'2026-12-31T10:00:00-05:00'},async e=>{await e.color(noche); await e.di(abre[h]); await e.esc('<div class=pila>'+dias.map((d,i)=>`<div style="--i:${i}"><b>Mañana empiezo</b><span>${d}</span></div>`).join('')+'</div>',true)},async e=>{
 const puntos=(c:string)=>`<div class="lunes ${c}">`+Array.from({length:52},(_,i)=>`<i style="--i:${i}"></i>`).join('')+'</div>';
 e.son('golpe'); await e.anda(); [.28,.56,.84,1.12].forEach(d=>e.son('aire',d+.15)); await e.ya(2400);
 e.son('golpe'); await e.di('2027 tiene *52* *lunes*'); await e.esc(puntos('')); await e.ya(2300);
 await e.di('¿Cuántos vas a *gastar* en empezar?'); await e.esc(puntos('va')); e.son('aire',.5); await e.ya(2400);
 e.son('golpe'); await e.di('Dos minutos al día suman *12* *horas* al año'); await e.esc('<div class=num style="--a:12"></div><p class="pie w" style="top:1060px">horas para lo que venías dejando</p>'); e.son('campana',1.2); await e.ya(3000);
 await e.esc(''); e.son('aire'); await e.di('Minuvo te da *una* *sola* cosa para hoy'); await e.app.evaluate(()=>scrollTo({top:300})); await e.ya(2100);
 await e.di('La haces, y *ya* *empezaste*'); await e.toca(e.b('Hecho'),500); e.son('campana'); await e.app.evaluate(()=>scrollTo({top:0,behavior:'smooth'})); await e.ya(1500);
 await e.di('Empezar es *gratis* y sin crear cuenta'); await e.ya(2100);
 await e.toca(e.app.getByRole('navigation').getByRole('button',{name:'Progreso'}),300); await e.di('Con Plus ves *tu* *año* *entero*'); await e.toca(e.b('Cumplimiento'),300); await e.cam(1.12); await e.ya(2000); await e.cam();
 e.son('golpe'); await e.di('Cuesta unos *11* *centavos* de dólar al día'); await e.esc('<div class=precio><b>US$39</b><p>al año</p><hr><span>Se paga una vez al año. Tienes 15 días para pedir la devolución de tu primer pago</span></div>'); await e.ya(3600);
 e.son('golpe'); await e.fin('Hoy también sirve como lunes','Empieza gratis, sin crear cuenta'); e.son('campana',.6); await e.ya(3000);
});
