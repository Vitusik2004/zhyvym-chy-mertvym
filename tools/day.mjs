#!/usr/bin/env node
// A captain's day: bounty, streak, the islanders' tasks with exact rewards, watch or raid, compass, foes, plan.
//   node tools/day.mjs <saved db files…> [--tz Europe/Kyiv] [--date 2026-12-31]
// Give poster/world, poster/main, poster/inv (forts and gates already taken) and the entries collection, saved by db_get / db_list with as_file. It only reads.
// All rules are taken from game/page.js, so the answer is the same as on the person's screen.
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {opts,readDocs,pageText,cutter,num,die,GAME} from './lib.mjs';
const O=opts(process.argv.slice(2)),tz=O.val('--tz'),date=O.val('--date');if(tz)process.env.TZ=tz;
if(!O.rest.length)die('node tools/day.mjs world.txt main.txt inv.txt entries.txt [--tz Europe/Kyiv] [--date 2026-12-31]');
const docs={},entries=[];for(const f of O.rest)for(const d of readDocs(f)){if(d.data&&'amount'in d.data)entries.push({...d.data,_id:d.id});else docs[d.id]=d.data}
let w=docs.world;const main=docs.main||{};if(!w||!w.islands)die('серед файлів немає poster/world');if(!w.islands.length&&!main.look)die('додай ще poster/main: з нього гра бере напрями справ')
const P=cutter(pageText()),day=date?new Date(date+'T12:00:00'):new Date(),D0=Date;if(isNaN(day))die('дата має бути як 2026-12-31');
const ctx={rawE:entries,inv:docs.inv||{},poster:main,stored:w,entries,world:null,world0:null,total:0,TREAS:{},CHAP:[],Date:class extends D0{constructor(...a){a.length?super(...a):super(+day)}static now(){return +day}static UTC(...a){return D0.UTC(...a)}}};
vm.createContext(ctx);
// walls between the seas: forts of the Patrol, the gates and who has already passed them
vm.runInContext(['const GATE={','const GATE2={','const WELL={'].map(P.line).join('\n')+';'+P.value('const FORTS=[','[')+';'+P.value('const SG1={','{')+';'+P.value('const SWELL={','{')+';'+P.value('const SG2={','{')+';'+['const SIEGE=','const lampN=','const fortWon=','const passed=','const reach=','const walled='].map(P.line).join('\n'),ctx);
// in the game of a captain with a drawn look the world and its rules come from the code, and only lines of the game itself count
if(main.look){vm.runInContext(fs.readFileSync(path.join(GAME,'world0.js'),'utf8')+';this.WORLD0=WORLD0',ctx);
  vm.runInContext(`const dKey=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();${P.value('const dNum=','{')};${P.value('const DONE=','{')};${['todayKey','official','fairList'].map(P.fn).join('\n')}
const winSum=(K,x)=>K==='forts'?x.sum:K==='islands'?+(x.boss||{}).reward||1000000:+x.reward||Math.round((+x.bounty||0)*.3);const TOP=${P.value('const TOP={','{').replace(/^[^{]*/,'')},TOPC=${P.value('TOPC={','{').replace(/^[^{]*/,'')};
world0=world=official(stored);entries=fairList(rawE);`,ctx)}else ctx.world0=w;
w=ctx.world0;ctx.total=Math.max(0,ctx.entries.reduce((a,e)=>a+(+e.amount||0),0));const lost=ctx.entries.filter(e=>e.off);
const out=vm.runInContext(`{${P.value('const NM={','{')};${P.value('const THN={','{')};${P.value('let WEEK=[','[')};${P.value('let WATCH=[','[')};${P.value('let RAID=[','[')};
const dKey=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(),isToday=e=>e.at&&dKey(new Date(e.at))===dKey(new Date());
${['hashS',...(main.look?[]:['todayKey']),'rng','pos','scaleTask','weekly','npcTask','npcDone','pli','dayThree','rhythm','activeDays','streakInfo','myWorld'].map(P.fn).join('\n')}
${P.value('const dNum=','{')};${P.value('const PLW=[','[')};${P.value('const TRIO=[','[')};
world=myWorld(world0);const Q=pos(),T=[];
world.islands.forEach((s,i)=>{if(i<=Q.c)(s.npcs||[]).forEach((q,j)=>{const t=npcTask(i,j);if(t)T.push({who:q.name,key:String(q.name).split(/\\s+/).find(x=>NM[x])||'',isl:s.name,t:t.t,r:t.reward,k:t.k,b:t.r,done:npcDone(q.name)})})});dayThree(T).forEach((t,i)=>{t.top=i+1});
({here:world.islands[Q.c].name,next:Q.n>0?world.islands[Q.n]:null,reach:reach(),wall:Q.n>0?walled(+world.islands[Q.n].unlock||0):0,forts:FORTS.filter(q=>!fortWon(q)&&reach()>=q.u),g1:!passed('g1')&&total>=GATE.u,well:passed('g1')&&!(inv.pass&&inv.pass.well)&&!passed('g2')&&total>=WELL.u,need:q=>(q.need||[]).filter(id=>!fortWon(SIEGE[id])).map(id=>SIEGE[id].n),g2:!!(inv.pass&&inv.pass.well)&&!passed('g2')&&total>=SG2.u,lamps:lampN(),deep:(inv.deep&&inv.deep.at)||'',SG1,SWELL,SG2,S:streakInfo(),T,R:rhythm(),W:weekly(),today:entries.filter(isToday)})}`,ctx);
const T=ctx.total,say=(...a)=>console.log(...a.map(x=>main.look&&typeof x==='string'?x.replace(/ {3}\[[^\]]*\](\]|\.[\w.]+\])?/g,''):x)),sum=v=>(v<0?'−':'+')+num(Math.abs(v));
say(`День: ${day.toLocaleDateString('uk-UA',{weekday:'long',day:'numeric',month:'long',year:'numeric'})} (час: ${process.env.TZ||'цього комп\'ютера, додай --tz з міста капітана'})`);
say(`Нагорода: ${num(T)} беллі, записів ${entries.length}. Острів: ${out.here}.${out.wall?` Далі «${out.next.name}», але шлях туди закриває ${out.wall===1?'Брама Течії':'другий Хребет'}.`:out.next?` Далі «${out.next.name}», ще ${num(out.next.unlock-T)}.`:''}`);
if(!docs.inv&&T>=12e6)say('Файлу poster/inv немає, тому взяті форти й пройдені брами тут не враховано.');
say(`Серія: ${out.S.n} дн., множник ×${out.S.mult}${out.S.today?', сьогодні вже є запис':', сьогодні запису ще немає'}`);
const id=entries.map(e=>/^e(\d+)$/.exec(e._id)).filter(Boolean).map(m=>+m[1]);if(!main.look)say('Наступний вільний запис: entries/e'+String((id.length?Math.max(...id):0)+1).padStart(4,'0'));
say(`\nЗавдання людей на островах (★ три, що стоять у грі на виду, решта під кнопкою)${main.look?'':'. Сума остаточна, множники не додавай; у запис постав поле npc'}:`);for(const t of [...out.T].sort((a,b)=>(a.top||9)-(b.top||9)))say(`${t.top?' ★':'  '}${t.done?'✓':'·'} ${t.who} (${t.isl}): ${t.t} = +${num(t.r)}${main.look?'':`   npc: '${t.key}'`}`);
if(out.R.raid)say(`\nСуботній рейд, один на вибір, близько +${num(out.R.reward)}:`);else say(`\nВахта дня, одна на вибір, близько +${num(out.R.reward)} (до рейду ${out.R.left} дн.):`);for(const a of out.R.a)say(' · '+a[0]);
say(`\nКомпас тижня: ${out.W.t} (${out.W.theme}) = +${num(out.W.reward)}, лишилося ${out.W.left} дн.`);
const foe=[...(w.rivals||[]).map(r=>({...r,at:`rivals[${r.id}]`})),...(w.crowns||[]).map(r=>({...r,at:`crowns[${r.id}]`})),...w.islands.filter(s=>s.boss).map(s=>({...s.boss,unlock:s.unlock,isl:s.name,at:`islands[${s.id}].boss`}))].filter(r=>!r.defeated&&(r.rank||!r.isl&&!r.domain?T:out.reach)>=(+r.unlock||0));
say('\nСуперники, до яких капітан уже доплив:');for(const r of foe)say(` · ${r.name}${r.isl?' ('+r.isl+')':''}: ${r.challengeDone?'випробування пройдено, у грі чекає фінальний бій':'випробування: '+(r.how||'—')+`   [${r.at}.challengeDone]`}`);if(!foe.length)say(' · поки нікого');
{const L=out.forts.map(q=>` · ${q.n}: +${num(q.sum)}`);for(const[ok,S]of[[out.g1,out.SG1],[out.well,out.SWELL],[out.g2,out.SG2]])if(ok){const m=out.need(S);if(S.lamp&&out.lamps<S.lamp)m.push(`світло трьох ліхтарів, зараз горить ${out.lamps}`);L.push(` · ${S.n}: +${num(S.sum)}${m.length?', спершу потрібно: '+m.join(', '):''}`)}if(out.g2&&out.lamps<3)say(`\nЛіхтарі Підземного моря: горить ${out.lamps} з 3. ${out.deep?'Ліхтар запалює одна справжня справа, зроблена від дня спуску ('+out.deep.slice(0,10)+'): у грі треба причалити до ліхтаря й вибрати справу.':'Спершу треба спуститися в Колодязь Світу: «Море» → Колодязь → «Спуститися».'}`);if(L.length){say('\nШтурми, до яких капітан уже доріс (у грі: «Море» → форт на карті; того дня потрібна хоч одна справжня справа):');for(const l of L)say(l)}}
const crew=(w.crew||[]).filter(c=>!c.joined&&out.reach>=(+(w.islands.find(s=>s.id===c.island)||{}).unlock||0));if(crew.length){say('\nХто може приєднатися до команди:');for(const c of crew)say(` · ${c.name}: ${c.quest}   [crew[${c.id}].joined]`)}
if(w.plan&&w.plan.items){const L=w.plan.items;say(`\nПлан тижня ${w.plan.from} … ${w.plan.to}: виконано ${L.filter(q=>q.done>=q.target).length} з ${L.length}, за весь план +${num(w.plan.bonus||0)}${w.plan.paid?' (уже нараховано)':''}`);for(const q of L)say(` ${q.done>=q.target?'✓':'·'} ${q.label}: ${q.done||0} з ${q.target} ${q.unit||''}   [plan.items[${q.id}].done]`)}
// what the crew says at the Sunday fire about the week that is over
{vm.runInContext(fs.readFileSync(path.join(GAME,'talk.js'),'utf8')+';this.TALK=TALK',ctx);const F=vm.runInContext(`(()=>{const m=TALK.lastWeek(new Date()),q=TALK.week(entries,m),p=(world||world0).plan;return{...q,k:TALK.dk(m),name:TALK.span(q.mon,q.to),next:TALK.span(TALK.plus(m,7),TALK.plus(m,13)),plan:p&&TALK.pd(p.from)<=q.to&&TALK.pd(p.to)>=q.mon?TALK.advice(p):[],now:p&&TALK.pd(p.from)>=TALK.plus(m,7)}})()`,ctx);
 if(F.deeds){say(`\nНедільне вогнище, тиждень ${F.name}: ${sum(F.sum)}, справ ${F.deeds}, днів зі справами ${F.days} з 7${F.best?', найкращий тиждень за весь час':''}${(docs.inv||{}).fire===F.k?' (у грі вже відбулося)':''}`);for(const q of F.rec)say(` · рекорд: ${q.k} ${num(q.n)}${q.u} (було ${num(q.was)}${q.u})`);if(F.plan.length&&!F.now)say(` · команда радить план на ${F.next}: ${F.plan.map(x=>`${x.label} ${num(x.target)}${x.unit?' '+x.unit:''}`).join('; ')}`)}}
