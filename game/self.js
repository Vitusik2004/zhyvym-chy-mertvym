/* «Бій із собою»: once a week the captain meets the one he was a week ago.
   Only real deeds strike here: no fruit, no weapon, no friends and no luck. The double has as much health as last week was worth, the captain as much as this one.
   SELF: the rules and the words. SELFV: the mirror sea and everything that is seen on it */
const SELF=(()=>{'use strict';
let H=null;const init=h=>{H=h},sum=(L,f)=>L.reduce((s,x)=>s+f(x),0),MAX=6;
const DN=['неділя','понеділок','вівторок','середа','четвер','п\'ятниця','субота'];
/* what a deed looks like as a blow: icon, colour, scenes one after another [scene, blows, ms to the first one] */
const LOOK={
 food:['mugI','#ffb45a',['cannon p=pot',1],['toss p=pan back=1',2]],
 walk:['walk','#9be06a',['twist p=leaf',3],['flower p=leaf',3]],
 sport:['dumb','#ff8a4a',['pushups',1],['charge p=orb',1]],
 people:['heart','#ff8fb0',['flock p=heart s=.62',4],['circle p=heart',3]],
 money:['coin','#ffd23f',['volley p=coin form=sky s=.5',5],['chart',2]],
 lang:['talk','#6fc8ff',['words',4]],
 read:['book','#f4d9a0',['flock p=sheet',4],['volley p=sheet form=sky s=.7',5]],
 study:['candle','#ffd98a',['beam p=lantern',3],['callstar p=star',1]],
 health:['sunI','#8ff0c8',['swell p=sun',1],['drop p=pillow s=1.3',1]],
 home:['isle','#9fe4ff',['spray p=bubble',4],['twist p=bubble',3]],
 work:['wheel','#d9a86a',['drop p=barrel s=1.2',1],['ram p=barrel s=1.2 roll=1',1]],
 create:['quill','#ff9ae0',['rainbow p=star',2],['waves p=note',3]],
 other:['star','#ffe27a',['callstar p=star',1],['glint p=star',2]],
 many:['combo','#d8c8ff',['rain p=star',5]]};
const ACT={'Підтягування':['pullbar',1],'Виходи силою':['pullbar up=1',1],'Віджимання на брусах':['pullbar dip=1',1],'Віджимання':['pushups',1],'Планка':['pushups k=hold',1],'Присідання':['pushups k=squat',1],'Біг':['zip p=wboot',3],'Кроки':['twist p=leaf',3],'Сторінки':['flock p=sheet',4]};
// the first blow of a scene of our own, in ms from its start; the others are known to FOES
// ms until the first blow; the bar and the floor call the ring by themselves
const AT={words:670,chart:1070},OWN=/^(pullbar|pushups)/;

/* ---------- a week becomes blows ---------- */
// the weaknesses of a week make every blow of it a little weaker, so that all blows together are worth exactly as much as the week
function blows(L){const P=L.filter(e=>+e.amount>0),p=sum(P,e=>+e.amount),net=sum(L,e=>+e.amount);if(!P.length||net<=0)return{S:Math.max(0,net),L:[]};
 const B=P.map(e=>{const full=String(e.title||''),A=TALK.acts(full);return{full,t:TALK.short(full),th:TALK.theme(full),A,ak:Object.keys(A)[0]||'',at:+new Date(e.at),d:new Date(e.at).getDay(),v:Math.round(+e.amount*net/p)}}).sort((a,b)=>b.v-a.v||a.at-b.at);
 let R=B;if(B.length>MAX){const s=B.slice(MAX-1);R=[...B.slice(0,MAX-1),{full:'',t:'Дрібні справи: '+s.length,n:s.length,th:'many',A:{},ak:'',at:9e15,d:-1,v:sum(s,b=>b.v)}]}
 R[0].v+=net-sum(R,b=>b.v);return{S:net,L:R}}
// the same matter and more of it: what the double has prepared falls to pieces
function beats(b,h){let same=0;for(const k in b.A)if(h.A[k]){same=1;if(b.A[k]>h.A[k])return true}return!same&&b.th===h.th&&b.th!=='other'&&b.v>=h.v}
const icon=b=>b.ak==='Біг'?'boltI':LOOK[b.th][0],day=b=>b.d<0?'увесь тиждень':DN[b.d],cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
// the name of a blow: the number of the deed if there is one
function cry(b){const K=Object.keys(b.A);if(K.length)return[TALK.told(K[0])(b.A[K[0]]),K.length>1?K.slice(1).map(k=>TALK.told(k)(b.A[k])).join(', '):cap(day(b))+' · '+H.kfmt(b.v)];
 let t=b.t;if(t.length>26){const c=t.slice(0,25),k=c.lastIndexOf(' ');t=c.slice(0,k>12?k:25).replace(/(?:[\s,.:;–-]+(?:й|і|та|а|про|з|зі|із|на|в|у|до|для|по|за|від|або|чи|але|що|щоб|як|не|при|без|під|над|через|після|перед|замість|майже|ще))*[\s,.:;–-]*$/i,'')+'…'}return[t,cap(day(b))+' · '+H.kfmt(b.v)]}
// which scene: deeds of one theme do not repeat the scene one after another
function scene(q,b){const a=ACT[b.ak],L=LOOK[b.th].slice(2),k=b.th+(b.ak||''),i=q.sc[k]=(q.sc[k]??-1)+1,w=a||L[i%L.length],s=w[0].split(' '),n=b.ak?Math.round(b.A[b.ak]):0;
 return{sc:w[0]+(n?' n='+n:'')+(b.th==='lang'?' l='+tongue(b.full):''),n:w[1],at:OWN.test(w[0])?0:AT[s[0]]||FOES.at({sc:w[0]})}}
// in which language the words fly
const tongue=t=>(/польськ/i.test(t)?'pl':/іспан/i.test(t)?'es':/француз/i.test(t)?'fr':/італ/i.test(t)?'it':/англ|розмовн/i.test(t)?'en':'uk');
const split=(v,n)=>{const p=Math.round(v/n/1000)*1000||Math.floor(v/n);return Array.from({length:n},(_,i)=>i<n-1?p:v-p*(n-1))};

/* ---------- the two of them ---------- */
const make=(cur,old)=>{const C=blows(cur),D=blows(old);return{C:C.S,D:D.S,mine:C.L,his:D.L.slice().sort((a,b)=>a.at-b.at)}};
const look=()=>({id:'cap',spec:H.spec(),ar:['mirror','dusk']});
// both bars have one measure: the longer one belongs to the better week
function setup(st){const q=st.self={...st.en.self,mine:st.en.self.mine.slice(),his:st.en.self.his.slice(),good:0,over:0,turn:0,sc:{},sh:{}};
 Object.assign(st,{final:false,pmax:Math.max(q.C,q.D),emax:Math.max(q.C,q.D),php:q.C,ehp:q.D,shield:0,dodge:0,regen:0,regenN:0,armor:0,helpers:[],foe:null,pow:1,fr:null,th:null,tr:{},om:null,fb:{...st.fb,s:null}})}
const bar=v=>H.kfmt(Math.max(0,v));
const names=st=>({title:'ТВІЙ ДВІЙНИК',sum:st.self.wk[1]+': '+H.kfmt(st.self.D),mine:st.self.wk[0]+': '+H.kfmt(st.self.C)});
const intro=st=>{const q=st.self;return st.busy&&!st.turnN&&!st.v?'Твій тиждень: '+H.kf(q.C)+'. Тиждень двійника: '+H.kf(q.D)+'.':'Б\'ють лише справи: обери, котрою вдарити. Кільце стискається, торкнися екрана вчасно.'};
function intent(st){const q=st.self,h=q.his[0];if(st.over||!h)return null;const c=LOOK[h.th][1];return{ic:icon(h),c,n:h.t,L:[[H.kfmt(h.v),'r'],[day(h),'']],s:'Удар більшою справою тієї ж теми зірве цю. Перехоплене вчасно кільце зменшує удар удвічі.'}}
function buttons(st,mk){const q=st.self,h=q.his[0];q.mine.forEach((b,i)=>{const x=mk(icon(b),b.t,()=>strike(i),'selfb',st.busy,day(b)+' · '+H.kfmt(b.v));x.classList.add('lrow');x.style.setProperty('--bc',LOOK[b.th][1]);if(h&&beats(b,h))x.append(H.el('span','bz','Перевершує'))})}

/* ---------- one round ---------- */
const on=st=>H.now()===st,own=(st,n,o)=>st.v.own?H.show(st,'own',n,o):Promise.resolve();
async function strike(i){const st=H.now();if(!st||st.busy||st.over)return;const q=st.self,b=q.mine.splice(i,1)[0],h=q.his[0],top=!!h&&beats(b,h);if(!b)return;st.busy=true;q.turn++;st.turnN=q.turn;H.buttons();
 const w=scene(q,b),[big,sub]=cry(b),last=st.ehp<=b.v;let done=0;if(st.v.S){st.v.S.selfQ=0;st.v.S.L.clear()}own(st,'spend',{side:'A'});H.say(cap(day(b))+': «'+b.t+'».');
 const vals=split(b.v,w.n).map((v,j)=>()=>{const g=!j&&st.v.S&&st.v.S.selfQ||0;if(!j&&g===2)q.good++;st.ehp-=v;done+=v;H.hud();const r={v:st.v.three?v:H.kfmt(v),big:w.n===1||j===w.n-1};if(g)r.q=g;if(st.ehp<=0){r.dead=1;st.v.dead(1)}return r});
 await H.play(st,'power',vals,{scene:'kit',sc:w.sc,c:LOOK[b.th][1],name:big,sub,i:last?9:(q.turn*3)%7});if(!on(st))return;if(last&&st.v.S)st.v.S.hero.aura(null,0,260);
 if(st.ehp<=0)return end(st,1);
 if(top){q.his.shift();q.over++;const k=Object.keys(b.A).find(k=>h.A[k]);H.say('Перевершено! '+(k?TALK.told(k)(b.A[k])+' проти '+H.fmt(h.A[k]):H.kf(b.v)+' проти '+H.kf(h.v))+': удар двійника розсипався.');if(st.v.own)await own(st,'shatter',{b,h,big:cry(h)[0],c:LOOK[h.th][1]});else st.v.title('ПЕРЕВЕРШЕНО!','#ffd23f')}
 else if(h)await answer(st,q.his.shift());
 if(!on(st))return;if(st.php<=0)return end(st,0);
 // the captain has nothing left: the rest of the last week comes as one blow
 if(!q.mine.length){if(q.his.length){const v=sum(q.his,x=>x.v),n=q.his.length;q.his=[];await answer(st,{full:'',t:n>1?'Решта минулого тижня':'Останній удар минулого тижня',th:'many',A:{},ak:'',d:-1,v},n);if(!on(st))return}return end(st,0)}
 if(!top&&h)H.say('Твій хід: обери наступну справу.');st.busy=false;H.buttons()}
// the double strikes with a deed of last week. a perfect moment lets only a half of it through
async function answer(st,h,all){const q=st.self,w=scene(q,h),big=all?h.t:cry(h)[0];let r=null;const take=p=>{if(r)return r;p=p||st.v.S&&st.v.S.selfP||0;let v=Math.round(h.v*(p===2?.5:p===1?.75:1));if(p===2)q.good++;// the better week never falls; the weaker one stands until each of its deeds has had its blow
  if(q.C>=q.D)v=Math.min(v,st.php-1);else if(q.mine.length&&!all)v=Math.min(v,Math.ceil(st.php*.6));st.php-=v;H.hud();return r=v>0?{t:'hit',v:st.v.three?v:H.kfmt(v),big:h.v>st.pmax*.18}:{t:'block',v:0}};
 H.say(all?'Двійник збирає решту тижня в один удар!':'Двійник б\'є: '+day(h)+', «'+h.t+'».');if(st.v.S){st.v.S.selfP=0;st.v.S.L.fade()}for(let i=0;i<(all||1);i++)own(st,'spend',{side:'B'});const bar=/^pullbar/.test(w.sc);await H.show(st,'foe',{sc:w.sc,name:bar?'':big,nm:bar?big:'',c:LOOK[h.th][1],n:w.n,t:'hit',ring:w.at?1:0,at:w.at,lead:1,fun:1,hit:take});if(!r)take(0);H.hud()}

/* ---------- the end ---------- */
async function end(st,won){const q=st.self,gap=Math.abs(q.C-q.D),up=st.php>0;H.over(st,won);st.final=!!won;
 const first=won&&!H.beaten(q.k),G={gold:400+10*(q.good+q.over),pearls:3,items:[]};
 H.say(won?(gap?'Твій тиждень сильніший за тиждень двійника на '+H.kf(gap)+'!':'Твій тиждень не слабший за тиждень двійника!')+(first?q.run>1?' Тижнів поспіль: '+q.run+'.':'':' Нагороду за нього вже отримано.'):up?'Удари скінчилися, а двійник ще на ногах. Бракує '+H.kf(gap)+'.':'Цього разу сильніший двійник. Бракує '+H.kf(gap)+'.');
 const saved=first?H.prize(q.k,q.p,G).then(()=>{st.pendLoot=[G,'Сильніше, ніж минулого тижня']}).catch(()=>H.say('Перемога! Але зберегти її не вдалося: перевір інтернет і спробуй ще раз.')):null;
 if(st.v.own)await own(st,won?'win':'lose',{gap:H.kf(gap),up,run:q.run||0,same:!gap});else await H.show(st,won?'win':'lose',{});
 if(!on(st))return;if(saved)await saved;const w=H.word(won);if(w&&on(st))H.say(w);if(on(st))H.buttons()}
return{init,blows,beats,make,look,setup,bar,names,intro,intent,buttons,cry,LOOK,get H(){return H}}})();
/* ===== the mirror sea: calm water that shows the whole sky, and the one who walks out of it ===== */
const SELFV=(()=>{'use strict';
let X,T;const need=S=>{X=FIGHT.X;T=S.o.T},{sin,cos,PI,max,min,abs,round,hypot}=Math,TAU=PI*2;
const cl=(v,a=0,b=1)=>max(a,min(b,v)),V=(x,y,z)=>new T.Vector3(x,y,z);
// from the last light of the old week to the first light of the new one
const SKY=[{uTop:'#11123f',uMid:'#5a3f92',uBot:'#e08a8c',uSun:'#ff9a78',uCL:'#c98ab0',uCS:'#4a3a7c',deep:'#1b1c4e'},{uTop:'#2f7fd6',uMid:'#8cc4ec',uBot:'#ffe3ae',uSun:'#ffbe6a',uCL:'#fff4e2',uCS:'#e8a59a',deep:'#1b5f9e'}];
const place=S=>['mirror','dusk',{y0:S.yaw0,sky:{uTop:SKY[0].uTop,uMid:SKY[0].uMid,uBot:SKY[0].uBot,uSun:SKY[0].uSun,uCL:SKY[0].uCL,uCS:SKY[0].uCS,uGlow:.8,uNight:1,uCA:.92},fog:[60,900,.62],ak:[1,1,1]}];
// its own sky: half of the sun stands on the edge of the world, the other half is in the water; a few long flat clouds, stars above
const SF=`uniform vec3 uTop,uMid,uBot,uSun,uSunDir,uCL,uCS;uniform float uGlow,uNight,uTime,uCA;varying vec3 vD;
float h2(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(vD);float h=d.y,a=acos(clamp(dot(d,uSunDir),-1.,1.));vec3 c=mix(uBot,uMid,smoothstep(0.,.19,h));c=mix(c,uTop,smoothstep(.13,.58,h));if(h<0.)c=uBot*.92;
 vec2 sx=normalize(uSunDir.xz),v=normalize(d.xz+vec2(1e-5));float az=atan(v.x*sx.y-v.y*sx.x,dot(v,sx));
 if(h>.05){vec2 g=vec2(az*34.,h*36.),id=floor(g),f=fract(g)-.5;float r=h2(id+7.);if(r>.86){vec2 o=(vec2(h2(id+1.3),h2(id+4.1))-.5)*.62;c+=vec3(1.,.96,.98)*smoothstep(.030+.06*fract(r*43.),0.,length(f-o))*uNight*smoothstep(.07,.32,h)*(.7+.3*sin(uTime*1.3+r*90.));}}
 c+=uSun*uGlow*(exp(-a*8.)*.42+exp(-a*2.4)*.16+.07*smoothstep(.176,.170,a)+.05*smoothstep(.272,.264,a)+.035*smoothstep(.392,.382,a));
 float disc=smoothstep(.0846,.0826,a);c=mix(c,mix(uSun*1.06,vec3(1.,.985,.90),smoothstep(-.055,.05,h-uSunDir.y))*1.03,disc);
 for(int i=0;i<6;i++){float k=float(i),y=.026+.031*k+.010*sin(k*2.4),x=az*(4.6-.3*k)+k*7.31+uTime*(.0036+.001*k),n=vn(vec2(x,k*3.1)),m=vn(vec2(x*4.7,k*5.7)),t=smoothstep(.52,.86,n)*(.0135+.0055*(m-.5)),e=h-y;
  float in1=smoothstep(-.0007,.0007,t-e*1.05)*smoothstep(-.0007,.0007,t*.34+e);if(t>.0006&&in1>0.){vec3 q=mix(uCL,uCS,smoothstep(.30,.36,e/max(t,.001)));q+=uSun*uGlow*exp(-a*5.)*.42;c=mix(c,q,in1*uCA);}}
 gl_FragColor=vec4(c,1.);}`;
function stage0(){if(FIGHT.PLACE.mirror)return;Object.assign(POWV.SC,{pullbar,pushups,words,chart});Object.assign(POWV.PR,PROPS);FIGHT.PLACE.mirror=(E,opt)=>{const far=KIT.Set(5),y0=(opt.y0||26)*PI/180,P3=HU.K.P3,at=(b,d)=>{const a=y0+PI-b*PI/180;return[sin(a)*d,cos(a)*d]};
 // a gate of stone: with its reflection it is a whole ring. and a few needles far away
 {const[x,z]=at(-20.5,300),p=[],R=27,H=36,c=cos(y0),s=-sin(y0);for(let i=0;i<=16;i++){const t=PI*i/16,w=6.2+2.6*abs(cos(t))**3+1.1*sin(i*2.7),u=-cos(t)*(R+3*sin(i*1.9));p.push({p:[x+u*c,-4+sin(t)*H+1.4*sin(i*3.1),z+u*s],rx:w,ry:w*.8,c:i%3?'#5a4d86':'#665a94'})}far.a(P3.tube(p,8),'#5a4d86',null,{flat:true})}
 for(const[b,d,r,h]of[[19,290,8,3.1],[20.9,300,6,4.4],[22.6,296,9,2.0],[-7.2,430,6,2.2],[-8.3,436,5,1.2],[6.6,440,5,2.9],[-31,300,9,2.6],[31,300,11,1.7]]){const[x,z]=at(b,d);far.rock(x,-3,z,r,'#5a4d86',{h,n:9,m:9,wx:.72,wz:.72})}
 return{sets:[far],b:[-14,14,-8,7],amb:null}}}

/* ---------- the water: what is above it is drawn once more from below, waves and rings bend that picture ---------- */
const RN=12,WV='uniform mat4 uM;varying vec4 q;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;q=uM*p;gl_Position=projectionMatrix*viewMatrix*p;}';
const WF=`uniform sampler2D tM;uniform vec3 uDeep,uSun,uHor;uniform vec3 uSunDir;uniform float uT;uniform vec4 uR[${RN}];varying vec4 q;varying vec3 w;
float h(vec2 p){p=fract(p*vec2(.1031,.103));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
void main(){vec3 e=cameraPosition-w;float d=length(e);e/=d;vec2 p=w.xz;
 vec2 g=.30*vec2(cos(p.x*.9+p.y*.5+uT*.7),cos(p.y*1.3-p.x*.4+uT*.55))+.16*vec2(cos(p.x*2.9-uT*1.1+p.y*1.7),cos(p.y*3.7+uT*.9+p.x*1.3));
 float c=0.,s=0.;for(int i=0;i<${RN};i++){vec4 r=uR[i];if(r.w>0.){vec2 v=p-r.xy;float l=length(v)+.001,x=l-r.z*1.75-.05,a=r.w*exp(-r.z*1.25)*smoothstep(0.,.25,l+.12),k=exp(-x*x*7.);g+=v/l*sin(x*13.)*k*a*3.4;float o=k*a;c+=o*smoothstep(.72,.98,cos(x*13.));s+=o*smoothstep(-.70,-.98,cos(x*13.));}}
 vec2 o=vec2(g.x*.006,g.y*.013)*min(q.w,11.);vec3 m=texture2DProj(tM,vec4(q.xy+o,q.zw)).rgb;
 float f=pow(1.-clamp(e.y,0.,1.),4.);vec3 k=mix(uDeep,m,mix(.66,1.,f));
 float far=smoothstep(26.,210.,d),b=n(vec2(p.x*.05,p.y*.42)+vec2(uT*.05,0.)),ln=smoothstep(.71,.735,b)*smoothstep(9.,30.,d)*(1.-smoothstep(120.,340.,d));k=mix(k,mix(uHor,vec3(1.),.25),ln*.22);
 vec3 rd=reflect(-e,normalize(vec3(-g.x*.05,1.,-g.y*.05)));float sp=pow(max(dot(rd,uSunDir),0.),220.);k+=uSun*sp*.16;
 k=mix(k,vec3(1.,.985,.96),clamp(c*.85,0.,.8));k*=1.-clamp(s*.35,0.,.3);
 gl_FragColor=vec4(mix(k,uHor,far*.35),1.);}`;
function water(S){const R=S.R,rt=new T.WebGLRenderTarget(8,8,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat}),rp=Array.from({length:RN},()=>new T.Vector4(0,0,9,0)),tm=new T.Matrix4(),un=S.pl.un;
 const U={tM:{value:rt.texture},uM:{value:tm},uDeep:{value:new T.Color(SKY[0].deep)},uSun:un.uSun,uHor:un.uBot,uSunDir:un.uSunDir,uT:{value:0},uR:{value:rp}},g=new T.PlaneGeometry(2600,2600);g.rotateX(-PI/2);
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,vertexShader:WV,fragmentShader:WF}));m.frustumCulled=false;m.renderOrder=-5;m.dispose=()=>{g.dispose();m.material.dispose();rt.dispose()};S.sa.add(m);S.pl.g.push(m);
 let ri=0;const f={m,U,rp,rip(x,z,a=.6){if(!isFinite(x+z+a))return;rp[ri++%RN].set(x,z,0,a)},step(dt){U.uT.value+=dt;for(const r of rp)if(r.w>0&&(r.z+=dt)>3.4)r.w=0}};
 // the world seen from under the water
 const vc=new T.PerspectiveCamera(),pl=new T.Plane(),N0=V(0,1,0),O=V(0,0,0),t=V(0,0,0),cp4=new T.Vector4(),q4=new T.Vector4(),sz=new T.Vector2(),marks=S.sb.children[3];
 S.under=cam=>{if(S.dim>.9)return;R.getDrawingBufferSize(sz);const kq=S.o.low?.42:sz.x*sz.y<1.1e6?.82:.58,W=max(48,round(sz.x*kq)),Hh=max(48,round(sz.y*kq));if(rt.width!==W||rt.height!==Hh)rt.setSize(W,Hh);
  const e=cam.matrixWorld.elements;vc.position.set(e[12],-e[13],e[14]);vc.up.set(e[4],-e[5],e[6]);vc.lookAt(t.set(e[12]-e[8],-(e[13]-e[9]),e[14]-e[10]));vc.updateMatrixWorld(true);vc.matrixWorldInverse.copy(vc.matrixWorld).invert();vc.projectionMatrix.copy(cam.projectionMatrix);vc.projectionMatrix.elements[8]*=-1;
  tm.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
  // nothing below the surface may get into the picture
  pl.setFromNormalAndCoplanarPoint(N0,O).applyMatrix4(vc.matrixWorldInverse);cp4.set(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant);const M=vc.projectionMatrix.elements;q4.set((Math.sign(cp4.x)+M[8])/M[0],(Math.sign(cp4.y)+M[9])/M[5],-1,(1+M[10])/M[14]);cp4.multiplyScalar(2/cp4.dot(q4));M[2]=cp4.x;M[6]=cp4.y;M[10]=cp4.z+1-.003;M[14]=cp4.w;
  const back=[];for(const a of S.actors){const v=a.g.visible,al=a.U.uAlpha.value,see=a.mi==='only'?true:a.mi==='no'?false:v,k=a.alpha*(a.refl??1);back.push([a,v,al]);a.g.visible=see&&k>.01;if(k!==al){a.U.uAlpha.value=k;a.per.see&&a.per.see(k)}}
  const mv=marks.visible;marks.visible=false;m.visible=false;R.setRenderTarget(rt);R.clear();R.render(S.sa,vc);R.render(S.sb,vc);R.setRenderTarget(null);m.visible=true;marks.visible=mv;
  for(const[a,v,al]of back){a.g.visible=v&&a.mi!=='only';if(a.U.uAlpha.value!==al){a.U.uAlpha.value=al;a.per.see&&a.per.see(al)}}};
 return f}

