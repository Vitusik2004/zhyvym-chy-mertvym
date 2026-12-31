// Who would walk through people or things on the deck: node tools/deck.mjs
// Checks every way of every friend from game/deck.js (to each other, to the captain, to the rail). Empty list = all is well.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const file=path.join(path.dirname(fileURLToPath(import.meta.url)),'..','game','deck.js'),code=fs.readFileSync(file,'utf8');
const {CORNER:C,way,CAP,RAIL}=new Function(code+';return DECK')();
// things that stand on the ship: name, x, height of the deck, z, radius
const THINGS=[['main mast',0,2.3,-.6,.36],['fore mast',0,3.35,7.95,.30],['barrel',2.9,2.3,1.2,.36],['small barrel',3.0,2.3,2.1,.33],['sack',2.75,2.3,.1,.28],['coil',-2.3,2.3,-1.6,.32],
 ['cannon 1',2.75,2.3,-1,.62],['cannon 2',2.75,2.3,4.4,.62],['cannon 3',-2.75,2.3,-1,.62],['cannon 4',-2.75,2.3,4.4,.62],['wheel',2.1,4.5,-8.05,.30],['captain',2.1,4.5,-8.92,.24],['compass',1.0,4.5,-7.4,.33],
 ['stove',.60,4.5,-6.10,.42],['bread',1.52,4.5,-5.36,.28],['vegetables',-.78,4.5,-5.32,.22],['map table',-1.72,4.5,-6.25,.46],['chest',-.98,4.5,-7.44,.42],['telescope',-2.5,4.5,-9.34,.42],['capstan',0,3.35,10.1,.50],['workbench',-2.70,2.3,1.42,.55],['medicine table',2.55,2.3,5.70,.45],['punching bag',-2.45,2.3,5.62,.25]];
const near=(p,a,b)=>{const dx=b[0]-a[0],dz=b[2]-a[2],l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[2]-a[2])*dz)/l)):0;return[Math.hypot(p[0]-a[0]-dx*t,p[2]-a[2]-dz*t),a[1]+(b[1]-a[1])*t]};
const route=(c,to)=>[...(c.door?[c.door]:[]),...way(c.via,to.via),...(to.door?[to.door]:[]),to.at],hits=new Map();
const test=(who,name,c,L)=>{let a=c.at;L.forEach((b,i)=>{const note=(k,d)=>{const q=`${k} (${d.toFixed(2)}): ${a.map(v=>+v.toFixed(2))} → ${b}`;hits.set(q,[...(hits.get(q)||[]),name])};
 for(const[k,x]of Object.entries(C))if(k!==who&&!x.up){const[d,y]=near(x.at,a,b);if(d<.55&&Math.abs(y-x.at[1])<.7)note(k,d)}
 // the first step leads away from one's own chair or table
 if(i)for(const[k,x,h,z,r]of THINGS){const[d,y]=near([x,0,z],a,b);if(d<r+.16&&Math.abs(y-h)<.7)note(k,d)}a=b})};
let n=0;for(const[k,c]of Object.entries(C)){if(c.up)continue;for(const[j,b]of Object.entries(C))if(j!==k&&b.guest){n++;test(k,k+'→'+j,c,route(c,{at:b.guest,via:b.gvia||b.via}))}n++;if(k!=='luka')test(k,k+'→captain',c,route(c,CAP));RAIL.forEach((r,i)=>{n++;test(k,k+'→rail '+(i+1),c,route(c,r))})}
console.log(`Шляхів: ${n}. ${hits.size?'Заважають:':'Ніхто нікому не заважає.'}`);for(const[q,L]of[...hits].sort())console.log(` · ${q} — ${L.length}: ${L.slice(0,4).join(', ')}`);
if(hits.size)process.exitCode=1;
