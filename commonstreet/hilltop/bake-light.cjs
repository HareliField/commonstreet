// Offline diffuse visibility bake. Run node bake-light.cjs after changing a mesh.
// Orthographic depth from a Fibonacci sphere approximates cosine-weighted skylight.
const fs=require('node:fs'),vm=require('node:vm'),T=require('../lib/three.min.js');
T.WebGLRenderer=class{constructor(){this.domElement={}}};
T.TextureLoader=class{load(){return new T.Texture()}};
const context=vm.createContext({console,THREE:T,matchMedia:()=>({matches:false}),document:{body:{prepend(){}}}});
for(const f of ['studio','meadow','pilot','waves','towers'])vm.runInContext(fs.readFileSync(__dirname+'/'+f+'.js','utf8'),context);
const roots=vm.runInContext('let hero=aviator(); hero.animate(0,0,-.15,0,false);[hero.root,...blueprints.map((_,i)=>makeTower(i))]',context);
const table={};
for(const root of roots){
 const parts=[],vec=new T.Vector3();
 root.updateMatrixWorld(true);
 root.traverse(o=>{
   if(!o.isMesh||!o.name||o.name==='Flash'||o.name==='Base body')return;
   const geo=o.geometry.clone().applyMatrix4(o.matrixWorld);
   parts.push({key:o.name+geo.attributes.position.count,geo});
 });
 const n=parts.reduce((s,o)=>s+o.geo.attributes.position.count,0),D=640;
 const pos=new Float32Array(n*3),nor=new Float32Array(n*3),tri=[];
 const x=new Float32Array(n),y=x.slice(),z=x.slice(),open=x.slice(),total=x.slice();
 let base=0;
 for(const {geo} of parts){
   pos.set(geo.attributes.position.array,base*3);nor.set(geo.attributes.normal.array,base*3);
   for(const i of geo.index.array)tri.push(base+i);
   base+=geo.attributes.position.count;
 }
 const depth=new Float32Array(D*D),center=new T.Box3().setFromArray(pos).getCenter(new T.Vector3());
 const sc=roots[0]===root?196:158;
 for(let view=0;view<86;view++){
   const theta=view*2.3999632,h=(view+.5)/43-1,q=Math.sqrt(1-h*h);
   const dir=new T.Vector3(q*Math.sin(theta),h,q*Math.cos(theta));
   const side=dir.clone().cross(new T.Vector3(0,1,0)).normalize(),up=side.clone().cross(dir);
   for(let i=0;i<n;i++){
     vec.fromArray(pos,3*i).sub(center);
     x[i]=vec.dot(side)*sc+D/2;y[i]=vec.dot(up)*sc+D/2;z[i]=vec.dot(dir);
   }
   depth.fill(-99);
   for(let j=0;j<tri.length;j+=3){
     const a=tri[j],b=tri[j+1],c=tri[j+2],ax=x[a],ay=y[a],bx=x[b],by=y[b],cx=x[c],cy=y[c];
     const det=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);
     if(Math.abs(det)<.0001)continue;
     const minX=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),maxX=Math.min(D-1,Math.max(ax,bx,cx));
     const minY=Math.max(0,Math.ceil(Math.min(ay,by,cy))),maxY=Math.min(D-1,Math.max(ay,by,cy));
     for(let v=minY;v<=maxY;v++)for(let u=minX;u<=maxX;u++){
       const p=((u-ax)*(cy-ay)-(v-ay)*(cx-ax))/det,r=((bx-ax)*(v-ay)-(by-ay)*(u-ax))/det;
       if(p<0||r<0||p+r>1)continue;
       const d=z[a]+(z[b]-z[a])*p+(z[c]-z[a])*r,at=v*D+u;
       depth[at]=Math.max(d,depth[at]);
     }
   }
   for(let i=0;i<n;i++){
     const f=vec.fromArray(nor,3*i).dot(dir);
     if(f<.07)continue;
     const weight=f*(.83+.17*h);total[i]+=weight;
     if(depth[Math.round(y[i])*D+Math.round(x[i])]<z[i]+.0045/f)open[i]+=weight;
   }
 }
 base=0;
 for(const {geo,key} of parts){
   const buf=Buffer.alloc(geo.attributes.position.count);
   for(let i=0;i<buf.length;i++,base++)buf[i]=Math.round(255*open[base]/(total[base]||1));
   table[key]=buf.toString('base64');
 }
}
fs.writeFileSync(__dirname+'/light.js','const bakedLight='+JSON.stringify(table)+';\n');
