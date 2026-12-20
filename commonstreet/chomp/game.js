'use strict';
(()=>{
const $=id=>document.getElementById(id), canvas=$('sea');const bg=$("water"),front=canvas.getContext("2d"),below=bg.getContext("2d",{alpha:false});let c=front,gulps=[];
const {min,max,hypot,sin,cos,PI,abs,log,log2,exp,pow,sqrt,random}=Math, tau=PI*2;
const rand=(lo,hi)=>lo+random()*(hi-lo),clamp=(x,l=0,h=1)=>min(h,max(l,x)),mix=(a,b,f)=>a+(b-a)*f;
let audio,master,buffers=[],lastClip=-1;
const read=(k,d)=>{try{return localStorage.getItem('chomp-'+k)??d}catch{return d}};
function save(k,v){try{localStorage.setItem('chomp-'+k,v)}catch{}}
let muted=true,best=Number(read('points-best',0))||0;
function unlock(){
 if(muted)return;
 try{
 if(!audio){
 audio=new (window.AudioContext||window.webkitAudioContext)();master=audio.createGain();master.connect(audio.destination);master.gain.value=.78;
 samples.forEach((s,i)=>audio.decodeAudioData(Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer,b=>buffers[i]=b));
 }
 if(audio.state==='suspended')audio.resume();
 }catch{}
}
function sample(i,rate=1,vol=1){
 if(!buffers[i]||muted)return;
 let source=audio.createBufferSource(),g=audio.createGain();g.gain.value=vol;source.buffer=buffers[i];source.playbackRate.value=rate;
 source.connect(g);g.connect(master);source.start();
}
function crunch(){
 lastClip=(lastClip+1+Math.floor(random()*2))%3;
 sample(lastClip,rand(.955,1.06),.91);
}
function note(a,b,d=.15,vol=.12,wait=0){
 if(!audio||muted)return;let t=audio.currentTime+wait,o=audio.createOscillator(),g=audio.createGain();
 o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.016);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.01)
}
function soundUI(){
 $('sound').classList.toggle('muted',muted);$('sound').title=(muted?'Sound off':'Sound on')+' (M)';$('sound').setAttribute('aria-label',muted?'Sound off':'Sound on');
}
function toggleSound(){muted=!muted;if(master)master.gain.value=muted?0:.78;unlock();soundUI();note(570,850)}
soundUI();
const tiers=[2,10,50,150,250,375,500,750,999,1500,2250,3000,4000,5500,7500,9999,12500,15000,20000,27500,37500,50000,65000,85000,100000,135000,175000,225000,300000,400000,550000,750000,999000];
const points=new Map([[2,1],[10,5],[50,10],[150,20],[250,25],[375,30],[500,40],[750,45],[999,50],[1500,55],[2250,60],[3000,65],[4000,70],[5500,80],[7500,90],[9999,100]]);
const valueOfFish=v=>points.get(v)??Math.round(v/100);
let input='mouse',lastMouse=null,trail=[],glide=0;
function extend(value){while(tiers[tiers.length-1]<value*4 && tiers.length<2000)tiers.push(Math.round(tiers[tiers.length-1]*1.33/1000)*1000)}
function format(v){if(v<10000)return ''+v;return v>=1000000?short(v):+(v/1000).toFixed(3)+'K'}
function short(v){
 if(v<10000)return ''+v;
 const suffix=['','K','M','B','T'];
 let i=1;while(v>=1000**(i+1))i++;
 if(i>=suffix.length)return v.toExponential(2).replace('e+','e');
 return (Math.floor(v/(1000**i)*10)/10)+suffix[i]
}
let W,H,S,dpr,zw=1,width,height,mobile,btn,pad,mode='ready',previous='ready',t=0,run=0,
 p,fish=[],fx=[],motes=[],big=false,reveal=0,shake=0,cool=0,boost=0,hit=0,flash=0,scorePop=0,delay=0,keys=new Set(),target=null,touch=null,record=0,streak=0,biteAt=-3,lastTap=0;
