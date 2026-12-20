const assert=require('node:assert/strict');
const {battle,wavePlan,blueprints,breeds,supplies,payout,summit}=require('./waves.js');
function random(seed){return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)}
const {turnStep,holdTurn,advanceLens,heldZoom,pinLens}=require('./controls.js');
for(const hz of [24,30,60,120]){
 const lens={stops:0,velocity:0,factor:1,travel:0,mask:0};
 for(const goal of [4,8,4,1]){
   const before=lens.factor;
   for(let i=0;i<hz;i++){
     const prev=lens.factor;
     advanceLens(lens,goal,1/hz);
     assert((goal-prev)*(goal-lens.factor)>=0);
     assert(Math.abs(lens.factor-goal)<=Math.abs(prev-goal));
     if(!i)assert(lens.factor!==goal&&lens.factor!==before);
   }
   assert.equal(lens.factor,goal);
 }
 advanceLens(lens,4,.12);
 const halfway=lens.factor;
 assert(halfway>1&&halfway<4&&lens.mask>0&&lens.mask<1);
 advanceLens(lens,1,0);assert.equal(lens.factor,halfway);
 for(let i=0;i<hz;i++)advanceLens(lens,1,1/hz);
 assert.equal(lens.factor,1);
 for(const stop of [1.02,1.25,2.743,3.333,4.8,6.89,7.99,8,1]){
   pinLens(lens,stop);
   for(let i=0;i<hz*2;i++)advanceLens(lens,stop,1/hz);
   assert.equal(lens.factor,stop);assert.equal(lens.mask,stop>1?1:0);
 }
 const partial=heldZoom(1,1,1.121);
 assert(Math.abs(partial-6.355)<1e-10);
 assert.equal(heldZoom(1,1,10),8);assert.equal(heldZoom(8,-1,10),1);
 assert(heldZoom(partial,-1,.25)<partial);

}
for(const dir of [-1,1])for(const zoom of [1,4,8]){
 assert.equal(holdTurn(dir,0,.08,zoom),0*dir);
 for(const hz of [24,30,60,120]){
   let total=turnStep(dir,zoom);
   for(let i=0;i<hz;i++)total+=holdTurn(dir,i/hz,1/hz,zoom);
   assert(Math.abs(total*180/Math.PI-dir*(4+.87*96)/zoom)<1e-6);
 }
}
const first=battle(random(1));first.tick(0);
assert.equal(first.s.level,1);
assert.equal(first.s.units.length,3);
assert.equal(first.s.cash,0);
assert(!first.place(0,3,-4));
assert(!first.buyAmmo(0));
assert.deepEqual(first.s.ammo,[72,12]);
for(const gun of [0,1]){
 const rounds=first.s.ammo[gun];
 for(let i=0;i<rounds;i++)assert(first.useRound(gun));
 assert(!first.useRound(gun));
}
assert(first.emergency());assert(!first.emergency());assert.equal(first.s.hp,90);
for(const u of first.s.units){
 assert(u.dist>=49);
 const before=first.s.cash;
 first.hit(u,99);first.hit(u,99);
 assert.equal(first.s.cash-before,breeds[u.type][2]);
}
first.tick(.016);assert.equal(first.s.units.length,0);
for(const i of [0,1]){
 const b=supplies[i];first.s.cash=b.price;
 const before=first.s.ammo[i];assert(first.buyAmmo(i));assert.equal(first.s.cash,0);
 assert.equal(first.s.ammo[i],before+b.rounds);
}
for(let i=0;i<breeds.length;i++){
 assert(payout(i,30)<payout(i,1));
 for(let l=2;l<=30;l++)assert(payout(i,l)<=payout(i,l-1));
}
for(let l=2;l<=30;l++)assert(wavePlan(l).count>wavePlan(l-1).count);
for(let kind=0;kind<5;kind++)for(let branch=0;branch<2;branch++){
 const b=battle(random(kind+1));b.s.cash=5000;
 assert(b.place(kind,0,6));assert(!b.place(kind,0,6));
 assert(!b.canBuild(kind,0,0));assert(!b.canBuild(kind,0,16));
 const tower=b.s.towers[0];
 assert(b.place(kind,5,0,tower));
 for(let i=0;i<3;i++){
   const price=b.upgradePrice(tower,branch),before=b.s.cash;
   const previous=tower.stats;
   assert(b.upgrade(tower,branch));assert.equal(b.s.cash,before-price);
   assert.notDeepEqual(previous,tower.stats);
   assert(!b.upgrade(tower,1-branch));
 }
 assert(!b.upgrade(tower,branch));b.sell(tower);const paid=b.s.cash;
 b.sell(tower);assert.equal(paid,b.s.cash);
}
const unattended=battle(random(11));
for(let n=0;n<7000;n++)unattended.tick(1/30);
assert.equal(unattended.s.ended,'lost');
const layer=battle(()=>.9);layer.tick(0);
const runner=layer.s.units[0];assert.equal(runner.layer,1);
layer.hit(runner,1);assert.equal(runner.color,breeds[0][0]);
runner.dist=summit+.03;runner.angle=Math.PI;layer.tick(.02);
assert.equal(layer.s.hp,96);
const radial=battle(random(13));radial.s.level=24;const sectors=new Set();
for(let j=0;j<1200;j++){
 radial.tick(1/30);
 for(const u of radial.s.units){
   sectors.add(Math.floor((u.angle+Math.PI*2)%(Math.PI*2)/(Math.PI/4)));
   assert(Math.abs(Math.hypot(u.x,u.z)-u.dist)<1e-6);
   radial.hit(u,1000);
 }
}
assert.equal(sectors.size,8);
// Use the same ammo, cooldown, tower and budget rules as a player, with perfect targeting.
const layout=[0,2,0,3,4,2,1,4,0],branches=[0,1,1,1,0,0,1,1,0];
function simulate(seed,delay,log=false){
 let g=battle(random(seed)),s=g.s;
 let next=0,shots=0,peak=0,level=0,breaches=0;
 for(let t=0;!s.ended&&t<1290;t+=1/30){
   if(level!==s.level){
     level=s.level;
     if(log)console.log(level,s.hp,s.cash,s.kills,s.towers.map(t=>t.rank).join(''));
   }
   if(s.ammo[0]===0)g.buyAmmo(0);
   if(s.ammo[1]===0)g.buyAmmo(1);
   if(s.cash>40){
     let k=s.towers.length;
     const upgrade=s.towers.findIndex((b,i)=>b.rank<(k<3?1:k<5?2:k<7?3:4));
     if(upgrade>=0){
       const b=s.towers[upgrade];
       if(g.upgradePrice(b,branches[upgrade])+40<=s.cash)g.upgrade(b,branches[upgrade]);
     }else if(k<9&&s.cash>=40+blueprints[layout[k]].price){
       const a=k*2.4;g.place(layout[k],Math.sin(a)*4.7,Math.cos(a)*4.7)
     }
   }
   if(t>=next&&s.units.length){
     const u=s.units.reduce((a,b)=>a.dist<b.dist?a:b);
     const sniper=u.hp>4&&s.ammo[1];
     if(g.useRound(sniper?1:0)){g.hit(u,supplies[sniper?1:0].damage);shots++}
     next=t+delay+(sniper?.48:0);
   }
   g.tick(1/30);peak=Math.max(peak,s.units.length);
 }
 assert.equal(s.ended,"won");assert(s.clock>=1200);assert(s.cash>=0);assert(s.ammo.every(a=>a>=0));
 console.log({seed,delay,level,health:s.hp,peak,shots,kills:s.kills,cash:s.cash,ranks:s.towers.map(t=>t.rank).join('')})
}
for(let seed=1;seed<=3;seed++)simulate(seed,.42);
