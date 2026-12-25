/* Keep the shop's fonts on the shop's own address: no wait for a second server, and no visitor details sent to one.
   Thai and Latin only. All four families are under the SIL Open Font License.
     node scripts/fetch-fonts.mjs   → hosted-backend/public/media/fonts/*.woff2 and hosted-backend/public/fonts.css */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','hosted-backend','public'),dir=path.join(root,'media','fonts');
const query='https://fonts.googleapis.com/css2?family=Noto+Serif+Display:ital,wght@0,300..500;1,300..500&family=Noto+Serif+Thai:wght@300..500&family=Anuphan:wght@300..700&family=Charm:wght@400;700&display=swap';
const css=await(await fetch(query,{headers:{'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'}})).text();
await fs.mkdir(dir,{recursive:true});
const blocks=[...css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*\{[^}]*\})/g)].filter(([,subset])=>subset==='thai'||subset==='latin'),done=new Map();
let out='/* Made by scripts/fetch-fonts.mjs. Noto Serif Display, Noto Serif Thai, Anuphan, Charm: SIL Open Font License 1.1. */\n';
for(const [,subset,face] of blocks){
  const url=face.match(/url\((https:[^)]+)\)/)[1],family=face.match(/font-family:\s*'([^']+)'/)[1],style=face.match(/font-style:\s*(\w+)/)[1],weight=face.match(/font-weight:\s*([\d ]+)/)[1].trim();
  if(!done.has(url)){const name=[family.replace(/ /g,''),style==='italic'?'Italic':'',weight.includes(' ')?'':weight,subset].filter(Boolean).join('-').toLowerCase()+'.woff2';const data=Buffer.from(await(await fetch(url)).arrayBuffer());await fs.writeFile(path.join(dir,name),data);done.set(url,name);console.log(name,data.length);}
  out+=face.replace(/\s+/g,' ').replace(url,'/media/fonts/'+done.get(url))+'\n';
}
await fs.writeFile(path.join(root,'fonts.css'),out);