const edition=location.hash.startsWith('#run=')?ChompRules.decode(location.hash.slice(5)):null;
const rules=edition?.rules??ChompRules.defaults;
const embedded=!!edition&&parent!==window;
let viewportScale=1;
if(embedded)window.addEventListener('message',e=>{
 if(e.source!==parent||e.data?.type!=='chomp:scale')return;
 const factor=e.data.scale;
 if(!Number.isFinite(factor)||factor<.25||factor>1)return;
 viewportScale=factor;
 Object.assign(document.body.style,{height:'100vh',transformOrigin:'top left',transform:factor===1?'':'scale('+factor+')'});
});
$('leave').onclick=()=>{
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 if(embedded)parent.postMessage('chomp:exit','*');
 else if(location.pathname.includes('/builds/'))reset();
 else location.href='platform/';
};
function resize(){
 if(embedded)parent.postMessage({type:'chomp:viewport',width:innerWidth,height:innerHeight},'*');
 let oldW=W,oldH=H;
 width=innerWidth;height=innerHeight;mobile=width/height<.9;
 dpr=min(max(devicePixelRatio||1,1.2),1.6,Math.sqrt(2600000/(width*height)));
 canvas.width=width*dpr;canvas.height=height*dpr;
 S=mobile?min(width/490,height/865):min(height/772,width/1136);
 W=width/S/zw;H=height/S/zw;
 btn=clamp(S*39,31,55);pad=clamp(27*S,13,46);
 const style=document.body.style;
 style.setProperty('--pad',pad+'px');style.setProperty('--btn',btn+'px');style.setProperty('--fs',clamp(S*18,14,24)+'px');
 if(p){
  if(mode==='ready'||mode==='pause'&&previous==='ready'||mode==='guide'&&restoreMode==='ready'){opening();return}
  for(let o of [p,...fish]){o.x*=W/oldW;o.y*=H/oldH;if(o.y0)o.y0*=H/oldH}
  target=null;fx=[];trail=[];
 }
}
function topLimit(){return ((pad+btn)/S+(mobile?57:6))/zw}
function bottomLimit(){return H-(mobile?61:53)/zw}
// Lengths in reef coordinates. Keep each tier visually stable as the player grows.
const lengths=[29,42,50,56,60,65,73,79,88,96,112,132,147,152,172,185,216,222,233,248,261,274,284,296];
function bodySize(v){
 let i=0;
 while(i<lengths.length-1&&tiers[i+1]<=v)i++;
 if(i===lengths.length-1)return min(338,lengths[i]+9*log2(v/tiers[i]));
 return mix(lengths[i],lengths[i+1],clamp(log(v/tiers[i])/log(tiers[i+1]/tiers[i])))
}
function swimSize(v){return bodySize(v)*.89*.70*(mobile?1.015:1)}
function heroSize(){return swimSize(p.v)}
function sizeOf(v){
 let base=swimSize(v);
 if(v>=10000&&p.v>100000){
   let ratio=v/p.v;
   base=heroSize()*clamp(.99+.175*log2(ratio),.29,1.34)
 }
 return base
}
// One locomotion cycle per species. Period, excursion, cruise ratio, drive,
// harmonic and bank give each kind its own cadence, with individual phase.
const styles=[
 [2.3,17,1.08,'dart',.46,.15], [4.9,29,.79,'hover',.19,.22],
 [3.7,33,1,'slalom',.34,.28], [2.95,19,.96,'bounce',.29,.17],
 [5.1,16,.71,'paddle',.24,.11], [5.9,41,.94,'slalom',.14,.23],
 [7.3,28,1.12,'patrol',.1,.15], [8.9,38,.98,'patrol',.23,.23],
 [3.65,31,.57,'rise',.1,.07], [4.3,56,1.12,'dive',.12,.26],
 [5.75,22,1.17,'sprint',.13,.09], [6.2,27,.66,'hover',.14,.1],
 [6.7,34,1.05,'sweep',.39,.32], [2.8,20,.57,'pulse',.13,.03],
 [10.2,44,.82,'glide',.16,.095], [6.55,63,1.04,'dive',.28,.32],
 [6.85,19,.74,'lurk',.23,.08], [10.1,52,.97,'glide',.09,.13],
 [5.35,25,.72,'paddle',.33,.14], [9.7,72,.84,'dive',.11,.3],
 [8.1,31,.66,'lurk',.07,.19], [4.8,30,1.14,'sprint',.24,.19],
 [13.3,61,.8,'glide',.2,.15]
];
function swim(f,dt,id){
 const [period,height,rate,stroke,detail,lean]=styles[id];
 const a=f.phase+=dt*f.freq*tau/period,b=f.seed+.43*a;
 const s=sin(a),u=cos(a),wave=sin(2*a+b),lift=.5+.5*s;
 let speed=1,dy=s,turn=u;
 switch(stroke){
 case 'dart':speed=.34+2.17*lift**4;dy=.7*Math.tanh(2*u)+.25*wave;break;
 case 'hover':speed=.22+1.54*lift**1.6;dy=.81*u+.26*sin(b);break;
 case 'slalom':speed=1+.43*wave;dy=s+.18*sin(3*a);turn=wave;break;
 case 'bounce':speed=.62+.82*u*u;dy=.77*s+.36*sin(3*a+b);break;
 case 'paddle':speed=.64+.72*lift+.21*wave;dy=u-.3*wave;break;
 case 'patrol':speed=.97+.29*s;dy=.84*u+.21*sin(b);break;
 case 'rise':speed=.33+1.23*(1-lift);dy=-s+.28*cos(2*a);break;
 case 'dive':speed=1+.45*u;dy=-s+.2*sin(2*a);turn=-s;break;
 case 'sprint':speed=.54+1.68*lift**3;dy=.62*u+.33*wave;break;
 case 'sweep':speed=.94+.34*cos(2*a);dy=s;turn=sin(2*a);break;
 case 'pulse':speed=.36+1.61*lift**2;dy=u-.19*sin(2*a);f.fin=a;break;
 case 'glide':speed=.99+.245*u;dy=s+.12*cos(b);break;
 case 'lurk':speed=.32+2.26*lift**5;dy=.6*u+.35*sin(b);break;
 }
 // Steady swimmers keep their species cadence, with much less lateral motion.
 f.drive=rate*mix(1,speed,f.steady?.32:.73)*(1+.06*sin(b));
 f.bob=(dy+detail*.52*wave)*height*f.span;
 f.roll=turn*lean*f.dir;
 f.swerve=detail*sin(a+.39)*.6*f.dir;
}
function makeFish(i,x,y,dir,steady=random()<.38){
 const v=tiers[i];
 return {i,v,x,y,y0:y,dir,phase:rand(0,tau),fin:rand(0,tau),speed:rand(45,69),
  seed:rand(0,tau),span:steady?rand(.07,.16):rand(.48,.81),freq:rand(.89,1.11),
  drive:1,bob:0,size:sizeOf(v),tilt:0,blink:rand(1,6),jaw:0,turn:1,
  steady,pace:1,changeAt:run+rand(1,4),dartAt:run+rand(2.3,8),action:'cruise',until:0,readyAt:run+rand(.9,1.6),
  yaw:dir===1?.118:PI-.118,vx:dir*50,steer:0}
}
// Only one hunter can commit at once. The next one must wait through the recovery.
let huntAfter=0;
function steerFish(f,dt,id,low,high){
 const dx=p.x-f.x,dy=p.y-f.y,range=hypot(dx,dy);
 const clearance=range-.46*(p.size+f.size),ahead=dx*f.dir>0;
 const prey=f.v<p.v,passive=id===8||id===13;
 if(run>=f.changeAt){
  f.pace=rand(.73,1.36);f.changeAt=run+rand(1.5,3.8)
 }
 if(f.action==='track'){
  if(prey||dx*f.dir<0||clearance>330/zw)f.action='cruise';
  else if(run>=f.until){
   // Commit to a straight rush. A last-second sidestep can beat it.
   f.action='rush';f.until=run+.43;
   f.y0=f.y-f.bob;f.rushBob=f.bob;
   f.aim=clamp((dy+p.vy*.11)/max(55,abs(dx)),-.48,.48)
  }
 }else if(run>=f.until||prey&&f.action==='rush')f.action='cruise';
 if(!passive&&!f.steady&&f.action==='cruise'&&run>=f.readyAt&&f.x>0&&f.x<W){
  if(!prey&&run>=huntAfter&&clearance<215/zw&&abs(dx)>abs(dy)*.64&&
     (ahead||clearance>60/zw&&clearance<165/zw)){
   f.dir=Math.sign(dx);f.action='track';f.until=run+rand(.85,1.24);
   huntAfter=f.until+2.25;f.readyAt=f.until+rand(3.6,5.3)
  }else if(prey&&clearance<84/zw&&p.vx*dx+p.vy*dy<0){
   f.action='flee';f.until=run+rand(.33,.55);f.readyAt=run+rand(2.2,3.8);
   if(abs(dx)>36/zw)f.dir=-Math.sign(dx);
   f.aim=f.y<low+44?1:f.y>high-44?-1:dy>0?-1:1
  }else if(clearance>100/zw&&run>=f.dartAt){
   f.action='dart';f.until=run+rand(.28,.56);f.readyAt=f.until+.65;f.dartAt=run+rand(5,10)
  }
 }
 let speed=f.speed*f.drive*f.pace*(1+.097*clamp(log2(p.v/25)/10)),steer=0;
 switch(f.action){
 case 'track':
  speed=f.until-run<.32?35:112;
  steer=clamp((dy+p.vy*.16)*1.9,-85,85);
  if(f.until-run<.32)f.jaw=max(f.jaw,.65);
  break;
 case 'rush':
  speed=mobile?157:191;steer=speed*f.aim;
  f.bob=f.rushBob;f.jaw=max(f.jaw,.8);
  break;
 case 'flee':speed=132;steer=68*f.aim;break;
 case 'dart':speed=136;break;
 }
 // Bank into a turn before accelerating. Tail beats follow actual speed.
 f.yaw=mix(f.yaw,f.dir===1?.118:PI-.118,1-exp(-dt*10));
 f.turn=max(.22,abs(cos(f.yaw)));
 const accel=1-exp(-dt*(f.action==='cruise'?4:13));
 f.vx=mix(f.vx,speed*cos(f.yaw)/zw,accel);
 f.steer=mix(f.steer,steer/zw,accel);
 f.drive=max(.25,hypot(f.vx,f.steer)*zw/f.speed);
 f.fin+=dt*max(0,f.drive-1)*2.7
}
function opening(){
 p={x:W*.48,y:H*.49,v:25,lives:1,eaten:0,size:swimSize(25),vx:0,vy:0,dir:1,phase:0,tilt:0,roll:0,fin:0,turn:1,blink:3,jaw:0,hero:true,i:-1};
 huntAfter=2.4;
 const map=mobile?[
  [1,.16,.257,1,true],[2,.816,.275,-1,false],[0,.19,.465,1,false],
  [1,.26,.71,1,false],[0,.811,.663,-1,true],[1,.73,.438,-1,true]
 ]:[
  [1,.13,.29,1,true],[0,.36,.23,1,false],[2,.72,.255,-1,false],
  [3,.242,.535,1,false],[0,.617,.47,-1,true],[6,.89,.495,-1,true],
  [0,.345,.735,1,false],[1,.751,.738,-1,false],[1,.48,.33,1,true],[0,.15,.69,1,false]
 ];
 fish=map.map(([i,x,y,d,steady])=>makeFish(i,x*W,y*H,d,steady));
 for(let f of fish){f.homeX=f.x;f.homeY=f.y}
}
function reset(){
 mode='ready';discoveryTime=0;discovery=-1;glide=0;trail=[];lastMouse=null;input='mouse';zw=1;big=false;reveal=shake=cool=boost=hit=flash=scorePop=delay=run=streak=0;biteAt=-3;
 W=width/S;H=height/S;fx=[];gulps=[];keys.clear();target=touch=null;opening();
 $('intro').hidden=false;$('veil').hidden=true
}
function start(){
 if(mode!=='ready')return;
 unlock();mode='play';record=best;$('intro').hidden=true;target=null;
 for(let f of fish)f.y0=f.y-f.bob;
 note(330,665,.22,.08);
}
function pause(){
 if(mode==='pause'){resume();return}
 if(mode==='over'||mode==='guide')return;
 previous=mode;mode='pause';showPanel()
}
function showPanel(){
 const over=mode==='over';keys.clear();target=touch=null;
 $('intro').hidden=true;$('veil').hidden=false;
 $('title').textContent=over?(p.v>record?'New record':'Dive over'):'Paused';
 $('stats').innerHTML=['Score','Eaten','Best'].map((s,i)=>'<div><small>'+s+'</small>'+format([p.v,p.eaten,best][i])+'</div>').join('');
 $('desc').innerHTML=over?(big?'You made it to the open ocean.':'Reach <b>10,000</b> to enter the open ocean.'):'<b>Arrows</b> to swim   ·   <b>Space</b> to dash<br>Eat lower numbers. One life. Avoid equal or larger fish.';
 $('resume').textContent=over?'Play again':'Resume';$('again').hidden=over||previous==='ready';
 $('resume').focus({preventScroll:true})
}
function resume(){
 unlock();if(mode==='over'){reset();start();return}
 if(mode!=='pause')return;
 mode=previous;$('veil').hidden=true;$('intro').hidden=mode!=='ready';$('resume').blur()
}
function dash(){
 if(cool>0||mode!=='play')return;
 boost=.205;cool=rules.dashMs/1000;note(310,78,.24,.11)
}
function capacity(){return Math.round(clamp(W*H/(108000+max(0,heroSize()/.70-70)*510),mobile?5:8, mobile?6:10))+(mobile?1:2)}
function nextTier(){
 extend(p.v);
 const i=tiers.findIndex(v=>v>=p.v);
 const count=fish.filter(f=>f.v<p.v).length;
 const growth=clamp(log(p.v/25)/log(100000/25));
 const danger=.14+.19*growth;
 const need=count<Math.ceil(capacity()*.63),scarce=fish.length-count<(mobile?1:2);
 if(!need&&(scarce||random()<danger)){
  const span=2+Math.floor(5*growth);
  return min(big?tiers.length-1:15,i+Math.floor(pow(random(),1.65-growth*.6)*span))
 }
 let n=1+Math.floor(pow(random(),1.21)*min(i,big?10:7));
 return max(0,i-n)
}
function spawn(){
 let i=nextTier();
 // Limit repetition without changing the roll between danger and prey.
 const bound=nextIndex(),isPred=i>=bound;
 if(bound>2){
  const freq=v=>fish.reduce((n,f)=>n+(f.i===v),0);
  let pool=[];
  for(let k=isPred?bound:max(0,bound-8);k<(isPred?min(big?tiers.length:16,bound+4):bound);k++)pool.push(k);
  const lim=bound<=4?4:2;
  if(!isPred&&freq(bound-1)===0)i=bound-1;
  else if(freq(i)>=lim){
   const least=min(...pool.map(freq));pool=pool.filter(v=>freq(v)===least);
   if(pool.length)i=pool[Math.floor(random()*pool.length)]
  }
 }
 // Sample both edges. Favor clear routes, including where nearby fish are headed.
 const s=sizeOf(tiers[i]);
 let x,y,dir,bestGap=-Infinity;
 for(let k=0;k<16;k++){
  const d=k%2?1:-1,edge=d===1?-s*.52:W+s*.52;
  const test=rand(topLimit()+s*.39+28/zw,bottomLimit()-s*.325);
  if(isPred&&hypot(edge-p.x,test-p.y)<(s+p.size)*.56+145/zw)continue;
  let gap=3;
  for(const o of fish){
   const now=hypot((edge-o.x)*.64,test-o.y);
   const soon=hypot((edge+d*95/zw-o.x-o.vx*1.6)*.64,test-o.y-o.steer);
   gap=min(gap,min(now,soon)/(.5*(s+o.size)+36/zw))
  }
  if(gap<.85)continue;
  const score=gap+random()*.64-(isPred?0:abs(test-p.y)/H*.85);
  if(score>bestGap){x=edge;y=test;dir=d;bestGap=score}
 }
 if(!dir)return;
 const f=makeFish(i,x,y,dir);swim(f,0,skinId(f));f.y0-=f.bob;fish.push(f)
}
function burst(x,y,n,color,force=1){
 for(let i=0;i<n;i++){
  const a=rand(0,tau),s=rand(45,225)*force,life=rand(.32,.73);
  fx.push({x,y,vx:s*cos(a),vy:s*sin(a),life,total:life,color,rad:rand(1.4,4.1),kind:i%3?'bubble':'star'})
 }
}
function popup(x,y,str,color){fx.push({x,y,str,color,vx:0,vy:-55,life:.84,total:.84,kind:'text'})}
function eat(f){
 const reward=valueOfFish(f.v),before=p.v;
 let x=clamp(p.x+p.dir*p.size*.49,27,W-27);
 gulps.push({...f,total:.204,life:.204});crunch();burst(x,p.y,7,'#d7fff5');p.jaw=1;p.biteHold=.105;p.eaten++;p.v+=reward;
 // Reaching a score reveals the animal. Eating it still requires a higher score.
 const reached=tiers.findIndex(v=>before<v&&v<=p.v);
 if(reached>=0&&reached<23){
  discovery=reached;discoveryTime=2.35;
  note(494,659,.42,.046,.12);note(740,988,.44,.045,.235)
 }
 p.bounce=.34;scorePop=.18;streak=run-biteAt<1.4?streak+1:1;biteAt=run;
 popup(x,p.y-p.size*.22,'+'+format(reward),'#94ffdc');
 if(p.v>best){best=p.v;save('points-best',best)}
 if(p.v>=1e300){mode='over';showPanel();return}
 if(!big&&p.v>=10000){
  big=true;reveal=4;sample(3,1,.48);burst(p.x,p.y,60,'#93fffc',2.1);
  note(330,660,.6,.12);note(494,988,.65,.12,.2)
 }
}
function hurt(f){
 flash=.41;shake=.18;p.lives--;f.jaw=1;streak=0;
 burst(p.x,p.y,15,'#ff7878');note(235,45,.4,.24);note(144,36,.46,.16,.06);
 const a=Math.atan2(p.y-f.y,p.x-f.x);p.vx=415*cos(a);p.vy=415*sin(a);target=null;
 if(!p.lives){mode='over';showPanel()}
}
function step(dt){
 if(mode==='pause'||mode==='over')return;
 t+=dt;const idle=mode==='ready';
 for(let f of [p,...fish]){
  if(f.hero)f.fin+=dt*(3.05+hypot(p.vx,p.vy)*.021);
  else{
   const id=skinId(f);swim(f,dt,id);
   if(id!==13)f.fin+=dt*([9,15,17,19,22].includes(id)?.57:id===8?.82:1)*(2.96+105/f.size)*(.48+.52*f.drive)
  }
  f.blink-=dt;if(f.blink<-.16)f.blink=rand(2.5,6.2);
  if(f.biteHold>0)f.biteHold-=dt;else f.jaw=max(0,f.jaw-dt*6.24)
 }
 if(idle){
  for(let f of fish){f.x=f.homeX+sin(t*.39+f.phase)*min(18,W*.019);f.y=f.homeY+f.bob*.42;f.tilt=.055*sin(t*.96+f.phase)}
  p.y=H*.49+sin(t*1.4)*4;p.tilt=sin(t*1.4)*.04;return
 }
 run+=dt;discoveryTime=max(0,discoveryTime-dt);
 for(let w of trail)w.life-=dt;
 trail=trail.filter(o=>o.life>0);
 glide-=dt;
 if(glide<=0&&hypot(p.vx,p.vy)>68){
  glide=.017;
  trail.push({x:p.x-p.size*.36*cos(p.yaw??0),y:p.y-p.size*.32*sin(p.tilt),life:.38,r:boost>0?1.9:1})
 }
 reveal=max(0,reveal-dt);cool=max(0,cool-dt);boost=max(0,boost-dt);shake=max(0,shake-dt);hit=max(0,hit-dt);flash=max(0,flash-dt);scorePop=max(0,scorePop-dt);p.bounce=max(0,(p.bounce||0)-dt);
 if(big&&zw>.72001){
  let old=zw,u=clamp((4-reveal)/2.25);zw=1-.28*(u*u*(3-2*u));W=width/S/zw;H=height/S/zw;
  for(let f of [p,...fish,...fx,...trail,...gulps]){f.x*=old/zw;f.y*=old/zw;if(f.y0)f.y0*=old/zw}
 }
 p.size=mix(p.size,heroSize(),1-exp(-4*dt));
 const has=(a,b)=>+(keys.has(a)||keys.has(b));
 let dx=has('KeyD','ArrowRight')-has('KeyA','ArrowLeft'),dy=has('KeyS','ArrowDown')-has('KeyW','ArrowUp');
 const speed=(mobile?236:283)*rules.speed/100/zw;
 let len=hypot(dx,dy),v=speed;
 if(!len&&target&&input!=="keys"){dx=target.x/zw-p.x;dy=target.y/zw-p.y;len=hypot(dx,dy);v=min(speed,len*8)}
 if(len){dx/=len;dy/=len}
 if(boost>0){if(!len){dx=p.dir;dy=0}v=speed*2.3;if(target&&len>1)v=min(v,len*15)}
 let acc=1-exp(-dt*(boost>0?26:input==='keys'?(len?19:29):15));
 if(!flash||flash<.26){p.vx=mix(p.vx,dx*v,acc);p.vy=mix(p.vy,dy*v,acc)}
 if(abs(p.vx)>35&&Math.sign(p.vx)!==p.dir){p.dir=Math.sign(p.vx);p.turn=.22}
 let goal=p.dir===1?.30:PI-.30;
 p.yaw=mix(p.yaw??.30,goal,1-exp(-dt*14));
 p.roll=mix(p.roll,clamp((p.vy/(speed||1))*.22+.34*sin(p.yaw*2)*sin(p.yaw),-.46,.46),dt*7.5);
 for(let f of gulps){f.life-=dt;f.fin+=dt*15;f.tilt+=dt*3}
 gulps=gulps.filter(f=>f.life>0);
 p.turn=min(1,p.turn+dt*6.3);p.tilt=mix(p.tilt,clamp(p.vy/speed*1.205,-1.21,1.21),dt*11);
 p.x=clamp(p.x+p.vx*dt,p.size*.45,W-p.size*.45);
 p.y=clamp(p.y+p.vy*dt,topLimit()+p.size*.36+33/zw,bottomLimit()-p.size*.25);
 if(random()<dt*(boost>0?80:1+hypot(p.vx,p.vy)*.026)){
  fx.push({kind:'bubble',x:p.x-p.dir*p.size*.42,y:p.y+rand(-9,9),vx:-p.vx*.24,vy:-rand(20,67),rad:rand(1.2,3.9),life:.6,total:.6})
 }
 delay-=dt;
 if(fish.length<capacity()&&delay<=0){spawn();delay=rand(.49,.92)}
 const near=[];
 for(let j=fish.length-1;j>=0;j--){
  let f=fish[j];f.size=mix(f.size,sizeOf(f.v),1-exp(-dt*1.6));
  const si=skinId(f),l=topLimit()+f.size*.387+28/zw,h=bottomLimit()-f.size*.31;
  steerFish(f,dt,si,l,h);
  f.x+=dt*f.vx;
  if((f.dir>0?f.x-W:-f.x)>f.size*.65){fish.splice(j,1);continue}
  let drift=0;
  for(let o of fish){
   if(o===f||abs(o.x-f.x)>(o.size+f.size)*.58+45)continue;
   let d=f.y-o.y,overlap=(f.size+o.size)*.326+28/zw-abs(d);
   if(overlap>0)drift+=Math.sign(d)*min(37,overlap*1.92)
  }
  const active=f.action!=='cruise';
  f.y0=clamp(f.y0+dt*(drift+f.steer),l,h);
  const vy=clamp((clamp(f.y0+f.bob,l,h)-f.y)*(active?13:6),-115/zw,115/zw);
  f.y+=vy*dt;
  f.tilt=mix(f.tilt,clamp(Math.atan2(vy,max(18,abs(f.vx)))*(active?.86:.59),-.75,.75),dt*7);
  const diffX=(f.x+f.dir*f.size*.071)-(p.x+p.dir*p.size*.06),diffY=f.y-p.y;
  const edible=f.v<p.v;
  const dims=wildlife[si].size;
  const vertical=abs(sin(p.tilt));
  const spanX=p.size*(1-.3*vertical)+f.size*dims[0],spanY=p.size*(.545+.255*vertical)+f.size*max(.26,dims[1]);
  const dist=hypot(diffX/(spanX*(edible?.434:.325)),diffY/(spanY*(edible?.439:.336)));
  if(edible&&dist<1.76&&diffX*p.dir>0)p.jaw=max(p.jaw,.74*clamp((1.76-dist)*1.52));
  if(!edible&&dist<2.45&&diffX*f.dir<0)f.jaw=max(f.jaw,.71*clamp(2.45-dist));
  if(abs(f.x-p.x)<.67*p.size+.76*f.size&&abs(f.y-p.y)<.67*p.size+.74*f.size)near.push(f)
 }
 if(near.length){
  const touched=ocean?ocean.contacts(near):canvasContacts(near);
  const fatal=touched.find(f=>f.v>=p.v);
  if(fatal){hurt(fatal);return}
  for(const prey of touched){eat(prey);fish.splice(fish.indexOf(prey),1)}
 }
 for(let f of fx){f.life-=dt;f.x+=dt*f.vx;f.y+=dt*f.vy;f.vx*=exp(-dt*2.6);if(f.kind!=='text')f.vy=mix(f.vy,-38,dt*2.8)}
 fx=fx.filter(f=>f.life>0)
}

