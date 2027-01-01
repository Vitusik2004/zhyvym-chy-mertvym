/* The circle of elements, what is seen of it. The rules are ELM in fruits.js, here are the pictures:
   the wheel in its window, the ring of an element around the foe and how one element overcomes another.
   Loaded only when a fight begins or somebody opens the circle */
const ELMV=(()=>{'use strict';
let H=null;const init=h=>{H=h},NS='http://www.w3.org/2000/svg';
const E=()=>ELM.E,O=ELM.O;
/* ---------- the wheel ---------- */
const sv=(t,a,...k)=>{const e=document.createElementNS(NS,t);for(const q in a)e.setAttribute(q,a[q]);e.append(...k);return e};
const CX=185,CY=172,R=112,ang=i=>(i*360/7-90)*Math.PI/180,at=(a,r)=>[CX+Math.cos(a)*r,CY+Math.sin(a)*r].map(v=>+v.toFixed(1));
const arc=(a,b,r)=>{const p=at(a,r),q=at(b,r);return'M'+p+'A'+r+' '+r+' 0 0 1 '+q};
// where the names stand: outside the ring, each on its own side
const LB=[[0,-37],[30,-33],[30,42],[17,41],[-17,41],[-30,42],[-30,-33]];
function wheel(box,U,en){const foe=(U||[]).filter(e=>E()[e]),me=H.mine(),M=H.mates(),has=e=>e===me||M.some(m=>m.e===e);let sel=foe[0]||me||O[0];
  const svg=sv('svg',{class:'wh',viewBox:'0 0 370 346',role:'group','aria-label':'Сім стихій: кожна сильніша за наступну за годинниковою стрілкою'}),hi=sv('g',{}),K='#1a1028',W='#b9793f',D='#8a5226';
  // the ring, its handles and spokes
  for(let i=0;i<7;i++){const a=ang(i+.5),p=at(a,20),q=at(a,R),h0=at(a,R+8),h1=at(a,R+31);svg.append(sv('path',{d:'M'+p+'L'+q,stroke:K,'stroke-width':12,fill:'none'}),sv('path',{d:'M'+p+'L'+q,stroke:D,'stroke-width':6,fill:'none'}),sv('path',{d:'M'+h0+'L'+h1,stroke:K,'stroke-width':15,'stroke-linecap':'round',fill:'none'}),sv('path',{d:'M'+h0+'L'+h1,stroke:W,'stroke-width':8.5,'stroke-linecap':'round',fill:'none'}))}
  svg.append(sv('circle',{cx:CX,cy:CY,r:R,fill:'none',stroke:K,'stroke-width':25}),sv('circle',{cx:CX,cy:CY,r:R,fill:'none',stroke:W,'stroke-width':18}),sv('circle',{cx:CX,cy:CY,r:R+5,fill:'none',stroke:'#dba469','stroke-width':3,opacity:.8}),hi);
  // which way the strength goes
  for(let i=0;i<7;i++){const a=ang(i+.5),c=at(a,R),d=a*180/Math.PI+90;svg.append(sv('path',{class:'ch','data-i':i,d:'M-10-6l7 6-7 6M1-6l7 6-7 6',transform:'translate('+c+') rotate('+d.toFixed(1)+')',stroke:K,'stroke-width':3.4,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'}))}
  const hub=sv('g',{});svg.append(hub);
  const nodes=O.map((e,i)=>{const[x,y]=at(ang(i),R),q=E()[e],g=sv('g',{class:'nd',tabindex:0,role:'button','aria-label':q.n,transform:'translate('+x+' '+y+')'}),n=foe.includes(e),l=LB[i];
    g.append(sv('circle',{class:'rg',r:29,fill:n?'#e5352b':has(e)?'#ffd23f':'#cbb9a2',stroke:K,'stroke-width':2.5}),sv('circle',{r:23,fill:q.c,stroke:K,'stroke-width':2.5}));const ic=document.createElement('template');ic.innerHTML='<svg viewBox="0 0 32 32">'+H.ico('e_'+e).replace(/^<svg[^>]*>|<\/svg>$/g,'')+'</svg>';
    const s=sv('g',{transform:'translate(-15.500 -15.500) scale(.97)',class:'ico',fill:'none',stroke:K,'stroke-width':2.7,'stroke-linecap':'round','stroke-linejoin':'round'});for(const k of[...ic.content.firstElementChild.childNodes]){const c=sv(k.nodeName,{});for(const t of k.attributes||[])c.setAttribute(t.name,t.value);if(c.getAttribute('class')==='f'){c.setAttribute('fill','#fff')}s.append(c)}
    g.append(s);const t=sv('text',{x:l[0],y:l[1]+(l[1]<0?0:5)});t.textContent=q.n;g.append(t);const go=()=>{sel=e;draw()};g.addEventListener('click',go);g.addEventListener('keydown',k=>{if(k.key==='Enter'||k.key===' '){k.preventDefault();go()}});svg.append(g);return g});
  const det=H.el('div','eld'),rule=H.el('p','elh','Сильніша стихія б\'є дужче й гасить ворожу на 2 ходи: ворог забуває свої сили, а всі твої удари сильніші. Слабша б\'є слабше. Зброя й Воля стихії не мають.');
  const md=e=>{const s=H.el('span','elm m');s.style.setProperty('--e',E()[e].c);s.innerHTML=H.ico('e_'+e);return s},row=(e,t,c)=>{const p=H.el('p',c||'');p.append(md(e),H.el('span',null,t));return p};
  function draw(){const i=O.indexOf(sel),f=ELM.fears(sel),b=ELM.beats(sel),n=foe.includes(sel);hi.textContent='';
    // gold: who overcomes the chosen one
    const a0=ang(i-1)+.27,a1=ang(i)-.27;hi.append(sv('path',{d:arc(a0,a1,R),stroke:'#ffd23f','stroke-width':18,fill:'none'}));
    nodes.forEach((g,k)=>{g.classList.toggle('on',k===i);g.setAttribute('aria-pressed',String(k===i));g.setAttribute('transform',g.getAttribute('transform').replace(/ scale.*$/,'')+(k===i?' scale(1.13)':''))});
    hub.textContent='';const face=n&&en?H.face(en):null,u=face?H.faceSrc(face):'';hub.append(sv('circle',{cx:CX,cy:CY,r:45,fill:E()[sel].c,stroke:K,'stroke-width':4}));
    if(u){const id='elc';hub.append(sv('clipPath',{id},sv('circle',{cx:CX,cy:CY,r:42})),sv('image',{href:u,x:CX-50,y:CY-45,width:100,height:110,'clip-path':'url(#'+id+')',preserveAspectRatio:'xMidYMin slice'}))}else{const s=sv('g',{transform:'translate('+(CX-29)+' '+(CY-29)+') scale(1.82)',fill:'none',stroke:K,'stroke-width':2.3,'stroke-linecap':'round','stroke-linejoin':'round'});for(const k of nodes[i].querySelector('.ico').childNodes)s.append(k.cloneNode(true));hub.append(s)}
    det.textContent='';const w=H.help(H.who(f)),up=row(f,ELM.word(f)+(n?(w?'. Тут '+w:'. У тебе такої стихії ще немає'):'')+'.',n?'hl':''),dn=row(sel,ELM.word(sel)+'.'),own=H.who(sel);
    det.append(up,dn);if(!n)det.append(H.el('p','mu',own.length?E()[sel].n+' на твоєму боці: '+own.join(', ')+'.':'На твоєму боці цієї стихії ще ніхто не має.'));}
  const lg=H.el('p','elk');lg.append(H.el('span',null,'є в тебе'));if(foe.length)lg.append(H.el('span',null,'у ворога'));box.textContent='';box.append(svg,lg,det,rule);draw();box.parentElement.scrollTop=0}
/* ---------- the ring: a few things of the foe's element around his feet, for as long as it is lit ---------- */
const {PI,sin,cos,min,max,abs}=Math,TAU=PI*2;
// p thing, s size, y how high its middle hangs (none: it stands on the ground), v how fast the ring goes round, b how much it bobs, r how fast each one turns
const RG={water:{p:'dropw',s:.22,y:.34,v:.8,b:.07},fire:{p:'flame',s:.42,v:.14},wood:{p:'root',s:.40},stone:{p:'stone',s:.30,y:.30,v:.28,b:.05,r:.5},storm:{p:'cloudb',s:.30,y:.46,v:.42,b:.05},light:{p:'spark',s:.30,y:.40,v:.6,b:.07,r:2.4},mist:{}};
// how wide somebody stands, and where the middle of him is: the serpent leans forward
const radOf=B=>!B.beast?.70:B.rad>.6?1.78:B.rad>.4?1.30:1.0,midOf=B=>B.x-(B.beast&&B.rad>.4&&B.rad<.6?B.dir*1.45:0),sizOf=B=>B.beast?max(1,B.h/2.05):1,sndOf={water:'splash',fire:'burn',wood:'chop',stone:'crack',storm:'thunder',light:'perfect',mist:'mist'},MST=['#f4edff','#d9c8fa','#c3aef0'];
const ring=S=>S.elR||(S.elR=(()=>{const R={e:null,on:0,k:0,t:0,c:{},L:[],set(e,on){if(e!==R.e){R.drop();R.e=e;R.k=0}R.on=on?1:0},drop(){for(const g of R.L){g.stay=0;if(S.things)S.things.drop(g)}R.L=[]},
  // a scene takes the things and does with them what it likes
  take(){const L=R.L.filter(g=>S.things&&S.things.live.has(g));for(const g of L){g.stay=0;g.step=null;g.visible=true}R.L=[];R.on=0;R.k=0;return L}};S.ticks.push(dt=>ringStep(S,R,dt));return R})());
function put(S,R,g,B,q,r,e){const a=g.i/g.n0*TAU+(S.reduce?0:R.t*(q.v||0))+.35,s=q.s*e*sizOf(B),w=R.t+g.i*1.7;if(R.e==='fire')g.scale.set(s,s*(1+.15*sin(w*9)),s);else g.scale.setScalar(max(.001,s));
  g.position.set(midOf(B)+cos(a)*r,q.y?q.y+(S.reduce?0:(q.b||0)*sin(w*2.1)):-g.lo*g.scale.y-.01,B.z+sin(a)*r*.74);g.rotation.y=R.e==='storm'?(S.yaw0||15)*PI/180:(q.r?w*q.r:g.i*1.3);g.rotation.z=R.e==='fire'?.07*sin(w*7):R.e==='wood'&&!S.reduce?.05*sin(w*1.7):0}
function ringStep(S,R,dt){const B=S.foe,q=RG[R.e];if(!q||!B)return;R.t+=dt;R.k=max(0,min(1,R.k+(R.on?1:-1.6)*dt*2.4));if(!R.on&&R.k<=0){if(R.L.length)R.drop();return}
  const{rnd,pick}=FIGHT.X,see=B.g.visible&&!B.dead&&!B.gone&&B.per.U.uAlpha.value>.12,r=radOf(B),e=1-Math.pow(1-R.k,3);
  if(q.p&&R.on&&!(R.L.length&&S.things.live.has(R.L[0]))){const T=POWV.things(S),n=S.low?4:6;R.L=Array.from({length:n},(_,i)=>{const g=T.mk(q.p,q.s,{raw:1,s0:.001});g.stay=1;g.i=i;g.n0=n;return g})}
  for(const g of R.L){g.visible=see;put(S,R,g,B,q,r,e)}
  if(!see||S.reduce||R.k<.6)return;const ev=(k,s)=>{if((R.c[k]??0)<=R.t){R.c[k]=R.t+s*rnd(.75,1.25)*(S.low?1.8:1);return 1}},a=rnd(TAU),X0=midOf(B),x=X0+cos(a)*r,z=B.z+sin(a)*r*.74;
  switch(R.e){
   case'water':if(ev('o',1.5))S.shock([X0,0,B.z],'#8ad4ff',r*1.25,1.2,{a:.55});if(ev('d',.3))S.sprite(0,{x,y:.5,z,vy:.9,g:4,s0:.09,s1:.05,i:12,c:'#bfe8ff',a:1,life:.6});break;
   case'fire':if(ev('e',.09))S.sprite(1,{x,y:.25,z,vx:rnd(-.25,.25),vy:rnd(.8,1.7),s0:.08,s1:.02,i:5,c:pick(['#ff9a3a','#ffd23f','#ff6a2e']),a:1,life:rnd(.5,.9)});break;
   case'wood':if(ev('l',.4))S.sprite(0,{x,y:rnd(.2,.5),z,vx:-sin(a)*1.1,vz:cos(a)*.9,vy:rnd(.2,.6),vr:rnd(-4,4),r:rnd(6),s0:.12,s1:.10,i:9,c:pick(['#6fd86a','#b8f08a','#4fae3e']),a:1,life:rnd(.8,1.3)});break;
   case'stone':if(ev('d',.55))S.puff([x,.08,z],'#d8cbb8',1,{s:.3,up:.3,w:.05,life:.6,sp:.4,a:.7});break;
   case'storm':if(ev('b',.4)&&R.L.length){const p=pick(R.L).position,o=S.snd;S.snd=null;S.bolt(p.clone(),FIGHT.X.V3(p.x+rnd(-.16,.16),.02,p.z+.12),'#9aa8ff',{w:.05,life:.14,j:.2});S.snd=o}break;
   case'light':if(ev('s',.15))S.sprite(1,{x,y:rnd(.15,.7),z,vy:rnd(.2,.7),s0:.05,s1:rnd(.12,.22),i:6,r:rnd(6),c:pick(['#ffe27a','#ffffff']),a:1,life:.55});if(ev('g',.9))S.mark('glow',[X0,0,B.z],{c:'#ffe27a',s0:r*2,s1:r*2.5,life:1.3,a:.35});break;
   case'mist':if(ev('m',.10))S.sprite(0,{x,y:rnd(.24,.34),z,vx:-sin(a)*.55,vz:cos(a)*.4,vy:.10,dr:.3,s0:.30,s1:.66,r:rnd(6),vr:rnd(-.5,.5),i:rnd(4)|0,c:pick(MST),a:.72,life:rnd(1.1,1.6),fi:.25,fo:.45})}}
/* ---------- one element overcomes the next one in the circle ----------
   D: the director of powers.js. q: L the things of the ring, r its radius, s how big the foe is (1: a man), n(k) fewer things on a weak phone, W how the word is written, full: the first time in this fight */
const WORD={water:'ПШ-Ш-Ш!',fire:'ЗГОРІЛО!',wood:'ХРУСЬ!',stone:'ЗАЗЕМЛЕНО!',storm:'СТЕМНІЛО!',light:'УСЕ ВИДНО!',mist:'НЕМА!'};
const stand=(g,s)=>{g.position.y=-g.lo*s-.01;return g};
const grow=(D,p,x,z,s,ms=170,q={})=>{const g=D.mk(s,{p,raw:1,s0:.001,...q});g.position.set(x,0,z);g.s=s;D.S.tw(ms*D.tk,k=>{const v=max(.001,s*k);g.scale.setScalar(v);g.position.y=-g.lo*v-.01},'b');return g};
const fire=(D,x,z,s,ms)=>{const g=grow(D,'flame',x,z,s,ms);let t=x*7;g.step=dt=>{t+=dt;g.rotation.z=.09*sin(t*9);g.rotation.y=.4*sin(t*5)};return g};
const steam=(S,x,y,z,n=3,k=1)=>S.puff([x,y,z],'#ffffff',n,{s:.60*k,up:1.5,vy:1.6,sp:.6,w:.14*k,life:.95,a:.94});
// the word of the scene: the line above gives way to it
const big=(D,q,a)=>{D.S.L.fade(.2);D.word(()=>D.B.top(.34),WORD[a],q.W)};
const SCN={
// a wave rolls over the fire, and steam goes up
async water(D,q){const{S,B,d,V3,mix,rnd}=D,X=FIGHT.X,w=POWV.sea(S),g=w.g,s=max(.92,q.s*.96),x0=q.x-d*(2.7+q.r),x1=q.x+d*(1.3+q.r),wet=new Set();
 S.sd('burn');for(const e of q.L)D.pop(e,190,e.scale.x*1.7).then(()=>stand(e,e.scale.x));await D.wait(q.full?190:80);
 S.sd('splash');g.rotation.y=d>0?PI:0;let hit=0;
 await D.tw(700,k=>{const x=mix(x0,x1,k),u=min(1,min(k*6,(1-k)*5));w.see(u);g.scale.set(s,s*(.70+.30*sin(min(1,k*1.35)*PI/2))*(.55+.45*u),s);g.position.set(x,-.3*(1-u),.02);if(rnd()<.8)X.drops(S,V3(x+d*.9,rnd(.7,1.5)*s,.35),1,'#3aa6f0',{w:.35});
  for(const e of q.L)if(!wet.has(e)&&d*(x+d*.75-e.position.x)>0){wet.add(e);steam(S,e.position.x,.3,e.position.z,S.low?1:3);S.sd('hiss');D.out(e,140)}
  if(!hit&&d*(x+d*.7-q.x)>0){hit=1;S.quake(.5);B.flash('#bfe6ff',.8);B.play('hit',{sp:1.1});X.drops(S,B.at('chest'),q.n(14),'#3aa6f0',{w:.5,vx:d*1.6});for(let i=0;i<q.n(10);i++)S.wait(i*34).then(()=>steam(S,q.x+(i%2?1:-1)*rnd(.25,1)*q.r,rnd(.45,1.0)*q.s,i%3?-.25:.3,1,1.15));big(D,q,'water')}},'l');
 // he is wet through, the last smoke goes up
 for(let i=0;i<8;i++)S.wait(i*60).then(()=>{if(B.gone)return;const h=B.at('head');S.sprite(0,{x:h.x+rnd(-.3,.3)*q.s,y:h.y-rnd(.1,.8)*q.s,z:h.z+.2,vy:-1.6,g:5,s0:.12,s1:.07,i:12,c:'#8ad4ff',a:1,life:.5});if(i%2)S.puff(h,'#8d8d9c',1,{s:.36,up:1.1,life:.8,w:.08,a:.75})});
 await D.wait(q.full?430:260)},
// fire runs along the ground, and the forest goes up like a torch
async fire(D,q){const{S,B,d,V3,mix,rnd,any}=D,n=q.n(7),xa=q.x-d*(q.r+1.9),xb=q.x-d*(q.r+.15),F=[];S.sd('burn');
 for(let i=0;i<n;i++){const k=i/(n-1),z=.18*sin(i*2.1);F.push(fire(D,mix(xa,xb,k),z,.42+.06*i,150));D.spray('fire',V3(mix(xa,xb,k),.3,z),3,.16);await D.wait(q.full?46:28)}
 await Promise.all(q.L.map((g,i)=>D.wait(i*48).then(async()=>{const p=g.position;F.push(fire(D,p.x,p.z+.07,.74*q.s,150));D.spray('fire',p,q.n(5),.2,{k:1.4});await D.wait(240);S.puff(p,'#3a3038',S.low?1:3,{s:.5,up:1.8,life:.95,w:.14,a:.88});S.chips(p,'#2a2026',5);D.out(g,170)})));
 S.sd('boom');S.quake(.45);S.white(.2,'#ffd9a0');S.shock([q.x,0,B.z],'#ff8a2e',q.r*3.4,.5);B.flash('#ffb46a',.85);B.play('hit',{sp:1.1});
 for(let i=0,m=q.n(18);i<m;i++){const a=i/m*TAU;S.sprite(1,{x:q.x+cos(a)*q.r,y:.25,z:B.z+sin(a)*q.r*.74,vx:-cos(a)*.8,vy:rnd(2.2,3.8),s0:.62*q.s,s1:.14,i:26,c:any(['#ff8a2e','#ffd23f','#ff5a1e']),a:1,life:rnd(.4,.75)})}
 big(D,q,'fire');
 // ash and burnt leaves come down
 for(let i=0;i<q.n(14);i++)S.sprite(0,{x:q.x+rnd(-1.1,1.1)*q.r,y:rnd(1.1,2.2)*q.s,z:B.z+rnd(-.4,.6),vx:rnd(-.5,.5),vy:rnd(-.7,-.1),g:.5,s0:.15,s1:.11,vr:rnd(-4,4),r:rnd(6),i:9,c:any(['#3a2c28','#5a3a2a','#ff8a3a']),a:1,life:rnd(.8,1.4)});
 await D.wait(q.full?330:200);for(const f of F)D.out(f,280);await D.wait(q.full?300:150)},
// roots come up from under the ground and break the stones
async wood(D,q){const{S,B,d,V3,mix,rnd}=D,T=[],y0=q.L.map(g=>g.position.y),s0=q.L.map(g=>g.scale.x);
 // the stones rise to guard him
 S.sd('shield');D.tw(260,k=>q.L.forEach((g,i)=>{g.position.y=mix(y0[i],(.72+.40*(i%2))*q.s,k);g.scale.setScalar(s0[i]*(1+.45*k))}),'o');await D.wait(q.full?170:70);
 const up=(x,z,s)=>{S.dust({x,z},S.low?2:4,1);S.mark('crack',[x,0,z],{c:'#241014',s0:.3,s1:1.1*s,life:1.5,a:.7});T.push(grow(D,'root',x,z,s,210));S.sd('chop')},n=q.n(4);
 for(let i=0;i<n;i++){const k=i/(n-1||1);up(mix(q.x-d*(q.r+1.7),q.x-d*(q.r+.35),k),.28*sin(i*2.3+1),.50+.20*i);await D.wait(q.full?74:44)}
 const m=q.n(5);S.quake(.5);for(let i=0;i<m;i++){const a=i/m*TAU+.5;up(q.x+cos(a)*(q.r+.12),B.z+sin(a)*q.r*.80,(.95+.25*(i%2))*q.s)}await D.wait(150);
 // a vine takes hold of every stone, and it cracks
 let f=0;await Promise.all(q.L.map((g,i)=>D.wait(i*54).then(async()=>{const p=g.position.clone(),v=D.flow(9,{c:'#5a9a3a',r:.055}),x=p.x+(p.x-q.x)*.3;await D.tw(130,k=>v.set(t=>V3(mix(x,p.x,t)+.16*sin(t*PI),p.y*t,p.z+.10*(1-t)),k),'o');S.sd('crack');S.chips(p,'#b3a898',q.n(11));S.puff(p,'#d8cbb8',2,{s:.42,life:.6});for(let j=0;j<3;j++)S.sprite(0,{x:p.x,y:p.y,z:p.z+.1,vx:rnd(-1,1),vy:rnd(.6,1.6),vr:rnd(-4,4),r:rnd(6),s0:.17,s1:.12,i:9,c:['#6fd86a','#b8f08a','#3fa24a'][j],a:1,life:.9});D.drop(g);if(!f&&i>=q.L.length/2-1){f=1;S.quake(.45);B.flash('#d8ffb0',.8);B.play('hit',{sp:1.1});big(D,q,'wood')}await D.tw(200,k=>v.a(1-k));v.drop()})));
 S.leaves({x:q.x,z:B.z},q.n(12),q.r+.1);await D.wait(q.full?420:240);for(const g of T)S.tw(260,k=>{const v=max(.001,g.s*(1-k));g.scale.setScalar(v);g.position.y=-g.lo*v-.01},'i');await D.wait(150)},
// columns of stone rise round him and take the lightning into the ground
async stone(D,q){const{S,B,d,V3,mix,rnd}=D,P=[[-1.0,-.70,1.02],[-.25,-1.15,1.20],[.60,-1.0,1.10],[1.25,-.35,.86],[.95,.85,.34],[-1.05,.80,.30]],G=[],at=()=>{const a=rnd(TAU);return V3(q.x+cos(a)*q.r,rnd(.2,1.7)*q.s,B.z+sin(a)*q.r*.7)};
 for(const e of q.L)D.pop(e,170,e.scale.x*1.45);for(let i=0;i<(q.full?5:3);i++){S.bolt(at(),at(),'#8a9aff',{w:.07,life:.16,j:.25});await D.wait(50)}
 S.sd('boom');S.quake(.75);
 await Promise.all(P.map(([x,z,h],i)=>D.wait(i*44).then(()=>{const s=h*q.s,g=D.mk(s,{p:'basalt',raw:1}),px=q.x+x*q.r*1.30,pz=B.z+z*q.r*1.05;g.rotation.y=i*1.7;g.position.set(px,-1.1*s,pz);G.push(g);S.dust({x:px,z:pz+.2},S.low?2:5,1.2);S.mark('crack',[px,0,pz],{c:'#241014',s0:.5,s1:1.9*s,life:1.6,a:.7});return D.tw(200,k=>g.position.y=mix(-1.1*s,.95*s,k),'b')})));
 // every bolt goes into the stone
 for(let i=0,m=q.full?4:3;i<m;i++){const g=G[i%4],s=g.scale.x,t=V3(g.position.x,g.position.y+.95*s,g.position.z+.1),e=q.L[i];S.bolt(e?e.position.clone():B.at('chest'),t,'#aab6ff',{w:.12,life:.2,j:.2});S.bolt(t,V3(t.x+rnd(-.12,.12),0,t.z+.42*s),'#ffffff',{w:.08,life:.2,j:.12});S.spark(t,'#cfd8ff',q.n(9));S.sprite(1,{x:t.x,y:t.y,z:t.z,s0:.9*s,s1:.3,i:5,c:'#c6d0ff',a:1,life:.24});S.mark('glow',[t.x,0,t.z],{c:'#8a9aff',s0:.5,s1:1.8,life:.5,a:.7});S.white(.14,'#cfd8ff');if(e)D.out(e,140);await D.wait(105)}
 for(const e of q.L){S.puff(e.position,'#8d8d9c',1,{s:.35,up:.9,life:.7});D.out(e,160)}B.flash('#d8c8b0',.8);B.play('shrug',{sp:1.5});big(D,q,'stone');
 await D.wait(q.full?520:320);await D.tw(230,k=>G.forEach(g=>{g.position.y=mix(.95,-1.1,k)*g.scale.x}),'i')},
// black clouds close over the light
async storm(D,q){const{S,B,d,V3,mix,rnd}=D,y=B.h+.52,c=B.at('chest');q.cam(1.22,.30);
 S.sd('perfect');S.sprite(1,{x:c.x,y:c.y,z:c.z-.4,s0:1.5*q.s,s1:2.9*q.s,i:5,c:'#ffe27a',a:.9,life:.7});S.sprite(1,{x:c.x,y:c.y,z:c.z-.3,s0:.6*q.s,s1:2.6*q.s,i:8,c:'#fff2b0',a:.9,life:.5});for(const e of q.L)D.pop(e,170,e.scale.x*1.6);await D.wait(q.full?230:110);
 D.sky({uTop:'#14122e',uMid:'#2e2e58',uBot:'#6a6c94'});S.dimTo(.48,420,'#0e0c26');S.sd('thunder');
 const C=[[-1,-.58,0,1.16,-.05],[1,.62,.05,1.22,-.12],[-1,.03,.30,1.05,-.35]].map(([a,x,h,s,z])=>{const g=D.mk(s*q.s,{p:'cloudb',raw:1});g.a=a;g.rotation.y=.25;S.tw(430*D.tk,k=>g.position.set(mix(q.x+a*3.9,q.x+x*q.s,k),y+h*q.s+.06*sin(k*9),z),'o');return g});await D.wait(360);
 for(let i=0;i<q.n(30);i++)S.wait(i*20).then(()=>S.sprite(0,{x:q.x+rnd(-1.1,1.1)*q.s,y:y-.25,z:rnd(-.3,.7),vx:-.5*d,vy:-7.5,s0:.11,s1:.09,i:12,c:'#9ac0ff',a:.95,life:min(.5,y/8)}));
 for(const[j,e]of q.L.entries())D.wait(70+j*55).then(()=>D.fly(e,e.position,V3(e.position.x+rnd(-.15,.15),.06,e.position.z+.05),190,{ez:'i',tr:0,sp:[0,0,1]})).then(()=>{S.puff(e.position,'#8d8d9c',1,{s:.3,up:.7,life:.6});D.out(e,110)});
 for(let i=0;i<2;i++){const x=q.x+(i?1:-1)*(q.r+.25),t=V3(x+rnd(-.1,.1),0,.35);S.sd('boom');S.white(.5,'#dfe4ff');S.quake(.55);S.bolt(V3(x*.6+q.x*.4,y-.25,.1),t,'#c6d0ff',{w:.17,life:.24,j:.22});S.spark(t,'#dfe6ff',q.n(12));S.mark('crack',t,{c:'#1a1430',s0:.4,s1:1.5,life:1.4,a:.8});if(!i){B.flash('#3a3a7a',.9);B.play('hit',{sp:1.1})}await D.wait(150)}
 big(D,q,'storm');await D.wait(q.full?560:340);for(const g of C){const x=g.position.x;S.tw(300,k=>g.position.x=x+g.a*1.6*k,'i');D.out(g,300)}await D.wait(140)},
// a beam finds him in the mist, and the mist runs away
async light(D,q){const{S,B,d,V3,mix,rnd,any}=D,a0=B.alpha,fog=(n,r)=>{for(let i=0;i<n;i++){const a=rnd(TAU),u=rnd(.15,1);S.sprite(0,{x:q.x+cos(a)*r*u,y:rnd(.42,1.6)*q.s,z:B.z+sin(a)*r*.6*u+.3,vx:rnd(-.3,.3),vy:.12,dr:.5,s0:.5*q.s,s1:.95*q.s,r:rnd(TAU),vr:rnd(-.6,.6),i:rnd(4)|0,c:any(MST),a:.92,life:rnd(.8,1.15),fi:.2,fo:.45})}};
 try{S.sd('mist');fog(q.n(24),q.r+.35);S.fade(B,.22,220);await D.wait(q.full?330:190);S.dimTo(.30,200,'#1c1440');
 const r=D.ray().col('#ffd24a','#fff6c8'),p=V3(q.x-d*2.9*q.s,2.1+1.5*q.s,-1.5);S.sd('power');let f=0;
 await D.tw(640,k=>{const x=mix(q.x-d*(q.r+1.1),q.x+d*.10,k),t=V3(x+(x-p.x)*.16,mix(.1,.55,k)*q.s-.2,-.72*q.s);r.set(p,t,.05,.74*q.s).a(min(1,k*6)*.9);S.mark('glow',[x,0,.05],{c:'#ffe9a0',s0:1.2*q.s,s1:1.5*q.s,life:.12,a:.35});if(rnd()<.85){const n=S.low?1:2;for(let i=0;i<n;i++)S.sprite(0,{x:x+d*rnd(.1,.7),y:rnd(.15,1.6)*q.s,z:rnd(-.3,.6),vx:d*rnd(2.4,4.6),vy:rnd(-.2,.9),dr:1.1,s0:.55,s1:.18,r:rnd(6),i:rnd(4)|0,c:any(MST),a:.9,life:.5});D.spray('star',V3(x,rnd(.3,1.5)*q.s,.3),1,.3)}
  if(!f&&k>.62){f=1;S.fade(B,1,150);B.flash('#fff3c0',1);B.play('hit',{sp:1});S.sd('perfect');S.white(.35,'#fff3c8');const c=B.at('chest');S.sprite(1,{x:c.x,y:c.y,z:c.z-.3,s0:.8*q.s,s1:3.1*q.s,i:7,r:.3,c:'#fff0b0',a:.85,life:.42});S.shock([q.x,0,B.z],'#ffe27a',q.r*3.6,.6);big(D,q,'light')}},'io');
 for(let i=0;i<q.n(12);i++)S.wait(i*34).then(()=>S.sparkle(V3(q.x+rnd(-.7,.7)*q.r,rnd(.3,1.7)*q.s,.2),any(['#ffe27a','#ffffff']),1,.1));
 await D.wait(q.full?360:200);await D.tw(220,k=>r.a(.9*(1-k)))}finally{if(!B.gone&&!B.dead)S.show(B,a0)}},
// the mist takes the water drop by drop
async mist(D,q){const{S,B,d,V3,mix,rnd,any}=D,f=D.flow(24,{c:'#3aa6f0',r:.09}),r=q.r+.10,T=q.full?1250:900,A0=q.L.map(g=>Math.atan2((g.position.z-B.z)/.74,g.position.x-q.x)),s0=q.L.map(g=>g.scale.x),gone=new Set();S.sd('splash');
 // it comes from the side of the captain, low and thick
 S.wait(120).then(()=>S.sd('mist'));for(let i=0,n=q.n(44);i<n;i++)D.wait(90+i*17).then(()=>S.sprite(0,{x:q.x-d*rnd(1.5,2.5)*q.s,y:rnd(.46,1.5)*q.s,z:rnd(-.35,.8),vx:d*rnd(1.9,3.4)*q.s,vy:rnd(-.05,.2),dr:1.15,s0:.5*q.s,s1:1.1*q.s,r:rnd(6),vr:rnd(-.7,.7),i:rnd(4)|0,c:any(MST),a:.95,life:rnd(.85,1.25),fi:.18,fo:.45}));
 // his water runs round him in a ring, and the drops with it
 await S.tw(T*D.tk,k=>{const w=d*k*8,e=min(1,k/.16),u=k<.5?1:max(0,1-(k-.5)/.36);f.r=max(.012,.09*u)*q.s;f.a(u);f.set(t=>{const a=w+t*TAU*.88;return V3(q.x+cos(a)*r,(.95+.16*sin(a*2))*q.s,B.z+sin(a)*r*.7)},e);
  q.L.forEach((g,i)=>{if(gone.has(g))return;const a=A0[i]+w*.8;g.position.set(q.x+cos(a)*(r+.06),mix(.34,(.45+.28*(i%3))*q.s+.1,min(1,k*3)),B.z+sin(a)*r*.74);g.scale.setScalar(s0[i]*(1+.5*min(1,k*4)));
   if(k>.40+i*.075){gone.add(g);const p=g.position;D.out(g,150);S.puff(p,MST[1],2,{s:.5,up:.5,life:.7,w:.06});S.num(V3(p.x,p.y+.16,p.z),'?',{s:S.w<560?24:34,life:.8,vy:-22,c:'#ffffff',c2:'#bfe6ff',o:'#1c1840',r:rnd(-.3,.3)})}})},'l');
 f.drop();B.flash('#d9c8fa',.7);B.play('shrug',{sp:1.1});big(D,q,'mist');await D.wait(q.full?620:380)}
};
async function quench(S,{a,b,quick}){const A=S.hero,B=S.foe;if(!A||!B||A.gone||B.gone||!SCN[a])return;const{K,rnd}=FIGHT.X,lit=K&&KIT.lit||(c=>c),c=E()[a].c,full=!S.elN&&!quick,R=ring(S);S.elN=(S.elN||0)+1;
 S.title(ELM.word(a)+'!',{x:.5,y:S.w<560?.16:.14,s:S.w<560?27:42,life:full?1.9:1.45,c:'#ffffff',c2:lit(c,.35),o:'#1a1028'});
 if(S.reduce){for(const g of R.take())S.things.drop(g);S.mark('seal',[midOf(B),0,B.z],{c:'#1a1028',s0:radOf(B)*2.9,s1:radOf(B)*3.1,life:1.2,a:.5});S.mark('seal',[midOf(B),0,B.z],{c,s0:radOf(B)*2.7,s1:radOf(B)*2.9,life:1.2,a:1});B.flash(c,.6);await S.wait(760);return}
 const D=POWV.dir(S,A,B,{c,n:0,hit:()=>null}),mob=S.w/S.h<.9,s=B.h/1.8,q={L:R.take(),r:radOf(B),x:midOf(B),s:max(.85,min(1.9,s)),full,n:k=>S.low?Math.ceil(k*.55):k,W:{s:S.w<560?36:56,life:1.15,vy:-14,c2:lit(c,.45)}};D.tk=full?1:.76;D.zk=1;
 // no ring of his on the stage: the things come now
 if(!q.L.length&&RG[b].p){const g0=RG[b];q.L=Array.from({length:q.n(6)},(_,i)=>{const t=i/6*TAU+.35,g=D.mk(g0.s,{p:g0.p,raw:1,s0:.001});g.position.set(q.x+cos(t)*q.r,g0.y||.2,B.z+sin(t)*q.r*.74);D.pop(g,160);return g});await D.wait(170)}
 q.cam=(z=1,dy=.16)=>S.to('el',{p:()=>FIGHT.X.V3((q.x+B.x)/2,B.g.position.y+B.h*.52,B.z),r:B.h*.56+(B.rad||0)*.5,yaw:mob?30:13,pit:mob?7:5,zoom:(mob?1.34:1.62)*z,dy:dy*q.s,k:4.4});B.goal=null;q.cam();
 try{await SCN[a](D,q);await D.end()}finally{D.clean()}}
// it is lit again
async function flare(S,{e}){const B=S.foe;if(!B||B.gone||B.dead||!E()[e])return;const c=E()[e].c,lit=KIT.lit,r=radOf(B),x=midOf(B),{rnd}=FIGHT.X;ring(S).set(e,1);S.say(B,E()[e].n+' повертається',{c2:lit(c,.5),life:1.5});if(S.reduce){await S.wait(460);return}
 S.sd(sndOf[e]);B.aura(c,1.1,150);S.shock([x,0,B.z],c,r*3.2,.55);S.shock([x,0,B.z],'#ffffff',r*2.2,.4);
 for(let i=0,n=S.low?8:16;i<n;i++){const a=i/n*TAU;S.sprite(e==='mist'||e==='wood'||e==='stone'||e==='water'?0:1,{x:x+cos(a)*r,y:.15,z:B.z+sin(a)*r*.74,vx:-cos(a)*.5,vy:rnd(1.8,3.2),g:e==='stone'||e==='water'?6:0,dr:.8,s0:{fire:.5,mist:.5,storm:.34}[e]||.17,s1:e==='mist'?.9:.08,r:rnd(6)*(e!=='fire'),vr:e==='fire'?0:rnd(-4,4),i:{water:12,fire:26,wood:9,stone:11,storm:30,light:6,mist:i%4}[e],c:e==='mist'?MST[i%3]:i%3?lit(c,.25):'#ffffff',a:1,life:rnd(.45,.8)})}
 await Promise.race([B.play(B.beast?'roar':'raise',{sp:1.3}),S.wait(620)]);B.aura(null,0,320);if(!B.beast){B.per.stop();B.per.blend(200)}}
return{init,wheel,ring:(S,e,on)=>ring(S).set(e,on),quench,flare}})();
