/* Traced schematic from the supplied survey map: two main axes, two west branches and their connecting alley.
   The drawing is not georeferenced; coordinates and walking estimates remain illustrative. */
const StreetMap = (() => {
 const roads=[
  [[275,92],[273,158],[275,220],[285,265],[300,310],[308,350],[302,410],[310,480],[312,555],[311.625,585],[311,635],[310.8,655],[310,735]],
  [[60,288],[120,288],[205,296],[300,310],[395,309],[505,317],[610,326],[680,340]],
  [[85,575],[145,585],[225,585],[311.625,585]],
  [[80,655],[145,652],[225,652],[310.8,655]],
  [[162.5,585],[162.5,652]]
 ];
 const roadNames=['中山南北街','中山东西街','春景街（西侧支巷一）','西侧支巷二','支巷间连接巷'];
 const catalog=typeof module!=='undefined'?require('./places.js'):placeCatalog;
 const simulatedPositions=[[300,310],[308,350],[302,410],[310,480],[312,555],[311.625,585],[225,585],[145,585],[225,585],[311.625,585],[311,635],[310.8,655],[225,652],[145,652],[225,652],[310.8,655],[310,735]];
 const entrances={...Object.fromEntries(catalog.map(s=>[s.id,s.entrance])),south:[310,735],north:[275,92],east:[680,340],...Object.fromEntries(simulatedPositions.map((p,i)=>['loc'+i,p]))};
 const segments=roads.flatMap(road=>road.slice(1).map((p,i)=>[road[i],p]));
 const key=p=>p.map(n=>+n.toFixed(6)).join(','),length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const cross=(a,b)=>a[0]*b[1]-a[1]*b[0],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
 const on=(p,a,b)=>Math.abs(cross(sub(p,a),sub(b,a)))<1e-4*length(a,b)&&p[0]>=Math.min(a[0],b[0])-1e-4&&p[0]<=Math.max(a[0],b[0])+1e-4&&p[1]>=Math.min(a[1],b[1])-1e-4&&p[1]<=Math.max(a[1],b[1])+1e-4;
 const points=[...Object.values(entrances),...roads.flat()];
 segments.forEach(([a,b],i)=>segments.slice(i+1).forEach(([c,d])=>{const r=sub(b,a),s=sub(d,c),denom=cross(r,s);if(Math.abs(denom)<1e-8)return;const t=cross(sub(c,a),s)/denom,u=cross(sub(c,a),r)/denom;if(t>=0&&t<=1&&u>=0&&u<=1)points.push([a[0]+t*r[0],a[1]+t*r[1]])}));
 const nodes=new Map(points.map(p=>[key(p),{point:p,edges:new Map()}]));
 segments.forEach(([a,b])=>{
  const line=[...nodes.values()].filter(n=>on(n.point,a,b)).sort((u,v)=>length(a,u.point)-length(a,v.point));
  line.slice(1).forEach((n,i)=>{const prev=line[i],distance=length(n.point,prev.point)*1.5;prev.edges.set(key(n.point),distance);n.edges.set(key(prev.point),distance)});
 });
 const nodeKeys=[...nodes.keys()];
 const nodeIndices=new Map(nodeKeys.map((k,i)=>[k,i]));
 const entranceIndices=new Map(Object.entries(entrances).map(([id,point])=>[id,nodeIndices.get(key(point))]));
 const indexedNodes=nodeKeys.map(k=>{
  const node=nodes.get(k);
  return {point:node.point,edges:[...node.edges].map(([next,weight])=>[nodeIndices.get(next),weight])};
 });
 // Reuse street vertices for simulated positions. The coordinate key is stable
 // across reloads and does not add any stops or change the surveyed paths.
 const locationAt=point=>'loc@'+key(point);
 indexedNodes.forEach(({point},i)=>entranceIndices.set(locationAt(point),i));
 const pointFor=id=>indexedNodes[entranceIndices.get(id)]?.point;
 function areaAt(id){
  const point=pointFor(id);
  if(!point)return '';
  const [x,y]=point;
  for(const [gate,label] of [['south','南门'],['east','东门'],['north','北门'],['loc0','中山东西街路口']]){
   if(length(point,entrances[gate])<.001)return label;
  }
  const street=roads.findIndex(line=>line.some((p,i)=>i&&on(point,line[i-1],p)));
  return [y<310?'中山北街':'中山南街',x<300?'中山西街':'中山东街','春景街','西侧支巷二','连接小巷'][street]||'南头古城';
 }
 const pathCache=new Map();
 const originCache=new Map();

 function indexOf(id){
  const index=entranceIndices.get(id);
  if(index===undefined)throw new Error('Unknown schematic stop');
  return index;
 }

 // One traversal per origin serves every distance lookup and any later line drawing.
 function fromOrigin(start){
  if(originCache.has(start))return originCache.get(start);
  const count=indexedNodes.length;
  const distances=new Float64Array(count).fill(Infinity);
  const previous=new Int32Array(count).fill(-1);
  const visited=new Uint8Array(count);
  distances[start]=0;
  for(let step=0;step<count;step++){
   let current=-1,nearest=Infinity;
   for(let index=0;index<count;index++){
    if(!visited[index]&&distances[index]<nearest){
     current=index;
     nearest=distances[index];
    }
   }
   if(current===-1)break;
   visited[current]=1;
   for(const [next,weight] of indexedNodes[current].edges){
    const trial=nearest+weight;
    if(trial<distances[next]){
     distances[next]=trial;
     previous[next]=current;
    }
   }
  }
  const result={distances,previous};
  originCache.set(start,result);
  return result;
 }

 function distance(from='south',to='south'){
  const metres=fromOrigin(indexOf(from)).distances[indexOf(to)];
  if(!Number.isFinite(metres))throw new Error('Disconnected schematic street: '+from+' → '+to);
  return metres;
 }

 function between(from='south',to='south'){
  const cacheKey=from+'>'+to;
  if(pathCache.has(cacheKey))return pathCache.get(cacheKey);
  const start=indexOf(from),end=indexOf(to);
  const {distances,previous}=fromOrigin(start);
  if(!Number.isFinite(distances[end]))throw new Error('Disconnected schematic street: '+from+' → '+to);
  const points=[];
  for(let cursor=end;cursor!==-1;cursor=previous[cursor])points.push(indexedNodes[cursor].point);
  const result={points:points.reverse(),distance:distances[end]};
  pathCache.set(cacheKey,result);
  return result;
 }
 function geometry(ids,origin='south',end=null){let previous=origin;const legs=ids.map(id=>{const leg={id,...between(previous,id)};previous=id;return leg});if(end&&end!==previous)legs.push({id:end,terminal:true,...between(previous,end)});return legs}
 return {roads,roadNames,entrances,between,distance,geometry,simulatedPositions,metresPerUnit:1.5,pointFor,locationAt,areaAt};
})();
if(typeof module!=='undefined')module.exports=StreetMap;
