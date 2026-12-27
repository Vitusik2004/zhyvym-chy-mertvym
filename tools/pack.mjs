#!/usr/bin/env node
// Makes the package from which every copy of the game takes its newest code: all scripts, pictures drawn after older copies were made, and the common board with its photos.
//   node tools/pack.mjs [--out .pack] [--after 2026.12.2300]     --after: the newest version that npm already has
import fs from 'node:fs';import path from 'node:path';import {opts,ROOT,GAME,CONF,VERS,packNum,gameFiles,die} from './lib.mjs';import {board,faces} from './players.mjs';
const O=opts(process.argv.slice(2)),out=path.resolve(ROOT,O.val('--out')||'.pack'),after=O.val('--after')||'',C=CONF(),V=VERS();if(!C.pkg)die('у tools/config.json немає назви пакета (pkg)');
const last=V.log[V.log.length-1],cmp=(a,b)=>{const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]-y[i];return 0};
let v=packNum(last.v);if(/^\d+\.\d+\.\d+$/.test(after)&&cmp(after,v)>=0){const p=after.split('.').map(Number);p[2]++;v=p.join('.')}
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(path.join(out,'game'),{recursive:true});const w=(f,t)=>{fs.mkdirSync(path.dirname(path.join(out,f)),{recursive:true});fs.writeFileSync(path.join(out,f),t)};
for(const f of gameFiles())if(/^(wp\/)?[\w-]+\.js$/.test(f)&&f!=='board.js')w('game/'+f,fs.readFileSync(path.join(GAME,f)));
// pictures go as text, because a page may take scripts from here but not pictures; each one only with the last version that changed it
const pics=[],done=new Set();for(const L of[...V.log].reverse()){if(L.files==='all')break;const F=L.files.filter(f=>/\.(webp|png|jpg)$/.test(f)&&!done.has(f)&&fs.existsSync(path.join(GAME,f)));if(!F.length)continue;for(const f of F)done.add(f);const n=packNum(L.v);pics.push(n);w('pics/'+n+'.js',F.map(f=>`GAME.put(${JSON.stringify(f)},${JSON.stringify(fs.readFileSync(path.join(GAME,f)).toString('base64'))});`).join('\n')+'\n')}
w('now.js',`window.NOW=${JSON.stringify({v,game:last.v,note:last.note,pics:pics.reverse()})};\n`);w('board.js',board());for(const[f,t]of faces())w(f,t);
const repo=C.repo||(process.env.GITHUB_REPOSITORY?'https://github.com/'+process.env.GITHUB_REPOSITORY:'');
w('package.json',JSON.stringify({name:C.pkg,version:v,description:'Код гри-щоденника «Живим чи мертвим». Копії гри беруть звідси найновішу версію.',license:'UNLICENSED',...(repo?{homepage:repo+'#readme',repository:{type:'git',url:'git+'+repo+'.git'}}:{})},null,1)+'\n');
w('README.md','# Живим чи мертвим\n\nКод гри-щоденника. Копії гри самі беруть звідси найновішу версію та спільну дошку капітанів.\nСтавити цей пакет окремо не треба.'+(repo?' Про гру: '+repo:'')+'\n');
let size=0,n=0;(function dir(p){for(const e of fs.readdirSync(p,{withFileTypes:true})){const q=path.join(p,e.name);if(e.isDirectory())dir(q);else{size+=fs.statSync(q).size;n++}}})(out);
console.log(`Пакет ${C.pkg}@${v}: файлів ${n}, ${(size/1048576).toFixed(1)} МіБ, нових картинок ${done.size}. Тека ${out}`);if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,'version='+v+'\n');