// the week of real deeds against the one before it: the fight with oneself
{const B=vm.runInContext(`(()=>{const m=TALK.monday(new Date()),b=TALK.plus(m,-7),s=L=>Math.max(0,L.reduce((q,e)=>q+(+e.amount||0),0)),g=${JSON.stringify((docs.inv||{}).self||{})};return{C:s(TALK.real(entries,m)),D:s(TALK.real(entries,b)),was:TALK.span(b,TALK.plus(b,6)),won:!!g.k&&+TALK.pd(g.k)===+m}})()`,ctx);
 if(B.D)say(`\nБій із собою (лише справжні справи, перемоги в грі не рахуються): цей тиждень ${num(B.C)}, двійник (${B.was}) ${num(B.D)}. ${B.won?'У грі вже переможено.':B.C>=B.D?'Цей тиждень сильніший, бій у неділю.':'Щоб обігнати себе до неділі, бракує '+num(B.D-B.C)+'.'}`)}
say('\nЗаписи за сьогодні:');for(const e of out.today)say(` · ${e._id}: ${e.title} (${sum(+e.amount||0)})`);if(!out.today.length)say(' · ще немає');
if(lost.length)say(`\nНе зараховано записів: ${lost.length}. Гра рахує лише те, що записано в ній самій.`);
if(main.look)say('\nЦе лише для відповіді на запитання. Справи капітан записує сам у грі, кнопкою «Записати справу»; у базу їх не пиши.');
