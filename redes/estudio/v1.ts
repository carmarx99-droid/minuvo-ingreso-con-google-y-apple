import { graba } from './motor.ts';
await graba('1',{},async e=>{await e.di('¿Qué llevas semanas *dejando* *para* *después?*')},async e=>{
 await e.ya(1900); await e.di('Dile qué te haría bien'); await e.ya(900); await e.toca(e.b('Avanzar en algo'),900);
 await e.di('Y te da una versión de *2* *minutos*'); await e.cam(1.18); await e.ya(2100); await e.cam();
 await e.toca(e.b('Empezar (2 min)'),600); await e.di('Solo eso. *Nada* más.'); await e.ya(1700);
 await e.toca(e.b('Hecho'),500); await e.di('Listo. *Ya* *empezaste.*'); await e.ya(900); await e.toca(e.b('Sí, repetir'),400); await e.cam(1.2); await e.ya(2000);
 await e.fin('La app de hábitos para los días sin ganas'); await e.ya(2800);
});
