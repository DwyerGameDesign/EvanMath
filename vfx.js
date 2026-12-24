// Visual effects only. Nothing here changes what the site says, scores or saves.
// app.js announces moments ('tl-fx' events) and this file decorates them; without it the site works the same.
// Pixel effects come from pixelfx (MIT), see vendor/pixelfx. Mock rounds never announce answers, so nothing leaks.
import {core,collect,spark,crit,slash,blast,firework,poof,flame,wipe} from './vendor/pixelfx/pixelfx.js';
const {createFrame,clearFrame,createFx,composite,sparkle,WHITE,mix,hex,toHex}=core;

const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const app=$('#app'),still=matchMedia('(prefers-reduced-motion:reduce)'),calm=()=>still.matches;
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],lerp=(a,b,t)=>a+(b-a)*t;
const INK='#171c44',SUN='#ffd23f',HOT='#ff6a2b',BLUE='#4f7bff',GREEN='#1fa971',PINK='#f573a8',VIOLET='#a06bff';
// A dark-to-bright ramp around one color. It stops short of white so it still shows on paper.
const ramp=c=>{const m=(b,t)=>toHex(mix(hex(c),hex(b),t));return[m(INK,.7),m(INK,.4),c,c,m('#ffffff',.25),m('#ffffff',.5),m('#ffffff',.75)]};
const FIRE=['#7a2410','#c23c12',HOT,'#ff8a2a','#ffb52e',SUN,'#ffe88a'];
const dark=()=>{const c=getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g);return!c||+c[0]+ +c[1]+ +c[2]<380};

/* ---------- the stage: one small pixelated canvas per effect ---------- */
const stage=document.createElement('div');stage.id='vfx';stage.setAttribute('aria-hidden','true');document.body.append(stage);
const live=new Set(),MAX=14;let raf=0,then=0,cost=0;
const big=()=>innerWidth<640?1:2; // the largest effects shrink on a phone
// Dark ink round every solid pixel, so sparks read on white the way the site's outlined art does.
const INK32=hex(INK),edge=f=>{const{w,h,color:c}=f,s=edge.b?.length===c.length?edge.b:(edge.b=new Uint32Array(c.length));s.set(c);
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++)if(!(s[k]>>>24)&&((x&&s[k-1]>>>24>200)||(x<w-1&&s[k+1]>>>24>200)||(y&&s[k-w]>>>24>200)||(y<h-1&&s[k+w]>>>24>200)))c[k]=INK32};
/* at: the pixel of the effect's frame that lands on (x, y), in page pixels */
function play(mod,x,y,{at,s=2,speed=1,from=0,life=Infinity,full,outline=1,wait=0,...o}={}){
 if(calm()||document.hidden)return;
 if(live.size>=MAX){const old=live.values().next().value;old.c.remove();live.delete(old)}
 const m=mod.meta,[w,h]=m.size,[ox,oy]=m.origin,[ax,ay]=at||m.origin,c=document.createElement('canvas');c.width=w;c.height=h;
 if(full)c.className='full';else c.style.cssText=`width:${w*s}px;height:${h*s}px;left:${Math.round(x-ax*s)}px;top:${Math.round(y-ay*s)}px`;
 const fx=createFx(mod,{seed:Math.random()*1e6|0,...o,x:0,y:0});if(from)fx.update(from);
 const d=dark(),e={c,x:c.getContext('2d'),fx,f:createFrame(w,h,-ox,-oy),img:new ImageData(w,h),speed,left:life,wait,acc:Math.random()/31,outline:outline&&!d,light:d?.9:.45};
 if(full){draw(e);setTimeout(()=>{c.remove();live.delete(e)},1200)}stage.append(c);live.add(e);if(!raf){then=performance.now();raf=requestAnimationFrame(tick)}return e}
function draw(e){clearFrame(e.f);e.fx.draw(e.f);if(e.outline)edge(e.f);composite(e.f,e.img.data,null,e.light);e.x.putImageData(e.img,0,0)}
function tick(now){const dt=Math.max(0,Math.min(.05,(now-then)/1000));then=now;const t0=performance.now();
 for(const e of live){if(e.wait>0){e.wait-=dt;continue}e.acc+=dt;if(e.acc<(cost>8?1/16:1/31))continue; // pixel art moves in steps, about 30 a second, fewer on a slow device
  e.fx.update(e.acc*e.speed);e.left-=e.acc;e.acc=0;if(e.left<=0)e.fx.stop();
  if(e.fx.done()){e.c.remove();live.delete(e)}else draw(e)}
 cost+=(performance.now()-t0-cost)*.1;raf=live.size?requestAnimationFrame(tick):0}
