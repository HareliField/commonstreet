// The summit and every approach are measured in metres from (0, 0).
const breeds=[
 // colour, starting layers (HP), base coins, pace, radius, maximum breach damage
 [0x75cf48,1,7,1,.39,4], [0x4192fe,2,9,1.04,.42,5],
 [0xffb917,3,11,1.25,.39,6], [0xf069aa,4,13,1.18,.42,7],
 [0xed3833,6,16,.9,.51,9], [0x9652e1,8,19,1,.48,11],
 [0x31d3c3,11,23,1.12,.52,13], [0xec5222,15,27,.84,.62,15]
];
const supplies=[
 {name:'Carbine',rounds:36,price:10,damage:2,delay:.14},
 {name:'Sniper',rounds:8,price:16,damage:10,delay:.81}
];
const enemyScale=.62;
const summit=2.4,buildLimit=15,capacity=9;
const blueprints=[
 {name:'Sentry',price:50,range:10,rate:1.55,r:.73,desc:'Single shots',
 paths:[['Repeater','Double barrel','Volley gun'],['Marksman','High velocity','Rail cannon']]},
 {name:'Gale',price:72,range:8,rate:3.2,r:.86,desc:'Pushes runners back',
 paths:[['Crosswind','Wind wall','Cyclone'],['Air brake','Downburst','Jet stream']]},
 {name:'Coil',price:105,range:8.5,rate:2.24,r:.82,desc:'Chains to a second target',
 paths:[['Forked arc','Web coil','Storm net'],['Static shock','Overcharge','Thunderhead']]},
 {name:'Pulse',price:125,range:7,rate:3.6,r:1.05,desc:'Slows nearby enemies',
 paths:[['Frost field','Cold snap','Deep freeze'],['Shockwave','Aftershock','Quake']]},
 {name:'Atlas',price:185,range:13,rate:2.08,r:1.33,desc:'Two tracking beams',
 paths:[['Wingman','Squadron','Air fleet'],['Skywatch','Interceptor','Sky fortress']]}
];
function statsFor(b){
 const d=blueprints[b.kind],tier=b.rank-1,left=b.path===0?tier:0,right=b.path===1?tier:0;
 const a={range:d.range,delay:d.rate,damage:1,targets:1,push:0,slow:0,arc:0,chain:0,air:0};
 switch(b.kind){
   case 0:
     a.delay/=1+.76*left;a.range+=2.9*right;a.damage+=right*1.25;
     if(left===3)a.targets=2;
     break;
   case 1:
     a.arc=.58+left*.36;a.targets=3+2*left;a.range+=left;
     a.push=1.35+.41*left+1.24*right;a.damage=.25+.58*right;
     a.slow=right*.4;a.delay-=.19*tier;break;
   case 2:
     a.targets=2+left;a.chain=3.5+1.15*left;a.damage+=.87*right;
     a.range+=.72*tier;a.delay-=.15*tier;break;
   case 3:
     a.targets=4+tier*2;a.slow=1+.53*left;a.damage=.35+right*.7;
     a.range+=.94*left;a.delay-=.21*tier;break;
   case 4:
     a.targets=2+Math.min(left,2);a.delay-=.24*left;a.range+=2.1*right;
     a.damage+=.22*left+.34*right;a.air=1.15*right;break;
 }
 return a;
}
function payout(type,level,boss=false){
 return Math.max(1,Math.floor(breeds[type][2]*(boss?4:1)/(1+.159*(level-1))));
}
function wavePlan(level,rules){
 const duration=rules?.seconds??40;
 const count=Math.max(3,Math.round(Math.floor(6+level*1.08+level**2*.033)*(rules?.crowd??100)/100));
 return {duration,count,interval:duration/(count-1),boss:level%5===0};
}
function battle(random=Math.random,fx=()=>{},rules={}){
 const s={level:1,time:0,hp:rules.health??100,cash:rules.coins??0,kills:0,ammo:[rules.carbine??72,rules.rifle??12],units:[],towers:[],spawned:0,ended:'',clock:0};
 const tau=Math.PI*2;
 function buyAmmo(index){
   const box=supplies[index];
   if(!box||s.cash<box.price||s.ended)return false;
   s.cash-=box.price;s.ammo[index]+=box.rounds;return true;
 }
 function useRound(index){
   if(s.ended||!s.ammo[index])return false;
   s.ammo[index]--;return true;
 }
 // Prevent a soft lock after wasting both magazines before the first kill.
 function emergency(){
   if(s.ammo.some(Boolean)||s.cash>=supplies[0].price||s.hp<=10||s.ended)return false;
   s.hp-=10;s.ammo[0]=12;return true;
 }
 function spawn(plan){
   const i=s.spawned++,l=s.level,boss=plan.boss&&i===Math.floor(plan.count*.45);
   const highest=Math.min(7,Math.floor(l/3)+1);
   const type=boss?Math.min(7,3+l/5):Math.min(highest,Math.floor(random()*(highest+1)*.91+l*.036));
   const [color,hp,,pace,r,damage]=breeds[type];
   const fly=!boss&&l>=3&&(l===3&&i===0||random()<.12+l*.003);
   const dodge=!boss&&l>=4&&(l===4&&i===0||type===3||random()<.08+l*.004);
   // The first group teaches aiming. Subsequent groups circle the hill.
   const groupSize=Math.ceil(l/7);
   const angle=l===1&&i<3?[0,.148,.317][i]:
     (l*1.31+Math.floor(i/groupSize)*2.39996+(i%groupSize)*.095+(random()-.5)*.32)%tau;
   const dist=l===1&&i<3?[49,56,62][i]:52+random()*18;
   const health=boss?hp*2+l:hp;
   s.units.push({color,hp:health,max:health,reward:payout(type,l,boss),damage:boss?24:damage,
     r:r*enemyScale*(boss?1.92:1),speed:pace*((rules.pace??100)/100)*(2.8+.084*l)*(boss?.78:1),dist,angle,x:Math.sin(angle)*dist,z:-Math.cos(angle)*dist,
     fly,dodge,boss,vx:0,push:0,stride:0,seed:random()*tau,slow:0,hit:0,type,layer:type,planIn:0,steer:0});
 }
 function hit(u,amount){
   if(!u||u.hp<=0||s.ended)return;
   u.hp-=amount;u.hit=.115;
   if(u.hp<=0){s.cash+=u.reward;s.kills++;fx('kill',u);return}
   while(u.layer>0&&u.hp<=breeds[u.layer-1][1])u.layer--;
   u.color=breeds[u.layer][0];
 }
 function canBuild(kind,x,z,except){
   const r=blueprints[kind].r,d=Math.hypot(x,z);
   return d<=buildLimit&&d>=summit+r&&s.towers.every(b=>b===except||Math.hypot(x-b.x,z-b.z)>r+blueprints[b.kind].r+.3);
 }
 function place(kind,x,z,move){
   if(!canBuild(kind,x,z,move))return false;
   if(move){
     if(!s.towers.includes(move)||move.kind!==kind)return false;
     move.x=x;move.z=z;move.target=null;return true;
   }
   const cost=blueprints[kind].price;
   if(s.cash<cost||s.towers.length>=(rules.towers??capacity))return false;
   const b={kind,x,z,rank:1,path:null,priority:0,cd:0,spent:cost,dir:0};
   b.stats=statsFor(b);s.cash-=cost;s.towers.push(b);return true;
 }
 function upgradePrice(b,path=b.path){
   return Math.ceil(blueprints[b.kind].price*[0,.65,1.19,1.81][b.rank]*(path===1?1.1:1));
 }
 function upgrade(b,path=b.path){
   if(!s.towers.includes(b)||b.rank>=4||![0,1].includes(path)||b.path!==null&&b.path!==path)return false;
   const cost=upgradePrice(b,path);
   if(s.cash<cost)return false;
   b.rank++;b.path=path;s.cash-=cost;b.spent+=cost;b.stats=statsFor(b);return true;
 }
 function sell(b){
   if(!s.towers.includes(b))return;
   s.cash+=Math.floor(b.spent*.6);s.towers.splice(s.towers.indexOf(b),1);
 }
 function fire(b,dt){
   b.cd-=dt;if(b.cd>0)return;
   const a=b.stats;
   let near=s.units.filter(u=>u.hp>0&&(u.x-b.x)**2+(u.z-b.z)**2<=a.range*a.range);
   if(!near.length){b.cd=.09;return}
   near.sort((u,v)=>(a.air||b.priority===2?v.fly-u.fly:0)||(b.priority===1?v.hp-u.hp:0)||u.dist-v.dist);
   const first=near[0];b.target=first;b.fired=s.clock;b.dir=Math.atan2(b.x-first.x,b.z-first.z);
   b.cd=a.delay;
   if(a.arc)near=near.filter(u=>Math.cos(Math.atan2(b.x-u.x,b.z-u.z)-b.dir)>Math.cos(a.arc));
   if(a.chain){
     const chain=[first];
     while(chain.length<a.targets){
       const prev=chain[chain.length-1];
       const next=near.find(u=>!chain.includes(u)&&Math.hypot(prev.x-u.x,prev.z-u.z)<a.chain);
       if(!next)break;chain.push(next);
     }
     near=chain;
   }else near=near.slice(0,a.targets);
   for(const u of near){
     u.push=Math.max(u.push,a.push*(u.boss?.2:1)*4);
     u.slow=Math.max(u.slow,a.slow*(u.boss?.45:1));
     hit(u,a.damage+(u.fly?a.air:0));
   }
   fx('fire',b,near);
 }
 // Compare three short uphill routes. Keep radial progress even when evading.
 function chooseRoute(u){
   let best=Infinity;
   for(const side of [0,-1,1]){
     const a=u.angle+side*Math.min(.6,4/u.dist),d=Math.max(summit,u.dist-5);
     const x=d*Math.sin(a),z=-d*Math.cos(a);
     let cost=side===0?0:.42;
     for(const b of s.towers){
       const gap=Math.hypot(x-b.x,z-b.z);
       cost+=Math.max(0,1-gap/b.stats.range)*(b.rank+1);
       if(!u.fly&&gap<blueprints[b.kind].r+u.r+.6)cost+=10;
     }
     if(cost<best){best=cost;u.steer=side*1.7}
   }
   u.planIn=.38+random()*.26;
 }
 function tick(dt){
   if(s.ended)return;
   s.time+=dt;s.clock+=dt;
   const plan=wavePlan(s.level,rules),pack=Math.ceil(s.level/7);
   while(s.spawned<plan.count&&s.time>=Math.max(0,Math.floor((s.spawned-2)/pack)*pack*plan.interval))spawn(plan);
   for(const u of s.units){
     u.hit=Math.max(0,u.hit-dt);u.slow=Math.max(0,u.slow-dt);
     const speed=u.speed*(u.slow>0?.48:1);
     u.push*=Math.exp(-4*dt);
     u.dist+=dt*(u.push-speed);
     if(u.dist<=summit&&u.hp>0){
       s.hp=Math.max(0,s.hp-(u.boss?u.damage:breeds[u.layer][5]));u.hp=0;fx('breach',u);continue;
     }
     u.planIn-=dt;
     if(u.planIn<=0&&u.dist<38)chooseRoute(u);
     const dodge=u.dodge?Math.sin(s.clock*3.1+u.seed)*(u.hit>0?5:2.25):.25*Math.sin(s.clock*1.9+u.seed);
     u.vx+=(u.steer+dodge-u.vx)*Math.min(1,dt*9);
     u.angle+=dt*u.vx/u.dist;
     u.stride+=dt*Math.hypot(speed,u.vx*.54)*1.68*enemyScale/u.r;
     u.x=Math.sin(u.angle)*u.dist;u.z=-Math.cos(u.angle)*u.dist;
     if(!u.fly)for(const b of s.towers){
       const safe=blueprints[b.kind].r+u.r,d=Math.hypot(b.x,b.z);
       if(Math.abs(d-u.dist)>=safe||Math.hypot(u.x-b.x,u.z-b.z)>=safe)continue;
       const centre=Math.atan2(b.x,-b.z);
       const tangent=Math.acos(Math.min(1,(d*d+u.dist*u.dist-safe*safe)/(2*d*u.dist)));
       u.angle=centre+(Math.sin(u.angle-centre)<0?-1:1)*tangent;
       u.x=Math.sin(u.angle)*u.dist;u.z=-Math.cos(u.angle)*u.dist;
     }
   }
   for(const b of s.towers)fire(b,dt);
   s.units=s.units.filter(u=>u.hp>0);
   if(s.hp<=0)s.ended='lost';
   else if(s.time>=plan.duration){
     if(s.level<(rules.levels??30)){s.level++;s.spawned=0;s.time-=plan.duration;fx('level',s)}
     else if(!s.units.length)s.ended='won';
   }
 }
 return {s,tick,hit,place,sell,upgrade,upgradePrice,canBuild,buyAmmo,useRound,emergency};
}
if(typeof module!=='undefined')module.exports={battle,wavePlan,blueprints,breeds,statsFor,supplies,payout,summit,buildLimit,capacity};
