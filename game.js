// The game layer. Everything here is worked out from the saved answers and rounds,
// so past work counts, two devices agree, and nothing can be earned without doing math.
const GAME=(()=>{
const DAY=864e5,pad=n=>String(n).padStart(2,'0');
const dayKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())};
const weekKey=t=>{const d=new Date(t);d.setHours(12,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);return dayKey(d)};
const prevWeek=k=>{const d=new Date(k+'T12:00:00');d.setDate(d.getDate()-7);return dayKey(d)};
const WEEK_GOAL=3,DAY_MIN=3; // practice days a week, answers that make a practice day

/* ---------- levels and what they unlock ---------- */
const RANKS=['Point','Segment','Ray','Angle','Scalene','Isosceles','Right Triangle','Altitude','Median','Bisector','Incircle','Circumcircle','Euler Line','Geometer'];
const need=l=>50*l*(l-1); // total XP to reach level l
const levelOf=xp=>{let l=1;while(need(l+1)<=xp)l++;return l};
const rank=l=>RANKS[Math.min(l,RANKS.length)-1];
const UNLOCKS=[
 {l:2,k:'pen',id:'blue',n:'Blue ink',c:'#4f7bff'},{l:3,k:'pen',id:'orange',n:'Orange ink',c:'#ff6a2b'},{l:4,k:'look',id:'sky',n:'Sky look',c:'#45a5f5'},
 {l:5,k:'pen',id:'green',n:'Green ink',c:'#1fa971'},{l:6,k:'look',id:'mint',n:'Mint look',c:'#2cc295'},{l:7,k:'pen',id:'violet',n:'Violet ink',c:'#a06bff'},
 {l:8,k:'look',id:'pink',n:'Pink look',c:'#f573a8'},{l:10,k:'pen',id:'prism',n:'Prism ink',c:'conic-gradient(#ff6a2b,#ffd23f,#1fa971,#4f7bff,#a06bff,#ff6a2b)'},{l:12,k:'look',id:'gold',n:'Gold look',c:'#f2b21b'}];

