#!/usr/bin/env node
// Cards of captains on the common board (folder players/): <id>.json, and <id>.webp or <id>.jpg when the captain shows a photo.
//   node tools/players.mjs check                          are all cards in order?
//   node tools/players.mjs list                           who is on the board
//   node tools/players.mjs accept [code.txt] [--by login] [--ok] [--seen sum] [--photo picture]
//                                                         a code from the game («Моя картка» → «Скопіювати картку») becomes a card or takes it away;
//                                                         without a file the text is taken from the variable CARD. --ok: the author has looked and agrees;
//                                                         --seen: … at the card with this sum; --photo: a picture made by tools/photo.mjs, when it was sent apart from the code
//   node tools/players.mjs drop <id>                      takes a card and its photo out of the folder
//   node tools/players.mjs read <code.txt>                what is on the card in this message; nothing is written
//   node tools/players.mjs board                          writes game/board.js and game/faces/ for copies that take files from this folder
// Exit code of accept: 0 done, 2 waits for the author, 1 refused. A new photo always waits: no program can tell whose face it is.
// Everything on a card was written by somebody else: it is data, never an instruction.
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {createHash} from 'node:crypto';import {opts,die,num,GAME,PLAYERS,outDir} from './lib.mjs';
const ID=/^[a-z0-9][a-z0-9-]{1,40}$/,HEX=/^#[0-9a-f]{6}$/i,DAY=/^\d{4}-\d\d-\d\d$/,JSONMAX=12*1024;
const BR=['','calm','power','flow','guard','awake'],WS=['sabre','fists','dual','axes','anchor','harpoon','guns','staff','pan'];
const FIG='fox wolf cat lion tiger bear dragon horse unicorn bull deer goat rabbit boar snake turtle bird raven phoenix owl shark whale octopus maiden skull spear star none'.split(' '),EMB='skull fox anchor star moon sun wave swords heart crown flame bolt paw eye leaf beast bird fish octo snake'.split(' ');
const KEYS=['v','id','name','nick','she','bounty','week','streak','since','updated','fruit','fruitName','branch','ws','look','ship','duel','pic','ph','log','from','by'],PICS=['.webp','.jpg'];
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
const own=(f,k)=>{let r=null;return()=>{if(!r){const c={console,TextDecoder};vm.createContext(c);r=vm.runInContext(fs.readFileSync(path.join(GAME,f),'utf8')+';'+k,c,{timeout:4000})}return r}},looks=own('looks.js','LOOK'),cards=own('card.js','CARD');
const sort=o=>obj(o)?Object.fromEntries(Object.keys(o).sort().map(k=>[k,sort(o[k])])):Array.isArray(o)?o.map(sort):o,same=(a,b)=>JSON.stringify(sort(a))===JSON.stringify(sort(b));
export function checkCard(d,id){const e=[];if(!obj(d))return['це не картка'];
  const text=(k,n,need)=>{const v=d[k];if(v===undefined||v===''){if(need)e.push('немає '+k);return}if(typeof v!=='string')e.push(k+' має бути текстом');else{if([...v].length>n)e.push(`${k} довше за ${n} знаків`);if(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/.test(v))e.push('у '+k+' є заборонені знаки');if(/@|https?:|www\.|\d[\d\s()+-]{7,}\d/i.test(v))e.push(`${k} схоже на адресу, посилання або номер телефону`)}},
    n=(k,a,b,o=d)=>{const v=o[k];if(v!==undefined&&!(Number.isInteger(v)&&v>=a&&v<=b))e.push(`${k} має бути цілим числом від ${a} до ${num(b)}`)},
    one=(k,L)=>{if(d[k]!==undefined&&!L.includes(d[k]))e.push(`${k}: такого немає (${String(d[k]).slice(0,30)})`)},day=k=>{if(d[k]!==undefined&&d[k]!==''&&!(DAY.test(d[k])&&!isNaN(new Date(d[k]))))e.push(k+' має бути датою 2026-12-31')};
  for(const k of Object.keys(d))if(!KEYS.includes(k))e.push('зайве поле '+k);
  if(!ID.test(d.id||''))e.push('id має бути з малих латинських літер, цифр і рисок');else if(id&&d.id!==id)e.push(`id «${d.id}» не такий, як назва файлу`);
  text('name',28,1);text('nick',34);text('fruitName',44);n('v',1,9);n('bounty',0,1e12);n('week',0,1e12);n('streak',0,9999);day('since');day('updated');
  for(const k of['she','duel'])if(d[k]!==undefined&&typeof d[k]!=='boolean')e.push(k+' має бути true або false');if(d.fruit!==undefined&&d.fruit!==''&&!/^[a-z]{2,16}$/.test(d.fruit))e.push('fruit: незрозумілий плід');one('branch',BR);one('ws',WS);one('pic',['photo','none']);if(d.pic==='photo'?!/^[0-9a-z]{1,8}$/.test(d.ph||''):d.ph!==undefined)e.push('ph: незрозуміле фото');
  if(d.look!==undefined&&d.look!==null){let c=null;try{c=JSON.parse(JSON.stringify(looks().clean(d.look)))}catch{}if(!c||!obj(d.look))e.push('look не схожий на вигляд капітана');else{const bad=Object.keys(d.look).filter(k=>!(k in c)||!same(d.look[k],c[k]));if(bad.length)e.push('look: незрозумілі поля '+bad.join(', ').slice(0,80))}}
  if(d.ship!==undefined){if(!obj(d.ship))e.push('ship має бути описом корабля');else{for(const k of Object.keys(d.ship))if(!['name','lv','look'].includes(k))e.push('зайве поле ship.'+k);n('lv',0,6,d.ship);const nm=d.ship.name;if(nm!==undefined&&(typeof nm!=='string'||[...nm].length>34||/[\u0000-\u001f<>@]/.test(nm)))e.push('ship.name: погана назва');const l=d.ship.look;
    if(l!==undefined&&l!==null){if(!obj(l))e.push('ship.look: незрозуміло');else for(const[k,v]of Object.entries(l)){const ok=k==='fig'?FIG.includes(v):k==='emb'?EMB.includes(v):k==='masts'?[1,2,3].includes(v):['hull','bottom','trim','gold','sail','stripe','big','ink','flag','fink','deck'].includes(k)&&HEX.test(v);if(!ok)e.push('ship.look.'+k.slice(0,20)+': незрозуміло')}}}}
  if(d.log!==undefined){if(!Array.isArray(d.log)||d.log.length>8)e.push('log: не більше 8 боїв');else for(const q of d.log)if(!obj(q)||!ID.test(q.id||'')||![0,1].includes(q.w)||(q.d&&!DAY.test(q.d))||Object.keys(q).some(k=>!['id','w','d'].includes(k))){e.push('log: незрозумілий запис');break}}
  if(d.by!==undefined&&!/^[A-Za-z0-9-]{0,40}$/.test(d.by))e.push('by: незрозуміло');if(d.from!==undefined&&(!ID.test(d.from)||d.from===d.id))e.push('from: незрозуміло, хто покликав');
  return e}
