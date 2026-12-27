import { graba } from './motor.ts';
const sin=(d:any)=>({...d,item_logs:d.item_logs.filter((l:any)=>!['2026-12-23','2026-12-24','2026-12-25'].includes(l.local_date))});
await graba('2',{datos:true,filtra:sin},async e=>{await e.color({bg:'#F6C48E',halo:'#FBDDB9',ink:'#2A1804',acc:'#A8380F'});await e.di('Fallaste ayer. Y antier.')},async e=>{
 await e.ya(1700); await e.di('Muchas apps te devuelven a *cero*'); await e.ya(2000);
 await e.di('Aquí lo que hiciste *sigue* *contando*','El año en píxeles es parte de Plus'); await e.toca(e.app.getByRole('navigation').getByRole('button',{name:'Progreso'}),500); await e.toca(e.b('Cumplimiento'),300); await e.cam(1.22); await e.ya(2600); await e.cam();
 await e.di('Y hoy solo haces *una* *cosa*'); await e.toca(e.app.getByRole('navigation').getByRole('button',{name:'Hoy'}),1500); await e.toca(e.b('Hecho'),500); await e.di('Ya volviste. *Sin* *culpa.*'); await e.cam(1.2); await e.ya(2100);
 await e.fin('Fallar un día no borra nada'); await e.ya(2800);
});
