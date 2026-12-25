/* The butterfly opening on the home page (opening.js): when it plays, how it is left, and that it never keeps anyone waiting.
   The Studio still plays the older film: tests/opening-film.mjs.
   Local only: start the Pages stand-in first (node scripts/serve-pages.mjs, port 5590), then
     LHF_PLAYWRIGHT_MODULE=<path to playwright/index.mjs> node tests/opening.mjs
   Nothing leaves this computer: every POST and every other host is refused, and counts as a failure. */
const {chromium,webkit}=await import(process.env.LHF_PLAYWRIGHT_MODULE||'playwright');
const BASE=(process.env.LHF_TEST_URL||'http://127.0.0.1:5590/Little-House-Flower').replace(/\/$/,'')+'/';

const res=[];let failed=0;const ok=(n,v,x='')=>{if(!v)failed++;res.push((v?'ok   ':'FAIL ')+n+(x===''?'':'  '+JSON.stringify(x)));};
const finish=async()=>{console.log(res.join('\n'));console.log(failed?failed+' FAILED':'ALL PASSED');process.exitCode=failed?1:0;await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);process.exit();};setTimeout(()=>{ok('finished in time',false);finish();},105000);
const b=await chromium.launch(process.platform==='win32'?{args:['--use-angle=d3d11']}:{});
const open=async(url,o={})=>{const c=await b.newContext({viewport:{width:1440,height:900},...o});await c.route('**/*',r=>{const u=new URL(r.request().url());if(r.request().method()!=='GET'||u.origin!==new URL(BASE).origin){ok('nothing is sent anywhere',false,u.href);return r.abort();}return r.continue();});if(o.block)await c.route(/media\/opening\//,r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>ok('no script error',false,e.message));await p.goto(BASE+url,{waitUntil:'domcontentloaded'});return p;};
const gone=async(p,ms)=>{const s=Date.now();await p.waitForFunction(()=>!document.querySelector('.lhf-cover')&&!document.documentElement.classList.contains('lhf-opening'),null,{timeout:ms});return Date.now()-s;};
const files=p=>p.evaluate(()=>performance.getEntriesByType('resource').filter(r=>/media\/opening\//.test(r.name)).length);
try{
 let p=await open('');await p.waitForSelector('.lhf-cover');let ms=await gone(p,9000);let r=await p.evaluate(()=>LHF.logoIntro.report);ok('first visit: plays to the end',r.reason==='finished'&&r.mode==='full',{ms,frames:r.frames});ok('the page is free afterwards',await p.evaluate(()=>!document.querySelector('#main').closest('[inert]')&&document.activeElement.id!=='skiplink'));
 await p.reload({waitUntil:'domcontentloaded'});await p.waitForSelector('.lhf-cover');await gone(p,6000);r=await p.evaluate(()=>LHF.logoIntro.report);ok('home again in the same visit: the short one',r.mode==='short',Math.round(r.elapsed));await p.context().close();
 for(const [n,act] of [['Skip',p=>p.click('.lhf-cover-skip')],['Escape',p=>p.keyboard.press('Escape')],['a scroll',p=>p.mouse.wheel(0,200)]]){p=await open('');await p.waitForSelector('.lhf-cover-skip');await p.waitForTimeout(300);await act(p);ms=await gone(p,4000);ok(n+' leaves it within a second',ms<1000,ms);await p.context().close();}
 p=await open('',{reducedMotion:'reduce'});await p.waitForSelector('#main > *');ok('reduced motion: no opening, nothing downloaded',await files(p)===0&&await p.locator('.lhf-cover').count()===0);await p.context().close();
 p=await open('#/flowers');await p.waitForSelector('.shop');ok('other pages: no opening, nothing downloaded',await files(p)===0&&await p.locator('.lhf-cover').count()===0);await p.context().close();
 p=await open('',{block:true});ms=await gone(p,9000);ok('pictures missing: the page opens within 3 seconds',ms<3000,ms);await p.context().close();
 p=await open('');await p.waitForSelector('.lhf-cover');await p.evaluate(()=>{const f=()=>{const t=performance.now();while(performance.now()-t<350);requestAnimationFrame(f);};requestAnimationFrame(f);});ms=await gone(p,9000);r=await p.evaluate(()=>LHF.logoIntro.report);ok('a device that cannot keep up is let in early',r.reason==='slow',{ms,reason:r.reason});await p.context().close();
}catch(e){ok('ran to the end',false,e.message.split('\n')[0]);}
await finish();
