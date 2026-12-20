// Run the browser's mesh builders and hit detection without a WebGL context.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const T=require('../lib/three.min.js');
const {makeShotTrace}=require('./shots.js');
const {heldZoom}=require('./controls.js');
const {battle}=require('./waves.js');
assert.equal(heldZoom(1,1,1.45),8);
assert.equal(heldZoom(8,-1,1.45),1);
const sample=battle(()=>0);sample.tick(0);
assert.equal(sample.s.units[0].r,.39*.62);
for(const phone of [false,true]){
 const context=vm.createContext({
   THREE:{...T,WebGLRenderer:class{constructor(){this.domElement={}}},TextureLoader:class{load(){return new T.Texture()}}},
   document:{body:{prepend(){}}},matchMedia:()=>({matches:phone}),console
 });
 for(const name of ['studio','pilot','flock']){
   vm.runInContext(fs.readFileSync(__dirname+'/'+name+'.js','utf8'),context);
 }
 const sync=vm.runInContext('const ground=()=>0;critters()',context);
 const trace=makeShotTrace(sync.parts,T);
 const unit=(z,x=0)=>({r:.25,seed:0,hp:5,x,z,color:0x75cf48});
 const a=unit(-15),b=unit(-30),c=unit(-45),other=unit(-20,.4);
 const view=new T.PerspectiveCamera(42,1,.06,480);
 const walls=[];
 function aim(x,y){
   view.position.set(x,y,0);view.updateMatrixWorld();
   return trace(view,0,0,walls,3);
 }
 const display=(units,time=0)=>sync(units,time,{put(){}});
 display([a]);
 for(const zoom of [1,3.41,8]){
   view.zoom=zoom;view.updateProjectionMatrix();
   assert.equal(aim(0,a.y)[0].unit,a);
   assert.equal(aim(.22,a.y).length,1);
   assert.equal(aim(.256,a.y).length,0);
   assert.equal(aim(0,.015).length,0,'gap between feet');
   assert.equal(aim(-.14,.025).length,1,'planted foot');
   assert.equal(aim(.14,.025).length,0,'raised foot');
   // Bisect the actual silhouette then check two rays 0.02 mm apart.
   let lo=.2,hi=.28;
   for(let j=0;j<22;j++){
     const x=(lo+hi)/2;
     if(aim(x,a.y).length)lo=x;else hi=x;
   }
   assert.equal(aim(lo-.00001,a.y).length,1);
   assert.equal(aim(lo+.00001,a.y).length,0);
 }
 display([a],Math.PI/5);
 assert.equal(aim(-.14,.025).length,0);
 assert.equal(aim(.14,.025).length,1);
 display([c,other,b,a]);
 assert.deepEqual(aim(0,a.y).map(h=>h.unit),[a,b,c]);
 assert.equal(trace(view,0,0,walls).length,1);
 assert.equal(aim(.29,a.y)[0].unit,other);
 assert.equal(aim(.29,a.y).length,1);
 const wall=new T.Mesh(new T.BoxGeometry(1,1,.1));
 wall.position.set(0,a.y,-25);walls.push(wall);
 assert.deepEqual(aim(0,a.y).map(h=>h.unit),[a]);
 wall.position.z=-10;assert.equal(aim(0,a.y).length,0);
 wall.visible=false;assert.equal(aim(0,a.y).length,3);
 a.hp=0;assert.equal(aim(0,a.y)[0].unit,b);
 const flyer={...unit(-12),fly:true};
 display([flyer]);assert.equal(aim(.21,flyer.y+flyer.r*1.27)[0].unit,flyer);
 display([flyer],Math.PI/62);assert.equal(aim(.21,flyer.y+flyer.r*1.27).length,0);
 console.log((phone?'Mobile':'Desktop')+' mesh checks passed');
}
