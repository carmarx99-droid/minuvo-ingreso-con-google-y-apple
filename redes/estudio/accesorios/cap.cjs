const {chromium}=require('playwright');const S='/tmp/claude-0/s/051668647228/scratchpad/arm/';const [,,modo,de,a]=process.argv;(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log(e.message));await p.goto('file://'+S+'v.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
if(modo==='f'){for(let i=+de;i<+a;i++){await p.evaluate(t=>ver(t),i/30);await p.screenshot({path:S+'fr/'+String(i).padStart(4,'0')+'.jpg',type:'jpeg',quality:94})}}
else for(const x of ['portada','portadavoz']){await p.evaluate(x=>una(x),x);await p.screenshot({path:S+x+'.jpg',type:'jpeg',quality:93})}
await b.close()})()
