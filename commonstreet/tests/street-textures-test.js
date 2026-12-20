const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const THREE=require('../lib/three.min.js'),crypto=require('node:crypto');
const source=fs.readFileSync(path.join(__dirname,'../js/city-textures.js'),'utf8');
function setup(bench){
 const document={createElement:()=>({getContext:()=>({drawImage(){}})})};
 const ctx=vm.createContext({THREE,document,crypto:crypto.webcrypto,qp:new URLSearchParams('district=verve&bench='+bench),
  QUALITY:{level:2},renderer:{extensions:{has:s=>s.endsWith('s3tc')},capabilities:{maxTextureSize:8192}}});
 vm.runInContext(source,ctx);return ctx;
}
async function test(){
 const ctx=setup('after'),api=ctx.CityTextures;
 const image={width:2048,height:1024};
 assert.equal(setup('before').CityTextures.fit(image),image);
 const parser={loadTextureImage:async()=>new THREE.Texture(image),json:{textures:[{}]},associations:new Map()};
 api.attach({register:fn=>fn(parser)});
 const native=await parser.loadTextureImage(0,{});
 assert.equal(native.image.width,512);assert.equal(native.image.height,256);
 assert.equal(api.sourcePixels(native.image),2048*1024);
 assert.equal(api.fit(native.image),native.image);
 assert.equal(image.width,2048);
 const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
 const src=Buffer.from('sample'),blocks=Buffer.alloc(48);
 let count=0;
 ctx.fetch=async path=>({ok:true,json:async()=>({[sha(src)]:[4,4,sha(blocks),1024,1024]}),
  arrayBuffer:async()=>{count++;return blocks.buffer;}});
 parser.getDependency=async()=>src;
 await api.prepare({headers:new Set(['X-Commonstreet-512'])});
 const t=await parser.loadTextureImage(0,{bufferView:0});
 assert.equal(t.format,THREE.RGBA_S3TC_DXT5_Format);
 assert.equal(t.mipmaps.length,3);assert.equal(count,1);
 assert.equal(api.sourcePixels(t.image),1024**2);
 console.log('Uncached import, 512 limit, source preservation, baseline and DXT5 passed.');
}
test().catch(e=>{console.error(e);process.exitCode=1;});

// The fallback uses the exact bytes after the game's ordinary canvas resize.
// Never reduce an active metalness channel or a supported compressed map.
{
 const ctx=setup('after'),api=ctx.CityTextures;
 ctx.renderer.capabilities.isWebGL2=true;
 const data=new Uint8ClampedArray([20,37,91,255,10,231,59,255]);
 const texture=new THREE.Texture({width:2,height:1,getContext:()=>({getImageData:()=>({data})})});
 texture.flipY=false;
 const m=new THREE.MeshStandardMaterial({roughnessMap:texture,metalnessMap:texture,metalness:.5});
 api.packRoughness(m);assert.equal(m.roughnessMap,texture);
 m.metalness=0;api.packRoughness(m);
 assert.deepEqual([...m.roughnessMap.image.data],[37,231]);
 assert.equal(m.roughnessMap.format,THREE.RedFormat);
 assert.equal(m.roughnessMap.flipY,false);
 assert.equal(m.roughnessMap.generateMipmaps,texture.generateMipmaps);
 assert.equal(m.metalnessMap,null);assert.equal(api.stats().baseBytesSaved,6);
 texture.isCompressedTexture=true;m.roughnessMap=m.metalnessMap=texture;
 api.packRoughness(m);assert.equal(m.roughnessMap,texture);
}

{
 const ctx=setup('after');
 ctx.renderer.capabilities.isWebGL2=true;
 const img={width:512,height:512};
 const data=new Uint8ClampedArray(512*512*4);data[1]=79;data[data.length-3]=203;
 let draws=0;
 ctx.document.createElement=()=>({getContext:()=>({
  drawImage(input){assert.equal(input,img);draws++;},getImageData:()=>({data})
 })});
 const t=new THREE.Texture(img),m={roughnessMap:t,metalnessMap:t,metalness:0};
 ctx.CityTextures.packRoughness(m);
 assert.equal(draws,1);
 assert.equal(m.roughnessMap.image.data[0],79);
 assert.equal(m.roughnessMap.image.data.at(-1),203);
}
