/* Playback uses the very same ordered street vertices as the navy route.
   Its cursor is local to the open itinerary, never a real check-in. */
const RouteWalk=(()=>{
 const streets=typeof module!=='undefined'?require('./street-network.js'):StreetMap;
 const anchor=streets.locationAt;
 function sync(origin,ids,exit,visited=[],previous=null){
  const signature=JSON.stringify([origin,ids,exit,visited]);
  if(previous?.signature===signature)return previous;
  const legs=streets.geometry(ids,origin,exit);
  if(!legs.length)legs.push({id:exit,terminal:true,...streets.between(origin,exit)});
  const passed=previous?.origin===origin?previous.passed.filter(id=>ids.includes(id)&&!visited.includes(id)):[];
  let index=legs.findIndex(leg=>leg.terminal||(!passed.includes(leg.id)&&!visited.includes(leg.id)));
  if(index<0)index=legs.length-1;
  const leg=legs[index];
  // A skip or a new shop can change the next turn. Resume on the shared
  // section of the new line, never cut diagonally through a block.
  let offset=0;
  if(previous?.origin===origin){
   const old=previous.legs[previous.index];
   const oldPoints=new Set(old.points.slice(0,previous.offset+1).map(anchor));
   offset=Math.max(0,leg.points.findLastIndex(point=>oldPoints.has(anchor(point))));
   if(old.id!==leg.id&&visited.includes(old.id))offset=0;
  }
  return {signature,origin,legs,index,offset,anchor:anchor(leg.points[offset]),passed};
 }
 const arrived=walk=>walk.offset===walk.legs[walk.index].points.length-1;
 const complete=walk=>walk.legs[walk.index].terminal&&arrived(walk);
 function advance(walk){
  if(complete(walk))return [];
  if(arrived(walk)){
   walk.passed.push(walk.legs[walk.index].id);
   walk.index++;
   walk.offset=0;
  }
  const {points}=walk.legs[walk.index],start=walk.offset;
  let metres=0;
  // A tap is approximately a minute of walking. Stop at each destination,
  // and keep all intervening corners for the animation.
  while(walk.offset<points.length-1){
   const a=points[walk.offset],b=points[walk.offset+1];
   const step=Math.hypot(a[0]-b[0],a[1]-b[1])*streets.metresPerUnit;
   if(metres>0&&metres+step>65)break;
   metres+=step;
   walk.offset++;
  }
  walk.anchor=anchor(points[walk.offset]);
  return points.slice(start,walk.offset+1);
 }
 return {sync,advance,arrived,complete};
})();
if(typeof module!=='undefined')module.exports=RouteWalk;
