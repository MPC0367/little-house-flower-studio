/* Turns the shop's supplied logo artwork (the last and first frames of the 1080p film) into layers for the opening:
   letters, blossoms, butterfly and name as vector paths, plus a growth map (how far each point is from the foot of
   the stem, following the drawn lines). Every layer is cut from the same finished artwork, so at the end the layers
   are the logo itself and nothing overlaps.
     node trace-logo.mjs <folder with first.png and final.png> <folder with node_modules: sharp, potrace> <out folder> */
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const [,,art,mods,out]=process.argv;
const require=createRequire(path.resolve(mods,'package.json'));
const sharp=require('sharp'),potrace=require('potrace');
const BOX={left:610,top:276,width:700,height:500},K=6;           // logo box in the 1920x1080 frame; trace scale
const W=BOX.width*K,H=BOX.height*K;
const load=async f=>(await sharp(path.join(art,f)).extract(BOX).greyscale().resize(W,H,{kernel:'lanczos3'}).blur(1.6).raw().toBuffer({resolveWithObject:true})).data;
const [first,final]=await Promise.all([load('first.png'),load('final.png')]);
const T=148,ink=new Uint8Array(W*H);for(let i=0;i<W*H;i++)ink[i]=final[i]<T?1:0;
const X=x=>Math.round((x-BOX.left)*K),Y=y=>Math.round((y-BOX.top)*K);
// solid letter areas: what survives an opening wider than any drawn line
async function opened(src,r){                                   // distance by two box passes, square element
  const er=(a,r,v)=>{const b=new Uint8Array(a.length);const line=(get,set,n)=>{let run=0;const d=new Int32Array(n);for(let i=0;i<n;i++){run=get(i)===v?run+1:0;d[i]=run;}run=0;for(let i=n-1;i>=0;i--){run=get(i)===v?run+1:0;set(i,Math.min(d[i],run)>r?v:1-v);}};
    for(let y=0;y<H;y++)line(i=>a[y*W+i],(i,q)=>{b[y*W+i]=q;},W);const c=new Uint8Array(a.length);for(let x=0;x<W;x++)line(i=>b[i*W+x],(i,q)=>{c[i*W+x]=q;},H);return c;};
  return er(er(src,r,1),r+3,0);
}
const zone=new Uint8Array(W*H);for(let y=Y(385);y<Y(692);y++)for(let x=X(785);x<X(1122);x++)zone[y*W+x]=ink[y*W+x];
const solid=await opened(zone,15),firstInk=new Uint8Array(W*H);for(let i=0;i<W*H;i++)firstInk[i]=first[i]<T?1:0;
const L=new Uint8Array(W*H),F=new Uint8Array(W*H),B=new Uint8Array(W*H),N=new Uint8Array(W*H);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!ink[i])continue;const fy=y/K+BOX.top,fx=x/K+BOX.left;
  if(fy>705){if(fy<772)N[i]=1;continue;}
  const serif=firstInk[i]&&((fx>915&&(fy<402||fy>590))||(fy<458&&fx>790&&fx<875&&fy>450));   // thin serifs, lost by the opening
  if((solid[i]&&firstInk[i])||serif||(firstInk[i]&&fx>925&&fx<1125&&fy>390))L[i]=1;
  else if(fx>985&&fy<492)B[i]=1;else if(fx<960)F[i]=1;}
