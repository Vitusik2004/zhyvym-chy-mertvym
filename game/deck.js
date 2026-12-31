// ===== DECK: the life of the crew on board (needs HU and KIT) =====
// Everyone has a place, a craft and habits of their own. Friends visit each other, and whoever a real deed has inspired comes to the captain with joy.
const DECK=(()=>{'use strict';
let T=null,K=null,P3=null,P=null;
const {PI,sin,cos,abs,min,max,floor,hypot}=Math,TAU=PI*2,DG=PI/180;
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},wrap=a=>{a=(a+PI)%TAU;return a<0?a+PI:a-PI};
const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=L=>L[floor(Math.random()*L.length)],damp=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt);
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const WOOD='#a9683a',WOOD2='#c48a55',DARK='#5a3a24',IRON='#3a3d4c',BRASS='#e0a83a',CREAM='#f3e6cc',RED='#d9483b';

/* ---------- where one can walk: +x is the left side, +z the bow ---------- */
const NODE={a0:[1.6,2.3,-2.2],a5:[1.6,2.3,-.28],a1:[1.6,2.3,.6],a2:[1.55,2.3,3.4],a3:[1.45,2.3,5.5],b0:[-1.5,2.3,-2.2],b1:[-1.5,2.3,.6],b2:[-1.5,2.3,3.4],b3:[-1.12,2.3,5.1],
 sb:[2.72,2.3,-2.6],st:[2.72,4.5,-5.2],q1:[2.62,4.5,-6.1],q2:[1.62,4.5,-6.1],q5:[1.2,4.5,-6.78],q3:[-.3,4.5,-6.8],q6:[.20,4.5,-7.95],q7:[-.14,4.5,-8.82],q4:[-1.0,4.5,-9.0],
 fb:[.6,2.3,5.95],ft:[.6,3.35,7.5],f1:[1.0,3.35,8.2],f2:[1.75,3.35,7.62],fm:[0,3.35,8.76],g1:[-.9,3.35,8.5]};
const EDGE='a0-a5 a5-a1 a1-a2 a2-a3 b0-b1 b1-b2 b2-b3 a0-b0 a1-b1 a3-b3 a0-sb sb-st st-q1 q1-q2 q2-q5 q5-q3 q3-q6 q6-q7 q7-q4 a3-fb b3-fb fb-ft ft-f1 ft-f2 f1-fm fm-g1'.split(' ').map(e=>e.split('-'));
function way(a,b){const D={[a]:0},F={},Q=new Set(Object.keys(NODE));while(Q.size){let u=null;for(const n of Q)if(D[n]!==undefined&&(u===null||D[n]<D[u]))u=n;if(u===null||u===b)break;Q.delete(u);for(const[x,y]of EDGE){const v=x===u?y:y===u?x:null;if(!v||!Q.has(v))continue;const d=D[u]+dist(NODE[u],NODE[v]);if(D[v]===undefined||d<D[v]){D[v]=d;F[v]=u}}}
 const L=[b];while(L[0]!==a&&F[L[0]])L.unshift(F[L[0]]);return L.map(n=>NODE[n])}
// a place beside the captain, a place at the rail for everyone who wants to look at the sea
const CAP={at:[2.93,4.5,-8.80],via:'q1',door:[2.55,4.5,-7.05]},RAIL=[{at:[3.2,2.3,3.15],via:'a2',yaw:PI/2},{at:[-3.2,2.3,3.2],via:'b2',yaw:-PI/2},{at:[2.62,3.35,7.98],via:'f2',yaw:PI/2-.4}];
// what the captain's own deeds have left on board serves the whole crew (game/trace.js): the bar and the shelf
const BAR={at:[2.68,2.3,2.17],via:'a2',door:[2.68,2.3,3.02],y:4.60,z:2.02},SHELF={at:[2.30,2.3,-.28],via:'a5',x:2.52,z:.34,read:[1.70,2.3,.12]};
// how many times each of them can pull up, and who likes to read
const PULLS={taras:8,vereta:6,yarema:6,bruno:4,nika:4,luka:4,marta:3,orest:3,illia:2,arystarkh:.5},READS=['luka','arystarkh','nika','illia','orest','vereta','bruno','marta'];

