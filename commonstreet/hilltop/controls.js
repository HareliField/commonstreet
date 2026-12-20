// Integrate turn distance by elapsed time, independent of keyboard repeat and screen refresh.
function turnStep(direction,zoom=1){return direction*4*Math.PI/180/zoom}
function holdTurn(direction,elapsed,dt,zoom=1){
 const duration=t=>Math.max(0,t-.13);
 return direction*(duration(elapsed+dt)-duration(elapsed))*96*Math.PI/180/zoom;
}

// Smoothly ramp to 5 magnification units per second. Using absolute key
// duration keeps the same zoom speed regardless of frame rate or OS key repeat.
function heldZoom(start,direction,seconds){
 const t=Math.max(0,seconds),ramp=.10;
 const distance=5*(t<ramp?t*t/(2*ramp):t-ramp/2);
 return Math.min(8,Math.max(1,start+direction*distance));
}
function pinLens(lens,value){
 lens.factor=Math.min(8,Math.max(1,value));
 lens.stops=Math.log2(lens.factor);
 lens.velocity=0;
}
// Manual input controls magnification directly. The shoulder-to-eye movement
// finishes independently, so no intermediate zoom leaves a half-drawn reticle.
function advanceLens(lens,goal,dt,reduced=false,scoped=goal>1){
 const target=Math.log2(goal),omega=reduced?50:23;
 const decay=Math.exp(-omega*dt);
 if(lens.stops!==target||lens.velocity!==0){
   const displacement=lens.stops-target;
   const slope=lens.velocity+omega*displacement;
   lens.stops=target+(displacement+slope*dt)*decay;
   lens.velocity=(lens.velocity-omega*slope*dt)*decay;
   lens.factor=2**lens.stops;
   if(Math.abs(lens.stops-target)<.001&&Math.abs(lens.velocity)<.016)pinLens(lens,goal);
 }
 const end=Number(scoped),delta=lens.travel-end,velocity=lens.travelSpeed||0;
 const slope=velocity+omega*delta;
 lens.travel=end+(delta+slope*dt)*decay;
 lens.travelSpeed=(velocity-omega*slope*dt)*decay;
 if(Math.abs(lens.travel-end)<.001&&Math.abs(lens.travelSpeed)<.016){
   lens.travel=end;lens.travelSpeed=0;
 }
 const aperture=Math.max(0,Math.min(1,(lens.travel-.25)/.75));
 lens.mask=aperture*aperture*(3-2*aperture);
}
if(typeof module!=='undefined')module.exports={advanceLens,turnStep,holdTurn,heldZoom,pinLens};
