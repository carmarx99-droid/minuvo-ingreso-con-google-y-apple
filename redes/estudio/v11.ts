import { graba } from './motor2.ts';
const h=process.argv[2]??'A', id='11'+(h==='A'?'':'-'+h);
const rosa={bg:'#F6BFC9',halo:'#FBDCE2',ink:'#35101C',acc:'#A5264B'};
const abre:any={A:'¿Tu app de hábitos *te* *regaña?*',B:'No toques a Brote *cinco* *veces*',C:'Una app de hábitos que *no* *castiga*'};
await graba(id,{datos:true,hora:'2026-12-31T10:00:00-05:00'},async e=>{await e.color(rosa); await e.di(abre[h]); await e.cam(1.2,0,-20)},async e=>{
 const pet=e.app.locator('.companion-figure .pet');
 e.son('golpe'); await e.ya(150); for(let i=0;i<4;i++){ await e.rap(pet,30,34); await e.ya(480) }
 await e.di('Aquí el que se queja *es* *él*'); e.son('golpe'); for(let i=0;i<6;i++){ await e.rap(pet,30,34); await e.ya(i%2?560:380) } await e.ya(300);
 await e.di('Fallas un día y *nada* vuelve a cero'); await e.cam(1.24,0,0); e.son('aire'); await e.app.evaluate(()=>scrollTo({top:250,behavior:'smooth'})); await e.ya(2900); await e.app.evaluate(()=>scrollTo({top:0,behavior:'smooth'})); await e.cam(); await e.ya(350);
 await e.di('Lo vistes *a* *tu* *gusto*'); await e.toca(e.b(/^Tengo algo nuevo/),800); await e.toca(e.app.getByRole('dialog').getByRole('button',{name:/^Bufanda/}),700); const n=e.app.getByLabel('Nombre'); await n.scrollIntoViewIfNeeded(); await n.focus(); await n.fill(''); await n.pressSequentially('Nilo',{delay:200}); await e.ya(700);
 await e.toca(e.app.getByRole('dialog').getByRole('button',{name:'Cerrar'}),300); await e.ya(900);
 e.son('golpe'); await e.di('Lo que *no* vas a encontrar'); await e.esc('<div class=sin><div style="--i:0">Sin <em>crear cuenta</em></div><div style="--i:1">Sin <em>anuncios</em></div><div style="--i:2">Sin <em>volver a cero</em></div></div>'); e.son('golpe',.8); e.son('golpe',1.55); await e.app.evaluate(()=>location.reload()); await e.ya(3400);
 await e.esc(''); await e.di('Cada día te deja *una* *frase*'); await e.cam(1.3,0,-20); e.son('aire'); await e.ya(2700); await e.cam();
 e.son('golpe'); await e.fin('La app que te espera','Gratis para empezar'); e.son('campana',.6); await e.ya(3000);
});