/* ---------- moves ---------- */
// [ms, changes of the pose, easing, event]. Hands: [out, up, forward] from the own shoulder
const MV={
 taste:[[480,{sp:[2,-6,0],hd:[4,-6,0],rh:[.17,-.20,.40],rb:[-.35,.30,-.30],ex:'calm'},'io'],[520,{sp:[-2,-6,0],hd:[-9,-5,0],rh:[.16,-.17,.38],rb:[-.35,.34,-.28],ex:'blink'},'io','sip'],[360,{sp:[-2,-6,0],hd:[-9,-5,0],rh:[.16,-.17,.38],rb:[-.35,.34,-.28],ex:'blink'},'l'],[260,{hd:[8,-2,0],rh:[.14,-.22,.36],rb:[-.2,.9,.1],ex:'joy'},'io'],[260,{hd:[-4,-2,0],rh:[.14,-.22,.36],rb:[-.2,.9,.1],ex:'joy'},'io'],[420,null,'io']],
 land:[[260,{y:-.02,sp:[-4,6,0],hd:[-2,0,0],lh:[.02,.04,.50],le:[.9,-.6,0],lg:.1,rh:[.10,-.26,.26],rb:[-.2,.3,1],ex:'shout'},'b','land'],[900,{y:.0,sp:[-5,8,0],hd:[-2,0,0],lh:[.02,.06,.51],le:[.9,-.6,0],lg:.1,rh:[.10,-.26,.26],rb:[-.2,.3,1],ex:'joy'},'io'],[700,{y:-.02,sp:[-3,8,0],hd:[2,18,0],lh:[.04,.05,.50],le:[.9,-.6,0],lg:.1,rh:[.10,-.26,.26],rb:[-.2,.3,1],ex:'joy'},'io'],[420,null,'io']],
 clap:[[180,{rh:[-.06,-.14,.34],lh:[.02,-.14,.34],rp:-60,lp:-60,rg:.05,lg:.05,hd:[-4,0,0],ex:'joy'},'io'],...[0,1,2,3,4].flatMap(()=>[[90,{rh:[-.15,-.13,.33],lh:[-.15,-.13,.33],rp:-70,lp:-70,rg:.05,lg:.05,hd:[-2,0,0],ex:'joy'},'i2','clap'],[120,{rh:[-.03,-.12,.34],lh:[-.03,-.12,.34],rp:-70,lp:-70,rg:.05,lg:.05,hd:[-6,0,0],ex:'joy'},'o']]),[320,null,'io']],
 // the whole body dances: from one foot to the other, arms high
 dance:[[160,{y:-.08,rh:[.18,-.2,.2],lh:[.18,-.2,.2],rg:.8,lg:.8,ex:'joy'},'io'],...[0,1,2,3].flatMap(i=>{const q=i%2?1:-1;return[[190,{y:.03,x:q*.05,rt:[0,q*10,q*4],sp:[-6,q*8,q*7],hd:[-6,q*6,q*8],rh:[.20,q>0?.40:.22,.06],lh:[.20,q>0?.22:.40,.06],re:[1,-.3,0],le:[1,-.3,0],rg:.5,lg:.5,rf:[.05,q>0?.17:0,.04,16,q>0?20:0],lf:[.05,q>0?0:.17,.04,16,q>0?0:20],ex:'joy'},'o',i?undefined:'joy'],[130,{y:-.05,x:0,rt:[0,0,0],sp:[-2,0,0],hd:[-4,0,0],rh:[.20,.24,.08],lh:[.20,.24,.08],re:[1,-.3,0],le:[1,-.3,0],rg:.5,lg:.5,ex:'joy'},'i2']]}),[320,null,'io']],
 // a thing held high and shaken
 raise:[[200,{y:-.08,sp:[6,0,0],rh:[.14,-.28,.2],rb:[-.1,.2,1],lh:[.10,-.24,.2],ex:'joy'},'io'],[210,{y:.07,sp:[-8,0,0],hd:[-9,0,4],rh:[.12,.42,.08],rb:[0,1,.05],lh:[.24,.02,.14],re:[1,-.2,0],lg:.7,rf:[.03,.09,-.02,14,26],lf:[.03,.08,.02,14,26],ex:'joy'},'o','joy'],[150,{y:-.03,sp:[-5,0,0],hd:[-6,0,2],rh:[.13,.38,.08],rb:[.4,.9,.05],lh:[.24,-.06,.14],re:[1,-.2,0],lg:.7,ex:'joy'},'i2'],...[-1,1,-1].map(q=>[170,{y:-.01,sp:[-5,0,q*3],hd:[-6,0,q*4],rh:[.13,.41,.08],rb:[q*.45,.9,.05],lh:[.24,-.02,.14],re:[1,-.2,0],lg:.7,ex:'joy'},'io']),[360,null,'io']],
 // both arms show their strength
 might:[[220,{y:-.10,sp:[8,0,0],rh:[.10,-.36,.16],lh:[.10,-.36,.16],rg:1,lg:1,ex:'grit'},'io'],[220,{y:.0,sp:[-9,0,0],hd:[-7,0,0],rh:[.30,.16,-.02],lh:[.30,.16,-.02],re:[1,.1,-.2],le:[1,.1,-.2],rg:1,lg:1,rf:[.08,0,-.02,20,0],lf:[.08,0,.02,20,0],ex:'shout'},'b','joy'],[620,{y:.0,sp:[-10,8,0],hd:[-7,10,0],rh:[.29,.18,-.02],lh:[.29,.18,-.02],re:[1,.1,-.2],le:[1,.1,-.2],rg:1,lg:1,rf:[.08,0,-.02,20,0],lf:[.08,0,.02,20,0],ex:'joy'},'io'],[520,{y:-.01,sp:[-10,-8,0],hd:[-7,-10,0],rh:[.30,.16,-.02],lh:[.30,.16,-.02],re:[1,.1,-.2],le:[1,.1,-.2],rg:1,lg:1,rf:[.08,0,-.02,20,0],lf:[.08,0,.02,20,0],ex:'joy'},'io'],[340,null,'io']],
 // quiet people are glad quietly: a hand on the heart and a bow
 heart:[[360,{sp:[2,-4,0],hd:[2,0,0],rh:[-.14,-.14,.17],rp:20,re:[.9,-.6,0],rg:.15,ex:'smile'},'io','joy'],[420,{rt:[8,0,0],sp:[14,-4,0],hd:[16,0,0],rh:[-.14,-.14,.17],rp:20,re:[.9,-.6,0],rg:.15,ex:'blink'},'io'],[360,{sp:[0,-4,0],hd:[-3,0,0],rh:[-.14,-.14,.17],rp:20,re:[.9,-.6,0],rg:.15,ex:'joy'},'io'],[520,{sp:[0,-4,0],hd:[-3,0,0],rh:[-.14,-.13,.17],rp:20,re:[.9,-.6,0],rg:.15,ex:'joy'},'l'],[340,null,'io']],
 // two fingers at the brow: the greeting of a scout
 salute:[[240,{y:-.02,sp:[-4,8,0],hd:[-2,0,3],rh:[-.03,.20,.18],rp:-20,re:[1,-.1,.1],rg:.1,ex:'smirk'},'b','joy'],[520,{y:-.02,sp:[-4,8,0],hd:[-2,0,3],rh:[-.03,.20,.18],rp:-20,re:[1,-.1,.1],rg:.1,ex:'smile'},'l'],[200,{y:.0,sp:[-5,2,0],hd:[-4,0,0],rh:[.10,.22,.42],rp:-20,re:[1,-.3,.1],rg:.1,ex:'joy'},'o'],[420,{y:.0,sp:[-5,2,0],hd:[-4,0,0],rh:[.12,.20,.42],rp:-20,re:[1,-.3,.1],rg:.1,ex:'joy'},'l'],[340,null,'io']],
 hat:[[320,{rh:[-.10,.36,.10],re:[1,.1,0],rg:.6,hd:[6,0,0],ex:'smile'},'io'],[260,{rt:[6,0,0],sp:[10,0,0],hd:[14,0,0],rh:[.02,.30,.32],re:[1,.0,0],rg:.6,ex:'joy'},'io','joy'],[420,{rt:[6,0,0],sp:[10,0,0],hd:[12,0,0],rh:[.03,.30,.32],re:[1,.0,0],rg:.6,ex:'joy'},'l'],[300,{hd:[2,0,0],rh:[-.10,.36,.10],re:[1,.1,0],rg:.6,ex:'joy'},'io'],[340,null,'io']],
 laugh:[[200,{sp:[-8,0,0],hd:[-12,0,0],rh:[.12,-.34,.14],lh:[-.04,-.30,.22],ex:'joy'},'io'],...[0,1,2,3].map(i=>[130,{sp:[i%2?-10:-4,0,0],y:i%2?.0:-.02,hd:[i%2?-14:-8,0,0],rh:[.12,-.34,.14],lh:[-.04,-.30,.22],ex:'joy'},'io']),[320,null,'io']],
 // a high five: the friend strikes with the right hand, the captain answers with the left one
 five:[[280,{y:-.05,rt:[0,6,0],sp:[2,-20,0],hd:[-6,8,0],rh:[.20,.10,-.06],re:[1,-.4,-.3],rp:0,rg:.05,lh:[.12,-.30,.10],ex:'joy'},'io'],[130,{y:.02,rt:[0,-6,0],sp:[-3,14,0],hd:[-8,-4,0],rh:[-.02,.33,.36],re:[1,-.4,0],rp:0,rg:.0,lh:[.16,-.30,.02],rf:[.05,.03,-.05,18,18],ex:'joy'},'i2','five'],[260,{y:.0,sp:[-3,12,0],hd:[-8,-4,0],rh:[-.01,.31,.34],re:[1,-.4,0],rp:0,rg:.0,lh:[.16,-.30,.02],ex:'joy'},'o'],[340,null,'io']],
 fiveL:[[280,{sp:[0,10,0],hd:[-4,34,0],lh:[.30,.06,-.04],le:[.6,-1,0],lp:0,lg:.05,ex:'joy'},'io'],[130,{y:.02,sp:[-3,14,0],hd:[-6,40,0],lh:[.36,.33,.06],le:[.6,-1,0],lp:0,lg:.0,ex:'joy'},'i2'],[260,{sp:[-3,13,0],hd:[-6,40,0],lh:[.35,.31,.06],le:[.6,-1,0],lp:0,lg:.0,ex:'joy'},'o'],[340,null,'io']],
 // eating from a bowl: only the hands move, so one can sit or hold the wheel
 eat:[[360,{hd:[8,0,0],rh:[-.09,-.14,.32],rb:[0,1,.05],re:[1,-.5,0],rg:.45,ex:'smile'},'io'],[380,{hd:[-2,0,0],rh:[-.14,.07,.18],rb:[0,1,-.12],re:[1,-.4,0],rg:.45,ex:'blink'},'io','sip'],[620,{hd:[-13,0,0],rh:[-.14,.115,.165],rb:[0,.82,-.57],re:[1,-.3,0],rg:.45,ex:'blink'},'io'],[320,{hd:[4,0,0],rh:[-.08,-.16,.34],rb:[0,1,.05],re:[1,-.5,0],rg:.45,ex:'joy'},'io'],[300,{hd:[-6,0,0],rh:[-.08,-.16,.34],rb:[0,1,.05],re:[1,-.5,0],rg:.45,ex:'joy'},'io'],[340,null,'io']],
 give:[[340,{sp:[8,0,0],hd:[2,0,0],rh:[-.03,-.17,.46],re:[.9,-.7,0],rb:[0,1,.05],rg:.4,lh:[-.03,-.17,.46],le:[.9,-.7,0],lb:[0,1,.05],lg:.4,ex:'smile'},'io'],[420,{sp:[9,0,0],hd:[2,0,0],rh:[-.03,-.16,.48],re:[.9,-.7,0],rb:[0,1,.05],rg:.35,lh:[-.03,-.16,.48],le:[.9,-.7,0],lb:[0,1,.05],lg:.35,ex:'smile'},'l','give'],[360,null,'io']],
 nail:[[230,{sp:[4,-14,0],hd:[16,6,0],rh:[.12,.20,.16],rb:[.1,.8,-.5],re:[1,.1,-.1],ex:'calm'},'o'],[90,{sp:[14,4,0],hd:[18,6,0],rh:[-.02,-.24,.36],rb:[-.2,-.1,1],re:[1,-.2,-.1],ex:'grit'},'i2','hit'],[110,{sp:[13,3,0],hd:[18,6,0],rh:[-.02,-.18,.36],rb:[-.2,.2,1],re:[1,-.2,-.1],ex:'grit'},'o']],
 blow:[[360,{y:-.13,sp:[37,10,0],hd:[2,4,0],rh:[.14,-.40,.10],kn:.3,ex:'shock'},'io','blow'],[620,{y:-.13,sp:[37,-14,0],hd:[4,-6,0],rh:[.14,-.40,.10],kn:.3,ex:'shock'},'io','blow'],[260,{sp:[0,0,0],hd:[-6,0,0],rh:[.12,-.30,.16],ex:'smile'},'io'],[360,null,'io']],
 boom:[[80,{y:-.04,z:-.10,rt:[-10,0,0],sp:[-14,0,0],hd:[-12,8,0],rh:[.18,-.02,.22],lh:[.18,.02,.22],rg:.1,lg:.1,ex:'shock'},'x','puff'],[520,{y:-.04,z:-.10,rt:[-8,0,0],sp:[-12,0,0],hd:[-10,-6,0],rh:[.18,-.04,.22],lh:[.18,.0,.22],rg:.1,lg:.1,ex:'shock'},'l'],[260,{y:.03,sp:[-6,0,0],hd:[-8,0,0],rh:[.12,.36,.08],lh:[.12,.36,.08],re:[1,-.3,0],le:[1,-.3,0],rg:1,lg:1,ex:'joy'},'b'],[420,{y:-.01,sp:[-5,0,0],hd:[-6,0,0],rh:[.13,.34,.08],lh:[.13,.34,.08],re:[1,-.3,0],le:[1,-.3,0],rg:1,lg:1,ex:'joy'},'l'],[360,null,'io']],
 think:[[420,{sp:[4,0,0],hd:[8,-8,5],rh:[-.13,.06,.17],re:[.7,-1,.1],rp:-30,rg:.6,ex:'calm'},'io'],[1500,{sp:[4,0,0],hd:[6,8,-3],rh:[-.13,.06,.17],re:[.7,-1,.1],rp:-30,rg:.6,ex:'calm'},'io'],[260,{sp:[0,0,0],hd:[-6,0,0],rh:[-.02,.18,.22],re:[1,-.5,0],rp:-30,rg:.1,ex:'joy'},'b'],[420,null,'io']],
 page:[[260,{hd:[14,4,0],rh:[-.10,-.18,.36],rp:60,rg:.2},'io'],[260,{hd:[14,-6,0],rh:[.06,-.18,.34],rp:60,rg:.2},'io'],[260,null,'io']],
 look:[[360,{y:-.02,sp:[-3,10,0],hd:[-4,8,0],rh:[-.03,.20,.18],rp:-20,re:[1,-.1,.1],rg:.1,ex:'calm'},'io'],[1700,{y:-.02,sp:[-3,-10,0],hd:[-4,-14,0],rh:[-.03,.20,.18],rp:-20,re:[1,-.1,.1],rg:.1,ex:'calm'},'io'],[420,null,'io']]
};
// for those who sit: only the upper body moves
const seated=L=>L.map(k=>{if(!k[1])return k;const{x,y,z,rt,rf,lf,kn,...q}=k[1];return[k[0],q,...k.slice(2)]});
// the same with both hands
MV.eat2=MV.eat.map(k=>k[1]?[k[0],{...k[1],lh:k[1].rh,le:k[1].re,lb:k[1].rb,lg:k[1].rg},...k.slice(2)]:k);
// how each of them is glad
const JOY={marta:['raise','laugh'],luka:['raise','clap'],vereta:['salute','heart'],yarema:['might','raise'],sonya:['dance','clap'],orest:['clap','heart'],taras:['might','cheer'],illia:['dance','cheer'],zlata:['dance','wave'],bruno:['heart','might'],nika:['clap','salute'],arystarkh:['hat','clap']};