const sweep=()=>{for(const e of live)if(e.c.className!=='full'){e.c.remove();live.delete(e)}};
const box=el=>{const b=el.getBoundingClientRect();return{x:b.left+scrollX,y:b.top+scrollY,w:b.width,h:b.height,cx:b.left+scrollX+b.width/2,cy:b.top+scrollY+b.height/2,seen:b.width>0&&b.bottom>0&&b.top<innerHeight}};

/* ---------- three effects of our own, drawn with the pixelfx painter ---------- */
// Little triangles thrown from a point. The site's own confetti, in pixels.
const shards={meta:{size:[150,130],origin:[75,75],duration:1.1,options:{colors:[SUN,HOT,BLUE,GREEN],n:10,power:1}},create(o){
 const C=o.colors.map(hex),T=Array.from({length:o.n},(_,i)=>{const a=i/o.n*6.283+rnd(-.3,.3),v=rnd(50,120)*o.power;return{x:0,y:0,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40*o.power,a:rnd(0,6),w:rnd(-9,9),r:rnd(3.5,6.5),c:C[i%C.length]}});
 return{update(dt){for(const p of T){p.vy+=230*dt;p.vx*=1-1.5*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=p.w*dt}},
  draw(p,t){const k=Math.min(1,(1.1-t)/.35);for(const q of T)p.poly([0,1,2].map(i=>[q.x+Math.cos(q.a+i*2.094)*q.r*k,q.y+Math.sin(q.a+i*2.094)*q.r*k]),q.c)}}}};
const glint={meta:{size:[31,31],origin:[15,15],duration:.55,options:{color:'#ffe88a',arm:6}},create:o=>({draw(p,t){sparkle(p,0,0,Math.sin(t/.55*Math.PI)*o.arm,WHITE,hex(o.color),.4)}})};
// XP motes that arc from the reward to the level bar
function flight(a,b,n,done){const s=3,pad=26,x0=Math.min(a.cx,b.cx)/s-pad,y0=Math.min(a.cy,b.cy)/s-pad,w=Math.ceil(Math.abs(a.cx-b.cx)/s+pad*2),h=Math.ceil(Math.abs(a.cy-b.cy)/s+pad*2);
 const A=[a.cx/s-x0,a.cy/s-y0],B=[b.cx/s-x0,b.cy/s-y0],M=Array.from({length:n},(_,i)=>({t0:i*.045,dx:rnd(-24,24),dy:rnd(-20,14),r:rnd(1.4,2.4),c:hex(pick([HOT,'#ff8a2a','#ffb52e',SUN]))})),D=.7,head=dark()?WHITE:hex(SUN);
 const pos=(m,u)=>{const q=u*u*(3-2*u),e=Math.sin(Math.min(1,u*1.6)*Math.PI/2)*(1-q);return[lerp(A[0],B[0],q)+m.dx*e,lerp(A[1],B[1],q)+m.dy*e]};
 play({meta:{size:[w,h],origin:[0,0],duration:D+n*.045},create:()=>({draw(p,t){for(const m of M){const u=(t-m.t0)/D;if(u<=0||u>=1)continue;for(let k=4;k>=0;k--){const v=u-k*.03;if(v>0){const[x,y]=pos(m,v);p.circle(x,y,Math.max(.6,m.r-k*.4),k?m.c:head)}}}}})},x0*s,y0*s,{at:[0,0],s,outline:1});
 setTimeout(done,D*1000)}

/* ---------- motion on the page's own elements ---------- */
const move=(el,frames,opt)=>el&&!calm()?el.animate(frames,{duration:300,easing:'ease-out',...opt}):null;
const POP=[{transform:'scale(.92)'},{transform:'scale(1.03)',offset:.55},{transform:'none'}];
const pop=(el,o)=>move(el,POP,{duration:320,...o});
const nudge=(el,d=5)=>move(el,[0,-d,d,-d*.6,d*.4,0].map(x=>({transform:`translateX(${x}px)`})),{duration:320});
const shake=d=>move(app,[[0,0],[-d,d*.5],[d,-d*.4],[-d*.5,-d*.3],[d*.3,d*.2],[0,0]].map(([x,y])=>({transform:`translate(${x}px,${y}px)`})),{duration:300});
const grow=(i,from,o)=>move(i,[{width:from},{width:i.style.width}],{duration:700,easing:'cubic-bezier(.2,.9,.3,1)',fill:'backwards',...o});

