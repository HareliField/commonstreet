// Small mesh workshop. Bake parts sharing a pivot into one indexed draw.
const T = THREE, V = T.Vector3, PI = Math.PI, TAU = 2 * PI;
const sin = Math.sin, cos = Math.cos, clamp = (x,a,b)=>Math.max(a,Math.min(b,x));
const mobile = matchMedia('(pointer:coarse)').matches || (typeof location!=='undefined' && location.search.includes('mobile'));
const scene = new T.Scene(), camera = new T.PerspectiveCamera(40,1,.06,480);
const renderer = new T.WebGLRenderer({antialias:false, alpha:false, powerPreference:'high-performance'});
document.body.prepend(renderer.domElement);
const canvas = renderer.domElement;
const light = new V(-.83,.85,-.55).normalize();
const sunCam = new T.OrthographicCamera(-6,6,6,-6,.1,36);
const res = mobile ? 512 : 1024;
const map = new T.WebGLRenderTarget(res,res,{minFilter:T.NearestFilter, magFilter:T.NearestFilter});
map.depthTexture = new T.DepthTexture(res,res);
const depthMat = new T.MeshDepthMaterial({side:T.DoubleSide});
const uniforms = {
  sun:{value:light},shadow:{value:map.depthTexture},lightVP:{value:new T.Matrix4()},
  time:{value:0}, grass:{value:new T.TextureLoader().load('../tex/grass_d.webp')},
  sky:{value:new T.TextureLoader().load('hills.jpg')},
  detail:{value:new T.TextureLoader().load('../tex/hq-carpet_d.webp')},
  meadow:{value:new T.TextureLoader().load('meadow.jpg')}
};
uniforms.grass.value.wrapS=uniforms.grass.value.wrapT=T.RepeatWrapping;
for(const tex of [uniforms.detail.value,uniforms.meadow.value]){
 tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;
 tex.anisotropy=2;
}
const shade = `
uniform sampler2D shadow,sky;
vec3 horizon(vec3 dir){
 // Three overlapping copies keep the panorama moving at a consistent angular speed.
 float az=atan(dir.x,-dir.z);
 float phase=fract(.5+az*.47746483);
 vec2 uv=vec2(.08+phase*.84,.466+asin(clamp(dir.y,-1.,1.))*1.66);
 vec3 c=texture2D(sky,uv).rgb;
 if(phase<.095||phase>.905){
   float seam=phase>.5?phase-1.:phase;
   c=mix(texture2D(sky,vec2(.92+.84*seam,uv.y),-8.).rgb,
         texture2D(sky,vec2(.08+.84*seam,uv.y),-8.).rgb,smoothstep(-.095,.095,seam));
 }
 return mix(c,vec3(.27,.59,.93),smoothstep(.915,1.26,uv.y));
}
uniform mat4 lightVP;
uniform vec3 sun;
float visibility(vec3 pos,vec3 n){
  vec3 s=(lightVP*vec4(pos+n*.012,1.)).xyz*.5+.5;
  if(max(abs(s.x-.5),abs(s.y-.5))>.499 || s.z>1. || s.z<0.) return 1.;
  vec2 p=s.xy*${res}.0-.5, f=fract(p);
  vec2 uv=(floor(p)+.5)/${res}.0, d=vec2(1./${res}.0,0.);
  float z=s.z-.00062;
  return mix(mix(step(z,texture2D(shadow,uv).x), step(z,texture2D(shadow,uv+d).x),f.x),
    mix(step(z,texture2D(shadow,uv+d.yx).x),step(z,texture2D(shadow,uv+d.xx).x),f.x),f.y);
}
vec3 mist(vec3 c,vec3 p){
 float d=length(p-cameraPosition);
 return mix(c,vec3(.76,.845,.93),1.-exp(-.0039*d-.000006*d*d));
}
`;
function draw(t,shadowUpdate){
  uniforms.time.value=t;
  if(shadowUpdate){
    sunCam.position.copy(light).multiplyScalar(17);
    sunCam.position.z-=2;sunCam.lookAt(0,0,-2);sunCam.layers.set(1);
    sunCam.updateMatrixWorld();
    uniforms.lightVP.value.multiplyMatrices(sunCam.projectionMatrix,sunCam.matrixWorldInverse);
    renderer.setRenderTarget(map);
    scene.overrideMaterial=depthMat;
    renderer.render(scene,sunCam);
    scene.overrideMaterial=null;
    renderer.setRenderTarget(null);
  }
  renderer.render(scene,camera);
}
function shader(vertexShader,fragmentShader,opts={}){
  return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,...opts});
}
// Finish codes: hide, brushed metal, polished lacquer, glass, lamp, wool, porcelain.
const finish=shader(`
attribute vec4 paint;
varying vec4 ink;
varying vec3 p,n,local;
void main(){
  ink=paint;
  local=position;
  mat4 m=modelMatrix;
  #ifdef USE_INSTANCING
    m=m*instanceMatrix;
    ink.rgb*=instanceColor;
  #endif
  p=(m*vec4(position,1.)).xyz;
  n=mat3(m)*normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`, shade+`
varying vec4 ink;
varying vec3 p,n,local;
uniform sampler2D detail;uniform float time;
void main(){
 vec3 N=normalize(n),v=normalize(cameraPosition-p),r=reflect(-v,N);
 float a=ink.a;
 float ao=clamp(.849+.236*N.y,.53,1.);
 float dif=dot(N,sun);
 #ifdef USE_INSTANCING
 float sh=1.;
 #else
 float sh=visibility(p,N);
 #endif
 vec3 base=ink.rgb;
 float grain=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))))-.5;
 if(a<.5&&base.r>.7&&base.g>.55)grain*=.31;
 if(a<1.5||(a>4.5&&a<5.5)){
   vec2 uv=local.xy+vec2(.634,.347)*local.z;
   float pores=texture2D(detail,uv*2.).r-texture2D(detail,uv*.73).r;
   float weave=sin(441.*uv.x+230.*uv.y)*cos(752.*uv.y-146.*uv.x);
   float bump=pores*(base.g>.55?.14:1.04)+.119*grain;
   if(a>.5&&a<1.5){
     float wear=smoothstep(.105,.204,abs(pores))*.39;
     base=mix(base,vec3(.83,.716,.527),wear);
   }
   base*=clamp(1.+bump+(a>4.5?.14*weave:0.),.69,1.3);
   N=normalize(N+vec3(.36,-.62,.14)*bump);
   r=reflect(-v,N);
 }
 float h=pow(max(0.,dot(normalize(v+sun),N)),a<.5?26.:94.);
 float rim=pow(1.-max(0.,dot(v,N)),3.);
 float bounced=max(0.,dot(N,normalize(vec3(.82,.66,.18))));
 vec3 amb=vec3(.87,.834,.87)*ao+vec3(.235,.205,.13)*bounced;
 vec3 col=base*(amb+vec3(.725,.622,.39)*sh*max(0.,dif+.12));
 float fres=rim*max(0.,dif+.65);
 vec3 shine=vec3(1.,.808,.545)*sh*(h+fres*.63);
 float kicker=pow(max(0.,dot(r,normalize(vec3(.74,.65,.31)))),42.);
 col+=vec3(1.,.829,.58)*kicker*.105;
 if(a>5.5){
   float front=max(0.,dot(N,v));
   vec3 refl=horizon(vec3(r.x,.24*r.y,-abs(r.z)));
   float band=sin(9.*N.y+time*2.+3.*sin(N.z*4.+time)+3.*cos(N.x*6.-time));
   float filaments=pow(abs(band),29.)*.42+pow(max(0.,band),4.)*.22;
   float glow=pow(front,9.)*(.71+.14*sin(time*4.));
   col=base*(.45+.43*front)+vec3(.075,.65,1.)*(filaments+glow)
     +vec3(.7,.94,1.)*(rim*.85+.65*pow(front,43.))+refl*.137+shine+kicker;
 }else if(a<.5||a>4.5){
   col+=shine*.48+grain*.023;
   col+=vec3(1.,.637,.332)*pow(max(0.,dot(r,sun)),5.)*.21*sh;
 }else if(a<3.5){
   #ifdef USE_INSTANCING
   vec3 env=mix(vec3(.53,.465,.147),vec3(.72,.868,1.),smoothstep(-.07,.12,r.y));
   #else
   vec3 env=horizon(vec3(r.x,r.y*.36,-abs(r.z)));
   #endif
   float gloss=smoothstep(-.08,.02,r.y);
   if(a<1.5){
     float edge=pow(abs(sin(11.*r.y+1.)),12.)*.12;
     col=col*(.59+env*.587+edge)+shine*1.07+env*(.049+.28*rim)+kicker*.55;
   }else if(a<2.5){
     col+=shine*.87+env*(.032+.23*rim)+.071*gloss+kicker*.38;
     col*=.86+.14*smoothstep(-.93,-.15,N.y);
   }else col=col*.35+env*.692+shine+rim*.24;
 }else col=base*1.15+vec3(.4)*h;
 col=col/(1.+max(vec3(0.),col-.89)*.7);
 gl_FragColor=vec4(mist(col,p),1.);
}`,{side:T.DoubleSide});
function group(parent,x=0,y=0,z=0){
 const g=new T.Group(); if(parent)parent.add(g);g.position.set(x,y,z);return g;
}
const cache=new Map();
function shape(key,make){if(!cache.has(key))cache.set(key,make());return cache.get(key)}
function add(g,geo,c,k,x,y,z,w=1,h=1,d=1){
 const o=new T.Mesh(geo,finish);o.userData={c,k};o.scale.set(w,h,d);o.position.set(x,y,z);g.add(o);return o;
}
function egg(g,c,x,y,z,w,h=w,d=w,k=0,s=16){
 return add(g,shape('e'+s,()=>new T.SphereGeometry(1,s,Math.ceil(s*.7))),c,k,x,y,z,w,h,d);
}
function tube(g,c,x,y,z,r,h,k=1,rt=r,s=20){
 return add(g,shape('t'+s+':'+rt/r,()=>new T.CylinderGeometry(rt/r,1,1,s)),c,k,x,y,z,r,h,r);
}
function rod(g,c,A,B,r,k=1,rt=r,s=12){
 const a=new V(...A),b=new V(...B),v=b.clone().sub(a);
 const o=tube(g,c,...a.lerp(b,.5).toArray(),r,v.length(),k,rt,s);
 o.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return o;
}
function hoop(g,c,x,y,z,r,t,k=1,s=32){
 return add(g,shape('o'+[s,t/r],()=>new T.TorusGeometry(1,t/r,8,s)),c,k,x,y,z,r,r,r);
}
function block(g,c,x,y,z,w,h,d,b=.02,k=0){
 const geo=shape('b'+[w,h,d,b],()=>{
   const f=new T.BoxGeometry(w,h,d,5,5,5),p=f.attributes.position,n=f.attributes.normal;
   const high=new V(w,h,d).multiplyScalar(.5).addScalar(-Math.min(b,w*.48,h*.48,d*.48));
   const low=high.clone().negate();
   for(let i=0;i<p.count;i++){
     const v=new V().fromBufferAttribute(p,i);
     const half=new V(w,h,d).multiplyScalar(.5);
     // Reserve two small edge segments for the bevel even on long, thin parts.
     for(const axis of ['x','y','z']){
       const t=Math.abs(v[axis])/half[axis],e=half[axis]-high[axis];
       v[axis]=Math.sign(v[axis])*(t>.9?half[axis]:high[axis]+(t>.4?e*.48:0));
     }
     const q=v.clone().clamp(low,high);
     const normal=v.sub(q).normalize();
     n.setXYZ(i,...normal.toArray());q.addScaledVector(normal,Math.min(b,w*.48,h*.48,d*.48));p.setXYZ(i,...q.toArray());
   }
   return f;
 });
 return add(g,geo,c,k,x,y,z);
}
function arc(g,c,points,r,k=1,s=16){
 return add(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),s,r,6),c,k,0,0,0);
}
function bake(g,name,casts=true){
 g.updateMatrixWorld(true);
 const inv=g.matrixWorld.clone().invert(),pos=[],norm=[],paint=[],idx=[],v=new V();
 g.traverse(o=>{
   if(!o.isMesh)return;
   const m=inv.clone().multiply(o.matrixWorld),nm=new T.Matrix3().getNormalMatrix(m);
   const {position,normal}=o.geometry.attributes,base=pos.length/3,ci=new T.Color(o.userData.c);
   for(let i=0;i<position.count;i++){
     v.fromBufferAttribute(position,i).applyMatrix4(m);
     pos.push(v.x,v.y,v.z);v.fromBufferAttribute(normal,i).applyNormalMatrix(nm);
     norm.push(v.x,v.y,v.z);paint.push(ci.r,ci.g,ci.b,o.userData.k);
   }
   const ix=o.geometry.index;
   for(let i=0;i<(ix?ix.count:position.count);i++)idx.push(base+(ix?ix.array[i]:i));
 });
 const geo=new T.BufferGeometry();
 for(const [id,data,size] of [['position',pos,3],['normal',norm,3],['paint',paint,4]])geo.setAttribute(id,new T.Float32BufferAttribute(data,size));
 geo.setIndex(idx);g.clear();
 const lightKey=name+pos.length/3;
 if(typeof bakedLight!=='undefined' && bakedLight[lightKey]){
   const ambient=atob(bakedLight[lightKey]),attr=geo.attributes.paint;
   for(let i=0;i<ambient.length;i++){
     const k=attr.getW(i),a=ambient.charCodeAt(i)/255;
     const strength=k===4||k===6?0:name==="Face"?.22:k===3?.29:k===1?.44:.485,occlusion=1-strength*(1-a);
     attr.setXYZ(i,attr.getX(i)*occlusion,attr.getY(i)*occlusion,attr.getZ(i)*occlusion);
   }
 }
 const obj=new T.Mesh(geo,finish);obj.name=g.name=name;g.add(obj);
 if(casts)obj.layers.enable(1);
 return obj;
}

