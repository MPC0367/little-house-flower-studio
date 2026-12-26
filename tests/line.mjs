/* Log in with LINE, against a stand-in for LINE's own program (nothing is asked of LINE, nothing is sent).
   Local only: start the Pages stand-in first (node scripts/serve-pages.mjs, port 5590), then
     LHF_PLAYWRIGHT_MODULE=<path to playwright/index.mjs> node tests/line.mjs <th|en> <width> [folder for pictures] */
const {chromium}=await import(process.env.LHF_PLAYWRIGHT_MODULE||'playwright');
const BASE=(process.env.LHF_TEST_URL||'http://127.0.0.1:5590/Little-House-Flower').replace(/\/$/,'')+'/',[,,lang='en',W='1440',DIR='']=process.argv,out=[];let bad=0;
const ok=(n,v,x)=>{if(!v)bad++;out.push((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':' '+JSON.stringify(x)));};
const b=await chromium.launch(),end=async()=>{console.log(out.join('\n')+(bad?'\nFAILED '+bad:'\nALL PASSED'));await Promise.race([b.close(),new Promise(r=>setTimeout(r,3000))]);process.exit(bad?1:0);};setTimeout(()=>{out.push('TIMEOUT');bad++;end();},100000);
/* the stand-in: login() leaves for "LINE" and comes straight back with a code, as LINE does */
const SDK=(mode)=>`window.liff={init:()=>${mode==='down'?"Promise.reject(new Error('down'))":'Promise.resolve()'},isInClient:()=>false,isLoggedIn:()=>/[?&]code=/.test(location.search)&&!window.__out,login:(o)=>{sessionStorage.setItem('asked',JSON.stringify(o));location.href=o.redirectUri+'${mode==='no'?'?error=ACCESS_DENIED&state=s&liffClientId=1':'?code=c1&state=s&liffClientId=1&liffRedirectUri=x'}';},getDecodedIDToken:()=>(${mode==='token'?"{name:'Mark\\n\\u202eO2',picture:'https://profile.line-scdn.net/abc'}":'null'}),getProfile:()=>Promise.resolve({displayName:'Mark',pictureUrl:'https://evil.example/x.png'}),logout:()=>{window.__out=1;}};`;
async function shop(mode,on=true){
 const c=await b.newContext({viewport:{width:+W,height:+W<800?844:900},hasTouch:+W<800,isMobile:+W<800});
 await c.addInitScript(l=>{try{localStorage.setItem('lhf.lang',JSON.stringify(l));sessionStorage.setItem('lhf.opening.v1','1');}catch(e){}},lang);
 await c.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());
  if(q.method()!=='GET'){ok('nothing is sent',false,u.href);return r.abort();}
  if(u.host==='static.line-scdn.net')return mode==='blocked'?r.abort():r.fulfill({contentType:'text/javascript',body:SDK(mode)});
  if(u.host==='profile.line-scdn.net')return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#d9c7bd"/><circle cx="48" cy="38" r="17" fill="#8d6f62"/><path d="M14 96c3-24 17-34 34-34s31 10 34 34" fill="#8d6f62"/></svg>'});
  if(u.origin!==new URL(BASE).origin){ok('no other address is asked',false,u.host);return r.abort();}
  if(on&&/storefront\.js/.test(u.pathname)){const x=await r.fetch();return r.fulfill({response:x,body:(await x.text()).replace("liffId: '', site: 'https://mpc0367.github.io/Little-House-Flower/'","liffId: '1-test', site: '"+BASE+"'")});}
  return r.continue();});
 const p=await c.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>ok('no script error',false,e.message));return p;}
const go=async(p,h)=>{await p.goto(BASE+'#'+h,{waitUntil:'domcontentloaded',timeout:45000});await p.waitForSelector('#main > *');await p.waitForTimeout(500);};
/* an order as far as the people */
const toWho=async p=>{await go(p,'/flowers/red-roses-black-wrap');await p.evaluate(()=>{const e=LHF.finder.earliest(2),w=LHF.data.bookingDefaults.windows.pickup[1];LHF.store.setDraft({type:'product',items:[{productId:LHF.catalog.bySlug('red-roses-black-wrap').id,qty:1}],date:e,fulfil:'pickup',windowId:w.id,windowLabel:w.start+'–'+w.end});location.hash='#/order?step=who';});await p.waitForSelector('.book-sheet input[type=tel]');await p.waitForTimeout(500);};
const val=(p,s)=>p.locator(s).first().inputValue(),shot=(p,n)=>DIR?p.screenshot({path:DIR+'/line-'+n+'-'+W+'.png'}):null;