const burst=(x,y,c=FIRE,s=2,o)=>play(collect,x,y,{at:[56,54],s,palette:c,speed:1.25,...o});
const toss=(x,y,colors,n=10,o)=>play(shards,x,y,{colors:colors||[SUN,HOT,BLUE,GREEN],n,...o});
const rocket=(x,y,c,o)=>play(firework,x,y,{at:[120,95],s:big(),palette:ramp(c),core:FIRE,speed:1.5,from:.35,...o});
// The longer the run of right answers, the hotter the burst
const heat=n=>n>=10?ramp(VIOLET):n>=5?ramp(PINK):n>=3?ramp(BLUE):FIRE;

/* ---------- the moments ---------- */
const on={
 answer({good,streak,boss,lost}){
  const say=$('.say.ok',app),xp=$('.xp b',app);
  if(good&&say){const b=box(say);pop(say);burst(b.x+b.w-22,b.y+18,heat(streak),streak>=5?3:2);
   const g=$('.opts .good',app);if(g){pop(g);const q=box(g);toss(q.x+q.w-16,q.cy,null,7,{power:.7})}}
  else if(!good)nudge($('.say.no',app),4);
  if(good&&xp){const a=box(xp),b=box($('#lv'));if(a.seen&&b.seen)flight(a,b,Math.min(12,parseInt(xp.textContent.slice(1))||4),()=>{pop($('#lv'));const q=box($('#lv i'));play(glint,q.x+q.w*.5,q.cy,{s:3})})}
  const row=$('.row3',app);if(good&&row){pop(row);const b=box(row);play(flame,b.x+b.w-14,b.y+5,{palette:heat(streak),s:1,life:2.4});if(streak%5===0)toss(b.cx,b.cy,null,16)}
  if(lost){const l=$$('.lives path:not(.on)',app)[0]||null,gone=l&&$$('.lives path',app).filter(p=>!p.classList.contains('on'))[0];if(gone){const b=box(gone);toss(b.cx,b.cy,[HOT,'#c23c12','#ff9a6b'],9,{power:.7});nudge($('.lives',app),4)}}
  if(boss)fight(boss)},
 pick(){const b=$('.play .panel p b',app);if(b){const q=box(b);pop(b.parentNode);play(spark,q.x+q.w,q.cy,{at:[44,44],palette:FIRE,s:2})}},
 miss(){nudge($('.say.no',app),5)},
 start({color}){last.clear();play(wipe,0,0,{full:1,from:1.08,speed:1.35,color:INK,palette:ramp(color||HOT),outline:0})},
 // The boss lands .85s in, see the drop-in animations in vfx.css
 intro({color}){const el=$('#intro');setTimeout(()=>{if(!el?.isConnected||el.classList.contains('skip'))return;const b=box($('.bs',el)),y=b.y+b.h*.88;
  move($('.stagebox',el),[0,9,-6,3,0].map(v=>({transform:`translateY(${v}px)`})),{duration:300});
  for(const u of[.12,.88])play(poof,b.x+b.w*u,y,{at:[56,74],s:2,speed:1.4});toss(b.cx,y,[color,SUN,'#ffffff'],16,{s:3,outline:0})},850)},
 toast({big,el}){const art=$('svg',el);move(art,[{transform:'scale(0) rotate(-40deg)'},{transform:'scale(1.25) rotate(8deg)',offset:.6},{transform:'none'}],{duration:520,delay:180,fill:'backwards'});
  const go=()=>{const b=box(art);if(!b.w)return;if(big){burst(b.cx,b.cy,FIRE,2);if($('.lvl',el)){const l=box($('#lv'));pop($('#lv'));if(l.seen)toss(l.cx,l.cy,null,18)}}else toss(b.cx,b.cy,['#6fd6ae',GREEN,SUN],8)};setTimeout(go,360)},
 finish({down,party,pc}){last.clear();const h=$('.hero',app);if(!h)return;const b=box(h),art=$('svg',h),a=box(art),earn=$('.earn',app);
  move(art,[{transform:'scale(.8) rotate(-6deg)',opacity:0},{transform:'scale(1.04) rotate(1deg)',opacity:1,offset:.6},{transform:'none'}],{duration:520});
  if(earn){const n=parseInt(earn.textContent.slice(1)),t=earn.textContent;if(n>4&&!calm()){const t0=performance.now(),D=700,f=now=>{if(!earn.isConnected)return;const u=Math.min(1,(now-t0)/D);earn.textContent=u<1?t.replace(n,Math.round(n*(1-(1-u)**3))):t;if(u<1)requestAnimationFrame(f);else{const e=box(earn);if(e.seen)burst(e.x+60,e.cy,FIRE,2)}};requestAnimationFrame(f)}}
  const n=party||down?6:pc>=.9?3:pc>=.7?1:0,C=['#ffffff',SUN,BLUE,PINK,'#6fd6ae',VIOLET];
  for(let i=0;i<n;i++)rocket(i%2?rnd(a.x,a.x+a.w):rnd(b.x+b.w*.12,b.x+b.w*.88),rnd(b.y+50,b.y+b.h*.6),C[i%C.length],{wait:.15+i*.32})}
};
function fight({dmg,down,color}){const f=$('.fight',app),art=f&&$('.bs',f);if(!art)return;const b=box(art),C=ramp(color);
 if(!dmg){move(art,[{transform:'none'},{transform:'translateX(26px) skewX(-10deg)',offset:.35},{transform:'none'}],{duration:480});play(poof,b.cx-10,b.y+b.h*.85,{at:[56,74],s:1,speed:1.6});return}
 move(art,[{filter:'brightness(0) invert(1)'},{filter:'brightness(0) invert(1)',offset:.3},{filter:'none',offset:.31},{filter:'none'}],{duration:300});
 if(dmg>2)play(slash,b.cx,b.cy,{at:[82,64],s:2});
 play(dmg>1?crit:spark,b.cx,b.cy,{at:dmg>1?[84,80]:[44,44],s:2,palette:FIRE});toss(b.cx,b.cy,[color,color,SUN],dmg*4);
 if(down){shake(8);play(blast,b.cx,b.cy,{at:[112,100],s:big(),palette:C,accent:C,wait:.18});toss(b.cx,b.cy,[color,SUN,'#ffffff'],22,{s:3,power:1.2,wait:.25})}else if(dmg>1)shake(dmg)}