/* ---------- trophies: v(state) gives how far along, n is the target ---------- */
const TROPHIES=[
 // degrees turned: one correct answer is one degree
 {id:'d30',g:'Turning the dial',n:30,t:'30 Degrees',d:'Get 30 answers right. Each one is a degree.',v:s=>s.c.right},
 {id:'d90',g:'Turning the dial',n:90,t:'Right Angle',d:'Get 90 answers right.',v:s=>s.c.right},
 {id:'d180',g:'Turning the dial',n:180,t:'Straight Line',d:'Get 180 answers right.',v:s=>s.c.right},
 {id:'d360',g:'Turning the dial',n:360,t:'Full Turn',d:'Get 360 answers right.',v:s=>s.c.right},
 {id:'s10',g:'Sessions',n:1,t:'Tuned Up',d:'Finish Session 10.',v:s=>s.c.s10},
 {id:'s11',g:'Sessions',n:1,t:'Double Vision',d:'Finish Session 11.',v:s=>s.c.s11},
 {id:'s12',g:'Sessions',n:1,t:'Mock Survivor',d:'Finish Session 12.',v:s=>s.c.s12},
 {id:'labs',g:'Sessions',n:10,t:'Field Trip',d:'Finish the problems in all 10 lessons.',v:s=>s.c.labs},
 {id:'fix5',g:'Fixing mistakes',n:5,t:'Second Look',d:'Fix 5 problems you once missed.',v:s=>s.c.fixed},
 {id:'fix20',g:'Fixing mistakes',n:20,t:'Comeback',d:'Fix 20 problems you once missed.',v:s=>s.c.fixed},
 {id:'stuck',g:'Fixing mistakes',n:10,t:'It Stuck',d:'Get 10 problems right again, 3 or more days later.',v:s=>s.c.kept},
 {id:'clear',g:'Fixing mistakes',n:1,t:'Clean Slate',d:'Clear a retry list that once had 5 or more on it.',v:s=>s.c.cleared},
 {id:'row7',g:'Sharp work',n:7,t:'On a Roll',d:'Get 7 right in a row.',v:s=>s.c.bestRow},
 {id:'row15',g:'Sharp work',n:15,t:'Unbroken',d:'Get 15 right in a row.',v:s=>s.c.bestRow},
 {id:'solo',g:'Sharp work',n:25,t:'No Clue Needed',d:'Solve 25 problems first try, without a clue.',v:s=>s.c.solo},
 {id:'root',g:'Sharp work',n:15,t:'Radical',d:'Give 15 right answers with a √ in them.',v:s=>s.c.roots},
 {id:'both',g:'Sharp work',n:3,t:'Both of Them',d:'Find both possible angles, first try, 3 times.',v:s=>s.c.both},
 {id:'trap3',g:'Sharp work',n:3,t:'Not Fooled',d:'Catch 3 impossible triangles.',v:s=>s.c.traps},
 {id:'trap12',g:'Sharp work',n:12,t:'Trap Master',d:'Catch 12 impossible triangles.',v:s=>s.c.traps},
 {id:'eye',g:'Round records',n:10,t:'Sharp Eye',d:'Score 10 out of 10 in Which Tool?',v:s=>s.c.best_tools},
 {id:'mock8',g:'Round records',n:8,t:'Contest Ready',d:'Score 8 or more in a Mock round.',v:s=>s.c.best_mock},
 {id:'mock10',g:'Round records',n:10,t:'Perfect Paper',d:'Score 10 out of 10 in a Mock round.',v:s=>s.c.best_mock},
 {id:'live10',g:'Round records',n:10,t:'Still Standing',d:'Clear 10 in Three Lives.',v:s=>s.c.best_lives},
 {id:'live25',g:'Round records',n:25,t:'Last One Standing',d:'Clear 25 in Three Lives.',v:s=>s.c.best_lives},
 {id:'week2',g:'Showing up',n:2,t:'Regular',d:'Hit your weekly goal 2 weeks in a row.',v:s=>s.c.bestWeeks},
 {id:'week6',g:'Showing up',n:6,t:'Season Ticket',d:'Hit your weekly goal 6 weeks in a row.',v:s=>s.c.bestWeeks},
 {id:'goals',g:'Showing up',n:5,t:'Triple Play',d:'Finish all three daily goals on 5 days.',v:s=>s.c.fullDays},
 {id:'boss1',g:'Bosses',n:1,t:'Boss Down',d:'Beat a boss triangle.',v:s=>s.c.bosses},
 {id:'boss5',g:'Bosses',n:5,t:'Giant Slayer',d:'Beat 5 different bosses.',v:s=>s.c.bosses},
 {id:'boss9',g:'Bosses',n:9,t:'Crown Taker',d:'Beat all 9 bosses.',v:s=>s.c.bosses},
 {id:'gold1',g:'Mastery',n:1,t:'Gold Standard',d:'Earn your first gold medal.',v:s=>medals(s,3)},
 {id:'kit',g:'Mastery',n:10,t:'Full Toolbox',d:'Earn silver or better on 10 tools.',v:s=>medals(s,2)},
 {id:'allgold',g:'Mastery',n:13,t:'Master of Triangles',d:'Earn gold on all 13 tools.',v:s=>medals(s,3)},
 {id:'nemesis',g:'Hidden',n:1,t:'Nemesis',d:'Beat a problem that had beaten you 3 times.',v:s=>s.c.nemesis,hide:'It keeps beating you. Until it doesn’t.'},
 {id:'neg',g:'Hidden',n:1,t:'Below Zero',d:'Get a negative answer exactly right.',v:s=>s.c.neg,hide:'Look on the other side of the number line.'}
];

/* ---------- medals, one per tool ---------- */
const MED=['none','bronze','silver','gold'];
const medals=(s,tier)=>Object.values(s.med).filter(t=>t>=tier).length;
const newTool=()=>({right:0,first:0,days:new Set(),ring:[],last:0});
const rate=m=>m.ring.length?m.ring.reduce((a,b)=>a+b,0)/m.ring.length:0;
const tierOf=m=>m.first>=10&&m.days.size>=3&&m.ring.length>=10&&rate(m)>=.8?3:m.first>=6&&m.days.size>=2?2:m.right>=3?1:0;
const more=(n,w)=>n+' more '+w+(n===1?'':'s');
function nextMedal(m,tier){
 if(tier===3)return'Mastered';
 if(tier===0)return more(Math.max(1,3-m.right),'right answer')+' for bronze';
 const[f,d,n]=tier===1?[6,2,'silver']:[10,3,'gold'],a=[];
 if(m.first<f)a.push(more(f-m.first,'first try')+'');
 if(m.days.size<d)a.push('practice on '+more(d-m.days.size,'day'));
 if(!a.length)a.push('get 8 of your last 10 first try');
 return a.join(', ').replace(/first trys/,'first tries').replace(/^./,c=>c.toUpperCase())+' for '+n}
const RUST=14*DAY;