/* ---------- twelve corners ---------- */
// art: what stands on the deck; make: what moves there. Coordinates are those of the ship
const tr=(...a)=>K.tr(...a);
const CORNER={
 // the galley: a hearth right by the wheel, the black cauldron, a sack of vegetables, fresh bread
 marta:{at:[.60,4.5,-5.38],yaw:PI,via:'q3',door:[-.32,4.5,-5.42],guest:[-.34,4.5,-5.95],
  art(S){const x=.60,z=-6.06,y=4.5;S.box(x,y,z,1.0,.40,.78,'#8d7d78');for(let k=0;k<2;k++)for(let i=0;i<4;i++)S.box(x-.37+i*.25+(k?.06:-.02),y+.03+k*.19,z-.398,.23,.16,.03,i%2?'#a3918a':'#7d6d6a',{ow:.35});S.box(x,y+.05,z-.405,.50,.29,.05,'#2a2030');S.box(x,y+.07,z-.42,.40,.21,.05,'#ff9a2e',{mt:'glow',ow:.3});S.box(x,y+.40,z,1.08,.06,.84,'#5b5f72');
   S.a(P3.lathe([[.0001,0],[.20,.02],[.35,.15],[.40,.32],[.36,.46],[.33,.50],[.37,.54],[.38,.58],[.31,.58],[.30,.50],[.0001,.50]],20),'#2b2836',tr(x,y+.46,z),{mt:'metal'});S.a(P3.lathe([[.0001,.005],[.305,.005],[.305,0],[.0001,0]],18),'#e08a35',tr(x,y+.985,z),{ow:.3});for(let i=0;i<7;i++){const a=i*2.4,r=.06+.03*i;S.ball(x+sin(a)*r,y+.995,z+cos(a)*r,.034,['#ff7a2e','#6fbf4a','#ffe08a'][i%3],{n:6,m:4,ow:.4})}for(const q of[-1,1])S.tube(Array.from({length:9},(_,i)=>{const a=i/8*PI;return{p:[x+q*(.385+sin(a)*.075),y+.90-cos(a)*.07,z],rx:.016}}),IRON,{n:6,mt:'metal'});
   S.box(1.52,y,-5.36,.52,.48,.46,WOOD2);S.box(1.52,y+.48,-5.36,.60,.05,.54,DARK);S.a(P3.ball(.13,10,7,{y:.72}),'#d99a52',tr(1.44,y+.61,-5.40));S.a(P3.ball(.11,10,7,{y:.72}),'#e8ad66',tr(1.66,y+.60,-5.30));S.sack(-.78,y,-5.32,.23,'#d8c090');S.push(tr(-.78,y+.40,-5.32));S.tube([{p:[-.05,0,0],rx:.035},{p:[-.12,.22,.02],rx:.012}],'#ff8a3a',{n:6});S.tube([{p:[.04,0,.03],rx:.03},{p:[.08,.20,.05],rx:.01}],'#ff8a3a',{n:6});S.ball(.0,.05,-.07,.09,'#7cc25a',{n:8,m:6});S.pop()},
  make(c,D){const A=D.tool(c,'R',S=>{S.tube([{p:[0,-.12,0],rx:.013},{p:[0,.30,0],rx:.010},{p:[0,.60,0],rx:.012}],'#b98a55',{n:6});S.a(P3.lathe([[.0001,.570],[.036,.580],[.060,.612],[.066,.658],[.056,.658],[.046,.622],[.0001,.606]],12),'#8d95a8',null,{mt:'metal'});S.a(P3.lathe([[.0001,.640],[.054,.640],[.054,.636],[.0001,.636]].reverse(),10),'#e08a35',null,{ow:0})});
   return{tools:[A],act(dt){const[i]=D.phase(c,[c.sd?9:7,2.4]);const a=c.t*(c.joy?4.2:3.1);if(i===1&&c.once('taste'))c.p.play(MV.taste);
     return P({y:-.02,rt:[2,0,0],sp:[10+sin(a)*1.5,-8+cos(a)*3,0],hd:[15,-5+sin(a*.5)*4,0],rh:[-.03+cos(a)*.055,-.215+sin(a)*.012,.35+sin(a)*.055],rb:[cos(a)*.10,-.86,.50+sin(a)*.10],re:[1,-.35,-.2],rg:1,lh:[.13,-.36,.03],le:[1,-.1,-.45],lg:.5,lp:30,rf:[.06,0,-.02,18,0],lf:[.06,0,.02,18,0]})},
    fx(){D.steam([.60,5.54,-6.06],c.mode==='work'?1:.5,.20);D.fire([.60,4.70,-6.56],1)}}}},

 // a spyglass, a basket of maps and the whole horizon
 luka:{at:[3.22,4.5,-6.72],yaw:.62,via:'q1',guest:[2.55,4.5,-7.25],
  art(S){const x=3.12,z=-5.72,y=4.5;S.a(P3.lathe([[.0001,0],[.17,0],[.21,.40],[.18,.40],[.15,.05],[.0001,.05]],12),'#b98a55',tr(x,y,z));for(const t of[.1,.22,.34])S.a(P3.lathe([[.175+t*.09,t],[.195+t*.09,t],[.195+t*.09,t+.035],[.175+t*.09,t+.035]],12),'#8a5a34',tr(x,y,z),{ow:.4});
   for(let i=0;i<5;i++){const a=i*1.26,q=[sin(a)*.09,cos(a)*.09];S.tube([{p:[x+q[0]*.6,y+.08,z+q[1]*.6],rx:.036},{p:[x+q[0]*1.7,y+.66+.07*(i%3),z+q[1]*1.7],rx:.036}],['#f3e4bd','#e8d2a0','#fff2d2'][i%3],{n:8});S.tube([{p:[x+q[0]*1.25,y+.37,z+q[1]*1.25],rx:.040},{p:[x+q[0]*1.32,y+.42,z+q[1]*1.32],rx:.040}],i%2?RED:'#3f6fb0',{n:8,ow:.4})}},
  make(c,D){const g=D.tool(c,'R',S=>{const L=[[-.20,-.02,.024,'#5a3420'],[-.03,.20,.030,BRASS],[.18,.40,.036,'#5a3420'],[.38,.56,.043,BRASS]];for(const[a,b,r,k]of L)S.tube([{p:[0,a,0],rx:r},{p:[0,b,0],rx:r}],k,{n:10,mt:k===BRASS?'metal':undefined});for(const y of[-.02,.19,.39,.55])S.tube([{p:[0,y,0],rx:.046-.008*(y<.1)},{p:[0,y+.022,0],rx:.046-.008*(y<.1)}],'#ffd76a',{n:10,mt:'metal',ow:.5});S.a(P3.ball(.036,9,6,{y:.4}),'#bfeaf6',tr(0,.575,0),{mt:'glass',ow:.3})});
   return{tools:[g],keep:1,act(dt){const[i,k]=D.phase(c,[c.sd?8:11,3.4]),q=D.aim();const b=q===null?.62+sin(c.t*.21)*.75:cl(wrap(q.a),-1.25,2.0)+sin(c.t*.5)*.10;c.ty=b;
     if(q&&q.near&&c.seen!==q.key&&!c.p.q){c.seen=q.key;c.p.play(MV.land,{on:()=>0})}
     return i?P({y:-.02,sp:[-2,4,0],hd:[-2,14*sin(k*PI*2),0],rh:[.06,-.27,.27],rb:[-.35,.25,1],re:[.9,-.6,-.2],rg:.9,lh:[.10,-.36,.05],le:[1,-.1,-.45],lg:.5,lf:[.03,0,.10,10,0],rf:[.06,0,-.10,30,0]}):P({...HU.ST.spy,rh:[-.115,.105,.185],lh:[-.125,.095,.40],rb:[-.10,.03,1],hd:[-1,5,-4]})},fx(){}}}},

 // knives fly at the target on the bow
 vereta:{at:[1.80,3.35,8.62],yaw:-.313,via:'f1',gvia:'f2',guest:[2.36,3.35,8.0],
  make(c,D){const C=[.74,4.62,11.90],st=D.part(S=>{const x=.74,y=3.35,z=11.92;for(const q of[-1,1])S.line([x+q*.42,y,z-.10],[x+q*.10,y+1.75,z+.06],.035,DARK);S.line([x,y,z+.50],[x,y+1.72,z+.08],.03,DARK)}),bd=D.part(S=>{const R=[[.46,'#f3e6cc'],[.37,RED],[.27,'#f3e6cc'],[.17,RED],[.075,'#ffd23f']];S.a(P3.lathe([[.0001,0],[.49,0],[.49,.09],[.0001,.09]],22),WOOD2,K.rx(PI/2));R.forEach(([r,k],i)=>S.a(P3.lathe([[.0001,-.012-i*.006],[r,-.012-i*.006],[r,.0],[.0001,0]].reverse(),22),k,K.rx(PI/2),{ow:i?0:.4,flat:true}))},.03);bd.position.set(...C);bd.rotation.x=-.05;
   const kn=[0,1,2,3,4].map(()=>{const g=HU.armProp({t:'dagger',c:'#eaf2ff',g:'#3a2a55',gc:'#8fa0d8'},1.25,{env:D.E,wind:0,shadow:false,om:.014});g.visible=false;D.put(g);return{g,s:0,a:[0,0,0],b:[0,0,0],t:0}}),hn=D.tool(c,'R',S=>{},1);const hk=HU.armProp({t:'dagger',c:'#eaf2ff',g:'#3a2a55',gc:'#8fa0d8'},1,{env:D.E,wind:0,shadow:false,om:.012});hn.add(hk);
   let n=0,w=1.2,sh=0,go=0;const v=new T.Vector3(),q0=new T.Quaternion(),up=new T.Vector3(0,1,0),dv=new T.Vector3();
   const toss=()=>{const k=kn[n%5];hk.visible=false;if(!k)return;D.hand(c,'R',v);k.a=[v.x,v.y,v.z];const r=rnd(.05,.26),a=rnd(TAU);k.b=[C[0]+sin(a)*r,C[1]+cos(a)*r,C[2]-.10];k.s=1;k.t=0;n++;w=n%5?rnd(1.2,2.4):1.6};
   return{tools:[hn],step(dt){/* nobody needs the target right in front of the eyes when looking from the bow */const e=D.eye,on=hypot(e.x-C[0],e.y-C[1],e.z-C[2])>6;st.visible=bd.visible=on;for(const k of kn)k.g.visible=on&&k.s>0;sh*=Math.exp(-dt*5);bd.rotation.z=sin(D.now*42)*.05*sh;bd.rotation.x=-.05-sh*.05;for(const k of kn)if(k.s===1){k.t=min(1,k.t+dt/.24);const u=k.t;k.g.position.set(mix(k.a[0],k.b[0],u),mix(k.a[1],k.b[1],u)+sin(u*PI)*.10,mix(k.a[2],k.b[2],u));dv.set(k.b[0]-k.a[0],k.b[1]-k.a[1],k.b[2]-k.a[2]).normalize();k.g.quaternion.setFromUnitVectors(up,dv);if(u<1&&!D.red)k.g.rotateX(-(1-u)*TAU*1.5);if(u>=1){k.s=2;k.g.translateY(-.10);sh=1;D.dust(k.b,'#d8b080',4)}}},
    act(dt){if(!c.p.q&&!go){w-=dt*(c.joy?1.5:1);if(n>0&&n%5===0&&w<0){go=1;D.fetch(c,[.98,3.35,10.95],()=>{for(const k of kn)k.s=0;hk.visible=true}).then(()=>{go=0;n=0;w=rnd(.8,1.6);hk.visible=true})}else if(w<0){hk.visible=true;w=9;c.p.play('throw',{sp:.9,on:e=>{if(e==='hit')toss()}}).then(()=>{if(n%5)hk.visible=true;w=min(w,2.4)})}}
     return P({y:-.04,rt:[0,-30,0],sp:[0,-22,0],hd:[2,-2,0],rh:[.12,-.18,.26],rb:[-.1,.9,.3],re:[.9,-.6,-.2],rg:.9,lh:[.08,-.40,.10],le:[.9,-.4,-.6],lg:.3,lf:[.03,0,.16,6,0],rf:[.08,0,-.14,40,0]})},fx(){}}}},

 // a bench, a plank, a hammer; shavings on the boards
 yarema:{at:[-2.66,2.3,2.16],yaw:PI,via:'b1',door:[-1.62,2.3,2.2],guest:[-1.62,2.3,1.5],off:['star'],
  art(S){const x=-2.62,y=2.3,z=1.46;for(const q of[-1,1])for(const e of[-1,1])S.line([x+q*.55+e*.02,y,z+e*.26],[x+q*.50,y+.80,z+e*.05],.035,DARK);for(const q of[-1,1])S.box(x+q*.50,y+.76,z,.10,.08,.56,DARK);S.box(x,y+.84,z,1.72,.07,.44,'#e0b070');S.box(x+.1,y+.91,z+.02,.95,.10,.20,'#c99452');for(let i=0;i<4;i++)S.cyl(x-.55+i*.09,y+.91,z-.14,.012,.012,.07,'#8d95a8',{n:5,mt:'metal',ow:.3});
   S.push(K.chain(tr(-3.18,y,2.62),K.rz(.16)));for(let i=0;i<4;i++)S.box(-.03+i*.055,0,-.05+i*.06,.045,1.55+.12*(i%2),.17,['#c99a62','#b98a55','#d8ac74','#a87c4a'][i]);S.pop();for(let i=0;i<9;i++){const a=i*2.4,r=.35+.09*i;S.tube(Array.from({length:7},(_,k)=>{const b=k*.9;return{p:[x+sin(a)*r+cos(b)*.05,y+.05+sin(b)*.045,z+.1+cos(a)*r*.55+k*.012],rx:.018,ry:.004}}),i%2?'#ffe2a8':'#f3cf8a',{n:4,ow:.5})}},
  make(c,D){const g=D.tool(c,'R',S=>{S.tube([{p:[0,-.12,0],rx:.016},{p:[0,.26,0],rx:.013}],'#8a5a34',{n:7});S.box(0,.25,0,.17,.075,.07,'#8d95a8',{mt:'metal'})});
   return{tools:[g],act(dt){const[i]=D.phase(c,[c.joy?5:6.5,2.2]);if(!c.p.q){if(i===1&&c.once('blow'))c.p.play(MV.blow,{on:()=>D.dust([-2.50+rnd(-.3,.3),3.30,1.42],'#ffe2a8',9)});else if(i===0)c.p.play(MV.nail,{sp:c.joy?1.25:1,on:e=>{if(e==='hit')D.dust([-2.50,3.32,1.46],'#ffe2a8',3)}})}
     return P({y:-.03,sp:[13,-2,0],hd:[18,4,0],rh:[-.01,-.16,.34],rb:[-.2,.4,1],re:[1,-.2,-.1],rg:1,lh:[.02,-.32,.34],le:[.9,-.4,-.4],lg:.5,rf:[.07,0,-.10,24,0],lf:[.05,0,.08,12,0]})},fx(){}}}},

 // a lute on the steps
 sonya:{at:[-.62,2.56,6.86],yaw:PI,via:'b3',door:[-.62,2.3,5.8],guest:[-.46,2.3,5.5],sit:1,
  art(S){},
  make(c,D){const g=D.part(S=>{S.a(P3.lathe([[.0001,-.21],[.10,-.19],[.165,-.09],[.155,.03],[.085,.14],[.035,.19],[.0001,.19]],16,{ez:.55}),'#d98a3f');S.box(0,-.17,.088,.20,.30,.012,'#f0c987',{b:.3,ow:.4});S.a(P3.lathe([[.0001,.0],[.042,.0],[.042,.006],[.0001,.006]],12),'#5a2a1c',K.chain(tr(0,-.02,.098),K.rx(PI/2)),{ow:0});S.box(0,.17,.055,.045,.42,.028,'#7a4326');S.push(K.chain(tr(0,.59,.05),K.rx(-.7)));S.box(0,0,0,.075,.13,.022,'#5a3420');for(const q of[-1,1])for(let i=0;i<2;i++)S.ball(q*.055,.03+i*.055,0,.013,'#fff0c8',{n:5,m:4,ow:.4});S.pop();for(let i=-1;i<2;i++)S.line([i*.012,-.14,.104],[i*.010,.58,.075],.0028,'#fff8e0',{n:3,ow:0})},.014);
   const ch=c.p.bones[HU.BI.chest],J=c.p.b.J.chest,U=c.p.b.U*10;g.matrixAutoUpdate=false;ch.add(g);const m=new T.Matrix4(),e=new T.Euler(),q=new T.Quaternion(),z0=new T.Vector3();const set=(a,x,y,z)=>{e.set(-.18,.10,a);q.setFromEuler(e);m.compose(z0.set(x*U,y*U,z*U),q,new T.Vector3(U,U,U));g.matrix.copy(m)};set(-1.12,-.02,-.02,.235);
   return{tools:[],keep:1,act(dt){const t=c.t*(c.joy?1.45:1),b=sin(t*7.2),h=floor(t/1.1)%4;return P({y:-.40,z:-.06,rt:[-4,0,0],sp:[8,-6+sin(t*1.8)*4,sin(t*1.8)*3],hd:[4+sin(t*3.6)*4,8+sin(t*.9)*8,sin(t*1.8)*7],rh:[-.08,-.30+b*.028,.27],re:[1,-.3,-.2],rp:30,rg:.5,lh:[.20+.03*sin(h*2.1),-.10+.035*sin(h*1.7),.27],le:[.7,-1,.1],lp:-30,lg:.75,rf:[.08,0,.34,14,0],lf:[.10,0+max(0,sin(t*7.2))*.0,.42,16,-6*max(0,sin(t*3.6))]})},
    fx(dt){D.notes(c,c.joy?1:.6)}}}},

 // bottles, herbs and a mortar
 orest:{at:[2.62,2.3,6.42],yaw:PI,via:'a3',door:[1.62,2.3,6.0],guest:[1.55,2.3,5.55],off:['coil'],
  art(S){const x=2.62,y=2.3,z=5.72;for(const q of[-1,1])for(const e of[-1,1])S.box(x+q*.44,y,z+e*.20,.07,.80,.07,DARK);S.box(x,y+.80,z,1.10,.06,.56,'#e8dcc4');S.a(P3.lathe([[.0001,0],[.09,.0],[.13,.12],[.10,.12],[.07,.04],[.0001,.04]],12),'#cfd6e4',tr(x+.02,y+.86,z+.02));const bt=(X,Z,c,h)=>{S.a(P3.lathe([[.0001,0],[.052,0],[.055,h*.55],[.020,h*.72],[.020,h],[.0001,h]],10),c,tr(X,y+.86,Z),{mt:'glass'});S.cyl(X,y+.86+h,Z,.022,.022,.03,'#8a5a30',{n:7,ow:.4})};bt(x+.42,z+.10,'#5fd08a',.24);bt(x+.30,z+.17,'#ff9a5a',.19);bt(x+.44,z-.10,'#7aa8ff',.17);bt(x-.40,z+.15,'#ffd84a',.21);
   for(let i=0;i<6;i++)S.tube([{p:[x-.36+i*.035,y+.87,z-.12],rx:.008},{p:[x-.40+i*.055,y+.93+.02*(i%2),z+.06],rx:.022,ry:.006}],i%2?'#5cb457':'#7cc25a',{n:4,ow:.4});S.line([3.28,y,5.34],[3.28,y+1.92,5.34],.035,DARK);S.line([3.30,y+1.80,5.34],[2.30,y+1.86,5.34],.028,DARK);for(let i=0;i<4;i++){const X=3.08-i*.23,h=y+1.80,c=['#5cb457','#8fbf4a','#4f9f62','#7cc25a'][i],l=.30+.07*(i%2);S.line([X,h,5.34],[X,h-.10,5.34],.010,'#e8d2a0',{n:4});for(let k=0;k<7;k++){const a=k*2.4+i,q=k?.085:0;S.tube([{p:[X,h-.09,5.34],rx:.012},{p:[X+sin(a)*q*.6,h-.09-l*.5,5.34+cos(a)*q*.6],rx:.026,ry:.012},{p:[X+sin(a)*q,h-.09-l,5.34+cos(a)*q],rx:.005}],k%2?c:KIT.lit(c,.2),{n:4,ow:.6});if(i%2&&k%2)S.ball(X+sin(a)*q,h-.10-l,5.34+cos(a)*q,.022,i===1?'#ffd84a':'#c98aff',{n:6,m:4,ow:.5})}}},
  make(c,D){const g=D.tool(c,'R',S=>{S.tube([{p:[0,-.10,0],rx:.018},{p:[0,.14,0],rx:.020},{p:[0,.17,0],rx:.026}],'#cfd6e4',{n:8})});
   return{tools:[g],act(dt){const[i]=D.phase(c,[7,2.6]),a=c.t*(c.joy?6:4.4);if(i===1&&c.once('sniff'))c.p.play(MV.think);return P({y:-.03,sp:[13,0,0],hd:[19,-2,0],rh:[-.12+cos(a)*.022,-.24,.33+sin(a)*.022],rb:[cos(a)*.12,-1,.10+sin(a)*.12],re:[1,-.4,-.2],rg:1,lh:[-.10,-.33,.33],le:[1,-.4,-.2],lg:.45,rf:[.05,0,-.03,14,0],lf:[.05,0,.03,14,0]})},fx(){}}}},

 // a sack that never gives up
 taras:{at:[-1.80,2.3,5.62],yaw:-PI/2,via:'b3',guest:[-1.35,2.3,4.95],
  art(S){const x=-3.28,y=2.3,z=5.62;S.box(x,y,z,.17,2.72,.17,DARK);S.box(x+.42,y+2.60,z,1.0,.13,.15,DARK);S.line([x+.05,y+1.95,z],[x+.52,y+2.60,z],.05,'#8a5434')},
  make(c,D){const g=D.part(S=>{S.line([0,0,0],[0,-.42,0],.012,'#8d95a8',{n:5,mt:'metal'});S.a(P3.lathe([[.0001,-.40],[.10,-.42],[.20,-.50],[.215,-.86],[.20,-1.32],[.10,-1.42],[.0001,-1.42]],14),'#b5543c');for(const h of[-.62,-1.14])S.a(P3.lathe([[.208,h-.03],[.224,h-.03],[.224,h+.03],[.208,h+.03]],14),'#f3e6cc',null,{ow:.4});for(const a of[0,1.6,3.2])S.line([0,-.30,0],[sin(a)*.13,-.46,cos(a)*.13],.010,'#5a3a24',{n:4})},.03);g.position.set(-2.66,4.88,5.62);let a=0,va=0,b=0,vb=0,w=.8,n=0;c.p.idle='fists';
   return{tools:[],step(dt){va+=(-a*9.5-va*.9)*dt;a+=va*dt;vb+=(-b*9.5-vb*.9)*dt;b+=vb*dt;g.rotation.set(b,0,a)},
    act(dt){if(!c.p.q&&(w-=dt*(c.joy?1.5:1))<0){n++;const m=n%7===0?'upper':n%3===0?'punch':'jab';w=n%7===0?2.2:n%3===0?.8:.12;c.p.play(m,{sp:1.05,dz:.62,on:e=>{if(e==='hit'){va-=m==='jab'?.9:1.9;vb+=rnd(-.5,.5);D.dust([-2.50,3.62,5.62],'#ffe9c0',m==='jab'?2:4)}}})}return'fists'},fx(){}}}},

 // flasks that hiss and sometimes pop
 illia:{at:[-1.42,3.35,9.72],yaw:PI,via:'g1',door:[-.62,3.35,9.0],guest:[-.62,3.35,9.02],
  art(S){const x=-1.46,y=3.35,z=9.02;for(const q of[-1,1])for(const e of[-1,1])S.box(x+q*.42,y,z+e*.18,.07,.78,.07,DARK);S.box(x,y+.78,z,1.04,.06,.52,'#b98a55');S.a(P3.lathe([[.0001,0],[.05,.0],[.05,.10],[.028,.12],[.0001,.12]],10),BRASS,tr(x-.05,y+.84,z),{mt:'metal'});S.a(P3.lathe([[.0001,.0],[.012,.02],[.0001,.09]],6),'#8fe0ff',tr(x-.05,y+.96,z),{mt:'glow',ow:0});for(let i=0;i<3;i++){const a=i*2.1;S.line([x-.05+sin(a)*.12,y+.84,z+cos(a)*.12],[x-.05+sin(a)*.09,y+1.08,z+cos(a)*.09],.010,IRON,{n:4})}
   S.a(P3.lathe([[.0001,0],[.10,.02],[.12,.10],[.08,.18],[.03,.23],[.03,.32],[.022,.32],[.0001,.30]],14),'#c98aff',tr(x-.05,y+1.08,z),{mt:'glass'});S.tube([{p:[x-.05,y+1.40,z],rx:.012},{p:[x+.10,y+1.48,z],rx:.012},{p:[x+.28,y+1.38,z],rx:.012},{p:[x+.34,y+1.05,z],rx:.010}],'#bfeaf6',{n:6,mt:'glass'});S.a(P3.lathe([[.0001,0],[.07,.0],[.06,.10],[.022,.16],[.022,.22],[.0001,.22]],10),'#7be08a',tr(x+.34,y+.84,z),{mt:'glass'});S.a(P3.lathe([[.0001,0],[.05,0],[.05,.13],[.02,.17],[.02,.22],[.0001,.22]],10),'#ff8fb0',tr(x-.40,y+.84,z+.08),{mt:'glass'})},
  make(c,D){const w=D.part(S=>{for(let i=0;i<8;i++){const a=i/8*TAU;S.box(sin(a)*.115,cos(a)*.115,0,.035,.05,.022,BRASS,{mid:1,rot:K.rz(-a),mt:'metal',ow:.5})}S.a(P3.lathe([[.045,-.012],[.10,-.012],[.10,.012],[.045,.012]],14),BRASS,K.rx(PI/2),{mt:'metal'})},.012);w.position.set(-1.86,4.36,9.00);const g=D.tool(c,'R',S=>{S.a(P3.lathe([[.0001,.13],[.014,.13],[.014,.07],[.048,.0],[.048,-.03],[.0001,-.035]].reverse(),12),'#ff8fb0',tr(.04,0,0),{mt:'glass'})});
   return{tools:[g],step(dt){w.rotation.z+=dt*(c.home?2.2:.4)},act(dt){const[i,k]=D.phase(c,[c.sd?8:10,3]);if(i===1&&c.once('boom'))c.p.play(MV.boom,{on:e=>{if(e==='puff')D.poof([-1.52,4.75,9.02],pick(['#ff9ad0','#8ff0a8','#c9a2ff','#ffd35a']))}});const p=ss(.55,.75,i?0:k);return P({y:-.02,sp:[10,-4,0],hd:[12,-4+sin(c.t*.8)*6,0],rh:[-.04,mix(-.12,-.02,p),.34],rb:[mix(-.1,-.9,p),mix(1,.25,p),.1],re:[1,-.3,-.1],rg:.8,lh:[.02,-.30,.33],le:[.9,-.4,-.4],lg:.4,rf:[.05,0,-.03,14,0],lf:[.05,0,.03,14,0]})},fx(dt){D.steam([-1.12,4.45,9.02],.25,.10)}}}},

 // the highest place of the ship and a kite of her own
 zlata:{at:[.10,20.22,-.42],yaw:.25,up:1,
  art(S){},
  make(c,D){const g=D.part(S=>{const A=[0,.62],B=[.44,.10],C=[0,-.70],E1=[-.44,.10],q=(a,b,d,k)=>S.a({V:[{p:[a[0],a[1],0]},{p:[b[0],b[1],0]},{p:[d[0],d[1],.0]}],F:[[0,1,2],[2,1,0]]},k,null,{ow:0});const O=[0,.10];q(A,B,O,'#ffd23f');q(B,C,O,'#ff7a4a');q(C,E1,O,'#ffd23f');q(E1,A,O,'#ff7a4a');S.line([0,.62,0],[0,-.70,0],.014,'#8a5a34',{n:4});S.line([-.44,.10,0],[.44,.10,0],.014,'#8a5a34',{n:4})},.012);
   const N=6,tail=Array.from({length:N},(_,i)=>{const t=D.part(S=>{for(const q of[-1,1])S.a({V:[{p:[0,0,0]},{p:[q*.15,.08,0]},{p:[q*.15,-.08,0]}],F:[[0,1,2],[2,1,0]]},i%2?'#fff3d6':'#7ad0ff',null,{ow:0})},.01);return t});
   const lg=new T.BufferGeometry(),la=new Float32Array(3*18);lg.setAttribute('position',new T.BufferAttribute(la,3).setUsage(T.DynamicDrawUsage));const lm=new T.LineBasicMaterial({color:0xfff6e0,transparent:true,opacity:.8}),ln=new T.Line(lg,lm);ln.frustumCulled=false;D.put(ln);D.kill.push(()=>{lg.dispose();lm.dispose()});const v=new T.Vector3();
   return{tools:[],step(dt){const t=D.now,w=D.red?.35:1,a=D.wa,d=[sin(a),cos(a)],x=.1+d[0]*4.6+sin(t*.7)*.7*w,y=23.0+sin(t*1.1)*.45*w,z=-.4+d[1]*4.6+cos(t*.6)*.7*w;g.position.set(x,y,z);g.rotation.set(-.35+sin(t*1.3)*.10*w,a+PI,sin(t*1.7)*.22*w);D.hand(c,'L',v);for(let i=0;i<18;i++){const u=i/17;la[i*3]=mix(v.x,x,u);la[i*3+1]=mix(v.y,y,u)-sin(u*PI)*.55;la[i*3+2]=mix(v.z,z,u)}lg.attributes.position.needsUpdate=true;
     tail.forEach((q,i)=>{const s=(i+1)*.30;q.position.set(x+d[0]*s*.55+sin(t*3.4-i*.8)*.13*w,y-.62-s*.72,z+d[1]*s*.55+cos(t*3.1-i*.8)*.10*w);q.rotation.set(0,a+PI+sin(t*3-i)*.4,sin(t*4-i)*.4*w)})},
    act(dt){const[i]=D.phase(c,[6,3]);if(i===1&&c.once('look'))c.p.play(pick([MV.look,'wave']));c.ty=D.wa*.5+sin(c.t*.3)*.6;return P({y:-.02,sp:[-6,6,0],hd:[-14+sin(c.t*.9)*5,10,0],rh:[.12,-.30,.22],re:[1,-.3,-.2],rg:.7,lh:[.02,-.02+sin(c.t*2.2)*.03,.38],le:[.9,-.6,-.1],lg:1})},fx(){}}}},

 // a chest beside the captain and a shield that shines
 bruno:{at:[-.92,4.5,-7.52],yaw:PI-.55,via:'q3',guest:[-.35,4.5,-6.85],sit:1,
  art(S){const x=-.98,y=4.5,z=-7.44;S.push(K.chain(tr(x,y,z),K.ry(-.55)));S.box(0,0,0,.92,.42,.56,WOOD);S.tube([{p:[-.46,.42,0],rx:.13,ry:.27},{p:[.46,.42,0],rx:.13,ry:.27}],'#b9783f',{n:12});for(const q of[-.34,.34])S.box(q,-.01,0,.09,.50,.59,BRASS,{mt:'metal'});S.pop()},
  make(c,D){const g=D.part(S=>{S.a(P3.lathe([[.0001,.05],[.16,.045],[.33,.015],[.36,-.01],[.33,-.02],[.0001,.0]],24),'#8a5230',K.rx(PI/2));S.a(P3.lathe([[.31,.03],[.345,.02],[.365,-.01],[.33,-.02]],24),BRASS,K.rx(PI/2),{mt:'metal'});S.a(P3.ball(.095,12,8,{z:.7}),'#ffb52e',tr(0,0,.05),{mt:'glow'});for(let i=0;i<6;i++){const a=i/6*TAU;S.ball(sin(a)*.22,cos(a)*.22,.036,.020,BRASS,{mt:'metal',n:6,m:4,ow:.5})}},.016);const b=c.p.bones[HU.BI.root],J=c.p.b.J.root,U=c.p.b.U*10,cl2=D.tool(c,'R',S=>{S.a(P3.ball(.065,8,6,{z:.45}),'#fff6e0',tr(.05,0,.0),{ow:.6})});
   const m=new T.Matrix4(),e=new T.Euler(-1.18,.10,.04),q=new T.Quaternion().setFromEuler(e);m.compose(new T.Vector3(.02*U,.13*U,.43*U),q,new T.Vector3(U,U,U));g.matrixAutoUpdate=false;g.matrix.copy(m);b.add(g);
   return{tools:[cl2,g],act(dt){const[i,k]=D.phase(c,[7,2.6]),a=c.t*(c.joy?5.5:3.8);if(i===1&&c.once('shine'))D.shine(c,.30,'root',.46);return P({y:-.40,z:-.06,rt:[-3,0,0],sp:[16,-4,0],hd:[i?4:17,i?14*sin(k*PI*2):-4,0],rh:[-.15+cos(a)*.11,-.225-sin(a)*.045,.40+sin(a)*.10],re:[1,.1,-.3],rp:-80,rg:.25,lh:[.13,-.36,.34],le:[1,-.4,-.4],lg:.7,rf:[.12,0,.38,18,0],lf:[.13,0,.46,20,0]})},fx(){}}}},

 // a table with the plan of everything
 nika:{at:[-1.72,4.5,-5.62],yaw:PI,via:'q3',door:[-.75,4.5,-5.75],guest:[-.72,4.5,-6.35],
  art(S){const x=-1.72,y=4.5,z=-6.36;for(const q of[-1,1])for(const e of[-1,1])S.box(x+q*.56,y,z+e*.28,.07,.78,.07,DARK);S.box(x,y+.78,z,1.34,.06,.76,WOOD);S.box(x,y+.842,z,1.10,.008,.60,'#f3e4bd',{ow:.6});S.a(P3.slab([[-.40,-.16],[-.22,-.24],[-.06,-.12],[-.14,.04],[-.34,.08]],.006),'#9ccf7a',K.chain(tr(x,y+.855,z),K.rx(-PI/2)),{ow:.3});S.a(P3.slab([[.10,.0],[.30,-.08],[.42,.08],[.28,.20],[.12,.16]],.006),'#9ccf7a',K.chain(tr(x,y+.855,z),K.rx(-PI/2)),{ow:.3});for(let i=0;i<6;i++)S.box(x-.18+i*.07,y+.853,z+.02*sin(i*1.4),.036,.006,.012,RED,{ow:0});
   for(const[u,v,k]of[[-.42,.20,'#3f6fb0'],[.46,-.18,'#3f6fb0'],[.02,.20,RED],[.36,.02,RED]]){S.a(P3.lathe([[.0001,0],[.030,0],[.022,.03],[.012,.06],[.0001,.06]],8),k,tr(x+u,y+.85,z+v),{ow:.6});S.ball(x+u,y+.925,z+v,.020,k,{n:7,m:5,ow:.6})}S.lamp(x+.58,y+.84,z+.26,{s:1.0})},
  make(c,D){const f=D.tool(c,'R',S=>{S.a(P3.lathe([[.0001,0],[.030,0],[.022,.03],[.012,.06],[.0001,.06]].map(q=>[q[0],q[1]]),8),'#ffd23f',K.chain(tr(.06,-.03,0),K.rz(0)),{mt:'metal'});S.ball(.06,.045,0,.022,'#ffd23f',{n:7,m:5,mt:'metal'})});
   return{tools:[f],act(dt){const[i,k]=D.phase(c,[6,3.2]);if(i===1&&c.once('think'))c.p.play(MV.think);const h=floor(c.t/1.5),u=ss(0,.7,(c.t/1.5)%1),X=n=>.13*sin(n*2.3),Z=n=>.06*cos(n*3.1),lift=sin(min(1,u)*PI)*.05;return P({y:-.05,sp:[20,sin(c.t*.5)*5,0],hd:[24,mix(X(h),X(h+1),u)*-60,0],rh:[-.06+mix(X(h),X(h+1),u),-.26+lift,.38+mix(Z(h),Z(h+1),u)],rb:[0,1,.1],re:[1,-.3,-.2],rg:.7,lh:[.06,-.30,.34],le:[1,-.3,-.3],lg:.15,lp:60,rf:[.05,0,-.05,16,0],lf:[.05,0,.05,14,0]})},fx(){}}}},

 // the stars are there by day as well, one only has to look
 arystarkh:{at:[-1.86,4.5,-9.72],yaw:-1.02,via:'q4',guest:[-1.25,4.5,-9.05],
  art(S){const x=-2.55,y=4.5,z=-9.34;for(let i=0;i<3;i++){const a=i/3*TAU+.5;S.line([x+sin(a)*.42,y,z+cos(a)*.42],[x,y+1.12,z],.028,DARK)}S.ball(x,y+1.14,z,.06,BRASS,{mt:'metal'});S.box(-2.98,y,-10.25,.46,.40,.46,DARK);S.box(-2.98,y+.40,-10.25,.34,.08,.26,'#3f6fb0');S.box(-2.96,y+.48,-10.23,.30,.07,.24,'#b5543c',{rot:K.ry(.4)})},
  make(c,D){const g=D.part(S=>{for(const[a,b,r,k]of[[-.62,-.44,.040,'#5a3420'],[-.46,.10,.056,BRASS],[.08,.66,.076,'#3f3a78'],[.64,.78,.092,BRASS]])S.tube([{p:[0,0,a],rx:r},{p:[0,0,b],rx:r}],k,{n:12,mt:k===BRASS?'metal':undefined});S.a(P3.ball(.078,10,7,{z:.3}),'#bfeaf6',tr(0,0,.78),{mt:'glass',ow:.3});for(let i=0;i<5;i++){const a=i*1.3;S.ball(sin(a)*.074,cos(a)*.074,.20+i*.08,.012,'#ffe08a',{n:5,m:4,mt:'glow',ow:0})}},.02);g.position.set(-2.55,5.72,-9.34);
   return{tools:[],step(dt){g.rotation.set(-.42+sin(D.now*.23)*.08,-1.05+sin(D.now*.17)*.12,0,'YXZ')},act(dt){const[i]=D.phase(c,[8,3.4]);if(i===1&&c.once('note'))c.p.play(MV.think);return P({y:-.10,rt:[6,0,0],sp:[16,-6,0],hd:[4,4,6],rh:[-.06,-.16,.34],re:[.9,-.6,0],rg:.7,lh:[.12,-.34,.05],le:[1,-.1,-.45],lg:.5,lp:30,lf:[.03,0,.14,8,0],rf:[.07,0,-.12,36,0]})},fx(){}}}}
};
// friends without a corner of their own stand at the rail
const FREE=[{at:[-3.0,4.5,-6.1],yaw:-PI/2,via:'q3',idle:'rail'},{at:[2.7,3.35,8.4],yaw:PI/2,via:'f1',idle:'rail'},{at:[-1.7,2.3,-1.9],yaw:.3,via:'b0',idle:'relax'},{at:[1.9,2.3,4.0],yaw:-2.4,via:'a2',idle:'hips'}];
const off=ids=>[...new Set(ids.flatMap(id=>CORNER[id]&&CORNER[id].off||[]))];
// a weak device carries four people; those whom a real deed has inspired go first
const pickL=(L,J,low)=>low&&L.length>4?L.slice().sort((a,b)=>((J||{})[b.id]?1:0)-((J||{})[a.id]?1:0)).slice(0,4):L.slice(0,12);

