// ---------- wanted posters: everybody the captain has met, drawn as on the captain's own poster ----------
// The pictures lie in wp/<id>.js and come one by one, only when a poster is on the screen. The people in the game itself stay 3D.
const WANT=(()=>{
// id: [kind, sum, what for, name, who they are, from what bounty the captain can know them]
// kind: p pirate (name and sum come from the world), r the Patrol, wanted by the pirates themselves, l people of the shores, k children, w people of the wild islands, b foes of the islands, of the sea and of the great battles; f after it: a woman, m: several people
// the sixth: a bounty, or the battle they lead; the seventh: another line instead of ЖИВИМ ЧИ МЕРТВИМ
const D={
marta:['pf',0,'Нагодувала трьох утікачів, а рахунок виписала патрульним.'],
luka:['p',0,'Накреслив карту, на якій видно всі таємні ходи Патруля.'],
vereta:['pf',0,'Винесла з форту ключі від форту. Разом із дверима.'],
yarema:['p',0,'Полагодив піратський корабель так, що той став кращим за новий.'],
sonya:['pf',0,'Грала так весело, що варта затанцювала й проґавила втечу.'],
orest:['p',0,'Лікує всіх, кого Патруль наказав не лікувати.'],
taras:['p',0,'Сам розігнав облогу. Гарпуном і криком.'],
illia:['p',0,'Вибухи на складі Патруля. Каже, що то була наука.'],
zlata:['pf',0,'Літає над забороненими водами й ще й махає рукою.'],
bruno:['p',0,'Став між гарматами й селом. Гармати програли.'],
nika:['pf',0,'Розгадала шифр Патруля й виправила в ньому помилки.'],
arystarkh:['p',0,'Світить піратам у тумані. Попереджено тричі.'],
brovko:['p',0,'Хвалився, що він найнебезпечніший. Патруль про всяк випадок повірив.'],
damir1:['p',0,'Голосно сміявся просто в обличчя закону.'],
irma:['pf',0,'Полює на голови без дозволу й без жалю.'],
gordiy:['p',0,'Закував у ланцюги цілий конвой. Ключ викинув.'],
damir2:['p',0,'Зібрав команду, яка не боїться ночі.'],
shkval:['pm',0,'Нападають удвох, тікають у різні боки.'],
mor:['p',0,'Зник разом із флотом. Повернувся без флоту.'],
damir3:['p',0,'Світає там, де він стоїть. Навіть опівночі.'],
tidvar:['p',0,'Підняв із дна гірський хребет. На місце не поклав.'],
selva:['pf',0,'Сорок кораблів за одну ніч. Жодного не повернула.'],
kassian:['p',0,'Крикнув. Острів став двома островами.'],
grim:['p',0,'Буря, яку так і не вдалося заарештувати.'],
nok:['p',0,'Дописав карту світу. Дозволу у світу не питав.'],
korvin:['r',0,'Потопив сімнадцять кораблів і жодного разу не спитав імен.'],
brus:['r',0,'Зупинив абордаж одним кулаком. Абордаж був наш.'],
lira:['rf',0,'Украла пісню в цілого острова.'],
valen:['r',0,'Заборонив мріяти. Ми не послухалися.'],
sever:['r',2400000,'Перевіряє папери навіть у чайок.','Север Гранит','Капітан Патруля',5e6],
felitsia:['rf',9000000,'Восьмий рік тримає над морем дощ.','Феліція Дрізд','Комендант форту Мокра Чайка',12e6],
oskar:['r',31000000,'Проспав три облоги. Жодної не програв.','Оскар Моржен','Комендант форту Білий Зуб',45e6],
avreliy:['r',95000000,'Половина монет із митниці живе в нього в чоботях.','Аврелій Шовк','Комендант форту Золота Сіть',160e6],
melania:['rf',150000000,'Світить не тим, хто заблукав, а тим, хто ховається.','Меланія Присмерк','Комендант форту Останній Промінь',240e6],
izolda:['rf',420000000,'Збудувала форт із якорів наших кораблів.','Ізольда Криця','Комодор форту Залізна Хвиля',600e6],
severyn:['r',780000000,'Читає вирок двічі, бо йому подобається.','Северин Вирок','Віцеадмірал форту Край Закону',1200e6],
yaryna:['rf',52000000,'Має ключ від Хребта Світу й не дає навіть потримати.','Ярина Ключ','Хранителька Брами Течії',95e6],
bohdan:['r',52000000,'Сам собі замок. Відмикається лише на обід.','Богдан Замок','Хранитель Брами Течії',95e6],
kremin:['rf',210000000,'Стереже Колодязь Світу. Кулаками.','Домініка Кремінь','Віцеадміралка Патруля',330e6],
prokhor:['r',240000000,'Не випускає світло з-під води.','Прохор Мідний','Страж Донної Брами',360e6],
khariton:['l',1200,'Знає, де що лежить, і лише всміхається.'],
ulyana:['lf',640,'Продала патрульному ту саму рибу двічі.'],
lilya:['lf',3800,'Сидить під водою довше, ніж триває обшук.'],
petryk:['k',75,'Сховався на кораблі. На кожному кораблі.'],
ostap:['l',5100,'Налив Патрулю чаю й вивідав геть усе.'],
myron:['l',47000,'Продав Патрулю карту самого Патруля.'],
zirka:['kf',30,'Виміняла адміральський капелюх на цукерку.'],
hanna:['lf',9900,'Побачила обшук за тиждень до обшуку.'],
zenon:['l',8300,'Намалював острів, якого не мало бути. Острів є.'],
pantsyr:['l',2000,'Живе на черепасі й не платить за причал.'],
tysha:['l',900,'Мовчить дев\'ятий рік. Дуже підозріло.'],
frol:['l',15000,'Одним оком бачить більше, ніж Патруль усіма.'],
hnat:['l',12400,'Кує шаблі, які не хочуть здаватися.'],
vohnyan:['l',6600,'Його юшка підпалила сторожову вежу.'],
les:['l',4700,'Щовечора грає під вікнами суду. Суддя плаче.'],
vikhola:['lf',18000,'Вистежила слідопита, який вистежував її.'],
marysya:['lf',3300,'Лікує травами без печатки й дозволу.'],
khmarko:['l',1,'Сидить на хмарі. Дістати не вдалося.'],
buhai:['l',22000,'Тридцять років не програє. Псує всі ставки.'],
barkhan:['l',7700,'Водить пустелею тих, кого Патруль шукає.'],
iskra:['lf',2900,'Засвітила тисячу ліхтарів у ніч наказаної темряви.'],
tymko:['k',50,'Ставить забагато запитань. І на всі має відповідь.','Тимко','Юнга на твоєму кораблі',0],
rybalka:['l',400,'Сидить на пірсі й усе бачить.','Старий рибалка','Ловить рибу й новини',1e6],
korabel:['l',5800,'Будує швидше, ніж Патруль топить.','Корабел','Чекає на мілині',3e6],
miya:['lf',1500,'Продає карти, на яких Патруль намальовано смішно.','Мія','Торговка картами',5e6],
mokh:['l',3,'Не рухався сто років. Розшукують про всяк випадок.','Старий Мох','Живе на великій черепасі',12e6],
ustyna:['lf',2600,'Засвічує те, що наказано забути.','Устина','Доглядачка ліхтарів',330e6],
havrylo:['l',1900,'Пішов на дно й відмовився спливати на допит.','Гаврило','Колишній боцман',330e6],
bulba:['k',6,'Поставив три запитання й відчинив таємні двері.','Бульба','Дослідник',330e6],
cat:['b',1000000,'Умовив цілий порт зробити все завтра. Завтра не настало.','Ліньохвіст','Ворог Острова',0,'ЖИВИМ ЧИ СОННИМ'],
jelly:['b',7000000,'Украла тисячі вечорів. По одній хвилинці.','Скролер-Медуза','Ворог Острова',0,'ЖИВОЮ ЧИ ОФЛАЙН'],
b_son:['b',16000000,'Краде сили в тих, хто засиджується після опівночі.','Капітан Привид Сон','Ворог Острова',0,'ЖИВИМ ЧИ ВИСПАНИМ'],
b_sumniv:['b',190000000,'Шепотів кожному, що не впорається. Одного разу помилився.','Комендант Сірий Сумнів','Ворог Острова',0,'ЖИВИМ ЧИ ПЕРЕКОНАНИМ'],
vyr:['b',2500000,'Крутить кораблі, доки вони не забудуть, куди пливли.','Вартовий Виру','Морська подія',3e6,'ЖИВИМ ЧИ РОЗКРУЧЕНИМ'],
nihto:['b',12000000,'Команди немає, імені немає, а трюм повний перлин.','Капітан-Привид «Ніхто»','Корабель-привид',5e6,'ЖИВИМ ЧИ ПРИВИДОМ'],
kraken:['b',45000000,'Обіймає кораблі. Кораблі проти.','Кракен «Стара Пащека»','Морське чудовисько',2e7,'КРАЩЕ НЕ ЗУСТРІЧАТИ'],
serpent:['b',120000000,'Снідає островами. Обідає теж.','Морський Король «Довгий Голод»','Морське чудовисько',6e7,'КРАЩЕ НЕ ЗУСТРІЧАТИ'],
kovadlo:['bm',60000000,'Б\'ють за гроші. За великі гроші б\'ють двічі.','Брати Ковадла','Найманці','fogwar'],
siryi:['b',85000000,'Зібрав три флоти заради однієї голови.','Командор Сірий Плащ','Флагман мисливців','fogwar'],
sailas:['b',380000000,'Кує кайдани на замовлення. Знижок не робить.','Кат Цитаделі Сайлас','Плід Ланцюга','rescue'],
osteon:['b',640000000,'Ламає скелі головою. Скелі скаржаться.','Генерал Остеон','Кістяний панцир','liberation'],
murena:['bf',910000000,'Двадцять років тримала острів у кайданах.','Намісниця Мурена','Плід Мурени','liberation'],
shtorm:['b',1500000000,'Прийшов без запрошення. Разом із громом.','Генерал Шторм-Рогу','Права рука Грімвальда','crownwar'],
tin:['b',-1,'Стертий з усіх книжок. Разом із сумою.','Тінь Без Імені','Стертий Шостий правитель','lastwar','ІМ\'Я НЕВІДОМЕ'],
w_chobit:['w',12,'Приховує від слідства сотні лівих чобіт.','Дід Панько Лівий','Швець'],
w_pianino:['wf',2200,'Настроїла море на пів тону нижче.','Соломія Дієз','Настроювачка'],
w_chaynyk:['w',900,'Закипів просто під час допиту.','Пан Окріп','Чайний майстер'],
w_choven:['wf',2100,'Прописала ціле село під чужими човнами.','Баба Килина','Старостиха'],
w_syr:['k',8,'Проліз крізь дірку в сирі, а тоді крізь дірку в законі.','Мишко Дірка','Слідопит'],
w_zmii:['kf',45,'Тримає острів на мотузці. Відпустити відмовляється.','Орися Мотузка','Тримає острів'],
w_mlyny:['w',240,'Меле хмари на борошно. Уві сні.','Мірошник Дрімко','Мірошник'],
w_kavun:['wf',950,'Поцілила кавуном у прапор Патруля.','Тітка Горпина','Баштанниця'],
w_mayak:['wf',3,'Каже, що тут не живе. Світло тим часом горить.','Марічка Сірник','Тут не живе'],
w_kniha:['w',4900,'Поставив кому в наказі. Помилували всіх.','Писар Кома','Доглядає книгу'],
w_lihtar:['wf',2800,'Тисяча ліхтарів, і жоден не за розкладом.','Мальва Світлиця','Ліхтарниця'],
w_snihovyk:['w',90,'Стереже сніговика. Наказу такого не було.','Єфрейтор Бурулька','Вартовий сніговика'],
w_byvni:['wf',1100,'Співає звірові, а звір ходить через кордон.','Дарина Тихохода','Співає звірові'],
w_hoydalka:['w',800,'Перелітає кордон туди й назад. Щохвилини.','Юрко Гойда','Гойдальник'],
w_kryga:['w',610,'Напоїв погоню чаєм. Погоня залишилася.','Кок Самовар','Береже каву капітана'],
w_organ:['w',2700,'Здув фуражки з цілого почесного строю.','Маестро Протяг','Диригент вітру'],
w_kladovyshche:['wf',3100,'Зшиває вітрила тим, хто вже здався.','Тереза Полотняна','Вітрильниця'],
w_siaivo:['w',9200,'Спіймав північне сяйво й не здав його до скарбниці.','Северко Ловець','Спіймав сяйво'],
w_magnit:['wf',7400,'Притягнула три кораблі Патруля. За цвяхи.','Тітка Підкова','Ковалька з Магнітної Гори'],
w_burshtyn:['wf',5200,'Сховала в бурштин чийсь літній вечір.','Яніна Живиця','Бурштинарка'],
w_hrib:['w',1700,'Колись брехав. Тепер каже правду, і це гірше.','Правдомир Опеньок','Колишній брехун'],
w_plyashky:['wf',14000,'Продає блискавки без дозволу й без корка.','Громовиця Параска','Продає блискавки'],
w_vulyky:['w',4100,'Його бджоли відібрали в Патруля сніданок.','Пасічник Джміль','Друг великих бджіл'],
w_yakori:['wf',5700,'Виростила ліс із якорів Патруля.','Лісничиха Явдоха','Доглядає якорі'],
w_muzyky:['w',3600,'Почув долонями те, що говорили пошепки.','Кобзар Онисько','Слухає долонями'],
w_kyty:['wf',1300,'Її місто попливло без дозволу. Бо воно на киті.','Фросина Хвостова','Містянка'],
w_karusel:['w',2300,'Закрутив варту так, що вона присягнула морським коникам.','Ілько Карусельник','Господар каруселі'],
w_tsyrk:['w',700,'Розсмішив суддю. Вирок так і не дочитали.','Клоун Бублик','Репетирує двадцять років'],
w_vechir:['wf',2900,'Малює один захід. Сонце боїться поворухнутися.','Аглая Пензлик','Малює один захід'],
w_parasoli:['wf',1450,'Роздала втікачам парасолі. Тепер усі однакові.','Злива Спиця','Парасольниця'],
w_shahy:['w',1000,'Зупинив морський бій, бо був не їхній хід.','Секундант Пауза','Суддя партії'],
w_bazar:['w',3400,'Продає повітря тим, хто й так дихає.','Торговець Бульк','Продає повітря'],
w_hmary:['wf',6300,'Дала хмарі дозвіл на виліт, якого не дав Патруль.','Ясна Швартова','Диспетчерка хмари'],
w_nytka:['wf',5500,'Усі сліди ведуть до неї. Червоною ниткою.','Баба Нитка','Береже клубок'],
w_sontsia:['w',11000,'Розбудив сонце на годину раніше. Погоня проспала.','Сава Будило','Будить сонце'],
w_ryba:['w',2500,'Його село проковтнула риба. Село не скаржиться.','Староста Ковток','Голова села в рибі'],
w_sil:['w',1600,'Затримали його відображення. Сам пішов.','Солевар Дзеркал','Живе з відображенням'],
w_ravlyk:['w',1,'Тікає від Патруля третій рік. Досі в межах видимості.','Пан Поспішай','Мешканець вежі'],
w_veletni:['wf',3700,'Знає, коли прокинуться велетні. Не каже.','Садівниця Мохова','Доглядає велетнів'],
w_oko:['wf',8100,'Виписала окуляри тому, хто не мав нічого побачити.','Пані Вія','Лікарка Ока'],
w_palats:['wf',31000,'Отримала наказ приземлитися й вишила його на килимі.','Княжна Килимова','Господиня палацу'],
w_chas:['w',7,'Щороку молодшає. Документи не збігаються.','Боцман Навпаки','Молодшає щороку'],
w_derevo:['wf',4400,'Приспала вітер просто посеред погоні.','Нянька Вітрів','Присипляє вітри'],
w_mist:['wf',1800,'Підкупила варту мосту пиріжками.','Настя Пиріжниця','Пече посеред мосту'],
w_ryf:['w',3900,'Видув скляний форт. Тепер усі бачать, хто там спить.','Скляр Дзвін','Видуває кришталь'],
w_zirky:['w',10500,'Пасе зірки, за якими Патруль тримав курс.','Зоряний Пастух','Пасе впалі зірки'],
w_poshta:['wf',4200,'Відмовилася відкривати чужі листи.','Поштмейстерка Крайка','Остання пошта світу'],
w_pisok:['w',6800,'Затримав варту на три хвилини. Вони й досі тривають.','Годинникар Мить','Стереже пісок'],
};
// whose portraits lie in wp/
const DRAWN=new Set('marta luka vereta yarema sonya orest taras illia zlata bruno nika arystarkh brovko damir1 irma gordiy damir2 shkval mor damir3 tidvar selva kassian grim nok korvin brus lira valen sever felitsia oskar avreliy melania izolda severyn yaryna bohdan kremin prokhor khariton ulyana lilya petryk ostap myron zirka hanna zenon pantsyr tysha frol hnat vohnyan les vikhola marysya khmarko buhai barkhan iskra tymko rybalka korabel miya mokh ustyna havrylo bulba cat jelly b_son b_sumniv vyr nihto kraken serpent kovadlo siryi sailas osteon murena shtorm tin w_chobit w_pianino w_chaynyk w_choven w_syr w_zmii w_mlyny w_kavun w_mayak w_kniha w_lihtar w_snihovyk w_byvni w_hoydalka w_kryga w_organ w_kladovyshche w_siaivo w_magnit w_burshtyn w_hrib w_plyashky w_vulyky w_yakori w_muzyky w_kyty w_karusel w_tsyrk w_vechir w_parasoli w_shahy w_bazar w_hmary w_nytka w_sontsia w_ryba w_sil w_ravlyk w_veletni w_oko w_palats w_chas w_derevo w_mist w_ryf w_zirky w_poshta w_pisok'.split(' '));
const CSS=`
button.wp:focus-visible{outline:4px solid var(--gold);outline-offset:3px}.wp.dim{opacity:.94}
.lead.wleft{margin:18px 0 0;text-align:center}
#wantO{display:grid;place-items:center;padding:12px}#wantO[hidden]{display:none}
.wbig{position:relative;display:grid;justify-items:center;gap:12px;width:min(470px,100%);margin:auto}
.wbig .poster{padding-bottom:16px;max-width:min(470px,calc((100dvh - 470px)*1.25));min-width:min(310px,100%)}
.wbig .photo{cursor:default}.wbig .photo img{object-position:50% 30%}
.wbig .photo .face{position:absolute;inset:0;--fc:#dcbd7a!important}
.wbig h2.nm{font:400 clamp(28px,8vw,44px)/1.08 "Ruslan Display",serif;margin:9px 0 0;overflow-wrap:anywhere;text-wrap:balance;color:inherit}
.wbig .bounty{font-size:clamp(28px,8.6vw,46px);margin:5px 0 2px}
.wfor{font:italic 400 17px/1.35 "Old Standard TT",serif;margin:10px 4px 0;text-wrap:balance}
.wsm{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:end;margin-top:12px;padding-top:9px;border-top:2px solid #7a4a1c66;text-align:left}
.wsm p{font:400 12.5px/1.3 "Old Standard TT",serif;color:#5b3a17}.wsm b{font:400 19px/1.02 "Ruslan Display",serif;text-align:right;white-space:pre-line}
.wph{position:relative}.wbig .stamp{animation:none;top:auto;bottom:18px;right:-12px;z-index:2}
.wnav{position:sticky;z-index:2;bottom:4px;display:flex;gap:10px;align-items:center;justify-content:center;padding:5px;border-radius:14px;background:#1a1028e6}.wnav span{color:#fff;font:600 15px/1 var(--ui);min-width:62px;text-align:center}
#wantO .x{position:fixed;z-index:3;right:14px;top:14px}
@media(min-width:760px){.wbig .poster{max-width:470px}.wnav{position:fixed;top:50%;left:50%;bottom:auto;width:min(780px,96vw);margin:-28px 0 0;transform:translateX(-50%);justify-content:space-between;background:none;pointer-events:none}.wnav .mini{pointer-events:auto}.wnav span{display:none}}
.wold{position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(17% 11% at var(--sx) var(--sy),#9a662e3d,#9a662e1f 62%,#9a662e33 88%,transparent 100%),linear-gradient(90deg,transparent calc(var(--fx) - 9px),#7a4a1c2b calc(var(--fx) - 1px),#fff4d680 var(--fx),#fff4d626 calc(var(--fx) + 3px),transparent calc(var(--fx) + 10px)),linear-gradient(transparent calc(var(--fy) - 9px),#7a4a1c2b calc(var(--fy) - 1px),#fff4d680 var(--fy),#fff4d626 calc(var(--fy) + 3px),transparent calc(var(--fy) + 10px))}.wbig .wold{inset:7px}
@keyframes wlate{from{opacity:0}}
@media (prefers-reduced-motion:no-preference){.wim.late{animation:wlate .3s}.wbig.in .poster{animation:pop .3s cubic-bezier(.2,1.3,.4,1)}}`;
function ui(H){const{el,btn,icEl,faceEl,fmt}=H,st=document.createElement('style');st.textContent=CSS;document.head.append(st);
 const kind=id=>(D[id]||['l'])[0],sex=id=>kind(id)[1]||'',has=id=>!!D[id];
 const world=()=>H.world||{},find=id=>(world().crew||[]).find(c=>c.id===id)||(world().rivals||[]).find(r=>r.id===id)||(world().crowns||[]).find(k=>k.id===id);
 const npc=id=>{for(const s of world().islands||[])for(const q of s.npcs||[])if(H.npcLook(q.name)===id)return{q,s}};
 // «Ілля «Колба» Верес» → a name and a nickname
 const cut=n=>{const m=/^(.*?)\s*«(.+?)»[,\s]*(.*)$/.exec(n||'');if(!m)return[n||'',''];return[/^[А-ЯІЇЄҐ][а-яіїєґ']+$/.test(m[3])?m[1]+' '+m[3]:m[1],m[2]]};
 const isle=id=>(world().islands||[]).find(s=>s.boss&&H.bossId(s.boss)===id),war=id=>typeof(D[id]||[])[5]==='string'?H.war(D[id][5]):null,sumT=n=>n<0?'? ? ?':fmt(n);
 function info(id){const d=D[id];if(!d)return null;const k=d[0][0],o=find(id),n=o||d[3]?null:npc(id),b=k==='b'?isle(id):null,full=d[3]||(o?o.name:n?n.q.name:''),[name,nick]=cut(full),crew=o&&(world().crew||[]).includes(o),far=o&&!crew&&H.total<(+o.unlock||0);
  let who=d[4]||(o?(o.role||o.title||''):n?(n.q.who?n.q.who[0].toUpperCase()+n.q.who.slice(1):'')+' · '+n.s.name:'');if(b)who='Ворог острова '+b.name;if(k==='r'&&o)who=(o.title||'').replace(/^Морський [Пп]атруль\s*·\s*/,'')||'Морський Патруль';who=who&&(who[0].toUpperCase()+who.slice(1)).replace(/ (I+)$/,'\u00a0$1');
  const sum=crew?H.mateSum(o):o?+o.bounty||0:d[1],fr=o&&!far&&(crew?o.joined&&H.crewFruit(o):o.fruit),foe=o&&(H.relOf(H.relKey(id))||{}).v<0,W=war(id),won=o&&!crew?o.defeated:b?b.boss.defeated:W?(H.inv.wars||{})[W.id]:0;
  return{id,k,full,name,nick,who,sum:Math.round(sum),why:d[2],fruit:fr?fr.name:'',stamp:won?(o&&o.ally&&!foe?'СОЮЗНИК':'ПЕРЕМОЖЕНО'):''}}
 const alive=id=>{const k=kind(id)[0],s=sex(id);return(D[id]||[])[6]||(k==='k'?'ПОВЕРНУТИ ДО ВЕЧЕРІ':k==='l'||k==='w'?s==='f'?'ЛИШЕ ЖИВОЮ':'ЛИШЕ ЖИВИМ':s==='f'?'ЖИВОЮ ЧИ МЕРТВОЮ':s==='m'?'ЖИВИМИ ЧИ МЕРТВИМИ':'ЖИВИМ ЧИ МЕРТВИМ')};
 // puts the drawn portrait into a frame; when it cannot be had, or is slow to come, the frame shows the person as in the game
 function frame(f,id,now){const put=(u,late)=>{const i=document.createElement('img');i.className='wim'+(late?' late':'');i.alt='';i.decoding='async';i.draggable=false;i.onload=()=>{f.textContent='';f.append(i)};i.onerror=face;i.src=u;if(i.complete&&i.naturalWidth)i.onload()},face=()=>{if(!f.firstChild)f.append(faceEl(id==='kovadlo'?'kovadlo1':id,'full'))};
  const u=H.have(id);if(u){put(u);return f}if(!DRAWN.has(id)){face();return f}const go=()=>{const t=setTimeout(face,2500);H.pic(id).then(u=>put(u,1)).catch(face).finally(()=>clearTimeout(t))};if(now||typeof IntersectionObserver==='undefined'){go();return f}
  const io=new IntersectionObserver(L=>{if(L.some(x=>x.isIntersecting)){io.disconnect();go()}},{rootMargin:'300px'});io.observe(f);return f}
 // every sheet is folded and stained in its own way
 const old=id=>{const h=H.hashS('w'+id),e=el('i','wold');e.setAttribute('aria-hidden','true');[['sx',12+h%76],['sy',8+(h>>>7)%84],['fx',40+(h>>>13)%20],['fy',44+(h>>>18)%16]].forEach(([k,v])=>e.style.setProperty('--'+k,v+'%'));return e};
 function card(q,list){const d=el('button','wp');d.type='button';d.setAttribute('aria-label','Плакат: '+q.full);const f=frame(el('span','wf ph2'),q.id),how=alive(q.id);
  d.append(el('span','wh','РОЗШУК'),el('span','wa'+(how.length>17?' s':''),how),f,H.bits('wn',q.full),el('span','wb',sumT(q.sum)+' беллі'));if(q.who)d.append(H.bits('ws',q.who));d.append(H.foot(q.k==='r'));if(q.stamp)d.append(el('span','wst',q.stamp));d.append(old(q.id));d.addEventListener('click',()=>open(q.id,list));return d}
 // whom the captain already knows, group by group
 function groups(){const w=world(),t=H.total,R=H.reach(),P=w.islands&&w.islands.length?H.pos().c:-1,isl=w.islands||[],ix=id=>isl.findIndex(s=>s.id===id),ok=id=>has(id)&&info(id),patrol=r=>r.rank==='admiral'||kind(r.id)[0]==='r';
  const g=[],add=(k,n,h,s,L)=>{L=L.filter(ok);if(L.length)g.push({k,n,h,s,L:L.map(info)})};
  add('sea','Море','Плакати цього моря','Усі, за чиї голови Патруль обіцяє беллі. Нагорода друзів росте разом із твоєю і від дружби з тобою. Торкнися плаката, щоб роздивитися.',[...(w.crew||[]).filter(c=>c.joined),...(w.rivals||[]).filter(r=>t>=(+r.unlock||0)&&!patrol(r)),...(w.crowns||[]).filter(k=>t>=(+k.unlock||0)),...(w.crew||[]).filter(c=>!c.joined&&ix(c.island)>=0&&ix(c.island)<=P)].map(x=>x.id));
  const own=Object.keys(D).filter(id=>typeof D[id][5]==='number'&&kind(id)[0]!=='b'&&(R>=D[id][5]&&(D[id][5]!==330e6||kind(id)[0]==='r'||H.inv.deep)));
  add('law','Патруль','Кого розшукують пірати','Вільне Братство теж має фарбу, папір і довгу пам\'ять.',[...(w.rivals||[]).filter(r=>t>=(+r.unlock||0)&&patrol(r)).map(r=>r.id),...own.filter(id=>kind(id)[0]==='r')]);
  const men=[];isl.forEach((s,i)=>{if(i<=P)for(const q of s.npcs||[])men.push(H.npcLook(q.name))});
  add('men','Люди берегів','Люди берегів','Патруль розшукує кожного, хто хоч раз допоміг піратам. Навіть чаєм.',[...own.filter(id=>'lk'.includes(kind(id)[0])),...new Set(men)]);
  add('boss','Боси','Боси, ватажки й чудовиська','Жоден форт їх не спіймав. За таких платять найбільше тому, хто вже подужав власну лінь, втому й сумнів.',Object.keys(D).filter(id=>{if(kind(id)[0]!=='b')return false;const b=isle(id),W=war(id);return b?ix(b.id)<=P:W?t>=W.u:D[id][5]>0&&t>=D[id][5]}));
  const met=(H.inv.post||{}).m||{};add('wild','Дикі острови','Дикі острови','Ті, з ким ти познайомився на диких островах.',Object.keys(D).filter(id=>id.startsWith('w_')&&met[id.slice(2)]));return g}
 // one group at a time: the names of the groups are buttons above the posters
 let grp='sea';
 function board(box,Q){const G=groups(),all=G.flatMap(x=>x.L.map(q=>q.id)),left=Object.keys(D).length-all.length;if(Q.ot.length)G.splice(1,0,{k:'cap',n:'Капітани',h:'Капітани з інших берегів',s:'Живі люди зі своїми справами. Торкнися плаката, щоб роздивитися капітана.',N:Q.ot});G.splice(1,0,{k:'fr',n:'Мої друзі',h:Q.head[0],s:Q.fr.length?Q.head[1]:'',N:Q.fr,foot:Q.foot});if(!G.some(x=>x.k==='sea'))G.unshift({k:'sea',n:'Море',h:'Плакати цього моря',s:'Перший плакат на дошці завжди твій. Решта з\'явиться, щойно ти когось зустрінеш.',L:[]});if(!G.some(x=>x.k===grp))grp='sea';
  if(G.length>1){const r=el('div','rtabs wtabs');r.setAttribute('role','group');r.setAttribute('aria-label','Чиї плакати показати');for(const x of G){const b=btn('mini'+(x.k===grp?' on':''),x.n+' · '+((x.N||x.L).length+(x.k==='sea'?1:0)),()=>{grp=x.k;H.again();const q=document.querySelector('.wtabs .on');if(q)q.focus({preventScroll:true})});b.setAttribute('aria-pressed',String(x.k===grp));r.append(b)}box.append(r)}
  const x=G.find(x=>x.k===grp),g=el('div','wgrid');box.append(el('h2','tt sm',x.h));if(x.s)box.append(el('p','lead',x.s));const aged=(d,k)=>{d.append(old(k));return d};if(x.k==='sea')g.append(aged(H.own(),'cap'));for(const q of x.N||x.L)g.append(x.N?aged(q,q.getAttribute('aria-label')):card(q,all));if(g.firstChild)box.append(g);if(x.foot)box.append(x.foot);
  if(left>0&&!x.N)box.append(el('p','lead wleft','Ще '+left+' '+(left%10===1&&left%100!==11?'плакат чекає':left%10>1&&left%10<5&&(left%100<10||left%100>20)?'плакати чекають':'плакатів чекають')+' там, куди ти ще не доплив.'))}
 let O=null,list=[],at=0,from=null;
 function close(){if(!O||O.hidden)return;O.hidden=true;if(from&&from.isConnected)from.focus({preventScroll:true})}
 function open(id,L){if(!info(id))return;if(!O){O=el('div','ovl');O.id='wantO';O.setAttribute('role','dialog');O.setAttribute('aria-modal','true');O.setAttribute('aria-label','Плакат розшуку');document.body.append(O);O.addEventListener('click',e=>{if(e.target===O||e.target.classList.contains('wbig'))close()});let x0=null;O.addEventListener('pointerdown',e=>{x0=e.clientX});O.addEventListener('pointerup',e=>{if(x0!==null&&Math.abs(e.clientX-x0)>60)step(e.clientX<x0?1:-1);x0=null});O.addEventListener('pointercancel',()=>{x0=null})}
  if(O.hidden||!O.childNodes.length)from=document.activeElement;list=L&&L.includes(id)?L:[id];at=list.indexOf(id);draw();O.hidden=false;fit();O.querySelector('.x').focus({preventScroll:true})}
 // a low window gets the same sheet, only smaller; what still does not fit is scrolled
 function fit(){const p=O&&!O.hidden&&O.querySelector('.poster');if(!p)return;p.style.zoom='';const n=O.querySelector('.wnav'),wide=innerWidth>=760,h=p.offsetHeight,room=innerHeight-24-(wide||!n?0:n.offsetHeight+12);if(h>room)p.style.zoom=Math.max(wide?.8:.88,room/h).toFixed(3)}
 addEventListener('resize',fit);
 const step=n=>{if(list.length<2)return;at=(at+n+list.length)%list.length;draw();fit()};
 function draw(){const q=info(list[at]),b=el('div','wbig in'),p=el('section','poster');O.textContent='';O.scrollTop=0;const x=btn('x','✕',close);x.setAttribute('aria-label','Закрити');
  p.append(el('h1',null,'РОЗШУК'),el('div','sub',alive(q.id)));const ph=el('div','wph');ph.append(frame(el('div','photo'),q.id,1));if(q.stamp)ph.append(el('div','stamp',q.stamp));p.append(ph,el('h2','nm',q.name));if(q.nick)p.append(el('div','epi','«'+q.nick+'»'));if(q.fruit)p.append(el('div','ptag','Сила: '+q.fruit));
  const s=el('div','bounty');s.append(el('span',null,sumT(q.sum)),el('span','cur','беллі'));p.append(s);if(q.who)p.append(el('div','rank',q.who));p.append(el('p','wfor',q.why));
  const f=el('div','wsm'),pir=q.k==='r';f.append(el('p',null,pir?'Хто зустріне, хай пливе в інший бік і попередить решту. Нагороду зібрано по монеті, тому видамо теж монетами.':q.k==='p'||q.k==='b'?'Хто бачив, хай сповістить найближчий форт. За зламані щогли, розбиті серця й утрачені капелюхи Патруль не відповідає.':'Не лякати й не ображати. Про зустріч сповістити найближчий форт і, якщо можна, передати вітання.'),el('b',null,pir?'Вільне\nБратство':'Морський\nПатруль'));p.append(f,old(q.id));
  b.append(p);if(list.length>1){const n=el('div','wnav');n.append(btn('mini','Назад',()=>step(-1)),el('span',null,(at+1)+' з '+list.length),btn('mini','Далі',()=>step(1)));b.append(n)}O.append(x,b)}
 addEventListener('keydown',e=>{if(!O||O.hidden)return;if(e.key==='Escape'){e.stopImmediatePropagation();close()}else if(e.key==='ArrowRight')step(1);else if(e.key==='ArrowLeft')step(-1)},true);
 return{board,open,has,info,close,card,D,pick(k){grp=k}}}
return{ui,D}})();
