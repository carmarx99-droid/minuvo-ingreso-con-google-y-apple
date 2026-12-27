import { graba } from './motor.ts';
await graba('3',{datos:true,filtra:(d:any)=>({...d,item_logs:d.item_logs.filter((l:any)=>l.local_date!=='2026-12-25')})},async e=>{await e.color({bg:'#CFE7F2',halo:'#EAF6FB',ink:'#0D2B22',acc:'#17694A'});await e.di('Hoy no tengo *energía* para nada')},async e=>{
 await e.ya(1900); await e.di('Díselo a la app'); await e.app.evaluate(()=>{const s=[...document.querySelectorAll('*')].find(x=>x.scrollHeight>x.clientHeight+50&&/auto|scroll/.test(getComputedStyle(x).overflowY))||document.scrollingElement;s!.scrollTo({top:170,behavior:'smooth'})}); await e.ya(900); await e.toca(e.b('Baja'),500); await e.di('La lista *se* *acorta* sola'); await e.ya(2300); await e.cam();
 await e.di('Con una basta. O *descansa,* también vale'); await e.ya(2300); await e.toca(e.b('Hoy descanso'),700); await e.ya(1900);
 await e.fin('Para los días buenos y para los otros'); await e.ya(2800);
});
