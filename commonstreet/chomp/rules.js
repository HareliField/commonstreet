// The game accepts only these bounded settings, never executable code from a shared link.
const ChompRules=(()=>{
 const fields={speed:['Swim speed (%)',70,150,100],dashMs:['Dash recharge (ms)',500,4000,1950]};
 const defaults=Object.freeze(Object.fromEntries(Object.entries(fields).map(([key,row])=>[key,row[3]])));
 function clean(value){
   if(typeof value?.name!=='string'||!value.name.trim()||value.name.length>60||!value.rules||Object.keys(value.rules).length!==Object.keys(fields).length)return null;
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
 return {fields,defaults,clean,encode,decode};
})();
if(typeof module!=='undefined')module.exports=ChompRules;