/* ---------- bosses: one family of tools each, beaten in order ---------- */
const BOSSES=[
 {id:'slant',n:'Slant',hp:16,c:'#ff8a55',p:[[14,96],[108,96],[30,18]],gens:['aas','count','ssa'],d:'Law of Sines',say:'Match my sides if you can.'},
 {id:'cosmo',n:'Cosmo',hp:16,c:'#6fd6ae',p:[[8,92],[112,96],[72,24]],gens:['cside','cang','shape','ship','para'],d:'Law of Cosines',say:'No matched pairs here.'},
 {id:'haff',n:'Big Half',hp:16,c:'#ffd23f',p:[[8,96],[112,96],[60,30]],gens:['sarea','aang','heron','earea'],d:'Area',say:'You always forget half of me.'},
 {id:'ringer',n:'The Ringer',hp:16,c:'#8fb0ff',p:[[20,84],[100,84],[60,14]],gens:['circ','cside2','rcirc','scirc','eR'],d:'The circle around',say:'You will go in circles.'},
 {id:'pip',n:'Pip',hp:16,c:'#ffa3c4',p:[[8,98],[112,98],[60,10]],gens:['inr','rap','heron','eper'],d:'The circle inside',say:'What matters is on the inside.'},
 {id:'cleaver',n:'Cleaver',hp:16,c:'#c9a8ff',p:[[8,96],[112,96],[46,14]],gens:['bis','med','stew'],d:'Lines from a corner',say:'I split everything unfairly.'},
 {id:'mirage',n:'Mirage',hp:16,c:'#c9cfe6',p:[[10,94],[110,94],[60,16]],gens:['trap','count','ssa','aang'],d:'Traps and hidden triangles',say:'Am I even here?'},
 {id:'twins',n:'Twin Theta',hp:16,c:'#ffb35c',p:[[14,96],[106,96],[60,12]],gens:['dbl','iso','sum','sab','back'],d:'Double angles and sums',say:'Two of us. One of you.',after:'s11'},
 {id:'rex',n:'Hypotenuse Rex',hp:22,c:'#ff7a7a',p:[[10,98],[110,98],[60,30]],gens:['aas','count','cside','cang','sarea','heron','rcirc','inr','bis','med','eR','trap','dbl','sab'],d:'Everything',say:'I am the longest side.'}];

// What they say when a fight opens. Each boss has its own lines, plus its `say`, plus the ones anybody might use.
const TAUNTS={
 slant:['Is that a sine of weakness?','I have seen sharper angles on a beach ball.','You could not find my opposite side with a map.','My angles add up to 180. Your chances add up to 0.'],
 cosmo:['Pythagoras called. Even he can’t help you here.','You are one −2ab cos C short of a clue.','You will solve me when c² freezes over.','Your best move so far is a cos for concern.'],
 haff:['I cover more area than your excuses.','Half base times height. Half effort times you.','I am all area. You are all error.','Heron needed three sides. You will need a miracle.'],
 ringer:['I turn 360 degrees. You turn in blank pages.','I run circles around triangles like you.','My diameter is 2R. Your odds are 0.','I pass through every corner. You will be stuck in one.'],
 pip:['I am small, but so is your score.','I touch all three sides. You won’t even touch me.','My radius is bigger than your chances.','Aww. Did you bring your own little semiperimeter?'],
 cleaver:['I’ll cut you down to size. Then I’ll bisect the size.','Stewart has a theorem. You have a blank page.','One line from me and you fall to pieces.','I met you halfway. That is called a median. You are welcome.'],
 mirage:['I might not exist. Same goes for your answer.','Two triangles, one triangle, no triangle. Lost already?','Go on, trust the picture. I drew it.','My sides don’t add up. Neither does your plan.'],
 twins:['Double the angle. Double the trouble.','You can’t even handle one theta.','We finish each other’s identities.','Say sin 2θ is 2 sin θ. Go on. We dare you.'],
 rex:['Bow, little leg. The hypotenuse is here.','I have squared bigger problems than you.','I am a² + b². You are the remainder.','Every tool you own, and not one clue.'],
 any:['Your pencil is shaking. I can measure the amplitude.','I’ve met obtuse angles quicker than you.','Show your work. I need a laugh.','The probability of you winning? Let’s round down.','You must be 90 degrees. You always think you’re right.','I ate a calculator for breakfast. You are lunch.']};
// Any line but the last one heard. The boss's own lines come up more often than the shared ones.
const taunt=(b,not)=>{const own=[b.say,...TAUNTS[b.id]],a=(Math.random()<.75?own:TAUNTS.any).filter(t=>t!==not);return a[Math.random()*a.length|0]};

