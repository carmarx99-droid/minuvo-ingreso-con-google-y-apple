import { chromium } from '/home/user/minuvo-ingreso-con-google-y-apple/node_modules/@playwright/test/index.mjs';
import { reloj } from '/home/user/minuvo-ingreso-con-google-y-apple/e2e/ayuda.ts';
import { historial, llenar } from '/home/user/minuvo-ingreso-con-google-y-apple/e2e/progreso-datos.ts';
import { ponPlus } from '../plus.ts';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
const L=+(process.env['LENTO']||2), W=390, H=844;
type O={datos?:boolean,filtra?:(d:any)=>any,src?:string,hora?:string,antes?:(p:any,c:any)=>Promise<void>};
/** Graba la app real a la mitad de la velocidad y anota cada toque (posición y segundo). */
export async function clip(n:string,o:O,prep:(e:any)=>Promise<void>,f:(e:any)=>Promise<void>){
  const br=await chromium.launch();
  const c=await br.newContext({baseURL:'http://localhost:4311/',viewport:{width:W*2,height:H*2},deviceScaleFactor:1,hasTouch:true,bypassCSP:true,locale:'es-CO',timezoneId:'America/Bogota',serviceWorkers:'block',colorScheme:'light'});
  if(!o.antes) await c.route(/supabase/,(r:any)=>r.abort()); await reloj(c,o.hora??'2026-12-29T10:00:00-05:00');
  await c.addInitScript(()=>{const w=window as any,s=w.setTimeout.bind(w);w.setTimeout=(f:any,d=0,...a:any[])=>s(f,d*((w.top as any).lento||1),...a)});
  const p=await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror',(e:any)=>console.log(n,'error',e.message));
  await o.antes?.(p,c); await p.goto('./index.html'); await p.waitForTimeout(700); await ponPlus(p);
  if(o.datos){let d:any=historial('2026-01-20'); d=o.filtra?o.filtra(d):d; await llenar(p,d); await p.waitForTimeout(3500)}
  await p.goto('./m.html'); await p.evaluate((s:string)=>{document.querySelector('iframe')!.src=s},o.src??'./index.html'); await p.waitForTimeout(2200); const a=p.frame({name:'app'})!;
  const cdp=await c.newCDPSession(p); let t0=0; const mano:any[]=[], taps:any[]=[], marcas:any={};
  const ya=(ms:number)=>p.waitForTimeout(ms*L); const seg=()=>(Date.now()-t0)/L/1000;
  const b=(x:any)=>a.getByRole('button',{name:x,exact:typeof x==='string'}).first();
  const e={p,c,a,b,ya,arrastra:async(l:any,ps:[number,number][],fin=600)=>{const q=await l.boundingBox();const y=q.y+q.height/2,X=(u:number)=>q.x+q.width*(.07+.86*u);let u=ps[0]![0];const m=(p:boolean)=>mano.push([+seg().toFixed(3),+(X(u)/W/2).toFixed(4),+(y/H/2).toFixed(4),p?1:0]);await p.mouse.move(X(u),y);m(true);await p.mouse.down();for(const [v,ms] of ps.slice(1)){const u0=u,t1=Date.now(),D=ms*L;for(;;){const k=Math.min(1,(Date.now()-t1)/D),s=k*k*(3-2*k);u=u0+(v-u0)*s;await p.mouse.move(X(u),y);m(true);if(k>=1)break;await p.waitForTimeout(12)}}await p.mouse.up();m(false);await ya(fin)},marca:(k:string)=>{marcas[k]=seg()},
    baja:(y:number,suave=true)=>a.evaluate(([y,s]:any)=>scrollTo({top:y,behavior:s?'smooth':'instant'}),[y,suave]),
    ve:async(x:any)=>{await a.getByRole('navigation').getByRole('button',{name:x}).tap();await p.waitForTimeout(900)},
    toca:async(l:any,esp=600,dx=0,dy=0)=>{const q=await l.boundingBox(); const x=q.x+q.width/2+dx,y=q.y+q.height/2+dy; await ya(220); if(t0)taps.push([+seg().toFixed(3),+(x/W/2).toFixed(4),+(y/H/2).toFixed(4)]); await p.touchscreen.tap(x,y); await ya(esp)},
    escribe:async(l:string,t:string,d=70)=>{const k=a.getByLabel(l).first();await k.focus();await k.pressSequentially(t,{delay:d*L})}};
  await prep(e); await p.waitForTimeout(1200); await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate',{playbackRate:1/L});
  const dir=`clips/${n}`; rmSync(dir,{recursive:true,force:true}); mkdirSync(dir,{recursive:true}); const q:[number,string][]=[];
  cdp.on('Page.screencastFrame',(m:any)=>{const a=`${String(q.length).padStart(4,'0')}.jpg`;writeFileSync(`${dir}/${a}`,Buffer.from(m.data,'base64'));q.push([m.metadata.timestamp,a]);cdp.send('Page.screencastFrameAck',{sessionId:m.sessionId}).catch(()=>{})});
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:92,everyNthFrame:1}); t0=Date.now(); const w0=Date.now()/1000; await p.evaluate((l:number)=>{(window as any).lento=l},L);
  try{await f(e)}catch(x:any){console.log(n,'FALLA',x.message.split('\n').slice(0,4).join(' | '));await p.screenshot({path:`${dir}-falla.png`})}
  const dur=seg(); await cdp.send('Page.stopScreencast');
  writeFileSync(`${dir}/m.json`,JSON.stringify({dur,taps,mano,marcas,f:q.map(([t])=>+Math.max(0,(t-w0)/L).toFixed(3))})); console.log(n,dur.toFixed(1)+'s',q.length,'cuadros, toques',taps.length); await br.close();
}
