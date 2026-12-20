function seeded(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
function ground(x,z){
 const r=Math.hypot(x,z);
 const rolling=sin(.095*x+.036*z)*cos(.113*z-.03*x)+.62*sin(x*.22+z*.16)+.28*sin(x*.38-z*.21);
 const ridge=(sin(x*.054+z*.037)+.43*sin(.142*x-.05*z)+.45*cos(.18*z+.08*x)+.16*sin(x*.31+z*.157));
 return -3.35*(1-Math.exp(-r*r/124)) +rolling*clamp((r-7)/31,0,1)*.24
 +clamp((r-63)/32,0,1)*(1.2+ridge*1.3)
 +clamp((r-68)/110,0,1)*(6+6*sin(.025*x+.038*z)+ridge*2.7);
}
function meadow(){
 const rand=seeded(8271);
 const sky=new T.Mesh(new T.SphereGeometry(360,54,24),shader(`
 varying vec3 ray;
 void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}
 `,shade+`varying vec3 ray;
 void main(){gl_FragColor=vec4(horizon(normalize(ray)),1.);
 }`,{side:T.BackSide,depthWrite:false}));
 sky.renderOrder=3;scene.add(sky);
 const mat=shader(`
 varying vec3 p,n;
 void main(){
 p=position;n=normal;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,shade+`
 varying vec3 p,n;
 uniform sampler2D grass,meadow;
 void main(){
   vec2 uv=p.xz;
   float d=length(uv);
   float a=texture2D(grass,uv*.13).g;
   float b=.474;
   float c=texture2D(grass,uv*.014).g;
   float noise=.39*sin(.41*uv.x+.23*uv.y)+.32*sin(.73*uv.y-.27*uv.x)+.28*sin(.91*uv.x);
   float v=clamp((a*.68+b*.29+c*.3-.39)*2.15+noise*.125,0.,1.);
   vec3 fine=texture2D(meadow,uv*.308).rgb;
   vec3 broad=texture2D(meadow,uv*.107+vec2(.1)).rgb;
   vec3 col=mix(fine,broad,.39+.19*noise);
   col=col*vec3(1.035,1.,.793)*(.75+.62*v);
   col+=vec3(.073,.036,.002)*smoothstep(.21,.7,v);
   col*=.69+.493*dot(n,sun)+a*.14;
   float sh=visibility(p,n);
   col*=mix(vec3(.54,.606,.67),vec3(1.),sh);
   vec3 dir=normalize(p-cameraPosition);
   float blend=smoothstep(48.,91.,d)*smoothstep(-.41,-.156,dir.y);
   if(blend<.001)gl_FragColor=vec4(mist(col,p),1.);
   else gl_FragColor=vec4(mix(mist(col,p),horizon(dir),blend),1.);
 }`);
 const W=154,H=154,geo=new T.PlaneGeometry(1,1,W,H),pos=geo.attributes.position;
 // Concentrate the vertices around the playable crest.
 for(let i=0;i<pos.count;i++){
   const u=pos.getX(i)*2,v=-2*pos.getY(i);
   const x=18*u+222*u**3,z=18*v+222*v**3;
   pos.setXYZ(i,x,ground(x,z),z);
 }
 geo.computeVertexNormals();const terrain=new T.Mesh(geo,mat);scene.add(terrain);
 const points=[],colors=[],wind=[],indices=[];
 function vertex(x,y,z,c,f){points.push(x,y,z);colors.push(...c);wind.push(f);return wind.length-1}
 const white=[1,.987,.883],yellow=[1,.71,.039];
 function wildflower(x,y,z,r,col){
   const stem=vertex(x-.004,y-.16,z,[.19,.33,.026],0);
   vertex(x+.005,y-.16,z,[.19,.33,.026],0);vertex(x,y,z,[.43,.62,.15],.6);
   indices.push(stem,stem+1,stem+2);
   const m=vertex(x,y+.002,z,yellow,.6);
   for(let j=0;j<5;j++){
     const a=TAU*j/5;
     const k=vertex(x+r*cos(a-.53),y+.01,z+r*sin(a-.53),col,.6);
     vertex(x+r*1.27*cos(a),y+.016,z+r*1.27*sin(a),col,.6);
     vertex(x+r*cos(a+.53),y+.01,z+r*sin(a+.53),col,.6);
     indices.push(m,k,k+1,m,k+1,k+2);
   }
 }
 for(let j=0;j<(mobile?14300:25800);j++){
   const a=rand()*TAU,r=rand()**.72*9;
   const x=r*cos(a),z=r*sin(a);
   if(r<.21)continue;
   const y=ground(x,z)-.021;
   const h=(.057+rand()*.106)*(.82+.18*sin(x*4))*Math.min(r*2,1);
   const dark=.14+.115*rand(),light=.53+rand()*.51;
   for(let l=0;l<2;l++){
     const w=.003+rand()*.008,dir=rand()-.35;
     const k=vertex(x-w,y,z,[dark,dark+.08,.024],0);
     vertex(x+w,y,z+.015,[dark,dark+.08,.024],0);
     vertex(x+dir*h,y+h*(.69+rand()*.51),z+.067*l,[light,light*.93+.1,.135+rand()*.21],1);
     indices.push(k,k+1,k+2);
   }
   if(j<480&&r>.68)wildflower(x,y+h,z,.021+.033*rand(),rand()<.63?white:rand()<.7?yellow:[1,.497,.51]);
 }
 for(let i=0;i<1540;i++){
   const angle=rand()*TAU,d=5+rand()*42,z=cos(angle)*d,x=sin(angle)*d,y=ground(x,z),r=.011+rand()*.029;
   const c=rand()<.56?white:yellow;
   wildflower(x,y+.038,z,r,c);
 }
 const turf=new T.BufferGeometry();
 turf.setAttribute('position',new T.Float32BufferAttribute(points,3));turf.setAttribute('tint',new T.Float32BufferAttribute(colors,3));
 turf.setAttribute('flex',new T.Float32BufferAttribute(wind,1));turf.setIndex(indices);
 const grassMat=shader(`
 attribute vec3 tint;attribute float flex;uniform float time;
 varying vec3 color,p;
 void main(){
 p=position;p.x+=flex*(.021*sin(2.5*time+2.*position.z+position.x)+.013*cos(4.*time+6.*position.x));
 color=tint*(.92+.115*sin(position.z*4.+position.x*2.)+.085*sin(position.z*15.-position.x*6.));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,shade+`
 varying vec3 color,p;
 void main(){gl_FragColor=vec4(mist(color*mix(vec3(.47,.54,.65),vec3(1.),visibility(p,vec3(0.,1.,0.))),p),1.);}
 `,{side:T.DoubleSide});
 const blades=new T.Mesh(turf,grassMat);blades.renderOrder=2;scene.add(blades);
 const rocks=group(scene);
 for(let i=0;i<29;i++){
   const x=(rand()<.5?-1:1)*(1.42+rand()*4.1),z=3.8-rand()*7.6,s=.048+rand()**3*.23;
   const g=new T.DodecahedronGeometry(1,1),p=g.attributes.position;
   for(let j=0;j<p.count;j++){
     const v=new V().fromBufferAttribute(p,j).multiplyScalar(1+.115*cos(p.getX(j)*7+p.getZ(j)*3));
     p.setXYZ(j,...v.toArray());
   }
   add(rocks,g,rand()<.5?0xaaa18a:0x827863,0,x,ground(x,z),z,s,s*.76,s*.94).rotation.y=x;
 }
 bake(rocks,'Weathered granite');
 return [terrain,rocks];
}
function shadowBatch(){
 const mat=shader(`
 varying vec2 u;varying float strength;
 void main(){
 u=uv*2.-1.;strength=instanceColor.r;
 gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);
 }`,`
 varying vec2 u;varying float strength;
 void main(){gl_FragColor=vec4(.098,.071,.038,strength*(1.-smoothstep(.29,1.,dot(u,u))));}
 `,{depthWrite:false,transparent:true,side:T.DoubleSide});
 const m=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-PI/2),mat,360);
 scene.add(m);m.frustumCulled=false;m.setColorAt(0,new T.Color());m.count=0;
 const o=new T.Object3D(),color=new T.Color();
 function put(x,z,w,d,alpha){
   o.position.set(x,ground(x,z)+.039,z);
   const dx=ground(x+.5,z)-ground(x-.5,z),dz=ground(x,z+.5)-ground(x,z-.5);
   o.quaternion.setFromUnitVectors(new V(0,1,0),new V(-dx,1,-dz).normalize());o.rotateY(.981);
   o.scale.set(w,1,d);o.updateMatrix();m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count++,color.setRGB(alpha,0,0));
 }
 return {put,reset(){m.count=0;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}};
}