/* ---------- daily goals: picked from what needs work when the day starts ---------- */
const hash=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt())>>>0;return h};
function questsFor(day,s){const h=hash(day),missed=[...s.keys.values()].filter(k=>!k.ok).length;
 const weak=GRID.filter(k=>k!=='trap').map((k,i)=>{const m=s.tools[k]||newTool();return[k,(s.med[k]||0)+rate(m)+((h>>i)%7)/20]}).sort((a,b)=>a[1]-b[1])[0][0];
 const extra=[{id:'tool6',n:6,t:'Pick the right tool 6 times',go:'tools'},{id:'row5',n:5,t:'Get 5 right in a row',go:'daily'},{id:'trap1',n:1,t:'Catch an impossible triangle',go:'trap'},{id:'solve5',n:5,t:'Solve 5 problems',go:'daily'}][h%4];
 return[missed?{id:'fix1',n:1,t:'Fix a problem you missed',go:'fix'}:{id:'solo3',n:3,t:'Solve 3 without a clue',go:'daily'},
  {id:'weak',n:2,t:'Solve 2 with '+TOOLS[weak][0],go:'drill',tool:weak},extra].map(q=>({...q,at:0}))}
const Q_XP=15,Q_ALL=20;

/* ---------- replay every answer in order ---------- */
function replay(log,runs,now=Date.now()){
 const s={xp:0,c:{right:0,fixed:0,kept:0,cleared:0,bestRow:0,solo:0,roots:0,both:0,traps:0,nemesis:0,neg:0,bosses:0,labs:0,s10:0,s11:0,s12:0,best_tools:0,best_mock:0,best_trap:0,best_lives:0,bestWeeks:0,fullDays:0},
  row:0,keys:new Map(),picks:new Map(),tools:{},med:{},tro:{},gains:{},days:{},weeks:{},quests:[],day:''};
 const labs=new Set();let peak=0,rowRun=null;
 const ev=[...log.map(r=>[r,0]),...runs.map(r=>[r,1])].sort((a,b)=>a[0].t-b[0].t||a[1]-b[1]);
 for(const[r,isRun]of ev){const g=[],give=(n,why)=>{s.xp+=n;g.push([why,n])},day=dayKey(r.t);
  if(day!==s.day){s.day=day;s.quests=questsFor(day,s)}
  const hit={};
  if(isRun){const full=r.max>0&&r.score>=r.max;
   if(/^s1[012]$/.test(r.kind)){give(30,'Session finished');s.c[r.kind]=1}else if(r.max>=3)give(10,'Round finished');
   if(full&&r.max>=6)give(15,'Perfect round');
   if(r.kind==='lesson'){labs.add(r.name);s.c.labs=Math.max(s.c.labs,labs.size)}
   if(r.boss&&r.beat){const k='boss_'+r.boss;give(s.c[k]?10:40,'Boss beaten');s.c[k]=1;s.c.bosses=BOSSES.filter(b=>s.c['boss_'+b.id]).length}
   const b='best_'+r.kind;if(b in s.c)s.c[b]=Math.max(s.c[b],r.kind==='lives'?r.cleared||0:Math.floor(r.score));
   const p=r.snap;if(p){s.xp=Math.max(s.xp,p.xp||0);for(const k in p.c||{})s.c[k]=Math.max(s.c[k]||0,p.c[k]);for(const k in p.med||{})s.med[k]=Math.max(s.med[k]||0,p.med[k]);for(const id of p.tro||[])s.tro[id]??=r.t}
  }else{
   s.days[day]=(s.days[day]||0)+1;
   if(s.days[day]===DAY_MIN){const w=weekKey(r.t);s.weeks[w]=(s.weeks[w]||0)+1;s.c.bestWeeks=Math.max(s.c.bestWeeks,weekRow(s,w))}
   const good=r.key?r.ans>0:!!r.ok;
   if(r.key){const old=s.keys.get(r.key),near=old?.right&&r.t-old.right<DAY*.8,m=s.tools[r.tool]||(s.tools[r.tool]=newTool());
    if(r.pick)give(near?1:2,'Right tool'),hit.pick=1;
    if(good){
     if(near)give(3,'Solved again');
     else if(r.ok&&r.ans===1)give(r.quiet||r.tool==='trap'?12:10,r.tool==='trap'?'Not fooled':'Solved');
     else if(r.ok)give(7,'Solved, as a decimal');else give(6,'Solved on the second try');
     if(r.ok&&!near){
      if(!r.hint&&!r.quiet&&r.tool!=='trap'){give(2,'No clue');s.c.solo++}
      if(old&&!old.ok&&old.run!==r.run){give(6,'Fixed an old miss');s.c.fixed++;hit.fix=1;if(old.lost>=3)s.c.nemesis=1}
      else if(old?.right&&r.t-old.right>=3*DAY){give(4,'Still remembered');s.c.kept++}}
     if(r.ok&&!r.hint)hit.solo=1;
     if(r.tool==='trap'&&r.ok)s.c.traps++,hit.trap=1;
     const v=String(r.given??'');if(/√/.test(v))s.c.roots++;if(/^[−-]/.test(v)&&r.ans===1)s.c.neg=1;
     if(r.ok&&/^(ssa|aang)/.test(r.key)&&/ and /.test(v))s.c.both++;
     hit.solve=1;m.right++;if(r.ok){m.first++;m.days.add(day)}m.last=r.t}
    else give(2,'Worked it through');
    m.ring.push(+!!r.ok);if(m.ring.length>10)m.ring.shift();
    s.med[r.tool]=Math.max(s.med[r.tool]||0,tierOf(m));
    s.keys.set(r.key,{ok:!!r.ok,run:r.run,right:good?r.t:old?.right||0,lost:(old?.lost||0)+(r.ok?0:1)});
    const left=[...s.keys.values()].filter(k=>!k.ok).length;peak=Math.max(peak,left);if(!left&&peak>=5)s.c.cleared=1;if(!left)peak=0;
   }else if(good){const id=r.tk||'rec'+r.rec,near=r.t-(s.picks.get(id)||0)<DAY*.8;give(near?1:r.tk?3:2,r.tk?'Right tool':'Remembered');s.picks.set(id,r.t);if(r.tk)hit.pick=1}
   if(good){s.c.right++;s.row=r.run===rowRun?s.row+1:1;rowRun=r.run;s.c.bestRow=Math.max(s.c.bestRow,s.row);if(s.row%5===0)give(5,s.row+' in a row')}else{s.row=0;rowRun=r.run}
   for(const q of s.quests){if(q.at>=q.n)continue;
    q.at=q.id==='row5'?Math.max(q.at,Math.min(q.n,s.row)):q.at+(({tool6:hit.pick,trap1:hit.trap,solve5:hit.solve,fix1:hit.fix,solo3:hit.solo,weak:hit.solve&&r.tool===q.tool})[q.id]?1:0);
    if(q.at>=q.n){give(Q_XP,'Daily goal');if(s.quests.every(x=>x.at>=x.n)){give(Q_ALL,'All three goals');s.c.fullDays++}}}
  }
  for(const t of TROPHIES)if(!s.tro[t.id]&&t.v(s)>=t.n)s.tro[t.id]=r.t;
  if(r.id)s.gains[r.id]=g}
 const today=dayKey(now);if(s.day!==today){s.day=today;s.quests=questsFor(today,s)}
 const w=weekKey(now);s.week=s.weeks[w]||0;s.weekRow=weekRow(s,s.week>=WEEK_GOAL?w:prevWeek(w));
 s.level=levelOf(s.xp);s.rank=rank(s.level);s.from=need(s.level);s.to=need(s.level+1);
 return s}
const weekRow=(s,w)=>{let n=0;while((s.weeks[w]||0)>=WEEK_GOAL){n++;w=prevWeek(w)}return n};
// Stored with each finished round, so a new device never shows less than was earned.
const snap=s=>({xp:s.xp,c:{...s.c},med:{...s.med},tro:Object.keys(s.tro)});
// Unearned trophies, closest first
const closest=(s,n)=>{const seen=new Set();return TROPHIES.filter(t=>!s.tro[t.id]&&!t.hide).map(t=>({t,at:Math.min(t.n,t.v(s)||0)})).sort((a,b)=>b.at/b.t.n-a.at/a.t.n||a.t.n-b.t.n).filter(x=>!seen.has(x.t.g)&&seen.add(x.t.g)).slice(0,n)};
const rusty=(s,k,now=Date.now())=>!!(s.med[k]&&s.tools[k]?.last&&now-s.tools[k].last>RUST);
return{replay,snap,closest,rusty,nextMedal,newTool,levelOf,need,rank,TROPHIES,UNLOCKS,BOSSES,taunt,MED,WEEK_GOAL,DAY_MIN,Q_XP,Q_ALL,dayKey,weekKey}
})();
if(typeof module!=='undefined')module.exports={GAME};