// Preserve seams between materials, but combine tiny triangles inside a screen pixel.
// The detailed version stays available for the model viewer and scope.
const simplified=new WeakMap();
function simplify(geo,spacing){
 if(simplified.has(geo))return simplified.get(geo);
 const a=geo.attributes,points=[],normals=[],colors=[],weights=[],index=[],cells=new Map();
 const map=new Uint32Array(a.position.count);
 const pos=a.position.array,n=a.normal.array,c=a.paint.array,grid=1/spacing;
 for(let i=0;i<map.length;i++){
   const vi=i*3,ci=i*4;
   const key=Math.round(pos[vi]*grid)+Math.round(pos[vi+1]*grid)*1024+
       Math.round(pos[vi+2]*grid)*1048576+c[ci+3]*1073741824;
   let k=cells.get(key);
   if(k===undefined){
     k=weights.length;cells.set(key,k);points.push(0,0,0);normals.push(0,0,0);colors.push(0,0,0,c[ci+3]);weights.push(0);
   }
   weights[k]++;map[i]=k;
   for(let j=0;j<3;j++){
     points[k*3+j]+=pos[vi+j];normals[k*3+j]+=n[vi+j];colors[k*4+j]+=c[ci+j];
   }
 }
 for(let i=0;i<weights.length;i++){
   const len=Math.hypot(normals[3*i],normals[3*i+1],normals[3*i+2]);
   for(let j=0;j<3;j++){
     points[3*i+j]/=weights[i];normals[3*i+j]=len?normals[3*i+j]/len:Number(j===1);colors[4*i+j]/=weights[i];
   }
 }
 const src=geo.index.array;
 for(let i=0;i<src.length;i+=3){
   const a=map[src[i]],b=map[src[i+1]],c=map[src[i+2]];
   if(a!==b&&b!==c&&a!==c)index.push(a,b,c);
 }
 const out=new T.BufferGeometry();
 out.setAttribute('position',new T.Float32BufferAttribute(points,3));
 out.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 out.setAttribute('paint',new T.Float32BufferAttribute(colors,4));
 out.setIndex(index);simplified.set(geo,out);
 return out;
}
function detailLevels(mesh,spacing){
 const list=[];
 mesh.traverse(o=>{
   if(o.isMesh&&o.geometry.attributes.position.count>450&&o.name){
     const full=o.geometry,small=simplify(full,spacing);
     list.push({o,full,small});
   }
 });
 return (low,cast=true)=>{
   for(const {o,full,small} of list){
     o.geometry=low?small:full;
     if(cast)o.layers.enable(1);else o.layers.disable(1);
   }
 };
}
