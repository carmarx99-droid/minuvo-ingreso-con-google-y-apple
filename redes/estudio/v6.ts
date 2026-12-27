import { graba } from './motor.ts';
await graba('6',{datos:true},async e=>{await e.color({bg:'#17694A',halo:'#2A8A65',acc:'#FFE38A'});await e.di('Así se ve *un* *año* de tu vida');await e.ve('Progreso')},async e=>{
 await e.cam(1.25); await e.ya(2200); await e.di('Cada cuadro es *un* *día*','Más oscuro, mejor ánimo'); await e.ya(2300);
 await e.di('Anotarlo toma *un* *minuto* en la noche'); await e.toca(e.b('Cumplimiento'),1300); await e.toca(e.b('Ánimo'),1000); await e.cam();
 await e.di('¿Cómo quieres que se vea *2027?*','El año en píxeles es parte de Plus'); await e.ya(2400);
 await e.fin('Empieza hoy con dos minutos','Empieza gratis. El año en píxeles es de Plus'); await e.ya(2800);
});
