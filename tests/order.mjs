/* A whole order from the bag to the LINE message, kept on the device.
   e.g. th 390 844 delivery buy | en 1440 900 pickup mixed | th 390 844 pickup quote
   Local only: start the Pages stand-in first (node scripts/serve-pages.mjs, port 5590), then
     LHF_PLAYWRIGHT_MODULE=<path to playwright/index.mjs> node tests/order.mjs <th|en> <width> <height> <delivery|pickup> <buy|quote|mixed>
   Nothing leaves this computer: every POST and every other host is refused, and counts as a failure. */
const {chromium,webkit}=await import(process.env.LHF_PLAYWRIGHT_MODULE||'playwright');
const BASE=(process.env.LHF_TEST_URL||'http://127.0.0.1:5590/Little-House-Flower').replace(/\/$/,'')+'/';
const [,,lang='th',W='390',H='844',fulfil='delivery',kind='mixed']=process.argv,pre='order',shots=0,D='',B=BASE;let at='start';
const b=await (process.env.WK?webkit:chromium).launch(),end=async c=>{process.exitCode=c;await Promise.race([b.close(),new Promise(r=>setTimeout(r,5000))]);process.exit();};setTimeout(()=>{console.log('TIMEOUT at',at);end(1);},105000);
const c=await b.newContext({viewport:{width:+W,height:+H},hasTouch:+W<800,...(process.env.WK?{}:{isMobile:+W<800})}),bad=[];
await c.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());if(q.method()!=='GET'){bad.push(q.method()+' '+u.host+u.pathname);return r.abort();}
 if(u.origin!==new URL(BASE).origin){if(!/tile|leaflet|unpkg|openstreetmap/.test(u.host))bad.push('GET '+u.host);return r.abort();}
 if(/\/api\//.test(u.pathname)||/sheet\.json/.test(u.pathname))bad.push(u.pathname);return r.continue();});
await c.addInitScript(l=>{try{localStorage.setItem('lhf.lang',JSON.stringify(l));sessionStorage.setItem('lhf.opening.v1','1');}catch(e){}},lang);
{const w=await c.newPage();await w.goto(B+'#/privacy',{waitUntil:'domcontentloaded',timeout:25000}).catch(()=>{});await w.close();}/* warm: the test browser's own start */
const p=await c.newPage();p.setDefaultTimeout(9000);p.setDefaultNavigationTimeout(20000);p.on('pageerror',e=>bad.push('JS '+e.message));p.on('console',m=>m.type()==='error'&&!/ERR_FAILED|Failed to load/.test(m.text())&&bad.push('LOG '+m.text().slice(0,140)));
let n=0;const snap=async s=>{at=s;const o=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(o>0)bad.push('sideways '+s+' '+o);};
const out=async()=>{
 if(kind!=='quote'){await p.goto(B+'#/flowers/red-roses-black-wrap',{waitUntil:'domcontentloaded'});await p.click('.pd-buy .btn-primary');await p.waitForTimeout(1500);}
 if(kind!=='buy'){await p.goto(B+'#/custom',{waitUntil:'domcontentloaded'});await p.waitForSelector('.ds-look');await p.click('.ds-go .btn-primary');await p.waitForTimeout(200);if(!await p.locator('.field-err').count())bad.push('no message when the budget is missing');await p.locator('.ds-budget .pick').nth(2).click();await p.locator('.ds-chips .chip2').nth(1).click();await snap('design');await p.click('.ds-go .btn-primary');await p.waitForTimeout(1500);}
 at='open bag';if(!await p.locator('.bag-lines').count()){await p.click('.bag-btn');}await p.waitForSelector('.sheet-panel .bag-lines');await p.waitForTimeout(400);await snap('bag');
 if(kind!=='quote'){await p.locator('.sheet-panel .stepper button').last().click();await p.waitForTimeout(150);const q=await p.locator('.sheet-panel .stepper span').first().textContent();if(q.trim()!=='2')bad.push('qty '+q);}
 await p.locator('.sheet-panel .bag-foot .btn-primary').click();await p.waitForSelector('.book-sheet');await p.waitForTimeout(500);
 const next=async()=>{await p.locator('.book-nav .btn-primary').click();await p.waitForTimeout(450);};
 for(let i=0;i<9;i++){
  const step=(await p.evaluate(()=>new URLSearchParams(location.hash.split('?')[1]||'').get('step')||(location.hash.includes('/done/')?'done':'what')));at=step;if(step==='done')break;
  if(step==='when'){await p.locator('.cal-day.ok').nth(2).click();await p.waitForTimeout(300);}
  if(step==='how'){await p.locator('.radio-card').nth(fulfil==='pickup'?0:1).click();await p.waitForTimeout(300);await p.locator('.window:not(.is-off)').nth(1).click();
   if(fulfil==='delivery'){await next();if(!/how/.test(p.url()))bad.push('went on without an address');await p.locator('.book-sheet textarea').first().fill('99/9 ถนนตัวอย่าง');await p.locator('.book-sheet .choose').first().click();await p.locator('.choose-o').first().click();await p.waitForTimeout(200);const ds=p.locator('.book-sheet .field-row > *').nth(1);if(await ds.locator('.choose').count()){await ds.locator('.choose').click();await p.locator('.choose-o').first().click();}else await ds.locator('input').fill('เมือง');}}
  if(step==='who'){await next();if(!/who/.test(p.url()))bad.push('went on without a name');await p.locator('.book-sheet input[autocomplete=name]').fill('ทดสอบ ผู้สั่ง');await p.locator('.book-sheet input[autocomplete=tel]').fill('0800000001');}
  if(step==='card'){await p.locator('.book-sheet textarea').first().fill(lang==='th'?'สุขสันต์วันเกิดนะ':'Happy birthday');}
  if(step==='review'){await p.locator('.book-sheet .check').first().click();}
  await p.waitForTimeout(150);await snap(step);await next();}
 await p.waitForSelector('.done');await p.waitForTimeout(600);await snap('done');
 const ref=(await p.locator('.done-ref b').textContent()).trim(),href=await p.locator('.done a[href*="line.me"]').first().getAttribute('href'),msg=decodeURIComponent(href.split('?').slice(1).join('?'));
 console.log(pre,'REF',ref,'\n--- LINE message ---\n'+msg+'\n---');if(!msg.includes(ref))bad.push('message has no reference');if(kind!=='quote'&&!/× 2 — (฿)?1,980/.test(msg))bad.push('message lost the quantity');if(kind==='mixed'&&!/1,980/.test(msg.split('\n').find(l=>/^(ยอด|Total)/.test(l))||''))bad.push('total lost the priced part');
 await p.goto(B+'#/track?ref='+ref);await p.waitForSelector('.tk-card h2');await p.waitForTimeout(500);await snap('track');
};
try{await out();}catch(e){bad.push('STOP at '+at+': '+e.message.split('\n')[0]);}
console.log(pre,bad.length?'PROBLEMS '+[...new Set(bad)].join(' | '):'OK');await end(bad.length?1:0);
