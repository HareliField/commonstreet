// Keep the complete workshop bake intact. Rebuild the city subset after rebaking.
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const base=path.resolve(__dirname,'../..');
const file=fs.readFileSync(path.join(base,'assets/residents/coastal-player/fabric.bin'));
const start=4+file.readUInt32LE(0), source=file.subarray(start);
const old=JSON.parse(file.toString('utf8',4,start));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(old.version,2);
assert.equal(old.dataBytes,source.length);
assert.equal(old.sha256,sha(fs.readFileSync(path.join(base,'assets/residents/coastal-player/player.glb'))));
const meta=structuredClone(old);
const clips=['idle','walk','run','agree'];
const indices=clips.flatMap(k=>Array.from({length:old.clips[k][1]},(_,i)=>old.clips[k][0]+i));
meta.clips={};let n=0;
for(const k of clips){const count=old.clips[k][1];meta.clips[k]=[n,count];n+=count;}
let offset=0;
const chunks=[];
function append(from,len){
 const chunk=source.subarray(from,from+len);assert.equal(chunk.length,len);
 chunks.push(chunk);offset+=len;
}
for(const [name,[at,count]] of Object.entries(old.parts)){
 meta.parts[name][0]=offset/2;
 for(const i of indices)append(at*2+i*count*6,count*6);
}
for(const [key,stride] of [['ground',4],['matrices',81*16*4],['eyelids',4]]){
 meta[key]=offset;assert.equal(offset%4,0);
 for(const i of indices)append(old[key]+i*stride,stride);
}
for(const [key,corrections] of Object.entries(old.wrap))for(const [name,at] of Object.entries(corrections)){
 meta.wrap[key][name]=offset/2;append(at*2,old.parts[name][1]*6);
}
meta.dataBytes=offset;
const json=JSON.stringify(meta),len=Math.ceil(Buffer.byteLength(json)/4)*4;
const header=Buffer.alloc(len+4,32);header.writeUInt32LE(len,0);header.write(json,4);
const pack=Buffer.concat([header,...chunks]);

const target=path.join(base,'assets/residents/coastal-player/gameplay.bin');
if(process.argv.includes('--check'))assert(pack.equals(fs.readFileSync(target)));
else fs.writeFileSync(target,pack);
console.log('Gameplay fabric',pack.length,'bytes. Pin this SHA-256 in player-wardrobe.js',sha(pack));