// Shapes are defined in local fish coordinates. The jaw, gill fins, caudal fin and eyes move independently.
function path(d,fill,line,w=3){
 let q=typeof d==='string'?new Path2D(d):d;
 if(fill){c.fillStyle=fill;c.fill(q)}
 if(line){c.strokeStyle=line;c.lineWidth=w;c.stroke(q)}
 return q
}
function oval(x,y,rx,ry,col,edge,w=2,a=0){
 let q=new Path2D();q.ellipse(x,y,max(.01,rx),max(.01,ry),a,0,tau);return path(q,col,edge,w)
}
function gradient(y1,y2,...a){let g=c.createLinearGradient(0,y1,0,y2);a.forEach((q,i)=>g.addColorStop(i/(a.length-1),q));return g}
function shine(x,y,r,rgb,k=.6){
 let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+rgb+','+k+')');g.addColorStop(1,'rgba('+rgb+',0)');oval(x,y,r,r,g)
}
const skins=[
 // back, body, shadow, belly, fin, accents, outline, shape, vertical proportion
 ['#197aff','#238bff','#16469b','#bdeeff','#3aaaff','#94cdff','#094765','dart',.81],
 ['#fcc2c7','#f35879','#aa1c4e','#ffddc9','#f57b78','#ffcccd','#5a206c','guppy',1.07],
 ['#9affff','#19c5ff','#2060cc','#d5fffc','#ffde34','#1844b3','#062e69','tang',1.07],
 ['#fff091','#ff921a','#ef421f','#ffd774','#ff6124','#fff9df','#53233b','clown',1.08],
 ['#daeb98','#76b388','#21737a','#fff6ce','#bbca59','#19434f','#04466c','puff',1.27],
 ['#f7b7ff','#ae68ff','#6032c9','#ffbaf6','#f454cf','#6426af','#372264','angel',1.22],
 ['#598fac','#3f708f','#294b70','#eff8fe','#447594','#1b4587','#082953','shark',.83],
 ['#73899d','#667b86','#435369','#f9f3dd','#596575','#22384a','#532248','tiger',.92],
 ['#fff698','#fcd239','#f47819','#fffacd','#ff8f24','#172d5a','#4e2630','horse',1.15],
 ['#90cdff','#253c72','#0f1c45','#f3fdff','#27396d','#ebffff','#07193c','orca',.89],
 ['#198cba','#24629e','#203a69','#f9ffff','#33578a','#79dfff','#0d2d65','sail',.72],
 ['#ffa061','#b32a20','#6d2927','#f1cb94','#bf5234','#ffefc5','#411048','lion',1.12],
 ['#7296a3','#657988','#20405e','#e6f5f6','#667b89','#718a99','#143e51','tiger',.91],
 ['#aad0ff','#7170e9','#34279d','#d7f7ff','#39bbef','#263c9e','#18164f','jelly',.84],
 ['#447692','#356082','#1f354c','#ddecfb','#26516b','#d6f0ff','#491f50','whale',1.21],
 ['#89ffff','#1e9fa4','#034e7b','#e4fcf7','#13bab8','#025e75','#032749','orca',.87],
 ['#99e4ff','#574bb8','#28255e','#ff95f0','#fe65d6','#42ffe9','#171745','angler',1.18],
 ['#85feff','#0e98bf','#274099','#cff4ff','#247be0','#97efff','#091b54','whale',1.07],
 ['#fff788','#ff8a24','#a32444','#ffefe4','#ffbd43','#ad2232','#5a1934','lion',1.07],
 ['#7c98c8','#242654','#100f30','#b3dfff','#352971','#b6fbff','#070b27','orca',.99],
 ['#d1ffa8','#24bda2','#04425e','#c0ffd2','#00bfc7','#fbff66','#0a2650','angler',1.1],
 ['#ffdbff','#d153d9','#513099','#fff0dc','#8844dd','#7131ac','#311551','sail',.73],
 ['#dcffff','#5bbcea','#2455a4','#ebffff','#207abc','#224487','#04265a','whale',1.08],
 ['#ffff9e','#ffcc1e','#ef6800','#fff4b0','#ff661a','#ffef5c','#7b2a18','hero',1.12]
]
function skinId(f){return f.hero||f.isPlayerModel?23:f.i<23?f.i:6+(f.i-23)*7%17}
function drawFish(f,icon=false){
 const [hi,body,lo,belly,fin,accent,ink,kind,sy]=skins[skinId(f)];
 const hero=f.hero,round=kind==='puff'||kind==='angler',shark=kind==='shark'||kind==='tiger'||kind==='sail'||kind==='orca',spiny=kind==='lion'||kind==='angler',whale=kind==='whale',angle=kind==='angel',wave=sin(f.fin),flap=cos(f.fin*.77),s=f.size/200;
 c.save();c.translate(f.x,f.y);
 if(hero&&!icon){
  if(hit>0){
   c.globalAlpha=.65+.3*sin(t*14);oval(0,0,f.size*.644,f.size*.604,'#90eeff29','#baffff',3/zw);
   c.globalAlpha=.78+.2*sin(t*25)
  }
  shine(0,0,f.size*.86,'255,244,122',.38)
 }
 c.scale(f.dir,1);c.rotate(f.tilt);
 const pop=hero&&f.bounce?sin(f.bounce/.24*PI)*.115:0;
 c.scale(s*(1+pop)*f.turn,s*sy*(1-pop*.45));
 c.lineJoin='round';c.lineCap='round';
 let edge=hero?4.7:3.7;
 const finG=gradient(-45,43,hi,fin,lo);
 // Tail joint
 c.save();c.translate(-46,0);c.rotate(.23*wave);c.scale(.9+.13*cos(f.fin),1-.06*wave);
 let tail=shark||whale?'M7 -4 Q-16 -11 -53 -51 Q-56 -51 -51 -36 Q-48 -18 -34 -2 Q-44 9 -51 37 Q-49 39 -43 35 Q-10 7 8 5Z':
  kind==='guppy'||angle?'M9 -6 C-30 -44 -71 -59 -55 -21 Q-68 3 -55 15 C-68 60 -24 39 8 6Z':
  'M8 -6 C-35 -47 -71 -51 -47 -3 C-69 46 -31 49 8 6Z';
 path(tail,finG,ink,edge);
 path('M-6 -3Q-26 -19 -40 -24 M-8 3Q-30 17 -39 23 M-12 0L-32 0',null,'#54185740',3);
 path('M-13 -12 Q-30 -26 -42 -28',null,'#fff7ba9c',3);
 c.restore();
 // Dorsal and pelvic fins
 if(shark||whale){
  path('M-30 -30 Q-23 -52 -41 -81 Q-43 -85 -37 -84 Q1 -78 17 -38L22 -25Z',gradient(-84,-29,hi,body,lo),ink,edge);
  path('M-35 -80Q-14 -74 -5 -61',null,'#ffffff88',3);
  path('M3 22 Q-8 55 -27 57 Q-20 37 -29 24Z',lo,ink,edge)
 }else if(angle){
  path('M-42 -13 Q-12 -52 -50 -89 Q-43 -96 -20 -85 Q16 -72 40 -35L-5 -13Z',finG,ink,edge);
  path('M-41 21Q-11 41 -40 87 Q-19 84 28 33Z',gradient(28,87,fin,lo,accent),ink,edge);
  path('M28 28 Q5 65 -21 90M40 28 Q14 74 -3 83',null,belly,2)
 }else if(spiny){
  for(let i=0;i<6;i++){c.save();c.translate(-38+i*15,-24-16*sin(i*.53));c.rotate(-.75+i*.074+flap*.1);path('M-15 7L-3 -35 Q-1 -43 2 -29L11 8Z',finG,ink,3);c.restore()}
 }else if(!round){
  c.save();c.translate(0,-26);c.rotate(.046*wave);
  let crest=hero?'M-48 6Q-49 -13 -23 -18 C-59 -49 -23 -55 3 -36 Q-14 -76 28 -48 Q49 -34 47 -11L14 4Z':'M-38 7Q-53 -13 -30 -27 Q-11 -43 19 -35Q38 -31 41 -7Z';
  path(crest,gradient(-55,1,hi,fin,lo),ink,edge);
  path(hero?'M9 -44Q21 -44 31 -31 M-30 -37Q-25 -40 -13 -35':'M-34 -18Q-23 -32 -1 -32',null,'#ffffffad',4);
  c.restore();
  path('M-24 24Q-52 60 -26 58Q2 54 11 35Z',finG,ink,edge)
 }
 if(kind==='puff'){
  for(let i=0;i<10;i++){let a=1.03+i*.48;if(abs(a-PI)<.28)continue;
   c.save();c.translate(21+cos(a)*62,sin(a)*48);c.rotate(a);path('M-5 -11L18 -2Q23 0 18 3L-5 11Z',i<5?belly:fin,ink,3);c.restore()}
 }
 if(kind==='angler'){
  let y=-81+wave*6;
  path('M35 -37Q54 -119 87 '+y,null,accent,5);shine(89,y,38,'93,255,255',.8);oval(89,y,10,10,'#ecffdb',accent,4)
 }
 if(kind==='sail')path('M66 -13L158 -13L75 8Z',hi,ink,3)
 // Body silhouette with an opening lower jaw
 const gape=f.jaw*(hero?28:15);
 const back=round?'M-51 -7C-32 -65 42 -80 80 -38Q96 -20 94 2':shark?
 'M-57 -8C-18 -29 0 -48 46 -37Q73 -32 97 -9Q106 1 96 5':whale?
 'M-56 -9Q14 -68 74 -45Q98 -38 96 4':
 'M-54 -9C-15 -48 12 -60 52 -45Q82 -35 94 -8Q100 -2 96 5';
 const low=round?'C67 65 -24 74 -51 7Z':shark?'C47 52 -18 29 -57 8Z':'C60 58 4 66 -54 9Z';
 const meat=back+' Q91 8 85 8 L'+(87-gape*.19)+' '+(16+gape*.64)+' Q87 '+(22+gape*.68)+' 70 '+(32+gape*.31)+' '+low;
 const flesh=new Path2D(meat);
 path(flesh,gradient(-55,50,hi,body,body,lo));
 c.save();c.clip(flesh);
 if(kind==='clown'||kind==='guppy'||kind==='angel'||kind==='tiger'||kind==='lion'||hero){
  const stripe=kind==='clown'||kind==='lion';
  for(let x of hero?[-24,-5,14]:kind==='guppy'?[-27,-1]:kind==='tiger'?[-30,-7,16,39]:[-34,0,33]){
   c.save();c.translate(x,0);
   if(stripe)path('M-16 -57Q7 -7 -14 49H6Q25 10 4 -58Z',accent,ink,kind==='clown'?4:2);
   else if(kind==='tiger'||hero)path('M-20 -55 Q-5 -38 4 -5 Q18 -24 2 -56Z',hero?'#f96a1699':accent);
   else path('M-21 -59Q10 -13 -8 48L5 54Q35 -12 -4 -58Z',accent);
   c.restore()
  }
 }
 if(kind==='tang'){
  path('M-48 0Q-4 -55 52 -34Q23 -33 20 -5Q25 18 -6 16Q-33 9 -48 0',accent);
  oval(-3,-5,14,9,body)
 }
 if(kind==='orca')oval(27,-14,21,8,accent,null,0,-.38)
 if(kind==='puff'||kind==='dart'||kind==='whale'||kind==='angler'||kind==='sail'||hero){
  for(let j=0;j<6;j++)oval(-29+j*11,-6-12*sin(j*1.12)+j*.7,3+j%2,3+j%2,hero?'#ffed67':accent)
 }
 if(shark&&kind!=='orca'){
  for(let j=0;j<3;j++)path('M'+(14+j*7)+' -8q-5 11 0 18',null,ink,2.5)
 }
 let tummy=shark?'M-48 9Q-5 16 38 7Q75 -3 107 0L100 67H-50Z':'M-35 23Q0 38 47 16Q85 1 108 3L96 69H-30Z';
 path(tummy,gradient(5,54,'#fffffff5',belly,belly+'bb'));
 path('M-45 -19 Q17 -76 82 -28L90 -43L0 -80Z','#ffffff42');
 if(!round)path('M-20 -29Q9 -52 41 -43',null,'#fffff580',5);
 oval(34,-34,10,3.7,'#ffffff93',null,0,-.2);
 c.restore();path(flesh,null,ink,edge);
 // Pectoral fin
 c.save();c.translate(shark?4:12,10);c.rotate(.27*flap-.13);
 const wing=shark?'M4 0 Q-4 25 -41 41 Q-28 20 -30 -2 Q-14 -7 4 0Z':'M1 -5C-12 -23 -51 -20 -36 5 Q-22 30 0 6';
 path(wing,gradient(-15,24,hi,fin,lo),ink,3.2);
 if(!shark)path('M-6 -2L-26 -6 M-8 4L-22 6',null,'#4e1a6538',2.4);
 c.restore();
 // Face
 const ex=shark?58:hero?55:57,ey=shark?-12:-13,er=shark?14:hero?25:21;
 if(!shark)oval(45,13,10.5,4.7,'#ff596d92');
 c.save();c.translate(ex,ey);
 c.scale(1,f.blink<0?max(.05,abs(f.blink+.08)*12.5):1);
 oval(0,0,er*.96,er,gradient(-er,er,'#fff','#fff','#cfedff'),ink,shark?3.4:3.9);
 const iris=hero?'#0481b9':shark||spiny?'#ff961a':'#205992';
 oval(er*.21,1,er*.65,er*.74,iris,ink,1.6);
 oval(er*.28,0,er*.48,er*.57,'#061433');
 oval(er*.15,-er*.33,er*.19,er*.2,'white');oval(er*.51,er*.15,er*.085,er*.09,'#fff');
 c.restore();
 if(shark||spiny){
  path('M37 -31Q58 -23 76 -15Q60 -21 37 -25',ink,ink,2)
 }
 const teeth=shark||spiny;
 const mouth=new Path2D('M'+(teeth?45:61)+' 8 Q80 14 94 5 Q'+(89-gape*.26)+' '+(teeth?39+gape:30+gape)+' '+(teeth?45:61)+' 8Z');
 path(mouth,'#4f1637',ink,3.2);c.save();c.clip(mouth);
 oval(77,24+gape*.43,13,8,'#ff6670');
 if(teeth)path('M47 8L58 17L61 9L68 19L72 9L80 17L84 7L90 14L97 1L65 1Z M56 23L64 16L68 24L76 18L79 26L85 16L94 24Z','white');
 else if(hero)path('M80 9L85 14L89 7Z','#fff');
 c.restore();
 if(hero)star(-13,-23,7+sin(t*3)*1.5,"#fff8b3");
 if(!teeth)path('M59 11Q60 7 64 6',null,ink,2.7);
 c.restore()
}