/* ---------- the place comes alive ---------- */
// how much lower than usual the camera looks: more of the mirror below, but on a small screen the heads must stay under the plates
const dyF=S=>{const q=S.mob?-.42:-.13;if(!S.mob||!S.hero)return q;const u=S.h/(2*Math.tan(S.fov*PI/360)*max(2,S.cp.distanceTo(S.ct))),H=S.h-S.pad.t-S.pad.b;return cl(.95*S.hero.h/1.74-(H/2-34)/u,q,.30)};
function begin(S,st){need(S);const{V3,mix,rnd,pick}=X,A=S.hero,B=S.foe,W=S.W=water(S),H=SELF.H,q=st.self,un=S.pl.un;S.fmtV=v=>H.kfmt(v);S.selfQ=0;
 // the sun stands between the two
 const y0=S.yaw0*PI/180,sun=el=>un.uSunDir.value.set(-sin(y0)*cos(el),sin(el),-cos(y0)*cos(el)),dome=S.pl.g.find(m=>m.material&&m.material.uniforms===un);if(dome){dome.material.fragmentShader=SF;dome.material.needsUpdate=true}sun(.012);S.E.uShC.value.w=0;for(const a of[A,B])if(a.per.floor)a.per.floor.visible=false;
 S.pl.dustC='#eaf4ff';S.dy0=dyF(S);S.z0=S.mob?1:1.22;const say0=S.voice=S.say;S.say=(a,t,q)=>/[а-яіїєґ]/i.test(t)?null:say0(a,t,q);
 // hearts and pages fly together, they do not hunt anybody
 const num0=S.num;S.num=(v,t,q)=>num0(v,t==='ЛЕТИ-І-ІМ!'||t==='ХАПАЙ ЙОГО!'?'УСІ РАЗОМ!':t,q);
 // steps, falls and heavy blows move the water
 const drops=S.drops=(p,n=6,s=1,c)=>{for(let i=0;i<n;i++){const a=rnd(TAU),v=rnd(.4,1.7)*s;S.sprite(0,{x:p.x+rnd(-.12,.12)*s,y:max(.04,p.y||0),z:p.z+rnd(-.1,.1)*s,vx:cos(a)*v,vy:rnd(1.2,3.4)*s**.6,vz:sin(a)*v*.7,g:9,dr:.4,s0:rnd(.05,.12)*s**.4,s1:.03,i:12,r:rnd(-.4,.4),c:c||pick(['#ffffff','#d8ecff','#b9dcff']),a:1,life:rnd(.35,.8),fo:.3})}};
 S.splash=(x,z,s=1)=>{W.rip(x,z,.55+.45*s);S.wait(150).then(()=>W.rip(x,z,.5*s));drops({x,y:0,z},round(8+12*s),.7+s*.7);S.sd('splash')};
 S.dust=(p,n=5,s=1)=>{const q=Array.isArray(p)?{x:p[0],y:p[1],z:p[2]}:p;W.rip(q.x,q.z,min(1,.16+.10*n*s));if(n>2)drops(q,min(14,n+2),.6*s)};
 const mark=S.mark;S.mark=(k,p,o)=>{if(k!=='crack'&&k!=='seal')return mark(k,p,o);const v=p.isVector3?p:V3(p[0]??p.x,0,p[2]??p.z);W.rip(v.x,v.z,1);return{}};
 const quake=S.quake;S.quake=v=>{quake(v);if(v>.8)for(const a of[S.hero,S.foe])if(a&&!a.gone&&a.g.visible)W.rip(a.x,a.z,.35)};
 // the captain's own moment: a ring on the chest while the name of the deed is on the screen
 const cut=S.cut;S.cut=async(a,t,o={})=>{if(a!==S.hero||S.reduce)return cut(a,t,o);const ms=max(o.ms||0,980),R=S.wait(150).then(()=>S.ring(()=>{const v=a.at('chest');v.y+=.13*a.k;return v},ms*.62,{c:'#ffd54a'})).then(r=>{S.selfQ=r;if(r===2){S.sd('perfect');S.sparkle(a.at('chest'),'#fff3a0',12,.4)}});await cut(a,t,{...o,ms,y:.84});await R};
 // the double is the same person made of evening water
 B.tone=.24;const step=FIGHT.Actor.prototype.step;B.step=function(dt,rdt){step.call(this,dt,rdt);if(this.fl<=this.tone){this.U.uTint.value.set('#6fb6ff');this.U.uAdd.value.w=this.tone}};
 // a lantern for every blow that is left
 const TH=POWV.things(S),cv=document.createElement('canvas');cv.width=cv.height=64;{const x=cv.getContext('2d'),g=x.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(255,255,255,.85)');g.addColorStop(.25,'rgba(255,255,255,.34)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64)}const tx=new T.CanvasTexture(cv),ms=[tx];S.pl.g.push({dispose:()=>ms.forEach(m=>m.dispose())});
 const row=(n,sd)=>Array.from({length:n},(_,i)=>{const u=sd*(S.mob?mix(1.5,5.9,(i+.5)/n):mix(3.6,13.4,(i+.5)/n)),d=26+1.6*sin(i*2.3+sd),x=u*cos(y0)-d*sin(y0),z=-u*sin(y0)-d*cos(y0),c=sd<0?'#ffb347':'#4fb4ff',g=TH.mk('lantern',S.mob?.50:.62,{s0:.001,at:V3(x,.5,z),c:sd<0?undefined:'#5fb8ff'}),h=new T.Sprite(new T.SpriteMaterial({map:tx,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.75}));ms.push(h.material);h.scale.setScalar(S.mob?3.0:3.2);h.position.y=-.05;g.add(h);g.stay=1;const p0=rnd(6);S.ticks.push(()=>{if(g.dead)return;g.position.y=.46+.05*sin(S.t*1.6+p0);g.rotation.z=.07*sin(S.t*1.1+p0*2)});return g});
 S.lan={A:row(q.mine.length,-1),B:row(q.his.length,1)};
 // the light grows with every blow the double has taken; a reflection is as strong as the one who throws it
 let k=0,ta=1,tb=1;const C0=SKY[0],C1=SKY[1],c0=new T.Color(),c1=new T.Color();A.refl=B.refl=1;S.dawn=null;
 S.ticks.push(dt=>{W.step(dt);if(S.mob&&S.dy0&&(S.shot.n==='duel'||S.shot.n==='wide'))S.dy0+=(dyF(S)-S.dy0)*min(1,dt*5);const goal=S.dawn??cl(1-max(0,st.ehp)/max(1,q.D))*.72,e=1-Math.exp(-1.6*dt);k+=(goal-k)*e;for(const n of['uTop','uMid','uBot','uSun','uCL','uCS'])un[n].value.copy(c0.set(C0[n])).lerp(c1.set(C1[n]),k);sun(.012+.105*k);un.uNight.value=max(0,1-1.8*k);un.uGlow.value=.8-.34*k;W.U.uDeep.value.copy(c0.set(C0.deep)).lerp(c1.set(C1.deep),k);S.E2.uFog.value.copy(un.uBot.value);
  if(!S.free){ta+=((.30+.70*cl(st.php/max(1,q.C)))-ta)*e;tb+=((.30+.70*cl(st.ehp/max(1,q.D)))-tb)*e;A.refl=ta;B.refl=tb}});
 // before the fight there is only the captain and the sky
 S.free=1;for(const L of[S.lan.A,S.lan.B])for(const g of L)g.visible=false}
