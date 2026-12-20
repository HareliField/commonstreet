const leather=0x834521, trim=0x502817, honey=0xb96b32, stitch=0xe6a567, skin=0xffd8b8,
 steel=0x494553, dark=0x241e26, gold=0xe3983e, brass=0xa56229, red=0xd42014, glass=0x1f4472;
function seams(g,a,b,n,c=stitch){
 const start=new V(...a),end=new V(...b);
 for(let j=0;j<n;j++)rod(g,c,start.clone().lerp(end,j/n).toArray(),start.clone().lerp(end,(j+.55)/n).toArray(),.0024,0,.0024,4);
}
function satchel(p,x,y,z,size,rot=0){
 const g=group(p,x,y,z);g.rotation.y=rot;g.scale.setScalar(size);
 seams(g,[-.124,.003,.102],[.125,.003,.102],12);
 for(const s of [-1,1])seams(g,[.15*s,-.111,.075],[.15*s,.021,.075],7);
 block(g,0x935126,0,0,0,.34,.32,.15,.061);
 block(g,0xb96b32,0,.069,.041,.352,.16,.124,.045);
 for(const s of [-1,1]){
   block(g,leather,.085*s,-.024,.097,.052,.22,.03,.01);
   block(g,gold,.085*s,.009,.117,.069,.058,.018,.008,1);
   block(g,trim,.085*s,.009,.128,.045,.032,.01,.004);
   egg(g,brass,.085*s,-.085,.113,.012,.012,.008,1,8);
 }
}
function weapon(sniper){
 const g=group(), len=sniper?1.19:.66;
 block(g,steel,0,0,-.11,.141,.184,.51,.022,1);
 block(g,dark,0,-.105,.164,.12,.24,.13,.022,1).rotation.x=-.27;
 block(g,sniper?leather:dark,0,-.015,.313,.14,.17,.26,.035);
 block(g,steel,0,-.015,.407,.147,.178,.036,.013,1);
 block(g,0x302227,0,-.021,.452,.154,.209,.053,.022,0);
 for(const s of [-1,1]){
   block(g,sniper?honey:steel,s*.07,-.023,.301,.016,.084,.162,.007,1).rotation.x=.11;
   for(const z of [.249,.351])egg(g,brass,s*.078,-.018,z,.009,.013,.013,1,8);
   for(let j=0;j<4;j++)block(g,0x79685f,.059*s,-.184+j*.028,.18-j*.006,.011,.01,.092,.004,1).rotation.x=-.27;
 }
 hoop(g,brass,0,0,-len-.093,.049,.008,1,24);
 block(g,steel,0,-.167,-.12,.103,.258,.131,.013,1).rotation.x=.19;
 const barrel=(z,r,h,c)=>tube(g,c,0,0,-z,r,h,1).rotation.x=PI/2;
 barrel(.52,.074,.39,steel);barrel(.52,.085,.027,gold);
 barrel(len*.5,.044,len,dark);barrel(len,.073,.168,steel);
 barrel(len+.074,.077,.028,brass);barrel(len+.091,.047,.012,0x110e17);
 for(const s of [-1,1]){
   for(let j=0;j<4;j++)block(g,dark,.070*s,.01,-.414-.057*j,.014,.032,.036,.006,1);
   for(let j=0;j<3;j++)egg(g,brass,.071*s,.035,.08-j*.149,.011,.013,.013,1,8);
   block(g,dark,.072*s,-.013,-.116,.01,.044,.173,.005,1);
 }
 block(g,steel,0,.094,-.092,.07,.064,.256,.01,1);
 if(sniper){
   for(const [z,r,h,c] of [[-.14,.057,.62,dark],[.16,.083,.14,steel],[-.427,.10,.222,steel],[-.517,.104,.035,gold],[.234,.069,.014,glass],[-.537,.077,.018,glass],[-.03,.063,.023,brass],[-.246,.063,.023,brass]]){
    tube(g,c,0,.171,z,r,h,c===glass?3:1).rotation.x=PI/2;
   }
   tube(g,dark,0,.239,-.13,.044,.06);
 }else{
   tube(g,dark,0,.133,-.09,.042,.192).rotation.x=PI/2;
   block(g,brass,0,.095,-.54,.026,.059,.037,.006,1);
 }
 // Perforated handguard, muzzle crown, safety, trigger and breech.
 for(const s of [-1,1]){
   block(g,0x6a5e53,s*.072,.036,-.141,.016,.068,.273,.01,1);
   block(g,dark,s*.082,.03,-.142,.009,.042,.209,.004,1);
   block(g,0x928376,s*.088,.029,-.074,.01,.023,.071,.003,1);
   for(let i=0;i<3;i++)block(g,0x625950,s*.054,-.166,-.158+i*.035,.007,.152,.012,.003,1).rotation.x=.19;
   rod(g,steel,[s*.069,-.033,.022],[s*.089,-.033,.022],.023);
   rod(g,brass,[s*.09,-.033,.022],[s*.09,-.055,.063],.007);
 }
 for(let i=0;i<9;i++)block(g,0x736758,0,.096,-.303+i*.042,.092,.021,.021,.004,1);
 for(let i=0;i<3;i++)barrel(len-.046+.043*i,.076,.013,0x777071);
 for(let i=0;i<8;i++){
   const line=group(g);line.rotation.z=i*PI/4;
   block(line,dark,0,.073,-len,.022,.012,.062,.003,1);
 }
 arc(g,steel,[[0,-.071,.131],[0,-.183,.101],[0,-.17,-.033],[0,-.091,-.047]],.012);
 arc(g,gold,[[0,-.072,.061],[0,-.116,.036],[0,-.152,.054]],.009);
 if(sniper){
   for(const z of [-.256,-.016]){
     block(g,dark,0,.134,z,.142,.094,.044,.012,1);
     hoop(g,steel,0,.17,z,.061,.011);
   }
   for(let j=0;j<8;j++)tube(g,0x776653,0,.222+j*.008,-.13,.046,.004,1, .046,16);
   rod(g,dark,[0,.171,-.101],[.098,.171,-.101],.046);
   rod(g,brass,[.094,.171,-.101],[.108,.171,-.101],.043);
   rod(g,steel,[.057,-.002,.033],[.145,-.065,.054],.017);
   egg(g,dark,.145,-.065,.054,.039,.036,.04,1);
   barrel(.969,.051,.302,0x594e43);barrel(1.095,.058,.026,gold);
 }
 bake(g,sniper?'Longshot':'Carbine');
 const slide=group(g,.093,.023,-.184);
 block(slide,0x988677,0,0,0,.019,.038,.108,.006,1);
 rod(slide,steel,[0,0,.03],[.057,0,.03],.014);
 bake(slide,'Charging handle');
 const muzzle=group(g,0,0,-len-.108);
 egg(muzzle,0xffd354,0,0,-.077,.086,.086,.21,4,9);
 egg(muzzle,0xffffec,0,0,-.09,.053,.053,.247,4,8);
 bake(muzzle,'Flash',false);muzzle.visible=false;return {g,muzzle,slide};
}
function aviator(scarf=red){
 const root=group(scene), body=group(root),clothes=group(root),head=group(root,0,1.481,0);
 // Smooth featureless base under the removable flight suit.
 egg(body,skin,0,.77,0,.295,.378,.239);
 const face=group(head);
 egg(face,skin,0,0,0,.5,.457,.477,0,48);
 for(const s of [-1,1]){
   rod(body,skin,[s*.171,.56,0],[s*.25,.15,.032*s],.081,0,.067);
   egg(body,skin,.247*s,.123,-.055,.071,.062,.107);
   const eye=group(face,.142*s,-.036,-.458);
   eye.rotation.y=-s*.294;
   egg(eye,0x201820,0,0,0,.036,.105,.016,0,16);
   egg(eye,0xfff7db,-.007,.067,-.012,.007,.011,.004,4,8);
   const leg=group(clothes,.213*s,0,0);leg.rotation.y=-s*.36;leg.position.z=s*.046;
   rod(leg,0x5f3a27,[-.058*s,.58,0],[.042*s,.27,0],.162,0,.14,20);
   egg(leg,0x633b27,0,.472,0,.155,.162,.165);
   tube(leg,trim,.044*s,.043,-.073,.173,.069,0,.177,32).scale.z*=1.36;
   egg(leg,0x824221,.044*s,.133,-.084,.174,.136,.235,0,32);
   const band=hoop(leg,0x62301a,.044*s,.082,-.074,.165,.015,0);band.rotation.x=PI/2;band.scale.y*=1.37;
   const welt=hoop(leg,0x9f6035,.044*s,.091,-.063,.168,.012,0);
   welt.rotation.x=PI/2;welt.scale.y*=1.328;
   for(const side of [-1,1])arc(leg,0x5c2f1f,[[.044*s+.15*side,.11,-.119],[.044*s+.117*side,.2,-.145],[.044*s+.072*side,.243,-.122]],.006,0);
   tube(leg,leather,.044*s,.217,.008,.148,.155,0,.152);
   const cuff=tube(leg,0x9d5427,.04*s,.283,0,.176,.098,0,.171,28);cuff.rotation.z=-s*.19;
   const ankle=hoop(leg,0x9d5427,.04*s,.244,0,.159,.021,0);
   ankle.rotation.order='ZXY';ankle.rotation.set(PI/2,0,-s*.19);
   const cuffTrim=hoop(leg,0xb36b34,.04*s,.329,0,.164,.011,0);cuffTrim.rotation.order='ZXY';cuffTrim.rotation.set(PI/2,0,-s*.19);
   hoop(leg,trim,.04*s,.236,0,.163,.013,0).rotation.set(PI/2,0,-s*.19);
 }
 bake(body,'Base body');bake(face,'Face');
 egg(clothes,leather,0,.756,0,.351,.366,.282,0,28);
 tube(clothes,0x91502b,0,.762,0,.363,.44,0,.291,32).scale.z*=.82;
 tube(clothes,trim,0,.684,0,.36,.095,0,.356,36).scale.z*=.84;
 hoop(clothes,honey,0,.556,0,.353,.013,0).rotation.x=PI/2;
 for(const s of [-1,1]){
   arc(clothes,trim,[[.153*s,.69,.25],[.196*s,1,.164],[.212*s,1.03,-.057],[.202*s,.706,-.239]],.032,0);
   satchel(clothes,s*.307,.66,.119,.52,s*1.14);
   satchel(clothes,s*.211,.656,-.216,.49,s*2.43);
 }
 satchel(clothes,0,.696,.295,1.06);
 block(clothes,gold,0,.695,-.30,.125,.088,.023,.008,1);
 bake(clothes,'Flight jacket, trousers, boots and satchels');
 const cap=group(head,0,.084,.012);
 cap.rotation.x=.16;
 add(cap,new T.SphereGeometry(1,48,22,0,TAU,0,PI*.53),0x733d24,0,0,0,0,.548,.491,.533);
 for(const [y,r,t,c] of [[-.032,.532,.027,trim],[-.017,.534,.019,honey],[.098,.527,.036,trim],[.166,.511,.024,trim]]){
  hoop(cap,c,0,y,0,r,t,0,48).rotation.x=PI/2;
 }
 tube(cap,0x59301f,0,.129,0,.557,.095,0,.534,48);
 for(let i=0;i<8;i++){
   const a=i*PI/4,pts=[];
   for(let j=0;j<=14;j++){
    const t=j*1.565/14;pts.push([.549*sin(t)*sin(a),.493*cos(t),.534*sin(t)*cos(a)]);
   }
   arc(cap,0x542c1a,pts,.005,0);
   for(let j=1;j<14;j++){
     const v=j*1.5/14;
     function pt(t){return [.55*sin(t)*sin(a+.025),.493*cos(t),.535*sin(t)*cos(a+.025)]}
     rod(cap,0xc08551,pt(v),pt(v+.052),.0029,0,.0029,5);
   }
 }
 for(const s of [-1,1]){
   for(const [x,r,c] of [[.54,.112,leather],[.563,.089,gold],[.58,.071,brass]]){
    tube(cap,c,s*x,.083,0,r,.036,1).rotation.z=PI/2;
   }
   for(let i=0;i<6;i++){
     const a=i*PI/3;
     egg(cap,0xffbc65,.583*s,.083+.078*sin(a),.078*cos(a),.008,.009,.009,1,8);
   }
   const lens=group(cap,.205*s,.224,-.403);
   lens.rotation.order='YXZ';lens.rotation.y=-s*.482;lens.rotation.x=.473;
   lens.scale.y=.81;
   for(const [z,r,t,c,k] of [[0,.191,.037,trim,0],[-.046,.173,.043,brass,1],[-.081,.161,.017,gold,1]]){
    hoop(lens,c,0,0,z,r,t,k);
   }
   egg(lens,glass,0,0,-.07,.158,.159,.059,3,32);
   egg(lens,0xfff6ce,-.066,.062,-.12,.031,.013,.004,4,10).rotation.z=.36;
   block(lens,brass,s*.237,.002,0,.056,.126,.049,.012,1);
 }
 for(const y of [.098,.161]){
   const radius=y===.098?.561:.544;
   for(let j=0;j<87;j++){
     const a=j*TAU/87,b=a+.036;
     rod(cap,0xb27645,[sin(a)*radius,y,cos(a)*radius],[sin(b)*radius,y,cos(b)*radius],.0028,0,.0028,4);
   }
 }
 block(cap,brass,0,.223,-.487,.161,.072,.061,.017,1);
 bake(cap,'Stitched cap and goggles');
 const cloth=new T.Color(scarf),shadeCloth=cloth.clone().multiplyScalar(.81).getHex();
 const neck=group(root,0,1.069,0);
 for(const s of [-1,1]){
   const h=hoop(neck,s===1?scarf:shadeCloth,0,s*.032,0,.299,.081,5,44);
   h.rotation.set(PI/2+.055,s*.146,0);h.scale.y*=.85;
 }
 egg(neck,scarf,0,0,.296,.123,.097,.095,5);
 bake(neck,'Scarf knot');
 const tails=[];let previousYaw=-2.16;
 for(const s of [-1,1]){
   const geo=new T.PlaneGeometry(1,1,25,6);
   const paint=[];
   for(let i=0;i<geo.attributes.position.count;i++)paint.push(cloth.r*(1+.068*s),cloth.g,cloth.b,5);
   geo.setAttribute('paint',new T.Float32BufferAttribute(paint,4));
   const m=new T.Mesh(geo,finish);m.layers.enable(1);m.frustumCulled=false;neck.add(m);tails.push([geo,s,new Float32Array(26),new Float32Array(26)]);
 }
 const arms=group(root,.292,.953,-.185),sleeve=group(arms),baseArms=group(arms);
 for(const s of [-1,1]){
   const A=s===1?[0,0,.143]:[-.564,0,.145],B=s===1?[.108,-.128,-.038]:[-.403,-.172,-.165],C=s===1?[.019,-.081,-.204]:[-.064,-.052,-.597];
   rod(baseArms,skin,A,B,.079,0);rod(baseArms,skin,B,C,.072,0);
   egg(baseArms,skin,...C,.099,.107,.094,0,20);
   egg(baseArms,skin,C[0]-.061*s,C[1]+.056,C[2],.055,.067,.071);
   egg(sleeve,0x985126,...A,.121,.128,.125);
   rod(sleeve,0x975028,A,B,.128,0,.113,24);
   egg(sleeve,honey,...B,.113,.105,.105);
   for(let i=0;i<3;i++){
     egg(baseArms,skin,C[0]+s*.044,C[1]-.054+i*.039,C[2]-.05,.052,.036,.047,0,10);
   }
   const end=new V(...B).lerp(new V(...C),.64).toArray();
   rod(sleeve,honey,B,end,.106,0,.095,20);
   rod(sleeve,0x7a401c,new V(...B).lerp(new V(...C),.45).toArray(),end,.111,0,.111);
 }
 bake(sleeve,'Sleeves');bake(baseArms,'Arms and mitts');
 const guns=[weapon(false),weapon(true)];
 guns.forEach(w=>{arms.add(w.g);w.g.position.set(0,.013,-.263)});
 function animate(t,yaw,pitch,shot,sniper,recoil=0,dt=0){
   root.rotation.y=yaw;arms.rotation.x=pitch+recoil*.295+.012*sin(2.83*t);
   arms.position.z=-.185+recoil*.186;
   head.rotation.y=.051*sin(t*1.7);head.rotation.x=pitch*.26+recoil*.085+.016*cos(t*2.5);
   head.position.y=1.481+recoil*.046+.007*sin(t*3);
   guns.forEach((w,i)=>{w.g.visible=i===+sniper;w.muzzle.visible=shot>.57;w.slide.position.z=-.184+.127*sin(PI*shot)});
   const turn=clamp((yaw-previousYaw)/Math.max(dt,.005),-5,5);
   previousYaw=yaw;
   for(const [geo,s,x,velocity] of tails){
     // Damped spring chain, fixed intervals and an anchored first row.
     for(let remain=dt;remain>0;remain-=1/120){
       const sub=Math.min(1/120,remain);
       for(let j=1;j<26;j++){
         const u=j/25,wind=sin(7*u-4.4*t+s*.64)*.071+cos(12*u-6*t)*.024;
         const pull=(x[j-1]-x[j])*360;
         velocity[j]+=sub*(pull+u*(wind*146-turn*6)-velocity[j]*17-x[j]*75);
         x[j]+=velocity[j]*sub;
       }
     }
     const p=geo.attributes.position;
     for(let i=0;i<p.count;i++){
       const j=i%26,u=j/25,v=Math.floor(i/26)/6-.5, q=sin(8*u-4.1*t+s*.52)*u;
       const len=u*(s===1?1.017:.87)+(j===25?.031*sin(i*14):0);
       const fold=.027*cos(v*8+u*6-3*t)*u;
       p.setXYZ(i, .078*u+x[j]+v*u*.091+fold, .024+s*u*.137+.083*q+v*(.12+.115*u)+fold-.075*u*u,
          .29+len+.026*sin(7*v+5*u)*u-.34*x[j]*x[j]);
     }
     p.needsUpdate=true;geo.computeVertexNormals();
   }
 }
 return {root,animate,guns};
}