// Game-ready geometry uses signed quantized position, normal and original texture coordinates.
// A single skinning program handles tail propulsion, fin recovery, breathing and feeding.
// The guide is a lifetime collection. The reef starts a new reveal sequence each dive.
const known=i=>i===23||i<2||i<23&&best>=tiers[i];
function shadowAmount(f){
 const id=skinId(f);
 if(guide)return known(id)?0:1;
 if(f.hero)return 0;
 if(p.v<tiers[f.i])return 1;
 if(f.i!==discovery)return 0;
 return clamp((discoveryTime-1.45)/.62)
}
const nextIndex=()=>tiers.findIndex(v=>v>=p.v);
let discovery=-1,discoveryTime=0;
function createOcean(){
 const surface=$('models'),gl=surface.getContext('webgl',{alpha:true,antialias:true,depth:true,premultipliedAlpha:true});
 if(!gl)return null;
 const vsrc=`
 precision highp float;
 attribute vec3 position,normal;
 attribute vec2 tex;
 uniform vec4 place,pose,rig,shape;
 varying vec2 uv;
 varying vec3 nrm,local;
 mat2 rot(float a){float co=cos(a),si=sin(a);return mat2(co,si,-si,co);}
 void main(){
  vec3 q=position/16000.,n=normal/31000.;uv=tex/30000.;
  float phase=rig.x,amp=rig.y,bite=rig.z,id=rig.w;
  float xt=q.x/shape.x, yt=q.y/shape.y,zt=q.z/shape.z;
  bool mammal=id==9.||id==15.||id==17.||id==19.||id==22.;
  if(id==13.){
   // Contract the bell from the rim inward, letting the trailing filaments lag.
   float u=smoothstep(0.,1.,.55-yt),cycle=phase-3.3*u;
   float s=1.+.147*sin(cycle);
   q.xz*=s;
   q.y+=.062*cos(phase)+.058*(1.-u)*cos(phase+1.8);
   q.x+=u*(.122*sin(cycle*1.24+q.z*4.)-.27);
   q.z+=u*.11*cos(cycle*1.1+5.*q.x);
  }else if(id==8.){
   float lower=1.-smoothstep(-.92,-.22,yt);
   q.xy=rot(lower*.108*sin(phase*.6))*(q.xy+vec2(.12,.55))-vec2(.12,.55);
   float sail=(1.-smoothstep(-.93,-.44,xt))*(1.-smoothstep(.05,.38,abs(yt)));
   q.z+=.08*sin(phase*5.-5.*yt)*sail;
   q.y+=.042*sin(phase*.73);q.x+=.03*yt*sin(phase*.94);
  }else{
   // Traveling spine wave. The head stays stable as thrust increases toward the tail.
   float u=clamp((.38-xt)/1.38,0.,1.);
   float a=phase-3.7*u;
   float w=amp*u*u;
   float bend=amp*(3.7*u*u*cos(a)-2.*u*sin(a))/1.38;
   float displacement=w*sin(a);
   float wing=smoothstep(.50,1.,abs(zt))*(1.-smoothstep(.36,.68,abs(xt-.12)))*(1.-smoothstep(-.22,.05,yt));
   if(mammal){
    q.xy+=rot(bend)*vec2(0.,q.y)-vec2(0.,q.y);
    n.xy=rot(bend)*n.xy;
    q.y+=displacement;q.z+=.06*w*cos(a);
    q.y+=.093*wing*sin(phase*.82-2.*wing);
   }else{
    q.xz+=rot(bend)*vec2(0.,q.z)-vec2(0.,q.z);
    n.xz=rot(bend)*n.xz;
    q.z+=displacement;
    q.y+=.04*u*u*sin(phase*.57-u*2.6);
    float flap=phase*.87-.8*wing;
    q.z+=.051*sign(q.z)*wing*sin(flap);q.y+=.046*wing*cos(flap);
    n.yz=rot(sign(q.z)*.22*wing*sin(flap))*n.yz;
    float membrane=smoothstep(.57,1.,abs(yt))*(1.-smoothstep(.13,.68,xt));
    q.z+=.046*membrane*sin(phase*.81+xt*3.);
    if(id==16.||id==20.)q.x+=.066*smoothstep(.55,1.,yt)*sin(phase*.57);
   }
   q.x+=.082*u*u*u*(.35+.65*sin(a)*sin(a))*amp;
   float gill=max(0.,1.-abs(xt-.41)*6.);
   q.z*=1.+.041*gill*sin(phase*.76);
   // Lip hinge with a delayed expansion of the throat.
   float lowerJaw=smoothstep(.45,.997,xt)*(1.-smoothstep(-.22,.01,yt));
   q.y-=.141*bite*lowerJaw;
   q.x+=.039*bite*smoothstep(.4,1.,xt);
   q.yz*=1.+shape.w*(1.-smoothstep(.10,.63,abs(xt-.24)));
  }
  mat2 bank=rot(pose.z),yaw=rot(pose.y),pitch=rot(pose.x);
  q.yz=bank*q.yz;n.yz=bank*n.yz;q.xz=yaw*q.xz;n.xz=yaw*n.xz;
  q.xy=pitch*q.xy;n.xy=pitch*n.xy;
  local=q;nrm=n;
  gl_Position=vec4(place.xy+q.xy*place.zw,pose.w-q.z*.017,1.);
 }`;
 const fsrc=`
 precision highp float;
 uniform sampler2D albedo;

 uniform vec4 water;
 uniform vec4 rig;
 varying vec2 uv;
 varying vec3 nrm,local;
 void main(){

  vec3 n=normalize(nrm);
  if(n.z<0.)n=-n;
  float fres=pow(clamp(1.-n.z,0.,1.),2.6);
  float overhead=clamp(.49+.51*dot(n,normalize(vec3(-.42,.87,.39))),0.,1.);
  vec3 base=texture2D(albedo,uv).rgb;
  float luma=dot(base,vec3(.21,.72,.07));
  base=mix(vec3(luma),base,1.12);
  vec3 light=mix(vec3(.59,.67,.73),vec3(1.15,1.15,1.11),overhead);
  vec3 color=base*light+vec3(.018,.065,.083)*max(0.,-n.y);
  vec3 h=normalize(vec3(-.32,.66,.84));
  float spec=pow(max(dot(n,h),0.),37.);
  float shimmer=sin(11.*local.x+3.*local.y+water.x*1.32+2.*sin(local.y*6.+water.x*.83));
  color+=vec3(.87,1.,1.)*(.155*spec+.126*pow(max(0.,shimmer),5.)*overhead*overhead);
  color+=fres*(.24+.21*n.y)*vec3(.58,.95,.99);
  color=mix(color,vec3(.045,.25,.31),water.w);
  float alpha=1.;
  if(rig.w==13.){color+=vec3(.115,.115,.21);alpha=.75+.24*fres;}
  if(water.z>0.){
   vec3 hidden=vec3(.009,.052,.083)+vec3(.09,.31,.35)*smoothstep(.42,1.,fres);
   // A narrow glint passes over the silhouette as its color returns.
   float edge=mix(-1.42,1.42,water.z);
   float d=local.x+.18*local.y-edge;
   float locked=water.z>=1.?1.:1.-smoothstep(-.14,.14,d);
   float glint=(1.-smoothstep(.0,.115,abs(d)))*step(water.z,.999);
   color=mix(color,hidden,locked)+glint*vec3(.55,.94,.80);
   alpha=mix(alpha,1.,locked);
  }
  color=mix(color,vec3(1.,.7,.54),water.y);
  gl_FragColor=vec4(color*alpha,alpha);
 }`;
 function compile(type,source){
  const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s
 }
 const pg=gl.createProgram();gl.attachShader(pg,compile(gl.VERTEX_SHADER,vsrc));gl.attachShader(pg,compile(gl.FRAGMENT_SHADER,fsrc));gl.linkProgram(pg);
 if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));
 gl.useProgram(pg);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 const loc=Object.fromEntries(['place','pose','rig','shape','water','albedo'].map(k=>[k,gl.getUniformLocation(pg,k)]));
 const attrs=['position','normal','tex'].map(k=>gl.getAttribLocation(pg,k));
 const meshes=new Map(),decode=s=>{
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(s);
  const bytes=atob(s),out=new Uint8Array(bytes.length);
  for(let i=0;i<bytes.length;i++)out[i]=bytes.charCodeAt(i);
  return out
 };
 function load(i){
  if(meshes.has(i))return meshes.get(i);
  const a=wildlife[i],vb=gl.createBuffer(),ib=gl.createBuffer(),tex=gl.createTexture();
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);const positions=new Int16Array(decode(a.vertices).buffer);gl.bufferData(gl.ARRAY_BUFFER,positions,gl.STATIC_DRAW);
  const indices=decode(a.faces);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([12,50,62,255]));
  const low=gl.createBuffer(),reduced=decode(lowFaces[i]);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,low);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,reduced,gl.STATIC_DRAW);
  const img=new Image();img.decoding='async';
  const ready=new Promise((ok,fail)=>{
   img.onload=()=>{gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);ok()};
   img.onerror=fail
  });
  img.src='data:image/webp;base64,'+a.texture;
  const faces=new Uint16Array(indices.buffer),lod=new Uint16Array(reduced.buffer);
  const mesh={positions,faces,lod,lowIds:Uint16Array.from(new Set(lod)),fullIds:Uint16Array.from(new Set(faces)),
   X:new Float32Array(positions.length/8),Y:new Float32Array(positions.length/8),vb,ib,low,count:reduced.length/2,tex,ready,n:indices.length/2};meshes.set(i,mesh);return mesh
 }
 function draw(f,layer,scale=1,override=null,icon=false){
  const id=skinId(f),m=load(id);
  const detailed=guide||(!icon&&f.size*S*zw>138);
  gl.bindBuffer(gl.ARRAY_BUFFER,m.vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,detailed?m.ib:m.low);
  attrs.forEach((a,i)=>{gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,i===2?2:3,gl.SHORT,false,16,i*6)});
  gl.bindTexture(gl.TEXTURE_2D,m.tex);
  const size=f.size*scale*(f.hero?1.045:1);
  const x=override?override.x:f.x,y=override?override.y:f.y;
  gl.uniform4f(loc.place,2*x/W-1,1-2*y/H,size/W,size/H);
  const {power,yaw,bank,pitch}=pose(f,id,icon);
  gl.uniform4f(loc.pose,pitch,yaw,bank,.89-.054*layer);
  gl.uniform4f(loc.rig,f.fin,power,f.jaw,id);
  gl.uniform4f(loc.shape,...wildlife[id].size,f.hero&&p.bounce?sin(PI*p.bounce/.34)*.125:0);
  const hide=shadowAmount(f);
  gl.uniform4f(loc.water,t,f.hero&&flash>0?.78*flash:0,hide,f.hero||guide||icon?0:.046);
  gl.drawElements(gl.TRIANGLES,detailed?m.n:m.count,gl.UNSIGNED_SHORT,0)
 }
 function pose(f,id,icon){
  let power=f.hero?.164+min(.26,hypot(f.vx,f.vy)*.00082):.147+.113*min(1.94,f.drive??1)+.026*cos(f.phase);
  let yaw=f.yaw??(f.dir===1?.118:PI-.118);
  yaw+=(f.swerve||0)+.055*sin(f.fin-.6)+.096*sin(f.phase+.69*t);
  if(mode==='ready'&&!icon)yaw+=f.dir*(.045+.125*sin(.92*t+f.phase));
  const bank=-.087*cos(yaw)+.065*sin(.84*f.fin)+.18*f.tilt+(f.roll||0);
  const pitch=-(f.tilt+.039*cos(f.fin*.545))*cos(yaw)*(id===13?.2:id===8?.29:1);
  return {power,yaw,bank,pitch}
 }
 // CPU equivalent of the vertex shader. Test the visible triangles at the
 // current pose without forcing the graphics queue to finish for every step.
 const mask=new Uint8Array(256*256);
 const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
 function project(f,n,span){
  const id=skinId(f),m=load(id),detail=f.size*S*zw>138;
  const indices=detail?m.faces:m.lod, used=detail?m.fullIds:m.lowIds;
  const [sx,sy,sz]=wildlife[id].size,phase=f.fin;
  const {power:amp,yaw,pitch,bank}=pose(f,id,false);
  const bp=cos(bank),bs=sin(bank),yp=cos(yaw),ys=sin(yaw),pp=cos(pitch),ps=sin(pitch);
  const mammal=id===9||id===15||id===17||id===19||id===22;
  const scale=n*f.size*(f.hero?1.045:1)/(2*span),ox=n*(.5+(f.x-p.x)/span),oy=n*(.5+(p.y-f.y)/span);
  const bounce=f.hero&&p.bounce?sin(PI*p.bounce/.34)*.125:0;
  const v=m.positions,X=m.X,Y=m.Y;
  for(let j=0;j<used.length;j++){
   const i=used[j];
   let x=v[i*8]/16000,y=v[i*8+1]/16000,z=v[i*8+2]/16000;
   const xt=x/sx,yt=y/sy,zt=z/sz;
   if(id===13){
    const u=smooth(0,1,.55-yt),cycle=phase-3.3*u,k=1+.147*sin(cycle);
    x*=k;z*=k;y+=.062*cos(phase)+.058*(1-u)*cos(phase+1.8);
    x+=u*(.122*sin(cycle*1.24+z*4)-.27);z+=u*.11*cos(cycle*1.1+5*x)
   }else if(id===8){
    const a=(1-smooth(-.92,-.22,yt))*.108*sin(phase*.6),dx=x+.12,dy=y+.55;
    x=cos(a)*dx-sin(a)*dy-.12+.03*yt*sin(phase*.94);
    y=sin(a)*dx+cos(a)*dy-.55+.042*sin(phase*.73);
    z+=.08*sin(phase*5-5*yt)*(1-smooth(-.93,-.44,xt))*(1-smooth(.05,.38,abs(yt)))
   }else{
    const u=clamp((.38-xt)/1.38),a=phase-3.7*u,s=sin(a),w=amp*u*u;
    const bend=amp*(3.7*u*u*cos(a)-2*u*s)/1.38;
    const wing=smooth(.5,1,abs(zt))*(1-smooth(.36,.68,abs(xt-.12)))*(1-smooth(-.22,.05,yt));
    if(mammal){
     x-=sin(bend)*y;y=y*cos(bend)+w*s+.093*wing*sin(phase*.82-2*wing);z+=.06*w*cos(a)
    }else{
     x-=sin(bend)*z;z=z*cos(bend)+w*s;
     const flap=phase*.87-.8*wing;
     y+=.04*u*u*sin(phase*.57-u*2.6)+.046*wing*cos(flap);
     z+=.051*Math.sign(z)*wing*sin(flap)+.046*smooth(.57,1,abs(yt))*(1-smooth(.13,.68,xt))*sin(phase*.81+xt*3);
     if(id===16||id===20)x+=.066*smooth(.55,1,yt)*sin(phase*.57)
    }
    x+=.082*u*u*u*(.35+.65*s*s)*amp;
    z*=1+.041*max(0,1-abs(xt-.41)*6)*sin(phase*.76);
    y-=.141*f.jaw*smooth(.45,.997,xt)*(1-smooth(-.22,.01,yt));
    x+=.039*f.jaw*smooth(.4,1,xt);
    const k=1+bounce*(1-smooth(.10,.63,abs(xt-.24)));y*=k;z*=k
   }
   const by=bp*y-bs*z,bz=bs*y+bp*z,rx=yp*x-ys*bz;
   X[i]=ox+scale*(pp*rx-ps*by);Y[i]=oy+scale*(ps*rx+pp*by)
  }
  // Scan triangle rows through pixel centers. Only the player needs a mask.
  for(let j=0;j<indices.length;j+=3){
   let a=indices[j],b=indices[j+1],d=indices[j+2],tmp;
   if(Y[a]>Y[b]){tmp=a;a=b;b=tmp}
   if(Y[b]>Y[d]){tmp=d;d=b;b=tmp}
   if(Y[a]>Y[b]){tmp=a;a=b;b=tmp}
   const lo=max(0,Math.ceil(Y[a]-.5)),hi=min(n,Math.ceil(Y[d]-.5));
   for(let row=lo;row<hi;row++){
    const y=row+.5,left=y<Y[b]?a:b,right=y<Y[b]?b:d;
    const x1=X[a]+(X[d]-X[a])*(y-Y[a])/(Y[d]-Y[a]);
    const x2=X[left]+(X[right]-X[left])*(y-Y[left])/(Y[right]-Y[left]);
    const end=min(n,Math.ceil(max(x1,x2)-.5))+row*n;
    for(let k=max(0,Math.ceil(min(x1,x2)-.5))+row*n;k<end;k++){
     if(f.hero)mask[k]=1;else if(mask[k])return true
    }
   }
  }
  return false
 }
 function contacts(near){
  const span=1.37*p.size,n=min(256,Math.ceil(span*2.4));
  mask.fill(0,0,n*n);project(p,n,span);
  return near.filter(f=>project(f,n,span))
 }
 function render(){
  const w=Math.round(canvas.width*quality),h=Math.round(canvas.height*quality);
  if(surface.width!==w||surface.height!==h){surface.width=w;surface.height=h;gl.viewport(0,0,surface.width,surface.height)}
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  if(guide){draw(guide,0);return}
  let i=0;for(let f of fish)if(f.x+f.size*.6>=0&&f.x-f.size*.6<=W)draw(f,i++);
  for(let f of gulps){
   const q=1-f.life/f.total;
   let x=p.x+cos(p.yaw??0)*p.size*.38,y=p.y+sin(p.tilt)*p.size*.39+p.size*.065;
   draw(f,min(30,i++),pow(1-q,1.25),{x:mix(f.x,x,q),y:mix(f.y,y,q)-sin(q*PI)*f.size*.085})
  }
  if(discoveryTime>0&&mode==='play'&&discovery>=0){
   const n=revealShape();
   if(n.size>1)draw(n,30)
  }
  draw(p,31);
  const m=meterInfo();
  draw(meterFish(m),33,1,null,true)
 }
 const ready=Promise.all([23,0,1,2,3,6].map(i=>load(i).ready));
 return {render,contacts,load,ready,meshes,gl}
}
let ocean;
try{ocean=createOcean()}catch(error){console.warn(error)}
if(ocean){
 $('models').addEventListener('webglcontextlost',e=>{e.preventDefault();ocean=null});
 $('models').addEventListener('webglcontextrestored',()=>{ocean=createOcean()});
}

