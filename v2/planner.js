/* Six visitor interests. Auxiliary places never enter automatic recommendations. */
const categories=[
 {id:'food',name:'餐饮美食',family:'food',art:'meal'},
 {id:'retail',name:'购物零售',family:'retail',art:'retail'},
 {id:'craft',name:'手作体验',family:'craft',art:'craft'},
 {id:'fashion',name:'服饰旅拍',family:'fashion',art:'fashion'},
 {id:'history',name:'文化古建',family:'history',art:'history'},
 {id:'art',name:'艺术空间',family:'art',art:'art'}
];
const auxiliaryCategories=[{id:'hotel',name:'酒店民宿',family:'hotel',art:'hotel'},{id:'service',name:'公共服务',family:'service',art:'service'}];
const routeProfiles=[
 {id:'short',name:'少走一点',description:'优先安排步行较短的路线',cap:[3,4,6],distanceWeight:.15},
 {id:'rich',name:'多逛一点',description:'按店铺类型短停，多逛几家',cap:[5,8,14],distanceWeight:.025},
 {id:'slow',name:'慢慢体验',description:'留更多时间体验每一站',cap:[2,3,5],distanceWeight:.065}
];
const shops=typeof module!=='undefined'?require('./places.js'):placeCatalog;
const tourPlaces=shops.filter(s=>s.kind==='place');
const streetNetwork=typeof module!=='undefined'?require('./street-network.js'):StreetMap;
const placesById=new Map(shops.map(place=>[place.id,place]));
const findPlace=id=>placesById.get(id);
const isWashroom=s=>s?.kind==='service'&&s.subtags?.includes('洗手间');
function createDirectNavigation(destination,origin){
 if(!isWashroom(findPlace(destination)))throw new Error('Destination is not a washroom');
 if(!origin?.startsWith('loc')||!streetNetwork.pointFor(origin))throw new Error('Current location is required');
 return {navigation:'direct',destination,origin,ids:[destination],progress:{visited:[],skipped:[]}};
}
const profileFor=id=>routeProfiles.find(p=>p.id===id)||routeProfiles[0];
const nearestGates=new Map();
function nearestGate(id){
 if(!nearestGates.has(id))nearestGates.set(id,streetNetwork.distance(id,'north')<streetNetwork.distance(id,'south')?'north':'south');
 return nearestGates.get(id);
}
function endpoint(route={}){
 const last=activeStopIds(route).at(-1);
 return nearestGate(last||route.origin||'south');
}
function isInactiveStop(id,progress){
 return progress?.skipped?.includes(id)||progress?.completedBeforeReroute?.includes(id);
}
function activeStopIds(route){
 const ids=route.ids||[],progress=route.progress;
 return progress?.skipped?.length||progress?.completedBeforeReroute?.length
  ?ids.filter(id=>!isInactiveStop(id,progress))
  :ids.slice();
}
function visitMinutes(s,route={}){
 const d=s.visitDuration;
 if(!d)return s.minutes;
 return route.profile==='rich'?d.min:route.profile==='slow'?d.max:d.typical;
}
function visitTimeLabel(s){const d=s.visitDuration;return `${d&&d.min!==d.max?d.min+'–'+d.max:s.minutes} 分钟`}
function walkingDistance(a,b){return streetNetwork.distance(typeof a==='string'?a:a.id||'south',typeof b==='string'?b:b.id||'south')}
function routeStats(ids,route={}){
 let distance=0,walking=0,visit=0,previous=route.origin||'south';
 for(const id of ids){
  if(isInactiveStop(id,route.progress))continue;
  const leg=streetNetwork.distance(previous,id);
  distance+=leg;
  walking+=Math.ceil(leg/65);
  visit+=visitMinutes(findPlace(id),route);
  previous=id;
 }
 const terminal=streetNetwork.distance(previous,nearestGate(previous));
 distance+=terminal;
 walking+=Math.ceil(terminal/65);
 return {distance,walking,visit,total:walking+visit};
}
function routeOverBudget(route){return route.automaticTime||!Number.isFinite(route.budget)?0:Math.max(0,routeStats(route.ids,route).total-route.budget)}
function pathDistance(places,route){
 let distance=0,previous=route.origin||'south';
 for(const place of places){
  distance+=streetNetwork.distance(previous,place.id);
  previous=place.id;
 }
 return distance+streetNetwork.distance(previous,nearestGate(previous));
}
function orderStops(list,route={},refine=true){
 const unique=[...new Map(list.filter(Boolean).map(s=>[s.id,s])).values()];
 const planned=unique.filter(place=>!isInactiveStop(place.id,route.progress));
 const history=unique.filter(place=>isInactiveStop(place.id,route.progress));
 const first=planned.find(place=>place.id===route.firstStopId);
 const remaining=first?planned.filter(place=>place!==first):planned;
 const start=first?{...route,origin:first.id}:route;
 const ordered=orderUniqueStops(remaining,start,refine);
 return first?[first,...ordered,...history]:[...ordered,...history];
}
function orderUniqueStops(places,route,refine=true){
 const left=[...places],ordered=[];
 let last=route.origin||'south';
 while(left.length){
  let closest=0,nearest=Infinity;
  for(let index=0;index<left.length;index++){
   const distance=streetNetwork.distance(last,left[index].id);
   if(distance<nearest||(distance===nearest&&left[index].id.localeCompare(left[closest].id)<0)){
    closest=index;
    nearest=distance;
   }
  }
  const [stop]=left.splice(closest,1);
  ordered.push(stop);
  last=stop.id;
 }
 // Try reversing short sections to remove backtracking.
 const reverseSection=(start,end)=>{
  for(let i=start,j=end;i<j;i++,j--)[ordered[i],ordered[j]]=[ordered[j],ordered[i]];
 };
 for(let pass=0;refine&&pass<3&&ordered.length<25;pass++){
  let changed=false,best=pathDistance(ordered,route);
  for(let a=0;a<ordered.length-1;a++)for(let b=a+1;b<ordered.length;b++){
   reverseSection(a,b);
   const distance=pathDistance(ordered,route);
   if(distance<best){best=distance;changed=true}
   else reverseSection(a,b);
  }
  if(!changed)break;
 }
 return ordered;
}
function varietyScore(id,seed){let h=Math.imul(seed+1,2654435761);for(const c of id)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)/4294967296}
function missingRouteCategories(route){
 const covered=new Set((route.ids||[]).filter(id=>!route.progress?.skipped?.includes(id)).flatMap(id=>findPlace(id)?.tags||[]));
 return (route.tags||[]).filter(tag=>!covered.has(tag));
}
function coverInterests(required,candidates,route,anchorId,cache){
 const key=JSON.stringify([route.profile,route.origin,route.tags,route.must,anchorId||null]);
 if(cache?.has(key))return cache.get(key).map(findPlace);
 const anchor=candidates.find(s=>s.id===anchorId),initial=[...required,...(anchor?[anchor]:[])];
 // Cover scarce categories first. Keep several possible combinations so a nearby
 // long workshop cannot consume the time needed for the other selected interests.
 const groups=route.tags.map(tag=>({tag,places:candidates.filter(s=>s.tags.includes(tag))})).sort((a,b)=>a.places.length-b.places.length);
 let beam=[{places:initial,stats:routeStats(initial.map(s=>s.id),route)}];
 for(const {tag,places} of groups){
  if(!places.length&&initial.every(s=>!s.tags.includes(tag)))continue;
  const next=new Map();
  for(const entry of beam){
   const choices=entry.places.some(s=>s.tags.includes(tag))?[null]:places;
   for(const s of choices){
    const picked=s?[...entry.places,s]:entry.places,ids=picked.map(s=>s.id).sort(),key=ids.join(',');
    if(next.has(key))continue;
   const ordered=orderUniqueStops(picked,route,false),stats=routeStats(ordered.map(s=>s.id),route);
    next.set(key,{places:ordered,stats,key});
   }
  }
  beam=[...next.values()].sort((a,b)=>a.stats.total-b.stats.total||a.stats.distance-b.stats.distance||a.key.localeCompare(b.key)).slice(0,8);
 }
 const finalists=beam.map(entry=>{const places=orderUniqueStops(entry.places,route);return {places,stats:routeStats(places.map(s=>s.id),route)}})
  .sort((a,b)=>a.stats.total-b.stats.total||a.stats.distance-b.stats.distance);
 const picked=finalists[0]?.places||required;
 cache?.set(key,picked.map(s=>s.id));return picked;
}
function scoreOptionalStops(picked,candidates,route,profile,limit,cache){
 const key=cache&&route.profile+':'+picked.map(place=>place.id).sort().join(',');
 if(cache?.has(key))return cache.get(key);
 const base=routeStats(orderUniqueStops(picked,route).map(s=>s.id),route);
 const covered=new Set(picked.flatMap(s=>s.tags));
 const choices=[];
 if(base.total<=limit){
  for(const s of candidates){
   const ordered=orderUniqueStops([...picked,s],route);
   const stats=routeStats(ordered.map(place=>place.id),route);
   if(stats.total>limit)continue;
   const newCategory=s.tags.filter(t=>route.tags.includes(t)&&!covered.has(t)).length;
   const repeated=picked.filter(p=>p.tags[0]===s.tags[0]).length;
   const repeatedType=picked.filter(p=>p.subtags.some(t=>s.subtags.includes(t))).length;
   const score=newCategory*170-repeated*22-repeatedType*18-(stats.distance-base.distance)*profile.distanceWeight+
    (profile.id==='rich'?20-visitMinutes(s,route)*.9:0);
   choices.push({place:s,score});
  }
 }
 cache?.set(key,choices);
 return choices;
}
function createRoute(selected,must,budget,seed=0,options={}){
 const profile=profileFor(options.profile),origin=options.origin||'south',end='nearest',automaticTime=!Number.isFinite(budget),limit=automaticTime?Infinity:budget;
 const route={ids:[],tags:[...selected].filter(t=>categories.some(c=>c.id===t)),must:[...must].filter(id=>findPlace(id)&&findPlace(id).kind!=='hotel'),budget:automaticTime?null:budget,automaticTime,seed,origin,end,profile:profile.id,savedId:null,progress:{visited:[],skipped:[]}};
 const required=route.must.map(findPlace),eligible=tourPlaces.filter(s=>s.autoRecommend!==false&&!must.has(s.id)&&s.tags.some(t=>selected.has(t)));
 let picked=coverInterests(required,eligible,route,options.anchorId,options.coverageCache);
 if(options.anchorId&&routeStats(picked.map(s=>s.id),route).total>limit){
  const base=coverInterests(required,eligible,route,null,options.coverageCache);
  if(routeStats(base.map(s=>s.id),route).total<routeStats(picked.map(s=>s.id),route).total)picked=base;
 }
 const candidates=eligible.filter(s=>!picked.some(p=>p.id===s.id));
 // Profile caps only limit extra shops; they must never remove category coverage.
 const target=automaticTime?(profile.id==='rich'?Math.max(4,picked.length+2):profile.id==='slow'?Math.max(2,picked.length):picked.length):profile.cap[budget===60?0:budget===120?1:2];
 const cap=Math.max(picked.length,Math.min(target,options.maxStops??Infinity));
 while(candidates.length&&picked.length<cap){
  let best=null,bestScore=-Infinity;
  const choices=scoreOptionalStops(picked,candidates,route,profile,limit,options.expansionCache);
  for(const {place,score} of choices){
   const rankedScore=score+varietyScore(place.id,seed)*20;
   if(rankedScore>bestScore){best=place;bestScore=rankedScore}
  }
  if(!best)break;
  picked.push(best);candidates.splice(candidates.indexOf(best),1);
 }
 route.ids=orderUniqueStops(picked,route).map(s=>s.id);
 route.feasible=!missingRouteCategories(route).length&&routeStats(route.ids,route).total<=limit;
 return route;
}
const routePlaceCount=route=>activeStopIds(route).filter(id=>findPlace(id)?.kind==='place').length;
// Edit one existing itinerary without regenerating its alternatives or reshuffling
// the other stops. Scoring a slot needs only its two adjacent walking legs.
function routeCountOptions(route){
 if(!route||route.navigation==='direct'||route.available===false)return {more:null,less:null};
 const active=activeStopIds(route),tags=route.tags||[],must=route.must||[],progress=route.progress||{};
 const locked=new Set([...must,...(progress.visited||[]),route.firstStopId]);
 const excluded=new Set([...route.ids,...locked,...(progress.skipped||[]),...(progress.completedBeforeReroute||[])]);
 const preferred=new Set(must.flatMap(id=>findPlace(id)?.tags||[]));
 const missing=new Set(missingRouteCategories(route));
 const counts=new Map();
 for(const id of active){
  for(const tag of findPlace(id).tags)counts.set(tag,(counts.get(tag)||0)+1);
 }
 const distance=streetNetwork.distance;
 function detour(prev,id,next){
  // The final shop may change which gate is closer.
  return distance(prev,id)+distance(id,next||nearestGate(id))-distance(prev,next||nearestGate(prev));
 }
 const firstSlot=Math.max(active.indexOf(route.firstStopId),active.findLastIndex(id=>progress.visited?.includes(id)))+1;
 let add=null;
 for(const s of tourPlaces){
  if(s.autoRecommend===false||excluded.has(s.id))continue;
  if(tags.length&&!s.tags.some(tag=>tags.includes(tag)))continue;
  // Fix a missing interest after a manual skip first. For a must-only walk,
  // favour similar shops until there are none left.
  const preferredShop=s.tags.some(tag=>tags.length?missing.has(tag):preferred.has(tag));
  if(add?.preferredShop&&!preferredShop)continue;
  const repeats=counts.get(s.tags[0])||0;
  for(let i=firstSlot;i<=active.length;i++){
   const cost=detour(active[i-1]||route.origin||'south',s.id,active[i]);
   if(!add||preferredShop&&!add.preferredShop||cost<add.cost-1e-6||
      (Math.abs(cost-add.cost)<1e-6&&repeats<add.repeats)){
    add={id:s.id,index:i,cost,preferredShop,repeats};
   }
  }
 }
 let remove=null;
 if(routePlaceCount(route)>1){
  for(let i=active.length-1;i>=0;i--){
   const id=active[i],s=findPlace(id);
   if(locked.has(id)||s.kind!=='place'||s.tags.some(tag=>tags.includes(tag)&&counts.get(tag)===1))continue;
   const saving=detour(active[i-1]||route.origin||'south',id,active[i+1]);
   if(!remove||saving>remove.saving+1e-6)remove={id,saving};
  }
 }
 function adjusted(ids){
  const copy=JSON.parse(JSON.stringify(route));
  Object.assign(copy,{ids,customized:true,dirty:true,comparison:null});
  copy.feasible=!missingRouteCategories(copy).length&&!routeOverBudget(copy);
  return copy;
 }
 let more=null;
 if(add){
  const ids=route.ids.slice();
  const index=add.index<active.length?ids.indexOf(active[add.index]):ids.indexOf(active.at(-1))+1;
  ids.splice(index,0,add.id);
  more=adjusted(ids);
 }
 return {more,less:remove?adjusted(route.ids.filter(id=>id!==remove.id)):null};
}
function createAlternatives(selected,must,budget,seed=0,options={}){
 // Compare real street distances, including the final walk to the nearest gate.
 // Sampling geographically spread anchors finds distinct itineraries without adding detours.
 const origin=options.origin||'south';
 const candidates=tourPlaces.filter(s=>s.autoRecommend!==false&&!must.has(s.id)&&s.tags.some(t=>selected.has(t)));
 const ranked=candidates.map(place=>({place,distance:streetNetwork.distance(origin,place.id)+streetNetwork.distance(place.id,nearestGate(place.id))}))
  .sort((a,b)=>a.distance-b.distance||a.place.id.localeCompare(b.place.id)).map(entry=>entry.place);
 const anchors=new Set();
 for(let i=0;i<9&&ranked.length;i++)anchors.add(ranked[Math.round(i*(ranked.length-1)/8)].id);
 for(const tag of selected){const matching=ranked.filter(s=>s.tags.includes(tag));if(matching.length){anchors.add(matching[0].id);anchors.add(matching.at(-1).id)}}
 const coverageCache=new Map(),expansionCache=new Map();
 const automaticTime=!Number.isFinite(budget);
 const pools=routeProfiles.map((profile,index)=>{
  const unique=new Map(),add=(variant,extra={})=>{
   const r=createRoute(selected,must,budget,seed+index*17+variant*31,{...options,profile:profile.id,...extra,coverageCache,expansionCache});
   if(!r.ids.length)return;const key=[...r.ids].sort().join(',');if(!unique.has(key))unique.set(key,{route:r,stats:routeStats(r.ids,r),count:routePlaceCount(r)});
  };
  const seedVariants=automaticTime&&profile.id==='short'?1:4;
  for(let i=0;i<seedVariants;i++)add(i);
  [...anchors].slice(0,12).forEach((anchorId,i)=>{
   add(i,{anchorId});
   // In automatic mode "short" never adds optional stops, and "slow" adds at most one.
   if(profile.id==='rich'||(automaticTime&&profile.id==='short'))return;
   add(i,{anchorId,maxStops:1});
   if(!automaticTime||(options.maxStops??Infinity)<2)add(i,{anchorId,maxStops:2});
  });
  return [...unique.values()];
 });
 const complete=pools.map(pool=>pool.filter(p=>!missingRouteCategories(p.route).length));
 const valid=complete.map(pool=>pool.filter(p=>p.route.feasible));
 const shorts=valid[0].sort((a,b)=>a.stats.distance-b.stats.distance||b.count-a.count);
 const rich=valid[1].sort((a,b)=>b.count-a.count||a.stats.distance-b.stats.distance);
 const slow=valid[2].sort((a,b)=>b.count-a.count||b.stats.visit-a.stats.visit||a.stats.distance-b.stats.distance);
 for(const a of shorts){
  const b=rich.find(b=>b.stats.distance-a.stats.distance>=600-1e-6&&slow.some(c=>b.count-c.count>=1&&c.stats.distance-a.stats.distance>=600-1e-6));
  if(!b)continue;
  const c=slow.find(c=>b.count-c.count>=1&&c.stats.distance-a.stats.distance>=600-1e-6);
  const comparison={shortSaving:Math.min(b.stats.distance,c.stats.distance)-a.stats.distance,fewerShops:b.count-c.count};
  return [a,b,c].map(p=>({...p.route,available:true,comparison:{...comparison}}));
 }
 // If the quantitative targets are infeasible, keep three complete plans that still
 // prioritize each profile's preferences. Legacy time limits remain visible in stats.
 const bestPool=index=>valid[index].length?valid[index]:complete[index];
 const byDistance=(a,b)=>a.stats.distance-b.stats.distance;
 const visitCount=(a,b)=>b.count-a.count;
 const signatures=new Set();
 function choose(pool,byPriority){
  const ranked=[...pool].sort(byPriority);
  const signature=entry=>[...entry.route.ids].sort().join(',');
  const entry=ranked.find(item=>!signatures.has(signature(item)))||ranked[0];
  if(entry)signatures.add(signature(entry));
  return entry;
 }
 const shortPlan=choose(bestPool(0),byDistance);
 const richPlan=choose(bestPool(1),(a,b)=>visitCount(a,b)||byDistance(a,b));
 const slowPool=bestPool(2);
 const fewerStops=richPlan?slowPool.filter(plan=>plan.count<richPlan.count):[];
 const slowPlan=choose(fewerStops.length?fewerStops:slowPool,(a,b)=>visitCount(a,b)||b.stats.visit-a.stats.visit||byDistance(a,b));
 return [shortPlan,richPlan,slowPlan].map((plan,index)=>{
  if(plan)return {...plan.route,available:true};
  const route=pools[index][0]?.route||createRoute(selected,must,budget,seed,{...options,profile:routeProfiles[index].id,coverageCache});
  const missing=missingRouteCategories(route);
  return {...route,available:false,availabilityReason:missing.length?'coverage':'empty',
   unavailableReason:missing.length?'部分已选类别暂无可推荐地点。':'请先选择兴趣或标记必去地点。'};
 });
}
function replanFromOrigin(route,origin){
 if(!streetNetwork.pointFor(origin))throw new Error('Unknown departure point');
 const {visited,skipped,completedBeforeReroute}=route.progress;
 const progress={visited:[...visited],skipped:[...skipped]};
 if(completedBeforeReroute)progress.completedBeforeReroute=[...completedBeforeReroute];
 const updated={...route,origin,savedId:null,dirty:true,customized:true,comparison:null,tags:[...route.tags],must:[...route.must],progress};
 updated.ids=orderStops(route.ids.map(findPlace),updated).map(s=>s.id);
 return updated;
}
function prioritizeStop(route,id,origin){
 if(findPlace(id)?.kind!=='place')throw new Error('Priority destination must be a shop');
 if(!origin?.startsWith('loc')||!streetNetwork.pointFor(origin))throw new Error('Current location is required');

 const ids=[...new Set([id,...route.ids])];
 // Revisit the requested shop if needed. Other completed or skipped visits remain
 // in the itinerary history but don't add time or backtracking to this new walk.
 const visited=route.progress.visited.filter(stop=>stop!==id);
 const skipped=route.progress.skipped.filter(stop=>stop!==id);
 const updated={
  ...route,ids,origin,firstStopId:id,dirty:true,customized:true,comparison:null,
  tags:[...route.tags],must:[...new Set([...route.must,id])],
  progress:{visited,skipped,completedBeforeReroute:[...visited]}
 };
 updated.ids=orderStops(ids.map(findPlace),updated).map(place=>place.id);
 return updated;
}
function getReplacement(route,id){
 if(route.must.includes(id))return null;const current=findPlace(id);if(!current)return null;
 const limit=route.automaticTime?Infinity:Math.max(route.budget,routeStats(route.ids,route).total);
 const protectedTags=route.tags.filter(tag=>current.tags.includes(tag)&&!route.ids.some(other=>other!==id&&!route.progress?.skipped?.includes(other)&&findPlace(other)?.tags.includes(tag)));
 return tourPlaces.filter(s=>s.autoRecommend!==false&&!route.ids.includes(s.id)&&s.tags[0]===current.tags[0]&&protectedTags.every(tag=>s.tags.includes(tag))).map(s=>{
  const trial=orderStops(route.ids.map(x=>x===id?s:findPlace(x)),route),stats=routeStats(trial.map(p=>p.id),route);return {s,stats};
 }).sort((a,b)=>Math.max(0,a.stats.total-limit)-Math.max(0,b.stats.total-limit)||a.stats.distance-b.stats.distance||a.s.id.localeCompare(b.s.id))[0]?.s||null;
}
if(typeof module!=='undefined')module.exports={categories,auxiliaryCategories,shops,tourPlaces,routeProfiles,endpoint,visitMinutes,visitTimeLabel,routeStats,createRoute,createAlternatives,orderStops,getReplacement,walkingDistance,replanFromOrigin,prioritizeStop,activeStopIds,routePlaceCount,missingRouteCategories,routeOverBudget,isWashroom,createDirectNavigation,routeCountOptions};
