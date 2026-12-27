import { graba } from './motor.ts';
await graba('4',{datos:true},async e=>{await e.color({bg:'#10201A',halo:'#1E3A2E',ink:'#F3FAF5',acc:'#8FD3A8',fbg:'#10201A'});await e.di('Agarras el teléfono cada 5 minutos?'.replace('Agarras','¿Agarras'));await e.ve(/^Enfoque/)},async e=>{
 await e.ya(1900); await e.di('Pon *lluvia*'); await e.toca(e.b('Lluvia'),700); await e.di('Empieza y *suéltalo*'); await e.toca(e.b(/^Empezar/),900); await e.cam(1.14);
 await e.di('Mientras te concentras, *crece* una planta'); for(let i=0;i<12;i++){await e.p.clock.fastForward('02:00'); await e.ya(260)}
 await e.ya(500); await e.p.clock.fastForward('01:30'); await e.di('25 minutos *tuyos*'); await e.ya(2400);
 await e.fin('Concéntrate con lluvia, olas o río'); await e.ya(2800);
});
