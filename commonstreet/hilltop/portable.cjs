// Build a standalone, local HTML release with the model viewer. No dependency install.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
function data(file,type){
 return 'data:image/'+type+';base64,'+fs.readFileSync(path.join(__dirname,file)).toString('base64');
}
const game=read('index.html'),studio=read('models.html');
const body=html=>html.split('<body')[1].replace(/^[^>]*>/,'').split('<script')[0];
const js=Array.from(game.matchAll(/<script src="([^"]+)"/g),match=>match[1]).slice(0,-1);
let out=game.split('<link rel="stylesheet"')[0]+'<style>'+read('game.css')+'</style></head><body data-mode="home">';
const viewer=studio.match(/<style>([\s\S]+?)<\/style>/)[0]+body(studio).replace("location.href='./'","location.search='?play'");
const play=body(game).replace("location.href='models.html'","location.search='?models'").replace('src="badge.svg"','src="'+data('badge.svg','svg+xml')+'"');
out+='<script>const modelStudio=location.search==="?models";document.body.innerHTML=modelStudio?'+JSON.stringify(viewer)+':'+JSON.stringify(play)+';</script>';
for(const file of js){
 let src=read(file);
 if(file==='studio.js'){
   for(const [p,t] of [['hills.jpg','jpeg'],['meadow.jpg','jpeg'],['../tex/grass_d.webp','webp'],['../tex/hq-carpet_d.webp','webp']]){
     src=src.replace("'"+p+"'","'"+data(p,t)+"'");
   }
 }
 out+='<script>'+src+'</script>';
}
out+='<script>if(modelStudio){\n'+read('models.js').replace("location.href='./'","location.search='?play'")+'\n}else{\n'+read('game.js')+'\n}</script></body></html>';
if(!process.argv[2])throw new Error('Specify the output HTML filename');
fs.writeFileSync(process.argv[2],out);
