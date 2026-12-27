import { chromium } from '/home/user/minuvo-ingreso-con-google-y-apple/node_modules/@playwright/test/index.mjs';
import { reloj } from '/home/user/minuvo-ingreso-con-google-y-apple/e2e/ayuda.ts';
import { historial, llenar } from '/home/user/minuvo-ingreso-con-google-y-apple/e2e/progreso-datos.ts';
import { ponPlus } from './plus.ts';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
export const S='/tmp/claude-0/s/051668647228/scratchpad', LENTO=3;
export type E={p:any,app:any,di:(t:string,s?:string)=>Promise<void>,cam:(s?:number,x?:number,y?:number)=>Promise<void>,color:(o:object)=>Promise<void>,ya:(ms:number)=>Promise<void>,toca:(l:any,e?:number)=>Promise<void>,fin:(p:string,s?:string)=>Promise<void>,b:(n:string|RegExp)=>any,ve:(n:string|RegExp)=>Promise<void>,esc:(h:string,q?:boolean)=>Promise<void>,anda:()=>Promise<void>,son:(k:string,d?:number)=>void,lupa:(on:boolean)=>Promise<void>,rap:(l:any,dx?:number,dy?:number)=>Promise<void>};
export async function graba(n:string,o:{datos?:boolean,desde?:string,filtra?:(d:any)=>any,src?:string,hora?:string},prep:(e:E)=>Promise<void>,f:(e:E)=>Promise<void>){
  const br=await chromium.launch(); 
  const c=await br.newContext({baseURL:'http://localhost:4199/',viewport:{width:1080,height:1920},hasTouch:true,locale:'es-CO',timezoneId:'America/Bogota',serviceWorkers:'block',colorScheme:'light'});
  await c.route(/supabase/,(r:any)=>r.abort()); await reloj(c,o.hora); await c.addInitScript(()=>{const w=window as any,s=w.setTimeout.bind(w); w.setTimeout=(f:any,d=0,...a:any[])=>s(f,d*((window.top as any).lento||1),...a)});
  const p=await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror',(e:any)=>console.log(n,'error',e.message));
  await p.goto('./index.html'); await p.waitForTimeout(700); await ponPlus(p); 
  if(o.datos){let d:any=historial(o.desde??'2026-01-20'); d=o.filtra?o.filtra(d):d; await llenar(p,d); await p.waitForTimeout(3500)}
  await p.goto('./lanza.html'); await p.evaluate((s:string)=>{(document.querySelector('iframe') as any).src=s},o.src??'./index.html'); await p.waitForTimeout(1800);
  const app=p.frame({name:'app'}); const cdp=await c.newCDPSession(p);
  const ya=(ms:number)=>p.waitForTimeout(ms*LENTO); const taps:number[]=[]; const son:[number,string][]=[]; let t0=0;
  const b=(x:any)=>app.getByRole('button',{name:x,exact:typeof x==='string'}).first();
  const e:E={p,app,b,ya,
    esc:(h,q)=>p.evaluate(([h,q]:any)=>(window as any).esc(h,q),[h,!!q]), anda:()=>p.evaluate(()=>(window as any).anda()),
    son:(k,d=0)=>{if(t0)son.push([(Date.now()-t0)/LENTO/1000+d,k])},
    rap:async(l,dx=0,dy=0)=>{if(t0)taps.push((Date.now()-t0)/LENTO/1000); await l.evaluate((x:any,[dx,dy]:any)=>{const q=x.getBoundingClientRect();(parent as any).toque(q.x+q.width/2+dx,q.y+q.height/2+dy);x.click()},[dx,dy])},
    lupa:(on)=>p.evaluate((o:boolean)=>(window as any).lupa(o),on),
    di:(t,s)=>p.evaluate(([t,s]:any)=>(window as any).di(t,s),[t,s??'']), cam:(s=1,x=0,y=0)=>p.evaluate((a:any)=>(window as any).cam(...a),[s,x,y]),
    color:(o)=>p.evaluate((o:any)=>(window as any).color(o),o), fin:(a,s)=>p.evaluate(([a,s]:any)=>(window as any).fin(a,s),[a,s??'Gratis, sin crear cuenta']),
    toca:async(l,esp=700)=>{const r=await l.evaluate((x:any)=>{const q=x.getBoundingClientRect();return [q.x+q.width/2,q.y+q.height/2]}); await p.evaluate((r:any)=>(window as any).toque(...r),r); await ya(300); if(t0)taps.push((Date.now()-t0)/LENTO/1000); await l.dispatchEvent?.('pointerdown').catch(()=>{}); await l.evaluate((x:any)=>x.click()); await ya(esp)},
    ve:async(x)=>{await app.getByRole('navigation').getByRole('button',{name:x}).evaluate((z:any)=>z.click());await p.waitForTimeout(900)}};
  await prep(e); await p.waitForTimeout(1600); await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate',{playbackRate:1/LENTO});
  const dir=`${S}/vid/${n}`; rmSync(dir,{recursive:true,force:true}); mkdirSync(dir,{recursive:true}); const q:[number,string][]=[];
  cdp.on('Page.screencastFrame',(m:any)=>{const a=`${String(q.length).padStart(5,'0')}.jpg`; writeFileSync(`${dir}/${a}`,Buffer.from(m.data,'base64')); q.push([m.metadata.timestamp,a]); cdp.send('Page.screencastFrameAck',{sessionId:m.sessionId}).catch(()=>{})});
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:93,maxWidth:1080,maxHeight:1920,everyNthFrame:1}); t0=Date.now(); await p.evaluate((l:number)=>{(window as any).lento=l},LENTO);
  try{await f(e)}catch(x:any){console.log(n,'FALLA',x.message.split('\n').slice(0,4).join(' | '));await p.screenshot({path:`${dir}-falla.png`})}
  const dur=(Date.now()-t0)/LENTO/1000; await cdp.send('Page.stopScreencast'); 
  let s=''; q.forEach(([t,a],i)=>{s+=`file '${dir}/${a}'\nduration ${(((q[i+1]?.[0]??t+0.1)-t)/LENTO).toFixed(4)}\n`}); s=s.replace(/duration \S+\n$/,`duration ${Math.max(.1,dur-(q.at(-1)![0]-q[0]![0])/LENTO).toFixed(3)}\n`); s+=`file '${dir}/${q.at(-1)![1]}'\n`; writeFileSync(`${dir}/l.txt`,s); writeFileSync(`${dir}/t.json`,JSON.stringify({dur,taps,son}));
  console.log(n,'dur',dur.toFixed(1),'fps',(q.length/dur).toFixed(1)); await br.close();
}