const off=async()=>{const p=await shop('',false);await toWho(p);ok('switched off: no button',!await p.locator('.line-btn').count());await go(p,'/account');ok('switched off: no account page',!await p.locator('.ac').count());await p.context().close();};
const main=async()=>{const p=await shop('token');await toWho(p);
 const btn=p.locator('.line-btn');ok('the button is there',await btn.count()===1);ok('LINE is not asked before the press',!await p.evaluate(()=>!!window.liff));const r=await btn.boundingBox();ok('big enough to press',r.height>=44,r);await shot(p,'before');
 await btn.click();await p.waitForSelector('.line-me');await p.waitForTimeout(600);
 ok('back at the same step',/^#\/order\?step=who/.test(await p.evaluate(()=>location.hash)),p.url());ok('the code has left the address',!/code=|state=/.test(p.url()),p.url());
 ok('asked for this site only',await p.evaluate(B=>JSON.parse(sessionStorage.getItem('asked')).redirectUri===B,BASE));
 ok('name filled in, cleaned',await val(p,'.book-sheet input[autocomplete=name]')==='Mark O2',await val(p,'.book-sheet input[autocomplete=name]'));ok('picture from LINE',await p.locator('.line-me img').count()===1);ok('no LINE ID question any more',!await p.locator('.book-sheet input[placeholder="@"]').count());await shot(p,'after');
 await p.locator('.book-sheet input[type=tel]').first().fill('0812345678');await p.locator('.book-nav .btn-primary').click();await p.waitForSelector('.book-sheet textarea');
 const kept=await p.evaluate(()=>localStorage.getItem('lhf.line.v1'));ok('phone kept for next time',/0812345678/.test(kept),kept);ok('no key and no user id kept',!/token|userId|sub/i.test(kept)&&!await p.evaluate(()=>Object.keys(localStorage).some(k=>/LIFF_STORE/.test(k))));
 await p.evaluate(()=>LHF.store.setDraft({card:{message:'x'}}));await go(p,'/order?step=review');ok('the check names LINE',/LINE Mark O2/.test(await p.locator('.book-summary').innerText()));
 await p.evaluate(()=>LHF.store.clearDraft());await toWho(p);ok('next order starts filled in',await val(p,'.book-sheet input[autocomplete=name]')==='Mark O2'&&await val(p,'.book-sheet input[type=tel]')==='0812345678');
 await go(p,'/account');ok('account page',await p.locator('.ac .line-me').count()===1);ok('no sideways scroll',await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await p.locator('.ac-form input[type=tel]').fill('123');await p.locator('.ac-form .btn').click();ok('a wrong number is refused',await p.locator('#ac-err').isVisible());await p.locator('.ac-form input[type=tel]').fill('0898765432');await p.locator('.ac-form .btn').click();ok('a right one is kept',/0898765432/.test(await p.evaluate(()=>localStorage.getItem('lhf.line.v1'))));await p.waitForTimeout(300);await shot(p,'account');
 if(+W<1024){await p.locator('.menu-btn').click();await p.waitForSelector('.menu-sheet');ok('the menu leads there',await p.locator('.menu-main a[href="#/account"]').count()===1);await p.keyboard.press('Escape');}else ok('the header leads there, with the picture',await p.locator('#header .acct img').isVisible());
 await p.locator('.line-me .tlink').click();ok('log out forgets',await p.evaluate(()=>localStorage.getItem('lhf.line.v1')===null&&!(LHF.store.draft().customer||{}).phone)&&await p.locator('.ac .line-btn').count()===1);await shot(p,'account-out');
 await go(p,'/privacy');ok('the privacy notice says so',/LINE/.test(await p.locator('.policy').innerText())&&/90/.test(await p.locator('.policy').innerText()));
 await p.evaluate(()=>localStorage.setItem('lhf.line.v1',JSON.stringify({name:'Old',at:Date.now()-91*864e5})));ok('forgotten after 90 days',await p.evaluate(()=>LHF.line.me()===null&&!localStorage.getItem('lhf.line.v1')));await p.context().close();};
const typed=async()=>{const p=await shop('profile');await toWho(p);await p.locator('.book-sheet input[autocomplete=name]').first().fill('Somchai');await p.locator('.line-btn').click();await p.waitForSelector('.line-me');ok('a typed name stays',await val(p,'.book-sheet input[autocomplete=name]')==='Somchai');ok('a picture from elsewhere is not shown',!await p.locator('.line-me img').count()&&await p.locator('.line-blank').count()===1);await p.context().close();};
const no=async()=>{const p=await shop('no');await toWho(p);await p.locator('.line-btn').click();await p.waitForSelector('.toast');ok('said no: told, and can go on',await p.locator('.line-btn').count()===1&&/step=who/.test(p.url())&&!/error=/.test(p.url()),p.url());await p.context().close();};
const blocked=async()=>{const p=await shop('blocked');await toWho(p);await p.locator('.line-btn').click();await p.waitForSelector('.line-go .field-err:not([hidden])');ok('LINE out of reach: told beside the button',await p.locator('.line-btn').isEnabled());await p.context().close();};
await Promise.all([main(),off(),typed(),no().then(blocked)].map(x=>x.catch(e=>ok('ran to the end',false,e.message.slice(0,220)))));await end();
