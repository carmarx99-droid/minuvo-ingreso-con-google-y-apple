import { graba } from './motor.ts';
await graba('5',{src:'./venta/index.html'},async e=>{await e.color({bg:'#C9B8EE',halo:'#E4DAF8',ink:'#1F1440',acc:'#5B2FB0'});await e.di('Estudien juntos aunque estén *lejos*');await e.app.evaluate(()=>{const s=document.querySelector('[data-sala]')!;(document.querySelector('header') as any).style.display='none';document.documentElement.style.scrollBehavior='auto';(s.closest('section') as any).style.minHeight='1500px';scrollTo(0,s.getBoundingClientRect().top+scrollY-48)});await e.ya(500)},async e=>{
 await e.ya(1900); await e.di('Hasta 6 personas, *una* *misma* *planta*'); await e.cam(1.16); await e.toca(e.b('Saludar a la planta de Ana'),1100); await e.toca(e.b('Saludar a la planta de ti'),1000);
 await e.di('Si alguien levanta el teléfono, *se* *nota*'); await e.toca(e.b(/Levantar el teléfono/),2600); await e.cam();
 await e.di('Unirse es *gratis*','Crear la sala es de Plus'); await e.ya(2200);
 await e.fin('Etiqueta a quien te acompaña'); await e.ya(2800);
});