const light=(S,all)=>{const L=[...S.lan.A,...S.lan.B];return Promise.all(L.map((g,i)=>S.wait(all?0:i*55).then(()=>{g.visible=true;S.W.rip(g.position.x,g.position.z,.3);return S.tw(240,k=>g.scale.setScalar(max(.001,g.s*k)),'b')})))};
// a lantern goes up: this deed is being told now
async function spend(S,A,B,o){const L=S.lan[o.side],g=L.shift();if(!g)return;const a=o.side==='A'?A:B,p=g.position.clone();g.dead=1;S.W.rip(p.x,p.z,.5);const h=a.at('chest');h.x+=a.dir*.42;h.z+=.2;await S.tw(400,k=>{g.position.set(p.x+(h.x-p.x)*k,p.y+(h.y-p.y)*k+1.2*sin(k*PI),p.z+(h.z-p.z)*k);g.scale.setScalar(max(.001,g.s*(1-.62*k)))},'i');S.sparkle(g.position,o.side==='A'?'#ffd98a':'#9fd4ff',12,.3);POWV.things(S).drop(g)}
// the double lifts what he has prepared, and it falls to pieces
async function shatter(S,A,B,o){const{V3}=X,g=S.lan.B.shift();S.L.clear();if(S.reduce){S.title('ПЕРЕВЕРШЕНО!',{y:S.mob?.80:.78,s:S.w<560?38:60});await S.wait(700);return}
 S.to('B',{a:B,z:'mid',yaw:-34,pit:-3,k:4.5,zoom:1.1});B.play('raise',{sp:1.15});const h=()=>{const v=B.top(.42);return v};if(g){g.dead=1;const p=g.position.clone(),s=g.s;S.tw(330,k=>{const e=h();g.position.set(p.x+(e.x-p.x)*k,p.y+(e.y-p.y)*k,p.z+(e.z-p.z)*k);g.scale.setScalar(s*(1+.7*k))},'io')}S.voice(B,o.big,{c2:'#9fd4ff',life:.8});await S.wait(560);
 const e=h();S.sd('clang');S.sd('perfect');S.white(.35,'#eaf6ff');S.quake(.5);if(g)POWV.things(S).drop(g);S.burst(e,'#ffffff',1.6,'#7fc4ff');S.chips(e,'#9fd4ff',14);S.chips(e,'#ffffff',8);S.title('ПЕРЕВЕРШЕНО!',{y:S.mob?.80:.78,s:S.w<560?42:70,life:1.25,c:'#fffbe0',c2:'#ffc02e'});B.play('shrug',{sp:1.1});S.voice(B,'…',{life:.7});await S.wait(780);S.duel(4.5);await S.wait(160);S.L.fade(.2)}

