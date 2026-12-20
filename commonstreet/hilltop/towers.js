// All five machines use the same scale as the pilot (two metres to the cap).
const enamel=0xffebc0,orange=0xf58022,iron=0x595566,cyan=0x42eaff,copper=0xd26b31;
const towerLibrary=[];
function makeTower(kind){
 const g=group(),base=group(g),top=group(g),spin=group(top),r=blueprints[kind].r;
 const boltRing=(p,y,r,n,size=.044)=>{
   for(let i=0;i<n;i++)tube(p,gold,sin(i*TAU/n)*r,y,cos(i*TAU/n)*r,size,.048,1,size,6);
 };
 const ring=(p,c,y,r,w,k=1)=>hoop(p,c,0,y,0,r,w,k,24).rotation.x=PI/2;
 const drum=(p,c,z,r,len,k=1)=>tube(p,c,0,0,z,r,len,k).rotation.x=PI/2;
 if(kind!==1&&kind!==2)tube(base,dark,0,-.168,0,r*.947,.431,1,r*.89);
 if(kind===0||kind>=3){
   tube(base,kind?iron:orange,0,.131,0,r,.323,1,r*.89,16);
   ring(base,brass,.255,.88*r,.04);
   boltRing(base,.301,r*.79,12);
   tube(base,steel,0,.352,0,r*.67,.115,1);
   for(let i=0;i<8;i++){
     const panel=group(base);panel.rotation.y=i*PI/4;
     block(panel,i%2===0?brass:steel,0,.122,r*.926,.237,.263,.087,.03,1).rotation.x=-.252;
     for(const s of [-1,1])egg(panel,brass,.075*s,.228,r*.956,.019,.02,.017,1,8);
     if(i%2===1)for(const y of [.078,.157])block(panel,kind===3?cyan:orange,0,y,.97*r,.17,.034,.035,.006,4);
   }
 }
 if(kind===0){
   top.position.y=.938;
   tube(base,dark,0,.468,0,.277,.187);
   block(top,enamel,0,0,.073,.864,.768,.894,.154);
   block(top,orange,0,0,.059,.871,.774,.226,.036,1);
   block(top,iron,0,0,-.36,.72,.625,.136,.068,1);
   for(const s of [-1,1]){
     const badge=new T.Shape();
     for(let n=0;n<=10;n++){
       const r=n%2?.047:.105,a=n*PI/5;
       badge[n?'lineTo':'moveTo'](r*sin(a),r*cos(a));
     }
     add(top,new T.ShapeGeometry(badge),enamel,0,s*.441,.184,.072).rotation.y=s*PI/2;
     for(const y of [-.226,.226])for(const z of [-.212,.352]){
       rod(top,steel,[.421*s,y,z],[.446*s,y,z],.032,1,.032,8);
       rod(top,brass,[.447*s,y,z],[.455*s,y,z],.021,1,.021,6);
     }
     rod(top,brass,[s*.437,-.415,0],[s*.437,-.065,0],.088);
     rod(top,gold,[s*.424,-.091,0],[s*.508,-.091,0],.142);
     rod(top,steel,[s*.51,-.091,0],[s*.545,-.091,0],.092,1,.092,8);
   }
   for(let i=-1;i<=1;i++)block(top,dark,i*.123,.032,.518,.05,.238,.028);
   for(const [z,rad,len,c] of [[-.483,.246,.136,dark],[-.652,.195,.342,steel],[-.821,.221,.147,gold],[-.904,.15,.041,dark]])drum(top,c,z,rad,len);
   hoop(top,brass,0,0,-.919,.16,.027);
   hoop(top,gold,0,0,-.898,.204,.014);
   for(let i=0;i<8;i++){
     const slot=group(top);slot.rotation.z=i*PI/4;
     block(slot,dark,0,.193,-.645,.049,.015,.139,.006);
   }
   tube(top,brass,0,.42,0,.284,.091);
   egg(top,0xffbc15,0,.458,0,.202,.195,.202,4);
   egg(top,0xffef8b,0,.544,0,.182,.114,.182,2);
   ring(top,gold,.477,.201,.02);
   for(let i=0;i<2;i++)hoop(top,brass,0,.45,0,.213,.018).rotation.y=i*PI/2;
   boltRing(top,.477,.242,8,.025);
 }else if(kind===1){
   top.position.y=1.333;
   tube(base,steel,0,.457,0,.221,.482);
   tube(base,orange,0,.435,0,.307,.088);
   for(let i=0;i<3;i++){
     const leg=group(base);leg.rotation.y=i*TAU/3;
     rod(leg,0xb7b0a2,[0,.042,.648],[0,.457,.151],.101,1,.084);
     rod(leg,brass,[0,.061,.628],[0,.147,.517],.114,1,.107);
     rod(leg,steel,[0,.315,.331],[0,.36,.276],.107);
     rod(leg,steel,[-.075,.18,.458],[.075,.18,.458],.044);
     rod(leg,iron,[0,.186,.466],[.412,.186,-.241],.03);
     tube(leg,orange,0,.036,.648,.14,.156);
     tube(leg,dark,0,-.04,.648,.156,.17);
   }
   for(let j=0;j<12;j++){
     const rib=group(top);rib.rotation.z=j*PI/6;
     block(rib,orange,0,.685,.075,.128,.038,.214,.018,1);
     for(const z of [-.006,.155])egg(rib,brass,0,.711,z,.024,.018,.024,1,8);
     block(rib,dark,0,.313,.456,.052,.017,.255,.008,1);
   }
   arc(top,leather,[[0,-.21,.513],[0,-.62,.55],[0,-.69,.25],[0,-.549,.246]],.036,0);
   drum(top,iron,.08,.691,.351);drum(top,dark,-.11,.613,.07);
   drum(top,orange,.442,.311,.477);drum(top,steel,.682,.281,.066);
   for(let i=-2;i<=2;i++)block(top,dark,0,.081*i,.722,.365,.043,.024);
   for(const s of [-1,1])rod(top,gold,[s*.66,0,0],[s*.738,0,0],.137);
   for(const r of [.258,.438,.596,.672])hoop(top,gold,0,0,-.251,r,r>.62?.039:.012);
   for(let i=0;i<8;i++){
     const a=i*PI/4;
     rod(top,brass,[0,0,-.307],[sin(a)*.67,cos(a)*.67,-.244],.018);
     const blade=group(spin);blade.rotation.z=a;
     egg(blade,0xaaa09a,0,.352,-.173,.129,.241,.033,1,10).rotation.y=.373;
   }
   egg(top,gold,0,0,-.27,.144,.144,.116,1);
   arc(top,leather,[[-.212,.676,0],[-.15,.788,0],[.15,.788,0],[.212,.676,0]],.043,0);
 }else if(kind===2){
   tube(base,iron,0,.324,0,.531,.536,1,.384);
   ring(base,gold,.519,.434,.059);
   for(let i=0;i<12;i++){
     const panel=group(base);panel.rotation.y=i*PI/6;
     for(const k of [-1,1]){
       const vent=block(panel,cyan,.034*k,.343,.456,.024,.119,.027,.01,4);
       vent.rotation.x=-.246;
     }
   }
   boltRing(base,.574,.358,10);
   for(let i=0;i<4;i++){
     const leg=group(base);leg.rotation.y=i*PI/2+.67;
     arc(leg,steel,[[0,.253,.32],[0,.309,.524],[0,.166,.667],[0,.024,.683]],.105);
     tube(leg,brass,0,-.016,.683,.154,.234);
     rod(leg,brass,[-.121,.313,.469],[.121,.313,.469],.085);
     for(const s of [-1,1])rod(leg,steel,[s*.114,.313,.469],[s*.143,.313,.469],.051,1,.051,6);
     arc(leg,copper,[[0,.437,.313],[0,.691,.521],[0,.842,.329],[0,.822,.128]],.036);
   }
   tube(top,copper,0,1.14,0,.172,1.24);
   for(let i=0;i<5;i++)egg(top,enamel,0,.682+i*.21,0,.31,.092,.31,2);
   for(let j=0;j<3;j++){
     const w=[.45,.594,.381][j],h=1.088+j*.29;
     ring(top,copper,h,w,.046);
     egg(top,gold,0,h,w,.082,.082,.082,1,10);
   }
   egg(top,0x158fff,0,1.82,0,.34,.362,.34,6,32);ring(spin,cyan,1.854,.343,.016,4);
 }else if(kind===3){
   egg(base,0x00cce9,0,.445,0,.559,.427,.559,6,32);
   ring(base,gold,.416,.601,.063);
   boltRing(top,.93,.239,12,.027);
   for(let j=0;j<3;j++){
     const trim=group(base);trim.rotation.y=(j+.5)*TAU/3;
     block(trim,leather,0,.175,.954,.187,.36,.092,.038,0);
     seams(trim,[-.071,.04,1.002],[-.071,.30,1.002],12);
     seams(trim,[.071,.04,1.002],[.071,.30,1.002],12);
   }ring(spin,cyan,.732,.412,.025,4);
   tube(top,gold,0,.876,0,.303,.109);
   for(let j=0;j<3;j++){
     const claw=group(top);claw.rotation.y=j*TAU/3;
     rod(claw,iron,[-.184,.544,.813],[.184,.544,.813],.203);
     for(const s of [-1,1])rod(claw,gold,[s*.185,.544,.813],[s*.215,.544,.813],.133);
     arc(claw,gold,[[0,.597,.836],[0,.845,.816],[0,1.08,.649],[0,1.15,.48]],.114);
     arc(claw,cyan,[[0,.614,.724],[0,.834,.691],[0,.986,.53],[0,1.035,.463]],.036,4);
   }
 }else{
   for(const s of [-1,1]){
     satchel(base,s*.97,.314,.768,1.15,s*.91);
     satchel(base,s*.97,.314,-.768,1.15,s*2.23);
   }
   tube(base,steel,0,.537,0,.631,.303);
   ring(base,gold,.701,.544,.059);
   egg(base,0x1c96ff,0,.79,0,.493,.507,.493,6,32);
   for(let j=0;j<4;j++){
     const arm=group(top);arm.rotation.y=j*PI/2+.64;
     arc(arm,brass,[[0,.677,0],[0,1.11,.374],[0,.847,.493],[0,.702,.51]],.029);
     rod(arm,steel,[0,.412,-.654],[0,.793,-.955],.109);
     rod(arm,brass,[-.139,.757,-.934],[.139,.757,-.934],.141);
     const barrel=group(arm,0,.877,-1.094);
     hoop(barrel,brass,0,0,-.279,.121,.024,1,16);
     hoop(barrel,steel,0,0,-.242,.141,.019,1,16);
     for(const s of [-1,1])rod(barrel,gold,[s*.118,0,-.139],[s*.118,0,.101],.018);
     for(const [z,w,c,k] of [[.168,.16,steel,1],[0,.109,cyan,4],[-.161,.159,gold,1],[-.237,.108,cyan,4]])drum(barrel,c,z,w,.16,k);
   }
   tube(base,brass,0,1.276,0,.29,.132);
   tube(base,steel,0,1.417,0,.129,.269);
   tube(spin,iron,0,1.566,0,.837,.048);
   for(const r of [.186,.387,.586,.813])ring(spin,r>.8?gold:cyan,1.597,r,.016,r>.8?1:4);
   for(let j=0;j<12;j++){
     const light=group(spin);light.rotation.y=j*PI/6;
     egg(light,0xffcb43,0,1.57,.835,.034,.027,.024,4,8);
   }
   egg(spin,gold,0,1.672,0,.116,.116,.116,1);
   for(const s of [-1,1]){
     const bot=group(spin,s*1.12,1.719,0);
     egg(bot,enamel,0,0,0,.184,.18,.184,2);
     egg(bot,dark,0,0,.114,.144,.136,.09,2);
     hoop(bot,gold,0,0,.144,.125,.014,1,16);
     tube(bot,brass,0,.185,0,.045,.066);tube(bot,gold,0,.213,0,.076,.017);
     for(const f of [-1,1]){
       egg(bot,cyan,.044*f,0,.199,.013,.044,.013,4,8);
       egg(bot,gold,.21*f,0,0,.088,.031,.063,1,8);
     }
     tube(bot,cyan,0,-.194,0,.012,.16,4,.078);
   }
 }
 if(spin.children.length)bake(spin,'Rotor');
 top.remove(spin);bake(top,'Head');top.add(spin);bake(base,'Foundation');
 return g;
}
function machine(kind){
 towerLibrary[kind]??=makeTower(kind);
 const mesh=towerLibrary[kind].clone(),head=mesh.children[1];
 return {mesh,head,rotor:head.children[1]};
}

