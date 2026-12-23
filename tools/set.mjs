#!/usr/bin/env node
// Changes fields of one saved document and prepares it for db_write_files, so that no list is lost on the way.
//   node tools/set.mjs world.txt 'rivals[irma].challengeDone=true' 'crew[marta].joined=true' 'plan.items[pull].done+=50'
//   node tools/set.mjs inv.txt --treasure prychal --world world.txt
// a.b.c     a field             list[id]   the item of a list with that id (or its number)
// = value   JSON, or plain text; now = the present moment          += number   adds          a.b!   removes the field
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {opts,readDocs,die,num,outDir,pageText,cutter} from './lib.mjs';
const O=opts(process.argv.slice(2)),tr=O.val('--treasure'),wf=O.val('--world'),coll=O.val('--in')||'poster',[file,...ch]=O.rest;
if(!file||(!ch.length&&!tr))die("node tools/set.mjs <збережений документ> 'поле=значення' …");
const L=readDocs(file);if(L.length!==1)die('у файлі має бути рівно один документ, а їх '+L.length);
const {id,data,version}=L[0];if(!version)die('у файлі немає version: збережи документ через db_get з as_file');
const d=JSON.parse(JSON.stringify(data)),log=[];
const BAD=new Set(['__proto__','constructor','prototype']);
function walk(p,make){const S=[...p.matchAll(/([^.[\]]+)|\[([^\]]+)\]/g)].map(m=>m[1]!==undefined?{k:m[1]}:{i:m[2]});let o=d;S.forEach((s,n)=>{const last=n===S.length-1,key=s.k??s.i;if(BAD.has(key))die('так не можна: '+p);
    let k=key;if(s.i!==undefined){if(!Array.isArray(o))die(`${p}: перед [${s.i}] не список`);k=o.findIndex(x=>x&&x.id===s.i);if(k<0&&/^\d+$/.test(s.i)&&+s.i<o.length)k=+s.i;if(k<0)die(`${p}: у списку немає «${s.i}». Є: ${o.map(x=>x&&x.id).filter(Boolean).join(', ')||o.length+' без id'}`)}
    if(last){walk.o=o;walk.k=k;return}if(o[k]===undefined||o[k]===null){if(!make)die(`${p}: немає «${key}»`);o[k]={}}else if(typeof o[k]!=='object')die(`${p}: «${key}» не має полів`);o=o[k]});return walk}
const val=s=>{if(s==='now')return new Date().toISOString();try{return JSON.parse(s)}catch{return s}},short=v=>{const s=v===undefined?'немає':JSON.stringify(v);return s.length>90?s.slice(0,87)+'…':s};
for(const c of ch){let m;if(m=/^([^=!]+)!$/.exec(c)){const w=walk(m[1]);log.push(`${m[1]}: ${short(w.o[w.k])} → прибрано`);if(Array.isArray(w.o))w.o.splice(w.k,1);else delete w.o[w.k]}
  else if(m=/^([^=]+?)\+=(.*)$/s.exec(c)){const w=walk(m[1],true),a=+(w.o[w.k]??0),b=+m[2];if(!isFinite(a)||!isFinite(b))die(c+': додавати можна лише числа');w.o[w.k]=a+b;log.push(`${m[1]}: ${num(a)} → ${num(a+b)}`)}
  else if(m=/^([^=]+)=(.*)$/s.exec(c)){const w=walk(m[1].trim(),true),v=val(m[2].trim());log.push(`${m[1].trim()}: ${short(w.o[w.k])} → ${short(v)}`);w.o[w.k]=v}
  else die('не розумію «'+c+'»')}
if(tr){if(!('items'in d)&&!('gold'in d))die('--treasure працює з poster/inv');if(!wf)die('додай --world <збережений poster/world>');const W=readDocs(wf)[0].data,i=W.islands.findIndex(s=>s.id===tr);if(i<0)die('немає острова «'+tr+'». Є: '+W.islands.map(s=>s.id).join(', '));if(d.treas&&d.treas[tr])die('цей скарб уже знайдено');
  const P=cutter(pageText()),ctx={world:W,TREAS:{},i};vm.createContext(ctx);const t=vm.runInContext(`${P.value('const ARTS=[','[')};${['hashS','rng','pickArt','treasureOf'].map(P.fn).join('\n')};const t=treasureOf(i);({...t,n:ARTS.find(a=>a.id===t.art).n})`,ctx);
  d.treas={...d.treas,[tr]:1};d.items={...d.items,[t.art]:((d.items||{})[t.art]||0)+1};d.pearls=(d.pearls||0)+t.pearls;log.push(`скарб острова «${W.islands[i].name}»: артефакт «${t.n}» і ${t.pearls} перлин`)}
const out=path.join(outDir(),coll+'-'+id+'.json');fs.writeFileSync(out,JSON.stringify(d));
console.log(log.map(x=>' · '+x).join('\n'));console.log('\nТепер виклич db_write_files з files:');console.log(JSON.stringify([{op:'set',path:coll+'/'+id,file_path:out,ifVersion:version}]));
