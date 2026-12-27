import { graba } from './motor.ts';
const sv=(d:string)=>`<svg viewBox="0 0 24 24">${d}</svg>`, paso=(i:string,t:string,k:number)=>`<div style="animation-delay:${k*0.75}s">${sv(i)}<span>${t}</span></div>`;
const comp='<path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/>', mas='<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>', ojo='<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>', pts='<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>', baja='<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M12 7v7M9 11l3 3 3-3"/>';
const pon=(e:any,h:string)=>e.p.evaluate((h:string)=>{(document.getElementById('cam') as any).style.opacity=h?'0':'1';(window as any).pasos(h?'<div class=paso>'+h+'</div>':'')},h);
await graba('7',{datos:true},async e=>{await e.color({bg:'#F0B06C',halo:'#F8CFA2',ink:'#2A1804',acc:'#7A2E08'});await e.di('Instala esta app *sin* *App* *Store*')},async e=>{
 await e.ya(2000); await e.di('En *iPhone*'); await pon(e,paso(ojo,'Abre app.minuvo.app en Safari',0)+paso(comp,'Toca Compartir',1)+paso(mas,'Agregar a inicio',2)); await e.ya(4300);
 await e.di('En *Android*'); await pon(e,paso(ojo,'Abre app.minuvo.app en Chrome',0)+paso(pts,'Toca los tres puntos',1)+paso(baja,'Instalar app',2)); await e.ya(4300);
 await pon(e,''); await e.di('Queda con su ícono y abre *sin* *internet*'); await e.toca(e.b('Hecho'),400).catch(()=>{}); await e.ya(2100);
 await e.fin('Guarda este video para instalarla'); await e.ya(2800);
});
