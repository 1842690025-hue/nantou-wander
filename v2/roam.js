/* One map experience, with optional itinerary guidance. All location is simulated. */
const roamWalk=StreetMap.simulatedPositions.map((point,i)=>({point,area:i===0?'中山东西街路口':i>=6&&i<=8?'西侧支巷一':i>=12&&i<=14?'西侧支巷二':i===16?'南城门':'中山南街'}));
const mapZoomLevels=[1,1.4,1.8,2.2,2.6,3.2,4,5,6,7,8,10.5,13,16,18,21,24,27.5,31,34];
const roamState={step:0,zoom:1,follow:false,mode:'free',expanded:false,destination:null,returnMode:null,returnView:null,focusedPlace:null};
const locateIcon=()=>'<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/></g></svg>';
function setMapFollowing(follow){
 const control=$('#roam-center');
 roamState.follow=follow;
 control?.classList.toggle('is-following',follow);
 control?.setAttribute('aria-pressed',String(follow));
}
function mapViewPoint(){
 const scroller=$('#roam-map-scroll'),world=scroller?.querySelector('.map-world');
 if(!world?.offsetWidth||!world.offsetHeight)return [360,400];
 const frame=scroller.getBoundingClientRect(),map=world.getBoundingClientRect();
 return [720*(frame.left+frame.width/2-map.left)/map.width,800*(frame.top+frame.height/2-map.top)/map.height];
}
function centerMapOn(point,follow=false){
 const scroller=$('#roam-map-scroll'),world=scroller?.querySelector('.map-world');
 if(!point||!world?.offsetWidth||!world.offsetHeight)return;
 const frame=scroller.getBoundingClientRect(),map=world.getBoundingClientRect();
 scroller.scrollTo({
  left:scroller.scrollLeft+map.left+point[0]/720*map.width-frame.left-frame.width/2,
  top:scroller.scrollTop+map.top+point[1]/800*map.height-frame.top-frame.height/2,
  behavior:'instant'
 });
 setMapFollowing(follow);
}
function centerRoamPosition(zoomIn=false){
 if(zoomIn&&roamState.zoom<2.2){roamState.zoom=2.2;applyMapZoomState();}
 roamState.focusedPlace=null;
 indicateMapPlace();
 centerMapOn(StreetMap.pointFor(locationAnchor()),true);
}
// Keep simulated motion separate from real visits and saved progress.
function syncJourneyWalk(){
 if(roamState.mode!=='custom')return;
 const route=state.route;
 const previous=roamState.walkRoute===route?roamState.walk:null;
 roamState.walk=RouteWalk.sync(route.origin,activeStopIds(route),endpoint(route),route.progress.visited,previous);
 roamState.walkRoute=route;
}
function animateWalk(points){
 const marker=$('#roam-position');
 if(!marker||!marker.animate||document.hidden||points.length<2||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const lengths=[0];
 for(let i=1;i<points.length;i++){
  const [x,y]=points[i-1];
  lengths.push(lengths[i-1]+Math.hypot(points[i][0]-x,points[i][1]-y));
 }
 const total=lengths.at(-1);
 if(!total)return;
 // One keyframe per corner, with timing proportional to the street length.
 const frames=points.map(([x,y],i)=>({left:x/7.2+'%',top:y/8+'%',offset:lengths[i]/total}));
 marker.getAnimations().forEach(a=>a.cancel());
 const duration=Math.max(210,Math.min(660,total*11));
 const motion=marker.animate(frames,{duration,easing:'ease-in-out'});
 // A backgrounded WebView can freeze its animation clock. The underlying
 // layout already has the destination, so don't leave a stale frame over it.
 setTimeout(()=>motion.cancel(),duration+90);
}
function simulateWalk(){
 let trail=[];
 if(roamState.mode==='free'){
  roamState.step=(roamState.step+1)%roamWalk.length;
  if(roamState.zoom>1&&$('#roam-dialog').classList.contains('is-panorama'))setMapFollowing(true);
 }else{
  if(roamState.mode==='custom'){
   syncJourneyWalk();
   trail=RouteWalk.advance(roamState.walk);
  }else{
   const leg=RouteWalk.sync(locationAnchor(),[],roamState.destination);
   trail=RouteWalk.advance(leg);
   roamState.directPosition=leg.anchor;
  }
  if(roamState.zoom>1)setMapFollowing(true);
 }
 if(roamState.mode==='direct')refreshJourneyMap();
 else {updateRoamPosition();syncMapLabels();}
 animateWalk(trail);
 updateSelection();
 $('#roam-dialog [data-roam-action="walk"]')?.focus({preventScroll:true});
}
function activeMapRoute(){
 if(roamState.mode==='direct'&&roamState.destination)return createDirectNavigation(roamState.destination,locationAnchor());
 const route=state.route;
 if(!route||roamState.mode!=='custom')return null;
 return {...route,ids:activeStopIds(route),numbering:Object.fromEntries(route.ids.map((id,i)=>[id,i+1]))};
}
function placePositionMarker(){const world=$('#roam-map-scroll .map-world');world.insertAdjacentHTML('beforeend','<div id="roam-position" class="roam-position" role="img"><span class="roam-accuracy"></span><span class="roam-direction"></span><span class="roam-blue-dot"></span><b>我在这里</b></div>');}
function updateRoamPosition(){
 const anchor=locationAnchor(),[x,y]=StreetMap.pointFor(anchor),area=StreetMap.areaAt(anchor);
 const marker=$('#roam-position');if(!marker)return;
 marker.style.left=x/7.2+'%';marker.style.top=y/8+'%';
 marker.setAttribute('aria-label','我的模拟位置：'+area);
 $('#roam-area').textContent=area;
 $('#roam-position-status').textContent='模拟定位 · '+area;
 const walk=roamState.mode==='custom'?roamState.walk:null;
 const here=walk&&RouteWalk.arrived(walk)?walk.legs[walk.index]:null;
 const final=here?.terminal;
 marker.querySelector('b').textContent=here?(final?'已到'+placeLabel(here.id):'抵达第 '+(state.route.ids.indexOf(here.id)+1)+' 站'):
  walk&&walk.index===0&&walk.offset===0?'从'+(walk.origin.startsWith('loc')?'这里':placeLabel(walk.origin))+'出发':'我在这里';
 const ahead=walk?walk.legs[walk.index].points[walk.offset+1]||walk.legs[walk.index+1]?.points[1]:
  roamState.mode==='direct'?StreetMap.between(anchor,roamState.destination).points[1]:null;
 const direction=marker.querySelector('.roam-direction');
 direction.hidden=roamState.mode!=='free'&&!ahead;
 if(ahead)direction.style.transform='translateX(-50%) rotate('+Math.atan2(ahead[0]-x,y-ahead[1])+'rad)';
 marker.classList.toggle('at-edge',y>710);
 marker.classList.toggle('at-east',x>637);
 marker.classList.toggle('at-west',x<83);
 if(roamState.mode==='free'){
 const nearby=[...tourPlaces].sort((a,b)=>walkingDistance(locationAnchor(),a.id)-walkingDistance(locationAnchor(),b.id)).slice(0,2);
 $('#roam-nearby').innerHTML=nearby.map(s=>`<button data-detail="${s.id}">${mapIcon(s.tags[0])}<span>${s.name}</span><span>›</span></button>`).join('');
 }else if(roamState.mode==='direct')renderDirectPanel();else renderJourneyPanel();if(roamState.follow)centerRoamPosition();
}
function applyMapZoomState(){
 const scroller=$('#roam-map-scroll'),world=scroller.querySelector('.map-world');
 const overview=roamState.zoom<1.8,detailed=roamState.zoom>=2.2,surveyDetail=roamState.zoom>=6;
 world.style.setProperty('--map-zoom',roamState.zoom);
 scroller.classList.toggle('is-fit',roamState.zoom===1);
 scroller.classList.toggle('is-overview',overview);
 scroller.classList.toggle('is-detailed',detailed);
 scroller.classList.toggle('is-survey-detail',surveyDetail);
 $('#map-name-hint').textContent=surveyDetail?'点店名或图标看实拍':'点店名看实拍，点圆点放大';
 scroller.querySelectorAll('[data-map-poi]').forEach(button=>{
  const place=shop(button.dataset.mapPoi),dot=roamState.zoom<(place.dataSource==='survey'?6:1.8);
  button.setAttribute('aria-label',dot?`放大查看${place.name}附近`:`查看${place.name}详情`);
 });
 $('#roam-dialog [data-roam-zoom="out"]').disabled=roamState.zoom<=1;
 $('#roam-dialog [data-roam-zoom="in"]').disabled=roamState.zoom>=mapZoomLevels.at(-1);
 fitPanoramaMap(scroller);
 StreetRow.layout(scroller);
 syncMapLabels();
}
function zoomRoamMap(action,focusPoint=null){
 const point=focusPoint||mapViewPoint();
 if(typeof action==='number')roamState.zoom=Math.max(1,Math.min(mapZoomLevels.at(-1),action));
 else if(action==='fit')roamState.zoom=1;
 else if(action==='in')roamState.zoom=mapZoomLevels.find(level=>level>roamState.zoom)??mapZoomLevels.at(-1);
 else roamState.zoom=mapZoomLevels.findLast(level=>level<roamState.zoom)??1;
 if(roamState.zoom===1||focusPoint)setMapFollowing(false);
 applyMapZoomState();
 if(roamState.follow)centerRoamPosition();
 else centerMapOn(point);
}
function panoramaButton(){
 return `<button type="button" id="map-panorama" data-roam-action="panorama" aria-controls="roam-map-scroll" aria-pressed="false">
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
   <path class="expand-map" d="M9 4H4v5M15 4h5v5M20 15v5h-5M4 15v5h5"/>
   <path class="collapse-map" d="M4 9h5V4M15 4v5h5M20 15h-5v5M4 15h5v5"/>
  </svg><span>全景</span></button>`;
}
// A tall phone has room for more space between streets in the overview.
// Keep the original survey coordinates for both the SVG and the HTML pins.
const panoramaLayouts=new WeakMap();
function fitPanoramaMap(scroll){
 const svg=scroll.querySelector('.street-map');
 if(!svg)return;
 const layout=panoramaLayouts.get(svg);
 const z=roamState.zoom;
 const portrait=z<1.8&&scroll.closest('.is-panorama');
 const unit=scroll.clientWidth*z/720;
 const height=portrait?Math.min(1440*unit,scroll.clientHeight-(z===1?120:88)):0;
 if(height<=800*unit){
  if(layout){
   for(const {mark,original} of layout.marks){
    if(original===null)mark.removeAttribute('transform');
    else mark.setAttribute('transform',original);
   }
   svg.classList.remove('panorama-overview');
   svg.removeAttribute('preserveAspectRatio');
   svg.style.removeProperty('height');
   svg.style.removeProperty('--map-unit');
   panoramaLayouts.delete(svg);
  }
  return;
 }
 if(layout?.height===height&&layout.unit===unit)return;
 // Undo the extra vertical spacing within each illustration and label only.
 const marks=layout?.marks||Array.from(svg.querySelectorAll('.nt-base>use,.survey-compass,.map-route-arrows path,.survey-landmarks text,.survey-street-names text,.survey-map-title text'),mark=>{
  const y=mark.tagName==='text'?mark.y.baseVal.getItem(0).value:mark.transform.baseVal.getItem(0).matrix.f;
  return {mark,y,original:mark.getAttribute('transform')};
 });
 const k=800*unit/height;
 for(const {mark,y,original} of marks){
  mark.setAttribute('transform',`matrix(1 0 0 ${k} 0 ${(1-k)*y}) ${original||''}`);
 }
 panoramaLayouts.set(svg,{marks,unit,height});
 svg.classList.add('panorama-overview');
 svg.setAttribute('preserveAspectRatio','none');
 svg.style.height=height+'px';
 svg.style.setProperty('--map-unit',unit+'px');
}
// Keep the same map instance, even when the stops panel has been expanded.
// Close to a map edge the taller viewport can clamp the scroll position.
let panoramaView=null;
function toggleMapPanorama(){
 const dialog=$('#roam-dialog'),button=$('#map-panorama'),scroll=$('#roam-map-scroll');
 const entering=!dialog.classList.contains('is-panorama');
 const point=mapViewPoint(),follow=roamState.follow;
 const unmoved=panoramaView&&panoramaView.zoom===roamState.zoom&&
  point.every((v,i)=>Math.abs(v-panoramaView.displayed[i])<.1);
 if(entering)panoramaView={point,zoom:roamState.zoom,scrollTop:dialog.scrollTop,
  left:scroll.scrollLeft,top:scroll.scrollTop,width:scroll.clientWidth,height:scroll.clientHeight};
 dialog.classList.toggle('is-panorama',entering);
 button.setAttribute('aria-pressed',String(entering));
 button.querySelector('span').textContent=entering?'退出全景':'全景';
 dialog.scrollTop=entering?0:panoramaView.scrollTop;
 scroll.style.setProperty('--map-available-height',scroll.clientHeight+'px');
 fitPanoramaMap(scroll);
 if(!entering&&unmoved&&scroll.clientWidth===panoramaView.width&&scroll.clientHeight===panoramaView.height){
  scroll.scrollTo({left:panoramaView.left,top:panoramaView.top,behavior:'instant'});
 }else centerMapOn(!entering&&unmoved?panoramaView.point:point,follow);
 if(entering)panoramaView.displayed=mapViewPoint();
 else panoramaView=null;
 button.focus({preventScroll:true});
}
// With the toolbar hidden, a pinch zooms about the fingers, not the screen centre.
function installPanoramaZoom(scroller){
 const active=()=>$('#roam-dialog').classList.contains('is-panorama');
 const pair=touches=>{
  const [a,b]=touches;
  return {x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2,span:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
 };
 let pinch=null;
 scroller.addEventListener('touchstart',event=>{
  pinch=null;
  if(!active()||event.touches.length!==2)return;
  event.preventDefault();
  const {x,y,span}=pair(event.touches),r=scroller.querySelector('.map-world').getBoundingClientRect();
  if(span>0)pinch={span,x:(x-r.left)/r.width,y:(y-r.top)/r.height,zoom:roamState.zoom};
 },{passive:false});
 scroller.addEventListener('touchmove',event=>{
  if(!pinch||!active()||event.touches.length!==2)return;
  event.preventDefault();
  const {x,y,span}=pair(event.touches);
  const target=pinch.zoom*span/pinch.span;
  const next=mapZoomLevels.reduce((a,b)=>Math.abs(b-target)<Math.abs(a-target)?b:a);
  if(next===roamState.zoom)return;
  setMapFollowing(false);
  roamState.zoom=next;
  applyMapZoomState();
  const r=scroller.querySelector('.map-world').getBoundingClientRect();
  scroller.scrollBy({left:r.left+pinch.x*r.width-x,top:r.top+pinch.y*r.height-y,behavior:'instant'});
 },{passive:false});
 for(const type of ['touchend','touchcancel'])scroller.addEventListener(type,()=>{pinch=null});
 scroller.addEventListener('dblclick',event=>{
  if(!active()||event.target.closest('button'))return;
  const r=scroller.querySelector('.map-world').getBoundingClientRect();
  if(event.clientY<r.top||event.clientY>r.bottom)return;
  if(roamState.zoom>=2.2)zoomRoamMap('fit');
  else zoomRoamMap(2.2,[720*(event.clientX-r.left)/r.width,800*(event.clientY-r.top)/r.height]);
 });
}
function indicateMapPlace(){
 const scroller=$('#roam-map-scroll');
 if(!scroller)return;
 scroller.querySelectorAll('.is-map-focused').forEach(element=>element.classList.remove('is-map-focused'));
 const id=roamState.focusedPlace;
 StreetRow.annotate(scroller,id);
 if(!id)return;
 scroller.querySelectorAll(`[data-map-poi="${id}"], .map-stop[data-journey-stop="${id}"], .map-place-name[data-detail="${id}"], .map-place-name[data-journey-stop="${id}"], .map-direct-destination[data-detail="${id}"]`).forEach(element=>element.classList.add('is-map-focused'));
}
function focusMapPlace(place,showDetailArea=false){
 if(!place||!$('#roam-dialog').open)return;
 roamState.focusedPlace=place.id;
 indicateMapPlace();
 if(showDetailArea&&place.dataSource==='survey'){
  zoomRoamMap(StreetRow.closeZoom(place),StreetRow.center(place));
 }else if(showDetailArea)zoomRoamMap(Math.max(1.8,roamState.zoom),mapFocusPoint(place));
 else centerMapOn(roamState.zoom>8?StreetRow.center(place):mapFocusPoint(place));
 syncMapLabels();
 revealShopSign();
}
function closeMapOverlays(){
 [...document.querySelectorAll('dialog[open]')].reverse().forEach(dialog=>{
  if(dialog.id!=='roam-dialog')dialog.close();
 });
 closeMapMenus();
}
function locatePlaceOnMap(place){
 if(!place)return;
 closeMapOverlays();
 if(!$('#roam-dialog').open)openMap(state.page==='preview'&&state.route?.ids.length?'custom':'free');
 focusMapPlace(place,true);
 $('#roam-map-scroll').focus({preventScroll:true});
}

// These are intersections on the prototype's street graph. Landmark names use
// the survey photos, and junction positions follow the supplied sketch.
const landmarkJunctions=[
 {point:[300,310],label:'星巴克与新安县衙之间的路口',
  exits:{北:'中山北街',南:'中山南街',东:'中山东街',西:'中山西街'}},
 {point:[311.625,585],label:'春景街口',exits:{北:'中山南街',南:'中山南街',西:'春景街'},
  signs:{西:'留意元松堂的春景街36号门牌'}},
 {point:[310.8,655],label:'南门附近的西侧支巷口',
  exits:{北:'中山南街',南:'中山南街',西:'西侧支巷'}},
 {point:[162.5,585],label:'春景街的连接小巷口',
  exits:{东:'春景街',西:'春景街',南:'连接小巷'},signs:{南:'入巷后留意半仙贵州小馆的招牌'}},
 {point:[162.5,652],label:'西侧支巷的连接小巷口',
  exits:{东:'西侧支巷',西:'西侧支巷',北:'连接小巷'},signs:{北:'入巷后留意小春日和的招牌'}}
];
function nextLandmarkHint(origin,destination){
 const {points}=StreetMap.between(origin,destination);
 const place=shop(destination);
 if(points.length===1)return '已到附近，留意'+(place?'店招':'城门')+'。';
 let straightAhead='';
 for(let i=0;i<points.length-1;i++){
  const [x,y]=points[i];
  const junction=landmarkJunctions.find(({point})=>Math.abs(x-point[0])<.0001&&Math.abs(y-point[1])<.0001);
  if(!junction)continue;
  const [nextX,nextY]=points[i+1],dx=nextX-x,dy=nextY-y;
  const direction=Math.abs(dx)>Math.abs(dy)?(dx>0?'东':'西'):(dy>0?'南':'北');
  const road=junction.exits[direction];
  if(!road)continue;
  const sign=junction.signs?.[direction];
  const roadAlreadyNamed=junction.label.includes(road);
  const landmarkCue=sign?'，'+sign:'';
  if(i===0)return `从${junction.label}${roadAlreadyNamed?'':'沿'+road}向${direction}走${landmarkCue}。`;
  const [prevX,prevY]=points[i-1],inX=x-prevX,inY=y-prevY;
  // Map y increases southward, so a positive cross product is a right turn.
  const bend=(inX*dy-inY*dx)/(Math.hypot(inX,inY)*Math.hypot(dx,dy));
  if(Math.abs(bend)>.4){
   return `到${junction.label}${bend>0?'右':'左'}转${roadAlreadyNamed?'':'进入'+road}${landmarkCue}。`;
  }
  if(!straightAhead)straightAhead=`经过${junction.label}后，沿${road}直走。`;
 }
 if(straightAhead)return straightAhead;
 const street=place?.street?.replace(/（.*）$/,'');
 return street?`下一站在${street}，沿地图路线找店招。`:'沿地图路线走，留意城门标识。';
}

function renderJourneyPanel(){
 const route=state.route,progress=route.progress;
 const active=activeStopIds(route),previouslyVisited=progress.completedBeforeReroute||[];
 const visited=active.filter(id=>progress.visited.includes(id));
 const walk=roamState.walk,leg=walk.legs[walk.index];
 const next=leg.terminal?null:shop(leg.id);
 const end=endpoint(activeMapRoute()),arrived=RouteWalk.arrived(walk),done=RouteWalk.complete(walk);
 const distance=next?walkingDistance(locationAnchor(),next.id):end?walkingDistance(locationAnchor(),end):0;
 const progressLabel=[`${visited.length}/${active.length} 已到访`];
 if(previouslyVisited.length)progressLabel.push(`此前已到访 ${previouslyVisited.length} 站`);
 if(progress.skipped.length)progressLabel.push(`${progress.skipped.length} 已跳过`);
 const walkLabel=arrived?(done?'已走完这条路线':'已到店门口，点「已到访」记录'):`距模拟位置 ${Math.round(distance)} m · 步行约 ${Math.ceil(distance/65)} 分钟`;
 const destination=next?.id||end;
 const following=walk.legs[walk.index+1];
 const hint=arrived&&following?'继续模拟将前往'+placeLabel(following.id)+'。':!arrived&&destination?nextLandmarkHint(locationAnchor(),destination):'';
 const landmarkHint=hint?`<p class="next-landmark-hint">${esc(hint)}</p>`:'';
 const nextStop=next?`<div class="next-stop"><div>
  <span class="next-label">${arrived?'模拟抵达':'下一站'} · ${route.ids.indexOf(next.id)+1}</span>
  <button data-journey-stop="${next.id}" class="next-title">${esc(next.name)} ↗</button>
  <small>${walkLabel}</small>${landmarkHint}</div><span class="next-art">${stickerIllustration(next.art)}</span></div>
  <div class="next-actions"><button class="secondary-button" data-visit="${next.id}">✓ 已到访</button>
  <button class="text-button" data-skip="${next.id}">跳过这一站</button></div>`:
  `<div class="next-stop"><div><span class="next-label">${done?'模拟结束':'最后一段'}</span>
  <b class="next-title">${done?'已到达'+placeLabel(end):'前往'+placeLabel(end)}</b>
  <small>${end?walkLabel:`已到访 ${progress.visited.length} 站`}</small>${landmarkHint}</div></div>`;
 const stops=route.ids.map((id,i)=>{
  const place=shop(id),name=esc(place.name),isVisited=progress.visited.includes(id),isSkipped=progress.skipped.includes(id);
  const label=previouslyVisited.includes(id)?'此前已到访':isVisited?'已到访':isSkipped?'已跳过':'待到访';
  const actions=isVisited||isSkipped?`<button data-restore="${id}">恢复</button>`:
   `<button data-visit="${id}" aria-label="标记${name}已到访">到访</button><button data-skip="${id}" aria-label="跳过${name}">跳过</button>`;
  return `<div class="journey-row ${isVisited?'visited':isSkipped?'skipped':''}"><span>${isVisited?'✓':i+1}</span>
   <button data-journey-stop="${id}"><b>${name}</b><small>${label}${route.must.includes(id)?' · 必去':''}</small></button>
   <div>${actions}</div></div>`;
 }).join('');
 const panel=$('#journey-panel');
 panel.classList.toggle('expanded',roamState.expanded);
 panel.innerHTML=`<button class="journey-toggle" data-roam-action="toggle" aria-expanded="${roamState.expanded}">
  <span class="panel-handle"></span><span>${roamState.expanded?'收起站点':'展开全部站点'} · ${progressLabel.join(' · ')}</span><b>${roamState.expanded?'⌄':'⌃'}</b></button>
  ${nextStop}<div class="journey-list" ${roamState.expanded?'':'hidden'}>${stops}
  <div class="journey-list-tools"><button class="text-button" data-action="add-shop">＋ 加入店铺</button>
  <button class="text-button" data-action="share-route" ${active.length?'':'disabled'}>分享路线</button>
  <button class="text-button" data-action="save-route">保存路线与进度</button></div></div>
  <div class="journey-note"><span>路线仅供参考</span><button data-roam-action="walk" ${done?'disabled':''}>${done?'已到终点':'模拟走几步 ↗'}</button></div>`;
}
function updateMapBudget(){const n=$('#map-budget-note');if(!n)return;if(roamState.mode!=='custom'){n.hidden=true;return;}const over=routeOverBudget(activeMapRoute());n.hidden=over<=0;n.textContent=over>0?`预计超出计划 ${over} 分钟 · ${state.route.must.length?'必去地点已保留':'已保留所选店铺'}`:'';}
function refreshJourneyMap(){
 const scroller=$('#roam-map-scroll');
 if(!$('#roam-dialog').open||!scroller)return;
 syncJourneyWalk();
 const point=mapViewPoint(),route=activeMapRoute();
 updateMapBudget();
 const departure=$('#roam-dialog .map-departure-label');
 if(departure&&route)departure.textContent=mapDepartureLabel();
 scroller.innerHTML=renderMapCanvas(route,true);
 applyMapZoomState();
 placePositionMarker();
 indicateMapPlace();
 updateRoamPosition();
 if(!roamState.follow)centerMapOn(point);
 syncMapLabels();
}
function installMapDrag(scroller){let drag=null,suppressClick=false;const stopFollowing=()=>setMapFollowing(false);
 scroller.addEventListener('wheel',stopFollowing,{passive:true});scroller.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown','Home','End',' '].includes(e.key))stopFollowing()});
 scroller.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){suppressClick=false;return}if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:scroller.scrollLeft,top:scroller.scrollTop,moved:false};suppressClick=false});
 scroller.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5){drag.moved=true;scroller.setPointerCapture(e.pointerId);stopFollowing();scroller.classList.add('is-dragging')}if(drag.moved){scroller.scrollLeft=drag.left-(e.clientX-drag.x);scroller.scrollTop=drag.top-(e.clientY-drag.y);e.preventDefault()}});
 const end=e=>{if(!drag)return;suppressClick=drag.moved;if(scroller.hasPointerCapture(e.pointerId))scroller.releasePointerCapture(e.pointerId);drag=null;scroller.classList.remove('is-dragging')};scroller.addEventListener('pointerup',end);scroller.addEventListener('pointercancel',e=>{end(e);if(e.pointerType==='touch')stopFollowing()});scroller.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopPropagation();suppressClick=false}},true);
}
// Temporary directions are separate from the visitor's saved itinerary and progress.
function startWashroomNavigation(id){
 if(!isWashroom(shop(id)))return;
 if(roamState.mode!=='direct'){
  roamState.directPosition=locationAnchor();
  roamState.returnMode=$('#roam-dialog').open?roamState.mode:null;
  roamState.returnView=roamState.returnMode?{
   point:mapViewPoint(),zoom:roamState.zoom,follow:roamState.follow,expanded:roamState.expanded,focusedPlace:roamState.focusedPlace
  }:null;
 }
 roamState.destination=id;
 closeMapOverlays();
 openMap('direct');
}
function endWashroomNavigation(){
 const {returnMode,returnView}=roamState;
 roamState.destination=null;
 roamState.directPosition=null;
 roamState.returnMode=null;
 roamState.returnView=null;
 if(returnMode==='custom'&&state.route?.ids.length)openMap('custom',returnView);
 else if(returnMode==='free')openMap('free',returnView);
 else{$('#roam-dialog').close();roamState.mode='free';}
}
function mapDepartureLabel(){return roamState.mode==='direct'?`当前位置 → ${shop(roamState.destination).name}`:`${placeLabel(state.route.origin)}出发 → ${placeLabel(endpoint(activeMapRoute()))}`}
function renderDirectPanel(){
 const s=shop(roamState.destination),distance=walkingDistance(locationAnchor(),s.id),minutes=Math.ceil(distance/65);
 const back=roamState.returnMode==='custom'?'返回游览路线':roamState.returnMode==='free'?'继续自由漫游':'结束指引';
 $('#direct-panel').innerHTML=`<div class="direct-destination-info"><div><span class="next-label">沿街直达</span><h3>${s.name}</h3><p class="direct-distance"><b>${Math.round(distance)} m</b><span>步行约 ${minutes} 分钟</span></p></div><button class="direct-photo" data-detail="${s.id}" aria-label="查看洗手间入口照片">${placeArtwork(s)}<span>入口照片 ↗</span></button></div><div class="direct-actions"><button class="primary-button" data-roam-action="arrive-direct">我已到达</button><button class="text-button" data-roam-action="end-direct">${back}</button></div><div class="journey-note"><span>模拟定位 · 街巷位置为示意</span><button data-roam-action="walk" ${distance===0?'disabled':''}>${distance===0?'已到终点':'模拟走几步 ↗'}</button></div>`;
}
function openMap(mode,view=null){
 panoramaView=null;
 $('#roam-dialog').classList.remove('is-panorama');
 roamState.mode=mode;
 syncJourneyWalk();
 roamState.follow=view?.follow??false;
 roamState.zoom=view?.zoom??1;
 roamState.expanded=view?.expanded??false;
 roamState.focusedPlace=view?.focusedPlace??null;
 const custom=mode==='custom',direct=mode==='direct',guided=custom||direct,title=direct?'前往洗手间':custom?'定制地图':'自由漫游';
 $('#roam-dialog').dataset.mapMode=mode;
 $('#roam-dialog').innerHTML=`<header class="roam-header"><button class="icon-button" ${direct?'data-roam-action="end-direct"':'data-close="roam-dialog"'} aria-label="${direct?'结束洗手间指引':'退出'+title}">${icon('back')}</button><div><h2 id="roam-title">${title}</h2>${guided?`<p class="map-departure-label">${mapDepartureLabel()}</p>`:''}</div>${panoramaButton()}</header><div class="map-topline"><span><i></i>模拟定位 · <b id="roam-area"></b></span><span>↑ 北</span></div><div class="map-tools"><button data-action="map-search">搜店铺</button><button data-action="wc">洗手间</button><details class="map-legend-menu"><summary>图例</summary><div class="map-menu-panel">${mapFamilyLegend()}</div></details><details class="map-more-menu"><summary>更多</summary><div class="map-menu-panel">${custom?'<button data-roam-action="start">回到路线起点</button>':''}<button data-roam-action="main-street">查看横向主街</button><button data-roam-action="west-lane">查看西侧支巷</button><button data-action="services">${categoryLogo('service')}公共服务</button></div></details></div><div class="map-survey-note"><span>示意地图</span><span id="map-name-hint">点圆点，放大看店</span></div><p id="map-budget-note" class="map-budget-note" hidden></p><div class="roam-map-stage"><div id="roam-map-scroll" class="roam-map-scroll is-fit is-overview" tabindex="0" aria-label="${direct?'洗手间直达':custom?'定制路线':'自由漫游'}俯视地图，可拖动或滚动查看">${renderMapCanvas(guided?activeMapRoute():null,true)}</div></div><div class="map-camera-tools"><div class="floating-zoom" role="group" aria-label="地图缩放"><button data-roam-zoom="in" aria-label="放大漫游地图">＋</button><button data-roam-zoom="fit" aria-label="全览漫游地图">全览</button><button data-roam-zoom="out" aria-label="缩小漫游地图" disabled>−</button></div><button id="roam-center" class="roam-center" data-roam-action="center" aria-pressed="false" aria-label="回到我的位置">${locateIcon()}我的位置</button></div>${direct?'<section id="direct-panel" class="direct-panel" aria-label="洗手间直达指引"></section>':custom?'<section id="journey-panel" class="journey-panel" aria-label="路线站点与进度"></section>':`<div class="roam-footer"><div class="roam-nearby-title">附近小店</div><div id="roam-nearby" class="roam-nearby"></div><div class="roam-demo"><span>当前为模拟定位</span><button data-roam-action="walk">模拟走几步 →</button></div></div>`}<span id="roam-position-status" class="roam-sr" role="status" aria-live="polite"></span>`;
 if(!$('#roam-dialog').open)$('#roam-dialog').showModal();
 if(typeof placeVisitorNav==='function')placeVisitorNav();
 applyMapZoomState();
 placePositionMarker();
 indicateMapPlace();
 updateRoamPosition();
 updateMapBudget();
 installMapDrag($('#roam-map-scroll'));
 installPanoramaZoom($('#roam-map-scroll'));
 observeMapSize();
 if(view&&!roamState.follow)centerMapOn(view.point);
 $('#roam-dialog .roam-header button').focus({preventScroll:true});
}

