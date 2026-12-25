import sharp from 'sharp';
const pub=decodeURIComponent(new URL('../../hosted-backend/public/img/',import.meta.url).pathname).replace(/^\/(?=[A-Za-z]:)/,'');
for(const [src,out,h] of [['logo-mark.svg','logo-mark-192.webp',192],['logo.svg','logo-560.webp',560]]){
 const m=await sharp(pub+src).metadata();const b=await sharp(pub+src,{density:72*Math.max(1,Math.min(6,2*h/m.height))}).resize({height:h}).webp({quality:88,alphaQuality:90}).toBuffer();await sharp(b).toFile(pub+out);const n=await sharp(b).metadata();console.log(out,m.width,m.height,'->',n.width,n.height,b.length);
}
await sharp({create:{width:1100,height:600,channels:3,background:'#f7f6f4'}}).composite([{input:pub+'logo-560.webp',left:10,top:20},{input:pub+'logo-mark-192.webp',left:800,top:60}]).png().toFile('../art/logo-check.png');
