// A small colour butterfly for the page itself (bag flight, tracking marker), made from the logo's own traced wings.
import sharp from 'sharp';
const pub=decodeURIComponent(new URL('../../hosted-backend/public/img/',import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/,'');
const T={atlas:[220,216],fore:[[480,8,90,130],[0,0]],hind:[[482,96,126,84],[92,0]],body:[[458,114,72,70],[92,86]],antB:[[408,80,66,56],[92,158]]},P=[490.5,130];
const src=await sharp(pub+'../media/opening/butterfly.webp').raw().toBuffer({resolveWithObject:true});const {width:AW,height:AH,channels:C}=src.info,D=src.data,SC=AW/T.atlas[0];
const tex=(x,y)=>{const X=Math.max(0,Math.min(AW-1.001,x)),Y=Math.max(0,Math.min(AH-1.001,y)),i=X|0,j=Y|0,f=X-i,g=Y-j,r=[0,0,0];for(let c=0;c<3;c++){const v=(a,b)=>D[(b*AW+a)*C+c]/255;r[c]=(v(i,j)*(1-f)+v(i+1,j)*f)*(1-g)+(v(i,j+1)*(1-f)+v(i+1,j+1)*f)*g;}return r;};
const part=(name,x,y)=>{const [t,p]=T[name];const u=x-t[0],v=y-t[1];if(u<0||v<0||u>t[2]||v>t[3])return null;return tex((p[0]+u)*SC,(p[1]+v)*SC);};
const mix=(a,b,t)=>a.map((q,i)=>q+(b[i]-q)*t),ss=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const wing=(x,y)=>{let out=null;for(const n of ['hind','fore']){const a=part(n,x,y);if(!a)continue;const [ink,fill,edge]=a,al=Math.max(ink,fill);if(al<.01)continue;const d=Math.hypot(x-P[0],y-P[1])/122,rim=1-ss(.5,.98,edge);let w=mix([.90,.33,.38],[.985,.68,.645],ss(.02,.55,d));w=mix(w,[.995,.86,.80],ss(.5,.95,d)*(1-rim));w=mix(w,[.68,.15,.23],rim*.52);w=mix(w,[.24,.06,.07],ink);out=out?[...mix(out.slice(0,3),w,al),Math.max(out[3],al)]:[...w,al];}return out;};
const body=(x,y)=>{const a=part('body',x,y);if(!a)return null;const al=Math.max(a[0],a[1]);return al<.01?null:[...mix([.12,.055,.04],[.36,.20,.14],ss(.35,1,a[2])*.8),al];};
const ant=(x,y)=>{const a=part('antB',x,y);if(!a)return null;const al=Math.max(a[0],a[1]);return al<.01?null:[.169,.082,.055,al];};
const A=Math.PI/4*1.02,cs=Math.cos(A),sn=Math.sin(A);
async function render(fn,x0,x1,y0,y1,k,file){const W=Math.round((x1-x0)*k),H=Math.round((y1-y0)*k),o=Buffer.alloc(W*H*4),N=3;for(let j=0;j<H;j++)for(let i=0;i<W;i++){const s=[0,0,0,0];for(let a=0;a<N;a++)for(let b=0;b<N;b++){const X=x0+(i+(a+.5)/N)/k,Y=y0+(j+(b+.5)/N)/k,c=fn(X,Y);if(c){s[0]+=c[0]*c[3];s[1]+=c[1]*c[3];s[2]+=c[2]*c[3];s[3]+=c[3];}}const q=(j*W+i)*4,al=s[3]/(N*N);if(al>0){for(let c=0;c<3;c++)o[q+c]=Math.min(255,s[c]/s[3]*255);o[q+3]=al*255;}}
 await sharp(o,{raw:{width:W,height:H,channels:4}}).webp({quality:86,alphaQuality:92}).toFile(file);console.log(file.split('/').pop(),W,H);}
// upright frame (u right, v down) -> logo frame: rotate back by A
const back=(u,v)=>[P[0]+u*cs+v*sn,P[1]-u*sn+v*cs];
await render((u,v)=>wing(...back(u,v)),-6,134,-86,104,1.7,pub+'butterfly-wing.webp');
await render((u,v)=>{const e=(cy,rx,ry)=>1-((u/rx)**2+((v-cy)/ry)**2);const m=Math.max(e(30,5.6,36),e(-8,7.2,15),e(-27,5.4,6));if(m>0){const f=.88+.12*Math.sin(v*1.1);return [...mix([.13,.06,.045],[.40,.23,.16],Math.min(1,m)*.75).map(q=>q*f),1];}return v<-24?ant(...back(-Math.abs(u)-1.5,v)):null;},-40,40,-110,80,1.7,pub+'butterfly-body.webp');
const w=await sharp(pub+'butterfly-wing.webp').toBuffer(),f=await sharp(w).flop().toBuffer(),b=await sharp(pub+'butterfly-body.webp').toBuffer();
const K=1.7,cx=260,cy=220;await sharp({create:{width:520,height:440,channels:3,background:'#f7f6f4'}}).composite([{input:w,left:Math.round(cx-6*K),top:Math.round(cy-86*K)},{input:f,left:Math.round(cx-134*K),top:Math.round(cy-86*K)},{input:b,left:Math.round(cx-40*K),top:Math.round(cy-110*K)}]).png().toFile('../art/bfly.png');
