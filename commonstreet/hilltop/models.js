const hero=aviator(),flock=critters(true),machines=blueprints.map((_,i)=>machine(i));
const weapons=[weapon(false),weapon(true)];
const names=['Aviator','Sharpshooter','Carbine','Longshot',...blueprints.map(b=>b.name),
 'Sprout','Bluebell','Sunbeam','Rose','Cinder','Iris','Lagoon','Ember','Rotor','Crown'];
const $=id=>document.getElementById(id);
const floor=new T.Mesh(new T.PlaneGeometry(200,200).rotateX(-PI/2),shader(`
 varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}
`,shade+`
 varying vec3 p;uniform float time;
 void main(){
   float d=length(p.xz);
   float shadow=visibility(p,vec3(0.,1.,0.));
   vec3 color=mix(vec3(.97,.884,.772),vec3(.813,.707,.662),smoothstep(1.8,7.,d));
   color*=1.-.218*(1.-shadow)-.39*exp(-d*d*3.);
   gl_FragColor=vec4(color,1.);
 }
`));
scene.add(floor);renderer.setClearColor(0xcfb4a9);
for(const m of machines)scene.add(m.mesh);
for(const w of weapons)scene.add(w.g);
let index=0,angle=-2.49,tilt=.19,drag,auto=false,mag=1,t=0,last=0;
const sprites=breeds.map(([color],i)=>({x:0,z:0,r:.699,color,seed:1,type:i}));
sprites.push({...sprites[1],fly:true,r:.52},{...sprites[4],boss:true});
function previewUpgrade(){
 const kind=index-4,node=$('branch'),[path,rank]=node.value.split('/').map(Number);
 const m=machine(kind);
 scene.remove(machines[kind].mesh);
 machines[kind]=m;
 fitUpgrades(m,{kind,rank,path});
 scene.add(m.mesh);
 const a=statsFor({kind,path,rank});
 $('title').textContent=rank===1?names[index]:blueprints[kind].paths[path][rank-2];
 $('caption').textContent=rank===1?blueprints[kind].desc:'Rank '+rank+' · '+a.range.toFixed(1)+' m · '+a.delay.toFixed(2)+' s';
}
$('branch').onchange=previewUpgrade;
function select(i){
 index=(i+names.length)%names.length;
 angle=index<2?-2.49:index<4?-1.855:index<9?-2.558:.27;
 mag=1;tilt=.18;
 hero.root.visible=index<2;
 weapons.forEach((w,i)=>{w.g.visible=index===i+2});
 machines.forEach((m,i)=>{m.mesh.visible=index===i+4});
 $('title').textContent=names[index];
 $('caption').textContent=index>=9&&index<17?breeds[index-9][1]+' base HP · '+breeds[index-9][2]+' coins':
   'Drag to rotate';
 const node=$('branch');
 node.hidden=index<4||index>8;
 if(!node.hidden){
   node.replaceChildren(new Option('Base '+names[index],'0/1'));
   blueprints[index-4].paths.forEach((line,i)=>{
     const group=document.createElement('optgroup');group.label=i?'Path B':'Path A';
     line.forEach((name,j)=>group.append(new Option((j+2)+' · '+name,i+'/'+(j+2))));
     node.append(group);
   });
   previewUpgrade();
 }
}
function resize(){
 camera.aspect=innerWidth/innerHeight;
 renderer.setPixelRatio(Math.min(2,devicePixelRatio,Math.sqrt(2080000/(innerWidth*innerHeight))));
 renderer.setSize(innerWidth,innerHeight,false);
}
$('prev').onclick=()=>select(index-1);$('next').onclick=()=>select(index+1);
$('turn').onclick=()=>{auto=!auto;$('turn').textContent=auto?'Stop':'Rotate'};
window.onkeydown=e=>{
 if(e.code==='ArrowLeft')select(index-1);
 if(e.code==='ArrowRight')select(index+1);
 if(e.code==='Escape')location.href='./';
};
canvas.onpointerdown=e=>{drag=e;canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{
 if(!drag)return;
 angle+=(e.clientX-drag.clientX)*.012;
 tilt=clamp(tilt+(e.clientY-drag.clientY)*.009,.06,1.22);drag=e;
};
canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
canvas.onwheel=e=>{mag=clamp(mag*Math.exp(-e.deltaY*.002),.77,2.7)};
window.onresize=resize;resize();select(0);
function loop(ms){
 requestAnimationFrame(loop);
 const dt=Math.min(.05,(ms-last)/1000);t+=dt;last=ms;
 if(auto&&!drag)angle+=dt*.474;
 const gun=index===2||index===3,air=index===17;
 const r=gun?3.15:index===7?4.25:index===8?6.8:air?5.5:5.3;
 const y=gun?.87:air?2.99:index===7?.56:index===4?.776:index>=9?.82:.994;
 const orbit=index>=9?-angle:0;
 camera.position.set(r*sin(orbit)*cos(tilt),y+r*sin(tilt),r*cos(orbit)*cos(tilt));
 camera.lookAt(0,y,0);
 const fit=gun?1.0:index===8?.97:1.29;
 camera.fov=2*Math.atan(.323/mag*Math.max(1,1/(camera.aspect*fit)))*180/PI;
 camera.updateProjectionMatrix();
 hero.animate(t,angle,.028,0,index===1,0,dt);
 for(const [i,w] of weapons.entries()){
   w.g.rotation.y=angle;w.g.position.set((i?.45:.15)*sin(angle),.88,(i?.45:.15)*cos(angle));
 }
 machines.forEach((m,i)=>{
   m.mesh.rotation.y=angle;
   if(i===1)m.rotor.rotation.z=t*13;
   if(i===2)m.rotor.position.y=sin(t*4)*.06;
   if(i===4)m.rotor.rotation.y=t;
 });
 flock(index>=9?[sprites[index-9]]:[],t,{put(){}});
 draw(t,true);
}
requestAnimationFrame(loop);