// Answers are announced just before the page redraws, so wait for the new page.
addEventListener('tl-fx',e=>{const d=e.detail;d.k==='start'?on.start(d):requestAnimationFrame(()=>on[d.k]?.(d))});

/* ---------- bars that fill from where they were, cards that arrive ---------- */
const last=new Map();let seen=null;
function bars(){for(const[k,s]of[['track','.bar .track i'],['foe','.fight .mt i']]){const i=$(s,app);if(!i)continue;const was=last.get(k);if(was&&was!==i.style.width)grow(i,was);last.set(k,i.style.width)}}
function arrive(){const V=innerHeight;$$('.hud .mt i,.cups .mt i,.sk2 i',app).forEach(i=>{if(i.getBoundingClientRect().top<V)grow(i,'0%',{delay:150})});
 $$('.hud>.panel,.sess li,.bosses button,.games button,.less a,.meds>div,.cups>div,.lab>div,.fight',app).filter(e=>e.getBoundingClientRect().top<V).forEach((e,i)=>move(e,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:280,delay:Math.min(i*28,300),fill:'backwards'}));
 $$('.dots .on',app).forEach((e,i)=>pop(e,{delay:300+i*110}))}
new MutationObserver(()=>{bars();const v=$('.earn',app)?'done':location.hash||'#home';if(v!==seen){seen=v;arrive()}}).observe(app,{childList:true});
const lv=$('#lv');let lvWas=$('u',lv)?.style.width;
new MutationObserver(()=>{const u=$('u',lv);if(!u||u.style.width===lvWas)return;grow(u,parseFloat(u.style.width)<parseFloat(lvWas)?'0%':lvWas,{delay:location.hash==='#run'?650:0});lvWas=u.style.width}).observe(lv,{childList:true});
addEventListener('hashchange',sweep);

/* ---------- touch ---------- */
document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(!b||b.disabled)return;const d=b.dataset;
 if(d.pen!=null||d.look!=null){const i=$('i',b),q=box(i),u=getComputedStyle(i).backgroundColor.match(/\d+/g),c=d.pen==='prism'||!u||u[3]==='0'?null:['#'+u.slice(0,3).map(n=>(+n).toString(16).padStart(2,'0')).join('')];pop(i,{duration:360});toss(q.cx,q.cy,c,c?9:14,{power:.7})}
 else if(d.key)move($('#disp',app),[{transform:'scale(1.012)'},{transform:'none'}],{duration:120});
 else if(d.a==='clear'){const q=box($('#cv',app));for(const u of[.3,.6])play(poof,q.x+q.w*u,q.y+q.h*.55,{at:[56,54],s:2,speed:2,wait:(u-.3)*.3})}
 else if(d.a==='mute')pop(b)},true);

/* ---------- now and then something earned catches the light, never beside a problem ---------- */
setInterval(()=>{if(calm()||document.hidden||location.hash==='#run'||live.size>4)return;
 const T=$$('.hero svg,.hud .lvl,.cups .on .cup,.med:not(:has([stroke-dasharray])),.dots .on',app).filter(e=>box(e).seen);if(!T.length)return;
 const b=box(pick(T)),k=Math.min(b.w,b.h)*.36;play(glint,b.cx+rnd(-k,k),b.cy+rnd(-k,k),{s:b.w>150?3:2})},1100);
