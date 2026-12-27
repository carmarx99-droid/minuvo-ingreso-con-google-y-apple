import { graba } from './motor2.ts';
const S='/tmp/claude-0/s/051668647228/scratchpad', h=process.argv[2]??'A', id='9'+(h==='A'?'':'-'+h);
const claro={bg:'#F0B06C',halo:'#F8CFA2',ink:'#2A1804',acc:'#8A2F0B'}, verde={bg:'#0E4B32',halo:'#1B6A49',ink:'#F3FAF5',acc:'#F0B06C'};
const lista='<div class=nota><h3>Correr 5 km</h3><ul>'+['Enero','Marzo','Junio'].map((m,i)=>`<li class=x style="--d:${.25+i*.4}s"><b>${m}</b><span>a medias</span></li>`).join('')+'<li style="--d:1.5s"><b>Enero</b><span>¿otra vez?</span></li></ul></div>';
const abre:any={A:'Otra vez dejé mi meta *a* *medias*',B:'En enero prometí correr. En marzo, *ya* *no*',C:'Así llegas a tu meta *sin* *ganas*'};
await graba(id,{datos:true,hora:'2026-12-31T10:00:00-05:00'},async e=>{
 await e.ve('Crecer'); await e.p.waitForTimeout(500);
 for(const [m,d] of [['Menos celular','7'],['Mi primera canción','21']] as const){ await e.app.getByLabel('¿Qué quieres lograr?').fill(m); await e.b('Seguir').evaluate((x:any)=>x.click()); await e.b(d).evaluate((x:any)=>x.click()); await e.app.getByLabel('¿Cuál es tu primer paso?').fill('Diez minutos'); await e.b('Sembrar mi meta').evaluate((x:any)=>x.click());
  for(let i=0;i<Number(d);i++){ if(i) await e.b('Hacer otro hoy').evaluate((x:any)=>x.click()); await e.b('Hice mi paso').evaluate((x:any)=>x.click()) } }
 await e.p.waitForTimeout(6500); await e.app.evaluate(()=>scrollTo(0,0));
 await e.color(claro); await e.di(abre[h]); await e.esc(lista,true);
},async e=>{
 const pon=async(l:string,t:string)=>{const c=e.app.getByLabel(l); await c.focus(); await c.pressSequentially(t,{delay:120})};
 const sube=(y:number)=>e.app.evaluate((y:number)=>scrollTo({top:y}),y);
 e.son('golpe'); await e.anda(); e.son('aire',.3); e.son('aire',.7); e.son('aire',1.1); await e.ya(2450);
 e.son('golpe'); await e.color(verde); await e.esc('<div class=pasos>'+[110,220,330,440,550].map((x,i)=>`<div style="--h:${x};--i:${i}"></div>`).join('')+'</div>'); await e.di('El primer paso era *demasiado* *grande*'); e.son('aire',1.3); await e.ya(2700);
 await e.esc(''); e.son('aire'); await e.di('Escribe lo que *quieres* *lograr*'); await e.ya(450); await pon('¿Qué quieres lograr?','Correr 5 km'); await e.ya(350);
 await e.toca(e.b('Seguir'),250); await e.di('Elige en *cuántos* *pasos*'); await e.ya(650); await e.toca(e.b('14'),550);
 await e.di('Y empieza con uno que *dé* *risa*'); await pon('¿Cuál es tu primer paso?','Ponerme los tenis'); await e.ya(700); await e.toca(e.b('Sembrar mi meta'),700);
 await e.app.evaluate(()=>scrollTo(0,0)); await e.di('Cada paso hace *crecer* tu planta'); await e.cam(1.06,0,0); await e.lupa(true); e.son('aire'); await e.ya(900);
 for(let i=0;i<14;i++){ if(i){ await e.rap(e.b('Hacer otro hoy')); await e.ya(90) } await e.rap(e.b('Hice mi paso')); await e.ya(i<2?480:200) }
 e.son('campana'); await e.di('Al final, *florece*'); await e.ya(1300); await e.lupa(false); await e.cam(); await e.app.evaluate(()=>{const h=[...document.querySelectorAll('h2,h3')].find(x=>x.textContent==='Tu jardín')!;scrollTo({top:h.getBoundingClientRect().top+scrollY-70,behavior:'smooth'})}); await e.ya(1500);
 await e.di('Le pones *tu* *foto* y una nota'); await e.toca(e.app.getByRole('button',{name:'Correr 5 km',exact:true}).last(),650);
 await e.app.locator('input[type=file]').last().setInputFiles(S+'/meta.png'); e.son('aire'); await e.ya(1100);
 await e.toca(e.b('Escribir una nota'),350); await pon('Tu nota','Llegué sin parar'); await e.toca(e.b('Guardar'),1500);
 e.son('golpe'); await e.color(claro); await e.esc('<div class=sello><img src=icons/icon-512.png><b>Minuvo</b><p>Gratis en minuvo.app</p></div>'); await e.di(h==='A'?'Guárdalo, o en marzo *vas* *a* *decir…*':'Guárdalo para cuando *quieras* *empezar*'); await e.ya(2700);
});
