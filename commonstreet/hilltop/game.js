const $=id=>document.getElementById(id);
const overlay=$('overlay'),ctx=overlay.getContext('2d');
const fromPlatform=location.hash.startsWith('#run=');
const edition=fromPlatform?HillRules.decode(location.hash.slice(5)):null;
const rules=edition?.rules??HillRules.defaults;
const hero=aviator(HillRules.colors[rules.scarf][1]),flock=critters(),crowd=parade(),shadows=shadowBatch();
const scenery=meadow();
const traceRound=makeShotTrace(flock.parts,T);
const pilotDetail=detailLevels(hero.root,.0095);
let zoomHold=null,lastZoom=4,sliderDown=false;
let recoil=0,kick=0,storePage='towers';
let turnHeld=0,unscopedRifle=false,touchFire=null,freePointer=false,lastMove=null;
const optics={stops:0,velocity:0,factor:1,travel:0,mask:0};
const angleDelta=(a,b)=>Math.atan2(sin(a-b),cos(a-b));
let mode='home',game,state,scope=false,sniper=false,zoom=4,held=false,shotTime=-1,ready=0;
let width,height,aspect,short,scale=1,px,py,pan,aimYaw=0,aimPitch=0,yaw=-2,pitch=0;
let clock=0,bannerUntil=0,hurt=0,active=null,chosen=-1,moving=null,ghost=null;
let sound=false,audio,frame=0,last=0,sample=0,sampleCount=0,low=0;
const down=new Set(),effects=[],models=new Map(),temp=new V();
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
function resize(){
 width=innerWidth;height=innerHeight;
 if(fromPlatform&&parent!==window)parent.postMessage({type:'hill-battle:viewport',width,height},'*');
 short=Math.min(width,height);aspect=width/height;
 camera.aspect=aspect;px=width/2;py=height/2;
 // Fixed upper bound for GPU buffers on high-density displays.
 const dpr=Math.min(devicePixelRatio,mobile?1.7:2,Math.sqrt((mobile?838000:1780000)/(width*height)));
 renderer.setPixelRatio(dpr*scale);renderer.setSize(width,height,false);
 const hudRatio=Math.min(dpr,1.36);
 overlay.width=width*hudRatio;overlay.height=height*hudRatio;ctx.setTransform(hudRatio,0,0,hudRatio,0,0);
}
if(fromPlatform&&parent!==window)window.addEventListener('message',e=>{
 if(e.source!==parent||e.data?.type!=='hill-battle:scale')return;
 const factor=e.data.scale;
 if(!(factor>=.25&&factor<=1))return;
 Object.assign(document.body.style,{height:'100vh',transformOrigin:'top left',transform:factor===1?'':'scale('+factor+')'});
});
resize();window.addEventListener('resize',resize);
// Camera and scope share one optical axis, so a zoom change retains the target.
function viewFov(){
 return Math.max(43,Math.atan(.47/aspect)*360/PI);
}
function updateLook(){
 const eye=aspect<1?.97:Math.min(1.48,.98*aspect);
 const dist=(1-optics.travel)*(aspect<1?3.06:5);
 const a=aimYaw,tilt=aimPitch+optics.travel*recoil*.027;
 const fov=2*Math.atan(Math.tan(viewFov()*PI/360)/optics.factor)*180/PI;
 if(fov!==camera.fov){camera.fov=fov;camera.updateProjectionMatrix()}
 hero.root.visible=optics.travel<.84;
 camera.position.set(eye*cos(a)+dist*sin(a)*cos(tilt),1.41-dist*sin(tilt),-eye*sin(a)+dist*cos(a)*cos(tilt));
 camera.rotation.set(tilt,a,0,'YXZ');
 camera.updateMatrixWorld();
}
function standardCamera(){
 const narrow=aspect<=1;
 camera.clearViewOffset();
 camera.rotation.order='YXZ';
 if(mode==='home'){
   camera.position.set(narrow?.23:aspect*.638,narrow?1.81:1.69,narrow?5.4:4.64);
   camera.fov=narrow?Math.max(47,29/aspect):35;camera.rotation.set(narrow?.017:-.133,0,0);
 }else if(mode==='build'){
   const top=$('level').getBoundingClientRect().bottom+6,bottom=$('shop').getBoundingClientRect().top-6;
   const visible=Math.max(90,Math.min(width-18,bottom-top));
   camera.fov=55;
   camera.position.set(0,(buildLimit+1.5)*height/visible/Math.tan(55*PI/360),0);
   camera.rotation.set(-PI/2,0,0);
   camera.setViewOffset(width,height,0,(height-top-bottom)*.5,width,height);
 }else{
   updateLook();
 }
 camera.updateProjectionMatrix();camera.updateMatrixWorld();
 hero.root.visible=optics.travel<.84;
 pilotDetail(mode!=='home');
}
function project(x,y,z){
 temp.set(x,y,z).project(camera);
 return {x:(temp.x+1)*width*.5,y:(1-temp.y)*height*.5,inView:Math.abs(temp.z)<1};
}
function screen(u){
 const p=project(u.x,u.y,u.z);
 p.r=Math.abs(project(u.x,u.y+u.r,u.z).y-p.y);return p;
}
function impacts(x,y,pierce){
 const blockers=[...scenery];
 for(const m of models.values())if(m.mesh.visible)blockers.push(m.mesh);
 // A direct tap must not hit through the pilot. The central camera ray
 // already starts beside the shoulder, clear of the player's own equipment.
 if(hero.root.visible&&(x!==width/2||y!==height/2))blockers.push(hero.root);
 return traceRound(camera,2*x/width-1,1-2*y/height,blockers,pierce);
}
function showPower(){
 const text=optics.factor.toFixed(2)+'×';
 if($('power').value!==text)$('power').value=text;
 if(!sliderDown&&Number($('zoom').value)!==optics.factor)$('zoom').value=optics.factor;
}
function zoomTo(value,manual=false){
 if(mode!=='play')return;
 value=clamp(value,1,8);
 if(manual)pinLens(optics,value);
 else zoomHold=null;
 if(value>1)lastZoom=value;
 const change=scope!==(value>1||sliderDown);
 zoom=value;
 if(change){
   held=false;pan=null;
   scope=!scope;
   if(scope){unscopedRifle=sniper;sniper=true}
   else sniper=unscopedRifle;
   buttons();updateHud();
 }
 showPower();
}
function toggleScope(){zoomTo(scope?1:lastZoom)}
function moveZoom(now){
 if(!zoomHold)return;
 const {start,time,direction}=zoomHold;
 zoomTo(heldZoom(start,direction,(now-time)/1000),true);
}
function startZoom(direction){
 const now=performance.now();
 moveZoom(now);
 zoomHold={start:optics.factor,time:now,direction};
}
function stopZoom(direction){
 if(zoomHold?.direction!==direction)return;
 const {start,time}=zoomHold;
 const now=performance.now();
 moveZoom(now);
 if(now-time<50)zoomTo(start+direction*.025,true);
 zoomHold=null;
}
function buttons(){
 $('gun').textContent=sniper?'Sniper':'Carbine';
 $('lens').textContent=scope?'Exit':'Scope';
 $('scope').querySelector('kbd').textContent=scope?'↓':'↑';
 $('precision').hidden=mode!=='play'||(!scope&&!mobile);
 $('zoomBar').hidden=!scope;showPower();
 document.body.classList.toggle('scoped',scope);
}
function swap(){
 if(mode!=='play')return;
 if(scope){zoomTo(1);sniper=false}else sniper=!sniper;buttons();updateHud();
}
function tone(freq,duration,level=.048,end=0,type='sine'){
 if(!audio||!sound)return;
 const now=audio.currentTime,o=audio.createOscillator(),gain=audio.createGain();
 o.type=type;o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end||freq,now+duration);
 gain.gain.value=level;gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
 o.connect(gain).connect(audio.destination);o.start();o.stop(now+duration);
}
$('sound').onclick=()=>{
 sound=!sound;
 if(sound){
   audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();tone(600,.19,.06,980);
 }
 document.body.classList.toggle('audible',sound);
 $('sound').title=sound?'Sound on':'Sound off';$('sound').setAttribute('aria-label',$('sound').title);
};
function message(str,seconds=2){$('toast').textContent=str;bannerUntil=clock+seconds}
function fx(action,a,targets){
 if(action==='kill'){
   effects.push({type:'coins',age:0,life:.69,x:a.x,y:a.y||ground(a.x,a.z)+a.r,z:a.z,n:a.reward});
   tone(680,.13,.035,1240);
 }else if(action==='breach'){hurt=.38;tone(150,.28,.085,40,'triangle')}
 else if(action==='level'){
   message('Level '+a.level+({3:'  ·  Flyers',4:'  ·  Dodgers'}[a.level]||(a.level%5===0?'  ·  Boss wave':'')));
   tone(440,.48,.1,880);
 }else if(action==='fire'){
   const origin={x:a.x,y:ground(a.x,a.z)+[.94,1.3,1.93,.78,.94][a.kind],z:a.z};
   if(a.kind===1||a.kind===3)effects.push({type:'pulse',b:a,age:0,life:.65});
   else targets.forEach((u,i)=>{
     const from=a.kind===2&&i?targets[i-1]:origin;
     effects.push({type:'line',age:0,life:a.kind===0?.087:.17,kind:a.kind,from,to:u});
   });
   tone(a.kind===0?118:260,.13,.027,60,'triangle');
 }
}
function setMode(m){
 mode=m;document.body.dataset.mode=m;zoomHold=null;sliderDown=false;
 if(m==='home'||m==='build'||m==='end'){
   Object.assign(optics,{stops:0,velocity:0,factor:1,travel:0,travelSpeed:0,mask:0});
 }
 $('done').hidden=m!=='build';
 if(m!=='play'&&document.pointerLockElement===canvas)document.exitPointerLock();
 touchFire=null;lastMove=null;freePointer=false;
 $('home').hidden=m!=='home';$('hud').hidden=m==='home';$('shop').hidden=m!=='build';
 $('controls').hidden=m!=='play';$('cover').hidden=m!=='pause'&&m!=='end';
 down.clear();held=false;pan=null;buttons();standardCamera();
}
function start(){
 for(const model of models.values())scene.remove(model.mesh);
 models.clear();effects.length=0;
 game=battle(Math.random,fx,rules);state=game.s;game.tick(0);
 scope=sniper=false;lastZoom=4;recoil=kick=0;shotTime=-2;ready=0;hurt=0;px=width/2;py=height/2;
 aimYaw=0;
 aimPitch=-.085;yaw=0;pitch=-.08;setMode('play');updateHud();captureLook();
 message(mobile?'Swipe to look · Tap to shoot · Watch the radar':'Mouse to look · Click to fire · ← → turn · Hold ↑ ↓ to zoom · B store',5);
 tone(360,.25,.062,654);
}
function pause(){
 if(mode==='pause'){setMode('play');captureLook();return}
 if(mode!=='play')return;
 setMode(state.ended?'end':'pause');
 document.querySelector('h1').textContent=state.ended?(state.ended==='won'?'Hill secured!':'Hill overrun'):'Paused';
 $('details').textContent=state.ended?'Level '+state.level+' of '+rules.levels+'  ·  '+state.kills+' defeated':
 (mobile?'Swipe to look. Tap enemies or hold Fire. Drag the scope slider to zoom.':'Move to look, click to fire. Hold ↑ or ↓ to zoom, release to stop. R swaps guns. B opens the store. Esc frees the cursor.')+' Protect the summit from every direction. Buy rounds and upgrade towers before the bounty drops.';
 $('resume').textContent=state.ended?'Play again':'Resume';
 $('resume').focus();
}
$('play').onclick=start;$('pause').onclick=pause;$('resume').onclick=()=>mode==='end'?start():pause();
$('exit').onclick=()=>{
 if(fromPlatform){
   if(window.parent!==window){window.parent.postMessage('hill-battle:exit','*');return}
   if(document.referrer.startsWith(new URL('./platform/',location.href).href)&&history.length>1)history.back();
   else location.replace('./platform/');
   return;
 }
 scope=false;for(const model of models.values())scene.remove(model.mesh);models.clear();
 effects.length=0;setMode('home');$('play').focus();
};
$('weapon').onclick=swap;$('scope').onclick=toggleScope;
$('zoom').onpointerdown=e=>{
 sliderDown=true;zoomHold=null;e.currentTarget.setPointerCapture(e.pointerId);
};
$('zoom').oninput=e=>zoomTo(Number(e.target.value),true);
$('zoom').onlostpointercapture=()=>{
 sliderDown=false;
 if(mode==='play'&&scope&&zoom===1)zoomTo(1,true);
};
window.addEventListener('wheel',e=>{
 if(mode!=='play'||e.ctrlKey)return;
 e.preventDefault();zoomHold=null;
 const units=e.deltaMode===1?16:e.deltaMode===2?height:1;
 zoomTo(optics.factor-clamp(e.deltaY*units*.006,-1,1),true);
},{passive:false});
function updateHud(){
 $('health').textContent=state.hp;$('cash').textContent=state.cash;
 $('wave').textContent='Level '+state.level+' / '+rules.levels;
 const remains=Math.max(0,rules.seconds-state.time);
 $('clock').textContent=remains>59?'1:00':remains?'0:'+String(Math.ceil(remains)).padStart(2,'0'):'Clear';
 $('progress').style.width=(remains*100/rules.seconds)+'%';
 $('ammo').textContent=state.ammo[+sniper];$('ammo').classList.toggle('empty',!state.ammo[+sniper]);
 $('build').classList.toggle('ready',state.cash>=blueprints[0].price||!state.ammo[+sniper]);
}
function fire(x=width/2,y=height/2){
 if(mode!=='play'||clock<ready||state.ended||!state.clock)return;
 if(!game.useRound(+sniper)){
   held=false;message(mobile?'Empty · Open Store for ammo':'Empty · B for ammo · R to switch',2);
   return;
 }
 updateHud();
 const hits=impacts(x,y,sniper?3:1);
 kick+=sniper?15:8;shotTime=clock;ready=clock+supplies[+sniper].delay;
 tone(sniper?182:155,sniper?.38:.17,.122,32,'triangle');tone(641,.061,.025,98,'sawtooth');
 for(let i=0;i<hits.length;i++)game.hit(hits[i].unit,i===0?supplies[+sniper].damage:6);
 if(optics.travel<.6&&!scope){
   hero.root.updateMatrixWorld(true);
   const to=hits[0]?.point||new V(x/width*2-1,1-y/height*2,.999).unproject(camera);
   effects.push({type:'line',age:0,life:.089,kind:0,to});
   const gun=hero.guns[+sniper],origin=gun.g.getWorldPosition(new V());
   const v=new V(1.43+Math.random()*.7,1.87,.69).applyQuaternion(gun.g.getWorldQuaternion(new T.Quaternion()));
   effects.push({type:'brass',age:0,life:.96,origin,v});
   effects.push({type:'flare',age:0,life:.105,gun});
 }
}
// Build view. A new tower is charged only on a legal terrain hit.
function groundAt(x,y){
 const ray=new V(2*x/width-1,1-2*y/height,.5).unproject(camera).sub(camera.position).normalize();
 let p=new V(),h=-1;
 for(let i=0;i<6;i++){
   p.copy(camera.position).addScaledVector(ray,(h-camera.position.y)/ray.y);h=ground(p.x,p.z);
 }
 return p;
}
function clearGhost(){if(ghost)scene.remove(ghost.mesh);ghost=null}
function action(parent,title,detail,fn,disabled=false,style=''){
 const el=document.createElement('button');el.textContent=title;el.onclick=fn;el.disabled=disabled;el.className=style;
 if(detail){const small=document.createElement('small');small.textContent=detail;el.append(small)}
 $(parent).append(el);
}
function upgradeInfo(b,path){
 const a=statsFor({...b,rank:b.rank+1,path}),old=b.stats;
 const changes=[];
 if(a.targets>old.targets)changes.push(a.targets+' targets');
 if(a.air>old.air)changes.push('+'+a.air.toFixed(1)+' air');
 if(a.push>old.push)changes.push(a.push.toFixed(1)+' m push');
 if(a.slow>old.slow)changes.push(a.slow.toFixed(1)+'s slow');
 if(a.damage>old.damage)changes.push(+a.damage.toFixed(2)+' dmg');
 if(a.range>old.range)changes.push(a.range.toFixed(1)+' m');
 if(a.delay<old.delay)changes.push(a.delay.toFixed(2)+'s');
 return changes.slice(0,2).join(' · ');
}
function select(kind=-1,b=null,move=null){
 clearGhost();active=b;chosen=kind;moving=move;
 if(kind>=0){ghost=machine(kind);scene.add(ghost.mesh);ghost.mesh.visible=false}
 const ammo=storePage==='ammo';
 $('towerTab').classList.toggle('selected',!ammo);$('ammoTab').classList.toggle('selected',ammo);
 $('shelf').hidden=ammo||!!b;$('manage').hidden=!b;$('boxes').hidden=!ammo;
 $('hint').textContent=ammo?'Buy ammo':b?(b.path===null?blueprints[b.kind].name:blueprints[b.kind].paths[b.path][b.rank-2])+' · Rank '+b.rank:
   kind>=0?blueprints[kind].desc+' · Pick a spot':state.towers.length===rules.towers?'Select a tower to modify':state.towers.length?'Choose or tap a tower':'Choose a tower';
 if(ammo){
   $('boxes').replaceChildren();
   supplies.forEach((box,i)=>action('boxes','+'+box.rounds+' '+box.name+' · '+box.price+' coins',state.ammo[i]+' in stock',()=>{
     if(game.buyAmmo(i)){tone(530,.16,.062,780);select();$('hint').textContent='Added '+box.rounds+' rounds'}
   },state.cash<box.price));
   if(!state.ammo.some(Boolean)&&state.cash<10)action('boxes','Emergency supply','12 rounds · 10 HP',()=>{game.emergency();select()},state.hp<=10);
 }else if(b){
   $('manage').replaceChildren();
   if(b.rank<4)for(const branch of b.path===null?[0,1]:[b.path]){
     const price=game.upgradePrice(b,branch);
     action('manage',blueprints[b.kind].paths[branch][b.rank-1]+' · '+price,upgradeInfo(b,branch),()=>{
       if(game.upgrade(b,branch)){tone(388,.27,.06,876);select(-1,b)}
     },price>state.cash,'path');
   }
   action('manage','Target',['First','Strong','Air'][b.priority],()=>{b.priority=(b.priority+1)%3;select(-1,b)});
   action('manage','Move','Free',()=>select(b.kind,null,b));
   action('manage','Sell',Math.floor(b.spent*.6)+' coins',()=>{game.sell(b);select()});
   action('manage','Back','',()=>select());
 }
 Array.from($('shelf').children).forEach((el,i)=>{
   el.classList.toggle('selected',i===kind);el.classList.toggle('poor',blueprints[i].price>state.cash);
 });
 updateHud();if(mode==='build')standardCamera();
}
$('towerTab').onclick=()=>{storePage='towers';select()};
$('ammoTab').onclick=()=>{storePage='ammo';select()};
function catalog(){
 if($('shelf').children.length)return;
 const preview=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.1,10);
 const capture=document.createElement('canvas'),size=160;capture.width=capture.height=size;
 cam.position.set(2.87,2.35,-3.96);cam.lookAt(0,.87,0);
 renderer.setViewport(0,0,size/renderer.getPixelRatio(),size/renderer.getPixelRatio());
 renderer.setClearColor(0x68452a);
 blueprints.forEach((def,i)=>{
   const m=machine(i);preview.add(m.mesh);renderer.render(preview,cam);preview.remove(m.mesh);
   capture.getContext('2d').drawImage(canvas,0,canvas.height-size,size,size,0,0,size,size);
   const el=document.createElement('button');
   el.innerHTML='<img alt="" src="'+capture.toDataURL()+'">'+def.name+'<small><i></i>'+def.price+'</small>';
   el.title=def.desc;el.onclick=()=>{
     if(state.cash<def.price||state.towers.length===rules.towers){
       select();$('hint').textContent=state.towers.length===rules.towers?'Tower limit reached  ·  Tap one to change it':def.desc+'  ·  Need '+(def.price-state.cash)+' more coins';return;
     }
     select(i===chosen?-1:i);
   };
   $('shelf').append(el);
 });
 renderer.setClearColor(0);renderer.setViewport(0,0,width,height);
}
function build(){
 if(mode==='build'){clearGhost();active=moving=null;chosen=-1;px=width/2;py=height/2;setMode('play');captureLook();return}
 if(mode!=='play')return;
 storePage=state.ammo[+sniper]?'towers':'ammo';if(scope)zoomTo(1);catalog();setMode('build');select();message('',0);
}
$('build').onclick=build;$('done').onclick=build;
function placeAt(){
 if(storePage==='ammo')return;
 const p=groundAt(px,py);
 if(chosen>=0){
   if(game.place(chosen,p.x,p.z,moving)){tone(279,.21,.075,451);select()}
   else $('hint').textContent='Pick clear ground between the rings';
   return;
 }
 const near=state.towers.map(b=>{
   const q=project(b.x,ground(b.x,b.z)+.66,b.z);
   return [b,Math.hypot(q.x-px,q.y-py)];
 }).sort((a,b)=>a[1]-b[1])[0];
 select(-1,near&&near[1]<Math.max(17,short*.042)?near[0]:null);
}
function captureLook(){
 freePointer=false;lastMove=null;
 if(!mobile&&canvas.requestPointerLock&&document.pointerLockElement!==canvas){
   try{canvas.requestPointerLock()?.catch(()=>{})}catch{}
 }
}
document.addEventListener('pointerlockchange',()=>{
 const locked=document.pointerLockElement===canvas;
 document.body.classList.toggle('locked',locked);
 lastMove=null;held=false;
 if(locked&&mode!=='play')document.exitPointerLock();
 if(!locked&&mode==='play'){
   freePointer=true;message('Click the field to recapture · B for store');
 }
});
function look(dx,dy,touch=false){
 const factor=(touch?2.9/short:.0036)/(optics.factor);
 aimYaw-=dx*factor;aimPitch=clamp(aimPitch-dy*factor,-.69,.44);
 updateLook();
}
canvas.oncontextmenu=e=>e.preventDefault();
canvas.onpointerdown=e=>{
 if(mode==='build'){px=e.clientX;py=e.clientY;placeAt();return}
 if(mode!=='play')return;
 if(e.button===2){toggleScope();return}
 if(e.pointerType==='touch'||e.pointerType==='pen'){
   canvas.setPointerCapture(e.pointerId);
   pan={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};return;
 }
 if(freePointer){captureLook();return}
 if(fromPlatform&&!mobile&&!document.pointerLockElement)captureLook();
 held=true;fire();
};
window.addEventListener('mousemove',e=>{
 if(mode==='build'){px=e.clientX;py=e.clientY;return}
 if(mode!=='play'||freePointer||e.sourceCapabilities?.firesTouchEvents)return;
 if(document.pointerLockElement===canvas)look(e.movementX,e.movementY);
 else{
   if(lastMove&&e.target===canvas)look(e.clientX-lastMove.x,e.clientY-lastMove.y);
   lastMove={x:e.clientX,y:e.clientY};
 }
});
canvas.onpointermove=e=>{
 if(!pan||pan.id!==e.pointerId||mode!=='play')return;
 const dx=e.clientX-pan.x,dy=e.clientY-pan.y;
 pan.travel+=Math.hypot(dx,dy);pan.x=e.clientX;pan.y=e.clientY;
 look(dx,dy,true);
};
canvas.onpointerup=e=>{
 if(pan?.id!==e.pointerId)return;
 if(pan.travel<9&&mode==='play'){
   const insideLens=Math.hypot(e.clientX-width/2,e.clientY-height/2)<short*(.435+.17*(1-optics.mask))-8;
   if(!scope||insideLens)fire(e.clientX,e.clientY);
 }
 pan=null;
};
$('shoot').onpointerdown=e=>{touchFire=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);held=true;fire()};
window.addEventListener('pointerup',e=>{
 if(e.pointerType==='mouse'||e.pointerId===touchFire){held=false;touchFire=null}
});
window.addEventListener('pointercancel',()=>{held=false;pan=null;touchFire=null});
window.addEventListener('keydown',e=>{
 const key=e.code;
 if(mode==='play'&&['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(key))e.preventDefault();
 if(e.repeat)return;
 down.add(key);
 if(key==='Escape'||key==='KeyP'){if(mode==='build')build();else pause();return}
 if(key==='KeyB'){build();return}
 if(mode!=='play')return;
 if(key==='ArrowLeft'||key==='ArrowRight'){
   // Short presses can begin and end between render frames.
   turnHeld=0;
   aimYaw+=turnStep(key==='ArrowLeft'?1:-1,optics.factor);
   updateLook();
 }
 if(key==='ArrowUp')startZoom(1);
 if(key==='ArrowDown')startZoom(-1);
 if(key==='KeyQ'||key==='ShiftLeft')toggleScope();
 if(key==='KeyR')swap();
 if(key==='Space')fire();
});
window.addEventListener('keyup',e=>{
 down.delete(e.code);
 if(e.code==='ArrowUp')stopZoom(1);
 if(e.code==='ArrowDown')stopZoom(-1);
});
window.addEventListener('blur',()=>{if(mode==='play')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pause()});
function path(points,color,w=2,fill=false){
 ctx.beginPath();points.forEach(({x,y},i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
 ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke();if(fill){ctx.fillStyle=fill;ctx.fill()}
}
function circle(x,y,r,c,w=1,fill=false){
 ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke();
 if(fill){ctx.fillStyle=fill;ctx.fill()}
}
function area(x,z,r,color,fill=false){
 const line=[];
 for(let i=0;i<=84;i++){
   const a=i*TAU/84,X=x+r*cos(a),Z=z+r*sin(a);line.push(project(X,ground(X,Z)+.1,Z));
 }
 path(line,color,2,fill);
}
function label(text,x,y,size=14,c='#fff9ce'){
 ctx.font='900 '+size+'px system-ui';ctx.lineWidth=3;ctx.textAlign='center';ctx.strokeStyle='#342115';
 ctx.strokeText(text,x,y);ctx.fillStyle=c;ctx.fillText(text,x,y);
}
function planView(){
 ctx.setLineDash([7,6]);area(0,0,buildLimit,'#fff6ce','#fff3ad13');ctx.setLineDash([]);
 area(0,0,summit,'#ffcd7b','#f8b23938');
 if(active)area(active.x,active.z,active.stats.range,'#8dffff','#45faff20');
 for(const b of state.towers){
   const p=project(b.x,ground(b.x,b.z)+1.22,b.z);
   label('★'.repeat(b.rank),p.x,p.y-Math.min(24,short*.033),short<500?10:13,'#ffda55');
 }
 if(ghost){
   const p=groundAt(px,py),def=blueprints[chosen],good=game.canBuild(chosen,p.x,p.z,moving);
   ghost.mesh.visible=good;ghost.mesh.position.copy(p);
   area(p.x,p.z,def.r,good?'#95ffff':'#ff6653',good?'#a0ffff55':'#f0373455');
   if(good)area(p.x,p.z,moving?.stats.range??def.range,'#96faff','#08ccff21');
 }
}
function radar(){
 const r=clamp(short*.084,28,56),x=width*.5,y=height-r-Math.max(11,height*.025)-(width<575?57:0);
 ctx.save();ctx.translate(x,y);
 circle(0,0,r,'#ffe4ae',1.7,'#211a17cb');
 const fov=Math.atan(Math.tan(camera.fov*PI/360)*aspect);
 ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r-1,-PI/2-fov,-PI/2+fov);ctx.fillStyle='#ffe8ab40';ctx.fill();
 circle(0,0,.46*r,'#fff4d650');
 const north=aimYaw;
 ctx.fillStyle='#ffce7c';ctx.font='bold 10px system-ui';ctx.textAlign='center';
 ctx.fillText('N',sin(north)*(r+8),-cos(north)*(r+8)+3);
 for(const b of state.towers){
   const a=Math.atan2(b.x,-b.z)+aimYaw,d=Math.sqrt(Math.hypot(b.x,b.z)/70)*(r-3);
   ctx.fillStyle='#8feaff';ctx.fillRect(d*sin(a)-2,-d*cos(a)-2,4,4);
 }
 for(const u of state.units){
   const a=u.angle+aimYaw,d=Math.sqrt(u.dist/70)*(r-4);
   const color='#'+u.color.toString(16).padStart(6,'0');
   circle(d*sin(a),-d*cos(a),u.boss?4:2.5,u.dist<12?'#fff':'#391907',1,color);
 }
 circle(0,0,2.6,'#efb35a',1,'white');ctx.restore();
}
function reticle(){
 const x=width/2,y=height/2,r=short*(.435+.17*(1-optics.mask));
 const u=impacts(x,y,1)[0]?.unit;
 ctx.fillStyle='#100e12ee';ctx.beginPath();ctx.rect(0,0,width,height);ctx.arc(x,y,r,0,TAU,true);ctx.fill();
 for(let j=0;j<4;j++)circle(x,y,r+3*j,['#090609','#6d6053','#241e20','#100f0f'][j],3);
 for(let i=0;i<120;i++){
   const a=i*TAU/120;
   const segment=[r+10,r+(i%5===0?17:13)].map(d=>({x:x+d*sin(a),y:y+d*cos(a)}));
   path(segment,'#867866',1);
 }
 circle(x,y,r,'#211814',8);circle(x,y,r-6,'#c58f53',2);
 const lens=ctx.createRadialGradient(x,y,r*.5,x,y,r);
 lens.addColorStop(0,'#00000000');lens.addColorStop(.86,'#10333a32');lens.addColorStop(1,'#111017ba');
 circle(x,y,r-8,'#130e0c',2,lens);
 ctx.save();ctx.translate(x,y);
 for(let i=0;i<4;i++){
   ctx.rotate(PI/2);
   ctx.fillStyle='#140f0c';ctx.fillRect(-.7,6,1.4,r-12);ctx.fillRect(-2.7,r*.52,5.4,r*.48-5);
   for(let j=1;j<=7;j++){const l=j%2?3:6;ctx.fillRect(-l,r*.061*j,2*l,1.5)}
 }
 ctx.restore();circle(x,y,2,'#fff',1,'#e13125');
 if(ready>clock){
   ctx.beginPath();ctx.arc(x,y,r-13,-PI/2,-PI/2+TAU*(1-(ready-clock)/supplies[1].delay));ctx.strokeStyle='#ffce69';ctx.lineWidth=2;ctx.stroke();
 }
 if(u)label(Math.round(u.dist)+' m',x,y+r*.62,13);
}
function overlayFrame(dt){
 ctx.clearRect(0,0,width,height);
 if(mode==='home')return;
 if(mode==='build'){planView();return}
 if(hurt>0){
   const redGlow=ctx.createRadialGradient(width/2,height/2,.28*short,width/2,height/2,.61*Math.max(width,height));
   redGlow.addColorStop(0,'transparent');redGlow.addColorStop(1,'rgba(233,22,0,'+hurt*2+')');
   ctx.fillStyle=redGlow;ctx.fillRect(0,0,width,height);hurt=Math.max(0,hurt-dt);
 }
 for(const u of state.units){
   const p=screen(u);if(!p.inView||p.x< -p.r||p.x>width+p.r)continue;
   if(optics.factor<1.5&&!u.boss&&p.r<9&&Math.hypot(p.x-width/2,p.y-height/2)>12){
     const color='#'+u.color.toString(16).padStart(6,'0');
     const y=p.y-p.r-5;
     const chevron=[{x:p.x-3.6,y:y-3},{x:p.x,y},{x:p.x+3.6,y:y-3}];
     path(chevron,'#27180898',4);path(chevron,color,2.3);
   }
   if(u.boss||u.hit>0){
     const w=clamp(p.r*1.69,24,88),y=p.y-p.r*(u.fly?1.51:1.18)-6;
     ctx.fillStyle='#36222a';ctx.fillRect(p.x-w/2-1,y-1,w+2,6);
     ctx.fillStyle=u.slow?'#5af2ff':'#92ed55';ctx.fillRect(p.x-w/2,y,w*Math.max(0,u.hp/u.max),4);
   }
 }
 for(let i=effects.length-1;i>=0;i--){
   const f=effects[i];f.age+=dt;
   const a=1-f.age/f.life;
   if(a<=0){effects.splice(i,1);continue}
   ctx.globalAlpha=Math.min(1,a*2);
   if(f.type==='brass'){
     const o=f.origin;f.v.y-=dt*9.81;o.addScaledVector(f.v,dt);
     const floor=ground(o.x,o.z)+.046;
     if(o.y<floor){o.y=floor;f.v.y=Math.abs(f.v.y)*.36;f.v.x*=.51;f.v.z*=.53}
     if(!scope){
       const p=project(o.x,o.y,o.z);
       ctx.save();ctx.translate(p.x,p.y);ctx.rotate(f.age*24);ctx.fillStyle='#95521d';ctx.fillRect(-4,-2,8,4);ctx.fillStyle='#ffe490';ctx.fillRect(-4,-1,8,1.6);ctx.restore();
     }
   }else if(f.type==='flare'){
     if(!scope){
       const v=f.gun.muzzle.localToWorld(new V(0,0,-.137)),point=project(v.x,v.y,v.z);
       const size=short*.075*(.51+.49*a),glow=ctx.createRadialGradient(point.x,point.y,0,point.x,point.y,size);
       glow.addColorStop(0,'#fffde4');glow.addColorStop(.18,'#ffda6dc9');glow.addColorStop(1,'#ff8e0000');
       ctx.globalCompositeOperation='lighter';ctx.fillStyle=glow;ctx.fillRect(point.x-size,point.y-size,2*size,2*size);ctx.globalCompositeOperation='source-over';
     }
   }else if(f.type==='coins'){
     const p=project(f.x,f.y,f.z);
     if(p.inView)label('+'+f.n,p.x,p.y-(1-a)*61,17,'#ffdc58');
   }else if(f.type==='pulse'){
     if(!scope){
       const r=(1-a)*f.b.stats.range;
       const points=[],arc=f.b.kind===1?f.b.stats.arc:PI;
       for(let j=0;j<=50;j++){
         const theta=f.b.dir-arc+2*arc*j/50,x=f.b.x-r*sin(theta),z=f.b.z-r*cos(theta);
         const q=project(x,ground(x,z)+.32,z);
         if(q.inView)points.push(q);else{path(points,'#a2faff',2);points.length=0}
       }
       path(points,'#a2faff',2);
     }
   }else if(!scope){
     const start=f.from||hero.guns[+sniper].muzzle.getWorldPosition(new V());
     const p=project(start.x,start.y,start.z),q=project(f.to.x,f.to.y,f.to.z);
     if(!p.inView||!q.inView){ctx.globalAlpha=1;continue}
     const points=[p];
     if(f.kind===2)for(let j=1;j<10;j++)points.push({x:p.x+(q.x-p.x)*j/10+Math.random()*9-4.5,y:p.y+(q.y-p.y)*j/10+Math.random()*11-5.5});
     points.push(q);
     ctx.shadowBlur=9;ctx.shadowColor=f.kind?'#00ddff':'#ff9014';
     path(points,f.kind?'#60dbff':'#ffc154',3.4);path(points,'#fffde9',1.2);ctx.shadowBlur=0;
   }
   ctx.globalAlpha=1;
 }
 if(optics.mask>0){
   ctx.globalAlpha=optics.mask;reticle();ctx.globalAlpha=1;
 }
 if(mode==='play'&&optics.mask<1){
   ctx.globalAlpha=1-optics.mask;
   const col='white',r=sniper?12:9;
   circle(px,py,r,'#34200eb5',4);circle(px,py,r,col,2);
   circle(px,py,1,'#4b2b14',1,col);
   if(sniper&&clock<ready){
     ctx.beginPath();ctx.arc(px,py,r+4,-PI/2,TAU*(1-(ready-clock)/supplies[1].delay)-PI/2);
     ctx.strokeStyle=col;ctx.lineWidth=2;ctx.stroke();
   }
   radar();ctx.globalAlpha=1;
 }
}
function updateTowers(t,step){
 for(const [b,m] of models)if(!state.towers.includes(b)){scene.remove(m.mesh);models.delete(b)}
 for(const b of state.towers){
   if(models.get(b)?.rank!==b.rank&&models.has(b)){scene.remove(models.get(b).mesh);models.delete(b)}
   if(!models.has(b)){
     const m=machine(b.kind);m.rank=b.rank;fitUpgrades(m,b);m.lod=detailLevels(m.mesh,.037);models.set(b,m);scene.add(m.mesh);
   }
   const m=models.get(b);
   m.mesh.position.set(b.x,ground(b.x,b.z),b.z);
   const distance=Math.hypot(b.x,b.z);
   m.lod(!scope&&(mobile||distance>4||mode==='build'||scale<.91),distance<6.4);
   const local=m.mesh.position.clone().applyMatrix4(camera.matrixWorldInverse);
   // Leave a clear shoulder camera and a clear path through the sight.
   m.mesh.visible=mode==='build'||local.z< -1.6&&(!scope||Math.abs(local.x)>blueprints[b.kind].r+.24);
   if(b.target?.hp>0)b.dir=Math.atan2(b.x-b.target.x,b.z-b.target.z);
   const delta=b.dir-m.head.rotation.y;
   m.head.rotation.y+=Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-17*step));
   if(b.kind<2){
     const u=b.target,angle=u?.hp>0?Math.atan2(u.y-m.mesh.position.y-m.head.position.y,Math.hypot(u.x-b.x,u.z-b.z)):0;
     m.head.rotation.x+=(clamp(angle||0,-.57,.84)-m.head.rotation.x)*(1-Math.exp(-14*step));
     if(b.kind===0)m.head.position.z=.101*Math.exp(-18*(state.clock-(b.fired??-1)));
   }
   if(b.kind===1)m.rotor.rotation.z=t*24;
   if(b.kind===4)m.rotor.rotation.y=t*1.6;
   if(b.kind===2)m.rotor.position.y=.078*sin(t*6);
   const r=blueprints[b.kind].r;
   shadows.put(b.x,b.z,r*1.32,r*1.37,.56);
 }
}
function play(dt){
 moveZoom(performance.now());
 advanceLens(optics,scope?zoom:1,dt,reduced,scope);
 if(scope)showPower();
 const edge=lastMove&&!freePointer&&!document.pointerLockElement?(lastMove.x<12?-1:lastMove.x>width-12?1:0):0;
 const turn=Number(down.has('ArrowLeft'))-Number(down.has('ArrowRight'));
 const dy=down.has('KeyS')-down.has('KeyW');
 if(turn){
   aimYaw+=holdTurn(turn,turnHeld,dt,optics.factor);
   turnHeld+=dt;
 }else{
   turnHeld=0;
   if(!down.has('ArrowLeft'))aimYaw-=edge*dt*1.6/(optics.factor);
 }
 aimPitch=clamp(aimPitch-dy*dt*.87/(optics.factor),-.69,.44);
 updateLook();
 for(let remain=dt;remain>0;remain-=1/90){
   const sub=Math.min(1/90,remain);
   game.tick(sub);kick-=sub*(recoil*432+kick*28);recoil+=kick*sub;
 }
 if(state.ended){updateHud();pause();return}
 if(frame%7===0)updateHud();
 const point=new V(0,0,.9985).unproject(camera);
 const destYaw=Math.atan2(-point.x,-point.z)+Math.asin(Math.min(.85,.292/Math.hypot(point.x,point.z)));
 const destPitch=clamp(Math.atan2(point.y-.98,Math.hypot(point.x,point.z)),-.58,.65);
 yaw+=angleDelta(destYaw,yaw)*(1-Math.exp(-dt*19));pitch+=(destPitch-pitch)*(1-Math.exp(-dt*18));
}
function loop(ms){
 requestAnimationFrame(loop);
 if(document.hidden)return;
 const interval=(ms-last)/1000;
 if((mode==='pause'||mode==='end')&&interval<.25)return;
 if(mode==='build'&&interval<.032)return;
 last=ms;frame++;
 const dt=Math.min(.1,interval),step=mode==='play'||mode==='home'?dt:0;
 clock+=step;
 if(mode==='play'){px=width/2;py=height/2;play(dt)}
 if(clock>=bannerUntil&&$('toast').textContent)$('toast').textContent='';
 if(mode==='home'){recoil=0;yaw=-2.161+.074*sin(clock*.52);pitch=.036+.014*cos(clock*1.78)}
 const t=reduced?clock*.25:clock;
 hero.animate(t,yaw,pitch,mode==='play'?clamp(1-(clock-shotTime)*9,0,1):0,mode!=='home'&&sniper,recoil,step);
 shadows.reset();
 if(mode!=='home')updateTowers(t,step);
 shadows.put(0,0,.6,.54,.5);
 flock(mode==='home'?crowd:state.units,clock,shadows);
 if(mode==='play'&&(held||down.has('Space')))fire();
 overlayFrame(step);
 draw(t,frame<3||(!scope&&frame%(mobile||scale<.92?3:2)===0));
 if(step&&interval<.2&&frame>12){
   sample+=interval;sampleCount++;
   if(sample>=2){
     const fps=sampleCount/sample;
     if(fps<30)low++;
     if(fps<45&&scale>.66||fps>58&&scale<1){
       scale=clamp(scale*(fps<45?.84:1.04),.66,1);
       renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.7:2,Math.sqrt((mobile?838000:1780000)/(width*height)))*scale);
     }
     if(location.search.includes('stats'))document.title='Hill Battle · '+canvas.width+'x'+canvas.height+' · '+Math.round(fps)+' fps · '+renderer.info.render.calls+' draws · '+Math.round(renderer.info.render.triangles/1000)+'k tris · '+low+' slow samples';
     sample=sampleCount=0;
   }
 }
}
window.addEventListener('resize',standardCamera);
standardCamera();requestAnimationFrame(loop);
if(fromPlatform){
 if(!edition)location.replace('./platform/');
 else{
   document.title=edition.name+' · Hill Battle';
   $('exit').textContent='Back to Hill Battle';
   window.addEventListener('load',()=>{
     start();
     if(edition.name!=='Hill Battle')message(edition.name,3);
   },{once:true});
 }
}
