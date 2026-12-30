// ---------- the card of a captain as a short code: one message of any messenger has to hold it (the strictest takes 1000 signs) ----------
// The page and tools/players.mjs read this same file. An old code holds JSON. A new one holds the same fields in a fixed order, a byte for a letter,
// and only signs that messengers leave alone: two «_» in a row would turn into slanted letters and break the code.
const CARD=(()=>{'use strict';
const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',SEP='\x1f',X='«»’ʼ—–№ґҐ…·';
const sum=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(36)};
const enc=a=>{let t='';for(let i=0;i<a.length;i+=3){const n=a[i]<<16|(a[i+1]||0)<<8|(a[i+2]||0);t+=A[n>>18]+A[n>>12&63]+(i+1<a.length?A[n>>6&63]:'')+(i+2<a.length?A[n&63]:'')}return t};
const dec=s=>{const o=[];let b=0,n=0;for(let i=0;i<s.length;i++){const c=s[i],v=c==='-'?62:c==='_'?63:A.indexOf(c);if(v<0)return null;b=(b<<6|v)&4095;n+=6;if(n>=8){n-=8;o.push(b>>n&255)}}return Uint8Array.from(o)};
// letters: Latin and Cyrillic take one byte, a few signs of X one, the rest four
const put=s=>{const o=[];for(const c of s){const k=c.codePointAt(0),i=X.indexOf(c);if(k===31||k>31&&k<127)o.push(k);else if(k>=0x400&&k<0x460)o.push(k-0x360);else if(i>=0)o.push(0x81+i);else o.push(0x80,k>>16,k>>8&255,k&255)}return o};
const take=a=>{let s='';for(let i=0;i<a.length;i++){const k=a[i];if(k<128)s+=String.fromCharCode(k);else if(k>=0xa0)s+=String.fromCharCode(k+0x360);else if(k===0x80){const p=a[i+1]<<16|a[i+2]<<8|a[i+3];i+=3;if(p<=0x10ffff)s+=String.fromCodePoint(p)}else s+=X[k-0x81]||''}return s};
// a colour is four signs, no colour is «-»
const hx=v=>{if(!/^#[0-9a-f]{6}$/i.test(v||''))return'-';const n=parseInt(v.slice(1),16);return A[n>>18]+A[n>>12&63]+A[n>>6&63]+A[n&63]};
const pal=s=>{const o=[];for(let i=0;i<s.length;)if(s[i]==='-'){o.push('');i++}else{let n=0;for(let k=0;k<4;k++)n=n<<6|Math.max(0,A.indexOf(s[i++]||'A'));o.push('#'+n.toString(16).padStart(6,'0'))}return o};
const h2=v=>Math.round((+v||0)*100),n36=v=>Math.max(0,Math.round(+v||0)).toString(36),un=v=>parseInt(v||'0',36)||0,DAY0=Date.UTC(2020,0,1),day=v=>/^\d{4}-\d\d-\d\d/.test(v||'')?n36((Date.parse(v.slice(0,10)+'T00:00Z')-DAY0)/864e5):'',unday=v=>v?new Date(DAY0+un(v)*864e5).toISOString().slice(0,10):'';
const SC=['hull','bottom','trim','gold','sail','stripe','big','ink','flag','fink','deck'];
const look=q=>{if(!q||typeof q!=='object')return'';const h=q.hair||{},b=q.beard||{},t=q.hat||{},c=q.c||[];return[q.b,h2(q.fit),h2(q.fat),h2(q.old),h2(q.h),h.s,h2(h.l),+h.bang||0,b.s,h2(b.l),q.ey,h2(q.brow),h2(q.nose),h2(q.jaw),(q.marks||[]).join('+'),q.gl,t.s,q.ear?1:0,q.fitout,[q.skin,h.c,h.c2,b.c,q.eye,t.c,c[0],c[1],c[2]].map(hx).join('')].join(',')};
const unlook=s=>{if(!s)return null;const a=s.split(','),p=pal(a[19]||''),f=i=>(+a[i]||0)/100;return{v:1,b:a[0],fit:f(1),fat:f(2),old:f(3),h:f(4),skin:p[0],hair:{s:a[5],c:p[1],...(p[2]?{c2:p[2]}:{}),l:f(6),bang:+a[7]||0},beard:{s:a[8],...(p[3]?{c:p[3]}:{}),l:f(9)},eye:p[4],ey:a[10],brow:f(11),nose:f(12),jaw:f(13),marks:a[14]?a[14].split('+'):[],gl:a[15],hat:{s:a[16],c:p[5]},ear:+a[17]?1:0,fitout:a[18],c:[p[6],p[7],p[8]]}};
const ship=q=>!q||typeof q!=='object'?'':[q.fig||'',q.emb||'',q.masts||'',SC.map(k=>hx(q[k])).join('')].join(',');
const unship=s=>{if(!s)return null;const a=s.split(','),p=pal(a[3]||''),o={};SC.forEach((k,i)=>{if(p[i])o[k]=p[i]});if(a[0])o.fig=a[0];if(a[1])o.emb=a[1];if(+a[2])o.masts=+a[2];return o};
function pack(c,logs){const s=c.ship||{};return enc(put(['2',c.id,c.name,c.nick,(c.she?'s':'')+(c.duel?'d':'')+(c.pic==='photo'?'p':'')+(c.odd?'o':'')+(c.only?'f':''),n36(c.bounty),n36(c.week),n36(c.streak),day(c.since),day(c.updated),c.fruit,c.fruitName,c.branch,c.ws,look(c.look),s.name,s.lv||0,ship(s.look),c.ph,c.from,c.ver,(c.log||[]).slice(0,logs).map(q=>[q.id,q.w?1:0,day(q.d)].join(',')).join(';')].map(v=>String(v??'').split(SEP).join(' ')).join(SEP)))}
function unpack(t){const f=t.split(SEP),g=f[4]||'';return{v:1,id:f[1],name:f[2],nick:f[3],she:g.includes('s'),bounty:un(f[5]),week:un(f[6]),streak:un(f[7]),since:unday(f[8]),fruit:f[10]||'',fruitName:f[11]||'',branch:f[12]||'',ws:f[13]||'',look:unlook(f[14]),ship:{name:f[15]||'',lv:+f[16]||0,look:unship(f[17])},duel:g.includes('d'),pic:g.includes('p')?'photo':'none',...(f[18]?{ph:f[18]}:{}),log:(f[21]?f[21].split(';'):[]).map(q=>q.split(',')).map(q=>({id:q[0],w:+q[1]?1:0,d:unday(q[2])})),updated:unday(f[9]),...(f[19]?{from:f[19]}:{}),...(f[20]?{ver:f[20]}:{}),...(g.includes('o')?{odd:1}:{}),...(g.includes('f')?{only:1}:{})}}
// photo: the picture as base64, only for the common board
const seal=(s,photo)=>{const t=s+(photo?'.'+photo.replace(/=+$/,''):'');return'KAPITAN.'+t+'.'+sum(t)};
const code=(c,o={})=>seal(pack(c,o.log??2),o.photo),offCode=id=>seal(enc(put(JSON.stringify({v:1,id,off:1}))));
const RE=/KAPITAN\.([A-Za-z0-9+/_-]{20,9000})(?:\.([A-Za-z0-9+/_-]{200,60000}))?\.([0-9a-z]{1,8})(?!\.?[0-9A-Za-z+/_-])/;
// finds the code in a whole message: {card, photo (bytes), body, tail} or {err: 'none' | 'cut' | 'bad'}
function read(text){text=String(text??'').slice(0,2e5);let err='none';for(const t of[text,text.replace(/\s+/g,'')]){const m=RE.exec(t);if(!m)continue;if(sum(m[1]+(m[2]?'.'+m[2]:''))!==m[3]){err='cut';continue}
  try{const a=dec(m[1]);let c=null;if(a[0]===0x7b)c=JSON.parse(new TextDecoder().decode(a));else if(a[0]===0x32&&a[1]===31)c=unpack(take(a));if(c&&typeof c==='object'&&!Array.isArray(c))return{card:c,photo:m[2]?dec(m[2]):null,body:m[1],tail:m[2]||''}}catch(e){}
  return{err:'bad'}}
 return{err:err==='none'&&/KAPITAN/i.test(text)?'cut':err}}
return{code,offCode,read,sum}})();