/* ---------- blows of their own: the bar, the push-ups, the words, the price chart. both the captain and the double can do them ---------- */
const WORDS={en:['HELLO!','LISTEN!','STRONGER!','EVERY DAY!','AHOY!','I CAN!'],pl:['CZEŚĆ!','DALEJ!','SIŁA!','NAPRZÓD!'],es:['¡HOLA!','¡VAMOS!','¡FUERZA!','¡ADELANTE!'],fr:['SALUT!','ALLEZ!','COURAGE!','EN AVANT!'],it:['CIAO!','FORZA!','AVANTI!','CORAGGIO!'],uk:['СЛУХАЙ!','ЧУЄШ?','МОЖУ!','ЩОДНЯ!']};
const PROPS={
 heart(k,a,c){const P3=HU.K.P3,H=q=>Array.from({length:28},(_,i)=>{const t=-i/28*TAU;return[q*sin(t)**3,q*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))/16.5+.06]});a(P3.slab(H(.56),.30,{puff:1.35}),c||'#ff5f86');a(P3.ball(.080,8,6,{x:.62,y:1.4,z:.35}),'#ffffff',HU.K.chain(HU.K.tr(-.25,.24,.19),HU.K.rz(-.5)),{ow:0,mt:'glow'})},
 gymbar(k,a){const P3=HU.K.P3,K=HU.K;for(const z of[-.66,.66]){k.cyl(0,-.7,z,.060,.050,3.12,'#8a5a34',{n:10});for(const y of[.55,1.25,1.95])k.cyl(0,y,z,.064,.064,.055,'#e0a23a',{n:10,mt:'metal',ow:.5});k.ball(0,2.46,z,.085,'#ffd23f',{mt:'metal'})}a(P3.tube([{p:[0,2.30,-.80],rx:.032},{p:[0,2.30,.80],rx:.032}],10),'#e9eef8',null,{mt:'metal'});for(const z of[-.42,.42])a(P3.tube([{p:[0,2.30,z-.10],rx:.038},{p:[0,2.30,z+.10],rx:.038}],9),'#d0453f',null,{ow:.4})},
 gymdip(k,a){const P3=HU.K.P3;for(const z of[-.30,.30]){for(const x of[-.50,.50]){k.cyl(x,-.7,z,.050,.044,1.80,'#8a5a34',{n:9});k.cyl(x,.72,z,.054,.054,.05,'#e0a23a',{n:9,mt:'metal',ow:.5})}a(P3.tube([{p:[-.66,1.10,z],rx:.032},{p:[.66,1.10,z],rx:.032}],10),'#e9eef8',null,{mt:'metal'})}},
 cndl(k,a,c){const P3=HU.K.P3;c=c||'#2fd07a';a(P3.box(.30,.72,.30,.16),c,HU.K.tr(0,.48,0),{mt:'glow',ow:.8});a(P3.box(.09,.60,.02,.3),'#ffffff',HU.K.tr(-.07,.50,.15),{mt:'glow',ow:0});a(P3.tube([{p:[0,.02,0],rx:.026},{p:[0,1.0,0],rx:.026}],7),'#ffffff',null,{mt:'glow',ow:.5})}};