// Keep native button anchors, moving only the captions away from the street.
// All measurements use the same coordinate space so panning never shifts the rows.
function syncMapLabels(){
 const scroller=$('#roam-map-scroll'),world=scroller?.querySelector('.map-world');
 if(!world?.offsetWidth)return;
 const near=scroller.classList.contains('nt-near'),z=roamState.zoom;
 const signs=[...world.querySelectorAll(near?'.nt-caption':'.map-place-name')];
 const bounds=world.getBoundingClientRect();
 const tall=!!world.querySelector('.panorama-overview');
 const tierCount=near?6:z<1.8&&!tall?1:z<2.6?2:z<4?3:4;
 const guided=!!world.querySelector('.map-route-line');
 const protectedIds=new Set(['main-032','main-033','main-045','main-077','lane-009','lane-021','lane-006']);
 const reserved=near?'.nt-neargate,.nt-facade':'.survey-landmarks text,.survey-street-names text,.map-poi';
 // The nested SVG atlas reports its whole sheet as a gate's bounds in WebKit.
 const scale=bounds.width/720,scaleY=bounds.height/800;
 const obstacles=near?[]:['north','east','south'].map(id=>{
  const [x,y]=StreetMap.pointFor(id);
  return [bounds.left+(x-32)*scale,bounds.top+y*scaleY-31*scale,64*scale,54*scale];
 });
 // Never stack names across the walking path at the junction or the alley.
 if(!near){
  for(const i of [0,3,4]){
   const road=StreetMap.roads[i],half=i===0?15:i===3?9:6;
   for(let j=1;j<road.length;j++){
    const [ax,ay]=road[j-1],[bx,by]=road[j];
    obstacles.push([bounds.left+(Math.min(ax,bx)-half)*scale,bounds.top+(Math.min(ay,by)-half)*scaleY,
     (Math.abs(ax-bx)+2*half)*scale,(Math.abs(ay-by)+2*half)*scaleY]);
   }
  }
 }
 for(const el of world.querySelectorAll(reserved+',.map-stop span,.map-endpoint b,.map-endpoint small,.map-direct-destination,.map-direct-destination>span,.roam-position b,.roam-blue-dot')){
  const r=el.getBoundingClientRect();
  if(!r.width||!r.height)continue;
  if(z<6&&el.classList.contains('map-poi')){
   obstacles.push([r.left+r.width/2-4,r.top+r.height/2-4,8,8]);
  }else obstacles.push([r.left,r.top,r.width,r.height]);
 }
 // Read once, before touching the DOM. Previous offsets cancel out on reflow.
 const entries=signs.map(el=>{
  const anchor=near?el.parentElement:el;
  const id=anchor.dataset.streetDoor||el.dataset.journeyStop||el.dataset.detail;
  const side=el.dataset.signSide,dir=side==='up'?-1:side==='down'?1:0;
  const prev=parseFloat(anchor.style.getPropertyValue('--lift'))||0;
  const nudge=parseFloat(el.style.getPropertyValue('--nudge'))||0;
  const r=el.getBoundingClientRect();
  const rank=(roamState.focusedPlace===id?8:0)+(el.dataset.journeyStop?4:0)+
    (!near&&z<4&&protectedIds.has(id)?2:0)+(!dir?1:0);
  return {el,anchor,id,dir,rank,x:r.left-nudge,y:r.top-dir*prev,w:r.width,h:r.height};
 });
 if(!near)entries.sort((a,b)=>b.rank-a.rank||a.x-b.x);
 const placed=[];
 for(const entry of entries){
  const {el,id,x,y,w,h,dir}=entry;
  const inRoute=!!el.dataset.journeyStop;
  if(!w||!h||(!near&&roamState.mode==='direct'&&id===roamState.destination))continue;
  if(!near&&guided&&z<1.8&&!inRoute&&id!==roamState.focusedPlace)continue;
  if(!near&&z<1.8&&!tall&&id.startsWith('lane-')&&dir!==-1)continue;
  // Allow a little horizontal movement, keeping the pointer on the shop.
  // Each tier is filled at the closest available position to that doorway.
  const room=dir?Math.max(0,Math.min(w/2-9,near?12:16)):0;
  const offsets=[0];
  for(let n=3;n<=room;n+=3)offsets.push(-n,n);
  let lift=0;
  for(let i=0;i<(dir?tierCount:1);i++){
   const top=y+dir*lift;
   const rowItems=placed.concat(obstacles).filter(p=>p[1]<top+h+2&&p[1]+p[3]>top-2);
   let next=Infinity;
   for(const move of offsets){
    const left=x+move;
    if(left<bounds.left+1||left+w>bounds.right-1)continue;
    const overlap=rowItems.find(p=>p[0]<left+w+2&&p[0]+p[2]>left-2);
    if(overlap){
     const delta=dir<0?y+h-overlap[1]+6:overlap[1]+overlap[3]-y+6;
     next=Math.min(next,Math.ceil(delta));
     continue;
    }
    entry.offset=lift;
    entry.move=move;
    entry.tier=i;
    placed.push([left-1,top-1,w+2,h+2]);
    break;
   }
   if(entry.offset!==undefined)break;
   if(near&&Number.isFinite(next))lift=Math.max(lift+1,next);
   else lift+=z<6?25:27;
  }
 }
 for(const {anchor,el,offset,move,tier,h} of entries){
  const value=(offset||0)+'px',nudge=(move||0)+'px';
  if(anchor.style.getPropertyValue('--lift')!==value)anchor.style.setProperty('--lift',value);
  if(el.style.getPropertyValue('--nudge')!==nudge)el.style.setProperty('--nudge',nudge);
  // Draw the leaders behind the readable part of the next row.
  anchor.style.zIndex=String(Math.max(1,5-(tier||0)));
  if(near)anchor.classList.toggle('two-lines',h>27);
  else el.classList.toggle('has-sign',offset!==undefined);
 }
}
// A short map viewport may fit the door but clip its caption. Scroll only
// enough to reveal the selected name, and only on explicit focus.
function revealShopSign(){
 const scroller=$('#roam-map-scroll');
 const el=scroller?.querySelector('.nt-door.current .nt-caption');
 if(!el||!el.offsetWidth)return;
 const frame=scroller.getBoundingClientRect(),r=el.getBoundingClientRect();
 const dx=Math.min(0,r.left-frame.left-6)+Math.max(0,r.right-frame.right+6);
 const dy=Math.min(0,r.top-frame.top-6)+Math.max(0,r.bottom-frame.bottom+6);
 if(dx||dy)scroller.scrollBy({left:dx,top:dy,behavior:'instant'});
}
let mapSizeObserver;
function observeMapSize(){
 mapSizeObserver?.disconnect();
 const scroller=$('#roam-map-scroll');
 const updateSize=()=>{
  scroller.style.setProperty('--map-available-height',scroller.clientHeight+'px');
  fitPanoramaMap(scroller);
  if(roamState.zoom>8&&scroller.isConnected)StreetRow.layout(scroller);
  syncMapLabels();
  if(roamState.follow)centerRoamPosition();
 };
 mapSizeObserver=new ResizeObserver(updateSize);
 mapSizeObserver.observe(scroller);
 updateSize();
}
function openFreeRoam(){openMap('free')}
function openCustomMap(){if(state.route?.ids.length)openMap('custom')}
function showPrioritizedRouteMap(){
 if(!state.route?.firstStopId)return;
 closeMapOverlays();
 roamState.destination=null;
 roamState.returnMode=null;
 roamState.returnView=null;
 openMap('custom',{focusedPlace:state.route.firstStopId});
}
function closeMapMenus(except=null){
 const menus=$('#roam-dialog')?.querySelectorAll?.('.map-tools details[open]')||[];
 for(const menu of menus)if(menu!==except)menu.open=false;
 return [...menus].some(menu=>menu!==except);
}
document.addEventListener('click',event=>{
 const menu=event.target.closest('.map-tools details');
 closeMapMenus(menu);
 const button=event.target.closest('button');
 if(!button||button.disabled)return;
 if(menu)menu.open=false;
 if(button.dataset.streetDoor){
  const place=shop(button.dataset.streetDoor);
  if(!place)return;
  roamState.focusedPlace=place.id;
  indicateMapPlace();
  openDetails(place.id);
  return;
 }
 if(button.dataset.mapPoi){
  const place=shop(button.dataset.mapPoi);
  if(!place)return;
  const targetZoom=place.dataSource==='survey'?6:1.8;
  const showDetails=roamState.zoom>=targetZoom;
  focusMapPlace(place,true);
  if(showDetails)openDetails(place.id);
  return;
 }
 if(button.dataset.roamZoom)zoomRoamMap(button.dataset.roamZoom);
 switch(button.dataset.roamAction){
  case 'panorama': toggleMapPanorama();break;
  case 'start': {
   const route=activeMapRoute();
   if(route)zoomRoamMap(2.6,StreetMap.pointFor(route.origin));
   break;
  }
  case 'main-street': zoomRoamMap(2.2,[370,310]);break;
  case 'west-lane': zoomRoamMap(2.6,[197,615]);break;
  case 'center': centerRoamPosition(true);break;
  case 'walk': simulateWalk();break;
  case 'end-direct':
  case 'arrive-direct': endWashroomNavigation();break;
  case 'toggle': {
   const point=mapViewPoint();
   roamState.expanded=!roamState.expanded;
   renderJourneyPanel();
   if(!roamState.follow)centerMapOn(point);
   $('#journey-panel .journey-toggle').focus({preventScroll:true});
   break;
  }
 }
});
document.querySelector('#roam-dialog').addEventListener('cancel',event=>{
 if(event.currentTarget.classList.contains('is-panorama')){event.preventDefault();toggleMapPanorama();}
 else if(closeMapMenus())event.preventDefault();
 else if(roamState.mode==='direct'){event.preventDefault();endWashroomNavigation();}
});