// slivers left along a letter's edge belong to the letter, not to the flowers
{const seen=new Uint8Array(W*H);for(let s=0;s<W*H;s++){if(!F[s]||seen[s])continue;const q=[s],all=[s];seen[s]=1;let touch=0;while(q.length){const i=q.pop();for(const j of [i-1,i+1,i-W,i+W,i-W-1,i-W+1,i+W-1,i+W+1]){if(L[j])touch++;if(F[j]&&!seen[j]){seen[j]=1;q.push(j);all.push(j);}}}if(all.length<1500&&touch>all.length*.25)for(const i of all){F[i]=0;L[i]=1;}else if(all.length<60)for(const i of all)F[i]=0;}}
const trace=(m,opt)=>new Promise((res,rej)=>{const px=Buffer.alloc(W*H);for(let i=0;i<W*H;i++)px[i]=m[i]?0:255;sharp(px,{raw:{width:W,height:H,channels:1}}).png().toBuffer().then(png=>{const p=new potrace.Potrace(Object.assign({threshold:128,turdSize:120,optTolerance:.9,alphaMax:1.1},opt));p.loadImage(png,e=>{if(e)return rej(e);const d=/ d="([^"]+)"/.exec(p.getSVG())[1];res(d.replace(/-?\d+\.?\d*/g,n=>String(+(n/K).toFixed(2))));});}).catch(rej);});
const [letters,blossom,butterfly,name]=await Promise.all([trace(L),trace(F),trace(B),trace(N,{turdSize:20})]);
/* growth: cheapest way out from the foot of the stem. Lines are quick to follow, paper is slow, letters slower still */
const g={left:726,top:404,width:226,height:290},S=3,gw=g.width*S,gh=g.height*S,cost=new Float32Array(gw*gh),dist=new Float64Array(gw*gh).fill(1e9);
const at=(m,x,y)=>m[Y(g.top+y/S)*W+X(g.left+x/S)];
const near=new Uint8Array(gw*gh);for(let y=0;y<gh;y++)for(let x=0;x<gw;x++)near[y*gw+x]=at(F,x,y)?1:0;
for(let i=0;i<gw*gh;i++){const x=i%gw,y=(i/gw)|0;cost[i]=near[i]?1:2.6;}
const heap=[];const push=(d,i)=>{let k=heap.push([d,i])-1;while(k){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;[heap[p],heap[k]]=[heap[k],heap[p]];k=p;}};
const pop=()=>{const t=heap[0],e=heap.pop();if(heap.length){heap[0]=e;let k=0;for(;;){let c=2*k+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[k][0]<=heap[c][0])break;[heap[c],heap[k]]=[heap[k],heap[c]];k=c;}}return t;};
const root=Math.round((687-g.top)*S)*gw+Math.round((890-g.left)*S);dist[root]=0;push(0,root);
while(heap.length){const [d,i]=pop();if(d>dist[i])continue;const x=i%gw,y=(i/gw)|0;for(const [dx,dy,l] of [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]]){const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=gw||ny>=gh)continue;const j=ny*gw+nx,nd=d+l*(cost[i]+cost[j])/2;if(nd<dist[j]){dist[j]=nd;push(nd,j);}}}
/* petals and leaves: areas closed in by drawn lines (or by a line and a letter) */
const out2=new Uint8Array(gw*gh),wall=new Uint8Array(gw*gh);for(let i=0;i<gw*gh;i++){const x=i%gw,y=(i/gw)|0;wall[i]=near[i]||at(L,x,y)?1:0;}
const wide=new Uint8Array(wall);for(let y=1;y<gh-1;y++)for(let x=1;x<gw-1;x++)if(!wall[y*gw+x]&&(wall[y*gw+x-1]||wall[y*gw+x+1]||wall[(y-1)*gw+x]||wall[(y+1)*gw+x]))wide[y*gw+x]=1;
const label=new Int32Array(gw*gh),cells=[];let id=0;
for(let s=0;s<gw*gh;s++){if(wide[s]||label[s])continue;id++;const q=[s];label[s]=id;let n=0,sx=0,sy=0,edge=false;while(q.length){const i=q.pop();n++;const x=i%gw,y=(i/gw)|0;sx+=x;sy+=y;if(!x||!y||x===gw-1||y===gh-1)edge=true;for(const j of [x?i-1:-1,x<gw-1?i+1:-1,i-gw,i+gw])if(j>=0&&j<gw*gh&&!wide[j]&&!label[j]){label[j]=id;q.push(j);}}cells[id]={n,x:sx/n/S+g.left,y:sy/n/S+g.top,edge};}
// leaves by where they sit in the drawing; every other closed area is a petal. The two open sky areas between stems stay paper.
const leaves=[[802,518,26],[783,592,30],[918,606,30],[868,648,30],[884,597,14],[921,553,16],[830,629,14],[850,683,34],[876,548,8]];
const kind=cells.map(c=>!c?0:c.edge?0:leaves.some(([x,y,r])=>Math.hypot(c.x-x,c.y-y)<r)?2:1);
let max=0;for(let i=0;i<gw*gh;i++)if(near[i])max=Math.max(max,dist[i]);

fs.mkdirSync(out,{recursive:true});
const webp=(buf,w,h,f)=>sharp(buf,{raw:{width:w,height:h,channels:3}}).webp({lossless:true,effort:6}).toFile(path.join(out,f)).then(i=>i.size);
const shrink=async(m,w,h,W2,H2,scale=255)=>{const b=Buffer.alloc(w*h);for(let i=0;i<w*h;i++)b[i]=m[i]?scale:0;return sharp(b,{raw:{width:w,height:h,channels:1}}).resize(W2,H2,{kernel:'mitchell'}).extractChannel(0).raw().toBuffer();};
const pack=(r,g,b)=>{const o=Buffer.alloc(r.length*3);for(let i=0;i<r.length;i++){o[i*3]=r[i];o[i*3+1]=g[i];o[i*3+2]=b[i];}return o;};
/* 1. the finished logo: letters / flowers / name */
const AW=BOX.width*4,AH=BOX.height*4;   // 2800 x 2000: twice what the sharpest screens show (30 December 2026)
const [aL,aF,aN]=await Promise.all([shrink(L,W,H,AW,AH),shrink(F,W,H,AW,AH),shrink(N,W,H,AW,AH)]);
const sizes={ink:await webp(pack(aL,aF,aN),AW,AH,'ink.webp')};
/* 2. growth over the whole logo box: distance / petals / leaves */
const GW=BOX.width,GH=BOX.height,gd=Buffer.alloc(GW*GH,255),gp=Buffer.alloc(GW*GH),gl=Buffer.alloc(GW*GH);
for(let y=0;y<g.height;y++)for(let x=0;x<g.width;x++){const o=(y+g.top-BOX.top)*GW+x+g.left-BOX.left;let d=0,p=0,l=0;
  for(let v=0;v<S;v++)for(let u=0;u<S;u++){const i=(y*S+v)*gw+x*S+u;d+=dist[i];let k=kind[label[i]]||0;if(!label[i])for(const j of [i-2,i+2,i-2*gw,i+2*gw,i-4,i+4,i-4*gw,i+4*gw]){const q=kind[label[j]]||0;if(q){k=q;break;}}p+=k===1;l+=k===2;}
  gd[o]=Math.min(255,Math.round(d/(S*S)/max*240));gp[o]=Math.round(p/(S*S)*255);gl[o]=Math.round(l/(S*S)*255);}
sizes.growth=await webp(pack(gd,gp,gl),GW,GH,'growth.webp');
/* 3. the butterfly, taken apart. Its foot is hidden behind the H in the logo, so the few hidden strokes are drawn in;
      they are kept strictly inside the letter, so in the finished logo they cannot show. (b(): 6x crop units -> box) */
const b=(x,y)=>[(x/6+390.5)*K,(y/6-5.6)*K],pt=(x,y)=>b(x,y).map(n=>n.toFixed(1)).join(' ');
const draw=async(body)=>{const r=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#000"/>${body}</svg>`)).greyscale().raw().toBuffer();const m=new Uint8Array(W*H);for(let i=0;i<W*H;i++)m[i]=r[i]>127?1:0;return m;};
const stroke=(d,w)=>`<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const [hFore,hBody,hAnt,below]=await Promise.all([
  draw(stroke(`M${pt(577,740)} Q${pt(582,780)} ${pt(596,808)} M${pt(600,738)} Q${pt(600,775)} ${pt(604,800)} M${pt(652,740)} Q${pt(630,775)} ${pt(610,800)} M${pt(674,740)} Q${pt(645,775)} ${pt(614,804)}`,8)),
  draw(`<path d="M${pt(436,772)} C${pt(432,752)} ${pt(455,750)} ${pt(474,762)} C${pt(510,776)} ${pt(560,780)} ${pt(604,800)} L${pt(604,826)} L${pt(586,830)} C${pt(550,824)} ${pt(500,812)} ${pt(462,800)} C${pt(446,796)} ${pt(438,786)} ${pt(436,772)}Z" fill="#fff"/>`+stroke(`M${pt(576,934)} C${pt(560,895)} ${pt(568,850)} ${pt(596,820)}`,9)),
  draw(stroke(`M${pt(380,742)} Q${pt(412,762)} ${pt(446,772)} M${pt(346,812)} Q${pt(400,818)} ${pt(448,786)}`,7)),
  draw(`<path d="M${pt(1400,560)} L${pt(1060,600)} L${pt(945,652)} L${pt(893,687)} L${pt(672,842)} L${pt(604,818)} L${pt(560,830)} L${pt(560,1300)} L${pt(1400,1300)}Z" fill="#fff"/>`)]);
const inH=(m)=>{for(let i=0;i<W*H;i++)if(m[i]&&!(L[i]))m[i]=0;return m;};[hFore,hBody].forEach(inH);
const flood=(m,x,y)=>{const o=new Uint8Array(W*H);let s=-1;for(let r=0;r<60&&s<0;r++)for(let a=0;a<24;a++){const i=(Math.round(y+Math.sin(a/4)*r))*W+Math.round(x+Math.cos(a/4)*r);if(m[i]){s=i;break;}}if(s<0)throw new Error('no seed');const q=[s];o[s]=1;while(q.length){const i=q.pop();for(const j of [i-1,i+1,i-W,i+W,i-W-1,i-W+1,i+W-1,i+W+1])if(m[j]&&!o[j]){o[j]=1;q.push(j);}}return o;};
const leaf=flood(B,...b(804,1098)),part={fore:hFore,hind:new Uint8Array(W*H),body:hBody,ant:hAnt};
for(let i=0;i<W*H;i++){if(!B[i])continue;const x=(i%W)/K;if(leaf[i])part.body[i]=1;else if(x<462)part.ant[i]=1;else if(below[i])part.hind[i]=1;else part.fore[i]=1;}
// specks left over where a line met the letter
for(const [name,least] of [['fore',160],['hind',160],['body',1500],['ant',900]]){const m=part[name],seen=new Uint8Array(W*H);for(let s=0;s<W*H;s++){if(!m[s]||seen[s])continue;const q=[s],all=[s];seen[s]=1;while(q.length){const i=q.pop();for(const j of [i-1,i+1,i-W,i+W,i-W-1,i-W+1,i+W-1,i+W+1])if(m[j]&&!seen[j]){seen[j]=1;q.push(j);all.push(j);}}if(all.length<least)for(const i of all)m[i]=0;}}
part.antB=flood(part.ant,...b(143,588));part.antA=new Uint8Array(W*H);for(let i=0;i<W*H;i++)if(part.ant[i]&&!part.antB[i])part.antA[i]=1;delete part.ant;
// solid shapes: everything the outline closes in (gaps in the drawing are bridged first)
const bridge={fore:[[577,745,598,812],[598,812,655,827],[655,827,885,682]],hind:[[893,689,760,742],[760,742,604,812],[604,812,740,940],[740,940,862,1024]],body:[[596,808,612,840],[576,930,590,826]],antA:[],antB:[]};
const solidOf=async(name)=>{const w=await draw(bridge[name].map(([x,y,u,v])=>stroke(`M${pt(x,y)} L${pt(u,v)}`,10)).join(''));const m=part[name];for(let i=0;i<W*H;i++)w[i]|=m[i];const o=new Uint8Array(W*H).fill(1),q=[0];o[0]=0;while(q.length){const i=q.pop(),x=i%W;for(const j of [x?i-1:-1,x<W-1?i+1:-1,i-W,i+W])if(j>=0&&j<W*H&&o[j]&&!w[j]){o[j]=0;q.push(j);}}return o;};
const A=4,tiles={fore:[480,8,90,130],hind:[482,96,126,84],body:[458,114,72,70],antA:[426,64,48,72],antB:[408,80,66,56]},place={fore:[0,0],hind:[92,0],body:[92,86],antA:[166,86],antB:[92,158]},TW=220,TH=216;
const atlas=Buffer.alloc(TW*A*TH*A*3);
for(const name of Object.keys(tiles)){const [x,y,w,h]=tiles[name],[px,py]=place[name],fill=name.startsWith('ant')?part[name]:await solidOf(name);
  const crop=async(m)=>{const c=Buffer.alloc(w*K*h*K);for(let v=0;v<h*K;v++)for(let u=0;u<w*K;u++)c[v*w*K+u]=m[(y*K+v)*W+x*K+u]?255:0;return c;};
  const small=async(c,blur)=>{let p=sharp(c,{raw:{width:w*K,height:h*K,channels:1}});if(blur)p=p.blur(blur);return sharp(await p.extractChannel(0).raw().toBuffer(),{raw:{width:w*K,height:h*K,channels:1}}).resize(w*A,h*A,{kernel:'mitchell'}).extractChannel(0).raw().toBuffer();};
  const ci=await crop(part[name]),cf=await crop(fill),[i1,f1,e1]=await Promise.all([small(ci),small(cf),small(cf,34)]);
  for(let v=0;v<h*A;v++)for(let u=0;u<w*A;u++){const s0=v*w*A+u,d0=((py*A+v)*TW*A+px*A+u)*3;atlas[d0]=i1[s0];atlas[d0+1]=f1[s0];atlas[d0+2]=Math.round(e1[s0]/12)*12;}}
sizes.butterfly=await webp(atlas,TW*A,TH*A,'butterfly.webp');
/* 4. the still logo as a vector file, for the header, the footer and browsers without WebGL */
const one=d=>d.replace(/-?\d+\.\d+/g,n=>String(+(+n).toFixed(1)));
const paths=[letters,blossom,butterfly,name].map(one);
const svg=(body,vb='0 0 700 500')=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${body}</svg>`;
const p=(d,c)=>`<path fill-rule="evenodd" fill="${c}" d="${d}"/>`;
fs.writeFileSync(path.join(out,'logo.svg'),svg(paths.map(d=>p(d,'#2b150e')).join('')));
fs.writeFileSync(path.join(out,'logo-mark.svg'),svg(paths.slice(0,3).map(d=>p(d,'#2b150e')).join(''),'118 6 492 414'));
sizes.logo=fs.statSync(path.join(out,'logo.svg')).size;sizes.mark=fs.statSync(path.join(out,'logo-mark.svg')).size;
await sharp(atlas,{raw:{width:TW*A,height:TH*A,channels:3}}).png().toFile(path.join(out,'check-butterfly.png'));
await sharp(path.join(out,'logo.svg'),{density:200}).flatten({background:'#f5f4f1'}).resize(1400).png().toFile(path.join(out,'check.png'));
console.log(sizes,{tiles,place,TW,TH,A});
process.exit(0);