// where a joint of a person is in the world, how long an arm is, and which place of the hand meets a point of the world. a mirrored body counts too
const jnt=(p,n)=>{const q=p.Pp[n],g=p.group,a=g.rotation.y,s=g.scale,x=q[0]*s.x,z=q[2]*s.z;return[g.position.x+x*cos(a)+z*sin(a),g.position.y+q[1]*s.y,g.position.z-x*sin(a)+z*cos(a)]},dst=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),armL=(p,sd)=>dst(p.b.J['uarm.'+sd],p.b.J['farm.'+sd])+dst(p.b.J['farm.'+sd],p.b.J['hand.'+sd]);
const reach=(p,key,sd,w)=>{const q=sd==='L'?1:-1,f=sd==='L'?'lh':'rh',k=armL(p,sd)/.513,g=p.group,s=g.scale,a=g.rotation.y,X=w[0]-g.position.x,Z=w[2]-g.position.z,W=[(X*cos(a)-Z*sin(a))/s.x,(w[1]-g.position.y)/s.y,(X*sin(a)+Z*cos(a))/s.z],pose={...p.base(),...key},v=[...pose[f]];
 for(let i=0;i<4;i++){pose[f]=v;p.solve(pose);const h=p.Pp['hand.'+sd],x=W[0]-h[0],z=W[2]-h[2],y=p.chestYaw||0;v[0]+=q*(x*cos(y)-z*sin(y))/k;v[1]+=(W[1]-h[1])/k;v[2]+=(x*sin(y)+z*cos(y))/k}return v};
// a straight body above the water: the height of the shoulders decides the rest, the toes stay where they are
const plank=(p,hs,q={})=>{const J=p.b.J,b=p.base(),lf=[-.03,0,-.80,0,64],k0={...b,two:0,y:-.45,z:-.45,rt:[70,0,0],sp:[0,0,0],lf,rf:lf};p.solve(k0);const U=(p.Pp.root[1]-J.root[1])/-.45,F=p.Pp['foot.L'].slice(),L1=(dst(J['thigh.L'],J['shin.L'])+dst(J['shin.L'],J['foot.L']))*.987,L2=J['uarm.L'][1]-J['thigh.L'][1],t=Math.asin(cl((hs-F[1])/(L1+L2),-.2,.9)),k={two:0,y:-.45,z:-.45,rt:[90-t*180/PI,0,0],sp:[0,0,0],lf,rf:lf,...q};p.solve({...b,...k});const h=p.Pp['thigh.L'];k.y+=(F[1]+L1*sin(t)-h[1])/U;k.z+=(F[2]+L1*cos(t)-h[2])/U;p.solve({...b,...k});return k};
const count=(D,at,t,q,f)=>D.S.num(at,t,{k:'cnt',t:f??.07,s:(D.S.w<560?32:52)*(1+.5*q),life:q>=1?1.0:.75,vy:q>=1?-10:0,vx:0,c:'#ffffff',c2:D.c,o:'#1a1030',big:1,r:0}),uncount=D=>D.S.num([0,0,0],'',{k:'cnt',life:.01});
// the double strikes: the ring closes exactly when the blow comes
const lead=(D,ms)=>{const{S,B}=D;if(!D.foe||!D.o.lead)return;const T=min(620,ms-60);S.wait(max(0,ms-60-T)).then(()=>S.ring(()=>B.at('chest'),T,{c:'#ff7a6a'})).then(r=>{S.selfP=r;if(r&&!B.gone)B.play('block',{sp:1.5})})};
const rip=(D,x,z,a)=>{const W=D.S.W;if(W)W.rip(x,z,a);else D.S.shock([x,0,z],'#ffffff',1.6,.5)};
// both feet at once: the end of everything that is done on a bar
const KICK={rt:[-52,0,0],sp:[-14,0,0],hd:[14,0,0],rh:[.34,-.16,-.18],lh:[.34,-.16,-.18],re:[.8,-.2,-.6],le:[.8,-.2,-.6],rg:.9,lg:.9,lf:[.0,.86,.86,2,-62],rf:[.0,.80,.80,2,-62],ex:'shout'};
async function kick(D,from){const{S,A,B,d,mix}=D,g=A.g,x0=g.position.x,x1=B.x-d*.98;uncount(D);S.to('duel',{k:7,zoom:.96});S.lines(.55,420);S.sd('swing');A.per.play([[150,{y:.1,...KICK},'o'],[400,{y:.1,...KICK},'l'],[150,{y:-.26,rt:[20,0,0],sp:[14,0,0],hd:[-6,0,0],rh:[.26,-.20,.10],lh:[.26,-.20,.10],lf:[.08,0,.12,14,0],rf:[.08,0,-.16,14,26],ex:'fight'},'i2'],[220,null,'io']]);
 await S.tw(210,k=>{g.position.x=mix(x0,x1,k);g.position.y=mix(from,.12,k)+.30*sin(k*PI)},'i');D.hit({big:1,push:.5,imp:100,impC:D.c2,stop:130});S.quake(.9);S.lines(.5,300,'#ffffff');rip(D,B.x,0,1);await D.wait(180);await S.tw(190,k=>g.position.y=.12*(1-k),'i');rip(D,g.position.x,0,.9);S.dust(A.feet(),7,1);g.position.y=0;await D.wait(200)}
