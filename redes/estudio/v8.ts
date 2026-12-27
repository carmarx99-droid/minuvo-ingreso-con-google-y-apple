import { graba } from './motor.ts';
await graba('8',{datos:true,hora:'2026-12-31T10:00:00-05:00'},async e=>{await e.color({bg:'#C3B3E6',halo:'#DCD2F4',ink:'#1F1533',acc:'#5A2EA6'});await e.di('Tu meta de 2027 no necesita *motivación*');await e.ve('Crecer')},async e=>{
 const pon=async(l:string,t:string)=>{const c=e.app.getByLabel(l); await c.focus(); await c.pressSequentially(t,{delay:195})};
 await e.ya(1900); await e.di('Necesita *un* *paso*'); await e.ya(1300);
 await e.di('Escríbela con *tus* *palabras*'); await pon('¿Qué quieres lograr?','Correr 5 km'); await e.ya(900);
 await e.toca(e.b('Seguir'),900); await e.di('Elige en *cuántos* *días*'); await e.ya(500); await e.toca(e.b('21'),1100);
 await e.di('Y tu primer paso, *pequeño*'); await pon('¿Cuál es tu primer paso?','Trotar 5 minutos'); await e.ya(500); await e.toca(e.b('Sembrar mi meta'),1700);
 await e.di('Cada paso *enciende* una piedra'); await e.toca(e.b('Hice mi paso'),1900); await e.toca(e.b('Hacer otro hoy'),500); await e.toca(e.b('Hice mi paso'),1700);
 await e.di('¿Faltaste un día? El camino *te* *espera*'); await e.ya(2300);
 await e.fin('Siembra tu meta de 2027'); await e.ya(2800);
});