// Each branch adds a separate mechanical assembly to the appropriate pivot.
// Cache the baked parts across sales, upgrades and restarts.
const kits=new Map();
function fitUpgrades(m,b){
 if(b.rank===1)return;
 const key=[b.kind,b.path,b.rank].join('-');
 if(!kits.has(key)){
   const g=group(),tier=b.rank-1,alt=b.path===1,accent=alt?copper:gold,glow=alt?0xff8740:cyan;
   const ring=(y,r)=>hoop(g,accent,0,y,0,r,.038,1,20).rotation.x=PI/2;
   switch(b.kind){
     case 0:
       if(alt){
         rod(g,steel,[0,0,-.85],[0,0,-1.04-tier*.24],.13);
         for(let i=0;i<tier;i++)rod(g,copper,[0,0,-1-i*.24],[0,0,-1.09-i*.24],.162);
         if(tier>1)for(const s of [-1,1])block(g,glow,.125*s,0,-1.23,.029,.06,.56,.01,4);
       }else for(let j=0;j<tier;j++){
         const x=[-.32,.32,0][j],y=j===2?.29:0;
         rod(g,steel,[x,y,-.32],[x,y,-.95],.119);
         rod(g,gold,[x,y,-.81],[x,y,-.958],.127);
         rod(g,dark,[x,y,-.95],[x,y,-.976],.081);
       }
       break;
     case 1:
       for(let j=0;j<tier;j++){
         const z=-.18-j*.135;
         hoop(g,accent,0,0,z,.73+.04*j,.041,1,24);
         for(let i=0;i<6;i++){
           const fin=group(g);fin.rotation.z=i*PI/3;
           block(fin,alt?copper:steel,0,.72+j*.025,z,.135,alt?.13:.26,.193,.024,1);
           block(fin,glow,0,.767+j*.025,z-.1,.07,.061,.02,.008,4);
         }
       }
       break;
     case 2:
       for(let j=0;j<=tier;j++){
         const mast=group(g);mast.rotation.y=j*TAU/(tier+1);
         rod(mast,accent,[0,.51,.28],[0,alt?1.82:1.26,.68],.05);
         egg(mast,glow,0,alt?1.82:1.26,.68,.123,.14,.123,4,12);
       }
       ring(1.34,.67);break;
     case 3:
       for(let i=0;i<3;i++){
         const fin=group(g);fin.rotation.y=i*TAU/3+PI/3;
         block(fin,accent,0,.47+.073*tier,.817,.209,.31+tier*.15,.231,.041,1);
         for(let j=0;j<tier;j++)block(fin,glow,0,.49+.142*j,.945,.142,.068,.031,.009,4);
       }
       for(let j=0;j<tier;j++)ring(.57+.16*j,.95);
       break;
     case 4:
       for(let j=0;j<tier;j++){
         const boom=group(g);boom.rotation.y=(j+.5)*TAU/tier;
         rod(boom,accent,[0,1.56,.62],[0,1.81,1.24],.035);
         egg(boom,alt?copper:enamel,0,1.85,1.24,.18,.18,.18,2,12);
         egg(boom,glow,0,1.88,1.384,.099,.085,.08,4,10);
         if(alt)rod(boom,iron,[0,1.94,1.24],[0,2.31,1.24],.034);
       }
       break;
   }
   bake(g,'Evolution '+key);kits.set(key,g);
 }
 (b.kind===4?m.rotor:m.head).add(kits.get(key).clone());
}
