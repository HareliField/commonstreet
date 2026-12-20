// The game accepts only these bounded settings, never executable code from a shared link.
const HillRules=(()=>{
 const fields={
   levels:['Levels',1,30,30],seconds:['Seconds per level',20,60,40],
   pace:['Enemy speed (%)',60,180,100],crowd:['Wave size (%)',50,150,100],
   health:['Hill health',10,250,100],coins:['Starting coins',0,1000,0],
   carbine:['Carbine rounds',1,300,72],rifle:['Sniper rounds',0,60,12],
   towers:['Tower limit',1,9,9],scarf:['Scarf',0,4,0]
 };
 const colors=[['Red',0xd42014],['Blue',0x245cca],['Green',0x149664],['Gold',0xffb523],['Purple',0x8e44d9]];
 const defaults=Object.freeze(Object.fromEntries(Object.entries(fields).map(([key,row])=>[key,row[3]])));
 function clean(value){
   if(typeof value?.name!=='string'||!value.name.trim()||value.name.length>60||!value.rules)return null;
   const rules={};
   for(const [key,[,min,max]] of Object.entries(fields)){
     const n=value.rules[key];
     if(!Number.isInteger(n)||n<min||n>max)return null;
     rules[key]=n;
   }
   return {name:value.name.trim(),rules};
 }
 function encode(value){return encodeURIComponent(JSON.stringify(clean(value)))}
 function decode(text){
   if(text.length>3000)return null;
   try{return clean(JSON.parse(decodeURIComponent(text)))}catch{return null}
 }
 return {fields,colors,defaults,clean,encode,decode};
})();
if(typeof module!=='undefined')module.exports=HillRules;
