import { graba } from './motor.ts';
import { writeFileSync } from 'node:fs';
const marcas:Record<string,number>={};
await graba('5',{},async e=>{await e.color({bg:'#C9B8EE',halo:'#E4DAF8',ink:'#1F1440',acc:'#5B2FB0'});await e.di('Estudien juntos aunque estén *lejos*');await e.ve(/^Enfoque/);await e.p.evaluate(()=>{const w=window as any;w.sala(true);for(const i of [1,2,3])w.est(i,'','')});await e.p.waitForTimeout(800)},async e=>{
 const t0=Date.now(), marca=(n:string)=>{marcas[n]=(Date.now()-t0)/3000};
 const est=(i:number,c:string,t:string,img?:string)=>e.p.evaluate((a:any)=>(window as any).est(...a),[i,c,t,img]);
 await e.ya(1900); await e.di('Con un *código* están en la misma sala'); await e.p.evaluate(()=>(window as any).sala(false)); await e.ya(900);
 await e.toca(e.b('En grupo'),600);
 await e.app.getByLabel('Tu apodo').fill('Sofi'); await e.ya(250);
 const c=e.app.getByLabel('Código de la sala'); for(const x of ['K','K7','K7M','K7M4','K7M4P']){await c.fill(x); await e.ya(110)} await e.ya(800);
 await e.p.evaluate(()=>(window as any).sala(true)); await e.di('Todos ponen el celular *boca* *abajo*'); for(const i of [1,2,3]) await est(i,'','Boca abajo'); await e.ya(2000);
 await e.di('¿Alguien lo levanta? *Le* *suena* *la* *alarma*'); await e.ya(500); marca('fuerte'); await est(2,'alza','Lo levantó','g2x'); await e.ya(2100);
 marca('bajito'); await e.di('Y a los demás, *un* *aviso* *bajito*'); await est(1,'oye','Aviso bajito'); await est(3,'oye','Aviso bajito'); await e.ya(2300);
 marca('fin'); await est(2,'','Volvió','g2'); await est(1,'','Boca abajo'); await est(3,'','Boca abajo');
 await e.di('Unirse es *gratis*','Crear la sala es de Plus'); await e.ya(2000);
 await e.fin('Etiqueta a quien te acompaña','Unirse es gratis. Crear la sala es de Plus'); await e.ya(2800);
});
writeFileSync('/tmp/claude-0/s/051668647228/scratchpad/vid/5/marcas.json',JSON.stringify(marcas)); console.log(marcas);
