import {clip} from './cap2.ts';
const sello={user_id:'u',created_at:'2026-12-28T12:00:00.000Z',updated_at:'2026-12-28T12:00:00.000Z',deleted_at:null,rev:0};
const tarea=(id:string,title:string,micro_action:string,position:number)=>({...sello,id,kind:'task',title,micro_action,position,system_id:null,micro_seconds:120,energy_level:'medium',target_value:null,unit:null,due_on:'2026-12-29',paused_at:null,weekdays:null,identity:null,history:[]});
const limpia=(d:any)=>({...d,item_logs:d.item_logs.filter((l:any)=>l.local_date<'2026-12-26')});
const conTareas=(d:any)=>{const x=limpia(d);const items=x.items.filter((i:any)=>i.id==='caminar');return{...x,items:[...items,tarea('t1','Enviar el informe','Abre el documento',5),tarea('t2','Llamar al banco','Busca el número',6),tarea('t3','Comprar el regalo','Anota una idea',7),tarea('t4','Lavar la ropa','Separa la ropa clara',8)]}};
const pila=(e:any)=>e.a.getByRole('slider',{name:'¿Cómo andas de energía?'});
const J:Record<string,()=>Promise<void>>={
 pila:()=>clip('pila',{datos:true,filtra:limpia},async e=>{await e.baja(225,false)},async e=>{await e.ya(300);await e.arrastra(pila(e),[[.5,0],[.92,700],[.92,350],[.06,1000],[.06,500]],350);await e.baja(0);await e.ya(2400)}),
 pesa:()=>clip('pesa',{datos:true,filtra:conTareas},async e=>{await e.baja(250,false)},async e=>{await e.ya(500);await e.arrastra(pila(e),[[.5,0],[.95,420],[.95,220],[.05,750],[.05,260]],150);await e.baja(420);await e.ya(2600)}),
 descanso2:()=>clip('descanso2',{datos:true,hora:'2027-01-01T11:30:00-05:00',filtra:limpia},async()=>{},async e=>{await e.ya(700);await e.toca(e.b('Hoy descanso'),2600)}),
};
const solo=process.argv.slice(2); await Promise.all(Object.entries(J).filter(([n])=>!solo.length||solo.includes(n)).map(([,f])=>f()));
