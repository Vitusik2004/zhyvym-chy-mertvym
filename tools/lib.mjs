// Shared helpers: reading saved database files and taking the rules out of the page itself.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
export const ROOT=path.join(path.dirname(fileURLToPath(import.meta.url)),'..');
export const GAME=path.join(ROOT,'game'),PLAYERS=path.join(ROOT,'players'),SYNC=path.join(ROOT,'.sync');
export const num=v=>Math.round(v).toLocaleString('uk-UA').replace(/[\u00a0\u202f]/g,' ');
export const die=t=>{console.error('Помилка: '+t);process.exit(1)};

// takes --name value (or a bare --name when flag is true) out of the arguments
export function opts(argv){const A=[...argv];return{rest:A,val(k){const i=A.indexOf(k);return i<0?null:A.splice(i,2)[1]??''},flag(k){const i=A.indexOf(k);if(i<0)return false;A.splice(i,1);return true}}}

// db_get / db_list with as_file save one JSON object per line: {id, data, version, updatedAt}
export function readDocs(file){let s;try{s=fs.readFileSync(file,'utf8').trim()}catch{die('не можу прочитати '+file)}
  if(!s)return[];let L;try{const o=JSON.parse(s);L=Array.isArray(o)?o:o.docs||[o]}catch{try{L=s.split('\n').filter(x=>x.trim().startsWith('{')).map(x=>JSON.parse(x))}catch{die(file+' не схожий на збережену відповідь бази')}}
  return L.filter(o=>o&&typeof o==='object').map(o=>{const own=o.data&&typeof o.data==='object';return{id:String(o.id||o.path||path.basename(file).replace(/\.\w+$/,'')).split('/').pop(),data:own?o.data:o,version:own?o.version:undefined}})}

// the rules live in page.js; index.html is only the door that brings the newest code
export const pageText=()=>fs.readFileSync(path.join(GAME,'page.js'),'utf8'),doorText=()=>fs.readFileSync(path.join(GAME,'index.html'),'utf8');
export const readJSON=(f,or)=>{try{return JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){if(or!==undefined&&!fs.existsSync(f))return or;die('не читається '+f+': '+e.message)}};
export const CONF=()=>readJSON(path.join(ROOT,'tools','config.json'),{}),VERS=()=>readJSON(path.join(ROOT,'tools','versions.json'));
// «2026.12.23» or «2026.12.23.1» in the game -> 2026.12.2300, 2026.12.2301 in the package
export const packNum=v=>{const q=String(v).split('.').map(Number);if(q.length<3||q.length>4||q.some(x=>!Number.isInteger(x)||x<0)||(q[3]||0)>98)die('версія має бути як 2026.12.24 або 2026.12.24.1, а не '+v);return`${q[0]}.${q[1]}.${q[2]*100+(q[3]||0)}`};
export const gameFiles=()=>{const all=[];(function dir(p){for(const e of fs.readdirSync(path.join(GAME,p),{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:1)){const q=p?p+'/'+e.name:e.name;if(e.isDirectory())dir(q);else if(!e.name.startsWith('.'))all.push(q)}})('');return all};
// cuts one function or one value out of the page, so that the tools always follow the rules of the game itself
export function cutter(page){
  const cut=(start,open)=>{const i=page.indexOf(start);if(i<0)die('у сторінці гри немає «'+start+'», онови tools/');let q='',d=0;for(let k=page.indexOf(open,i);k<page.length;k++){const c=page[k];if(q){if(c==='\\')k++;else if(c===q)q='';continue}if(c==="'"||c==='"'||c==='`'){q=c;continue}if('{[('.includes(c))d++;else if('}])'.includes(c)&&!--d)return page.slice(i,k+1)}die('не вдалося прочитати «'+start+'»')};
  const line=start=>{const i=page.indexOf(start);if(i<0)die('у сторінці гри немає «'+start+'», онови tools/');const j=page.indexOf('\n',i);return page.slice(i,j<0?undefined:j)};
  return{value:(start,open)=>cut(start,open),fn:n=>cut('function '+n+'(','{'),line}}
export function outDir(){fs.mkdirSync(SYNC,{recursive:true});return SYNC}
