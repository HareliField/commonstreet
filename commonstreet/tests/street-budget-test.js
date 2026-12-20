// Real mesh data and stubbed textures. Run with --expose-gc for external buffer samples.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const {THREE:T}=require(path.join(root,'tests/player-wardrobe-test.js'));
const source=fs.readFileSync(path.join(root,'js/residents/street-wardrobe.js'),'utf8');
const crypto=require('node:crypto').webcrypto;
const drain=()=>new Promise(resolve=>setImmediate(resolve));
function memory(){
 if(!global.gc)return null;
 global.gc();global.gc();return process.memoryUsage().arrayBuffers;
}
async function run(options){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(58,16/9,.1,200);
 const ctx=vm.createContext({THREE:T,console,crypto,scene,camera});
 vm.runInContext(source,ctx);
 const api=ctx.StreetWardrobe,loader=new T.GLTFLoader();
 let requests=0;
 const ld=url=>{requests++;return loader.loadAsync(url)};
 await drain();const before=memory(),base=await api.load(ld,true,options);
 function actor(){
  const model=T.SkeletonUtils.clone(base),root=new T.Group();root.add(model);scene.add(root);
  return {model,root,punch:-1};
 }
 const a=actor(),b=actor(),focus=new T.Vector3();
 async function show(c,i,k=0){
  c.root.position.z=2;c.root.visible=true;
  api.fit(c,i,k);api.pose(c,0,0);
  while(api.stats?.().inFlight)await drain();
  await drain();api.pose(c,0,0);
  assert.equal(c.streetMesh.userData.streetBody,i+1);
  assert.equal(c.streetMesh.material.name,'Street_'+String(i+1).padStart(2,'0')+'_body');
 }
 if(options.lod){
  const rows=[];
  for(const i of [0,22]){
   await show(a,i);await show(b,i);
   const g=b.streetMesh.geometry;
   for(const d of [2,20,58,20,2]){
    a.root.position.z=d;api.pose(a,0,0);
    const out=a.streetMesh.geometry,n=out.index.count/3;
    rows.push([i+1,d,n]);
    if(d===2)assert.equal(g,out);
    else assert(n<=(d===20?8000:2000));
    assert.equal(out.attributes.position,g.attributes.position);
    assert.equal(out.attributes.uv,g.attributes.uv);
    assert.equal(out.attributes.skinWeight,g.attributes.skinWeight);
    assert.equal(out.morphAttributes.position,g.morphAttributes.position);
    assert(out.index.array.every(v=>v<g.attributes.position.count));
    assert.equal(b.streetMesh.geometry,g);
   }
   a.root.position.z=58;a.hands=1;api.pose(a,0,0);assert.equal(a.streetMesh.geometry,g);a.hands=0;
   await show(a,i,1);a.root.position.z=58;api.pose(a,0,0);assert.equal(a.streetMesh.geometry,g);
  }
  return {rows,stats:api.stats()};
 }
 const samples=[];
 const sample=label=>samples.push({label,requests,bytes:before===null?null:memory()-before,stats:api.stats?.()});
 sample('start');
 for(let i=2;i<28;i++)await show(a,i,0);
 await drain();sample('all');
 await show(b,27,1);
 let disposed=0;
 a.streetMesh.geometry.addEventListener('dispose',()=>disposed++);
 api.sweep?.(10,focus);
 assert.equal(disposed,0);
 sample('shared');
 a.root.visible=false;a.root.position.z=160;
 api.sweep?.(1,focus);api.sweep?.(4,focus);api.sweep?.(10,focus);
 assert.equal(disposed,0);
 assert.equal(a.streetMesh.userData.streetBody,28);
 assert(b.streetMesh.getObjectByName('PaddedVest'));
 b.root.visible=false;b.root.position.z=160;
 api.sweep?.(1,focus);api.sweep?.(4,focus);api.sweep?.(10,focus);
 if(options.cache){
  assert.equal(disposed,1);assert.equal(api.stats().resident,2);
  assert.equal(api.stats().released,26);
 }
 await drain();sample('idle');
 for(let pass=0;pass<5;pass++){
  await show(a,27,1);
  assert(a.streetMesh.getObjectByName('PaddedVest'));
  await show(a,4);
  api.sweep?.(10,focus);
  await drain();sample('return'+pass);
 }
 if(options.cache&&options.idleBytes!==0){
  assert.equal(requests,30,'revisiting hot scans should reuse the second load');
  api.sweep(31,focus);
  assert.equal(api.stats().resident,3);
 }
 return {options,samples};
}
(async()=>{
 const controls=process.argv[3]? [JSON.parse(process.argv[3])]:[{},{cache:true},{lod:true,cache:true}];
 for(const flags of controls)console.log(JSON.stringify(await run(flags)));
})().catch(error=>{console.error(error);process.exitCode=1});