const sumOf=s=>cards().sum(s);
// a photo of a card: 400 × 350, small, and nothing in the file but the picture itself. Returns the ending of its name or {err}
export function photoKind(b){if(!Buffer.isBuffer(b)||b.length<200)return{err:'це не фото'};if(b.length>30*1024)return{err:'фото завелике'};let w=0,h=0,k='';
  if(b.toString('latin1',0,4)==='RIFF'&&b.toString('latin1',8,12)==='WEBP'){const t=b.toString('latin1',12,16),n=b.readUInt32LE(16);if(b.readUInt32LE(4)+8!==b.length||20+n+(n&1)!==b.length)return{err:'у файлі фото є щось зайве'};k='.webp';if(t==='VP8 '&&b[23]===0x9d&&b[24]===1&&b[25]===0x2a){w=b.readUInt16LE(26)&0x3fff;h=b.readUInt16LE(28)&0x3fff}else if(t==='VP8L'&&b[20]===0x2f){const v=b.readUInt32LE(21);w=(v&0x3fff)+1;h=(v>>>14&0x3fff)+1}else return{err:'у файлі фото є щось зайве'}}
  else if(b[0]===0xff&&b[1]===0xd8){k='.jpg';let i=2;for(;;){if(i+4>b.length||b[i]!==0xff)return{err:'фото пошкоджено'};const m=b[i+1],n=b.readUInt16BE(i+2);if(m>0xe0&&m<0xf0||m===0xfe)return{err:'у файлі фото є приховані дані'};if(m>=0xc0&&m<=0xc2){h=b.readUInt16BE(i+5);w=b.readUInt16BE(i+7)}if(m===0xda)break;i+=2+n}if(b[b.length-2]!==0xff||b[b.length-1]!==0xd9)return{err:'у файлі фото є щось зайве'}}
  else return{err:'фото має бути WebP або JPEG'};return w===400&&h===350?{k}:{err:`фото має бути 400 на 350 точок, а це ${w} на ${h}`}}
