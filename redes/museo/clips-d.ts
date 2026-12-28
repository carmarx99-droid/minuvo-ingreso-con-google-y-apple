import {clip} from './cap.ts';
await clip('grupo',{datos:true},async e=>{await e.ve(/^Enfoque/)},async e=>{await e.ya(500);await e.toca(e.b(/En grupo/),1100);await e.escribe('Tu apodo','Sofi',130);await e.ya(350);await e.escribe('Código de la sala','K7M4P',150);await e.ya(1700)});
