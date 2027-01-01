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
function wheel(box,U,en){const foe=(U||[]).filter(e=>E()[e]),me=H.mine(),M=H.mates(),has=e=>e===me||M.some(m=>m.e===e);let sel=foe[en&&en.waves&&en.wave!=null?0:0]||me||O[0];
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
return{init,wheel}})();
