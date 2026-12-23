#!/usr/bin/env node
// The list of game files for publish_files.
//   node tools/files.mjs                        every file: a new copy of the game
//   node tools/files.mjs --since 2026.12.2300   only what changed after that version: the number is LOCAL in the index.html of the copy
import fs from 'node:fs';import path from 'node:path';import {opts,GAME,VERS,packNum,gameFiles} from './lib.mjs';import {writeBoard} from './players.mjs';
const O=opts(process.argv.slice(2)),since=O.val('--since'),V=VERS().log,last=V[V.length-1];
// the common board is always as fresh as the folder players/
writeBoard();const all=gameFiles(),BD=all.filter(f=>f==='board.js'||f.startsWith('faces/'));
let L=all,gone=[];
if(since!==null){const n=/^\d+\.\d+\.\d{3,}$/.test(since)?since:since?packNum(since):'',i=V.findIndex(v=>packNum(v.v)===n);if(i<0)console.log(`Версії ${since||'(без назви)'} я не знаю, тому ось усі файли.`);
  else{const next=V.slice(i+1);if(!next.length)L=BD;else if(!next.some(v=>v.files==='all')){const S=new Set([...next.flatMap(v=>v.files),...BD]);L=all.filter(f=>S.has(f));gone=[...new Set(next.flatMap(v=>v.gone||[]))].filter(f=>!all.includes(f))}
    console.log(next.length?'Що нового:':`Гра вже найновіша: ${last.v}. Оновити можна лише дошку капітанів.`);for(const v of next)console.log(` · ${v.v}: ${v.note}`)}}
const size=L.reduce((a,f)=>a+fs.statSync(path.join(GAME,f)).size,0);
console.log(`Версія ${last.v}. Файлів: ${L.length}, разом ${(size/1048576).toFixed(1)} МіБ. Аргумент files для publish_files:`);
console.log('['+L.map(f=>JSON.stringify({as:f,path:path.join(GAME,f)})).join(',\n')+']');if(gone.length)console.log('Аргумент remove: '+JSON.stringify(gone));