const species=['Blue damselfish','Red discus','Blue tang','Clownfish','Porcupinefish','Angelfish','Reef shark','Tiger shark','Seahorse','Bottlenose dolphin','Blue marlin','Lionfish','Hammerhead shark','Jellyfish','Whale shark','Killer whale','Anglerfish','Fin whale','Red lionfish','Humpback whale','Black seadevil','Sailfish','Blue whale','Golden snapper'];
let guide=null,restoreMode='ready',dragging=null;
function pickAnimal(index){
 const id=(index+24)%24;
 guide={i:id,isPlayerModel:id===23,v:id===23?25:tiers[id],yaw:.29,dir:1,fin:1,phase:1.2,tilt:0,blink:3,turn:1,jaw:0,spin:0,time:0};
 for(let i=0;i<24;i++)$('animal').options[i].textContent=known(i)?species[i]:'?   /   '+format(tiers[i]);
 $('animal').selectedIndex=id;
 $('worth').textContent=id===23?'PLAYER':format(tiers[id])+'  /  +'+format(valueOfFish(tiers[id]))+(id===0?' point':' points');
 $('position').textContent=species.filter((s,i)=>known(i)).length+' / 24';
 $('lookup').querySelector('p').textContent=known(id)?'Drag to rotate':'Unlock at '+format(tiers[id]);
}
function guideToggle(){
 if(guide){
  guide=dragging=null;mode=restoreMode;
  $('lookup').hidden=true;$('intro').hidden=mode!=='ready';$('commands').hidden=false;
  $('browse').blur();return
 }
 if(mode==='over'||mode==='pause')return;
 keys.clear();target=touch=null;
 restoreMode=mode;mode='guide';$('intro').hidden=true;$('commands').hidden=true;
 $('lookup').hidden=false;pickAnimal(discovery>=0?discovery:23);
}
function inspectAnimal(dt){
 let g=guide;g.time+=dt;g.fin+=dt*([15,17,19,22,9].includes(g.i)?2.3:g.i===8?4.45:g.i===13?3.1:5.22);
 g.yaw+=g.spin*dt;if(!dragging){g.spin*=exp(-3.7*dt)}else g.spin=0;
 g.x=W*.5;g.y=H*(.467+.013*sin(g.time*1.81));g.tilt=.061*sin(g.time*1.62);
 g.jaw=.14*max(0,sin(g.time*1.44));
 g.size=min(W*.62,H*(g.i===8||g.i===13||g.i===1||g.i===5?.46:.57))*(1-.095*exp(-g.time*11));
 t+=dt;
}
$('browse').onclick=guideToggle;$('closeGuide').onclick=guideToggle;
$('prev').onclick=()=>pickAnimal(guide.i-1);
$('next').onclick=()=>pickAnimal(guide.i+1);
species.forEach((name,i)=>$('animal').add(new Option('—',i)));
$('animal').onchange=e=>pickAnimal(+e.target.value);
$('lookup').onpointerdown=e=>{
 if(e.target.closest('button,select'))return;
 dragging={x:e.clientX,t:e.timeStamp};guide.spin=0;
 $('lookup').setPointerCapture(e.pointerId)
};
$('lookup').onpointermove=e=>{
 if(!dragging||!guide)return;
 const delta=(e.clientX-dragging.x)*6/width;
 guide.yaw+=delta;guide.spin=clamp(1000*delta/max(8,e.timeStamp-dragging.t),-5,5);
 dragging={x:e.clientX,t:e.timeStamp}
};
$('lookup').onpointerup=$('lookup').onpointercancel=()=>dragging=null;

