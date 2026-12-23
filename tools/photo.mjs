#!/usr/bin/env node
// Makes the picture for a card on the board out of any photo: 400×350 WebP, light and without hidden data.
//   node tools/photo.mjs <фото> [out.webp] [--crop x,y,w,h]      crop: the part to take, in shares of the picture (0…1)
// Needs the package sharp (npm i --no-save sharp) or Playwright with its Chromium. A captain does not need this tool: the game does the same by itself.
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {opts,die,outDir} from './lib.mjs';import {photoKind,photoSum} from './players.mjs';
const W=400,H=350,MAX=28*1024,Q=[84,78,72,66,58,50,42,34],O=opts(process.argv.slice(2)),cr=O.val('--crop'),[src,to]=O.rest;
if(!src)die('node tools/photo.mjs <фото> [out.webp] [--crop x,y,w,h]');if(!fs.existsSync(src))die('немає файлу '+src);
const C=cr?cr.split(',').map(Number):[0,0,1,1];if(C.length!==4||C.some(v=>!(v>=0&&v<=1))||!C[2]||!C[3]||C[0]+C[2]>1.0001||C[1]+C[3]>1.0001)die('--crop має бути x,y,w,h у частках від 0 до 1');
// the part [x,y,w,h] of a picture, made narrower or lower until it has the shape of the poster; heads are up, so more is cut below
const part=(w,h)=>{let[x,y,a,b]=[C[0]*w,C[1]*h,C[2]*w,C[3]*h];if(a/b>W/H){const n=b*W/H;x+=(a-n)/2;a=n}else{const n=a*H/W;y+=(b-n)*.25;b=n}return[x,y,a,b].map(Math.round)};
const need=createRequire(import.meta.url),get=n=>{for(const f of[n,process.env.NODE_PATH&&path.join(process.env.NODE_PATH,n),'/opt/node22/lib/node_modules/'+n].filter(Boolean))try{return need(f)}catch{}return null};
let best=null;const sharp=get('sharp'),pw=sharp?null:get('playwright')||get('playwright-core');
if(sharp){const im=sharp(src).rotate(),b=await im.toBuffer({resolveWithObject:true}),[left,top,width,height]=part(b.info.width,b.info.height);
  for(const q of Q){best=await sharp(b.data,b.info.format==='raw'?{raw:b.info}:{}).extract({left,top,width,height}).resize(W,H).flatten({background:'#e9dcc0'}).webp({quality:q}).toBuffer();if(best.length<=MAX)break}}
else if(pw){const b=await pw.chromium.launch();try{const p=await b.newPage(),ext=path.extname(src).slice(1).toLowerCase(),url=`data:image/${ext==='jpg'?'jpeg':ext};base64,`+fs.readFileSync(src).toString('base64'),size=await p.evaluate(async u=>{const i=new Image();i.src=u;await i.decode();window.I=i;return[i.naturalWidth,i.naturalHeight]},url).catch(()=>null);if(!size)die('це не схоже на картинку: '+src);
    for(const q of Q){best=Buffer.from(await p.evaluate(([r,w,h,q])=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#e9dcc0';g.fillRect(0,0,w,h);g.imageSmoothingQuality='high';g.drawImage(I,...r,0,0,w,h);return c.toDataURL('image/webp',q/100).split(',')[1]},[part(...size),W,H,q]),'base64');if(best.length<=MAX)break}}finally{await b.close()}}
else die('потрібен пакет sharp: npm i --no-save sharp');
// a WebP file may carry colour profiles and other notes: only the picture itself stays
const bare=b=>{if(b.toString('latin1',0,4)!=='RIFF')return b;for(let i=12;i+8<=b.length;){const t=b.toString('latin1',i,i+4),n=b.readUInt32LE(i+4),e=i+8+n+(n&1);if(t==='VP8 '||t==='VP8L'){const r=Buffer.concat([Buffer.from('RIFF....WEBP','latin1'),b.subarray(i,e)]);r.writeUInt32LE(r.length-8,4);return r}i=e}return b};
best=bare(best);const k=photoKind(best);if(k.err)die('готове фото не пройшло перевірку: '+k.err);
const out=path.resolve(to||path.join(outDir(),path.basename(src).replace(/\.[^.]*$/,'')+'.webp'));fs.writeFileSync(out,best);console.log(`Готово: ${out} (${Math.round(best.length/1024)} КБ, сума ${photoSum(best)})`);
