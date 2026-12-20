// Directly compare the same game's displayed jacket across frame rates.
// The torso landmarks, hands, grip and source geometry must not follow wind.
const assert=require('node:assert/strict');
const {fixture}=require('./player-actions-test.js');
const {drive}=require('./player-equipment-test.js');
const make=flags=>fixture({params:new URLSearchParams('study=player&fitPack=1&fitNormals=1&'+flags)});
const points=(x,name)=>x.lab.root.getObjectByName(name).geometry.attributes.position.array;
function difference(a,b,start=0,end=a.length){
 let peak=0;
 for(let j=start;j<end;j+=3){
  const x=a[j]-b[j],y=a[j+1]-b[j+1],z=a[j+2]-b[j+2];
  peak=Math.max(peak,Math.sqrt(x*x+y*y+z*z));
 }
 return peak;
}
async function run(){
 const control=await make('surfaceNormals=0'),fit=await make('jacket=fit'),live=await make('jacket=live&cuffFit=1');
 const all=[control,fit,live],field=x=>points(x,'Field');
 for(const hz of [24,30,60,120]){
  for(const x of all){x.study.detach();x.p.pos.setScalar(0);x.p.yaw=0;x.p.pace=0;}
  let peak=0,settled=0;
  for(let i=0;i<=hz*2;i++){
   const wind=i<hz?8:0;
   for(const x of all)x.study.tick(1/hz,x.p,{play:true,air:{windX:wind,windZ:-wind}});
   const delta=difference(field(live),field(fit));
   assert(delta<.016);
   assert.equal(difference(field(live),field(control),490*3),0,'upper body moved');
   assert.equal(difference(points(live,'Crew'),points(control,'Crew')),0,'shirt moved');
   peak=Math.max(peak,delta);settled=delta;
  }
  assert(peak>.005&&settled<.0001);
  for(const x of all)x.study.tick(.16,x.p,{play:true,air:{windZ:100}});
  assert.equal(difference(field(live),field(control)),0,'long-frame reset');
  for(const x of all){
   x.study.tick(1/hz,x.p,{play:true,air:{windX:9}});
   x.p.pos.x+=100;x.p.c.root.position.copy(x.p.pos);
   x.study.tick(1/hz,x.p,{play:true,air:{windX:Infinity}});
  }
  assert.equal(difference(field(live),field(fit)),0,'map jump carried stale displacement');
  console.log(hz,'Hz peak response mm',peak*1000,'settled mm',settled*1000);
 }
 for(const name of ['coupe','roadster']){
  const drivers=[control,live],seats=drivers.map(x=>drive(x,name));
  for(const angle of [-.8,0,.8]){
   for(const [i,x] of drivers.entries()){seats[i].pose(angle);x.study.tick(1/60,x.p,{play:true});}
   assert(live.study.info().recordedDriver);
   const delta=difference(field(live),field(control));
   assert(delta>0&&delta<.02);
   assert.equal(difference(points(live,'Body'),points(control,'Body')),0);
   const snapshot=field(live).slice();
   for(let k=0;k<15;k++)live.study.tick(1/60,live.p,{play:true});
   assert.equal(difference(field(live),snapshot),0,'accumulated driver correction');
  }
  for(const [i,x] of drivers.entries()){seats[i].leave();x.frame(1/60);}
 }
 for(const x of all)x.dispose();
 console.log('Both drivers retained grip data and stable cuffs.');
}
run().catch(error=>{console.error(error);process.exitCode=1;});
