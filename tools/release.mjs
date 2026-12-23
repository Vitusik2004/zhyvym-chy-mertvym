#!/usr/bin/env node
// For the author: a new version of the game.
//   node tools/release.mjs                                       what has changed since the last version, is everything in order
//   node tools/release.mjs 2026.12.24 "Що нового" [--desk "…"]   writes the version and its news into the game and into versions.json
//   node tools/release.mjs same                                  the same version once more (nobody has it yet)
//   node tools/release.mjs --own <folder>                        the door of the author's own game: code from beside the page, board from the package
// Names of the package, the repository and the page for friends are in tools/config.json; this script carries them into the game.
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {createHash} from 'node:crypto';import {opts,ROOT,GAME,CONF,VERS,pageText,doorText,packNum,gameFiles,die} from './lib.mjs';
const O=opts(process.argv.slice(2)),own=O.val('--own'),desk=O.val('--desk'),[v,note]=O.rest,VF=path.join(ROOT,'tools','versions.json'),V=VERS(),C=CONF();
const put=(s,re,to,what)=>{const n=(s.match(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))||[]).length;if(n!==1)die(`${what}: очікую одне місце, а знайдено ${n}`);return s.replace(re,()=>to)};
const q=s=>"'"+String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/\s+/g,' ').trim()+"'";
// the sum of a door, counted the same way as in the game (doorSum, codeSum)
const fnv=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(36)};
const doorSum=h=>fnv(/<script id="doorJs">([\s\S]*?)<\/script>/.exec(h)[1].replace(/LOCAL='[^']*'/,"LOCAL=''").replace(/\r/g,'').trim());
const asOwn=h=>{h=put(h,/OWN=false/,'OWN=true','двері');h=put(h,/<title>[\s\S]*?<\/title>/,'<title>Живим чи мертвим</title>','двері');return put(h,/<meta name="claude:search" content="[^"]*">/,'<meta name="claude:search" content="Особистий щоденник досягнень у вигляді піратської гри: плакат розшуку з фотографією та нагородою за голову. Кожна справжня справа підвищує нагороду, а невдача її знижує. Є чарівний плід зі здібностями, морська карта островів, плавання, анімовані бої з піратами, дев\'ять стилів бою від шаблі до сковорідки, п\'ять гілок розвитку плоду, команда, завдання на день і тиждень, власний острів із замком. Мальований стиль пригодницького коміксу.">','двері')};
if(own!==null){if(!own)die('куди покласти двері? node tools/release.mjs --own <тека>');fs.mkdirSync(own,{recursive:true});fs.writeFileSync(path.join(own,'index.html'),asOwn(doorText()));console.log('Двері власної гри автора: '+path.join(own,'index.html'));process.exit(0)}
const sha=f=>createHash('sha256').update(fs.readFileSync(path.join(GAME,f))).digest('hex').slice(0,16);
const state=()=>Object.fromEntries(gameFiles().filter(f=>f!=='board.js'&&!f.startsWith('faces/')).map(f=>[f,sha(f)]));
const newest=()=>(/const NEWS=\[\['([\d.]+)'/.exec(pageText())||[])[1]||die('у page.js немає NEWS');
function syntax(){for(const f of gameFiles().filter(f=>f.endsWith('.js')))try{new vm.Script(fs.readFileSync(path.join(GAME,f),'utf8'),{filename:f})}catch(e){die(`${f}: ${e.message}`)}try{new vm.Script(/<script id="doorJs">([\s\S]*?)<\/script>/.exec(doorText())[1])}catch(e){die('двері index.html: '+e.message)}}
const last=V.log[V.log.length-1],before=V.hash||{};syntax();
if(!v){const now=state(),ch=Object.keys(now).filter(f=>before[f]!==now[f]),gone=Object.keys(before).filter(f=>!now[f]);console.log(`Остання версія ${last.v}: ${last.note}`);console.log(ch.length||gone.length?`Змінено файлів: ${ch.length}${gone.length?', прибрано '+gone.length:''}.\n${[...ch,...gone.map(f=>'− '+f)].slice(0,40).join('\n')}\nНова версія: node tools/release.mjs <рік.місяць.день> "Що нового"`:'Файли такі самі, як у цій версії.');process.exit(ch.length||gone.length?1:0)}
const again=v==='same',ver=again?last.v:v,num=packNum(ver),big=s=>s.split('.').map(Number).reduce((a,x)=>a*1e5+x,0);
if(!again){if(!note)die('додай одне речення, що нового: його прочитають усі гравці');if(big(num)<=big(packNum(last.v)))die(`версія ${ver} не новіша за ${last.v}`)}
// news and addresses into the page
let P=pageText();if(!again)P=put(P,/const NEWS=\[/,`const NEWS=[[${q(ver)},${q(note)}${desk?','+q(desk):''}],\n  `,'page.js, NEWS');
P=put(P,/const REPO='[^']*',PLAY='[^']*';/,`const REPO=${q(C.repo||'')},PLAY=${q(C.play||'')};`,'page.js, REPO');
let H=doorText();H=put(H,/LOCAL='[^']*'/,`LOCAL='${num}'`,'двері, LOCAL');H=put(H,/PKG='[^']*'/,`PKG='${C.pkg||''}'`,'двері, PKG');
V.doors=[...new Set([...(again&&V.log.length===1?[]:V.doors||[]),doorSum(H),doorSum(asOwn(H))])];P=put(P,/const DOORS=\[[^\]]*\]/,'const DOORS=['+V.doors.map(q).join(',')+']','page.js, DOORS');
fs.writeFileSync(path.join(GAME,'page.js'),P);fs.writeFileSync(path.join(GAME,'index.html'),H);syntax();if(newest()!==ver)die(`у page.js версія ${newest()}, а має бути ${ver}`);
const now=state(),ch=Object.keys(now).filter(f=>before[f]!==now[f]),gone=Object.keys(before).filter(f=>!now[f]);
if(again)last.files=last.files==='all'?'all':[...new Set([...last.files,...ch])];else V.log.push({v:ver,note,files:ch,...(gone.length?{gone}:{})});V.hash=now;
fs.writeFileSync(VF,'{\n "doors": '+JSON.stringify(V.doors)+',\n "log": [\n'+V.log.map(x=>'  '+JSON.stringify(x)).join(',\n')+'\n ],\n "hash": {\n'+Object.entries(V.hash).map(([f,s])=>`  ${JSON.stringify(f)}: "${s}"`).join(',\n')+'\n }\n}\n');
console.log(`Версія ${ver} (у пакеті ${num}). Змінено файлів: ${ch.length}${ch.length&&ch.length<30?': '+ch.join(', '):''}.`);
