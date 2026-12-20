function critters(studio=false){
 let owner;
 const dummy=new T.Object3D(),color=new T.Color(),all=[];
 function batch(construct,n=256){
   const g=group();construct(g);const o=bake(g,'Baked',false);
   const m=new T.InstancedMesh(o.geometry,finish,n);m.frustumCulled=false;if(studio)m.layers.enable(1);scene.add(m);all.push(m);
   m.userData.units=[];m.setColorAt(0,color.set(0xffffff));
   return function(x,y,z,r,rot,c,lean=0,squash=1){
     dummy.position.set(x,y,z);dummy.rotation.set(0,rot,lean,'YXZ');dummy.scale.set(r/Math.sqrt(squash),r*squash,r/Math.sqrt(squash));dummy.updateMatrix();
     m.userData.units[m.count]=owner;
     m.setMatrixAt(m.count,dummy.matrix);m.setColorAt(m.count++,color.set(c));
   }
 }
 const orb=batch(g=>egg(g,0xffffff,0,0,0,1,.975,1,2,studio?52:mobile?14:18));
 const feet=batch(g=>egg(g,0xe4dbdf,0,0,0,.313,.245,.399,2,studio?28:mobile?7:9),512);
 const eyes=batch(g=>{
   for(const s of [-1,1]){
     egg(g,0x201925,s*.239,.14,.956,.081,.195,.049,0,studio?16:8).rotation.y=s*.24;
     egg(g,0xfbf8fd,s*.239-.021,.232,.997,.019,.029,.012,4,6);
   }
 });
 const rotor=batch(g=>{
   tube(g,steel,0,1,0,.146,.43);tube(g,gold,0,1.18,0,.221,.11);
   for(const s of [-1,1]){
     egg(g,0x57372a,s*.681,1.27,0,.717,.045,.151,1,10);
     egg(g,honey,s*1.23,1.27,0,.164,.042,.095,1,8);
   }
   egg(g,gold,0,1.297,0,.162,.101,.162,1,10);
 },90);
 const crown=batch(g=>{
   tube(g,gold,0,.94,0,.563,.205,1,.618);
   for(let i=0;i<7;i++){
     const x=.512*sin(i*TAU/7),z=.512*cos(i*TAU/7);
     tube(g,gold,x,1.122,z,.189,.27,1,.028,6);
     egg(g,0xffde64,x,1.27,z,.059,.064,.059,2,8);
   }
 },10);
 function sync(units,t,shadows){
   for(const m of all){m.count=0;m.instanceColor.needsUpdate=m.instanceMatrix.needsUpdate=true}
   for(const u of units){
     owner=u;
     const {r,x,z}=u;
     const phase=(u.stride??t*5)+u.seed,step=sin(phase),rot=x===0&&z===0?0:Math.atan2(-x,-z);
     const rise=Math.abs(step),bank=clamp(-(u.vx||0)*.038,-.31,.31),lean=bank+.051*step;
     const spring=1+(rise-.55)*.059-(u.hit||0)*.69;
     const lift=u.fly?2.36+.34*sin(t*2.57+u.seed):0;
     u.y=ground(x,z)+r*(1.064+.133*rise)+lift;
     const y=u.y,c=u.hit>.083?0xffcf99:u.color;
     orb(x,y,z,r,rot,c,lean,spring);
     eyes(x,y,z,r,rot,0xffffff,lean,spring);
     for(const s of [-1,1]){
       const dx=.56*s,dz=.18+.374*step*s;
       const fx=x+r*(cos(rot)*dx+sin(rot)*dz),fz=z+r*(cos(rot)*dz-sin(rot)*dx);
       const fy=u.fly?y-r*(.81+.079*s*cos(phase)):ground(fx,fz)+r*(.212+.309*Math.max(0,s*cos(phase)));
       feet(fx,fy,fz,r,rot,c);
     }
     if(u.fly)rotor(x-bank*r,y,z,r,t*31,0xffffff);
     if(u.boss)crown(x,y,z,r,rot,0xffffff);
     shadows.put(x+1.06*r,z+.59*r,1.09*r,2.016*r,u.fly?.21:.57);
     if(!u.fly)shadows.put(x,z,r,r*.95,.46);
   }
 }
 sync.parts=all;
 return sync;
}
function parade(){
 const list=[],rand=seeded(90);
 function create(x,z,type,fly=false,r=.66){
   list.push({x,z,type,r,fly,color:breeds[type][0],seed:rand()*TAU});
 }
 create(1.75,-6.5,4,false,.85);create(5.7,-5.7,1,false,.8);
 create(-3.84,-7.5,2,false,.78);create(.15,-7.8,3);
 create(-3.88,-10.5,1,true,.57);create(7.4,-10.8,2,true,.65);
 for(let i=0;i<122;i++){
   const z=-9.35-Math.floor(i/10)*3.58-rand()*2.3;
   create(((i%10)-4.62+rand()*.64)*(.89-z*.144),z,Math.floor(rand()*7),false,.53+rand()*.288);
 }
 return list;
}