function rect(x,y,w,h,r,fill,line,l=2){
 let q=new Path2D();q.roundRect(x,y,w,h,r);return path(q,fill,line,l)
}
function label(str,x,y,size,fill='white',stroke='#042854',lw=5,font='Round',align='center'){
 c.font=size+'px '+font;c.textBaseline='middle';c.textAlign=align;c.lineJoin='round';
 if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.strokeText(str,x,y+lw*.21);c.strokeText(str,x,y)}
 c.fillStyle=fill;c.fillText(str,x,y)
}
function bubble(x,y,r){
 oval(x,y,r,r,'#d7ffff0a','#c7fcff99',max(.8,r*.105));oval(x-r*.35,y-r*.49,r*.31,r*.15,'#efffffdb',null,0,-.6);
 if(r>4)oval(x+r*.39,y+r*.58,r*.24,r*.095,'#ccffffa6',null,0,-.44)
}
function star(x,y,r,color){
 c.save();c.translate(x,y);c.scale(r,r);path('M0 -1Q.12 -.1 .82 0Q.12 .1 0 1Q-.12 .1 -.82 0Q-.12 -.1 0 -1',color);c.restore()
}
for(let i=0;i<136;i++)motes.push([random(),random(),rand(0,12),rand(0,6.28)]);
function back(){
 const w=W*zw,h=H*zw,open=big?clamp((4-reveal)/2.25):0;
 const panX=(p.x/W-.5)*.03,panY=(p.y/H-.5)*.028;
 function scene(a,amount){
  let ww=w*(1+amount),hh=h*(1+amount);
  if(mobile)ww=max(ww,h*.72);
  c.drawImage(a,(w-ww)/2-w*panX,(h-hh)/2-h*panY,ww,hh)
 }
 if(open<1)scene(reef,.04);
 if(open>0){c.globalAlpha=open;scene(deep,.04+.39*(1-open));c.globalAlpha=1}
 c.save();
 const cast=c.createLinearGradient(0,0,0,h);
 cast.addColorStop(0,'#00171ec2');cast.addColorStop(.17,'#0020270e');cast.addColorStop(.69,'#00202705');cast.addColorStop(1,'#000e17bf');
 c.fillStyle=cast;c.fillRect(0,0,w,h);
 // Low-opacity rays use normal blending to avoid full-surface screen passes.
 for(let j=0;j<5;j++){
  const source=w*(.056+j*.043+.025*sin(.24*t+j)),rad=w*(.013+.012*cos(.51*t+j));
  c.save();c.translate(source,0);c.transform(1,0,.24+.22*sin(.215*t+j*.73),1,0,0);
  c.globalAlpha=.024+.012*sin(t*.64+j);
  path('M'+(-rad)+' 0H'+rad+'L'+(rad*7)+' '+h+' H'+(-rad*6)+'Z',gradient(0,h,'#afffff','#bffaff00'));
  c.restore()
 }
 c.restore();
 c.save();
 // distant schools
 for(let j=0;j<(mobile?1:2);j++){
  let dir=j===1?-1:1;let sx=(((j===0?.2:.79)+dir*.012*t+1.2)%1.4-.2)*w;
  let sy=h*([.42,.66][j]-.04*sin(.43*t+j));
  c.globalAlpha=[.135,.163][j];c.fillStyle='#014385';
  for(let i=0;i<5;i++){
   let r=motes[48+j*12+i];c.save();c.translate(sx+r[0]*175,sy+sin(t*1.6+r[3])*6+r[1]*55);c.rotate(.146*cos(t*2.2+r[3]));c.scale(dir*(.45+r[2]*.06),.65+r[0]*.33);
   path('M-8 0 Q3 -9 13 -1Q9 4 2 4L-8 1L-14 5L-13 -5Z','#001b2b');c.restore()
  }
 }
 c.restore();
 for(let [u,v,r,a] of motes){
  let x=u*w+sin(t*.43+a)*11,y=((v+1-t*(8+r*1.5)/h)%1+1)%1*h;
  if(r>9.9){c.globalAlpha=.28+.34*abs(sin(a+t*.6));bubble(x,y,1.2+(r-9.9)*1.88)}
  else{c.globalAlpha=.2+.4*abs(sin(t*.73+a));oval(x,y,r*.136,r*.136,'#c4ffff')}
 }
 c.globalAlpha=1
}
function marker(f){
 const hero=f.hero,edible=f.v<p.v,id=skinId(f);
 let size=(hero?22:18.7)*(mobile?1.125:1)/zw;
 const tall=wildlife[id].size[1]*.5;
 let y=f.y-tall*f.size-size*.57-1.65/zw-abs(sin(f.tilt))*f.size*.195,x=f.x;
 if(hero)y-=4/zw;
 let txt=f.v>=100000?short(f.v):format(f.v);
 if(txt.length>5)size*=.89;
 if(!hero&&abs(x-p.x)<p.size*.45+size*txt.length*.25&&abs(y-p.y)<p.size*.53)return;
 c.save();c.translate(x,y);
 if(hero){
  if(mode==='ready'||run<1.3){
   let k=-size*1.14+1.7*sin(2.8*t);
   path('M-5 '+(k-3)+'l5 5 5 -5',null,'#aaffdf',2.45/zw)
  }
  c.scale(1+scorePop*.63,1+scorePop*.63);
 }
 let color=hero?'#8affde':'#f1f5ef';
 if(!edible&&!hero&&mode==='play'&&hypot(p.x-f.x,p.y-f.y)<f.size*.63+p.size*.65+50)color='#ff9b7a';
 label(txt,0,0,size,color,'#051c22',(hero?4:3.44)/zw,'Score');c.restore()
}
function revealShape(){
 let q=clamp((2.35-discoveryTime)/2.35);

 let rise=clamp(q*6);rise=rise*rise*(3-2*rise);
 let fall=clamp((1-q)*5);fall=fall*fall*(3-2*fall);
 let k=rise*fall;
 return {k,x:W*.5+(q-.5)*42/zw,y:(meterInfo().y+86-15*(1-k))/zw,
  size:k*(mobile?98:126)/zw,yaw:.64*cos(q*PI),i:discovery,dir:1,phase:2.3,
  jaw:0,tilt:0,fin:t*4,turn:1,blink:1}
}
function meterFish(m){
 return {i:m.index,x:m.iconX/zw,y:m.y/zw,size:m.size/zw,dir:1,fin:t*3,phase:1.3,jaw:0,tilt:0,turn:1,blink:1}
}
function meterInfo(){
 const revealing=discoveryTime>0&&discovery>=0;
 const goalIndex=tiers.findIndex(v=>v>p.v);
 const index=revealing?discovery:goalIndex<0?tiers.length-1:goalIndex;
 let y=(pad+btn/2)/S+(mobile?btn/S+20:0),x=W*zw*.5;
 return {x,y,index,iconX:x+72,size:36,from:index>0?tiers[index-1]:0,goal:tiers[index],revealing}
}
function underMeter(){
 const m=meterInfo();
 c.save();c.translate(m.x,m.y);
 rect(-156,-24,312,48,24,'#02191fc4','#d6fffc38',1);
 oval(72,0,21,21,m.revealing?'#97f8df80':'#97cfc687',m.revealing?'#9effdb':'#b2fff05c',1);
 c.restore();
}
function logo(x,y){
 c.save();c.translate(x,y);
 // Two sweeping fins form the negative-space cut of the emblem.
 c.shadowColor='#03141852';c.shadowBlur=7;
 path('M0 -13L11 -5C17 -9 26 -13 39 -4L23 0L35 4Q25 16 11 4L0 13L4 0Z','#a1ffdf');
 oval(28,-5,1.6,1.6,'#03343b');
 c.transform(1,0,-.135,1,0,0);
 label('CHOMP',46,1,25,'#f3fff9',null,0,'Logo','left');
 c.restore()
}
function hud(){
 const w=W*zw,h=H*zw,a=pad/S,b=btn/S,cy=a+b*.5;
 const m=meterInfo();
 c.save();c.translate(a,cy);let s=mobile?.94:1;c.scale(s,s);logo(0,0);c.restore();
 c.save();c.translate(m.x,m.y);
 let val=p.v<100000?format(p.v):short(p.v),fnt=val.length>6?14:val.length>4?17:22;
 label(val,-112,1,fnt,'#afffe8',null,0,'Score');
 const x=-76,len=115;
 rect(x,-2.5,len,5,2.5,'#c5fffe38');
 let fill=m.revealing?1:clamp((p.v-m.from)/(m.goal-m.from));
 rect(x,-2.5,max(4,len*fill),5,2.5,'#87fadb');
 oval(x+max(3,len*fill)-1,0,3.45,3.45,'#cffff6');
 label(format(m.goal),121,.65,format(m.goal).length>=5?13.5:17,m.revealing?'#a1ffdf':'#eef9f6',null,0,'Score');
 c.restore();
 const foot=h-a-8;
 let recordText=short(best);
 c.save();c.translate(w-a,foot);
 label(recordText,0,1,19,'#f7fff9',null,0,'Score','right');
 c.translate(-c.measureText(recordText).width-22,0);
 path('M-7 -9H7V-4Q7 4 0 5Q-7 4 -7 -4ZM0 5V10M-5 10H5 M-7 -6H-11Q-11 1 -5 1 M7 -6H11Q11 1 5 1',null,'#ffd892',2);
 c.restore();
 if(mode==='play'){
  c.save();c.translate(w/2,foot);
  path('M-32 -11L-41 0H-34L-37 10L-26 -3H-33Z',cool>0?'#8caab5':'#9fffe3');
  rect(-18,-2,61,4,2,'#d7fbff45');rect(-18,-2,max(.01,61*(1-cool*1000/rules.dashMs)),4,2,'#9fffe3');
  c.restore();
  if(discoveryTime>0&&discovery>=0){
   const q=clamp(min((2.35-discoveryTime)*4,discoveryTime*2.4));
   const progress=1-shadowAmount({i:discovery});
   const sparkle=sin(PI*progress);
   for(let j=0;j<8;j++){
    const angle=j*PI/4+.26,r=52+progress*39;
    star(w/2+cos(angle)*r,m.y+86+sin(angle)*r*.65,(j%2?5:8)*sparkle,'#adffeb')
   }
   c.globalAlpha=q*clamp((progress-.4)*2);
   label(species[discovery],w/2,m.y+(mobile?148:161)-5*(1-q),18,'#f3fffe','#031920bd',4,'Round');
   c.globalAlpha=1
  }
  if(reveal>0){
   c.globalAlpha=clamp(min((4-reveal)*2,reveal*1.6));
   label('OPEN OCEAN',w/2,h*.68,mobile?22:34,'#ecfffa','#07233a80',4,'Round');c.globalAlpha=1
  }
 }
}
// Tint only the fish pixels in the 2D fallback. Contact masks use the original geometry.
let shadowCanvas;
function drawSwimmer(f){
 if(f.size<1)return;
 const amount=shadowAmount(f);
 if(!amount){drawFish(f);return}
 shadowCanvas??=document.createElement('canvas');
 const side=Math.ceil(f.size*2*S*zw*dpr);
 if(shadowCanvas.width<side||shadowCanvas.height<side)shadowCanvas.width=shadowCanvas.height=side;
 const dest=c;
 c=shadowCanvas.getContext('2d');
 c.save();c.clearRect(0,0,side,side);
 c.translate(side/2,side/2);c.scale(side/(2*f.size),side/(2*f.size));c.translate(-f.x,-f.y);
 drawFish(f);
 c.resetTransform();c.globalCompositeOperation='source-atop';c.globalAlpha=amount;c.fillStyle='#031622';
 c.fillRect(0,0,side,side);c.restore();c=dest;
 c.drawImage(shadowCanvas,0,0,side,side,f.x-f.size,f.y-f.size,f.size*2,f.size*2)
}
let lastWater=-1,waterMode;
function paint(){
 const bscale=min(dpr,1,Math.sqrt(1200000/(width*height)));
 if(bg.width!==Math.floor(width*bscale)||bg.height!==Math.floor(height*bscale)){lastWater=-1;bg.width=width*bscale;bg.height=height*bscale}
 const sx=shake>0?rand(-18,18)*shake:0,sy=shake>0?rand(-18,18)*shake:0;
 const setup=()=>{c.setTransform(S*(c===below?bscale:dpr),0,0,S*(c===below?bscale:dpr),0,0);c.lineCap='round';c.lineJoin='round'};
 // Keep the slow scenery on a separate cadence. Never throttle swimmers or input.
 const refresh=!ocean||mode!==waterMode||t<lastWater||t-lastWater>=.032||boost>0||reveal>1.7;
 c=below;setup();
 if(refresh){back();lastWater=t;waterMode=mode}
 c.save();c.scale(zw,zw);
 if(guide){
  if(refresh)shine(guide.x,guide.y,min(W,H)*.51,'122,233,255',.22);
  if(ocean)ocean.render();else drawSwimmer(guide);
  c.restore();c=front;setup();c.clearRect(0,0,W*zw,H*zw);return
 }
 if(ocean){
  if(refresh){
  shine(p.x,p.y,p.size*.96,'235,255,192',.27);
  for(let side of [-1,1])for(let j=1;j<trail.length;j++){
   const v=trail[j],u=trail[j-1],q=v.life/.38,offset=side*(.12+.10*(1-q))*p.size;
   if(hypot(v.x-u.x,v.y-u.y)>22)continue;
   c.strokeStyle='rgba(189,255,239,'+(.22*v.r*q)+')';c.lineWidth=(.6+q)*v.r;
   c.beginPath();c.moveTo(u.x,u.y+offset);c.lineTo(v.x,v.y+offset);c.stroke()
  }
  if(discoveryTime>0&&mode==='play'){
   const n=revealShape();
   shine(n.x,n.y,143/zw,'0,18,23',n.k*.86);
   shine(n.x,n.y,100/zw,'157,255,226',n.k*.28)
  }
  c.save();c.scale(1/zw,1/zw);underMeter();c.restore();
  for(let f of fish)if(!shadowAmount(f)&&skins[skinId(f)][7]==='angler')shine(f.x+f.dir*f.size*.4,f.y-f.size*.37,f.size*.178,'92,255,246',.7);
  }
  ocean.render();
  $('models').style.transform=sx?'translate('+sx*S*zw+'px,'+sy*S*zw+'px)':'';
 }else{
  for(let f of fish)drawSwimmer(f);
  drawFish(p);
  c.save();c.scale(1/zw,1/zw);underMeter();c.restore();
  drawSwimmer(meterFish(meterInfo()));
  if(discoveryTime>0&&mode==='play')drawSwimmer(revealShape())
 }
 c.restore();c=front;setup();c.clearRect(0,0,W*zw,H*zw);
 c.save();c.scale(zw,zw);c.translate(sx,sy);
 for(let f of fish){
  if(discoveryTime>0&&mode==='play'&&abs(f.x-W*.5)<100/zw&&f.y<(meterInfo().y+180)/zw)c.globalAlpha=.28;
  marker(f);c.globalAlpha=1
 }
 for(let f of fx){
  const q=f.life/f.total;c.globalAlpha=clamp(q*2);
  if(f.kind==='bubble')bubble(f.x,f.y,f.rad*(1.4-q));
  if(f.kind==='star')star(f.x,f.y,f.rad*1.5*sin(q*PI),f.color);
  if(f.kind==='text')label(f.str,f.x,f.y,20/zw,f.color,'#032b34',3.4,'Score')
 }
 c.globalAlpha=1;marker(p);c.restore();
 if(flash>0){c.fillStyle='rgba(255,46,88,'+flash*.52+')';c.fillRect(0,0,W*zw,H*zw)}
 hud()
}
function aim(e){input=e.pointerType;target={x:e.clientX/viewportScale/S,y:e.clientY/viewportScale/S}}
$('go').onclick=start;$('pause').onclick=pause;$('sound').onclick=toggleSound;
$('resume').onclick=resume;$('again').onclick=()=>{reset();start()};
async function full(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}}
$('full').onclick=full;
if(!document.fullscreenEnabled)$('full').hidden=true;
document.addEventListener('fullscreenchange',()=>{$('full').classList.toggle('inside',!!document.fullscreenElement);$('full').title=document.fullscreenElement?'Exit full screen (F)':'Full screen (F)'});
canvas.onpointerdown=e=>{
 if(mode==='over'||mode==='pause')return;
 let was=mode==='play';start();unlock();aim(e);
 if(e.pointerType!=='mouse'){
  touch=e.pointerId;canvas.setPointerCapture(touch);
  if(was&&performance.now()-lastTap<310)dash();lastTap=performance.now()
 }else if(was)dash();
}
canvas.onpointermove=e=>{if(mode!=='play'||keys.size)return;
 if(e.pointerType==='mouse'){
  if(input==='keys'){
   if(!lastMouse){lastMouse=[e.clientX,e.clientY];return}
   if(hypot(lastMouse[0]-e.clientX,lastMouse[1]-e.clientY)<18)return;
  }
  aim(e)
 }else if(e.pointerId===touch)aim(e)};