/* ---------- the life itself ---------- */
// o: ship, E (light of the scene), man(spec,x,y,z,yaw,idle,par,lod) makes a person, cap (the captain), sprites(add,n), crew [{id,name,spec}], low, red (less motion), dark, aim() → where the captain sails
function Life(o){const{ship,E,cap,low,red}=o,G=new T.Group(),C=[],kill=[],tm=[],free=FREE.slice();ship.g.add(G);
 const puff=o.sprites(false,low?46:110),glim=o.sprites(true,low?36:80);G.add(puff.mesh,glim.mesh);
 let now=0,dead=false,title=!!o.title,next=rnd(9,15),busy=false,fires=[];
 const wait=s=>new Promise(r=>tm.push([now+s,r]));
 const D={E,red,kill,eye:o.eye.position,get now(){return now},wa:.6,aim:()=>o.aim?o.aim():null,
  put(g){G.add(g);return g},
  part(f,om=.02){const S=KIT.Set(5);f(S);const g=KIT.build(S,{env:E,planar:false,wind:0,shadow:false,om,ow:.9});G.add(g);kill.push(()=>g.dispose());return g},
  tool(c,sd,f,empty){const g=new T.Group();if(!empty){const S=KIT.Set(5);f(S);const m=KIT.build(S,{env:E,planar:false,wind:0,shadow:false,om:.012,ow:.9});g.add(m);kill.push(()=>m.dispose())}HU.hold(c.p,sd,g);return g},
  hand(c,sd,v){const q=c.p.Pp['hand.'+sd],g=c.p.group,a=g.rotation.y,s=g.scale.x;return v.set(g.position.x+(q[0]*cos(a)+q[2]*sin(a))*s,g.position.y+q[1]*s,g.position.z+(-q[0]*sin(a)+q[2]*cos(a))*s)},
  // the work goes in phases of several seconds; once(k) is true one time in each round
  phase(c,L){const sum=L.reduce((a,b)=>a+b,0);let t=c.t%sum,i=0;c.rd=floor(c.t/sum);while(i<L.length-1&&t>=L[i]){t-=L[i];i++}if(c.ph!==i){c.ph=i;c.p.blend(420)}return[i,t/L[i],t]},
  steam([x,y,z],k,s){if(red||Math.random()>k*D.dt*5)return;const q=sin(D.wa)<0?-1:1;puff.add({x:x+q*rnd(.05,.24)*s/.2,y,z:z+rnd(-.12,.12)*s/.2,vx:q*rnd(.34,.62),vy:rnd(.42,.72),vz:rnd(-.12,.06),dr:.2,s0:s*.7,s1:s*rnd(1.7,2.5),r:rnd(TAU),vr:rnd(-.6,.6),i:5,c:[1,1,1],a:o.dark?.30:.62,life:rnd(1.1,1.9),fi:.2,fo:.7})},
  fire(p,k){fires.push([p,k])},
  dust([x,y,z],c,n){if(red)return;const q=new T.Color(c);for(let i=0;i<n;i++){const a=rnd(TAU);puff.add({x,y,z,vx:sin(a)*rnd(.3,1.3),vy:rnd(.5,1.7),vz:cos(a)*rnd(.3,1.3),g:5,dr:1,s0:rnd(.05,.10),s1:.03,r:rnd(TAU),vr:rnd(-9,9),i:11,c:[q.r,q.g,q.b],a:1,life:rnd(.35,.7),fi:.02,fo:.3})}},
  poof([x,y,z],c){if(red)return;const q=new T.Color(c);for(let i=0;i<9;i++){const a=rnd(TAU);puff.add({x:x+sin(a)*.1,y:y+rnd(-.1,.2),z:z+cos(a)*.1,vx:sin(a)*rnd(.2,.8),vy:rnd(.3,1.4),vz:cos(a)*rnd(.2,.8),dr:1.6,s0:.25,s1:rnd(.7,1.25),r:rnd(TAU),vr:rnd(-1,1),i:rnd(4)|0,c:[q.r,q.g,q.b],a:.95,life:rnd(.9,1.8),fi:.04,fo:.55})}},
  notes(c,k){if(red||c.p.q||Math.random()>k*D.dt)return;const h=pick([[1,.86,.35],[.62,.92,1],[1,.66,.84],[.72,1,.66]]),p=c.p.group.position;puff.add({x:p.x+rnd(-.3,.3),y:p.y+1.25,z:p.z-.25,vx:sin(D.wa)*.3+rnd(-.2,.2),vy:rnd(.55,.85),vz:cos(D.wa)*.3,s0:.20,s1:.36,r:rnd(-.3,.3),vr:rnd(-.4,.4),i:13,c:h,a:1,life:2.6,fi:.10,fo:.35})},
  shine(c,y,b,z){if(red)return;const p=c.p.group,a=p.rotation.y;glim.add({x:p.position.x+sin(a)*z,y:p.position.y+y+.42,z:p.position.z+cos(a)*z,s0:.1,s1:.9,r:.4,vr:1.2,i:6,c:[1,.95,.7],a:1,life:.8,fi:.3,fo:.6})},
  // walk to a thing, do something and come back to the work
  async fetch(c,at,f){if(red){await wait(.8);f();return}const h=[...c.home];await walk(c,[at],0);c.p.play([[320,{y:-.03,sp:[10,0,0],rh:[.02,-.02,.44],re:[1,-.4,0],rg:.2},'io'],[260,{y:-.03,sp:[8,0,0],rh:[.02,.02,.40],re:[1,-.4,0],rg:1},'io','f'],[260,null,'io']],{on:e=>e==='f'&&f()});await wait(.85);if(c.mode==='work'||c.mode==='walk')await walk(c,[h],0);c.ty=c.k.yaw}};
 // --- people ---
 const list=pickL(o.crew,o.joy,low),S=KIT.Set(9);const enter=(h,j)=>{const k=CORNER[h.id]||free.shift();if(!k)return;const p=o.man(h.spec,...k.at,k.yaw,k.idle||'relax',ship.g,low?1:j<4&&!k.up?0:1);if(k.art)k.art(S);const c={id:h.id,h,k,p,home:[...k.at],at:[...k.at],ty:k.yaw,t:rnd(20),sd:j%2,ph:-1,rd:-1,done:{},mode:'work',joy:null,run:0,home_:1,once(n){if(c.done[n]===c.rd)return false;c.done[n]=c.rd;return true}};c.w=k.make?k.make(c,D):{tools:[],act:()=>k.idle};c.tl=c.w.tools||[];c.w.act(0);C.push(c)};
 const board=async rest=>{for(let j=0;j<list.length;j++){enter(list[j],j);await rest();if(dead)return}if(S.G.count)ship.put(S,{ow:1,om:.032});if(o.joy)joy(o.joy,o.talk)};
 const bowl=D.part(S=>{S.a(P3.lathe([[.0001,-.045],[.055,-.045],[.095,.01],[.105,.045],[.092,.045],[.08,.01],[.0001,.0]],14),'#b5763c',tr(.075,0,0));S.a(P3.lathe([[.0001,.034],[.088,.034],[.088,.028],[.0001,.028]].reverse(),12),'#e8953a',tr(.075,0,0),{ow:.3})},.012);bowl.visible=false;
 const CARRY={rh:[-.03,-.20,.34],rh2:[-.03,-.20,.34],re:[1,-.7,-.1],rb:[0,1,.02],rb2:[0,1,.02],rg:.42,lh:[-.03,-.20,.34],lh2:[-.03,-.20,.34],le:[1,-.7,-.1],lb:[0,1,.02],lg:.42},CARRYP=P(CARRY);let has=null;
 const give=(p,sd='R')=>{if(has){const c=C.find(c=>c.p===has);if(c&&c.w.keep)tools(c,true);has.gaitBase=undefined;has=null}const to=p&&C.find(c=>c.p===p);if(to)tools(to,false);if(!p){bowl.visible=false;return}bowl.parent&&bowl.parent.remove(bowl);HU.hold(p,sd,bowl,1.15);bowl.visible=true;has=p;if(p!==cap)p.gaitBase=CARRY};
 // --- walking ---
 const tools=(c,on)=>{for(const g of c.tl)g.visible=on};
 const walk=(c,L,run=0)=>new Promise(res=>{if(c.way)c.way.res();const pts=L.filter((p,i)=>dist(p,i?L[i-1]:c.at)>.05);if(!pts.length){res();return}c.way={L:pts,i:0,run,res};c.p.stop();c.p.blend(200);c.p.run=run;c.p.gait=rnd()});
 const route=(c,to)=>[...(c.k.door?[c.k.door]:[]),...way(c.k.via,to.via),...(to.door?[to.door]:[]),to.at];
 const back=(c,from)=>[...(from.door?[from.door]:[]),...way(from.via,c.k.via),...(c.k.door?[c.k.door]:[]),c.home];
 const face=(c,x,z)=>{c.ty=Math.atan2(x-c.at[0],z-c.at[2])};
 const leave=(c,m)=>{c.mode=m;c.p.stop();if(!c.w.keep)tools(c,false)},settle=c=>{c.mode='work';c.ph=-1;c.ty=c.k.yaw;tools(c,true);c.p.blend(420)};
 const spark=(c,n=12)=>{if(red)return;const p=c.p.group.position,h=(c.p.spec.h||1.75);for(let i=0;i<n;i++){const a=rnd(TAU),r=rnd(.1,.35);glim.add({x:p.x+sin(a)*r,y:p.y+h*rnd(.75,1.12),z:p.z+cos(a)*r,vx:sin(a)*rnd(.5,1.5),vy:rnd(.9,2.3),vz:cos(a)*rnd(.5,1.5),g:2.1,dr:.8,s0:rnd(.16,.30),s1:.05,r:rnd(TAU),vr:rnd(-4,4),i:6,c:[1,.86,.40],a:1,life:rnd(.8,1.6),fi:.05,fo:.5,t:-rnd(.25)})}};
 const glad=(c,n)=>{const L=JOY[c.id]||['cheer','clap'],m=L[(n??floor(rnd(2)))%L.length];if(red){c.p.play('nod');return wait(1)}const h=!(c.k.sit&&c.mode==='work')&&(c.mode==='work'&&!c.w.keep||c.id==='luka')?c.tl.filter(g=>g.visible&&m!=='raise'&&m!=='laugh'):[];h.forEach(g=>g.visible=false);const M=MV[m]||m;return c.p.play(c.k.sit&&c.mode==='work'&&MV[m]?seated(M):M,{on:e=>{if(e==='joy')spark(c)}}).then(v=>{if(c.mode==='work'||c.w.keep)h.forEach(g=>g.visible=true);return v})};
 // a word over the head: the page draws it
 let word=null;const say=(c,t,s=cl(3.4+t.length*.05,4.6,9.5))=>{word={c,t,till:now+s,id:c.id,name:c.h.name};return wait(s)};
 // --- hands that meet: shoulders differ in width and height, so the targets are computed for the two who stand here ---
 const arm=(p,sd)=>dist(p.b.J['uarm.'+sd],p.b.J['farm.'+sd])+dist(p.b.J['farm.'+sd],p.b.J['hand.'+sd]);
 const joint=(p,n)=>{const q=p.Pp[n],g=p.group,a=g.rotation.y,s=g.scale.x;return[g.position.x+(q[0]*cos(a)+q[2]*sin(a))*s,g.position.y+q[1]*s,g.position.z+(-q[0]*sin(a)+q[2]*cos(a))*s]};
 const reach=(p,key,sd,w)=>{const q=sd==='L'?1:-1,f=sd==='L'?'lh':'rh',k=arm(p,sd)/.513,g=p.group,s=g.scale.x,a=g.rotation.y,pose={...p.base(),...key},v=[...pose[f]],X=w[0]-g.position.x,Z=w[2]-g.position.z,W=[(X*cos(a)-Z*sin(a))/s,(w[1]-g.position.y)/s,(X*sin(a)+Z*cos(a))/s];
  for(let i=0;i<4;i++){pose[f]=v;p.solve(pose);const h=p.Pp['hand.'+sd],x=W[0]-h[0],z=W[2]-h[2],y=p.chestYaw||0;v[0]+=q*(x*cos(y)-z*sin(y))/k;v[1]+=(W[1]-h[1])/k;v[2]+=(x*sin(y)+z*cos(y))/k}return v};
 const five=async c=>{const A=joint(c.p,'uarm.R'),B=joint(cap,'uarm.L'),d=hypot(B[0]-A[0],B[2]-A[2])||1,n=[(B[0]-A[0])/d,(B[2]-A[2])/d],M=e=>[(A[0]+B[0])/2+n[0]*e,(A[1]+B[1])/2+.24,(A[2]+B[2])/2+n[1]*e],put=(L,f,v)=>L.map((k,i)=>i===1?[k[0],{...k[1],[f]:v},...k.slice(2)]:i===2?[k[0],{...k[1],[f]:[v[0],v[1]-.02,v[2]-.01]},...k.slice(2)]:k),a=put(MV.five,'rh',reach(c.p,MV.five[1][1],'R',M(-.035))),b=put(MV.fiveL,'lh',reach(cap,MV.fiveL[1][1],'L',M(.035)));
  if(c.id==='luka')tools(c,false);cap.play(b);await c.p.play(a,{on:e=>{if(e==='five'){spark(c,16);if(o.on)o.on('five',c)}}});if(c.w.keep)tools(c,true)};
 // eating: in every key the bowl itself is brought to the middle of the chest or to the lips, whatever the shoulders are like
 const fit=(p,L,both)=>{const J=p.b.J,m=p.b.A.mouth,e=bowl.matrix.elements,S=hypot(e[0],e[1],e[2]),k=arm(p,'R')/.513,Q=new T.Quaternion(),V=new T.Vector3(),turn=(w,x,y,z)=>{V.set(x,y,z).applyQuaternion(Q.set(...w));return[V.x,V.y,V.z]};
  return L.map((K1,i)=>{if(!K1[1])return K1;const up=i===1||i===2,pose={...p.base(),...K1[1]},v=[...pose.rh],u=[...(pose.lh||v)];
   for(let n=0;n<6;n++){pose.rh=v;if(both)pose.lh=u;p.solve(pose);const y=p.chestYaw||0,c=cos(y),q=sin(y),P0=p.Pp,h=P0['hand.R'],l=P0['hand.L'],o1=turn(p.W['hand.R'],e[12]+.075*e[0],e[13]+.075*e[1],e[14]+.075*e[2]);let t;
    if(up){const o2=turn(p.W.head,m[0]-J.head[0],m[1]-J.head[1],m[2]-J.head[2]),H=P0.head,f=S*(i===2?.085:.098);t=[H[0]+o2[0]+q*f,H[1]+o2[1]-S*(i===2?.028:.042),H[2]+o2[2]+c*f]}else{const a=P0['uarm.R'],b=P0['uarm.L'];t=[(a[0]+b[0])/2+q*.38*k,(a[1]+b[1])/2-.17*k,(a[2]+b[2])/2+c*.38*k]}
    const x=t[0]-h[0]-o1[0],z=t[2]-h[2]-o1[2];v[0]-=(x*c-z*q)/k;v[1]+=(t[1]-h[1]-o1[1])/k;v[2]+=(x*q+z*c)/k;
    if(both){/* the left hand holds the other side */const X=h[0]-t[0],Z=h[2]-t[2],a=-(X*c-Z*q),b=X*q+Z*c,x2=t[0]+a*c+b*q-l[0],z2=t[2]-a*q+b*c-l[2];u[0]+=(x2*c-z2*q)/k;u[1]+=(h[1]-l[1])/k;u[2]+=(x2*q+z2*c)/k}}
   return[K1[0],{...K1[1],rh:v,...(both?{lh:u}:{})},...K1.slice(2)]})};
 // --- small stories ---
 async function toCaptain(c,line){if(c.k.up||red)return line?hail(c,line):0;if(o.mode()!=='sail'||c.mode!=='work')return;busy=true;const near=c.id==='luka',step=[3.0,4.5,-7.75],there=near?[step,CAP.at]:route(c,CAP),home=near?[step,c.home]:back(c,CAP);leave(c,'guest');const soup=!line&&c.id==='marta';if(soup)give(c.p);await walk(c,there,line?.62:0);if(dead)return;const g=cap.group.position,here=()=>o.mode()==='sail';if(here()){face(c,g.x,g.z);look(c);await wait(line?.3:.45)}
  if(!here()){give(null);if(line)turn.push(c)}
  else if(line){await five(c);say(c,line);await wait(.5);await glad(c,0);await wait(1.2);await glad(c,1);await wait(1.2)}
  else if(soup){await c.p.play(MV.give);give(cap);await cap.play(fit(cap,MV.eat));give(null);c.p.play(MV.laugh);await wait(1.4)}
  else{await c.p.play(pick(['wave','nod']));cap.play('nod');await wait(1);await c.p.play(pick([MV.laugh,'nod','shrug']));await wait(rnd(1,3))}
  cap.gz=null;await walk(c,home,0);settle(c);busy=false}
 // from the top of the mast one can only call
 async function hail(c,line){say(c,line);c.p.play('wave').then(()=>glad(c,0))}
 async function visit(a,b){busy=true;const soup=a.id==='marta',to={at:b.k.guest,via:b.k.gvia||b.k.via};leave(a,'guest');if(soup)give(a.p);await walk(a,route(a,to),0);if(dead)return;face(a,b.at[0],b.at[2]);const wasY=b.ty,wk=b.mode;if(wk==='work'&&!b.k.sit){leave(b,'host');face(b,a.at[0],a.at[2])}await wait(.35);
  if(soup){await a.p.play(MV.give);give(b.p);if(b.k.sit)leave(b,'host');await b.p.play(fit(b.p,MV.eat2,1));give(null);a.p.play(MV.laugh)}else{await a.p.play('wave');for(let i=0,n=2+floor(rnd(3));i<n&&!dead;i++){const p=i%2?a.p:b.p;if(p.q)continue;await p.play(pick(['nod','shrug',MV.laugh,'nod']));await wait(rnd(.2,.8))}}
  await wait(rnd(.5,1.5));if(b.mode==='host')settle(b);b.ty=b.k.yaw;await walk(a,back(a,to),0);settle(a);busy=false}
 async function toRail(c){const r=pick(RAIL.filter(r=>C.every(q=>dist(q.home,r.at)>1)));if(!r)return;busy=true;leave(c,'guest');await walk(c,route(c,r),0);c.ty=r.yaw;c.p.idle='rail';c.mode='rail';await wait(rnd(7,13));c.mode='guest';await walk(c,back(c,r),0);settle(c);busy=false}
 // the captain's bar: a jump, a few honest pull-ups, a landing. Shoulders and arms differ, so every key is computed for the one who hangs there
 async function toBar(c){busy=true;leave(c,'guest');tools(c,false);await walk(c,route(c,BAR),0);if(dead)return;c.ty=PI;await wait(1);const p=c.p,g=p.group,s=g.scale.x,n=PULLS[c.id]||3;g.rotation.y=c.ty;
  const at=y=>{p.solve({...p.base(),y});return[joint(p,'uarm.R')[1],joint(p,'head')[1]]},A=at(0),B=at(.4),f=(B[0]-A[0])/.4,w=abs(joint(p,'uarm.R')[0]-g.position.x)+.075,Y=BAR.y-.062*s,lo=(Y-arm(p,'R')*s*.975-A[0])/f,hi=(BAR.y+.075-A[1])/f;
  const key=(y,z,q)=>{const k={y,z,rg:1,lg:1,rb:[-1,0,0],lb:[-1,0,0],re:[.7,-1,.15],le:[.7,-1,.15],lf:[.015,y+.05,-.06+z,6,34],rf:[.015,y+.10,-.13+z,6,46],...q};k.rh=reach(p,k,'R',[BAR.at[0]+w,Y,BAR.z+.01]);k.lh=reach(p,k,'L',[BAR.at[0]-w,Y,BAR.z+.01]);return k};
  const H=key(lo,.10,{sp:[-3,0,0],hd:[-16,0,0],ex:'calm'}),U=key(mix(lo,hi,n<1?.42:1),.02,{sp:[-9,0,0],hd:[-10,0,0],ex:'grit'}),L=[[300,{y:-.13,sp:[12,0,0],hd:[-20,0,0],rh:[.10,-.30,-.10],lh:[.10,-.30,-.10],ex:'calm'},'io'],[250,key(lo+.05,.08,{hd:[-22,0,0],ex:'grit'}),'o'],[240,H,'io']];
  for(let i=0;i<max(1,n);i++){const k=1+i/n*.35;L.push([(n<1?1100:470)*k,U,'io'],[n<1?500:120,U,'l'],[400*k,H,'io'],[90,H,'l'])}
  L.push([190,{y:-.13,sp:[10,0,0],hd:[4,0,0],rh:[.20,-.05,.20],lh:[.20,-.05,.20],lf:[.05,0,0,12,0],rf:[.05,0,0,12,0],ex:'calm'},'i2','down'],[260,{y:0,sp:[-3,0,0],rh:[.14,-.34,.10],lh:[.14,-.34,.10],ex:n<1?'shock':'joy'},'o'],[260,null,'io']);
  await p.play(L,{on:e=>{if(e==='down')D.dust([g.position.x,2.34,g.position.z],'#e8d2a8',5)}});if(dead)return;await p.play(n<1?'shrug':n>5?MV.might:MV.laugh);await walk(c,back(c,BAR),0);settle(c);busy=false}
 // the captain's shelf: somebody takes a book, reads for a while and puts it back
 const book=D.part(S=>{for(const q of[-1,1]){S.push(K.chain(tr(0,0,0),K.rz(q*.20)));S.box(q*.082,-.012,0,.160,.012,.215,'#2f6f8f',{ow:.8});S.box(q*.078,0,0,.146,.016,.196,'#fff3d6',{ow:.5});for(let i=0;i<4;i++)S.box(q*.078,.0165,-.06+i*.038,.10,.001,.008,'#9a8a78',{ow:0});S.pop()}},.010);book.visible=false;
 const READP=P({y:-.02,sp:[7,0,0],hd:[21,0,0],lh:[-.08,-.15,.34],le:[1,-.6,-.1],lb:[0,.86,-.5],lg:.35,rh:[-.04,-.19,.30],re:[1,-.5,-.1],rp:50,rg:.25,rf:[.04,0,-.05,14,0],lf:[.04,0,.06,10,0]}),READG={...READP,rh2:READP.rh,lh2:READP.lh,rb2:READP.rb};
 async function toShelf(c){busy=true;leave(c,'guest');tools(c,false);await walk(c,route(c,SHELF),0);if(dead)return;face(c,SHELF.x,SHELF.z+.3);await wait(.9);const p=c.p,h=o.use.shelf,low1=cl((.95-h)/.7),k={y:-.36*low1,sp:[16+22*low1,-8,0],hd:[6,0,0],re:[1,-.4,-.2],rg:.4,lh:[.10,-.30,.08],lf:[.07,0,.12*low1,14,0],rf:[.07,0,-.14*low1,14,24*low1],ex:'calm'};p.group.rotation.y=c.ty;k.rh=reach(p,k,'R',[SHELF.x,2.3+h,SHELF.z-.13]);
  const M=v=>[[460,k,'io'],[240,{...k,rg:.9},'l','book'],[420,v?null:{...READP,ex:'smile'},'io']];
  await p.play(M(0),{on:e=>{if(e==='book'){book.parent&&book.parent.remove(book);HU.hold(p,'L',book,1.05);book.visible=true}}});if(dead)return;/* the reader steps aside, so that the shelf itself stays in sight */p.gaitBase=READG;await walk(c,[SHELF.read],0);if(dead)return;c.mode='read';c.ty=PI-.30;for(let i=0,n=2+floor(rnd(3));i<n&&!dead;i++){await wait(rnd(2.2,3.6));if(!p.q)await p.play(MV.page)}if(dead)return;await p.play(pick(['nod','nod',MV.laugh]));c.mode='guest';p.gaitBase=READG;await walk(c,[SHELF.at],0);p.gaitBase=null;if(dead)return;
  face(c,SHELF.x,SHELF.z+.3);await wait(.9);p.group.rotation.y=c.ty;await p.play(M(1),{on:e=>{if(e==='book')book.visible=false}});book.visible=false;c.mode='guest';await walk(c,back(c,SHELF),0);settle(c);busy=false}
 // who goes there: those who like it most often come first; while the captain is looking at the thing, the one who stands nearest
 const far=(c,to)=>{let a=c.at,d=0;for(const b of route(c,to)){d+=dist(a,b);a=b}return d};
 const use=(k,now1)=>{const L=o.use&&o.use[k]?C.filter(c=>c.mode==='work'&&!c.k.up&&c.k.via&&!c.p.q&&(k==='bar'?PULLS[c.id]:READS.includes(c.id))):[];if(!L.length||red)return false;const w=k==='bar'?c=>PULLS[c.id]:c=>READS.length-READS.indexOf(c.id);L.sort((a,b)=>w(b)-w(a));const to=k==='bar'?BAR:SHELF;(k==='bar'?toBar:toShelf)(now1?L.reduce((a,b)=>far(b,to)<far(a,to)?b:a):Math.random()<.65?L[0]:pick(L));return true};let want=null;
 const look=c=>{const g=cap.group.position,a=Math.atan2(c.at[0]-g.x,c.at[2]-g.z);cap.gz=[cl(a/DG,-62,62),0];cap.tk=6};
 const story=()=>{const L=C.filter(c=>c.mode==='work'&&!c.k.up&&c.k.via);if(!L.length||red)return;if(o.use&&Math.random()<.30&&use(o.use.bar&&(!o.use.shelf||Math.random()<.55)?'bar':'shelf'))return;const a=pick(L),B=L.filter(b=>b!==a&&b.k.guest),r=Math.random();if(B.length&&r<.62)visit(a,pick(B));else if(r<.80&&o.mode()==='sail'&&!title)toCaptain(a);else toRail(a)};
 // --- joy over a real deed: {id: line}. The first one comes running, the others have their turn ---
 const turn=[];const joy=(Z,talk)=>{for(const c of C){const t=Z[c.id];if(t&&!c.joy){c.joy=t;c.p.ex0='smile';if(talk&&talk[c.id])turn.push(c);else c.hop=rnd(1,4)}else if(!t&&c.joy){c.joy=null;c.p.ex0=c.p.spec.ex||'calm'}}if(turn.length)next=now<4?6.5:min(next,1.6)};
 const cheer=()=>{for(const c of C)if(!c.p.q&&!c.way&&(c.mode==='work'||c.mode==='rail')&&Math.random()<.8){const d=rnd(.7);wait(d).then(()=>{if(!c.p.q&&!c.way)glad(c)})}};
 // something great at the side: everyone looks there
 const sight=a=>{for(const c of C)if(!c.p.q&&!c.way&&c.mode==='work'){c.p.look=[cl(wrap(a-c.p.group.rotation.y)/DG,-70,70),-2];c.lk=rnd(3,5);if(Math.random()<.5)wait(rnd(.3,1.2)).then(()=>!c.p.q&&!c.way&&c.p.play(pick(['wave',MV.look,'cheer'])))}};
 return{C,D,cap,use(k){if(o.use&&o.use[k])want=k},toBar,toShelf,give,glad,five,fit,board,joy,cheer,sight,story,visit,toCaptain,toRail,get word(){return word},get busy(){return busy},hold(v){busy=v},title(v){title=v;next=min(next,3)},
  has:id=>C.some(c=>c.id===id),
  update(dt,st){D.dt=dt;now+=dt;D.wa=st.wa;for(let i=tm.length;i--;)if(now>=tm[i][0]){const r=tm.splice(i,1)[0][1];r()}if(word&&now>word.till)word=null;
   fires=[];for(const c of C){const p=c.p,g=p.group;c.t+=dt*(c.mode==='work'?1:0);
    if(c.way){const w=c.way,q=w.L[w.i],k=g.scale.y*(p.spec.h||1.75)/1.8,v=mix(1.12,2.9,w.run)*k,d=dist(q,c.at),s=min(d,v*dt);if(d>1e-4)for(let i=0;i<3;i++)c.at[i]+=(q[i]-c.at[i])*s/d;p.gait=(p.gait+s/(mix(.87,2.0,w.run)*k))%1;const h=hypot(q[0]-c.at[0],q[2]-c.at[2]);if(h>.12)c.ty=Math.atan2(q[0]-c.at[0],q[2]-c.at[2]);if(dist(q,c.at)<.03){w.i++;if(w.i>=w.L.length){c.way=null;p.gait=null;p.blend(240);w.res()}}}
    g.position.set(c.at[0],c.at[1],c.at[2]);g.rotation.y+=wrap(c.ty-g.rotation.y)*(1-Math.exp(-dt*(c.way?9:4.5)));
    if(c.mode==='work'&&!c.way){const i=c.w.act(dt);if(i)p.idle=i}else if(c.mode==='read')p.idle=READP;else if(c.mode!=='rail')p.idle=c.k.sit&&c.mode==='host'?'sit':has===p?CARRYP:'relax';
    if(c.w.step)c.w.step(dt);if(c.mode==='work'&&!c.way)c.w.fx&&c.w.fx(dt);else if(c.id==='marta')c.w.fx(dt);
    if(c.lk!==undefined&&(c.lk-=dt)<0){c.lk=undefined;p.look=null}
    if(c.joy&&!title){if(!red&&Math.random()<dt*.9){const q=g.position,h=p.spec.h||1.75;glim.add({x:q.x+rnd(-.35,.35),y:q.y+h*rnd(.5,1.0),z:q.z+rnd(-.35,.35),vy:rnd(.35,.7),s0:.05,s1:.20,r:rnd(TAU),vr:1,i:6,c:[1,.86,.40],a:.95,life:rnd(.9,1.6),fi:.3,fo:.5})}if(c.hop!==undefined&&(c.hop-=dt)<0){c.hop=rnd(26,48);if(!p.q&&!c.way&&c.mode==='work')glad(c)}}
    {const e=o.eye.position,v=hypot(e.x-c.at[0],e.y-c.at[1]-1.6,e.z-c.at[2])>1.15;if(g.visible!==v)g.visible=v}if(g.visible)p.update(dt)}
   if(want&&!busy){const k=want;want=null;if(use(k,1))next=rnd(9,15)}
   if(!busy&&(next-=dt)<0){next=rnd(11,22);if(turn.length&&!title&&o.mode()==='sail'){const c=turn.shift();c.hop=rnd(20,40);next=rnd(15,22);toCaptain(c,o.talk[c.id])}else if(!title||C.length>1)story()}
   glimStep(dt);puff.step(dt,o.eye)},
  dispose(){dead=true;for(const c of C)c.p.dispose();kill.forEach(f=>f());puff.dispose();glim.dispose();ship.g.remove(G)}};
 function glimStep(dt){for(const[p,k]of fires){const f=.82+.18*sin(now*13)+.08*sin(now*29);glim.add({x:p[0],y:p[1],z:p[2],s0:(o.dark?2.6:1.0)*f*k,s1:(o.dark?2.6:1.0)*f*k,i:5,c:[1,.62,.24],a:o.dark?.55:.35,life:dt*1.2,fi:1e-6,fo:1e-6})}glim.step(dt,o.eye)}}
return{init(t){T=t;K=HU.K;P3=K.P3;P=HU.P},CORNER,NODE,CAP,RAIL,BAR,SHELF,PULLS,READS,way,off,pick:pickL,Life,MV,JOY}})();
