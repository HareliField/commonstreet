/* Paired play checks with the shipped rig, driver and loader. The workshop
 * must retain every clip even if the city uses the reduced package. */
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {THREE,wardrobe}=require('./player-wardrobe-test.js');
const {fixture,daily}=require('./player-actions-test.js');
const {drive}=require('./player-equipment-test.js');
async function capture(flags){
 const params=new URLSearchParams('study=player&'+flags);
 const x=await fixture({params}),parts=x.lab.actionLayers;
 const info=x.study.info();
 assert.equal(info.shortPack,params.get('fitPack')==='1');
 assert.equal(info.batch,params.get('fitNormals')==='1');
 const hashes=[];let calls=0;
 for(const {mesh} of parts){
  const g=mesh.geometry,fn=g.computeVertexNormals.bind(g);
  g.computeVertexNormals=()=>{calls++;fn();};
 }
 for await(const {name,t} of daily(x,24,{names:['walk','carton','gesture','fall'],stall:true})){
  const h=crypto.createHash('sha256');
  for(const {mesh} of parts)for(const attr of ['position','normal'])h.update(mesh.geometry.attributes[attr].array);
  for(const b of parts[0].mesh.skeleton.bones)h.update(new Float64Array(b.matrixWorld.elements));
  hashes.push([name,t,h.digest('hex')]);
 }
 x.dispose();
 return {hashes,calls,bytes:info.fabricBytes};
}
async function delayed(){
 const x=await fixture({params:new URLSearchParams('study=player&fitPack=1&fitNormals=1&fitDriver=late')});
 const {study,p}=x;
 assert.equal(study.info().driverBytes,0);
 const dt=1/30;
 x.frame(dt);
 const car=drive(x,'roadster');
 study.tick(dt,p,car.step(0,dt));
 assert(!study.info().recordedDriver);
 const deadline=Date.now()+10000;
 while(!study.info().driverBytes&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,10));
 assert.equal(study.info().driverBytes,6271800);
 study.tick(dt,p,car.step(.4,dt));
 assert(!study.info().recordedDriver,'a late table must not change the pose mid-drive');
 car.leave();x.frame(dt);
 const next=drive(x,'coupe');
 study.tick(dt,p,next.step(.2,dt));
 assert(study.info().recordedDriver);
 next.leave();x.frame(dt);
 x.dispose();
}
async function fallback(){
 const orig=THREE.FileLoader.prototype.load;
 let full=0;
 THREE.FileLoader.prototype.load=function(name,done,...rest){
  if(String(name).endsWith('gameplay.bin'))return queueMicrotask(()=>done(new ArrayBuffer(16)));
  if(String(name).endsWith('fabric.bin'))full++;
  return orig.call(this,name,done,...rest);
 };
 try{
  const lab=await wardrobe.preview({liveFit:true,gameplay:true});
  assert(!lab.shortPack);assert.equal(full,1);
  lab.pose('headshake',.25);lab.dispose();
 }finally{THREE.FileLoader.prototype.load=orig;}
}
(async()=>{
 const control=await capture('');
 for(const flags of ['fitPack=1','fitNormals=1','fitPack=1&fitNormals=1']){
  const candidate=await capture(flags);
  assert.deepEqual(candidate.hashes,control.hashes);
  assert.equal(control.bytes-candidate.bytes,flags.includes('fitPack')?13906960:0);
  if(flags.includes('fitNormals'))assert(candidate.calls<control.calls);
  console.log(flags,candidate.hashes.length,'exact samples, normal updates',control.calls,candidate.calls);
 }
 await delayed();await fallback();
 console.log('Deferred steering handoff and corrupt fabric fallback passed.');
})().catch(error=>{console.error(error);process.exitCode=1});