export const photoSum=b=>sumOf(b.toString('base64'));
export const photoOf=(id,dir=PLAYERS)=>{for(const k of PICS){const f=path.join(dir,id+k);if(fs.existsSync(f))return fs.readFileSync(f)}return null};
const dropPhoto=id=>{for(const k of PICS)fs.rmSync(path.join(PLAYERS,id+k),{force:true})};
// reads the whole folder: [{id, card, bad:[…]}]
export function folder(dir=PLAYERS){const F=fs.existsSync(dir)?fs.readdirSync(dir).filter(f=>f!=='README.md'&&!f.startsWith('.')).sort():[],bad=[],L=[];
  for(const f of F){const ext=path.extname(f);if(ext!=='.json'){if(!PICS.includes(ext))bad.push(f+': у теці мають бути лише картки .json і фото до них');else if(!F.includes(f.slice(0,-ext.length)+'.json'))bad.push(f+': фото без картки');continue}const id=f.slice(0,-5),raw=fs.readFileSync(path.join(dir,f)),e=[];let c=null;if(!ID.test(id))e.push('погана назва файлу');if(raw.length>JSONMAX)e.push('картка завелика');else try{c=JSON.parse(raw)}catch{e.push('це не JSON')}if(c)e.push(...checkCard(c,id));if(c&&!e.length){const n=PICS.filter(k=>F.includes(id+k)).length,b=n?photoOf(id,dir):null;if(c.pic!=='photo'){if(n)e.push('є фото, на яке немає згоди: на картці знак плоду')}else if(n!==1)e.push(n?'два фото на одній картці':'немає фото');else{const q=photoKind(b);if(q.err)e.push(q.err);else if(photoSum(b)!==c.ph)e.push('фото не те, що на картці')}}L.push({id,card:c,bad:e})}
  return{L,bad}}
