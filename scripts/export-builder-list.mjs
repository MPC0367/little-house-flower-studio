/* The builder's designs and the product keys, as one file for SPINE (contract section 8).
     node scripts/export-builder-list.mjs <out.json>
   Reads data/catalog.js and data/looks.js as the website does, so the list cannot drift from the shop.
   Nothing is filled in that the shop has not said: no quantities, and no price for a design. */
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','hosted-backend','public'),out=process.argv[2];
if(!out)throw new Error('Say where to write the list.');
const window={LHF:{data:{},i18n:{shopNow:()=>({iso:'2026-12-25'})}}};   // the day does not matter: no price is exported
window.window=window;const box=vm.createContext(Object.assign(window,{console}));
for(const f of ['data/images.js','data/settings.js','data/catalog.js','data/looks.js'])vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),box,{filename:f});
const {catalog,looks}=window.LHF,images=window.__LHF_IMAGES,slug=id=>catalog.products.find(p=>p.id===id)?.slug||null;
const list={
 madeFrom:'little-house-flower/backend, branch revamp-2026-12-24, data/looks.js and data/catalog.js',
 notes:['Every builder design is a quote request: none has an approved price.','parts is null because the shop has not given stem counts or materials. Do not guess them.','realPhoto false means an illustration, labelled so on the website.','A picture that changes gets a higher version; the key stays.'],
 products:catalog.products.map(p=>({key:p.slug,websiteId:p.id,th:p.name.th,en:p.name.en})),
 recipes:looks.looks.map(l=>{const s=looks.shape(l.shape),m=images[l.image];if(!m||!fs.existsSync(path.join(root,m.src)))throw new Error('No picture for '+l.id);
  return {key:l.id,shape:l.shape,name:{th:s.th+' · '+l.th,en:s.en+' · '+l.en},parts:null,image:l.image+'@1',imageFile:m.src,realPhoto:l.real,showsProduct:l.product?slug(l.product):null,price:{kind:'request'}};}),
};
for(const k of ['products','recipes']){const keys=list[k].map(x=>x.key);if(new Set(keys).size!==keys.length)throw new Error('A key is used twice in '+k);}
if(list.recipes.some(r=>r.showsProduct===null&&looks.byId(r.key).product))throw new Error('A design names a product that does not exist');
fs.writeFileSync(out,JSON.stringify(list,null,1)+'\n');console.log(list.products.length+' products, '+list.recipes.length+' designs written to '+out);