async function pullbar(D){const{S,A,B,p,d,V3,mix}=D,per=A.per,g=A.g,n=max(1,round(p.n||10)),up=p.up,dip=p.dip,H=A.h/1.74;await D.cut('raise',{show:0});per.bare=1;const X0=A.home.x,BY=(dip?1.10:2.30)*H,low=S.h<520;try{
 S.to('p',{p:V3(X0+d*(D.mob?.18:.42),(dip?.90:up?(D.mob?1.46:1.68):low?1.34:1.20)*H,0),r:(dip?1.42:up?(D.mob?1.92:2.24):low?1.92:1.72)*(D.mob?1:1.02),yaw:d*(D.mob?46:38),pit:D.mob?5:4,k:4});g.position.x=X0;g.position.z=0;
 // above there are his hands and his face, so the name of the blow stands below
 if(D.foe&&D.o.nm)S.title(D.o.nm,{x:D.mob?.5:.62,y:D.mob?.80:.84,s:D.mob?26:36,life:1.6,c2:D.c2,big:1});
 // it grows out of the water
 const G=D.mk(H,{p:dip?'gymdip':'gymbar',raw:1,at:V3(X0,-2.6*H,0)});rip(D,X0,-.6,.7);rip(D,X0,.6,.7);S.sd('splash');await S.tw(330,k=>G.position.y=mix(-2.6*H,0,k),'b');rip(D,X0,0,.8);
 const sy=g.scale.y,at=y=>{per.solve({...per.base(),y});return[jnt(per,'uarm.R')[1],jnt(per,'head')[1]]},a0=at(0),a1=at(.4),f=(a1[0]-a0[0])/.4,L=armL(per,'R')*sy,w=dip?.30*H:abs(jnt(per,'uarm.R')[2]-g.position.z)+.075*H,Y=BY-(dip?-.03:.062)*sy,ys=v=>(v-a0[0])/f,lo=ys(Y-L*.975),hi=(BY+.06*H-a0[1])/f,su=ys(Y+L*.97),sd=ys(Y+L*.52);
 const key=(y,z,q)=>{const k={y,z,two:0,rg:1,lg:1,rb:dip?[0,0,1]:[-1,0,0],lb:dip?[0,0,1]:[-1,0,0],re:[.7,-1,.15],le:[.7,-1,.15],lf:[.015,y+.05,-.06+z,6,34],rf:[.015,y+.10,-.13+z,6,46],...q};k.rh=reach(per,k,'R',[X0,Y,w]);k.lh=reach(per,k,'L',[X0,Y,-w]);return k};
 const bent=(y,z=0)=>({lf:[.02,y+.30-abs(z)*.2,-.30+z,6,62],rf:[.02,y+.34-abs(z)*.2,-.36+z,6,70]}),R=min(n,up?3:n<8?n:8),K=[];
 if(dip){const E={re:[.5,-.2,-1],le:[.5,-.2,-1]},T=key(su,.02,{...E,hd:[4,0,0],ex:'calm',...bent(su)}),U=key(sd,.10,{sp:[16,0,0],hd:[2,0,0],re:[.5,.5,-1],le:[.5,.5,-1],ex:'grit',...bent(sd)});K.push([170,{y:-.12,sp:[10,0,0],ex:'calm'},'io'],[260,T,'o']);for(let i=0;i<R;i++){const v=(n<8?1:1-.45*i/R);K.push([190*v,U,'io'],[150*v,T,'io','rep'])}
  // the legs swing back and then forward
  K.push([210,key(su,.04,{...E,rt:[24,0,0],sp:[6,0,0],hd:[-14,0,0],ex:'grit',lf:[.02,su+.22,-.62,4,64],rf:[.02,su+.24,-.66,4,64]}),'io'],[210,key(su,.02,{...E,rt:[-36,0,0],sp:[-6,0,0],hd:[8,0,0],ex:'shout',lf:[.02,su+.66,.70,2,-24],rf:[.02,su+.64,.66,2,-24]}),'i2'])}
 else{const Hg=key(lo,.10,{sp:[-3,0,0],hd:[-16,0,0],ex:'calm'}),U=key(hi,.02,{sp:[-9,0,0],hd:[-10,0,0],ex:'grit'}),T=up?key(su,.10,{sp:[8,0,0],hd:[2,0,0],re:[.7,-.1,-1],le:[.7,-.1,-1],ex:'shout'}):0,M=up?key(hi+.16,-.10,{rt:[14,0,0],sp:[20,0,0],hd:[-6,0,0],re:[.9,.4,-.8],le:[.9,.4,-.8],ex:'grit'}):0;
  K.push([170,{y:-.15,sp:[12,0,0],hd:[-20,0,0],rh:[.10,-.30,-.10],lh:[.10,-.30,-.10],two:0,ex:'calm'},'io'],[190,key(lo+.05,.08,{hd:[-22,0,0],ex:'grit'}),'o'],[120,Hg,'io']);for(let i=0;i<R;i++){const v=n<8?1:1-.50*i/R;if(up)K.push([210,U,'io'],[150,M,'l'],[190,T,'o','rep'],...i<R-1?[[230,U,'io'],[150,Hg,'io']]:[[380,{...T,ex:'fight'},'io']]);else K.push([210*v,U,'io','rep'],...i<R-1?[[150*v,Hg,'io']]:[[90,U,'l']])}
  if(!up){const sw=(z,q)=>key(lo+.03,z,q);K.push([190,sw(.02,{rt:[20,0,0],sp:[10,0,0],hd:[-20,0,0],lf:[.02,lo+.16,-.52,4,52],rf:[.02,lo+.16,-.56,4,52],ex:'grit'}),'io'],[190,sw(.06,{rt:[-34,0,0],sp:[-10,0,0],hd:[4,0,0],lf:[.02,lo+.62,.66,2,-20],rf:[.02,lo+.60,.62,2,-20],ex:'shout'}),'i2'])}}
 K.push([10,K[K.length-1][1],'l','go']);
 // on a phone there is no room beside the bar: the number stands above it, and where the body itself rises above the bar, at the edge of the screen
 let c=0;const nx=D.mob&&!dip&&!up?V3(X0,BY+.46*H,0):V3(X0+d*(D.mob||low?1.5:1.2),BY+(dip?.40:-.42)*H,.2),sp=1/(D.tk||1);await new Promise(r=>{per.play(K,{sp,hold:1,on:e=>{if(e==='rep'){c++;const q=c/R,L=c===R;count(D,nx,round(n*q),q);rip(D,X0,0,.35+.3*q);S.sd(L?'perfect':'swing');if(L){S.burst(nx,'#ffffff',1.2,D.c);S.quake(.3);lead(D,((dip?430:up?390:480)+210)/sp)}}else if(e==='go')r()}}).then(r)});
 const y0=per.cur.y*sy;S.tw(260,k=>G.position.y=-2.8*H*k,'i').then(()=>D.drop(G));g.position.x=X0+d*.35;await kick(D,max(.35,y0+.2))}finally{per.bare=0;g.position.y=0}}
async function pushups(D){const{S,A,B,p,d,V3,mix}=D,per=A.per,g=A.g,n=max(1,round(p.n||10)),hold=p.k==='hold',sq=p.k==='squat',k0=A.k;await D.cut('raise',{show:0});per.bare=1;const X0=A.home.x;try{
 S.to('p',{p:V3(X0+d*(sq?.62:.30),sq?.62:.40,0),r:sq?1.50:D.mob?1.30:1.36,yaw:d*(D.mob?34:26),pit:sq?8:9,k:4});
 // the hands stay under the shoulders, the elbows go back
 const J=per.b.J,LA=armL(per,'R'),fist={rg:1,lg:1,rb:[-1,0,0],lb:[-1,0,0]};let hx=X0+d*.46*k0,T,U,K=[];const down={y:-.34,two:0,rt:[34,0,0],sp:[24,0,0],hd:[-10,0,0],rh:[.12,-.42,.22],lh:[.12,-.42,.22],lf:[.02,0,.02,8,30],rf:[.02,0,-.30,8,50],ex:'calm'};
 if(sq){T={y:0,two:0,rh:[.10,-.20,.42],lh:[.10,-.20,.42],rg:1,lg:1,ex:'grit'};U={y:-.42,two:0,rt:[22,0,0],sp:[16,0,0],hd:[-10,0,0],rh:[.06,-.10,.48],lh:[.06,-.10,.48],rg:1,lg:1,lf:[.10,0,.06,18,0],rf:[.10,0,.06,18,0],ex:'grit'}}
 else{const w=.25*k0,hand=(k,x,y)=>{k.rh=reach(per,k,'R',[x,y,w]);k.lh=reach(per,k,'L',[x,y,-w]);return k},F=dst(J['farm.R'],J['hand.R']);if(hold){const h=LA-F+.045;T=plank(per,h,{...fist,hd:[40,0,0],re:[.25,-1,-.12],le:[.25,-1,-.12],ex:'grit'});hx=jnt(per,'uarm.R')[0];hand(T,hx+d*F*.96*k0,.055*k0);U=plank(per,h-.05,{...fist,hd:[34,0,0],re:[.25,-1,-.12],le:[.25,-1,-.12],ex:'shout'});hand(U,hx+d*F*.96*k0,.055*k0)}
  else{const q={...fist,hd:[44,0,0],re:[.9,.25,-.7],le:[.9,.25,-.7],ex:'grit'};T=plank(per,LA*.965+.07,q);hx=jnt(per,'uarm.R')[0];hand(T,hx,.07*k0);U=plank(per,.235*A.h/1.74,{...q,hd:[52,0,0],re:[.9,.8,-.7],le:[.9,.8,-.7]});hand(U,hx,.07*k0)}}
 const R=hold?0:min(n,n<8?n:9);
 if(!sq)K.push([190,down,'io'],[230,T,'io','down']);else K.push([160,T,'io']);
 if(hold)K.push([960,T,'l','last'],[320,U,'io','go']);else{for(let i=0;i<R;i++){const v=n<8?1:1-.52*i/R;K.push([(sq?170:190)*v,U,'io'],[(sq?140:150)*v,T,'o','rep'])}K.push([200,U,'io'],[110,sq?{...T,y:.55,lf:[.06,.62,-.10,10,40],rf:[.06,.55,-.16,10,46],ex:'shout'}:T,'o','go'])}
 let c=0,on=1;const sp=1/(D.tk||1),nx=V3(X0+d*(sq?1.05:D.mob?.92:1.18),sq?1.45:1.12,.2);
 if(hold)(async()=>{const m=13;await S.wait(300/sp);for(let i=1;i<=m&&on;i++){const s=round(n*60*i/m),q=i/m;count(D,nx,Math.floor(s/60)+':'+String(s%60).padStart(2,'0'),q,i===m?.05:.17);if(i%3===0)rip(D,X0+d*.2,0,.5);if(i===m)S.sd('perfect');await S.wait(80/sp)}})();
 await new Promise(r=>{per.play(K,{sp,hold:1,on:e=>{if(e==='rep'){c++;const q=c/R,L=c===R;count(D,nx,round(n*q),q);S.sd(L?'perfect':sq?'punch':'swing');rip(D,sq?X0:hx,0,.35+.5*q);if(L){S.burst(nx,'#ffffff',1.2,D.c);lead(D,(sq?310:310)/sp+(sq?270:0)+390)}}else if(e==='down'){rip(D,hx,0,.6);S.sd('punch')}else if(e==='last')lead(D,320/sp+390);else if(e==='go')r()}}).then(r)});on=0;
 // the last one goes through the whole sea
 if(sq){const Z={y:-.40,two:0,rt:[24,0,0],sp:[18,0,0],rh:[.20,-.10,.10],lh:[.20,-.10,.10],lf:[.12,0,.06,20,0],rf:[.12,0,.06,20,0],ex:'shout'};per.play([[150,{y:.55,two:0,lf:[.06,.62,-.10,10,40],rf:[.06,.55,-.16,10,46],ex:'shout'},'l'],[130,Z,'i2'],[900,Z,'l'],[260,null,'io']]);await S.wait(270)}else per.play([[70,{...U,ex:'shout'},'i2'],[640,{...U,ex:'shout'},'l'],[240,{...down,ex:'fight'},'io'],[260,null,'io']]);
 uncount(D);S.sd('boom');S.quake(.7);const s0=sq?X0:hx;S.drops&&S.drops({x:s0,y:.05,z:0},12,1.1);S.to('duel',{k:5,zoom:.95,pit:5});rip(D,s0,0,1);for(let i=1;i<=6;i++)S.wait(i*48).then(()=>{const x=mix(s0,B.x,i/6.4);rip(D,x,0,1);S.drops&&S.drops({x,y:.02,z:0},7,.7+.12*i)});await S.wait(330);
 // and rises under the foe as a pillar
 const r=D.ray().col('#5fb4ec','#f2fbff'),b=B.feet();b.y=-.05;S.sd('splash');S.splash&&S.splash(B.x,0,1.7);S.tw(150,k=>r.a(.96).set(b,V3(B.x,.1+2.9*k,0),.30+.16*k,.46+.16*k),'o');await S.wait(60);D.hit({big:1,push:.1,imp:100,impC:'#e8f8ff',stop:130});S.quake(1);const fly=B.beast?S.wait(560):D.toss(1.35,1);S.drops&&S.drops({x:B.x,y:1.6,z:0},18,1.5);for(let i=0;i<6;i++)S.wait(i*60).then(()=>S.drops&&S.drops({x:B.x,y:2.4,z:0},7,1.2));await S.tw(360,k=>r.set(b,V3(B.x,3.0-.2*k,0),.46+.03*sin(k*40),.62+.05*sin(k*34)));await S.tw(230,k=>r.a(.96*(1-k*.4)).set(b,V3(B.x,2.8*(1-k),0),.46*(1-.3*k),.62));r.off();rip(D,B.x,0,1);await fly;rip(D,B.x,0,.9);S.dust(B.feet(),6,1);await D.wait(150)}finally{per.bare=0;g.position.y=0}}