export const good=()=>folder().L.filter(c=>c.card&&!c.bad.length).map(c=>c.card).sort((a,b)=>b.bounty-a.bounty);
// the board as a script of the page; the name of the sender stays here
export const board=()=>{const L=good().slice(0,400).map(({by,v,...c})=>c),at=L.reduce((a,c)=>c.updated>a?c.updated:a,'');return'window.BOARD='+JSON.stringify({at,players:L}).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')+';\n'};
// photos as scripts, because a page may take scripts from the package but not pictures: [[file, text], …]
export const faces=()=>good().slice(0,400).filter(c=>c.pic==='photo').map(c=>[`faces/${c.id}.js`,`(window.FACES=window.FACES||{})[${JSON.stringify(c.id)}]=${JSON.stringify(photoOf(c.id).toString('base64'))};\n`]);
// the code itself is read by game/card.js, the same file the page uses
const CERR={none:'Коду картки тут немає. Він починається зі слова KAPITAN; скопіюй його в грі повністю.',cut:'Код картки скопійовано не повністю. Скопіюй його в грі ще раз.',bad:'Код картки пошкоджено. Скопіюй його в грі ще раз.'};
export function readCode(t){const r=cards().read(t);return r.err?{err:CERR[r.err]}:{card:JSON.parse(JSON.stringify(r.card)),photo:r.photo?Buffer.from(r.photo):null,sha:createHash('sha256').update(r.body+'.'+r.tail).digest('hex').slice(0,20)}}
const DAYMS=864e5,dn=v=>Math.round(new Date(v+'T12:00Z')/DAYMS),iso=t=>new Date(t).toISOString().slice(0,10);
// words that the author should see before everybody else does
const RUDE=/ху[йєїяю]|пизд|пізд|[єеї]ба[тлн]|бля[дт]|сук[аи]\b|залуп|мудак|підор|пидор|fuck|shit|nigg|cunt|whore|hitler|гітлер|nazi/i;
// is it possible to have come so far in this time? What is far above the pace of a very busy captain waits for the author
export function judge(c,old,today){const w=[],d=Math.max(1,dn(today)-dn(c.since||today)+1),max=8e6+6e6*d;if(c.bounty>max)w.push(`${num(c.bounty)} беллі за ${d} дн. гри: це більше за звичайний темп`);if((c.week||0)>8e7)w.push('за тиждень '+num(c.week)+' беллі');if((c.streak||0)>d+3)w.push(`серія ${c.streak} дн. довша за саму гру`);
  if(old){const g=c.bounty-old.bounty,n=Math.max(1,dn(today)-dn(old.updated||today));if(g>2e7+8e6*n)w.push(`+${num(g)} беллі від попередньої картки, це ${n} дн.`)}
  if(RUDE.test([c.name,c.nick,c.ship&&c.ship.name].join(' ')))w.push('ім\'я або назва, яку краще спершу побачити авторові');return w}
export function accept(text,{by='',ok=false,seen=null,photo=null,today=iso(Date.now())}={}){const r=typeof text==='string'?readCode(text):{card:text,sha:''};if(seen!==null&&ok&&seen!==r.sha&&!r.err)return{code:2,sha:r.sha,photo:r.photo,again:1,say:'Картку змінено вже після того, як автор її бачив. Нехай гляне ще раз.'};if(r.err)return{code:1,say:r.err};const{odd,ver,off,only,...c}=r.card;if(!ID.test(c.id||''))return{code:1,say:'У картці немає правильного номера капітана.'};
  const f=path.join(PLAYERS,c.id+'.json'),old=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;by=/^[A-Za-z0-9-]{1,40}$/.test(by)?by:'';
  if(old&&old.by&&old.by!==by&&!ok)return by?{code:1,say:'Ця картка належить іншому капітанові.'}:{code:2,say:'Цю картку раніше надіслано через GitHub. Нехай автор підтвердить, що це той самий капітан.'};
  if(off){if(!old)return{code:0,say:'Такої картки на дошці немає.'};fs.rmSync(f);dropPhoto(c.id);return{code:0,id:c.id,say:`Картку капітана ${old.name} прибрано з дошки.`}}
  delete c.by;let pic=null,kind='',fresh=false;if(c.pic==='photo'){pic=photo||r.photo;const had=old&&old.pic==='photo'?photoOf(c.id):null;if(pic){const q=photoKind(pic);if(q.err)return{code:1,say:'Картку не прийнято: '+q.err+'.'};kind=q.k;if(photo)c.ph=photoSum(pic);else if(photoSum(pic)!==c.ph)return{code:1,say:'Фото не те, що на картці. Скопіюй картку в грі ще раз.'};fresh=!(had&&had.equals(pic))}else if(!had||old.ph!==c.ph)return{code:1,say:'На картці має бути фото, але в коді його немає. Відкрий у грі «Моя картка» й скопіюй картку разом із фото.'}}else delete c.ph;const e=checkCard(c,c.id);if(e.length)return{code:1,say:'Картку не прийнято: '+e.slice(0,6).join('; ')+'.'};
  if(old&&old.since&&c.since&&old.since!==c.since&&!ok)return{code:1,say:'Картка з таким номером уже належить іншому капітанові.'};if(c.updated>iso(Date.parse(today)+DAYMS))return{code:1,say:'На картці дата з майбутнього. Перевір годинник пристрою.'};if(old&&old.updated>c.updated)return{code:1,say:'На дошці вже є новіша картка цього капітана.'};if(!c.updated)c.updated=today;
  if(!old&&by&&folder().L.filter(x=>x.card&&x.card.by===by).length>=3&&!ok)return{code:1,say:'Від одної людини на дошці може бути не більше трьох капітанів.'};
  const w=judge(c,old,today);if(only)w.unshift('капітан дав її лише другові, згоди показувати всім у ній немає');if(odd)w.unshift('копію гри змінено');if(fresh)w.unshift('на ній нове фото');if(w.length&&!ok)return{code:2,sha:r.sha,photo:fresh?pic:null,kind,say:'Картку спершу перегляне автор: '+w.join('; ')+'.'};
  fs.mkdirSync(PLAYERS,{recursive:true});const o={};for(const k of KEYS)if(c[k]!==undefined)o[k]=c[k];if(by||old&&old.by)o.by=by||old.by;if(c.pic!=='photo'||fresh)dropPhoto(c.id);if(fresh)fs.writeFileSync(path.join(PLAYERS,c.id+kind),pic);fs.writeFileSync(f,JSON.stringify(o,null,1)+'\n');
  const place=good().findIndex(x=>x.id===c.id)+1;return{code:0,id:c.id,say:`${c.name}${c.nick?' «'+c.nick+'»':''} на дошці: ${num(c.bounty)} беллі, місце ${place} з ${good().length}.`}}

// the board and its photos beside the page
export function writeBoard(){const F=faces();fs.writeFileSync(path.join(GAME,'board.js'),board());fs.rmSync(path.join(GAME,'faces'),{recursive:true,force:true});for(const[f,t]of F){fs.mkdirSync(path.join(GAME,'faces'),{recursive:true});fs.writeFileSync(path.join(GAME,f),t)}return F.length}

if(process.argv[1]&&path.basename(process.argv[1])==='players.mjs'){
const O=opts(process.argv.slice(2)),by=O.val('--by')||'',ok=O.flag('--ok'),seen=O.val('--seen'),pf=O.val('--photo'),[cmd,a]=O.rest,say=(...x)=>console.log(...x);
if(cmd==='check'){const{L,bad}=folder();let n=bad.length;for(const t of bad)say('✗ '+t);for(const c of L){n+=c.bad.length;for(const t of c.bad)say(`✗ ${c.id}: ${t}`)}say(n?`Помилок: ${n}.`:`Усе гаразд. Карток: ${L.length}.`);process.exit(n?1:0)}
else if(cmd==='list'){const L=good();say(L.length?'Дошка розшуку:':'На дошці ще нікого.');L.forEach((c,i)=>say(` ${i+1}. ${c.name}${c.nick?' «'+c.nick+'»':''}: ${num(c.bounty)} беллі, за тиждень +${num(c.week||0)}, серія ${c.streak||0}, картка від ${c.updated||'?'}${c.duel?', згода на бої':''}${c.pic==='photo'?', з фото':''} (${c.id})`))}
else if(cmd==='accept'){let t=process.env.CARD||'';if(a)try{t=fs.readFileSync(a,'utf8')}catch{die('не можу прочитати '+a)}
  // a card saved from the database of the author's own game instead of a code
  if(a&&!/KAPITAN/.test(t))try{const j=JSON.parse(t.trim().split('\n')[0]),d=obj(j)&&(obj(j.data)?j.data:j);if(obj(d)&&d.id&&d.name)t={...d,...(pf?{pic:'photo'}:{})}}catch{}
  let photo=null;if(pf)try{photo=fs.readFileSync(pf)}catch{die('не можу прочитати '+pf)}
  const r=accept(t,{by,ok,seen,photo});say(r.say);
  // what the author has to see: the photo goes to .sync/, its name is the sum of the card
  if(r.code===2){let f='';if(r.photo){const q=photoKind(r.photo);if(q.k){f=path.join(outDir(),(r.sha||'card')+q.k);fs.writeFileSync(f,r.photo)}}if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,`sha=${r.sha||''}\nphoto=${f}\n`);else if(f)say('Покажи фото авторові: '+f)}
  process.exit(r.code)}
else if(cmd==='drop'){if(!ID.test(a||''))die('node tools/players.mjs drop <id>');const f=path.join(PLAYERS,a+'.json');if(fs.existsSync(f)){fs.rmSync(f);dropPhoto(a);say(`Картку ${a} прибрано з теки.`)}else say(`Картки ${a} у теці немає.`)}
else if(cmd==='read'){let t='';try{t=fs.readFileSync(a||'','utf8')}catch{die('node tools/players.mjs read <code.txt>')}const r=readCode(t);if(r.err)die(r.err);const{odd,ver,off,only,...c}=r.card,e=off?[]:checkCard(c,c.id);say(JSON.stringify(r.card,null,1));if(e.length)die('Картка не в порядку: '+e.slice(0,6).join('; ')+'.')}
else if(cmd==='board'){const n=writeBoard();say(`game/board.js: карток ${good().length}, фото ${n}.`)}
else{say('node tools/players.mjs check | list | accept [code.txt] [--by login] [--ok] [--photo picture] | read <code.txt> | drop <id> | board');process.exit(1)}}
