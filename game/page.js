/* The game itself: poster, deeds, sea, people, power, island. All parts of the page live in this one block. */
{
const $=id=>document.getElementById(id);
const fmt=n=>Math.round(n).toLocaleString('uk-UA');
// the store lends its data for reading only, a change made there is lost without a word: the game always works on a copy of its own
const dataOf=s=>{const v=s&&s.exists!==false&&s.data();return v?JSON.parse(JSON.stringify(v)):null};
/* The store as the game uses it. An answer out of the copy kept by the browser is no answer: it may be old or empty. A short break in the connection is tried again. Every error speaks the captain's language. */
const pause=ms=>new Promise(r=>setTimeout(r,ms)),cachedS=s=>!!(s&&s.metadata&&s.metadata.fromCache);
function storeOf(d){const T={quota_exceeded:'сховище заповнене',resource_exhausted:'забагато дій за раз, зачекай хвилину',revoked:'сховище закрите, відкрий гру ще раз',not_granted:'сховище закрите, відкрий гру ще раз',invalid_argument:'сховище не прийняло запис'};
  const bad=c=>Object.assign(new Error(T[c]||'немає зв\'язку зі сховищем'),{code:c||'unavailable'}),again=async f=>{for(let n=0;;n++)try{return await f()}catch(e){const c=e&&e.code;console.warn('store',c,e&&e.message);if(n>1||c!=='unavailable')throw bad(c);await pause(500+900*n+Math.random()*500)}};
  const ask=f=>Promise.race([again(async()=>{const s=await f();if(cachedS(s))throw bad();return s}),pause(9000).then(()=>{throw bad()})]);
  return{doc:p=>{const q=d.doc(p);return{get:()=>ask(()=>q.get()),set:v=>again(()=>q.set(v)),update:v=>again(()=>q.update(v)),delete:()=>again(()=>q.delete()),onSnapshot:(a,b)=>q.onSnapshot(a,b)}},collection:p=>{const q=d.collection(p);return{get:()=>ask(()=>q.get()),onSnapshot:(a,b)=>q.onSnapshot(a,b)}}}}
const sign=n=>(n>0?'+':n<0?'−':'')+fmt(Math.abs(n));
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RANKS=[[0,'Ще ніхто не чув цього імені'],[1e6,'Місцевий бешкетник'],[1e7,'Відома загроза на узбережжі'],[5e7,'Капітан, про якого шепочуть у портах'],[1e8,'Небезпечний мореплавець'],[3e8,'Гроза кількох морів'],[1e9,'Легенда, якої бояться адмірали'],[3e9,'Той, хто змінює світ']];
let poster={name:'Невідомий',epithet:'',photoId:''},entries=[],world=null,db=null,assets=null,shown=null,sel=null,total=0;
const status=t=>$('status').textContent=t||'';


/* ---------- world ---------- */
const rnd=s=>{const x=Math.sin(s*12.9898)*43758.5453;return x-Math.floor(x)};
function blob(cx,cy,r,seed){
  const n=9,p=[];
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,rr=r*(.72+.4*rnd(seed*7+i));p.push([cx+Math.cos(a)*rr*1.35,cy+Math.sin(a)*rr])}
  let d='M'+p[0].map(v=>v.toFixed(1)).join(' ');
  for(let i=0;i<n;i++){const p0=p[(i-1+n)%n],p1=p[i],p2=p[(i+1)%n],p3=p[(i+2)%n];
    const c1=[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6],c2=[p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6];
    d+=`C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`}
  return d+'Z';
}
function pos(){
  const isl=world.islands,T=reach();let c=0;
  isl.forEach((s,i)=>{if(T>=(+s.unlock||0))c=i});
  const n=isl[c+1];
  const f=n?Math.max(0,Math.min(1,(T-(+isl[c].unlock||0))/((+n.unlock||0)-(+isl[c].unlock||0)))):0;
  return{c,n:n?c+1:-1,f};
}
/* a mountain wall opens after a fight, not only with a number: until then the road ends at the gate */
const passed=k=>!!(inv.pass&&inv.pass[k])||!inv.mv&&total>=(k==='g1'?GATE:GATE2).u;
const reach=()=>{const t=Math.max(0,total);return t>GATE.u&&!passed('g1')?GATE.u:t>GATE2.u&&!passed('g2')?GATE2.u:t};
// a place the captain is loud enough for, but a mountain wall still stands in between
const walled=u=>total>=u&&reach()<u?(passed('g1')?2:1):0,opensAt=u=>walled(u)?walled(u)===1?'За Брамою Течії':'За другим Хребтом':'Відкриється з нагородою '+fmt(u);
function stateOf(i,P){return i<P.c?'past':i===P.c?'here':i===P.n?'next':'fog'}



function hashS(str){let h=2166136261;for(const ch of str)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0}
function todayKey(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
/* the errands of a day: every islander asks for something else, so nothing is asked twice on one day */
function npcTask(ii,j){const tk=todayKey();let C=npcTask.c;if(!C||C.w!==world||C.k!==tk){const flat=[],day=new Set(),m={};C=npcTask.c={w:world,k:tk,m};for(const k in world.taskPool)for(const it of world.taskPool[k])flat.push({k,theme:THN[k]||k,t:it.t,r:+it.r||100});const N=flat.length;
    if(N)world.islands.forEach((s,i)=>{const h=hashS(tk+':'+i);(s.npcs||[]).forEach((q,n)=>{if(day.size>=N)day.clear();let x=hashS(h+':'+n)%N;while(day.has(x))x=(x+1)%N;day.add(x);m[i+':'+n]=flat[x]})})}
  const q=C.m[ii+':'+j];return q?{...q,t:scaleTask(q.t,ii),reward:Math.round(q.r*1000*(1+ii*.15)/10000)*10000}:null}


/* ---------- game systems: streak, chests, artifacts, currencies, crowns, news ---------- */
const RAR={c:{n:'Звичайний',col:'#cfd6de',bg:'linear-gradient(135deg,#7d8894,#d5dde5)'},r:{n:'Рідкісний',col:'#5fb0ff',bg:'linear-gradient(135deg,#1d5fd1,#7cc8ff)'},e:{n:'Епічний',col:'#c98bff',bg:'linear-gradient(135deg,#5e18a8,#d6a2ff)'},l:{n:'Легендарний',col:'#ffcf4a',bg:'linear-gradient(135deg,#a85e00,#ffe58a)'}};
const ARTS=[
 {id:'pearl',r:'c',g:'◉',n:'Перлина Припливу',d:'Відновлює 25% здоров\'я.',e:{heal:.25}},
 {id:'ink',r:'c',g:'◐',n:'Чорнильна Мушля',d:'Хмара чорнила: наступний удар ворога заблоковано.',e:{shield:1}},
 {id:'spark',r:'c',g:'✶',n:'Вулканічна Іскра',d:'Наступний твій удар критичний (×1,8).',e:{crit:1}},
 {id:'tea',r:'c',g:'✚',n:'Фляга Морського Чаю',d:'Три ходи поспіль відновлює по 6 здоров\'я.',e:{regen:6}},
 {id:'smoke',r:'c',g:'☁',n:'Димова Бомба',d:'Двійник-приманка приймає наступний удар.',e:{decoy:1}},
 {id:'hook',r:'c',g:'↯',n:'Абордажний Гак',d:'Миттєвий удар на 14.',e:{dmg:14}},
 {id:'compass',r:'r',g:'✣',n:'Компас Бурі',d:'Ворог збивається з курсу й пропускає хід.',e:{stun:1}},
 {id:'anchor',r:'r',g:'⚓︎',n:'Якір Спокою',d:'Блокує два наступні удари ворога.',e:{shield:2}},
 {id:'tooth',r:'r',g:'▲',n:'Зуб Морського Короля',d:'До кінця бою твої удари сильніші на 20%.',e:{pow:.2}},
 {id:'bell',r:'r',g:'♫',n:'Дзвін Відливу',d:'Усі здібності знову готові.',e:{reset:1}},
 {id:'net',r:'r',g:'#',n:'Сітка з Водоростей',d:'Заплутує ворога: 8 шкоди й пропуск ходу.',e:{dmg:8,stun:1}},
 {id:'mirror',r:'e',g:'◇',n:'Дзеркало Міражу',d:'Двійник із дзеркала б\'є на 30 і лишається приманкою.',e:{dmg:30,decoy:1}},
 {id:'heart',r:'e',g:'❤︎',n:'Серце Шторму',d:'Відновлює 60% здоров\'я, наступний удар критичний.',e:{heal:.6,crit:1}},
 {id:'bpearl',r:'e',g:'●',n:'Чорна Перлина Волі',d:'Удар Волею на 25: пробиває навіть стихійних.',e:{dmg:25,pierce:1}},
 {id:'lantern',r:'e',g:'☼',n:'Ліхтар Блукаючих Душ',d:'Три ходи ворог промахується з шансом 50%.',e:{dodge:3}},
 {id:'scale',r:'e',g:'◈',n:'Луска Акули-Мечоносця',d:'+35% сили до кінця бою і блок одного удару.',e:{pow:.35,shield:1}},
 {id:'crown',r:'l',g:'♛',n:'Корона Туманного Короля',d:'Удар Волею на 40 (пробиває стихійних) і два ходи ворог у трансі.',e:{dmg:40,pierce:1,stun:2}},
 {id:'nomap',r:'l',g:'✺',n:'Карта, Якої Немає',d:'Повне здоров\'я і всі здібності знову готові.',e:{heal:1,reset:1}},
 {id:'fang',r:'l',g:'⚡︎',n:'Ікло Першого Шторму',d:'+60% сили до кінця бою, наступний удар критичний.',e:{pow:.6,crit:1}},
 {id:'eye',r:'l',g:'◎',n:'Око Міражу',d:'Приманка, 5 ходів ухилення 50% і по 10 здоров\'я за хід.',e:{decoy:1,dodge:5,regen:10}}];
const ART=Object.fromEntries(ARTS.map(a=>[a.id,a]));
const PRICE={c:{gold:250},r:{gold:800},e:{pearls:10},l:{pearls:35}};
let inv={gold:0,pearls:0,items:{},daily:{},isl:{},treas:{},shop:{},fruits:{},given:{}};
const INV0=()=>({gold:0,pearls:0,items:{},daily:{},isl:{},treas:{},shop:{},fruits:{},given:{}}),invOf=()=>({...INV0(),...inv});
/* The captain's chest is one document, so it is never written over a chest the page has not seen: until the store itself has answered, a change waits for that answer.
   Writes go one after another; whatever changes meanwhile goes with the next one. */
let invSure=false,invVer=0,invNext=null,invRun=null,invSent='',invMiss=0,invAsks=null,awayT=0;
const keyOf=o=>JSON.stringify(sortK(o||{}));
function keepSay(t,ic,ms){document.querySelectorAll('.keepO').forEach(x=>x.remove());if(!t)return;const o=el('div','keepO'),d=el('div','vto');d.setAttribute('role','status');d.append(icEl(ic),el('span',null,t));o.append(d);document.body.append(o);if(ms)setTimeout(()=>o.remove(),ms)}
const keepBad=e=>keepSay('Не збереглося: '+(e&&e.message||'немає зв\'язку')+'. Спробуй ще раз.','warn',8000);
function invSeen(s){if(!cachedS(s))invSure=true;if(invRun){if(keyOf(dataOf(s))!==invSent)invMiss=1;return}inv=s.exists?{...INV0(),...dataOf(s)}:invOf();renderDeck();if(world)renderWorld()}
function invAsk(){return invAsks=invAsks||(async()=>{const v=invVer;try{const s=await db.doc('poster/inv').get();if(v===invVer){invMiss=0;invSeen(s)}}finally{invAsks=null}})()}
async function invPut(){let bad=null,slow=0;await null;const t=setTimeout(()=>{slow=1;keepSay('Ще зберігаю: зв\'язок повільний. Не закривай гру.','cloudI')},6000);
  try{while(invNext){const q=invNext;invNext=null;invSent=keyOf(q);await db.doc('poster/inv').set(q)}}catch(e){bad=e}
  clearTimeout(t);invRun=null;if(bad||invMiss){invMiss=0;invSure=false;invNext=null;invAsk().catch(()=>{})}if(bad){keepBad(bad);throw bad}if(slow)keepSay('Збережено.','check',2500)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)awayT=Date.now();else if(awayT&&Date.now()-awayT>45000&&!invRun)invSure=false});
// a game kept since the first map: the old place of the ship is forgotten, and whoever was already behind the walls stays there
function newMap(n){if(n.mv||!entries.length)return;if(total>=GATE.u)n.pass={g1:'old',...(total>=GATE2.u?{well:'old',g2:'old'}:{}),...n.pass};delete n.sp;n.mv=2}
async function saveInv(fn){if(db&&!invSure)try{await invAsk()}catch(e){keepBad(e);throw e}const n=JSON.parse(JSON.stringify(invOf()));newMap(n);fn(n);inv=n;invVer++;renderDeck();if(VOY&&VOY.refresh)VOY.refresh();if(db){invNext=n;await(invRun=invRun||invPut())}}
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function pickRar(rand,w){const s=w.c+w.r+w.e+w.l;let u=rand()*s;for(const k of['c','r','e','l']){if((u-=w[k])<0)return k}return'c'}
function pickArt(rand,r){const L=ARTS.filter(a=>a.r===r);return L[Math.floor(rand()*L.length)].id}
function rollLoot(kind,key,tier,mult){const rand=rng(hashS(key));const L={gold:0,pearls:0,items:[]};
  if(kind==='daily'){L.gold=Math.round((80+rand()*170)*mult/10)*10;
    if(rand()<.35+.2*(mult-1))L.items.push(pickArt(rand,pickRar(rand,{c:65,r:25*mult,e:8*mult,l:2*mult})));
    if(rand()<.15*mult)L.pearls=1+Math.floor(rand()*3)}
  else{L.gold=Math.round((300+tier*220)*(.8+rand()*.4)/10)*10;L.pearls=tier>=3?1+Math.floor(tier/3+rand()*2):(rand()<.4?1:0);
    const w={c:Math.max(10,60-tier*3),r:30+tier,e:8+tier*1.2,l:2+tier*.5};
    L.items.push(pickArt(rand,pickRar(rand,w)));if(tier>=8&&rand()<.5)L.items.push(pickArt(rand,pickRar(rand,w)))}
  return L}
function treasureOf(i){const s=world.islands[i];const rand=rng(hashS('tr'+s.id));return{how:TREAS[s.id]||'Особливе досягнення',art:pickArt(rand,i>=10?'l':'e'),pearls:5+i}}
const TREAS={prychal:'Перший тиждень щоденних записів без пропусків',koral:'Серія «Попутний вітер» 14 днів',bochky:'Приготувати святкову вечерю для когось',rynok:'Місяць, у якому відкладено більше, ніж витрачено на дрібниці',kompas:'Скласти план на рік і перший місяць виконати',cherepakha:'30 днів поспіль спорт',tuman:'Місяць без думскролінгу ввечері',kistyana:'Зробити справу, якої давно боявся',kuznya:'Довести до кінця великий особистий проєкт',vulkan:'Пробігти 10 км',dzvony:'Показати свою творчість людям, яких не знаєш',snizhna:'Холодний душ 30 днів поспіль',shpytal:'Пройти повний медичний чек-ап',skhody:'100 маленьких кроків до однієї великої мети',arena:'Взяти участь у змаганні чи турнірі',pustelya:'Подорож у нову країну',fortetsya:'Публічний виступ перед людьми',mirazh:'Здійснити мрію, про яку давно розповідаєш',sad:'Допомогти комусь досягти його мети',bezodnya:'Пережити велику невдачу й повернутися сильнішим',kray:'Здійснити Мрію капітана'};
async function openChest(kind,i){
  const tk=todayKey();let L;
  if(kind==='daily'){if(inv.daily&&inv.daily[tk])return;L=rollLoot('daily','daily'+tk,0,streakInfo().mult);const ev=seaEvent();if(ev.gold)L.gold=Math.round(L.gold*ev.gold/10)*10;if(frTr().gold)L.gold=Math.round(L.gold*(1+frTr().gold)/10)*10;L.gold=Math.round(L.gold*(1+.1*homeLv('castle'))/10)*10;L.pearls+=homeLv('garden');if(homeLv('lighthouse')&&rng(hashS('lh'+tk))()<.08*homeLv('lighthouse'))L.items.push(pickArt(rng(hashS('lha'+tk)),'r'));if(Object.values(inv.given||{}).includes('price'))L.gold=Math.round(L.gold*1.2/10)*10}
  else{const s=world.islands[i];if(inv.isl&&inv.isl[s.id])return;L=rollLoot('isl','isl'+s.id,i,1);const f=FF.find(f=>f.isl===s.id);if(f)L.fruit=f.id;const sx=STONES.find(x=>x.isl===s.id);if(sx)L.stone=sx.id}
  showLoot(L,kind==='daily'?'Скриня дня':'Скриня острова «'+world.islands[i].name+'»');
  await saveInv(n=>{n.gold+=L.gold;n.pearls+=L.pearls;for(const id of L.items)n.items[id]=(n.items[id]||0)+1;if(L.fruit)n.fruits[L.fruit]=1;if(L.stone){n.stones=n.stones||{};n.stones[L.stone]=1}
    if(kind==='daily')n.daily[tk]=L.items[0]||'gold';else n.isl[world.islands[i].id]=1});
  render();
}
let AC=null;function chime(level){try{if(!SND.on)return;AC=AC||new (window.AudioContext||window.webkitAudioContext)();const notes=level>=3?[523,659,784,1047,1319]:level>=2?[523,659,784,1047]:[587,740,880];
  notes.forEach((f,i)=>{const o=AC.createOscillator(),g=AC.createGain();o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,AC.currentTime+i*.11+.9);g.gain.linearRampToValueAtTime(.12,AC.currentTime+i*.11+.92);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+i*.11+1.5);o.connect(g).connect(AC.destination);o.start(AC.currentTime+i*.11+.9);o.stop(AC.currentTime+i*.11+1.6)})}catch(e){}}
function feastTune(){try{if(!SND.on)return;AC=AC||new (window.AudioContext||window.webkitAudioContext)();const m=[392,440,494,523,494,440,392,330,392,440,392,330,294,330,392];
  m.forEach((f,i)=>{const t=AC.currentTime+i*.18;const o=AC.createOscillator(),g=AC.createGain();o.type='square';o.frequency.value=f;g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+.17);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+.18)})}catch(e){}}

/* streak with a weekly «Запасний якір» */
const dKey=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
function activeDays(){const s=new Set();for(const e of entries)if((+e.amount||0)>0&&e.at)s.add(dKey(new Date(e.at)));return s}
function streakInfo(){const S=activeDays(),d=new Date(),today=S.has(dKey(d));if(!today)d.setDate(d.getDate()-1);
  let n=0,lastF=-99,anchors=0;for(let i=0;i<500;i++){if(S.has(dKey(d)))n++;else{const p=new Date(d);p.setDate(p.getDate()-1);if(n>0&&i-lastF>=7&&S.has(dKey(p))){lastF=i;anchors++}else break}d.setDate(d.getDate()-1)}
  const mult=n>=30?1.5:n>=14?1.4:n>=7?1.25:n>=3?1.1:1,next=n<3?[3,'+10%']:n<7?[7,'+25%']:n<14?[14,'+40%']:n<30?[30,'+50%']:null;
  return{n,today,anchors,mult,next}}
function idleDays(){let last=0;for(const e of entries)if((+e.amount||0)>0&&e.at)last=Math.max(last,+new Date(e.at));if(!last)return null;const a=new Date();a.setHours(0,0,0,0);const b=new Date(last);b.setHours(0,0,0,0);return Math.round((a-b)/864e5)}

/* weekly compass */
let WEEK=[['Спорт',[['5 тренувань за тиждень',3000],['Пробігти 15 км за тиждень',3000],['10 000 кроків щодня 7 днів',2500],['300 віджимань за тиждень',2000]]],['Навчання',[['5 годин навчання за тиждень',3000],['Прочитати 150 сторінок',2500],['Пояснити комусь те, що ти щойно вивчаєш',2000],['Закінчити один розділ курсу або книжки',2500]]],['Дім',[['Навести лад в одній кімнаті до останньої шухляди',2000],['Готувати вдома 5 днів',2500],['Полагодити те, що давно чекає',2000],['Віддати або викинути 20 зайвих речей',2000]]]];
function weekly(){const wi=Math.floor((Date.now()-Date.UTC(2026,0,5))/6048e5),q=WEEK[((wi%WEEK.length)+WEEK.length)%WEEK.length],L=q[1],it=L[hashS('wk'+wi)%L.length];
  const P=world&&world.islands?pos():{c:0};const end=new Date(Date.UTC(2026,0,5)+(wi+1)*6048e5);
  return{theme:q[0],t:it[0],reward:Math.round(it[1]*1000*(1+P.c*.15)/10000)*10000,left:Math.max(0,Math.ceil((end-Date.now())/864e5))}}
/* task difficulty grows lightly with each island */
function scaleTask(t,i){const f=1+.07*i;if(i<=0)return t;return t.replace(/(^|[\s(])(\d{1,3}(?: \d{3})*)(?=[\s,.)]|$)/g,(m,pre,num)=>{const n=+num.replace(/ /g,'');let v=n*f;v=n>=1000?Math.round(v/500)*500:n>=20?Math.round(v/5)*5:Math.round(v);return pre+v.toLocaleString('uk-UA')})}

const ARCS=[[0,4,'Арка Перших Вітрил'],[5,8,'Арка Туманного Пояса'],[9,12,'Арка Вогню і Криги'],[13,16,'Арка Великої Арени'],[17,20,'Арка Моря Міражу']];
const arcOf=i=>{for(const a of ARCS)if(i>=a[0]&&i<=a[1])return a[2];return''};
const SHIPYARD=[{u:5e6,n:'Перламутрові вітрила',d:'Вітрила мерехтять перламутром.'},{u:2e7,n:'Гармати «Хитра Іскра»',d:'Золоті гармати на обох бортах.'},{u:7.5e7,n:'Плавці Мечоносця',d:'Кормові плавці: корабель ріже хвилі швидше.'},{u:2e8,n:'Очі Срібного Лиса',d:'Очі носової фігури світяться рубіновим.'},{u:6e8,n:'Туманний двигун',d:'Корабель оповитий власним туманом.'},{u:1.5e9,n:'Корабель-Міраж',d:'Корпус сяє, мов привид з легенд.'}];
const TIERS=['Марний','Слабкий','Корисний','Грізний','Легендарний','Міфічний'];
const RUMOR=[{name:'Плід Шкарпетки',type:'Особливий',tier:'Марний',desc:'Власник завжди знаходить загублену шкарпетку. Лише одну.',who:'чутки з таверни'},{name:'Плід Позіхання',type:'Особливий',tier:'Слабкий',desc:'Від погляду власника всі позіхають. Включно з ним самим.',who:'чутки з таверни'},{name:'Плід Холодного Чаю',type:'Особливий',tier:'Марний',desc:'Будь-який напій у руках стає холодним чаєм. Навіть суп.',who:'чутки з таверни'},{name:'Плід Тіні Чайки',type:'Трансформація',tier:'Корисний',desc:'Перетворюється на тінь будь-якого птаха й летить разом із нею.',who:'чутки з таверни'}];


/* ================= the captain: own fruit, own look, own lists of deeds =================
   The world was first written for the Mirage. A captain whose fruit has no id carries the Mirage and sees every text as it was written;
   any other fruit (fruits.js) brings its own words, colours, temper and book. */
// where the files of the game come from: the door (index.html) names the newest version of the author; without a door they lie beside the page
const GM=window.GAME||{v:'',local:'',odd:false,ready:null,from:n=>[n],extra:n=>[n],pic:p=>p};
// sums of the doors the author has made; the door of a changed copy has another one, and its card is looked at by the author first
const DOORS=['1w7pxp7','18jbrxm'],doorSum=()=>{const s=document.getElementById('doorJs');return s?codeSum(s.textContent.replace(/LOCAL='[^']*'/,"LOCAL=''").replace(/\r/g,'').trim()):''};
const FRD=()=>{const f=typeof poster!=='undefined'&&poster.fruit;return f&&f.id&&typeof FRU!=='undefined'&&FRU.F[f.id]||null};
const frTr=()=>{const f=FRD();return f?f.tr:{}};
// the fruit that speaks now: in training it may be another one, taken only for a try
const frIn=()=>BT?BT.fr:FRD();
/* the captain's body: made from the photo in the first visit, or the hero drawn for this game */
const capLook=()=>poster.look&&typeof LOOK!=='undefined'?LOOK.spec(poster.look):CAST.cap;
/* ---- words of a fight ---- */
const frSay=(id,t)=>{const f=frIn(),a=f&&f.ab[id];return a?a[0].replace(/^(Ультимативна|Пробудження): /,'')+'! '+a[1]:t},
  frThru=()=>{const f=frIn();return f?f.thru:'туман'},
  frStun=()=>{const f=frIn();return ' '+(f?f.stun:'блукає в ілюзіях')+' і пропускає хід.'},
  frMist=()=>{const f=frIn();return f?{Стихійний:'Удар пройшов крізь '+f.thru+'!',Трансформація:'Твоє тіло змінюється, і удар сковзає повз!'}[f.type]||'Плід відводить удар убік!':'Удар пройшов крізь туманне тіло!'};
/* what the temper of the fruit adds after its power has struck */
function frAfter(st,fruit,dealt){const t=st.tr||{};if(!fruit||!(dealt>0)||BT!==st)return;
  if(t.vamp){const h=Math.min(st.pmax-st.php,Math.round(dealt*t.vamp*(st.en.mech==='drain'?.5:1)));if(h>0){st.php+=h;st.v.heal(h)}}
  if(alive(st)){if(t.burn)st.brn={v:t.burn[0],n:t.burn[1]};if(t.stun&&!(st.stun>0)&&Math.random()<t.stun){st.stun=1;st.stw=0;st.v.stun();st.v.note('foe',t.n+'!','#bfe9ff')}}hud()}
/* ---- mastery and the book ---- */
const FMOWN=['Новачок','Учень','Здібний учень','Підмайстер','Майстер','Знаний майстер','Великий майстер','Хранитель','Повелитель','Живе втілення','Володар'];
const fmName=l=>{const f=FRD();return f?FMOWN[l]+' '+f.g:FMNAME[l]};
function fBook(){const f=FRD(),me=[(poster.name||'Ти')+(poster.epithet?' «'+poster.epithet+'»':''),(f?'Новий власник.':'Третій відомий власник.')+' Історія пишеться просто зараз.'];
  if(!f)return{...FBOOK,t:'Книга Плоду Міражу',owners:[...FBOOK.owners,me]};
  return{t:'Книга Плоду '+f.g,legend:f.legend,look:f.look,owners:[...f.owners,me],secrets:f.secrets.map((s,i)=>[[0,5e7,1e9][i]||0,s]),weak:f.weak+' А ще кожен плід слабне від сумніву в собі: що більше справ доведено до кінця, то він сильніший.'}}
/* fruits of the sea that still wait for a captain: every island tells about one or two, the simple ones first */
function freeFruits(reached){if(typeof FRU==='undefined')return[];const me=FRD(),A=FRU.list.slice().sort((a,b)=>TIERS.indexOf(a.tier)-TIERS.indexOf(b.tier)),I=world&&world.islands||[],L=[];
  A.forEach((f,i)=>{if(me&&me.id===f.id)return;const s=I[Math.floor(i*I.length/A.length)],r=!!s&&reached(s.id);L.push({name:f.name,type:f.type,tier:f.tier,desc:f.desc,kit:f.id,abilities:FRU.doc(f.id).abilities,seen:r,show:r?99:0,who:r?'Чекає на свого власника':s?'Про нього знають на острові «'+s.name+'»':'Десь у морі',tr:f.tr})});
  if(me){const r=reached('mirazh');L.push({name:'Плід Міражу',type:'Особливий',tier:'Легендарний',desc:'Туман набуває будь-якої форми, у яку повірять інші. Показує не брехню, а те, що може бути.',seen:r,show:r?99:0,who:r?'Росте на острові, якого немає':'Про нього знають на острові «Острів-Міраж»'})}
  return L}
/* the captain's own fruit on a big canvas */
const frPics={};
function frImg(id){if(frPics[id])return frPics[id];const i=new Image();i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(FRU.art(id).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="660" height="660" '));return frPics[id]=i}
function drawOwnFruit(cv,t,id){const f=FRU.F[id],q=f.th,x=cv.getContext('2d'),W=cv.width,H=cv.height,c=W/2,cy=H*.54,im=frImg(id);x.clearRect(0,0,W,H);
  let g=x.createRadialGradient(c,cy,10,c,cy,W*.62);g.addColorStop(0,q.m||'#fff');g.addColorStop(.45,q.k1);g.addColorStop(1,'#1a1028');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.save();x.translate(c,cy);x.rotate(t*.06);x.fillStyle='rgba(255,255,255,.17)';for(let i=0;i<14;i++){x.rotate(Math.PI/7);const l=W*(.52+.05*Math.sin(t*1.3+i*2));x.beginPath();x.moveTo(0,0);x.lineTo(-W*.035,-l);x.lineTo(W*.035,-l);x.fill()}x.restore();
  if(im.complete&&im.naturalWidth){const s=Math.min(W,H)*.82*(1+.015*Math.sin(t*1.7)),y=Math.sin(t*1.2)*6;x.fillStyle='rgba(20,8,40,.28)';x.beginPath();x.ellipse(c,cy+s*.47,s*.36-y,s*.055,0,0,7);x.fill();x.save();x.translate(c,cy+y-H*.02);x.rotate(Math.sin(t*.8)*.035);x.drawImage(im,-s/2,-s/2,s,s);x.restore()}
  else im.onload=()=>{if(reduce)drawOwnFruit(cv,1,id)};
  const C=q.x&&q.x[2]||[q.k1,q.k2,'#ffffff'];for(let i=0;i<12;i++){const a=t*.32+i*.52,r=W*(.34+.13*((i*37%10)/10)),px=c+Math.cos(a)*r,py=cy+Math.sin(a)*r*.66,k=5+4*Math.sin(t*3+i*2);x.fillStyle=C[i%C.length];x.strokeStyle='rgba(26,16,40,.55)';x.lineWidth=2;x.beginPath();x.moveTo(px,py-k*2);x.quadraticCurveTo(px,py,px+k*2,py);x.quadraticCurveTo(px,py,px,py+k*2);x.quadraticCurveTo(px,py,px-k*2,py);x.quadraticCurveTo(px,py,px,py-k*2);x.fill();x.stroke()}}
/* ---- the words of the story for another fruit ---- */
let ownW='';
function ownWords(){const f=FRD();if(!f)return;if(f.kit)poster.fruit={...poster.fruit,...FRU.doc(f.id)};if(ownW===f.id)return;ownW=f.id;const g=f.g,sw=s=>s.replace(/(плід|плоду|плодом|плода)(\s+)Міражу/gi,(m,p,z)=>p+z+g),C=id=>CHAP.find(c=>c.id===id)||{L:[]},L=(id,i,t)=>{const l=C(id).L[i];if(l)l[1]=t};
  L('c1',3,'Ти пам\'ятаєш смак того плоду: море і мед. Відтоді все довкола трохи інакше, ніж було.');
  L('c1',4,'Плід '+g+'… Давно я такого не бачив. Плоди не роблять людину сильною. Вони показують, ким вона може стати.');
  L('c7',0,'Туман такий густий, що власну руку видно ледве-ледве. Інші капітани тут губляться. А ти чомусь бачиш стежку.');
  L('c7',2,'Не знаю. Може, тому, що я не боюся заблукати. Тут усе лише «може».');
  const a=C('c11'),b=C('c12');a.next='Острів-Міраж кличе тебе.';b.t='Острів, якого немає';L('c12',1,'Кажуть, тут визрів найперший плід. Острів показує можливе майбутнє. Подивись.');
  for(const c of CHAP)for(const l of c.L)l[1]=sw(l[1]);for(const r of SCOUT)r[1]=sw(r[1]);
  const e=EVENTS.find(e=>e.n==='Туман Тиші');if(e)e.d='Густий туман глушить звуки. Ідеальний день, щоб зникати: ухилення в боях вище.';
  const v=CSTORY.vereta;if(v&&v.combo)v.combo.d='Верета зникає в темряві, ви б\'єте з двох боків: ворог пропускає хід.';
  for(const k in FAB)for(const q of FAB[k]){if(q[0]==='Дзеркало Міражу'){q[0]='Криве Дзеркало';q[1]='Копіює силу твого плоду проти тебе.'}q[1]=q[1].replace('Ілюзії Міражу тут','Ілюзії тут')}
  for(const m of FOES.made('imly'))if(m.n==='Дзеркало Міражу')m.n='Криве Дзеркало';
  FAB['Плід Міражу']=[['Туманний подвійник','Копія виходить з туману і б\'є разом із власником.','dmg',1],['Вуаль порожнього моря','Власник зникає з очей ворога.','shield',1],['Дзеркальна пастка','Ворог б\'є власне відображення.','shield',1.2],['Туманні кайдани','Ланцюги з серпанку сковують рухи.','stun',1],['Фата-моргана','Ворог бачить те, чого найбільше боїться.','stun',1.6],['Острів-міраж','Туман стає цілим островом.','dmg',2.6],['Світ-Міраж','Усе довкола стає ілюзією, і лише власник знає, що справжнє.','pow',2.4]];
  Object.assign(SHIPYARD[3],{n:'Рубінові очі'});Object.assign(SHIPYARD[5],{n:'Корабель-Легенда'})}
/* ---- lists of deeds that belong to this captain live in the captain's own world; the ones in the code are for everybody ---- */
const THN={sport:'Спорт',study:'Навчання',lang:'Мови',work:'Робота',money:'Гроші',create:'Творчість',home:'Дім',health:'Здоров\'я',people:'Люди',read:'Читання'};
function myWorld(w){if(!w)return w;const two=L=>L.map(x=>[x.t,x.n]);if(w.themes)Object.assign(THN,w.themes);
  if(w.week&&w.week.length)WEEK=w.week.map(q=>[q.n,q.l.map(x=>[x.t,+x.r||2000])]);if(w.watch&&w.watch.length>2)WATCH=two(w.watch);if(w.raid&&w.raid.length>2)RAID=two(w.raid);if(w.treas)Object.assign(TREAS,w.treas);
  for(const o of w.chap||[]){const c=CHAP.find(c=>c.id===o.id);if(!c)continue;if(o.q)c.q=o.q;if(o.t&&c.L[o.i])c.L[o.i][1]=o.t}return w}
/* ---- a captain who is spoken to as «вона» ---- */
const SHE=[['синку','доню'],['Капітане','Капітанко'],['капітане','капітанко'],['Ти той самий','Ти та сама'],['ти той самий','ти та сама'],['Ти той','Ти та'],['ти той','ти та'],['я був ніким','я була ніким'],['старшого, спокійного, вільного','старшою, спокійною, вільною'],['ти сам спокій','ти саме втілення спокою'],['ти сам','ти сама'],['ти вищий','ти вища'],['ти витривалий','ти витривала'],['ти надто слабкий','ти надто слабка'],['ти не гірший','ти не гірша'],['ти цілий!','ти ціла!'],['коли будеш готовий','коли будеш готова'],['плисти самому','плисти самій'],['сам попроси','сама попроси'],['вмієш сам','вмієш сама'],['Допливи туди сам','Допливи туди сама'],['Перший плакат','Перший плакат'],['двійник тебе самого','двійник тебе самої']],
  SHEV={переміг:'перемогла',міг:'могла',зміг:'змогла',дійшов:'дійшла',пройшов:'пройшла',прийшов:'прийшла',знайшов:'знайшла',пішов:'пішла',відплив:'відпливла',доплив:'допливла',проплив:'пропливла',приплив:'припливла',допоміг:'допомогла',привіз:'привезла',приніс:'принесла',здався:'здалася',бився:'билася'};
for(const v of'сховав видав потиснув вилікував здав пограбував взяв врятував тримав захистив визволив зробив забрав принизив прогнав чув був ризикував забув здобув запам\'ятав бачив хотів знав дав узяв простягнув пообіцяв повірив зустрів почав відкрив покинув урятував програв виграв купив довів навчив віддав подарував лишив'.split(' '))SHEV[v]=v.slice(0,-1)+'ла';
for(const v of'познайомився відмовився втомився опинився повернувся заблудився залишився лишився навчився з\'явився боявся зупинився помилився'.split(' '))SHEV[v]=v.slice(0,-3)+'лася';
const SHER=new RegExp('(^|[^а-яіїєґ\'])('+Object.keys(SHEV).join('|')+')(?![а-яіїєґ\'])','g');
function gx(s){if(!poster.she||typeof s!=='string')return s;for(const [a,b] of SHE)if(s.includes(a))s=s.split(a).join(b);
  return s.replace(/((?:^|[^а-яіїєґ'])[Тт]и )([^.!?«»…]*)/g,(m,p,z)=>p+z.replace(SHER,(q,k,v)=>k+SHEV[v]))}
/* ---- where deeds are told: the first captain tells them to Claude in a chat, everybody else writes them down right in the game ---- */
const deskOn=()=>!!(poster.look?poster.desk!==false:poster.desk);
const TELL=[[/Напиши Claude про сьогоднішню дію/g,'Запиши сьогоднішню справу в журнал'],[/([Рр])озкажи про (неї|це) Claude/g,(m,a,w)=>(a==='Р'?'З':'з')+'апиши '+(w==='неї'?'її':'це')+' в журнал'],[/([Рр])озкажи Claude про (?=сво)/g,(m,a)=>(a==='Р'?'З':'з')+'апиши в журнал '],
  [/([РрНнПп])(?:озкажи|апиши|окажи) Claude/g,(m,a)=>(a===a.toUpperCase()?'З':'з')+'апиши в журнал'],[/Опиши Claude/g,'Опиши в журналі'],[/розповісти Claude/g,'розповісти про це в журналі'],[/Після 7 днів Claude знизить нагороду/g,'Після 7 днів нагорода почне падати'],[/Claude нарахує/g,'журнал нарахує']];
function tell(s){if(typeof s!=='string'||!s.includes('Claude')||!deskOn())return s;for(const[a,b]of TELL)s=s.replace(a,b);return s}
const dNum=s=>{const[y,m,d]=String(s||'').split('-').map(Number);return(y*1e4+m*100+d)||0};
/* ---- the world of a new captain: people, islands, tasks and sums always come from the code of the game, so every update of the game reaches them;
   the store keeps only what this captain has reached ---- */
const DONE={crew:['joined','joinedAt','story'],rivals:['challengeDone','challengeAt','defeated','defeatedAt'],crowns:['challengeDone','challengeAt','defeated','defeatedAt']};
let rawW=null,mainIn;const mainP=new Promise(r=>mainIn=r);
function official(w){if(!poster.look||typeof WORLD0==='undefined')return w;const n=WORLD0.make({dirs:(poster.dirs||[]).length?poster.dirs:['sport','study','home'],ship:w.ship||{name:'Без Імені',desc:'',features:[]}}).world,by=(L,id)=>(Array.isArray(L)?L:[]).find(x=>x&&x.id===id),keep=(a,b,L)=>{if(b)for(const k of L)if(b[k]!==undefined)a[k]=b[k]};
  for(const k in DONE)for(const x of n[k]||[])keep(x,by(w[k],x.id),DONE[k]);for(const s of n.islands||[]){const o=by(w.islands,s.id);if(s.boss&&o)keep(s.boss,o.boss,DONE.rivals)}
  const nx=w.planNext;if(nx&&dNum(todayKey())>=dNum(nx.from))n.plan=nx;else{if(w.plan)n.plan=w.plan;if(nx)n.planNext=nx}if(w.repo)n.repo=w.repo;return n}
const setWorld=w=>{rawW=w;world=w?myWorld(placeWorld(official(w))):null;setEntries()};
async function takeWorld(w){rawW=w;await Promise.race([mainP,new Promise(r=>setTimeout(r,4000))]);if(poster.look&&typeof WORLD0==='undefined')await addScript('world0.js').catch(e=>console.warn(e));if(rawW!==w)return false;setWorld(w);return true}
/* ---- the first visit of a new captain: start.js leads through it ---- */
let firstP=null,assetsP=null,guestP=null;
/* ---- somebody who is not the captain of this page sees how to get an own copy ---- */
async function foreign(noDb){const u=await Promise.race([Promise.resolve(window.claude&&claude.use?claude.use('user'):null).catch(()=>null),new Promise(r=>setTimeout(()=>r(null),9000))]);return u?!(await u.canEdit()):!!noDb}
function guest(){guestP=guestP||(async()=>{window.__first=1;document.body.classList.add('first');$('intro').hidden=true;if(typeof LOOK==='undefined')await addScript('looks.js');if(typeof START==='undefined')await addScript('start.js');START.open({...HANDS(),edit:'guest',done(){}})})().catch(e=>{console.warn(e);status('Цей щоденник відкривається лише своєму капітанові.')});return guestP}
function firstVisit(done){if(firstP)return;firstP=(async()=>{
  // ask the store once more: an existing captain must never see this page
  try{const a=await Promise.race([db.doc('poster/main').get(),new Promise(r=>setTimeout(()=>r(null),6000))]),v=dataOf(a);if(v&&v.fruit){poster={...poster,...v};ownWords();firstP=null;done();return}}catch(e){console.warn(e)}
  if(await foreign()){guest();return}
  window.__first=1;document.body.classList.add('first');$('intro').hidden=true;try{await Promise.all([typeof LOOK==='undefined'?addScript('looks.js'):0,typeof START==='undefined'?addScript('start.js'):0])}catch(e){status('Не вдалося відкрити причал для нового капітана. Онови сторінку.');firstP=null;return}
  await START.open({...HANDS(),done(p,w,i){poster={...poster,...p};if(w)setWorld(w);if(i)inv={...invOf(),...i};ownWords();document.body.classList.remove('first');window.__first=0;done()}})})()}
/* a captain who is already at sea changes the look, the ship or the photo */
let styling=false;
async function restyle(kind){if(styling||!db)return;if(!assets&&kind!=='ship'&&kind!=='dirs'){status('Змінювати вигляд може лише власник сторінки.');return}styling=true;try{if(typeof LOOK==='undefined')await addScript('looks.js');if(typeof START==='undefined')await addScript('start.js');window.__first=1;document.body.classList.add('first');
    await START.open({...HANDS(),edit:kind,ship:world&&world.ship,done(p,w){if(p)poster={...poster,...p};if(p&&w&&rawW)rawW={...rawW,...w};if(p&&rawW)setWorld(rawW);document.body.classList.remove('first');window.__first=0;render();scrollTo(0,0);if(p)status('Збережено.')}})}catch(e){document.body.classList.remove('first');window.__first=0;status('Не вдалося відкрити: '+(e&&e.message||e))}finally{styling=false}}
/* what start.js may use from the page */
const HANDS=()=>({$,el,btn,icEl,fmt,ask,note,SND,chime,reduce,LOWFX,db,assets:()=>assets,assetsP:()=>assetsP,poster:()=>poster,loadPeople,loadSail,addScript,WS,WSD,armed:(...a)=>armed(...a),TIERS,wait:ms=>new Promise(r=>setTimeout(r,ms)),fruitCanvas:drawOwnFruit,shipYard:SHIPYARD});
/* ================= end of the captain's own part ================= */
const el=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=tell(gx(String(txt).replace(/ʼ/g,'’')));return e};

/* the Five Crowns */

/* findable fruits: lie in specific island chests; can be given to a crewmate without a fruit */
const FF=[
 {id:'resin',isl:'koral',name:'Плід Смоли',type:'Особливий',tier:'Корисний',as:'stun',desc:'Виділяє липку смолу: вороги прилипають до палуби.'},
 {id:'price',isl:'rynok',name:'Плід Справжньої Ціни',type:'Особливий',tier:'Слабкий',as:'gold',desc:'Бачить справжню ціну будь-якої речі. У бою бере не силою, а торгом, а Скриня дня дає на 20% більше золота.'},
 {id:'shell',isl:'cherepakha',name:'Плід Панцира',type:'Трансформація',tier:'Грізний',as:'shield',desc:'Спина вкривається панциром велетенської черепахи: тримає удар за всю команду.'},
 {id:'pepper',isl:'vulkan',name:'Плід Перцю',type:'Особливий',tier:'Корисний',as:'dmg',desc:'Видихає пекучий перцевий жар. Вороги плачуть, власник теж.'},
 {id:'polite',isl:'dzvony',name:'Плід Ввічливості',type:'Особливий',tier:'Марний',as:'none',desc:'Кожен, хто б\'є власника, мусить вибачитися. Б\'є все одно.'},
 {id:'syrup',isl:'snizhna',name:'Плід Патоки',type:'Особливий',tier:'Грізний',as:'stun',desc:'Повітря довкола стає густим, як патока: вороги рухаються, мов уві сні.'},
 {id:'flash',isl:'arena',name:'Плід Блискавичного Кроку',type:'Особливий',tier:'Грізний',as:'crit',desc:'Короткі ривки швидші за погляд: удар приходить раніше, ніж ворог його бачить.'},
 {id:'spring',isl:'mirazh',name:'Плід Заводного Серця',type:'Особливий',tier:'Легендарний',as:'pow',desc:'Накопичує силу, як заводна пружина, і вивільняє її втричі сильнішою.'},
 {id:'deep',isl:'bezodnya',name:'Плід Глибини',type:'Стихійний',tier:'Міфічний',as:'dmg',desc:'Носить у собі тиск морської безодні й розчавлює все на шляху.'}];
const FFid=Object.fromEntries(FF.map(f=>[f.id,f]));
const TMULT={'Марний':.5,'Слабкий':1.1,'Корисний':1.25,'Грізний':1.5,'Легендарний':1.8,'Міфічний':2.2};
const crewFruit=c=>c.fruit||(inv.given&&inv.given[c.id]&&FFid[inv.given[c.id]])||null;


/* battle helpers: artifacts, crew assist */
async function useArt(id){const st=BT,a=ART[id];if(!st||st.busy||st.over||st.artUsed||!((inv.items||{})[id]>0))return;const e=a.e;
  st.artUsed=true;st.showArt=false;st.busy=true;buttons();const used=st.final;say(a.n+'! '+a.d+(used?'':' (Тренування: артефакт не витрачено.)'));
  const h=e.heal?Math.round(st.pmax*e.heal*(st.en.mech==='drain'?.5:1)):0;
  if(e.shield)st.shield=(st.shield||0)+e.shield;if(e.stun)(st.stw=1,st.stun=Math.max(st.stun,e.stun));if(e.dodge)st.dodge=Math.max(st.dodge||0,e.dodge);
  if(e.regen){st.regen=e.regen;st.regenN=3}if(e.pow)st.pow*=1+e.pow;if(e.reset)for(const k in st.cd)if(st.cd[k]<50)st.cd[k]=0;
  if(e.crit&&!e.dmg)st.crit=true;if(e.decoy)st.clone=1;
  if(h)st.php=Math.min(st.pmax,st.php+h);
  if(used)saveInv(n=>{n.items[id]--;if(n.items[id]<=0)delete n.items[id]});
  elmSrc(st,elmArt(id));let hitN=0;const hit=()=>{if(hitN)return null;hitN=1;return dmgE(Math.round(e.dmg*st.pow),!!e.pierce)};
  await show(st,'art',{n:a.n,g:a.g,c:RAR[a.r].col,e,v:h||0,hit:e.dmg?hit:null});if(BT!==st)return;
  if(e.dmg&&!hitN)st.v.flat(hit());if(e.crit)st.crit=true;
  hud();if(!st.dummy&&st.ehp<=0)return win();await elmOut(st);await foeBroke(st);if(BT!==st)return;st.busy=false;buttons()}
// what a friend does this time: his fruit opens its powers with friendship, a friend without a fruit has a deed of his own
// a real deed of today or yesterday inspires the friend who loves such deeds: he is stronger and does not need a rest
const elmOn=()=>typeof ELM!=='undefined',elmMate=c=>elmOn()?ELM.mate(c.id,crewFruit(c)):null,elmArt=id=>elmOn()&&ELM.ART[id]||null;
const ZEAL=1.25,zeal=(st,id)=>st&&st.zl&&st.zl[id]||null;
const MBOND=.08,mateM=(st,c,f)=>(f?TMULT[f.tier]||1:1)*(1+MBOND*(c.joined?bondLv(c.id):0))*(1+.1*(st?frk(st,'g4'):0))*(zeal(st,c.id)?ZEAL:1);
function matePower(st,c,n){const f=crewFruit(c),m=mateM(st,c,f);if(f&&MATES.has(f.name)){const l=bondLv(c.id),L=[0,1,2].filter(j=>l>=CFNEED[j]);return MATES.power(f.name,L[n%L.length],m)}return MATES.power('@'+c.id,0,m)||MATES.power('@taras',0,m)}
// who can be called and what each would do now: a friend shows his powers one after another. Who has just helped rests once, an inspired friend does not
const crewOf=st=>st.crewO==null?st.crewO=Math.floor(Math.random()*120):st.crewO;
const crewCan=st=>{const L=(world&&world.crew||[]).filter(c=>c.joined);return L.map((c,j)=>{const z=zeal(st,c.id);return{c,z,P:matePower(st,c,crewOf(st)+j+((st.cn||{})[c.id]||0)),rest:L.length>1&&st.crewL===c.id&&!z}})};
// a friend does his deed: every blow lands once, whatever happens to the picture
async function mateDeed(st,id,P,o={}){const X=MATES.cast(st,P,{crew:o.crew||(world&&world.crew||[]).filter(c=>c.joined).length}),fx=()=>{const h=X.fx();if(h)st.v.heal(h);return h};
  say(o.say||P.n+(/[!?…]$/.test(P.n)?' ':'! ')+P.d);await show(st,'deed',id,{P,n:X.n,hit:()=>X.hit(),fx,cut:o.cut,u:P.ult,sub:o.sub,c:faceCol(id)});if(BT!==st)return false;while(X.left()>0&&BT===st)st.v.flat(X.hit());fx();hud();return BT===st}
async function crewAssist(id){const st=BT;if(!st||st.busy||st.over||(st.cd.crew||0)>0)return;const L=crewCan(st),q=id?L.find(q=>q.c.id===id):L.find(q=>!q.rest);if(!q||q.rest)return;const{c,P}=q,nm=nm1(c),ft=!(st.seenM||(st.seenM={}))[P.ic];st.seenM[P.ic]=1;
  st.crewI++;(st.cn=st.cn||{})[c.id]=(st.cn[c.id]||0)+1;st.crewL=c.id;st.showCrew=false;st.cd.crew=st.mt.crewf>0?1:frk(st,'g4')>1?2:3;st.busy=true;buttons();(st.asd=st.asd||{})[c.id]=1;elmSrc(st,elmMate(c));
  if(!(await mateDeed(st,c.id,P,{cut:ft,sub:nm,say:nm+': «'+P.n+'». '+MATES.rule(P.R,st.pow).map(x=>x[0]).join('. ')+'.'})))return;
  if(!st.dummy&&st.ehp<=0)return win();await elmOut(st);await foeBroke(st);if(BT!==st)return;st.busy=false;buttons()}

/* ---------- story layer: ancient stones, special places, sea events, choices, great wars ---------- */
const STONES=[
 {id:'kompas',isl:'kompas',t:'«Той, хто прочитає всі дев\'ять каменів, знайде Скарб, що лежить за останньою сторінкою.»'},
 {id:'tuman',isl:'tuman',t:'«Перша Мова була мовою моря. Вітер пам\'ятає кожне слово.»'},
 {id:'c_tidvar',crown:'tidvar',t:'«Перший камінь, що виріс із коралу, пам\'ятає: колись морем правили шестеро.»'},
 {id:'dzvony',isl:'dzvony',t:'«Сто років тому п\'ятеро правителів поділили море. Шостого вони стерли з історії.»'},
 {id:'c_selva',crown:'selva',t:'«Шостий не мав плоду. Його силою була Мрія, і моря слухали його.»'},
 {id:'c_kassian',crown:'kassian',t:'«Скарб не можна взяти силою. Його можна лише заслужити.»'},
 {id:'c_grim',crown:'grim',t:'«Корони бояться дня, коли хтось знову назве себе Королем Піратів.»'},
 {id:'c_nok',crown:'nok',t:'«Нок вирвав цю сторінку з історії світу. Але камінь не горить.»'},
 {id:'bezodnya',isl:'bezodnya',t:'«Шлях до Скарбу відкриється тому, хто пройде від Тихого Причалу до Краю Карти, не зрікшись мрії.»'}];
const stoneWhere=x=>x.isl?'у скрині острова «'+(((world&&world.islands)||[]).find(i=>i.id===x.isl)||{}).name+'»':'у Корони: '+(((world&&world.crowns)||[]).find(k=>k.id===x.crown)||{name:'?'}).name+'. Переможи її в бою';
/* ================= the great world: where everything lies =================
   The map is 3600 x 1800 miles. Islands keep their story in the database, their place on the map is here. */
const GW=3600,GH=1800,GY=900,RID=[1180,2400];
const GEOPOS={prychal:[165,1640],koral:[440,1470],bochky:[620,1665],rynok:[850,1412],kompas:[1000,1625],cherepakha:[1035,1275],tuman:[735,965],kistyana:[330,520],kuznya:[860,410],
 vulkan:[1420,1245],dzvony:[1765,1465],snizhna:[2140,1330],shpytal:[1905,930],skhody:[2165,470],
 arena:[2645,1180],pustelya:[2965,1445],fortetsya:[3330,1235],mirazh:[3015,905],sad:[2690,520],bezodnya:[3080,250],kray:[3450,570],
 tidvar:[420,1205],grim:[335,185],kassian:[1500,245],selva:[1490,1650],nok:[3400,170],svoboda:[3310,1610],clock:[400,860]};
const HOMEPOS={x:125,y:1350};
// small wild islands: nobody lives there, but each hides something. u - from what bounty, k - what stands there
const WILD=[
 {id:'chobit',n:'Острів Лівих Чобіт',u:1e6,x:290,y:1722,k:'boots',d:'Хвилі зносять сюди всі загублені ліві чоботи світу. Правого тут не бачив ніхто й ніколи.'},
 {id:'pianino',n:'Острів Розстроєного Піаніно',u:1.5e6,x:195,y:1492,k:'piano',d:'Піаніно виросло просто зі скелі. Кожна хвиля натискає на клавіші, і щоразу не на ті.'},
 {id:'chaynyk',n:'Чайник Велетня',u:2.5e6,x:105,y:1180,k:'teapot',d:'Гора у формі чайника. О п\'ятій вечора з носика йде пара, і всі кораблі навколо стишують хід.'},
 {id:'choven',n:'Село Перевернутих Човнів',u:3.5e6,x:660,y:1526,k:'boats',d:'Тут живуть у човнах, перевернутих догори дном. Дах протікає лише тоді, коли море справді сердите.'},
 {id:'syr',n:'Дірявий Атол',u:7e6,x:810,y:1715,k:'cheese',d:'Жовті скелі з круглими дірками. Моряки сотню років сперечаються, хто з\'їв решту острова.'},
 {id:'zmii',n:'Острів Повітряних Зміїв',u:10e6,x:832,y:1172,k:'kites',d:'Тисяча зміїв на нитках. Острів такий легкий, що в сильний вітер його тримають усім селом.'},
 {id:'mlyny',n:'Мис Сонних Млинів',u:12e6,x:468,y:1716,k:'mills',d:'Млини тут крутяться тільки тоді, коли на них ніхто не дивиться.'},
 {id:'kavun',n:'Кавунова Скеля',u:20e6,x:1055,y:1445,k:'melon',d:'Велетенський скам\'янілий кавун. Раз на сто років він тріскає, і весь океан пахне літом.'},
 {id:'mayak',n:'Північний Маяк',u:25e6,x:150,y:660,k:'light',d:'Маяк на краю Крижаного моря. Доглядача давно немає, але вогонь щоночі хтось запалює.'},
 {id:'kniha',n:'Острів Незакінченої Книги',u:28e6,x:135,y:915,k:'book',d:'Скелі складені сторінками. Остання порожня, і щоранку на ній з\'являється одне нове слово.'},
 {id:'lihtar',n:'Острів Паперових Ліхтарів',u:32e6,x:960,y:1090,k:'lanterns',d:'Кожен ліхтар запалив той, хто пообіцяв повернутися. Деякі горять уже триста років.'},
 {id:'snihovyk',n:'Сніговик-Адмірал',u:38e6,x:600,y:590,k:'snowman',d:'Патруль колись зліпив сніговика й віддав йому честь. Відтоді сніговик щороку отримує підвищення.'},
 {id:'byvni',n:'Бивнева Бухта',u:45e6,x:580,y:190,k:'tusks',d:'З льоду стирчать бивні звіра, більшого за будь-який корабель. На щастя, він спить.'},
 {id:'hoydalka',n:'Гойдалка Велетня',u:50e6,x:560,y:1070,k:'swing',d:'Між двома скелями висить гойдалка завбільшки з корабель. Хто її повісив, краще не питати.'},
 {id:'kryga',n:'Галеон у Кризі',u:55e6,x:110,y:330,k:'icewreck',d:'Старий галеон замерз посеред хвилі. У каюті капітана й досі стоїть тепла кава.'},
 {id:'organ',n:'Крижаний Орган',u:65e6,x:830,y:125,k:'organ',d:'Вітер грає на бурульках завтовшки з щоглу. Кити припливають слухати й ніколи не аплодують.'},
 {id:'kladovyshche',n:'Кладовище Вітрил',u:70e6,x:240,y:1065,k:'wrecks',d:'У Німих Водах немає вітру. Сто кораблів стоять тут і досі чекають на перший порив.'},
 {id:'siaivo',n:'Клітка для Сяйва',u:85e6,x:1055,y:600,k:'aurora',d:'Хтось спіймав шматок полярного сяйва й посадив у клітку. Дверцята давно відчинені, але воно звикло.'},
 {id:'magnit',n:'Магнітна Гора',u:100e6,x:1615,y:1120,k:'magnet',d:'До неї летять цвяхи, ложки й чужі шаблі. Тримай ґудзики.'},
 {id:'burshtyn',n:'Бурштинова Заводь',u:105e6,x:1315,y:1475,k:'amber',d:'У бурштині застигли хвиля, чайка і чийсь капелюх. Усе це й досі трохи рухається.'},
 {id:'hrib',n:'Острів Синіх Грибів',u:120e6,x:1640,y:680,k:'shrooms',d:'Гриби світяться, коли поруч кажуть правду. Торговці оминають острів десятою дорогою.'},
 {id:'plyashky',n:'Острів Грому в Пляшках',u:130e6,x:1395,y:830,k:'bottles',d:'Місцеві збирають блискавки в пляшки й продають їх замість свічок. Відкривати обережно.'},
 {id:'vulyky',n:'Вулики-Вежі',u:140e6,x:1720,y:1280,k:'hives',d:'Бджоли тут завбільшки з чайку і дуже ввічливі. Медом платять морякам за гарні новини.'},
 {id:'yakori',n:'Ліс Якорів',u:155e6,x:2265,y:1590,k:'anchors',d:'Якорі проросли в пісок і пустили листя. Восени з них падають ланки.'},
 {id:'muzyky',n:'Острів Співучих Каменів',u:160e6,x:1775,y:1700,k:'stones',d:'Вітер грає на каменях стару пісню. Хто дослухає до кінця, згадає те, що давно забув.'},
 {id:'kyty',n:'Місто на Китах',u:175e6,x:1640,y:880,k:'whale',d:'Будинки стоять на спинах китів. Щоранку місто прокидається в новому місці.'},
 {id:'karusel',n:'Карусель Припливів',u:190e6,x:1935,y:1185,k:'carousel',d:'Карусель крутить приплив. Дерев\'яні морські коні щоночі міняються місцями.'},
 {id:'tsyrk',n:'Плавучий Цирк',u:205e6,x:1650,y:460,k:'circus',d:'Цирк без глядачів дає виставу щовечора. Клоун каже, що репетиція трохи затяглася.'},
 {id:'vechir',n:'Острів Вічного Вечора',u:215e6,x:1330,y:110,k:'dusk',d:'Сонце тут завмерло над обрієм. Ніхто не старіє, але ніхто й не дочекався ранку.'},
 {id:'parasoli',n:'Місто Парасоль',u:230e6,x:1910,y:420,k:'umbrellas',d:'Дощ не вщухає тут із заснування міста. Замість дахів у будинків парасолі.'},
 {id:'shahy',n:'Недограна Партія',u:270e6,x:1345,y:520,k:'chess',d:'Дві скелі грають у шахи вже сто років. Білі думають над ходом.'},
 {id:'bazar',n:'Підводний Базар',u:290e6,x:2120,y:745,k:'dome',d:'Під скляним куполом на дні торгують перлинами, секретами й свіжим повітрям.'},
 {id:'pisok',n:'Пісочний Годинник',u:310e6,x:2065,y:160,k:'hourglass',d:'Коли пісок добіжить до кінця, острів перевертається. Краще стояти посередині.'},
 {id:'hmary',n:'Хмарна Пристань',u:325e6,x:2265,y:235,k:'cloud',d:'Пристань на прив\'язаній хмарі. Швартові канати тут кидають угору.'},
 {id:'nytka',n:'Клубок Долі',u:420e6,x:3480,y:1420,k:'yarn',d:'Острів змотано з однієї нитки. Кажуть, другий її кінець прив\'язаний до твого корабля.'},
 {id:'sontsia',n:'Острів Двох Сонць',u:460e6,x:2770,y:960,k:'suns',d:'Друге сонце маленьке й вередливе: воно сходить тільки для тих, хто прокинувся раніше за перше.'},
 {id:'ryba',n:'Риба, що З\'їла Село',u:480e6,x:2560,y:770,k:'bigfish',d:'Село живе в роті старої риби. Рівно опівдні вона позіхає, і тоді в усіх світло.'},
 {id:'sil',n:'Дзеркальні Солончаки',u:600e6,x:2860,y:1700,k:'mirror',d:'Сіль відбиває небо так чисто, що можна вийти з корабля просто в хмари.'},
 {id:'ravlyk',n:'Вежа-Равлик',u:650e6,x:2560,y:1700,k:'snail',d:'Вежа повзе берегом, один крок за рік. Мешканці вже тричі бачили море з іншого вікна.'},
 {id:'veletni',n:'Сад Кам\'яних Велетнів',u:850e6,x:2880,y:350,k:'giants',d:'Велетні присіли перепочити й заросли мохом. Один із них зовсім недавно змінив позу.'},
 {id:'oko',n:'Око Моря',u:900e6,x:3190,y:1050,k:'eye',d:'Кругла лагуна дивиться в небо й кліпає раз на сто років. Ти якраз вчасно.'},
 {id:'palats',n:'Затонулий Палац',u:1100e6,x:2530,y:240,k:'palace',d:'Відплив показує вежі, приплив ховає. Господарі виносять на дах килими сушитися.'},
 {id:'chas',n:'Острів Зворотного Часу',u:1250e6,x:2890,y:705,k:'clock',d:'Водоспад тече вгору, дим повертається в люльку, а сивий боцман знову вчиться ходити.'},
 {id:'derevo',n:'Дерево Всіх Вітрів',u:1400e6,x:2790,y:120,k:'tree',d:'На його гілках сплять вітри. Північний хропе.'},
 {id:'mist',n:'Міст без Берегів',u:1700e6,x:3250,y:720,k:'bridge',d:'Міст починається в морі й закінчується в морі. Посередині продають пиріжки.'},
 {id:'ryf',n:'Кришталевий Риф',u:1800e6,x:3090,y:1610,k:'crystal',d:'Риф росте з пісень китів. Удар веслом по ньому чути за три моря.'},
 {id:'zirky',n:'Острів Упалих Зірок',u:2000e6,x:3270,y:420,k:'stars',d:'Зірки падають сюди й не згасають. Удень їх можна гріти в долонях, увечері вони просяться додому.'},
 {id:'poshta',n:'Остання Пошта',u:2600e6,x:3480,y:1075,k:'post',d:'Тут зберігають листи тим, хто ще не повернувся. Один підписаний твоїм іменем.'}];
const WILDid=Object.fromEntries(WILD.map(w=>[w.id,w]));
const SEAS=[['Світанкове море',560,1364,''],['Крижане море',440,378,''],['Сутінкове море',1815,322,''],['Бурштинове море',1575,1388,''],['Новий Обрій',3150,602,''],['Гирло Течії',905,838,'st'],['Велика Течія',1500,1002,'st'],['Велика Течія',2670,888,'st'],['Німі Води',330,748,'mu'],['Німі Води',760,1078,'mu'],['Німі Води',1880,706,'mu'],['Німі Води',2090,1098,'mu']];
const GATE={id:'gate',n:'Брама Течії',u:95e6,x:1180,y:900,d:'Єдиний прохід крізь перший Хребет Світу. Два кам\'яні сторожі пропускають лише тих, чиє ім\'я вже знають моря.'};
const GATE2={id:'gate2',n:'Сонячна Брама',u:3.6e8,x:2400,y:900,d:'Ворота другого Хребта. Ззовні на них немає ні замка, ні ручки: вони відчиняються тільки зсередини, від світла, якого тут ніколи не було.'};
const WELL={id:'well',n:'Колодязь Світу',u:3.3e8,x:2275,y:905,d:'Кругла діра посеред моря. Вода падає в неї з усіх боків і ніколи не наповнює. Моряки кажуть, що на дні лежить друге небо.'};
// forts of the Patrol and the two passes: who waits there, what the victory brings, what the newspaper says. w: [name, title, look, second person]
const FORTS=[
 {id:'f1',fort:1,f:[.6,1.3],n:'Форт Мокра Чайка',u:12e6,x:640,y:1235,seal:'Мокра печатка',sum:1e6,loot:[800,4,'r'],ar:['fort','rain'],d:'Над фортом завжди дощить: хмара ходить за його капітаном, як собака. Звідси Патруль стежить за всім Світанковим морем.',
  w:[['Дощова Варта','мокрі, але вірні','vdosch','vdosch'],['Капітан Феліція Дрізд','комендант форту Мокра Чайка','felitsia']],after:'Форт Мокра Чайка впав! Дощ над ним уперше за вісім років скінчився.'},
 {id:'f2',fort:1,f:[.67,1.6],n:'Форт Білий Зуб',u:45e6,x:1035,y:185,seal:'Крижана печатка',sum:3e6,loot:[1500,6,'r'],ar:['snow','day'],d:'Фортеця, вирубана в айсбергу. Щозими вона відпливає на милю, і щовесни її тягнуть назад канатами.',
  w:[['Крижана Застава','варта айсберга','vkryga','vkryga'],['Капітан Оскар Моржен','комендант форту Білий Зуб','oskar']],after:'Форт Білий Зуб спустив прапор. Капітан Моржен каже, що давно хотів у відпустку.'},
 {id:'f3',fort:1,f:[.78,1.7,1.4],n:'Форт Золота Сіть',u:160e6,x:2040,y:1640,seal:'Золота печатка',sum:10e6,loot:[3000,10,'e'],ar:['port','dusk'],d:'Митниця Бурштинового моря. Тут рахують кожну монету, і чомусь половини завжди бракує.',
  w:[['Митники Золотої Сіті','рахують навіть удари','vmyto','vmyto'],['Капітан Аврелій Шовк','комендант форту Золота Сіть','avreliy']],after:'Форт Золота Сіть узято! У підвалі знайшли всі монети, яких роками бракувало.'},
 {id:'f4',fort:1,f:[.8,1.7,1.4],n:'Форт Останній Промінь',u:240e6,x:1830,y:180,seal:'Печатка світла',sum:14e6,loot:[3500,12,'e'],ar:['fort','night'],d:'Останній вогонь перед темрявою. Його промінь не рятує кораблі, а вистежує їх.',
  w:[['Нічний Дозор','бачать у темряві','vnich','vnich'],['Капітан Меланія Присмерк','комендант форту Останній Промінь','melania']],after:'Форт Останній Промінь згас. Кораблі в Сутінковому морі знову ходять без страху.'},
 {id:'f5',fort:1,f:[.73,1],n:'Форт Залізна Хвиля',u:600e6,x:2600,y:1490,seal:'Залізна печатка',sum:30e6,loot:[7000,20,'e'],ar:['fort','storm',{c:'#7c8698'}],d:'Стіни скуто з якорів потоплених піратів. Кажуть, для твого вже лишили місце.',
  w:[['Якірна Рота','заліза більше, ніж людей','vankor','vankor'],['Комодор Ізольда Криця','комендант форту Залізна Хвиля','izolda']],after:'Форт Залізна Хвиля взято! Якорі потоплених кораблів повернули родинам моряків.'},
 {id:'f6',fort:1,f:[.9,1.7,1.5,.08],n:'Форт Край Закону',u:1200e6,x:3370,y:880,seal:'Остання печатка',sum:50e6,loot:[11000,28,'l'],ar:['fort','dusk',{c:'#5a5266'}],d:'Останній форт на краю світу. Далі закони Патруля не діють, тож тут їх читають двічі.',
  w:[['Варта Суду','читають вирок уголос','vsud','vsud'],['Віцеадмірал Северин Вирок','комендант форту Край Закону','severyn']],after:'Форт Край Закону впав. Останню печатку Патруля зірвано, далі лише вільне море.'}];
const SG1={id:'g1',f:[.83,1.7,1.4],n:GATE.n,u:GATE.u,x:GATE.x,y:GATE.y,need:['f1','f2'],sum:6e6,loot:[2500,10,'e'],ar:['fort','dusk',{c:'#d8bca6'}],
  w:[['Варта Брами','ті, хто не відступає','vbrama','vbrama'],['Ярина Ключ і Богдан Замок','хранителі Брами Течії','yaryna','bohdan']],after:'Браму Течії відчинено! Корабель під піратським прапором пройшов крізь Хребет Світу без дозволу Патруля.'};
const SWELL={id:'well',f:[.74,1.7,1.4],n:WELL.n,u:WELL.u,x:WELL.x,y:WELL.y,need:['f3','f4'],sum:20e6,loot:[5000,16,'e'],ar:['deck','storm'],
  w:[['Варта Колодязя','остання застава над безоднею','vkolo','vkolo'],['Віцеадмірал Домініка Кремінь','якірні кулаки Патруля','kremin'],['Адмірал Корвін «Чорний Якір»','той, хто стереже Колодязь','korvin']],after:'Колодязь Світу більше не охороняють. Адмірал Корвін відступив і вперше за двадцять років зняв капелюха.'};
const SG2={id:'g2',f:[.84,1.7,1.5,.12],n:'Донна Брама',u:WELL.u,x:GATE2.x,y:GATE2.y,need:[],lamp:3,sum:25e6,loot:[7000,20,'e'],ar:['grotto','deep'],
  w:[['Братчики Мідного','водолази, які не знають страху','vmid','vmid'],['Прохор Мідний','страж Донної Брами','prokhor']],after:'Сонячна Брама розчахнулася зсередини! Світло з-під моря пробило другий хребет наскрізь, і на тому боці вже видно перший піратський прапор.'};
const SIEGE=Object.fromEntries([...FORTS,SG1,SWELL,SG2].map(q=>[q.id,q]));
// the lamps of the city under the Well: each burns with a real deed of the captain
const lampN=()=>Object.keys((inv.deep&&inv.deep.lamps)||{}).length;
const fortWon=q=>!!(inv.forts&&inv.forts[q.id]);
// gives every island its place; the text and the order stay as they are saved
function placeWorld(w){if(!w)return w;const at=L=>Array.isArray(L)?L.map(s=>{const p=GEOPOS[s.id];return p?{...s,x:p[0],y:p[1]}:s}):L;return{...w,islands:at(w.islands),crowns:at(w.crowns)}}
const ridgeX=(i,y)=>RID[i]+26*Math.sin(y*.011+i*2)+12*Math.sin(y*.031+i);
// name of the sea at a point
function seaAt(x,y){if(x>=ridgeX(1,y))return'Новий Обрій';const n=y<690,s=y>1110;if(!n&&!s){if(y>=780&&y<=1020)return x<ridgeX(0,y)?'Гирло Течії':'Велика Течія';return'Німі Води'}return x<ridgeX(0,y)?(n?'Крижане море':'Світанкове море'):(n?'Сутінкове море':'Бурштинове море')}
// the captain's road through the world: islands plus the gate
function routePts(){const L=[];(world&&world.islands||[]).forEach((s,i)=>{if(s.id==='vulkan')L.push({x:GATE.x,y:GATE.y,g:1,u:GATE.u});if(s.id==='arena')L.push({x:GATE2.x,y:GATE2.y,g:2,u:GATE2.u});L.push({x:+s.x,y:+s.y,i,s,u:+s.unlock||0})});return L}
function bend(a,b){const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,k=Math.min(60,l*.16)*(dx+dy>0?-1:1);return[(a.x+b.x)/2-dy/l*k,(a.y+b.y)/2+dx/l*k]}
const quad=(a,c,b,t)=>[(1-t)*(1-t)*a.x+2*t*(1-t)*c[0]+t*t*b.x,(1-t)*(1-t)*a.y+2*t*(1-t)*c[1]+t*t*b.y];
// how far a captain with this bounty has sailed
function voyStat(v){const R=routePts();if(!R.length)return{mi:0,all:0,c:0,n:0,x:165,y:1640,sea:'Світанкове море',rank:''};let k=0,mi=0,all=0;R.forEach((p,i)=>{if(v>=p.u)k=i});const len=[];for(let i=0;i<R.length-1;i++){const l=Math.hypot(R[i+1].x-R[i].x,R[i+1].y-R[i].y);len.push(l);all+=l;if(i<k)mi+=l}
 const a=R[k],b=R[k+1];let f=0,x=a.x,y=a.y;if(b){f=Math.max(0,Math.min(1,(v-a.u)/Math.max(1,b.u-a.u)));mi+=len[k]*f;const p=quad(a,bend(a,b),b,f);x=p[0];y=p[1]}
 const c=R.slice(0,k+1).filter(p=>!p.g).length;return{mi:Math.round(mi),all:Math.round(all),c,n:R.filter(p=>!p.g).length,f,k,x,y,a,b,isle:(R.slice(0,k+1).filter(p=>!p.g).pop()||R[0]).s.name,sea:v>=3e9?'Край Карти':seaAt(x,y),rank:SAILR.reduce((r,q)=>c>=q[0]?q[1]:r,'')}}
const SAILR=[[0,'Прибережний плавець'],[3,'Юнга далеких вод'],[6,'Мореплавець'],[9,'Керманич'],[10,'Той, хто пройшов Браму'],[14,'Підкорювач Хребта'],[17,'Вовк Нового Обрію'],[20,'Той, хто бачить край'],[21,'Володар Краю Карти']];
// map squares opened by the ship: its whole wake along the Great Way and everything found on free voyages
const SECX=12,SECY=6,secOf=(x,y)=>Math.max(0,Math.min(SECX-1,Math.floor(x/(GW/SECX))))+SECX*Math.max(0,Math.min(SECY-1,Math.floor(y/(GH/SECY)))),secName=k=>'АБВГДЕЖЗИКЛМ'[k%SECX]+(Math.floor(k/SECX)+1);
function seenSecs(){const S=new Set(Object.keys(inv.seen||{}).map(Number));const R=routePts(),st=voyStat(reach());for(let i=0;i<=st.k&&i<R.length;i++){const a=R[i],b=R[i+1],to=!b?0:i<st.k?1:st.f;for(let q=0;q<=to;q+=.1){const p=b?quad(a,bend(a,b),b,q):[a.x,a.y];S.add(secOf(p[0],p[1]))}}S.add(secOf(st.x,st.y));S.add(secOf(HOMEPOS.x,HOMEPOS.y));return S}
const PLACES=[{id:'svoboda',g:'⚑',name:'Острів Вільного Ранку',short:'Вільний Ранок',x:850,y:58,unlock:0,need:'liberation',desc:'Колишній Острів Кайданів. Ти визволив його у великій війні, і тепер тут майорить твій прапор. Люди острова завжди нагодують твою команду і сховають від Патруля.',task:'Раз на тиждень зроби щось для людей поруч: допоможи, навчи, підтримай. Острів пам\'ятає добро.'},{id:'clock',g:'⧗',name:'Острів Повільного Годинника',short:'Повільний Годинник',x:410,y:172,unlock:3e7,desc:'Тут один день триває як рік. Пірати, що виходять звідси, повертаються мудрішими, а дехто — сивим.',task:'Один день повного фокусу: 8 годин глибокої роботи без телефону й соцмереж. За такий день Claude нарахує нагороду як за тиждень.'}];
const EVENTS=[
 {n:'Штиль',d:'Море гладке, як скло. Спокійний день: скрині без змін.'},
 {n:'Дощ із риби',d:'З неба падає риба! Скриня дня сьогодні дає на 50% більше золота.',gold:1.5},
 {n:'Шторм-примара',d:'Небо чорне з самого ранку. Вороги в боях сильніші на 15%, але скриня дня щедріша вдвічі.',gold:2,enemy:1.15},
 {n:'Корабель-привид',d:'З туману випливає корабель без екіпажу. Його трюм повний перлин.',fight:{name:'Капітан-Привид «Ніхто»',title:'Корабель-привид',kind:'person',unlock:5e6,loot:{gold:400,pearls:4}}},
 {n:'Кит-острів',d:'Те, що здавалося островом, розплющило око. На його спині знайдено артефакт.',gift:'c'},
 {n:'Туман Тиші',d:'Густий туман глушить звуки. Ідеальний день для Плоду Міражу: ухилення в боях вище.',mist:1},
 {n:'Шлюпка в шторм',d:'Рибалка Остап тоне разом зі своєю шлюпкою. Врятувати його — значить витратити час і припаси.',help:{id:'ostap',gold:150}},
 {n:'Розбитий бриг картографів',d:'Картографка Мія сидить на уламках і притискає до грудей мокрі карти.',help:{id:'miya',gold:200}},
 {n:'Корабел на мілині',d:'Старий корабел Гнат застряг на мілині. Щоб полагодити корпус, йому потрібні перлини.',help:{id:'hnat',pearls:2}},
 {n:'Морський Вир',d:'Біля корабля крутиться вир. Хто пройде його край, знайде старий скарб.',fight:{name:'Вартовий Виру',title:'Морська подія',kind:'jelly',unlock:3e6,loot:{gold:300,pearls:2}}}];
EVENTS.push(
 {n:'Кракен «Стара Пащека»',fx:'kraken',d:'Із глибини піднімаються щупальця завтовшки з щоглу. Кракен обвив корму і тягне корабель на дно!',fight:{name:'Кракен «Стара Пащека»',title:'Морське чудовисько',kind:'kraken',unlock:2e7,loot:{gold:600,pearls:5,items:['tooth']}}},
 {n:'Кексовий дощ',fx:'cupcake',d:'З рожевої хмари падають теплі кекси з кремом. Команда наїлася досхочу.',hp:1.15},
 {n:'Морський Король',fx:'serpent',d:'Велетенський морський змій, довший за острів, перетинає курс. Він голодний.',fight:{name:'Морський Король «Довгий Голод»',title:'Морське чудовисько',kind:'serpent',unlock:6e7,loot:{gold:900,pearls:6}}},
 {n:'Дощ, що падає вгору',fx:'updrain',d:'Краплі відриваються від моря й летять у небо. Вороги збиті з пантелику: ухилення в боях вище.',mist:1},
 {n:'Морське сяйво',fx:'aurora',d:'Уночі море засяяло зеленим і фіолетовим. На поверхню спливли перлини.',giftP:3},
 {n:'Гроза з кульових блискавок',fx:'storm',d:'Блискавки котяться по хвилях, як кулі. Вороги сильніші на 15%, але скриня дня щедріша в півтора раза.',enemy:1.15,gold:1.5},
 {n:'Пляшка з листом',fx:'bottle',d:'Хвиля принесла пляшку. Усередині мапа з хрестиком і щось важке.',gift:'r'},
 {n:'Корабель-двійник',fx:'ghost',d:'Назустріч пливе корабель, точнісінько як твій. На носі стоїш... ти сам, тільки з червоними очима.',fight:{name:'Темний Двійник',title:'Морська подія',kind:'person',unlock:1e7,loot:{gold:500,pearls:3}}},
 {n:'Бульбашкове море',fx:'bubble',d:'Море вкрилося велетенськими бульбашками. У кожній щось сховано. Скриня дня дає на 30% більше золота.',gold:1.3},
 {n:'Острів, що ходить',fx:'turtle',merchant:1,d:'Гігантська черепаха з лісом на панцирі. На ній живе мандрівний торговець, і сьогодні він щедрий.',gift:'e'});
function seaEvent(){return EVENTS[hashS('sea'+todayKey())%EVENTS.length]}
const CHOICES=[
 {id:'stowaway',u:2e6,t:'Юнга-втікач',d:'У трюмі знайшовся хлопчик, що втік від Морського Патруля. Він благає не видавати його.',o:[{k:'hide',l:'Сховати',r:'Хлопчика звуть Тимко. Він віддячив двома Димовими Бомбами і пообіцяв: «Я колись поверну борг».',items:{smoke:2},rel:{yunga:{v:2,debt:1,why:'Ти сховав його від Патруля'}}},{k:'give',l:'Видати Патрулю',r:'Патруль заплатив 300 золота. Хлопчик, якого звуть Тимко, кричав, що ніколи цього не забуде.',gold:300,rel:{yunga:{v:-2,why:'Ти видав його Патрулю'}}}]},
 {id:'damir',u:2e7,t:'Пропозиція Даміра',d:'Дамір «Перший Світанок», що теж мріє стати Королем Піратів, пропонує тимчасовий союз проти мисливиці Ірми.',o:[{k:'ally',l:'Потиснути руку',r:'Дамір запам\'ятає це. Наприкінці шляху він стане другом, а не ворогом, і може прийти на допомогу в бою з Короною.',pearls:3,rel:{damir:{v:2,debt:1,why:'Ти потиснув йому руку і бився пліч-о-пліч'}}},{k:'rival',l:'Відмовити',r:'«Тоді зустрінемося на Краю Карти», — сказав він. Його фінальний бій буде жорсткішим, а у великих боях він може стати на бік твоїх ворогів.',gold:600,rel:{damir:{v:-2,norev:1,why:'Ти відмовився від його союзу'}}}]},
 {id:'irma',u:1.5e7,t:'Поранена мисливиця',d:'Після шторму мисливиця за головами Ірма опинилася на уламках біля твого корабля. Вона поранена і не може тримати зброю.',o:[{k:'heal',l:'Вилікувати й відпустити',r:'Ірма пішла мовчки, але на прощання кинула: «Я тобі винна».',rel:{irma:{v:2,debt:1,why:'Ти вилікував її, коли міг здати'}}},{k:'sell',l:'Здати за нагороду',r:'+800 золота. Ірма втекла з в\'язниці за тиждень. Тепер вона полює на тебе вже не за гроші.',gold:800,rel:{irma:{v:-2,why:'Ти здав її Патрулю за гроші'}}}]},
 {id:'vault',u:8e7,t:'Скарбниця без охорони',d:'Скарбниця Морського Патруля лишилася без варти на одну ніч.',o:[{k:'rob',l:'Пограбувати',r:'+2000 золота. Адмірал Корвін особисто поклявся тебе знайти.',gold:2000,rel:{korvin:{v:-2,norev:1,why:'Ти пограбував скарбницю, яку він охороняв'}}},{k:'pass',l:'Пройти мимо',r:'Місто, яке тримало ці гроші, віддячило п\'ятьма перлинами і пообіцяло допомогу, коли буде найважче.',pearls:5,rel:{city:{v:2,debt:1,why:'Ти не взяв чужого, коли міг'}}}]},
 {id:'brusson',u:2.5e8,t:'Син віце-адмірала',d:'Син віце-адмірала Сталевого Бруса впав за борт просто біля твого корабля. Його батько полює на тебе.',o:[{k:'save',l:'Врятувати й повернути',r:'Сталевий Брус уперше зняв перед піратом шолом. «Борг є борг», — сказав він.',rel:{brus:{v:2,debt:1,why:'Ти врятував його сина'}}},{k:'hostage',l:'Взяти в заручники',r:'+1500 золота викупу. Брус заплатив, але тепер це для нього особисте.',gold:1500,rel:{brus:{v:-3,why:'Ти тримав його сина в заручниках'}}}]},
 {id:'refuge',u:3e8,t:'Острів просить захисту',d:'Маленький острів у володіннях Корони благає про захист. Допомогти — означає оголосити Короні війну.',o:[{k:'defend',l:'Захистити',r:'Острів вручив свою реліквію і поклявся прийти на допомогу. Корона запам\'ятала твоє ім\'я.',items:{scale:1},rel:{refuge:{v:2,debt:1,why:'Ти захистив їхній острів від Корони'}}},{k:'leave',l:'Відплисти',r:'Ти зберіг сили. Острів більше ніхто не бачив, а ті, хто вижив, не забудуть.',gold:1500,rel:{refuge:{v:-1,why:'Ти відплив, коли острів просив захисту'}}}]}];
const WARS=[
 {id:'fogwar',f:[1,1.7,1.5,.08],rec:1.2e+08,u:6e7,n:'Війна за Туманний Пояс',g:'⚓',
  why:'Три флоти мисливців за головами об\'єдналися: вони вирішили, що ти — найдорожча здобич Туманного Поясу.',
  prep:'Тиждень без жодного пропущеного дня (серія «Попутний вітер» 7 днів).',
  waves:[['Флот Ірми','мисливці за головами'],['Брати Ковадла','найманці'],['Командор Сірий Плащ','флагман мисливців','boss']],
  after:'Туманний Пояс більше не належить мисливцям. Тепер тут ходять під твоїм прапором.',
  loot:{gold:2500,pearls:8,items:['lantern']}},
 {id:'rescue',f:[.95,2.2,1.6,.16],rec:5e+08,u:2.5e8,n:'Битва біля Білої Цитаделі',g:'⛓',
  why:'У полоні Морського Патруля — {captive}. На світанку в Білій Цитаделі призначено публічну страту. Весь світ дивиться, чи прийдеш ти.',
  prep:'Чотири тижні поспіль виконати Компас тижня.',
  waves:[['Стіна Щитів','патрульна ескадра'],['Троє Віце-адміралів','еліта Патруля'],['Адмірал Корвін «Чорний Якір»','охоронець ешафоту'],['Кат Цитаделі Сайлас','Плід Ланцюга','boss']],
  after:'ЕКСТРЕНИЙ ВИПУСК! Пірати прорвали Білу Цитадель і забрали полоненого просто з ешафоту. Патруль втратив обличчя.',
  loot:{gold:5000,pearls:15,items:['heart','bell']}},
 {id:'liberation',f:[1.25,2,1.6,.15],rec:1.5e+09,u:8e8,n:'Повстання Острова Кайданів',g:'✊',
  why:'Намісниця Першої Корони, Мурена, двадцять років тримає Острів Кайданів у рабстві: люди добувають корал для Тідвара. Вони чекають лише на капітана, який першим підніме прапор.',
  prep:'Допомогти реальній людині у великій справі (переїзд, ремонт, навчання) і розповісти Claude.',
  waves:[['Коралова Варта','армія рифу'],['Наглядачі шахт','батоги і корал'],['Генерал Остеон','кістяний панцир'],['Намісниця Мурена','Плід Мурени','boss']],
  after:'Острів Кайданів вільний! Його перейменували на Острів Вільного Ранку, а на найвищій скелі тепер майорить твій прапор.',
  loot:{gold:9000,pearls:22,items:['scale','tooth']}},
 {id:'crownwar',f:[1.35,1.7,1.5,.12],rec:3.5e+09,u:2e9,n:'Війна Корон',g:'♛',
  why:'Друга Корона, Сельва, пішла війною на Першу. Море горить, а ти опинився посередині. Переможець цієї війни змінить карту світу.',
  prep:'Здати великий іспит, сертифікат або закрити великий проєкт.',
  waves:[['Авангард Коралового Колоса','жива армія рифу'],['Срібні Відьмаки','гвардія Ртутної Відьми'],['Генерал Шторм-Рогу','права рука Грімвальда'],['Сельва «Ртутна Відьма»','Друга Корона','crown:selva']],
  after:'Війна Корон скінчилася. Обидві Корони відступили, а моряки вперше назвали тебе «Шостою Короною».',
  loot:{gold:15000,pearls:35,items:['fang','crown']}},
 {id:'alliance',f:[1.36,1.75,1.5,.12],rec:5e+09,u:2.7e9,n:'Війна П\'яти Прапорів',g:'⚑',
  why:'Адмірали і Корони підписали Договір Тиші: знищити кожного, хто наважиться назвати себе Королем Піратів. Першим у їхньому списку стоїш ти.',
  prep:'Три місяці поспіль без жодного тижня бездіяльності.',
  waves:[['Флот Договору','кораблі всіх прапорів'],['Адмірал Ліра «Тиха Сирена»','Плід Сирени'],['Грімвальд «Безсмертний Шторм»','авангард Бурі','crown:grim'],['Гросадмірал Вален «Закон»','Плід Вироку','boss']],
  after:'Договір Тиші розірвано. Море знає: є капітан, якого не зупинили навіть п\'ять прапорів разом.',
  loot:{gold:25000,pearls:50,items:['eye','bpearl']}},
 {id:'lastwar',f:[1.45,1.75,1.5,.12],rec:7e+09,u:3.5e9,n:'Остання Війна за Край Карти',g:'✦',
  why:'Дев\'ять давніх каменів говорили про Шостого правителя, якого стерли з історії. Його Тінь стоїть між тобою і Скарбом. Кожен прочитаний камінь робить тебе сильнішим у цій війні.',
  prep:'Досягти однієї великої мрії-цілі, до якої йшов цілий рік.',
  waves:[['Чорнильна Армада','писарі Нока'],['Нок «Чорнопис»','П\'ята Корона','crown:nok'],['Варта Забутого Трону','стражі Шостого'],['Тінь Без Імені','стертий Шостий правитель','boss']],
  after:'Тінь розвіялась. Край Карти відкритий. Море шепоче одне ім\'я, і це ім\'я — Король Піратів.',
  loot:{gold:50000,pearls:100,items:['nomap','eye','crown']}}];
const WARid=Object.fromEntries(WARS.map(w=>[w.id,w]));
function captiveName(){const fr=Object.entries(inv.rel||{}).find(([id,r])=>r.v>0&&!PEOPLE[id]);if(fr)return nameOf(fr[0]);const c=(world&&world.crew||[]).find(c=>c.joined);return c?c.name:'твій найближчий друг'}
const warText=t=>t.replace('{captive}',captiveName());
function warAllies(){const L=[];for(const [id,r] of Object.entries(inv.rel||{}))if(r.v>0)L.push(short(id));for(const c of (world&&world.crew||[]))if(c.joined&&!L.includes(c.name.split(' «')[0]))L.push(c.name.split(' «')[0]);return L}
function warFoes(){return Object.entries(inv.rel||{}).filter(([id,r])=>r.v<=-2).map(([id])=>short(id))}
function warAllyIds(){const L=[];for(const [id,r] of Object.entries(inv.rel||{}))if(r.v>0)L.push(id);const N=L.map(short);for(const c of (world&&world.crew||[]))if(c.joined&&!N.includes(c.name.split(' «')[0]))L.push(c.id);return L}
async function warWave(st){const W=WARid[st.en.war];if(!W)return;const w=st.en.waves[st.wave||0],last=(st.wave||0)===st.en.waves.length-1;
  if(last||w[2]){st.ehp=Math.round(st.ehp*(w[2]==='boss'?1.35:1.25));st.emax=st.ehp;st.en.will=true;hud()}
  const al=st.allies||[];if(al.length){const n=Math.min(3,al.length),v=Math.round(st.emax*(.06+.02*homeLv('academy'))*n),who=[],ids=warAllyIds(),wi=[];for(let k=0;k<n;k++){const j=((st.wave||0)*3+k)%al.length;who.push(al[j]);wi.push(ids[j]||'marta')}
    say('Союзники вриваються в бій: '+who.join(', ')+'!');let d=0;const hit=()=>{if(d)return null;d=1;st.ehp-=v;hud();return{v,big:1}};await show(st,'allies',wi,{hit});if(BT===st&&!d)st.v.flat(hit())}}
// how strong a war or a siege is: the same four numbers as in FOEB
const sizeOf=q=>Array.isArray(q.f)?q.f:[q.f||1,q.f||1];
const warRatio=W=>total/(W.rec||W.u*2);
function warSetup(st,en){const W=WARid[en.war];if(!W)return;
  const m=Math.min(1.6,Math.max(.6,Math.pow(1/warRatio(W),.35))),[fh,fd,fk,fc]=sizeOf(W);st.keen0=fk||0;st.cap0=fc||0;st.ehp=Math.round(st.ehp*m*fh);st.dmin=Math.round(st.dmin*m*fd);st.dmax=Math.round(st.dmax*m*fd);
  st.allies=warAllies();const fo=warFoes();if(fo.length){st.ehp=Math.round(st.ehp*(1+.1*Math.min(3,fo.length)))}
  st.shield+=homeLv('fort');
  if(inv.prep&&inv.prep[W.id]){st.php=Math.round(st.php*1.3);st.pow*=1.15}
  if(W.id==='lastwar'){const k=Object.keys(inv.stones||{}).length;st.pow*=1+.05*k}
  st.warBase=st.ehp;
  st.warNote='На твоєму боці: '+(st.allies.length?st.allies.slice(0,6).join(', '):'лише твоя команда')+'.'+(fo.length?' Проти тебе: '+fo.join(', ')+'.':'')+(inv.prep&&inv.prep[W.id]?' Підготовку завершено: +30% здоров\'я.':'')}
function warReady(W){const pr=inv.prep&&inv.prep[W.id]?1.2:1,al=Math.min(5,warAllies().length),r=total/W.rec*pr*(1+.02*al);
  return{r,pct:Math.max(0,Math.min(100,Math.round(r*100))),v:r>=1?['go','Найкращий час! Війна буде на межі твоїх сил, але перемога реальна.']:r>=.7?['mid','Можна ризикнути: шанси десь порівну. Підготовка, артефакти й союзники схилять їх на твій бік.']:['low','Рано: шанси на перемогу малі. Краще дочекатися рекомендованої нагороди.']}}


/* ---------- sieges: a wall of mountains is passed only after a fight, and a crew storms only behind a captain who has done something real today ---------- */
const plu=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?b:c;
const siegeWon=S=>S.fort?fortWon(S):passed(S.id),fortN=()=>FORTS.filter(fortWon).length;
const deedToday=()=>entries.some(e=>(+e.amount||0)>0&&e.by!=='duel'&&isToday(e));
function siegeNeeds(S){const L=[['Нагорода '+fmt(S.u)+' беллі',total>=S.u]];if(S.u>GATE.u)L.push(['Прохід крізь Браму Течії',passed('g1')]);if(S.u>GATE2.u)L.push(['Прохід крізь Сонячну Браму',passed('g2')]);for(const id of S.need||[]){const q=SIEGE[id];L.push([q.seal+' ('+q.n+')',fortWon(q)])}if(S.lamp)L.push(['Світло трьох ліхтарів ('+lampN()+' з '+S.lamp+')',lampN()>=S.lamp]);L.push(['Хоч одна справжня справа за сьогодні',deedToday()]);return L}
// what is ready for an assault: only a deed of the day may be missing
const siegesReady=()=>Object.values(SIEGE).filter(q=>!siegeWon(q)&&(q.id!=='g2'||inv.deep)&&siegeNeeds(q).slice(0,-1).every(x=>x[1]));
function siegeShow(q){if(q.id==='g2'){isDeep()?sailOut():goDown();return}sel=q.fort?'f'+FORTS.indexOf(q):q.id==='well'?'d0':'g1';go('sea');renderWorld();setTimeout(()=>{mapSee(0,q);$('panel').scrollIntoView({behavior:reduce?'auto':'smooth',block:'nearest'})},120)}
function siegeLoot(S){const[g,p,r]=S.loot;return{gold:g,pearls:p,items:[pickArt(rng(hashS('siege'+S.id)),r)]}}
function siegeGo(S){if(!siegeWon(S)){const m=siegeNeeds(S).filter(q=>!q[1]);if(m.length){note('Команда ще не готова до штурму. Бракує: '+m.map(q=>q[0].replace(/^[А-ЯІЇЄҐ]/,c=>c.toLowerCase())).join('; ')+'.');return}}openBattle({name:S.w[0][0],title:S.w[0][1],kind:'person',unlock:S.u,waves:S.w,siege:S.id})}
function siegeSetup(st,S){const m=Math.max(.72,Math.min(1.45,Math.pow(S.u*1.15/Math.max(1,total),.35))),[fh,fd,fk,fc]=sizeOf(S);st.keen0=fk||0;st.cap0=fc||0;st.dmin=Math.round(st.dmin*m*fd);st.dmax=Math.round(st.dmax*m*fd);st.sw=S.w.length>2?[.5,.7,1.05]:[.62,1.08];st.warBase=st.ehp*m*fh;st.ehp=Math.round(st.warBase*st.sw[0])}
async function siegeSave(st){const S=SIEGE[st.en.siege],L=siegeLoot(S);L.gold=goldUp(st,L.gold);const at=new Date().toISOString();st.pendLoot=[L,'Трофеї: '+S.n];
  try{await saveInv(n=>{n.gold+=L.gold;n.pearls+=L.pearls;for(const id of L.items)n.items[id]=(n.items[id]||0)+1;const k=S.fort?'forts':'pass';n[k]={...n[k],[S.id]:at};n.seen=n.seen||{};for(const dx of[-150,0,150])for(const dy of[-150,0,150])n.seen[secOf(S.x+dx,S.y+dy)]=1});
    await db.doc('entries/win-'+Date.now()).set({title:S.fort?'Узято форт «'+S.n.replace('Форт ','')+'»':S.id==='g1'?'Відчинено Браму Течії':S.id==='g2'?'Відчинено Сонячну Браму':'Відкрито шлях до Колодязя Світу',amount:S.sum,reason:'Штурм виграно.',at,by:'duel',foe:'forts:'+S.id});say(S.after+' +'+fmt(S.sum)+' беллі, трофеї чекають після бою.')}catch(e){say('Перемога, але не вдалося зберегти: '+(e&&e.message||e))}}
// what stands between the captain and the victory: the same list on the map and at sea
function siegeBox(S,go){const L=[],won=siegeWon(S),last=S.w[S.w.length-1],row=(id,n,t)=>{const r=el('div','sgr');r.append(faceEl(id,'tf'));const b=el('div','tb');b.append(el('b',null,n),el('span',null,t));r.append(b);return r};
  if(won){L.push(row(last[2],last[0],'переможено'),el('p','mu',S.fort?'✓ Форт твій: над ним твій прапор. Кожен узятий форт додає 2% сили в боях.':'✓ Шлях вільний.'),btn('mini','Повторити бій без нагороди',()=>{if(go)go();siegeGo(S)},'swords'));return L}
  const ul=el('ul','sgn');for(const[t,ok]of siegeNeeds(S))ul.append(el('li',ok?'ok':'',t));const l=siegeLoot(S);
  for(const w of S.w){L.push(row(w[2],w[0],w[1]));if(w[3]&&w[3]!==w[2])L[L.length-1].prepend(faceEl(w[3],'tf'))}
  const er=elmRow({name:S.w[0][0],title:S.w[0][1],waves:S.w,siege:S.id});if(er)L.push(er);
  L.push(el('h4',null,'Що потрібно для штурму'),ul,el('p','mu','Трофеї: '+fmt(l.gold)+' золота, '+l.pearls+' '+plu(l.pearls,'перлина','перлини','перлин')+', '+RAR[ART[l.items[0]].r].n.toLowerCase()+' артефакт'+(S.seal?', '+S.seal.toLowerCase():'')+' і +'+fmt(S.sum)+' беллі.'));
  const b=btn('fight','На штурм',()=>{if(go&&!siegeNeeds(S).some(q=>!q[1]))go();siegeGo(S)},'swords');b.classList.add('sgb');if(siegeNeeds(S).some(q=>!q[1]))b.classList.add('wait');L.push(b);return L}

/* ---------- memory of the sea: people remember kindness and insults ---------- */
const PEOPLE={
 yunga:{n:'Юнга Тимко',help:'shield',hl:'«Ти колись сховав мене від Патруля. Тепер я сховаю тебе!» Тимко кидає димову завісу: два удари ворога пройдуть повз.'},
 refuge:{n:'Жителі Острова Затишку',help:'heal',hl:'«Ти захистив наш дім. Тепер ми захистимо тебе!» Лікарі острова повертають тобі сили.'},
 city:{n:'Місто Чесних Вітрил',help:'heal',hl:'Місто пам\'ятає, що ти не взяв чужого. Його корабель привіз ліки просто в бій.'},
 ostap:{n:'Рибалка Остап',help:'dmg',hl:'«Пам\'ятаєш шлюпку в шторм? Тепер моя черга!» Остап кидає гарпун просто у ворога.'},
 miya:{n:'Картографка Мія',help:'shield',hl:'«Ти врятував мої карти. Ось тобі обхідний шлях!» Мія підказує, куди ухилятися.'},
 hnat:{n:'Старий корабел Гнат',help:'heal',hl:'«Я ж казав, що віддячу.» Гнат латає корабель і тебе разом з ним.'},
 korvin:{n:'Адмірал Корвін',help:'shield',hl:'«Двадцять років я стояв не з того боку Колодязя.» Чорний Якір падає між тобою і ворогом: два удари пройдуть повз.'},
 damir:{n:'Дамір «Світанок»',help:'dmg',hl:'«Ми суперники, але ніхто, крім мене, не має права тебе перемогти!» Світло Даміра б\'є у ворога.'}};
const relOf=id=>(inv.rel||{})[id];
function nameOf(id){if(PEOPLE[id])return PEOPLE[id].n;const r=(world&&world.rivals||[]).find(r=>r.id===id);if(r)return r.name;const c=(world&&world.crew||[]).find(c=>c.id===id);if(c)return c.name;return id}
const short=id=>nameOf(id).split(' «')[0];
function setRel(n,id,o){n.rel=n.rel||{};n.rel[id]={...(n.rel[id]||{}),...o,at:new Date().toISOString()}}
const relKey=id=>/^damir/.test(id||'')?'damir':id;
const sameAs=(id,en)=>!!en&&relKey(en.id)===id;
function friendsFor(en){return Object.entries(inv.rel||{}).filter(([id,r])=>r.v>0&&r.debt&&!sameAs(id,en)).map(([id])=>id)}
function foesFor(en){return Object.entries(inv.rel||{}).filter(([id,r])=>r.v<=-2&&!sameAs(id,en)).map(([id])=>id)}
const helpType=id=>(PEOPLE[id]||{}).help||'dmg';
const helpLine=id=>(PEOPLE[id]||{}).hl||('«Я пам\'ятаю, що ти для мене зробив. Тепер моя черга!» '+nameOf(id)+' вривається в бій.');
async function rescue(){const st=BT,id=st.helpers.shift(),t=helpType(id);st.helped=id;say(helpLine(id));let v=0,hit=null,n=0;
  if(t==='heal'){v=Math.round(st.pmax*.45);st.php=Math.max(st.php,0)+v}
  else if(t==='shield'){st.shield+=2;st.php=Math.max(st.php,Math.round(st.pmax*.25))}
  else{st.php=Math.max(st.php,Math.round(st.pmax*.2));const d=Math.round(st.emax*.2);hit=()=>{if(n)return null;n=1;st.ehp-=d;hud();return{v:d,big:1,dead:st.ehp<=0}}}
  st.php=Math.min(st.pmax,st.php);hud();
  if(st.final)saveInv(n=>{if(n.rel&&n.rel[id]){n.rel[id].debt=0;n.rel[id].paid=new Date().toISOString()}}).catch(()=>{});
  await show(st,'friend',id,{kind:t,cut:1,t:short(id)+' поруч!',sub:'Борг пам\'ятають',v,hit,note:'Щит ×2',c:faceCol(lookId(id)),ms:1100});if(BT!==st)return;if(hit&&!n)st.v.flat(hit());hud()}
function revengeFoe(){const tk=todayKey();if(inv.evt&&inv.evt['rev'+tk])return null;if(hashS('rev'+tk)%2)return null;
  const L=Object.entries(inv.rel||{}).filter(([id,r])=>r.v<=-2&&!r.norev&&id!=='damir'&&!(world.rivals||[]).some(x=>x.id===id&&!x.defeated)).map(([id])=>id);
  return L.length?L[hashS('rv'+tk)%L.length]:null}
function revengeBattle(id){const r=(world.rivals||[]).find(x=>x.id===id);
  openBattle({id,name:nameOf(id),title:'Помста',kind:'person',unlock:r?+r.unlock:Math.max(2e6,total*.3),evt:'rev'+todayKey(),rev:id,loot:{gold:300,pearls:2}})}
function postRival(st){const id=relKey(st.en.id),nm=st.en.name,gold=Math.round((300+Math.max(0,Math.log10(+st.en.unlock||1)-6)*400)/10)*10;
  st.post=[{l:'Простягнути руку',fn:()=>{saveInv(n=>setRel(n,id,{v:2,debt:1,norev:0,why:'Ти переміг його і простягнув руку'})).catch(()=>{});say(nm+' приймає руку: «Я цього не забуду. Коли буде найважче, я прийду.»')}},
    {l:'Забрати скарб (+'+fmt(gold)+' зол.)',fn:()=>{saveInv(n=>{n.gold+=gold;setRel(n,id,{v:-2,debt:0,why:'Ти забрав його скарб і принизив при всіх'})}).catch(()=>{});say(nm+' дивиться з ненавистю: «Ми ще зустрінемося. І тоді я буду не сам.»')}}]}
function postRevenge(st){const id=st.en.rev,nm=nameOf(id);
  st.post=[{l:'Помиритися',fn:()=>{saveInv(n=>setRel(n,id,{v:1,debt:0,why:'Ви помирилися після чесного бою'})).catch(()=>{});say(nm+': «Може, ти й справді не такий, як я думав.» Ворожнечу забуто.')}},
    {l:'Прогнати назавжди',fn:()=>{saveInv(n=>setRel(n,id,{v:-3,norev:1,why:'Ти переміг його в помсті і прогнав назавжди'})).catch(()=>{});say(nm+' йде, але образа лишається. У великих боях він ще може стати на бік твоїх ворогів.')}}]}


/* ---------- unexpected sea: daily popup with an animated scene ---------- */
const FXOF={'Штиль':'calm','Дощ із риби':'fish','Шторм-примара':'storm','Корабель-привид':'ghost','Кит-острів':'turtle','Туман Тиші':'mist','Шлюпка в шторм':'boat','Розбитий бриг картографів':'boat','Корабел на мілині':'boat','Морський Вир':'whirl'};
function seaFx(ev){return ev.fx||FXOF[ev.n]||'calm'}
let seaRaf=0;

const MOH=['Ох, ще один капітан! Сідай, поки моя стара не пірнула. Сьогодні я щедрий: усе на третину дешевше.','Черепаха не чекає нікого, синку. Бери, що подобається, бо завтра ми вже будемо за три моря звідси.','Це я на дні Глибокого Жолоба знайшов. А це виміняв у русалок на пісню. Дешево віддаю, бо ти мені подобаєшся.'];
function turtGoods(tk){const rand=rng(hashS('turt'+tk));const L=[];for(let k=0;k<4;k++){const r=[pickRar(rand,{c:30,r:70,e:0,l:0}),'r',pickRar(rand,{c:0,r:0,e:80,l:20}),pickRar(rand,{c:0,r:30,e:50,l:20})][k],id=pickArt(rand,r),pr=PRICE[r];L.push({id,r,old:pr,pr:pr.gold?{gold:Math.round(pr.gold*.7/10)*10}:{pearls:Math.ceil(pr.pearls*.7)}})}return L}
function renderTurtle(){const tk=todayKey();$('tuW').textContent=fmt(inv.gold||0)+' зол. · '+fmt(inv.pearls||0)+' перл.';
  const sh=$('tuS');sh.textContent='';const ts=(inv.tshop&&inv.tshop.day===tk)?inv.tshop:{day:tk,b:[],p:0};
  turtGoods(tk).forEach((g,k)=>{const a=ART[g.id];const row=el('div','srow');row.append(artChip(g.id));const t=el('div');t.append(el('b',null,a.n),el('span',null,RAR[g.r].n+'. '+a.d));row.append(t);
    const pr=g.pr,can=pr.gold?(inv.gold||0)>=pr.gold:(inv.pearls||0)>=pr.pearls,bt=ts.b.includes(k);
    const w=el('div');w.append(el('span','old',g.old.gold?fmt(g.old.gold)+' зол.':g.old.pearls+' перл.'));
    const b=el('button','buy',bt?'Куплено':pr.gold?fmt(pr.gold)+' зол.':pr.pearls+' перл.');b.type='button';b.disabled=bt||!can;
    b.addEventListener('click',()=>saveInv(n=>{if(pr.gold)n.gold-=pr.gold;else n.pearls-=pr.pearls;n.items[g.id]=(n.items[g.id]||0)+1;if(!n.tshop||n.tshop.day!==tk)n.tshop={day:tk,b:[],p:0};n.tshop.b.push(k)}).then(()=>{chime&&chime(1);renderTurtle()}));w.append(b);row.append(w);sh.append(row)});
  const row=el('div','srow');const d=el('div','art r-r');d.append(el('b',null,'◉'));row.append(d);const t=el('div');t.append(el('b',null,'Перлина з-під панцира'),el('span',null,'Черепаха збирає перлини, поки пливе. Можна викупити до 3 за день ('+(ts.p||0)+'/3).'));row.append(t);
  const b=el('button','buy',(ts.p||0)>=3?'Розпродано':'150 зол.');b.type='button';b.disabled=(ts.p||0)>=3||(inv.gold||0)<150;
  b.addEventListener('click',()=>saveInv(n=>{n.gold-=150;n.pearls=(n.pearls||0)+1;if(!n.tshop||n.tshop.day!==tk)n.tshop={day:tk,b:[],p:0};n.tshop.p=(n.tshop.p||0)+1}).then(()=>{chime&&chime(1);renderTurtle()}));row.append(b);sh.append(row)}
function closeTurtle(){$('turtO').hidden=true}
function closeSea(){const o=$('seaO');if(o)o.hidden=true;cancelAnimationFrame(seaRaf)}
function giftDesc(ev){const tk=todayKey(),a=[];if(ev.gift){const id=pickArt(rng(hashS('gift'+tk)),ev.gift);a.push('артефакт «'+ART[id].n+'» ('+RAR[ev.gift].n+')')}if(ev.giftP)a.push(ev.giftP+' перл.');return a.join(' і ')}
function takeGift(ev){const tk=todayKey();const L={gold:0,pearls:ev.giftP||0,items:[]};if(ev.gift)L.items.push(pickArt(rng(hashS('gift'+tk)),ev.gift));showLoot(L,'Знахідка: '+ev.n);saveInv(n=>{n.pearls+=L.pearls;for(const id of L.items)n.items[id]=(n.items[id]||0)+1;n.evt=n.evt||{};n.evt[tk]=1})}


/* ---------- Журнал Корсара: story campaign unlocked by real deeds ---------- */
const CHAP=[
 {id:'c1',u:0,t:'Плакат на мокрій стіні',isl:'Тихий Причал',L:[
  ['','Дощ стікає по дошках Тихого Причалу. На стіні портової контори хтось приклеїв свіжий аркуш.'],
  ['','РОЗШУК. Твоє обличчя. Твоє ім\'я. І сума, від якої мисливці за головами лише посміхнулися.'],
  ['Старий доглядач маяка','Перший плакат завжди дешевий, синку. Ціну на голову пише не Патруль. Її пишуть твої справи.'],
  ['','Ти пам\'ятаєш смак того плоду: море і мед. Відтоді повітря довкола тебе тремтить, як марево над гарячим піском.'],
  ['Старий доглядач маяка','Плід Міражу… Давно я такого не бачив. Він показує не брехню, а те, що МОЖЕ бути. Пильнуй, щоб це «може» стало «є».']],
  q:'Зроби одну справжню справу сьогодні й розкажи про неї Claude. Так починається кожна легенда.',next:'На Кораловій Відмілині хтось уже чекає на тебе.'},
 {id:'c2',u:2e6,t:'Печатка з шістьма променями',isl:'Коралова Відмілина',L:[
  ['','Коралова Відмілина сяє під водою рожевим і бірюзовим. На березі сохнуть сіті й твій новий плакат: уже два мільйони.'],
  ['Пірнальниця Ліля','Глянь на куток плаката. Бачиш печатку? Шість променів.'],
  ['Ти','То й що?'],
  ['Пірнальниця Ліля','А те, що Корон у морі п\'ять. П\'ять правителів, п\'ять печаток. Хто ставить шосту?'],
  ['','Ліля пірнає й зникає між коралами. Ти довго дивишся на чорнильний знак. Він ледь теплий, наче живий.']],
  q:'Ліля перевіряє, чи ти витривалий: зроби тренування на свій вибір і розкажи Claude.',next:'У Бочковій Гавані пахне смаженою рибою… і чужим порохом.'},
 {id:'c3',u:5e6,t:'Казан і Перший Світанок',isl:'Бочкова Гавань',L:[
  ['','Бочкова Гавань: тисяча бочок, тисяча запахів. Найсмачніший іде з таверни, де господарює Марта «Чорний Казан».'],
  ['Марта','Ти той, що з плаката? Їж. Голодний капітан не капітан, а жертва.'],
  ['','Двері відчиняються. На порозі юнак у білому плащі, з вітрилом кольору світанку за спиною.'],
  ['Дамір «Перший Світанок»','Я йду до Краю Карти. І бачу, ти теж. Тоді знай: щоразу, коли ти ростеш, я ростиму швидше.'],
  ['','Він не загрожує. Він обіцяє. І чомусь від цього хочеться працювати ще більше.']],
  q:'Дамір кинув виклик. Доведи, що ти не гірший: виконай будь-яке завдання NPC сьогодні.',next:'На Ринку Ста Вітрил хтось скуповує твої плакати.'},
 {id:'c4',u:9e6,t:'Колекціонер плакатів',isl:'Ринок Ста Вітрил',L:[
  ['','Ринок Ста Вітрил гуде. Тут продають усе: компаси, що брешуть, і правду, яка коштує дорожче.'],
  ['Торговка картами','Тобі пощастило. Учора чоловік у сірих рукавицях купив усі твої плакати. Усі до одного.'],
  ['Ти','Навіщо йому?'],
  ['Торговка картами','Він сказав: «Їх треба переписати». А на прощання залишив ось це.'],
  ['','Клаптик карти. На ньому лише край моря, за яким нічого. І напис чорнилом: «Тут закінчується все, що записано».']],
  q:'Зроби один крок у справі, про яку хочеш розповісти світові. Історію пишуть ті, хто її розповідає.',next:'Стрілка компаса на Скелі вказує не на північ.'},
 {id:'c5',u:15e6,t:'Компас, що вказує на мрію',isl:'Скеля Компаса',L:[
  ['','На вершині Скелі Компаса стоїть велетенська стрілка з бронзи. Вона повільно повертається… і зупиняється на тобі.'],
  ['Лука «Зоряна Нитка»','Не дивуйся. Цей компас вказує не на північ, а на того, хто має справжню мрію.'],
  ['Лука «Зоряна Нитка»','Я двадцять років шукав, кого він обере. Візьми мене навігатором, і я виведу тебе до Краю Карти.'],
  ['','Уночі Лука прокладає курс зорями. На мапі з\'являється пунктир, що веде за межу, де закінчується папір.']],
  q:'Лука прокладає курс. Напиши собі план на тиждень і покажи Claude.',next:'Острів, що ходить, пам\'ятає те, що забули люди.'},
 {id:'c6',u:25e6,t:'Те, що пам\'ятає черепаха',isl:'Черепахова Спина',L:[
  ['','Черепахова Спина повільно пливе. На її панцирі виросли ліси, а серед них сидить старий Мох.'],
  ['Мох','Мені триста років, капітане. Я бачив, як п\'ятеро правителів ділили море. Їх було шестеро, коли вони почали.'],
  ['Ти','А шостий?'],
  ['Мох','Шостий не мав плоду. Лише мрію. І коли п\'ятеро злякалися його, вони стерли його ім\'я з кожної книжки і кожного плаката.'],
  ['Мох','Тепер хтось ставить його печатку на твоє обличчя. Чи то прокляття, чи то спадок, вирішуватимеш ти.']],
  q:'Мох поважає терплячих. Тримай серію «Попутного вітру» 7 днів поспіль.',next:'У Туманному Архіпелазі марево стає небезпечним.'},
 {id:'c7',u:40e6,t:'Обличчя в тумані',isl:'Туманний Архіпелаг',L:[
  ['','Туман такий густий, що власну руку видно ледве-ледве. Інші капітани тут губляться. Ти бачиш крізь марево.'],
  ['Верета «Тінь Хвилі»','Ти бачиш стежку? Як? Я розвідниця, і я не бачу.'],
  ['Ти','Мій плід. Він показує, що МОЖЕ бути. Тут усе лише «може».'],
  ['','Попереду в тумані стоїть постать у короні без обличчя. Вона не нападає. Вона чекає.'],
  ['Тінь Шостого','Ти несеш те, що в мене відібрали. Донеси це до кінця… або воно спалить і тебе.']],
  q:'Пройди крізь туман сумнівів: зроби найнеприємнішу справу, яку відкладав найдовше.',next:'Кузня гартує не лише залізо.'},
 {id:'c8',u:80e6,t:'Гартування',isl:'Іржава Кузня',L:[
  ['','В Іржавій Кузні молоти б\'ють день і ніч. Ярема «Цвях» не відриває очей від ковадла.'],
  ['Ярема «Цвях»','Талант — це руда. Без тисячі ударів з неї не буде ні цвяха, ні меча.'],
  ['Ярема «Цвях»','Після довгого дня ти ще й щось будуєш вечорами? Це і є тисяча ударів. Я з тобою.'],
  ['','Ярема кує для твого корабля новий кіль. На ньому вибито шість променів.']],
  q:'Тисяча ударів: 5 днів поспіль роби хоча б одну «Вахту», навіть десятихвилинну.',next:'На острові дзвонів хтось вимовив стерте ім\'я.'},
 {id:'c9',u:150e6,t:'Дзвін, якого не чути',isl:'Острів Тисячі Дзвонів',L:[
  ['','Тисяча дзвонів співає з кожним подувом вітру. Один дзвін мовчить. Він найбільший.'],
  ['Соня «Дзвіночок»','Кажуть, він дзвонить тільки тоді, коли хтось вимовить стерте ім\'я.'],
  ['','Ти торкаєшся холодної бронзи. Плід Міражу тремтить, і на мить дзвін показує напис: ім\'я Шостого. Ти не встигаєш прочитати: літери тануть.'],
  ['Соня «Дзвіночок»','Ти бачив? Я напишу про це пісню. А ти напиши решту історії.']],
  q:'Покажи людям те, що ти створюєш або вмієш. Нехай твій голос почують далеко.',next:'Адмірали більше не сміються з твого плаката.'},
 {id:'c10',u:330e6,t:'Сходи в небо',isl:'Небесні Сходи',L:[
  ['','Небесні Сходи йдуть просто в хмари. З кожною сходинкою море внизу стає меншим.'],
  ['Бруно «Бурштинове Серце»','Адмірал Корвін уже вислав флот. Я стану між тобою і гарматами. Для того й існує щит.'],
  ['','Нагорі вітер приносить уривок газети: «Шоста печатка: Адміралтейство оголошує полювання».'],
  ['Ти','Нехай полюють. Я не тікаю. Я йду вперед.']],
  q:'Проведи «Суботній рейд»: одна велика справа у вихідний, на яку зазвичай бракує часу.',next:'Найсильніший ворог живе не у фортеці, а в голові.'},
 {id:'c11',u:700e6,t:'Сірий Сумнів',isl:'Скляна Фортеця',L:[
  ['','Скляна Фортеця прозора. Усередині видно лише одного вартового: Коменданта Сірого Сумніву.'],
  ['Комендант Сірий Сумнів','Навіщо тобі це? У тебе стомлені очі. Інші починали раніше. Ніхто не помітить, якщо ти здасися. Іди додому і не мрій.'],
  ['','Кожне його слово знайоме. Ти чув їх уночі, коли не спалося.'],
  ['Ти','Ти кажеш те, чого я боюся. Але я вже тут. Сімсот мільйонів справ тому я був ніким на мокрому плакаті.'],
  ['','Скло тріскає. Сумнів не зникає зовсім, але тепер він іде позаду, а не попереду.']],
  q:'Запиши три речі, які тобі вже вдалися за цей рік, і прочитай їх уголос.',next:'Острів-Міраж кличе свого плода додому.'},
 {id:'c12',u:1e9,t:'Дім Міражу',isl:'Острів-Міраж',L:[
  ['','Острів-Міраж то з\'являється, то зникає. Але для тебе він стоїть твердо, як скеля.'],
  ['Аристарх «Старий Маяк»','Твій плід народився тут. Він показує можливе майбутнє. Подивись.'],
  ['','Марево розступається. Ти бачиш себе на Краю Карти: старшого, спокійного, вільного. Мрія вже не здається вигадкою.'],
  ['Аристарх «Старий Маяк»','Шостий не мав плоду, але мав мрію. Ти маєш і те, і інше. Тому Корони тебе й бояться.']],
  q:'Опиши Claude своє «можливе майбутнє» через рік: де ти, скільки заробляєш, що створив.',next:'П\'ять Корон скликають раду.'},
 {id:'c13',u:1.4e9,t:'Рада П\'яти Корон',isl:'Сад Вічних Ліхтарів',L:[
  ['','У Саду Вічних Ліхтарів п\'ять тіней сидять за круглим столом. Шосте крісло порожнє сто років.'],
  ['Нок «Чорнопис»','Його печатка знову на плакатах. Хтось несе стерту мрію.'],
  ['Тідвар «Кораловий Колос»','То зітремо і його.'],
  ['Сельва «Ртутна Відьма»','Пізно. Про нього вже співають у тавернах. Пісню не зітреш чорнилом.']],
  q:'Тримай серію 30 днів поспіль. Корони бояться тих, хто не зупиняється.',next:'За Чорною Безоднею закінчується папір.'},
 {id:'c14',u:3e9,t:'Край Карти',isl:'Край Карти',L:[
  ['','Тут закінчується все, що записано. Далі лише чисте море і твій корабель.'],
  ['Тінь Шостого','Ти дійшов. Мені стерли ім\'я, але не змогли стерти шлях.'],
  ['Ти','Як тебе звали?'],
  ['Тінь Шостого','Тепер це не має значення. Море пам\'ятатиме ТВОЄ ім\'я.'],
  ['','Тінь розсіюється, як ранковий туман. На останньому плакаті немає суми. Лише одне слово: ЛЕГЕНДА.']],
  q:'Ти дійшов до кінця карти. Розкажи Claude, що далі: море нескінченне.',next:''}
];
const chapOpen=()=>CHAP.filter(c=>total>=c.u);
const chapRead=id=>((inv&&inv.story)||[]).includes(id);
function chapDue(){return chapOpen().find(c=>!chapRead(c.id))||null}
let CHI=0,CHC=null;
function openChap(c){CHC=c;CHI=0;const o=$('chO');o.hidden=false;$('chH').textContent='Розділ '+(CHAP.indexOf(c)+1)+' · '+c.isl;$('chN').textContent=c.t;$('chB').textContent='';chStep();try{SND.on&&chime&&chime()}catch(e){}}
async function closeChap(){$('chO').hidden=true;const id=CHC&&CHC.id;if(id&&!chapRead(id))await saveInv(n=>{n.story=[...(n.story||[]),id]});setTimeout(maybeSea,400)}

/* ---------- Ритм тижня: Вахта у робочі дні, Рейд у суботу ---------- */
let WATCH=[['20 віджимань або присідань у перерві','Спорт'],['2 хвилини планки','Спорт'],['10 сторінок книжки','Читання'],['10 хвилин мови вголос','Мови'],['Наведи лад на одній полиці або столі','Дім'],['Запиши, що вдалося сьогодні','Журнал'],['Напиши або подзвони близькій людині','Люди'],['Склянка води й 5 хвилин без екрана','Здоров\'я'],['Одна ідея для справи, яку ти любиш','Творчість'],['План на завтра з трьох пунктів','Робота']];
let RAID=[['Тренування 60 хвилин + розтяжка','Спорт'],['Пробіжка або прогулянка 5 км','Спорт'],['Велике прибирання однієї кімнати','Дім'],['2 години без телефону над справою, яку ти любиш','Творчість'],['Розбери гроші за тиждень і склади план','Гроші'],['Відкрий нове місце у своєму місті','Люди']];
function rhythm(){const d=new Date(),wd=d.getDay(),tk=todayKey(),P=world&&world.islands?pos():{c:0},k=1+P.c*.15;
  if(wd===6){const r=rng(hashS('raid'+tk)),a=[];const pool=[...RAID];for(let i=0;i<3;i++)a.push(pool.splice(Math.floor(r()*pool.length),1)[0]);return{raid:1,a,reward:Math.round(900000*k/10000)*10000}}
  const r=rng(hashS('watch'+tk)),pool=[...WATCH],a=[];for(let i=0;i<3;i++)a.push(pool.splice(Math.floor(r()*pool.length),1)[0]);return{raid:0,a,left:(6-wd+7)%7,reward:Math.round(120000*k/10000)*10000}}

/* ---------- Розвідувальна шлюпка: відправ сьогодні, повернеться завтра з історією ---------- */
const SCOUT=[
 ['Бочкова Гавань','Юнга бачив, як Марта виганяла з кухні трьох мисливців за головами черпаком. Передає тобі рецепт рибної юшки.'],
 ['Коралова Відмілина','Ліля знайшла під коралами пляшку з запискою: «Шоста печатка не брехала». Почерк дуже старий.'],
 ['Туманні води','Шлюпка заблукала в тумані, але вийшла на світло. Плід Міражу на щоглі світився, мов ліхтар.'],
 ['Ринок Ста Вітрил','Торговці вже сперечаються, скільки коштуватиме твій наступний плакат. Ставки ростуть.'],
 ['Відкрите море','Біля шлюпки випливла молода черепаха й довго пливла поруч. Мох каже, це добрий знак.'],
 ['Острівець без назви','На піску хтось намалював твій плакат паличкою. Знизу підпис: «Чекаю на реванш. Д.»'],
 ['Маяк на скелі','Доглядач маяка передав: «Перекажи капітану, що вітер завжди дме тому, хто вже вийшов у море».'],
 ['Патрульний шлях','Юнга підслухав розмову Патруля: «Його нагорода росте щодня. Хто він узагалі такий?»'],
 ['Риф Сирен','Уночі хтось співав пісню про корсара з плодом Міражу. Слова юнга не запам\'ятав, але мелодія чіпка.'],
 ['Старий затонулий бриг','У трюмі знайшлася скринька зі старими монетами й обривком карти з написом «Край».']];
function scoutState(){const s=inv.scout;if(!s)return{st:'idle'};const tk=todayKey();if(s.day===tk)return{st:'away',s};return{st:'back',s}}

/* ---------- Свічка капітана: таймер зосередження ---------- */
let FOC=null;
function focusDone(){const tk=todayKey();return(inv.focus&&inv.focus.day===tk)?inv.focus.n||0:0}
function focusStart(min,g){FOC={len:min*6e4,end:Date.now()+min*6e4,g,min,away:0,warn:0};FOC.iv=setInterval(focusTick,1000);renderFocus()}
function focusTick(){if(!FOC)return;if(document.hidden){FOC.away+=1;FOC.warn=1;if(FOC.away>20){focusStop(false,true);return}}else FOC.warn=0;
  if(Date.now()>=FOC.end){focusStop(true);return}renderFocus()}
function focusStop(ok,out){if(!FOC)return;clearInterval(FOC.iv);const f=FOC;FOC=null;
  if(ok){showLoot({gold:f.g,pearls:f.min>=45?1:0,items:[]},'Свічка догоріла: '+f.min+' хв зосередження');saveInv(n=>{const tk=todayKey();if(!n.focus||n.focus.day!==tk)n.focus={day:tk,n:0};n.focus.n++;n.gold=(n.gold||0)+f.g;if(f.min>=45)n.pearls=(n.pearls||0)+1})}
  else{renderFocus();const e=$('dFocus');if(e)e.append(el('p','warn',out?'Свічка згасла: ти надто довго був поза грою. Спробуй ще раз.':'Свічку загашено. Нічого страшного, запали знову, коли будеш готовий.'))}}

/* in-game dialogs: the artifact frame blocks confirm()/alert() */
function ask(text,yes,no){return new Promise(res=>{const o=$('askO');$('askT').textContent=text;const y=$('askY'),n=$('askN');y.textContent=yes||'Так';n.textContent=no||'Ні';n.hidden=false;o.hidden=false;
  const done=v=>{o.hidden=true;y.onclick=n.onclick=null;res(v)};y.onclick=()=>done(true);n.onclick=()=>done(false);o.firstElementChild.scrollTop=0;setTimeout(()=>y.focus({preventScroll:true}),30)})}
// Escape answers «no»: nothing happens without a clear yes
addEventListener('keydown',e=>{if(e.key!=='Escape'||$('askO').hidden)return;e.stopImmediatePropagation();e.preventDefault();($('askN').hidden?$('askY'):$('askN')).click()},true);
function note(text){return new Promise(res=>{const o=$('askO');$('askT').textContent=text;const y=$('askY'),n=$('askN');y.textContent='Добре';n.hidden=true;o.hidden=false;y.onclick=()=>{o.hidden=true;y.onclick=null;res()};o.firstElementChild.scrollTop=0;setTimeout(()=>y.focus({preventScroll:true}),30)})}
function rivalDue(){const m=(inv&&inv.rmet)||{};return (world.rivals||[]).find(r=>!r.defeated&&total>=(+r.unlock||0)&&!m[r.id]&&r.rank!=='admiral')||null}
const RTAUNT=['Кажуть, твоя голова вже коштує %b? Перевіримо, чи не надули ціну.','Ти той самий %n? На плакаті ти вищий. Ну що, побачимо, хто з нас справжній пірат.','Цей шматок моря замалий для нас двох. Вийди на палубу.','Твій плакат висить у кожній таверні. Мені це не подобається.'];
async function closeRival(go){const o=$('rivO'),id=o.dataset.id;o.hidden=true;await saveInv(n=>{n.rmet=n.rmet||{};n.rmet[id]=todayKey()});
  const i=(world.rivals||[]).findIndex(r=>r.id===id);if(go&&i>=0){openBattle({...world.rivals[i],ref:{type:'rival',i}});return}setTimeout(maybeSea,400)}


/* ---------- My island: from an empty sandbank to the Pirate King's castle ---------- */
const HOME=[
 {id:'castle',n:'Замок Корсара',lv:['Хатина з плавнику','Кам\'яна вежа','Замок Корсара'],d:'Серце острова. Інші споруди не можуть бути вищого рівня, ніж замок. +10% золота в Скрині дня за рівень.',cost:[[200,0],[1500,3],[6000,12]]},
 {id:'tavern',n:'Таверна «Хитрий Лис»',lv:['Багаття з лавками','Таверна','Таверна з залом для бенкетів'],d:'Команда відпочиває: +8% здоров\'я на початку кожного бою за рівень.',cost:[[300,0],[1200,2],[4500,8]]},
 {id:'smithy',n:'Кузня',lv:['Ковадло під навісом','Кузня','Збройова майстерня'],d:'Краща зброя: +5% до сили ударів за рівень.',cost:[[350,0],[1400,3],[5000,10]]},
 {id:'garden',n:'Сад',lv:['Грядка','Фруктовий сад','Сад рідкісних плодів'],d:'Урожай: +1 перлина в Скрині дня за рівень.',cost:[[250,0],[1000,2],[4000,8]]},
 {id:'lighthouse',n:'Маяк',lv:['Вогнище на скелі','Дерев\'яний маяк','Кам\'яний маяк'],d:'Видно далеко: +8% шансу на додатковий артефакт у Скрині дня за рівень.',cost:[[300,1],[1300,3],[5000,10]]},
 {id:'academy',n:'Академія команди',lv:['Тренувальний майданчик','Школа','Академія'],d:'У великих війнах союзники б\'ють на +2% сильніше за рівень.',cost:[[400,1],[1600,4],[6000,14]]},
 {id:'fort',n:'Форт',lv:['Частокіл','Гарматна батарея','Фортечні мури'],d:'На початку кожної війни +1 щит за рівень.',cost:[[500,1],[2000,5],[7000,15]]},
 {id:'dock',n:'Док',lv:['Причал','Док із краном','Сухий док'],d:'Між хвилями війни команда лікує ще +5% здоров\'я за рівень.',cost:[[300,0],[1200,2],[4500,8]]}];
const HGATE=[0,5e7,5e8];
const homeLv=id=>((inv.home||{})[id]||0);
const homeScore=()=>HOME.reduce((s,h)=>s+homeLv(h.id),0);
const HSTAGE=[[0,'Порожня мілина','Пісок, одна пальма і твій прапор. Звідси все починається.'],[1,'Табір потерпілого','Перший дах над головою. Чайки вже сідають поруч.'],[4,'Піратська стоянка','Тут зупиняються кораблі, щоб полагодитись і випити.'],[8,'Рибальське селище','Люди перебираються сюди жити. Острів має ім\'я.'],[13,'Портове містечко','Купці приходять самі. Патруль поглядає з тривогою.'],[18,'Фортеця Корсара','Мури, гармати й замок на скелі. Сюди не наважуються підходити.'],[24,'Столиця Короля Піратів','Найвеличніший острів моря. Його видно з будь-якого кінця світу.']];
function homeStage(){let r=HSTAGE[0];for(const s of HSTAGE)if(homeScore()>=s[0])r=s;return r}
const homeIncome=()=>25*homeScore();
function buildHome(id){const h=HOME.find(x=>x.id===id),l=homeLv(id);if(l>=3)return;const [g,p]=h.cost[l];
  if(id!=='castle'&&l>=homeLv('castle')){note('Спершу розбудуй замок: інші споруди не можуть бути вищі за нього.');return}
  if(total<HGATE[l]){note('Цей рівень відкриється з нагородою '+fmt(HGATE[l])+'.');return}
  if((inv.gold||0)<g||(inv.pearls||0)<p){note('Бракує: потрібно '+fmt(g)+' золота'+(p?' і '+p+' перлин':'')+'.');return}
  return saveInv(n=>{n.gold-=g;n.pearls-=p;n.home=n.home||{};n.home[id]=l+1}).then(()=>{chime(2);render();if(VOY&&VOY.home)VOY.home.rebuild()})}
function collectHome(){const tk=todayKey();if(inv.homeDay===tk||!homeScore())return;const L={gold:homeIncome(),pearls:homeLv('garden')>=2?1:0,items:[]};showLoot(L,'Данина з острова');
  return saveInv(n=>{n.gold+=L.gold;n.pearls+=L.pearls;n.homeDay=tk}).then(render)}
/* ================= sys5: Will training, sound, shell-caller, morning paper, wanted board, sky ================= */
/* ---- Will training: Claude tags entries with will:'sense'|'steel'|'captain' ---- */
const WSTEP=[1,3,6,10,15];
const WTRAIN={
  sense:{how:'Медитація, якісний сон, читання, навчання: усе, що тренує увагу.',eff:l=>'Шанс ухилитися: '+(25+3*l)+'%'},
  steel:{how:'Спорт, тренування, фізична праця, загартування.',eff:l=>'Удар Залізною Волею: +'+(10*l)+'% сили'},
  captain:{how:'Лідерство: виступи, допомога людям, складні рішення, доведені до кінця великі цілі.',eff:l=>'Вирубає ворогів до '+Math.round(100/3+6*l)+'% твоєї нагороди'+(l>=3?', оглушення на 2 ходи':'')}};
function willXp(id){return entries.filter(e=>e.will===id||(Array.isArray(e.will)&&e.will.includes(id))).length}
function willLv(id){const x=willXp(id);let l=0;for(const s of WSTEP)if(x>=s)l++;return l}
function willTrainEl(id){const T=WTRAIN[id];if(!T)return document.createTextNode('');const l=willLv(id),x=willXp(id),nx=WSTEP[l];
  const w=el('div','wtr');w.append(el('div','wlv','Тренування: рівень '+l+' / 5'+(nx?' · до наступного ще '+(nx-x)+' '+(nx-x===1?'справа':'справи'):' · майстер')));
  const bar=el('div','wbar');const f=el('i');f.style.width=Math.min(100,(l>=5?100:((x-(WSTEP[l-1]||0))/(nx-(WSTEP[l-1]||0)))*100))+'%';bar.append(f);w.append(bar);
  w.append(el('span','k','Як тренувати: '+T.how),el('span','k','Зараз: '+T.eff(l)));return w}

/* ---- Sound: synthesized sea, gulls, battle music ---- */
var SND={on:(()=>{try{return localStorage.getItem('snd')!=='0'}catch(e){return true}})(),seaN:null,gullT:0,bat:null,
  ctx(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();return AC}catch(e){return null}},
  noise(a){const b=a.createBuffer(1,a.sampleRate*2,a.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.5}return b},
  sea(on){if(!on||!this.on){if(this.seaN){try{this.seaN.src.stop();this.seaN.lfo.stop()}catch(e){}this.seaN=null}clearTimeout(this.gullT);return}
    if(this.seaN)return;const a=this.ctx();if(!a)return;const src=a.createBufferSource();src.buffer=this.noise(a);src.loop=true;const f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=520;
    const g=a.createGain();g.gain.value=.09;const lfo=a.createOscillator(),lg=a.createGain();lfo.frequency.value=.13;lg.gain.value=.06;lfo.connect(lg);lg.connect(g.gain);
    src.connect(f);f.connect(g);g.connect(a.destination);src.start();lfo.start();this.seaN={src,lfo,g};
    const gl=()=>{this.gull();this.gullT=setTimeout(gl,6000+Math.random()*9000)};this.gullT=setTimeout(gl,2500)},
  gull(){if(!this.on)return;const a=this.ctx();if(!a)return;let t=a.currentTime;for(let k=0;k<2+(Math.random()*2|0);k++){const o=a.createOscillator(),g=a.createGain();o.type='triangle';o.frequency.setValueAtTime(1900+Math.random()*300,t);o.frequency.exponentialRampToValueAtTime(1050,t+.2);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035,t+.03);g.gain.exponentialRampToValueAtTime(.001,t+.24);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+.26);t+=.28}},
  hit(kind){if(!this.on)return;const a=this.ctx();if(!a)return;const t=a.currentTime;
    if(kind==='kick'||kind==='boom'){const o=a.createOscillator(),g=a.createGain();o.frequency.setValueAtTime(kind==='boom'?90:130,t);o.frequency.exponentialRampToValueAtTime(38,t+.18);g.gain.setValueAtTime(kind==='boom'?.5:.32,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+.24)}
    else{const s=a.createBufferSource();s.buffer=this.noise(a);const f=a.createBiquadFilter();f.type='highpass';f.frequency.value=1200;const g=a.createGain();g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+.12);s.connect(f);f.connect(g);g.connect(a.destination);s.start(t);s.stop(t+.14)}},
  /* short sounds of the fight, made on the spot */
  bus(a){if(this.out&&this.out.context===a)return this.out;const c=a.createDynamicsCompressor(),g=a.createGain();g.gain.value=.8;c.threshold.value=-14;c.ratio.value=6;g.connect(c);c.connect(a.destination);return this.out=g},
  nz(a,t,d,ty,f0,f1,q,v){if(!this.wn||this.wn.sampleRate!==a.sampleRate){this.wn=a.createBuffer(1,a.sampleRate,a.sampleRate);const b=this.wn.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}
    const s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=this.wn;s.loop=true;f.type=ty;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.012,d*.2));g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(f);f.connect(g);g.connect(this.bus(a));s.start(t,Math.random()*.6);s.stop(t+d+.02)},
  os(a,t,d,ty,f0,f1,v){const o=a.createOscillator(),g=a.createGain();o.type=ty;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(this.bus(a));o.start(t);o.stop(t+d+.02)},
  fx(n){if(!this.on)return;const a=this.ctx();if(!a||a.state!=='running')return;const t=a.currentTime+.001,L=this.lx||(this.lx={});if(t-(L[n]||-9)<.055)return;L[n]=t;const N=(...x)=>this.nz(a,...x),O=(...x)=>this.os(a,...x);
    ({swing(){N(t,.17,'bandpass',700,3400,1.1,.22)},
     hit(){N(t,.09,'bandpass',2200,500,.8,.6);O(t,.15,'sine',190,55,.5)},
     clap(){N(t,.05,'bandpass',2300,1100,.9,.42);N(t+.012,.09,'bandpass',1300,600,.8,.22)},punch(){N(t,.07,'lowpass',2100,300,.8,.7);O(t,.12,'sine',230,58,.6)},chop(){N(t,.10,'bandpass',1700,320,1.1,.7);O(t,.17,'triangle',150,46,.5);O(t,.05,'square',420,160,.08)},
     bong(){O(t,1.05,'sine',392,388,.32);O(t,.9,'triangle',588,583,.16);O(t,.65,'sine',1046,1040,.10);O(t,.4,'triangle',1571,1560,.05);N(t,.05,'bandpass',1900,900,1,.35)},splash(){N(t,.6,'bandpass',800,2600,.6,.42);N(t+.07,.7,'lowpass',2600,300,.5,.34);O(t,.24,'sine',140,48,.32)},
     big(){N(t,.26,'lowpass',4200,180,.7,.75);O(t,.42,'sine',150,30,.8);O(t,.10,'square',110,45,.12)},
     perfect(){O(t,.16,'triangle',1318,1318,.2);O(t+.06,.3,'triangle',1976,1976,.2)},
     clang(){for(const[f,v]of[[1420,.10],[2170,.08],[3230,.06],[4710,.04]])O(t,.45,'triangle',f,f*.995,v);N(t,.06,'highpass',3000,5000,.7,.3)},
     mist(){N(t,.55,'bandpass',420,1500,.6,.13)},zap(){N(t,.13,'highpass',2400,7000,.7,.2);O(t,.10,'sawtooth',1100,140,.06)},
     heal(){[660,880,1175].forEach((f,i)=>O(t+i*.07,.35,'sine',f,f,.16))},power(){O(t,.45,'sawtooth',110,440,.09);N(t,.4,'bandpass',500,2600,1,.10)},
     shield(){O(t,.32,'sine',520,820,.24);O(t,.32,'triangle',1040,1640,.10)},gun(){N(t,.24,'lowpass',6000,260,.7,1);O(t,.2,'sine',170,38,.7)},
     burn(){N(t,.55,'bandpass',280,1500,.7,.36);for(let i=0;i<5;i++)N(t+.06+i*.07,.03,'highpass',2400,3800,.8,.15)},hiss(){N(t,.9,'highpass',3400,6200,.6,.20);N(t,.35,'bandpass',1200,3000,.8,.14)},thunder(){N(t,1.3,'lowpass',900,60,.6,.8);N(t+.12,.9,'lowpass',320,50,.8,.6);O(t,.9,'sine',70,28,.55)},crack(){for(const q of[0,.05,.12])N(t+q,.05,'bandpass',2600-q*6000,700,1.2,.5);O(t,.14,'triangle',180,50,.4)},
     boom(){N(t,.55,'lowpass',1100,60,.7,.7);O(t,.7,'sine',88,24,.8)},cut(){N(t,.28,'highpass',500,5200,.7,.22);O(t,.22,'sawtooth',240,110,.07)},title(){O(t,.22,'sine',210,92,.34);N(t,.05,'bandpass',900,600,1,.2)},
     win(){[523,659,784,1047,784,1047].forEach((f,i)=>{O(t+i*.12,.34,'triangle',f,f,.22);O(t+i*.12,.3,'square',f/2,f/2,.05)})},lose(){[392,349,311,262].forEach((f,i)=>O(t+i*.2,.5,'triangle',f,f*.99,.2))}}[n]||(()=>{}))()},
  note(fr,len,vol,type){const a=this.ctx();if(!a)return;const t=a.currentTime,o=a.createOscillator(),g=a.createGain();o.type=type||'square';o.frequency.value=fr;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+len+.02)},
  battle(en){if(this.bat){clearInterval(this.bat);this.bat=null}if(!en||!this.on)return;
    // the mirror sea is quiet: every note comes back from under the water, an octave lower
    if(en.self){const A=[220,261.6,293.7,329.6,392,440,523.3,587.3],M=[5,-1,4,-1,3,-1,-1,1, 2,-1,3,-1,0,-1,-1,-1, 5,-1,6,-1,7,-1,-1,4, 3,-1,2,-1,1,-1,-1,-1],B=[110,87.3,130.8,98];let i=0;this.bat=setInterval(()=>{if(!this.on)return;const s=i%32,m=M[s],e=M[(s+30)%32];if(s%8===0)this.note(B[s>>3],1.7,.07,'triangle');if(s%8===4)this.note(B[s>>3]*1.5,1,.035,'sine');if(m>=0)this.note(A[m]*2,.75,.045,'sine');if(e>=0)this.note(A[e],.85,.026,'sine');i++},250);return}
    const epic=!!(en.mech||en.rank==='admiral'||en.war||(+en.bounty||0)>=1e9),bpm=epic?156:132,step=60000/bpm/4;
    const A=[220,261.6,293.7,329.6,392,440,523.3],bass=epic?[110,110,98,82.4]:[110,98,87.3,98];let i=0;
    const mel=epic?[5,-1,4,3,5,-1,6,5,4,-1,3,2,3,-1,1,0]:[0,-1,2,-1,4,3,2,-1,1,-1,2,4,3,-1,2,-1];
    this.bat=setInterval(()=>{if(!this.on)return;const s=i%16,bar=(i>>4)%4;
      if(s%4===0)this.hit('kick');if(epic&&(s===4||s===12))this.hit('snare');if(!epic&&s===8)this.hit('snare');
      if(s%2===0)this.note(bass[bar]*(s%8===6?2:1),.2,.05,'triangle');
      const m=mel[s];if(m>=0&&!(bar===3&&s>11))this.note(A[m]*(bar===2?1.122:1),.16,.025,'square');i++},step)},
  toggle(){this.on=!this.on;try{localStorage.setItem('snd',this.on?'1':'0')}catch(e){}if(!this.on){this.sea(false);this.battle(null)}else{if(VOY)this.sea(true);if(BT)this.battle(BT.en)}
    for(const id of['btnSnd','bsnd'])if($(id))$(id).textContent=this.on?'🔊':'🔇';sndRow()}};

/* ---- Shell-caller «Мушля-шептуха» ---- */
const PATROL={n:'Капітан Патруля Север Гранит',o:{id:'sever',body:'#f2f2f2',hair:'#1d1d1d',seed:77}};
function personFor(id,k){const r=(world&&world.rivals||[]).find(x=>x.id===id),c=(world&&world.crew||[]).find(x=>x.id===id);const h=hashS(id||'x'),pl=PAL[h%PAL.length];
  return {id:lookId(id),body:pl[0],hair:pl[1],seed:h%97}}
function shellCalls(){const L=[],nm=poster.epithet||poster.name||'Корсар';
  const foes=Object.entries(inv.rel||{}).filter(([id,r])=>r.v<=-2).map(([id])=>id),frs=Object.entries(inv.rel||{}).filter(([id,r])=>r.v>0).map(([id])=>id);
  for(const id of foes)L.push({who:nameOf(id),o:personFor(id),t:['Пам\'ятаєш мене? Я тебе — так.','Я знаю, де ти будеш плисти. Колись наші кораблі зустрінуться, і тоді поговоримо інакше.']});
  for(const id of frs){const W=WARS.find(W=>!(inv.wars&&inv.wars[W.id])&&total>=W.u);
    L.push({who:nameOf(id),o:personFor(id),t:W?['Капітане, це я. Борг пам\'ятаю.','Чув про «'+W.n+'». Коли рушиш, клич: я прийду. Розвідка каже, найкращий час, коли нагорода сягне '+fmt(W.rec)+'.']:['Капітане, просто хотів сказати: якщо буде скрутно — я поруч.','Моя допомога чекає твого вирішального бою.']})}
  for(const c of (world&&world.crew||[]).filter(c=>c.joined))L.push({who:c.name,o:personFor(c.id),t:TLK&&TLK.call(c.id)||['Капітане! '+(c.role||'')+' на зв\'язку.','Сьогодні не здавайся: ми поруч.']});
  const nr=(world&&world.rivals||[]).find(r=>(+r.unlock||0)>total);
  if(nr)L.push({who:nr.name,o:personFor(nr.id),t:['Ти мене ще не знаєш. Але я про тебе чув.','Я чекаю, поки твоя нагорода сягне '+fmt(+nr.unlock)+'. Мені не цікаво битися з дрібнотою.']});
  const idle=idleDays();if(idle!==null&&idle>=2)L.push({who:PATROL.n,o:PATROL.o,t:['Говорить Морський Патруль.','«'+nm+'», тебе не видно вже '+idle+' дн. Ми вже раділи, що ти здався. Чи ні?']});
  else L.push({who:PATROL.n,o:PATROL.o,t:['Говорить Морський Патруль. Мушля прослуховується.',nm+', твоя нагорода '+fmt(total)+'. Кожен твій день у морі — головний біль для адміралів.']});
  const cr=(world&&world.crowns||[]).find(k=>total>=(+k.unlock||0)&&!(inv.stones&&STONES.find(x=>x.crown===k.id)&&inv.stones[STONES.find(x=>x.crown===k.id).id]));
  if(cr)L.push({who:cr.name,o:{id:cr.id,body:cr.color||'#7a1010',hair:'#14110e',seed:hashS(cr.id)%97},t:['…','Ти вже чутний навіть у моїх водах. Плисти до мене не раджу. Але якщо приплинеш — зустріну як рівного.']});
  return L}
function shellToday(){const L=shellCalls();return L[hashS('shell'+todayKey())%L.length]}
function shellHeard(){let v=null;try{v=localStorage.getItem('shellDay')}catch(e){}return (window.__shellDay||v)===todayKey()}
function shellRing(){const r=!shellHeard();for(const id of['vShell'])if($(id))$(id).classList.toggle('ring',r)}
function closeShell(){$('shellO').hidden=true}

/* ---- Morning paper with world pirate news ---- */
const CAPTAINS=['Сивий Гвинт','Ружа Перцева','Бородатий Кліщ','брати Хвилеві','Тихий Сом','Мадам Свічка','Гриць Без Якоря','Ольха Морська Сіль','Залізний Пелікан','Кривий Компас','Марко Півтора Ока','Лисиця Тайфун'];
function worldNews(n,day){day=day||todayKey();const isl=(world&&world.islands||[]).map(s=>s.name),rv=(world&&world.rivals||[]),cr=(world&&world.crowns||[]);const out=[],used=new Set();
  const pick=(arr,k)=>arr[hashS(day+'|'+k)%arr.length];
  const T=[
    k=>{const r=pick(rv,k);return r?'«'+r.name+'» знову втік від Патруля біля острова «'+pick(isl,k+1)+'». Нагорода — '+fmt(Math.round((+r.bounty||1e6)*(1+(hashS(day+k)%25)/100)/1e4)*1e4)+'.':null},
    k=>{const c=pick(cr,k);return c?'Флот Корони «'+c.name+'» потопив три кораблі Патруля. Адмірали мовчать.':null},
    k=>{const a=pick(cr,k),b=pick(cr,k+3);return a&&b&&a!==b?'Напруга в морі: флоти Корон «'+a.name+'» і «'+b.name+'» стоять один навпроти одного вже третій день.':null},
    k=>'Команда капітана «'+pick(CAPTAINS,k)+'» знайшла затонулий корабель із золотом біля «'+pick(isl,k+2)+'». Половину вже пропили.',
    k=>'Корабель «'+pick(CAPTAINS,k)+'» загубився в тумані. Останній раз його бачили з парусами задом наперед.',
    k=>'Морський Патруль відкрив нову базу біля острова «'+pick(isl,k)+'». Місцеві пірати обурені.',
    k=>'На острові «'+pick(isl,k)+'» випав дощ із кексів. Вчені Патруля розводять руками.',
    k=>'Капітан «'+pick(CAPTAINS,k)+'» оголосив дуель капітану «'+pick(CAPTAINS,k+5)+'». Ставки в тавернах — 3 до 1.',
    k=>'Нагорода за голову «'+pick(CAPTAINS,k)+'» зросла до '+fmt((1+hashS(day+k)%60)*1e6)+'. Кажуть, причина — вкрадений адміральський капелюх.',
    k=>'Кит завбільшки з острів перепливав торговий шлях. Каравани стояли пів дня.',
    k=>{const r=pick(rv,k);return r?'Чутки: «'+r.name+'» шукає давній камінь. Ніхто не знає, навіщо.':null},
    k=>'Таверна «Три якорі» вже вчетверте згоріла. Власник каже, що будує п\'яту, «бо так веселіше».',
    k=>{const c=pick(cr,k);return c?'Корона «'+c.name+'» оголосила острів «'+pick(isl,k+4)+'» своєю територією. Мешканці не встигли заперечити.':null},
    k=>'Капітана «'+pick(CAPTAINS,k)+'» схопив Патруль. Його команда вже пливе на виручку.'];
  for(let k=0;out.length<n&&k<40;k++){const f=T[hashS(day+'#'+k)%T.length],s=f(k);if(s&&!used.has(s)){used.add(s);out.push(s)}}return out}
function seaSky(){const h=new Date().getHours(),ov=window.__SKY||VSKY.ov;const ph=ov||(h>=21||h<5?'night':h<8||h>=18?'dusk':'day');
  const wr=window.__WEATHER||['clear','clear','clear','clear','fog','fog','rain','rain','storm','clear'][hashS('wx'+todayKey())%10];return {ph,wr}}
const WXN={clear:'ясно',fog:'туман',rain:'дощ',storm:'шторм'},PHN={day:'день',dusk:'сутінки',night:'ніч'};
function paperSeen(){let v=null;try{v=localStorage.getItem('paperDay')}catch(e){}return (window.__paperSeen||v)===todayKey()}
function closePaper(){$('paperO').hidden=true;setTimeout(()=>maybeSea(),250)}
function gullDeliver(){const g=$('gull');if(!g||reduce){openPaper();return}g.hidden=false;g.classList.remove('fly');void g.offsetWidth;g.classList.add('fly');SND.gull();setTimeout(()=>{g.hidden=true;if(!window.__first)openPaper()},1900)}

/* ---- Wanted board: you, crew, rivals, crowns ---- */

const SKYPAL={
  day:{top:0x1a52b0,mid:0x4592e0,bot:0xb3dbf7,sun:0xfff2d2,glow:.7,el:.3,deep:null,spec:.75,cl:0xf2f5fa,cs:0x7f92b2,cv:.45,ca:.97},
  dusk:{top:0x1f2466,mid:0xa8507c,bot:0xffad62,sun:0xffb055,glow:.85,el:.045,deep:0x23306e,spec:1.25,cl:0xffc48c,cs:0x5e3a6e,cv:.42,ca:.97},
  night:{top:0x020614,mid:0x0a1638,bot:0x1d2e58,sun:0xbcc8f0,glow:.35,el:.32,deep:null,spec:.32,cl:0x46557e,cs:0x0c1226,cv:.48,ca:.85},
  storm:{top:0x262d36,mid:0x46505c,bot:0x8a96a3,sun:0x000000,glow:0,el:.3,deep:null,spec:0,cl:0x5e6772,cs:0x22272e,cv:.26,ca:1},
  fog:{top:0x9fb0c0,mid:0xc6d2dd,bot:0xdfe6ec,sun:0xfff6e0,glow:.25,el:.3,deep:null,spec:.25,cl:0xeef2f5,cs:0xb4bec9,cv:.38,ca:.9},
  rain:{top:0x3d5168,mid:0x6f8296,bot:0xb4c0cb,sun:0xfff2d2,glow:.15,el:.3,deep:null,spec:.3,cl:0xc3ccd6,cs:0x55606e,cv:.34,ca:1}};
const SKYV='varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const SKYF=`uniform vec3 uTop,uMid,uBot,uSun,uSunDir,uCL,uCS;uniform float uGlow,uNight,uTime,uCov,uCA;varying vec3 vD;
float h2(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*vn(p);p=m*p;a*=.5;}return v;}
float fbm3(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<3;i++){v+=a*vn(p);p=m*p;a*=.5;}return v;}
void main(){vec3 d=normalize(vD);float h=d.y;vec3 c=mix(uBot,uMid,smoothstep(-.02,.22,h));c=mix(c,uTop,smoothstep(.22,.85,h));if(h<0.)c=uBot*.92;
float s=max(dot(d,uSunDir),0.);c+=uSun*(pow(s,60.)*.35+pow(s,9.)*.14+pow(s,2.)*.04)*uGlow;
float hb=exp(-abs(h)*14.)*pow(max(dot(normalize(vec3(d.x,0.,d.z)+vec3(1e-4,0.,0.)),normalize(vec3(uSunDir.x,0.,uSunDir.z))),0.),3.);c+=uSun*hb*.35*uGlow;
float disc=smoothstep(.9993-uNight*.0004,.9997-uNight*.0004,s);c=mix(c,mix(vec3(1.,.97,.88),uSun,.25)*1.25,disc*step(.01,uGlow));
if(h>-.01){float hh=max(h,0.);vec2 p=d.xz/(hh+.15)*.22+vec2(uTime*.006,uTime*.0025);
float c1=fbm(p);float den=smoothstep(uCov,uCov+.11,c1)*smoothstep(0.,.02,hh)*(1.-smoothstep(.75,1.,hh));
if(den>.001){vec2 sd=normalize(uSunDir.xz+vec2(1e-4));float c2=fbm(p+sd*.22);float lit=clamp(.5+(c1-c2)*8.,0.,1.);
float thick=smoothstep(uCov+.05,uCov+.35,c1);float lq=clamp(lit*(1.-thick*.55)+.15,0.,1.);lq=.3+.38*smoothstep(.38,.43,lq)+.32*smoothstep(.72,.77,lq);vec3 cc=mix(uCS,uCL,lq);
cc+=uSun*(pow(s,10.)*.55+pow(s,3.)*.12)*uGlow*(1.-thick*.7);cc=mix(cc,uBot,(1.-smoothstep(0.,.25,hh))*.35);
c=mix(c,cc,den*uCA);}}
if(h>0.&&h<.37){float hh=h;vec2 cs=normalize(d.xz+vec2(1e-3));float tw=uTime*.003;vec2 ci=vec2(cs.x*cos(tw)-cs.y*sin(tw),cs.x*sin(tw)+cs.y*cos(tw));
float mask=smoothstep(.44,.6,fbm(ci*3.+vec2(5.2,1.3)));if(mask>0.){float H=(.05+.24*fbm(ci*4.5+vec2(2.,9.)))*mask;
vec2 pp=ci*16.+vec2(0.,-hh*40.);float n=fbm(pp);float nb=fbm(pp+vec2(.0,-1.2));float edge=H-hh+(n-.5)*.13;float den2=smoothstep(-.002,.006,edge)*smoothstep(0.,.01,hh)*step(.001,H);
if(den2>.001){float top=clamp(hh/max(H,.01),0.,1.);float sl=pow(max(dot(normalize(vec3(cs.x,0.,cs.y)),normalize(vec3(uSunDir.x,0.,uSunDir.z))),0.),2.);
float lit=clamp(.38+(n-nb)*7.+top*.3,0.,1.);lit=.28+.4*smoothstep(.4,.45,lit)+.32*smoothstep(.74,.79,lit);vec3 cc=mix(uCS,uCL,lit);cc+=uSun*uGlow*(sl*.4*smoothstep(0.,.03,.03-edge)*lit+pow(s,6.)*.3);cc=mix(cc,uBot,(1.-top)*.3);
c=mix(c,cc,den2*uCA);}}}
gl_FragColor=vec4(c,1.);}`;
const SEAV=`uniform vec3 uBase;varying vec3 vW,vN,vC;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);
#ifdef USE_COLOR
vC=color;
#else
vC=uBase;
#endif
gl_Position=projectionMatrix*viewMatrix*w;}`;
const SEAF=`uniform vec3 uSunDir,uSun,uHor,uFogC;uniform float uFogN,uFogF,uSpec,uTime,uFar,uAmp;varying vec3 vW,vN,vC;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){v+=a*vn(p);p=m*p;a*=.5;}return v;}
float fbm3(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<3;i++){v+=a*vn(p);p=m*p;a*=.5;}return v;}

void main(){vec3 N=normalize(vN);
vec2 q=vW.xz;float t=uTime;
float dist=length(cameraPosition-vW);float fade=1.-smoothstep(80.,520.,dist)*.75;vec2 gr=vec2(0.);
for(int i=0;i<10;i++){float fi=float(i);float a=fi*2.39996+.7;vec2 D=vec2(cos(a),sin(a));float k=.42*pow(1.33,fi);float A=.07/(1.+fi*.45);float ph=dot(D,q)*k+t*sqrt(9.8*k)*.55+fi*1.7;gr+=D*cos(ph)*A*k;}
N=normalize(N+vec3(-gr.x,0.,-gr.y)*fade*(1.+uFar*.3));
vec3 V=normalize(cameraPosition-vW);float fr=pow(1.-max(dot(N,V),0.),4.);
vec3 c=mix(vC,uHor,clamp(fr*.75+uFar*.15,0.,1.));
vec3 R=reflect(-V,N);float s=max(dot(R,uSunDir),0.);
c+=uSun*(pow(s,900.)*5.+pow(s,90.)*.6+pow(s,12.)*.07)*uSpec;
float g=h2(floor(q*4.)+mod(floor(t*6.),997.));c+=uSun*step(.988,g)*pow(s,35.)*2.2*uSpec;
if(uFar<.5){float hn=vW.y/max(uAmp,.3);float fn=fbm3(q*.55+vec2(t*.25,-t*.18));float fo=smoothstep(.68,.74,hn+fn*.5-.25)*smoothstep(.5,.56,fbm3(q*1.7-t*.4));c=mix(c,mix(vec3(.93,.97,1.),uHor,.25),fo*.85*fade);}
float d=dist;c=mix(c,uFogC,smoothstep(uFogN,uFogF,d));
gl_FragColor=vec4(c,1.);}`;
/* ---------- Аніме-стиль: двотонове світло + чорнильні контури ---------- */
/* ---- 3D voyage: day/night, weather, compass ---- */
const VSKY={ov:null};
/* ================= Crew bonds «Узи команди» ================= */
const BLV=[0,2,5,9,14,20],BNAME=['Новачок на борту','Знайомий','Товариш','Друг','Вірний друг','Рідна душа'],BNEED=[1,3,5];
const CSTORY={
 marta:{past:'Виросла на кухні портової таверни, де годувала і піратів, і Патруль. Її вигнали, коли вона нишком нагодувала голодних в\'язнів.',
  ch:[['Біля вогнища Марта зізнається: колись вона пообіцяла зварити суп для матері, але не встигла.','Приготуй страву для когось із близьких і пригости.'],
      ['На камбузі пожежа. Марта рятує не каструлі, а старий зошит із рецептами. Там рецепт її матері, недописаний.','Склади меню здорової їжі на тиждень і дотримайся його 5 днів.'],
      ['Марта варить той самий суп. Плаче вся команда. Навіть ти.','Приготуй складну страву, якої ще ніколи не готував, і поділися з друзями.']],
  combo:{n:'Казан і Клинок',d:'Марта кидає розпечений казан, ти розбиваєш його одним ударом: вибух пари обпікає ворога і лікує тебе.',d0:26,h:.15}},
 luka:{past:'Син маячника. З дитинства рахував зорі. Батька забрав шторм, і Лука досі шукає острів, куди того могло винести.',
  ch:[['Лука показує карту з хрестиком: тут востаннє бачили човен його батька.','Склади план на місяць із трьома великими цілями.'],
      ['Біля одного острова компас Луки бреше. Він боїться, що втратив свій дар.','Тиждень веди щоденник: що зробив сьогодні і що робиш завтра.'],
      ['На старій карті Лука знаходить батьків знак: той вижив і накреслив нові моря.','Досягни однієї з трьох цілей свого місячного плану.']],
  combo:{n:'Зоряний Постріл',d:'Лука вказує на слабке місце, ти б\'єш у ту ж мить: подвійна сила удару.',d0:40}},
 vereta:{past:'Колишня шпигунка Патруля. Втекла тієї ночі, коли наказали спалити рибальське село.',
  ch:[['Вночі Верета стоїть на кормі й дивиться в бік бази Патруля: «Там лишилися ті, хто мені вірив».','Напиши людині, з якою давно не говорив, і віднови зв\'язок.'],
      ['На борт підкинули лист: Патруль знає, де вона. Верета хоче піти сама. Ти не відпускаєш.','Скажи комусь правду, яку довго відкладав.'],
      ['Верета знаходить острів, де народжується туман. Він виникає там, де люди ховають свій страх.','Зроби одну річ, якої давно боявся.']],
  combo:{n:'Тіньовий Вихор',d:'Верета зникає в тумані Міражу, ви б\'єте з двох боків: ворог пропускає хід.',d0:22,s:1}},
 yarema:{past:'Будував кораблі для багатіїв, поки один із них не потонув через економію на дошках. Вину повісили на Ярему.',
  ch:[['Ярема латає корпус і бурчить: на цьому кораблі жоден цвях не стоїть криво.','Полагодь удома щось, що давно зламане.'],
      ['Шторм ламає щоглу. Ярема працює всю ніч і вперше в житті просить допомоги.','Зроби щось власними руками разом із кимось.'],
      ['Ярема показує тобі першому креслення корабля, що пройде крізь будь-який шторм.','Заверши руками великий проєкт від початку до кінця.']],
  combo:{n:'Залізна Пастка',d:'Ярема ставить барикаду, ворог б\'ється об неї: два щити і контрудар.',d0:14,sh:2}},
 sonya:{past:'Грала на вулицях портів за мідяки. Патруль забороняв її пісні, бо після них люди ставали сміливими.',
  ch:[['Соня грає вночі тиху мелодію без слів. Каже, що слова до неї загубилися.','Послухай новий альбом від початку до кінця і розкажи, що відчув.'],
      ['Соня застудилася й утратила голос. Вона боїться, що назавжди. Команда співає за неї.','Виступи перед людьми: пісня, тост чи розповідь.'],
      ['Соня знаходить слова. Вони про тебе і про команду. Пісня летить над усім морем.','Створи щось творче (вірш, пісню, малюнок, відео) і покажи людям.']],
  combo:{n:'Бойовий Ритм',d:'Соня задає ритм, і твої удари йдуть у такт: три удари поспіль.',d0:12,x:3}},
 orest:{past:'Лікував усіх без розбору, і піратів, і Патруль. За це його вигнали з академії медицини.',
  ch:[['Орест погано спить і приховує це. Каже, що лікар не має права втомлюватися.','Тиждень лягай спати до 23:30.'],
      ['На борту хвороба. Орест не спить три ночі й падає. Тепер ти доглядаєш за ним.','Допоможи комусь, хто захворів або дуже втомився.'],
      ['Орест знаходить ліки від втоми. Це не трава, а люди, які поруч.','Місяць здорових звичок (сон, вода, рух): щонайменше 20 днів.']],
  combo:{n:'Голка і Клинок',d:'Орест влучає в нервову точку, ти добиваєш: ворог оглушений, а ти лікуєшся.',d0:14,s:1,h:.25}},
 taras:{past:'Виріс у рибальському селі й гарпуном відбивався від морських звірів. Колись програв двобій і досі не пробачив собі.',
  ch:[['Тарас тренується до світанку: «Я ще не готовий».','Тренуйся тричі на тиждень два тижні поспіль.'],
      ['Тарас зустрічає того, хто його переміг. Хоче битися відразу. Ти зупиняєш.','Пробач комусь або сам попроси вибачення.'],
      ['Чесний двобій. Тарас перемагає і першим подає руку.','Візьми участь у змаганні або побий свій рекорд.']],
  combo:{n:'Гарпун Бурі',d:'Тарас кидає гарпун, ти летиш по линві до ворога: два потужні удари.',d0:18,x:2}},
 illia:{past:'Його лабораторія вибухнула разом із дипломом. Відтоді він вірить лише в те, що зробив сам.',
  ch:[['Ілля показує креслення двигуна, що працює на мрії. Не працює: «бракує палива».','Тиждень щодня по 30 хвилин вчи нову навичку.'],
      ['Винахід вибухає, і Ілля хоче покинути науку. Ти показуєш, скільки він уже зробив.','Доведи до кінця курс або книжку.'],
      ['Двигун оживає, коли вся команда на борту. Паливо — це спільна мрія.','Зроби власний маленький проєкт (програму, пристрій, сайт) і покажи.']],
  combo:{n:'Колба Хаосу',d:'Ілля кидає колбу, ти підпалюєш її: вибух послаблює удари ворога.',d0:30,w:.85}},
 zlata:{past:'Народилася на сніжному острові, де всім заборонено літати. Втекла звідти на повітряному змії.',
  ch:[['Злата прокидається раніше за всіх і кличе тебе зустріти світанок.','Прокинься до 6:00 і зустрінь світанок.'],
      ['У шторм Злата падає з неба й боїться злетіти знову.','Зроби щось, чого боїшся: висота, вода, виступ.'],
      ['Злата злітає вище хмар і бачить усі острови. І твій замок.','Тиждень вставай о 6:00 і роби ранкову зарядку.']],
  combo:{n:'Пірце Бурі',d:'Злата підносить тебе в небо, удар згори: велика шкода і щит від наступної атаки.',d0:34,sh:1}},
 bruno:{past:'Колись командував загоном, який загинув через його наказ. Відтоді він лише щит, а не меч.',
  ch:[['Бруно мовчки стоїть на варті щоночі: «Хтось має не спати».','Виконай обіцянку, яку дав комусь.'],
      ['Бруно отримує рану, захищаючи тебе, і злиться, що ти ризикував.','Подбай про когось із рідних: допомога, час, розмова.'],
      ['Вперше за багато років Бруно сміється біля вогнища: «Тут ніхто не загине. Я певен».','Тиждень будь опорою для когось, кому важко.']],
  combo:{n:'Бурштинова Стіна',d:'Бруно бере удар на себе, а ти контратакуєш.',d0:20,sh:2}},
 nika:{past:'Розшифрувала таємні листи однієї з Корон і відтоді в розшуку у двох морях.',
  ch:[['Ніка грає з тобою в шахи на палубі й щоразу виграє. Ти просиш навчити.','Розв\'яжи складну задачу або головоломку.'],
      ['Ніка знаходить шифр до Бібліотеки. Але одна частина — в пам\'яті людини, яку вона колись зрадила.','Наведи лад у справах: список, таблиця чи система.'],
      ['Ніка просить вибачення й отримує ключ. Бібліотека за Краєм Карти існує.','Автоматизуй ще одну справу або створи систему, що працює щодня.']],
  combo:{n:'Нульовий Хід',d:'Ніка прораховує бій, ти б\'єш у потрібну мить: +30% сили до кінця бою.',d0:12,p:1.3}},
 arystarkh:{past:'Найстарший у команді. Колись учив королів, а тепер учить тебе.',
  ch:[['Аристарх показує зірку, що світить тисячу років після своєї смерті: «Так і добрі справи».','Прочитай книгу, яка змінює погляд на життя.'],
      ['Аристарх хворіє і просить тебе перейняти його записи.','Навчи когось того, що вмієш сам.'],
      ['Ви разом зустрічаєте світанок над Краєм Карти.','Запиши свої 5 головних життєвих уроків і поділися ними з кимось.']],
  combo:{n:'Світло Маяка',d:'Світло розвіює ілюзії: ворог оглушений на два ходи.',d0:10,s:2}}};
const bondOf=id=>(inv.bond&&inv.bond[id])||{};
const bondXp=id=>{const b=bondOf(id);return (b.xp||0)+4*(b.ch||0)};
function bondLv(id){const x=bondXp(id);let l=0;BLV.forEach((v,i)=>{if(x>=v)l=i});return l}
function bondMood(id){const b=bondOf(id);if(!b.talk)return 'чекає першої розмови';const pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};const d=Math.round((pd(todayKey())-pd(b.talk))/864e5);return d<=2?'у доброму настрої':d<=6?'сумує за розмовою':'сумує: понад тиждень без розмов'}
/* the bounty of a friend: a share of the captain's own, and every level of friendship adds a fifth to it */
const BMATE=.2;
function mateSum(c){return Math.max(1e4,total*(+c.share||.05)*(1+BMATE*(c.joined?bondLv(c.id):0)))}
function bondChapter(c){const b=bondOf(c.id),S=CSTORY[c.id];if(!S)return null;const k=b.ch||0;if(k>=3)return {done:true};return {k,open:bondLv(c.id)>=BNEED[k],need:BNEED[k],t:S.ch[k][0],q:S.ch[k][1]}}
function closeBond(){$('bondO').hidden=true}
function comboFor(){const cr=(world&&world.crew||[]).filter(c=>c.joined&&(bondOf(c.id).ch||0)>=3&&CSTORY[c.id]);if(!cr.length)return null;cr.sort((a,b)=>bondXp(b.id)-bondXp(a.id));return cr[0]}
async function doCombo(){const st=BT;if(!st||st.busy||st.over||st.combo)return;const c=comboFor();if(!c)return;const K=CSTORY[c.id].combo,nm=c.name.split(' ')[0];st.combo=1;st.showCrew=false;st.busy=true;buttons();elmSrc(st,elmMate(c));
  say('Спільний прийом «'+K.n+'»! '+K.d);if(K.p)st.pow*=K.p;const N=K.x||1;let k=0;const hit=()=>k<N&&BT===st?(k++,dmgE(Math.round(K.d0*st.pow),true)):null;
  await show(st,'combo',c.id,{t:K.n,sub:nm+' і капітан',n:N,hit});if(BT!==st)return;while(k<N)st.v.flat(hit());
  if(K.h){const h=Math.round(st.pmax*K.h);st.php=Math.min(st.pmax,st.php+h);st.v.heal(h)}
  if(K.s)(st.stw=1,st.stun=Math.max(st.stun||0,K.s));if(K.sh)st.shield=(st.shield||0)+K.sh;if(K.w){st.dmin=Math.round(st.dmin*K.w);st.dmax=Math.round(st.dmax*K.w);st.bound=1}
  (st.asd=st.asd||{})[c.id]=1;hud();if(!st.dummy&&st.ehp<=0)return win();await elmOut(st);await foeBroke(st);if(BT!==st)return;st.busy=false;buttons()}
async function guardSave(){const st=BT;if(st.guard||st.dummy)return;const g=(world&&world.crew||[]).filter(c=>c.joined&&bondLv(c.id)>=4).sort((a,b)=>bondXp(b.id)-bondXp(a.id))[0];if(!g)return;
  st.guard=1;const h=Math.round(st.pmax*.25);st.php=Math.min(st.pmax,st.php+h);say(g.name.split(' ')[0]+' кидається між тобою і ворогом: «Капітана не віддам!» +'+h+' здоров\'я.');await show(st,'guard',g.id,{v:h});hud()}
function bondBattleXp(){const st=BT;if(!st||st.dummy||!st.asd)return;const tk=todayKey(),ids=Object.keys(st.asd).filter(id=>bondOf(id).bd!==tk);if(!ids.length)return;
  saveInv(n=>{n.bond=n.bond||{};for(const id of ids){const r=n.bond[id]=n.bond[id]||{};r.bd=tk;r.xp=(r.xp||0)+1}})}

/* ================= gfx + fruit: smooth sea life, mirage powers, fruit book, mastery ================= */
/* ---- Fruit mastery & book ---- */
const FMSTEP=[0,5,15,30,50,80,120,170,230,300,400],FMNAME=['Новачок туману','Учень серпанку','Тінь у тумані','Майстер подвійників','Ткач ілюзій','Мандрівник крізь туман','Пан фата-моргани','Легенда маяків','Повелитель серпанку','Живий міраж','Володар Міражу'];
function fmXp(){return +(inv.fm||0)}
function fmLv(){let l=0;FMSTEP.forEach((v,i)=>{if(fmXp()>=v)l=i});return l}
let fmPend=0,fmTimer=0;
let fmTr=null;function fruitUse(n,tr){if(tr){const k=todayKey(),q=fmTr&&fmTr.d===k?fmTr:inv.fd&&inv.fd.d===k?inv.fd:{d:k,n:0};n=Math.min(n,Math.max(0,5-q.n));if(!n)return;fmTr={d:k,n:q.n+n}}fmPend+=n;clearTimeout(fmTimer);fmTimer=setTimeout(()=>{const a=Math.min(fmPend,12);fmPend=0;const was=fmLv();saveInv(x=>{x.fm=(+x.fm||0)+a;if(fmTr)x.fd=fmTr}).then(()=>{if(fmLv()>was){chime(3);voyNote('Майстерність Плоду зросла: «'+fmName(fmLv())+'»!')}render()})},1500)}
const FBOOK={
 legend:'Кажуть, Плід Міражу визріває на дереві, що росте на острові, якого немає на жодній карті. Цей острів видно лише в спеку над гарячим морем, і він зникає, щойно до нього підпливеш. Раз на сто років морський туман збирається в одну краплю, і з неї визріває плід кольору перлини.',
 look:'Перламутровий, ніби зроблений із застиглого туману. Усередині повільно кружляють срібні завитки. Якщо довго дивитися, у них видно обличчя того, хто дивиться.',
 owners:[['Сивий Лис Арно','Контрабандист, що триста днів водив флот Патруля за власним подвійником. Загинув не в бою: засумнівався в собі посеред шторму, і всі ілюзії зникли разом.'],
  ['Мара Сріблясті Очі','Акторка мандрівного театру, яка грала цілі вистави сама, з десятком своїх копій. Сховала плід у скрині й наказала віддати «тому, хто хитрує заради добра».']],
 secrets:[[0,'Подвійник бачить те, що бачиш ти. Якщо заплющити очі, можна дивитися його очима.'],
  [1e7,'Туман пам\'ятає форми. Чим частіше ти створюєш ілюзію, тим довше вона живе.'],
  [5e7,'Ілюзії сильніші вночі й у тумані, а на світанку вони найкрасивіші.'],
  [1e8,'Туманний крок не має меж, доки в повітрі є хоч крапля вологи. Навіть дощ — це двері.'],
  [3e8,'Фата-моргана показує не лише ворогам. Якщо подивитися в неї самому, побачиш свою мрію і шлях до неї.'],
  [1e9,'Пробуджений Міраж перестає бути обманом: те, у що повірило достатньо людей, стає справжнім. Хоча б на одну ніч.'],[2e9,'Кожен із Тисячі Корсарів — це версія тебе, яка колись не здалася. Тому їх так багато.'],[5e9,'Світ-Міраж не обманює. Він показує світ таким, яким ти його зробиш.']],
 weak:'Сумнів у собі гасить двійників. Тому кожна справа, яку ти доводиш до кінця в житті, робить Плід сильнішим: що більше в тебе віри в себе, то довше живуть ілюзії.'};
let fruitArtRaf=0;
/* ================= Abilities for every fruit: [name, desc, kind, mult]; last two are ultimates ================= */
const FAB={
 "Плід Сузір'їв":[['Нитка Шляху','Показує слабке місце: наступний удар критичний.','crit',1],['Зоряний Приціл','Постріл з арбалета по світлій нитці.','dmg',1.3],['Карта Небес','Бачить удар наперед і відводить його.','shield',1],['Сузір\'я Мисливця','Зорі складаються в лук: сотня світлих стріл.','dmg',2.4],['Небесна Навігація','Увесь бій видно наперед: команда б\'є на 40% сильніше.','pow',2.6]],
 'Плід Ритму':[['Збитий Такт','Ворог спотикається і пропускає хід.','stun',1],['Марш Команди','Усі б\'ють у такт, удари сильнішають.','pow',1.2],['Колискова','Тиха мелодія загоює рани.','heal',1],['Симфонія Бурі','Ритм грому зупиняє ворога на два ходи.','stun',2.2],['Пісня Всіх Островів','Дзвенить усе море: хвиля звуку збиває ворога.','dmg',2.6]],
 'Плід Вітрила':[['Порив','Ривок з неба: удар критичний.','crit',1],['Парус-Щит','Тканина ловить ворожий удар, як вітер.','shield',1],['Пікірування','Падає з висоти просто на ворога.','dmg',1.4],['Буревій','Смерч із тисячі вітрил.','dmg',2.3],['Політ над Світом','Підносить капітана в небо: два удари ворога мимо.','shield',2.4]],
 'Плід Бурштину':[['Бурштинова Броня','Вкриває капітана живим бурштином.','shield',1],['Застигла Крапля','Запечатує ворогові ноги.','stun',1],['Теплий Бурштин','Бурштин зберігає тепло і лікує.','heal',1.1],['Вічна Краплина','Ворог застигає в бурштиновій краплі.','stun',2.2],['Стіна Тисячі Років','Бурштиновий бастіон, який не пробити.','shield',2.4]],
 'Плід Маяка':[['Промінь Правди','Сліпить ворога.','stun',1],['Розвіяна Ілюзія','Світло показує, куди бити: критичний удар.','crit',1],['Світло Додому','Тепле світло загоює рани.','heal',1],['Вогонь Тисячі Маяків','Промені з усіх боків пропікають ворога.','dmg',2.5],['Ніч без Темряви','Світло таке яскраве, що ворог два ходи нічого не бачить.','stun',2.4]],
 'Плід Смоли':[['Липка Палуба','Ворог прилипає до дошок.','stun',1],['Смоляна Куля','Гаряча липка куля.','dmg',1.1],['Смоляна Кірка','Застигла смола тримає удар.','shield',1],['Смоляне Болото','Вся палуба стає болотом.','stun',2.2],['Дерево-Велетень','Зі смоли виростає дерево і б\'є гілкою.','dmg',2.2]],
 'Плід Справжньої Ціни':[['Оцінка Ворога','Бачить, чого вартий кожен рух ворога: удар критичний.','crit',1],['Торг','Вигідний обмін силами: удари сильнішають.','pow',1],['Дорога Помилка','Ворог платить за власний удар.','dmg',1],['Ціна Всього','Знає ціну кожної секунди бою: сила +35%.','pow',2.4],['Банкрутство','Ворог раптом розуміє, що все втратив, і завмирає.','stun',2]],
 'Плід Панцира':[['Панцир','Спина стає черепашачим панциром.','shield',1],['Таран','Удар панциром з розгону.','dmg',1.2],['Сховатися','Ховається в панцир і відпочиває.','heal',1],['Черепаха-Острів','Панцир завбільшки з острів накриває команду.','shield',2.4],['Удар Тисячолітнього Панцира','Вся вага черепахи-велетня в одному ударі.','dmg',2.3]],
 'Плід Перцю':[['Пекучий Подих','Видих пекучого жару.','dmg',1],['Перцеві Сльози','Ворог плаче і не бачить.','stun',1],['Гострий Запал','Жар у крові: удари сильнішають.','pow',1.1],['Вулкан Чилі','Стовп червоного вогню.','dmg',2.6],['Червоний Туман','Хмара перцю: ворог чхає два ходи.','stun',2]],
 'Плід Ввічливості':[['Перепрошую','Ворог вибачається. Б\'є все одно.','none',1],['Чемний Уклін','Вклоняється так вчасно, що удар пролітає над головою.','shield',.8],['Подяка','Щире «дякую» трохи загоює рани.','heal',.6],['Офіційне Вибачення','Ворог так довго вибачається, що пропускає хід.','stun',1.8],['Чайна Церемонія','Усі сідають пити чай. Капітан відпочиває.','heal',1.5]],
 'Плід Патоки':[['Густе Повітря','Ворог рухається, як уві сні.','stun',1],['Солодка Пастка','Липка хвиля патоки.','dmg',1],['Медовий Щит','Удар грузне в патоці.','shield',1],['Сон Патоки','Ворог засинає на два ходи.','stun',2.4],['Море Патоки','Усе море густішає: команда б\'є сильніше.','pow',2]],
 'Плід Блискавичного Кроку':[['Ривок','Удар раніше, ніж ворог його бачить: критичний.','crit',1],['Десять Кроків','Десять ударів за одну мить.','dmg',1.3],['Тінь Швидкості','Ворог б\'є в тінь, яка лишилася позаду.','shield',1],['Тисяча Ударів за Мить','Ворог навіть не встигає впасти між ударами.','dmg',2.6],['Швидше за Світло','Час ніби сповільнюється для всіх, крім команди.','pow',2.4]],
 'Плід Заводного Серця':[['Завод','Накопичує силу: удари сильнішають.','pow',1],['Пружний Удар','Вивільнена пружина б\'є втричі сильніше.','dmg',1.4],['Шестерні-Щит','Обертові шестерні відбивають удар.','shield',1],['Потрійна Пружина','Три пружини вистрілюють одна за одною.','dmg',3],['Вічний Механізм','Серце не зупиняється: сила росте до кінця бою.','pow',2.6]],
 'Плід Глибини':[['Тиск Безодні','Розчавлює ворога вагою моря.','dmg',1],['Холодна Течія','Крижана вода сковує рухи.','stun',1],['Темна Вода','Стіна темної води перед капітаном.','shield',1],['Падіння у Безодню','Ворог провалюється на саме дно.','dmg',3],['Серце Океану','Сила моря повертає команді сили.','heal',2]],
 // rivals (shown in the fruit list)
 'Плід Калюжі':[['Мокрий Слід','Лишає калюжу. Іноді хтось у неї наступає.'],['Бризок в Око','Хлюп! Неприємно, але не боляче.'],['Калюжа під Ногами','Ворог посковзнувся. Або ні.'],['Глибока Калюжа','Цілих п\'ять сантиметрів глибини!'],['Потоп у Склянці','Справжній потоп. У склянці.']],
 'Плід Світанку':[['Ранковий Промінь','Засліплює ворогів.'],['Тепле Світло','Зцілює союзників.'],['Сонячний Спис','Спис із чистого світла.'],['Схід Сонця','Сліпить усіх на полі бою, окрім своїх.'],['Вічний Полудень','Ніч не настає, поки він стоїть. Ілюзії Міражу тут слабшають.']],
 'Плід Шпильки':[['Колючий Ґудзик','Ґудзик стає голкою.'],['Дощ Монет-Голок','Жменя монет летить, як стріли.'],['Їжак із Ложок','Ложки настовбурчуються голками.'],['Тисяча Шпильок','Усе дрібне довкола стає колючим.'],['Острів-Подушечка','Цілий острів, утиканий шпильками.']],
 'Плід Протягу':[['Чих','Від протягу всі чхають.'],['Холодний Струмінь','Крижаний вітер у спину.'],['Двері Навстіж','Протяг відчиняє все навколо.'],['Вітер Усіх Вікон','Протяг із тисячі вікон одразу.'],['Великий Протяг','З корабля здуває навіть якір.']],
 'Плід Якоря':[['Важка Рука','Удар важкий, як якір.'],['Якір-Кайдани','Ворог не може зрушити з місця.'],['Тягар Моря','Корабель ворога осідає у воду.'],['Дно Світу','Тягне все довкола на дно.'],['Корабель-Камінь','Цілий флот стає важким, як скеля.']],
 'Плід Сирени':[['Зачарований Голос','Вороги слухаються пісні.'],['Тиша','Забирає звук: накази капітана не чути.'],['Пісня Сну','Ворожа команда засинає.'],['Хор Глибин','Співає все море, і ніхто не може опиратися.'],['Безмовне Море','На милі довкола зникає будь-який звук.']],
 'Плід Імли':[['Холодний Двійник','Темна копія твого подвійника.'],['Імла Правди','Ховає справжнє, показує фальшиве.'],['Крок крізь Імлу','Зникає й з\'являється за спиною.'],['Дзеркало Міражу','Копіює силу Плоду Міражу проти тебе.'],['Вічна Імла','Туман, у якому губляться навіть думки.']],
 'Плід Вироку':[['«Не бити»','Удари в межах погляду зупиняються.'],['«Не рухатись»','Тіла застигають.'],['«Не дихати»','Найстрашніший наказ.'],['Закон Моря','Його слово стає законом для всього моря.'],['Останній Вирок','Вирок, який не можна оскаржити. Лише Воля Капітана може йому опиратися.']],
 // the Five Crowns: two ultimates on top of their known abilities
 'Плід Коралу':[['Риф, що Ковтає Флот','Кораловий риф виростає з дна і ковтає цілі флоти.'],['Коралове Серце Світу','Все море довкола стає живим коралом.']],
 'Плід Ртуті':[['Срібна Буря','Мільйони краплин ртуті ріжуть, як леза.'],['Тисяча Дзеркал','Кожна краплина — дзеркало, і в кожному — Сельва.']],
 'Плід Відлуння':[['Луна Кінця Світу','Звук, від якого тріскаються скелі.'],['Тиша після Грому','Після неї не чути навіть власного серця.']],
 'Плід Бурекрила':[['Вічний Шторм','Шторм, що не стихає роками.'],['Крило над Усіма Морями','Тінь крил накриває всі моря одночасно.']],
 'Плід Чорнила':[['Порожня Сторінка','Стирає з бою все, що ти встиг зробити.'],['Перепис Історії','Переписує минуле бою, як йому заманеться.']],
 // tavern rumours
 'Плід Шкарпетки':[['Знахідка','Знаходить загублену шкарпетку. Одну.'],['Пара!','Раз у житті знаходить обидві. Легенда.']],
 'Плід Позіхання':[['Позіх','Усі довкола позіхають.'],['Велика Дрімота','Засинає весь порт. І власник теж.']],
 'Плід Холодного Чаю':[['Чай','Будь-який напій стає холодним чаєм.'],['Чайний Океан','Море на милю довкола стає холодним чаєм.']],
 'Плід Тіні Чайки':[['Тінь у Небі','Летить тінню птаха.'],['Зграя Тіней','Сотня тіней чайок затуляє сонце.']]};
const KINDN={dmg:'удар',heal:'лікування',crit:'критичний удар',shield:'щит',stun:'оглушення',pow:'посилення',none:'жарт'};
const fabOf=f=>f&&FAB[f.name]||null;
// crew fruit: regular abilities unlock with bond (0, 1, 2); ultimates at bond 3 and 5
const CFNEED=[0,1,2,3,5];
// ultimate powers of the crew, one for a fight. two friends offer theirs, every fight others; a friend alone offers both of his
function crewUlts(){const st=BT,L=[];if(!st)return L;for(const c of (world&&world.crew||[]).filter(c=>c.joined)){const f=crewFruit(c),l=bondLv(c.id);if(f&&MATES.has(f.name)&&l>=3)L.push({c,f,l})}
  const n=L.length,o=crewOf(st),top=q=>q.l>=5?4:3,one=(q,i)=>({c:q.c,P:MATES.power(q.f.name,i,mateM(st,q.c,q.f))});if(!n)return[];if(n===1)return(L[0].l>=5?[3,4]:[3]).map(i=>one(L[0],i));
  const a=L[o%n],b=L[(o+1+Math.floor(o/n)%(n-1))%n];return[one(a,top(a)),one(b,3)]}
async function doCrewUlt(i){const st=BT,u=crewUlts()[i];if(!st||st.busy||st.over||st.cult||!u)return;st.cult=1;st.showCrew=false;st.busy=true;buttons();const nm=nm1(u.c);(st.asd=st.asd||{})[u.c.id]=1;elmSrc(st,elmMate(u.c));
  if(!(await mateDeed(st,u.c.id,u.P,{cut:1,sub:nm,say:'Ультимативна сила! '+nm+': «'+u.P.n+'». '+u.P.d})))return;
  if(!st.dummy&&st.ehp<=0)return win();await elmOut(st);await foeBroke(st);if(BT!==st)return;st.busy=false;buttons()}
// the captain falls: a wall of a thousand years or the heart of the ocean may still hold him
async function mateSave(st){const q=st.mt?MATES.save(st):0;if(!q)return;hud();if(q===1)return say('Стіна Тисячі Років: зараз тебе неможливо здолати.');say('Серце Океану б\'ється. Море повертає тебе в бій!');await show(st,'revive',{v:st.php})}
// the powers of a friend, piece by piece. o.show: how many of them can be read, o.need and o.lv: with which friendship they open, o.id: who shows them
function mateList(k,o={}){const n=MATES.S[k].p.length,d=el('details','fab kit'),ul=el('ul'),sh=o.show==null?n:Math.min(o.show,n),m=o.m||1;d.append(el('summary',null,sh<n?'Здібності: відкрито '+sh+' з '+n:'Здібності ('+n+')'));let done=0;
  const fill=()=>{if(done)return;done=1;for(let i=0;i<n;i++){const P=MATES.power(k,i,m),li=el('li',P.ult?'ult':''),t=el('div'),star=P.ult?'★ ':'';if(i>=sh){li.classList.add('lock');li.append(icEl('lock','big'));t.append(el('b',null,star+'???'),el('p',null,o.why||'Відкриється по ходу гри.'));li.append(t);ul.append(li);continue}
    const lk=o.need&&o.lv<o.need[i],b=btn('mini pl','',()=>mateTry(k,i,o.id),'play');b.setAttribute('aria-label','Показати в бою: '+P.n);b.title='Показати в бою';t.append(el('b',null,star+P.n),el('p',null,P.d),rulEl(MATES.rule(P.R,powM())));if(lk)t.append(el('small',null,'Відкриється на рівні дружби «'+BNAME[o.need[i]]+'».'));if(lk)li.classList.add('lock');li.append(icEl(P.ic,'big'),t,b);ul.append(li)}};
  d.addEventListener('toggle',()=>{if(d.open)fill()});if(o.open){fill();d.open=true}d.append(ul);return d}
// what a friend without a fruit does in a fight
function mateOwn(c){const k='@'+c.id;if(!MATES.has(k))return null;const P=MATES.power(k,0,mateM(null,c,null)),li=el('li'),d=el('div','fab kit'),ul=el('ul'),t=el('div'),b=btn('mini pl','',()=>mateTry(k,0,c.id),'play');b.setAttribute('aria-label','Показати в бою: '+P.n);b.title='Показати в бою';t.append(el('b',null,P.n),el('p',null,P.d),rulEl(MATES.rule(P.R,powM())));li.append(icEl(P.ic,'big'),t,b);ul.append(li);d.append(ul);return d}
const mateTry=(k,i,id)=>openBattle({name:'Опудало',title:'для тренувань',dummy:true,unlock:0},{mate:{k,i,id}});
function fabList(f,opt){const base=(f.abilities||[]).map(a=>[a.n||a.name,a.d||a.desc,null,null,a.ult?1:0]),X=FAB[f.name]||[];const A=base.length?[...base,...X.map(a=>[a[0],a[1],null,null,1])]:X.map((a,i)=>[...a.slice(0,4),(X.length===5&&i>=3)||(X.length===2&&i===1)?1:0]);if(!A.length)return null;const d=document.createElement('details');d.className='fab';d.append(el('summary',null,'Здібності ('+A.length+')'));const ol=el('ul');
  A.forEach((a,i)=>{const ult=!!a[4];const hid=opt&&opt.show!=null&&i>=opt.show;if(hid){const li=el('li','lock'+(ult?' ult':''));li.append(el('b',null,'🔒 '+(ult?'★ Ультимативна: ':'')+'???. '),opt.why||'Відкриється по ходу гри.');ol.append(li);return}const lk=opt&&opt.need&&opt.lv<opt.need[i];const li=el('li',(ult?'ult':'')+(lk?' lock':''));li.append(el('b',null,(lk?'🔒 ':'')+(ult?'★ ':'')+a[0]+'. '),a[1]+(a[2]&&KINDN[a[2]]?' ('+KINDN[a[2]]+')':'')+(lk?' Відкриється на рівні дружби «'+BNAME[opt.need[i]]+'».':''));const fm=foeRule(f.name,a[0]);if(fm)li.append(fm);ol.append(li)});d.append(ol);if(opt&&opt.show!=null){const n=Math.min(opt.show,A.length);d.querySelector('summary').textContent='Здібності: відкрито '+n+' з '+A.length;if(opt.open)d.open=true}return d}
// a fruit with rules of its own, piece by piece: a picture, a name, a few words and the rule itself in small pieces
const powM=()=>1+.15*lg10(Math.max(0,total)/1e6),frIc=i=>{const f=FRD();return f&&f.kit?f.id+':'+i:undefined};
const rulEl=L=>{const p=el('div','rul');for(const[t,c]of L)p.append(el('span',c,t));return p};
// what a power of a rival or a Crown does in a fight
const foeRule=(fruit,name)=>{const m=FOES.find(fruit,name);return m?rulEl(FOES.rule(m.r)):null};
function heartEl(id){const h=FRU.heart(id,powM()),d=el('div','hrt'),t=el('div');d.style.setProperty('--hc',h.c);d.append(icEl(id+':0'));t.append(el('b',null,h.n),el('p',null,h.t));d.append(t);return d}
const fruitTry=(id,act)=>openBattle({name:'Опудало',title:'для тренувань',dummy:true,unlock:0},{fruit:id,act});
function kitList(id){const d=el('details','fab kit'),L=FRU.powers(id,powM()),ul=el('ul');d.append(el('summary',null,'Здібності ('+L.length+')'));let done=0;
  d.addEventListener('toggle',()=>{if(done||!d.open)return;done=1;for(const a of L){const li=el('li',a.ult?'ult':''),t=el('div'),n=a.name.replace(/^(Ультимативна|Пробудження): /,''),b=btn('mini pl','',()=>fruitTry(id,a.id),'play');b.setAttribute('aria-label','Показати в бою: '+n);b.title='Показати в бою';t.append(el('b',null,(a.ult?'★ ':'')+n),el('p',null,a.about),rulEl(a.rule));li.append(icEl(a.ico,'big'),t,b);ul.append(li)}});d.append(ul);return d}
function fabCount(f){if(!(f.abilities||[]).length&&MATES.has(f.name))return MATES.S[f.name].p.length;const b=(f.abilities||[]).length,X=(FAB[f.name]||[]).length;return b?b+X:X}
const NEWFAB=['mirror','chains','glare','thousand','world'];

/* ---------- loading of three.js ---------- */
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let three=null,lastC=null;
function loadThree(){
  if(window.THREE)return Promise.resolve();
  if(three)return three;
  three=new Promise((ok,no)=>{const sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';sc.onload=ok;sc.onerror=no;document.head.append(sc)});
  return three;
}
const PAL=[['#e63b2e','#2b1a10'],['#ffb627','#5a2d0c'],['#2e9e4f','#14110e'],['#2f6fde','#3a2412'],['#9b4dca','#e8c547'],['#ff7f50','#1d1d1d'],['#13a6a6','#7a3b12'],['#f2f2f2','#b5651d']];


/* ================= out to sea: the sea lives in sail.js, here is all that the captain sees and presses ================= */
let VOY=null,sailP=null;
/* what real deeds have left on the ship: counted from the journal each time */
let traceP=null;const loadTrace=()=>traceP||(traceP=Promise.all([loadTalk(),typeof TRACE==='undefined'&&addScript('trace.js')]).then(()=>L=>TRACE.read(L||entries,TALK)).catch(e=>{traceP=null;throw e}));
function loadSail(){return sailP||(sailP=(async()=>{await loadFight();await Promise.all([typeof SAIL==='undefined'&&addScript('sail.js'),typeof DECK==='undefined'&&addScript('deck.js').catch(e=>console.warn(e)),loadTrace().catch(e=>console.warn(e))]);FIGHT.init(THREE);SAIL.init(THREE);if(typeof DECK!=='undefined')DECK.init(THREE);return SAIL})().catch(e=>{sailP=null;throw e}))}
// the sea under the Well: its code comes only when somebody goes down
// the post of the wild islands: people, letters, the album of stamps
let postP=null,PST=null;function loadPost(){return postP||(postP=(async()=>{if(typeof POST==='undefined')await addScript('post.js');await loadAtlas();PST=POST.ui({wanted:id=>openWanted(id),get inv(){return inv},get entries(){return entries},get poster(){return poster},get VOY(){return VOY},WILD,SEA5,sea5,seaAt,secName,secOf,reach,opens:u=>opensAt(u),saveInv,faceEl,el,btn,icEl,note,fmt,SND,chime,pickArt,rng,hashS,todayKey,showLoot,openVoyage,loadAtlas,refresh:()=>{if(world)renderWorld()}});if(world)renderWorld();return PST})().catch(e=>{postP=null;throw e}))}
let deepP=null;function loadDeep(){return deepP||(deepP=(async()=>{await loadSail();if(typeof DEEP==='undefined')await addScript('deep.js');DEEP.init(THREE);const S=DEEPS({get inv(){return inv},get entries(){return entries},get VOY(){return VOY},saveInv,passed,faceEl,el,btn,icEl,note,ask,fmt,deskOn,openDesk,SND,chime,siegeBox,SG2,pickArt,rng,hashS,todayKey,showLoot,wildLoot,crewOn,shipLook,shipLv,capSpec,LOWFX,reduce,openVoyage,closeVoyage,WELL,setRel,deedIc});S.css();return S})().catch(e=>{deepP=null;throw e}))}
const isDeep=()=>!!(inv.deep&&inv.deep.in&&passed('well'));
let wellBusy=false;async function goDown(){if(wellBusy)return;wellBusy=true;try{const S=await loadDeep();await S.descent()}catch(e){console.warn(e);note('Не вдалося підготувати спуск. Перевір інтернет і спробуй ще раз.')}wellBusy=false}
// a look over the edge, while the guard still stands there
async function lookDown(){if(wellBusy)return;wellBusy=true;try{const S=await loadDeep();await S.peek()}catch(e){console.warn(e);note('Не вдалося зазирнути вниз. Перевір інтернет і спробуй ще раз.')}wellBusy=false}
const wellTxt=()=>inv.deep?'Спуститися знову':'Спуститися в Колодязь';

const shipLv=()=>SHIPYARD.filter(s=>total>=s.u).length;
const shipLook=()=>poster.ship&&typeof poster.ship==='object'?poster.ship:undefined,shipC=(k,d)=>{const s=shipLook(),c=s&&s[k];return /^#[0-9a-f]{6}$/i.test(c||'')?c:d};
const milesT=n=>{const a=n%10,b=n%100;return fmt(n)+(a===1&&b!==11?' миля':a>1&&a<5&&(b<12||b>14)?' милі':' миль')};
const REGS={'Світанкове море':'Тут починають усі: тепла вода й лагідний вітер','Крижане море':'Крига скрипить, а вітер ні в кого не питає дозволу','Сутінкове море':'Сонце тут ніколи не сідає до кінця','Бурштинове море':'Вода кольору меду й довгі спокійні хвилі','Новий Обрій':'За другим хребтом карти брешуть','Гирло Течії':'Вода вже тягне на схід, до Брами','Велика Течія':'Течія несе корабель сама, тільки тримай кермо','Німі Води':'Майже без вітру. Чути, як дихає море'};
const VIEWN={helm:'Від штурвала',eyes:'Очима капітана',bow:'З носа корабля',nest:'З марса на щоглі',stern:'За кормою',side:'Збоку'};
const TIMEN={day:'День',dusk:'Сутінки',night:'Ніч',storm:'Шторм',fog:'Туман',rain:'Дощ'};
const FINDS={barrel:['Бочка в хвилях',10,20],crate:['Ящик з чужого корабля',16,30],bottle:['Пляшка з запискою',5,10],chest:['Скринька!',40,90]},FINDMAX=12;
const NOTES=['Хто ловить вітер, той не рахує милі.','Якщо туман співає, пливи на другий куплет.','Я сховав скарб так добре, що й сам його шукаю.','Не довіряй чайці, яка мовчить.','Брама відчиняється не силі, а гучному імені.','У Німих Водах кричи. Просто щоб почути себе.','Ліві чоботи пливуть на захід. Праві ще ніхто не бачив.','Коли компас бреше, питай у кока.','Острів, що ходить, завжди запізнюється на обід.','Капітане, ти забув на березі пляшку. Оцю.','За другим хребтом сонць двоє, а тінь усе одно одна.','Хто причалив у шторм, того запам\'ятають.','Кит не острів. Перевірено двічі.','Якщо ти це читаєш, море досі до тебе говорить.'];
const VHOW=['Крути штурвал або тисни A і D, щоб повертати.','Вітрила піднімають стрілкою вгору або W, спускають S.','Стрілка біля вузлів показує вітер: зелена означає, що він допомагає.','Торкнись назви острова, і корабель сам візьме на нього курс.','Коли з\'явиться коло вітру, натисни, щойно кільця зійдуться.','Потягни море пальцем чи мишею, щоб озирнутися.'];
const homeLvs=()=>Object.fromEntries(HOME.map(h=>[h.id,homeLv(h.id)]));
const shortN=n=>String(n||'').split(/\s+/).find(w=>NM[w])||String(n||'').split(' ')[0];
const crewOn=()=>(world.crew||[]).filter(c=>c.joined);
/* the people who wait on the pier of an island */
function islMen(s,i){const L=[];
  (s.npcs||[]).forEach((q,j)=>{const id=npcLook(q.name);L.push({key:'n'+j,name:shortN(q.name),spec:CAST[id]||CAST.pirat1,mark:!!world.taskPool&&!npcDone(q.name),fid:id,q,j})});
  (world.crew||[]).filter(c=>c.island===s.id&&!c.joined).forEach(c=>L.push({key:'k'+c.id,name:shortN(c.name),spec:CAST[c.id]||CAST.pirat1,mark:true,fid:c.id,c}));
  if(s.boss&&!s.boss.defeated){const lk=lookOf({...s.boss}),sp=CAST[lk.id];if(sp)L.push({key:'b',name:shortN(s.boss.name),spec:sp,mark:true,fid:faceOf(lk),far:1})}
  return L}
/* everything that stands in the sea, in miles of the great map */
function voyWorld(){const P=pos(),O=[],T=reach(),u0=+(world.islands[P.c]||{}).unlock||0,sees=u=>walled(u)===1?'Острів лежить за Хребтом Світу. Спершу треба взяти Браму Течії.':walled(u)?'Острів лежить за другим Хребтом. Дорога туди веде через Колодязь Світу.':'Туман не пускає далі. Острів відкриється з нагородою '+fmt(u)+'.',from=u=>walled(u)?'за Хребтом':'з '+kfmt(u),my={fl:shipC('trim','#7a4fe0'),fb:shipC('gold','#ffc93c')};
  world.islands.forEach((s,i)=>{const u=+s.unlock||0,open=T>=u;O.push({k:'isl',key:'i:'+i,id:s.id,ix:i,x:+s.x,y:+s.y,name:open?s.name:'Невідомий острів',open,seed:((i+1)*.618)%1,lock:sees(u),goal:i===P.n,prog:open?1:i===P.n?Math.max(0,Math.min(1,(total-u0)/Math.max(1,u-u0))):Math.min(1,total/u)*.5,c:i===P.n?'goal':open?'isl':'lock',sub:open?'':from(u),chest:open?(inv.isl&&inv.isl[s.id]?0:1):null,people:open?islMen(s,i):[]})});
  (world.crowns||[]).forEach((k,ci)=>{const u=+k.unlock||0,open=T>=u;O.push({k:'crown',key:'c:'+ci,id:k.id,ix:ci,x:+k.x,y:+k.y,name:open?k.domain:'Володіння Корони',open,lock:walled(u)?sees(u):'Шторм Корони відкидає корабель. Повертайся з нагородою '+fmt(u)+'.',c:open?'crown':'lock',sub:open?'':from(u),people:open?[{key:'crown',name:shortN(k.name),spec:CAST[k.id]||CAST.pirat1,mark:!k.defeated,fid:k.id,idle:'cross'}]:[]})});
  PLACES.forEach((q,pi)=>{if(q.need&&!(inv.wars&&inv.wars[q.need]))return;const g=GEOPOS[q.id]||[q.x,q.y],open=T>=q.unlock;O.push({k:'place',key:'p:'+pi,id:q.id,ix:pi,x:g[0],y:g[1],name:open?q.name:'Дивний острів',open,lock:'Компас тут божеволіє. Острів відкриється з нагородою '+fmt(q.unlock)+'.',c:open?'place':'lock',sub:open?'':'з '+kfmt(q.unlock)})});
  WILD.forEach(w=>{if(T<w.u&&!(inv.wild&&inv.wild[w.id]))return;const f=inv.wild&&inv.wild[w.id];O.push({k:'wild',key:'w:'+w.id,id:w.id,kind:w.k,x:w.x,y:w.y,name:f?w.n:'Невідома земля',open:true,c:'wild',sub:f?PST&&PST.inc(w)?'лист сюди':'':'ще не на карті',w,people:f&&PST?PST.people(w):[]})});
  O.push({k:'home',key:'home',x:HOMEPOS.x,y:HOMEPOS.y,name:'Мій острів',open:true,c:'home',sub:homeStage()[1],lv:homeLvs(),people:crewOn().map(c=>({key:'h'+c.id,name:shortN(c.name),spec:CAST[c.id]||CAST.pirat1,mark:bondOf(c.id).talk!==todayKey(),fid:c.id,c}))});
  [GATE,GATE2].forEach((g,gi)=>O.push({k:'gate',key:g.id,gi,act:'act',hid:1,x:g.x-36,y:g.y,R:1,name:g.n,open:true,c:'gate'}));
  FORTS.forEach((q,i)=>{const won=fortWon(q);O.push({k:'fort',key:'f:'+i,id:q.id,ix:i,act:'act',R:62,seed:.31+i*.11,x:q.x,y:q.y,name:T>=q.u||won?q.n:'Форт Патруля',open:true,c:won?'home':'fort',sub:won?'твій прапор':T>=q.u?'Патруль':from(q.u),won,...my})});
  {const won=passed('well');O.push({k:'well',key:'well',act:'act',R:72,x:WELL.x,y:WELL.y,name:WELL.n,open:true,c:'gate',sub:won?'шлях униз':total>=WELL.u?'варта':'з '+kfmt(WELL.u),won,...my})}
  const cur=world.islands[P.c],nx=world.islands[P.n]||cur;
  WARS.filter(W=>total>=W.u&&!(inv.wars&&inv.wars[W.id])).forEach((W,k)=>O.push({k:'war',key:'war:'+W.id,W,x:+cur.x+Math.cos(-.6+k*1.1)*62,y:+cur.y-58+Math.sin(-.6+k*1.1)*22,name:W.n,open:true,c:'war',sub:'ворожий флот'}));
  const ev=seaEvent(),fx=seaFx(ev),lk=ev.help?CAST[lookId(ev.help.id)]:null;let ex=(+cur.x+ +nx.x)/2+16,ey=(+cur.y+ +nx.y)/2+22;
  O.push({k:'event',key:'event',fx,x:ex,y:ey,R:30,name:ev.merchant?'Мандрівний торговець':ev.n,open:true,c:'event',sub:'подія дня',merchant:ev.merchant,again:!!ev.merchant,spec:ev.merchant?CAST.mokh:lk});
  rivalSpots().forEach(({r,i,x,y})=>{const q=RSHIP[r.id];O.push({k:'mate',key:'r:'+r.id,foe:i,x,y,R:20,name:r.name,open:true,c:'foe',sub:'«'+q[0]+'»',look:q[2],lv:q[1]})});
  mateSea(O);
  return O}
const CP=[['Пн',0],['ПнСх',45],['Сх',90],['ПдСх',135],['Пд',180],['ПдЗх',225],['Зх',270],['ПнЗх',315]];
const VCOL={isl:'#ffffff',goal:'#ffc93c',crown:'#ffb03a',home:'#7cf0a8',wild:'#8fe0ff',war:'#ff6a4a',event:'#ffe27a',place:'#d9c4ff',lock:'#aab4cc',gate:'#e8d2bc',fort:'#9fb8ff',foe:'#ff8a6a',mate:'#ff9ad0'};
/* whom a real deed of these days has inspired; a word about each deed sounds once, afterwards the friend is glad without words */
const vSaid=()=>{try{return JSON.parse(localStorage.getItem('vjoy'))||[]}catch(e){return[]}},vKey=(id,e)=>hashS(id+(e.at||'')+(e.title||''));
const vJoy=()=>loadTalk().then(T=>{const Z=T.zeal(),S=new Set(vSaid()),talk={},used=new Set();for(const id of Object.keys(Z).filter(id=>!S.has(vKey(id,Z[id]))).sort((a,b)=>Z[b].amount-Z[a].amount)){if(used.has(Z[id]))continue;used.add(Z[id]);talk[id]=T.joy(id,Z[id]);if(used.size>1)break}return{Z,talk}}).catch(e=>{console.warn(e);return{Z:{},talk:{}}});
/* which things on board have been seen: a great step of a thing is shown once */
// null = this browser keeps no marks: then nothing is shown as new, otherwise it would be the same show on every visit
const thSeen=()=>{if(window.__things)return window.__things;try{return JSON.parse(localStorage.getItem('vthings'))||{}}catch(e){return null}},thMark=r=>{const o={...thSeen()};for(const t of TRACE.here(r))o[t.k]=t.mark(r);window.__things=o;try{localStorage.setItem('vthings',JSON.stringify(o))}catch(e){}};
function openShip(k){if(VOY)closeVoyage(1);openVoyage({title:1,look:k||'all'})}
async function openVoyage(opt={}){const dp=opt.deep=!!(opt.deep||!opt.title&&!opt.to&&!opt.home&&!opt.at&&isDeep());let DS=null;
  if(VOY){if(VOY.title&&!opt.title)sailOut(opt);return}
  const o=$('voyO'),V={title:!!opt.title,look:opt.title&&opt.look||'',dead:false},plain=!V.title&&!['home','to','dockAt','at','gift','up'].some(k=>opt[k]);V.wait=plain;VOY=V;window.__VOY=V;o.hidden=false;const base=dp?'deep':'';o.className=opt.title?(V.look?'title look':'title'):base;document.body.style.overflow='hidden';
  for(const id of['vCard','vDock','vUndock','vCrs','vGust','vChart','vMore'])$(id).hidden=true;$('vFruit').classList.remove('open');for(const id of['vTags','vToast','vMsg'])$(id).textContent='';$('vReg').className='';
  const load=$('vLoad'),lb=$('vLoadB'),bar=k=>{lb.style.width=Math.round(k*100)+'%'};load.hidden=false;load.classList.remove('off');bar(.04);$('vLoadT').textContent=(world&&world.ship&&world.ship.name?'«'+world.ship.name+'»':'Корабель')+(V.look?' чекає на тебе':' готується до відплиття');
  const old=$('vcv'),cv=document.createElement('canvas');cv.id='vcv';cv.setAttribute('aria-hidden','true');old.replaceWith(cv);
  const fail=t=>{if(VOY!==V)return;closeVoyage();if(!opt.title||V.look)note(t);else $('intro').classList.add('flat')};
  try{await loadSail();if(dp)DS=await loadDeep();else await loadPost().then(()=>POST.cast(CAST)).catch(e=>console.warn(e))}catch(e){console.warn(e);fail('Не вдалося завантажити 3D-море. Перевір інтернет і спробуй ще раз.');return}
  if(V.dead)return;bar(.2);const seaN=dp?DEEP.seaAt:seaAt;V.deep=dp;if(!dp&&!opt.title&&inv.deep&&inv.deep.in)saveInv(n=>{n.deep.in=0;n.deep.sp=null}).catch(e=>console.warn(e));
  const P=pos(),cur=world.islands[P.c],sp=!opt.title&&!opt.home&&inv.mv&&Array.isArray(inv.sp)&&inv.sp.every(n=>isFinite(n))?inv.sp:null;
  const nx=world.islands[P.n]||cur,ca=Math.atan2(nx.x-cur.x,nx.y-cur.y)||0;const st=opt.at||(dp?DS.start():opt.home?{x:HOMEPOS.x+7,y:HOMEPOS.y+34,yaw:Math.PI}:sp?{x:sp[0],y:sp[1],yaw:sp[2]}:{x:+cur.x+Math.sin(ca)*46,y:+cur.y+Math.cos(ca)*46,yaw:ca});
  const sky=seaSky(),time=dp?'deep':VSKY.ov||(sky.wr!=='clear'?sky.wr:sky.ph),tk=todayKey(),fl=inv.fl&&inv.fl.d===tk?inv.fl:{d:tk,n:0,k:[]};
  const pend={gold:0,fk:[],seen:[],mi:0};let seen=seenSecs(),lastSec=-1,px=st.x,py=st.y,saveT=0,E=null,H=null,dockQ=null,back=null,J=null;V.time=time;
  const flush=x=>{clearTimeout(saveT);saveT=0;if(!x&&!pend.gold&&!pend.fk.length&&!pend.seen.length)return Promise.resolve();const q={...pend},at=E?E.pos():null;pend.gold=pend.mi=0;pend.fk=[];pend.seen=[];
    return saveInv(n=>{n.gold=(+n.gold||0)+q.gold;if(q.fk.length){if(!n.fl||n.fl.d!==tk)n.fl={d:tk,n:0,k:[]};n.fl.n+=q.fk.length;n.fl.k=(n.fl.k||[]).concat(q.fk)}if(q.seen.length){n.seen=n.seen||{};for(const s of q.seen)n.seen[s]=1}if(q.mi)n.sm=Math.round((+n.sm||0)+q.mi);if(at&&!V.title){if(dp){if(n.deep){n.deep.sp=[at.x,at.y,at.yaw];n.deep.in=1}}else n.sp=[at.x,at.y,at.yaw]}}).catch(e=>console.warn(e))},later=()=>{if(!saveT)saveT=setTimeout(()=>flush(),6000)};
  const toast=(t,ic,c)=>{const d=el('div','vto'+(c?' '+c:''));if(ic)d.append(icEl(ic));d.append(el('span',null,t));const b=$('vToast');b.append(d);while(b.children.length>3)b.firstChild.remove();setTimeout(()=>d.classList.add('off'),3200);setTimeout(()=>d.remove(),3700)};
  const aside=()=>{if(!E)return;const c=$('vCard');if(c.hidden||E.mode==='sail'){E.shift(0,0);return}const r=c.getBoundingClientRect(),W=innerWidth,H=innerHeight;if(r.width>W*.7)E.shift(0,Math.min(.30,r.height/H*.46));else E.shift(Math.min(.2,r.width/W*.36),0)},cardOff=()=>{$('vCard').hidden=true;back=null;aside()};
  /* the paper with everything about a place or a person */
  const card=(title,nodes,btns,o={})=>{const c=$('vCard'),b=$('vCB');c.hidden=false;b.textContent='';back=o.back||null;if(o.back){const k=btn('mini bk','Назад',()=>o.back(),'back');b.append(k)}
    const h=el('div','vch1');if(o.face)h.append(faceEl(o.face,'tf big'));const t=el('div');t.append(el('h3',null,title));if(o.sub)t.append(el('p','st',o.sub));h.append(t);b.append(h);
    for(const n of nodes)if(n)b.append(typeof n==='string'?el('p',null,n):n);const L=(btns||[]).filter(Boolean);if(L.length){const r=el('div','row');for(const[l,fn,cls,ic]of L)r.append(btn(cls||'mini',l,fn,ic));b.append(r)}b.scrollTop=0;aside()};
  const row=(face,name,sub,mark,fn)=>{const b=el('button','vp');b.type='button';b.append(faceEl(face,'tf'));const t=el('span','vpt');t.append(el('b',null,name),el('span',null,sub));b.append(t);if(mark)b.append(el('i','vpm','!'));b.addEventListener('click',fn);return b};
  const menOf=q=>q.people||[];
  const talk=(q,h)=>{E.talk(h.key);SND.note(520,.08,.03,'triangle');personCard(q,h)};
  // hands for the people of the lower sea
  const kit=dp?{card,row,toast,cardOff,talk,E:()=>E,course:k=>course(k),find:k=>V.objs.find(x=>x.key===k),sync:k=>DS.sync(V,k),docked:k=>!!dockQ&&dockQ.key===k&&E.mode==='dock',alive:()=>VOY===V&&!V.dead}:null;
  const pkit={card,row,talk,cardOff,course:k=>course(k),place:q=>placeCard(q)};
  function personCard(q,h){if(q.k==='wild'&&PST){PST.person(q,h,pkit);return}if(dp){DS.person(q,h,kit);return}const bk=()=>placeCard(q);
    if(h.q){const s=world.islands[q.ix],tk2=world.taskPool?npcTask(q.ix,h.j):null,dn=npcDone(h.q.name),r=el('p','rw');if(tk2)r.append(icEl('bounty'),el('b',null,'+'+fmt(tk2.reward)),el('span',null,' беллі · '+tk2.theme));
      card(h.q.name,[el('p','q','«'+(tk2?tk2.t:h.q.task||'')+'»'),tk2?r:null,el('p','mu',dn?'✓ Сьогодні вже виконано. Завтра тут буде нове завдання.':'Виконай це в житті й розкажи Claude. Завдання змінюються щодня.')],[deskOn()&&!dn&&tk2?['Зроблено',()=>openDesk({card:'npc:'+npcKey(h.q.name)}),'mini gold','check']:null],{face:h.fid,sub:(h.q.who?h.q.who+' · ':'')+s.name,back:bk});return}
    if(h.c&&q.k==='home'){openBond(h.c.id);return}
    if(h.c){const c=h.c,f=crewFruit(c);card(c.name,[el('p','q','«'+(c.quest||'Поклич, коли будеш готовий.')+'»'),el('p','mu','Виконай це в житті, і '+shortN(c.name)+' приєднається до команди.'),c.aspect?'Стиль бою: '+c.aspect+'.':null,f?'Плід: '+f.name+'.':null],[relOf(c.id)?null:['Відмовити',async()=>{if(await ask('Відмовити '+c.name+'? Тут таке запам\'ятовують.')){await saveInv(n=>setRel(n,c.id,{v:-2,why:'Ти відмовив йому в місці на кораблі'}));if(VOY===V)personCard(q,h)}},'mini gh']],{face:c.id,sub:c.role,back:bk});return}
    if(h.key==='b')bossCard(q,bk);if(h.key==='crown')placeCard(q)}
  function bossCard(q,bk){const s=world.islands[q.ix],b=s.boss,lk=lookOf({...b});card(b.name,[b.desc,el('p','mu','Як перемогти в житті: '+(b.how||'')),b.defeated?null:elmRow({...b,title:'Ворог острова '+s.name})],[b.defeated?null:[b.challengeDone?'Фінальний бій':'Тренувальний бій',()=>{cardOff();openBattle({...b,unlock:s.unlock||1e6,title:'Ворог острова '+s.name,ref:{type:'boss',i:q.ix}})},'fight','swords']],{face:faceOf(lk),sub:b.defeated?'Переможений ворог острова':'Ворог острова '+s.name,back:bk})}
  function placeCard(q){dockQ=q;if(dp){DS.card(q,kit);return}
    if(q.k==='isl'){const i=q.ix,s=world.islands[i],men=menOf(q),got=inv.isl&&inv.isl[s.id],tr=treasureOf(i),L=el('div','vpl');
      men.forEach(h=>{if(h.key==='b')return;L.append(row(h.fid,h.q?h.q.name:h.c.name,h.q?(npcDone(h.q.name)?'✓ завдання виконано':'є завдання для тебе'):'шукає капітана',h.mark,()=>talk(q,h)))});
      if(s.boss)L.append(row(faceOf(lookOf({...s.boss})),s.boss.name,s.boss.defeated?'переможено':'ворог острова',!s.boss.defeated,()=>bossCard(q,()=>placeCard(q))));
      card(s.name,[s.desc,(s.activities||[]).length?el('p','mu','Що тут робити: '+s.activities.join(', ')+'.'):null,L.children.length?L:el('p','mu','Сьогодні на пристані нікого. Лише чайки.'),el('p','mu',inv.treas&&inv.treas[s.id]?'✓ Схований скарб острова вже твій.':'Схований скарб: '+tr.how+'.')],[got?null:['Відкрити скриню острова',()=>openChest('isl',i),'chestb','chest'],['Відплисти',()=>E.undock(),'mini onph']],{sub:'Острів '+(i+1)+' з '+world.islands.length});return}
    if(q.k==='home'){const st=homeStage(),L=el('div','vpl'),B=el('div','vpl');menOf(q).forEach(h=>L.append(row(h.fid,h.c.name,h.mark?'хоче поговорити':BNAME[bondLv(h.c.id)],h.mark,()=>openBond(h.c.id))));
      HOME.forEach(h=>{const l=homeLv(h.id),r=el('div','vbl'),t=el('div');t.append(el('b',null,h.n),el('span',null,l?h.lv[l-1]:'ще не збудовано'));r.append(t);if(l<3){const[g,p]=h.cost[l],lk=total<HGATE[l],bk=h.id!=='castle'&&l>=homeLv('castle');if(lk||bk)r.append(el('span','mu',lk?'з '+kfmt(HGATE[l]):'спершу замок'));else{const b=btn('buy',l?'Покращити':'Збудувати',()=>Promise.resolve(buildHome(h.id)).then(()=>{if(VOY===V&&dockQ===q)placeCard(q)})),pr=el('span','prc');pr.append(icEl('coin'),el('b',null,fmt(g)));if(p)pr.append(icEl('pearl'),el('b',null,String(p)));b.append(pr);b.disabled=(inv.gold||0)<g||(inv.pearls||0)<p;r.append(b)}}else r.append(icEl('check','ck'));B.append(r)});
      card('Мій острів',[st[2],L.children.length?L:el('p','mu','На пристані порожньо: команда ще не зібрана. Її люди чекають на інших островах.'),el('h4',null,'Споруди'),B],[inv.homeDay!==todayKey()&&homeScore()?['Зібрати данину · '+fmt(homeIncome()),()=>Promise.resolve(collectHome()).then(()=>{if(VOY===V&&dockQ===q)placeCard(q)}),'chestb','coin']:null,['Відплисти',()=>E.undock(),'mini onph']],{sub:st[1]+' · рівень '+homeScore()+' з 24'});return}
    if(q.k==='crown'){const k=world.crowns[q.ix],sn=STONES.find(x=>x.crown===k.id);card(k.name,[k.defeated?'✓ Цю Корону вже переможено. Її володіння тепер вільні.':k.title+'.',k.fruit?el('p',null,'Плід: '+k.fruit.name+'. '+(k.fruit.desc||'')):null,k.fear?el('p',null,'Чого боятися: '+k.fear):null,el('p','mu','Випробування в житті: '+(k.how||'')),k.defeated?null:elmRow({...k,kind:'crown'}),sn&&!(inv.stones&&inv.stones[sn.id])?el('p','mu','Корона тримає давній камінь. Забрати його можна лише в бою.'):null],[k.defeated?null:[k.challengeDone?'Фінальний бій':'Кинути виклик',()=>{cardOff();openBattle({...k,kind:'crown',title:k.title,ref:{type:'crown',i:q.ix}})},'fight','swords'],['Відплисти',()=>E.undock(),'mini onph']],{face:k.id,sub:k.domain});return}
    if(q.k==='wild'){const w=q.w,h=menOf(q)[0];card(w.n,[w.d,h&&PST?PST.row(q,h,pkit):null,el('p','mu','✓ Острів нанесено на карту. Квадрат '+secName(secOf(w.x,w.y))+'.')],[['Відплисти',()=>E.undock(),'mini onph']],{sub:'Дикий острів · '+seaAt(w.x,w.y)});return}
    if(q.k==='place'){const p=PLACES[q.ix];card(p.name,[p.desc,el('p','mu','Випробування: '+p.task)],[['Відплисти',()=>E.undock(),'mini onph']]);return}
    if(q.k==='gate'){const two=q.gi===1,G=two?GATE2:GATE,op=passed(two?'g2':'g1'),leave=['Плисти далі',cardOff,'mini'];
      if(op)card(G.n,[G.d,two?'Стулки розійшлися, і крізь хребет ллється тепле світло.':'Кам\'яні сторожі опустили списи, ґрати підняті. Далі Велика Течія підхопить корабель сама.'],[['Плисти крізь Браму',()=>{cardOff();const n=V.objs.find(x=>x.id===(two?'arena':'vulkan'));if(n)course(n.key)},'big','boat'],leave],{sub:'Прохід відкрито'});
      else if(two)card(G.n,[G.d,'Неподалік у морі кружляє Колодязь Світу. Схоже, інакше як через нього на той бік не потрапити.'],[['Плисти до Колодязя',()=>{cardOff();course('well')},'big','boat'],leave],{sub:'Зачинено зсередини'});
      else card(G.n,[G.d,...siegeBox(SG1,cardOff)],[leave],{sub:total>=G.u?'Варта чекає на твій виклик':'Штурм можливий з нагородою '+fmt(G.u)});return}
    if(q.k==='fort'){const F=FORTS[q.ix];if(reach()<F.u&&!fortWon(F)){card('Форт Патруля',['Гармати повільно розвертаються до твого корабля. Зі стіни кричать: «Приходь, коли про тебе напишуть у газеті!»',el('p','mu',walled(F.u)?opensAt(F.u)+'.':'Штурм можливий з нагородою '+fmt(F.u)+'.')],[['Розвернути корабель',cardOff,'mini']],{sub:seaAt(F.x,F.y)});return}
      card(F.n,[F.d,...siegeBox(F,cardOff)],[['Плисти далі',cardOff,'mini']],{sub:fortWon(F)?'Узято: тут твій прапор':'Форт Патруля · '+seaAt(F.x,F.y)});return}
    if(q.k==='well'){const op=passed('well');const lk=op?null:btn('mini gold','Зазирнути вниз',lookDown,'eyeI');if(lk)lk.style.justifySelf='start';card(WELL.n,[WELL.d,lk,...siegeBox(SWELL,cardOff)],[op?wellGo():null,['Плисти далі',cardOff,'mini']],{sub:op?'Шлях униз вільний':total>=WELL.u?'Варта чекає на твій виклик':'Штурм можливий з нагородою '+fmt(WELL.u)});return}
    if(q.k==='mate'&&q.foe!=null){const r=world.rivals[q.foe],S=RSHIP[r.id];card(r.name,[r.desc||'',qBox('Випробування',r.how||''),el('p','mu','Нагорода '+fmt(+r.bounty||0)+' беллі.'+(r.fruit?' '+r.fruit.name+'.':'')),elmRow(r),r.challengeDone?null:deskBtn('rival:'+r.id,'Випробування виконано')||null],[[r.challengeDone?'Фінальний бій':'Тренувальний бій',()=>{cardOff();openBattle({...world.rivals[q.foe],ref:{type:'rival',i:q.foe}})},'fight','swords'],hasLetter(r)?['Віддати листа',()=>giveLetter(()=>{if(VOY===V)placeCard(q)}),'mini gold','paper']:null,['Плисти далі',cardOff,'mini']],{face:foeFace(r),sub:(r.rank==='admiral'?'Адмірал Патруля':r.title||'Суперник')+' · корабель «'+S[0]+'»'});return}
    if(q.k==='mate'){const m=mateOf(q.id);if(!m)return;card(m.name,[(m.nick?'«'+m.nick+'». ':'')+'Нагорода '+fmt(m.bounty)+' беллі, '+mateFruit(m)+'.',el('p','mu',raceMi(m)),m.duel?elmRow({mate:{fid:m.fruit}}):null],[m.duel?['Дружній бій',()=>{cardOff();mateDuel(m.id)},'fight','swords']:null,['Відкрити плакат',()=>openMate(m.id),'mini','poster'],['Помахати й плисти далі',()=>{cardOff();SND.fx('win');toast(m.name+' махає у відповідь. Попутного вітру!','heart','g')},'mini']],{face:'@'+m.id,sub:'Корабель'+(m.ship.name?' «'+m.ship.name+'»':' іншого капітана')});return}
    if(q.k==='war'){const W=q.W,r=warReady(W);card(W.n,[warText(W.why),el('p','mu','Готовність: '+r.pct+'% (радимо нагороду '+fmt(W.rec)+'). '+r.v[1]),'Хвиль: '+W.waves.length+'. Головний ворог: '+W.waves[W.waves.length-1][0]+'.',elmRow(warEn(W))],[['Вступити у війну',async()=>{if(r.r<.7&&!(await ask('Розвідка радить почекати до нагороди '+fmt(W.rec)+'. Все одно вступити?')))return;cardOff();openBattle(warEn(W))},'fight','swords'],['Розвернути корабель',cardOff,'mini']],{sub:'Ворожий флот на обрії'})}}
  const wellGo=()=>[wellTxt(),goDown,'big','boat'];
  V.objs=dp?DS.objs():voyWorld();const wsig=()=>total+JSON.stringify([inv.forts,inv.pass,(world.rivals||[]).map(r=>r.defeated?1:0)]);V.sum=wsig();const sig=L=>L.map(h=>h.key+(h.mark?1:0)).join();V.refresh=()=>{if(V.dead||!V.on||V.title)return;if(dp){DS.sync(V);return}if(wsig()!==V.sum){V.sum=wsig();[0,1].forEach(i=>{const r=V.ridge[i],op=passed(i?'g2':'g1');if(op&&!r.open){r.open=1;E.gate(i,1);toast((i?GATE2:GATE).n+' відчиняється!','bounty','g')}});for(const q of V.objs)if(q.foe!=null&&!q.done&&world.rivals[q.foe].defeated){q.done=true;E.set(q.key,{done:true})}for(const f of voyWorld()){const q=V.objs.find(x=>x.key===f.key);if(!q)continue;const news=q.open===false&&f.open,{c,sub,name,goal,open,chest,people,prog}=f;if(f.won&&!q.won){q.won=f.won;E.set(q.key,{c,sub,name,won:1});E.rebuild(q.key);toast(q.k==='fort'?'Над фортом твій прапор!':'Ланцюги над Колодязем упали!','bounty','g')}Object.assign(q,{c,sub,name,goal,open,chest,people});E.set(q.key,news?{c,sub,name,goal,open,chest,people,prog}:{c,sub,name,goal,prog});if(news)toast('Туман розступився: '+f.name+'!','map','g')}}for(const q of V.objs){const L=q.k==='isl'&&q.open?islMen(world.islands[q.ix],q.ix):null;if(!L)continue;if(sig(L)!==sig(q.people)){q.people=L;E.people(q.key,L)}const c=inv.isl&&inv.isl[q.id]?0:1;if(c!==q.chest){q.chest=c;E.chest(q.key,c)}}if(dockQ&&!$('vCard').hidden&&!back)placeCard(dockQ)};
  /* a course: the crew sails, the captain looks around */
  let wp=3,cr0=false,calm=performance.now();const wake=()=>{calm=performance.now();o.classList.remove('quiet')};o.onpointerdown=o.onpointermove=wake;const course=k=>{const q=V.objs.find(x=>x.key===k);if(!q){return}if(E.mode==='dock')E.undock();const r=E.auto(k);if(!r){toast(q.lock||'Ти вже тут.','lock');return}wp=3;E.warp(wp);cardOff();closeChart()};V.course=course;
  const drawCourse=a=>{const b=$('vCrs'),on=!!a&&E.mode==='sail';b.hidden=!on;if(on!==cr0){cr0=on;o.classList.toggle('auto',on);wake()}if(on&&!o.classList.contains('quiet')&&performance.now()-calm>5200&&$('vMore').hidden&&$('vCard').hidden&&$('vChart').hidden)o.classList.add('quiet');if(!a)return;$('vCrsT').textContent=a.name;$('vCrsD').textContent=milesT(a.d);$('vCrsW').textContent='×'+wp};
  const zoneT=[];const region=(n,first)=>{const r=$('vReg');if(V.title||V.shows||V.wait)return;clearTimeout(zoneT[0]);r.firstElementChild.textContent=n;r.lastElementChild.textContent=(dp?DEEP.REGS:REGS)[n]||'';r.className='on';if(!first)SND.fx('title');zoneT[0]=setTimeout(()=>{r.className=''},4200)};
  /* the strip of the compass */
  const strip=h=>{const c=$('vComp'),d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,ht=c.clientHeight;if(!w)return;if(c.width!==Math.round(w*d)||c.height!==Math.round(ht*d)){c.width=Math.round(w*d);c.height=Math.round(ht*d)}const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,ht);const G=180/Math.PI,dg=a=>180-a*G,nm=a=>((a+540)%360+360)%360-180,cd=dg(h.cam),span=w<260?110:w<430?130:160,k=w/span,mid=w/2,B=26;
    x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';{const g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.2,'rgba(255,255,255,.85)');g.addColorStop(.8,'rgba(255,255,255,.85)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,B-1,w,2)}
    for(const[n,a]of CP){if(a%90&&k<1.15)continue;const f=nm(a-cd),X=mid+f*k,e=1-Math.pow(Math.abs(X-mid)/(mid-14),3);if(Math.abs(X-mid)>mid-14)continue;x.globalAlpha=Math.min(1,e*1.4);x.font=(a%90?'600 13px ':'700 16px ')+'Rubik,sans-serif';x.lineWidth=4;x.strokeStyle='rgba(26,16,40,.8)';x.strokeText(n,X,10);x.fillStyle=a===0?'#ffb09c':'#fff';x.fillText(n,X,10)}x.globalAlpha=1;
    const f0=nm(dg(h.yaw)-cd);if(Math.abs(f0)<span/2){const X=mid+f0*k;x.fillStyle='#ffc93c';x.strokeStyle='#1a1028';x.lineWidth=2.5;x.beginPath();x.moveTo(X,B-1);x.lineTo(X-6,B-9);x.lineTo(X+6,B-9);x.closePath();x.stroke();x.fill()}
    /* only what he may be looking for: the course, the next island, home, the event of the day, a war. The chart shows the rest */
    const nr3=dp?h.marks.slice().sort((a,b)=>a.d-b.d).slice(0,3):[],L=h.marks.filter(m=>m.hot||m.goal||m.k==='home'||m.k==='event'||m.k==='war'||nr3.includes(m)).map(m=>({...m,f:nm(dg(m.b)-cd)})).sort((a,b)=>b.d-a.d);for(const m of L){const im=m.goal||m.hot,out=Math.abs(m.f)>span/2-5;if(out&&!im)continue;const X=out?(m.f>0?w-9:9):mid+m.f*k,Y=B+1,r=m.hot?7:5.5;x.lineWidth=2.5;x.strokeStyle='#1a1028';x.fillStyle=m.hot?'#ff5a3a':VCOL[m.c]||'#fff';x.beginPath();if(out){const s=m.f>0?1:-1;x.moveTo(X+7*s,Y);x.lineTo(X-3*s,Y-7);x.lineTo(X-3*s,Y+7);x.closePath()}else if(m.k==='home'){x.moveTo(X-6,Y+6);x.lineTo(X-6,Y-1);x.lineTo(X,Y-7);x.lineTo(X+6,Y-1);x.lineTo(X+6,Y+6);x.closePath()}else x.arc(X,Y,r,0,7);x.stroke();x.fill();if(m.k==='event'&&!out){x.fillStyle='#1a1028';x.font='800 11px Rubik,sans-serif';x.fillText('!',X,Y+.5)}}};
  const cache={},set=(id,v)=>{if(cache[id]!==v){cache[id]=v;$(id).textContent=v}};
  const NEAR={isl:q=>'Причалити: '+q.name,home:()=>'Причалити до свого острова',crown:q=>'Причалити: '+q.name,wild:q=>'Причалити: '+q.name.toLowerCase().replace(/^./,c=>c.toUpperCase()),place:q=>'Причалити: '+q.name,war:()=>'Підплисти до ворожого флоту',gate:()=>'Оглянути Браму',fort:q=>'Оглянути: '+q.name,well:()=>'Оглянути Колодязь Світу',mate:q=>'Підплисти: '+q.name};
  const wheel=$('vWhl'),shpA=$('vWA'),sl=[...$('vSl').children];let near=null,tips=99,tipT=1.5,lastAuto='';const teach=()=>{let n=0,k=0;try{n=+localStorage.getItem('vtips')||0;if(n<3)localStorage.setItem('vtips',n+1);k=localStorage.getItem('vdots')||!n;localStorage.setItem('vdots',1)}catch(e){}o.classList.toggle('teach',n<3);if(n<3){tips=0;tipT=2}else if(!k)setTimeout(()=>{if(VOY===V)toast('На екрані лишилося головне. Вид, підзорна труба, час доби й звук тепер під ⋯','eyeI')},2600)};
  const hud=h=>{H=h;const mi=Math.hypot(h.x-px,h.y-py);if(mi<30&&h.mode==='sail')pend.mi+=mi;px=h.x;py=h.y;if(V.title)return;
    const sc=dp?lastSec:secOf(h.x,h.y);if(sc!==lastSec){lastSec=sc;if(!seen.has(sc)){seen.add(sc);pend.seen.push(sc);toast('Квадрат '+secName(sc)+' нанесено на карту','map');SND.note(660,.12,.03,'triangle');later()}}
    strip(h);wheel.style.transform='rotate('+(h.rud*115).toFixed(1)+'deg)';const wd=Math.abs(h.wa);shpA.setAttribute('transform','rotate('+(-h.wa*180/Math.PI).toFixed(0)+')');const wt=wd<.9?0:wd<1.9?1:wd<2.4?2:3;$('vWind').dataset.w=wt;set('vWT',['попутний вітер','бічний вітер','вітер навскіс','зустрічний вітер'][wt]);set('vKn',String(h.kn*(h.warpNow>1.5?Math.round(h.warpNow):1)));sl.forEach((b,i)=>b.className=i<h.sail?'on':'');$('vUp').disabled=h.sail>2;$('vDn').disabled=h.sail<1;
    const nr=h.mode==='sail'&&!h.auto&&h.near?V.objs.find(q=>q.key===h.near.key):null;if(nr!==near){near=nr;const b=$('vDock');b.hidden=!nr;if(nr){b.textContent='';b.append(icEl(nr.k==='war'||nr.k==='fort'&&!nr.won?'swords':'anchorI'),document.createTextNode(nr.near||NEAR[nr.k](nr)))}}
    drawCourse(h.auto);let t=h.msg;if(!t&&h.mode==='sail'&&!h.auto&&tips<VHOW.length){tipT-=.09;if(tipT<0){tips++;tipT=6}t=tips&&tips<=VHOW.length?VHOW[tips-1]:''}else if(tips>=VHOW.length)o.classList.remove('teach');set('vMsg',t||'')};
  /* names over islands and people */
  const pool=new Map(),box=$('vTags');
  /* a friend's word about a real deed hangs over the friend's head; whoever is out of sight is heard as a message */
  let bub=null;const word=(w,W,HH,put)=>{if(!w||V.title){if(bub){const b=bub;bub=null;b.classList.add('off');setTimeout(()=>b.remove(),400)}return}
    if(!bub||bub._t!==w.t){if(bub)bub.remove();bub=el('div','vsay');bub._t=w.t;bub.setAttribute('role','status');bub.append(el('b',null,shortN(w.name)),el('span',null,w.t));box.append(bub);const e=J&&J.Z[w.id];if(e)try{localStorage.setItem('vjoy',JSON.stringify([...vSaid(),vKey(w.id,e)].slice(-60)))}catch(_){}SND.note(660,.10,.035,'triangle');SND.note(880,.16,.03,'triangle');if(!w.on){bub._o=1;toast(shortN(w.name)+': «'+w.t+'»','talk','g')}}
    if(bub._o||!w.on){bub.hidden=true;return}bub.hidden=false;const bw=bub._w||(bub._w=bub.offsetWidth),bh=bub._h||(bub._h=bub.offsetHeight),x=Math.max(bw/2+8,Math.min(W-bw/2-8,w.x*W)),y=Math.max(bh+78,Math.min(HH-120,w.y*HH));put.push([x,y,bw,bh]);bub.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-100%)';bub.style.setProperty('--tl',(Math.max(18,Math.min(bw-18,w.x*W-x+bw/2))).toFixed(0)+'px')};
  const tags=L=>{const W=cv.clientWidth,HH=cv.clientHeight,on=new Set(),put=[];word(L.word,W,HH,put);if(!V.title)for(const t of L){if(!t.on)continue;let e=pool.get(t.key);if(!e){e=el('button','vt');e.type='button';e.append(el('b'),el('span'));e.addEventListener('click',()=>tap(t.key));box.append(e);pool.set(t.key,e)}on.add(t.key);const q=V.objs.find(q=>q.key===t.key),nm=t.t,sub=t.man?'':(t.sub?t.sub+' · ':'')+milesT(t.d),cls='vt'+(t.man?' man':'')+(t.m?' mk':'')+(t.hot?' hot':'')+' c-'+(t.c||'')+(t.man||t.d<150?'':' far');if(e._n!==nm){e._n=nm;e.firstChild.textContent=nm}if(e._s!==sub){e._s=sub;e.lastChild.textContent=sub}if(e._c!==cls){e._c=cls;e.className=cls}
      const w=(e._w=e._w&&e._k===nm+cls?e._w:(e._k=nm+cls,e.offsetWidth)),h=t.man?34:44;let x=t.x*W,y=t.y*HH;x=Math.max(w/2+6,Math.min(W-w/2-6,x));y=Math.max(h+(cr0?136:72),Math.min(HH-90,y));for(let i=0;i<6;i++){const c=put.find(p=>Math.abs(p[0]-x)<(p[2]+w)/2+4&&Math.abs(p[1]-y)<(p[3]+h)/2+2);if(!c)break;y=c[1]-(c[3]+h)/2-3}put.push([x,y,w,h]);e.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px) translate(-50%,-100%)';e.hidden=false}
    for(const[k,e]of pool)if(!on.has(k)&&!e.hidden)e.hidden=true;ring()};
  const tap=k=>{if(E.mode==='dock'&&dockQ){if(k==='chest'){if(dockQ.k==='isl'&&dockQ.chest)openChest('isl',dockQ.ix);else toast('Скриню вже відкрито.','chest');return}const h=menOf(dockQ).find(h=>h.key===k);if(h)talk(dockQ,h);return}if(/^g\d$/.test(k)){course(k==='g1'?'gate2':'gate');return}course(k)};
  /* a gust: two rings must meet */
  let gu=null;const gb=$('vGust'),gr=$('vGustR'),ring=()=>{if(gu)gr.style.transform='scale('+Math.max(.72,1+2*(1-gu.t/gu.T)).toFixed(3)+')'},gust=(g,r)=>{gu=g;gb.hidden=!g;if(g){SND.fx('mist');ring()}else if(r==='perfect'){toast('Ідеально! Вітер напинає всі вітрила','bounty','g');SND.fx('perfect');E.cheer()}else if(r==='good'){toast('Вітер твій!','flee','g');SND.fx('swing')}};
  const grab=()=>{if(gu)E.catch()};
  const find=(kind,key)=>{const n=fl.n+pend.fk.length;if(n>=FINDMAX){toast('Трюм повний. Решту знахідок лиши чайкам до завтра.','chest');return}const[t,a,b]=FINDS[kind]||FINDS.barrel,g=a+Math.floor(Math.random()*(b-a+1));pend.gold+=g;pend.fk.push(key);later();toast(t+': +'+g+' золота','coin','g');chime(1);if(kind==='bottle')setTimeout(()=>toast('«'+NOTES[Math.floor(Math.random()*NOTES.length)]+'»','paper'),700)};
  const mode=(m,q)=>{o.classList.toggle('dock',m!=='sail');$('vUndock').hidden=m!=='dock';if(m!=='sail'){$('vDock').hidden=true;near=null;$('vCrs').hidden=true;$('vReg').className=''}if(m==='in')SND.fx('swing');if(m==='sail'){dockQ=null;cardOff();flush()}
    if(m==='dock'){const k=V.objs.find(x=>x.key===q.key);SND.note(392,.5,.05,'triangle');SND.note(523,.7,.04,'triangle');dockQ=k;if(dp)DS.landed(k,kit);else if(k.k==='wild'&&!(inv.wild&&inv.wild[k.id])){wildFound(k.w).then(()=>{k.name=k.w.n;k.sub='';if(PST&&E){k.people=PST.people(k.w);E.people(k.key,k.people)}if(VOY===V&&dockQ===k)placeCard(k)})}else placeCard(k)}};
  const on={load:k=>bar(.2+k*.8),ready(){load.classList.add('off');setTimeout(()=>{if(VOY===V)load.hidden=true},500);V.on=1;if(V.title&&reduce&&!V.look){E.step(.04,40);E.pause(true)}},region,mode,hud,tags,gust,find,event(){if(V.title)return;flush();openSea()},act(q){placeCard(V.objs.find(x=>x.key===q.key))},bump(){SND.fx('hit')},deck(k){if(k==='five')SND.fx('clap')},auto(a){if(!a&&lastAuto)$('vCrs').hidden=true;lastAuto=a?a.key:''},sight(k){if(!V.title)toast(k==='whale'?'Кит! Дивись на обрій':k==='arch'?'Крізь арку! Команда загадала бажання':'Дельфіни біля носа!',k==='arch'?'bounty':'shell')},shut(i){const t=performance.now();if(V.title||BT||t-(V.shT||-1e9)<9000||!$('vCard').hidden)return;V.shT=t;const q=V.objs.find(x=>x.key===(i?'gate2':'gate'));if(q)placeCard(q)},splash(){SND.fx('mist')},thunder(){setTimeout(()=>{if(VOY===V&&!BT)SND.fx('boom')},260)},gate(i){toast('Ти пройшов крізь '+(i?'Сонячну Браму':'Браму Течії'),'bounty','g');SND.fx('win')},view(n){try{localStorage.setItem('vview',n)}catch(e){}$('vVwT').textContent=VIEWN[n]||n;if(!V.title&&$('vMore').hidden)toast(VIEWN[n]||n,'eyeI')},sail(n){SND.fx('swing')},lost(){fail('Море згасло: пристрою забракло пам\'яті. Відкрий його ще раз.')}};
  let vw='helm';try{vw=localStorage.getItem('vview')||'helm'}catch(e){}
  if(!opt.title)J=await Promise.race([vJoy(),new Promise(r=>setTimeout(r,1500,null))]);if(V.dead)return;const glad=()=>vJoy().then(j=>{if(VOY!==V||V.dead||!V.E)return;J=j;V.E.joy(j.Z,j.talk)});
  let TR=null;try{TR=(await loadTrace())()}catch(e){console.warn(e)}if(V.dead)return;V.traces=TR;
  try{E=SAIL.voyage({canvas:cv,low:LOWFX,reduce,traces:TR,dpr:Math.min(devicePixelRatio||1,innerWidth<700?1.6:1.75),time,ship:{lv:shipLv(),look:shipLook()},cap:capSpec(),crew:crewOn().map(c=>({id:c.id,name:c.name,spec:CAST[c.id]||CAST.pirat1})),joy:J&&J.Z,talk:J&&J.talk,W:dp?DEEP.W:GW,H:dp?DEEP.H:GH,...(dp?{lit:DS.lit(),fp:'d',edge:'Далі лише кам\'яне склепіння. Підземне море закінчується тут.'}:{}),objs:V.objs,ridge:V.ridge=(dp?[]:[0,1]).map(i=>({fx:y=>ridgeX(i,y),base:RID[i],sun:i,n:(i?GATE2:GATE).n,open:passed(i?'g2':'g1'),lock:i?'Вона відчиняється лише зсередини. Придивись до Колодязя Світу неподалік.':'Варта не пустить без бою.'})),sea:seaN,start:st,view:vw,title:!!opt.title,look:!!V.look,finds:1,day:Math.floor(hashS(tk)%9973),taken:new Set(fl.k||[]),streak:streakInfo().n||0,hold:()=>!!BT||!$('mateO').hidden,on});V.E=E;await E.start()}catch(e){console.error(e);fail('Цей пристрій не зміг показати море у 3D.');return}
  if(V.dead)return;if(dp)DS.beams(E);if(!opt.title&&!J)glad();
  V.home={rebuild(){E.rebuild('home',homeLvs())}};
  /* ---- hands on the wheel ---- */
  const KC={KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r'};
  const kd=e=>{wake();if(V.look&&!e.repeat&&V.turn&&/^Arrow(Left|Right)$/.test(e.code)){e.preventDefault();V.turn(e.code==='ArrowLeft'?-1:1);return}if(V.shows&&!e.repeat){V.shows();return}if(VOY!==V||V.title||BT||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,textarea,select')||[...document.querySelectorAll('.ovl')].some(o=>!o.hidden)||!$('vChart').hidden)return;const k=KC[e.code];if(k){e.preventDefault();if(k==='u'||k==='d'){if(!e.repeat){if(E.mode==='dock'&&k==='u')E.undock();else E.sail(k==='u'?1:-1)}E.key(k,1)}else E.key(k,1);return}if(e.repeat)return;
    const c=e.code;if(c==='Space'){if(gu){e.preventDefault();grab()}}else if(c==='KeyE'){e.preventDefault();if(E.mode==='dock')E.undock();else if(near)$('vDock').click()}else if(c==='KeyV')E.view(1);else if(c==='KeyQ')spy();else if(c==='KeyM')openChart();else if(/^Digit[1-5]$/.test(c)){const b=$('vFruit').querySelectorAll('button[data-p]')[+c[5]-1];if(b)b.click()}};
  const ku=e=>{const k=KC[e.code];if(k)E.key(k,0)},bl=()=>{for(const k of'lrud')E.key(k,0);E.helm(0)};addEventListener('keydown',kd);addEventListener('keyup',ku);addEventListener('blur',bl);
  const hl=$('vHelm');let hd=null;const hv=e=>{const r=hl.getBoundingClientRect(),v=(e.clientX-r.left-r.width/2)/(r.width*.40);E.helm(Math.max(-1,Math.min(1,v)))};hl.onpointerdown=e=>{e.preventDefault();hd=e.pointerId;try{hl.setPointerCapture(hd)}catch(_){}hv(e)};hl.onpointermove=e=>{if(hd===e.pointerId)hv(e)};hl.onpointerup=hl.onpointercancel=hl.onlostpointercapture=()=>{hd=null;E.helm(0)};
  $('vUp').onclick=()=>E.sail(1);$('vDn').onclick=()=>E.sail(-1);$('vView').onclick=()=>{E.view(1)};const dots=v=>{const m=$('vMore');m.hidden=v===undefined?!m.hidden:!v;$('vDots').setAttribute('aria-expanded',!m.hidden);wake();if(!m.hidden){sndRow();$('vVwT').textContent=VIEWN[E.state().view]||'';$('vFruit').classList.remove('open')}};$('vDots').onclick=()=>dots();$('vMore').onclick=e=>{const b=e.target.closest('button');if(b&&b.id!=='vView'&&b.id!=='vSnd')dots(false)};
  const spy=()=>{const v=E.spy();o.classList.toggle('spy',v);$('vSpy').setAttribute('aria-pressed',v)};$('vSpy').onclick=$('vSpyX').onclick=spy;$('vSpy').setAttribute('aria-pressed',false);
  $('vDock').onclick=()=>{if(near)E.dock(near.key)};$('vUndock').onclick=()=>E.undock();$('vCX').onclick=()=>{if(V.look)closeVoyage();else cardOff()};gb.onpointerdown=e=>{e.preventDefault();grab()};
  $('vCrsX').onclick=()=>{E.auto(null);$('vCrs').hidden=true};$('vCrsW').onclick=()=>{wp=wp===3?8:wp===8?1:3;E.warp(wp);$('vCrsW').textContent='×'+wp};
  $('vHome').onclick=()=>{if(dp){course('d:city');return}if(E.mode!=='sail'&&dockQ&&dockQ.k==='home')return;if(H&&Math.hypot(H.x-HOMEPOS.x,H.y-HOMEPOS.y)>170){E.put('home')}course('home')};
  $('vMap').onclick=()=>openChart();$('vSky').onclick=()=>{const L=['day','dusk','night'],i=L.indexOf(V.time);VSKY.ov=L[(i+1)%3];reopen()};skyIcon(dp?'':time);
  /* looking round: drag, pinch, wheel */
  const pt=new Map();let pd=0;cv.onpointerdown=e=>{dots(false);$('vFruit').classList.remove('open');pt.set(e.pointerId,[e.clientX,e.clientY]);try{cv.setPointerCapture(e.pointerId)}catch(_){}pd=0};cv.onpointermove=e=>{const a=pt.get(e.pointerId);if(!a||V.title&&!V.look)return;if(pt.size>1){if(V.title)return;pt.set(e.pointerId,[e.clientX,e.clientY]);const[p,q]=[...pt.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(pd)E.zoom(pd/d);pd=d;return}E.look(e.clientX-a[0],e.clientY-a[1]);a[0]=e.clientX;a[1]=e.clientY};cv.onpointerup=cv.onpointercancel=e=>{pt.delete(e.pointerId);pd=0};cv.onwheel=e=>{e.preventDefault();if(!V.title)E.zoom(Math.exp(e.deltaY*.0011))};
  /* the chart: the same great map, with the ship on it */
  let pick=null;async function openChart(){const c=$('vChart');if(dp){c.hidden=false;DS.chart($('vChM'),E.pos(),V,info);info(null);$('vChX').focus({preventScroll:true});return}if(typeof ATLAS==='undefined'){await loadAtlas();if(VOY!==V||V.dead)return;if(typeof ATLAS==='undefined'){toast('Карта не розгорнулась. Перевір інтернет.','warn');return}}drawMap();const src=$('map').querySelector('.mapin');if(!src)return;c.hidden=false;const m=$('vChM');m.innerHTML='';const d=document.createElement('div');d.className='mapin';d.innerHTML=src.innerHTML.replace(/ id="/g,' id="v_').replace(/url\(#/g,'url(#v_');const W=Math.max(m.clientWidth||320,innerWidth<700?1180:1000),z=W/GW;d.style.cssText='width:'+W+'px;height:'+Math.round(GH*z)+'px;--z:'+z.toFixed(3);d.classList.toggle('far',z<.5);d.classList.toggle('tiny',z<.17);d.querySelectorAll('.myship').forEach(x=>x.remove());
    const s=d.querySelector('.mtop'),p=E.pos(),g=document.createElementNS('http://www.w3.org/2000/svg','g');g.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+(180-p.yaw*180/Math.PI).toFixed(0)+') scale('+(1.05/Math.sqrt(z)).toFixed(2)+')');g.innerHTML='<circle r="21" fill="#fff" stroke="#1a1028" stroke-width="3.5"/><path d="M0-15L10 12 0 6-10 12z" fill="#e5352b" stroke="#1a1028" stroke-width="3" stroke-linejoin="round"/>';g.setAttribute('pointer-events','none');s.append(g);d.querySelectorAll('.isl.sel').forEach(x=>x.classList.remove('sel'));m.append(d);m.scrollLeft=p.x*z-m.clientWidth/2;m.scrollTop=p.y*z-m.clientHeight/2;pick=null;info(null);
    d.addEventListener('click',e=>{const g=e.target.closest('.isl,.evm');if(!g)return;const D=g.dataset,k=g.classList.contains('evm')?'event':D.i!=null?'i:'+D.i:D.c!=null?'c:'+D.c:D.p==='g'?'gate':D.p==='g2'?'gate2':D.p==='d'?'well':D.p==='h'?'home':/^r/.test(D.p)?'r:'+(world.rivals[+D.p.slice(1)]||{}).id:/^f/.test(D.p)?'f:'+D.p.slice(1):/^w/.test(D.p)?'w:'+WILD[+D.p.slice(1)].id:/^\d/.test(D.p)?'p:'+D.p:null;const q=V.objs.find(x=>x.key===k);if(!q)return;d.querySelectorAll('.isl.sel').forEach(x=>x.classList.remove('sel'));if(g.classList.contains('isl'))g.classList.add('sel');info(q)});$('vChX').focus({preventScroll:true})}
  function info(q){pick=q;const b=$('vChI');b.textContent='';if(!q){const st=$('vChI');st.append(el('p',null,'Торкнись острова на карті, щоб прокласти курс. Корабель попливе сам, а ти зможеш прискорити час або будь-коли взяти штурвал.'));return}const p=E.pos(),d=Math.round(Math.hypot(q.x-p.x,q.y-p.y)),t=el('div');t.append(el('b',null,q.name),el('span',null,seaN(q.x,q.y)+' · '+milesT(d)+(q.open?'':' · '+q.sub)));b.append(t,btn('big',q.open?'Прокласти курс':'Підплисти ближче',()=>course(q.key),'boat'))}
  function closeChart(){$('vChart').hidden=true}
  $('vChX').onclick=closeChart;$('vChart').onclick=e=>{if(e.target.id==='vChart')closeChart()};
  const reopen=()=>{const p=E.pos(),d=dockQ?dockQ.key:null;flush();closeVoyage(1);openVoyage({at:{x:p.x,y:p.y,yaw:p.yaw},dockAt:d,deep:dp})};
  /* the ship at close range: what each real deed has left on it, and what may still come */
  const over=()=>{if(!TR){cardOff();return}const L=TRACE.here(TR),A=TRACE.away(TR),n=L.length,s=world&&world.ship&&world.ship.name,g=el('div','vtg'),ph=n?TRACE.one(n,'річ лишила твоя справжня справа','речі лишили твої справжні справи','речей лишили твої справжні справи'):'';V.at='';E.show(null);
    for(const t of L){const b=el('button','vtb');b.type='button';const w=el('span');w.append(el('b',null,t.n),el('i',null,t.v(TR)));b.append(icEl(t.ic),w);b.addEventListener('click',()=>thing(t.k));g.append(b)}
    const w=A.length?el('div','vta'):null;if(w){w.append(el('p','mu',n?'Ще може з\'явитися:':'Ось що може з\'явитися:'));const u=el('ul');for(const t of A){const i=el('li'),x=el('span');x.append(el('b',null,t.n),document.createTextNode(': '+t.first));i.append(icEl(t.ic),x);u.append(i)}w.append(u)}
    card(s?'«'+s+'»':'Твій корабель',[n?el('p',null,'На борту '+n+' '+ph+'. Торкнись, щоб роздивитися.'):el('p',null,'Палуба поки порожня. Речі на ній лишають твої справжні справи.'),n?g:null,w],[['Вийти в море',()=>sailOut(),'big','boat']],{sub:'Корабель зблизька'})};
  const thing=k=>{const L=TRACE.here(TR),i=L.findIndex(t=>t.k===k);if(i<0){over();return}const t=L[i],nx=t.next(TR),b=nx&&nx[1]?el('div','bar'):null;if(b){const x=el('i');x.style.width=Math.round(Math.min(1,nx[1])*100)+'%';b.append(x)}V.at=k;E.show(k);SND.note(520,.08,.03,'triangle');
    const w=nx?el('div','vtn'):null;if(w){w.append(el('p','mu',nx[0]));if(b)w.append(b)}card(t.n,[el('p','q',t.say(TR)),el('p',null,t.how),w],L.length>1?[['Попередня',()=>V.turn(-1),'mini'],['Наступна',()=>V.turn(1),'mini gold']]:[],{sub:'Річ '+(i+1)+' з '+L.length,back:over})};
  V.turn=d=>{const L=TR?TRACE.here(TR):[];if(!L.length)return;const i=L.findIndex(t=>t.k===V.at);thing(L[i<0?(d>0?0:L.length-1):(i+d+L.length)%L.length].k)};
  /* the first look at a new thing, before the ship sails on; a tap ends it */
  const fresh=()=>{if(dp||!TR||V.title||E.mode!=='sail'||!E.things.length)return false;const was=thSeen();if(!was){thMark(TR);return false}const N=TRACE.here(TR).filter(t=>t.mark(TR)>(was[t.k]||0)).sort((a,b)=>!!was[a.k]-!!was[b.k]);thMark(TR);if(!N.length)return false;
    if(reduce){toast('Нове на борту: '+N.map(t=>t.n.toLowerCase()).join(', '),'boat','g');return false}
    const L=N.slice(0,3),r=$('vReg');let i=-1,T=0;const end=()=>{if(!V.shows)return;V.shows=null;clearTimeout(T);o.classList.remove('show');o.removeEventListener('pointerdown',end,true);r.className='low';if(V.dead)return;E.show(null);T=setTimeout(()=>{if(VOY!==V||V.dead)return;if(E.mode==='sail')E.cheer();if(N.length>L.length)toast('Усі речі: Море → «Подивитися корабель»','boat');else region(E.state().reg,true)},1500)};
    const go=()=>{if(V.dead||!V.shows)return;if(++i>=L.length){end();return}const t=L[i],t1=performance.now();clearTimeout(zoneT[0]);r.className='low';E.show(t.k);const come=()=>{if(!V.shows||V.dead)return;if(E.shown<.9&&performance.now()-t1<9000){T=setTimeout(come,90);return}r.firstElementChild.textContent=t.n;r.lastElementChild.textContent=t.say(TR);r.className='low on';SND.note(523,.16,.04,'triangle');SND.note(784,.24,.035,'triangle');T=setTimeout(go,2700)};T=setTimeout(come,300)};
    V.shows=end;o.classList.add('show');o.addEventListener('pointerdown',end,true);go();return true};
  V.esc=()=>{if(V.shows){V.shows();return true}if(V.look){if(!back)return false;back();return true}if(!$('vMore').hidden){dots(false);$('vDots').focus({preventScroll:true});return true}if(!$('vChart').hidden){closeChart();return true}if(o.classList.contains('spy')){spy();return true}if(!$('vCard').hidden){if(back)back();else cardOff();return true}return false};
  V.dockAt=k=>E.dock(k);V.toast=toast;V.flush=flush;
  V.begin=(p={})=>{V.title=false;V.look='';o.className=base;cardOff();E.pause(false);E.begin();glad();$('intro').hidden=true;teach();if(p.home||p.to||!fresh())region(E.state().reg,true);renderVoyPowers();SND.sea(true);shellRing();o.focus({preventScroll:true});if(p.home){E.put('home');E.dock('home')}else if(p.to)setTimeout(()=>{if(VOY===V)course(p.to)},900)};
  V.stop=()=>{V.dead=true;if(V.shows)V.shows();clearTimeout(saveT);clearTimeout(zoneT[0]);removeEventListener('keydown',kd);removeEventListener('keyup',ku);removeEventListener('blur',bl);try{E.close()}catch(e){console.warn(e)}};
  if(V.look&&TR){thMark(TR);if(V.look==='all')over();else thing(V.look);$('vCX').focus({preventScroll:true})}
  if(!V.title){teach();/* the name of the sea waits till it is clear whether a new thing is shown first */if(plain){V.wait=false;if(!fresh())region(E.state().reg,true)}SND.sea(true);shellRing();renderVoyPowers();o.focus({preventScroll:true});if(opt.gift)toast('Спуск подарував +'+fmt(opt.gift[0])+' золота'+(opt.gift[1]?' і '+opt.gift[1]+' перлини':''),'gift','g');if(dp&&opt.first)setTimeout(()=>{if(VOY===V&&E.mode==='sail'&&$('vCard').hidden){const q=V.objs.find(x=>x.key==='d:pillar');if(q)placeCard(q)}},4200);if(opt.up)setTimeout(()=>{if(VOY===V)toast(opt.up===2?'Сонячна Брама позаду. Попереду Новий Обрій!':'Гейзер виніс корабель до самого Колодязя','sunI','g')},1500);if(opt.home||opt.dockAt)E.dock(opt.dockAt||'home');else if(opt.to)setTimeout(()=>{if(VOY===V)course(opt.to)},1200)}}
function skyIcon(t){const b=$('vSky');b.hidden=!t;if(!t)return;b.firstChild.replaceWith(icEl({day:'sunI',dusk:'duskI',night:'moonI',storm:'boltI',fog:'cloudI',rain:'cloudI'}[t]||'sunI'));$('vSkT').textContent=TIMEN[t].toLowerCase();b.title='Натисни, щоб змінити час доби'}
function closeVoyage(quick){const V=VOY;if(!V)return;SND.sea(false);const E=V.E;if(E&&V.flush&&!V.title&&!quick)V.flush(1);V.dead=true;VOY=null;if(V.stop)V.stop();else if(E)try{E.close()}catch(e){}const o=$('voyO');o.hidden=true;o.className='';$('vTags').textContent='';document.body.style.overflow='';if(!quick){render();if(typeof voyArt==='function'&&SCRN==='sea')voyArt()}}
/* powers of the fruit that work at sea */
const VPOW=[['clone','Подвійник','Туманний подвійник пливе поруч і згрібає знахідки здалеку.','Корабель-двійник пливе поруч і згрібає знахідки здалеку.'],['veil','Вуаль','Вуаль порожнього моря: 20 секунд тебе не бачать навіть морські чудовиська.','20 секунд тебе не бачать навіть морські чудовиська.'],['step','Туманний крок','Корабель розчинився і з\'явився за %d попереду.','Корабель зник і з\'явився за %d попереду.'],['fata','Фата-моргана','На обрії встають острови, яких немає. Вороги пливуть до них, а не до тебе.','Плід морочить усіх довкола: вороги пливуть до островів, яких немає, а не до тебе.'],['island','Острів-міраж','Довкола тебе виростає ціле місто з туману, і вітер завжди твій.','Довкола тебе виростає цілий острів, і вітер завжди твій.']];
function voyNote(m){if(VOY&&VOY.toast)VOY.toast(m,'power');else note(m)}
function renderVoyPowers(){const box=$('vFruit');if(!box)return;box.textContent='';const ab=(poster.fruit&&poster.fruit.abilities)||[],hd=el('button','vfh');hd.type='button';hd.append(icEl('power'),el('span',null,(poster.fruit&&poster.fruit.name)||'Плід'));hd.setAttribute('aria-expanded','false');hd.addEventListener('click',()=>{const v=box.classList.toggle('open');hd.setAttribute('aria-expanded',v)});box.append(hd);
  const kt=FRD()&&FRD().kit;VPOW.forEach(([id,n0,say0,say1],i)=>{const a0=ab.find(x=>x.id===id)||{},n=kt&&kt.sea[i]||(a0.name||n0).replace(/^(Ультимативна|Пробудження): /,''),a={...a0,name:n},say=FRD()?say1:say0,u=+a.unlock||0;if(total<u)return;const b=el('button','vpw');b.type='button';b.dataset.p=id;b.title=a.name||n;b.append(icEl(id),el('span',null,a.name||n),el('i'));
    b.addEventListener('click',()=>{const E=VOY&&VOY.E;if(!E)return;if(E.mode!=='sail'){voyNote('Спершу відпливи від берега.');return}const r=E.power(id);if(!r)return;if(r.wait){voyNote('Сила ще відновлюється: '+r.wait+' с.');return}hd.setAttribute('aria-expanded',false);box.classList.remove('open');voyNote(say.replace('%d',milesT(r.d||0)));SND.fx('mist');SND.note(660,.3,.04,'sine');fruitUse(1);tick()});box.append(b)});
  const tick=()=>{const E=VOY&&VOY.E;if(!E||VOY.title)return;const h=E.state();box.querySelectorAll('button[data-p]').forEach(b=>{const c=Math.ceil((h.cd[b.dataset.p]||0)-h.t),t=c>0?String(c):'';if(b.lastChild.textContent!==t){b.lastChild.textContent=t;b.classList.toggle('cd',c>0)}})};clearInterval(renderVoyPowers.t);renderVoyPowers.t=setInterval(()=>{if(!VOY){clearInterval(renderVoyPowers.t);return}tick()},500)}
/* ================= the title: the ship circles its port, the crew is on deck ================= */
let inSea=0;
async function openIntro(){window.__in=1;if(VOY)return;$('intro').hidden=false;document.body.style.overflow='hidden';inSea=0;introText()}
// the words of the title; when something of the captain is still on its way, they say so and are written anew once it is here
function introText(){if($('intro').hidden)return;$('intro').classList.toggle('bare',!VOY);const late=document.body.classList.contains('w-e'),P=!late&&world&&world.islands&&world.islands.length?pos():null,here=P?world.islands[P.c]:null,crew=P?crewOn():[];
  $('inName').textContent=(poster.name||'Невідомий')+(poster.epithet?' «'+poster.epithet+'»':'');$('inBounty').textContent=late?'Рахую нагороду…':fmt(Math.max(0,total))+' беллі';
  $('inCrew').textContent=!P?'Команда готує корабель…':'Порт: '+here.name+'. '+(crew.length?'На борту: капітан і ще '+crew.length+'.':'На борту поки лише капітан. Команда чекає на островах.');
  if(P&&!inSea&&!VOY){inSea=1;setTimeout(()=>{if(!$('intro').hidden&&!VOY){$('intro').classList.remove('bare');openVoyage({title:1})}},60)}}
function closeIntro(stay){$('intro').hidden=true;document.body.style.overflow='';if(VOY&&VOY.title&&!stay)closeVoyage(1);maybeSea()}
function sailOut(opt){$('intro').hidden=true;if(isDeep()&&!(opt&&(opt.to||opt.home||opt.at))){if(VOY)closeVoyage(1);openVoyage({deep:1});return}if(VOY&&VOY.title&&VOY.begin&&VOY.sum===total)VOY.begin(opt);else{if(VOY)closeVoyage(1);openVoyage(opt)}}
$('inGo').addEventListener('click',()=>{go('home');closeIntro()});
$('inMap').addEventListener('click',()=>{go('sea');closeIntro();setTimeout(()=>{$('world').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});mapSee()},80)});
$('intro').addEventListener('click',e=>{if(e.target.id==='intro')closeIntro()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('intro').hidden)closeIntro()});
$('deX').addEventListener('click',closeDeed);
$('lootX').addEventListener('click',()=>{$('loot').hidden=true});$('loot').addEventListener('click',e=>{if(e.target===e.currentTarget)e.currentTarget.hidden=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('bondO').hidden){e.stopImmediatePropagation();closeBond();return}if(e.key==='Escape'&&(!$('shellO').hidden||!$('paperO').hidden)){e.stopImmediatePropagation();if(!$('shellO').hidden)closeShell();else closePaper();return}if(e.key==='Escape'&&DEED){e.stopImmediatePropagation();closeDeed();return}if(e.key==='Escape'){$('loot').hidden=true;closeSea();closeTurtle();if(VOY&&(!VOY.title||VOY.look)&&!BT){if(!VOY.esc||!VOY.esc())closeVoyage()}}});
$('seaX').addEventListener('click',closeSea);
$('btnVoy').addEventListener('click',()=>openVoyage());$('ppX').addEventListener('click',closePaper);$('ppOk').addEventListener('click',closePaper);$('paperO').addEventListener('click',e=>{if(e.target.id==='paperO')closePaper()});
$('chGo').addEventListener('click',chStep);$('chX').addEventListener('click',()=>{$('chO').hidden=true;window.__chLater=1;setTimeout(maybeSea,400)});$('tuX').addEventListener('click',closeTurtle);$('turtO').addEventListener('click',e=>{if(e.target.id==='turtO')closeTurtle()});$('rvX').addEventListener('click',()=>closeRival(false));$('rvGo').addEventListener('click',()=>closeRival(true));$('bondO').addEventListener('click',e=>{if(e.target.id==='bondO')closeBond()});$('bnX').addEventListener('click',closeBond);for(const id of['vShell','vShl'])$(id).addEventListener('click',openShell);$('shX').addEventListener('click',closeShell);$('shellO').addEventListener('click',e=>{if(e.target.id==='shellO')closeShell()});
for(const id of['btnSnd','vSnd','bsnd']){if(id!=='vSnd')$(id).textContent=SND.on?'🔊':'🔇';$(id).addEventListener('click',()=>SND.toggle())}
function sndRow(){const b=$('vSnd');b.firstChild.replaceWith(icEl(SND.on?'sndI':'muteI'));b.querySelector('b').textContent=SND.on?'увімкнено':'вимкнено'}
$('inSail').addEventListener('click',()=>sailOut());$('vClose').addEventListener('click',()=>closeVoyage());$('seaO').addEventListener('click',e=>{if(e.target.id==='seaO')closeSea()});
$('btnShip').addEventListener('click',()=>openShip());

/* ---------- battles ---------- */
/* ================= who looks how: every person of the sea has one face in the whole game ================= */
const NM={Харитон:'khariton',Уляна:'ulyana',Ліля:'lilya',Петрик:'petryk',Остап:'ostap',Мирон:'myron',Зірка:'zirka',Ганна:'hanna',Зенон:'zenon',Панцир:'pantsyr',Тиша:'tysha',Фрол:'frol',Гнат:'hnat',Вогнян:'vohnyan',Лесь:'les',Віхола:'vikhola',Марися:'marysya',Хмарко:'khmarko',Бугай:'buhai',Бархан:'barkhan',Іскра:'iskra',Тимко:'tymko',Мія:'miya'};
const npcLook=n=>{for(const w of String(n||'').split(/\s+/))if(NM[w])return NM[w];return 'tymko'};
const PLOOK={yunga:'tymko',refuge:'marysya',city:'zenon',ostap:'rybalka',miya:'miya',hnat:'korabel',patrol:'sever',turtle:'mokh'};
const FACES=new Set('ustyna bulba havrylo prokhor vmid felitsia oskar yaryna bohdan avreliy melania izolda severyn kremin vdosch vkryga vbrama vmyto vnich vkolo vankor vsud cap marta luka vereta yarema sonya orest taras illia zlata bruno nika arystarkh brovko damir1 damir2 damir3 irma gordiy shkval shkval1 shkval2 korvin brus lira mor valen tidvar selva kassian grim nok b_son b_sumniv nihto dark sever mokh cat jelly vyr kraken serpent dummy'.split(' '));WILD.forEach(w=>FACES.add('w_'+w.id));
function lookId(id){if(PLOOK[id])return PLOOK[id];if(id==='damir'){const D=(world&&world.rivals||[]).filter(r=>/^damir/.test(r.id)&&(r.defeated||total>=(+r.unlock||0)));return D.length?D[D.length-1].id:'damir1'}return FACES.has(id)?id:Object.values(NM).includes(id)?id:'pirat'+(1+hashS(id||'x')%2)}
const FCOL={ustyna:'#2f8f96',bulba:'#e8803a',havrylo:'#3a5a9a',prokhor:'#c8743a',vmid:'#a8683a',felitsia:'#3f7fa0',oskar:'#8fc0de',yaryna:'#3f8a64',bohdan:'#c08a3a',avreliy:'#e0b04a',melania:'#6a4ab0',izolda:'#6f8098',severyn:'#8a2f3a',kremin:'#c8402a',vdosch:'#e8b93a',vkryga:'#8fc0de',vbrama:'#3f8a64',vmyto:'#d8a83a',vnich:'#4a3a86',vkolo:'#3a68a8',vankor:'#6f8098',vsud:'#5a3a4a',cap:'#7a4fe0',marta:'#ff8a5a',luka:'#4f8fe6',vereta:'#8f6bff',yarema:'#e07a3a',sonya:'#ffc93c',orest:'#3fb08a',taras:'#2f9bc8',illia:'#ffa53a',zlata:'#6fd0ff',bruno:'#f0952a',nika:'#8f9ac0',arystarkh:'#5a6fd8',brovko:'#4fb6d8',damir1:'#ffb03a',damir2:'#ff8a2a',damir3:'#ffc93c',irma:'#c0394a',gordiy:'#a8323a',shkval:'#2fa0a8',korvin:'#3a5a9a',brus:'#5f86c8',lira:'#6fb8d8',mor:'#8a7fc0',valen:'#e0a83a',tidvar:'#ff7aa8',selva:'#9fb0c8',kassian:'#ffc93c',grim:'#5f7fff',nok:'#6a5a8a',cat:'#ffa53a',jelly:'#c45ae0',vyr:'#2fa0b8',kraken:'#d0405a',serpent:'#2fb08a',dummy:'#d8a860',b_son:'#6f8fb8',b_sumniv:'#8a8a98',nihto:'#3fa8a0',dark:'#b02a3e'};
const FPAL=['#ff8a5a','#4f8fe6','#3fb08a','#ffc93c','#8f6bff','#e07a9a','#2f9bc8','#c98a4a'];
const faceCol=id=>id&&(id[0]==='@'&&id!=='@'||id[0]==='%')?mateCol('@'+id.slice(1)):(id==='cap'||id==='@')&&FRD()?FRD().th.k1:FCOL[id]||FPAL[hashS(id||'x')%FPAL.length];
// «@» is this captain on the common board, «@number» is another one: there everybody has the photo they have uploaded themselves
const faceSrc=(id,ex)=>{if(id==='@'){if(poster.photoId)return picUrl(poster.photoId);id='cap'}if(id&&id[0]==='@'){const m=mateOf(id);return m?matePhoto(m)||(m.pid?picUrl(m.pid):''):''}if(id&&id[0]==='%')return drawnFace(mateOf('@'+id.slice(1)));const q=id==='cap'&&poster.pics;return q&&(q[ex||'n']||q.n)?picUrl(q[ex||'n']||q.n):id==='cap'&&poster.look&&poster.photoId?picUrl(poster.photoId):GM.pic('p/'+id+(ex?'_'+ex:'')+'.webp')},picUrl=v=>/^(data|blob):/.test(v)?v:'/_blob/'+encodeURIComponent(v);
const faceC={};
function faceImg(id,ex){const k=faceSrc(id,ex);if(!k)return Promise.resolve(null);return faceC[k]||(faceC[k]=new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=k}))}
/* a framed face for the page: coloured rays, dots and the person */
function faceEl(id,cls,ex,alt){const d=el('div','face '+(cls||''));d.style.setProperty('--fc',faceCol(id));const src=faceSrc(id,ex);if(!src){const m=mateOf('@'+String(id).slice(1));d.dataset.m=id;d.append(fruitMark({name:m?mateFruit(m):''}));return d}if(id[0]==='@'&&(id!=='@'||poster.photoId))d.classList.add('pht');const i=document.createElement('img');i.src=src;i.alt=alt||'';i.loading='lazy';i.decoding='async';i.draggable=false;i.onerror=()=>i.remove();d.append(i);return d}
/* the same face painted on a canvas: rays behind, person cut to the frame */
/* the captain with the chosen weapon */
const wsNow=()=>inv&&WSD[inv.ws]?inv.ws:'sabre',capSpec=ws=>armed(capLook(),ws||wsNow());
/* small ink pictures for buttons */
const ICO={
 w_sabre:'<path class="f" d="M28 3C26 13 20 19 12 23l-3-3C17 16 23 11 28 3z"/><path d="M6 17l9 9M10 21l-6 7"/>',
 w_fists:'<path class="f" d="M6 14c0-3 4-3 4-.500V9c0-3 5-3 5 0 0-3 5-3 5 0v1c0-3 5-2.500 5 .500V13c0-2 4-2 4 1v6c0 6-4 9-11 9S6 26 6 20z"/><path d="M10 13v5M15 9.500V16M20 10v6M25 12v5M8 21c4 2 8 1 10-2"/>',
 w_dual:'<path class="f" d="M20 2c-1 8-5 13-11 17l-3-3C12 12 16 8 20 2zM30 8c-1 8-5 13-11 17l-3-3c6-4 10-8 14-14z"/><path d="M3 13l8 8M6 18l-4 5M13 20l8 8M16 25l-4 5"/>',
 w_axes:'<path d="M6 29L22 8M26 29L10 8"/><path class="f" d="M18 7c1-5 7-6 11-2 1 3 0 6-1 8-2-3-6-3-9-1zM14 7C13 2 7 1 3 5c-1 3 0 6 1 8 2-3 6-3 9-1z"/>',
 w_anchor:'<circle cx="16" cy="5.500" r="3"/><path class="f" d="M14 9h4v16c4-1 6-3 7-6h-3l5-6 4 7h-3c-1 6-6 10-12 10S5 26 4 20H1l4-7 5 6H7c1 3 3 5 7 6z"/><path d="M9 13h14"/>',
 w_harpoon:'<path d="M3 29L21 11"/><path class="f" d="M30 2l-4 13-3.500-3.500-2.500 1 1-2.500L17 6z"/><path d="M16 11l5 5M9 26c-5 1-7-4-3-6s6 3 2 4"/>',
 w_guns:'<path class="f" d="M2 8h23l5 3v4H16l-2 4h-4L7 28H1l3-13-3-2z"/><path d="M12 19c0 3 4 3 5-1M5 8V5M24 8V6"/>',
 w_staff:'<path d="M7 30L19 13"/><circle class="f" cx="21.500" cy="8.500" r="5.500"/><path d="M14 8c-1 6 5 10 11 7M29 3l2-2M30 9h2M21 1V0"/>',
 w_pan:'<path class="f" d="M20 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20z"/><circle cx="20" cy="12" r="6"/><path d="M12 18l-9 9c-2 2 1 5 3 3l9-9"/>',
 basic:'<path class="f" d="M28 3C26 13 20 19 12 23l-3-3C17 16 23 11 28 3z"/><path d="M6 17l9 9M10 21l-6 7"/>',
 clone:'<path class="g" d="M20 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 27c0-8 3-12 8-12s9 4 9 12z"/><path class="f" d="M12 7a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM3 29c0-8 4-12 9-12s9 4 9 12z"/>',
 veil:'<path class="f" d="M3 16c4-7 9-9 13-9s9 2 13 9c-4 7-9 9-13 9S7 23 3 16z"/><circle cx="16" cy="16" r="4"/><path d="M5 28L27 4"/>',
 swarm:'<path class="f" d="M16 4l3 7h-6zM6 9l3 7H3zM26 9l3 7h-6zM11 18l3 7H8zM21 18l3 7h-6z"/><path d="M4 29h24"/>',
 step:'<path class="f" d="M17 3c5 1 6 7 3 12l-7-1C12 8 13 3 17 3zM12 18l7 1c-1 6-8 5-7-1z"/><path d="M3 9h6M2 16h6M4 23h5"/>',
 fata:'<path class="f" d="M16 3c7 0 11 5 11 11v14l-4-3-3 3-4-3-4 3-3-3-4 3V14C5 8 9 3 16 3z"/><circle cx="12" cy="14" r="2.2"/><circle cx="20" cy="14" r="2.2"/><path d="M12 20c3 2 5 2 8 0"/>',
 island:'<path class="f" d="M2 27c3-6 8-8 14-8s11 2 14 8z"/><path d="M16 20C15 14 16 10 18 7M18 7c-4-3-8-2-10 1M18 7c4-3 8-1 9 2M18 7c-2 1-4 4-4 7M18 7c3 1 5 4 5 7"/>',
 steel:'<path class="f" d="M16 2l4 5v13h-8V7z"/><path d="M8 20h16M16 20v9M13 29h6M16 5v11"/><path class="g" d="M25 6l-3 5h3l-3 6M7 6l3 5H7l3 6"/>',
 captain:'<path class="f" d="M4 19c4-6 8-8 12-8s8 2 12 8c-4 6-8 8-12 8s-8-2-12-8z"/><circle cx="16" cy="19" r="4"/><path d="M16 8V2M8 10L5 4M24 10l3-6"/>',
 mirror:'<path class="f" d="M9 3h14v22H9z"/><path d="M12 14l7-7M13 20l7-7M6 29h20M16 25v4"/>',
 chains:'<path class="f" d="M5 11a5 5 0 0 1 5-5h4a5 5 0 0 1 0 10h-4a5 5 0 0 1-5-5zM13 21a5 5 0 0 1 5-5h4a5 5 0 0 1 0 10h-4a5 5 0 0 1-5-5z"/><path d="M10 11h4M18 21h4"/>',
 glare:'<circle class="f" cx="16" cy="16" r="6"/><path d="M16 2v5M16 25v5M2 16h5M25 16h5M6 6l4 4M22 22l4 4M26 6l-4 4M6 26l4-4"/>',
 thousand:'<path class="f" d="M7 13a3 3 0 1 1 0-6 3 3 0 0 1 0 6zM16 10a3 3 0 1 1 0-6 3 3 0 0 1 0 6zM25 13a3 3 0 1 1 0-6 3 3 0 0 1 0 6zM2 27c0-7 2-11 5-11 2 0 3 1 4 3 1-4 2-6 5-6s4 2 5 6c1-2 2-3 4-3 3 0 5 4 5 11z"/>',
 world:'<circle class="f" cx="16" cy="16" r="12"/><path d="M4 16h24M16 4c-7 7-7 17 0 24M16 4c7 7 7 17 0 24M7 9c6 3 12 3 18 0M7 23c6-3 12-3 18 0"/>',
 art:'<path class="f" d="M9 5h14l6 8-13 15L3 13z"/><path d="M3 13h26M12 13l4 15 4-15M9 5l3 8 4-8 4 8 3-8"/>',
 crew:'<path d="M7 3v27"/><path class="f" d="M7 5c6-4 11 4 19 0v13c-8 4-13-4-19 0z"/><circle cx="16" cy="11" r="2.6"/>',
 combo:'<path class="f" d="M27 4c-2 8-6 13-13 17l-3-3C18 14 23 10 27 4zM5 4c2 8 6 13 13 17l3-3C14 14 9 10 5 4z"/><path d="M8 18l7 7M24 18l-7 7M11 22l-5 6M21 22l5 6"/>',
 ult:'<path class="f" d="M16 2l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z"/>',
 globe:'<circle class="f" cx="14" cy="13" r="9"/><path d="M5 13h18M14 4c-5 5-5 13 0 18M14 4c5 5 5 13 0 18M25 5c4 7 1 16-8 19-3 1-6 1-9 0M15 25v4M9 29h12"/>',flagI:'<path d="M6 3v26"/><path class="f" d="M6 5c8-3 13 4 23 1-4 3-4 5-1 8-9 3-14-3-22 1z"/>',lampI:'<path d="M16 2v4M8 28h16"/><path class="f" d="M11 6h10l3 6H8zM10 12h12l1 13H9z"/><path d="M16 16v5"/>',signI:'<path d="M16 3v27"/><path class="f" d="M5 5h17l5 4-5 4H5zM27 16H10l-5 4 5 4h17z"/>',ballI:'<circle class="f" cx="9" cy="22" r="6"/><circle class="f" cx="23" cy="22" r="6"/><circle class="f" cx="16" cy="11" r="6"/>',
 e_water:'<path class="f" d="M16 3c5 7 9 11 9 16a9 9 0 0 1-18 0c0-5 4-9 9-16z"/><path d="M11.500 19.500a4.800 4.800 0 0 0 4 4.800"/>',
 e_fire:'<path class="f" d="M17 2.500c.5 5.500 8 8.500 8 17a9 9 0 0 1-18 0c0-4.500 2.300-6.500 3.300-10 2 1 3 2.400 3.200 4.500C16 11 17.500 7.500 17 2.500z"/><path d="M16 27a3.800 3.800 0 0 1-3.800-3.800c0-2.800 2.500-3.600 3.800-6.200 1.300 2.600 3.800 3.400 3.800 6.200A3.800 3.800 0 0 1 16 27z"/>',
 e_wood:'<path class="f" d="M27.500 4C29 17 24 24.500 15.500 24.500 10 24.500 7 20.500 7 16 7 8.500 15 5 27.500 4z"/><path d="M4.500 29c2-7 7-13.500 15-18M12 18.500l.3-5.500M15.500 15.500l5.500.8"/>',
 e_stone:'<path class="f" d="M2.500 27L10 10l5 5.500L21 5l8.500 22z"/><path d="M10 10l1 7 3.500 3M21 5l-.5 8.500 4 4"/>',
 e_storm:'<path class="f" d="M9 17.500a5.500 5.500 0 0 1 .4-11A7.500 7.500 0 0 1 23.800 8 4.800 4.800 0 0 1 24 17.500z"/><path class="f" d="M17.500 13.500l-5.500 8.500h4.500l-2 7.500 7.500-10h-4.500l2.500-6z"/>',
 e_light:'<circle class="f" cx="16" cy="16" r="6.500"/><path d="M16 2.500v4M16 25.500v4M2.500 16h4M25.500 16h4M6.500 6.500l2.800 2.800M22.700 22.700l2.800 2.800M25.500 6.500l-2.800 2.800M6.500 25.500l2.800-2.800"/>',
 e_mist:'<path class="f" d="M9.500 15.500a5.200 5.200 0 0 1 .3-10.400 7.200 7.200 0 0 1 13.700 1.600 4.500 4.500 0 0 1 .3 8.800z"/><path d="M3.500 21c2.100-2 4.200-2 6.300 0s4.200 2 6.300 0 4.200-2 6.300 0 4.200 2 6.100.2M8 27c1.900-1.800 3.800-1.800 5.700 0s3.800 1.800 5.700 0 3.800-1.800 5.700 0"/>',
 e_out:'<path class="f" d="M5 24c0-4 5-7 11-7s11 3 11 7-22 4-22 0z"/><path d="M12 13c-3-3 3-4 0-8M19 13c-3-3 3-4 0-8"/>',
 flee:'<path class="f" d="M4 20h24l-4 8H8z"/><path d="M15 20V4M15 5c6 2 8 6 8 11h-8M15 8c-4 2-6 5-6 8h6"/>',
 ok:'<path class="f" d="M4 17l8 9L28 6l-4-3-12 15-4-5z"/>',again:'<path d="M27 16a11 11 0 1 1-4-8"/><path class="f" d="M27 3v9h-9z"/>',back:'<path class="f" d="M14 5v7h14v8H14v7L3 16z"/>'};
// 'slipper:3' is the picture of the fourth power of that fruit
const icoIn=k=>{if(ICO[k])return ICO[k];const m=/^(mate:)?(.+):(\d+)$/.exec(k||'');return m&&typeof FRU!=='undefined'&&(m[1]?MATES.icon(m[2],+m[3]):FRU.F[m[2]]&&FRU.icon(m[2],+m[3]))||ICO.ult};
const ico=k=>'<svg class="ico" viewBox="0 0 32 32" aria-hidden="true">'+icoIn(k)+'</svg>';
/* ---- the circle of elements on the pages: a medal, a line on the card of a foe and the circle itself (elem.js) ---- */
const elmEl=(e,c)=>{const s=el('span','elm'+(c?' '+c:''));s.style.setProperty('--e',ELM.E[e].c);s.innerHTML=ico('e_'+e);return s};
const elmChip=(t,e,c,v)=>{const s=chip(t,c,v);s.classList.add('ec');s.prepend(elmEl(e,'xs'));return s};
// who on my side has this element: the fruit, friends, and when there are none, artifacts
const elmWho=e=>{const L=[];if(elmMine()===e)L.push('твій плід');for(const c of world&&world.crew||[])if(c.joined&&elmMate(c)===e)L.push(nm1(c));if(!L.length){const A=ARTS.filter(a=>elmArt(a.id)===e&&(inv.items||{})[a.id]>0).map(a=>'«'+a.n+'»');if(A.length)L.push((A.length>1?'артефакти ':'артефакт ')+(A.length>2?A.slice(0,2).join(', ')+' та ще '+(A.length-2):A.join(' і ')))}return L};
const elmHelp=L=>L.length?(L.length>1||/^артефакти /.test(L[0])?'допоможуть ':'допоможе ')+(L.length>3?L.slice(0,2).join(', ')+' та інші':L.length>1?L.slice(0,-1).join(', ')+' і '+L[L.length-1]:L[0]):'';
// all elements of a foe: one, or those of every wave
const elmsOf=en=>!elmOn()?[]:[...new Set((en.waves?en.waves.map((w,i)=>ELM.foe({...en,name:w[0],title:w[1]},waveLook(en,i))):[ELM.foe(en,en.mate?null:lookOf(en))]).filter(Boolean))];
const warEn=W=>({name:W.waves[0][0],title:W.waves[0][1],kind:'person',unlock:W.u,waves:W.waves,war:W.id});
function elmRow(en){const U=elmsOf(en);if(!U.length)return null;const E=ELM.E,one=U.length===1,k=one?ELM.cmp(U[0],elmMine()):0,F=[...new Set(U.map(ELM.fears))],L=[...new Set(F.flatMap(elmWho))],b=el('button','elr'),a=el('span','ela'),t=el('span','elt'),h=el('b',null,one?'Стихія: '+E[U[0]].n:'Стихії: '+U.map(e=>E[e].n).join(', ')),s=el('span');
  b.type='button';for(const e of U)a.append(elmEl(e,one?'':'m'));if(k)h.append(el('i',k>0?'up':'dn',k>0?'сильніша за твою':'слабша за твою'));s.append(one?'Боїться ':'Бояться ');F.forEach((e,i)=>s.append(i?', ':'',elmEl(e,'s'),'\u00a0'+E[e].g));if(L.length)s.append(': '+elmHelp(L));t.append(h,s);b.append(a,t);b.addEventListener('click',ev=>{ev.stopPropagation();openWheel(U,en)});return b}
// the captain's own element on the page of the fruit, the medal of a friend and of a fruit one may find
function elmOwn(){const e=elmMine();if(!e)return'';const q=ELM.E,w=ELM.fears(e),x=ELM.beats(e),b=el('button','elr'),t=el('span','elt'),s=el('span'),v=q[e].v;b.type='button';s.append(v[0].toUpperCase()+v.slice(1)+' ',elmEl(x,'s'),'\u00a0'+q[x].a+', боїться ',elmEl(w,'s'),'\u00a0'+q[w].g);t.append(el('b',null,'Стихія: '+q[e].n),s);b.append(elmEl(e),t);b.addEventListener('click',()=>openWheel([],null));return b}
const elmTag=(d,e)=>{const s=e&&d.querySelector('summary');if(s)s.append(elmEl(e,'s'));return d},elmFr=f=>!elmOn()?null:f.me?elmMine():f.kit?ELM.FRUIT[f.kit]||null:ELM.NAMED[f.name]||null;
let elmP=null;const loadElm=()=>elmP||(elmP=(async()=>{if(typeof ELMV==='undefined')await addScript('elem.js');ELMV.init({el,ico,faceSrc:id=>faceSrc(id),faceEl:(...a)=>faceEl(...a),who:elmWho,help:elmHelp,mine:()=>elmMine(),mates:()=>(world&&world.crew||[]).filter(c=>c.joined).map(c=>({id:c.id,n:nm1(c),e:elmMate(c)})),face:en=>en.mate?null:en.waves?faceOf(waveLook(en,en.wave||0)):faceOf(lookOf(en))});return ELMV})().catch(e=>{elmP=null;throw e}));
const openWheel=(U,en)=>loadElm().then(V=>V.wheel($('elB'),U,en)).then(()=>{$('elmO').hidden=false;$('elX').focus({preventScroll:true})}).catch(e=>{console.warn(e);note('Коло стихій не завантажилося. Перевір інтернет і спробуй ще раз.')}),closeWheel=()=>{$('elmO').hidden=true};
/* ================= other captains: real people with their own copies of this game =================
   board.js       the common board: cards the author's repository has accepted. It comes through the door with the newest version,
                  or lies beside the page.
   faces/<id>.js  the picture one captain has uploaded for the poster. It is there only when this captain has agreed to show it.
   poster/share   what this captain agreed to show {on,id,pic:'photo'|'none',duel,photoId,ph,agreed,look?}
   poster/card    the captain's own card, written by the page while sharing is on. It reaches the board as a code.
   poster/friends people whose card this captain has put in by hand {m:{id:{…card, got:day, pid?}}}: pid is a photo the friend has sent apart,
                  it stays in this game. Friends stand on the board in a group of their own.
   from           on a card: the captain who has called its owner. Without it the owner came by the common link, and that is the link of
                  the author: in the author's own game (GM.own) these people are friends as well.
   Everything on a card was written by somebody else: it is cut, checked and shown only as plain text. */
const REPO='https://github.com/Vitusik2004/zhyvym-chy-mertvym',PLAY='https://claude.ai/artifact/Tr9NGnswFrTuEJMFutPW7x';
let mates=[],shareD=null,cardD=null,raceBy='bounty',mateView=null,allIn=false,boardL=[],boardMe=null,friendD=null,shareIn=false;
const MID=/^[a-z0-9][a-z0-9-]{1,40}$/,isHost=()=>!!GM.own,isFriend=m=>!!m.own||(m.from?!!shareD&&m.from===shareD.id:isHost())||!!shareD&&!!shareD.from&&shareD.from===m.id;
const repoUrl=()=>{const u=REPO||world&&world.repo||'';return/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(u)?u:''};
const mText=(v,n)=>String(v??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
const mNum=(v,a,b)=>{const n=Math.round(+v);return isFinite(n)?Math.max(a,Math.min(b,n)):a},mDay=v=>/^\d{4}-\d\d-\d\d/.test(v||'')?String(v).slice(0,10):'';
const HEX6=/^#[0-9a-f]{6}$/i,ownK=(o,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(o,k)?k:'';
const SHIPF='fox wolf cat lion tiger bear dragon horse unicorn bull deer goat rabbit boar snake turtle bird raven phoenix owl shark whale octopus maiden skull spear star none'.split(' '),SHIPS='skull fox anchor star moon sun wave swords heart crown flame bolt paw eye leaf beast bird fish octo snake'.split(' ');
function mShip(o){if(!o||typeof o!=='object')return null;const r={};for(const k of['hull','bottom','trim','gold','sail','stripe','big','ink','flag','fink','deck'])if(HEX6.test(o[k]||''))r[k]=o[k];if(SHIPF.includes(o.fig))r.fig=o.fig;if(SHIPS.includes(o.emb))r.emb=o.emb;if(o.masts)r.masts=mNum(o.masts,1,3);return r.hull||r.sail?r:null}
function cleanMate(d,id){if(!d||typeof d!=='object')return null;id=String(id||d.id||'').toLowerCase();if(!/^[a-z0-9][a-z0-9-]{1,40}$/.test(id))return null;const name=mText(d.name,28);if(!name)return null;const s=d.ship&&typeof d.ship==='object'?d.ship:{};
  return{id,name,nick:mText(d.nick,34),she:!!d.she,bounty:mNum(d.bounty,0,1e12),week:mNum(d.week,0,1e12),streak:mNum(d.streak,0,9999),since:mDay(d.since),updated:mDay(d.updated),fruit:/^[a-z]{2,16}$/.test(d.fruit||'')?d.fruit:'',fruitName:mText(d.fruitName,44),branch:ownK(BRD,d.branch),ws:ownK(WSD,d.ws)||'sabre',
    look:d.look&&typeof d.look==='object'?d.look:null,ship:{name:mText(s.name,34),lv:mNum(s.lv,0,6),look:mShip(s.look)},duel:d.duel===true,ph:d.pic==='photo'&&/^[0-9a-z]{1,8}$/.test(d.ph||'')?d.ph:'',from:MID.test(d.from||'')?d.from:'',
    log:(Array.isArray(d.log)?d.log:[]).slice(0,12).filter(q=>q&&typeof q==='object').map(q=>({id:String(q.id||'').slice(0,41),w:q.w?1:0,d:mDay(q.d)}))}}
const mateOf=id=>mates.find(m=>'@'+m.id===id||m.id===id)||null,mateFr=m=>typeof FRU!=='undefined'&&ownK(FRU.F,m.fruit)&&FRU.F[m.fruit]||null;
const mateCol=id=>{const m=mateOf(id),f=m&&mateFr(m);return f?f.th.k1:m&&m.fruit==='mirage'?'#7a4fe0':FPAL[hashS(id||'x')%FPAL.length]};
const mateFruit=m=>{const f=mateFr(m);return f?f.name:m.fruitName||'Невідомий плід'};
const dayT=v=>{if(!v)return'';const a=new Date(v+'T12:00'),b=new Date();b.setHours(12,0,0,0);const n=Math.round((b-a)/864e5);return n<=0?'сьогодні':n===1?'вчора':a.toLocaleDateString('uk-UA',{day:'numeric',month:'long',...(a.getFullYear()!==b.getFullYear()?{year:'numeric'}:{})})};
const placeN=n=>n+(n%100>10&&n%100<20?'-те':({1:'-ше',2:'-ге',3:'-тє',7:'-ме',8:'-ме'})[n%10]||'-те');

/* ---- the race ---- */
const weekSum=()=>{const t=Date.now()-7*864e5;let s=0;for(const e of entries)if(e.at&&+new Date(e.at)>=t)s+=+e.amount||0;return Math.max(0,Math.round(s))};
// a card that nobody has renewed for a while says nothing about this week
const fresh=(m,n)=>!!m.updated&&(Date.now()-new Date(m.updated+'T12:00'))/864e5<=n;
const RACE=[['bounty','Нагорода','bounty',m=>m.bounty,v=>fmt(v)+' беллі'],['week','За тиждень','boltI',m=>m.me||fresh(m,3)?m.week:0,v=>'+'+fmt(v)],['mi','Далі заплив','wheel',m=>Math.round(voyStat(m.bounty).mi),v=>milesT(v)],['streak','Серія днів','flame',m=>m.me||fresh(m,3)?m.streak:0,v=>v+' '+days(v)]];
const meRow=()=>({me:1,id:'cap',name:poster.name||'Капітан',nick:poster.epithet||'',bounty:Math.max(0,Math.round(total)),week:weekSum(),streak:streakInfo().n});
function raceList(by){const R=RACE.find(r=>r[0]===by)||RACE[0];return[meRow(),...mates].map(m=>({m,v:R[3](m)})).sort((a,b)=>b.v-a.v||(a.m.me?-1:b.m.me?1:0))}
function raceNote(by){const R=RACE.find(r=>r[0]===by)||RACE[0],L=raceList(by),i=L.findIndex(q=>q.m.me),me=L[i];if(L.length<2)return'';if(!i){const n=L[1],d=me.v-n.v;return d?'Ти попереду. '+n.m.name+' відстає на '+R[4](d).replace('+','')+'.':'Ви йдете ніс у ніс: '+n.m.name+' має стільки ж.'}const a=L[i-1];return placeN(i+1)+' місце з '+L.length+'. '+(a.v-me.v?'Попереду '+a.m.name+', відрив '+R[4](a.v-me.v).replace('+','')+'.':a.m.name+' має стільки ж.')}
function raceBox(){const c=el('section','cd race');c.append(hd3('crownI','Перегони капітанів'));
  if(!mates.length){c.append(el('p',null,'Тут змагатимуться живі люди, які теж ведуть цю гру: хто має більшу нагороду, хто більше зробив за тиждень і хто далі заплив.'),el('p','mu','Поки що в морі лише ти. Покликати когось можна в групі «Мої друзі».'));return c}
  const t=el('div','rtabs');t.setAttribute('role','group');t.setAttribute('aria-label','За чим змагаємося');for(const[k,n,ic]of RACE){const b=btn('mini'+(k===raceBy?' on':''),n,()=>{raceBy=k;renderWanted();const q=document.querySelector('.race .rtabs .on');q&&q.focus({preventScroll:true})},ic);b.setAttribute('aria-pressed',String(k===raceBy));t.append(b)}
  const R=RACE.find(r=>r[0]===raceBy),L=raceList(raceBy),top=Math.max(1,L[0].v),o=el('ol','rrows');
  L.forEach((q,i)=>{const m=q.m;if(i>49&&!m.me)return;const id=m.me?'@':'@'+m.id,li=el('li',m.me?'me':''),b=el('button','rrow');b.type='button';b.append(el('b','rpl'+(i<3?' p'+(i+1):''),String(i+1)),faceEl(id,'tf'));const x=el('span','rtx');x.append(el('b',null,m.name+(m.me?' · це ти':'')),el('span',null,m.nick?'«'+m.nick+'»':m.me?'':mateFruit(m)));b.append(x,el('span','rv',!m.me&&(raceBy==='week'||raceBy==='streak')&&!fresh(m,3)?'давно немає вістей':R[4](q.v)),barEl(q.v/top*100,m.me?'gold':'vio'));b.addEventListener('click',()=>m.me?openCard():openMate(m.id));li.append(b);o.append(li)});
  c.append(t,o,el('p','big',raceNote(raceBy)));if(raceBy==='week'||raceBy==='streak')c.append(el('p','mu','Рахуються лише картки, оновлені за останні три дні.'));return c}
/* what the morning paper says about the race; the last seen numbers are kept in the captain's chest */
function raceNews(){if(!mates.length)return[];const old=inv.race||{},was=+old.me||0,me=Math.max(0,total),out=[];for(const m of mates.slice().sort((a,b)=>b.bounty-a.bounty)){const o=ownK(old,m.id)?old[m.id]:null;if(o==null){out.push('У морі новий капітан: '+m.name+(m.nick?' «'+m.nick+'»':'')+'. Нагорода '+fmt(m.bounty)+' беллі.');continue}
    if(o<=was&&m.bounty>me)out.push(m.name+' виходить уперед! Відрив: '+fmt(m.bounty-me)+' беллі.');else if(o>was&&m.bounty<=me)out.push('Ти попереду! '+m.name+' лишається позаду на '+fmt(me-m.bounty)+' беллі.');else if(m.bounty>o)out.push(m.name+': плюс '+fmt(m.bounty-o)+' беллі до нагороди.')}
  return out.length?out.slice(0,4):[raceNote('bounty')]}
function raceSeen(){if(!mates.length||!db)return;const now={me:Math.max(0,Math.round(total))};for(const m of mates)now[m.id]=m.bounty;if(JSON.stringify(now)!==JSON.stringify(inv.race||{}))saveInv(n=>{n.race=now}).catch(()=>{})}

/* ---- the board: posters of real captains above the posters of this sea ---- */
// still: a poster to look at inside a window
function matePoster(m,still){const d=el(still?'div':'button','wp mate');if(!still){d.type='button';d.setAttribute('aria-label','Плакат: '+m.name)}const f=el('span','wf ph2');f.append(faceEl('@'+m.id,'full'));
  d.append(el('span','wh','РОЗШУК'),el('span','wa',m.she?'ЖИВОЮ ЧИ МЕРТВОЮ':'ЖИВИМ ЧИ МЕРТВИМ'),f,bitsOf('wn',m.name),el('span','wb',fmt(m.bounty)+' беллі'),bitsOf('ws',(m.nick?'«'+m.nick+'» · ':'')+mateFruit(m)),posterFoot());if(m.duel){const t=el('span','wduel');t.append(icEl('swords'),document.createTextNode('до бою'));d.append(t)}if(!still)d.addEventListener('click',()=>openMate(m.id));return d}
function cardBox(){const sh=shareD||{},on=!!sh.on,m=boardMe,v=Math.max(0,Math.round(total)),c=el('section','cd'),r=el('div','row'),same=m&&m.bounty===v&&m.ph===(myFace()?sh.ph:'');c.append(hd3('poster','Моя картка'));
  if(on&&m)c.append(el('p',null,'Інші капітани бачать твій плакат'+(sh.duel?' і можуть битися з твоїм двійником.':'. Дружні бої вимкнено.')),el('p','mu',same?'Картка на спільній дошці свіжа.':'На спільній дошці зараз '+fmt(m.bounty)+' беллі, картка оновлена '+dayT(m.updated)+'.'));
  else if(on)c.append(el('p',null,'Картку збережено, але на спільній дошці її ще немає, тому інші капітани тебе поки не бачать.'+(deskOn()?'':' Скажи своєму Claude: «Віднеси мою картку на спільну дошку».')));
  else if(!sh.sent)c.append(el('p',null,'Зараз тебе ніхто не бачить. Покажися другові, який теж грає, або всім капітанам на спільній дошці.'));
  if(sh.sent)c.append(el('p',on?'mu':null,'Другові надіслано картку '+dayT(sh.sent)+': '+fmt(+sh.sentB||0)+' беллі.'+(v>(+sh.sentB||0)?' Нагорода відтоді виросла.':'')));
  if(on&&sh.pic==='photo'&&!myFace())c.append(el('p',null,'На плакаті тепер інше фото. Щоб воно з\'явилося й на дошці, відкрий картку й підтверди згоду ще раз.'));
  r.append(btn('big',sh.sent?'Надіслати свіжу':'Показатися другові',openShow,'poster'),btn('mini',on?'Спільна дошка':'Показатися всім',openCard));if(on&&deskOn()&&!same)r.append(btn('mini gold',m?'Оновити на дошці':'Віднести на дошку',()=>{openCard();sendBox(true)},'paper'));c.append(r);return c}
/* ---- friends: whoever has got a card in a message sees it on the board of this game at once ---- */
function friendBox(n){const c=el('section','cd');c.append(hd3('people',n?'Ще друзі':'Тут висітимуть твої друзі'),el('p',null,n?'Друг надіслав свіжий код? Встав його так само, і нагорода на плакаті оновиться.':'Гра друга живе в його власній копії й сама тобі не напише. Друг натискає в себе «Показатися другові» і надсилає тобі код, а ти вставляєш його тут.'));const r=el('div','row');r.append(btn('big','Додати друга',()=>openFriend(),'poster'),btn('mini','Покликати друга',openInvite,'talk'));c.append(r);return c}
async function friendSave(fn){const d=dataOf(await db.doc('poster/friends').get())||{},n={v:1,m:{...(d.m||{})}};fn(n.m);await db.doc('poster/friends').set(JSON.parse(JSON.stringify(n)));friendD=n;matesSet()}
// the windows of friends use the frame of the card window. The number tells an answer that comes late that its window is gone
let winN=0;const cardWin=(t,...L)=>{const o=$('cardO'),b=$('mcB');winN++;o.setAttribute('aria-label',t);o.hidden=false;b.textContent='';b.append(el('h3',null,t),...L.filter(Boolean));o.querySelector('.dlgc').scrollTop=0;$('mcX').focus({preventScroll:true});return b},winIs=n=>n===winN&&!$('cardO').hidden;
const codeBox=(rows,name,edit)=>{const t=document.createElement('textarea');t.className='code'+(edit?' inp':'');t.rows=rows;t.readOnly=!edit;t.spellcheck=false;t.setAttribute('aria-label',name);return t};
const copyBtn=(cls,l,t,fn)=>{const k=btn(cls,l,async()=>{let w='Скопійовано';try{await navigator.clipboard.writeText(t.value)}catch(e){w='Виділено: скопіюй';t.focus();t.select()}k.lastChild.textContent=w;if(fn)fn()},'quill');return k};
const chatLinks=(s,fn)=>[['Telegram','https://t.me/share/url?url='+encodeURIComponent(PLAY||repoUrl())+'&text='],['WhatsApp','https://wa.me/?text=']].map(([n,u])=>{const a=el('a','mini abtn',n);a.href=u+encodeURIComponent(s);a.target='_blank';a.rel='noopener';if(fn)a.addEventListener('click',fn);return a});
const swEl=(on,n,t,fn)=>{const l=el('label','sw'),i=document.createElement('input');i.type='checkbox';i.checked=on;i.addEventListener('change',()=>fn(i.checked,i));const s=el('span');s.append(el('b',null,n),el('span',null,t));l.append(i,el('i','swb'),s);return l};
const mePoster=()=>posterCard('cap',poster.name||'Капітан',Math.max(0,total),null,(poster.epithet?'«'+poster.epithet+'» · ':'')+((poster.fruit||{}).name||''),poster.photoId?picUrl(poster.photoId):'');
const inP=(d,c)=>{const p=el('div','mcp '+(c||''));p.append(d);return p};
/* this captain → a friend: a code in a message. No GitHub is needed, and the card does not get on the common board */
async function openShow(){if(notYet()||!db)return;cardWin('Показатися другові',el('p','mu','Готую картку…'));const n=winN;
  try{await addScript('card.js');if(!(shareD&&shareD.id)){const q={...(shareD||{}),on:false,id:newId(),duel:false,at:new Date().toISOString()};await db.doc('poster/share').set(JSON.parse(JSON.stringify(q)));shareD=q}}catch(e){if(winIs(n))cardWin('Показатися другові',el('p',null,'Не вдалося підготувати картку: '+(e&&e.message||'немає зв\'язку')+'. Спробуй ще раз трохи згодом.'));return}
  if(!winIs(n))return;const t=codeBox(4,'Повідомлення для друга'),links=el('div','row'),draw=()=>{t.value='Привіт! Я вже в морі «Живим чи мертвим». Відкрий у себе «Люди» → «Дошка розшуку» → «Мої друзі» → «Додати друга» і встав це повідомлення цілком:\n'+CARD.code(cardNow({pic:'none',ph:'',only:1}));links.textContent='';links.append(...chatLinks(t.value,sent))};
  function sent(){const q={sent:new Date().toISOString().slice(0,10),sentB:Math.max(0,Math.round(total))};shareD={...shareD,...q};db.doc('poster/share').update(q).catch(e=>console.warn('share',e&&e.message));renderWanted()}
  const sw=swEl(!!shareD.duel,'Згода на дружні бої','Друг зможе битися з твоїм двійником. Твоя нагорода від цього не змінюється.',async(v,i)=>{try{await db.doc('poster/share').update({duel:v});shareD={...shareD,duel:v};draw()}catch(e){i.checked=!v;note('Не вдалося зберегти: '+(e&&e.message||'немає зв\'язку')+'.')}});
  const go2=el('div','row'),end=el('div','row');go2.append(copyBtn('big','Скопіювати повідомлення',t,sent));end.append(btn('mini','Показатися всім капітанам',openCard,'poster'),btn('mini','Закрити',closeCard));draw();
  cardWin('Показатися другові',inP(mePoster(),'sm'),el('p',null,'Друг побачить у своїй грі твою нагороду, плід, капітана й корабель. Твоїх справ на картці немає.'),sw,go2,el('p',null,'Встав його в чат із другом: Instagram, Viber, будь-де. Або відкрий чат одразу звідси:'),links,poster.photoId?el('p','mu','Фото надішли окремо, звичайним повідомленням: друг додасть його на плакат.'):null,t,end)}
/* a friend → this captain */
const FERR={none:'Тут немає коду картки. Попроси друга натиснути у своїй грі «Показатися другові» й надіслати тобі все повідомлення.',cut:'Код дійшов не повністю. Скопіюй повідомлення друга ще раз, цілком.',bad:'Цей код не читається. Попроси друга надіслати новий.'};
function openFriend(){if(notYet()||!db)return;const t=codeBox(5,'Повідомлення від друга',1),er=el('p','need'),r=el('div','row');er.hidden=true;t.id='frIn';t.placeholder='KAPITAN.…';let busy=false;
  const bad=s=>{er.textContent=s;er.hidden=false},add=async quiet=>{if(busy||quiet&&!/KAPITAN/.test(t.value))return;busy=true;er.hidden=true;const n=winN;
    try{await addScript('card.js');const q=CARD.read(t.value),m=q.err?null:cleanMate(q.card,q.card.id);if(!m){if(!quiet||t.value.length>90)bad(FERR[q.err||'bad']);return}
      if(shareD&&shareD.id===m.id){bad('Це твоя власна картка. Надішли її другові, а сюди встав його код.');return}
      const had=mateOf(m.id),old=had&&had.own?had:null;if(old&&old.updated>m.updated){bad('У тебе вже є новіша картка: '+m.name+', '+dayT(old.updated)+'.');return}
      const{only,ver,odd,off,...c}=q.card;await friendSave(M=>{const k=M[m.id]||{};M[m.id]={...c,id:m.id,got:new Date().toISOString().slice(0,10),...(k.pid?{pid:k.pid}:{})}});if(winIs(n))friendDone(m.id,old)}
    catch(e){bad('Не вдалося додати: '+(e&&e.message||'немає зв\'язку')+'. Спробуй ще раз.')}finally{busy=false}};
  // a pasted message is taken at once
  t.addEventListener('input',()=>add(true));r.append(btn('big','Додати',()=>add(false),'check'),btn('mini','Закрити',closeCard));cardWin('Додати друга',el('p',null,'Встав сюди повідомлення від друга цілком. Гра сама знайде в ньому код.'),t,er,r);t.focus({preventScroll:true})}
function friendDone(id,old){const m=mateOf(id);if(!m)return;const r=el('div','row'),end=()=>{closeCard();if(WNT)WNT.pick('fr');go('people','wanted');renderWanted()};if(!m.ph)r.append(btn(m.pid?'mini':'mini gold',m.pid?'Змінити фото':'Додати фото',()=>friendPhoto(id,()=>friendDone(id,old)),'poster'));r.append(btn('big','До дошки',end,'check'));
  const up=old?m.bounty-old.bounty:0;cardWin(old?'Картку оновлено':'Новий друг на дошці',inP(matePoster(m,1)),el('p','big',old?m.name+': '+(up>0?'+'+fmt(up)+' беллі до нагороди.':'нагорода '+fmt(m.bounty)+' беллі.'):m.name+' тепер у групі «Мої друзі».'),m.ph||m.pid?null:el('p',null,'Друг надіслав ще й фото? Додай його, і воно буде на плакаті замість знака плоду.'),r)}
// the photo a friend has sent apart: it goes into the storage of this game and nowhere else
function friendPhoto(id,then){if(!assets){note('Сховище для фото зараз недоступне. Спробуй трохи згодом.');return}const i=document.createElement('input');i.type='file';i.accept='image/*';i.hidden=true;document.body.append(i);i.addEventListener('change',async()=>{const f=i.files[0];i.remove();if(!f)return;
    try{const b=await createImageBitmap(f),W=720,H=630,k=Math.max(W/b.width,H/b.height),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.fillStyle='#e2c98c';x.fillRect(0,0,W,H);x.drawImage(b,(W-b.width*k)/2,(H-b.height*k)*.3,b.width*k,b.height*k);const up=await assets.upload(await new Promise(r=>c.toBlob(r,'image/jpeg',.86)));if(!up||!up.id)throw new Error('сховище не прийняло фото');let was='';
      await friendSave(M=>{if(M[id]){was=M[id].pid||'';M[id]={...M[id],pid:up.id}}});if(was&&was!==up.id&&assets.delete)assets.delete(was).catch(()=>{});if(then)then()}catch(e){note('Не вдалося додати фото: '+(e&&e.message||'спробуй інше')+'.')}});i.click()}
async function friendDrop(m){if(!await ask('Прибрати плакат зі своєї дошки: '+m.name+'? Гру друга це не зачепить.','Прибрати','Лишити'))return;try{await friendSave(M=>{delete M[m.id]});if(m.pid&&assets&&assets.delete)assets.delete(m.pid).catch(()=>{});closeMate()}catch(e){note('Не вдалося прибрати: '+(e&&e.message||'немає зв\'язку')+'.')}}
/* a call for somebody who does not play yet */
function openInvite(){const u=PLAY||repoUrl(),T=a=>'Граймо разом у «Живим чи мертвим»! Це щоденник справжніх справ у вигляді піратської пригоди.\n1. '+a+'\n2. Увійди в claude.ai (вистачить безкоштовного акаунта) і натисни Duplicate.\n3. Відкрий свою копію, створи капітана й натисни «Показатися другові». Код надішли мені.',t=codeBox(9,'Запрошення'),r=el('div','row');t.classList.add('tall');t.value=T('Відкрий гру: '+u);
  const L=chatLinks(t.value);L[0].href='https://t.me/share/url?url='+encodeURIComponent(u)+'&text='+encodeURIComponent(T('Відкрий гру за цим посиланням.'));r.append(copyBtn('big','Скопіювати запрошення',t),...L);
  let w=null;if(isHost()){w=el('p','warnp','Посилання відкриється в інших, лише якщо сторінку для друзів відкрито: зайди на неї, натисни Share і дай доступ усім, хто має посилання. ');const a=el('a','rlink','Сторінка для друзів');a.href=u;a.target='_blank';a.rel='noopener';w.append(a)}
  cardWin('Покликати друга',el('p',null,'Надішли другові це запрошення. Коли капітана буде створено, гра сама підкаже, як показатися тобі.'),r,t,w)}
/* a new captain comes by somebody's link, and this somebody knows nothing about it until the card has been sent */
function askTile(){const d=$('dAsk');if(!d)return;let l=0;try{l=+localStorage.getItem('showLater')||0}catch(e){}d.hidden=!(shareIn&&allIn&&db&&deskOn()&&poster.fruit&&!window.__first&&!(shareD&&(shareD.on||shareD.sent))&&Date.now()-l>7*864e5);if(d.hidden||d.firstChild)return;
  const r=el('div','row');r.append(btn('big','Показатися другові',openShow,'poster'),btn('mini','Пізніше',()=>{try{localStorage.setItem('showLater',Date.now())}catch(e){}askTile()}));d.append(hd3('people','Друг тебе ще не бачить'),el('p',null,'Твоя гра живе у власній копії, тому той, хто тебе покликав, не знає, що ти вже в морі. Надішли йому свою картку.'),r)}

/* ---- one captain, close ---- */
async function handsOn(){if(typeof LOOK==='undefined')await addScript('looks.js');if(typeof FRU==='undefined')await addScript('fruits.js').catch(()=>0);if(typeof START==='undefined')await addScript('start.js');START.use(HANDS())}
function mateStage(box,m,kind){let dead=false,st=null;const cv=document.createElement('canvas'),w=el('div','mtw','Мить…');cv.setAttribute('aria-label',kind==='ship'?'Корабель капітана':'Капітан у повен зріст');cv.setAttribute('role','img');box.textContent='';box.append(cv,w);box.classList.toggle('sea',kind==='ship');if(kind==='poster'){box.textContent='';box.append(posterCard('@'+m.id,m.name,m.bounty,null,(m.nick?'«'+m.nick+'» · ':'')+mateFruit(m)));return{off(){}}}
  const off=e=>{if(e)console.warn('mate 3d',e&&e.message);if(dead)return;box.textContent='';box.append(faceEl('@'+m.id,'full'))};
  (async()=>{await handsOn();if(dead)return;await loadPeople();if(dead)return;const sp=mateSpec(m);if(kind==='ship'){await loadSail();if(dead)return;st=SAIL.show({canvas:cv,look:m.ship.look||undefined,lv:m.ship.lv,low:LOWFX,reduce,cap:LOOK.spec(LOOK.clean(m.look||{}))});st.start();st.off=()=>(st.close||st.dispose||(()=>0)).call(st)}else{st=START.show3D(cv);st.set(sp,{arm:1,now:1});st.off=()=>st.close()}w.remove()})().catch(off);
  return{off(){dead=true;if(st)try{st.off()}catch(e){console.warn(e)}}}}
const mateSpec=m=>armed(LOOK.spec(LOOK.clean(m.look||{})),m.ws);
function closeMate(){const o=$('mateO');if(mateView){mateView.off();mateView=null}o.hidden=true;$('mtS').textContent=''}
function openMate(id){const m=mateOf(id);if(!m)return;const o=$('mateO'),b=$('mtB'),t=$('mtT');if(mateView){mateView.off();mateView=null}o.hidden=false;b.textContent='';t.textContent='';$('mateO').querySelector('.dlgc').scrollTop=0;$('mtS').style.setProperty('--fc',mateCol(m.id));
  const see=k=>{if(mateView)mateView.off();mateView=mateStage($('mtS'),m,k);for(const q of t.children)q.setAttribute('aria-pressed',String(q.dataset.k===k))};
  for(const[k,n,ic]of[['poster','Плакат','poster'],['man','Капітан','people'],['ship','Корабель','boat']]){const q=btn('mini',n,()=>see(k),ic);q.dataset.k=k;t.append(q)}see('poster');
  b.append(el('h3',null,m.name),el('p','st',(m.nick?'«'+m.nick+'» · ':'')+(m.she?'капітанка':'капітан')),el('p','mtbn',fmt(m.bounty)+' беллі'));
  const q=voyStat(m.bounty),L=el('dl','mtf'),row=(a,v)=>{if(v)L.append(el('dt',null,a),el('dd',null,v))};
  row('Плід',mateFruit(m)+(m.branch?', гілка «'+BRD[m.branch].n+'»':''));row('Стиль бою',WSD[m.ws].n);row('Корабель',(m.ship.name?'«'+m.ship.name+'», ':'')+(m.ship.lv+1)+'-й рівень');row('Шлях',milesT(Math.round(q.mi))+', '+q.sea);row('За тиждень',fresh(m,3)&&m.week?'+'+fmt(m.week)+' беллі':'');row('Серія',fresh(m,3)&&m.streak?m.streak+' '+days(m.streak):'');row('У морі',m.since?'з '+dayT(m.since).replace('сьогодні','сьогоднішнього дня').replace('вчора','вчорашнього дня'):'');row('Картка',m.updated?'оновлена '+dayT(m.updated):'');b.append(L);
  const R=raceList('bounty'),me=R.findIndex(x=>x.m.me),he=R.findIndex(x=>x.m.id===m.id),df=Math.abs(total-m.bounty);b.append(el('p',null,he<me?'Випереджає тебе на '+fmt(df)+' беллі.':'Ти попереду на '+fmt(df)+' беллі.'));
  const D=ownK(inv.duels||{},m.id)?inv.duels[m.id]:null,lg=m.log.filter(x=>shareD&&x.id===shareD.id);if(D)b.append(el('p','mu','Дружні бої: твоїх перемог '+D.w+', поразок '+D.l+'.'));if(lg.length){const x=lg[0];b.append(el('p','mu',m.name+' і твій двійник: останній бій '+dayT(x.d)+', '+(x.w?'твій двійник поступився.':'твій двійник вистояв!')))}
  const r=el('div','row');if(m.duel){b.append(elmRow({mate:{fid:m.fruit}})||'');r.append(btn('fight','Дружній бій',()=>mateDuel(m.id),'swords'))}r.append(btn('mini','Показати на карті',()=>{closeMate();mateMap(m)},'map'));b.append(r,el('p','mu',m.duel?'Б\'єшся з двійником, якого гра зробила з картки. Сили рівні, нагорода не змінюється ні в кого.':m.name+' поки не дає згоди на бої.'));
  if(m.own){const q=el('div','row');if(!m.ph)q.append(btn('mini',m.pid?'Змінити фото':'Додати фото',()=>friendPhoto(m.id,()=>{if(!$('mateO').hidden)openMate(m.id)}),'poster'));q.append(btn('mini','Прибрати з дошки',()=>friendDrop(m)));b.append(q)}$('mtX').focus({preventScroll:true})}

/* ---- a friendly fight: only with those who agreed, always even, never about the bounty ---- */
const MAR=[['deck','day'],['beach','dusk'],['port','day'],['deck','dusk'],['beach','day']];
const mateLook=en=>({id:'%'+en.mate.id,spec:en.mate.spec,ar:MAR[hashS(en.mate.id)%MAR.length],el:en.mate.el});
async function mateDuel(id){const m=mateOf(id);if(!m||!m.duel||BT)return;closeMate();try{await handsOn();await loadPeople();await drawFace(m).catch(e=>console.warn('face',e&&e.message))}catch(e){console.warn(e);note('Не вдалося скликати двійника. Перевір інтернет і спробуй ще раз.');return}
  // the double knows as many powers of its fruit as its captain has earned
  const f=mateFr(m);return openBattle({name:m.name,title:m.nick?'«'+m.nick+'»':'Капітан',kind:'person',unlock:Math.max(1e6,total),color:mateCol(m.id),mate:{id:m.id,branch:m.branch,spec:mateSpec(m),fid:m.fruit,fn:2+Math.min(6,Math.floor(lg10(Math.max(1,m.bounty/1e6))*2)),el:f?{c:f.th.k1,i:f.th.x?f.th.x[0]:6}:'fog'}})}
// the doubles are about as strong as the captain who calls them and they learn: a won fight makes them sharper, a lost one milder (inv.dk)
const mateAdj=()=>Math.max(-5,Math.min(14,+inv.dk||0)),mateSee=st=>Math.min(.85,(st.en.mate.branch==='calm'?.62:.55)+.025*mateAdj());
function mateSetup(st,en){const b=en.mate.branch,a=mateAdj(),x=lg10(Math.max(1,total/1e6)),g=1-Math.exp(-seedsOf().all/18),k=st.pow*(1+.75*g)*(1+.05*x*x);st.ehp=Math.round((92+st.pmax*.55)*k*(1+.05*a)*(b==='power'?.94:b==='guard'?1.08:1));const d=st.pmax/117*(1+.1*x+.2*x*x)*(1+.08*a)*(b==='power'?1.16:b==='flow'?.92:1);st.dmin=Math.round(11*d);st.dmax=Math.round(18*d);if(b==='guard')st.armor=2;st.emax=st.ehp;st.foe=null;st.helpers=[];st.rage=0;st.imm=0}
const MTRAIT={calm:'Гілка «Спокій»: твої удари часом летять повз.',power:'Гілка «Сила»: б\'є важче.',flow:'Гілка «Потік»: кожен третій хід б\'є двічі.',guard:'Гілка «Оберіг»: починає бій у панцирі.',awake:'Гілка «Дух»: що довше бій, то сильніші удари.'};
async function mateDone(st,won){const id=st.en.mate.id,t=todayKey();let gold=0,q=null;await saveInv(n=>{n.duels=n.duels||{};q=n.duels[id]={w:0,l:0,...(ownK(n.duels,id)?n.duels[id]:{})};won?q.w++:q.l++;n.dk=Math.max(-5,Math.min(14,Math.round(((+n.dk||0)+(won?1:-1.6))*10)/10));q.at=new Date().toISOString().slice(0,10);q.last=won?1:0;if(n.duelDay!==t){n.duelDay=t;gold=60;n.gold=(+n.gold||0)+60}}).catch(e=>console.warn(e));
  say((won?'Перемога в дружньому бою! ':'Цього разу двійник сильніший. ')+'Рахунок: '+q.w+' : '+q.l+'.'+(gold?' За чесний бій дня: +60 золота.':'')+(won?'':' Реванш будь-коли.'));mateCardLater()}

/* ---- on the map and in the sea ---- */
// ships of other captains on the map: at most 14, the one that is looked for and the friends first
let mapPick='';const mapM=()=>{const w=m=>m.id===mapPick?0:isFriend(m)?1:2;return mates.slice().sort((a,b)=>w(a)-w(b)).slice(0,14)};
const boardShips=()=>mapM().map((m,j)=>{const q=voyStat(m.bounty);return{n:m.name,b:m.bounty,c:m.ship.look&&m.ship.look.sail||mateCol(m.id),id:m.id,x:q.x+44*Math.cos(j*2.4),y:q.y-62-22*(j%3)}});
function mateMap(m){mapPick=m.id;const j=mapM().indexOf(m);sel='o'+j;go('sea');renderWorld();setTimeout(()=>{mapSee(0,boardShips()[j]);$('map').scrollIntoView({behavior:reduce?'auto':'smooth',block:'center'})},120)}
function otherPanel(i){const m=mapM()[i],pn=$('panel');pn.textContent='';if(!m)return;const q=voyStat(m.bounty);pn.append(el('h3',null,m.name),el('p','st','Корабель'+(m.ship.name?' «'+m.ship.name+'»':'')+' · '+q.sea),faceEl('@'+m.id,'wide'),el('p',null,'Нагорода '+fmt(m.bounty)+' беллі, позаду '+milesT(Math.round(q.mi))+'.'),el('p',null,raceMi(m)));pn.append(btn('big','Відкрити плакат',()=>openMate(m.id),'poster'));if(m.duel)pn.append(btn('mini','Дружній бій',()=>mateDuel(m.id),'swords'));pn.append(sailBtn('m:'+m.id,'Плисти назустріч'))}
const raceMi=m=>{const a=Math.round(voyStat(Math.max(0,total)).mi),b=Math.round(voyStat(m.bounty).mi);return a===b?'Ви в одному й тому ж місці шляху.':b>a?'Попереду тебе на '+milesT(b-a)+'.':'Позаду тебе на '+milesT(a-b)+'.'};
// ships of the others stand near the place their bounty has brought them to, away from every shore
function mateSea(O){return mates.slice(0,10).map((m,j)=>{const q=voyStat(m.bounty);let a=hashS(m.id)%628/100,x=q.x,y=q.y;for(let k=0;k<26;k++){const r=58+(k>12?26:0);x=q.x+Math.cos(a)*r;y=q.y+Math.sin(a)*r;if(x>40&&y>40&&O.every(p=>Math.hypot(p.x-x,p.y-y)>(p.k==='crown'?72:p.k==='mate'?26:50)))break;a+=.62}const o={k:'mate',key:'m:'+m.id,id:m.id,x,y,R:20,name:m.name,open:true,c:'mate',sub:m.ship.name?'«'+m.ship.name+'»':'капітан',look:m.ship.look,lv:m.ship.lv};O.push(o);return o})}

/* ships of the rivals: everybody who has noticed the captain waits somewhere on the way, until the matter between them is settled. [name, level, look] */
const PATR={hull:'#e8ecf4',bottom:'#2b3f6b',trim:'#24427f',sail:'#ffffff',stripe:'#c4d2ea',big:'#ffffff',flag:'#24427f',fink:'#ffffff',ink:'#24427f',emb:'anchor',fig:'spear'},DAWN={hull:'#b5713a',bottom:'#5a2f3a',trim:'#e8663a',sail:'#ffe2a0',stripe:'#ffb03a',big:'#fff3d0',flag:'#c8402a',fink:'#fff3d0',ink:'#c8402a',emb:'sun',fig:'bird'};
const RSHIP={brovko:['Калюжа',0,{hull:'#7d93a8',bottom:'#3a4a5c',trim:'#4fb6d8',sail:'#e4f4fb',stripe:'#8fd0ea',big:'#ffffff',flag:'#2a6f8a',ink:'#2a6f8a',emb:'wave',fig:'none',masts:1}],damir1:['Ранок',1,{...DAWN,masts:1}],damir2:['Ранок',3,{...DAWN,masts:2}],damir3:['Ранок',5,{...DAWN,hull:'#d89a4a',masts:3}],
 irma:['Голка',2,{hull:'#5a2f3a',bottom:'#2a1822',trim:'#c0394a',sail:'#7a3f50',stripe:'#5f2f40',big:'#8a4a5c',flag:'#c0394a',ink:'#ffe0e4',emb:'swords',fig:'spear',masts:2}],gordiy:['Залізна Медуза',3,{hull:'#4a4f5c',bottom:'#23262e',trim:'#a8323a',sail:'#a8b0be',stripe:'#7a8494',big:'#c0c8d4',flag:'#2a2e38',ink:'#2a2e38',emb:'octo',fig:'octopus',masts:2}],shkval:['Два Вітри',3,{hull:'#2f6f78',bottom:'#1a3f48',trim:'#e8c84a',sail:'#bff0ea',stripe:'#5fc8c0',big:'#e4fffb',flag:'#1f5a64',ink:'#1f5a64',emb:'bolt',fig:'none',masts:2}],
 korvin:['Чорний Якір',4,{...PATR,hull:'#2a3348',stripe:'#8f98b0',masts:3}],brus:['Ковадло',4,{...PATR,hull:'#8f98a8',masts:2}],lira:['Тиша',5,{...PATR,trim:'#5fb0d8',stripe:'#a8dcf0',ink:'#3a8ab8',emb:'moon',fig:'maiden',masts:3}],mor:['Сіра Імла',5,{hull:'#5f5a78',bottom:'#2e2a40',trim:'#a89ad8',sail:'#c9c4d8',stripe:'#9a94b4',big:'#dcd8e8',flag:'#3a3450',ink:'#3a3450',emb:'eye',fig:'skull',masts:3}],valen:['Вирок',6,{...PATR,trim:'#e0a83a',emb:'crown',fig:'bird',masts:3}]};
function rivalSpots(){if(!world||!world.rivals)return[];const P=[...world.islands.map(q=>[+q.x,+q.y,104]),...(world.crowns||[]).map(q=>[+q.x,+q.y,120]),...PLACES.map(q=>[...(GEOPOS[q.id]||[q.x,q.y]),66]),...WILD.map(q=>[q.x,q.y,72]),...FORTS.map(q=>[q.x,q.y,92]),[HOMEPOS.x,HOMEPOS.y,70],[GATE.x,GATE.y,96],[GATE2.x,GATE2.y,96],[WELL.x,WELL.y,96]],L=[];
  world.rivals.forEach((r,i)=>{const u=+r.unlock||0;if(!RSHIP[r.id]||r.defeated||reach()<u||r.id==='korvin'&&!passed('well'))return;const q=voyStat(u);let a=hashS('ship'+r.id)%628/100,x=q.x,y=q.y;for(let k=0;k<54;k++){const R=108+Math.floor(k/14)*28;x=q.x+Math.cos(a)*R;y=q.y+Math.sin(a)*R;if(x>70&&y>70&&x<GW-70&&y<GH-90&&Math.abs(x-ridgeX(0,y))>95&&Math.abs(x-ridgeX(1,y))>95&&P.every(p=>Math.hypot(p[0]-x,p[1]-y)>p[2]))break;a+=.45}P.push([x,y,60]);L.push({r,i,x:Math.round(x),y:Math.round(y)})});return L}
// a short name without ranks: it stands under the ship on the map
const foeN=r=>String(r.name||'').replace(/[«"].*$/,'').split(/\s+/).filter(w=>w&&!/^(капітан|адмірал|віце-адмірал|гросадмірал|сталевий|близнюки)$/i.test(w))[0]||r.name;
// a letter from below: Корвін does not know that his first crew is alive
const hasLetter=r=>!!(r&&r.id==='korvin'&&inv.deep&&inv.deep.letter&&!inv.deep.sent),giveLetter=async after=>{try{const S=await loadDeep();await S.give4(after)}catch(e){console.warn(e);note('Лист намок. Спробуй ще раз трохи згодом.')}};
const foeFace=r=>lookId(r.id)==='shkval'?'shkval':r.id;
function rivalPanel(i){const r=world.rivals[i],q=r&&RSHIP[r.id],pn=$('panel');pn.textContent='';if(!q)return;const bt=btn('fight',r.challengeDone?'Фінальний бій':'Тренувальний бій',null,'swords');bt.dataset.rival=i;
  pn.append(el('h3',null,r.name),el('p','st','Корабель «'+q[0]+'» · '+fmt(+r.bounty||0)+' беллі'),faceEl(foeFace(r),'wide'),el('p',null,r.desc||''),qBox('Випробування',r.how||''),elmRow(r)||'',bt);if(!r.challengeDone)pn.append(deskBtn('rival:'+r.id,'Випробування виконано'));pn.append(sailBtn('r:'+r.id,'Плисти назустріч'))}

/* ---- my own card and the consent ---- */
// the picture on my poster may be shown to everybody only when the consent was given for this very picture
const myFace=()=>!!(shareD&&shareD.pic==='photo'&&shareD.ph&&poster.photoId&&shareD.photoId===poster.photoId);
function myCard(){const f=poster.fruit||{},sh=shareD||{},first=entries.reduce((a,e)=>e.at&&(!a||e.at<a)?e.at:a,''),lk=poster.look||sh.look||null,D=inv.duels||{};
  return{v:1,id:sh.id||'',name:mText(poster.name,28),nick:mText(poster.epithet,34),she:!!poster.she,bounty:Math.max(0,Math.round(total)),week:weekSum(),streak:streakInfo().n,since:[mDay(poster.since),mDay(first)].filter(Boolean).sort()[0]||'',fruit:f.id||'mirage',fruitName:mText(f.name,44),branch:(inv.fb||{}).s||'',ws:wsNow(),look:lk,ship:{name:mText(world&&world.ship&&world.ship.name,34),lv:shipLv(),look:mShip(poster.ship)},duel:!!sh.duel,pic:myFace()?'photo':'none',...(myFace()?{ph:sh.ph}:{}),...(MID.test(sh.from||'')?{from:sh.from}:{}),
    log:Object.keys(D).map(k=>({id:k,w:D[k].last?1:0,d:mDay(D[k].at)})).filter(x=>x.d).sort((a,b)=>b.d<a.d?-1:1).slice(0,8)}}
let cardT=0;const mateCardLater=()=>{clearTimeout(cardT);cardT=setTimeout(()=>mateCard().catch(e=>console.warn('card',e&&e.message)),2500)};
async function mateCard(){if(!allIn||!db||!shareD||!shareD.on||!world||!poster.fruit||window.__first)return;const c=myCard(),{updated,...was}=cardD||{};if(JSON.stringify(sortK(c))===JSON.stringify(sortK(was)))return;cardD={...JSON.parse(JSON.stringify(c)),updated:new Date().toISOString().slice(0,10)};await db.doc('poster/card').set(cardD)}
const sortK=o=>o&&typeof o==='object'&&!Array.isArray(o)?Object.fromEntries(Object.keys(o).sort().map(k=>[k,sortK(o[k])])):Array.isArray(o)?o.map(sortK):o;
const TR={а:'a',б:'b',в:'v',г:'h',ґ:'g',д:'d',е:'e',є:'ie',ж:'zh',з:'z',и:'y',і:'i',ї:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'kh',ц:'ts',ч:'ch',ш:'sh',щ:'shch',ь:'',ю:'iu',я:'ia',ы:'y',э:'e',ё:'e',ъ:''};
const newId=()=>{const a=crypto.getRandomValues(new Uint8Array(4)),s=String(poster.name||'').toLowerCase().replace(/[а-яіїєґёъыэ]/g,c=>TR[c]??'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,18);return(s||'kapitan')+'-'+[...a].map(v=>'abcdefghjkmnpqrstuvwxyz23456789'[v%31]).join('')};
function openCard(){winN++;const o=$('cardO'),b=$('mcB'),own=!!poster.photoId,q={on:!!(shareD&&shareD.on),pic:!own||shareD&&shareD.pic!=='photo'?'none':'photo',agree:myFace(),duel:shareD?!!shareD.duel:false},was=q.on;o.setAttribute('aria-label','Моя картка');o.hidden=false;
  const sw=(k,n,t)=>{const l=el('label','sw'),i=document.createElement('input');i.type='checkbox';i.checked=q[k];i.addEventListener('change',()=>{q[k]=i.checked;need.hidden=true;draw()});const s=el('span');s.append(el('b',null,n),el('span',null,t));l.append(i,el('i','swb'),s);return l};
  const say2=el('div','mcsay');say2.id='mcSend';const prev=el('div','mcp'),pics=el('div','rtabs'),yes=el('div','mcm'),need=el('p','need','Щоб на плакаті було твоє фото, увімкни цю згоду. Або вибери знак плоду.');need.hidden=true;
  const draw=()=>{prev.textContent='';const d=posterCard('cap',poster.name||'Капітан',Math.max(0,total),null,(poster.epithet?'«'+poster.epithet+'» · ':'')+((poster.fruit||{}).name||''),q.pic==='photo'?picUrl(poster.photoId):'');if(q.pic!=='photo'){const w=d.querySelector('.wf');w.textContent='';w.append(fruitMark(poster.fruit))}prev.append(d);prev.classList.toggle('off',!q.on);
    pics.textContent='';for(const[k,n]of[['photo','Моє фото'],['none','Знак плоду']]){if(k==='photo'&&!own)continue;const e=btn('mini'+(q.pic===k?' on':''),n,()=>{q.pic=k;say2.textContent='';draw()});e.setAttribute('aria-pressed',String(q.pic===k));pics.append(e)}more1.hidden=!q.on;yes.hidden=q.pic!=='photo'};
  const who=document.createElement('select'),whoBox=el('label','mcw');for(const[v,n]of[['','Автор гри: посилання від нього'],...mates.map(m=>[m.id,m.name+(m.nick?' «'+m.nick+'»':'')]),['self','Ніхто, гра знайшлася сама']]){const x=document.createElement('option');x.value=v;x.textContent=n;who.append(x)}who.value=shareD&&shareD.from||'';if(who.selectedIndex<0)who.value='';whoBox.append(el('b',null,'Хто тебе покликав'),who);whoBox.hidden=!mates.length||isHost();
  const more1=el('div','mcm');b.textContent='';b.append(el('h3',null,'Моя картка на спільній дошці'),prev,sw('on','Показувати мене іншим капітанам','Твій плакат побачать люди, які теж ведуть цю гру.'),more1);
  yes.append(sw('agree','Згода показати фото всім','Це моє фото або моя власна картинка. Мені вже є 18 років.'),need,el('p','warnp','Фото лежатиме у відкритій теці гри в інтернеті, його зможе побачити й зберегти будь-хто. Повністю прибрати його потім не вийде: старі версії теки лишаються. Не хочеш цього? Вибери знак плоду.'));
  more1.append(el('h4',null,'Що буде на плакаті'),pics,yes,sw('duel','Згода на дружні бої','Інші зможуть битися з твоїм двійником. Твоя нагорода від цього не змінюється.'),whoBox,
    el('p',null,'На картці ще є ім\'я, прізвисько, нагорода, скільки зроблено за тиждень, серія днів, пройдений шлях, плід, стиль бою, вигляд капітана й корабля.'),el('p',null,'Твоїх справ, завдань, пошти й решти щоденника на картці немає.'),el('p','mu','Старі картки теж лишаються в історії теки, тому справжнє прізвище й адресу краще не писати.'));
  const r=el('div','row'),ok=btn('big','Зберегти',async()=>{if(q.on&&q.pic==='photo'&&!q.agree){need.hidden=false;yes.scrollIntoView({block:'center'});return}
    ok.disabled=true;try{const n={...(shareD||{}),on:q.on,pic:q.pic,duel:q.duel&&q.on,id:shareD&&shareD.id||newId(),at:new Date().toISOString()};if(q.on&&q.pic==='photo'){const p=await myPhoto();n.ph=p.sum;n.photoId=poster.photoId;n.agreed=n.at.slice(0,10)}else for(const k of['ph','photoId','agreed'])delete n[k];if(!whoBox.hidden){if(who.value)n.from=who.value;else delete n.from}
      await db.doc('poster/share').set(JSON.parse(JSON.stringify(n)));shareD=n;if(n.on)await mateCard();else if(was){await db.doc('poster/card').delete().catch(()=>{});cardD=null}renderWanted();
      say2.textContent='';say2.append(el('p','big',n.on?'Картку збережено.':'Тебе більше не показуємо.'));if(deskOn()){if(n.on||was)await sendBox(n.on)}else if(n.on||was)say2.append(el('p',null,'Тепер скажи своєму Claude:'),el('p','quote',n.on?'«Віднеси мою картку на спільну дошку»':'«Прибери мою картку зі спільної дошки»'),el('p','mu',n.on?'Сторінка сама не вміє писати на GitHub, тому картку переносить Claude. Він же приносить сюди картки інших.':'Стара картка зникне з дошки, щойно Claude це зробить.'));say2.scrollIntoView({block:'nearest'})}catch(e){note('Не вдалося зберегти: '+(e&&e.message||'немає зв\'язку')+'.')}ok.disabled=false},'check');
  if(!db)ok.disabled=true;r.append(ok,btn('mini','Закрити',closeCard));b.append(r,say2);draw();o.querySelector('.dlgc').scrollTop=0;$('mcX').focus({preventScroll:true})}
const closeCard=()=>{$('cardO').hidden=true};
const fruitMark=f=>fruitPic((f||{}).name||'',true,'fmk');
/* ---- the picture for the board: the same one as on my poster, only smaller. Nothing else stays in the file: no place, no date, no camera ---- */
const b64=a=>{let t='';for(let i=0;i<a.length;i+=8192)t+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(t)},glue=L=>{const r=new Uint8Array(L.reduce((s,x)=>s+x.length,0));let p=0;for(const x of L){r.set(x,p);p+=x.length}return r};
function bare(a){if(a[0]===0xff){const o=[a.subarray(0,2)];let i=2;while(i+4<a.length&&a[i]===0xff){const m=a[i+1],n=a[i+2]*256+a[i+3];if(m===0xda){o.push(a.subarray(i));break}if(!(m>0xe0&&m<0xf0||m===0xfe))o.push(a.subarray(i,i+2+n));i+=2+n}return glue(o)}
  let i=12;while(i+8<=a.length){const n=a[i+4]|a[i+5]<<8|a[i+6]<<16|a[i+7]<<24,t=String.fromCharCode(...a.subarray(i,i+4));if(t==='VP8 '||t==='VP8L'){const c=a.subarray(i,i+8+n+(n&1)),h=new Uint8Array(12);h.set([82,73,70,70]);const s=c.length+4;h.set([s&255,s>>8&255,s>>16&255,s>>>24],4);h.set([87,69,66,80],8);return glue([h,c])}i+=8+n+(n&1)}return a}
let myPh=null;
async function myPhoto(){const id=poster.photoId;if(myPh&&myPh.id===id)return myPh;const u=picUrl(id);let i;try{i=await createImageBitmap(await(await fetch(u)).blob())}catch(e){i=await new Promise((ok,no)=>{const q=new Image();q.onload=()=>ok(q);q.onerror=()=>no(new Error('фото не відкривається'));q.src=u})}
  const W=400,H=350,w=i.naturalWidth||i.width,h=i.naturalHeight||i.height,k=Math.max(W/w,H/h),c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.fillStyle='#e2c98c';x.fillRect(0,0,W,H);x.drawImage(i,(W-w*k)/2,(H-h*k)*.3,w*k,h*k);
  for(const q of[.84,.76,.68,.6,.5,.4,.3]){let b=await new Promise(r=>c.toBlob(r,'image/webp',q));if(!b||b.type!=='image/webp')b=await new Promise(r=>c.toBlob(r,'image/jpeg',q));if(!b)break;const s=bare(new Uint8Array(await b.arrayBuffer()));if(s.length<=28*1024){const t=b64(s);return myPh={id,b64:t,sum:codeSum(t)}}}throw new Error('фото не вдалося зменшити')}
/* ---- the way to the common board: a code, because a page cannot write to the internet by itself ---- */
const codeSum=s=>{let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return(h>>>0).toString(36)};
const oddDoor=()=>DOORS.length>0&&!DOORS.includes(doorSum());
const cardNow=o=>({...myCard(),updated:new Date().toISOString().slice(0,10),ver:VERSION,...(oddDoor()?{odd:1}:{}),...o}),cardCode=(on,photo)=>on?CARD.code(cardNow(),{log:8,photo:photo&&photo.b64}):CARD.offCode(shareD.id);
/* a card without a new photo fits into a link. A new photo does not, so the card with it is copied and pasted, once */
async function sendBox(on){const b=$('mcSend');if(!b||!shareD||!shareD.id)return;await addScript('card.js');let photo=null;if(on&&myFace()&&!(boardMe&&boardMe.ph===shareD.ph)){b.append(el('p','mu','Готую фото…'));photo=await myPhoto();if(photo.sum!==shareD.ph){shareD={...shareD,ph:photo.sum};await db.doc('poster/share').set(JSON.parse(JSON.stringify(shareD)));await mateCard()}}
  b.textContent='';const odd=on&&oddDoor(),code=cardCode(on,photo),u=repoUrl(),title=encodeURIComponent((on?'Картка: ':'Прибрати картку: ')+(mText(poster.name,28)||'капітан')),t=document.createElement('textarea');t.readOnly=true;t.value=code;t.rows=3;t.className='code';t.setAttribute('aria-label','Код картки');
  const copy=(cls,l,s)=>{const k=btn(cls,l,async()=>{try{await navigator.clipboard.writeText(s);k.lastChild.textContent='Скопійовано'}catch(e){t.value=s;t.focus();t.select()}},'quill');return k},link=(cls,l,body)=>{const a=el('a',cls+' abtn',l);a.href=u+'/issues/new?title='+title+(body?'&body='+encodeURIComponent(body):'');a.target='_blank';a.rel='noopener';return a};
  b.append(el('h4',null,on?'Віднести картку на спільну дошку':'Прибрати картку зі спільної дошки'));if(odd)b.append(el('p','warnp','Схоже, цю копію гри змінено. Таку картку спершу перегляне автор: на дошці правила для всіх однакові.'));
  const step=(n,...L)=>{const d=el('div','stp1');d.append(el('b','stn',String(n)));const x=el('div');x.append(...L);d.append(x);return d};
  if(photo){b.append(el('p',null,'Цього разу картка їде разом із фото, тому її треба скопіювати й вставити. Наступні оновлення йтимуть одним дотиком.'));
    if(u)b.append(step(1,copy('big','Скопіювати картку',code)),step(2,link('big','Відкрити GitHub'),el('p','mu','Потрібен обліковий запис GitHub.')),step(3,el('p',null,'Встав картку в поле повідомлення й натисни «Create». Автор гляне на фото, і плакат з\'явиться на дошці.')));
    else b.append(copy('big','Скопіювати картку',code),el('p',null,'Надішли її авторові гри: він гляне на фото й повісить плакат на дошку.'));
    const m=el('details','more');m.append(el('summary',null,u?'Надіслати без GitHub':'Код завеликий для повідомлення?'),el('p',null,'Надішли авторові гри звичайним повідомленням дві речі: короткий код і саме фото.'),copy('mini','Скопіювати короткий код',cardCode(on)));b.append(m,t)}
  else{b.append(el('p',null,'Сторінка сама не пише в інтернет, тому картка їде коротким кодом.'));const r=el('div','row');if(u)r.append(link('big','Надіслати через GitHub',code));r.append(copy(u?'alt':'big','Скопіювати код',code));
    b.append(r,t,el('p','mu',u?'Через GitHub: відкриється готове повідомлення, натисни в ньому «Create». Потрібен обліковий запис GitHub. Без нього скопіюй код і надішли авторові гри.':'Надішли цей код авторові гри: він перевірить картку й повісить її на дошку.'))}
  b.scrollIntoView({block:'nearest'})}
/* ---- photos of the others: small files of the board, taken when a poster needs them and kept for the next visit ---- */
const photoC=new Map(),photoT=new Set(),photoQ=[];let photoN=0;
const PHB=/^(?:UklGR|\/9j\/)[A-Za-z0-9+/]{200,60000}={0,2}$/,isPhoto=(b,m)=>typeof b==='string'&&PHB.test(b)&&codeSum(b)===m.ph,photoSrc=b=>'data:image/'+(b[0]==='U'?'webp':'jpeg')+';base64,'+b;
function matePhoto(m){if(!m.ph)return'';const had=photoC.get(m.ph);if(had)return had;let b='';try{b=localStorage.getItem('mf2:'+m.ph)||''}catch(e){}if(isPhoto(b,m)){photoC.set(m.ph,photoSrc(b));return photoC.get(m.ph)}if(!photoT.has(m.id+m.ph)){photoT.add(m.id+m.ph);photoQ.push(m);photoTake()}return''}
async function photoTake(){if(photoN>3||!photoQ.length)return;photoN++;const m=photoQ.shift();try{await addFirst(GM.extra('faces/'+m.id+'.js'));const b=(window.FACES||{})[m.id];if(!isPhoto(b,m))throw new Error('another picture');photoC.set(m.ph,photoSrc(b));
    try{const o=Object.keys(localStorage).filter(q=>q.startsWith('mf2:'));if(o.length>70)for(const q of o.slice(0,20))localStorage.removeItem(q);localStorage.setItem('mf2:'+m.ph,b)}catch(e){}
    for(const d of document.querySelectorAll('.face[data-m="@'+m.id+'"]'))d.replaceWith(faceEl('@'+m.id,d.className.replace(/^face ?/,'')))}catch(e){console.warn('photo',m.id,e&&e.message)}photoN--;photoTake()}
/* ---- a fight is a drawn world: there the double has a face drawn from the words of the look ---- */
const drawnC=new Map(),lookKey=m=>m&&m.look?codeSum(JSON.stringify(sortK(m.look))):'',drawnFace=m=>drawnC.get(lookKey(m))||'';
async function drawFace(m){const k=lookKey(m);if(!k||drawnC.has(k))return;const b=(await START.booth(LOOK.clean(m.look),[['n',null]])).n;if(b)drawnC.set(k,URL.createObjectURL(b))}
/* ---- the page listens to the common board ---- */
function matesSet(){const me=shareD&&shareD.id,M=new Map();boardMe=me&&boardL.find(m=>m.id===me)||null;for(const m of boardL)if(m.id!==me)M.set(m.id,m);
  // the same captain in a message and on the common board: the newer card counts, a photo stays in any case
  const F=friendD&&friendD.m&&typeof friendD.m==='object'?friendD.m:{};for(const k of Object.keys(F).slice(0,80)){const f=cleanMate(F[k],k),b=f&&M.get(f.id);if(!f||f.id===me)continue;M.set(f.id,{...(b&&(b.updated>f.updated||b.updated===f.updated&&b.bounty>=f.bounty)?b:{...f,ph:b?b.ph:''}),own:1,pid:/^[\w-]{1,80}$/.test(F[k].pid||'')?F[k].pid:''})}
  mates=[...M.values()].sort((a,b)=>b.bounty-a.bounty);
  if(mates.some(m=>m.fruit&&m.fruit!=='mirage')&&typeof FRU==='undefined')addScript('fruits.js').then(()=>{renderWanted()}).catch(()=>{});renderWanted();if(world){renderWorld();renderTiles()}if(VOY&&VOY.refresh)VOY.refresh()}
async function boardOn(){if(!window.BOARD){await GM.ready;await addFirst(GM.extra('board.js'))}const B=window.BOARD,seen=new Set();boardL=(B&&Array.isArray(B.players)?B.players:[]).slice(0,400).map(d=>cleanMate(d,d&&d.id)).filter(m=>m&&!seen.has(m.id)&&seen.add(m.id));matesSet()}
function matesOn(){const st=(p,fn)=>{try{p.onSnapshot(fn,()=>{})}catch(e){console.warn(e)}};
  boardOn().catch(e=>console.warn('board',e&&e.message));
  st(db.doc('poster/share'),s=>{shareD=dataOf(s);shareIn=true;matesSet();mateCardLater()});
  st(db.doc('poster/friends'),s=>{friendD=dataOf(s);matesSet()});
  st(db.doc('poster/card'),s=>{cardD=dataOf(s);mateCardLater()})}
$('elX').addEventListener('click',closeWheel);addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('elmO').hidden){e.stopImmediatePropagation();closeWheel()}},true);$('mtX').addEventListener('click',closeMate);$('mcX').addEventListener('click',closeCard);
for(const[id,fn]of[['mateO',closeMate],['cardO',closeCard]])$(id).addEventListener('click',e=>{if(e.target.id===id)fn()});
addEventListener('keydown',e=>{if(e.key!=='Escape'||BT||!$('askO').hidden)return;if(!$('deskO').hidden)closeDesk();else if(!$('mateO').hidden)closeMate();else if(!$('cardO').hidden)closeCard()});
/* ================= the captain's own journal inside the game: desk.js =================
   The page opens the window and lends it what it needs; the window counts every sum itself and writes only deeds and progress. */
const npcKey=n=>String(n||'').split(/\s+/).find(x=>NM[x])||String(n||'');
const weekNo=()=>Math.floor((Date.now()-Date.UTC(2026,0,5))/6048e5);
let deskP=null;
function openDesk(a){if(!deskOn()||!db)return;const go=()=>DESK.open(DHANDS(),a||{});if(typeof DESK!=='undefined'){go();return}
  // the window is there at once, so that nothing else opens over it while its code is on the way
  $('deskO').hidden=false;$('dkB').textContent='';$('dkB').append(el('p','mu','Юнга Тимко розгортає журнал…'));
  deskP=deskP||addScript('desk.js');deskP.then(()=>{if(!$('deskO').hidden)go()}).catch(e=>{console.warn(e);deskP=null;$('deskO').hidden=true;note('Не вдалося відкрити журнал. Онови сторінку й спробуй ще раз.')})}
const closeDesk=()=>{if($('deskO').hidden)return;if(typeof DESK!=='undefined')DESK.close();else $('deskO').hidden=true};
// after the window: a treasure is shown first, then the sea talks about the deed
function deskAfter(loot){if(loot.length){showLoot({gold:0,pearls:loot.reduce((s,g)=>s+(g.pearls||0),0),items:loot.map(g=>g.art).filter(k=>ART[k])},'Схований скарб');const w=setInterval(()=>{if(!$('loot').hidden)return;clearInterval(w);maybeSea()},400);return}setTimeout(maybeSea,250)}
// what stands on the way, in words for the journal window
const wallOf=u=>{const k=walled(u);return k?opensAt(u):''};
const siegesNow=()=>Object.values(SIEGE).filter(q=>!siegeWon(q)&&(q.need?total>=q.u&&(q.id!=='well'||passed('g1'))&&(q.id!=='g2'||!!inv.deep):reach()>=q.u)).map(q=>({name:q.n,gives:q.sum,still_needs:siegeNeeds(q).filter(x=>!x[1]).map(x=>x[0])}));
// what every friend on board does in a fight, in words
const crewIn=()=>(world&&world.crew||[]).filter(c=>c.joined).map(c=>{const f=crewFruit(c),k=f&&MATES.has(f.name)?f.name:'@'+c.id,l=bondLv(c.id),m=mateM(null,c,f),n=k[0]==='@'?MATES.has(k)?1:0:5;return{name:c.name,role:c.role,friendship:BNAME[l],...(f?{fruit:f.name}:{}),in_a_fight:Array.from({length:n},(_,i)=>i).filter(i=>n<2||l>=CFNEED[i]).map(i=>{const q=MATES.power(k,i,m);return q.n+(q.ult?' (раз на бій)':'')+': '+MATES.rule(q.R,powM()).map(x=>x[0].replace(/\u2060/g,'')).join('. ')})}});
const DHANDS=()=>({crewIn,el,btn,icEl,fmt,kfmt,sign,days,ask,chime,faceEl,deedIc,streakInfo,idleDays,isToday,todayKey,dNum,todayTasks,rhythm,weekly,pos,reach,wallOf,siegesNow,own:()=>({special:'Омана: '+omSays,rule:(a,i)=>(omRule(a.id||ABIL[i],powM())||[]).map(q=>q[0].replace(/\u2060/g,'')).join('. ')}),treasureOf,lookId,npcLook,npcKey,saveInv,after:deskAfter,chapters:chapOpen,wars:WARS,places:PLACES,
  bossFace:b=>faceOf(lookOf({...b})),themeId:n=>Object.keys(THN).find(k=>THN[k]===n)||'',bondQuest:id=>{const S=CSTORY[id],k=bondOf(id).ch||0;return S&&k<3&&bondLv(id)>=BNEED[k]?S.ch[k][1]:''},
  get db(){return db},get world(){return world},get inv(){return inv},get poster(){return poster},get entries(){return entries},get total(){return total}});
/* ---- fair play: in the game of a new captain only lines written by the game itself raise the bounty, once each and never above what the rules allow ---- */
const winSum=(K,x)=>K==='forts'?x.sum:K==='islands'?+(x.boss||{}).reward||1000000:+x.reward||Math.round((+x.bounty||0)*.3);
const TOP={small:2e5,good:2e6,notable:2e7,big:1.5e8,legend:4e8},TOPC={npc:4e6,watch:6e5,raid:4e6,week:3e7,plan:5e6,flag:1e6,place:3e7};
function fairList(L){const seen={},once=(k,n=1)=>(seen[k]=(seen[k]||0)+1)<=n,day=e=>e.at?dKey(new Date(e.at)):'';
  return[...L].sort((a,b)=>String(a.at||'').localeCompare(String(b.at||''))).map(e=>{const v=+e.amount||0;if(v<=0)return e;let m=0;
    if(e.by==='desk'){const k=String(e.mk||'').split(':')[0],own=TOP[e.lv]?TOP[e.lv]*2.25:0,ok=e.npc?once('npc:'+e.npc+day(e)):!k||k==='place'?true:k==='watch'||k==='raid'?once(k+day(e)):once(e.mk,k==='bond'?3:1);m=Math.max(own,ok?e.npc?TOPC.npc:k?TOPC[k]||5e5:0:0)}
    else if(e.by==='duel'&&world){const[K,id]=String(e.foe||'').split(':'),x=K==='forts'?SIEGE[id]:(['rivals','crowns','islands'].includes(K)&&world[K]||[]).find(x=>x.id===id);if(x&&once(e.foe))m=winSum(K,x)}
    return v<=m?e:{...e,amount:m,off:v}})}
let rawE=[];const setEntries=()=>{entries=poster.look?fairList(rawE):rawE};
// small doors into the window: a whole row that can be touched, and a button on a card
function deskHit(id,label){const b=el('button','tkh');b.type='button';b.setAttribute('aria-label',label);b.addEventListener('click',()=>openDesk({card:id}));return b}
const deskBtn=(id,t,cls,before)=>deskOn()?btn(cls||'mini gold',t,()=>{if(before)before();openDesk(id?{card:id}:{})},id?'check':'quill'):'';
const marked=(mk,d)=>entries.some(e=>e.mk===mk&&(!d||isToday(e)));
$('dkX').addEventListener('click',closeDesk);$('btnDesk').addEventListener('click',()=>openDesk());
/* ---- the version of the game and what is new in it, the newest first: [version, news for everybody, news about the journal window] ---- */
const NEWS=[['2027.1.1.1','Нове «Коло стихій»: кожен плід, друг і ворог має свою стихію, і кожна сильніша за одну та слабша за іншу. Вода гасить Вогонь, Вогонь палить Ліс, і так по колу. На картці ворога видно, чого він боїться і хто тобі допоможе. Удар потрібної стихії гасить ворожу: два ходи він б\'є самими кулаками, а твої удари сильніші. Усе коло відкривається дотиком до рядка «Стихія».','Капітане, у кожного на морі своя стихія! Моя, мабуть, суп: сильніший за голод, слабший за мою ложку.','Нове «Коло стихій»! Твій Плід Міражу має стихію Туман: він ховає Воду, зате боїться Світла. На картці кожного ворога видно, чого боїться він і хто тобі допоможе. Удар потрібної стихії гасить ворожу: два ходи ворог б\'є самими кулаками, а твої удари сильніші. Усе коло відкривається у «Силі» дотиком до рядка «Стихія».'],
  ['2026.12.31.4','У «Бою із собою» лічильник повторів більше не затуляє капітана, а слова перемоги на телефоні стали великими. І ще: після перемоги в будь-якому бою напис «Бенкет!» на комп\'ютері вже не закриває обличчя команди.'],
  ['2026.12.31.3','Новий «Бій із собою»: у неділю на дзеркальному морі чекає двійник, тобто ти тиждень тому. Його сила дорівнює твоїм справжнім справам минулого тижня, твоя дорівнює справам цього, і кожен удар є однією з них. Кращий тиждень перемагає. Як іде змагання, видно у «Справах» під планом тижня. Вийти на бій можна там у неділю або біля недільного вогнища.','Капітане, у неділю на тебе чекає суперник, який знає всі твої звички. Бо це ти! Я поставив на тебе. Обидва рази.'],
  ['2026.12.31.2','Показ нової речі на кораблі більше не перебиває назва моря, а список речей на телефоні став просторішим.'],
  ['2026.12.31.1','Справжні справи тепер лишають слід на кораблі. Рекорд підтягувань ставить на палубі турнік, уроки й книжки заповнюють полицю, серія днів подовжує вимпел на щоглі, а дзвінки рідним запалюють ліхтарі на борту. Нову річ покажуть на початку плавання. Усі речі й наступна позначка кожної: «Море», далі «Подивитися корабель». Команда теж ними користується: хтось підтягується, хтось читає біля полиці.','Капітане, на палубі з\'явився справжній турнік! Я провисів на ньому цілих чотири секунди. П\'яту лишив тобі.'],
  ['2026.12.31','Команда на палубі ожила: у кожного друга своє місце й своя справа, друзі ходять кораблем, навідують одне одного й пригощають. А той, кого надихнула твоя справжня справа, підбігає до штурвала дати «п\'ять» і каже про неї кілька слів.','Капітане, на палубі тепер у кожного своє діло! Суп я вже скуштував. Двічі. Виключно заради безпеки команди.'],
  ['2026.12.30.2','На дошці розшуку з\'явилася група «Мої друзі»: люди, з якими ти граєш разом, висять окремо від інших капітанів. Щоб друг побачив твій плакат, натисни «Показатися другові» й надішли йому готове повідомлення: акаунт GitHub не потрібен. Код від друга встав у «Додати друга», і в тебе одразу з\'являться його плакат і корабель на карті, а за його згодою й дружній бій.','Капітане, друзі тепер мають власне місце на дошці розшуку! Цвяхи забивав я, тому висить криво, зате щиро.','На дошці розшуку тепер є група «Мої друзі»: люди, які прийшли за твоїм посиланням, висітимуть окремо від інших капітанів. Гра друга живе у власній копії й сама тобі не напише. Друг натискає в себе «Показатися другові» і надсилає тобі повідомлення з кодом, а ти вставляєш його в «Додати друга». Плакат і корабель на карті з\'являться одразу, а за згодою друга й дружній бій.'],
  ['2026.12.30.1','Із корабля тепер видно далі: щогла більше не стоїть перед очима, а наступний острів проступає на обрії навіть за сотні миль. Що ближча потрібна нагорода, то виразніші його обриси, а вночі за ним розгоряється світло. Підзорна труба сама наводиться на нього, якщо він попереду. А дощ знову схожий на дощ.','Капітане, я бачу землю! Ні, справді бачу: щогла більше не заважає.'],
  ['2026.12.30','У бою тепер одна кнопка «Команда»: видно, що зробить кожен друг, і ти сам обираєш, кого покликати. Справжня справа, яку друг любить, дає йому натхнення до кінця наступного дня: він на чверть сильніший і не втомлюється. Бої стали чеснішими: перші суперники прощають помилки, пізні вимагають уміння. На морі лишилося тільки потрібне, решта чекає під кнопкою ⋯, а зайві картки у «Справах» стали тонкими рядками.','Капітане, у бою ти тепер сам гукаєш, кого хочеш! А хто надихнувся твоєю справжньою справою, той б\'ється на чверть дужче. Я теж надихнувся, але мене в бій не беруть.','У бою тепер одна кнопка «Команда»: видно, що зробить кожен друг, і ти сам обираєш, кого покликати. Справжня справа надихає того, хто її любить: страва Марту, англійська Луку. До кінця наступного дня такий друг на чверть сильніший і не втомлюється. Бої стали чеснішими: перші суперники прощають помилки, пізні вимагають уміння. На морі лишилося тільки потрібне, решта чекає під кнопкою ⋯, а зайві картки у «Справах» стали тонкими рядками.'],
  ['2026.12.29','У «Справах» тепер три справи дня: для тіла, розуму й душі, а решта чекає під кнопкою. Друзі з команди заговорили кожен своїм голосом і відгукуються на твої справжні справи. Щонеділі ввечері команда підбиває підсумок тижня біля вогнища: рекорди, серія й новий план. А нагорода друзів тепер росте ще й від вашої дружби.','Капітане, щонеділі ввечері в нас тепер вогнище! Я рахую рекорди, а команда говорить. Уся. Одразу. Приходь слухати.','У «Справах» тепер три справи дня: для тіла, розуму й душі, а решта чекає під кнопкою. Друзі заговорили кожен своїм голосом і відгукуються на твої справжні справи. Недільне вогнище вже горить: там рекорди минулого тижня й план, який радить команда. А нагорода друзів тепер росте ще й від вашої дружби.'],
  ['2026.12.28','Художник Морського Патруля здав роботу: мальований портрет тепер є на всіх 132 плакатах дошки розшуку. Кого б ти не зустрів, його плакат уже чекає. А довгі імена й написи на вузьких плакатах стали охайнішими.','Капітане, художник домалював усі плакати до одного! Тепер він просить вихідний, а я прошу, щоб мою нагороду підняли бодай до ста беллі.','Усі 132 портрети готові! Кого б ти не зустрів далі, його плакат уже чекає: мальований, на старому пергаменті, як твій. У самій грі всі лишилися тривимірними.'],
  ['2026.12.27','Дошка розшуку ожила! У кожного, кого ти зустрінеш, тепер є власний плакат на старому пергаменті: портрет, прізвисько, нагорода, за що шукають і підпис Морського Патруля. Торкнися плаката, щоб роздивитися. Частину портретів ще домальовуємо.','Капітане, на дошці розшуку тепер висять усі! Навіть я. За мене дають п\'ятдесят беллі, і я трохи образився.','Дошка розшуку ожила! У всіх, кого ти зустрів, тепер такі самі плакати, як у тебе: мальований портрет, старий пергамент, нагорода, за що шукають і підпис Морського Патруля. Торкнися плаката, щоб роздивитися. У самій грі всі лишилися тривимірними. Портрети тих, кого ти ще не зустрів, домальовуються.'],
  ['2026.12.25.1','Сили плодів підрівняно за рангом: слабкі плоди дістали шанс у пізніх боях, легендарні й міфічні б\'ють дужче, а бої з надто живучими плодами стали коротшими. Нові числа твого плоду є в «Сила → Мій плід».','Капітане, я перерахував сили всіх плодів! Слабші стали дужчими, а надто живучі більше не розтягують бій. Нові числа твого плоду є в «Сила → Мій плід».','Сили плодів інших капітанів підрівняно за рангом, тож бої з ними стали чеснішими й коротшими. Твій Плід Міражу не змінився. А на сторінці друга в команді тепер правильне число: кожен рівень дружби додає його силам 8%.'],
  ['2026.12.25','Друзі тепер б\'ються по-своєму: у кожного плоду команди та зі скринь п\'ять власних сил зі своїми правилами й сценами, а в друзів без плоду власний прийом. У кожному бою вони приходять в іншому порядку. Подивитися на їхні сили можна в «Люди → Команда» та «Сила → Усі плоди», кнопка «Показати в бою».','Капітане, команда навчилася битися по-своєму! Кнопка друга в бою показує, що саме він зробить. А кожен прихід друга піднімає дух: твоя сила росте на 4% до кінця бою.','Друзі тепер б\'ються по-своєму: у кожного плоду команди та зі скринь п\'ять власних сил зі своїми правилами й сценами, а в друзів без плоду власний прийом. Три плоди з твоєї скрині (Смола, Справжня Ціна й Панцир) уже можна роздивитися у «Сила → Усі плоди», а кнопка «Показати в бою» покаже кожну їхню силу. Кожен прихід друга в бою піднімає дух: +4% до твоєї сили до кінця бою.'],
  ['2026.12.24.4','Написи й вигуки в бою більше не обрізаються на краю телефона.','','Плід Міражу навчився того, чого не вміє жоден інший плід. Щоразу, як ворог б\'є не тебе, а ілюзію, росте «Омана». На третій раз він повірить, і наступна здібність стане справжньою: двійник оживе, порожнеча дасть здачі, дзеркало поверне на удар більше. Правила всіх здібностей тепер написано в «Сила → Мій плід», а кнопка «Показати в бою» покаже обидва боки.'],
  ['2026.12.24.3','Суперники, вороги островів, форти, морські страхіття й Корони тепер б\'ються по-своєму: у кожного власні прийоми, сцени й правила. Прочитати їх можна в «Сила → Усі плоди» та «Люди → П\'ять Корон».','Капітане, я навчився читати ворогів! Над кнопками бою тепер є картка «Ворог готує»: торкнись її, і я підкажу, як відповісти. А побачиш «Замах!», бий щосили або оглуши: удар зірветься.'],
  ['2026.12.24.2','Кожен плід тепер б\'ється по-своєму: 25 плодів, у кожного своя особливість і 11 власних здібностей зі своїми правилами, значками й сценами. Гілки змінюють їх і в силі, і на вигляд. Відкриті плоди можна приміряти: «Сила → Усі плоди».','У кожного плоду тепер власна особливість (наприклад, запас, який росте в бою) та одинадцять здібностей зі своїми правилами. Що робить кожна здібність, написано в «Сила → Мій плід». Відкриті чужі плоди можна приміряти на опудалі: «Сила → Усі плоди», кнопка «Приміряти в тренуванні» або трикутник біля здібності. Гілка розвитку змінює правило кожної здібності й те, як вона виглядає в бою.'],
  ['2026.12.24.1','Туман на карті лишився тільки там, де твій корабель ще не був: усе море вздовж пройденого шляху тепер відкрите.'],
  ['2026.12.24','Збереження стало надійнішим. На повільному зв\'язку гра спершу чекає на твої дані й ніколи не записує старе поверх нового, а якщо щось не збереглося, каже про це внизу екрана.'],
  ['2026.12.23.8','Виправлено карту: у грі, що почалася ще до великого світу, острови й Корони стояли на старих місцях. Тепер вони розійшлися по всіх п\'яти морях.'],
  ['2026.12.23.7','Дика пошта: на кожному з 48 диких островів тепер хтось живе. Познайомся, збирай марки в «Альбом мандрівника», розвозь листи й склади з марок лист до себе. На телефоні людей на пристані видно краще.','Дика пошта: мешканці 48 диких островів, марки й листи'],
  ['2026.12.23.6','Кнопка «Весь світ» на карті тепер справді показує весь світ одразу, навіть на телефоні: дорогу крізь п\'ять морів, володіння Корон, форти, обидва проходи й твій корабель. Торкнися будь-якого моря чи острова, і карта наблизить це місце.','Капітане, я намалював огляд усього світу! На карті натисни «Весь світ»: видно всі п\'ять морів, і де чиє володіння. Торкаєшся моря, і воно наближається.'],
  ['2026.12.23.5','У Колодязь Світу тепер можна зазирнути ще до спуску: торкнися його на карті й натисни «Зазирнути вниз». Пів хвилини польоту над підводним містом, сплячим Сонцем і золотою брамою.','У Колодязь тепер можна зазирнути просто з карти! Я ледь не впав, тому тримайся за поручень. Там унизу світять медузи, а Сонце спить і смішно сопе.'],
  ['2026.12.23.4','Колодязь Світу відкрито до самого дна. Корабель спускається туди під парашутом із вітрил, а внизу чекають місто Підсоння, Затонуле Сонце й три ліхтарі, які горять лише від справжніх справ. На плакаті тепер видно, який форт уже можна штурмувати.','Під Колодязем Світу є ціле море! Кажуть, місто там збудоване з перевернутих кораблів, а Сонце висить на ланцюгах і спить. Розбудити його можна трьома справжніми справами: сміливою, терплячою й теплою.'],
  ['2026.12.23.3','Карта стала цілим світом: п\'ять морів, два гірські хребти й 48 диких островів. Форти Морського Патруля можна брати штурмом, Брама Течії пропустить лише переможця, а в морі трапляються кораблі суперників.','Тимко підкаже, як пройти крізь Хребет Світу і який форт уже до снаги.'],
  ['2026.12.23','Є дошка розшуку з плакатами інших капітанів, перегонами й дружніми боями, дев\'ять стилів бою і двадцять п\'ять нових плодів у книзі.','Судновий журнал: справи записуються прямо в грі, а юнга Тимко відповідає на запитання.']];
const VERSION=NEWS[0][0],vNum=v=>{const q=String(v).split('.').map(Number);return(q[0]||0)*1e8+(q[1]||0)*1e6+(q[2]||0)*1e4+(q[3]||0)},newsT=q=>q[3]&&poster.fruit&&!FRD()?q[3]:(deskOn()&&q[2]?q[2]+' ':'')+q[1];
const verSeen=()=>{try{localStorage.setItem('gameV',VERSION)}catch(e){}};
function renderVer(){$('verT').textContent='Версія '+VERSION;let was=VERSION;try{was=localStorage.getItem('gameV')}catch(e){}
  const n=$('verN'),L=was?NEWS.filter(q=>vNum(q[0])>vNum(was)):entries.length?NEWS.slice(0,1):[];n.hidden=!L.length;if(!L.length){if(!was)verSeen();return}
  n.textContent='';n.append(hd3('gift','Гру оновлено'));for(const q of L.slice(0,3))n.append(el('p',null,newsT(q)));n.append(btn('mini gold','Гаразд',()=>{verSeen();n.hidden=true},'check'))}
$('verB').addEventListener('click',()=>note(NEWS.slice(0,4).map(q=>'Версія '+q[0]+'\n'+newsT(q)).join('\n\n')));
/* ================= battle: the rules live here, the moving picture lives in fight.js ================= */
const ABIL=['clone','veil','swarm','step','fata','island'];
const hasWill=id=>{const wv=((world&&world.will)||[]).find(v=>v.id===id);return !!wv&&total>=(+wv.unlock||0)};
const CD={mirror:4,chains:5,glare:4,thousand:99,world:99,clone:3,veil:4,swarm:3,step:3,fata:5,island:99,steel:2,captain:99};
let BT=null;
const lg10=v=>Math.log10(Math.max(1,v));
const ek0=en=>en.kind||'person';
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const wait=ms=>new Promise(r=>setTimeout(r,reduce?Math.min(ms,80):ms));
const nm1=c=>{const w=c.name.split(' ');return w[0]==='Док'?w[0]+' '+w[1]:w[0]};
/* ---- who stands against you and where ---- */
const WAVELOOK=[[/Флот Ірми/,'pirat1','pirat2'],[/Ковадла/,'kovadlo1','kovadlo2'],[/Сірий Плащ/,'siryi'],[/Стіна Щитів/,'dozor','dozor'],[/Віце-адмірал/i,'viceadm','viceadm'],[/Корвін/,'korvin'],[/Сайлас/,'sailas'],[/Коралова Варта/,'koral1','koral1'],[/Наглядач/,'nahlyad','nahlyad'],[/Остеон/,'osteon'],[/Мурена/,'murena'],[/Авангард/,'koral1','koral1'],[/Відьмак/,'vidma','vidma'],[/Шторм-Рог/,'shtorm'],[/Флот Договору/,'dohovir','dohovir'],[/Ліра/,'lira'],[/Вален/,'valen'],[/Чорнильна Армада/,'chornyi','chornyi'],[/Варта Забутого/,'tron','tron'],[/Тінь Без Імені/,'tin']];
const ARENA={brovko:['port','day'],damir1:['beach','dusk'],irma:['deck','dusk'],gordiy:['port','storm'],damir2:['beach','day'],shkval:['deck','storm'],korvin:['fort','day'],brus:['fort','dusk'],lira:['deck','night'],mor:['mist','fog'],damir3:['beach','dusk'],valen:['fort','storm'],cat:['port','dusk'],jelly:['mist','fog'],b_son:['beach','night'],b_sumniv:['fort','night'],nihto:['deck','night'],vyr:['deck','storm'],kraken:['deck','storm'],serpent:['deck','rain'],dark:['mist','fog'],dummy:['deck','day'],tidvar:['hall','night',{k:'tidvar'}],selva:['hall','night',{k:'selva'}],kassian:['hall','dusk',{k:'kassian'}],grim:['hall','night',{k:'grim'}],nok:['hall','night',{k:'nok'}]};
const WARENA={fogwar:['mist','fog'],rescue:['fort','storm'],liberation:['beach','dusk'],crownwar:['deck','storm'],alliance:['fort','dusk'],lastwar:['hall','night',{k:'nok'}]};
const FEL={damir1:'light',damir2:'light',damir3:'light',shkval:'wind',lira:'echo',mor:'fog',valen:'light',tidvar:'coral',selva:'mercury',kassian:'echo',grim:'storm',nok:'ink',b_son:'fog',b_sumniv:'shade',tron:'shade',tin:'shade',dark:'shade',chornyi:'ink',shtorm:'storm',vidma:'mercury',murena:'coral',felitsia:'storm',oskar:'wind',yaryna:'light',avreliy:'light',melania:'shade',izolda:'mercury',severyn:'ink',prokhor:'light',nihto:'fog',jelly:'storm',vyr:'storm',kraken:'ink',serpent:'wind'};
const BMV={cat:['smash2','over'],jelly:['slash','castf'],vyr:['slash','castf'],kraken:['smash2','castf'],serpent:['thrust','roar'],dummy:['hit']};
function lookOf(en){const L=(id,mate,ar)=>({id,mate,ar:ar||ARENA[id]||['deck','day'],el:FEL[id]});
  if(en.dummy)return L('dummy');if(en.self)return SELF.look();if(en.mate)return mateLook(en);
  const k=ek0(en);
  if(k==='crown')return L(en.id);
  if(k==='jelly')return L(/Вир/.test(en.name)?'vyr':'jelly');
  if(k!=='person'&&BMV[k])return L(k);
  if(/Ніхто/.test(en.name))return L('nihto');if(/Двійник/.test(en.name))return L('dark');if(/Сон$/.test(en.name))return L('b_son');if(/Сумнів/.test(en.name))return L('b_sumniv');
  if(en.id){const id=lookId(en.id);return id==='shkval'?L('shkval1','shkval2',ARENA.shkval):L(id)}
  return L('pirat'+(1+hashS(en.name||'x')%2))}
function waveLook(en,i){if(en.siege){const w=en.waves[i];return{id:w[2],mate:w[3],ar:SIEGE[en.siege].ar,el:FEL[w[2]]}}const w=en.waves[i],ar=WARENA[en.war],lk=w[2]||'';if(lk.startsWith('crown:')){const id=lk.slice(6);return{id,ar:ARENA[id]||ar,el:FEL[id]}}const q=WAVELOOK.find(x=>x[0].test(w[0]));return{id:q?q[1]:'pirat1',mate:q&&q[2],ar,el:q&&FEL[q[1]]}}
const faceOf=lk=>lk.id==='shkval1'?'shkval':lk.id;
/* ---- loading ---- */
let fightP=null;
const addOne=s=>new Promise((r,j)=>{const e=document.createElement('script');e.src=s;e.onload=()=>r();e.onerror=()=>{e.remove();j(new Error(s))};document.head.append(e)});
const addFirst=async L=>{let er=new Error('no address');for(const u of L)try{return await addOne(u)}catch(e){er=e}throw er};
// each part is taken once, even when two places ask for it at the same moment
const partP=new Map(),addScript=s=>{let p=partP.get(s);if(!p){p=addFirst(GM.from(s));partP.set(s,p);p.catch(()=>partP.delete(s))}return p};
function loadPeople(){return loadPeople.p||(loadPeople.p=(async()=>{await loadThree();if(typeof HU==='undefined')await addScript('hu.js');if(typeof CAST==='undefined')await addScript('cast.js');if(typeof FOLK==='undefined')await addScript('folk.js');if(typeof LOOK==='undefined')await addScript('looks.js');HU.init(THREE);return THREE})().catch(e=>{loadPeople.p=null;throw e}))}
function loadFight(){return fightP||(fightP=(async()=>{await loadPeople();if(typeof KIT==='undefined')await addScript('kit.js');if(typeof FIGHT==='undefined')await addScript('fight.js');try{await Promise.race([Promise.all([document.fonts.load('40px "Dela Gothic One"','УДАР 123 ії'),document.fonts.load('40px "Dela Gothic One"','KO 0123')]),new Promise(r=>setTimeout(r,2500))])}catch(e){}return THREE})().catch(e=>{fightP=null;throw e}))}
// the powers of the fruits: their rules and their scenes. without them the captain fights with the weapon alone
const PHANDS={now:()=>BT,R,plz:(n,...f)=>plz(n,...f),say:t=>say(t),hud:()=>hud(),rank:(st,id)=>frk(st,id),alive:st=>alive(st),cutCd:(st,n)=>cutCd(st,n),heal:(st,p)=>fbHeal(st,p),takeE:v=>takeE(v),dmgE:(v,w,q)=>dmgE(v,w,q),soft:st=>fbSoft(st)*(st.open||1)*POW.soft(st)*MATES.soft(st),play:(st,n,L,o)=>play(st,n,L,o)};
// what the foes may know of the captain and do to him (their rules are FOES in fruits.js)
const openIds=st=>{const kt=st.fr&&st.fr.kit,ab=kt?FRU.powers(kt.id,st.pow):(poster.fruit&&poster.fruit.abilities)||[];return ab.map((a,i)=>[a.id||ABIL[i],+a.unlock||0]).filter(q=>q[0]&&(st.trial||total>=q[1])).map(q=>q[0])};
const FHANDS={now:()=>BT,cap:st=>capOf(st),powers:st=>st.ids||(st.ids=openIds(st)),name:(st,id)=>abName(id,'Здібність').replace(/^(Ультимативна|Пробудження): /,''),sense:()=>hasWill('sense'),soft:st=>fbSoft(st)*(st.open||1)*(st.k?POW.soft(st):1)*MATES.soft(st),wipe:st=>{if(st.k)POW.wipe(st);MATES.wipe(st)}};
const MHANDS={now:()=>BT,R,say:t=>say(t),hud:()=>hud(),alive:st=>alive(st),cutCd:(st,n)=>cutCd(st,n),heal:(st,p)=>fbHeal(st,p),takeE:v=>takeE(v),dmgE:(v,w,q)=>dmgE(v,w,q),soft:st=>FHANDS.soft(st),play:(st,n,L,o)=>play(st,n,L,o)};
const foesUp=st=>{if(typeof FOES==='undefined'||st.dummy||st.self)return;FOES.init(FHANDS);FOES.start(st)};
// the circle of elements (ELM in fruits.js): whose element meets whose in this fight
// the captain's own element: of the fruit he fights with, and on the pages of the fruit he has
const elmMine=st=>{if(!elmOn()||!poster.fruit)return null;const f=st?st.fr:FRD();return ELM.FRUIT[f?f.id:'mirage']||null};
const elmUp=st=>{st.el=!elmOn()||st.dummy||st.self?null:ELM.start(ELM.foe(st.en,st.lk),elmMine(st))},elmSrc=(st,e)=>{if(st.el)st.el.src=e||null};
// the element of the one who has just acted may put out the element of the foe
async function elmOut(st){const q=st.el;if(!q||BT!==st)return;const a=q.src;if(a&&alive(st)&&ELM.quench(st)){say(ELM.word(a)+'! Ворог забуває, що задумав, і два ходи б\'є без своїх сил.');hud();await show(st,'quench',{a,b:q.f,quick:!!(st.fo&&st.fo.big)})}q.src=null}
// the ring of his element around his feet: only in the fight itself and while the element is lit
const elmSync=st=>{if(BT===st&&st.v&&st.v.elem)st.v.elem(st.el?st.el.f:null,!!st.el&&!st.el.out&&!st.over&&st.ehp>0&&$('battle').classList.contains('live'))};
let powP=null;function loadPow(){return powP||(powP=(async()=>{if(typeof POW==='undefined')await addScript('powers.js');POW.init(PHANDS);return 1})().catch(e=>{powP=null;console.warn('powers',e&&e.message);return 0}))}
const LOWFX=(navigator.deviceMemory||8)<=3||(navigator.hardwareConcurrency||8)<=2;
const BSPD=[1,1.6,2.4];let bspd=(()=>{try{return Math.max(0,Math.min(2,+localStorage.getItem('bspd')||0))}catch(e){return 0}})();
/* ---- the picture in three dimensions ---- */
async function view3D(st){const T=await loadFight();if(BT!==st)return null;if(st.self)await loadPow();if(BT!==st)return null;
  for(const id of['bcv','bfx']){const o=$(id),n=document.createElement('canvas');n.id=id;o.replaceWith(n)}
  const mob=innerWidth/innerHeight<.9,S=FIGHT.stage({T,canvas:$('bcv'),fx:$('bfx'),sky:{PAL:SKYPAL,V:SKYV,F:SKYF,SV:SEAV,SF:SEAF},dpr:Math.min(devicePixelRatio||1,mob?1.75:2),low:LOWFX,reduce}),F=FIGHT,D=mob?1.32:1.7;
  S.snd=n=>SND.fx(n);S.speed=BSPD[bspd];S.size();
  const isB=id=>!!BMV[id]&&id!=='dummy'||id==='dummy',beastOf=lk=>S2=>F.BEAST[lk.id==='vyr'?'jelly':lk.id](S2,lk.id==='vyr'?{kind:'vir'}:undefined);
  const put=lk=>isB(lk.id)?S.beast(beastOf(lk)(S),{side:1,x:D,k:1}):S.person(lk.spec||CAST[lk.id]||CAST.pirat1,{side:1,x:D,mir:(lk.spec||CAST[lk.id]||{}).st!=='gun'});
  F.theme(st.th||null,st.fb.s);await S.place(...st.self?SELFV.place(S):st.lk.ar);S.hero=S.person(capSpec(st.ws),{side:-1,x:-D});S.she=!!poster.she;S.style(st.fb.s);S.foe=put(st.lk);if(st.lk.mate)F.SHOW.mateOn(S,CAST[st.lk.mate]);
  S.pad={t:60,b:120,l:0,r:0};S.to('duel',{cut:1});if(st.self)SELFV.begin(S,st);S.run();
  const A=()=>S.hero,B=()=>S.foe,who=w=>w==='hero'?A():B(),spec=id=>CAST[lookId(id)]||CAST.pirat1;let last='';
  return{S,three:1,own:(n,o)=>SELFV[n](S,A(),B(),o),
    async enter(o){await(st.self?SELFV:F.SHOW).enter(S,A(),B(),o)},
    // a move of another branch is shown in the colours of its own branch
    async move(n,o){const was=S.sty,other=o.br&&o.br!==was;if(other){F.theme(st.th||null,o.br);S.style(o.br)}try{if(n==='dbl')return S.dbl&&await F.MV.dblStrike(S,S.dbl,B(),o);if(n==='clone'&&S.dbl)await F.MV.dblGone(S,S.dbl);return await F.MV[n](S,A(),B(),o)}finally{if(other&&S.sty===o.br){F.theme(st.th||null,was);S.style(was)}}},
    kit:(n,o)=>POWV.kit(S,n,o),sync:l=>POWV.sync(S,l),
    // a friend does his deed; what he has left behind answers, burns or helps
    async deed(id,o){if(typeof POWV!=='undefined')return POWV.friend(S,{...o,spec:spec(id)});let i=0;await F.SHOW.friend(S,A(),B(),spec(id),{kind:o.n?'dmg':'pow',cut:o.cut,t:o.P.n,sub:o.sub,u:o.u,c:o.c,hit:()=>i++?null:o.hit()});for(let j=1;j<o.n;j++){this.flat(o.hit());await S.wait(110)}o.fx()},
    async mate(n,o){if(typeof POWV!=='undefined')return POWV.mate(S,n,o);for(let j=0;j<o.n;j++){this.flat(o.hit());await S.wait(200)}},mates(M){if(typeof POWV!=='undefined')POWV.mates(S,M)},
    // the captain's own fruit: the foe believes; what has come true shows itself
    async believe(o){if(typeof POWV!=='undefined')return POWV.believe(S,o);S.title('ПОВІРИВ!',{y:.2,c2:'#d9c4ff'});await S.wait(500)},
    async truth(n,o){if(typeof POWV!=='undefined')return POWV.truth(S,n,o)},
    style(id){if(S.things)POWV.clean(S);if(S.mir&&S.mir.who)S.mir.shatter();S.world=S.worlds=S.mir=S.blm=S.anch=S.bigF=S.chn=null;F.theme(st.th||null,id);S.style(id)},
    dblGone:()=>S.dbl&&F.MV.dblGone(S,S.dbl),
    unveil:()=>F.MV.unveil(S,A()),
    // a power of the foe has a scene of its own; without it he strikes with what he has in his hands
    async foe(o){const tg0=o.t==='clone'?S.decoy:o.t==='dbl'?S.dbl:A();if(o.sc&&o.t!=='own'&&typeof POWV!=='undefined')return POWV.foe(S,{...o,target:tg0||A()});
      if(o.sc&&!o.n){S.title(o.name,{x:S.w<560?.5:.66,y:.2,s:S.w<560?26:36,life:1.35,c2:o.c,big:1});await B().play(B().beast?'roar':'castu',{sp:1.2});if(o.fx)o.fx();return}
      await this.blow(o);if(o.fx)o.fx()},
    blow(o){const by=S.mate&&o.t!=='own'&&(o.turn%2===0||!o.sc&&Math.random()<.5)?S.mate:B(),L=by.beast?BMV[st.lk.id]||['slash']:by.per.spec.at||['slash'];const q=L.filter(m=>m!==last),mv=(q.length?q:L)[Math.random()*(q.length||L.length)|0];last=mv;
      const tg=o.t==='clone'?S.decoy:o.t==='dbl'?S.dbl:A();return F.FOE.attack(S,by,A(),{mv,target:tg||A(),...o,cut:o.cut&&!by.beast})},
    async wind(o){if(typeof POWV!=='undefined')return POWV.wind(S,o);S.title(o.name,{y:.2,c2:o.c});await B().play('taunt',{sp:1.1})},
    // one element overcomes another, the foe's own is lit again, and the ring of it around his feet
    async quench(o){if(typeof ELMV!=='undefined'&&typeof POWV!=='undefined')return ELMV.quench(S,o);S.title(ELM.word(o.a)+'!',{y:.2});await S.wait(620)},
    async flare(o){if(typeof ELMV!=='undefined'&&typeof POWV!=='undefined')return ELMV.flare(S,o);S.say(B(),ELM.E[o.e].n+' повертається');await S.wait(420)},
    elem(e,on){if(typeof ELMV!=='undefined'&&typeof POWV!=='undefined')ELMV.ring(S,e,on)},
    async broke(o){if(typeof POWV!=='undefined')return POWV.broke(S,o);S.say(B(),'Зірвано!',{c2:'#9be3a4'});await B().play('shrug')},
    omen(F){if(typeof POWV!=='undefined')POWV.omen(S,F)},heal2(v){S.spells.heal(B());S.dmg(B(),v,{pre:'+',c:'#d8ffe0',c2:'#4fd07a'})},
    grudge:(id,o)=>F.SHOW.grudge(S,A(),B(),spec(id),o),
    friend:(id,o)=>F.SHOW.friend(S,A(),B(),spec(id),o),
    combo:(id,o)=>F.SHOW.combo(S,A(),B(),spec(id),o),
    guard:(id,o)=>F.SHOW.guard(S,A(),B(),spec(id),o),
    allies:(ids,o)=>F.SHOW.allies(S,A(),B(),ids.map(spec),o),
    async swap(lk,o){if(S.things)POWV.clean(S,1);await F.SHOW.swap(S,A(),B(),CAST[lk.id],{...o,beast:isB(lk.id)?beastOf(lk):null,mate:lk.mate&&CAST[lk.mate]})},
    undying:o=>F.SHOW.undying(S,A(),B(),o),
    art:o=>F.SHOW.art(S,A(),B(),o),
    revive:o=>F.SHOW.revive(S,A(),o),
    async stunned(k){if(k==='nap')return S.wait(900);B().play('shrug',{sp:k==='slo'?.45:1.1});if(k!=='slo')S.say(B(),'…',{s:44,c2:'#ffe27a'});await S.wait(k==='slo'?1000:820)},
    unstun(){B().stun=0},stun(){B().stun=1},
    // another weapon in training
    arm(ws){if(S.things)POWV.clean(S,1);const o=A(),h=S.person(capSpec(ws),{side:-1,x:-D});S.hero=h;S.drop(o);S.style(S.sty);S.mist(h.at('chest'),7,.4);h.play('taunt',{sp:1.4})},
    note(w,t,c){S.say(who(w),t,{c2:c||'#ffe9a8'})},
    title(t,c){S.title(t,{y:.22,c2:c||'#ffd23f'})},
    heal(v){S.spells.heal(A());S.dmg(A(),v,{pre:'+',c:'#d8ffe0',c2:'#4fd07a'})},
    drip(v,t,c){S.dmg(A(),v,{pre:t+' −',c2:c});A().flash(c,.6)},
    flat(r,w){if(!r)return;if(r.through)S.say(B(),r.say||'Наскрізь',{c2:'#bfe9ff'});else if(r.v)S.dmg(who(w||'foe'),r.v,{big:r.big})},
    dead(b){B().dead=b?1:0},
    win:o=>F.SHOW.win(S,A(),B(),o),lose:()=>F.SHOW.lose(S,A(),B()),feast:(ids,o)=>F.SHOW.feast(S,A(),ids.map(spec),o),
    press:()=>S.press(),reset(){if(S.things)POWV.clean(S,1);S.reset()},speed(v){S.speed=v},pad(p,cut){S.padT=p;if(cut)S.pad={...p}},top(v,m){S.L.top=v;S.L.mid=m},
    dispose(){S.dispose();try{S.R.forceContextLoss()}catch(e){}}}}
/* ---- the same fight with still pictures, when the browser has no 3D ---- */
function viewLite(st){const box=$('blite');box.hidden=false;box.textContent='';$('battle').classList.add('lite');
  const mk=(id,c)=>{const d=el('div','lf '+c),i=document.createElement('img'),u=faceSrc(id);if(u){i.src=u;i.alt='';d.append(i)}else d.append(faceEl(id,'full'));box.append(d);return d};let H=mk('cap','me'),E=mk(faceOf(st.lk),'foe');
  const num=(w,t,c)=>{const b=el('b','lnum',t);b.style.color=c||'#fff';(w==='hero'?H:E).append(b);setTimeout(()=>b.remove(),1100)},cls=(d,c,ms)=>{d.classList.remove(c);void d.offsetWidth;d.classList.add(c);setTimeout(()=>d.classList.remove(c),ms)};
  const hitE=r=>{if(!r)return;if(r.through)num('foe',r.say||'Наскрізь','#bfe9ff');else{num('foe','−'+r.v,r.crit?'#ffd23f':'#fff');cls(E,'hurt',320);SND.fx(r.big?'big':'hit')}};
  const quiet=async()=>{await wait(260)};
  return{async enter(){await wait(500)},
    async move(n,o){const k=o.n||0;if(!k){cls(H,'cast',600);SND.fx('mist');await wait(560);return}for(let i=0;i<k;i++){cls(H,'lunge',380);SND.fx('swing');await wait(190);hitE(o.hit(i,0));await wait(k>3?120:300)}if(o.v)num('hero','+'+o.v,'#9be3a4')},
    async foe(o){if(o.name)num('foe',o.name,'#ffd23f');if(o.sc&&!o.n){cls(E,'cast',600);SND.fx('power');await wait(420);if(o.fx)o.fx();await wait(300);return}cls(E,'lunge',420);await wait(230);const r=o.hit(0),me=r.t==='mirror'||r.t==='own';if(r.t==='hit'||r.t==='trap'&&r.v){num('hero','−'+r.v,'#ff8a7a');cls(H,'hurt',320);SND.fx('hit')}else num(me?'foe':'hero',me?'−'+r.v:r.say||'Промах','#bfe9ff');await wait(420);if(o.fx)o.fx()},
    async wind(o){num('foe','ЗАМАХ!','#ff8a6a');cls(E,'cast',600);SND.fx('title');await wait(800)},async quench(o){num('foe','ЗГАСЛО!','#ffe9a8');cls(E,'hurt',320);SND.fx('perfect');await wait(620)},async flare(o){num('foe',ELM.E[o.e].n+'!','#ffe9a8');await wait(480)},async broke(){num('foe','ЗІРВАНО!','#9be3a4');cls(E,'hurt',320);SND.fx('boom');await wait(620)},omen(F){E.classList.toggle('big',!!(F&&F.big))},heal2(v){num('foe','+'+v,'#9be3a4')},
    async kit(n,o){const k=o.n||0;if(o.name)num('hero',o.name,'#ffd23f');cls(H,'cast',600);SND.fx('mist');await wait(k?260:560);for(let i=0;i<k;i++){if(n!=='round')cls(H,'lunge',380);SND.fx('swing');await wait(190);hitE(o.hit(i,0));await wait(k>3?120:300)}if(o.fx)o.fx();await wait(160)},sync(){},
    dblGone:quiet,unveil:quiet,style(){},arm(){},stun(){},unstun(){},async stunned(){num('foe','…','#ffe27a');await wait(500)},async believe(){num('foe','ПОВІРИВ!','#d0b0ff');cls(E,'hurt',320);SND.fx('perfect');await wait(560)},async truth(n,o){for(let i=0;i<(o.n||0);i++){cls(H,'lunge',380);SND.fx('swing');await wait(190);hitE(o.hit(i,0));await wait(260)}},
    async grudge(id,o){num('hero',o.v?'−'+o.v:'Блок','#ff9f6b');await wait(400)},
    async deed(id,o){const u=faceSrc(id),d=el('div','lf me pal');if(u){const i=document.createElement('img');i.src=u;i.alt='';d.append(i)}else d.append(faceEl(id,'full'));box.append(d);num('hero',o.P.n,'#ffd23f');SND.fx(o.u?'title':'power');await wait(420);for(let i=0;i<o.n;i++){cls(d,'lunge',380);SND.fx('swing');await wait(190);hitE(o.hit());await wait(o.n>3?110:280)}o.fx();await wait(o.n?200:520);d.classList.add('gone');setTimeout(()=>d.remove(),500)},
    async mate(n,o){for(let i=0;i<(o.n||0);i++){SND.fx('swing');await wait(150);hitE(o.hit(i,0));await wait(200)}},mates(){},
    async friend(id,o){num('hero',o.t||'','#ffd23f');if(o.hit)hitE(o.hit(0));if(o.v)num('hero','+'+o.v,'#9be3a4');await wait(500)},
    async combo(id,o){for(let i=0;i<o.n;i++){cls(H,'lunge',380);await wait(200);hitE(o.hit(i));await wait(260)}},
    async guard(id,o){num('hero','+'+o.v,'#ff9fb0');await wait(400)},async allies(ids,o){cls(E,'hurt',320);num('foe','−'+o.hit().v,'#9be3a4');await wait(500)},
    async swap(lk){E.classList.add('gone');await wait(400);E.remove();E=mk(faceOf(lk),'foe')},async undying(){num('foe','БЕЗСМЕРТЯ','#8fa8ff');await wait(700)},
    async art(o){num('hero',o.n,o.c);cls(H,'cast',600);if(o.hit)hitE(o.hit(0));if(o.v)num('hero','+'+o.v,'#9be3a4');await wait(520)},async revive(o){num('hero','+'+o.v,'#9be3a4');await wait(600)},
    note:num,title(t,c){num('hero',t,c)},heal(v){num('hero','+'+v,'#9be3a4')},drip(v,t,c){num('hero',t+' −'+v,c)},flat(r,w){if(w==='hero'){if(r&&r.v)num('hero','−'+r.v,'#ff8a7a')}else hitE(r)},dead(){},
    async win(){E.classList.add('gone');SND.fx('win');await wait(700)},async lose(){H.classList.add('gone');SND.fx('lose');await wait(700)},async feast(){},
    press(){return false},speed(){},pad(){},top(){},dispose(){box.hidden=true;box.textContent='';$('battle').classList.remove('lite')}}}
/* every scene is guarded: whatever happens to the picture, the fight goes on */
async function show(st,name,...a){if(BT!==st||!st.v||!st.v[name])return;let t=0,iv;const dog=new Promise(r=>{iv=setInterval(()=>{if(!document.hidden&&(t+=400)>26000)r('late')},400)});
  const res=await Promise.race([Promise.resolve().then(()=>st.v[name](...a)).then(()=>'ok').catch(e=>{console.warn('fight '+name,e&&e.message);return'err'}),dog]);clearInterval(iv);if(res!=='ok'&&BT===st&&st.v.reset)try{st.v.reset()}catch(e){}}
/* ---- start ---- */
/* how strong the foes are. k: how far in the world he is met, 0 at a million, 3 at a billion. hp, hit: [how much, how much more with every k];
   keen: how much better he sees through a trick after every blow that failed [usual, with Will]; will: how many such steps a foe with Will has from the start; firm: how many turns he cannot be stunned after a lost one;
   cap: the greatest part of the health that one blow may take; long: after how many turns he loses patience [usual, Crown] and with every turn after that: how much angrier he grows, how much more one blow may take; crown: [health, blows] when the bounty is reached and before that */
const FOEQ={hp:[1.65,.2],hit:[2.2,.35],keen:[.2,.3],will:1,firm:[2,3],cap:.5,long:[7,11,.12,.04],crown:[[1.35,1],[1.8,1.2]]};
// a correction for each of them: [health, blows, how much keener he is from the start, how much more one blow of his may take]
const FOEB={brovko:[.85,1.15],vyr:[.78,1.05],damir1:[.7,1.15],cat:[.72,1],nihto:[.77,1],irma:[.72,1.5],dark:[.75,1.4],kraken:[.92,1.75,.7],jelly:[.75,1.1],gordiy:[.85,1.1],b_son:[.77,1.7],serpent:[.8,.85],damir2:[.92,1.7,1.5,.03],shkval1:[.95,1.7,1.2],korvin:[.97,1.7,1.3],brus:[.97,1.75,1.5,.1],lira:[.95,1.75],b_sumniv:[.87,1.7,1.4],mor:[1.07,1.75,.75],damir3:[.97,1.8,1.5,.13],valen:[1.13,1.35],tidvar:[.82,1.75,.5],selva:[.92,.72],kassian:[.9,1],grim:[.68,.75],nok:[.8,.6]};
const foeUp=(q,k)=>q[0]*(1+q[1]*k),capOf=st=>FOEQ.cap+(st.cap0||0)+(st.cap||0);
async function openBattle(en,opt={}){
  if(BT)return;SND.battle(en);
  const en0={...en};
  // what comes to the captain by itself, an event of the day or revenge, grows together with him
  const k=lg10(Math.max(+en.unlock||0,en.evt?total*.4:0)/1e6),dummy=!!en.dummy,fb=!en.war&&!en.siege&&FOEB[lookOf(en).id]||[1,1],fh=foeUp(FOEQ.hit,k)*fb[1];
  const pk=lg10(Math.max(0,total)/1e6);
  const st={en,dummy,final:(!!en.challengeDone||!!en.war||!!en.evt||!!en.siege&&!siegeWon(SIEGE[en.siege]))&&!dummy,php:Math.round(100+12*pk),pmax:0,ehp:dummy?999:Math.round((80+70*k)*foeUp(FOEQ.hp,k)*fb[0]),emax:0,
    dmin:Math.round((6+4*k)*fh),dmax:Math.round((10+5*k)*fh),keen0:fb[2]||0,cap0:fb[3]||0,pow:1+.15*pk,clone:0,veil:0,stun:0,crit:false,cd:{},busy:true,over:false};
  Object.assign(st,{shield:0,dodge:0,regen:0,regenN:0,artUsed:false,showArt:false,crewI:0,armor:0,turnN:0,rage:0});
  if(en.mech){const ready=total>=(+en.bounty||Infinity),[hm,dm]=FOEQ.crown[ready?0:1];st.ehp=Math.round(st.ehp*hm);st.dmin=Math.round(st.dmin*dm);st.dmax=Math.round(st.dmax*dm);en.will=true;if(en.mech==='armor')st.armor=3;if(en.mech==='poison')en.elemental=true}
  if(!dummy){const ev=seaEvent();if(ev.enemy){st.ehp=Math.round(st.ehp*ev.enemy);st.dmin=Math.round(st.dmin*ev.enemy);st.dmax=Math.round(st.dmax*ev.enemy)}if(ev.mist)st.dodge=2;if(ev.hp)st.php=Math.round(st.php*ev.hp);st.php=Math.round(st.php*(1+.08*homeLv('tavern')));st.pow*=1+.05*homeLv('smithy');st.pow*=1+.02*fmLv()}
  if(en.id==='damir3'&&inv.choices&&inv.choices.damir==='rival'){st.ehp=Math.round(st.ehp*1.2);st.dmax=Math.round(st.dmax*1.1)}
  if(en.rank==='admiral')en.will=true;
  if(en.war&&!dummy)warSetup(st,en);if(en.siege&&!dummy)siegeSetup(st,SIEGE[en.siege]);
  if(!dummy&&!en.mate)st.pow*=1+.02*fortN();
  st.helpers=[];st.foe=null;
  if(!dummy&&(st.final||en.war||en.rank==='admiral'||ek0(en)==='crown')){st.helpers=friendsFor(en);const fs=foesFor(en);if(fs.length){st.foe=fs[hashS(todayKey()+en.name)%fs.length];st.ehp=Math.round(st.ehp*1.1);st.dmin=Math.round(st.dmin*1.06);st.dmax=Math.round(st.dmax*1.06)}}
  // foes grow together with the fruit: with every seed that was planted
  if(!dummy){const g=(1-Math.exp(-fbUsed()/18))*(en.mech?.4:1);st.ehp=Math.round(st.ehp*(1+.5*g));if(st.sw)st.warBase*=1+.5*g;st.dmin=Math.round(st.dmin*(1+.35*g));st.dmax=Math.round(st.dmax*(1+.35*g))}
  const tf=opt.fruit&&typeof FRU!=='undefined'&&FRU.F[opt.fruit]||null;st.trial=tf?opt.fruit:null;st.fr=tf||FRD();st.tr=st.fr?st.fr.tr:{};st.th=st.fr?st.fr.th:null;st.fb=fbSnap(opt);st.ws=WSD[opt.ws]?opt.ws:wsNow();st.tryId=opt.act||null;st.om=!st.fr&&poster.fruit?+(fmLv()>=OMR):null;st.php=Math.round(st.php*(1+.05*frk(st,'g1'))*(st.tr.hp||1));st.pmax=st.php;if(st.tr.sh)st.shield+=st.tr.sh;st.emax=st.ehp;
  if(+en.unlock>=5e8&&!en.mate)en.will=true;if(en.mate)mateSetup(st,en);if(en.self)SELF.setup(st);
  st.lk=en.war||en.siege?waveLook(en,0):lookOf(en);elmUp(st);st.again=()=>openBattle({...en0},{demo:opt.demo,ws:opt.ws,fruit:opt.fruit,mate:opt.mate});
  MATES.init(MHANDS);MATES.start(st);st.mtry=opt.mate||null;
  BT=st;if(!dummy&&(world&&world.crew||[]).some(c=>c.joined))loadTalk().then(T=>{if(BT!==st)return;st.zl=T.zeal();if(!st.busy)buttons()}).catch(()=>{});const O=$('battle');O.className=en.self?'slf':'';O.hidden=false;document.body.style.overflow='hidden';$('blite').hidden=true;
  plates(st);
  $('bmode').textContent=en.self?'БІЙ ІЗ СОБОЮ':en.war||en.siege?(en.war?'ВЕЛИКА ВІЙНА':'ШТУРМ')+' · ХВИЛЯ 1/'+en.waves.length:en.evt?'МОРСЬКА ПОДІЯ':tf||st.mtry&&st.mtry.k[0]!=='@'?'ПРОБА ПЛОДУ':st.mtry?'ДРУГ ПОКАЗУЄ':dummy?'ТРЕНУВАННЯ':en.mate?'ДРУЖНІЙ БІЙ':st.final?'ФІНАЛЬНИЙ БІЙ':'ТРЕНУВАЛЬНИЙ БІЙ';
  $('bmode').className=st.final?'fin':'';
  const intro=en.self?SELF.intro(st):en.war?'Велика війна: '+en.waves.length+' хвилі поспіль, одне друге життя. '+(st.warNote||''):en.siege?(st.final?'Штурм: ':'Навчальний штурм: ')+(en.waves.length>2?'три хвилі':'дві хвилі')+' поспіль. Між ними команда встигне тебе підлатати.':en.evt?'Морська подія дня. Перемога приносить трофеї.':tf?'Приміряєш «'+tf.name+'». Усі одинадцять здібностей відкрито, пробуй будь-яку.':st.mtry?mateIntro(st.mtry):dummy?'Опудало чекає. Приміряй будь-яку гілку: здібності діятимуть і виглядатимуть по-різному.':en.mate?'Нагорода не змінюється ні в кого. Двійник вчиться: після твоєї перемоги він стане спритнішим. '+(MTRAIT[en.mate.branch]||''):st.final?'Випробування пройдено: ця перемога буде зарахована.':'Тренувальний бій. Щоб перемога зарахувалася, спершу пройди випробування: '+(en.how||'');
  say(intro);hud();buttons();
  curtain(st);const t0=Date.now(),kt=st.fr&&st.fr.kit,pw=kt||!dummy||st.om!=null||st.mtry?loadPow():null;if(st.el)loadElm().then(()=>elmSync(st)).catch(()=>0);
  try{const no3d=opt.lite||window.__LITE;if(no3d)throw new Error('lite');st.v=await view3D(st);if(BT!==st){st.v&&st.v.dispose();return}}catch(e){if(BT!==st)return;if(!/lite/.test(e&&e.message))console.warn('fight 3d',e&&e.message);st.v=viewLite(st)}
  if(pw){const ok=await pw;if(BT!==st)return;if(kt){if(ok)POW.start(st,kt);else st.nopow=1}foesUp(st);hud();buttons()}
  await new Promise(r=>setTimeout(r,Math.max(0,(dummy||reduce?300:1250)-(Date.now()-t0))));if(BT!==st)return;
  curtain(null);st.v.pad({t:0,b:0,l:0,r:0},1);
  if(!dummy){st.enter=1;await show(st,'enter',{name:st.lk.name||en.name,title:en.title||'',c:faceCol(faceOf(st.lk)),me:poster.epithet||poster.name||'Капітан',...(en.self?{...SELF.names(st),short:en.self.short}:{})});st.enter=0;if(en.self)en.self.short=1;if(st.v.speed)st.v.speed(BSPD[bspd])}else await wait(260);
  if(BT!==st)return;O.classList.add('live');requestAnimationFrame(()=>padSync());if(st.k)POW.sync(st);omSync(st);MATES.sync(st);elmSync(st);
  if(!dummy){const x=en.self?intro:en.mate?'Дружній бій! Навпроти тебе двійник: '+en.name+'. '+(MTRAIT[en.mate.branch]||''):(en.name+' кидає виклик!'+(st.foe?' '+nameOf(st.foe)+' пам\'ятає образу і б\'ється на його боці!':'')+(st.helpers.length?' Хтось із давніх друзів стежить за боєм…':''));say(st.final||en.war||en.siege?x+' '+intro:x)}
  if(st.nopow)say('Сили плоду не завантажилися: перевір інтернет. Поки що допоможе зброя.');
  if(en.war&&!dummy)await warWave(st);
  st.busy=false;buttons();
  const go=opt.auto!=null?((poster.fruit&&poster.fruit.abilities||[])[opt.auto]||{}).id||ABIL[opt.auto]:opt.act;
  if(go){if(st.k){fbReady(st,go);hud()}await wait(300);await act(go);await fbMore(st,go)}
  if(st.mtry){await wait(300);await mateShow(st,st.mtry.i)}
}
/* a friend shows on the dummy what he can: first the power, then what it is for */
const mateWho=q=>q.id&&(world&&world.crew||[]).find(c=>c.id===q.id)||null,mateRead=k=>k[0]==='@'?1:mateOpen(k),mateIntro=q=>{const c=mateWho(q);return(c?nm1(c)+' показує':'Юнга Тимко показує')+(q.k[0]==='@'?', на що здатен друг у бою.':': «'+q.k+'».')};
async function mateShow(st,i){if(BT!==st||st.busy||st.over)return;const q=st.mtry,c=mateWho(q),f=q.k[0]==='@'?null:(world&&world.crew||[]).map(x=>x.fruit).concat(FF).find(x=>x&&x.name===q.k),P=MATES.power(q.k,i,c?mateM(null,c,f):f?TMULT[f.tier]||1:1),R=P.R,id=c?c.id:'tymko';st.busy=true;MATES.start(st);MATES.sync(st);st.shield=0;st.crit=false;st.free=0;st.stun=0;st.v.unstun();st.php=R.hl||R.rg||R.undo||R.life?Math.round(st.pmax*.55):st.pmax;if(R.undo||R.back)MATES.struck(st,Math.round(st.pmax*.22));if(R.psh)st.shield=2;hud();buttons();
  if(!(await mateDeed(st,id,P,{cut:1,sub:c?nm1(c):'Тимко',crew:R.h&&R.h[0]==='crew'?5:0,say:P.n+(/[!?…]$/.test(P.n)?' ':'! ')+MATES.rule(R,st.pow).map(x=>x[0]).join('. ')+'.'})))return;await wait(700);if(BT!==st)return;
  // sleep and slowness are seen when the foe wants to strike, everything else after a blow of the captain
  if(R.nap||R.thick||R.slo){await enemyTurn();if(BT!==st)return;await wait(300)}st.busy=false;if(st.over)return;
  if(R.cr||R.nx||R.pwn||R.wind||R.beat||R.mk||R.dream||R.sure||R.vp||R.fr||MATES.waits(st)||R.dot||R.rise||R.pet||R.late)await act('basic');else buttons()}
/* the fight with oneself: its rules and the mirror sea are in self.js. a week that is over meets the week before it */
// a sum inside a sentence: short for millions, whole below them
const kf=v=>v<1e6?fmt(v):kfmt(v);
const SHANDS={now:()=>BT,el:(...a)=>el(...a),fmt:v=>fmt(v),kfmt:v=>kfmt(v),kf:v=>kf(v),spec:()=>capSpec(),say:t=>say(t),hud:()=>hud(),buttons:()=>buttons(),show:(...a)=>show(...a),play:(...a)=>play(...a),
  over(st,won){st.over=true;st.won=won?1:0;SND.battle(null);$('battle').classList.add('done','busy');padSync()},beaten:k=>!!(inv.self&&inv.self.k&&+TALK.pd(inv.self.k)>=+TALK.pd(k)),word:won=>TLK?TLK.after(won):'',
  prize:(k,p,G)=>saveInv(n=>{const q=n.self||{};n.self={k,n:(q.n||0)+1,run:q.k===p?(q.run||0)+1:1};n.gold=(n.gold||0)+G.gold;n.pearls=(n.pearls||0)+G.pearls})};
let selfP=null;const loadSelf=()=>selfP||(selfP=(async()=>{await loadTalk();if(typeof SELF==='undefined')await addScript('self.js');SELF.init(SHANDS);return SELF})().catch(e=>{selfP=null;throw e}));
const selfOf=m=>{const T=TALK,b=T.plus(m,-7),s=L=>L.reduce((q,e)=>q+(+e.amount||0),0),cur=T.real(entries,m),old=T.real(entries,b);return{k:dKey(m),p:dKey(b),cur,old,C:Math.max(0,s(cur)),D:Math.max(0,s(old))}};
let selfSeen='';const openSelf=(m,back)=>loadSelf().then(X=>{const T=TALK,q=selfOf(m),g=inv.self||{},w=d=>T.span(d,T.plus(d,6));if(!(q.C>0&&q.D>0))return;const now=+T.monday(new Date())===+m,short=selfSeen===q.k||g.k===q.k;selfSeen=q.k;
  openBattle({name:'Двійник',title:'Ти тиждень тому',kind:'person',self:{k:q.k,p:q.p,m,back,short,wk:now?['цей тиждень','минулий тиждень']:[w(m),w(T.plus(m,-7))],run:g.k===q.p?(g.run||0)+1:g.k===q.k?g.run||1:1,...X.make(q.cur,q.old)}})}).catch(e=>{console.warn(e);note('Дзеркальне море не завантажилося. Перевір інтернет і спробуй ще раз.')});
// before the fight the double is seen in two places: at the Sunday fire and under the plan of the week. one picture for both: the captain above the water, the other one below it
const slfPic=()=>{const d=el('div','slfp');d.append(faceEl('cap','tf'),faceEl('cap','tf m'));return d},slfWon=q=>{const g=inv.self||{};return g.k===q.k?g.run||1:0};
function selfBox(m){const q=selfOf(m);if(!(q.D>0))return null;const T=TALK,run=slfWon(q),gap=q.D-q.C,top=Math.max(q.C,q.D),open=+T.monday(new Date())===+m,x=el('div','slfb'),w=el('div','slfw'),R=el('div','slfr'),go=()=>{closeBond();openSelf(m,1)};
  for(const[t,d,v,c]of[['Ти',m,q.C,'gold'],['Двійник',T.plus(m,-7),q.D,'sky']]){const r=el('div');r.append(el('b',null,t),el('small',null,T.span(d,T.plus(d,6))),el('i',null,kfmt(v)),barEl(v/top*100,c));R.append(r)}
  w.append(slfPic(),R);x.append(el('h4',null,'Бій із собою'),w,el('p',null,run?'✓ Двійника переможено.'+(run>1?' Тижнів поспіль: '+run+'.':''):!q.C?'Цього разу вийти нема з чим: справжніх справ у плюсі не було. Новий тиждень почнеться з чистої води.':gap>0?'Двійник сильніший на '+kf(gap)+'. '+(open?'Справи до опівночі ще зарахуються.':'Вийти проти нього все одно можна.'):(gap?'Твій тиждень сильніший на '+kf(-gap)+'. ':'Сили рівні. ')+'Двійник чекає на дзеркальному морі.'));
  if(q.C)x.append(btn(run?'mini':'fight','Вийти '+(run?'ще раз':'проти двійника'),go,'swords'));if(q.C&&!run)x.append(el('p','mu','Б\'ють лише справжні справи: перемоги в грі не рахуються.'));return x}
function selfRow(){const T=TALK,n=new Date(),m=T.monday(n),q=selfOf(m);if(!(q.D>0))return[];const run=slfWon(q),sun=n.getDay()===0,up=q.C>=q.D,r=el('div','pli slf'+(run?' ok':'')),d=el('div');
  d.append(el('b',null,run?'Двійника переможено':'Обігнати себе минулого тижня'),el('small',null,kfmt(q.C)+(up?' проти ':' з ')+kfmt(q.D)+(run>1?' · тижнів поспіль: '+run:sun?'':' · бій у неділю')),barEl(q.C/q.D*100,up?'ok':'sky'));r.append(slfPic(),d);return sun&&q.C&&!run?[r,btn('fight','Вийти проти двійника',()=>openSelf(m),'swords')]:[r]}
// the words of the crew are needed to tell real deeds from victories in the game, so the row comes a moment later
function selfSlot(e){const w=(new Date().getDay()+6)%7+7,d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-w);const a=+d,b=a+7.1*864e5;if(!entries.some(x=>{const t=+new Date(x.at);return t>=a&&t<b&&+x.amount>0}))return;const s=el('div','slfs'),f=()=>s.replaceChildren(...selfRow());e.append(s);if(TLK)f();else loadTalk().then(()=>{if(s.isConnected)f()}).catch(()=>{})}
function closeBattle(){const st=BT;if(!st)return;SND.battle(null);if(st.fu&&!st.trial)fruitUse(Math.round(st.fu*(1+.5*frk(st,'a4'))),st.dummy);const pl=st.pendLoot;BT=null;if(st.v)try{st.v.dispose()}catch(e){}curtain(null,1);if(pl)setTimeout(()=>showLoot(pl[0],pl[1]),200);$('battle').hidden=true;$('battle').className='';document.body.style.overflow='';if(st.self&&st.en.self.back&&TLK)TLK.fire(st.en.self.m,1)}
/* ---- head-up display ---- */
function plates(st){const en=st.en;$('bpF').textContent='';$('bpF').append(faceEl('cap','big'));$('beF').textContent='';$('beF').append(faceEl(faceOf(st.lk),'big'));$('beF').style.setProperty('--fc',faceCol(faceOf(st.lk)));
  $('bpN').textContent=poster.name||'Капітан';$('bpT').textContent=poster.epithet?'«'+poster.epithet+'»':'';
  $('beN').textContent=en.name||'';$('beT').textContent=en.title||'';if(st.el){const k=ELM.cmp(st.el.me,st.el.f);elmSeal($('bpF'),st.el.me,k);elmSeal($('beF'),st.el.f,0)}}
// a medal on a portrait; a touch opens the circle
function elmSeal(box,e,k){if(!e)return;const b=el('button','elb');b.type='button';b.setAttribute('aria-label','Стихія: '+ELM.E[e].n+'. Показати коло стихій');b.append(elmEl(e));if(k)b.append(el('i',k>0?'up':'dn'));b.addEventListener('click',()=>{const st=BT;if(st&&st.el)openWheel([st.el.f],st.en.waves?{...st.en,wave:st.wave||0}:st.en)});box.append(b)}
function curtain(st,now){const c=$('bvs');if(!st){if(c.hidden)return;if(now||reduce){c.hidden=true;c.className='';return}c.className='go';setTimeout(()=>{c.hidden=true;c.className=''},620);return}
  c.hidden=false;c.className=st.dummy?'plain':st.self?'slf':'';$('vsA').textContent='';$('vsB').textContent='';$('vsA').append(faceEl('cap','vs','f'));$('vsB').append(faceEl(faceOf(st.lk),'vs'));$('vsAn').textContent=poster.epithet||poster.name||'Капітан';$('vsBn').textContent=st.en.name||'';$('vsBt').textContent=st.self?SELF.names(st).sum:st.en.title||'';$('vsAt').textContent=st.self?SELF.names(st).mine:fmt(total)+' беллі';if(st.el)for(const[x,e,t]of[['vsAt',st.el.me,''],['vsBt',st.el.f,', боїться '+ELM.E[ELM.fears(st.el.f)].g]])if(e){const q=el('span','vse');q.append(elmEl(e),el('b',null,ELM.E[e].n+t));$(x).append(q)}$('bvs').style.setProperty('--ec',faceCol(faceOf(st.lk)));const L=[...c.querySelectorAll('img')].map(i=>(i.decode?i.decode():Promise.resolve()).catch(()=>{}));Promise.race([Promise.all(L),new Promise(r=>setTimeout(r,1100))]).then(()=>{if(BT&&!c.hidden){c.classList.add('in');SND.fx('cut')}})}
function say(t){$('blog').textContent=t}
function chip(t,c,v){const s=el('span','bch '+(c||''),t);if(v!=null)s.append(el('i',null,String(v)));return s}
function hud(){const st=BT;if(!st)return;elmSync(st);const bar=(h,g,n,v,m)=>{const p=Math.max(0,Math.min(100,v/m*100));$(h).style.width=p+'%';$(g).style.width=p+'%';$(n).textContent=st.self?SELF.bar(v,m):Math.max(0,v)+' / '+m;$(h).parentElement.classList.toggle('low',p<=25)};
  bar('bpH','bpG','bpV',st.php,st.pmax);if(st.dummy){$('beH').style.width=$('beG').style.width='100%';$('beV').textContent='∞'}else bar('beH','beG','beV',st.ehp,st.emax);
  const P=$('bpC'),E=$('beC'),en=st.en;P.textContent='';E.textContent='';
  if(st.fb&&st.fb.s){const c=chip(BRD[st.fb.s].n,'sty');c.style.setProperty('--b',BRD[st.fb.s].c);P.append(c)}if(st.fm)P.append(chip(BRI[st.fm.id].n,'g',st.fm.n));if(st.nx>1)P.append(chip('Удар','r','×'+x1(st.nx)));if(st.nf>1)P.append(chip('Плід','v','+'+pct(st.nf-1)));if(st.free>0)P.append(chip('Мить','g'));if(st.ctr>0)P.append(chip('Відплата','k',st.ctr));if(st.rh>0)P.append(chip('Ритм','g',st.rh));if(st.ws==='guns'&&st.amm===2)P.append(chip('Потрійний','g'));
  if(st.shield>0)P.append(chip('Щит','b',st.shield));if(st.mirror)P.append(chip('Дзеркало','v',st.mirror>1?st.mirror:null));if(st.veil)P.append(chip('Вуаль','v',st.veil));if(st.dbl)P.append(chip('Подвійник','v',st.dbl.n));if(st.clone)P.append(chip('Приманка','v'));if(st.crit)P.append(chip('Крит','g'));if(st.dodge>0)P.append(chip('Ухиляння','k',st.dodge));if(st.regenN>0)P.append(chip('Лікування','k',st.regenN));
  if(st.k)for(const[t,c,v,e]of POW.chips(st))(e?E:P).append(chip(t,c,v));if(st.hx)for(const[t,c,v,e]of FOES.chips(st))(e?E:P).append(chip(t,c,v));if(st.mt)for(const[t,c,v,e]of MATES.chips(st))(e?E:P).append(chip(t,c,v));
  $('beF').classList.toggle('elo',!!st.el&&ELM.out(st));if(st.el&&!st.over){const f=st.el.f,w=ELM.fears(f);E.append(ELM.out(st)?elmChip('Без сил',f,'g off',st.el.out):st.el.rest>0?elmChip('Стереже',f,'',st.el.rest):elmChip('Боїться '+ELM.E[w].g,w))}
  if(st.om>0)E.append(st.om>=OMN?chip('Повірив!','g'):chip('Омана','v',st.om+'/'+OMN));if(st.omb>0)E.append(chip('Засліплено','k',st.omb));if(st.dbt>0)E.append(chip('Сумнів','b',st.dbt));if(st.dot)E.append(chip('Проростання','v',st.dot.n));if(st.wnd)E.append(chip('Рана','r',st.wnd.n));if(st.brn)E.append(chip(st.tr.n||'Опік','r',st.brn.n));if(st.stun>0)E.append(chip('Оглушення','g',st.stun));if(st.armor>0)E.append(chip('Панцир','r',st.armor));if(st.bound)E.append(chip('Скутий','v'));if(st.rage>0)E.append(chip('Лють','r','+'+st.rage));if(st.keen>1)E.append(chip('Завзяття','g',st.keen));if(st.imm>0)E.append(chip('Стійкість','k',st.imm));if(en.will)E.append(chip('Воля','r'));if(en.elemental)E.append(chip('Стихійне тіло','b'));if(en.mech==='immortal'&&!st.revived)E.append(chip('Безсмертя','b'));if(en.mech==='echo')E.append(chip('Відлуння','g'));if(en.mech==='poison')E.append(chip('Отрута','b'));if(en.mech==='ink')E.append(chip('Чорнило','r'))}
function padSync(cut){const st=BT;if(!st||!st.v)return;const O=$('battle');O.style.setProperty('--ah',$('bact').offsetHeight+($('bsty').hidden?0:$('bsty').offsetHeight+8)+8+'px');O.style.setProperty('--db',$('bdock').offsetHeight+'px');const h=innerHeight,pe=$('bplates'),pb=O.classList.contains('done')?0:pe.offsetTop+pe.offsetHeight,free=O.classList.contains('busy'),d=(free?$('blog'):$('bdock')).getBoundingClientRect(),wide=innerWidth/innerHeight>1.1;
  O.style.setProperty('--bph',Math.ceil(pb)+'px');const on=O.classList.contains('live')&&!O.classList.contains('done');// on a wide screen the buttons stand in the middle: words go under them
  let mid=null;if(wide&&on){const a=O.querySelector('.btools').getBoundingClientRect(),b=$('bmode').getBoundingClientRect();mid=[Math.max(a.width,b.width)/2+4,Math.max(a.bottom,b.bottom)]}st.v.top(wide?0:pb+(on?58:8),mid);
  const bh=free?$('blog').offsetHeight+26:$('bdock').offsetHeight+4;st.v.pad({t:O.classList.contains('done')?8:Math.min(h*.3,pb*(wide?.55:1)+4),b:Math.min(h*.56,bh),l:0,r:0},cut)}
addEventListener('resize',()=>padSync());
if(window.ResizeObserver)new ResizeObserver(()=>{if(BT)padSync()}).observe($('bplates'));
// the card above the buttons: what the foe is up to. a touch opens the whole rule
let bintMore=false;
function intentCard(st){const box=$('bint'),q=st.self?SELF.intent(st):st.fo&&!st.over?FOES.intent(st):null;if(!q){box.hidden=true;return}if(st.busy)return;box.hidden=false;box.textContent='';box.className=(q.big?'big':'')+(q.hid?' hid':'')+(bintMore?' opn':'');box.style.setProperty('--ic',q.c);
  const i=el('span','ii'),h=el('span','ih'),l=el('span','il');i.innerHTML=ico(q.ic);h.append(el('small',null,q.big?'Замах!':st.en.mate||st.self?'Двійник готує':'Ворог готує'),el('b',null,q.n));for(const[t,c]of q.L)l.append(el('span','bch '+(c==='y'?'k':c),t));box.append(i,h);if(q.L.length)box.append(l);box.append(el('span','is',q.s));if(q.L.length&&!q.big&&!q.hid)box.append(el('span','iv'));box.setAttribute('aria-expanded',String(bintMore||!!q.big||!!q.hid))}
function buttons(){const st=BT;if(!st)return;
  brTryBar(st);intentCard(st);const box=$('bact'),was=document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.k,sc=box.scrollTop;box.textContent='';$('battle').classList.toggle('busy',!!st.busy&&!st.over);$('bfle').disabled=!!st.busy&&!st.over;$('battle').classList.toggle('over',!!st.over);let n=0;
  const mk=(ic,lab,fn,cls,dis,sub,cd)=>{const b=el('button','bc '+(cls||''));b.type='button';b.dataset.k=lab;b.disabled=!!dis;const i=el('span','bi');i.innerHTML=ico(ic);b.append(i,el('span','bl',lab));if(sub)b.append(el('span','bs',sub));if(cd)b.append(el('span','bcd',cd>50?'✕':String(cd)));if(++n<10&&!dis)b.append(el('kbd',null,String(n)));b.addEventListener('click',fn);box.append(b);return b};
  const done=()=>{box.scrollTop=sc;if(was){const f=[...box.children].find(b=>b.dataset.k===was);if(f&&!f.disabled)f.focus({preventScroll:true})}requestAnimationFrame(()=>padSync())};
  if(st.over){if(st.post)for(const o of st.post)mk('combo',o.l,()=>{st.post=null;o.fn();buttons()},'will');if(!st.dummy&&(!st.won||!st.final))mk('again','Ще раз',()=>{const f=st.again;closeBattle();f()},'ab');mk('ok','Закрити',closeBattle,'main');return done()}
  // a list to choose from: a picture, a name and in plain words what it does
  box.classList.toggle('list',!!(st.showArt||st.showCrew));const back=k=>mk('back','Назад',()=>{st[k]=false;buttons()},'bk'),line=(b,pic,t)=>{b.classList.add('lrow');b.querySelector('.bi').replaceChildren(pic);b.append(el('span','bd',t));return b},
  // the medal of an element before a name, and a word when it matters in this fight
  sign=(b,e,z)=>{const T=[];if(z)T.push(el('span','bz','Натхнення'));if(e&&st.el){b.querySelector('.bl').prepend(elmEl(e,'xs'));const k=ELM.cmp(e,st.el.f);if(ELM.can(st,e))T.push(elmChip('Згасить '+ELM.E[st.el.f].a,e,'bz qn'));else if(k<0)T.push(el('span','bz lo','слабша стихія'))}if(T.length){const w=el('span','bzs');w.append(...T);b.append(w)}return b},qn=(b,e)=>{if(b&&!b.disabled&&ELM.can(st,e)){b.classList.add('qn');b.style.setProperty('--q',ELM.E[e].c);b.querySelector('.bi').append(elmEl(e,'c'))}return b},put=e=>!!st.el&&ELM.can(st,e);
  if(st.self){box.classList.add('list');SELF.buttons(st,mk,line);return done()}
  if(st.showArt){const own=ARTS.filter(a=>(inv.items||{})[a.id]>0);if(!own.length)mk('art','Артефактів немає',()=>{st.showArt=false;buttons()},'',false,'Шукай у скринях');
    for(const a of own.sort((a,b)=>put(elmArt(b.id))-put(elmArt(a.id))))sign(line(mk('art',a.n,()=>useArt(a.id),'art'+a.r,st.busy||st.artUsed,'×'+inv.items[a.id]),el('b','bg',a.g),a.d),elmArt(a.id));back('showArt');return done()}
  if(st.showCrew){const w=st.cd.crew||0,ru=P=>MATES.rule(P.R,st.pow).map(q=>q[0]).join('. ')+'.',row=(c,n,t,fn,cls,no,z)=>{const b=line(mk('crew',n,fn,'crewb'+(cls||''),st.busy||!!no,nm1(c)+(no?' · '+no:cls?' · раз на бій':'')),faceEl(c.id,'tf',no?'':'j'),t);return sign(b,elmMate(c),z)};
    for(const q of crewCan(st).sort((a,b)=>put(elmMate(b.c))-put(elmMate(a.c))||!!b.z-!!a.z||a.rest-b.rest))row(q.c,q.P.n,ru(q.P),()=>crewAssist(q.c.id),'',w?'прийде за '+w+' '+plz(w,'хід','ходи','ходів'):q.rest?'відпочиває':'',q.z);
    const cb=!st.combo&&comboFor();if(cb)row(cb,CSTORY[cb.id].combo.n,'Б\'єте разом. '+CSTORY[cb.id].combo.d,doCombo,' ult','',zeal(st,cb.id));
    if(!st.cult)crewUlts().forEach((q,i)=>row(q.c,q.P.n,ru(q.P),()=>doCrewUlt(i),' ult','',zeal(st,q.c.id)));back('showCrew');return done()}
  if(st.showWs){for(const id of WS)mk('w_'+id,WSD[id].n,()=>wsTry(id),id===st.ws?'main':'artb',st.busy);mk('back','Назад',()=>{st.showWs=false;buttons()});return done()}
  // a friend shows his powers on the dummy: they stand first, the captain's own ones are not needed here
  if(st.mtry){const n=MATES.S[st.mtry.k].p.length,ok=mateRead(st.mtry.k);for(let i=0;i<Math.min(n,ok);i++){const P=MATES.power(st.mtry.k,i);mk(P.ic,P.n,()=>mateShow(st,i),'crewb'+(P.ult?' ult':''),st.busy,P.ult?'ультимативна':'')}}
  const W=WSD[st.ws];mk('w_'+st.ws,W.b,()=>act('basic'),'main',st.busy);{const c=st.cd.tech||0;mk('t_'+st.ws,W.tn,()=>act('tech'),'tech',st.busy||c>0,'',c)}
  if(hasWill('steel')){const c=st.cd.steel||0;mk('steel','Залізна Воля',()=>act('steel'),'will',st.busy||c>0,'',c)}
  if(hasWill('captain')){const c=st.cd.captain||0;mk('captain','Воля Капітана',()=>act('captain'),'will',st.busy||c>0,'',c)}
  // a fruit with rules of its own: its pictures, and under the name what the power would do right now
  const kt=st.fr&&st.fr.kit,ab=st.mtry?[]:kt?FRU.powers(kt.id,st.pow):(poster.fruit&&poster.fruit.abilities)||[],mum=hushed(st);
  ab.forEach((a,i)=>{if(!st.trial&&total<(+a.unlock||0))return;const id=a.id||ABIL[i];if(!id)return;const c=st.cd[id]||0;const b=mk(a.ico||id,kt?a.name.replace(/^(Ультимативна|Пробудження): /,''):a.name,()=>act(id),a.ult||c===99?'ab ult':'ab',st.busy||c>0||mum||!!kt&&!st.k,mum?'плід мовчить':kt?st.nopow?'немає зв\'язку':st.k?POW.hint(st,i):'':st.om!=null?omHint(st,id):'',c);if(st.om>=OMN&&OMT[id]&&!b.disabled)b.classList.add('tru');if(kt)b.title=a.about+'\n'+a.rule.map(q=>q[0]).join('. ')+'.';if(st.fb.s){b.classList.add('sty');b.style.setProperty('--sb',BRD[st.fb.s].c)}if(st.el)qn(b,st.el.me)});
  if(!st.mtry)for(const q of BRT)if(q.k!=='p'&&(frk(st,q.id)||st.tryId===q.id)){const c=st.cd[q.id]||0,b=mk(q.i,q.n,()=>act(q.id),q.k==='f'?'br form':'br',st.busy||c>0||mum||(q.k==='f'&&!!st.fm),mum?'плід мовчить':q.k==='f'?'форма, 3 ходи':BRD[q.b].n,c);b.style.setProperty('--sb',BRD[q.b].c);if(st.el&&q.k!=='f')qn(b,st.el.me)}
  if(!st.dummy){const k=ARTS.reduce((s,a)=>s+((inv.items||{})[a.id]||0),0);if(k||st.artUsed)mk('art','Артефакти',()=>{st.showArt=true;box.scrollTop=0;buttons()},'artb',st.busy||st.artUsed,st.artUsed?'вже цей хід':'×'+k);
    // the whole crew stands under one button; a friend who is alone and has nothing special yet comes at once
    const L=crewCan(st),c=st.cd.crew||0,sp=!st.combo&&comboFor()?'спільний прийом':!st.cult&&crewUlts().length?'ультимативна сила':'',z=L.filter(q=>q.z),w=c>0?[]:L.filter(q=>!q.rest&&put(elmMate(q.c)));
    if(L.length===1&&!sp){const q=L[0],b=mk(q.P.ic,q.P.n,()=>crewAssist(q.c.id),'crewb'+(q.z?' zl':''),st.busy||c>0,nm1(q.c),c);b.title=q.P.d+'\n'+MATES.rule(q.P.R,st.pow).map(x=>x[0]).join('. ')+'.';if(w.length)qn(b,elmMate(q.c))}
    else if(L.length)qn(mk('people','Команда',()=>{st.showCrew=true;box.scrollTop=0;buttons()},'crewb'+(z.length?' zl':''),st.busy||(c>0&&!sp),c>0&&sp?sp:w.length?(w.length>1?w.length+' '+plz(w.length,'друг','друзі','друзів')+' згасять ':nm1(w[0].c)+' згасить ')+ELM.E[st.el.f].a:z.length?'натхнення: '+(z.length>2?z.length:z.map(q=>nm1(q.c)).join(', ')):L.length+' '+plz(L.length,'друг','друзі','друзів'),sp?0:c),w.length?elmMate(w[0].c):null)}
  if(st.dummy)mk('w_'+WS[(WS.indexOf(st.ws)+1)%WS.length],'Інша зброя',()=>{st.showWs=true;buttons()},'artb',st.busy);
  done()}
/* ---- counting ---- */
// one blow at the foe. q: 0 usual, 1 good, 2 perfect moment
function dmgE(v,willHit,q){const st=BT,r={v:0};if(!st)return r;willHit=MATES.aim(st,willHit);
  if(st.en.elemental&&(!willHit||willHit===3)&&!hasWill('steel')){r.through=1;say(st.en.name+': тіло стихійне, удар пройшов наскрізь. Потрібна Залізна Воля.');return r}
  if(st.en.mate&&st.en.mate.branch==='calm'&&!willHit&&!st.stun&&Math.random()<.10){r.through=1;r.say='Повз!';say(st.en.name+' збиває тебе з пантелику, і удар летить повз.');return r}
  // what the foe has done to the captain or to himself: blows go past or lose their strength
  if(st.hx){const b=FOES.blow(st,willHit);if(b.miss){r.through=1;r.say=b.t;say(b.blind?'Тебе засліплено: удар летить повз.':st.en.name+' вислизає з-під удару.');return r}v*=b.m}
  if(st.el){v*=ELM.mul(st);r.el=ELM.cmp(st.el.src,st.el.f)}
  v=Math.round(v);if(q){v=Math.round(v*(q===2?st.qx||1.2:1.1));r.q=q}if(st.k)v=Math.round(v*POW.mark(st,r));v=Math.round(v*MATES.mark(st,r));
  if(st.crit){v=Math.round(v*(1.8+.2*frk(st,'p4')));st.crit=false;r.crit=1}
  if(st.en.mech==='immortal')v=Math.round(v*.75);
  if(st.armor>0&&willHit!==2&&willHit!==3){v=Math.round(v*.5);st.armor=Math.max(0,st.armor-1-frk(st,'p4')-(st.abk||0)-(st.frh?st.tr.brk||0:0));r.armor=st.armor}
  if(st.en.mech==='echo'&&!st.dummy){r.echo=Math.max(1,Math.round(v/st.emax*st.pmax*.4));st.php-=r.echo}
  return takeE(v,r)}
// the health the foe loses
function takeE(v,r={}){const st=BT;if(!st)return r;v=Math.max(1,Math.round(v));if(!st.dummy)st.ehp-=v;r.v=v;r.big=v>=25;st.sum=(st.sum||0)+v;if(st.fo)FOES.hurt(st,v);if(!st.dummy&&st.ehp<=0){r.dead=1;st.v.dead(1)}hud();return r}
// plays a move; every counted blow lands exactly once, even if the picture fails
async function play(st,name,vals,o={}){let k=0;const hit=(i,q)=>k<vals.length&&BT===st?vals[k++](q||0):null;await show(st,o.scene||'move',name,{...o,n:vals.length,hit});while(k<vals.length&&BT===st)st.v.flat(vals[k++](0));hud()}
const abOf=id=>{const K=BT&&BT.fr&&BT.fr.kit,n=K?FRU.ID.indexOf(id):-1;if(n>=0)return{id,name:K.p[n][0]};const L=(poster.fruit&&poster.fruit.abilities)||[];return L.find((a,i)=>(a.id||ABIL[i])===id)};
const abName=(id,d)=>{const a=abOf(id);return a?a.name:d};
async function act(id){
  const st=BT;if(!st||st.busy||st.over)return;const bq=BRI[id],fruit=!!bq||ABIL.includes(id)||NEWFAB.includes(id),form=bq&&bq.k==='f';if(fruit&&(!bq&&st.fr&&st.fr.kit&&!st.k||hushed(st)))return;st.busy=true;buttons();if(fruit)st.fu=(st.fu||0)+1;st.frh=fruit;
  if(st.en.mech==='ink'&&id!=='basic'&&!form&&Math.random()<.25){say(st.en.name+' закреслює твою здібність чорнилом. Не спрацювало!');st.v.note('hero','ЗАКРЕСЛЕНО','#e63b2e');SND.fx('clang');st.cd[id]=cdOf(st,id);id='__none';await wait(700)}
  if(form)return fbForm(st,bq);elmSrc(st,fruit&&id!=='__none'?elmMine(st):null);
  // fi: which power it is, when the fruit has rules of its own; kR: what it does this time
  const fi=st.k&&id!=='__none'?FRU.ID.indexOf(id):-1;if(st.k)POW.turn(st);if(st.hx)FOES.turn(st);MATES.turn(st);const kb=fi<0?null:FRU.bend(st.K,fi,st.fb.s,1+.15*(st.fb.l-1)),kR=kb&&POW.pick(st,kb.R,fi);
  // y: what the main branch does to this power
  const y=id==='__none'?{}:kb?kb.y:styFx(st,id),hits=kR?!!kR.h:!SOFTID.has(id)||y.n>0;if(frk(st,'f4')){if(st.last&&st.last!==id)st.rh=Math.min(5,(st.rh||0)+1);else st.rh=0}st.last=id;
  const tv=st.om>=OMN&&fi<0&&OMT[id]||null,mul=fbMul(st,id,fruit)*(y.m||1)*(tv&&tv.m||1)*MATES.mul(st),pw=v=>Math.round(v*st.pow*mul),d=(f,w)=>q=>dmgE(pw(f()),w,q),H=(n,a,b,w)=>{const r=y.r||[a,b];return Array.from({length:Math.round((y.n||n)*(tv&&tv.x||1))},()=>d(()=>R(r[0],r[1]),w))},
    aN=x=>abName(id,x).replace(/^(Ультимативна|Пробудження): /,''),nm=x=>({name:aN(x),...(tv?{sub:'це вже не ілюзія',tru:1}:y.t?{sub:BRD[st.fb.s].t}:{})}),tell=t=>say(tv?aN('')+'! '+tv.t:y.t?aN('')+'. '+y.t:frSay(id,t));
  if(hits){st.nx=0;MATES.spent(st);if(fruit)st.nf=0;if(!st.crit&&Math.random()<.08*frk(st,'p2')){st.crit=true;st.v.note('hero','Гаряча кров!','#ffb08a')}if(!st.crit&&Math.random()<(st.tr.cr||0)){st.crit=true;st.v.note('hero',st.tr.n+'!','#ffe27a')}}
  st.sum=0;if(y.brk&&st.armor>0){st.armor=0;y.broke=1}
  // the foe believes: this time the power is no illusion
  if(tv){st.om=0;st.omn=0;hud();say('Ворог вірить усьому, що бачить…');await show(st,'believe',{q:tv.q});if(BT!==st)return;omSync(st)}
  if(id==='basic')await wsBlow(st,y,d);
  if(id==='tech')await wsTech(st,y,d,nm);
  if(fi>=0){{const nn=aN('')+(kR.say?': '+(kR.jack?kR.say:low1(kR.say)):'');say(nn+(/[!?…]$/.test(nn)?' ':'! ')+(st.dummy?FRU.rule(st.K,kR,st.pow).map(q=>q[0]).join('. ')+'.':y.t||st.K.p[fi][1]))}await POW.use(st,fi,{R:kR,pw,nm:{...nm(''),...(kR.say?{sub:kR.say}:{})}});if(BT!==st)return}
  else{
  if(id==='clone'){tell('Туманний подвійник! Копія виходить з туману, і ви вдвох б\'єте разом!');const n0=omLong()+(y.dn||0)+(st.tr.dn||0)+(tv?2:0);await play(st,'clone',[d(()=>R(9,13)),d(()=>R(8,12))],{...nm('Туманний подвійник'),note:y.t&&!tv?'':'Подвійник: '+n0+' '+plz(n0,'хід','ходи','ходів')});st.dbl={hp:y.dh||2,n:n0,m:y.dm||1,k:(y.dk||1)+(tv?1:0),aim:y.aim||.45,reg:y.reg||0};if(tv)await show(st,'truth','clone',{})}
  if(id==='veil'){tell('Вуаль порожнього моря! Ти зникаєш з очей ворога.');const h=y.heal?fbHeal(st,y.heal):0;await play(st,'veil',H(0,11,11),{...nm('Вуаль порожнього моря'),v:h});st.veil=2+(y.vl||0)+(frk(st,'c4')?1:0);st.vd=y.vd||0;st.vh=y.vh||0;st.vr=tv?14:0;st.crit=true;omSync(st)}
  if(id==='swarm'){tell('Зграя двійників! П\'ятеро Корсарів атакують з усіх боків.');await play(st,'swarm',H(5,5,7),nm('Зграя двійників'))}
  if(id==='step'){tell('Туманний крок! Ти розчиняєшся і з\'являєшся за спиною ворога.');await play(st,'step',H(1,25,30),{...nm('Туманний крок'),ring:1});if(tv&&st.sum>0&&alive(st)&&BT===st){const k=Math.round(st.sum*.6);await play(st,'step',[()=>takeE(k)],{scene:'truth'})}}
  if(id==='fata'){tell('Фата-моргана! Ворог бачить те, чого найбільше боїться.');await play(st,'fata',H(1,10,10),nm('Фата-моргана'));if(tv&&alive(st)&&BT===st){let u=0;const own=()=>{if(u)return{t:'none'};u=1;const r=takeE(Math.round((R(st.dmin,st.dmax)+st.rage)*1.5));return{t:'own',v:r.v,say:'Сам себе!'}};await show(st,'foe',{t:'own',n:1,name:'',c:OMC,turn:1,hit:own});if(BT!==st)return;own()}st.stun=2;if(!tv)omUp(st)}
  if(id==='steel'){say('Удар Залізною Волею! '+WSD[st.ws].k+' від сили духу.');await play(st,'steel',[d(()=>R(18,24)*(1+.1*willLv('steel')),true)],{name:'Залізна Воля',ring:1})}
  if(id==='captain'){say('Воля Капітана! Повітря тремтить від твого погляду.');const weak=(+st.en.unlock||0)<total*(1/3+.06*willLv('captain'));
    await play(st,'captain',[weak&&!st.dummy?()=>{st.ehp=0;st.v.dead(1);hud();return{v:0,faint:1,dead:1}}:()=>{const r=dmgE(Math.round(15*st.pow*mul*(1+.15*willLv('captain'))),true);st.stun=Math.max(st.stun,willLv('captain')>=3?2:1);return r}],{name:'Воля Капітана'})}
  if(id==='island'){tell('Пробудження: Острів-міраж! Туман стає цілим островом.');await play(st,'island',H(1,60,60),nm('Острів-міраж'));st.omf=1;if(tv){st.stun=Math.max(st.stun||0,1);await show(st,'truth','island',{})}}
  if(id==='mirror'){tell('Дзеркальна пастка! Довкола тебе виростають дзеркала з туману.');await play(st,'mirror',H(0,12,12),nm('Дзеркальна пастка'));st.mirror=Math.max(y.mt||1,frk(st,'c4')>1?2:1)+(tv?1:0);st.mq={m:(y.mm||1.2)+(tv?.4:0),d:y.md||0,tru:!!tv};omSync(st)}
  if(id==='chains'){tell('Туманні кайдани! Ланцюги з серпанку сковують ворога: він б\'є слабше до кінця бою.');const sf=y.soft||.8;st.stun=Math.max(st.stun||0,tv?2:1);st.bound=1;st.dmin=Math.round(st.dmin*sf);st.dmax=Math.round(st.dmax*sf);await play(st,'chains',H(1,8,8,true),nm('Туманні кайдани'));if(tv){const a=st.armor>0;st.armor=0;hud();await show(st,'truth','chains',{brk:a})}}
  if(id==='glare'){tell('Сліпуче сяйво! Світло в тумані спалахує, як друге сонце.');await play(st,'glare',H(1,20,24,true),{...nm('Сліпуче сяйво'),ring:1});st.crit=true;if(tv){st.omb=2;hud();omSync(st);await show(st,'truth','glare',{})}}
  if(id==='thousand'){tell('УЛЬТИМАТИВНА: Тисяча Корсарів! Море наповнюється твоїми двійниками.');await play(st,'thousand',H(10,6,8,true),nm('Тисяча Корсарів'));st.stun=Math.max(st.stun||0,1)}
  if(id==='world'){tell('УЛЬТИМАТИВНА: Світ-Міраж! Усе довкола стає ілюзією, і тільки ти знаєш, що справжнє.');const h=Math.round(st.pmax*Math.max(y.wh||.3,tv?.5:0)),v=y.r?y.r[0]:70;await play(st,'world',[q=>{const r=dmgE(pw(v),true,q);st.php=Math.min(st.pmax,st.php+h);return r}],{...nm('Світ-Міраж'),heal:h});st.veil=3;if(tv){cutCd(st,49);hud();await show(st,'truth','world',{})}}
  }
  if(st.dummy&&st.om!=null&&OMT[id]&&!tv)omUp(st);
  if(bq&&id!=='__none')await fbMove(st,bq,d);
  if(BT!==st)return;
  if(alive(st)&&id!=='__none')await fbTail(st,id,y);if(id!=='__none'&&st.sum>0&&(st.tr.vamp||st.tr.burn||st.tr.stun))frAfter(st,fruit,st.sum);
  if(BT!==st)return;const dealt=st.sum;if(st.k&&id!=='__none'){await POW.after(st,fruit,dealt);if(BT!==st)return}
  if(st.dbl&&id!=='clone'&&id!=='__none'&&alive(st)){const D=st.dbl;await play(st,'dbl',Array.from({length:D.k||1},()=>q=>dmgE(Math.round(R(7,11)*st.pow*(D.m||1)),false,q)))}
  if(hits&&dealt>0&&alive(st)&&BT===st){const k=inForm(st,'fflow')?.5:Math.random()<.12*frk(st,'f2')?.6:0;if(k)await play(st,'again',[()=>takeE(Math.round(dealt*k))],{br:'flow'})}
  if(BT!==st)return;if(id!=='basic'&&id!=='__none')fbCd(st,id,fruit);
  {const h=MATES.acted(st,st.sum);if(h){st.v.heal(h);hud()}}
  if(st.hx){const q=FOES.acted(st,st.sum);if(q.thorn){st.v.drip(q.thorn,'Шипи','#ff9c8e');hud();await wait(st.v.three?420:260);if(BT!==st)return}}
  hud();if(!st.dummy&&st.ehp<=0)return win();
  await elmOut(st);await foeBroke(st);if(BT!==st)return;
  await wait(st.v.three?120:350);let still=0;
  if(st.free>0){st.free--;still=1;say(st.free?'Час стоїть. Ворог не встигає відповісти: зараз ще один твій хід.':'Час знову рушив.')}else if(!st.dummy||(st.k?POW.waits(st):st.om!=null&&(st.mirror>0||st.veil>0))||MATES.waits(st)){await enemyTurn();st.open=st.mss=0}else if(st.stun>0&&--st.stun<1)st.v.unstun();
  if(BT!==st)return;if(!st.dummy&&st.ehp<=0)return win();
  await mateSave(st);if(BT!==st)return;if(!still)await fbRound(st);if(BT!==st)return;if(!st.dummy&&st.ehp<=0)return win();
  if(!still&&st.k&&st.php>0){await POW.closing(st);if(BT!==st)return;if(!st.dummy&&st.ehp<=0)return win()}
  if(!still&&st.php>0){await MATES.closing(st);if(BT!==st)return;if(!st.dummy&&st.ehp<=0)return win()}
  if(!still&&st.hx){await foeBroke(st);if(BT===st)await foeRound(st);if(BT!==st)return}
  await mateSave(st);if(BT!==st)return;
  if(st.dbl&&--st.dbl.n<=0){st.dbl=null;say('Подвійник зник.');await show(st,'dblGone')}
  for(const k2 in st.cd)if(st.cd[k2]>0&&st.cd[k2]<50)st.cd[k2]--;
  st.artUsed=false;let hl=(fbRegen(st)+(st.k?POW.regen(st):0)+(still?0:MATES.regen(st)))*st.pmax;if(st.regenN>0){st.regenN--;hl+=st.regen}if(hl>0){const h=Math.min(st.pmax-st.php,Math.round(hl*(st.en.mech==='drain'?.5:1)));if(h>0){st.php+=h;st.v.heal(h)}hud()}
  if(st.php<=0&&frk(st,'g6')&&!st.lastG){st.lastG=1;st.php=frk(st,'g6')>1?Math.round(st.pmax*.12):1;hud();say('Останній оберіг! Цей удар мав стати кінцем, але ти досі на ногах.');await show(st,'move','cocoon',{name:'Останній оберіг',sub:BRD.guard.t,v:st.php,note:'Ще не кінець!',br:'guard',hit:()=>null});if(BT!==st)return}
  if(st.php<=Math.round(st.pmax*.25)&&!st.helped&&st.helpers&&st.helpers.length){await rescue();if(st.ehp<=0)return win()}
  if(st.php>0&&st.php<=Math.round(st.pmax*.2)&&!st.guard)await guardSave();
  if(st.php<=0&&st.en.war&&!st.revive){st.revive=1;const h=Math.round(st.pmax*.4);st.php=h;say('Ти падаєш за борт… але команда витягує тебе з води! Друге життя: +40% здоров\'я. Більше шансів не буде.');await show(st,'revive',{v:h});hud()}
  if(st.php<=0)return lose();
  st.busy=false;hud();buttons();if(st.omn&&!st.over){st.omn=0;say('Ворог повірив у твій міраж. Наступна здібність плоду стане справжньою!')}else if(!st.dummy&&!st.over&&/^(Удар|Два постр|Твій хід|Час знову)/.test($('blog').textContent))say('Твій хід.');
}
async function enemyTurn(){
  const st=BT,en=st.en;st.turnN++;const col=en.color||faceCol(faceOf(st.lk));
  if(en.mech==='armor'&&st.turnN%3===0&&st.armor<3&&!(st.mt.seal>0)){st.armor=3;st.v.note('foe','Риф відріс!','#ff9ac0');hud()}
  if(en.mech==='poison'){const v=Math.max(1,Math.round(st.pmax*.03));st.php-=v;st.v.drip(v,'Отрута','#b9c6d8');hud()}
  if(en.mech==='drain'&&!(st.mt.seal>0)){st.rage+=Math.max(2,Math.round((st.dmin+st.dmax)*.03));hud()}
  // a fight that drags on: he loses patience
  if(!en.mate&&!st.dummy&&st.turnN-(st.t0||0)>FOEQ.long[en.mech?1:0]){const v=Math.max(1,Math.round((st.dmin+st.dmax)/2*FOEQ.long[2]));st.rage+=v;st.cap=(st.cap||0)+FOEQ.long[3];if(!st.long){st.long=1;st.v.note('foe','Утратив терпець!','#ff8a5a')}hud()}
  if(st.foe&&st.turnN%3===0&&!st.stun){const d=Math.round(st.pmax*R(4,7)/100);let blk=0;if(st.shield>0){st.shield--;blk=1}else st.php-=d;await show(st,'grudge',st.foe,blk?{t:'block',say:short(st.foe)}:{v:d,say:short(st.foe)});hud()}
  if(BT!==st)return;
  if(st.dodge>0)st.dodge--;
  if(st.stun>0&&st.imm>0){st.stun=st.stw=0;st.v.unstun();st.v.note('foe','Вистояв!','#ffe27a');hud()}if(st.imm>0)st.imm--;
  const firm=en.mate?3:FOEQ.firm[en.will?1:0];if(st.stun>0){st.stun--;if(en.mate||!st.stun)st.imm=firm;say(en.name+(st.stw?' бачить зорі й пропускає хід.':frStun()));await show(st,'stunned');if(!st.stun){st.v.unstun();st.stw=0}hud();return}
  // sleep, slowness, what waits on his way
  {const s=st.k&&POW.skip(st)||MATES.skip(st);if(s){st.imm=firm;say(s.say);st.v.note('foe',s.t,'#cfe3ff');hud();await show(st,'stunned',s.k);hud();return}}
  if(st.k){await POW.before(st);if(BT!==st||!alive(st))return}
  st.v.unstun();
  // what he does with this turn: he may still be out of balance, raise a great blow or use one of his powers
  const T=st.fo?FOES.take(st):{m:1,n:1},mv=T.mv||null,r=mv?mv.r:{},n=T.n||1,nm=mv?mv.n:'',sc=mv?{sc:mv.sc,name:nm,c:st.fo.c,tr:st.fo.tr,fun:st.fo.fun}:{name:'',c:col};
  if(T.off){say(en.name+' ще не оговтався: замах зірвано, хід утрачено.');await show(st,'stunned','off');hud();return}
  if(T.wind){say('Замах! «'+nm+'» упаде наступного ходу. Збий його сильним ударом або оглуши ворога.');hud();await show(st,'wind',{name:nm,c:st.fo.c,F:FOES.look(st)});return}
  say(mv?en.name+': «'+nm+'»'+(/[!?…]$/.test(nm)?'':'!'):T.cold?en.name+' без своєї стихії б\'є самими кулаками!':en.name+' атакує!');
  // a power without a blow: he hides, heals himself, grows angry
  if(mv&&!(T.m>0)){let f=0;const fx=()=>{if(f||BT!==st)return;f=1;const w=FOES.land(st,mv,null);if(w)say(en.name+': «'+nm+'». '+w);hud()};await show(st,'foe',{...sc,t:'none',n:0,el:st.lk.el,turn:st.turnN,fx});fx();return mateTemper(st)}
  if(r.wp){const s=FOES.sweep(st,mv);if(s){hud();st.v.note('hero','Усе змело!','#ffb0a4');if(s>1)await show(st,'unveil');if(BT!==st)return}}
  const sn=!!st.hx&&st.hx.sn>0,rawOf=()=>Math.max(1,Math.min(Math.round(st.pmax*capOf(st)),Math.round((R(st.dmin,st.dmax)+st.rage)*T.m)));
  const hitMe=(q,k=1)=>{const raw=Math.max(1,Math.round(rawOf()*k));let d=Math.max(1,Math.round(raw*FHANDS.soft(st)));if(q){d=Math.max(1,Math.round(d*(q===2?.5:.75)));if(q===2)say('ПАРИРОВАНО! Лише половина удару дісталася тобі.')}
    if(st.k&&!r.th){const d0=d;d=POW.shell(st,d);if(d<1){say('Оболонка вбирає весь удар.');return{t:q===2?'parry':'block',v:0,raw,say:'Оболонка!'}}if(d<d0)st.v.note('hero','Оболонка −'+(d0-d),'#bfe9ff')}
    if(!r.th){const w=MATES.shell(st,d);if(w.t){d=w.d;if(d<1){say('«'+w.t.replace(/ −\d+$/,'')+'»: увесь удар лишився зовні.');return{t:q===2?'parry':'block',v:0,raw,say:'Цілий!'}}st.v.note('hero',w.t,'#ffd98a')}}MATES.struck(st,d);
    st.php=st.dummy?Math.max(Math.round(st.pmax*.35),st.php-d):st.php-d;return{t:q===2?'parry':'hit',v:d,raw,big:d>=st.pmax*.22,soft:q===1}};
  let t,unv=0;const keen=!en.mate&&!st.dummy&&Math.random()<Math.min(.9,FOEQ.keen[en.will?1:0]*((st.keen||0)+(en.will?FOEQ.will:0)+(st.keen0||0))),see=keen||en.mate&&Math.random()<mateSee(st),
    block=()=>{const b=Math.min(st.shield,n),all=b>=n;t=all?'block':'hit';f=q=>{st.shield=Math.max(0,st.shield-b-(r.sb||0));if(all){say(r.sb?'Удар відбито, але сила ворога трощить щити.':'Удар відбито! Щит тримає.');return{t,say:'Блок',raw:rawOf()}}const o=hitMe(q,(n-b)/n);say('Щит зупинив '+b+' '+plz(b,'удар','удари','ударів')+' з '+n+', решта пройшла.');return o}},hitD=!see&&st.dbl&&!st.clone&&Math.random()<(st.dbl.aim||.45),kO=!see&&(st.k&&POW.out(st,rawOf,sn)||MATES.out(st,rawOf,sn))||null;let f,out=null;
  if(r.sf&&Math.random()<r.sf){t='own';f=()=>{const v=Math.min(rawOf(),Math.max(0,st.ehp-1));st.ehp-=v;say(en.name+' послизається на власній силі й гепається сам!');return{t,v,say:'Гуп!'}}}
  else if(see){const k=st.k,kw=!!k&&(k.dg>0||!!k.own||!!k.trap),M=st.mt,mw=M.dg>0||!!M.trap;if(st.clone||st.veil||st.mirror||kw||mw){st.v.note('foe','Розгадав!','#ffe27a');if(kw){if(k.dg>0)k.dg--;else if(k.own)k.own=0;else k.trap=null;POW.sync(st)}else if(st.clone)st.clone=0;else if(st.veil){st.veil--;if(!st.veil)unv=1}else if(st.mirror)st.mirror--;else{if(M.dg>0)M.dg--;else M.trap=null;MATES.sync(st)}omDown(st,1)}if(keen&&st.shield>0&&!r.th)block();else{t='hit';f=q=>hitMe(q)}}
  else if(kO){t=kO.t;f=()=>kO.f()}
  else if(st.clone){t='clone';f=()=>{st.clone=0;say('Удар пройшов крізь '+frThru()+': це був двійник!');return{t,gone:1,say:'Промах'}}}
  else if(hitD){t='dbl';f=()=>{const D=st.dbl;D.hp--;const g=D.hp<=0;if(g)st.dbl=null;say(g?'Ворог розбив подвійника, ти цілий!':st.fr?'Ворог влучив у подвійника, але той тримається!':'Ворог влучив у подвійника, але туман знову зібрався!');return{t,gone:g,say:g?'Подвійник розвіявся':'Тримається!'}}}
  else if(Math.random()<Math.min(.8,1-(1-fbMiss(st))*(1-(st.k?POW.miss(st):0))*(1-MATES.miss(st)))){t='miss';f=()=>{say(en.name+(MATES.miss(st)>fbMiss(st)?' нічого не бачить і б\'є навмання.':' сумнівається і б\'є повз.'));return{t,say:'Схибив!'}}}
  else if(!sn&&Math.random()<fbDodge(st)){t='dodge';f=()=>{say('Легкий крок убік, і удар летить повз.');return{t,say:'Повз!'}}}
  else if(!sn&&!st.dummy&&!en.will&&Math.random()<.3){t='mist';f=()=>{say(frMist());return{t,say:st.fr?'Повз!':'Туман'}}}
  else if(!sn&&!st.dummy&&hasWill('sense')&&Math.random()<.25+.03*willLv('sense')){t='dodge';f=()=>{say('Чуття Шторму підказало удар заздалегідь. Ти ухиляєшся!');return{t,say:'Ухиляння!'}}}
  // a shield stops one blow; what comes in a row needs a row of shields
  else if(st.shield>0&&!r.th)block();
  else if(!sn&&st.dodge>0&&Math.random()<.5){t='miss';f=()=>{say('Ворог промахується!');return{t,say:'Промах'}}}
  else if(st.mirror){t='mirror';f=()=>{st.mirror--;const mq=st.mq||{m:1.2,d:0},d=Math.round(rawOf()*mq.m);if(mq.d)addDbt(st,mq.d);const v=Math.min(d,Math.max(0,st.ehp-1));if(!st.dummy)st.ehp=Math.max(1,st.ehp-d);say('Дзеркальна пастка! Ворог б\'є власне відображення і ранить сам себе.');return{t,v:d,say:'Відбито!',left:st.mirror}}}
  else if(st.veil){t='veil';f=()=>{st.veil--;if(!st.veil)unv=1;say('Ворог б\'є в порожнечу: тебе не видно.');return{t,say:'Промах'}}}
  else{t='hit';f=q=>hitMe(q)}
  let done=0,fd=0;const hit=q=>{if(done||BT!==st)return{t:'none'};done=1;const o=out=f(q||0);hud();return o},fx=()=>{if(fd||!done||BT!==st)return;fd=1;if(mv){const w=FOES.land(st,mv,out);if(w)say(w)}hud()};
  // the first time he shows his strongest side it is seen from close by
  const cd=st.cutd||(st.cutd={}),cut=!!mv&&(!!r.u||!!r.big)&&!cd[nm];if(cut)cd[nm]=1;
  await show(st,'foe',{t,...sc,n,el:st.lk.el,turn:st.turnN,ring:t==='hit',at:mv?FOES.at(mv):0,cut,cc:col,hit,fx});
  if(BT!==st)return;if(!done){const o=hit(0);st.v.flat(o.t==='hit'?o:null,'hero')}fx();
  // a blow that has landed calms him
  if(out&&(out.t==='hit'||out.t==='parry')){st.hn=(st.hn||0)+1;if(out.t==='hit'&&!out.soft)st.h0=(st.h0||0)+1;if(r.big)st.hb=1}
  if(out&&!en.mate&&!st.dummy)st.keen=out.t==='hit'||out.t==='parry'?0:Math.min(4,(st.keen||0)+1);
  st.half=0;if(unv)await show(st,'unveil');hud();if(BT===st)await fbAnswer(st,out);if(BT===st&&st.k)await POW.answer(st,out);if(BT===st)await MATES.answer(st,out);
  await mateTemper(st)}
// the temper of another captain's branch
async function mateTemper(st){const en=st.en;if(BT!==st||!en.mate||!(st.php>0&&st.ehp>0))return;const b=en.mate.branch;if(b==='awake'&&st.turnN%2===0){st.rage+=2;hud()}if(b==='flow'&&!st.mf2&&st.turnN%3===0){st.mf2=1;st.turnN--;if(st.fo)FOES.plan(st);await enemyTurn();st.turnN=Math.max(st.turnN,3);st.mf2=0}}
// the great blow is broken before it falls
async function foeBroke(st){if(!st.fo||BT!==st||!alive(st))return;const mv=FOES.broke(st);if(!mv)return;say('Замах зірвано! «'+mv.n+'» розсипається, а ворог губить хід.');hud();await show(st,'broke',{name:mv.n,c:st.fo.c,F:FOES.look(st)})}
// the end of a round: the harm that lasts, and he makes up his mind what comes next
async function foeRound(st){for(const q of FOES.round(st)){if(BT!==st)return;st.php-=q.v;st.v.drip(q.v,q.t,'#ff9c8e');hud();await wait(st.v.three?320:200)}
  if(BT===st&&st.el&&alive(st)&&ELM.round(st)){hud();await show(st,'flare',{e:st.el.f})}}
// the fruit has been silenced
const hushed=st=>!!st.hx&&st.hx.hs>0;
async function win(){
  const st=BT;st.busy=true;buttons();
  if(st.en.mech==='immortal'&&!st.revived){st.revived=1;st.v.dead(0);say(st.en.name+' падає… і встає знову. «Мене не можна вбити.» Безсмертя спрацювало один раз.');await show(st,'undying',{c:'#8fa8ff',say:'Мене не можна вбити.'});st.ehp=Math.round(st.emax*.4);hud();st.busy=false;buttons();return}
  if(st.en.waves&&(st.wave||0)<st.en.waves.length-1){
    st.wave=(st.wave||0)+1;const w=st.en.waves[st.wave],last=st.wave===st.en.waves.length-1;st.en.name=w[0];st.en.title=w[1];st.emax=Math.round(st.sw?st.warBase*st.sw[st.wave]:(st.warBase||st.emax)*(1+.1*st.wave));st.ehp=st.emax;st.dmin=Math.round(st.dmin*1.05);st.dmax=Math.round(st.dmax*1.05);st.stun=st.imm=st.keen=st.long=st.rage=st.cap=0;st.t0=st.turnN;st.bound=0;if(st.k)POW.swap(st);MATES.swap(st);if(st.om!=null){st.om=st.om>1?1:0;st.omb=st.omf=st.omn=0}
    const mend=(st.en.war?.2:.35)+.05*homeLv('dock');st.php=Math.min(st.pmax,st.php+Math.round(st.pmax*mend));if(last)for(const k in st.cd)if(st.cd[k]>50)st.cd[k]=0;
    st.lk=waveLook(st.en,st.wave);elmUp(st);say('Хвиля '+(st.wave+1)+' з '+st.en.waves.length+': '+w[0]+'! Команда підлатала тебе (+'+Math.round(mend*100)+'% здоров\'я).'+(last?' Фінальна хвиля: друге дихання повертає всі здібності!':''));
    await show(st,'swap',st.lk,{name:w[0],c:faceCol(st.lk.id)});if(BT!==st)return;if(st.k)POW.sync(st);omSync(st);MATES.sync(st);foesUp(st);plates(st);$('bmode').textContent=(st.en.war?'ВЕЛИКА ВІЙНА':'ШТУРМ')+' · ХВИЛЯ '+(st.wave+1)+'/'+st.en.waves.length;hud();st.v.heal(Math.round(st.pmax*mend));if(last)st.v.title('ДРУГЕ ДИХАННЯ!','#9be3a4');await wait(700);await warWave(st);st.busy=false;buttons();return}
  st.over=true;st.won=1;SND.battle(null);bondBattleXp();$('battle').classList.add('done');say(st.dummy?'Опудало переможене!':st.en.mate?'Перемога в дружньому бою!':st.final?st.en.siege?'Штурм вдався! Останнім прапор спустив ворог: '+st.en.name+'.':'Перемога! '+st.en.name+' переможений.':st.en.siege?'Навчальний штурм виграно. Трофеї звідси вже твої.':'Перемога у тренувальному бою! Щоб вона зарахувалася, пройди випробування: '+(st.en.how||''));$('battle').classList.add('busy');
  const saved=winSave(st);if(st.fm){st.fm=null;await show(st,'move','formEnd',{})}
  await show(st,'win',{sub:st.en.name});
  if(BT!==st)return;
  if(!st.dummy){const cr=(world&&world.crew||[]).filter(c=>c.joined).slice(0,7).map(c=>c.id);feastTune();show(st,'feast',cr.length?cr:['khariton','petryk','ulyana','ostap','lilya'],{t:cr.length?'Команда святкує перемогу капітана!':'Люди островів святкують перемогу капітана!'})}
  await saved;if(BT===st)buttons();
}
// he knew the price of the foe: more gold
const goldUp=(st,g)=>Math.round(g*(1+(st.mt&&st.mt.gold||0)));
// what the victory changes in the world
async function winSave(st){
  if(st.en.mate)return mateDone(st,1);
  if(!st.dummy&&ek0(st.en)==='crown'){const sx=STONES.find(x=>x.crown===st.en.id);if(sx&&!(inv.stones&&inv.stones[sx.id])){st.pendLoot=[{gold:0,pearls:0,items:[],stone:sx.id},'Камінь Корони'];saveInv(n=>{n.stones=n.stones||{};n.stones[sx.id]=1}).catch(()=>{})}}
  if(st.en.siege){if(st.final)await siegeSave(st);return}
  if((st.en.war||st.en.evt)&&!st.dummy){
    const L=st.en.war?WARS.find(x=>x.id===st.en.war).loot:st.en.loot||{gold:200};const LL={gold:L.gold||0,pearls:L.pearls||0,items:(L.items||[]).slice()};LL.gold=goldUp(st,LL.gold);
    st.pendLoot=[LL,st.en.war?'Трофеї війни':'Трофеї морської події'];
    await saveInv(n=>{n.gold+=LL.gold;n.pearls+=LL.pearls;for(const id of LL.items)n.items[id]=(n.items[id]||0)+1;if(st.en.war){n.wars=n.wars||{};n.wars[st.en.war]=new Date().toISOString()}else{n.evt=n.evt||{};n.evt[st.en.evt]=1}}).catch(()=>{});
    if(st.en.rev)postRevenge(st);
    say(st.en.rev?nameOf(st.en.rev)+' лежить на палубі. Що далі?':st.en.war?'Війну виграно! Море запам\'ятає цей день. Трофеї чекають після бою.':'Подію пройдено! Трофеї чекають після бою.');return}
  if(st.final&&db&&world){
    try{const w=await db.doc('poster/world').get().then(dataOf).catch(()=>null)||JSON.parse(JSON.stringify(poster.look&&rawW||world)),R=st.en.ref,K={crown:'crowns',rival:'rivals'}[R.type]||'islands',src=world[K][R.i],now=new Date().toISOString();let reward=0,name=st.en.name;
      const L=w[K]=Array.isArray(w[K])?w[K]:[];let q=L.find(x=>x&&x.id===src.id);if(!q)L.push(q={id:src.id});const b=K==='islands'?q.boss||(q.boss={}):q;b.defeated=true;b.defeatedAt=now;reward=winSum(K,src);
      await db.doc('poster/world').set(w);
      await db.doc('entries/win-'+Date.now()).set({title:'Переміг: '+name,amount:reward,reason:'Випробування пройдено в житті, фінальний бій виграно.',at:now,by:'duel',foe:K+':'+src.id});
      say('Перемога зарахована! +'+fmt(reward)+' беллі.'+(st.en.ref.type==='rival'?' Що зробиш із переможеним?':''));
      if(st.en.ref.type==='rival'&&st.en.id&&st.en.id!=='damir3')postRival(st)}catch(e){say('Перемога, але не вдалося зберегти: '+(e&&e.message||e))}}
}
// after a lost fight: the one thing that would have helped the most
function loseTip(st){const fr=seedsOf().all-fbUsed();if(st.hb)return'Найважчий удар можна зірвати: коли ворог замахується, завдай указану шкоду або оглуши його.';
  if((world.crew||[]).some(c=>c.joined)&&!st.crewI)return'Наступного разу поклич команду: друзі б\'ють, лікують і прикривають.';
  if(fr>0)return'У тебе '+fr+' '+plz(fr,'вільне зерно','вільні зерна','вільних зерен')+'. Посади їх у «Сила → Шлях плоду», і стане легше.';
  if(st.hn>2&&(st.h0||0)/st.hn>.6)return'Лови мить, коли кільце стискається: тоді долітає лише половина удару.';
  return'Одна нова справа, і можна пробувати знову: що вища нагорода, то сильніші твої удари.'}
async function lose(){const st=BT;st.over=true;SND.battle(null);$('battle').classList.add('done');if(st.en.mate)mateDone(st,0);else say('Цього разу ворог сильніший. '+loseTip(st));$('battle').classList.add('busy');if(st.fm){st.fm=null;await show(st,'move','formEnd',{})}await show(st,'lose');if(BT===st)buttons()}
Object.assign(ICO,{
 seed:'<path class="f" d="M16 30c-6 0-10-4-10-9 0-4 4-7 10-7s10 3 10 7c0 5-4 9-10 9z"/><path class="f" d="M16 14c0-6 4-10 11-11 0 7-4 11-11 11z"/><path d="M16 14c0-3-3-7-8-7 0 4 3 7 8 7zM12 21c1 3 2 4 4 5"/>',
 play:'<path class="f" d="M9 5l18 11L9 27z"/>',
 b_calm:'<path class="f" d="M20 3a9 9 0 1 0 6 13A9 9 0 0 1 20 3z"/><path d="M2 23c3-3 5-3 7 0s4 3 7 0 4-3 7 0 4 3 7 0M6 29c3-2 4-2 6 0s4 2 7 0 4-2 7 0"/>',
 b_power:'<path class="f" d="M6 12c0-3 4-4 5-2 0-4 5-5 6-2 1-3 6-2 6 2 3-2 6 0 5 4l-2 8c-1 4-4 7-9 7s-9-3-10-8z"/><path d="M11 10v5M17 8v7M23 10v5M6 16c4-2 8-1 9 1s-1 5-4 5"/>',
 b_flow:'<path class="g" d="M3 12h17a5 5 0 1 0-5-6"/><path d="M3 12h17a5 5 0 1 0-5-6M2 18h23a4 4 0 1 1-4 5M5 24h9a3 3 0 1 1-3 4"/>',
 b_guard:'<path class="f" d="M16 2l12 4v9c0 8-5 12-12 15C9 27 4 23 4 15V6z"/><path d="M16 25V13M16 19c-5 0-7-3-7-7 5 0 7 3 7 7zM16 16c0-4 2-6 7-7 0 5-2 7-7 7z"/>',
 b_awake:'<path class="f" d="M16 13C11 9 12 3 16 1c4 2 5 8 0 12zM19 16c4-5 10-4 12 0-2 4-8 5-12 0zM13 16C9 11 3 12 1 16c2 4 8 5 12 0zM16 19c5 4 4 10 0 12-4-2-5-8 0-12z"/><circle class="f" cx="16" cy="16" r="4"/><path d="M7 7l4 4M25 7l-4 4M7 25l4-4M25 25l-4-4"/>',
 b_doubt:'<path class="f" d="M4 4h24v18H16l-7 7v-7H4z"/><path d="M12.500 10c0-5 7-4.500 7 0 0 3-3.500 2.500-3.500 5.500M16 19v.5"/>',
 b_swap:'<circle class="f" cx="10" cy="8" r="4"/><path class="f" d="M3 26c0-7 2-11 7-11 3 0 5 2 6 5"/><path class="g" d="M22 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM17 28c0-8 2-12 6-12 5 0 6 5 6 12z"/><path d="M22 5a4 4 0 1 1 0 8 4 4 0 0 1 0-8M17 28c0-8 2-12 6-12 5 0 6 5 6 12zM10 21h9M16 18l3 3-3 3"/>',
 b_fcalm:'<circle class="f" cx="16" cy="9" r="4"/><path class="f" d="M16 14c4 0 6 3 6 7l7 3c-3 4-8 5-13 5s-10-1-13-5l7-3c0-4 2-7 6-7z"/><path d="M5 5l2 3M27 5l-2 3M2 13h4M26 13h4"/>',
 b_fist:'<path class="f" d="M8 3h16l-1 9c2 1 3 3 2 6-1 4-4 6-9 6s-9-3-9-7c0-2 0-4 2-5z"/><path d="M9 12h14M12 17v4M16 17v5M20 17v4M3 24l3 2M29 24l-3 2M9 29h14"/>',
 b_charge:'<circle class="f" cx="16" cy="16" r="6"/><path d="M2 2l7 7M9 4v5H4M30 2l-7 7M23 4v5h5M2 30l7-7M9 28v-5H4M30 30l-7-7M23 28v-5h5"/>',
 b_fpower:'<circle class="f" cx="19" cy="6" r="4"/><path class="f" d="M10 14c3-3 15-3 18 0l1 9h-4l1 7H12l1-7H9z"/><circle class="f" cx="5" cy="22" r="2"/><path d="M5 25v5M3 27h4M15 14l1 6M23 14l-1 6"/>',
 b_rush:'<path class="f" d="M3 27C8 16 16 8 28 3 22 14 14 22 3 27z"/><path d="M2 17c4-6 9-11 15-14M15 30c6-3 11-8 14-14M4 9l5-5M23 29l6-6"/>',
 b_pause:'<path class="f" d="M7 3h18v4c0 5-4 7-6 9 2 2 6 4 6 9v4H7v-4c0-5 4-7 6-9-2-2-6-4-6-9z"/><path d="M5 3h22M5 29h22M13 11h6M16 21v4"/>',
 b_fflow:'<circle class="f" cx="22" cy="6" r="3.500"/><path class="f" d="M20 11l-7 5 6 4-3 9M13 16l-6-2M19 20l7 2"/><path d="M22 12l6 4M20 11l-7 5 6 4-3 9M2 8h9M1 20h8M4 26h7"/>',
 b_cocoon:'<path class="f" d="M16 2c7 4 9 9 9 14s-2 10-9 14C9 26 7 21 7 16S9 6 16 2z"/><path d="M8 11c5 3 11 3 16 0M7 17c6 3 12 3 18 0M9 23c5 2 9 2 14 0M16 2c-2-1-3 0-5-1"/>',
 b_counter:'<path class="f" d="M12 4l9 3v7c0 6-4 10-9 12-5-2-9-6-9-12V7z"/><path d="M17 15h12M25 10l5 5-5 5M8 12l4 4 4-7"/>',
 b_fguard:'<path class="f" d="M4 30V12l3-3V4h4v3h3V4h4v3h3V4h4v5l3 3v18H19v-6a3 3 0 0 0-6 0v6z"/><path d="M4 14h24M9 19v3M23 19v3"/>',
 b_bloom:'<path class="f" d="M16 17C9 17 6 12 7 6c4 0 6 1 9 4 3-3 5-4 9-4 1 6-2 11-9 11z"/><path class="f" d="M16 17c-3-5-3-10 0-15 3 5 3 10 0 15z"/><path d="M16 17v13M16 25c-3 0-6-1-8-4M16 27c4 0 6-2 8-5"/>',
 b_call:'<path class="f" d="M16 2c7 2 10 8 9 15l3 11-6-3-3 5-3-4-3 4-3-5-6 3 3-11C6 10 9 4 16 2z"/><circle cx="12.500" cy="13" r="1.500"/><circle cx="19.500" cy="13" r="1.500"/><path d="M13 19c2 1 4 1 6 0"/>',
 b_fawake:'<path class="f" d="M16 2l3 6 7-2-2 7 6 3-6 3 2 7-7-2-3 6-3-6-7 2 2-7-6-3 6-3-2-7 7 2z"/><path d="M9 16c2-4 4-5 7-5s5 1 7 5c-2 4-4 5-7 5s-5-1-7-5z"/><circle cx="16" cy="16" r="1.800"/>',
 quill:'<path class="f" d="M29 3C17 4 8 11 7 22l3 3C21 24 28 15 29 3z"/><path d="M3 30L18 14M12 21h7M15 16h8"/>',
 poster:'<path class="f" d="M6 3h20v24l-3 2-3-2-4 2-4-2-3 2-3-2z"/><path d="M10 8h12M11 24h10"/><circle cx="16" cy="14.5" r="3"/><path d="M11 21c1-3 3-4 5-4s4 1 5 4"/>',
 quest:'<path class="f" d="M7 4h18a3 3 0 0 1 3 3v2h-6v16a4 4 0 0 1-4 4H7a3 3 0 0 0 3-3V8a4 4 0 0 0-3-4z"/><path d="M13 11h6M13 16h6M13 21h4M4 25h11"/>',
 sea:'<circle class="f" cx="16" cy="16" r="8"/><circle cx="16" cy="16" r="2.5"/><path d="M16 2v11M16 19v11M2 16h11M19 16h11M6 6l8 8M18 18l8 8M26 6l-8 8M14 18l-8 8"/>',
 people:'<path class="g" d="M23 6a4 4 0 1 1 0 8M22 17c5 0 7 4 7 9h-5"/><circle class="f" cx="12" cy="10" r="5"/><path class="f" d="M2 28c0-7 4-11 10-11s10 4 10 11z"/>',
 power:'<path class="f" d="M16 9c-7-4-13 1-12 9s6 12 12 11c6 1 11-3 12-11S23 5 16 9z"/><path d="M16 9c0-3 1-5 4-6M11 18l3 3 3-6 3 6 3-3"/>',
 isle:'<path class="f" d="M2 27c3-5 8-7 14-7s11 2 14 7z"/><path d="M16 20c-1-5 0-9 2-12M18 8c-4-3-8-2-10 1M18 8c4-3 8-1 9 2M18 8c-2 1-4 4-4 6M18 8c3 1 5 4 5 7"/>',
 bounty:'<path class="f" d="M16 3l3.5 7.5 8.500 1-6.300 5.700 1.700 8.300L16 21.500 8.600 25.500l1.700-8.300L4 11.500l8.500-1z"/>',
 coin:'<circle class="f" cx="16" cy="16" r="12"/><circle cx="16" cy="16" r="8"/><path d="M13 20v-8h3.500a2.500 2.500 0 0 1 0 5H13M13 17h6"/>',
 pearl:'<circle class="f" cx="16" cy="16" r="11"/><path d="M10 14c1-3 3-4.500 5.500-5"/>',
 paper:'<path class="f" d="M4 6h19v20H6a2 2 0 0 1-2-2z"/><path d="M23 12h5v12a2 2 0 0 1-4 0M8 11h11M8 16h5M8 21h5M16 16h3v5h-3z"/>',
 shell:'<path class="f" d="M27 17c0 6-5 11-12 11C8 28 4 24 4 18S9 7 16 7c5 0 8 3 8 7s-3 6-7 6-5-2-5-5 2-4 4-4"/><path d="M24 14l5-4M27 17l3 1M16 7l1-4"/>',
 swords:'<path class="f" d="M27 4c-2 8-6 13-13 17l-3-3C18 14 23 10 27 4zM5 4c2 8 6 13 13 17l3-3C14 14 9 10 5 4z"/><path d="M8 18l7 7M24 18l-7 7M11 22l-5 6M21 22l5 6"/>',
 chest:'<path class="f" d="M4 14h24v13H4z"/><path class="f" d="M4 14c0-6 3-9 7-9h10c4 0 7 3 7 9"/><path d="M4 18h24M14 15h4v6h-4z"/>',
 lock:'<path class="f" d="M6 14h20v14H6z"/><path d="M10 14v-4a6 6 0 0 1 12 0v4M16 19v4"/>',
 flame:'<path class="f" d="M16 3c1 6 8 8 8 16a8 8 0 0 1-16 0c0-4 2-5 3-8 2 1 3 2 3 4 2-3 3-7 2-12z"/><path d="M16 27a4 4 0 0 1-4-4c0-3 3-4 4-7 1 3 4 4 4 7a4 4 0 0 1-4 4z"/>',
 boat:'<path class="f" d="M4 20h24l-4 8H8z"/><path class="f" d="M17 4c6 3 8 7 8 12h-8zM14 7v9H7c1-4 3-7 7-9z"/>',
 candle:'<path class="f" d="M11 14h10v15H11z"/><path d="M16 14v-3M13 18v4"/><path class="f" d="M16 2c3 3 4 5 4 6a4 4 0 0 1-8 0c0-1 1-3 4-6z"/>',
 book:'<path class="f" d="M16 8C12 5 8 5 3 6v19c5-1 9-1 13 2 4-3 8-3 13-2V6c-5-1-9-1-13 2z"/><path d="M16 8v19"/>',
 crownI:'<path class="f" d="M4 25L2 9l8 6 6-11 6 11 8-6-2 16z"/><path d="M5 29h22"/>',
 heart:'<path class="f" d="M16 28C6 21 3 16 3 11a6 6 0 0 1 13-3 6 6 0 0 1 13 3c0 5-3 10-13 17z"/>',
 map:'<path class="f" d="M3 7l8-3 10 3 8-3v21l-8 3-10-3-8 3z"/><path d="M11 4v21M21 7v21M14 14l4 4M18 14l-4 4"/>',
 gift:'<path class="f" d="M4 12h24v5H4zM6 17h20v12H6z"/><path d="M16 12v17M16 12c-6 0-8-8-3-8 3 0 3 5 3 8zM16 12c6 0 8-8 3-8-3 0-3 5-3 8z"/>',
 anchorI:'<circle cx="16" cy="6" r="3"/><path d="M16 9v19M10 13h12M4 19c1 6 6 9 12 9s11-3 12-9M4 19l-1 4M4 19l4 2M28 19l1 4M28 19l-4 2"/>',
 star:'<path class="f" d="M16 3l3.500 8.500 9 .7-6.900 5.900 2.200 8.900L16 22l-7.800 5 2.200-8.900-6.900-5.900 9-.7z"/>',
 dumb:'<path class="f" d="M4 11h4v10H4zM24 11h4v10h-4zM8 8h4v16H8zM20 8h4v16h-4z"/><path d="M12 16h8M1 14v4M31 14v4"/>',
 film:'<path class="f" d="M3 7h26v18H3z"/><path d="M13 11.500l8 4.500-8 4.500z"/>',
 talk:'<path class="f" d="M4 5h24v16H15l-7 6v-6H4z"/><path d="M9 11h14M9 16h9"/>',
 swap:'<path class="f" d="M20 3l8 6-8 6v-4H5V7h15zM12 17l-8 6 8 6v-4h15v-4H12z"/>',
 walk:'<circle class="f" cx="18" cy="5" r="3"/><path d="M18 10l-3 9 5 4v6M15 19l-5 9M16 12l-6 3v5M17 13l5 4 4-1"/>',
 wheel:'<circle class="f" cx="16" cy="16" r="9"/><circle cx="16" cy="16" r="3"/><path d="M16 1v12M16 19v12M1 16h12M19 16h12M5.500 5.500l8 8M18.500 18.500l8 8M26.500 5.500l-8 8M13.500 18.500l-8 8"/>',
 dotsI:'<g fill="currentColor" stroke="none"><circle cx="6.500" cy="16" r="3.200"/><circle cx="16" cy="16" r="3.200"/><circle cx="25.500" cy="16" r="3.200"/></g>',sndI:'<path class="f" d="M4 12h5l7-6v20l-7-6H4z"/><path d="M20.500 11.500c2 2.500 2 6.500 0 9M24.500 8c4 4.500 4 11.500 0 16"/>',muteI:'<path class="f" d="M4 12h5l7-6v20l-7-6H4z"/><path d="M21 12l8 8M29 12l-8 8"/>',
 eyeI:'<path class="f" d="M2 16c5-7 9-10 14-10s9 3 14 10c-5 7-9 10-14 10S7 23 2 16z"/><circle cx="16" cy="16" r="4.500"/><path d="M16 15v2"/>',
 spyI:'<path class="f" d="M2 21l4-3 5 6-4 4zM8 17l7-6 6 7-8 6zM17 9l7-6 7 8-8 6z"/>',
 sunI:'<circle class="f" cx="16" cy="16" r="6.500"/><path d="M16 2v4M16 26v4M2 16h4M26 16h4M6 6l3 3M23 23l3 3M26 6l-3 3M6 26l3-3"/>',
 duskI:'<path class="f" d="M7 21a9 9 0 0 1 18 0z"/><path d="M2 21h28M7 27h18M16 4v4M5 9l3 3M27 9l-3 3"/>',
 moonI:'<path class="f" d="M21 3a13 13 0 1 0 8 20A13 13 0 0 1 21 3z"/><path d="M25 6v5M22.500 8.500h5"/>',
 boltI:'<path class="f" d="M18 2L6 18h8l-3 12L26 12h-9z"/>',
 cloudI:'<path class="f" d="M8 25a6 6 0 0 1-1-12 8 8 0 0 1 15-2 7 7 0 0 1 2 14z"/>',
 upI:'<path class="f" d="M16 5l11 14H5z"/><path d="M8 26h16"/>',dnI:'<path class="f" d="M16 27L5 13h22z"/><path d="M8 6h16"/>',
 warn:'<path class="f" d="M16 3l14 25H2z"/><path d="M16 12v8M16 24v.5"/>',
 check:'<path d="M5 17l7 8L27 7"/>',
 mugI:'<path class="f" d="M6 9h16v19H6z"/><path d="M22 13h5v9h-5M10 14v9M14 14v9M18 14v9M6 9c-2-4 3-6 5-4 2-3 7-2 7 1 3-1 5 1 4 3"/>'});
for(const k in ICO)ICO[k]=ICO[k].replace(/(\.\d)00\b/g,'$1');
/* pictures of artifacts */
const AICO={
 pearl:'<circle class="f" cx="16" cy="15" r="8"/><path d="M12 13c1-2 2-3 4-3M4 23c4 6 20 6 24 0-4 1-7 0-9-1M4 23c4 1 7 0 9-1"/>',
 ink:'<path class="f" d="M28 15c0 7-5 12-12 12S4 22 4 16 9 6 15 6c5 0 8 3 8 7s-3 6-6 6-5-2-5-4 1-3 3-3"/><path d="M28 24c2 3 0 5-1 5s-3-2 1-5z"/>',
 spark:'<path class="f" d="M16 2l3 10 10 4-10 4-3 10-3-10-10-4 10-4z"/><path d="M26 4v4M24 6h4M5 24v4M3 26h4"/>',
 tea:'<path class="f" d="M12 9h8v4c5 3 6 6 6 10 0 4-3 6-10 6S6 27 6 23c0-4 1-7 6-10z"/><path d="M11 9h10M13 4h6v5h-6zM9 21h14"/>',
 smoke:'<circle class="f" cx="14" cy="20" r="9"/><path d="M19 12l3-4M22 8c2-3 5-1 7-3M10 18c0-3 2-4 4-4"/>',
 hook:'<circle cx="21" cy="5" r="3"/><path d="M21 8v11a7 7 0 0 1-14 0v-3M7 16l-3 5M7 16l4 4"/><path class="f" d="M4 21l3-6 4 5z"/>',
 compass:'<circle class="f" cx="16" cy="17" r="11"/><path d="M16 6V2M12 2h8M20 12l-2 7-6 3 2-7z"/>',
 anchor:ICO.anchorI,
 tooth:'<path class="f" d="M7 4c6-2 12-2 18 0 1 9-3 18-13 25 3-8 1-14-5-25z"/><path d="M11 8c4-1 7-1 10 0"/>',
 bell:'<path class="f" d="M16 4c6 0 8 5 8 10v6l3 4H5l3-4v-6c0-5 2-10 8-10z"/><path d="M13 24c0 4 6 4 6 0M16 4V1"/>',
 net:'<path class="f" d="M4 6h24l-5 20H9z"/><path d="M4 6l19 20M28 6L9 26M12 6l13 13M20 6L7 19M6 14h20M8 21h16"/>',
 mirror:'<ellipse class="f" cx="16" cy="12" rx="9" ry="10"/><path d="M12 12l5-5M14 16l6-6M16 22v8M12 30h8"/>',
 heart:'<path class="f" d="M16 28C6 21 3 16 3 11a6 6 0 0 1 13-3 6 6 0 0 1 13 3c0 5-3 10-13 17z"/><path d="M18 9l-5 6h6l-5 7"/>',
 bpearl:'<circle class="f" cx="16" cy="16" r="9"/><path d="M12 13c1-2 3-3 5-3M16 2v3M16 27v3M2 16h3M27 16h3M6 6l2 2M24 24l2 2M26 6l-2 2M8 24l-2 2"/>',
 lantern:'<path class="f" d="M9 11h14l2 13H7z"/><path d="M12 11V7h8v4M16 7V3M7 24h18v4H7zM16 15c3 3 2 6 0 6s-3-3 0-6z"/>',
 scale:'<path class="f" d="M16 3c7 3 11 8 11 14 0 6-5 10-11 12C10 27 5 23 5 17 5 11 9 6 16 3z"/><path d="M16 8c4 2 6 5 6 9M16 14c2 1 3 3 3 5M10 17c0-4 2-7 6-9"/>',
 crown:'<path class="f" d="M4 25L2 9l8 6 6-11 6 11 8-6-2 16z"/><path d="M5 29h22"/><circle cx="16" cy="19" r="2.200"/>',
 nomap:'<path class="f" d="M3 7l8-3 10 3 8-3v21l-8 3-10-3-8 3z"/><path d="M13 13c0-4 6-4 6 0 0 3-3 3-3 5M16 22v.5"/>',
 fang:'<path class="f" d="M19 2L6 18h8l-3 12L26 12h-9z"/>',
 eye:'<path class="f" d="M2 16c5-7 9-10 14-10s9 3 14 10c-5 7-9 10-14 10S7 23 2 16z"/><circle cx="16" cy="16" r="5"/><path d="M16 13v6"/>'};
const svgI=s=>'<svg class="ico" viewBox="0 0 32 32" aria-hidden="true">'+s+'</svg>';
const icEl=(k,cls)=>{const s=document.createElement('span');s.className='ic'+(cls?' '+cls:'');s.innerHTML=ico(k);return s};
document.querySelectorAll('[data-ic]').forEach(i=>i.innerHTML=ico(i.dataset.ic));
/* ================= the interface: six screens, one face for everyone ================= */
const SCR=[['home','Плакат','poster'],['quest','Справи','quest'],['sea','Море','sea'],['people','Люди','people'],['power','Сила','power'],['isle','Острів','isle']];
const SUBS={people:[['crew','Команда'],['rivals','Суперники'],['crowns','П\'ять Корон'],['wanted','Дошка розшуку']],power:[['fruit','Мій плід'],['path','Шлях плоду'],['arms','Стиль бою'],['will','Воля'],['arts','Артефакти'],['book','Усі плоди']]};
const SUBN={people:'crew',power:'fruit'},SCY={};let SCRN='home';
function buildNav(){const n=$('nav');for(const [id,t,ic] of SCR){const b=el('button','nb');b.type='button';b.dataset.go=id;b.append(icEl(ic),el('span',null,t),el('i','nd'));n.append(b)}
  for(const box of document.querySelectorAll('[data-subs]')){const k=box.dataset.subs;for(const [id,t] of SUBS[k]){const b=el('button','sb',t);b.type='button';b.dataset.go=k;b.dataset.gs=id;box.append(b)}}
  $('vShell').append(icEl('shell'));$('hFace').append(faceEl('cap','hf'));navMark()}
function navMark(){document.body.dataset.scr=SCRN;for(const b of document.querySelectorAll('.nb'))b.setAttribute('aria-current',b.dataset.go===SCRN?'page':'false');
  for(const b of document.querySelectorAll('.sb'))b.setAttribute('aria-current',SUBN[b.dataset.go]===b.dataset.gs?'page':'false')}
function go(s,sub,keep){if(!SCR.some(x=>x[0]===s))return;SCY[SCRN+(SUBN[SCRN]||'')]=scrollY;const was=SCRN;SCRN=s;if(sub&&SUBN[s])SUBN[s]=sub;
  for(const [id] of SCR)$('s-'+id).hidden=id!==s;if(SUBS[s])for(const p of $('s-'+s).querySelectorAll('.sub-p'))p.hidden=p.dataset.sub!==SUBN[s];
  navMark();if(!keep)scrollTo(0,was===s&&!sub?0:SCY[s+(SUBN[s]||'')]||0);if(was!==s||sub){const q=$('s-'+s);q.classList.remove('enter');void q.offsetWidth;q.classList.add('enter')}if(s==='sea'){if(world&&world.islands&&world.islands.length)drawMap();mapSee();voyArt()}if(s==='people')zealMarks();if(s==='power')startFruitArt();try{sessionStorage.setItem('scr',s+'/'+(SUBN[s]||''))}catch(e){}}
/* small helpers */
const kfmt=n=>{const a=Math.abs(n),s=n<0?'−':'';return s+(a>=1e9?(a/1e9).toFixed(a%1e9?1:0).replace('.',',')+' млрд':a>=1e6?(a/1e6).toFixed(a>=1e8||a%1e6===0?0:1).replace('.',',')+' млн':a>=1e3?Math.round(a/1e3)+' тис.':String(a))};
const days=n=>n%10===1&&n%100!==11?'день':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'дні':'днів';
const btn=(cls,t,fn,ic)=>{const b=el('button',cls);b.type='button';if(ic)b.append(icEl(ic));b.append(document.createTextNode(t));if(fn)b.addEventListener('click',fn);return b};
const chipEl=(t,c)=>el('span','chp '+(c||''),t);
const barEl=(p,c)=>{const b=el('div','bar '+(c||'')),i=el('i');i.style.width=Math.max(0,Math.min(100,p))+'%';b.append(i);return b};
const hd3=(ic,t)=>{const h=el('h3');if(ic)h.append(icEl(ic));h.append(document.createTextNode(t));return h};
const more=(t,...k)=>{const d=el('details','more');d.append(el('summary',null,t),...k);return d};
// the same, but it stays open when the page is drawn anew
const OPENED={},moreK=(id,t,...k)=>{const d=more(t,...k);d.open=!!OPENED[id];d.addEventListener('toggle',()=>{OPENED[id]=d.open});return d};
const THIC={YouTube:['film','#6b3fe0'],'P2P':['swap','#17956a'],'Спорт':['dumb','#d9662a'],'Мови':['talk','#1f86d6'],'Журнал':['quest','#8a6a3a'],'Навчання':['book','#1f86d6'],'Робота':['wheel','#5a6fd8'],'Гроші':['coin','#c98a1a'],'Творчість':['spark','#b04ad0'],'Дім':['isle','#c8642f'],'Здоров\'я':['heart','#d0405a'],'Люди':['people','#e07a3a'],'Читання':['book','#3f8a6a']};
const thIc=th=>{const q=THIC[th]||['star','#8a93a8'],s=icEl(q[0],'th');s.style.setProperty('--c',q[1]);s.title=th;return s};
const DK=[[/^Переміг/,'swords','#c8261f'],[/підтяг|віджим|трену|планк|розтяж|брус|пробіж|присід|спорт/i,'dumb','#d9662a'],[/англ/i,'talk','#1f86d6'],[/p2p|угод|спред|прибут|2FA/i,'swap','#17956a'],[/відео|shorts|сері[юїя]|прев|канал|сценар|анім|CTR|назв/i,'film','#6b3fe0'],[/прогул|бабус|бабц|читан|книг/i,'heart','#c0508a'],[/сторін|навч|урок|курс|вивч/i,'book','#1f86d6'],[/готу[йв]|приготу|страв|звари|спекл|рецепт/i,'mugI','#c8642f'],[/прибир|полагод|вдома|ремонт/i,'isle','#c8642f'],[/подзвон|друз|родин|допом/i,'people','#e07a3a'],[/грош|витрат|борг|заощад/i,'coin','#c98a1a'],[/малю|музик|пісн|вірш|творч/i,'spark','#b04ad0']];
const deedIc=e=>{if((+e.amount||0)<0)return['warn','#8a2b2b'];const q=DK.find(k=>k[0].test(e.title||''));return q?[q[1],q[2]]:['star','#c98a1a']};
const byNew=()=>[...entries].sort((a,b)=>(b.at||'').localeCompare(a.at||''));
const isToday=e=>e.at&&dKey(new Date(e.at))===dKey(new Date());
/* today's errands of the islanders, with a mark for those already done */
function npcDone(name){const w=String(name||'').split(/\s+/).find(x=>NM[x])||'',st=w.slice(0,Math.max(3,Math.min(4,w.length-1)));return entries.some(e=>isToday(e)&&(+e.amount||0)>0&&(e.npc===w||(st&&/завдання/i.test((e.title||'')+' '+(e.reason||''))&&((e.title||'')+' '+(e.reason||'')).includes(st))))}
function todayTasks(){if(!world||!world.islands||!world.taskPool)return[];const P=pos(),L=[];world.islands.forEach((s,i)=>{if(i>P.c)return;(s.npcs||[]).forEach((q,j)=>{const t=npcTask(i,j);if(t)L.push({name:q.name,who:q.who,isl:s.name,i,t:t.t,theme:t.theme,r:t.reward,k:t.k,b:t.r,done:npcDone(q.name)})})});return L}
/* three errands stand in view: one for the body, one for the mind, one for the soul. On working days the light ones, at the weekend the bigger ones;
   what helps the plan of the week goes first. The rest waits under a button */
const TRIO=[['sport','health'],['study','lang','p2p','work','money','create','read'],['people','home','health','create','read']];
function dayThree(L){const wd=new Date().getDay(),big=wd===0||wd===6,tk=todayKey(),P=world&&world.plan,run=P&&dNum(tk)>=dNum(P.from)&&dNum(tk)<=dNum(P.to)?P.items||[]:[],want=new Set(run.map(pli).filter(i=>i!=='star')),out=[],key=q=>String(q.k||'').replace(/^z/,'');
  const pick=(C,g)=>{let D=C.filter(q=>q.done);if(!D.length){D=C.filter(q=>want.has(pli({label:q.t})));if(!D.length)D=C;const K=[...new Set(D.map(key))],k=g?K[hashS(tk+':'+g)%K.length]:TRIO[0].find(x=>K.includes(x));D=D.filter(q=>key(q)===k)}return D.reduce((a,q)=>(big?q.b>a.b:q.b<a.b)?q:a)};
  TRIO.forEach((G,g)=>{const C=L.filter(q=>G.includes(key(q))&&!out.includes(q));if(C.length)out.push(pick(C,g))});
  while(out.length<3){const C=L.filter(q=>!out.includes(q));if(!C.length)break;const F=C.filter(q=>!out.some(o=>key(o)===key(q)));out.push(pick(F.length?F:C,out.length+3))}return out}
function taskRow(q){const r=el('li','tk'+(q.done?' done':''));r.append(faceEl(npcLook(q.name),'tf',q.done&&FACES_J.has(npcLook(q.name))?'j':'',''));const b=el('div','tb');b.append(el('b',null,q.t),el('span',null,q.name+' · '+q.isl));r.append(b,thIc(q.theme),el('strong','am','+'+kfmt(q.r)));if(q.done)r.append(icEl('check','ck'));else if(deskOn()&&!q.off){r.classList.add('can');r.append(deskHit('npc:'+npcKey(q.name),'Позначити зробленим: '+q.t))}return r}
const FACES_J=new Set('cap marta luka vereta yarema sonya orest taras illia zlata bruno nika arystarkh'.split(' '));
let logAll=false;
function renderLog(){const list=byNew(),ol=$('log');ol.textContent='';if(!list.length)ol.append(el('li','empty','Записів ще немає. Розкажи Claude про своє перше досягнення.'));
  let last='';const cut=logAll?list:list.slice(0,6);
  for(const e of cut){const k=e.at?dKey(new Date(e.at)):'';if(k!==last){last=k;const sum=list.filter(z=>z.at&&dKey(new Date(z.at))===k).reduce((s,z)=>s+(+z.amount||0),0),d=el('li','day');d.append(el('span',null,k===dKey(new Date())?'Сьогодні':e.at?new Date(e.at).toLocaleDateString('uk-UA',{day:'numeric',month:'long'}):''),el('b',sum<0?'down':'',sign(sum)));ol.append(d)}
    const li=el('li','en'),de=el('details'),su=el('summary'),q=deedIc(e),i=icEl(q[0],'th');i.style.setProperty('--c',q[1]);su.append(i,el('b',null,e.title||''),el('strong','am '+((+e.amount)>=0?'up':'down'),sign(+e.amount||0)));de.append(su);if(e.reason)de.append(el('p',null,e.reason));if(e.off)de.append(el('p','mu','Не зараховано '+fmt(e.off-e.amount)+' беллі: гра рахує лише записи з журналу, кожну картку один раз.'));li.append(de);ol.append(li)}
  const m=$('logMore');m.hidden=list.length<=6;m.textContent=logAll?'Згорнути':'Показати всі ('+list.length+')';
  $('sCount').textContent=entries.length;const max=entries.reduce((m,e)=>Math.max(m,+e.amount||0),0);$('sUp').textContent=max?'+'+kfmt(max):'—';
  const td=entries.filter(isToday).reduce((s,e)=>s+(+e.amount||0),0);$('sDay').textContent=td?(td>0?'+':'')+kfmt(td):'—'}
$('logMore').addEventListener('click',()=>{logAll=!logAll;renderLog()});
/* the wanted poster and everything that follows the bounty */
function render(){
  $('name').textContent=poster.name||'Невідомий';$('epi').textContent=poster.epithet?'«'+poster.epithet+'»':'';
  document.querySelector('#poster .sub').textContent=poster.she?'ЖИВОЮ ЧИ МЕРТВОЮ':'ЖИВИМ ЧИ МЕРТВИМ';
  const ph=$('photo');
  if(poster.photoId){let img=ph.querySelector('img');if(!img){ph.textContent='';img=document.createElement('img');img.alt='Фото на плакаті';ph.append(img)}const u='/_blob/'+encodeURIComponent(poster.photoId);if(!img.src.endsWith(u))img.src=u}
  $('btnLook').hidden=$('btnShape').hidden=!poster.look;$('btnDesk').hidden=!deskOn();{const h=$('hFace'),u=faceSrc('cap');if(h.dataset.u!==u){h.dataset.u=u;h.textContent='';h.append(faceEl('cap','hf'))}}{const l=$('rivLead'),t=tell(l.textContent);if(t!==l.textContent)l.textContent=t}
  total=entries.reduce((s,e)=>s+(+e.amount||0),0);
  if(shown!==null&&shown!==total){const b=$('bounty');b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump');$('stamp').hidden=false}
  shown=total;if(!DEED)$('amt').textContent=fmt(Math.max(0,total));
  let r=RANKS[0][1];for(const[k,v]of RANKS)if(total>=k)r=v;$('rank').textContent=r;
  $('hName').textContent=poster.epithet||poster.name||'Капітан';$('hRank').textContent=r;$('hBounty').textContent=fmt(Math.max(0,total));
  const fr=poster.fruit;$('fruit').hidden=!fr;$('ptag').textContent=fr&&fr.name?'Сила: '+fr.name:'';
  if(fr){$('frN').textContent=fr.name||'';$('frD').textContent=fr.desc||'';$('frW').textContent=fr.weakness?'Слабкість: '+fr.weakness:'';{const t=frTr(),e=$('frT');e.hidden=!t.n;e.textContent='';if(t.n)e.append(el('b',null,'Вдача: «'+t.n+'». '),t.t)}$('frType').textContent=(fr.type||'')+(fr.tier?' · '+fr.tier:'');
    const kt=FRD()&&FRD().kit,fh=$('frH');if(fh){fh.textContent='';fh.append(kt?heartEl(kt.id):omHeart(),elmOwn())}
    const fa=$('frA');fa.textContent='';
    (kt?FRU.powers(kt.id,powM()):fr.abilities||[]).forEach((ab,i)=>{const open=total>=(+ab.unlock||0),li=el('li','ab'+(open?'':' lock')+(ab.ult?' ult':''));li.append(icEl(open?ab.ico||ab.id||ABIL[i]||'ult':'lock','big'));const d=el('div');d.append(el('b',null,ab.name||''),el('p',null,(kt?ab.about:ab.desc)||''));const ru=kt?ab.rule:omRule(ab.id||ABIL[i],powM());if(ru)d.append(rulEl(ru));const bl=brLine(ab.id||ABIL[i]);if(bl)d.append(bl);
      if(!open)d.append(el('span','k','Відкриється з нагородою '+fmt(+ab.unlock||0)),barEl(total/(+ab.unlock||1)*100));else{const bt=btn('mini','Показати в бою');bt.dataset.demo=i;d.append(bt)}li.append(d);fa.append(li)});renderFruitBook();startFruitArt()}renderPath();renderArms();
  const wl=(world&&world.will)||[],wo=$('willL');wo.textContent='';const WI={sense:'veil',steel:'steel',captain:'captain'};
  for(const wv of wl){const open=total>=(+wv.unlock||0),li=el('li','ab will'+(open?'':' lock'));li.append(icEl(WI[wv.id]||'ult','big'));const d=el('div');d.append(el('b',null,wv.name),el('p',null,wv.desc||''),el('span','k',open?'Пробуджено':'Пробудиться з нагородою '+fmt(+wv.unlock||0)),willTrainEl(wv.id));li.append(d);wo.append(li)}
  renderLog();renderWorld();renderDeck();renderCrowns();renderHome();renderWanted();shellRing();introText();maybeSea();if(VOY&&VOY.refresh)VOY.refresh()}
/* ---------- the map ---------- */
/* ---------- the island you look at ---------- */
function perRow(id,name,text,cls,ex){const r=el('li','pr '+(cls||''));r.append(faceEl(id,'tf',ex||'',''));const b=el('div','tb');b.append(el('b',null,name));if(text)b.append(el('span',null,text));r.append(b);return r}
function renderPanel(P){
  if(typeof sel==='string'){const n=+sel.slice(1),k=sel[0];(k==='g'?gatePanel:k==='f'?fortPanel:k==='d'?wellPanel:k==='h'?homePanel:k==='w'?wildPanel:k==='r'?rivalPanel:k==='o'?otherPanel:k==='p'?placePanel:crownPanel)(n);return}
  const isl=world.islands,i=Math.min(sel,isl.length-1),s=isl[i],st=stateOf(i,P),pn=$('panel');pn.textContent='';
  if(st==='fog'){pn.append(el('h3',null,'Острів у тумані'),el('p','st',opensAt(+s.unlock||0)),el('p',null,walled(+s.unlock||0)?'Твоє ім\'я вже чули й тут, але між вами стоїть Хребет Світу.':'Що тут чекає, поки ніхто не знає. Пливи далі, і туман розсіється.'));return}
  pn.append(el('h3',null,s.name),el('p','st',st==='here'?'Ти тут':st==='past'?'Ти тут уже був':'Наступна ціль: ще '+fmt((+s.unlock||0)-total)+' беллі'));
  if(s.desc)pn.append(el('p',null,s.desc));
  pn.append(sailBtn('i:'+i));
  if(s.npcs&&s.npcs.length){const pool=world.taskPool,ul=el('ul','tks');pn.append(el('h4',null,pool?'Завдання на сьогодні':'Побічні завдання'));
    s.npcs.forEach((q,j)=>{const tk=pool?npcTask(i,j):null,li=taskRow({name:q.name,isl:q.who||s.name,t:tk?tk.t:q.task||'',theme:tk?tk.theme:'',r:tk?tk.reward:0,done:npcDone(q.name),off:!tk||i>P.c});if(!tk)li.querySelector('.am').textContent=q.reward||'';ul.append(li)});pn.append(ul)}
  for(const c of (world.crew||[]).filter(c=>c.island===s.id)){pn.append(el('h4',null,c.joined?'Звідси твій товариш':'Хто тут живе'));const ul=el('ul','tks');ul.append(perRow(lookId(c.id),c.name,c.role+(c.joined?'. Уже в команді.':'. Щоб завербувати: '+c.quest)));pn.append(ul);if(!c.joined&&i<=P.c)pn.append(deskBtn('crew:'+c.id,'Прохання виконано'))}
  if(s.boss){pn.append(el('h4',null,s.boss.defeated?'Переможений ворог':'Ворог острова'));const ul=el('ul','tks'),li=perRow(faceOf(lookOf(s.boss)),s.boss.name,(s.boss.desc||'')+(s.boss.defeated?'':' Як перемогти: '+(s.boss.how||'')),'boss'+(s.boss.defeated?' beat':''));ul.append(li);pn.append(ul);
    if(!s.boss.defeated&&(st==='here'||st==='past')){const bt=btn('fight',s.boss.challengeDone?'Фінальний бій':'Тренувальний бій',null,'swords');bt.dataset.boss=i;pn.append(elmRow({...s.boss,title:'Ворог острова '+s.name})||'',bt);if(!s.boss.challengeDone)pn.append(deskBtn('boss:'+s.id,'Випробування виконано'))}}
  if(st==='here'||st==='past'){pn.append(el('h4',null,'Скриня острова'));if(inv.isl&&inv.isl[s.id])pn.append(el('p','mu','✓ Скриню вже відкрито.'));else pn.append(btn('chestb','Відкрити скриню',()=>openChest('isl',i),'chest'));
    const tr=treasureOf(i),got=inv.treas&&inv.treas[s.id];pn.append(el('h4',null,'Схований скарб'),el('p',null,got?'✓ Знайдено: '+ART[tr.art].n+' і '+tr.pearls+' перлин.':'Відкриється за особливе досягнення: '+tr.how+'. Усередині '+RAR[ART[tr.art].r].n.toLowerCase()+' артефакт і '+tr.pearls+' перлин. Розкажи Claude, коли зробиш.'));if(!got)pn.append(deskBtn('treas:'+s.id,'Зроблено'))}
  const ul=el('ul','dotl'),sx=STONES.find(x=>x.isl===s.id),fx=FF.find(f=>f.isl===s.id),op=inv.isl&&inv.isl[s.id];
  for(const a of s.activities||[])ul.append(el('li',null,a));
  if(ul.childNodes.length)pn.append(more('Що тут можна робити',ul));
  const u2=el('ul','dotl');u2.append(el('li',null,'Скриня: золото, перлини й артефакт '+(i>=10?'(шанс на легендарний)':i>=5?'(шанс на епічний)':'')+(op?' · забрано':'')));if(fx)u2.append(el('li',null,op?'Плід: '+FFid[fx.id].name+' · знайдено':'Таємничий плід у скрині'));if(sx)u2.append(el('li',null,op||(inv.stones&&inv.stones[sx.id])?'Давній камінь · знайдено':'Давній камінь з написом'));if(s.reward)u2.append(el('li',null,'Знахідка острова: '+s.reward));pn.append(more('Що сховано на острові',u2))}
function crownPanel(i){const k=world.crowns[i],pn=$('panel');pn.textContent='';const open=reach()>=(+k.unlock||0);
  pn.append(el('h3',null,k.domain),el('p','st',open?'Володіння: '+k.name:'Володіння невідомої Корони'));const f=faceEl(k.id,'wide'+(open?'':' sil'));pn.append(f);
  {const sx=STONES.find(x=>x.crown===k.id);if(sx)pn.append(el('p','st',(inv.stones&&inv.stones[sx.id])?'ᚱ Давній камінь Корони вже твій':'ᚱ Корона тримає давній камінь. Переможи її в бою, щоб забрати'))}
  pn.append(el('p',null,open?k.look:'Над цими водами висить корона з хмар. '+(walled(+k.unlock||0)?'Щоб дізнатися, хто тут править, треба пройти крізь Хребет Світу.':'Хто тут править, дізнаєшся з нагородою '+fmt(+k.unlock||0)+'.')),sailBtn('c:'+i,open?'Плисти до Корони':'Підплисти ближче'));
  if(open){pn.append(el('h4',null,'Плід'),el('p',null,k.fruit.name+'. '+k.fruit.desc));if(k.abilities){const ul=el('ul','dotl');for(const a of k.abilities){const li=el('li',null,a.n+': '+a.d),r=foeRule(k.fruit.name,a.n);if(r)li.append(r);ul.append(li)}pn.append(more('Здібності',ul))}pn.append(el('h4',null,'Випробування'),el('p',null,k.how));if(!k.defeated&&!k.challengeDone)pn.append(deskBtn('crown:'+k.id,'Випробування виконано'))}}
function placePanel(i){const p=PLACES[i],pn=$('panel');pn.textContent='';const open=reach()>=p.unlock;pn.append(el('h3',null,open?p.name:'Дивний острів'),el('p','st',open?'Особливе місце':'Відкриється з нагородою '+fmt(p.unlock)),el('p',null,open?p.desc:'Компас біля цього острова крутиться, ніби не може вирішити, котра година.'));pn.append(sailBtn('p:'+i));if(open)pn.append(el('h4',null,'Випробування часу'),el('p',null,p.task),deskBtn('place:'+p.id,'Зроблено'))}
/* ---------- people: one card for everybody ---------- */
function charCard(o){const d=el('article','cc '+(o.cls||'')),t=el('div','ccf'),b=el('div','ccb');t.style.setProperty('--fc',faceCol(o.id));t.append(faceEl(o.id,'full'+(o.sil?' sil':''),o.ex||'',''));
  if(o.tag)t.append(el('span','tag '+(o.tagc||''),o.tag));if(o.sil)t.append(el('span','qm','?'));else t.append(posterChip(o.id,o.stamp));if(o.stamp)t.append(el('span','stp',o.stamp));
  b.append(el('h4','n',o.name));if(o.role)b.append(el('div','ro',o.role));if(o.bn){const n=el('div','bn');n.append(icEl('bounty'),document.createTextNode(o.bn));b.append(n)}
  d.append(t,b);d.b=b;return d}
const silRow=(id,t,s)=>{const r=el('div','sl');r.append(faceEl(id,'tf sil'));const b=el('div','tb');b.append(el('b',null,t),el('span',null,s));r.append(b);return r};
const qBox=(h,t)=>{const q=el('div','qst');q.append(el('b',null,h),el('span',null,t));return q};
function renderCrew(P){
  const crew=world.crew||[],box=$('cards');box.textContent='';const joined=crew.filter(c=>c.joined).length;
  $('crewNote').textContent=tell('У команді '+joined+' з '+crew.length+'. Друзі живуть на островах: допливи туди, виконай їхнє завдання в житті й розкажи Claude, і вони зійдуть на борт. У бою ти сам обираєш, кого покликати, і кожен прихід друга піднімає дух: +'+pct(MATES.SPIRIT)+' до твоєї сили до кінця бою. Справа, яку друг любить, дає йому натхнення до кінця наступного дня: у бою він на чверть сильніший і не втомлюється.');
  const idx=id=>world.islands.findIndex(s=>s.id===id),L=crew.map(c=>{const i=idx(c.island),st=i<0?'fog':stateOf(i,P);return{c,i,st,reached:st==='past'||st==='here'}}),far=el('div','sils');
  L.sort((a,b)=>(b.c.joined?2:b.reached?1:0)-(a.c.joined?2:a.reached?1:0)||a.i-b.i);
  for(const {c,i,st,reached} of L){
    if(!c.joined&&!reached){far.append(silRow(c.id,st==='next'?c.role:'???',st==='next'?'Чекає на острові «'+world.islands[i].name+'»':'Десь за '+fmt(+(world.islands[i]||{}).unlock||0)+' беллі'));continue}
    const cf=crewFruit(c),rr=relOf(c.id),hurt=rr&&rr.v<0,lv=c.joined?bondLv(c.id):0,sad=c.joined&&/тиждень/.test(bondMood(c.id));
    const d=charCard({id:c.id,ex:c.joined?(sad?'s':'j'):hurt?'s':'',cls:c.joined?'join':'open',name:c.name,role:c.role,tag:c.joined?'У команді':hurt?'Ображається':'Можна завербувати',tagc:c.joined?'g':hurt?'r':'v',bn:c.joined?fmt(mateSum(c)):''}),b=d.b;
    if(!c.joined)b.append(qBox('Щоб приєднати',c.quest||''),deskBtn('crew:'+c.id,'Прохання виконано'));
    if(hurt)b.append(el('p','warn','Тримає образу: '+rr.why+'. Помиритися можна, якщо перемогти в бою помсти й простягнути руку.'));
    const ab=[];if(c.story||c.desc)ab.push(el('p',null,c.joined?c.story||c.desc:c.desc||c.story));if(c.aspect)ab.push(el('p',null,'Стиль бою: '+c.aspect+'.'));if(c.dream)ab.push(el('p',null,'Мрія: '+c.dream));
    if(c.joined)b.append(bondPanel(c));
    if(ab.length)b.append(more('Хто це',...ab));
    if(cf){const f=[el('p',null,cf.name+' ('+cf.tier+'). '+cf.desc)],fl=MATES.has(cf.name)?mateList(cf.name,{id:c.id,m:mateM(null,c,cf),open:1,...(c.joined?{need:CFNEED,lv}:{})}):fabList(cf,c.joined?{need:CFNEED,lv}:null);if(fl){fl.open=true;f.push(fl)}b.append(elmTag(more(cf.name,...f),elmMate(c)))}else{const o=mateOwn(c);if(o)b.append(elmTag(more('Що робить у бою',o),elmMate(c)))}
    if(!c.joined&&!rr)b.append(btn('mini gh','Відмовити',async()=>{if(!(await ask('Відмовити: '+c.name+'? Таке не забувають: може бути помста або союз із твоїми ворогами.')))return;saveInv(n=>setRel(n,c.id,{v:-2,why:'Ти відмовив у місці на кораблі'})).then(render)}));
    if(c.joined&&!cf){const own=Object.keys(inv.fruits||{}).filter(k=>inv.fruits[k]);if(own.length){const sl=document.createElement('select');sl.setAttribute('aria-label','Який плід віддати');for(const k of own){const o=document.createElement('option');o.value=k;o.textContent=FFid[k].name+' ('+FFid[k].tier+')'+(elmFr(FFid[k])?' · '+ELM.E[elmFr(FFid[k])].n:'');sl.append(o)}
      const r=el('div','row');r.append(sl,btn('mini','Віддати плід',async()=>{const k=sl.value;if(!(await ask('Віддати '+FFid[k].name+' для '+c.name+'? Плід з\'їдають один раз, назад не повернути.')))return;saveInv(n=>{delete n.fruits[k];n.given[c.id]=k}).then(render)}));b.append(r)}}
    box.append(d)}
  if(far.childNodes.length){box.append(el('h3','sech','Чекають попереду'),far)}if(SCRN==='people')zealMarks()}
function renderRivals(){
  const box=$('rivals');box.textContent='';const far=el('div','sils'),R=(world.rivals||[]).map((r,i)=>({r,i,open:total>=(+r.unlock||0)}));
  const card=({r,i})=>{const adm=r.rank==='admiral',dch=r.id==='damir3'&&inv.choices&&inv.choices.damir,rl=relOf(relKey(r.id));
    const foe=!!(rl&&rl.v<0),ally=!!r.ally&&!foe;
    const d=charCard({id:lookId(r.id)==='shkval'?'shkval':r.id,cls:(r.defeated?(ally?'ally':'beat'):'open')+(adm?' adm':''),name:r.name,role:(adm?'⚓ ':'')+(r.title||''),bn:fmt(+r.bounty||0),tag:r.defeated?(foe?'Ворог':ally?'Союзник':''):r.challengeDone?'Фінальний бій!':'Кидає виклик',tagc:r.defeated&&!foe?'g':'r',stamp:r.defeated&&!ally?'ПЕРЕМОЖЕНО':''}),b=d.b;
    if(!r.defeated)b.append(qBox('Випробування',r.how||''));
    if(rl)b.append(el('p','rel '+(rl.v>0?'fr':'fo'),(rl.v>0?'♥ Друг: ':rl.v<=-2?'⚔ Ворог: ':'Образа: ')+rl.why+'.'));
    if(dch)b.append(el('p','warn',dch==='ally'?'Пам\'ятає вашу угоду: це буде чесний бій двох друзів за одну мрію.':'Після твоєї відмови прийде без жалю: бій буде жорсткішим.'));
    if(!r.defeated){const bt=btn('fight',r.challengeDone?'Фінальний бій':'Тренувальний бій',null,'swords');bt.dataset.rival=i;b.append(elmRow(r)||'',bt);if(!r.challengeDone)b.append(deskBtn('rival:'+r.id,'Випробування виконано'))}
    const w=[el('p',null,r.desc||'')];if(r.defeated&&r.story)w.push(el('p',null,r.story));if(r.ally)w.push(el('p',null,'Тепер союзник: '+r.ally));if(hasLetter(r))b.append(btn('mini gold','Віддати листа',()=>giveLetter(renderRivals),'paper'));if(r.fruit){w.push(el('p',null,'Плід: '+r.fruit.name+' ('+r.fruit.tier+'). '+(r.fruit.desc||'')))}b.append(more('Хто це',...w));return d};
  for(const q of R.filter(q=>q.open&&!q.r.defeated))box.append(card(q));
  const bt=R.filter(q=>q.r.defeated);if(bt.length){box.append(el('h3','sech','Переможені'));for(const q of bt)box.append(card(q))}
  for(const {r} of R.filter(q=>!q.open&&!q.r.defeated))far.append(silRow(r.id,(r.rank==='admiral'?'⚓ Адмірал ':'')+'???','Помітить тебе, коли нагорода сягне '+fmt(+r.unlock||0)));
  if(far.childNodes.length)box.append(el('h3','sech','Ще не помітили тебе'),far)}
/* ---------- the Five Crowns ---------- */
function drawBanner(){const b=$('crownBanner');if(!b||!world||!world.crowns||b.childNodes.length)return;for(const k of world.crowns){const f=faceEl(k.id,'cbf','',k.name);f.append(el('b',null,k.name.split(' ')[0]));b.append(f)}}
function renderCrowns(){const box=$('crowns');if(!box)return;box.textContent='';drawBanner();
  for(const [i,k] of (world&&world.crowns||[]).entries()){const open=total>=(+k.unlock||0),d=charCard({id:k.id,cls:'crown '+(k.defeated?'beat':open?'open':'far'),name:k.name,role:k.title,bn:fmt(+k.bounty||0),tag:k.defeated?'':open?'Помітила тебе':'Помітить на '+kfmt(+k.unlock||0),tagc:open?'r':'',stamp:k.defeated?'СКИНУТО':''}),b=d.b;
    b.append(el('p',null,k.look),qBox(open?'Випробування':'Володіння',open?k.how:k.domain));
    if(open&&!k.defeated){const bt=btn('fight',k.challengeDone?'Фінальний бій':'Тренувальний бій',null,'swords');bt.dataset.crown=i;b.append(elmRow({...k,kind:'crown'})||'',bt);if(!k.challengeDone)b.append(deskBtn('crown:'+k.id,'Випробування виконано'))}
    const f=[el('p',null,k.fruit.type+', '+k.fruit.tier+'. '+k.fruit.desc)];if(k.abilities&&k.abilities.length){const ul=el('ul','cab');for(const a of k.abilities){const li=el('li',a.aw?'aw':null);li.append(el('b',null,a.n+'. '),a.d);const r=foeRule(k.fruit.name,a.n);if(r)li.append(r);ul.append(li)}f.push(ul)}b.append(more('Плід: '+k.fruit.name,...f));
    const p1=el('p');p1.append(el('b',null,'Чого навчитися: '),k.inspire);const p2=el('p');p2.append(el('b',null,'Чого боятися: '),k.fear);b.append(more('Чому навчить і чим страшна ця Корона',p1,p2));box.append(d)}}
/* ---------- wanted board ---------- */
// everybody else is drawn as well: the texts are in wanted.js, the portraits in wp/<id>.js, and each comes only when somebody looks at it
const wpBad={},wpHave=id=>{const p='wp/'+id+'.webp',u=GM.pic(p);return u===p?'':u},wpPic=id=>wpHave(id)?Promise.resolve(wpHave(id)):Date.now()-(wpBad[id]||0)<6e4?Promise.reject(new Error('later')):addScript('wp/'+id+'.js').then(()=>wpHave(id)||Promise.reject(new Error('poster '+id))).catch(e=>{wpBad[id]=Date.now();throw e});
let wantP=null,WNT=null;function loadWant(){return wantP||(wantP=(async()=>{if(typeof WANT==='undefined')await addScript('wanted.js');WNT=WANT.ui({mateSum,get world(){return world},get total(){return total},get inv(){return inv},el,btn,icEl,faceEl,fmt,npcLook,reach,pos,relOf,relKey,crewFruit,hashS,foot:posterFoot,bits:bitsOf,bossId:b=>lookOf({...b}).id,war:id=>WARid[id],have:wpHave,pic:wpPic,again:()=>renderWanted(),own:()=>{const d=ownCard();d.classList.add('tap');d.setAttribute('role','button');d.tabIndex=0;d.setAttribute('aria-label','Твій плакат');d.addEventListener('click',()=>go('home'));d.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go('home')}});return d}});return WNT})().catch(e=>{wantP=null;throw e}))}
const openWanted=(id,L)=>loadWant().then(W=>W.open(id,L)).catch(e=>{console.warn(e);note('Плакат не відкрився. Перевір інтернет і спробуй ще раз.')});
const posterChip=(id,up)=>{const b=btn('wpb'+(up?' up':''),'Плакат',e=>{e.stopPropagation();openWanted(id)},'poster');return b};
const ownCard=()=>posterCard('cap',poster.name||'Капітан',Math.max(0,total),null,(c=>poster.epithet?'«'+poster.epithet+'» · '+c.toLowerCase():c)(poster.she?'Капітанка':'Капітан'),poster.photoId?'/_blob/'+encodeURIComponent(poster.photoId):'');
let wantSee=null;
// a long line of a small sheet breaks between its parts: before a nickname and after a dot
const bitsOf=(cls,t)=>{const d=el('span',cls);String(t||'').split(' · ').forEach((q,i,L)=>(q+(i<L.length-1?' ·':'')).split(/ (?=«)/).forEach(w=>{if(d.firstChild)d.append(' ');d.append(el('span','wbt',w))}));return d};
// the foot of every sheet: who has issued it, beside the small print nobody reads
const posterFoot=pir=>{const f=el('span','wm');f.append(el('b',null,pir?'Вільне\nБратство':'Морський\nПатруль'));return f};
// «he» or «she» is known for captains; for the people of the game it is written in wanted.js, and until that has come the line waits empty
const waLine=id=>{const c=id==='cap'?poster:id[0]==='@'?mates.find(m=>'@'+m.id===id)||{}:null;return!c?'\u00a0':c.she?'ЖИВОЮ ЧИ МЕРТВОЮ':'ЖИВИМ ЧИ МЕРТВИМ'};
function posterCard(id,name,bounty,stamp,sub,img){const d=el('div','wp'+(stamp?' done':''));d.append(el('div','wh','РОЗШУК'),el('div','wa',waLine(id)));const f=el('div','wf ph2');if(img){const im=document.createElement('img');im.alt='';im.src=img;im.className='wim own';f.append(im)}else f.append(faceEl(id,'full'));d.append(f,bitsOf('wn',name),el('div','wb',fmt(Math.round(bounty))+' беллі'));if(sub)d.append(bitsOf('ws',sub));d.append(posterFoot());if(stamp)d.append(el('div','wst',stamp));return d}
function renderWanted(){askTile();raceTile();const box=$('wantS');if(!box)return;box.textContent='';box.append(el('h2','tt','Дошка розшуку'));
  // the race comes first only when there is somebody to race with
  const many=mates.length>0,rest=()=>{if(!many)box.append(raceBox());box.append(cardBox())};if(many)box.append(raceBox());
  const fr=mates.filter(isFriend).slice(0,80).map(m=>matePoster(m)),ot=mates.filter(m=>!isFriend(m)).slice(0,60).map(m=>matePoster(m)),head=isHost()?['Прийшли за твоїм посиланням','Живі люди, які почали гру за твоїм посиланням. Торкнися плаката, щоб роздивитися капітана.']:['Мої друзі','Живі люди, з якими ти граєш разом. Торкнися плаката, щоб роздивитися капітана.'];
  if(WNT){WNT.board(box,{fr,ot,head,foot:friendBox(fr.length)});rest();return}
  for(const[L,t]of[[fr,head[0]],[ot,'Капітани з інших берегів']])if(L.length){const q=el('div','wgrid');q.append(...L);box.append(el('h2','tt sm',t),q)}
  // the other posters are on their way: they are asked for when the board comes into view
  box.append(el('h2','tt sm','Плакати цього моря'),el('p','lead','Усі, за чиї голови тут обіцяють беллі. Нагорода друзів росте разом із твоєю і від дружби з тобою.'));
  const g=el('div','wgrid');g.append(ownCard());
  for(const c of (world&&world.crew||[]).filter(c=>c.joined))g.append(posterCard(c.id,c.name,mateSum(c),null,c.role||'Команда'));
  for(const r of (world&&world.rivals||[]).filter(r=>total>=(+r.unlock||0)&&!/патрул/i.test((r.title||'')+(r.desc||''))&&r.rank!=='admiral'))g.append(posterCard(r.id,r.name,+r.bounty||0,r.defeated?(r.ally&&!((relOf(relKey(r.id))||{}).v<0)?'СОЮЗНИК':'ПЕРЕМОЖЕНО'):null,r.title||'Суперник'));
  for(const k of (world&&world.crowns||[]).filter(k=>total>=(+k.unlock||0)))g.append(posterCard(k.id,k.name,+k.bounty||0,null,'Корона'));
  box.append(g);rest();if(!wantSee&&typeof IntersectionObserver!=='undefined'){wantSee=new IntersectionObserver(L=>{if(L.some(x=>x.isIntersecting)){wantSee.disconnect();loadWant().then(renderWanted).catch(e=>{wantSee=null;console.warn('wanted',e&&e.message)})}});wantSee.observe(box)}}
// a short note about the race under the poster
function raceTile(){const d=$('dRace');if(!d)return;d.hidden=!mates.length;if(d.hidden)return;d.textContent='';const L=raceList('bounty'),i=L.findIndex(q=>q.m.me),r=el('div','rrows');for(const j of i?[i-1,i]:[0,1]){const q=L[j],m=q.m,b=el('button','rrow');b.type='button';b.append(el('b','rpl'+(j<3?' p'+(j+1):''),String(j+1)),faceEl(m.me?'@':'@'+m.id,'tf'));const x=el('span','rtx');x.append(el('b',null,m.name+(m.me?' · це ти':'')),el('span',null,fmt(q.v)+' беллі'));b.append(x);b.addEventListener('click',()=>m.me?go('people','wanted'):openMate(m.id));const w=el('div',m.me?'me':'');w.append(b);r.append(w)}
  const nw=mates.filter(m=>isFriend(m)&&!m.own&&!ownK(inv.race||{},m.id));d.append(hd3('crownI','Перегони капітанів'),...(nw.length?[el('p','big',(nw.length>1?'Нові друзі на дошці: ':'Новий друг на дошці: ')+nw.slice(0,4).map(m=>m.name).join(', ')+'!')]:[]),r,el('p',null,raceNote('bounty')),btn('mini','Уся дошка',()=>go('people','wanted'),'poster'))}
/* ---------- treasures ---------- */
function artChip(id,cnt){const a=ART[id],d=el('div','art r-'+a.r);d.style.background=RAR[a.r].bg;d.title=a.n;const s=el('span','ic');s.innerHTML=svgI(AICO[id]||ICO.art);d.append(s);if(cnt>1)d.append(el('i',null,'×'+cnt));return d}
const lootChip=(cls,k)=>{const d=el('div','art '+cls);d.append(icEl(k));return d};
function showLoot(L,title){
  const o=$('loot');o.hidden=false;$('lootT').textContent=title;const box=$('lootI');box.textContent='';o.classList.remove('open');void o.offsetWidth;let n=0;
  setTimeout(()=>{o.classList.add('open');try{SND.fx&&SND.fx('power')}catch(e){}},reduce?0:900);
  const add=(chip,txt,sub)=>{const w=el('div','li');w.style.setProperty('--n',n++);w.append(chip);const t=el('div');t.append(el('b',null,txt));if(sub)t.append(el('span',null,sub));w.append(t);box.append(w)};
  if(L.gold)add(lootChip('coin','coin'),'+'+fmt(L.gold)+' золота');
  if(L.pearls)add(lootChip('pearlc','pearl'),'+'+L.pearls+' перл.');
  for(const id of L.items){const a=ART[id];add(artChip(id),a.n,RAR[a.r].n+'. '+a.d)}
  if(L.fruit){const f=FFid[L.fruit];add(lootChip('fruitc','power'),'ПЛІД: '+f.name,f.tier+'. '+f.desc+' Його можна віддати члену команди без плоду.')}
  if(L.stone){const st=STONES.find(x=>x.id===L.stone);add(lootChip('stonec','book'),'ДАВНІЙ КАМІНЬ',st.t)}
  if(!L.items.length&&!L.stone)add(lootChip('nonec','star'),'Артефакту цього разу немає','Серія «Попутний вітер» підвищує шанс.');
  chime(L.fruit||L.items.some(id=>ART[id].r==='l')?3:L.items.some(id=>ART[id].r==='e')?2:1)}
/* ---------- the deck ---------- */
function allGoals(){const c=[];(world&&world.islands||[]).forEach(s=>c.push({u:+s.unlock,k:'map',t:'Острів «'+s.name+'»'}));((poster.fruit||{}).abilities||[]).forEach((a,i)=>c.push({u:+a.unlock,k:frIc(i)||(a.id&&ICO[a.id]?a.id:'power'),t:'Здібність «'+a.name+'»'}));
  (world&&world.will||[]).forEach(v=>c.push({u:+v.unlock,k:'captain',t:'Воля «'+v.name+'»'}));(world&&world.rivals||[]).forEach(r=>c.push({u:+r.unlock,k:'swords',t:r.rank==='admiral'?'Адмірал вийде на полювання':'Новий суперник'}));(world&&world.crowns||[]).forEach(r=>c.push({u:+r.unlock,k:'crownI',t:'Корона помітить тебе: '+r.name.split(' ')[0]}));
  SHIPYARD.forEach(s=>c.push({u:s.u,k:'flee',t:'Верф: '+s.n}));for(const k in SIEGE){const q=SIEGE[k];if(!siegeWon(q)&&(k!=='g2'||inv.deep))c.push({u:q.u,k:'swords',t:'Штурм: '+q.n})}WARS.forEach(W=>{if(!(inv.wars&&inv.wars[W.id])){c.push({u:W.u,k:'warn',t:'Почнеться війна «'+W.n+'»'});c.push({u:W.rec,k:'star',t:'Найкращий час для війни «'+W.n+'»'})}});return c.filter(x=>x.u>0).sort((a,b)=>a.u-b.u)}
const WDN=['Нд','Пн','Вт','Ср','Чт','Пт','Сб'];
const evtTaken=()=>!!(inv.evt&&inv.evt[todayKey()]);
function navDots(){if(!world||!$('nav').childNodes.length)return;const S=streakInfo(),tk=todayKey(),ev=seaEvent(),sc=scoutState().st,on={
  home:S.today&&!(inv.daily&&inv.daily[tk]),quest:!!chapDue()||sc==='back',sea:!!((ev.gift||ev.giftP||(ev.fight&&total>=ev.fight.unlock))&&!evtTaken()),
  people:(world.rivals||[]).some(r=>r.challengeDone&&!r.defeated&&total>=(+r.unlock||0)),power:fbCould()||!inv.ws,isle:homeScore()>0&&inv.homeDay!==tk};
  for(const b of document.querySelectorAll('.nb'))b.classList.toggle('dot',!!on[b.dataset.go]);for(const [k,v] of[['path',fbCould()],['arms',!inv.ws]])for(const b of document.querySelectorAll('.sb[data-gs='+k+']'))b.classList.toggle('dot',v)}
function renderTiles(S){const t=$('tiles');t.textContent='';const tk=todayKey(),rv=world&&(world.rivals||[]).find(r=>!r.defeated&&total>=(+r.unlock||0)),T=[['sea','Вийти в море',()=>openVoyage(),0],['paper','Газета',openPaper,!paperSeen()],['shell','Мушля',openShell,!shellHeard()]];
  if(rv)T.push(['swords',rv.challengeDone?'Фінальний бій':'Виклик',()=>go('people','rivals'),rv.challengeDone]);else T.push(['flee','Корабель',()=>openIntro(),0]);
  for(const [ic,n,fn,dot] of T){const b=btn('tile'+(dot?' dot':''),n,fn,ic);t.append(b)}}
// a thin row of the bridge: a picture, a name with one line under it, how it stands. a touch opens the rest
function thin(id,ic,name,sub,st,cls){const e=$(id),s=el('summary'),d=el('span','tnt');e.textContent='';e.hidden=false;e.className='tn'+(cls?' '+cls:'');d.append(el('b',null,name),el('small',null,sub||''));s.append(icEl(ic),d);if(st)s.append(el('span','tns',st));e.append(s);return e}
// opens by itself when something waits there, once: whoever closes it is not asked again
const wide1=(e,k)=>{if(e.dataset.w!==k){e.dataset.w=k;if(k)e.open=true}};
function renderDeck(){
  const S=streakInfo(),idle=idleDays(),tk=todayKey();
  $('hGold').textContent=fmt(inv.gold||0);$('hPearl').textContent=fmt(inv.pearls||0);renderTiles(S);
  const g=$('dGoal');g.textContent='';g.append(hd3('map','Наступна ціль'));const G=allGoals(),ng=G.filter(x=>x.u>total).slice(0,4),pv=G.filter(x=>x.u<=total).pop();
  if(ng.length){const a=pv?pv.u:0,h=el('div','goal');h.append(icEl(ng[0].k,'gi'),(()=>{const d=el('div');d.append(el('b',null,ng[0].t),el('span',null,'Ще '+fmt(ng[0].u-total)+' беллі'));return d})());g.append(h,barEl((total-a)/(ng[0].u-a)*100,'gold'));const ul=el('ul','gl');for(const x of ng.slice(1)){const li=el('li');li.append(icEl(x.k),el('span',null,x.t),el('b',null,kfmt(x.u)));ul.append(li)}g.append(ul)}else g.append(el('p','big','Усе відкрито. Ти легенда.'));
  for(const q of siegesReady().slice(0,2)){const d=el('div','sgnow');d.append(icEl('swords'),(()=>{const t=el('div');t.append(el('b',null,(q.fort?'Можна штурмувати ':'Можна пробиватися: ')+q.n.replace(/^Форт (.+)$/,'форт «$1»')),el('span',null,'+'+fmt(q.sum)+' беллі'+(deedToday()?'':'. Спершу запиши одну справу дня')));return t})(),btn('mini',q.id==='g2'?'До брами':'Показати',()=>siegeShow(q)));g.append(d)}
  const s=$('dStreak');s.textContent='';s.classList.toggle('lit',S.n>=3);const sh=el('div','stk');sh.append(icEl('flame','fl'),(()=>{const d=el('div');d.append(el('b',null,S.n+' '+days(S.n)+' поспіль'),el('span',null,(S.mult>1?'Бонус +'+Math.round((S.mult-1)*100)+'% до нагород. ':'')+(S.next?'До '+S.next[1]+' ще '+(S.next[0]-S.n)+' дн.':'Максимальний бонус!')));return d})());s.append(sh);
  const A=activeDays(),dw=el('div','wk');for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const on=A.has(dKey(d)),c=el('div','dd'+(on?' on':'')+(i===0?' now':''));c.append(el('span',null,WDN[d.getDay()]));const m=el('i');if(on)m.append(icEl('check'));c.append(m);dw.append(c)}s.append(dw);
  if(!S.today)s.append(el('p','warn','Сьогодні ще немає дії. Зроби щось і напиши Claude, щоб вітер не стих і відкрилася Скриня дня.'));
  else if(inv.daily&&inv.daily[tk])s.append(el('p','mu','✓ Скриню дня вже відкрито. Нова завтра. Запасний якір рятує один пропущений день на тиждень.'));
  else s.append(btn('chestb pulse','Відкрити Скриню дня',()=>openChest('daily'),'chest'));
  if(world){const wk=weekly(),ok=marked('week:'+weekNo()),w=thin('dWeek','sea','Компас тижня',wk.t,ok?'✓':'+'+kfmt(wk.reward)),r=el('div','row');r.append(thIc(wk.theme),chipEl('+'+fmt(wk.reward),'g'),chipEl('Лишилося '+wk.left+' '+days(wk.left)));w.append(r);if(deskOn())w.append(ok?el('p','mu','✓ Виконано. Нове завдання з понеділка.'):deskBtn('week','Виконано'))}else $('dWeek').hidden=true;
  // the Patrol is only spoken of when it is near
  const adm=(world&&world.rivals||[]).filter(r=>r.rank==='admiral'&&total>=(+r.unlock||0)&&!r.defeated),near=idle!==null&&idle>=2,ps=idle===null?['Ще не знає про тебе.','']:idle<=1?['Далеко за обрієм','Поки ти дієш щодня, Патруль не наздожене.']:idle===2?['Вітрила на горизонті','Два дні без дій. Завтра Патруль підійде ближче.']:idle<7?['Патруль на хвості!',idle+' дн. без дій. Після 7 днів Claude знизить нагороду.']:['Патруль наздогнав!',idle+' дн. без дій. Нагорода знижується, доки не повернешся до справ.'];
  const p=thin('dPatrol','anchorI','Морський Патруль',near?ps[0]:'На тебе полюють адмірали',near?idle+' '+days(idle):String(adm.length),idle!==null&&idle>=3?'alarm':'');p.hidden=!near&&!adm.length;
  if(near){const pr=el('div','goal');pr.append(faceEl('sever','tf'),(()=>{const d=el('div');d.append(el('b',null,ps[0]),el('span',null,ps[1]));return d})());p.append(pr,barEl(Math.min(100,idle/7*100),'red'))}
  if(adm.length)p.append(el('p','warn','На тебе полюють адмірали: '+adm.map(r=>r.name).join(', ')+'.'));
  renderToday();renderStory();renderJournal();renderPlan();renderRhythm();renderScout();if(!FOC)renderFocus();
  $('pGold').textContent=fmt(inv.gold||0);$('pPearl').textContent=fmt(inv.pearls||0);
  const ag=$('agrid');ag.textContent='';let have=0;
  for(const a of ARTS){const cnt=(inv.items||{})[a.id]||0,b=el('button','cell'+(cnt?'':' unk'));b.type='button';b.dataset.art=a.id;
    if(cnt){have++;b.append(artChip(a.id,cnt))}else{const d=el('div','art r-'+a.r);d.append(icEl('lock'));b.append(d)}b.append(el('span',null,cnt?a.n:RAR[a.r].n));ag.append(b)}
  $('aCount').textContent=have+' / '+ARTS.length;
  const sh2=$('shop');sh2.textContent='';const rand=rng(hashS('shop'+tk)),bought=(inv.shop&&inv.shop.day===tk)?inv.shop.b||[]:[];
  for(let k=0;k<4;k++){const r=pickRar(rand,{c:50,r:30,e:15,l:5}),id=pickArt(rand,r),a=ART[id],pr=PRICE[r],row=el('div','srow');row.append(artChip(id));const t=el('div');t.append(el('b',null,a.n),el('span',null,RAR[r].n+'. '+a.d));row.append(t);
    const can=pr.gold?(inv.gold||0)>=pr.gold:(inv.pearls||0)>=pr.pearls,b=btn('buy',bought.includes(k)?'Куплено':pr.gold?fmt(pr.gold):String(pr.pearls),()=>saveInv(n=>{if(pr.gold)n.gold-=pr.gold;else n.pearls-=pr.pearls;n.items[id]=(n.items[id]||0)+1;if(!n.shop||n.shop.day!==tk)n.shop={day:tk,b:[]};n.shop.b.push(k)}),bought.includes(k)?'check':pr.gold?'coin':'pearl');
    b.disabled=bought.includes(k)||!can;row.append(b);sh2.append(row)}
  renderFire();
  const y=$('yard');y.textContent='';SHIPYARD.forEach((it,i)=>{const open=total>=it.u,c=el('div','cd yd'+(open?' on':''));c.append(icEl(['flee','swords','step','veil','swarm','fata'][i]||'flee','yi'),(()=>{const d=el('div');d.append(el('b',null,it.n),el('p',null,it.d),el('span','k',open?'✓ Встановлено':'Відкриється з '+fmt(it.u)));if(!open)d.append(barEl(total/it.u*100));return d})());y.append(c)});
  renderFruits();navDots()}
const nTasks=n=>n+' '+(n%10===1&&n%100!==11?'завдання':n%10>=2&&n%10<=4&&(n%100<10||n%100>=20)?'завдання':'завдань');
function renderToday(){const h=$('hToday'),q=$('qNpc');h.textContent='';q.textContent='';const L=todayTasks(),T=dayThree(L),R=L.filter(x=>!T.includes(x)),dn=T.filter(x=>x.done).length,rd=R.filter(x=>x.done).length,all=T.length>0&&dn===T.length;
  const P=world&&world.plan,tk=todayKey(),its=P&&dNum(tk)>=dNum(P.from)&&dNum(tk)<=dNum(P.to)?P.items||[]:[],ok=its.filter(x=>(+x.done||0)>=(+x.target||1)).length;
  const head=()=>{const d=el('div','plh');d.append(hd3('quest',T.length===3?'Три справи дня':'Справи дня'));if(T.length)d.append(chipEl(dn+' з '+T.length,all?'g':''));return d},list=(A,c)=>{const u=el('ul','tks'+(c||''));for(const x of A)u.append(taskRow(x));return u},fin=()=>all?el('p','plb2','✓ На сьогодні все. Решта дня твоя.'):'';
  h.append(head());if(its.length){const r=el('button','pmini');r.type='button';r.dataset.go='quest';r.append(el('b',null,'План тижня'),el('span',null,ok+' з '+its.length),barEl(its.reduce((s,x)=>s+Math.min(1,(+x.done||0)/(+x.target||1)),0)/its.length*100,'gold'));h.append(r)}
  if(!L.length)h.append(el('p','mu','Завдання островів з\'являться, щойно завантажиться карта.'));else{h.append(list(T),fin());if(R.length){const b=btn('alt wide','Ще '+nTasks(R.length)+(rd?' · зроблено '+rd:''));b.dataset.go='quest';h.append(b)}}
  if(deskOn())q.append(btn('fight wide','Записати справу',()=>openDesk(),'quill'));q.append(head(),el('p','mu',T.length===3?'По одній для тіла, розуму й душі. У будні легші, у вихідні більші. Зроби й напиши Claude.':'Зроби й напиши Claude. Нові завдання приходять опівночі.'),list(T,T.length===3?' two tri':' two'),fin());
  if(R.length)q.append(moreK('tasks','Ще '+nTasks(R.length)+(rd?' · зроблено '+rd:' · до +'+fmt(R.reduce((s,x)=>s+x.r,0))),el('p','mu','Їх дають люди островів, до яких уже доплив твій корабель. Нові приходять опівночі.'),list(R,' two')));
  if(poster.look)q.append(btn('mini gh','Змінити напрями справ',()=>restyle('dirs'),'sea'))}
/* ---------- plan, watch, scout ---------- */
const PLW=[[/підтяг|віджим|присід|трену|планк|спорт|біг/i,'dumb'],[/p2p|угод/i,'swap'],[/ролик|відео|канал|shorts/i,'film'],[/чита|книг|сторін|навч|урок/i,'book'],[/прогул|крок|пішки/i,'walk'],[/бабус|бабц|мам|тат|рідн|подзвон|друз/i,'heart'],[/грош|витрат|прибут/i,'coin'],[/мов|англ/i,'talk'],[/дім|дома|прибир|готув/i,'isle']];
function pli(x){return(PLW.find(k=>k[0].test(x.label||''))||[0,'star'])[1]}
const span7=(a,b)=>{const f=(d,o)=>d.toLocaleDateString('uk-UA',o),dm={day:'numeric',month:'long'};return a.getMonth()===b.getMonth()?a.getDate()+'–'+f(b,dm):f(a,dm)+' – '+f(b,dm)};
function renderPlan(){const e=$('dPlan');if(!e)return;const P=world&&world.plan;e.hidden=!P&&!(deskOn()&&world);e.textContent='';if(!P){if(deskOn())e.append(hd3('quest','План капітана'),el('p',null,'Склади собі план на тиждень: від двох до семи справ із числом. За весь виконаний план гра дає бонус.'),btn('mini gold','Скласти план',()=>openDesk({plan:1}),'quill'));if(!e.hidden)selfSlot(e);return}
  const tk=todayKey(),pd=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)},now=pd(tk),fd=d=>pd(d).toLocaleDateString('uk-UA',{day:'numeric',month:'long'}),its=P.items||[],ok=its.filter(x=>(+x.done||0)>=(+x.target||1)).length,left=Math.round((pd(P.to)-now)/864e5)+1;
  const h=el('div','plh');h.append(hd3('quest','План капітана'),el('span','chp '+(ok===its.length?'g':''),ok+' з '+its.length));e.append(h);
  const over=now>pd(P.to),all=ok===its.length&&its.length>0,g=el('div','pl');e.classList.toggle('old',over);
  if(!over)e.append(el('p','mu',now<pd(P.from)?'Почнеться '+fd(P.from)+' і діятиме до '+fd(P.to)+'.':fd(P.from)+' – '+fd(P.to)+(left>0?'. Лишилося '+left+' '+days(left)+', разом із сьогоднішнім.':'.')));
  for(const x of its){const d=+x.done||0,t=+x.target||1,c=el('div','pli'+(d>=t?' ok':''));c.append(icEl(d>=t?'check':pli(x),'pi'),(()=>{const q=el('div');q.append(el('b',null,x.label),el('small',null,Math.min(d,t)+' / '+t+(x.unit?' '+x.unit:'')),barEl(d/t*100,d>=t?'ok':'gold'));return q})());if(deskOn()&&d<t&&now>=pd(P.from)&&now<=pd(P.to))c.append(deskHit('plan:'+x.id,'Додати до плану: '+x.label));g.append(c)}
  // when the week is over, one line is enough: what was reached, what was missing and the way to a new plan
  if(over){const no=its.filter(x=>(+x.done||0)<(+x.target||1)).map(x=>String(x.label||'').replace(/^[А-ЯІЇЄҐ](?=[а-яіїєґ])/,m=>m.toLowerCase()));h.querySelector('h3').lastChild.nodeValue='План '+span7(pd(P.from),pd(P.to));
    e.append(el('p','mu',P.paid?'✓ Бонус +'+fmt(P.bonus)+' нараховано.':all?'Увесь план виконано! Бонус +'+fmt(P.bonus)+' уже в дорозі.':'До бонусу +'+fmt(P.bonus)+' забракло: '+(no.length>2?no.length+' '+(no.length<5?'справи':'справ'):no.join(' і '))+'.'));
    if(world.planNext)e.append(el('p','mu','План на наступний тиждень уже готовий.'));else e.append(deskOn()?btn('mini gold','Скласти новий план',()=>loadTalk().then(()=>TALK.advice(P),()=>[]).then(items=>openDesk({plan:1,items})),'quill'):el('p',null,'Час для нового плану: напиши Claude, що хочеш зробити до неділі.'));
    e.append(moreK('plan','Що було в плані',g));selfSlot(e);return}
  e.append(g);if(world.planNext)e.append(el('p','mu','План на наступний тиждень уже готовий.'));
  e.append(el('p','plb2'+(all?' big':''),P.paid?'✓ Увесь план виконано. Бонус +'+fmt(P.bonus)+' нараховано.':all?'Увесь план виконано! Бонус +'+fmt(P.bonus)+' уже в дорозі.':'Увесь план до неділі: бонус +'+fmt(P.bonus)+'. Кожна справа окремо теж приносить беллі.'));selfSlot(e)}
function renderRhythm(){if(!$('dRhythm'))return;const R=rhythm(),rk=R.raid?'raid':'watch',rd=marked(rk,1),e=thin('dRhythm',R.raid?'swords':'anchorI',R.raid?'Суботній рейд':'Вахта дня',R.raid?'Вихідний: час для великої справи':'Вистачить 10 хвилин',rd?'✓':'+'+kfmt(R.reward),R.raid?'raid':'');wide1(e,R.raid&&!rd?'raid':'');
  const ul=el('ul','tks');R.a.forEach(([t,th],i)=>{const li=el('li','tk sm');li.append(thIc(th),el('b','tb',t));if(deskOn()&&!rd)li.append(deskHit(rk+':'+i,'Позначити зробленим: '+t));ul.append(li)});
  if(deskOn()&&rd)e.append(el('p','mu','✓ На сьогодні зараховано.'));else e.append(el('p','mu','Обери одне з трьох:'),ul);const r=el('div','row');r.append(chipEl('близько +'+fmt(R.reward),'g'));if(!R.raid)r.append(chipEl('До рейду: '+(R.left===0?'сьогодні':R.left+' '+days(R.left))));e.append(r)}
function renderScout(){if(!$('dScout'))return;const S=scoutState(),today=streakInfo().today,e=thin('dScout','boat','Розвідувальна шлюпка',S.st==='away'?'Повернеться завтра':S.st==='back'?'Повернулася зі знахідкою!':today?'Готова вийти в море':'Чекає на твою першу справу дня',S.st==='back'?'!':'',S.st==='back'?'hot':'');wide1(e,S.st==='back'?'b'+S.s.day:'');
  if(S.st==='away'){e.append(el('p','big','У морі…'),el('p',null,'Юнга повернеться завтра з новинами й знахідкою. Заглянь після зміни.'));return}
  if(S.st==='back'){const it=SCOUT[S.s.k%SCOUT.length];e.append(el('p','big','Шлюпка повернулася!'),el('p',null,it[0]+': '+it[1]),btn('chestb pulse','Забрати знахідку',()=>{const r=rng(hashS('sc'+S.s.day)),L={gold:40+Math.floor(r()*60),pearls:r()<.35?1:0,items:[]};showLoot(L,'Знахідка шлюпки');saveInv(n=>{n.gold=(n.gold||0)+L.gold;n.pearls=(n.pearls||0)+L.pearls;n.scout=null})},'gift'));return}
  e.append(el('p',null,'Відправ юнгу в розвідку: завтра він привезе історію з моря, золото, а часом і перлину.'));
  if(!today){e.append(el('p','mu','Шлюпка виходить лише в день, коли ти зробив справу. Напиши Claude про сьогоднішню дію.'));return}
  e.append(btn('fight','Відправити шлюпку',()=>saveInv(n=>{n.scout={day:todayKey(),k:hashS('k'+todayKey())%SCOUT.length}}),'boat'))}
function renderFocus(){if(!$('dFocus'))return;const left=FOC?Math.max(0,FOC.end-Date.now()):0,m=Math.floor(left/6e4),s=Math.floor(left%6e4/1e3),e=thin('dFocus','candle','Свічка капітана',FOC?'Горить, поки ти працюєш':'Таймер для однієї справи',FOC?m+':'+String(s).padStart(2,'0'):focusDone()+' з 3',FOC?'hot':'');
  if(FOC){const fl=el('div','candle'+(FOC.warn?' dim':''));fl.style.setProperty('--h',(left/FOC.len*100).toFixed(1)+'%');e.append(fl,el('p','big ct',m+':'+String(s).padStart(2,'0')),el('p',null,FOC.warn?'Свічка тремтить! Повернись, поки не згасла.':'Свічка горить, поки ти працюєш. Не відволікайся.'),btn('mini','Загасити',()=>focusStop(false)));return}
  const n=focusDone();e.append(el('p',null,'Запали свічку й займись однією справою: уроком, книжкою чи прибиранням. Якщо надовго підеш з гри, вона згасне.'));const c=el('div','row');for(let i=0;i<3;i++)c.append(icEl('candle','cn'+(i<n?' on':'')));c.append(el('span','mu','Сьогодні догоріло: '+n+' з 3'));e.append(c);
  if(n>=3){e.append(el('p',null,'На сьогодні досить. Завтра нові свічки.'));return}
  const r=el('div','row');for(const [min,g] of [[10,30],[25,80],[45,150]])r.append(btn('mini gold',min+' хв · '+g,()=>focusStart(min,g),'coin'));e.append(r)}
/* ---------- the captain's journal, told by the people in it ---------- */
const SPK=[[/доглядач/i,'khariton'],[/аристарх/i,'arystarkh'],[/торговк/i,'miya'],[/сумнів/i,'b_sumniv'],[/юнг/i,'tymko'],[/дамір/i,'damir'],[/марта/i,'marta'],[/лука/i,'luka'],[/верета/i,'vereta'],[/ярема/i,'yarema'],[/соня/i,'sonya'],[/орест/i,'orest'],[/тарас/i,'taras'],[/ілля/i,'illia'],[/злата/i,'zlata'],[/бруно/i,'bruno'],[/ніка/i,'nika'],[/ірма/i,'irma'],[/бровко/i,'brovko'],[/гордій/i,'gordiy'],[/корвін/i,'korvin'],[/ліра/i,'lira'],[/вален/i,'valen'],[/тідвар/i,'tidvar'],[/сельва/i,'selva'],[/кассіан/i,'kassian'],[/грім/i,'grim'],[/нок/i,'nok'],[/мох/i,'mokh'],[/тінь/i,'tin'],[/север|патрул|офіцер/i,'sever'],[/ти$|капітан|корсар/i,'cap']];
function spkLook(w){for(const x of String(w).split(/\s+/))if(NM[x])return NM[x];for(const [r,id] of SPK)if(r.test(w))return id==='damir'?lookId('damir'):id;return 'pirat'+(1+hashS(w)%2)}
function renderJournal(){const j=$('dJournal');if(!j)return;j.textContent='';const op=chapOpen(),cur=op[op.length-1],nx=CHAP[op.length],due=chapDue(),c=due||cur;j.classList.toggle('glow',!!due);
  j.append(hd3('book','Журнал Корсара'),el('p','mu','Розділ '+(CHAP.indexOf(c)+1)+' з '+CHAP.length+' · '+c.isl),el('p','big',(due?'Новий: ':'')+'«'+c.t+'»'));if(c.next&&!due)j.append(el('p',null,'Далі: '+c.next));
  j.append(btn('fight'+(due?' pulse':''),due?'Читати новий розділ':'Перечитати',()=>openChap(c),'book'));
  const ls=el('div','chl');CHAP.forEach((q,i)=>{const o=i<op.length,x=el('button','mini'+(q===c?' cur':''),String(i+1));x.type='button';x.title=o?q.t:'Відкриється з '+fmt(q.u);x.disabled=!o;if(o)x.addEventListener('click',()=>openChap(q));ls.append(x)});
  if(nx)j.append(el('p','mu','Наступний розділ відкриється з нагородою '+fmt(nx.u)+' (ще '+fmt(nx.u-total)+').'));j.append(moreK('chap','Усі розділи',ls));
  const dr=el('p','drm');dr.append(icEl('star'),el('span',null,poster.dream?'Мрія капітана: «'+poster.dream+'»':tell('Мрію ще не оголошено. Розкажи Claude одну велику мрію: вона стане метою подорожі й відкриє бій з П\'ятою Короною.')));j.append(dr)}
function chStep(){const c=CHC,B=$('chB');if(CHI<c.L.length){const [w,t]=c.L[CHI++],p=el('div',w?'ln':'nar');if(w){const id=spkLook(w);p.append(faceEl(id,'tf'));const b=el('div','bub');b.append(el('b',null,w),el('span',null,t));p.append(b);if(id==='cap')p.classList.add('me')}else p.textContent=t;B.append(p);p.scrollIntoView({block:'end',behavior:reduce?'auto':'smooth'});try{SND.note(w?520:360,.09,.025,'triangle')}catch(e){}
    $('chGo').textContent=CHI<c.L.length?'Далі ▸':'Наказ розділу ▸';return}
  if(CHI===c.L.length){CHI++;const q=el('div','chq');q.append(el('b',null,'Наказ розділу'),el('p',null,c.q),el('p','mu','Виконаєш у житті: напиши Claude, і це зарахується як справа розділу.'));if(!marked('chap:'+c.id))q.append(deskBtn('chap:'+c.id,'Наказ виконано','mini gold',closeChap));if(c.next)q.append(el('p','nx','Далі… '+c.next));B.append(q);q.scrollIntoView({block:'end',behavior:reduce?'auto':'smooth'});$('chGo').textContent='Закрити журнал';return}
  closeChap()}
/* ---------- visitors ---------- */
const putFace=(box,id,ex)=>{const b=$(box);b.textContent='';b.style.setProperty('--fc',faceCol(id));b.append(faceEl(id,'full',ex||''))};
function openRival(r){const o=$('rivO');o.hidden=false;o.dataset.id=r.id;$('rvN').textContent=r.name+(r.title?' · '+r.title:'');putFace('rvC',r.id);
  const t=$('rvT');t.textContent='';const q=RTAUNT[hashS(r.id)%RTAUNT.length].replace('%b',fmt(total)+' беллі').replace('%n',(world.poster&&world.poster.nick)||poster.epithet||'Корсар');
  t.append(el('p','q','«'+q+'»'),el('p',null,'Нагорода: '+fmt(+r.bounty||0)+' беллі.'+(r.fruit?' Плід: '+r.fruit.name+'.':'')),el('p','hw',r.challengeDone?'Справжнє випробування виконано: цей бій буде фінальним, і перемога принесе нагороду!':'Щоб бій був справжнім (з нагородою), виконай у житті: '+(r.how||'')+' Поки що можна провести тренувальний бій.'),elmRow(r)||'');
  $('rvGo').textContent=r.challengeDone?'Фінальний бій!':'Тренувальний бій';try{SND.fx&&SND.fx('title')}catch(e){}}
async function openShell(){if(!TLK&&(world&&world.crew||[]).some(c=>c.joined))await Promise.race([loadTalk().catch(()=>{}),new Promise(r=>setTimeout(r,1500))]);const c=shellToday();if(!c)return;const o=$('shellO');o.hidden=false;$('shN').textContent=c.who;putFace('shC',c.o.id||'sever');const tx=$('shT');tx.textContent='';SND.note(880,.15,.04,'sine');setTimeout(()=>SND.note(660,.2,.04,'sine'),160);
  let i=0;const next=()=>{if(i>=c.t.length||o.hidden)return;tx.append(el('p','q','«'+c.t[i++]+'»'));setTimeout(next,reduce?50:900)};next();
  try{localStorage.setItem('shellDay',todayKey())}catch(e){}window.__shellDay=todayKey();shellRing()}
function openTurtle(){$('turtO').hidden=false;putFace('tuC','mokh');$('tuG').textContent='«'+MOH[hashS(todayKey())%MOH.length]+'»';renderTurtle()}
/* the friends' words live in a file of their own: it comes when the first of them speaks */
let talkP=null,TLK=null;function loadTalk(){return talkP||(talkP=(async()=>{if(typeof TALK==='undefined')await addScript('talk.js');TLK=TALK.ui({$,el,btn,icEl,faceEl,putFace,fmt,kfmt,hashS,todayKey,chime,reduce,BLV,BNAME,bondOf,bondXp,bondLv,bondMood,bondChapter,mateSum,idleDays,selfBox:m=>selfBox(m),streak:streakInfo,saveInv,deskOn,openDesk,close:closeBond,render:()=>render(),
  next:()=>{const P=pos(),s=P.n>0&&world.islands[P.n];return s?{n:s.name,u:+s.unlock||0,left:(+s.unlock||0)-total}:null},get world(){return world},get inv(){return inv},get total(){return total},get entries(){return entries}});return TLK})().catch(e=>{talkP=null;throw e}))}
const withTalk=f=>loadTalk().then(f).catch(e=>{console.warn(e);note('Розмова не завантажилася. Перевір інтернет і спробуй ще раз.')});
function openBond(id){withTalk(T=>T.open(id))}
/* the Sunday fire: from five in the evening on Sunday until Wednesday the crew waits to sum up the week that is over */
function fireWeek(){if(!world||!entries.length)return null;const n=new Date(),w=(n.getDay()+6)%7,eve=w===6&&n.getHours()>=17,m=new Date(n.getFullYear(),n.getMonth(),n.getDate()-w-(eve?0:7),12),z=new Date(m);z.setDate(z.getDate()+7);m.setHours(0,0,0,0);z.setHours(0,0,0,0);
  if(!entries.some(e=>{const t=+new Date(e.at);return t>=+m&&t<+z&&(+e.amount||0)>0&&e.by!=='duel'}))return null;const k=dKey(m);m.setHours(12);return{m,k,due:(eve||w<3)&&inv.fire!==k}}
const openFire=()=>{const q=fireWeek();if(q)withTalk(T=>T.fire(q.m,!q.due))};
function renderFire(){const q=fireWeek(),h=$('hFire'),c=$('cFire'),crew=(world&&world.crew||[]).some(c=>c.joined);if(h){h.hidden=!(q&&q.due);h.textContent='';if(q&&q.due)h.append(hd3('flame','Недільне вогнище'),el('p',null,crew?'Команда зібралася підбити підсумок твого тижня: справи, рекорди й новий план.':'Юнга Тимко підбив підсумок твого тижня: справи, рекорди й новий план.'),btn('fight','Сісти до вогнища',openFire,'flame'))}
  if(c){c.hidden=!q;c.textContent='';if(q)c.append(btn(q.due?'fight':'mini',q.due?'Недільне вогнище':'Підсумок минулого тижня',openFire,'flame'))}}
// under every friend of the crew: which deeds inspire him and whether one of these days did
function zealMarks(){const L=[...document.querySelectorAll('[data-zl]')];if(L.length)loadTalk().then(T=>{const Z=T.zeal();for(const p of L){const id=p.dataset.zl,e=Z[id];p.textContent='';p.hidden=false;p.classList.toggle('on',!!e);p.append(icEl('star'),el('span',null,e?'Натхнення! Справа «'+TALK.short(e.title)+'» дає +25% до сили в бою'+(isToday(e)?' до завтрашнього вечора.':' до кінця дня.'):'Дають натхнення: '+T.loves(id).join(', ')+'.'))}}).catch(()=>{})}
function bondPanel(c){const l=bondLv(c.id),x=bondXp(c.id),S=CSTORY[c.id],w=el('div','bond'),h=el('div','bh');for(let i=1;i<=5;i++)h.append(icEl('heart',i<=l?'on':''));h.append(el('b',null,BNAME[l]));
  w.append(h,el('p','mu',bondMood(c.id)[0].toUpperCase()+bondMood(c.id).slice(1)+'. Нагорода: '+Math.round((+c.share||.05)*100)+'% від твоєї'+(l>=5?', а дружба її подвоїла.':l?', і ще +'+Math.round(BMATE*l*100)+'% додає дружба.':'. Дружба її підніме: +20% за кожне серце.')),barEl(l>=5?100:(x-BLV[l])/(BLV[l+1]-BLV[l])*100,'pink'),(()=>{const p=el('p','zlp');p.dataset.zl=c.id;p.hidden=true;return p})(),btn('fight','Поговорити біля вогнища',()=>openBond(c.id),'flame'));
  if(S){const b=bondOf(c.id),k=b.ch||0,ul=el('ol','bchl');S.ch.forEach((q,i)=>{const now=i===k&&l>=BNEED[i],li=el('li',i<k?'done':now?'now':'lock');
      if(i<k)li.append(el('b',null,'Розділ '+(i+1)+'. '),q[0]);else if(now)li.append(el('b',null,'Розділ '+(i+1)+' відкрито. '),q[0]+' Завдання в житті: '+q[1]+' Розкажи Claude, коли виконаєш.');else li.append(el('b',null,'Розділ '+(i+1)+'. '),'Відкриється, коли дружба сягне рівня «'+BNAME[BNEED[i]]+'».');ul.append(li)});
    if(k<3&&l>=BNEED[k]){w.append(qBox('Розділ дружби відкрито',S.ch[k][1]),deskBtn('bond:'+c.id,'Зроблено'))}
    w.append(more('Історія дружби',el('p',null,'Минуле: '+S.past),ul),more('Разом у бою',el('p',null,(k>=3?'Спільний прийом відкрито: ':'Після останнього розділу: ')+'«'+S.combo.n+'». '+S.combo.d),el('p',null,(l?'Завдяки дружбі сили в бою більші на '+Math.round(100*MBOND*l)+'%.':'Що міцніша дружба, то більші сили друга в бою.')+(l>=4?' У скрутну мить закриє тебе собою (+25% здоров\'я).':' З рівня «Вірний друг» рятує в скрутну мить.'))))}
  return w}
/* ---------- a deed is announced ---------- */
let DEED=null;
const deedKey=e=>hashS((e.at||'')+'|'+(e.title||''));
function deedStore(v){if(v){window.__deeds=v;try{localStorage.setItem('deeds',JSON.stringify(v))}catch(e){}return v}if(window.__deeds)return window.__deeds;try{return JSON.parse(localStorage.getItem('deeds')||'null')}catch(e){return null}}
function deedDue(){if(!entries.length||!world||DEED)return null;const s=deedStore(),day=Date.now()-864e5*1.2;const L=byNew().filter(e=>(s?!s.includes(deedKey(e)):+new Date(e.at)>day)&&!/^Переміг/.test(e.title||''));if(!L.length){deedStore(entries.map(deedKey));return null}return L}
function openDeed(L){const sum=L.reduce((s,e)=>s+(+e.amount||0),0),from=total-sum,o=$('deedO'),good=sum>=0;DEED=L;deedStore(entries.map(deedKey));o.hidden=false;o.classList.toggle('bad',!good);
  const f=$('deF');f.textContent='';f.append(faceEl('cap','full',good?'j':'s'));$('deT').textContent=good?(L.length>1?'Море гуде про твої справи!':'Море гуде про твою справу!'):'Море все бачить';
  const ol=$('deL');ol.textContent='';L.slice(0,7).forEach((e,i)=>{const li=el('li'),q=deedIc(e),c=icEl(q[0],'th');c.style.setProperty('--c',q[1]);li.style.setProperty('--n',i);li.append(c,el('span',null,e.title||''),el('b',(+e.amount||0)<0?'down':'up',sign(+e.amount||0)));ol.append(li)});if(L.length>7)ol.append(el('li','mu','і ще '+(L.length-7)));$('deW').textContent='';$('deV').textContent='';
  if(good)loadTrace().then(R=>{if(DEED!==L)return;const b=R(),G=TRACE.grew(R(entries.filter(e=>!L.includes(e))),b);if(!G.length)return;const g=G[0],w=el('button','dth'),x=el('span');w.type='button';x.append(el('b',null,g.w),el('i',null,(G.length>1?'І ще '+(G.length-1)+'. ':'')+'Подивитися на кораблі'));w.append(icEl(g.t.ic),x);w.addEventListener('click',()=>{closeDeed();openShip(g.t.k)});w.style.animationDelay=Math.max(0,(t0-performance.now())/1e3+.35)+'s';$('deV').append(w)}).catch(e=>console.warn(e));
  loadTalk().then(T=>{if(DEED!==L)return;const r=T.remark(L);if(r){r.style.animationDelay=Math.max(0,(t0-performance.now())/1e3)+'s';$('deW').append(r)}}).catch(()=>{});
  $('deS').textContent=sign(sum);const b=$('deB'),t0=performance.now()+(reduce?0:500+Math.min(7,L.length)*180),D=reduce?1:1700;b.textContent=fmt(Math.max(0,from))+' беллі';
  if(!reduce)L.slice(0,7).forEach((e,i)=>setTimeout(()=>{if(DEED)try{SND.fx('hit')}catch(x){}},350+i*180));
  const st=n=>{if(!DEED)return;const p=Math.max(0,Math.min(1,(n-t0)/D)),v=from+sum*(1-Math.pow(1-p,3));b.textContent=fmt(Math.max(0,Math.round(p>=1?total:v/1000)*(p>=1?1:1000)))+' беллі';if(p<1)requestAnimationFrame(st);else{o.classList.add('full');try{chime(good?3:1)}catch(e){}}};o.classList.remove('full');requestAnimationFrame(st);setTimeout(()=>$('deX').focus({preventScroll:true}),60)}
function closeDeed(){if(!DEED)return;DEED=null;$('deedO').hidden=true;$('amt').textContent=fmt(Math.max(0,total));$('stamp').hidden=false;const b=$('bounty');b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump');setTimeout(maybeSea,500)}
const loading=()=>['w-p','w-e','w-i'].some(k=>document.body.classList.contains(k));
function maybeSea(){if(!window.__in||!world||loading()||!$('intro')||!$('intro').hidden||DEED||VOY||BT||window.__first)return;
  if(![...document.querySelectorAll('.ovl')].every(o=>o.hidden))return;
  const L=deedDue();if(L){openDeed(L);return}
  const free=()=>!window.__first&&$('intro').hidden&&!VOY&&!BT&&!DEED&&[...document.querySelectorAll('.ovl')].every(o=>o.hidden);
  // the very first evening starts with the story, the paper comes after it
  if(!entries.length&&!window.__chLater){const c=chapDue();if(c){setTimeout(()=>{if(free())openChap(c)},500);return}}
  if(!paperSeen()){if(!window.__gullBusy){window.__gullBusy=1;gullDeliver();setTimeout(()=>window.__gullBusy=0,2500)}return}
  const rv=rivalDue();if(rv){setTimeout(()=>{if(free())openRival(rv)},500);return}
  const cd=!window.__chLater&&chapDue();if(cd){setTimeout(()=>{if(free())openChap(cd)},500);return}
  const k='seaSeen',tk=todayKey();let seen=null;try{seen=localStorage.getItem(k)}catch(e){seen=window.__seaSeen}if(seen===tk||window.__seaSeen===tk)return;try{localStorage.setItem(k,tk)}catch(e){}window.__seaSeen=tk;setTimeout(()=>{if(free())openSea()},600)}
/* ---------- the sea today ---------- */
const EVIC={fight:'swords',gift:'gift',giftP:'pearl',merchant:'coin',help:'heart',hp:'flame'};
function evActs(ev,box,close){const tk=todayKey(),dn=evtTaken(),c=f=>()=>{close&&close();f()};
  if(ev.fight){if(dn)box.append(el('p','mu','✓ Подію вже пройдено. Нова завтра.'));else if(total>=ev.fight.unlock)box.append(elmRow({...ev.fight,evt:tk})||'',btn('fight','До бою!',c(()=>openBattle({...ev.fight,evt:tk})),'swords'));else box.append(el('p','warn','Поки ти надто слабкий для цього бою: корабель розвертається й тікає. Битися можна з нагородою від '+fmt(ev.fight.unlock)+'.'))}
  if(ev.gift||ev.giftP)box.append(dn?el('p','mu','✓ Знахідку вже забрано: '+giftDesc(ev)+'. Вона лежить у Скарбниці.'):btn('chestb pulse','Забрати знахідку',c(()=>takeGift(ev)),'gift'));
  if(ev.merchant)box.append(turtBtn(close));
  if(ev.hp)box.append(el('p','mu','Ефект на сьогодні: +'+Math.round((ev.hp-1)*100)+'% здоров\'я в боях.'))}
function turtBtn(cb){return btn('chestb','Зійти на Черепаху до торговця',()=>{cb&&cb();openTurtle()},'coin')}
const evLook=ev=>ev.fight?faceOf(lookOf(ev.fight)):ev.merchant?'mokh':ev.help?lookId(ev.help.id):null;
function renderStory(){
  const ev=seaEvent(),e=$('dEvent');e.textContent='';const h=el('div','goal ev'),L=evLook(ev);if(L)h.append(faceEl(L,'tf big'));else h.append(icEl(Object.keys(EVIC).filter(k=>ev[k]).map(k=>EVIC[k])[0]||'sea','gi'));const d=el('div');d.append(el('b',null,ev.n),el('span',null,ev.d));h.append(d);e.append(hd3('sea','Морська подія дня'),h);evActs(ev,e);
  e.append(btn('mini gh','Подивитися сцену',openSea));
  if(ev.help){const q=ev.help,r=relOf(q.id);if(r)e.append(el('p','mu',r.v>0?nameOf(q.id)+' досі пам\'ятає твою допомогу.':'Тут уже знають, що ти проплив повз: '+nameOf(q.id)+'.'));
    else{const can=q.gold?(inv.gold||0)>=q.gold:(inv.pearls||0)>=q.pearls,b=btn('fight','Допомогти · '+(q.gold||q.pearls),()=>saveInv(n=>{if(q.gold)n.gold-=q.gold;else n.pearls-=q.pearls;setRel(n,q.id,{v:2,debt:1,why:'Ти допоміг, коли було найважче'})}).then(()=>note(nameOf(q.id)+': «Я не забуду. Коли тобі буде найважче, я прийду.»')),q.gold?'coin':'pearl');b.disabled=!can;
      const w=el('div','row');w.append(b,btn('alt','Пропливти мимо',()=>saveInv(n=>setRel(n,q.id,{v:-1,why:'Ти проплив мимо, коли просили допомоги'}))));e.append(w)}}
  const rv=revengeFoe();if(rv){const r=relOf(rv),w=el('div','rvg'),g=el('div','goal');g.append(faceEl(lookId(rv),'tf big'),(()=>{const d=el('div');d.append(el('b',null,'Помста: '+nameOf(rv)),el('span',null,'Пам\'ятає: '+(r.why||'')+'. Сьогодні вас звела доля.'));return d})());w.append(g,btn('fight','Прийняти бій',()=>revengeBattle(rv),'swords'));e.append(w)}
  const c=$('dChoice');c.textContent='';c.append(hd3('captain','Рішення капітана'));const ch=(inv.choices||{}),open=CHOICES.filter(x=>total>=x.u&&!ch[x.id]);
  if(open.length){const x=open[0];c.append(el('p','big',x.t),el('p',null,x.d));for(const o of x.o)c.append(btn('alt wide',o.l,async()=>{if(!(await ask(o.l+'? Рішення не можна змінити.')))return;saveInv(n=>{n.choices=n.choices||{};n.choices[x.id]=o.k;for(const id in (o.rel||{}))setRel(n,id,o.rel[id]);if(o.gold)n.gold+=o.gold;if(o.pearls)n.pearls+=o.pearls;for(const k in (o.items||{}))n.items[k]=(n.items[k]||0)+o.items[k]}).then(()=>{note(o.r);render()})}))}
  else{const past=CHOICES.filter(x=>ch[x.id]),nx=CHOICES.find(x=>total<x.u&&!ch[x.id]);c.append(el('p',null,nx?'Наступне важке рішення чекає, коли нагорода сягне '+fmt(nx.u)+'.':'Усі рішення ухвалено.'));if(past.length){const ul=el('ul','dotl');for(const x of past){const o=x.o.find(o=>o.k===ch[x.id]);ul.append(el('li',null,x.t+': '+o.l+'. '+o.r))}c.append(more('Ухвалено рішень: '+past.length,ul))}}
  renderWars();
  const s=$('dStones');s.textContent='';const got=STONES.filter(x=>inv.stones&&inv.stones[x.id]);s.append(hd3('book','Давні камені · '+got.length+' / '+STONES.length));
  const row=el('div','stones');for(const x of STONES){const has=inv.stones&&inv.stones[x.id],q=el('div','stone'+(has?' got':'')+(x.crown?' cr':''),has?'ᚱ':x.crown?'♛':'?');q.title=has?x.t:'Лежить '+stoneWhere(x);row.append(q)}s.append(row);
  for(const x of got)s.append(el('p','stxt',x.t));
  s.append(el('p',null,got.length===STONES.length?'Усі камені прочитано. Шлях до Скарбу за Краєм Карти відкрито.':'Чотири камені сховані в скринях островів, п\'ять тримають Корони. Разом вони складаються у шлях до головного Скарбу.'));
  const ul=el('ul','dotl');for(const x of STONES)if(!(inv.stones&&inv.stones[x.id]))ul.append(el('li',null,'Камінь лежить '+stoneWhere(x)+'.'));if(ul.childNodes.length)s.append(more('Де шукати решту',ul));
  renderMemory();voyArt()}
function renderMemory(){const m=$('dMemory');if(!m)return;m.textContent='';m.append(hd3('heart','Пам\'ять моря'));const E=Object.entries(inv.rel||{}).sort((a,b)=>b[1].v-a[1].v);
  if(!E.length){m.append(el('p',null,'Море пам\'ятає все. Кому допоможеш, той прийде на допомогу у вирішальному бою. Кого принизиш чи відштовхнеш, той стане на бік твоїх ворогів.'));return}
  const ul=el('ul','tks');for(const [id,r] of E){const li=perRow(lookId(id),nameOf(id),(r.why||'')+'. '+(r.v>0?(r.debt?'Прийде на допомогу у вирішальному бою.':r.paid?'Борг повернуто: допомога в бою вже була.':'Друг.'):r.v<=-2?'Тримає образу: може стати на бік ворогів'+(r.norev?'.':' і прийти по помсту.'):'Затаєна легка образа.'),r.v>0?'fr':r.v<=-2?'fo':'mid');li.append(icEl(r.v>0?'heart':r.v<=-2?'swords':'talk','rk'));ul.append(li)}m.append(ul)}
function renderWars(){const box=$('dWars');if(!box)return;box.textContent='';box.append(el('h2','tt','Хроніка великих воєн'),el('p','lead','Шість великих воєн чекають на шляху до Краю Карти. Друзі, яких ти здобув, б\'ються на твоєму боці. Ображені стають проти тебе. А підготовка в житті робить тебе сильнішим.'));
  const row=el('div','cards');WARS.forEach((W,i)=>{const done=inv.wars&&inv.wars[W.id],open=total>=W.u,near=!open&&total>=W.u*.4,kn=open||near||done,c=el('article','cd war'+(done?' done':open?' open':near?' near':' far'));
    const fs=el('div','wfc');W.waves.forEach((w,k)=>{if(k>=W.waves.length-3)fs.append(faceEl(faceOf(waveLook({war:W.id,waves:W.waves},k)),'tf'+(kn?'':' sil')))});const h=el('div','whd');h.append(el('b',null,(i+1)+'. '+(kn?W.n:'Невідома війна')),fs);c.append(h);
    if(done)c.append(chipEl('Перемога · '+new Date(done).toLocaleDateString('uk-UA'),'g'),el('p',null,W.after));
    else if(open){const al=warAllies(),fo=warFoes();c.append(chipEl('Війна почалася!','r'),el('p',null,warText(W.why)),readyBar(W),elmRow(warEn(W))||'',btn('fight','Вступити у війну',async()=>{if(warReady(W).r<.7&&!(await ask('Розвідка радить почекати до нагороди '+fmt(W.rec)+'. Зараз шанси малі. Все одно вступити у війну?')))return;openBattle(warEn(W))},'swords'));
      const ul=el('ul','dotl');ul.append(el('li',null,'На твоєму боці: '+(al.length?al.slice(0,5).join(', ')+(al.length>5?' та інші':''):'поки нікого')),el('li',null,'Проти тебе: '+(fo.length?fo.join(', '):'тільки вороги війни')),el('li',null,(inv.prep&&inv.prep[W.id]?'✓ Підготовку завершено: ':'Підготовка в житті: ')+W.prep+' (+20% до готовності)'),el('li',null,'Хвиль: '+W.waves.length+'. Фінальний ворог: '+W.waves[W.waves.length-1][0]+'.'));c.append(more('Сили сторін',ul));if(!(inv.prep&&inv.prep[W.id]))c.append(deskBtn('prep:'+W.id,'Підготовку виконано'))}
    else{c.append(chipEl((near?'На горизонті · ':'')+'від '+fmt(W.u)));if(near)c.append(el('p',null,warText(W.why)),qBox('Підготуйся заздалегідь',W.prep),inv.prep&&inv.prep[W.id]?el('p','mu','✓ Підготовку завершено.'):deskBtn('prep:'+W.id,'Підготовку виконано'));else c.append(el('p','mu','Чутки про неї ще не дійшли до таверн.'));c.append(el('p','mu','Найкращий час: з нагородою від '+fmt(W.rec)+'.'))}
    row.append(c)});box.append(row)}
function readyBar(W){const R0=warReady(W),d=el('div','wready '+R0.v[0]);d.append(el('b',null,'Готовність: '+R0.pct+'%'),barEl(R0.pct,R0.v[0]==='go'?'ok':R0.v[0]==='mid'?'gold':'red'),el('p','mu',R0.v[1]+' Рекомендована нагорода: '+fmt(W.rec)+'.'));return d}
// what the harbours talk about: forts, great wars and those who have not noticed the captain yet
function seaTalk(){const o=[];for(const k in SIEGE){const q=SIEGE[k],d=q.fort?(inv.forts||{})[k]:(inv.pass||{})[k];if(d&&Date.now()-new Date(d)<5*864e5)o.unshift(q.after)}
  for(const W of WARS){const d=inv.wars&&inv.wars[W.id];if(d&&Date.now()-new Date(d)<7*864e5)o.unshift(W.after);else if(!d&&total>=W.rec&&total<W.rec*1.5){o.unshift('Розвідка доповідає: найкращий час для «'+W.n+'» настав. Флот чекає наказу.');break}else if(!d&&total<W.u&&total>=W.u*.6){o.push('Чутки з порту: наближається «'+W.n+'». Адмірали вже рахують кораблі.');break}}return o}
function openPaper(){const o=$('paperO');o.hidden=false;const b=$('ppB');b.textContent='';const nm=poster.epithet||poster.name||'Корсар',L=byNew(),lead=L[0];
  b.append(el('div','pmast','ВІСНИК АЛЬБАТРОСА'),el('div','pdate','Ранковий випуск · '+new Date().toLocaleDateString('uk-UA',{day:'numeric',month:'long',year:'numeric'})+' · доставлено чайкою'));
  const top=el('div','ntop'),ph=el('div','nph');ph.append(faceEl('cap','full',lead&&(+lead.amount||0)<0?'s':'j'));const tx=el('div');tx.append(el('h3','lead2',lead?'«'+nm+'»: '+(lead.title||''):'Нове ім\'я в морі: «'+nm+'»'),el('p','sub2','Нагорода зараз: '+fmt(total)+' беллі.'+(lead?' Остання зміна: '+sign(+lead.amount||0)+'.':'')));top.append(ph,tx);b.append(top);
  const cols=el('div','pcols'),a=el('div'),w=el('div');a.append(el('h4',null,'Про тебе'));for(const e of L.slice(1,4))a.append(el('p',null,(e.title||'')+' ('+sign(+e.amount||0)+')'));
  const nr=(world&&world.rivals||[]).find(r=>(+r.unlock||0)>total);if(nr)a.append(el('p',null,'Хтось шепоче твоє ім\'я в портах. Мисливець чекає нагороди '+fmt(+nr.unlock)+'.'));
  const sk=seaSky();a.append(el('h4',null,'Погода в морі'),el('p',null,'Сьогодні '+WXN[sk.wr]+'. '+(sk.wr==='storm'?'Тримай кермо міцно.':sk.wr==='fog'?'Компас Течій знадобиться.':sk.wr==='rain'?'Палуба мокра, настрій бойовий.':'Ідеальний день для плавання.')));
  {const rn=raceNews();if(rn.length){w.append(el('h4',null,'Перегони капітанів'));for(const t of rn)w.append(el('p',null,t));raceSeen()}}
  w.append(el('h4',null,'Світ піратів'));for(const t of [...seaTalk(),...worldNews(5)].slice(0,mates.length?3:5))w.append(el('p',null,t));cols.append(a,w);b.append(cols);
  try{localStorage.setItem('paperDay',todayKey())}catch(e){}window.__paperSeen=todayKey();if(world)renderTiles()}
/* ---------- fruits: each one has its own shape, colour and mark ---------- */
const FRB=['M32 20c-14-4-22 5-22 17s9 21 22 21 22-9 22-21-8-21-22-17z','M32 14c-7 0-8 10-12 17-6 9-8 27 12 27s18-18 12-27c-4-7-5-17-12-17z','M32 18C16 16 8 26 12 38s12 20 20 20 16-8 20-20S48 16 32 18z','M14 24c12-8 24-8 36 0 6 14-4 32-18 34C18 56 8 38 14 24z','M32 16l15 8 6 16-9 14-12 5-12-5-9-14 6-16z'];
const FRM=['<circle cx="24" cy="34" r="4"/><circle cx="38" cy="30" r="3"/><circle cx="36" cy="45" r="5"/><circle cx="22" cy="48" r="3"/>','<path d="M14 32c8 6 28 6 36 0M12 41c9 6 31 6 40 0M18 50c7 4 21 4 28 0"/>','<path d="M32 26l4 9 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z"/>','<path d="M20 28l8 8-6 6 8 10M36 24l6 9-6 6 7 10"/>','<path d="M32 52c-8-6-8-14 0-24 8 10 8 18 0 24zM32 34v18"/>','<path d="M18 36c4-8 10-8 14 0s10 8 14 0M20 48c4-6 8-6 12 0s8 6 12 0"/>'];
function fruitPic(name,known,cls){const own=typeof FRU!=='undefined'&&FRU.by(name);if(own){const s=el('span','fpc '+(cls||''));s.innerHTML=known?FRU.art(own.id):FRU.shade(own.id);return s}const h=hashS(name),hu=h%360,c=known?'hsl('+hu+' 72% 60%)':'#4a4460',c2=known?'hsl('+((hu+40)%360)+' 85% 82%)':'#6a6488',s=el('span','fpc '+(cls||''));s.innerHTML='<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#1a1028" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M32 20c0-6 2-9 6-12" fill="none"/><path d="M33 14c-6-8-14-8-19-5 4 7 11 9 19 5z" fill="'+(known?'#4fc070':'#3a3654')+'"/><path d="'+FRB[(h>>>4)%5]+'" fill="'+c+'"/></g><g fill="none" stroke="'+c2+'" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+(known?FRM[(h>>>8)%6]:'<path d="M26 34c0-8 12-8 12 0 0 5-6 5-6 10M32 51v.5"/>')+'</g><path d="M19 30c2-4 5-6 8-6" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/></svg>';return s}
// who of the crew carries the fruit; how many of its powers can already be read
const mateOwner=k=>{const c=(world&&world.crew||[]).find(c=>c.joined&&(crewFruit(c)||{}).name===k)||(world&&world.crew||[]).find(c=>c.fruit&&c.fruit.name===k&&world.islands.findIndex(s=>s.id===c.island)<=pos().c);return c?c.id:null};
function mateOpen(k){if(!world)return 0;const c=world.crew.find(c=>c.fruit&&c.fruit.name===k),f=FF.find(f=>f.name===k),at=id=>world.islands.findIndex(s=>s.id===id)<=pos().c;return c?c.joined?5:at(c.island)?5:0:f?(inv.fruits||{})[f.id]||Object.values(inv.given||{}).includes(f.id)?5:at(f.isl)?1:0:0}
function renderFruits(){
  const box=$('fruits');if(!box)return;box.textContent='';const L=[],P=world?pos():null,reached=id=>{if(!world)return false;const i=world.islands.findIndex(s=>s.id===id);return i>=0&&i<=P.c};
  if(poster.fruit)L.push({...poster.fruit,tier:poster.fruit.tier||'Легендарний',who:poster.name||'Капітан',seen:true,show:99,me:1,kit:FRD()&&FRD().kit?FRD().id:0});
  for(const c of (world&&world.crew||[]))if(c.fruit){const r=reached(c.island);L.push({...c.fruit,who:c.name,seen:!!(c.joined||r),show:c.joined||r?99:0})}
  for(const r of (world&&world.rivals||[]))if(r.fruit){const sn=total>=(+r.unlock||0);L.push({...r.fruit,who:r.name,seen:!!(sn||r.defeated),show:r.defeated?99:sn?2:0,why:'Решта відкриється після перемоги: '+r.name+'.'})}
  for(const k of (world&&world.crowns||[])){const op=total>=(+k.unlock||0);L.push({...k.fruit,who:k.name,seen:true,show:k.defeated?99:op?1:0,why:op?'Решта відкриється після перемоги над Короною.':'Корона відкриється з нагородою '+fmt(+k.unlock||0)+' беллі.'})}
  for(const f of FF){const gv=Object.entries(inv.given||{}).find(([k,v])=>v===f.id),own=(inv.fruits||{})[f.id]||gv,ii=world?world.islands.findIndex(s=>s.id===f.isl):-1,r=reached(f.isl);
    L.push({...f,who:own?(gv?'Віддано: '+((world.crew||[]).find(c=>c.id===gv[0])||{}).name:'У твоєму трюмі'):ii>=0&&total>=(+world.islands[ii].unlock||0)?'Лежить у скрині острова «'+world.islands[ii].name+'»':'Десь у морі',seen:!!(own||r),show:own?99:r?1:0,own:!!own&&!gv,why:ii>=0?'Решта відкриється, коли знайдеш плід у скрині острова «'+world.islands[ii].name+'».':'Решта відкриється, коли знайдеш цей плід.'})}
  for(const r of RUMOR)L.push({...r,seen:true,show:99});
  L.push(...freeFruits(reached));
  const best={};for(const f of L)best[f.name]=Math.max(best[f.name]||0,f.seen?f.show:0);let got=0,all=0;const cnt={};for(const f of L){if(cnt[f.name])continue;cnt[f.name]=1;const n=fabCount(f);all+=n;got+=Math.min(n,best[f.name])}
  const s=el('div','cd frsum');s.append(hd3('book','Прочитано здібностей: '+got+' з '+all),barEl(got/all*100,'vio'),el('p','mu','Нові відкриваються, коли досягаєш островів, зустрічаєш суперників, перемагаєш їх і знаходиш плоди.'));box.append(s);const hid=el('div','sils');
  for(const f of L){const sh=best[f.name]||0,q=(f.type||'')+' · '+(f.tier||'');if(!f.seen){const r=el('div','sl');r.append(fruitPic(f.name,false,'tf'));const b=el('div','tb');b.append(el('b',null,'???'),el('span',null,q+'. '+(/скрині|знають/.test(f.who||'')?f.who:'Його власник десь попереду')));r.append(b);hid.append(r);continue}
    const d=el('article','frc t'+TIERS.indexOf(f.tier)+(f.me?' me':'')),h=el('div','frt');h.append(fruitPic(f.name,true),(()=>{const t=el('div');const o=el('div','ro',q),e=elmFr(f);if(e)o.append(' ',elmEl(e,'s'));t.append(el('h4','n',f.name),o,el('span','tag',f.who||''));return t})());d.append(h,el('p',null,f.desc));if(f.kit){d.append(heartEl(f.kit),kitList(f.kit),btn('mini','Приміряти в тренуванні',()=>fruitTry(f.kit),'swords'))}else if(!(f.abilities||[]).length&&MATES.has(f.name))d.append(mateList(f.name,{m:TMULT[f.tier]||1,id:mateOwner(f.name),...(sh>=99?{}:{show:sh,why:f.why})}));else if(fabCount(f)){const fl=fabList(f,sh>=99?null:{show:sh,why:f.why});if(fl)d.append(fl)}box.append(d)}
  if(hid.childNodes.length)box.append(el('h3','sech','Ще не бачені'),hid)}
/* the captain's own fruit: a pearl that keeps slipping out of its place */
function drawFruitArt(cv,t){const x=cv.getContext('2d'),W=cv.width,H=cv.height,c=W/2,cy=H*.55;x.clearRect(0,0,W,H);x.lineJoin=x.lineCap='round';
  x.save();x.translate(c,cy);x.fillStyle='rgba(255,255,255,.16)';for(let i=0;i<16;i++){x.rotate(Math.PI/8);const l=W*(.40+.06*Math.sin(t*1.3+i*2));x.beginPath();x.moveTo(0,0);x.lineTo(-W*.03,-l);x.lineTo(W*.03,-l);x.fill()}x.restore();
  const one=(ox,oy,s,al)=>{x.save();x.globalAlpha=al;x.translate(c+ox,cy+oy);x.scale(s,s);const P=()=>{x.beginPath();x.moveTo(0,-88);x.bezierCurveTo(62,-100,104,-46,92,18);x.bezierCurveTo(82,74,44,106,0,106);x.bezierCurveTo(-44,106,-82,74,-92,18);x.bezierCurveTo(-104,-46,-62,-100,0,-88);x.closePath()};
    x.lineWidth=9;x.strokeStyle='#1a1028';x.beginPath();x.moveTo(2,-86);x.quadraticCurveTo(0,-118,22,-134);x.stroke();
    for(const [a,l,f] of [[-.9,74,'#4fc9a0'],[.75,66,'#7ae0b8']]){x.save();x.translate(4,-98);x.rotate(a+Math.sin(t*1.4+a)*.06);x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(l*.5,-l*.42,l,0);x.quadraticCurveTo(l*.5,l*.30,0,0);x.fillStyle=f;x.fill();x.lineWidth=7;x.stroke();x.restore()}
    const g=x.createRadialGradient(-34,-40,8,0,8,118);g.addColorStop(0,'#fff');g.addColorStop(.35,'#efe4ff');g.addColorStop(.62,'#b99cff');g.addColorStop(.86,'#7a4fe0');g.addColorStop(1,'#4a2bb0');P();x.fillStyle=g;x.fill();
    x.save();P();x.clip();for(let i=0;i<6;i++){const y=-64+i*34+Math.sin(t*.9+i*1.7)*12;x.beginPath();x.moveTo(-120,y);x.bezierCurveTo(-50,y-24*Math.sin(t+i),40,y+26*Math.cos(t*.8+i),120,y-6);x.lineWidth=11;x.strokeStyle=['rgba(255,255,255,.55)','rgba(140,240,240,.40)','rgba(255,190,240,.42)'][i%3];x.stroke()}
    x.beginPath();x.ellipse(28,60,92,62,-.35,0,7);x.fillStyle='rgba(60,20,140,.22)';x.fill();x.restore();
    P();x.lineWidth=10;x.stroke();x.fillStyle='#fff';x.beginPath();x.ellipse(-42,-44,20,11,-.7,0,7);x.fill();x.beginPath();x.arc(-62,-16,6,0,7);x.fill();x.restore()};
  const k=.72+.05*Math.sin(t*.7);one(-W*.27-8*Math.sin(t*.8),6,.62*k+.12,.30);one(W*.27+8*Math.sin(t*.8),6,.62*k+.12,.30);one(0,Math.sin(t*1.1)*5,W/440,1);
  for(let i=0;i<9;i++){const a=t*.35+i*.7,r=W*(.30+.12*((i*37%10)/10)),px=c+Math.cos(a)*r,py=cy+Math.sin(a)*r*.62,q=5+4*Math.sin(t*3+i*2);x.fillStyle='#fff';x.beginPath();x.moveTo(px,py-q*2);x.quadraticCurveTo(px,py,px+q*2,py);x.quadraticCurveTo(px,py,px,py+q*2);x.quadraticCurveTo(px,py,px-q*2,py);x.quadraticCurveTo(px,py,px,py-q*2);x.fill()}}
function startFruitArt(){const cv=$('frArt');if(!cv||fruitArtRaf)return;const f=n=>{fruitArtRaf=0;if(!document.body.contains(cv))return;if(cv.offsetParent){const q=FRD(),t=reduce?1:n/1000;q?drawOwnFruit(cv,t,q.id):drawFruitArt(cv,t)}if(!reduce)fruitArtRaf=requestAnimationFrame(f)};fruitArtRaf=requestAnimationFrame(f)}
function renderFruitBook(){const box=$('frBook');if(!box||!poster.fruit)return;box.textContent='';const l=fmLv(),xp=fmXp(),nx=FMSTEP[l+1],m=el('div','cd fmast');m.append(hd3('power','Майстерність: '+fmName(l)+' · '+l+' / 10'),barEl(nx?(xp-FMSTEP[l])/(nx-FMSTEP[l])*100:100,'vio'),el('p','mu',(nx?'Ще '+(nx-xp)+' використань сили до наступного рівня. ':'Найвищий рівень. ')+'Росте, коли користуєшся силою Плоду в боях і в морі. Зараз: +'+(2*l)+'% до сили в бою.'));box.append(m);
  const K=fBook(),ol=el('ul','dotl');K.owners.forEach(([n,t])=>{const li=el('li');li.append(el('b',null,n+'. '),t);ol.append(li)});const ul=el('ul','dotl');K.secrets.forEach(([u,t])=>ul.append(el('li',total>=u?'':'lock',total>=u?t:'Відкриється з нагородою '+fmt(u)+'.')));
  const d=el('div','cd parch fbk');d.append(hd3('book',K.t),el('p',null,K.legend),more('Як він виглядає',el('p',null,K.look)),more('Відомі власники',ol),more('Таємниці Плоду',ul),more('Справжня слабкість',el('p',null,K.weak)));box.append(d)}
/* ---------- my island: a drawn panorama that grows with every building ---------- */
const R0f=(x,w,y)=>`<path d="M${x-w} ${y}L${x} ${y-w*.8}L${x+w} ${y}z" fill="#6b3fe0"/>`,FLG=(x,y,c)=>`<path d="M${x} ${y}v-20" /><path d="M${x} ${y-20}l15 5-15 6z" fill="${c||'#e5352b'}"/>`;
const HPIC={
 castle:['<path d="M-24 0v-22h48V0z" fill="#c9955a"/><path d="M-24-8h48M-24-15h48" stroke-width="1.500"/><path d="M-31-22L0-46 31-22z" fill="#8a5230"/><path d="M-6 0v-14H6V0z" fill="#4a2c18"/>'+FLG(0,-46),
  '<path d="M-20 0v-58h40V0z" fill="#d8d0c2"/><path d="M-25-56v-14h9v6h10v-6H6v6h10v-6h9v14z" fill="#d8d0c2"/><path d="M-7 0v-14a7 7 0 0 1 14 0V0z" fill="#6b4a2c"/><path d="M-4-30h8v11h-8z" fill="#3a5a8a"/><path d="M20 0v-26h26V0z" fill="#c4baa8"/><path d="M17-26L33-42 49-26z" fill="#6b3fe0"/>'+FLG(0,-70),
  '<path d="M-62 0v-40h124V0z" fill="#d8d0c2"/><path d="M-62-40v-9h12v5h12v-5h12v5h12v-5H-2v5H10v-5h12v5h12v-5h12v5h16v4z" fill="#d8d0c2"/><path d="M-22 0v-86h44V0z" fill="#e6dfd2"/><path d="M-76 0v-62h26V0zM50 0v-62h26V0z" fill="#e6dfd2"/>'+R0f(0,30,-86)+R0f(-63,19,-62)+R0f(63,19,-62)+'<path d="M-10 0v-20a10 10 0 0 1 20 0V0z" fill="#6b4a2c"/><path d="M-6-60H6v16H-6zM-67-44h8v12h-8zM59-44h8v12h-8z" fill="#ffd957"/><path d="M-40-22h10v12h-10zM30-22h10v12H30z" fill="#3a5a8a"/>'+FLG(0,-110,'#ffc93c')+FLG(-63,-77)+FLG(63,-77)],
 tavern:['<path d="M-20 0L16-6M-16-6L20 0" stroke-width="6"/><path d="M0-6c-12-6-9-18 0-28 9 10 12 22 0 28z" fill="#ff9a3a"/><path d="M-40 0v-7h16v7M24 0v-7h16v7" fill="#a86a3a"/>',
  '<path d="M-28 0v-30h56V0z" fill="#ffe2a8"/><path d="M-36-30L-24-52h48L36-30z" fill="#e5533b"/><path d="M-6 0v-17H6V0z" fill="#6b4a2c"/><path d="M-22-22h10v10h-10zM12-22h10v10H12z" fill="#ffd957"/><path d="M28-26h14v8"/><circle cx="42" cy="-12" r="6" fill="#ffc93c"/>',
  '<path d="M-46 0v-34h92V0z" fill="#ffe2a8"/><path d="M-55-34l14-26h82l14 26z" fill="#e5533b"/><path d="M-14-60v-16h28v16" fill="#ffe2a8"/><path d="M-20-76L0-92l20 16z" fill="#e5533b"/><path d="M-8 0v-20H8V0z" fill="#6b4a2c"/><path d="M-38-25h12v12h-12zM26-25h12v12H26zM-6-71H6v8H-6z" fill="#ffd957"/><path d="M-46-34c14 12 32 12 46 0 14 12 32 12 46 0" stroke="#ffc93c" stroke-width="4"/>'],
 smithy:['<path d="M-24 0v-30M24 0v-30"/><path d="M-32-28L0-44l32 16z" fill="#8a5230"/><path d="M-12 0h24v-4H5c5 0 8-3 9-7h-24c0 4 2 7 6 7h-8z" fill="#7a8398"/>',
  '<path d="M-28 0v-28h56V0z" fill="#b8a89a"/><path d="M-34-28h68l-10-18h-48z" fill="#5a5468"/><path d="M12-44v-20h12v20" fill="#8a8078"/><path d="M-10 0v-18h20V0z" fill="#ff8a2a"/><path d="M18-68c-5-6 3-8 0-14" stroke="#e8e0f0" stroke-width="4"/>',
  '<path d="M-44 0v-34h88V0z" fill="#b8a89a"/><path d="M-52-34h104L38-56h-76z" fill="#5a5468"/><path d="M-34-54v-26h14v26M20-54v-26h14v26" fill="#8a8078"/><path d="M-12 0v-22h24V0z" fill="#ff8a2a"/><path d="M-6 0v-12H6V0z" fill="#ffe27a"/><path d="M-27-84c-6-7 4-9 0-16M27-84c-6-7 4-9 0-16" stroke="#e8e0f0" stroke-width="4"/><path d="M-38-26h12v10h-12zM26-26h12v10H26z" fill="#ffb03a"/>'],
 garden:['<path d="M-28 0c4-10 52-10 56 0z" fill="#8a5a34"/><path d="M-16-6v-10M0-8v-12M16-6v-10"/><path d="M-16-16c-6-2-6-8 0-8 6 0 6 6 0 8zM0-20c-6-2-6-8 0-8 6 0 6 6 0 8zM16-16c-6-2-6-8 0-8 6 0 6 6 0 8z" fill="#5fc85a"/>',
  '<path d="M-22 0v-18M20 0v-20" stroke-width="6"/><circle cx="-22" cy="-32" r="19" fill="#4fb85a"/><circle cx="20" cy="-35" r="21" fill="#5fc85a"/><g fill="#ff5a4a"><circle cx="-29" cy="-34" r="4"/><circle cx="-17" cy="-26" r="4"/><circle cx="12" cy="-40" r="4"/><circle cx="26" cy="-30" r="4"/></g>',
  '<path d="M-34 0v-18M0 0v-28M34 0v-18" stroke-width="6"/><circle cx="-34" cy="-32" r="19" fill="#4fb85a"/><circle cx="34" cy="-32" r="19" fill="#4fb85a"/><circle cy="-48" r="25" fill="#6fd86a"/><g stroke-width="2.500"><circle cx="-10" cy="-52" r="6" fill="#ffd23f"/><circle cx="11" cy="-42" r="6" fill="#c9a4ff"/><circle cx="4" cy="-62" r="6" fill="#ff8ac0"/><circle cx="-38" cy="-32" r="5" fill="#ff5a4a"/><circle cx="38" cy="-32" r="5" fill="#7ae0ff"/></g>'],
 lighthouse:['<path d="M-24 0l8-16h30L26 0z" fill="#9a94a8"/><path d="M0-14c-11-6-8-16 0-26 8 10 11 20 0 26z" fill="#ff9a3a"/>',
  '<path d="M-14 0l5-50H9l5 50z" fill="#b8763f"/><path d="M-12-16h24M-10-34h20"/><path d="M-11-50h22v-14h-22z" fill="#ffe27a"/><path d="M-15-64L0-78l15 14z" fill="#8a5230"/>',
  '<path d="M-19 0l6-76h26l6 76z" fill="#fff8ea"/><path d="M-17-22h34l-2-18h-30zM-14-58h28l-1-14h-26z" fill="#e5352b"/><path d="M-16-76h32v-18h-32z" fill="#ffe27a"/><path d="M-20-94L0-112l20 18z" fill="#4a3a6a"/><path d="M20-88l46-16v28zM-20-88l-46-16v28z" fill="#ffe27a" fill-opacity=".55" stroke="none"/>'],
 academy:['<path d="M-20 0v-34M-32-24h24" stroke-width="5"/><circle cx="-20" cy="-40" r="7" fill="#e8c48a"/><circle cx="20" cy="-20" r="15" fill="#fff8ea"/><circle cx="20" cy="-20" r="9" fill="#e5352b"/><circle cx="20" cy="-20" r="3" fill="#fff8ea"/>',
  '<path d="M-32 0v-28h64V0z" fill="#cfe2f2"/><path d="M-38-28L0-50l38 22z" fill="#1f86d6"/><path d="M-7 0v-18H7V0z" fill="#6b4a2c"/><path d="M-26-20h10v10h-10zM16-20h10v10H16z" fill="#ffd957"/><circle cy="-36" r="5" fill="#ffc93c"/>',
  '<path d="M-48 0v-34h96V0z" fill="#e2ecf7"/><path d="M-20-34a20 20 0 0 1 40 0z" fill="#1f86d6"/><path d="M-40 0v-34M-26 0v-34M26 0v-34M40 0v-34" stroke-width="5"/><path d="M-52-34h104v-7H-52z" fill="#fff8ea"/><path d="M-9 0v-20H9V0z" fill="#6b4a2c"/>'+FLG(0,-54,'#ffc93c')],
 fort:['<path d="M-32 0v-24l5-7 5 7 5-7 6 7 5-7 6 7 5-7 6 7 5-7 6 7 5-7 5 7V0z" fill="#b8763f"/><path d="M-32-10h64"/>',
  '<path d="M-36 0v-22h72V0z" fill="#b9b2a6"/><path d="M-36-22v-9h10v5h12v-5h12v5H8v-5h12v5h16v4z" fill="#b9b2a6"/><path d="M-22-8l-18-5v-7l20 3zM22-8l18-5v-7l-20 3z" fill="#3a3448"/>',
  '<path d="M-56 0v-30H56V0z" fill="#b9b2a6"/><path d="M-68 0v-48h26V0zM42 0v-48h26V0z" fill="#cfc8bc"/><path d="M-72-46v-11h8v5h8v-5h8v5h8v-5h2v11zM38-46v-11h8v5h8v-5h8v5h8v-5h2v11z" fill="#cfc8bc"/><path d="M-12 0v-16a12 12 0 0 1 24 0V0z" fill="#5a3a24"/><path d="M-34-14h12v8h-12zM22-14h12v8H22z" fill="#3a3448"/>'+FLG(-55,-57)+FLG(55,-57)],
 dock:['<path d="M-34-6h68v7h-68z" fill="#b8763f"/><path d="M-26 1v14M0 1v14M26 1v14" stroke-width="5"/>',
  '<path d="M-40-6h80v7h-80z" fill="#b8763f"/><path d="M-30 1v14M0 1v14M30 1v14" stroke-width="5"/><path d="M-14-6v-46l40 6" stroke-width="5"/><path d="M26-46v18"/><path d="M19-28h14v11H19z" fill="#ffc93c"/>',
  '<path d="M-58-6H58v7H-58z" fill="#b8763f"/><path d="M-48 1v14M-16 1v14M16 1v14M48 1v14" stroke-width="5"/><path d="M-34-10h56l6-14-10 3h-56z" fill="#8a5230"/><path d="M-10-20v-44"/><path d="M-6-60q30 14 0 34z" fill="#7a4fe0"/><path d="M44-6v-62l-26 5" stroke-width="5"/><path d="M18-63v14"/>']};
const hPic=(id,l,cls)=>{const s=el('span','hpic '+(cls||''));s.innerHTML='<svg viewBox="-80 -118 160 138" aria-hidden="true"><g fill="none" stroke="#1a1028" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">'+(l?HPIC[id][l-1].replace(/(\.\d)00\b/g,'$1'):'<g stroke-dasharray="7 7" opacity=".65">'+HPIC[id][0].replace(/fill="[^"]*"/g,'fill="none"').replace(/(\.\d)00\b/g,'$1')+'</g>')+'</g></svg>';return s};
function homeScene(){const sc=homeScore(),st=homeStage()[0],hr=new Date().getHours(),tm=hr<6||hr>=20?'n':hr>=17?'e':'d',r1=n=>Math.round(n*10)/10;
  const at={castle:[498,30,1.62],fort:[250,34,1.4],academy:[700,34,1.42],lighthouse:[886,0,1.42],smithy:[356,96,1.36],garden:[610,112,1.42],tavern:[480,148,1.42],dock:[764,0,1.55]};
  const P=[[70,352],[190,250],[320,178],[498,178],[676,178],[800,248],[900,352]],bz=(a,b,c,d,t)=>{const u=1-t;return u*u*u*a+3*u*u*t*b+3*u*t*t*c+t*t*t*d},gy=x=>{const k=x<498?0:3;let lo=0,hi=1;for(let i=0;i<18;i++){const m=(lo+hi)/2;bz(P[k][0],P[k+1][0],P[k+2][0],P[k+3][0],m)<x?lo=m:hi=m}return bz(P[k][1],P[k+1][1],P[k+2][1],P[k+3][1],lo)};
  const palm=(x,y,s,m)=>`<g transform="translate(${x} ${y}) scale(${m?-s:s} ${s})"><ellipse cx="6" cy="2" rx="26" ry="6" fill="#1a1028" opacity=".22" stroke="none"/><path d="M0 0C-5-26 0-46 10-66" stroke="#1a1028" stroke-width="13"/><path d="M0 0C-5-26 0-46 10-66" stroke="#b8763f" stroke-width="7"/><path d="M-4-14l8-3M-4-28l9-3M0-42l8-4" stroke="#7a4a24" stroke-width="2.500"/><path d="M10-66C-12-84-36-74-42-58-24-66-8-64 10-66zM10-66C28-88 54-76 58-58 40-68 26-66 10-66zM10-66C-4-94 16-108 34-104 22-92 18-80 10-66zM10-66C-14-72-34-58-34-42-18-54-4-58 10-66zM10-66C30-68 46-54 46-38 34-52 22-58 10-66z" fill="#46b356"/><circle cx="6" cy="-60" r="5" fill="#8a5230"/><circle cx="14" cy="-59" r="5" fill="#8a5230"/></g>`;
  const cl=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-90 22c-30 0-30-38 0-38 4-36 54-42 70-12 18-26 66-14 62 16 34-4 38 34 8 34z" fill="${tm==='n'?'#5a62a8':tm==='e'?'#ffe3cf':'#fff'}"/><path d="M-80 14c24 8 100 8 126 0" stroke="${tm==='n'?'#454c8c':tm==='e'?'#f0b49a':'#bcd8f0'}" stroke-width="6"/></g>`;
  const bush=(x,y,s,c)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M-24 0c-12-4-8-20 4-18 2-14 20-16 24-4 12-6 24 4 16 14 4 4 2 8-4 8z" fill="${c||'#4fae4a'}"/>`,rock=(x,y,s)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M-18 0l4-13 12-7 13 5 6 15z" fill="#a49cb4"/>`;
  const wave=(y,a,c,k)=>{let d='M-20 '+y;for(let i=0;i<13;i++)d+=`q30-${a} 60 0t60 0`;return `<path class="${k}" d="${d}V470H-20z" fill="${c}"/>`};
  let g='';for(const id of ['castle','lighthouse','fort','academy','smithy','garden','tavern','dock']){const l=homeLv(id),[x,dy,s]=at[id],y=id==='lighthouse'?212:id==='dock'?384:r1(Math.min(gy(x)+dy,352));g+=l?`<g transform="translate(${x} ${y}) scale(${s})">${id==='dock'?'':`<ellipse cy="1" rx="${[36,52,74][l-1]}" ry="7" fill="#1a1028" opacity=".24" stroke="none"/>`}${HPIC[id][l-1]}</g>`:st&&id!=='dock'?`<g transform="translate(${x} ${y})" opacity=".8"><path d="M-26 0h52l-7-10h-38z" fill="#c9b078"/><path d="M-18-4v-18M18-4v-18M-18-18h36" stroke="#8a5230" stroke-width="4"/></g>`:''}
  const sky=tm==='n'?['#0b1040','#252a70','#4a4f9c','#6a5aa0']:tm==='e'?['#4a3aa8','#e0608a','#ffa25c','#ffe0a0']:['#1f7fe4','#58bcff','#b8ecff','#fff3cf'],sea=tm==='n'?['#26408c','#1c3278','#122460']:tm==='e'?['#5a6ac0','#4452aa','#2f3a88']:['#1f98e0','#1478c8','#0d5aa6'];
  const grass=tm==='n'?['#3f9a66','#2f7e58']:['#86dc62','#5fbe4c'];let stars='';if(tm==='n')for(let i=0;i<46;i++)stars+=`<circle cx="${(i*137)%1000}" cy="${(i*61)%230}" r="${1.4+i%3*.7}" fill="#fff" opacity="${.5+i%4*.14}" stroke="none"/>`;
  const big=st>0,isl=big?`<path d="M24 372C70 330 140 318 210 312H820c70 8 128 26 158 60-90 44-220 58-476 58S116 420 24 372z" fill="${tm==='n'?'#b8a884':'#ffe6ab'}"/><path d="M40 376c110 40 250 48 462 48s356-14 460-50" stroke="#e2bf78" stroke-width="7" opacity=".7"/>
   <path d="M806 356l18-90 14-44 40-16 44 10 14 46 26 92z" fill="${tm==='n'?'#7a7498':'#b4abc4'}"/><path d="M838 222l14 60-10 74M880 214l12 70-6 74" stroke-width="3"/><path d="M838 222l40-16 44 10 6 18-26-6-34 4-32 4z" fill="${grass[0]}"/>
   <path d="M70 352C190 250 320 178 498 178S800 248 900 352C770 396 220 396 70 352z" fill="${grass[0]}"/><path d="M640 186C770 220 850 290 900 352 800 386 640 392 520 390 700 340 720 250 640 186z" fill="${grass[1]}" stroke="none"/><path d="M70 352C190 250 320 178 498 178S800 248 900 352C770 396 220 396 70 352z"/>
   <path d="M494 212C440 246 560 268 520 300S610 336 700 356 748 378 764 384" stroke="#1a1028" stroke-width="22"/><path d="M494 212C440 246 560 268 520 300S610 336 700 356 748 378 764 384" stroke="#f0d79c" stroke-width="15"/>
   <g stroke="${grass[1]}" stroke-width="5"><path d="M214 300q14-12 28 0M300 262q12-10 24 0M428 262q12-10 24 0M560 240q12-10 24 0M660 306q12-10 24 0M396 344q14-12 28 0"/></g>`
   :`<path d="M250 372C300 330 390 312 500 312s204 20 250 60c-60 34-160 46-250 46s-190-10-250-46z" fill="#ffe6ab"/><path d="M280 376c90 32 340 34 440 0" stroke="#e2bf78" stroke-width="7" opacity=".7"/>`;
  const d=el('div','hscene');d.innerHTML=(`<svg viewBox="0 0 1000 470" role="img" aria-label="Панорама твого острова" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="hsk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset=".3" stop-color="${sky[1]}"/><stop offset=".5" stop-color="${sky[2]}"/><stop offset=".64" stop-color="${sky[3]}"/></linearGradient><pattern id="hdt" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="3" cy="3" r="1.800" fill="#fff" opacity=".3"/></pattern></defs><rect width="1000" height="470" fill="url(#hsk)"/><rect width="1000" height="190" fill="url(#hdt)"/>${stars}
  <g stroke="#1a1028" stroke-width="4" stroke-linejoin="round" stroke-linecap="round" fill="none">${tm==='n'?'<circle cx="150" cy="92" r="40" fill="#fff3c4"/><g fill="#e6d59a" stroke="none"><circle cx="138" cy="82" r="8"/><circle cx="162" cy="102" r="6"/><circle cx="164" cy="78" r="4"/></g>':tm==='e'?'<circle cx="150" cy="250" r="56" fill="#fff0a8"/>':'<circle cx="140" cy="90" r="46" fill="#ffd957"/>'}
  <g class="dr1">${cl(330,86,.92)}${cl(742,74,1.150)}${cl(60,196,.7)}</g><path d="M0 296l60-22 50 14 60-34 70 42M800 296l50-26 40 12 60-20 50 34" fill="${tm==='n'?'#39427f':'#8fc6de'}" stroke-width="3"/>
  <path d="M-10 296h1020v180H-10z" fill="${sea[0]}"/><g stroke="#fff" stroke-width="4" opacity=".6"><path d="M30 320q14-8 28 0M930 316q14-8 28 0M110 342q14-8 28 0M880 340q14-8 28 0"/></g>${isl}
  <g stroke-width="3">${big?palm(118,358,1)+palm(170,344,.8,1)+palm(928,362,.86,1)+bush(196,322,1.1)+bush(312,316,.9,'#5cc054')+bush(792,322,1,'#3f9a44')+bush(560,372,.9)+rock(96,376,1)+rock(660,398,.9)+rock(840,392,1.1):palm(330,366,1)+palm(650,366,.9,1)+rock(420,380,1)}${g}</g>${big?'':'<path d="M500 330v-100"/><path d="M500 232l62 16-62 20z" fill="'+shipC('flag','#7a4fe0')+'"/><circle cx="518" cy="250" r="6" fill="#fff"/>'}
  ${wave(424,14,sea[1],'wv1')}${wave(450,12,sea[2],'wv2')}</g>${tm==='n'?'<rect width="1000" height="470" fill="#1a1a60" opacity=".22"/>':''}</svg>`).replace(/(\.\d+?)0+(?=[^\d])/g,'$1');return d}
function renderHome(){const box=$('homeS');if(!box)return;box.textContent='';const st=homeStage(),tk=todayKey(),nx=HSTAGE.find(s=>s[0]>homeScore());
  const hero=el('div','cd hero');hero.append(homeScene());const t=el('div','hinf');t.append(el('h2','tt',st[1]),el('p',null,st[2]),barEl(homeScore()/24*100,'gold'),el('p','mu','Рівень острова '+homeScore()+' з 24'+(nx?'. Далі: «'+nx[1]+'» на рівні '+nx[0]+'.':'.')));
  const top=el('div','row');if(homeScore()){if(inv.homeDay===tk)top.append(chipEl('✓ Данину сьогодні зібрано','g'));else top.append(btn('chestb pulse','Зібрати данину · '+fmt(homeIncome()),collectHome,'coin'))}
  top.append(btn('fight','Відвідати острів у 3D',()=>openVoyage({home:true}),'isle'));t.append(top);if(!homeScore())t.append(el('p',null,'Почни з хатини: це перший крок до власного замку.'));else if(inv.homeDay===tk)t.append(el('p','mu','Завтра острів принесе '+fmt(homeIncome())+' золота.'));hero.append(t);box.append(hero);
  const gr=el('div','cards bl');for(const h of HOME){const l=homeLv(h.id),c=el('article','cd hc'+(l?' built':'')),b=el('div','hcb'),lv=el('div','lvl');for(let i=0;i<3;i++)lv.append(el('i',i<l?'on':''));c.append(hPic(h.id,l));b.append(el('h4','n',h.n),lv,el('p','hl',l?h.lv[l-1]:'Ще не збудовано'),el('p',null,h.d));
    if(l<3){const [g,p]=h.cost[l],lock=total<HGATE[l],blk=h.id!=='castle'&&l>=homeLv('castle'),can=!lock&&!blk&&(inv.gold||0)>=g&&(inv.pearls||0)>=p,bt=btn('buy pay',l?'Покращити':'Збудувати',()=>buildHome(h.id)),pr=el('span','prc');pr.append(icEl('coin'),el('b',null,fmt(g)));if(p)pr.append(icEl('pearl'),el('b',null,String(p)));bt.append(pr);bt.disabled=!can;b.append(bt,el('p','mu',lock?'Відкриється з нагородою '+fmt(HGATE[l])+'.':blk?'Спершу покращ замок.':'Далі: '+h.lv[l]+'.'))}
    else b.append(el('p','mu','Максимальний рівень.'));c.append(b);gr.append(c)}
  box.append(el('h2','tt sm','Споруди'),gr)}
/* ---------- the scene of the day ---------- */
let seaFace=null;
function drawSea(x,W,H,t,fx,sx,ss){const K='#1a1028',dark=/storm|ghost|kraken|serpent/.test(fx),nt=fx==='aurora'||fx==='night',pk=fx==='cupcake',T=t/1000,hz=H*.56;x.lineJoin=x.lineCap='round';
  const sky=nt?['#0b1040','#2a2f7a','#4a5fb0']:dark?['#1c1840','#3a3468','#7a6a9a']:pk?['#ff8ac0','#ffb8dc','#ffe6f2']:fx==='mist'?['#8fb8d8','#c4dcea','#eef6fa']:['#1f7fe0','#5fc0ff','#ffeec4'],g=x.createLinearGradient(0,0,0,hz);sky.forEach((c,i)=>g.addColorStop(i/2,c));x.fillStyle=g;x.fillRect(0,0,W,H);
  x.save();x.translate(W*.72,hz*.9);x.fillStyle='rgba(255,255,255,'+(dark?.05:.13)+')';for(let i=0;i<18;i++){x.rotate(Math.PI/9);x.beginPath();x.moveTo(0,0);x.lineTo(-W*.05,-W);x.lineTo(W*.05,-W);x.fill()}x.restore();
  x.fillStyle='rgba(255,255,255,'+(dark||nt?.08:.22)+')';for(let j=0;j<9;j++)for(let i=0;i<40;i++){const r=3.4*(1-j/9);x.beginPath();x.arc(i*24+(j%2)*12,j*20+8,r,0,7);x.fill()}
  if(nt){x.fillStyle='#fff';for(let i=0;i<50;i++){x.globalAlpha=.4+.6*Math.abs(Math.sin(T*2+i));x.beginPath();x.arc((i*137)%W,(i*71)%(H*.5),1.6,0,7);x.fill()}x.globalAlpha=1;if(fx==='night'){x.fillStyle='#fff3c4';x.strokeStyle=K;x.lineWidth=5;x.beginPath();x.arc(W*.52,70,34,0,7);x.fill();x.stroke();x.fillStyle='#e6d59a';for(const [a,b,r] of [[-10,-6,7],[10,8,5],[6,-14,4]]){x.beginPath();x.arc(W*.52+a,70+b,r,0,7);x.fill()}}else for(let i=0;i<4;i++){x.strokeStyle=['#5dffb0','#b48cff','#59e0ff','#9dff7a'][i]+'77';x.lineWidth=34-i*5;x.beginPath();for(let p=0;p<=W;p+=20)x.lineTo(p,60+i*34+Math.sin(p/90+T*1.1+i)*24);x.stroke()}}
  const cloud=(cx,cy,s,a,b)=>{x.save();x.translate(cx,cy);x.scale(s,s);const P=()=>{x.beginPath();x.moveTo(-120,24);x.bezierCurveTo(-170,24,-166,-30,-118,-26);x.bezierCurveTo(-112,-78,-38,-86,-18,-46);x.bezierCurveTo(6,-88,84,-70,82,-24);x.bezierCurveTo(134,-34,142,24,100,24);x.closePath()};P();x.fillStyle=a;x.fill();x.save();P();x.clip();x.fillStyle=b;x.beginPath();x.ellipse(-14,42,150,38,0,0,7);x.fill();x.restore();P();x.lineWidth=5/s;x.strokeStyle=K;x.stroke();x.restore()};
  const ca=dark?'#6a6490':nt?'#4a549a':pk?'#fff0f8':'#fff',cb=dark?'#4a4474':nt?'#39427f':pk?'#ffc4e0':'#c4def4';for(let i=0;i<4;i++)cloud(((i*290+60+T*(6+i*3))%(W+340))-170,[70,120,52,140][i],[.9,.6,.7,.46][i],ca,cb);
  if(pk)cloud(W*.5,46,1.9,'#ff9ccc','#ff7ab8');
  const wave=(y,amp,len,sp,c,l)=>{x.beginPath();x.moveTo(-10,H+10);for(let p=-10;p<=W+10;p+=10)x.lineTo(p,y+Math.sin(p/len+T*sp)*amp+Math.sin(p/len*2.3+T*sp*1.4)*amp*.35);x.lineTo(W+10,H+10);x.closePath();x.fillStyle=c;x.fill();x.lineWidth=5;x.strokeStyle=l||K;x.stroke()};
  const sc=dark?['#3a5a98','#2a4684','#1f3670','#152858']:nt?['#2f4f9f','#24408c','#1b3278','#122460']:pk?['#5fc8e8','#3fb0dc','#2a98cc','#1a7cb4']:['#3fb8ec','#1f98dc','#127cc4','#0b5fa4'];
  wave(hz,4,70,.7,sc[0]);
  if(fx==='turtle'){x.save();x.translate(W*.76,hz+34+Math.sin(T*1.2)*5);x.lineWidth=6;x.strokeStyle=K;x.fillStyle='#8fcf6a';x.beginPath();x.moveTo(-176,18);x.bezierCurveTo(-240,24,-262,-34,-226,-52);x.bezierCurveTo(-196,-66,-172,-34,-160,-8);x.fill();x.stroke();x.fillStyle='#3f9a5a';x.beginPath();x.moveTo(-180,30);x.bezierCurveTo(-160,-110,160,-110,180,30);x.closePath();x.fill();x.stroke();x.strokeStyle='#2a6b40';x.beginPath();x.moveTo(-90,-60);x.lineTo(-60,0);x.lineTo(60,0);x.lineTo(90,-60);x.moveTo(-60,0);x.lineTo(-80,30);x.moveTo(60,0);x.lineTo(80,30);x.stroke();x.strokeStyle=K;for(const [q,s] of [[-50,1],[10,1.25],[64,.9]]){x.save();x.translate(q,-70-(q===10?8:0));x.scale(s,s);x.fillStyle='#b8763f';x.fillRect(-4,-30,8,34);x.strokeRect(-4,-30,8,34);x.fillStyle='#5fc85a';x.beginPath();x.arc(0,-42,22,0,7);x.fill();x.stroke();x.restore()}x.fillStyle=K;x.beginPath();x.arc(-226,-28,5,0,7);x.fill();x.restore()}
  const big=/kraken|serpent|whirl|storm|ghost/.test(fx);
  if(seaFace&&seaFace.i&&big){const i=seaFace.i,h=H*(fx==='ghost'?.72:.92),w=h*i.naturalWidth/i.naturalHeight,y=hz-h*.60+Math.sin(T*1.1)*9;x.save();if(fx==='ghost')x.globalAlpha=.72+.18*Math.sin(T*2);x.translate(W*.75,0);x.rotate(Math.sin(T*.8)*.03);x.drawImage(i,-w/2,y,w,h);x.restore()}
  if(fx==='ghost'){x.save();x.globalAlpha=.5;x.translate(W*.75,hz+22+Math.sin(T*1.3)*6);x.scale(-1.35,1.35);ship(0,'#9fd0d8','#c4e4e8','#6aa0ac');x.restore()}
  wave(hz+34,7,60,1,sc[1]);
  if(fx==='whirl'){x.save();x.translate(W*.74,hz+92);x.strokeStyle='#dff6ff';for(let k=0;k<5;k++){x.lineWidth=7-k;x.beginPath();x.ellipse(0,0,190-k*36,58-k*11,0,T*2+k,T*2+k+4.6);x.stroke()}x.restore()}
  if(fx==='boat'){x.save();x.translate(W*.75,hz+62+Math.sin(T*1.7)*7);x.rotate(Math.sin(T*1.5)*.07);if(seaFace&&seaFace.i){const i=seaFace.i,w=170,h=w*i.naturalHeight/i.naturalWidth;x.save();x.beginPath();x.rect(-130,-240,260,246);x.clip();x.drawImage(i,-w/2,-150,w,h);x.restore()}x.fillStyle='#b8763f';x.strokeStyle=K;x.lineWidth=6;x.beginPath();x.moveTo(-104,-14);x.quadraticCurveTo(0,10,104,-14);x.lineTo(74,34);x.lineTo(-74,34);x.closePath();x.fill();x.stroke();x.beginPath();x.moveTo(-92,8);x.quadraticCurveTo(0,28,92,8);x.lineWidth=3;x.stroke();x.restore()}
  if(fx==='bottle'){x.save();x.translate(W*.74,hz+66+Math.sin(T*2)*8);x.rotate(.5+Math.sin(T*1.3)*.16);x.lineWidth=6;x.strokeStyle=K;x.fillStyle='#fff3c9';x.fillRect(-16,-34,32,58);x.fillStyle='rgba(95,210,140,.6)';x.beginPath();x.roundRect(-30,-54,60,96,18);x.fill();x.stroke();x.fillStyle='#b8763f';x.beginPath();x.roundRect(-13,-84,26,30,5);x.fill();x.stroke();x.restore()}
  function ship(r,h1,s1,s2){x.lineWidth=6;x.strokeStyle=K;const kk=.5+.5*Math.sin(T*1.6);x.beginPath();x.moveTo(-6,-6);x.lineTo(-6,-190);x.moveTo(-78,-4);x.lineTo(-78,-140);x.lineWidth=9;x.stroke();x.lineWidth=6;
    x.fillStyle=s1;x.beginPath();x.moveTo(0,-176);x.quadraticCurveTo(108+kk*12,-120,4,-38);x.quadraticCurveTo(30,-108,0,-176);x.closePath();x.fill();x.stroke();x.fillStyle=s2;x.beginPath();x.moveTo(-72,-128);x.quadraticCurveTo(-8+kk*8,-88,-70,-34);x.quadraticCurveTo(-52,-82,-72,-128);x.closePath();x.fill();x.stroke();x.beginPath();x.moveTo(44,-112);x.lineTo(60,-96);x.moveTo(60,-112);x.lineTo(44,-96);x.stroke();
    x.fillStyle=K;x.beginPath();x.moveTo(-6,-190);x.lineTo(-52-kk*6,-204);x.lineTo(-6,-168);x.fill();
    x.fillStyle=h1;x.beginPath();x.moveTo(-132,-34);x.lineTo(-96,-30);x.lineTo(-92,-8);x.lineTo(84,-8);x.quadraticCurveTo(120,-14,138,-40);x.quadraticCurveTo(136,30,92,48);x.lineTo(-96,48);x.quadraticCurveTo(-130,20,-132,-34);x.closePath();x.fill();x.stroke();x.lineWidth=5;x.strokeStyle='#ffc93c';x.beginPath();x.moveTo(-122,8);x.lineTo(114,8);x.stroke();x.strokeStyle=K;x.lineWidth=4;x.fillStyle='#ffe27a';for(const q of[-70,-20,30,76]){x.beginPath();x.arc(q,26,8,0,7);x.fill();x.stroke()}
    x.fillStyle='#dfe4f2';x.beginPath();x.moveTo(132,-44);x.lineTo(152,-74);x.lineTo(158,-54);x.lineTo(184,-46);x.lineTo(158,-28);x.closePath();x.fill();x.stroke()}
  const sy=hz+70+Math.sin(T*1.4)*6;x.save();x.translate(W*(sx||.32),sy);if(ss)x.scale(ss,ss);x.rotate(Math.sin(T*1.1)*.045);ship(1,shipC('hull','#8a5230'),shipC('stripe','#7a4fe0'),shipC('big','#fff8ea'));x.restore();
  wave(hz+104,9,54,1.3,sc[2]);x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=5;for(let i=0;i<9;i++){const p=((i*127+T*26)%(W+80))-40,y=hz+134+(i%3)*24;x.beginPath();x.moveTo(p,y);x.quadraticCurveTo(p+14,y-9,p+28,y);x.stroke()}wave(hz+168,8,48,1.6,sc[3]);
  const N=pk?22:fx==='fish'?16:fx==='updrain'?80:fx==='bubble'?20:fx==='mist'?9:0;for(let i=0;i<N;i++){const sp=(i*97)%W,ph=(t/(fx==='updrain'?5:fx==='bubble'?16:9)+i*83)%(H+120);x.strokeStyle=K;
    if(pk){x.save();x.translate(sp+Math.sin(T*2.4+i)*20,ph-60);x.rotate(Math.sin(T*3+i)*.4);x.lineWidth=4;x.fillStyle='#c98a55';x.beginPath();x.moveTo(-17,0);x.lineTo(17,0);x.lineTo(12,22);x.lineTo(-12,22);x.closePath();x.fill();x.stroke();x.fillStyle=['#ff8ac0','#fff3c2','#8fe0ff'][i%3];x.beginPath();x.arc(0,-2,19,Math.PI,0);x.closePath();x.fill();x.stroke();x.fillStyle='#e5352b';x.beginPath();x.arc(0,-22,6,0,7);x.fill();x.stroke();x.restore()}
    if(fx==='fish'){x.save();x.translate(sp,ph-60);x.rotate(1.2+Math.sin(T*5+i)*.4);x.lineWidth=4;x.fillStyle=['#ff9f1c','#2ec4b6','#ff6f9a'][i%3];x.beginPath();x.moveTo(-26,0);x.lineTo(-42,-13);x.lineTo(-42,13);x.closePath();x.fill();x.stroke();x.beginPath();x.ellipse(0,0,28,15,0,0,7);x.fill();x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(13,-4,5,0,7);x.fill();x.fillStyle=K;x.beginPath();x.arc(14,-4,2.5,0,7);x.fill();x.restore()}
    if(fx==='updrain'){x.strokeStyle='#e8f8ff';x.lineWidth=4;x.beginPath();x.moveTo(sp,H-ph);x.lineTo(sp+3,H-ph-24);x.stroke()}
    if(fx==='bubble'){x.lineWidth=4;x.strokeStyle='#fff';x.fillStyle='rgba(200,240,255,.28)';x.beginPath();x.arc(sp,H-ph,16+(i%4)*9,0,7);x.fill();x.stroke();x.beginPath();x.arc(sp,H-ph,10+(i%4)*7,3.6,4.6);x.stroke()}
    if(fx==='mist'){x.fillStyle='rgba(255,255,255,.34)';x.beginPath();x.ellipse((sp+T*24)%(W+400)-200,H*.42+(i%4)*52,230,34,0,0,7);x.fill()}}
  if(fx==='storm'){const f=Math.sin(T*1.9)>.93;if(f){x.fillStyle='rgba(255,255,255,.35)';x.fillRect(0,0,W,H);x.fillStyle='#fff3a0';x.strokeStyle=K;x.lineWidth=5;x.beginPath();x.moveTo(W*.55,0);x.lineTo(W*.49,120);x.lineTo(W*.535,116);x.lineTo(W*.47,260);x.lineTo(W*.60,92);x.lineTo(W*.555,96);x.lineTo(W*.61,0);x.closePath();x.fill();x.stroke()}x.strokeStyle='rgba(220,235,255,.6)';x.lineWidth=3;for(let i=0;i<60;i++){const p=(i*61+t*.9)%(W+60),y=(i*97+t*1.3)%(H+40);x.beginPath();x.moveTo(p,y);x.lineTo(p-10,y+28);x.stroke()}}}
function openSea(){const ev=seaEvent(),o=$('seaO');if(!o)return;o.hidden=false;$('seaT').textContent=ev.n;$('seaD').textContent=ev.d;const b=$('seaE');b.textContent='';evActs(ev,b,closeSea);if(!b.querySelector('button'))b.append(btn('big','Пливемо далі',closeSea));
  seaFace={i:null};const L=evLook(ev),me=seaFace;if(L)faceImg(L).then(i=>{me.i=i;if(reduce&&!o.hidden)drawSea(x,cv.width,cv.height,2000,fx)});
  const cv=$('seaC'),x=cv.getContext('2d'),fx=seaFx(ev),t0=performance.now();cancelAnimationFrame(seaRaf);const f=n=>{drawSea(x,cv.width,cv.height,reduce?2000:n-t0,fx);if(!reduce)seaRaf=requestAnimationFrame(f)};f(performance.now())}
/* ---------- the living sea on the «Море» screen ---------- */
let voyRaf=0;
function voyArt(){const cv=$('voyC');if(!cv||voyRaf)return;const x=cv.getContext('2d'),t0=performance.now();let last=0;const f=n=>{voyRaf=0;if(SCRN!=='sea'||VOY||BT||!$('intro').hidden){return}
  if(n-last>30){last=n;const r=cv.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight){const w=Math.round(r.width/r.height*440);if(Math.abs(w-cv.width)>4&&w>200)cv.width=Math.min(1500,Math.max(360,w));const sf=seaFace,hr=new Date().getHours(),fxN=seaFx(seaEvent())==='aurora'?'aurora':hr>=20||hr<6?'night':'calm';seaFace=null;drawSea(x,cv.width,cv.height,reduce?2000:n-t0,fxN,cv.width>760?.76:.56,cv.width>760?1.12:1);seaFace=sf}}
  if(!reduce)voyRaf=requestAnimationFrame(f)};voyRaf=requestAnimationFrame(f)}
/* ================= the great map: what stands where and what can be pressed; how it looks is in atlas.js ================= */
let MZ=0,mapKey='',mapSeen=0,atlasP=null;
// the pictures of the map are in their own file; the map appears as soon as it is here
const loadAtlas=()=>atlasP||(atlasP=addScript('atlas.js').then(()=>{mapKey='';if(world&&Array.isArray(world.islands)&&world.islands.length)renderWorld()}).catch(e=>{console.warn(e);atlasP=null}));
const mzFit=()=>{const m=$('map');return Math.max(.06,Math.min((m.clientWidth||900)/GW,(m.clientHeight||440)/GH))};
function renderWorld(){
  if(!world||!Array.isArray(world.islands)||!world.islands.length){$('world').hidden=true;return}
  $('world').hidden=false;const isl=world.islands,P=pos(),cur=isl[P.c],nx=isl[P.n],T=reach(),st=voyStat(T);
  $('seaName').textContent=st.sea+(arcOf(P.c)?' · '+arcOf(P.c):'');
  const ship=world.ship&&world.ship.name?'Корабель «'+world.ship.name+'» ':'Твій корабель ',v=$('voy'),wall=T<total?T===GATE.u?GATE:WELL:null;v.textContent='';
  if(wall===WELL&&passed('well')){const n=lampN();v.append(ship+'стоїть перед другим хребтом. ',...(inv.deep?['Дорога за нього лежить через Підземне море: '+(n<3?'ліхтарів запалено '+n+' з 3, і ':'усі три ліхтарі горять, і '),el('b',null,'Донна Брама'),n<3?' чекає на їхнє світло.':' чекає на бій зі стражем.']:['Дорога за нього веде вниз, і її вже відкрито: ',el('b',null,WELL.n),'.']))}
  else if(wall)v.append(ship+'стоїть перед хребтом. Нагороди вже досить, але далі пускають лише після бою: ',el('b',null,wall.n),'.');
  else if(nx)v.append(ship+'пливе від острова ',el('b',null,cur.name),' до острова ',el('b',null,nx.name),'. Лишилося '+fmt((+nx.unlock||0)-total)+' беллі.');else v.append(ship+'стоїть біля острова ',el('b',null,cur.name),'. Далі тільки водоспад у небо.');
  $('barI').style.width=(P.f*100).toFixed(1)+'%';$('voyS').textContent=isDeep()?'Корабель зараз унизу, у Підземному морі. '+(passed('g2')?'Донна Брама відчинена, тож можна піднятися одразу за Хребет.':'Ліхтарів запалено: '+lampN()+' з 3.'):'Сьогодні в морі: '+seaEvent().n+'. Стань за штурвал, лови вітер, причалюй до островів і шукай скарби у хвилях.';$('btnVoy').textContent=isDeep()?'Продовжити плавання':'Вийти в море';
  mapSeen=seenSecs().size;const vs=$('voySt');vs.textContent='';for(const[a,b]of[[fmt(st.mi)+' із '+fmt(st.all),'миль пройдено'],[(P.c+1)+' із '+isl.length,'островів Великого Шляху'],[Object.keys(inv.wild||{}).filter(k=>WILDid[k]).length+' із '+WILD.length,'диких островів знайдено'],[FORTS.filter(fortWon).length+' із '+FORTS.length,'фортів Патруля взято'],[(inv.wars&&inv.wars.liberation?1:0)+(world.crowns||[]).filter(k=>k.defeated).length+' із '+(1+(world.crowns||[]).length),'чужих володінь звільнено'],[mapSeen+' із '+SECX*SECY,'квадратів карти відкрито']]){const d=el('div');d.append(el('b',null,a),el('span',null,b));vs.append(d)}
  $('voyR').textContent=st.rank;
  if(sel===null||lastC!==P.c){sel=P.c;lastC=P.c}
  const oth=boardShips();if(typeof sel==='string'&&(sel[0]==='c'&&!(world.crowns||[])[+sel.slice(1)]||sel[0]==='p'&&!PLACES[+sel.slice(1)]||sel[0]==='w'&&!WILD[+sel.slice(1)]||sel[0]==='f'&&!FORTS[+sel.slice(1)]||sel[0]==='o'&&!oth[+sel.slice(1)]))sel=P.c;
  if(SCRN==='sea'){drawMap();if(typeof ATLAS!=='undefined'){if(PST)PST.home($('postC'));else loadPost().catch(e=>console.warn(e))}}
  renderPanel(P);renderCrew(P);renderRivals()}
/* the upper sheet: everything that can be pressed, the road, ships and names */
function drawMap(){
  if(typeof ATLAS==='undefined'){loadAtlas();return}
  const A=ATLAS,K=A.K,isl=world.islands,P=pos(),nx=isl[P.n],R=routePts(),T=reach(),st=voyStat(T),box=$('map'),S=seenSecs(),O={GW,GH,RID,GY,ridgeX,S,secOf,SECX,SECY},sea=(x,y)=>S.has(secOf(x,y));let g='',lb='',rd='';
  const spot=(cls,at,k,name,art)=>{g+=`<g class="isl ${cls}${sel===k?' sel':''}" ${at} tabindex="0" role="button" aria-label="${esc(name)}">${art}</g>`};
  // a name never leaves the sheet
  const lab=(x,y,t,sm)=>{const w=String(t).length*(sm?12.4:13.2);lb+=`<text class="lbl${sm?' sm':''}" x="${Math.round(Math.max(w/2+8,Math.min(GW-w/2-10,x)))}" y="${Math.round(y)}" text-anchor="middle">${esc(t)}</text>`};
  const flag=(x,y,s=1.2,c='#e5352b')=>`<g transform="translate(${x} ${y}) scale(${s})" stroke="${K}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${A.T.flag(c)}</g>`,ask1=(x,y)=>`<text x="${x}" y="${y+11}" text-anchor="middle" class="mq">?</text>`,mist=(x,y,r,s)=>`<path class="land" d="${A.coast(x,y,r*1.1,r*.85,s)}" fill="#fff" opacity=".34" stroke="#fff" stroke-width="3" stroke-dasharray="7 7"/>`;
  // the road
  for(let i=0;i<R.length-1;i++){const a=R[i],b=R[i+1],dn=i<st.k,c=bend(a,b),d=`M${a.x} ${a.y}Q${c[0].toFixed(0)} ${c[1].toFixed(0)} ${b.x} ${b.y}`;g+=`<path d="${d}" fill="none" stroke="${K}" stroke-width="${dn?14:9}" stroke-linecap="round" stroke-dasharray="${dn?'1 21':'16 20'}" stroke-opacity="${dn?.75:i===st.k?.5:.2}"/><path d="${d}" fill="none" stroke="${dn?'#ff4a36':'#fff'}" stroke-width="${dn?9:5}" stroke-linecap="round" stroke-dasharray="${dn?'1 21':'16 20'}" stroke-opacity="${i<=st.k?1:.6}"/>`}
  rd=g;g='';
  spot('gatem','data-p="g"','g',GATE.n,A.gate(ridgeX(0,GY),GY,passed('g1'),0,!sea(RID[0]-20,GY-40)||!sea(RID[0]-20,GY+40)));lab(RID[0]+14,GY+84,GATE.n);
  spot('gatem','data-p="g2"','g2',GATE2.n,A.gate(ridgeX(1,GY),GY,passed('g2'),1,!sea(RID[1]-20,GY-40)||!sea(RID[1]-20,GY+40)));lab(RID[1]+10,GY+84,GATE2.n);
  spot('wellm','data-p="d"','d',WELL.n,A.well(WELL.x,WELL.y,passed('g2')));lab(WELL.x-20,WELL.y-54,WELL.n,1);
  isl.forEach((s,i)=>{const q=stateOf(i,P),sh=q!=='fog',X=+s.x,Y=+s.y,l=A.LAND[s.id]||['#8fdc6a','#ffe6ab','#b98a4e',46,1.1,[]],r=l[3];
    let h=sh?A.isle({x:X,y:Y,r,k:l[4],l,a:A.MARK[s.id]||'',d:l[5],s:i+3,as:1.42}):A.guess(X,Y,r*.8,i+3,l[4],1)+ask1(X,Y);
    if(q==='past')h+=flag(X+r+4,Y+8);if(sh&&s.boss)h+=`<g transform="translate(${X-r-8} ${Y-22})"><circle r="14" fill="${s.boss.defeated?'#8a93a8':'#e5352b'}" stroke="${K}" stroke-width="3.5"/><path d="${s.boss.defeated?'M-6 0l5 5 8-9':'M-5-5l10 10M5-5l-10 10'}" stroke="#fff" stroke-width="3.6" fill="none"/></g>`;
    spot('',`data-i="${i}"`,i,sh?s.name:'Невідомий острів',h);lab(X,Y+r*.86+(sh?36:30),sh?s.name:kfmt(+s.unlock||0),!sh)});
  WILD.forEach((w,i)=>{const f=inv.wild&&inv.wild[w.id],op=T>=w.u,l=A.WLAND[w.k]||['#8fdc6a'],k='w'+i;
    spot('wildm'+(f||op?'':' off'),`data-p="${k}"`,k,f?w.n:op?'Щось видно в морі':'Невідома земля',f?A.isle({x:w.x,y:w.y,r:32,l,a:A.WILDM[w.k]||'',s:i+50,sw:3.4,as:1,h:8,w:.62}):op?A.guess(w.x,w.y,31,i+50,1.1,1)+`<circle cx="${w.x}" cy="${w.y}" r="19" fill="#ffc93c" stroke="${K}" stroke-width="3.500"/><path d="M${w.x-6} ${w.y-5}a6 6 0 1 1 8 6q-2 1-2 4M${w.x} ${w.y+10}v.5" fill="none" stroke="${K}" stroke-width="4" stroke-linecap="round"/>`:sea(w.x,w.y)?mist(w.x,w.y,24,i+50):A.guess(w.x,w.y,25,i+50));
    if(f)lab(w.x,w.y+56,w.n,1);
    if(f&&PST&&PST.want(w))g+=`<g transform="translate(${w.x+30} ${w.y-34})" pointer-events="none"><rect x="-17" y="-12" width="34" height="24" rx="4" fill="${PST.inc(w)?'#ffc93c':'#fff8ea'}" stroke="${K}" stroke-width="3.5"/><path d="M-15-9L0 3 15-9" fill="none" stroke="${K}" stroke-width="3.5" stroke-linejoin="round"/></g>`});
  FORTS.forEach((q,i)=>{const op=T>=q.u,won=fortWon(q),k='f'+i,F=A.FORT[q.id];spot('fortm',`data-p="${k}"`,k,q.n,op?A.isle({x:q.x,y:q.y,r:43,k:1.15,l:F.l,a:F.a,d:won?F.d.map(z=>z[0]==='flag'?[...z.slice(0,4),'#e5352b']:z):F.d,s:i+31,as:1.2}):A.guess(q.x,q.y,36,i+31,1.15,1)+flag(q.x-4,q.y+16,1.3,'#3f6fc0'));if(won)g+=`<g pointer-events="none">${flag(q.x+46,q.y+4,1.25)}</g>`;if(op&&!won)g+=`<g transform="translate(${q.x+46} ${q.y-34})" pointer-events="none"><circle r="15" fill="#3f6fc0" stroke="${K}" stroke-width="3.5"/><path d="M-6-6L6 6M6-6L-6 6" stroke="#fff" stroke-width="4" stroke-linecap="round"/></g>`;lab(q.x,q.y+66,op?q.n:'Форт · '+kfmt(q.u),1)});
  (world.crowns||[]).forEach((k,ci)=>{const op=T>=(+k.unlock||0),X=+k.x,Y=+k.y,C=A.CROWN[k.id],n='c'+ci;if(!C)return;
    const cr=(y,c)=>`<g transform="translate(${X} ${y})" stroke="${K}" stroke-width="4" stroke-linejoin="round"><path d="M-23 15l-7-27 14 9 16-19 16 19 14-9-7 27z" fill="${c}"/><path d="M-21 9h42" stroke-width="3"/><circle cy="1" r="4.500" fill="${esc(k.color||'#fff')}"/></g>`;
    spot('crownm',`data-c="${ci}"`,n,op?k.domain:'Володіння Корони',(op?A.isle({x:X,y:Y,r:57,k:1.12,l:C.l,a:C.a,d:C.d,s:ci+21,h:15,as:1.4}):A.isle({x:X,y:Y,r:52,k:1.12,l:['#4a3a80','#6a58a4','#2c1f56'],a:A.dark(C.a),d:C.d.map(q=>q.slice(0,4)),s:ci+21,h:14,as:1.3,tone:1}))+cr(Y-(op?78:66),k.defeated?'#aab2c4':op?'#ffc93c':'#8f7ad0')+(k.defeated?flag(X+58,Y+8,1.4):''));lab(X,Y+(op?92:84),op?k.domain:'Корона · '+kfmt(+k.unlock||0),!op)});
  PLACES.forEach((q,pi)=>{if(q.need&&!(inv.wars&&inv.wars[q.need]))return;const[X,Y]=GEOPOS[q.id],op=T>=q.unlock,C=A.SPOT[q.id],k='p'+pi;spot('placem',`data-p="${pi}"`,k,op?q.name:'Дивний острів',op?A.isle({x:X,y:Y,r:41,k:1.1,l:C.l,a:C.a,d:C.d,s:pi+44,as:1.14}):A.guess(X,Y,34,pi+44,1.1,1)+ask1(X,Y));lab(X,Y+64,op?q.short||q.name:kfmt(q.unlock),1)});
  {const C=A.SPOT.home,{x,y}=HOMEPOS;spot('homem','data-p="h"','h','Мій острів',A.isle({x,y,r:42,k:1.1,l:C.l,a:C.a,d:C.d,s:77,as:1.14}));lab(x,y+68,'Мій острів')}
  const boat=(x,y,s,c,c2,cls,ex='')=>`<g class="${cls}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s})" stroke="${K}" stroke-width="3" stroke-linejoin="round" ${ex}><ellipse cy="24" rx="34" ry="7" fill="#fff" stroke="none" opacity=".75"/><g class="bob"><path d="M-28 6h56l4-9-6 27h-44z" fill="#8a5230"/><path d="M-26 12h52" stroke="#ffc93c"/><path d="M0 6v-52M-14 6v-34"/><path d="M3-44q26 16 0 42z" fill="${c}"/><path d="M-12-30q-17 14 0 32 6-16 0-32z" fill="${c2}"/><path d="M0-46l-17-7v13z" fill="#1a1028"/></g></g>`;
  // ships of the other people who sail this sea
  boardShips().forEach((o,j)=>{const{x,y}=o,k='o'+j;spot('oship',`data-p="${k}"`,k,'Корабель: '+o.n,boat(x,y,.92,o.c||'#e5532b','#fff8ea','land'));lab(x,y-50,o.n,1)});
  rivalSpots().forEach(({r,i,x,y})=>{const k='r'+i,L=RSHIP[r.id][2];spot('oship',`data-p="${k}"`,k,'Корабель: '+r.name,boat(x,y,1.12,L.trim,L.sail,'land')+`<g transform="translate(${x+34} ${y-36})"><circle r="13" fill="${r.challengeDone?'#ffc93c':'#e5352b'}" stroke="${K}" stroke-width="3.5"/><path d="M-5-5L5 5M5-5L-5 5" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/></g>`);lab(x,y+48,foeN(r),1)});
  let sx=st.x,sy=st.y;const hb=[st.a,st.b].filter(Boolean).map(p=>[p,Math.hypot(sx-p.x,sy-p.y)]).sort((a,b)=>a[1]-b[1])[0];if(hb&&hb[1]<104){sx=hb[0].x+(hb[0].x>220?-112:112);sy=hb[0].y+10;if(hb[0].g===2){sx=WELL.x-36;sy=WELL.y+88}}
  if(nx&&T>=total){const ev=seaEvent(),mx=(sx+(+nx.x))/2+34,my=(sy+(+nx.y))/2-46;g+=`<g class="evm" tabindex="0" role="button" aria-label="Подія в морі: ${esc(ev.n)}"><g transform="translate(${mx.toFixed(0)} ${my.toFixed(0)}) scale(1.3)"><path d="M0 30l-9-13a21 21 0 1 1 18 0z" fill="#ffc93c" stroke="${K}" stroke-width="4" stroke-linejoin="round"/><path d="M0-12v13M0 8v.5" stroke="${K}" stroke-width="5" stroke-linecap="round"/></g></g>`}
  g+=boat(sx,sy,1.6,shipC('stripe','#7a4fe0'),shipC('big','#fff8ea'),'myship',`data-x="${sx.toFixed(0)}" data-y="${sy.toFixed(0)}" aria-hidden="true"`);
  const nm=(x,y,t,c='',ex='')=>`<text class="sean ${c}${sea(x,y)?'':' ink'}" ${ex||`x="${x}" y="${y}"`} text-anchor="middle">${esc(t)}</text>`,ri=(i,y)=>nm(RID[i],y,'Хребет Світу','ri',`transform="translate(${(ridgeX(i,y)-10).toFixed(0)} ${y}) rotate(90)"`);let nl=SEAS.map(q=>nm(q[1],q[2],q[0],q[3])).join('')+ri(0,330)+ri(1,1430);
  let gr='';for(let i=0;i<SECX;i++)gr+=`<text class="grd${S.has(i)?'':' ink'}" x="${i*300+150}" y="28" text-anchor="middle">${secName(i)[0]}</text>`;for(let j=0;j<SECY;j++)gr+=`<text class="grd${S.has(j*SECX)?'':' ink'}" x="18" y="${j*300+160}">${j+1}</text>`;
  const key=[...S].sort((a,b)=>a-b).join(','),fix=s=>s.replace(/(\.\d)00\b/g,'$1');
  if(!box.firstChild||mapKey!==key){mapKey=key;box.innerHTML=fix(`<div class="mapin"><svg class="mbase" viewBox="0 0 ${GW} ${GH}" aria-hidden="true">${A.base(O)}</svg><svg class="mtop" viewBox="0 0 ${GW} ${GH}" role="img" aria-label="Карта світу з островами"></svg></div>`)}
  box.querySelector('.mtop').innerHTML=fix(`<g class="det" pointer-events="none">${nl}${rd}</g>`+A.ridge(0,O)+A.ridge(1,O)+`<g class="det">${g}<g pointer-events="none">${lb}${gr}</g></g>`+overArt(A,P,R,T,st,sea));
  const ls=box.querySelector('.matl'),ln=seaList(P,T,st);if(ls)ls.replaceWith(ln);else box.append(ln);mapZoom(MZ||0,1)}
/* the whole world at once: small signs keep their size, under the sheet lies the list of five seas */
const SEA5=[['Світанкове море','#2f9fe0',[552,1372],[562,1374],[590,1400]],['Крижане море','#a8e2f6',[600,390],[600,352],[590,440]],['Сутінкове море','#a07ae8',[1890,610],[1880,364],[1790,430]],['Бурштинове море','#f4b445',[1560,1395],[1790,1416],[1790,1400]],['Новий Обрій','#5a86f0',[3070,540],[3080,602],[2990,900]]];
const sea5=(x,y)=>x>=ridgeX(1,y)?4:x<ridgeX(0,y)?(y>=900?0:1):y>=900?3:2;
const OVI={crown:(c,b)=>`<circle r="10.5" fill="${b}" stroke="#1a1028" stroke-width="1.8"/><path d="M-5.600 5.200l-2-7.800 3.900 2.500 3.700-5.200 3.700 5.200 3.900-2.500-2 7.800z" fill="${c}" stroke="#1a1028" stroke-width="1.4" stroke-linejoin="round"/>`,
 fort:c=>`<circle r="9" fill="#fff" fill-opacity="0"/><path d="M-3.500 7v-14" stroke="#1a1028" stroke-width="2.4" stroke-linecap="round"/><path d="M-3.500-7h10l-2.800 3.300 2.800 3.300h-10z" fill="${c}" stroke="#1a1028" stroke-width="1.5" stroke-linejoin="round"/>`,
 gate:(c,op)=>`<path d="M-6.500 7v-8a6.500 6.500 0 0 1 13 0v8z" fill="${c}" stroke="#1a1028" stroke-width="1.8" stroke-linejoin="round"/>${op?'':'<path d="M-2.400 6.500v-11.500M2.400 6.500v-11.500" stroke="#1a1028" stroke-width="1.4"/>'}`,
 ship:(a,b,s=1)=>`<g transform="scale(${s})" stroke="#1a1028" stroke-width="1.5" stroke-linejoin="round"><path d="M-9 3h18l-3 6h-12z" fill="#8a5230"/><path d="M1-10q9 5 0 11z" fill="${a}"/><path d="M-1-8q-7 4.500 0 9z" fill="${b}"/></g>`,
 isle:c=>`<circle r="5.600" fill="#fff"/><circle r="4.400" fill="${c}" stroke="#1a1028" stroke-width="1.7"/>`,land:'<circle r="3.500" fill="#fff6dc" stroke="#6b3f1c" stroke-width="1.600"/>',wild:'<circle r="1.700" fill="#7a4f22" fill-opacity=".72"/>',seen:'<circle r="3" fill="#ffc93c" stroke="#1a1028" stroke-width="1.400"/>',found:'<path d="M0-4.400l4.400 4.400-4.400 4.400-4.400-4.400z" fill="#8ff0a0" stroke="#1a1028" stroke-width="1.500" stroke-linejoin="round"/>',home:'<path d="M-7 .5L0-6.500l7 7h-2v6h-10v-6z" fill="#ffd23c" stroke="#1a1028" stroke-width="1.600" stroke-linejoin="round"/>'};
function overArt(A,P,R,T,st,sea){let g='';const mk=(x,y,at,name,art)=>`<g class="isl" ${at} data-x="${x}" data-y="${y}" transform="translate(${x} ${y})" role="button" tabindex="0" aria-label="${esc(name)}"><g class="mk">${art}</g></g>`;
  let dn='',fu='';for(let i=0;i<R.length-1;i++){const a=R[i],b=R[i+1],c=bend(a,b),d=`M${a.x} ${a.y}Q${c[0].toFixed(0)} ${c[1].toFixed(0)} ${b.x} ${b.y}`;if(i<st.k)dn+=d;else fu+=d}
  g+=`<g pointer-events="none" fill="none" stroke-linecap="round"><path class="ovf" d="${fu}"/><path class="ovd a" d="${dn}"/><path class="ovd" d="${dn}"/></g>`;
  WILD.forEach((w,i)=>{const f=inv.wild&&inv.wild[w.id],op=T>=w.u;g+=mk(w.x,w.y,`data-p="w${i}"`,f?w.n:op?'Щось видно в морі':'Невідома земля',f?OVI.found:op?OVI.seen:OVI.wild)});
  PLACES.forEach((q,i)=>{if(q.need&&!(inv.wars&&inv.wars[q.need]))return;const[X,Y]=GEOPOS[q.id],op=T>=q.unlock;g+=mk(X,Y,`data-p="${i}"`,op?q.name:'Дивний острів',op?OVI.isle('#d8b4ff'):OVI.land)});
  world.islands.forEach((s,i)=>{const sh=stateOf(i,P)!=='fog',l=A.LAND[s.id]||['#8fdc6a'];g+=mk(+s.x,+s.y,`data-i="${i}"`,sh?s.name:'Невідомий острів',sh?OVI.isle(l[0]):OVI.land)});
  g+=mk(HOMEPOS.x,HOMEPOS.y,'data-p="h"','Мій острів',OVI.home);
  FORTS.forEach((q,i)=>g+=mk(q.x,q.y,`data-p="f${i}"`,q.n,OVI.fort(fortWon(q)?'#e5352b':'#4f86e8')));
  g+=mk(ridgeX(0,GY).toFixed(0),GY,'data-p="g"',GATE.n,OVI.gate(passed('g1')?'#8fe0a4':'#b9c0d4',passed('g1')))+mk(ridgeX(1,GY).toFixed(0),GY,'data-p="g2"',GATE2.n,OVI.gate(passed('g2')?'#ffe08a':'#b9c0d4',passed('g2')))+mk(WELL.x-26,WELL.y,'data-p="d"',WELL.n,`<ellipse rx="7.500" ry="5.600" fill="#bff3ff" stroke="#1a1028" stroke-width="1.700"/><ellipse rx="3.700" ry="2.400" fill="#10204a"/>`);
  (world.crowns||[]).forEach((k,i)=>{const op=T>=(+k.unlock||0);g+=mk(+k.x,+k.y,`data-c="${i}"`,op?k.domain:'Володіння Корони',OVI.crown(k.defeated?'#aab2c4':'#ffc93c',k.defeated?'#e8ecf6':op?'#e5532b':'#4a3a80'))});
  rivalSpots().forEach(({r,i,x,y})=>g+=mk(x.toFixed(0),y.toFixed(0),`data-p="r${i}"`,'Корабель: '+r.name,OVI.ship('#e5352b','#ffd9c8',.72)));
  boardShips().forEach((o,j)=>{g+=mk(o.x.toFixed(0),o.y.toFixed(0),`data-p="o${j}"`,'Корабель: '+o.n,OVI.ship(o.c||'#e5532b','#fff8ea',.72))});
  g+='<g pointer-events="none">'+SEA5.map((q,i)=>`<g class="ovk" transform="translate(${q[2][0]} ${q[2][1]})"><g class="mk"><circle r="9.500" fill="${q[1]}" stroke="#1a1028" stroke-width="2"/><text y="4.900" text-anchor="middle">${i+1}</text></g></g><text class="ovn${sea(...q[2])?'':' ink'}" x="${q[3][0]}" y="${q[3][1]}" text-anchor="middle">${q[0]}</text>`).join('')
    +`<g transform="translate(${st.x.toFixed(0)} ${st.y.toFixed(0)})"><g class="mk"><circle class="ovp" r="15" fill="none" stroke="#ff3a2a" stroke-width="2.4"/><circle r="13" fill="#fff" fill-opacity=".9" stroke="#1a1028" stroke-width="1.800"/>${OVI.ship(shipC('stripe','#7a4fe0'),shipC('big','#fff8ea'),1.02)}</g></g></g>`;
  return`<g class="ovr">${g}</g>`}
function seaList(P,T,st){const d=el('div','matl'),here=sea5(st.x,st.y),all=[...world.islands.map((s,i)=>[+s.x,+s.y,/past|here/.test(stateOf(i,P))]),...WILD.map(w=>[w.x,w.y,!!(inv.wild&&inv.wild[w.id])])],box=el('div','mseas');
  SEA5.forEach((q,i)=>{const L=all.filter(p=>sea5(p[0],p[1])===i),k=(world.crowns||[]).find(k=>sea5(+k.x,+k.y)===i),b=el('button','msea'),t=el('span','t'),lock=i===4?!passed('g2'):i>1&&!passed('g1');b.type='button';b.style.setProperty('--sc',q[1]);
    const nm=el('b',null,q[0]),tag=i===here?el('em',null,'ти тут'):lock?el('em','lk',i===4?'за другим Хребтом':'за Брамою'):null,in2=el('span','s');if(tag)nm.append(tag);in2.append(el('span',null,L.filter(p=>p[2]).length+' із '+L.length+' островів'));if(k)in2.append(el('span',null,'Корона: '+String(k.name).split('«')[0].trim()));t.append(nm,in2);
    b.append(el('i',null,String(i+1)),t);b.addEventListener('click',()=>{const m=$('map'),[x,y]=q[4];mapZoom(Math.max(.3,Math.min(.62,m.clientWidth/1180)));mapSee(0,{x,y});m.focus({preventScroll:true})});box.append(b)});
  const key=el('p','mkey'),ic=(a,t,r=12)=>{const s=el('span');s.innerHTML='<svg viewBox="'+[-r,-r,2*r,2*r].join(' ')+'" aria-hidden="true">'+a+'</svg>';s.append(t);key.append(s)};
  ic(OVI.isle('#8fdc6a'),'Великий Шлях',8);ic(OVI.seen,'дикий острів',5.5);ic(OVI.crown('#ffc93c','#4a3a80'),'Корона');ic(OVI.fort('#4f86e8'),'форт');ic(OVI.gate('#b9c0d4'),'прохід');ic(OVI.ship('#e5352b','#ffd9c8',1.1),'суперник');
  d.append(el('p','mhint','Торкнися моря чи острова, щоб наблизити'),box,key);return d}
// zoom keeps the middle of the picture in its place
const mzNear=()=>Math.max(mzFit(),$('map').clientWidth<600?.62:.78);
// a touch on the whole world brings that place nearer
function overTap(e){const m=$('map'),q=m.firstElementChild;if(e.target.closest('.matl'))return;const r=q.getBoundingClientRect(),x=(e.clientX-r.left)/MZ,y=(e.clientY-r.top)/MZ;if(x<0||y<0||x>GW||y>GH)return;let g=e.target.closest('.isl'),b=15/MZ;if(!g)for(const n of q.querySelectorAll('.ovr .isl')){const d=Math.hypot(+n.dataset.x-x,+n.dataset.y-y);if(d<b){b=d;g=n}}overGo(g,g?{x:+g.dataset.x,y:+g.dataset.y}:{x,y})}
function overGo(g,p){if(g)pickSpot(g);mapZoom(mzNear());mapSee(0,p)}
function mapZoom(z,keep,cx,cy){const m=$('map'),q=m.firstElementChild;if(!q||!m.clientWidth)return;const f=mzFit(),was=MZ;if(!z)z=mzNear();if(keep&&m.classList.contains('ov'))z=f;z=Math.max(f,Math.min(1.6,z));const ax=cx??m.clientWidth/2,ay=cy??m.clientHeight/2,X=was?(m.scrollLeft+ax)/was:0,Y=was?(m.scrollTop+ay)/was:0;MZ=z;q.style.width=Math.round(GW*z)+'px';q.style.height=Math.round(GH*z)+'px';q.style.setProperty('--z',z.toFixed(3));const ov=z<f*1.04;q.style.setProperty('--mk',Math.min(1.4,Math.max(1,m.clientWidth/560)).toFixed(2));m.classList.toggle('ov',ov);q.style.marginTop=ov?'':Math.max(0,Math.round((m.clientHeight-GH*z)/2))+'px';q.classList.toggle('far',z<.5);q.classList.toggle('ovw',z<.28);q.classList.toggle('tiny',z<.17);
  if(was){if(was!==z||!keep){m.scrollLeft=X*z-ax;m.scrollTop=Y*z-ay}}else mapSee()}
function mapSee(smooth,p){const m=$('map'),s=m&&m.querySelector('.myship');if(!s)return;if(!MZ){mapZoom(0,1);if(!p)return}m.scrollTo({left:(p?p.x:+s.dataset.x)*MZ-m.clientWidth/2,top:(p?p.y:+s.dataset.y)*MZ-m.clientHeight/2,behavior:smooth&&!reduce?'smooth':'auto'})}
function mapInit(){const m=$('map');let d=null,mv=0;
  m.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button)return;d=[e.clientX,e.clientY,m.scrollLeft,m.scrollTop];mv=0});
  addEventListener('pointermove',e=>{if(!d)return;const x=e.clientX-d[0],y=e.clientY-d[1];if(!mv&&Math.hypot(x,y)<5)return;mv=1;m.classList.add('grab');m.scrollLeft=d[2]-x;m.scrollTop=d[3]-y});
  addEventListener('pointerup',()=>{if(d){d=null;m.classList.remove('grab');setTimeout(()=>mv=0,30)}});
  m.addEventListener('click',e=>{if(mv){e.stopImmediatePropagation();e.preventDefault()}},true);
  m.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const r=m.getBoundingClientRect();mapZoom(MZ*Math.exp(-e.deltaY*.004),0,e.clientX-r.left,e.clientY-r.top)},{passive:false});
  let pz=null;m.addEventListener('touchmove',e=>{if(e.touches.length!==2){pz=null;return}e.preventDefault();const[a,b]=e.touches,r=m.getBoundingClientRect(),l=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),c=[(a.clientX+b.clientX)/2-r.left,(a.clientY+b.clientY)/2-r.top];if(!pz){pz=[l,MZ];return}mapZoom(pz[1]*l/pz[0],0,c[0],c[1])},{passive:false});m.addEventListener('touchend',()=>pz=null);
  $('mzI').addEventListener('click',()=>mapZoom(MZ*1.45));$('mzO').addEventListener('click',()=>mapZoom(MZ/1.45));$('mzS').addEventListener('click',()=>{if(MZ<.6)mapZoom(.85);mapSee(1)});$('mzA').addEventListener('click',()=>{const m=$('map');mapZoom(mzFit());m.scrollTo(0,0);if(m.getBoundingClientRect().top<70)m.scrollIntoView({block:'start',behavior:reduce?'auto':'smooth'})});
  addEventListener('resize',()=>{if(MZ&&SCRN==='sea')mapZoom(MZ,1)})}
/* what lies at the chosen place */
function sailBtn(key,txt){return btn('big',txt||'Плисти сюди',()=>openVoyage({to:key}),'wheel')}
function wildPanel(i){const w=WILD[i],pn=$('panel'),f=inv.wild&&inv.wild[w.id];pn.textContent='';
  if(!f){pn.append(el('h3',null,'Щось видно в морі'),el('p','st',seaAt(w.x,w.y)+', квадрат '+secName(secOf(w.x,w.y))),el('p',null,'На обрії видно невідому землю. Допливи туди сам, і вона назавжди з\'явиться на карті з усім, що на ній сховано.'),sailBtn('w:'+w.id));
    const b=btn('mini gh','Відправити шлюпку за 250 золота',async()=>{if((inv.gold||0)<250){note('Для шлюпки треба 250 золота.');return}if(!(await ask('Відправити шлюпку за 250 золота? Вона знайде острів, але плисти самому цікавіше.')))return;await saveInv(n=>{n.gold-=250});wildFound(w)});pn.append(b);return}
  pn.append(el('h3',null,w.n),el('p','st','Дикий острів · '+seaAt(w.x,w.y)),el('p',null,w.d),el('p','mu',PST&&PST.want(w)?PST.met(w.id)?'У твоїй торбі лист на цей острів.':'На пристані на тебе чекає хтось новий.':'✓ Знайдено й нанесено на карту.'),sailBtn('w:'+w.id,'Плисти ще раз'))}
function wildLoot(w){const r=rng(hashS('wild'+w.id)),t=Math.log10(w.u/1e6+1);return{gold:Math.round((160+t*170)*(.8+r()*.5)/10)*10,pearls:1+Math.floor(t*1.6),items:[pickArt(r,w.u>=4e8?'e':w.u>=3e7?'r':'c')]}}
async function wildFound(w){if(inv.wild&&inv.wild[w.id])return null;const L=wildLoot(w);await saveInv(n=>{n.wild=n.wild||{};n.wild[w.id]=todayKey();n.gold+=L.gold;n.pearls+=L.pearls;for(const id of L.items)n.items[id]=(n.items[id]||0)+1;n.seen=n.seen||{};n.seen[secOf(w.x,w.y)]=1});showLoot(L,'Відкриття: '+w.n);renderWorld();return L}
function gatePanel(n){const G=n===2?GATE2:GATE,op=passed(n===2?'g2':'g1'),pn=$('panel');pn.textContent='';pn.append(el('h3',null,G.n),el('p','st',op?'Прохід відкрито':n===2?'Зачинено зсередини':total>=G.u?'Чекає на штурм':'Штурм можливий з нагородою '+fmt(G.u)),el('p',null,G.d));
  if(op)pn.append(el('p',null,n===2?'Стулки розійшлися, і крізь хребет ллється тепле світло. Далі лежить Новий Обрій.':'Кам\'яні сторожі опустили списи. За хребтом Велика Течія підхопить корабель сама.'));else if(n===2)pn.append(el('p',null,'Перед брамою в морі кружляє Колодязь Світу. Схоже, інакше як через нього на той бік не потрапити.'+(inv.deep?' Ліхтарів унизу запалено: '+lampN()+' з 3.':'')));else pn.append(...siegeBox(SG1));
  if(op&&n!==2)pn.append(...siegeBox(SG1));pn.append(sailBtn(n===2?'gate2':'gate',op?'Плисти крізь Браму':'Підплисти й подивитися'))}
function fortPanel(i){const q=FORTS[i],pn=$('panel'),op=reach()>=q.u;pn.textContent='';pn.append(el('h3',null,op?q.n:'Форт Патруля'),el('p','st',fortWon(q)?'Узято: тут твій прапор':op?'Форт Патруля · '+seaAt(q.x,q.y):'Відкриється з нагородою '+fmt(q.u)));
  if(!op){pn.append(el('p',null,'На старій карті тут намальовано вежу з прапором Патруля й зроблено помітку: «обходити».'));return}pn.append(el('p',null,q.d),...siegeBox(q),sailBtn('f:'+i))}
function wellPanel(){const pn=$('panel'),op=passed('well');pn.textContent='';pn.append(el('h3',null,WELL.n),el('p','st',op?'Шлях униз вільний':total>=WELL.u?'Чекає на штурм':'Штурм можливий з нагородою '+fmt(WELL.u)),el('p',null,WELL.d));if(op){const n=lampN();pn.append(el('p',null,passed('g2')?'Донна Брама відчинена. У Підсонні тебе завжди чекають.':inv.deep?'На дні лежить Підземне море й місто Підсоння. Ліхтарів запалено: '+n+' з 3. '+(n<3?'Кожен чекає на світло справжньої справи.':'Донна Брама чекає на бій зі стражем.'):'Команда сплела з вітрил парашут. Корабель готовий до спуску.'),btn('big',isDeep()?'Продовжити плавання внизу':wellTxt(),()=>isDeep()?openVoyage({deep:1}):goDown(),'boat'))}else pn.append(btn('mini gold','Зазирнути вниз',lookDown,'eyeI'));pn.append(...siegeBox(SWELL));if(!op)pn.append(sailBtn('well','Підплисти до краю'))}
function homePanel(){const pn=$('panel');pn.textContent='';const st=homeStage();pn.append(el('h3',null,'Мій острів · '+st[1]),el('p','st','Твоя гавань'),el('p',null,st[2]),btn('big','Відкрити острів',()=>go('isle'),'isle'),sailBtn('home'))}
/* ---- controls ---- */
document.addEventListener('keydown',e=>{if(!BT||!$('askO').hidden||!$('elmO').hidden)return;if(e.key==='Escape'){const k=['showCrew','showArt','showWs'].find(k=>BT[k]);if(k&&!BT.over){BT[k]=false;buttons()}else if(!BT.busy||BT.over)$('bfle').click();return}
  if((e.key===' '||e.key==='Enter')&&BT.busy&&!BT.over){e.preventDefault();tapFight();return}
  if(/^[1-9]$/.test(e.key)&&!BT.busy){const b=$('bact').querySelectorAll('button')[+e.key-1];if(b&&!b.disabled){e.preventDefault();b.click()}}});
function tapFight(){const st=BT;if(!st||!st.v)return;if(st.enter){st.v.speed(7);return}st.v.press()}
$('battle').addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;tapFight()});
const spdShow=()=>{$('bspd').textContent=['×1','×1,6','×2,4'][bspd];$('bspd').classList.toggle('on',bspd>0)};spdShow();
$('bspd').addEventListener('click',()=>{bspd=(bspd+1)%3;try{localStorage.setItem('bspd',String(bspd))}catch(e){}spdShow();if(BT&&BT.v&&!BT.enter)BT.v.speed(BSPD[bspd])});
$('bsnd').addEventListener('click',()=>SND.toggle());
$('bfle').addEventListener('click',async()=>{const st=BT;if(!st||st.busy&&!st.over)return;if(st.dummy||st.over||st.turnN<1||await ask('Вийти з бою? Він не зарахується ні як перемога, ні як поразка.','Вийти','Битися далі')){if(BT===st&&(!st.busy||st.over))closeBattle()}});
$('bint').addEventListener('click',()=>{bintMore=!bintMore;if(BT&&!BT.busy){intentCard(BT);padSync()}});
/* ================= the way of the fruit: five branches, their seeds and their manner of fighting ================= */
const BRN=['calm','power','flow','guard','awake'];
const BRD={
 calm:{n:'Спокій',t:'Тихе Море',c:'#2f8fe6',s:'обман і сумніви',d:'Перемагай головою. Ти дуриш ворога, шепочеш йому сумніви й дивишся, як він б\'є повз. Що довше триває бій, то слабший суперник.'},
 power:{n:'Сила',t:'Кам\'яний Кулак',c:'#dc3f2a',s:'важкі удари',d:'Менше хитрощів, більше ваги. Двійники стають велетнями, панцирі тріскаються, а один твій удар вартий трьох чужих.'},
 flow:{n:'Потік',t:'Швидкий Вітер',c:'#d98200',s:'швидкість і серії',d:'Бий частіше, ніж ворог устигає моргнути. Удари повторюються, здібності повертаються раніше, а ти вже зовсім в іншому місці.'},
 guard:{n:'Оберіг',t:'Живий Мур',c:'#2c9443',s:'захист і лікування',d:'Тримай удар, лікуйся й повертай ворогові його ж силу. Найкраща гілка для довгих боїв, воєн і для тих, хто б\'ється поруч із командою.'},
 awake:{n:'Дух',t:'Голос Плоду',c:'#a337d4',s:'сила самого плоду',d:'Плід прокидається й б\'ється разом із тобою: проростає крізь палубу, підсилює кожну здібність і кличе власного духа.'}};
const pct=v=>Math.round(v*100)+'%',x1=v=>String(Math.round(v*10)/10).replace('.',','),plz=(n,a,b,c)=>{const t=n%10,h=n%100;return t===1&&h!==11?a:t>1&&t<5&&(h<11||h>14)?b:c};
const zern=n=>n+' '+plz(n,'зерно','зерна','зерен'),sumn=n=>n+' '+plz(n,'Сумнів','Сумніви','Сумнівів');
/* id, branch, step, kind (p passive, a move, f form), ranks, price, name, picture, what it does at rank r */
const BRT=[
 ['c1','calm',1,'p',3,1,'Тиха вода','veil',r=>'Ворог промахується на '+5*r+'% частіше, навіть якщо має Волю.'],
 ['c2','calm',1,'p',3,1,'Гострий язик','talk',r=>'Твої слова дошкуляють: удари ворога слабші на '+4*r+'%.'],
 ['doubt','calm',2,'a',1,2,'Шепіт Сумніву','b_doubt',()=>'Удар шепотом, від якого не рятує панцир, і 3 Сумніви ворогові. Кожен Сумнів послаблює його удари на 4%, додає 3% промаху й робить твої удари сильнішими на 5%. Їх може бути до п\'яти, один щоходу минає.'],
 ['c4','calm',2,'p',2,1,'Довга омана','fata',r=>FRD()&&FRD().kit?'Сили, від яких ворог б\'є повз, діють довше'+(r<2?' на один удар.':FRU.trap(FRD().id)?' на один удар, а пастка спрацьовує двічі.':' на два удари.'):r<2?'Вуаль тримається на хід довше.':'Вуаль тримається на хід довше, а дзеркало спрацьовує двічі.'],
 ['c6','calm',3,'p',2,1,'Холодна голова','moonI',r=>r<2?'Кожен промах ворога додає йому Сумнів.':'Кожен промах ворога додає йому Сумнів, а тобі повертає 3% здоров\'я.'],
 ['swap','calm',3,'a',1,3,'Чужими Руками','b_swap',()=>'Тінь ворога б\'є його самого його ж ударом, у 1,6 раза сильнішим, і він пропускає хід.'],
 ['fcalm','calm',4,'f',1,4,'Безмежний Спокій','b_fcalm',()=>'Три ходи ворог промахується у 75% випадків, і за кожен промах отримує удар у відповідь.'],
 ['p1','power',1,'p',3,1,'Важка рука','dumb',r=>'Усі твої удари сильніші на '+10*r+'%.'],
 ['p2','power',1,'p',3,1,'Гаряча кров','flame',r=>'Шанс '+8*r+'%, що удар стане критичним.'],
 ['fist','power',2,'a',1,2,'Кулак-Гора','b_fist',()=>'Кулак завбільшки з щоглу падає на ворога. Дуже сильний удар, який розбиває будь-який панцир.'],
 ['p4','power',2,'p',2,1,'Пролом','swords',r=>'Критичний удар сильніший ще на '+20*r+'% шкоди, а панцир ворога тане '+(r<2?'удвічі':'утричі')+' швидше.'],
 ['p6','power',3,'p',2,1,'Друге дихання','heart',r=>'Коли здоров\'я менше ніж 40%, твої удари сильніші на '+25*r+'%.'],
 ['charge','power',3,'a',1,3,'Збір Сили','b_charge',()=>'Збираєш усю силу: удар ворога цього ходу вдвічі слабший, а твій наступний удвічі сильніший.'],
 ['fpower','power',4,'f',1,4,'Форма Велетня','b_fpower',()=>'Три ходи ти велетень: удари сильніші на 50%, а шкода по тобі менша на 20%.'],
 ['f1','flow',1,'p',3,1,'Легкий крок','walk',r=>'Шанс '+5*r+'% ухилитися від удару.'],
 ['f2','flow',1,'p',3,1,'Подвійний змах','basic',r=>'Шанс '+12*r+'%, що твій удар повториться на 60% сили.'],
 ['rush','flow',2,'a',1,2,'Вихор Ударів','b_rush',()=>'Сім ударів за один подих, і всі перезарядки коротші на хід.'],
 ['f4','flow',2,'p',2,1,'Ритм','wheel',r=>'Кожна нова дія, не така як попередня, додає '+4*r+'% до сили ударів. До п\'яти разів поспіль.'],
 ['f6','flow',3,'p',2,1,'Вітер у спину','flee',r=>r<2?'Кожен промах ворога скорочує твої перезарядки на хід.':'Кожен промах ворога скорочує твої перезарядки на хід, а наступний твій удар стає критичним.'],
 ['pause','flow',3,'a',1,3,'Зупинена Мить','b_pause',()=>'Час стоїть для всіх, крім тебе: сильний удар, а потім ще один твій хід без відповіді ворога.'],
 ['fflow','flow',4,'f',1,4,'Стрімка Форма','b_fflow',()=>'Три ходи кожен твій удар повторюється на 50% сили, а шанс ухилитися більший на 30%.'],
 ['g1','guard',1,'p',3,1,'Міцне тіло','anchorI',r=>'Здоров\'я в бою більше на '+5*r+'%.'],
 ['g2','guard',1,'p',3,1,'Живильна хвиля','sea',r=>'Щоходу повертає '+x1(.4*r)+'% здоров\'я.'],
 ['cocoon','guard',2,'a',1,2,'Кокон','b_cocoon',()=>'Живий кокон: щит і 10% здоров\'я одразу.'],
 ['g4','guard',2,'p',2,1,'Плече до плеча','people',r=>'Допомога команди сильніша на '+10*r+'%'+(r<2?'.':', а кликати її можна на хід раніше.')],
 ['g6','guard',3,'p',2,1,'Останній оберіг','star',r=>r<2?'Раз за бій смертельний удар лишає тобі 1 здоров\'я.':'Раз за бій смертельний удар не вбиває, а лишає тобі 12% здоров\'я.'],
 ['counter','guard',3,'a',1,3,'Відплата','b_counter',()=>'Два ходи удари ворога вдвічі слабші, а 120% сили кожного летить назад у нього.'],
 ['fguard','guard',4,'f',1,4,'Жива Фортеця','b_fguard',()=>'Три ходи за спиною стоїть велетень-оберіг: шкода менша на 50%, щоходу +3% здоров\'я, а 60% сили удару повертається ворогові.'],
 ['a1','awake',1,'p',3,1,'Голос Плоду','power',r=>'Усі здібності плоду сильніші на '+10*r+'%.'],
 ['a2','awake',1,'p',3,1,'Глибокий подих','cloudI',r=>'Кожна здібність плоду повертає '+x1(4*r)+'% здоров\'я, і є шанс '+10*r+'%, що вона не піде на перезарядку.'],
 ['bloom','awake',2,'a',1,2,'Цвітіння','b_bloom',()=>'Плід проростає крізь палубу й б\'є тричі, а наступна здібність сильніша на 50%.'],
 ['a4','awake',2,'p',2,1,'Пам\'ять Плоду','book',r=>'Майстерність плоду росте в боях швидше на '+50*r+'%.'],
 ['a6','awake',3,'p',2,1,'Друге світило','sunI',r=>r<2?'Наймогутніші здібності сильніші на 20%.':'Наймогутніші здібності сильніші на 40%, і кожну можна застосувати двічі за бій.'],
 ['call','awake',3,'a',1,3,'Поклик Духа','b_call',()=>'Дух плоду піднімається з-під палуби й кидається на ворога. Проходить крізь будь-яку стихію.'],
 ['fawake','awake',4,'f',1,4,'Повне Пробудження','b_fawake',()=>'Три ходи все довкола стає світом плоду: здібності без перезарядки, а світ сам б\'є ворога щоходу.']
].map(a=>({id:a[0],b:a[1],l:a[2],k:a[3],m:a[4],c:a[5],n:a[6],i:a[7],d:a[8]}));
const BRI={};BRT.forEach(q=>BRI[q.id]=q);
const BRNEED=[0,0,2,5,10],SLV=[3,8,14],BRMAX=19;
/* ---- how the main branch changes every power. k: 1, then 1.15, then 1.3 ---- */
const BASED={basic:[1,9,13],clone:[2,9,12],swarm:[5,5,7],step:[1,25,30],fata:[1,10,10],glare:[1,20,24],island:[1,60,60],chains:[1,8,8],thousand:[10,6,8],world:[1,70,70]};
const gn=(id,n,r,m)=>{const b=BASED[id];return pct(n*(r[0]+r[1])/2*(m||1)/(b[0]*(b[1]+b[2])/2)-1)},ks=k=>Math.sqrt(k);
const STF={
 basic:{calm:()=>({dbt:1,q:1,t:'Кожен звичайний удар сіє ворогові Сумнів.'}),
  power:k=>({m:1+.35*k,t:'Важкий замах: звичайний удар сильніший на '+pct(.35*k)+'.'}),
  flow:k=>({n:2,m:.62*k,t:'Кожен звичайний удар повторюється, разом сильніше на '+pct(1.24*k-1)+'.'}),
  guard:k=>({heal:.01*k,q:1,t:'Б\'єш з-за щита: кожен звичайний удар повертає '+x1(k)+'% здоров\'я.'}),
  awake:k=>({nf:1+.22*k,q:1,t:'Звичайний удар живить плід: наступна здібність сильніша на '+pct(.22*k)+'.'})},
 tech:{calm:()=>({dbt:2,t:'Коронний прийом сіє ворогові ще 2 Сумніви.'}),
  power:k=>({m:1+.35*k,t:'Коронний прийом сильніший на '+pct(.35*k)+'.'}),
  flow:()=>({cdr:1,t:'Після коронного прийому всі перезарядки коротші на хід.'}),
  guard:k=>({heal:.025*k,t:'Коронний прийом повертає '+pct(.025*k)+' здоров\'я.'}),
  awake:k=>({nf:1+.4*k,t:'Коронний прийом живить плід: наступна здібність сильніша на '+pct(.4*k)+'.'})},
 clone:{calm:k=>({aim:.55+.15*k,t:'Відображення стає за спиною ворога, і той у '+pct(.55+.15*k)+' випадків б\'є по ньому, а не по тобі.'}),
  power:k=>({dm:1+.6*k,t:'Двійник-велетень: його удари сильніші в '+x1(1+.6*k)+' раза.'}),
  flow:k=>({dk:2,dm:.7*k,t:'Двійник б\'є двічі за хід, кожен удар на '+pct(.7*k)+' сили.'}),
  guard:k=>({dh:3,reg:.01*k,t:'Двійник закриває тебе собою: витримує 3 влучання й щоходу лікує '+x1(k)+'%.'}),
  awake:k=>({dn:2,dm:1+.1*k,t:'Двійник виростає з плоду: лишається на 2 ходи довше й б\'є сильніше на '+pct(.1*k)+'.'})},
 veil:{calm:()=>({vl:1,vd:2,t:'Довкола мерехтять твої відображення: вуаль на хід довша, а кожен промах ворога додає 2 Сумніви.'}),
  power:k=>({nx:1+.3*k,t:'Під вуаллю збираєш жар: наступний удар ще на '+pct(.3*k)+' сильніший.'}),
  flow:k=>({n:1,r:[11,11],m:k,t:'Зникаєш і тут же б\'єш на льоту.'}),
  guard:k=>({heal:.03*k,vh:.02*k,t:'Листя вуалі лікує: '+pct(.03*k)+' здоров\'я одразу і по '+pct(.02*k)+' щоходу під вуаллю.'}),
  awake:k=>({nf:1+.5*k,t:'Плід росте довкола тебе: наступна здібність сильніша на '+pct(.5*k)+'.'})},
 mirror:{calm:()=>({md:3,t:'Відбитий удар додає ворогові 3 Сумніви.'}),
  power:k=>({mm:1.2+.6*k,t:'Дзеркало повертає '+pct(1.2+.6*k)+' сили удару замість 120%.'}),
  flow:()=>({mt:2,t:'Дзеркало спрацьовує двічі.'}),
  guard:()=>({sh:1,t:'Разом із дзеркалом отримуєш щит.'}),
  awake:k=>({n:1,r:[12,12],m:k,t:'Дзеркала одразу б\'ють ворога скалками, а пастка лишається.'})},
 swarm:{calm:()=>({dbt:2,t:'П\'ятеро відображень мовчки стають колом і б\'ють разом: +2 Сумніви.'}),
  power:k=>({n:3,r:[13,16],m:ks(k),t:'Замість п\'ятьох двійників падають три велетні, разом сильніші на '+gn('swarm',3,[13,16],ks(k))+'.'}),
  flow:k=>({n:8,r:[4,6],m:ks(k),t:'Вісім блискавичних ударів замість п\'яти, разом сильніші на '+gn('swarm',8,[4,6],ks(k))+'.'}),
  guard:k=>({sh:1,heal:.02*k,t:'Двійники йдуть стіною щитів: тобі щит і '+pct(.02*k)+' здоров\'я.'}),
  awake:k=>({ex:[1,16*k],t:'Двійники вростають у землю довкола ворога, і плід б\'є ще однією хвилею.'})},
 step:{calm:()=>({vs:1,t:'Після удару лишаєшся невидимим: один удар ворога піде в порожнечу.'}),
  power:k=>({r:[34,40],m:ks(k),brk:1,t:'Падаєш із неба: удар сильніший на '+gn('step',1,[34,40],ks(k))+' і розбиває панцир.'}),
  flow:k=>({n:3,r:[11,13],m:ks(k),t:'Три кроки й три удари замість одного, разом сильніші на '+gn('step',3,[11,13],ks(k))+'.'}),
  guard:()=>({sh:1,t:'З\'являєшся просто перед ворогом, відбиваєш його випад і отримуєш щит.'}),
  awake:k=>({ex:[1,15*k],t:'Виходиш із землі за спиною ворога, і плід б\'є ще раз.'})},
 chains:{calm:()=>({dbt:3,t:'Кайдани шепочуть: +3 Сумніви.'}),
  power:k=>({r:[22,22],m:ks(k),t:'Слідом за ланцюгами падає якір: удар сильніший у '+x1(22*ks(k)/8)+' раза.'}),
  flow:k=>({n:3,r:[6,6],m:ks(k),cdr:1,t:'Ланцюги крутять ворога дзиґою: три удари, а твої перезарядки коротші на хід.'}),
  guard:()=>({soft:.7,t:'Кайдани міцніші: ворог до кінця бою слабший на 30% замість 20%.'}),
  awake:k=>({dot:[5*k,3],t:'Плід проростає крізь кайдани: ще три ходи ворог втрачає здоров\'я.'})},
 fata:{calm:()=>({dbt:4,t:'Ворог бачить самого себе: +4 Сумніви.'}),
  power:k=>({r:[26,26],m:ks(k),t:'Видіння б\'є велетенським кулаком: удар сильніший у '+x1(2.6*ks(k))+' раза.'}),
  flow:k=>({n:3,r:[5,5],m:ks(k),cdr:1,t:'Три видіння б\'ють по черзі, а перезарядки коротші на хід.'}),
  guard:k=>({heal:.07*k,t:'Видіння береже тебе: '+pct(.07*k)+' здоров\'я.'}),
  awake:k=>({nf:1+.5*k,t:'Приходить дух плоду: наступна здібність сильніша на '+pct(.5*k)+'.'})},
 glare:{calm:()=>({dbt:2,t:'Світло шепоче: +2 Сумніви.'}),
  power:k=>({m:1+.35*k,t:'Спалах, як вибух: удар сильніший на '+pct(.35*k)+'.'}),
  flow:k=>({n:3,r:[9,9],m:ks(k),t:'Три спалахи й три удари замість одного, разом сильніші на '+gn('glare',3,[9,9],ks(k))+'.'}),
  guard:()=>({sh:1,t:'Світло загортає тебе у щит.'}),
  awake:k=>({ex:[1,15*k],t:'Після спалаху проростає плід і б\'є ще раз.'})},
 island:{calm:()=>({r:[50,50],stun:1,dbt:5,t:'Ворог губиться на острові: 5 Сумнівів і пропущений хід.'}),
  power:k=>({r:[78,78],m:ks(k),t:'Острів падає на ворога всією вагою: удар сильніший на '+gn('island',1,[78,78],ks(k))+'.'}),
  flow:k=>({n:5,r:[14,14],m:ks(k),t:'П\'ять ударів у повітрі, разом сильніші на '+gn('island',5,[14,14],ks(k))+'.'}),
  guard:k=>({r:[55,55],heal:.1*k,t:'Острів стає домом: '+pct(.1*k)+' здоров\'я.'}),
  awake:k=>({ex:[3,11*k],t:'Острів росте далі: ще три хвилі плоду.'})},
 thousand:{calm:()=>({dbt:5,t:'Тисяча пошепків: одразу 5 Сумнівів.'}),
  power:k=>({n:5,r:[17,20],m:ks(k),t:'П\'ять велетнів замість десяти двійників, разом сильніші на '+gn('thousand',5,[17,20],ks(k))+'.'}),
  flow:k=>({n:16,r:[4,6],m:ks(k),cdr:1,t:'Шістнадцять ударів-вихорів, а перезарядки коротші на хід.'}),
  guard:k=>({heal:.08*k,sh:1,t:'Тисяча щитів: '+pct(.08*k)+' здоров\'я і щит.'}),
  awake:k=>({ex:[2,16*k],t:'Коли двійники зникають, двічі проростає плід.'})},
 world:{calm:()=>({vs:4,dbt:5,t:'Увесь світ шепоче: 5 Сумнівів, а ворог б\'є в порожнечу на хід довше.'}),
  power:k=>({r:[92,92],m:ks(k),t:'Світ розколюється навпіл: удар сильніший на '+gn('world',1,[92,92],ks(k))+'.'}),
  flow:k=>({m:1.1*ks(k),cdr:2,t:'Світ мчить: удар сильніший на '+pct(1.1*ks(k)-1)+', перезарядки коротші на 2 ходи.'}),
  guard:()=>({wh:.4,sh:1,t:'Світ лікує 40% здоров\'я замість 30% і дає щит.'}),
  awake:k=>({ex:[2,14*k],nf:1+.5*k,t:'Світ росте: ще дві хвилі плоду, і наступна здібність сильніша на '+pct(.5*k)+'.'})}};
/* ---- seeds: they come from the bounty, from mastery and from days with deeds ---- */
const SEEDB=[1,3,6,10,15,21,28,36,45,55,70,90,115,150,190,240,300,380,480,600,750,950,1200,1500,1900,2400,3000,3700,4500,5500].map(v=>v*1e6);
const TSEED={'Марний':6,'Слабкий':4,'Корисний':2};
const fbv=()=>{const f=(inv&&inv.fb)||{};return{n:f.n||{},s:f.s||null,r:+f.r||0}};
const fbIn=(b,n=fbv().n)=>BRT.reduce((s,q)=>s+(q.b===b?(+n[q.id]||0)*q.c:0),0);
const fbUsed=(n=fbv().n)=>BRN.reduce((s,b)=>s+fbIn(b,n),0);
function seedsOf(){const b=SEEDB.filter(v=>total>=v).length,m=fmLv(),dy=activeDays().size,d=Math.floor(dy/7),t=TSEED[(poster.fruit||{}).tier]||0,all=b+m+d+t;return{b,m,d,dy,t,all,free:Math.max(0,all-fbUsed())}}
const styLv=(b,n)=>{const s=fbIn(b,n);return SLV.filter(v=>s>=v).length};
const fbMain=()=>{const F=fbv();return F.s&&styLv(F.s)>0?F.s:null};
/* ---- a form is learned only after something real ---- */
const realDeeds=()=>entries.filter(e=>(+e.amount||0)>0&&!/^Переміг/.test(e.title||''));
function longRun(){const A=activeDays();let best=0;for(const e of entries){if(!((+e.amount||0)>0)||!e.at)continue;const d=new Date(e.at);d.setHours(12,0,0,0);const p=new Date(d);p.setDate(p.getDate()-1);if(A.has(dKey(p)))continue;let n=0;while(A.has(dKey(d))&&n<999){n++;d.setDate(d.getDate()+1)}best=Math.max(best,n)}return Math.max(best,streakInfo().n)}
const TRIAL={
 calm:{t:'14 днів поспіль зі справами',m:14,v:longRun},
 power:{t:'Одна справа на 5 000 000 беллі або більше',m:5e6,f:v=>kfmt(v),v:()=>realDeeds().reduce((m,e)=>Math.max(m,+e.amount),0)},
 flow:{t:'6 справ за один день',m:6,v:()=>{const c={};for(const e of realDeeds())if(e.at){const k=dKey(new Date(e.at));c[k]=(c[k]||0)+1}return Math.max(0,...Object.values(c))}},
 guard:{t:'Узи 3 рівня з кимось із команди',m:3,v:()=>Math.max(0,...((world&&world.crew)||[]).filter(c=>c.joined).map(c=>bondLv(c.id)))},
 awake:{t:'Майстерність плоду 5 рівня',m:5,v:fmLv}};
function fbCan(q){const F=fbv(),r=+F.n[q.id]||0;if(r>=q.m)return{max:1};const need=BRNEED[q.l]-fbIn(q.b);
  if(need>0)return{lock:1,why:'Вклади ще '+zern(need)+' у цю гілку'};
  if(q.k==='f'){const o=BRT.find(x=>x.k==='f'&&x.id!==q.id&&F.n[x.id]);if(o)return{lock:1,why:'Форма буває лише одна, і в тебе вже є «'+o.n+'»'};const t=TRIAL[q.b],v=t.v();if(v<t.m)return{lock:1,trial:[v,t.m],why:'Випробування: '+t.t}}
  const S=seedsOf();if(S.free<q.c)return{poor:1,why:'Бракує: треба '+zern(q.c)+', вільних '+S.free};return{ok:1}}
const fbCould=()=>seedsOf().free>0&&BRT.some(q=>fbCan(q).ok);
let brSel=null,brPop=null;
async function fbLearn(id){const q=BRI[id];if(!fbCan(q).ok)return;const was=fbMain(),lv=styLv(q.b);brPop=id;
  try{await saveInv(n=>{const f=n.fb=n.fb||{};f.n=f.n||{};f.n[id]=(f.n[id]||0)+1;if(!f.s&&styLv(q.b,f.n)>0)f.s=q.b})}catch(e){return renderPath()}
  chime(q.k==='f'?3:q.k==='a'?2:1);const now=fbMain(),l2=styLv(q.b),D=BRD[q.b];render();
  if(!was&&now){if(await ask('«'+D.n+'» стає твоєю головною гілкою. Відтепер кожна здібність плоду діє й виглядає інакше. Подивитися в бою?','Показати','Пізніше'))fbDemo(fbShow(),now)}
  else if(q.k!=='p'){if(await ask((q.k==='f'?'Форму':'Прийом')+' «'+q.n+'» вивчено! '+q.d(1)+' Подивитися в бою?','Показати','Пізніше'))fbDemo(id,q.b)}
  else if(now===q.b&&l2>lv)note('Гілка «'+D.n+'» зміцніла: її вплив на твої здібності тепер '+['','I','II','III'][l2]+' рівня.')}
async function fbMainSet(b){if(styLv(b)<1)return;try{await saveInv(n=>{n.fb.s=b})}catch(e){return}chime(2);render()}
async function fbReset(){const F=fbv(),u=fbUsed();if(!u)return;const free=F.r<1,pr=2;if(!free&&(inv.pearls||0)<pr)return note('Щоб перерозподілити зерна вдруге, треба '+pr+' перлини. Зараз їх '+(inv.pearls||0)+'.');
  if(!await ask('Повернути всі '+zern(u)+' і розподілити їх заново? '+(free?'Перший раз безкоштовно.':'Це коштує '+pr+' перлини.'),'Повернути','Ні'))return;
  try{await saveInv(n=>{n.fb={n:{},s:null,r:F.r+1};if(!free)n.pearls=(n.pearls||0)-pr})}catch(e){return}chime(1);render()}
// the strongest open power, to show the manner of a branch
const fbShow=()=>{const K=FRD()&&FRD().kit;if(K)return FRU.ID[[7,6,5,4,3,2,1,0].find(i=>total>=FRU.UN[i]&&K.p[i][4].h)||0];const L=((poster.fruit&&poster.fruit.abilities)||[]).filter(a=>total>=(+a.unlock||0)).map((a,i)=>a.id||ABIL[i]);return['swarm','step','clone'].find(x=>L.includes(x))||L[0]||'basic'};
const fbDemo=(id,b)=>openBattle({name:'Опудало',title:'для тренувань',dummy:true,unlock:0},{act:id,demo:b});
/* ---- the screen ---- */
const brTxt=(id,b,l)=>{const k=1+.15*((l||1)-1),K=FRD()&&FRD().kit,i=K?FRU.ID.indexOf(id):-1;if(i>=0)return FRU.bend(K,i,b,k).y.t||'';const f=STF[id]&&STF[id][b];return f?f(k).t:''};
const brLine=id=>{const b=fbMain();if(!b)return null;const p=el('p','brln');p.style.setProperty('--b',BRD[b].c);p.append(icEl('b_'+b),el('span',null,brTxt(id,b,styLv(b))));return p};
function renderPath(){const box=$('pathS');if(!box)return;const fk=document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.fk;box.textContent='';if(!poster.fruit||!world){box.append(el('p','lead','Спершу треба з\'їсти плід.'));return}
  const F=fbv(),S=seedsOf(),mn=fbMain();if(!brSel)brSel=mn||'calm';const b=brSel,D=BRD[b],nb=fbIn(b),lv=styLv(b);box.style.setProperty('--b',D.c);
  const pill=el('div','sdp'+(S.free?' on':''));pill.append(icEl('seed'),el('b',null,S.free),el('span',null,plz(S.free,'вільне зерно','вільні зерна','вільних зерен')));
  const hd=el('div','brh');hd.append(el('h2','tt','Шлях плоду'),pill);box.append(hd,el('p','lead','Плід росте туди, куди ти його ведеш. Вкладай зерна в гілки, щоб отримати нові прийоми й форму. Головна гілка змінює кожну твою здібність: і дію, і вигляд у бою.'));
  const tabs=el('div','brt5');tabs.setAttribute('role','tablist');for(const id of BRN){const q=BRD[id],n=fbIn(id),t=el('button','brm'+(id===b?' cur':'')+(id===mn?' main':'')+(n?' has':''));t.type='button';t.dataset.fk='t'+id;t.setAttribute('role','tab');t.setAttribute('aria-selected',id===b);t.style.setProperty('--b',q.c);const i=el('span','brc');i.append(icEl('b_'+id));if(id===mn)i.append(icEl('crownI','mk'));t.append(i,el('b',null,q.n),el('small',null,n+' / '+BRMAX));t.title=q.n+': '+q.s;t.addEventListener('click',()=>{brSel=id;renderPath()});tabs.append(t)}box.append(tabs);
  const bn=el('div','brb');bn.style.backgroundImage='url('+GM.pic('br/'+b+'.webp')+')';const tx=el('div','brx');tx.append(el('span','brs',D.s),el('h3',null,D.n),el('p',null,D.d));
  const row=el('div','row');if(b===mn)row.append(chipEl('Головна гілка','g'));else if(lv){const m=btn('mini gold','Зробити головною',()=>fbMainSet(b),'crownI');m.dataset.fk='main';row.append(m)}else row.append(chipEl('Ще '+zern(SLV[0]-nb)+', і гілка змінить твої здібності'));
  tx.append(row);bn.append(tx);box.append(bn);
  // the course: four stops
  const tr=el('div','brg');const TT=['','Перші кроки','Прийом','Майстерність','Форма'];
  for(let l=1;l<=4;l++){const open=nb>=BRNEED[l],c=el('div','bst'+(open?' open':'')+(l===4?' last':'')),h=el('div','bsh');h.append(el('i',null,l),el('b',null,TT[l]));if(BRNEED[l])h.append(el('span',null,open?'відкрито':'від '+BRNEED[l]+' зерен'));c.append(h);
    for(const q of BRT.filter(x=>x.b===b&&x.l===l)){const r=+F.n[q.id]||0,w=fbCan(q),k=el('div','bnd '+q.k+(r?' on':'')+(w.max?' max':'')+(w.lock?' lock':'')+(w.ok?' can':'')+(brPop===q.id?' pop':''));const ic=el('div','bni');ic.append(icEl(q.i));if(q.m>1){const p=el('span','pips');for(let i=0;i<q.m;i++)p.append(el('i',i<r?'on':''));p.title='Рівень '+r+' з '+q.m;ic.append(p)}
      const d=el('div','bnt');d.append(el('b',null,q.n),el('p',null,q.d(Math.max(1,r))));if(r&&r<q.m)d.append(el('p','nx','Далі: '+low1(q.d(r+1))));
      if(w.lock)d.append(el('p','why',w.why));if(w.trial){d.append(barEl(Math.min(100,w.trial[0]/w.trial[1]*100)));const T=TRIAL[b],f=T.f||(v=>v);d.append(el('p','why','Зараз: '+f(w.trial[0])+' з '+f(w.trial[1])))}
      const bs=el('div','row');if(!w.max&&!w.lock){const L=btn('mini'+(w.ok?' lrn':''),(r?'Посилити':'Вивчити')+' · '+zern(q.c),()=>fbLearn(q.id));L.disabled=!w.ok;L.dataset.fk='l'+q.id;bs.append(L)}
      if(w.max)bs.append(chipEl(q.m>1?'Найвищий рівень':'Вивчено','ok'));
      if(q.k!=='p'){const V=btn('mini alt2','Показати в бою',()=>fbDemo(q.id,q.b));V.dataset.fk='v'+q.id;bs.append(V)}if(bs.childNodes.length)d.append(bs);if(w.poor)d.append(el('p','why',w.why));k.append(ic,d);c.append(k)}
    tr.append(c)}box.append(tr);brPop=null;
  // every power in the manner of this branch
  const z=el('div','cd brz'),zh=el('div','brzh');zh.append(el('h3',null,'Як «'+D.n+'» змінює твої здібності'));const pv=el('div','plv');[1,2,3].forEach(i=>{const x=el('span',lv>=i?'on':'');x.append(el('b',null,['','I','II','III'][i]),el('small',null,'від '+SLV[i-1]+' зерен'));pv.append(x)});zh.append(pv);z.append(zh,el('p','mu',b===mn?'Це твоя головна гілка: усе нижче вже діє в кожному бою.':lv?'Зробиш її головною, і все нижче запрацює в кожному бою.':'Приклад, як діятимуть і виглядатимуть здібності, коли гілка стане головною.'));
  const ul=el('ul','brl'),AB=[{id:'basic',ic:'w_'+wsNow(),name:WSD[wsNow()].b,unlock:0},{id:'tech',ic:'t_'+wsNow(),name:WSD[wsNow()].tn,unlock:0}].concat((poster.fruit.abilities||[]).map((a,i)=>({id:a.id||ABIL[i],ic:frIc(i),name:a.name,unlock:+a.unlock||0,ult:a.ult})));
  for(const a of AB){const t=brTxt(a.id,b,lv);if(!t)continue;const op=total>=a.unlock,li=el('li',op?'':'off');li.append(icEl(a.ic||a.id));const d=el('div');d.append(el('b',null,a.name.replace(/^(Ультимативна|Пробудження): /,'')),el('p',null,t));if(!op)d.append(el('small',null,'Здібність відкриється з нагородою '+fmt(a.unlock)));const v=btn('mini pl','',()=>fbDemo(a.id,b),'play');v.setAttribute('aria-label','Показати в бою: '+a.name);v.title='Показати в бою';v.dataset.fk='s'+a.id;li.append(d,v);ul.append(li)}z.append(ul);box.append(z);
  // where seeds come from
  const s=el('div','cd sds');s.append(hd3('seed','Звідки беруться зерна'),el('p','mu','Усього ти маєш '+zern(S.all)+': '+S.b+' за нагороду, '+S.m+' за майстерність плоду, '+S.d+' за дні зі справами'+(S.t?', '+S.t+' за впертість слабкого плоду':'')+'. Вкладено '+fbUsed()+'.'));
  const nxB=SEEDB.find(v=>total<v),pB=SEEDB.filter(v=>total>=v).pop()||0,l=fmLv(),xp=fmXp(),nm=FMSTEP[l+1],rows=[];if(nxB)rows.push(['bounty','Нагорода '+fmt(nxB),'ще '+kfmt(nxB-total),(total-pB)/(nxB-pB)*100]);if(nm)rows.push(['power','Майстерність плоду '+(l+1)+' рівня','ще '+(nm-xp)+' '+plz(nm-xp,'раз','рази','разів')+' скористатися силою в бою',(xp-FMSTEP[l])/(nm-FMSTEP[l])*100]);const dl=7-S.dy%7;rows.push(['flame','Кожні 7 днів зі справами','ще '+dl+' '+days(dl),(S.dy%7)/7*100]);
  for(const [i,t,m,p] of rows){const r=el('div','sdr');r.append(icEl(i));const d=el('div');d.append(el('b',null,t),el('span',null,m),barEl(p,'gold'));r.append(d);s.append(r)}
  if(fbUsed()){const r=btn('mini gh','Повернути всі зерна й розподілити заново'+(F.r<1?' (перший раз безкоштовно)':' (2 перлини)'),fbReset);r.dataset.fk='rs';s.append(r)}box.append(s);
  if(fk){const f=box.querySelector('[data-fk="'+fk+'"]');if(f&&!f.disabled)f.focus({preventScroll:true})}}
const low1=s=>s.charAt(0).toLowerCase()+s.slice(1);
/* ================= the branches in a fight ================= */
Object.assign(CD,{doubt:3,swap:5,fcalm:99,fist:4,charge:5,fpower:99,rush:3,pause:6,fflow:99,cocoon:5,counter:6,fguard:99,bloom:4,call:6,fawake:99});
const SOFTID=new Set(['veil','mirror','cocoon','counter','charge','fcalm','fpower','fflow','fguard','fawake','__none']);
function fbSnap(o){const F=fbv(),b=o&&o.demo||fbMain();return{n:{...F.n},s:b||null,l:b?Math.max(1,styLv(b)):0}}
const frk=(st,id)=>+(st.fb&&st.fb.n[id])||0,inForm=(st,id)=>!!st.fm&&st.fm.id===id,alive=st=>st.dummy||st.ehp>0;
const styFx=(st,id)=>{const F=st.fb,f=F&&F.s&&STF[id]&&STF[id][F.s];return f?f(1+.15*(F.l-1)):{}};
/* ================= Омана: what only the captain's own fruit can do ================= */
// each time the foe strikes an illusion he believes a little more. at three he believes it all, and the next power of the fruit is no illusion any more
// s: under the button, r: the rule, t: what the fight tells, q: what the foe cries, m: how much stronger, x: how many times more blows
const OMN=3,OMR=4,OMC='#b48cff',OMT={
 clone:{s:'двійник оживе',r:'двійник б\'є щоходу на раз більше й лишається на 2 ходи довше',t:'Двійник більше не з туману: б\'є на раз більше й лишається на 2 ходи довше.',q:'Їх двоє… справжніх?!'},
 veil:{s:'порожнеча дасть здачі',r:'хто б\'є в порожнечу, дістає удар звідти',t:'Тепер порожнеча відповідає: хто вдарить у неї, дістане удар звідти.',q:'Тут хтось є… Ні, нікого!'},
 mirror:{s:'поверне на удар більше',r:'відбиває на удар більше й повертає ще на 40% сили більше',t:'Дзеркала затверділи: відіб\'ють на удар більше й сильніше.',q:'Це… я? Справжній я?!'},
 swarm:{s:'',r:'8 ударів замість 5',t:'Цього разу справжні всі до одного!',q:'Вони всі справжні?!',x:1.6},
 step:{s:'удар із двох боків',r:'ще один удар з іншого боку, 60% сили першого',t:'Ти і тут, і там: удари прилітають із двох боків.',q:'Він позаду! Ні, попереду!'},
 chains:{s:'2 ходи без ворога',r:'ворог губить 2 ходи замість одного, а його броня спадає',t:'Кайдани затверділи в залізо: ворог губить 2 ходи, а броня спадає.',q:'Вони… важкі!'},
 fata:{s:'ворог ударить сам себе',r:'ворог з переляку б\'є сам себе',t:'Ворог кидається на свій найбільший страх. А то він сам.',q:'Ні… тільки не це!'},
 glare:{s:'осліпить на 2 ходи',r:'2 ходи половина ударів ворога летить повз',t:'Друге сонце засліпило ворога: 2 ходи він б\'є навмання.',q:'Нічого… не бачу!'},
 island:{s:'×1,4 і хід без ворога',r:'удар сильніший на 40%, і ворог губить хід',t:'Острів справжній: з портом, вулицями й вагою цілої гори.',q:'Звідки тут земля?!',m:1.4},
 thousand:{s:'',r:'14 ударів замість 10',t:'Кожен із тисячі справжній!',q:'Ціла армія!',x:1.4},
 world:{s:'усе готове знову',r:'лікує 50% здоров\'я, а решта здібностей одразу готова',t:'Увесь світ повірив: рани зникають, а здібності готові знову.',q:'Що з цього справжнє?!'}};
const omLong=()=>3+(fmLv()>=3?1:0);
// the rule of a power in numbers, for the page of the fruit
function omRule(id,k){const n=v=>Math.round(v*k),r=(a,b)=>n(a)+'\u2060–\u2060'+n(b),any=['Дістає навіть стихійне тіло','y'],ring=['Влучна мить: до +20%','y'],crit=['Наступний удар критичний','y'],d=omLong();
  const L={clone:[['Ви вдвох: 2 удари по '+r(8,13),'r'],['Двійник б\'є далі: '+d+' '+plz(d,'хід','ходи','ходів')+' по '+r(7,11),'r'],['Бере на себе майже половину ударів ворога, витримає 2','b']],veil:[['2 удари ворога в порожнечу','b'],crit],mirror:[['Повертає ворогові його удар: 120% сили','b']],swarm:[['5 ударів по '+r(5,7),'r']],step:[['Удар '+r(25,30),'r'],ring],
    chains:[['Удар '+n(8),'r'],any,['Ворог губить хід','v'],['Ворог б\'є слабше на 20%: до кінця бою','v']],fata:[['Удар '+n(10),'r'],['Ворог губить 2 ходи','v'],['Омана +1','k']],glare:[['Удар '+r(20,24),'r'],any,ring,crit],island:[['Величезний удар '+n(60),'r'],['До кінця бою Омана росте щоходу','k']],
    thousand:[['10 ударів по '+r(6,8),'r'],any,['Ворог губить хід','v']],world:[['Величезний удар '+n(70),'r'],any,['Лікує 30%','g'],['3 удари ворога в порожнечу','b']]}[id];
  return L?[...L,['Повірив: '+OMT[id].r+(id==='veil'?': '+n(14):''),'tru']]:null}
const omSays='Щоразу, як ворог б\'є не тебе, а ілюзію, Омана росте. На третій раз він повірить у все, що бачить, і наступна здібність плоду стане справжньою.';
function omHeart(){const d=el('div','hrt'),t=el('div');d.style.setProperty('--hc','#8a5af0');d.append(icEl('veil'));t.append(el('b',null,'Омана'),el('p',null,omSays),el('p','mu',(fmLv()>=OMR?'Твій ранг майстерності':'З рангу майстерності')+' «'+fmName(OMR)+'»'+(fmLv()>=OMR?' уже допомагає: ':' ')+'бій починається з Омани 1.'));d.append(t);return d}
// what stays on the stage: the lights that lead him astray, the solid mirrors, the blinded eyes
const omSync=st=>{if(st.om!=null&&!st.k&&BT===st&&st.v&&st.v.sync)try{st.v.sync({id:'mirage',n:st.om,m:OMN,c:OMC,sc:[],trap:-1,pets:[],late:[],th:[],bl:st.omb>0,mr:st.mirror&&st.mq&&st.mq.tru?st.mirror:0,vr:st.veil>0&&!!st.vr})}catch(e){}};
function omUp(st,n=1){if(st.om==null||BT!==st||!alive(st)||st.om>=OMN)return;st.om=Math.min(OMN,st.om+n);const f=st.om>=OMN;omSync(st);hud();if(f)st.omn=1;st.v.note('foe',f?'Повірив!':'Омана '+st.om+'/'+OMN,f?'#ffe27a':'#d9c4ff')}
function omDown(st,n){if(st.om>0){st.om=Math.max(0,st.om-n);st.omn=0;omSync(st)}}
// under the name of a power: what it does now, and what it would do for one who believes
function omHint(st,id){const y=styFx(st,id),T=OMT[id],N=k=>Math.round((y.n||k)*(st.om>=OMN&&T&&T.x||1)),b=(k,w)=>{const q=N(k);return q+' '+plz(q,'удар','удари','ударів')+(w||'')};if(!T)return'';
  if(st.om>=OMN)return T.s||b({swarm:5,thousand:10}[id]);
  return{clone:'ви вдвох',veil:'2 удари в порожнечу',mirror:y.mt>1?'поверне 2 удари':'поверне удар',swarm:b(5),step:y.n>1?b(1):'удар зі спини',chains:'хід без ворога',fata:'2 ходи без ворога',glare:y.n>1?b(1,' і крит'):'удар і крит',island:y.n>1?b(1):'острів на голову',thousand:b(10),world:'удар і здоров\'я'}[id]}
// how much stronger this blow is
function fbMul(st,id,fruit){let m=(1+.1*frk(st,'p1'))*(1+.05*(st.dbt||0));if(st.rh)m*=1+.04*frk(st,'f4')*st.rh;if(st.php<st.pmax*.4)m*=1+.25*frk(st,'p6');if(inForm(st,'fpower'))m*=1.5;if(st.nx>1)m*=st.nx;const t=st.tr||{};if(fruit)m*=t.m||1;else if(id==='basic'||id==='tech')m*=t.ws||1;
  if(fruit){m*=1+.1*frk(st,'a1');if(st.nf>1)m*=st.nf;if(cdOf(st,id)===99)m*=1+.2*frk(st,'a6');if(st.ws==='staff')m*=1.15}return m}
// how much of the foe's blow is left
function fbSoft(st){let m=(1-.04*frk(st,'c2'))*(1-.04*(st.dbt||0));if(inForm(st,'fpower'))m*=.8;if(inForm(st,'fguard'))m*=.5;if(st.half)m*=.5;if(st.ctr>0)m*=.5;return m*((st.tr||{}).soft||1)}
const fbMiss=st=>inForm(st,'fcalm')?.75:Math.min(st.mss?.75:.6,.05*frk(st,'c1')+.03*(st.dbt||0)+(st.ws==='harpoon'?.1:0)+((st.tr||{}).miss||0)+(st.mss?.5:0)+(st.omb>0?.5:0)),fbDodge=st=>.05*frk(st,'f1')+(inForm(st,'fflow')?.3:0);
const addDbt=(st,n)=>{st.dbt=Math.min(5,(st.dbt||0)+n)},cutCd=(st,n)=>{for(const k in st.cd)if(st.cd[k]>0&&st.cd[k]<50)st.cd[k]=Math.max(0,st.cd[k]-n)};
function fbHeal(st,p){const h=Math.min(st.pmax-st.php,Math.round(st.pmax*p*(st.en.mech==='drain'?.5:1)));if(h>0)st.php+=h;return Math.max(0,h)}
// how long a power rests: a fruit with rules of its own has its own rest
const cdOf=(st,id)=>{const i=st.K?FRU.ID.indexOf(id):-1;return i<0?CD[id]:st.K.p[i][3]};
function fbCd(st,id,fruit){let c=cdOf(st,id);if(fruit){if(c>=99){if(!BRI[id]&&frk(st,'a6')>1&&!((st.ul2=st.ul2||{})[id])){st.ul2[id]=1;c=7}}else if(inForm(st,'fawake'))c=0;else if(Math.random()<.1*frk(st,'a2')){c=0;st.v.note('hero','Без перезарядки!','#ffd0f4')}else if((st.tr||{}).cd&&c>1&&Math.random()<st.tr.cd){c--;st.v.note('hero',st.tr.n+'!','#d0f4ff')}}st.cd[id]=c}
// what else the power brings in the manner of the branch
async function fbTail(st,id,y){const o={};let N=[];if(y.dbt){addDbt(st,y.dbt);o.dbt=y.dbt}if(y.broke)o.brk=1;if(y.sh){st.shield=(st.shield||0)+y.sh;o.sh=y.sh}if(y.heal&&(st.K||id!=='veil')){const h=fbHeal(st,y.heal);if(h)o.heal=h}
  if(y.cdr){cutCd(st,y.cdr);o.cdr=y.cdr}if(y.nx)st.nx=Math.max(st.nx||0,y.nx);if(y.nf){st.nf=Math.max(st.nf||0,y.nf);o.blm=1}if(y.vs){st.veil=Math.max(st.veil,y.vs);if(id==='step')o.hid=1}if(y.dot)st.dot={v:y.dot[0],n:y.dot[1]};if(y.stun)st.stun=Math.max(st.stun||0,y.stun);
  if(y.ex&&alive(st))N=Array.from({length:y.ex[0]},()=>()=>takeE(Math.round(y.ex[1]*st.pow)));if(frk(st,'a2')&&(BRI[id]||ABIL.includes(id)||NEWFAB.includes(id))){const h=fbHeal(st,.04*frk(st,'a2'));if(h){if(Object.keys(o).length||N.length)o.heal=(o.heal||0)+h;else st.v.heal(h)}}
  if(!N.length&&!Object.keys(o).length)return;if(y.q)o.q=1;hud();await play(st,'tail',N,o)}
// the foe has struck or missed: the answer
async function fbAnswer(st,r){if(!r||BT!==st)return;if(/^(miss|mist|veil|clone|dbl|mirror)$/.test(r.t)){if(r.t==='veil'&&st.vr&&alive(st)){await play(st,'veil',[()=>takeE(Math.round(st.vr*st.pow))],{scene:'truth'});if(BT!==st)return}omUp(st)}if(/^(miss|mist|veil|dodge|clone)$/.test(r.t)){const n=(frk(st,'c6')?1:0)+(r.t==='veil'?st.vd||0:0);if(n){addDbt(st,n);st.v.note('foe','Сумнів +'+n,'#8fc8ff')}if(frk(st,'c6')>1){const h=fbHeal(st,.03);if(h)st.v.heal(h)}
    if(frk(st,'f6')){cutCd(st,1);if(frk(st,'f4'))st.rh=Math.min(5,(st.rh||0)+1);if(frk(st,'f6')>1)st.crit=true}hud();
    if(inForm(st,'fcalm')&&alive(st))await play(st,'ripo',[()=>takeE(Math.round(18*st.pow))],{c:'#3aa0ff',t:'Спокійно',br:'calm'})}
  else if(r.raw&&st.php>0&&alive(st)){const k=st.ctr>0?1.2:inForm(st,'fguard')?.6:0;if(k)await play(st,'ripo',[()=>takeE(Math.round(r.raw*k))],{c:'#4fc45a',t:'Тримай назад!',mv:'kick',br:'guard'})}
  if(!st.veil)st.vd=st.vh=st.vr=0;omSync(st)}
const fbRegen=st=>((st.tr||{}).reg||0)+.004*frk(st,'g2')+(inForm(st,'fguard')?.03:0)+(st.dbl&&st.dbl.reg||0)+(st.veil&&st.vh||0);
// the end of a round
async function fbRound(st){if(st.omb>0&&--st.omb<1)omSync(st);if(st.omf)omUp(st);if(st.ctr>0)st.ctr--;if(st.dbt>0)st.dbt--;
  if(st.dot&&alive(st)){st.v.note('foe','Плід росте','#e0a8ff');st.v.flat(takeE(Math.round(st.dot.v*st.pow)));if(--st.dot.n<=0)st.dot=null;await wait(320)}
  if(st.brn&&alive(st)&&BT===st){st.v.note('foe',st.tr.n||'Опік','#ffb07a');st.v.flat(takeE(Math.round(st.brn.v*st.pow)));if(--st.brn.n<=0)st.brn=null;await wait(320)}
  if(st.wnd&&alive(st)&&BT===st){st.v.note('foe','Рана','#ff9a7a');st.v.flat(takeE(Math.round(st.wnd.v*st.pow)));if(--st.wnd.n<=0)st.wnd=null;await wait(320)}
  if(inForm(st,'fawake')&&alive(st)&&BT===st){say('Світ плоду б\'є сам.');await play(st,'field',[()=>takeE(Math.round(16*st.pow))],{br:'awake'})}
  if(st.fm&&BT===st&&--st.fm.n<=0){st.fm=null;await show(st,'move','formEnd',{})}hud()}
// one short line for the fight
const BSAY={doubt:'Ти щось тихо шепочеш. Ворог починає сумніватися в собі.',swap:'Тінь ворога повертається до нього самого!',fist:'Небо темніє: згори падає кулак завбільшки з щоглу!',charge:'Уся сила сходиться в одну точку. Наступний удар удвічі важчий.',rush:'Сім ударів за один подих!',pause:'Мить застигла для всіх, крім тебе. Далі знову твій хід.',cocoon:'Живий кокон закриває тебе: два щити й трохи здоров\'я.',counter:'Стаєш у стійку. Хто вдарить, отримає назад більше, ніж дав.',bloom:'Плід проростає крізь палубу! Наступна здібність буде сильнішою.',call:'З-під палуби піднімається дух плоду!',
 fcalm:'Три ходи ти сам спокій: ворог б\'є повз і платить за кожен промах.',fpower:'Три ходи ти велетень!',fflow:'Три ходи кожен твій удар повторюється.',fguard:'Три ходи за твоєю спиною стоїть велетень-оберіг.',fawake:'Три ходи все довкола належить твоєму плоду.'};
// the moves of the branches
async function fbMove(st,q,d){const nm={name:q.n,sub:BRD[q.b].t,br:q.b},go=(v,o)=>play(st,q.id,v,{...nm,...o});say(q.n+'! '+BSAY[q.id]);
  if(q.id==='doubt'){await go([d(()=>R(9,13),2)],{note:'+3 Сумніви'});addDbt(st,3)}
  else if(q.id==='swap'){await go([d(()=>((R(st.dmin,st.dmax)+st.rage)*1.6+8)/st.pow,2)],{stun:1});st.stun=Math.max(st.stun||0,1)}
  else if(q.id==='fist'){st.armor=0;await go([d(()=>R(32,38))])}
  else if(q.id==='charge'){await go([],{note:'СИЛА ×2'});st.nx=2;st.half=1}
  else if(q.id==='rush'){await go(Array.from({length:7},()=>d(()=>R(4,6))));cutCd(st,1)}
  else if(q.id==='pause'){await go([d(()=>R(18,22),true)],{note:'Ще хід!'});st.free=2}
  else if(q.id==='cocoon'){const h=fbHeal(st,.1);st.shield=(st.shield||0)+1;hud();await go([],{v:h,note:'Щит +1'})}
  else if(q.id==='counter'){st.ctr=2;hud();await go([],{note:'Ану, вдар!'})}
  else if(q.id==='bloom'){await go(Array.from({length:3},()=>d(()=>R(8,11),true)),{note:'Плід розквітає'});st.nf=Math.max(st.nf||0,1.5)}
  else if(q.id==='call')await go([d(()=>R(30,36),true)]);
  hud()}
// a form does not cost a turn
async function fbForm(st,q){say(q.n+'! '+BSAY[q.id]);await play(st,q.id,[],{name:q.n,sub:'Форма гілки «'+BRD[q.b].n+'»',br:q.b});if(BT!==st)return;st.fm={id:q.id,n:3};st.cd[q.id]=99;st.busy=false;hud();buttons();say('«'+q.n+'» триватиме три ходи. Твій хід!')}
// in training any branch can be tried on
async function fbTry(b){const st=BT;if(!st||st.busy||st.over||!st.dummy)return;if(st.dbl){st.dbl=null;st.busy=true;buttons();await show(st,'dblGone');if(BT!==st)return;st.busy=false}st.fb.s=b;st.fb.l=Math.max(1,styLv(b));st.v.style(b);SND.fx('power');say('Гілка «'+BRD[b].n+'», '+BRD[b].s+'. Спробуй здібності: тепер вони діють інакше.');hud();buttons()}
function brTryBar(st){const box=$('bsty');box.hidden=!st.dummy||!!st.over||!!st.mtry;if(box.hidden)return;box.textContent='';for(const id of BRN){const on=st.fb.s===id,b=el('button',on?'on':'');b.type='button';b.style.setProperty('--b',BRD[id].c);b.append(icEl('b_'+id),el('span',null,BRD[id].n));b.title=BRD[id].n+': '+BRD[id].s;b.setAttribute('aria-pressed',on);b.disabled=!!st.busy;b.addEventListener('click',()=>fbTry(id));box.append(b)}}
// one power is to be shown on the dummy: there must be something it can spend, heal or repeat
function fbReady(st,id){const i=FRU.ID.indexOf(id);if(i<0)return;const k=st.k,S=st.K.rs,R=st.K.p[i][4],H=JSON.stringify(R);if(R.nr||R.per||R.eat||R.dbl){const n=Math.ceil(S.m/2);if(S.fall)k.stars=Array.from({length:n},(_,j)=>1+j%3);k.n=n}
  if(R.rep)k.last={i:3,R:st.K.p[3][4]};if(/"(hl|rg|rw|soak|vp|sap)"/.test(H)){k.hist=[st.pmax];st.php=Math.round(st.pmax*(R.wish?.45:.6))}}
// after a move was shown on the dummy, show what it is for
async function fbMore(st,id){if(BT!==st||st.over)return;if(st.k&&st.k.late.length){st.busy=true;buttons();say('Минає кілька ходів…');await wait(800);for(let j=0;j<6&&BT===st&&st.k.late.length;j++)await POW.closing(st);if(BT!==st)return;st.busy=false;hud();buttons();return}const rp=(c,t,br,mv)=>play(st,'ripo',[()=>takeE(Math.round(14*st.pow))],{c,t,br,mv});
  if(st.om!=null&&OMT[id]){st.om=OMN;st.cd[id]=0;omSync(st);hud();buttons();return say('Опудало повірило в міраж! Натисни «'+abName(id,'').replace(/^(Ультимативна|Пробудження): /,'')+'» ще раз: тепер здібність справжня.')}
  if(id==='counter'||id==='fcalm'||id==='fguard'){st.busy=true;buttons();await wait(350);id==='fcalm'?await rp('#3aa0ff','Спокійно','calm'):await rp('#4fc45a','Тримай назад!','guard','kick');if(BT!==st)return;st.busy=false;buttons()}
  else if(id==='charge'||id==='fpower'||id==='fflow'||id==='fawake'){await wait(350);if(BT===st)await act('basic')}}
/* ================= ways of fighting: nine weapons, each with its own blow, its trait and its crown technique ================= */
/* n name, s one word, c colour, w the thing itself, b the usual blow, k how will blackens it, d a line about it, t the trait, tn and td the technique, ts a line for the fight, h [hits,from,to], th the same for the technique */
const WS=['sabre','fists','dual','axes','anchor','harpoon','guns','staff','pan'];
const WSD={
 sabre:{n:'Шабля',s:'Точність',c:'#1f93bd',w:'Клинок',b:'Удар шаблею',k:'Клинок чорніє',d:'Один чистий удар. Перемагає той, хто ловить мить.',t:'Влучиш у кільце точно в мить, і удар сильніший на 40%, а не на 20%.',tn:'Розріз відпливу',td:'Один розріз крізь ворога, а за мить повертається хвиля.',ts:'Море відступає. Зараз воно повернеться.',h:[1,9,13],th:[[1,26,30]]},
 fists:{n:'Голі кулаки',s:'Запал',c:'#d9741f',w:'Кулак',b:'Удар кулаками',k:'Кулаки чорніють',d:'Без зброї, зате двічі за хід.',t:'Б\'єш двічі. Влучиш у кільце точно в мить, і в 30% випадків ворог пропускає хід.',tn:'Град кулаків',td:'Сім ударів поспіль, останній підкидає ворога. У 35% випадків він пропускає хід.',ts:'Сотні кулаків за один подих!',h:[2,4,7],th:[[6,3,4],[1,8,10]]},
 dual:{n:'Дві шаблі',s:'Швидкість',c:'#c93f86',w:'Клинки',b:'Удар двома шаблями',k:'Клинки чорніють',d:'Два клинки не дають ворогові перевести дух.',t:'Б\'єш двічі, і кожен удар у 12% випадків критичний.',tn:'Млин',td:'Оберти з двома клинками й удар навхрест: разом п\'ять ударів, кожен може бути критичним.',ts:'Два клинки крутяться, як крила в бурю.',h:[2,5,7],th:[[4,5,7],[1,6,8]]},
 axes:{n:'Дві сокири',s:'Лють',c:'#c4501c',w:'Сокири',b:'Удар сокирами',k:'Сокири чорніють',d:'Грубо, зате панцирі тріщать.',t:'Швидше розбивають панцир і лишають рану: ворог три ходи втрачає здоров\'я.',tn:'Бумеранг',td:'Обидві сокири облітають ворога й вертаються в руки: чотири удари, панцир розбито, рана.',ts:'Сокири летять самі й самі повертаються!',h:[1,8,13],th:[[4,6,8]]},
 anchor:{n:'Якір',s:'Вага',c:'#3a68b8',w:'Якір',b:'Удар якорем',k:'Якір чорніє',d:'Важкий, повільний і нищівний.',t:'Найсильніший удар з усіх, але ти відкриваєшся: наступний удар ворога сильніший на 30%.',tn:'Якір на дно',td:'Стрибок вище за щоглу й удар згори. Ворог пропускає хід.',ts:'Якір летить на дно разом із ворогом!',h:[1,14,20],th:[[1,24,28]]},
 harpoon:{n:'Гарпун',s:'Відстань',c:'#168596',w:'Гарпун',b:'Удар гарпуном',k:'Гарпун чорніє',d:'Не підпускає ворога близько.',t:'Проходить крізь панцир, а ворог на 10% частіше б\'є повз.',tn:'На гачок',td:'Гарпун чіпляє ворога й тягне до тебе. Наступний твій удар сильніший на 50%, а ворог може схибити.',ts:'Є! Тепер нікуди не втече.',h:[1,8,12],th:[[1,8,10],[1,10,12]]},
 guns:{n:'Два пістолі',s:'Постріл',c:'#b97a10',w:'Постріл',b:'Два постріли',k:'Пістолі чорніють',d:'Б\'єш здалеку, не підходячи.',t:'Два постріли за хід. У кожній третій атаці є ще один постріл, подвійної сили.',tn:'Шість пострілів',td:'З місця, у стрибку і з двох рук: шість куль поспіль.',ts:'Шість куль, шість влучань.',h:[2,4,6],th:[[6,4,6]]},
 staff:{n:'Посох',s:'Сила плоду',c:'#7a4fe0',w:'Посох',b:'Удар посохом',k:'Посох чорніє',d:'Удар слабший, зате плід слухається краще.',t:'Усі здібності плоду сильніші на 15%.',tn:'Коло посоха',td:'Плід проростає під ворогом, навіть стихійним. Тобі щит, а перезарядки коротші на хід.',ts:'Плід відповідає на поклик посоха.',h:[1,7,10],th:[[1,12,15]]},
 pan:{n:'Сковорідка',s:'Несподіванка',c:'#c98a08',w:'Сковорідка',b:'Удар сковорідкою',k:'Сковорідка чорніє',d:'Смішно рівно до першого «БОНГ!».',t:'У 15% випадків лунає «БОНГ!», і ворог пропускає хід.',tn:'Обід подано',td:'Удар по маківці й гаряча яєчня: повертає 10% здоров\'я.',ts:'Яєчня в небі, ворог на землі!',h:[1,8,12],th:[[1,16,20]]}};
CD.tech=4;
for(const id of WS)ICO['t_'+id]=ICO['w_'+id]+'<path class="g st" d="M26 1l1.700 3.500 3.800.5-2.800 2.700.7 3.800L26 9.700l-3.400 1.800.7-3.800L20.500 5l3.800-.5z"/>';
/* ---- in a fight ---- */
const wsOut=st=>{if(!st.stun){st.stun=1;st.stw=1}st.v.stun()},wsStun=(st,t)=>{wsOut(st);st.v.note('foe',t,'#ffe27a')};
// the usual blow
async function wsBlow(st,y,d){const w=st.ws,W=WSD[w],k=y.n||1,md=w==='harpoon'?3:undefined,bong=w==='pan'&&Math.random()<.15;let n=W.h[0]*k,tri=0;
  if(w==='guns'){st.amm=(st.amm||0)+1;if(st.amm>2){st.amm=0;tri=1;n=3*k}}
  say(W.b+'! '+(tri?'Третій постріл подвійної сили.':'Влучиш у кільце вчасно, і удар буде сильнішим.'));if(w==='sabre')st.qx=1.4;if(w==='axes')st.abk=1;
  await play(st,'basic',Array.from({length:n},(_,i)=>q=>{const last=i===n-1;if(w==='dual'&&Math.random()<.12)st.crit=true;const r=d(()=>R(W.h[1],W.h[2])*(tri&&i%3===2?2:1),md)(q);if(!r.v||r.dead)return r;
    if(w==='fists'&&last&&q===2&&Math.random()<.3)wsStun(st,'Оглушено!');if(w==='axes')st.wnd={v:2,n:3};if(bong&&last){r.bong=1;wsOut(st)}return r}),{ring:1});
  st.qx=st.abk=0;if(w==='anchor')st.open=1.3}
// the crown technique
async function wsTech(st,y,d,nm){const w=st.ws,W=WSD[w],md=w==='harpoon'?3:w==='staff'?true:undefined,L=W.th.flatMap(([n,a,b])=>Array.from({length:n},()=>[a,b])),n=L.length;say(W.tn+'! '+W.ts);
  if(w==='sabre')st.qx=1.4;if(w==='axes')st.armor=0;const o={...nm(W.tn),ring:1};if(w==='anchor')o.stun=1;if(w==='pan')o.v=Math.max(0,Math.min(st.pmax-st.php,Math.round(st.pmax*.1*(st.en.mech==='drain'?.5:1))));
  await play(st,'tech',L.map((q,i)=>v=>{if(w==='dual'&&Math.random()<.12)st.crit=true;const r=d(()=>R(q[0],q[1]),md)(v);if(r.v&&!r.dead&&i===n-1){if(w==='fists'&&Math.random()<.35)wsStun(st,'Оглушено!');if(w==='axes')st.wnd={v:2,n:3};if(w==='anchor')wsOut(st)}return r}),o);
  st.qx=0;if(BT!==st)return;if(w==='harpoon'){st.nx=Math.max(st.nx||0,1.5);st.mss=1}if(w==='staff'){y.sh=(y.sh||0)+1;y.cdr=(y.cdr||0)+1}if(o.v)st.php=Math.min(st.pmax,st.php+o.v);hud()}
// in training any weapon can be tried on
async function wsTry(id){const st=BT;if(!st||st.busy||st.over||!st.dummy)return;st.showWs=false;if(id===st.ws)return buttons();if(st.dbl){st.dbl=null;st.busy=true;buttons();await show(st,'dblGone');if(BT!==st)return;st.busy=false}
  st.ws=id;st.amm=0;st.wnd=null;st.cd.tech=0;st.v.arm(id);if(st.k)POW.sync(st);omSync(st);SND.fx('swing');say(WSD[id].n+', '+WSD[id].s.toLowerCase()+'. '+WSD[id].t);hud();buttons()}
/* ---- the screen ---- */
const wsDemo=(act,id)=>openBattle({name:'Опудало',title:'для тренувань',dummy:true,unlock:0},{act,ws:id});
let wsSel=null,wsPop=0;
async function wsSet(id){try{await saveInv(n=>{n.ws=id})}catch(e){return}chime(2);wsPop=1;render()}
function renderArms(){const box=$('armsS');if(!box)return;const fk=document.activeElement&&document.activeElement.dataset&&document.activeElement.dataset.fk,cur=wsNow();if(!WSD[wsSel])wsSel=cur;const id=wsSel,W=WSD[id];box.textContent='';box.style.setProperty('--b',W.c);
  box.append(el('h2','tt','Стиль бою'),el('p','lead','У кожного стилю свій удар і свій коронний прийом. Змінити можна будь-коли, безкоштовно.'));
  const g=el('div','wsg');for(const k of WS){const q=WSD[k],b=el('button','wtl'+(k===id?' cur':'')+(k===cur?' main':''));b.type='button';b.dataset.fk='w'+k;b.style.setProperty('--b',q.c);b.setAttribute('aria-pressed',k===id);const i=el('span','wsc');i.append(icEl('w_'+k));if(k===cur)i.append(icEl('ok','mk'));b.append(i,el('b',null,q.n));b.addEventListener('click',()=>{if(wsSel!==k){wsSel=k;wsPop=1;renderArms()}});g.append(b)}
  const p=el('div','wsp'+(wsPop?' pop':'')),a=el('div','wsa'),im=document.createElement('img');im.src=GM.pic('ws/'+id+'.webp');im.alt='Капітан: '+W.n;im.decoding='async';im.draggable=false;im.onerror=()=>im.remove();const nm=el('div','wsn');nm.append(el('span','brs',W.s),el('h3',null,W.n));a.append(im,nm);wsPop=0;
  const x=el('div','wsx');x.append(el('p','wsd',W.d));
  const row=(ic,t,h,d,act)=>{const r=el('div','wsr'),m=el('div');m.append(el('small',null,h),el('b',null,t),el('p',null,d));const v=btn('mini pl','',()=>wsDemo(act,id),'play');v.setAttribute('aria-label','Показати в бою: '+t);v.title='Показати в бою';v.dataset.fk='d'+act;r.append(icEl(ic),m,v);return r};
  x.append(row('w_'+id,W.b,'Звичайний удар',W.t,'basic'),row('t_'+id,W.tn,'Коронний прийом',W.td,'tech'));
  const f=el('div','row');if(id===cur)f.append(chipEl(inv&&inv.ws?'Твій стиль':'Твій стиль зараз','g'));if(id!==cur||!(inv&&inv.ws)){const b=btn('big',id===cur?'Лишити цей стиль':'Обрати цей стиль',()=>wsSet(id),'w_'+id);b.dataset.fk='set';f.append(b)}x.append(f);p.append(a,g,x);box.append(p);
  const m=fbMain();if(m){const c=el('div','cd');c.style.setProperty('--b',BRD[m].c);c.append(hd3('b_'+m,'Разом із гілкою «'+BRD[m].n+'»'));for(const q of['basic','tech']){const l=brLine(q);if(l)c.append(l)}box.append(c)}
  if(fk){const e=box.querySelector('[data-fk="'+fk+'"]');if(e&&!e.disabled)e.focus({preventScroll:true})}}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.go){go(b.dataset.go,b.dataset.gs);return}
  if(b.dataset.demo!=null){openBattle({name:'Опудало',title:'для тренувань',dummy:true,unlock:0},{auto:+b.dataset.demo})}
  else if(b.dataset.rival!=null){const r=world.rivals[+b.dataset.rival];openBattle({...r,ref:{type:'rival',i:+b.dataset.rival}})}
  else if(b.dataset.crown!=null){const i=+b.dataset.crown,k=world.crowns[i];openBattle({...k,kind:'crown',title:k.title,ref:{type:'crown',i}})}
  else if(b.dataset.art!=null){const a=ART[b.dataset.art],c=(inv.items||{})[a.id]||0;$('aInfo').textContent=c?a.n+' · '+RAR[a.r].n+' · у трюмі: '+c+'. '+a.d:RAR[a.r].n+' артефакт. Ще не знайдено: шукай у скринях або в лавці.'}
  else if(b.dataset.boss!=null){const i=+b.dataset.boss,bo=world.islands[i].boss;openBattle({...bo,unlock:world.islands[i].unlock||1e6,title:'Ворог острова '+world.islands[i].name,ref:{type:'boss',i}})}
});

/* ---------- desktop app ---------- */
function appIcon(){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#58c3f5');g.addColorStop(1,'#1170ad');x.fillStyle=g;x.beginPath();x.roundRect(0,0,256,256,56);x.fill();
  x.fillStyle='#ead7a4';x.beginPath();x.roundRect(48,34,160,190,10);x.fill();
  x.fillStyle='#2a1a0c';x.beginPath();x.arc(128,110,40,0,7);x.fill();x.fillRect(104,138,48,24);
  x.fillStyle='#ead7a4';x.beginPath();x.arc(112,106,11,0,7);x.arc(144,106,11,0,7);x.fill();
  x.fillStyle='#a8221a';x.font='bold 34px Georgia,serif';x.textAlign='center';x.fillText('✦✦✦',128,206);return c.toDataURL('image/png')}
(async()=>{
  try{const d=await claude.use('desktop');if(!d)return;
    if(d.app&&d.app.dock){d.app.dock.setIcon(appIcon()).catch(()=>{});return}
    const st=await d.install.state();const b=$('btnInstall');
    const show=s=>{if(s==='available'){b.hidden=false;b.textContent='Встановити як програму'}else if(s==='installed'&&d.install.open){b.hidden=false;b.textContent='Відкрити програму'}else b.hidden=true};
    show(st);
    b.addEventListener('click',async()=>{try{const cur=await d.install.state();const r=cur==='installed'&&d.install.open?await d.install.open():await d.install.request();if(r==='installed'||r==='opened')show(await d.install.state())}catch(e){status('Не вдалося: '+(e&&e.message||e))}});
  }catch(e){}
})();

mapInit();const selOf=g=>g.dataset.c!=null?'c'+g.dataset.c:g.dataset.p!=null?(/^\d/.test(g.dataset.p)?'p':'')+g.dataset.p:+g.dataset.i;
$('map').addEventListener('click',e=>{if(e.target.closest('.evm')){openSea();return}if($('map').firstElementChild.classList.contains('ovw')){overTap(e);return}const g=e.target.closest('.isl');if(g)pickSpot(g)});
$('map').addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const g=e.target.closest('.isl');if(!g)return;e.preventDefault();if(g.closest('.ovr')){overGo(g,{x:+g.dataset.x,y:+g.dataset.y});const n=$('map').querySelector('.det .isl.sel');if(n)n.focus({preventScroll:true})}else pickSpot(g)});
function pickSpot(g){sel=selOf(g);for(const q of $('map').querySelectorAll('.isl'))q.classList.toggle('sel',selOf(q)===sel);renderPanel(pos())}

buildNav();try{const q=(sessionStorage.getItem('scr')||'').split('/');if(q[0])go(q[0],q[1],1)}catch(e){}
render();

const notYet=()=>{if(poster.fruit)return false;status('Дані ще завантажуються. Зачекай кілька секунд.');return true};
function pickPhoto(){if(notYet())return;if(!assets){status('Фото можна завантажити лише власнику сторінки.');return}if(poster.look){restyle('photo');return}$('file').click()}
$('photo').addEventListener('click',pickPhoto);
$('photo').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pickPhoto()}});
$('btnPhoto').addEventListener('click',pickPhoto);$('btnLook').addEventListener('click',()=>restyle('look'));$('btnShape').addEventListener('click',()=>restyle('ship'));
$('file').addEventListener('change',async e=>{
  const f=e.target.files[0];e.target.value='';if(!f)return;
  try{
    status('Завантажую фото…');
    const bmp=await createImageBitmap(f);const s=Math.min(1,900/Math.max(bmp.width,bmp.height));
    const c=document.createElement('canvas');c.width=Math.round(bmp.width*s);c.height=Math.round(bmp.height*s);
    c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
    const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));
    const up=await assets.upload(blob);
    poster={...poster,photoId:up.id};render();
    await db.doc('poster/main').update({photoId:up.id});status('Фото збережено.');
  }catch(err){status('Не вдалося зберегти фото: '+(err&&err.message||err))}
});
$('btnEdit').addEventListener('click',()=>{if(notYet())return;$('fName').value=poster.name||'';$('fEpi').value=poster.epithet||'';$('dlg').showModal()});
$('dCancel').addEventListener('click',()=>$('dlg').close());
$('form').addEventListener('submit',async e=>{
  e.preventDefault();$('dlg').close();
  poster={...poster,name:$('fName').value.trim()||'Невідомий',epithet:$('fEpi').value.trim()};render();
  if(!db){status('Не вдалося зберегти: сховище недоступне.');return}
  try{await db.doc('poster/main').update({name:poster.name,epithet:poster.epithet});status('Збережено.')}catch(err){status('Не вдалося зберегти: '+(err&&err.message||err))}
});

(async()=>{
  const timer=setTimeout(()=>status('Дані завантажуються довше, ніж зазвичай…'),10000);
  const fail=err=>{clearTimeout(timer);seenAll();introText();status(/perm|grant|denied|forbid|unauth/i.test((err&&err.code||'')+' '+(err&&err.message||''))?(guest(),'Цей щоденник відкривається лише своєму капітанові.'):'Помилка читання: '+(err&&err.message||err))};
  const seen=k=>document.body.classList.remove('w-'+k),seenAll=()=>['p','e','i'].forEach(seen);document.body.classList.add('w-p','w-e','w-i');
  try{
    {const d=await claude.use('db');db=d&&storeOf(d)}
    assetsP=claude.use('assets').catch(()=>null);assetsP.then(a=>{assets=a;if(!a){$('btnPhoto').hidden=true}});
    if(!db){clearTimeout(timer);seenAll();if(await foreign(1)){guest();return}status('Гра не бачить свого сховища. Онови сторінку. Якщо не допоможе, напиши в чаті своєї копії: «Увімкни для гри базу даних (db)».');return}
    const got=new Set();let introDone=false;
    let late=false;const go0=()=>{if(!introDone&&poster.fruit&&(got.size===3||late)){introDone=true;openIntro()}},ready=k=>{got.add(k);seen(k);introText();maybeSea();if(got.size===3){allIn=true;renderVer();askTile();mateCardLater()}go0()};
    setTimeout(()=>{late=true;go0()},5000);
    // an empty copy in the browser says nothing yet: the store will answer by itself
    const none=s=>cachedS(s)&&(s.docs?!s.docs.length:!s.exists);
    db.doc('poster/main').onSnapshot(s=>{if(none(s))return;clearTimeout(timer);if(s.exists)poster={...poster,...dataOf(s)};if(!poster.fruit&&!cachedS(s)&&!introDone){seenAll();firstVisit(()=>{introDone=true;render();openIntro()});return}ownWords();mainIn();if(poster.look&&rawW&&typeof WORLD0!=='undefined')setWorld(rawW);setEntries();render();ready('p')},fail);
    db.doc('poster/world').onSnapshot(s=>{if(none(s))return;clearTimeout(timer);takeWorld(dataOf(s)).then(ok=>{if(ok){render();ready('w')}})},fail);
    db.doc('poster/inv').onSnapshot(s=>{if(none(s))return;invSeen(s);if(document.body.classList.contains('w-i')){seen('i');maybeSea()}},()=>{});
    db.collection('entries').onSnapshot(s=>{if(none(s))return;clearTimeout(timer);rawE=s.docs.map(dataOf);setEntries();render();ready('e')},fail);
    matesOn();
  }catch(err){clearTimeout(timer);seenAll();status('Помилка: '+(err&&err.message||err))}
})();
}