// what has been said aloud flies by itself
async function words(D){const{S,A,B,p,d,V3,mix,rnd}=D,W=WORDS[p.l]||WORDS.uk,n=max(1,D.n);await D.cut('raise',{show:0});S.to('duel',{k:4,zoom:1.0});const ex=A.per.ex0;A.per.ex0='shout';try{await D.run(n,300,async(j,hit)=>{const h=A.at('head'),a=V3(h.x+d*.42,h.y-.02,.2),q=V3().copy(a),L=j===n-1;A.play(['castf','throw','toss','castu'][j%4],{sp:1.55});S.sd(j%2?'power':'title');const s=(S.w<560?25:42)*(1+.16*j),w=j%2?1:-1,T=L?430:360;S.shock(a,'#ffffff',1.3,.35,{rx:0,ry:d*PI/2});S.num(()=>q.clone(),W[(j+(D.o.i|0))%W.length],{s,life:T/1000+.06,vy:0,vx:0,c:'#ffffff',c2:D.c,o:'#10245a',big:1,r:-.05*w});let e=0;await S.tw(T,k=>{const b=B.at('chest');q.set(mix(a.x,b.x,k),mix(a.y,b.y,k)+.34*w*sin(k*PI),.2);if(++e%4===0){rip(D,q.x,0,.22);S.sprite(1,{x:q.x,y:q.y,z:.1,vx:rnd(-.4,.4),vy:rnd(-.3,.6),s0:.16,s1:.05,r:rnd(6),i:6,c:D.any(['#ffffff',D.c,'#fff3a0']),a:1,life:.45,fo:.5})}},'i2');S.burst(q,'#ffffff',L?1.7:1,D.c);S.chips(q,'#ffffff',L?12:6);S.chips(q,D.c,L?12:6);hit(L?{big:1,push:.42,imp:90,impC:'#eaf6ff'}:{});rip(D,B.x,0,.6)});await D.wait(260)}finally{A.per.ex0=ex}}
// numbers that grow: every candle is higher, the last one lifts the foe
async function chart(D){const{S,A,B,p,d,V3,mix,rnd}=D;await D.cut('castu',{show:0});A.play('castu',{sp:.9,hold:1});D.wide({yaw:d*(D.mob?20:10),pit:3,m:D.mob?1.02:1.0,dy:.45});const N=7,HH=[.50,.74,.60,.98,.84,1.22,2.05],UP=[1,1,0,1,0,1,1],x0=A.x+d*.72,tops=[];let last=null;
 for(let i=0;i<N;i++){const L=i===N-1,x=mix(x0,B.x,i/(N-1)),z=L?0:-.30,g=D.mk(1,{p:'cndl',c:UP[i]?'#2fd07a':'#ff5a72',raw:1,at:V3(x,-.02,z)}),h=HH[i];g.scale.set(L?1.5:1,.001,L?1.5:1);rip(D,x,z,L?1:.45);S.sd(L?'boom':UP[i]?'perfect':'swing');const up=S.tw(L?170:200,k=>g.scale.y=max(.001,h*k),'b'),top=V3(x,h+.05,z);tops.push(top);if(last){const r=D.ray().col('#ffe27a','#ffffff'),a=last;S.tw(150,k=>r.a(1).set(a,V3(mix(a.x,top.x,k),mix(a.y,top.y,k),mix(a.z,top.z,k)),.030,.030))}last=top;
  if(L){D.hit({big:1,push:.08,imp:90,impC:'#eafff2'});S.quake(.9);S.drops&&S.drops({x:B.x,y:.2,z:0},16,1.5);const f=B.beast?S.wait(560):D.toss(1.5,1);D.word(V3(B.x-d*.2,2.7,.2),'РІСТ!',{s:S.w<560?32:52,c2:'#5ff0a0',life:1});await up;await S.wait(240);
   // the line itself comes down from above
   if(D.left()>0){const r=D.ray().col('#ffe27a','#ffffff'),q=V3(B.x-d*1.0,3.1,.1);S.sd('power');await S.tw(170,k=>r.a(1).set(last,V3(mix(last.x,q.x,k),mix(last.y,q.y,k),.1),.035,.05),'o');const r2=D.ray().col('#ffe27a','#ffffff');await f;await S.tw(110,k=>{const e=B.at('chest');r2.a(1).set(q,V3(mix(q.x,e.x,k),mix(q.y,e.y,k),mix(q.z,e.z,k)),.05,.09)},'i');D.hit({big:1,push:.34,imp:80,impC:'#fff6d0'});S.burst(B.at('chest'),'#ffffff',1.6,'#ffe27a');await S.wait(150);r.off();r2.off()}else await f}else await S.wait(105)}
 await D.wait(180)}

/* ---------- how it begins ---------- */
async function enter(S,A,B,o){const{V3,rnd}=X,W=S.W,mob=S.mob,H=SELF.H,Y=S.yaw0;const ready=()=>{S.free=0;S.dy0=dyF(S);A.mi=B.mi=null;B.g.visible=true;B.g.scale.x=-B.k;B.g.position.set(B.home.x,0,B.home.z);B.g.rotation.y=B.dir*PI/2;B.tone=.24;A.g.position.set(A.home.x,0,A.home.z);A.g.rotation.y=A.dir*PI/2;A.per.look=null;for(const g of[...S.lan.A,...S.lan.B]){g.visible=true;if(g.scale.x<g.s*.9)g.scale.setScalar(g.s)}};
 FIGHT.SHOW.ext(S);if(S.reduce){ready();S.title(o.name||'',{y:.2});await S.wait(500);return}
 const big=q=>S.title(o.title||'',{y:mob?.74:.76,s:mob?40:70,life:2.2,vy:0,c:'#ffffff',c2:'#8fc8ff',o:'#101a48',...q}),sum=q=>o.sum&&S.title(o.sum,{y:mob?.81:.88,s:mob?19:28,life:2.1,vy:0,c:'#dff0ff',c2:'#dff0ff',big:0,...q});
 // the water rises and he stands on it, with the sun behind him and his face to the one who looks
 const rise=async()=>{S.dy0=0;S.to('B',{a:B,z:'full',yaw:Y-3,pit:1,cut:1,k:3.4,zoom:mob?1.2:1.34,dy:-.12});for(let i=0;i<3;i++){W.rip(B.home.x,0,.5+.2*i);S.sd('mist');await S.wait(130)}
  B.mi=null;B.refl=1;B.g.position.set(B.home.x,-9,B.home.z);B.g.visible=true;B.g.scale.x=-B.k;B.g.rotation.y=Y*PI/180;B.tone=.95;S.splash(B.home.x,0,1.5);S.quake(.5);B.play('raise',{sp:.62});S.tw(1500,k=>B.tone=.95-.71*k,'io');for(let i=0;i<7;i++)S.wait(i*80).then(()=>S.drops({x:B.home.x+rnd(-.3,.3),y:.1+i*.16,z:rnd(-.2,.2)},5,.8));await S.tw(720,k=>B.g.position.y=-(B.h+.12)*(1-k),'o');W.rip(B.home.x,0,1)};
 const go=async()=>{S.dy0=dyF(S);S.to('duel',{cut:1,zoom:1.12,k:4});S.shot.zoom=1;await light(S);S.L.fade();S.title(o.go||'ДО БОЮ!',{y:.36,s:mob?56:100,life:.95,vy:0,c:'#fff6d0',c2:'#ff7a1f',o:'#3a0a12'});S.quake(.5);S.splash(0,-1,.7);await S.wait(520)};
 try{S.white(1);B.g.visible=false;B.tone=0;
  // whoever has already seen all this meets him at once
  if(o.short){B.mi='no';S.free=0;await rise();big({life:1.3});sum({life:1.2});await S.wait(620);await B.turn(B.dir*PI/2,220);await go();return}
  B.mi='no';B.g.scale.x=B.k;A.g.position.x=A.home.x-3.0;S.dy0=0;
  // an empty sea, then steps that leave rings
  S.to('p',{p:V3(A.home.x+(mob?0:.5),-.05,0),r:mob?1.5:2.12,yaw:Y-7,pit:6,cut:1,k:1.4});S.title('ДЗЕРКАЛЬНЕ МОРЕ',{x:mob?.5:.71,y:mob?.885:.76,s:mob?34:46,life:1.75,vy:0,c:'#fff3e0',c2:'#ffb39a',o:'#2a1450'});
  S.ticks.push(()=>{if(B.mi==='only'&&B.twin){B.g.visible=true;B.g.position.copy(A.g.position);B.g.rotation.y=A.g.rotation.y}});await S.wait(240);await A.go(A.home.x,0,{sp:1.8,run:0});await S.wait(180);
  // the reflection stays what it is, until it is not
  A.mi='no';B.mi='only';B.twin=1;B.g.visible=true;B.per.t=A.per.t;S.to('p',{p:V3(A.home.x+(mob?0:.15),mob?-.02:.05,0),r:mob?1.32:2.0,yaw:Y+(mob?-12:-2),pit:10,k:2.2});A.per.look=[0,30];await S.wait(560);
  B.play('wave',{sp:1.05});await S.wait(560);S.num(()=>{const h=A.at('head');return V3(h.x+.40,h.y+.10,h.z)},'?!',{s:mob?34:46,life:.9,vy:-6,vx:0,big:1,c:'#ffffff',c2:'#ffd98a',o:'#2a1450'});A.play('shrug',{sp:1.2});await S.wait(680);
  // it lets go of the feet and runs away under the water
  B.twin=0;A.per.look=[18,18];S.to('p',{p:V3(.1,-.30,0),r:mob?1.75:2.0,yaw:Y-2,pit:8,k:3.2});W.rip(A.x,0,.7);S.wait(420).then(()=>S.tw(260,k=>B.refl=1-k));await B.go(B.home.x,0,{sp:4.6,run:1});B.mi='no';B.g.visible=false;A.per.look=null;
  await rise();S.L.fade();big();sum();await S.wait(520);S.to('B',{a:B,z:'bust',yaw:Y-6,pit:1,k:2.8,zoom:1.12});S.L.fade();S.voice(B,'Я — це ти тиждень тому.',{life:1.8,c2:'#bfe0ff'});B.play('nod',{sp:.8});await S.wait(1380);B.turn(B.dir*PI/2,260);await S.wait(200);
  // a new reflection takes the empty place
  S.white(.6);A.mi=null;S.free=0;S.to('A',{a:A,z:'full',yaw:Y+4,pit:3,cut:1,k:2,zoom:mob?1.2:1.34,dy:-.14});W.rip(A.x,0,.9);S.lines(.4,600,'#ffffff',null,.42);A.play('taunt',{sp:1.15});S.L.fade();if(o.me)S.title(o.me,{y:mob?.74:.78,s:mob?36:60,life:1.05,c2:'#ffd98a',o:'#2a1450'});if(o.mine)S.title(o.mine,{y:mob?.81:.88,s:mob?19:28,life:1.0,c:'#fff2d0',c2:'#fff2d0',big:0});await S.wait(960);
  await go()}
 finally{ready()}}

