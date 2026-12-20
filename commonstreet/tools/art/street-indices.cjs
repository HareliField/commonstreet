// Generate a pilot pair of distance index buffers. Never modify the bind mesh.
// Uses the pinned meshoptimizer in tools/package-lock.json.
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto');
const assert=require('node:assert/strict');
const dir=path.resolve(__dirname,'../../assets/residents/coastal-cast/street');
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
(async()=>{
 const {MeshoptSimplifier:s}=await import(require.resolve('meshoptimizer'));
 await s.ready;
 for(const number of ['01','23']){
  const file=number+'.glb',bytes=fs.readFileSync(path.join(dir,file));
  assert.equal(sha(bytes),manifest.find(r=>r.file===file).sha256);
  const n=bytes.readUInt32LE(12),doc=JSON.parse(bytes.toString('utf8',20,20+n));
  const p=doc.meshes.find(m=>m.name==='StreetBody').primitives[0];
  function read(id){
   const a=doc.accessors[id],v=doc.bufferViews[a.bufferView];
   assert(!v.byteStride);
   const Type={5123:Uint16Array,5126:Float32Array}[a.componentType];
   return new Type(bytes.buffer,bytes.byteOffset+28+n+(v.byteOffset||0)+(a.byteOffset||0),a.count*({SCALAR:1,VEC3:3,VEC2:2}[a.type]));
  }
  const pos=read(p.attributes.POSITION),index=read(p.indices),uv=read(p.attributes.TEXCOORD_0);
  // Use a subset of existing corners, preserving skin, UV and all morph streams.
  // Penalize variation in UVs and normals and protect the original seam boundaries.
  const normals=read(p.attributes.NORMAL),attrs=new Float32Array(pos.length/3*5);
  for(let i=0;i<pos.length/3;i++){
   attrs.set(normals.subarray(i*3,i*3+3),i*5);
   attrs.set(uv.subarray(i*2,i*2+2),i*5+3);
  }
  const buffers=[];
  for(const triangles of [8000,2000]){
   const [out,error]=s.simplifyWithAttributes(new Uint32Array(index),pos,3,attrs,5,[.025,.025,.025,.08,.08],null,3*triangles,.025,['Permissive','PreserveFolds']);
   assert(out.every(i=>i<pos.length/3&&i<65536));
   const data=Buffer.from(new Uint16Array(out).buffer);
   buffers.push(data);
   console.log(file,index.length/3,'to',out.length/3,'relative error',error);
  }
  const head=Buffer.alloc(36);
  crypto.createHash('sha256').update(pos).update(index).digest().copy(head);
  head.writeUInt32LE(buffers[0].length/2,32);
  const result=Buffer.concat([head,...buffers]),target=path.join(dir,number+'.lod.bin');
  if(process.argv.includes('--check'))assert(fs.readFileSync(target).equals(result));
  else fs.writeFileSync(target,result);
  console.log(number,sha(result));
 }
})().catch(e=>{console.error(e);process.exitCode=1});
