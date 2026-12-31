// ===== TRACE: real deeds leave things on the ship (needs TALK for the counting, HU and KIT for the drawing) =====
// Every thing stands for one kind of deed, appears once and grows together with it. All is read from the journal each time, nothing is stored.
// A new thing takes the place of something ordinary (barrels, a sack, the compass), so the deck never gets fuller.
const TRACE=(()=>{'use strict';
const {PI,sin,cos,abs,min,max,floor,hypot}=Math,TAU=PI*2;
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,wrap=a=>{a=(a+PI)%TAU;return a<0?a+PI:a-PI};
const one=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<10||n%100>20)?b:c,num=n=>String(n).replace(/\B(?=(\d{3})+$)/g,' ');

/* ---------- the journal ---------- */
const key=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
const TASK=/^(Завдання|Вахта|Суботній|Компас)/,BOOK=/(дочита|прочита(в|ла|но|ли)|закінчи|заверши|добіг|осили)[^.]*(книг|книж|роман|повіст|підручник)/i,LESS=/урок|лекц|навчан|навчив|навчил|навчальн|курс(?![оа]р)|конспект|вивч|іспит|залік/i,TIMES=/(\d+)\s*(?:дзвін|дзвон|раз)/i;
// the longest row of days: one empty day a week is forgiven, the way the whole game counts it
function longest(S){let best=0;for(const k of S){const[y,m,q]=k.split('-').map(Number),n1=new Date(y,m-1,q+1,12);if(S.has(key(n1)))continue;const d=new Date(y,m-1,q,12);let n=0,last=-99;for(let i=0;i<2000;i++){if(S.has(key(d)))n++;else{const p=new Date(d);p.setDate(p.getDate()-1);if(n>0&&i-last>=7&&S.has(key(p)))last=i;else break}d.setDate(d.getDate()-1)}if(n>best)best=n}return best}
// an errand of an islander is a part of the day's deed, not something more; sums after a fight are no deeds
function read(L,T){const D={},S=new Set(),o={pull:0,push:0,less:0,read:0,book:0,lang:0,kin:0,road:0,row:0};
 for(const e of L||[]){if(!e.at||!((+e.amount||0)>0))continue;const d=key(new Date(e.at));S.add(d);if(T.game(e))continue;const t=String(e.title||''),A=T.acts(t),th=T.theme(t),q={};
  if(A['Підтягування'])q.pull=A['Підтягування'];if(A['Віджимання'])q.push=A['Віджимання'];
  if(BOOK.test(t))q.book=1;else if(th==='read'||A['Сторінки'])q.read=1;if(th==='lang')q.lang=1;else if(!q.book&&!q.read&&LESS.test(t))q.less=1;
  if(th==='people'){const n=TIMES.exec(t);q.kin=n?cl(+n[1],1,5):1}if(th==='walk'||A['Біг']||A['Кроки'])q.road=1;
  const M=D[d]=D[d]||{},f=e.npc||TASK.test(t);for(const k in q){const z=M[k]=M[k]||{s:0,m:0};if(f)z.m=max(z.m,q[k]);else z.s+=q[k]}}
 for(const d in D)for(const k in D[d]){const z=D[d][k],v=max(z.s,z.m);if(k==='pull'||k==='push')o[k]=max(o[k],v);else o[k]+=k==='book'||k==='kin'?v:1}
 o.row=longest(S);return o}

/* ---------- the things ---------- */
const TIER=[7,14,30,60,100],tier=n=>TIER.filter(t=>n>=t).length,KIN=14,ROAD=7,days=n=>num(n)+' '+one(n,'день','дні','днів');
// is: it is on board; sig: anything new to be seen in it; mark: a great step, worth a look; first: how it appears; next: what waits ahead
const up1=s=>s.charAt(0).toUpperCase()+s.slice(1);
const THINGS=[
 {k:'bar',ic:'dumb',n:'Турнік',v:o=>num(o.pull),is:o=>o.pull>=5,sig:o=>o.pull,mark:o=>1+floor(o.pull/10),
  say:o=>'Рекорд за день: '+num(o.pull)+' '+one(o.pull,'підтягування','підтягування','підтягувань')+'.',how:'За кожен десяток тут золоте кільце.',next:o=>{const n=(floor(o.pull/10)+1)*10;return['Нове кільце: '+n+' за день',o.pull/n]},first:'5 підтягувань за день',
  got:'На палубі з\'явився турнік',more:(o,a)=>floor(o.pull/10)>floor(a.pull/10)?'На турніку нове золоте кільце':'Новий рекорд на турніку: '+num(o.pull)},
 {k:'row',ic:'flagI',n:'Вимпел',v:o=>days(o.row),is:o=>o.row>=7,sig:o=>tier(o.row),mark:o=>tier(o.row),
  say:o=>'Найдовша серія: '+days(o.row)+' поспіль.',how:'Що довша серія, то довший вимпел.',next:o=>{const n=TIER.find(t=>t>o.row);return n?[n===14?'На 14-й день він подовшає':n===30?'На 30-й день стане золотим':n===60?'На 60-й день матиме два хвости':'На 100-й день дістане зорю',o.row/n]:null},first:'7 днів справ поспіль',
  got:'На щоглі замайорів вимпел',more:o=>['','','Вимпел на щоглі подовшав','Вимпел на щоглі став золотим','У вимпела тепер два хвости','Над вимпелом засяяла зоря'][tier(o.row)]},
 {k:'shelf',ic:'book',n:'Полиця',v:o=>o.book?String(o.book)+' '+one(o.book,'книжка','книжки','книжок'):days(o.read||o.less),is:o=>o.book+o.read+o.less>0,sig:o=>o.book*1e4+o.read*100+o.less,mark:o=>1+o.book,
  say:o=>{const L=[];if(o.book)L.push(o.book+' '+one(o.book,'прочитана книжка','прочитані книжки','прочитаних книжок'));if(o.read)L.push(days(o.read)+' читання');if(o.less)L.push(days(o.less)+' навчання');return up1(L.join(', '))+'.'},how:'Унизу зошити від уроків, вище томи за дні читання, угорі прочитані книжки.',next:o=>[o.book?'Ще одна прочитана книжка':'Угорі чекає місце для першої прочитаної книжки',0],first:'перший урок або день читання',
  got:'На палубі з\'явилася полиця',more:(o,a)=>o.book>a.book?'На полиці нова прочитана книжка':o.read>a.read?'На полиці новий том':'На полиці новий зошит'},
 {k:'kin',ic:'lampI',n:'Ліхтарі рідних',v:o=>num(o.kin),is:o=>o.kin>0,sig:o=>min(o.kin,KIN),mark:o=>o.kin<1?0:1+floor(min(o.kin,KIN)/5),
  say:o=>num(o.kin)+' '+one(o.kin,'раз','рази','разів')+' знайшлася хвилина для близьких.',how:'Кожен дзвінок чи добра справа для них запалює ліхтар на борту.',next:o=>o.kin<KIN?['Увесь борт світитиметься від '+KIN,o.kin/KIN]:null,first:'перший дзвінок рідним',
  got:'На борту засвітився ліхтар',more:()=>'На борту засвітився ще один ліхтар'},
 {k:'globe',ic:'globe',n:'Глобус',v:o=>days(o.lang),is:o=>o.lang>0,sig:o=>o.lang,mark:o=>o.lang<1?0:1+floor(o.lang/10),
  say:o=>days(o.lang)+' мовної практики.',how:'Кожен такий день запалює на ньому вогник.',next:o=>o.lang<10?['На десятому кільце стане золотим',o.lang/10]:[(floor(o.lang/10)+1)*10+' вогників',o.lang/((floor(o.lang/10)+1)*10)],first:'перший день із мовою',
  got:'Біля штурвала з\'явився глобус',more:(o,a)=>o.lang>=10&&a.lang<10?'Кільце глобуса стало золотим':'На глобусі засвітився новий вогник'},
 {k:'road',ic:'signI',n:'Дороговказ',v:o=>num(o.road),is:o=>o.road>0,sig:o=>min(o.road,ROAD*2),mark:o=>o.road<1?0:1+floor(min(o.road,ROAD*2)/ROAD),
  say:o=>num(o.road)+' '+one(o.road,'прогулянка або пробіжка','прогулянки або пробіжки','прогулянок і пробіжок')+'.',how:'Кожна дорога додає дощечку.',next:o=>o.road<ROAD?['Повний стовп: '+ROAD,o.road/ROAD]:o.road<ROAD*2?['Усі дощечки золоті: '+ROAD*2,o.road/ROAD/2]:null,first:'перша прогулянка чи пробіжка',
  got:'На носі корабля з\'явився дороговказ',more:o=>o.road>ROAD?'Ще одна дощечка дороговказа стала золотою':'На дороговказі нова дощечка'},
 {k:'balls',ic:'ballI',n:'Гірка ядер',v:o=>num(o.push),is:o=>o.push>=20,sig:o=>floor(o.push/20),mark:o=>{const n=floor(o.push/20);return n<1?0:n<5?1:n<14?2:3},
  say:o=>'Рекорд за день: '+num(o.push)+' '+one(o.push,'віджимання','віджимання','віджимань')+'.',how:'Одне ядро за кожні 20.',next:o=>{const n=(floor(o.push/20)+1)*20;return['Нове ядро: '+n+' за день',o.push/n]},first:'20 віджимань за день',
  got:'На палубі лежить перше ядро',more:()=>'У гірці ядер додалося'}];
const by=k=>THINGS.find(t=>t.k===k),here=o=>THINGS.filter(t=>t.is(o)),away=o=>THINGS.filter(t=>!t.is(o));
// what has changed between two states of the journal, the greatest first; w: how to say it
const grew=(a,b)=>here(b).filter(t=>!t.is(a)||t.sig(b)>t.sig(a)).map(t=>{const fresh=!t.is(a);return{t,fresh,big:fresh||t.mark(b)>t.mark(a),w:fresh?t.got:t.more(b,a)}}).sort((x,y)=>y.fresh-x.fresh||y.big-x.big);
// what has to leave its place
const OFF={bar:['casks'],shelf:['sack'],globe:['compass']},off=o=>here(o).flatMap(t=>OFF[t.k]||[]);

/* ---------- the drawing: +x is the left side, +z the bow; decks at 2.3, 3.35 and 4.5 ---------- */
const WOOD='#a9683a',WOOD2='#c48a55',DARK='#5a3a24',STEEL='#8d95a8',GOLD='#ffc93c',IRON='#3c4054',CREAM='#f3e6cc';
const SPINE=['#b5483c','#2f6f8f','#4f8a3c','#8a4fb0','#c98a2a','#3a4a9a','#a83a62','#2a8a78'],NOTE=['#f6ead0','#cfe0ff','#ffd9c0','#d7f0cf'],BOARD=['#f3e6cc','#e8674a','#7ad0ff','#ffd23f','#9bdc86','#d8a6ff','#ffb27a'];
// where the camera looks at each thing from: p the eye, l the point it looks at, f the angle
const STOP={bar:{p:[1.0,4.75,-2.5],l:[2.58,3.95,2.0],f:46},shelf:{p:[1.62,4.10,-2.75],l:[2.36,2.98,.40],f:44},balls:{p:[-1.15,4.05,1.35],l:[0,2.80,3.7],f:40},globe:{p:[-.30,6.15,-8.95],l:[.98,5.42,-7.4],f:44},kin:{p:[8.6,5.6,8.4],l:[3.0,3.75,1.6],f:46},road:{p:[1.05,5.55,12.1],l:[2.38,4.85,9.7],f:46},row:{p:[7.2,15.6,14.0],l:[.9,17.7,9.0],f:46}};

// q: T (three.js), ship, E (light of the scene), r (what the journal says), low, red (less motion)
function Rig(q){const{T,ship,E,r,low,red}=q,K=HU.K,P3=K.P3,tr=K.tr,S=KIT.Set(9),on=k=>by(k).is(r),kill=[],stops={},step=[],masts=ship.masts||2;
 const tex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=8;kill.push(()=>t.dispose());return t};
 // a painted face: left and right as the one who reads it sees them. a: where it faces, 0 = the stern
 const face=(cx,cy,cz,w,h,map)=>{const G=KIT.Set(1);for(const s of[-1,1])G.a({V:[{p:[cx-s*w/2,cy+h/2,cz+s*.004],uv:[0,1]},{p:[cx-s*w/2,cy-h/2,cz+s*.004],uv:[0,0]},{p:[cx+s*w/2,cy-h/2,cz+s*.004],uv:[1,0]},{p:[cx+s*w/2,cy+h/2,cz+s*.004],uv:[1,1]}].map(v=>({...v,p:[v.p[0],v.p[1],v.p[2]+s*.04]})),F:[[0,1,2],[0,2,3]]},'#ffffff',null,{ow:0});return ship.put(G,{wind:0,map,hull:false})};
 if(on('bar')){const x0=2.04,x1=3.32,z=2.02,y=2.3,cx=(x0+x1)/2,n=min(12,floor(r.pull/10));
  for(const x of[x0,x1]){S.box(x,y,z,.17,3.18,.17,DARK);S.box(x,y,z,.22,.10,1.06,WOOD);for(const e of[-1,1])S.line([x,y+.08,z+e*.48],[x,y+.90,z+e*.06],.038,WOOD)}
  S.line([x0-.12,y+2.30,z],[x1+.12,y+2.30,z],.032,STEEL,{n:8,mt:'metal'});S.box(cx,y+2.76,z,1.40,.40,.075,WOOD2);
  for(let i=0;i<n;i++)S.box(i%2?x0:x1,y+2.02-(i>>1)*.21,z,.225,.095,.225,GOLD,{mt:'metal',ow:.5});
  face(cx,y+2.96,z,1.02,.36,tex(320,112,(x,w,h)=>{x.fillStyle=WOOD2;x.fillRect(0,0,w,h);x.font='900 104px Rubik,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.lineJoin='round';x.lineWidth=16;x.strokeStyle='#3a2212';x.strokeText(r.pull,w/2,h*.55);x.fillStyle='#ffd23f';x.fillText(r.pull,w/2,h*.55)}))}
 if(on('shelf')){const x=2.76,y=2.3,z=.48,w=1.18,d=.30,H=1.32;S.box(x,y,z+d/2-.015,w,H,.03,DARK);for(const e of[-1,1])S.box(x+e*(w/2-.03),y,z,.06,H,d,WOOD);S.box(x,y+H,z,w+.10,.06,d+.06,WOOD2);S.box(x,y,z,w-.1,.09,d-.02,WOOD);for(const h of[.48,.90])S.box(x,y+h-.04,z,w-.1,.04,d-.02,WOOD2);
  // the row starts at the left hand of the reader
  const put=(n,h0,t,hh,C,g)=>{let X=x+w/2-.085;for(let i=0;i<n;i++){const W=t*(1+.13*((i*7)%3)),v=hh*(1-.045*((i*5)%4)),c=C[(i*3)%C.length];X-=W/2;S.box(X,y+h0,z-.025,W*.94,v,.20,c,{ow:.45});if(g)for(const u of[.12,.80])S.box(X,y+h0+v*u,z-.128,W*.95,.024,.012,GOLD,{mt:'metal',ow:0});else S.box(X,y+h0+v*.58,z-.127,W*.80,.055,.008,C===NOTE?SPINE[(i*5+1)%8]:'#fff3d6',{ow:0});X-=W/2}};
  put(min(r.less,16),.09,.052,.30,NOTE);put(min(r.read,15),.48,.058,.33,SPINE);put(min(r.book,9),.90,.092,.34,SPINE.slice().reverse(),1);
  if(!r.book){/* a little plant keeps the place of the first book */S.a(P3.lathe([[.0001,0],[.055,0],[.075,.12],[.062,.12],[.0001,.10]],10),'#c8643c',tr(x-.36,y+.90,z-.03));for(let i=0;i<6;i++){const a=i*1.1;S.a(P3.tube([{p:[0,.10,0],rx:.012,ry:.006},{p:[sin(a)*.05,.20,cos(a)*.03],rx:.024,ry:.006},{p:[sin(a)*.11,.25+.03*(i%2),cos(a)*.05],rx:.003}],4),i%2?'#4fa84a':'#7cc45a',tr(x-.36,y+.90,z-.03),{ow:.4})}}}
 if(on('balls')){const n=min(30,floor(r.push/20)),R=.165,m=n>14?4:n>5?3:2,x=0,y=2.60,z=3.7,a=m*R*2+.10,P=[];S.box(x,y,z,a,.05,a,DARK);for(const e of[-1,1]){S.box(x+e*a/2,y,z,.07,.15,a+.07,WOOD);S.box(x,y,z+e*a/2,a+.07,.15,.07,WOOD)}
  for(let l=0,k=m;k>0;k--,l++)for(let i=0;i<k;i++)for(let j=0;j<k;j++)P.push([((k-1)/2-j)*R*2.01,.05+R+l*R*1.43,(i-(k-1)/2)*R*2.01]);
  // the last one, that of the record, is golden
  P.slice(0,n).forEach((p,i)=>S.ball(x+p[0],y+p[1],z+p[2],R,i===n-1?GOLD:IRON,{n:14,m:9,mt:'metal'}))}
 if(on('road')){const n=min(ROAD,r.road),gold=cl(r.road-ROAD,0,ROAD),x=2.40,y=3.35,z=9.7;S.a(P3.lathe([[.0001,0],[.16,0],[.12,.10],[.055,.16],[.050,2.36],[.0001,2.36]],9),DARK,tr(x,y,z));S.ball(x,y+2.42,z,.085,GOLD,{mt:'metal',n:9,m:6});
  for(let i=0;i<n;i++){const s=i%2?-1:1;S.push(K.chain(tr(x,y+2.16-i*.225,z-.03),K.ry(s*.30+(i%3-1)*.12),K.scm(s,1,1)));S.a(P3.slab([[-.12,-.085],[.50,-.085],[.64,0],[.50,.085],[-.12,.085]],.05),i<gold?GOLD:BOARD[i],tr(0,0,-.05),i<gold?{mt:'metal'}:{});for(const u of[.05,.30])S.box(u,-.012,-.082,.16,.022,.006,DARK,{ow:0});S.pop()}}
 // every other lantern hangs on the other side of the ship; those who lean on the rail keep their places
 if(on('kin')){const Z=[.35,2.15,5.55,9.35,11.35,-10.5,-12.1],n=min(KIN,r.kin);for(let i=0;i<n;i++){const s=i%2?-1:1,p=ship.edge(Z[i>>1],s),x=p[0]-s*.09,y=p[1]+.12;S.line([x,y,p[2]],[x,y+.26,p[2]],.034,DARK);S.lamp(x,y+.24,p[2],{s:1.35})}}
 if(S.G.count)ship.put(S,{ow:1,om:.032});
 if(on('globe')){const x=1.0,y=4.5,z=-7.4,R=.325,n=r.lang,g=n>=10,B=KIT.Set(4),W=KIT.Set(3);for(let i=0;i<3;i++){const a=i/3*TAU+.5;W.tube([{p:[x,y+.20,z],rx:.036},{p:[x+sin(a)*.17,y+.17,z+cos(a)*.17],rx:.034},{p:[x+sin(a)*.27,y+.03,z+cos(a)*.27],rx:.030}],DARK,{n:6});W.ball(x+sin(a)*.27,y+.03,z+cos(a)*.27,.045,GOLD,{mt:'metal',n:7,m:5})}W.cyl(x,y+.14,z,.045,.040,.50,WOOD,{n:12,flat:false});W.ball(x,y+.21,z,.082,WOOD2,{n:12,m:8,y:.8});W.ball(x,y+.40,z,.062,WOOD2,{n:12,m:8,y:.8});W.cyl(x,y+.60,z,.09,.12,.05,DARK,{n:12});
  const arc=[];for(let i=0;i<=22;i++){const a=PI/2+.41-.10+(PI+.20)*i/22;arc.push({p:[x+cos(a)*(R+.06),y+1.06+sin(a)*(R+.06),z],rx:.026,ry:.034})}W.tube(arc,g?GOLD:STEEL,{n:6,mt:'metal'});ship.put(W,{ow:1,om:.03});
  const ax=new T.Group(),bl=new T.Group();ax.position.set(x,y+1.06,z);ax.rotation.z=-.41;ax.add(bl);ship.g.add(ax);B.a(P3.ball(R,24,16),'#3f9fdc');for(const e of[-1,1])B.ball(0,e*(R+.01),0,.034,g?GOLD:STEEL,{mt:'metal',n:8,m:6});
  const dir=(la,lo)=>[cos(la)*sin(lo),sin(la),cos(la)*cos(lo)],land=(la,lo,a,c,sd)=>{const Q=K.rng(sd),m=22,h1=Q()*TAU,h2=Q()*TAU,h3=Q()*TAU,C=dir(la,lo),U=[cos(lo),0,-sin(lo)],N=[C[1]*U[2]-C[2]*U[1],C[2]*U[0]-C[0]*U[2],C[0]*U[1]-C[1]*U[0]],V=[],F=[],k1=Array.from({length:m},(_,k)=>{const t=k/m*TAU;return .86+.24*sin(2*t+h1)+.17*sin(3*t+h2)+.10*sin(5*t+h3)});for(let j=0;j<=4;j++)for(let k=0;k<m;k++){const t=k/m*TAU,w=a*k1[k]*j/4,s=sin(w);V.push({p:[0,1,2].map(d=>(C[d]*cos(w)+(U[d]*cos(t)+N[d]*sin(t))*s)*R*(j===4?1.006:1.016))})}for(let j=0;j<4;j++)for(let k=0;k<m;k++){const e=(k+1)%m;F.push([j*m+k,j*m+e,(j+1)*m+e,(j+1)*m+k])}B.a({V,F},c,null,{ow:0})};
  [[.45,.2,.50,'#74c46c'],[-.30,1.35,.42,'#ecc76a'],[.38,2.60,.52,'#74c46c'],[-.50,3.5,.40,'#8fd072'],[.12,4.45,.46,'#eba75c'],[-.62,5.6,.36,'#74c46c'],[1.42,4.0,.40,'#f4f8ff'],[-1.42,1.0,.40,'#f4f8ff']].forEach((q,i)=>land(...q,i+3));
  for(let i=0;i<min(n,60);i++){const la=Math.asin(cl(.62-((i*.618034)%1)*1.24,-1,1)),lo=.5+i*2.39996,p=dir(la,lo);B.ball(p[0]*R*1.035,p[1]*R*1.035,p[2]*R*1.035,.026,'#fff0a0',{mt:'glow',n:8,m:6,ow:.5})}
  bl.add(ship.put(B,{to:bl,ow:1,om:.03}));step.push(dt=>{if(!red)bl.rotation.y+=dt*.22})}
 // a long streamer at the top of the fore mast; a ship with one mast carries it at the end of the yard
 if(on('row')){const lv=tier(r.row),L=[0,2.7,3.5,4.4,5.0,5.8][lv],hh=[0,.62,.68,.80,.86,.92][lv],trim=KIT.dim(ship.look.trim||'#7a4fe0',.16),body=lv>=3?GOLD:trim,edge=lv>=3?'#ff8a2a':lv===2?GOLD:CREAM,n=22,m=6,V=[],F=[],gr=new T.Group(),yard=masts<2&&ship.sails[0].piv;
  if(yard){gr.position.set(5.45,-.12,0);yard.add(gr)}else{const P=KIT.Set(2),z=7.95;P.line([0,17.7,z],[0,19.05,z],.055,DARK);if(lv>=5){const s=[];for(let i=0;i<10;i++){const a=i/10*TAU+PI/2,k=i%2?.13:.31;s.push([cos(a)*k,sin(a)*k])}P.a(P3.slab(s,.07,{puff:2}),GOLD,K.chain(tr(0,19.30,z),K.ry(PI/2)),{mt:'metal'})}else P.ball(0,19.10,z,.10,GOLD,{mt:'metal'});ship.put(P,{ow:1,om:.05});gr.position.set(0,18.95,z);ship.g.add(gr)}
  for(let i=0;i<=n;i++)for(let k=0;k<=m;k++)V.push({p:[i,k,0],c:i<2||k===0||k===m?edge:lv>=3&&k===m/2?trim:body});for(let i=0;i<n;i++)for(let k=0;k<m;k++){const a=i*(m+1)+k;F.push([a,a+m+1,a+m+2,a+1])}
  const C=KIT.Set(1);C.a({V,F},'#ffffff',null,{ow:0});const cloth=ship.put(C,{wind:0,hull:false,to:gr}),at=cloth.body.geometry.attributes,p=at.position.array,nr=at.normal.array,W=m+1;at.position.setUsage(T.DynamicDrawUsage);at.normal.setUsage(T.DynamicDrawUsage);let ry=0,go=0,frame=0;
  step.push((dt,t,st)=>{const want=st.wa-PI/2-(yard?yard.rotation.y:0);ry+=wrap(want-ry)*(go?1-Math.exp(-2*dt):1);go=1;gr.rotation.y=ry;if(low&&frame++%2)return;const wd=cl(st.wind,0,1.6),tt=red?0:t;
   for(let i=0;i<=n;i++)for(let k=0;k<=m;k++){const u=i/n,v=k/m,j=(i*W+k)*3,mid=1-abs(v*2-1),cut=lv>=4?mid*u**9*.20:0,h=hh*(1-.72*u);p[j]=L*(u-cut)*(.97-.03*sin(tt*3+u*4));p[j+1]=-hh/2+(.5-v)*h-u*u*.55*(1.35-wd*.7)+sin(tt*4.2-u*7)*.07*u;p[j+2]=sin(tt*7.2-u*9+v*.5)*.24*u*(.45+wd*.6)}
   for(let i=0;i<=n;i++)for(let k=0;k<=m;k++){const a=(max(0,i-1)*W+k)*3,b=(min(n,i+1)*W+k)*3,c=(i*W+max(0,k-1))*3,d=(i*W+min(m,k+1))*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[d]-p[c],vy=p[d+1]-p[c+1],vz=p[d+2]-p[c+2],nx=vy*uz-vz*uy,ny=vz*ux-vx*uz,nz=vx*uy-vy*ux,l=hypot(nx,ny,nz)||1,j=(i*W+k)*3;nr[j]=nx/l;nr[j+1]=ny/l;nr[j+2]=nz/l}at.position.needsUpdate=at.normal.needsUpdate=true})}
 for(const t of here(r))stops[t.k]=t.k==='row'&&masts<2?{p:[13.4,12.4,3.4],l:[5.7,13.5,.6],f:46}:STOP[t.k];
 return{stops,use:{bar:on('bar')?1:0,shelf:!on('shelf')?0:r.book?1.05:r.read?.64:.25},lights:(S.lights||[]).map(l=>({x:l[0],y:l[1],z:l[2],s:l[3]*.62})),update(dt,t,st){for(const f of step)f(dt,t,st)},dispose(){kill.forEach(f=>f())}}}
return{read,longest,one,THINGS,by,here,away,grew,off,Rig,STOP,TIER}})();