/* ---------- how it ends ---------- */
// he becomes water again, and the rings run to the captain
// a person stands under the big words: the head is never behind them
const under=(S,x,q={})=>{const m=S.mob,W=S.w-S.pad.l-S.pad.r,H=S.h-S.pad.t-S.pad.b,v=q.v||(m?4.4:4.7),y=m?.28:.36;return{p:X.V3(x,1.84-v*(.5-y),0),r:v/2*min(1,W/H),yaw:S.yaw0-(m?5:9),pit:7,k:2.4,...q}};
async function melt(S,B,A){const{V3,rnd}=X,W=S.W;S.tw(700,k=>B.tone=.24+.76*k);await S.wait(320);S.sd('mist');for(let i=0;i<12;i++)S.wait(i*60).then(()=>{const p=B.at(['head','chest','root','foot.R'][i>>2]||'root');S.drops(p,9,.55);S.sparkle(p,'#bfe4ff',4,.25)});await S.fade(B,0,760,1);S.splash(B.x,B.z,1.1);const x0=B.x;for(let i=1;i<7;i++)S.wait(i*95).then(()=>W.rip(x0+(A.x-x0)*i/6.5,B.z*(1-i/6),.55));await S.wait(620)}
async function win(S,A,B,o){const{V3,rnd,pick}=X,mob=S.mob,W=S.W;S.sd('win');S.free=1;S.slow(.4,600);A.per.stop();B.play('lose',{sp:.95,hold:1});S.dust(B.feet(),6,1);await S.wait(900);S.ts=1;if(S.reduce){S.title('ТВІЙ ТИЖДЕНЬ СИЛЬНІШИЙ!',{y:.3});S.dawn=1;await S.wait(900);return}
 S.to('p',{p:()=>{const h=B.at('head');return V3(h.x-.05,max(.60,h.y-.26),h.z)},r:.86,yaw:-28,pit:5,k:3});S.voice(B,'Оце вже не я. Іди далі.',{life:2.2,c2:'#bfe0ff',s:mob?21:28});await S.wait(1500);B.per.stop();B.per.blend(260);await S.wait(260);B.play('nod',{sp:.9});await S.wait(500);await melt(S,B,A);
 // the reflection comes back whole, and this time it is glad
 S.dawn=1;for(const g of[...S.lan.A,...S.lan.B]){g.dead=1;S.tw(500,k=>g.scale.setScalar(max(.001,g.s*(1-k))))}
 A.mi='no';B.tone=0;B.mi='only';B.g.scale.x=B.k;B.g.position.copy(A.g.position);B.g.rotation.y=A.g.rotation.y;B.set(1);B.U.uDis.value=0;B.per.stop();B.g.visible=true;B.refl=1;W.rip(A.x,A.z,1);S.wait(220).then(()=>W.rip(A.x,A.z,.8));
 S.to('p',under(S,A.x));A.per.look=[0,26];await S.wait(620);B.play('wave',{sp:1.0});await S.wait(760);A.per.look=null;A.play('win',{sp:1.02});B.per.stop();B.play('win',{sp:1.02});
 // on a phone the great words take two lines, otherwise they would be small
 S.L.fade();const say2=o.same?['НЕ СЛАБШЕ,','НІЖ ТОДІ!']:['ТВІЙ ТИЖДЕНЬ','СИЛЬНІШИЙ!'],big={s:mob?40:76,life:2.7,vy:0,c:'#fff6c8',c2:'#ffb01f',o:'#5a1a10'};if(mob)say2.forEach((t,i)=>S.title(t,{...big,y:.092+.062*i,mute:i}));else S.title(say2.join(' '),{...big,y:.14});if(!o.same)S.title('на '+o.gap+' беллі',{y:mob?.215:.27,s:mob?20:30,life:2.5,vy:0,c:'#ffffff',c2:'#ffffff',big:0});
 for(let i=0;i<30;i++)S.wait(i*55).then(()=>S.sprite(1,{x:A.x+rnd(-2.2,2.2),y:rnd(.1,.6),z:A.z+rnd(-1.6,.8),vy:rnd(.6,1.5),vx:rnd(-.2,.2),s0:.05,s1:rnd(.10,.20),i:pick([5,6]),c:pick(['#ffe9a8','#ffd27a','#ffffff']),a:1,life:rnd(1.1,2),fo:.4}));await S.wait(2300)}
async function lose(S,A,B,o){const{V3}=X,mob=S.mob,W=S.W;S.sd('lose');S.free=1;if(S.reduce){S.title('ЩЕ НЕ ЦЬОГО РАЗУ',{y:.3});await S.wait(900);return}S.slow(.45,600);A.play('lose',{sp:1,hold:1});await S.wait(900);S.ts=1;
 // he does not laugh. he gives a hand
 S.to('duel',{k:2.2,pit:6});await B.go(A.x+.92,.02,{sp:1.7,run:0});B.g.rotation.y=-PI/2;const hand=[[340,{y:-.05,rt:[4,0,0],sp:[16,0,0],hd:[8,0,0],rh:[.06,-.18,.44],re:[.9,-.5,-.1],rb:[0,0,0],rg:.12,ex:'smile'},'io'],[2600,{y:-.05,rt:[4,0,0],sp:[17,0,0],hd:[8,0,0],rh:[.06,-.17,.45],re:[.9,-.5,-.1],rg:.12,ex:'smile'},'l'],[400,null,'io']];B.per.play(hand);
 S.to('p',{p:V3(A.x+.42,.92,0),r:.95,yaw:S.mob?24:14,pit:3,k:2.6});for(const[w,t]of[[420,'Поки що моя сила більша.'],[1680,'Приходь, коли обженеш.']])S.wait(w).then(()=>S.voice(B,t,{k:'vo',life:1.3,c2:'#bfe0ff',s:mob?21:28}));await S.wait(1500);A.per.stop();A.play('rise',{sp:.85});await S.wait(1100);S.to('p',under(S,A.x+.44,{k:4.2}));A.play('nod',{sp:.9});await S.wait(420);
 S.L.fade();S.title('ЩЕ НЕ ЦЬОГО РАЗУ',{y:mob?.13:.14,s:mob?40:70,life:2.6,vy:0,c:'#ffffff',c2:'#8fc0ff',o:'#141a48'});S.title('бракує '+o.gap+' беллі',{y:mob?.20:.26,s:mob?20:30,life:2.4,vy:0,c:'#e8f2ff',c2:'#e8f2ff',big:0});await S.wait(900);await melt(S,B,A);S.free=0;await S.wait(500)}
return{place:S=>{stage0();return place(S)},begin,enter,spend,shatter,win,lose}})();
