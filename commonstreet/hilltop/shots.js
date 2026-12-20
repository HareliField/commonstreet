// Use the same instance matrices and triangles the renderer sees, including
// footfalls and spinning blades. A bounding sphere can reject a miss only.
function makeShotTrace(parts,T){
 const ray=new T.Raycaster(),ndc=new T.Vector2(),contacts=[],walls=[];
 return function trace(camera,x,y,obstacles,maxHits=1){
   if(Math.abs(x)>1||Math.abs(y)>1)return [];
   ray.setFromCamera(ndc.set(x,y),camera);
   ray.near=camera.near;ray.far=camera.far;
   contacts.length=0;walls.length=0;
   ray.intersectObjects(parts,false,contacts);
   if(!contacts.length)return [];
   const hits=[];
   for(const contact of contacts){
     const unit=contact.object.userData.units[contact.instanceId];
     if(!unit||!(unit.hp>0)||hits.some(h=>h.unit===unit))continue;
     hits.push({unit,point:contact.point,distance:contact.distance});
     if(hits.length===maxHits)break;
   }
   if(!hits.length)return hits;
   ray.far=hits[hits.length-1].distance;
   for(const root of obstacles){
     root.updateMatrixWorld(true);
     root.traverseVisible(o=>{if(o.isMesh)o.raycast(ray,walls)});
   }
   for(const wall of walls)ray.far=Math.min(ray.far,wall.distance);
   return hits.filter(h=>h.distance<=ray.far);
 };
}
if(typeof module!=='undefined')module.exports={makeShotTrace};