canvas.onpointerleave=e=>{if(e.pointerType==='mouse')target=null};
canvas.onpointerup=canvas.onpointercancel=e=>{if(touch===e.pointerId)touch=null};
const moveKeys=['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','KeyW','KeyA','KeyS','KeyD'];
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(document.body.classList.contains('loading'))return;
 const k=e.key?.startsWith('Arrow')?e.key:e.code;
 if(k==='KeyG'&&!e.repeat){guideToggle();return}
 if(guide){
   if(k==='Escape'){guideToggle();return}
   if(k==='ArrowLeft'||k==='ArrowRight'){
    e.preventDefault();pickAnimal(guide.i+(k==='ArrowRight'?1:-1))
   }
   return
 }
 if((k==='Enter'||k==='Space')&&document.activeElement.tagName==='BUTTON'&&document.activeElement.matches(':focus-visible')&&!e.repeat&&k==='Enter')return;
 if(moveKeys.includes(k)){
  e.preventDefault();if(mode==='ready')start();
  if(mode==='play'){keys.add(k);lastMouse=null;input='keys';target=null}return
 }
 if(!['KeyP','Escape','KeyF','Space','Enter','KeyM'].includes(k))return;
 e.preventDefault();if(e.repeat)return;
 if(k==='KeyP'||k==='Escape')pause();
 if(k==='KeyF')full();if(k==='KeyM')toggleSound();
 if(k==='Enter'||k==='Space'){
  if(mode==='ready')start();else if(mode==='play')dash();else resume()
 }
});
window.addEventListener('keyup',e=>{keys.delete(e.code);keys.delete(e.key)});
window.addEventListener('blur',()=>{keys.clear();target=null;if(mode==='play')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pause()});
window.addEventListener('resize',resize);
resize();reset();
let quality=.79,slow=0,samplesSeen=0,steadyFrames=0,lastMode='',lastWidth=0,lastHeight=0;
let debt=0,preloadAfter=0;let last=0;
// Optional local timing trace. No file writes or network requests.
const trace=new URLSearchParams(location.search).has('timings')?new Float32Array(600*5):null;
let traceIndex=0;
if(trace)window.chompTimings=()=>({columns:['frameMs','updatesMs','paintSubmitMs','steps','quality'],cursor:traceIndex,data:trace.slice()});
function frame(now){
 const entering=mode==='play'&&lastMode!=='play';
 if(entering)debt=0;
 const ms=entering?min(16.67,now-last):now-last;
 if(mode==='ready'&&lastMode===mode&&ms<32&&lastWidth===width&&lastHeight===height){requestAnimationFrame(frame);return}
 last=now;
 if(document.hidden||(mode==='pause'||mode==='over')&&mode===lastMode&&lastWidth===width&&lastHeight===height){requestAnimationFrame(frame);return}
 lastMode=mode;lastWidth=width;lastHeight=height;
 if(mode==='play'&&ocean){
  const next=nextIndex();
  // Decode upcoming swimmers ahead of their entrance, one per quiet frame.
  if(ms<20&&now>preloadAfter){
   for(let i=next;i<next+4&&i<tiers.length;i++){
    const id=skinId({i});
    if(!ocean.meshes.has(id)){ocean.load(id);preloadAfter=now+800;break}
   }
  }
 }
 if(mode==='play'){
  if(ms>23)slow++;
  steadyFrames=ms>23?0:steadyFrames+1;
  if(++samplesSeen>=24){
   if(slow>=5)quality=max(.61,quality-.09);
   else if(steadyFrames>=240){quality=min(.79,quality+.045);steadyFrames=0}
   slow=samplesSeen=0
  }
 }
 // Carry short stalls forward instead of dropping time or doing unbounded work.
 const elapsed=min(.2,ms*.001)+(mode==='play'?debt:0);
 const dt=min(.068,elapsed);
 debt=mode==='play'?min(.15,elapsed-dt):0;
 if(guide){inspectAnimal(dt);paint();requestAnimationFrame(frame);return}
 const tick=trace?performance.now():0;
 const steps=max(1,Math.ceil(dt/.017));for(let i=0;i<steps;i++)step(dt/steps);
 const updated=trace?performance.now():0;
 paint();
 if(trace&&mode==='play'){
  trace[traceIndex++]=ms;trace[traceIndex++]=updated-tick;trace[traceIndex++]=performance.now()-updated;
  trace[traceIndex++]=steps;trace[traceIndex++]=quality;traceIndex%=trace.length
 }
 requestAnimationFrame(frame)
}
Promise.all([ocean?.ready,reef.decode(),deep.decode(),...['Logo','Round','Body','Score'].map(n=>document.fonts.load('24px '+n))]).then(()=>{
 // Queue the first draw without waiting for GPU readback.
 paint();
 requestAnimationFrame(now=>{
  last=now;preloadAfter=now+700;
  document.body.classList.remove('loading');
  if(embedded)start();
  requestAnimationFrame(frame)
 })
});

let contactCanvas;
function canvasContacts(near){
 if(!contactCanvas){
  contactCanvas=document.createElement('canvas');
  contactCanvas.width=contactCanvas.height=240
 }
 const old=c;
 c=contactCanvas.getContext('2d',{willReadFrequently:true});
 function silhouette(f){
  c.resetTransform();c.clearRect(0,0,240,240);c.translate(120,120);
  c.scale(172/p.size,172/p.size);c.translate(-p.x,-p.y);
  drawFish(f,true);
  return c.getImageData(0,0,240,240).data
 }
 try{
  const player=silhouette(p);
  return near.filter(f=>{
   const other=silhouette(f);
   for(let i=3;i<player.length;i+=4)if(player[i]>64&&other[i]>64)return true;
   return false
  })
 }finally{c=old}
}

})()
