/* One fitted display actor. The city's ordinary skeleton continues to own
 * interaction targets and physics, even while its surfaces are hidden. */
globalThis.PlayerStudy=(()=>{
 // The first ten welded rows run from the open hem toward the chest.
 // Follow the baked surface, adding only outward motion in the local ring
 // frame. The two open edges are independent. Never integrate world travel.
 function hemMotion(mesh,live){
  const [columns,rows]=mesh.userData.hem||[];
  if(columns!==49||rows!==10||mesh.geometry.attributes.position.count!==3277)return null;
  const v=new Float32Array(columns),offset=new Float32Array(columns);
  const nx=new Float32Array(columns),nz=new Float32Array(columns),free=new Float32Array(columns);
  const limits=new Float32Array(rows),back=new Float32Array(columns);
  for(let j=0;j<rows;j++)limits[j]=(1-j/rows)**2;
  for(let i=0;i<columns;i++){
   const angle=.15+(Math.PI*2-.3)*i/(columns-1);
   nx[i]=Math.sin(angle);nz[i]=Math.cos(angle);
   // Keep the side seams close to the body under the swinging wrists.
   free[i]=.12+.88*nz[i]*nz[i];
   const t=THREE.MathUtils.clamp((10-Math.abs(i-24))/4,0,1);
   back[i]=t*t*(3-2*t);
  }
  const clamp=THREE.MathUtils.clamp;
  let ready=false,x=0,z=0,speed=0,yaw=0,remainder=0,ease=0;
  function reset(){
   ready=false;offset.fill(0);v.fill(0);remainder=ease=0;
  }
  function apply(p,pose,dt,wind){
   if(!mesh.visible||!pose||pose.motion==='driver'||!(dt>0&&dt<=.1)||
      !Number.isFinite(p.pos.x+p.pos.z+p.pace+p.yaw)){reset();return;}
   const walking=['idle','walk','run','walk-to-run','idle-to-walk'].includes(pose.motion);
   const bend=pose.motion==='handle'||pose.motion==='ride'||pose.motion==='fall'||pose.motion==='spin-bike';
   const cut=!ready||(p.pos.x-x)**2+(p.pos.z-z)**2>.65**2;
   if(cut){reset();speed=p.pace;yaw=p.yaw;}
   const acc=clamp((p.pace-speed)/dt,-12,12);
   const spin=clamp(Math.sin(p.yaw-yaw)/dt,-5,5);
   ready=true;x=p.pos.x;z=p.pos.z;speed=p.pace;yaw=p.yaw;
   ease+=clamp((bend?1:0)-ease,-dt*6,dt*6);
   // A transfer can still be moving the arms through the front of the coat.
   // During contact only the rear panel has free space above the waistband.
   const freeMotion=walking&&ease===0&&!pose.entering&&!pose.leaving;
   if(live&&freeMotion&&!cut){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const wx=Number.isFinite(wind?.windX)?wind.windX:0,wz=Number.isFinite(wind?.windZ)?wind.windZ:0;
    const side=clamp(wx*c-wz*s-spin*.4,-10,10);
    const along=clamp(wx*s+wz*c-speed-acc*.24,-10,10);
    const h=1/120;
    remainder+=dt;
    // Bounded, damped springs with neighbouring panel tension. No extra
    // catch-up after a pause. Travel is limited to 11 mm at the bottom.
    while(remainder>=h){
     remainder-=h;
     for(let i=0;i<columns;i++){
      const q=offset[i],left=i?offset[i-1]:q,right=i+1<columns?offset[i+1]:q;
      const force=side*nx[i]+along*nz[i];
      const target=clamp(force*.0024,0,.011)*free[i];
      v[i]+=h*(460*(target-q)+680*(left+right-2*q)-25*v[i]);
     }
     for(let i=0;i<columns;i++){
      offset[i]=clamp(offset[i]+v[i]*h,0,.011);
      if(offset[i]===0||offset[i]===.011)v[i]=0;
     }
    }
   }else{offset.fill(0);v.fill(0);remainder=0;}
   const a=mesh.geometry.attributes.position.array;
   for(let j=0;j<rows;j++){
    const start=3*j*columns,end=start+3*columns;
    let cx=0,cy=0,cz=0;
    for(let k=start;k<end;k+=3){cx+=a[k];cy+=a[k+1];cz+=a[k+2];}
    cx/=columns;cy/=columns;cz/=columns;
    for(let i=0,k=start;i<columns;i++,k+=3){
     const extra=freeMotion ? .005+offset[i] : ease*.030*back[i];
     const t=extra*limits[j]*5;
     a[k]+=(a[k]-cx)*t;a[k+1]+=(a[k+1]-cy)*t;a[k+2]+=(a[k+2]-cz)*t;
    }
   }
  }
  return {reset,apply};
 }
 let lab=null,actions=null,owner=null,pose=null,unavailable=false;
 let hem=null,jacket='off';
 let direct=false,batch=false,deferred=false,driverBytes=0,pending=null,requested=false;
 function prefetchDriver(){
  if(!lab||!deferred||requested||!globalThis.PlayerDriver)return;
  requested=true;
  const current=lab;
  PlayerDriver.load(current).then(table=>{
   if(current!==lab||!table)return;
   driverBytes=table.bytes;pending=table;
  }).catch(error=>console.warn('Using live driver fitting',error));
 }
 async function prepare(params,wardrobe=globalThis.PlayerWardrobe) {
  if(params.get('study')!=='player'||unavailable||lab)return;
  let fit;
  try{
   batch=params.get('fitNormals')==='1';
   direct=params.get('surfaceNormals')!=='0';
   deferred=params.get('fitDriver')==='late';
   fit=await wardrobe.preview({liveFit:true,gameplay:params.get('fitPack')==='1'});
   if(!fit.digest||!fit.travel?.walk?.speed||!fit.travel?.run?.speed)
    throw new Error('Incomplete fitted performance');
   jacket=params.get('jacket')||'off';
   if(batch&&['fit','live'].includes(jacket)){
    const mesh=fit.root.getObjectByName('Field');
    if(mesh)hem=hemMotion(mesh,jacket==='live');
   }
   fit.easeCuffs=params.get('cuffFit')==='1';
   const driving=deferred?null:await globalThis.PlayerDriver?.load(fit);
   driverBytes=driving?.bytes||0;
   actions=globalThis.PlayerActions?.bind(fit,driving);
   lab=fit;
  }catch(error){
   fit?.dispose();
   unavailable=true;
   console.warn('Player study could not load. Keeping the original player.',error);
  }
 }
 function detach(){
  if(!owner)return;
  owner.model.visible=true;
  lab.root.parent?.remove(lab.root);
  lab.root.position.setScalar(0);
  actions?.reset();hem?.reset();
  owner=null;pose=null;
 }
 let lastLook=null,wrist;
 function fitLook(p){
  const key=p.outfit||'Street jacket';
  if(!lab||key===lastLook)return;
  lastLook=key;
  const dyes=key==='Canvas work coat'?[0xf5b576,0x948777]:key==='Tailored wool suit'?[0xd57087,0x676977]:null;
  for(const name of ['Field','Collar','Twill']){
   const mesh=lab.root.getObjectByName(name);if(!mesh?.material?.color)continue;
   const m=mesh.material;m.userData.originalDye??=m.color.clone();
   m.color.copy(m.userData.originalDye);
   if(dyes)m.color.multiply(new THREE.Color(dyes[name==='Twill'?1:0]));
   m.roughness=key==='Canvas work coat'?.94:name==='Twill'?.84:.74;
  }
 }
 function tick(dt,p,options){
  if(!lab)return;
  const c=p.c,seat=p.car?.seatedDriver;
  // Open cabins own a separate, animated driver. Enclosed vehicles don't
  // display a driver. Never insert one into a car with no seat fitting.
  const display=p.car?seat?.role==='player'?seat:null:c;
  if(owner!==display)detach();
  const extended=actions&&display&&display.model?.getObjectByName('Bip01');
  if(!display||(!p.car&&!c.root.visible)||options===false||
     (!extended&&(p.car||p.down||p.gloves||c.body||c.hands||c.talk))||
     (!extended&&(c.guard||c.punch>=0||c.aim>0))){detach();return;}
  if(!owner&&!display.model.visible)return;
  try{
   if(!owner){
    owner=display;
    (p.car?p.car.mesh:c.root).add(lab.root);
    lab.resetDrive();
   }
   fitLook(p);
   wrist??=lab.root.getObjectByName('Bip01_R_Hand');
   if(p.car)prefetchDriver();
   if(pending&&actions?.acceptDriver?.(pending))pending=null;
   if(batch)lab.beginFit();
   try{
    pose=extended?actions.step(dt,p,display.model,options):lab.advance(dt,p.pace||0);
    if(hem){
     const air=jacket==='live'?(options?.air??(typeof weather!=='undefined'?
      globalThis.CoastalGround?.air?.(p.pos)??weather:null)):null;
     hem.apply(p,pose,dt,air);
    }
   }
   finally{if(batch)lab.finishFit(direct);}
   if(pose?.motion==='aim'&&c.gun?.visible){
    const hand=lab.root.getObjectByName('Bip01_R_Hand');
    if(hand)hand.getWorldPosition(c.gun.position).addScaledVector(new THREE.Vector3(0,0,1).applyQuaternion(c.gun.quaternion),.08);
   }
   display.model.visible=false;
  }catch(error){
   detach();lab.dispose();lab=null;actions=null;unavailable=true;
   console.warn('Player study stopped. Keeping the original player.',error);
  }
 }
 // The first equipment update precedes the display tick. Keep the
 // stationary mechanism posed during approach, including that first tick.
 function entering(motion){
  return !!(actions&&owner&&(pose?.motion!==motion||pose?.entering));
 }
 function info(){
  if(!lab)return unavailable?{loaded:false}:undefined;
  return {loaded:true,jacket:hem?jacket:'off',direct,cuffFit:!!lab.easeCuffs,fabricBytes:lab.fabricBytes,shortPack:lab.shortPack,batch,deferred,driverBytes,active:!!owner,motion:pose?.motion||null,
   clipTime:pose?.time||0,transition:!!pose?.transition,entering:!!pose?.entering,recordedDriver:!!pose?.recordedDriver,
   walk:lab.travel.walk.speed,run:lab.travel.run.speed};
 }
 function speed(direction,sprint){
  if(direction<0)return lab?-1.4:-1.85;
  return lab?lab.travel[sprint?'run':'walk'].speed:sprint?6.9:3.9;
 }
 return Object.freeze({prepare,prefetchDriver,tick,detach,info,speed,entering,resetCloth(){hem?.reset();},get hand(){return owner?wrist:null},get display(){return owner?lab.root:null}});
})();
