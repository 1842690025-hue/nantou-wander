const $=s=>document.querySelector(s);
const category=id=>[...categories,...auxiliaryCategories].find(c=>c.id===id);
const shop=id=>shops.find(s=>s.id===id);
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const photoSource=src=>typeof embeddedSurveyPhotos==='undefined'?src:embeddedSurveyPhotos[src]||src;
function getMerchantPreviewNonce() {
 if (window.top === window || window.origin === 'null') return null;
 try {
  const hash = location.hash || window.parent.location.hash;
  const nonce = new URLSearchParams(hash.slice(1)).get('merchant-preview');
  return nonce && /^[\w-]{16,128}$/.test(nonce) ? nonce : null;
 } catch {
  return null;
 }
}
const merchantPreviewNonce = getMerchantPreviewNonce();
if (merchantPreviewNonce) document.body.classList.add('merchant-detail-preview');
const isSurvey=s=>s.dataSource==='survey';
const placeArtwork=s=>s.media?.length?`<img class="store-photo" src="${esc(photoSource(s.media[0].src))}" alt="${esc(s.media[0].alt)}" loading="lazy">`:stickerIllustration(s.art);
const searchKey=value=>String(value??'').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'');
function shopSearchScore(s,query,terms){
 const names=[s.name,s.mapLabel].map(searchKey).filter(Boolean);
 const code=query.match(/^([ab])(\d{1,3})$/);
 if(code){
  const [ ,prefix,number]=code;
  const match=s.media?.some(photo=>{
   const label=searchKey(photo.label).match(/^([ab])(\d+)$/);
   return label?.[1]===prefix&&Number(label[2])===Number(number);
  });
  if(match)return 0;
 }
 if(/^\d{2,3}$/.test(query)&&s.photoIds?.includes(Number(query)))return 0;
 if(names.includes(query))return 0;
 if(names.some(name=>name.startsWith(query)))return 1;
 if(names.some(name=>name.includes(query)))return 2;
 const keywords=[
  ...names,s.street,s.area,...s.tags.map(id=>category(id)?.name),...s.subtags,
  s.surveyBatch==='west-lane'?'西侧支巷':'横向主街',
  s.nameStatus==='pending'?'待确认':'',s.dataSource==='survey'?'实地调研 实拍':'',
  ...MerchantStore.visibleActivities(s).flatMap(a=>[a.title,a.description]),
 ].map(searchKey);
 return terms.every(term=>keywords.some(key=>key.includes(term)))?3:Infinity;
}
let detailPlaceId=null,detailPhotoIndex=0,photoPlaceId=null,photoIndex=0;
const state={selected:new Set(),must:new Set(),budget:null,origin:'south',end:'nearest',page:'home',route:null,alternatives:[],drafts:new Map(),seed:0,shopFilter:'match',subfilter:'all',search:'',shopPurpose:'choose',saved:[],utilityKind:'service',utilityFilter:'all',hotelTarget:'origin'};
const listValues=value=>Array.isArray(value)?value:[];
const routeCopy=route=>JSON.parse(JSON.stringify(route));
function normalizeTrip(r){
 if(!r||!Array.isArray(r.ids))return null;
 const ids=[...new Set(r.ids.filter(id=>shop(id)&&shop(id).kind!=='hotel'&&!isWashroom(shop(id))))];
 if(!ids.length)return null;
 const old={meal:'food',snack:'food',tea:'food',bread:'food',dessert:'food'};
 const tags=[...new Set(listValues(r.tags).map(t=>old[t]||t))].filter(t=>categories.some(c=>c.id===t));
 const must=[...new Set(listValues(r.must).filter(id=>ids.includes(id)))];
 const skipped=[...new Set(listValues(r.progress?.skipped).filter(id=>ids.includes(id)))];
 const visited=[...new Set(listValues(r.progress?.visited).filter(id=>ids.includes(id)&&!skipped.includes(id)))];
 const completedBeforeReroute=[...new Set(listValues(r.progress?.completedBeforeReroute).filter(id=>visited.includes(id)))];
 const firstStopId=ids.includes(r.firstStopId)?r.firstStopId:null;
 const origin=typeof r.origin==='string'&&StreetMap.pointFor(r.origin)?r.origin:'south';
 return {ids,tags,must,origin,end:'nearest',budget:null,automaticTime:true,
  profile:profileFor(r.profile).id,seed:Number.isSafeInteger(r.seed)?r.seed:0,
  firstStopId,fromRoam:r.fromRoam===true,progress:{visited,skipped,completedBeforeReroute},customized:!!r.customized,dirty:false};
}
function normalizeSaved(r){
 if(typeof r?.savedId!=='string'||!/^route-\d+$/.test(r.savedId))return null;
 const trip=normalizeTrip(r);
 if(!trip)return null;
 const plans=listValues(r.comparisonPlans).map(normalizeTrip);
 const hasComparison=!trip.fromRoam&&plans.length===routeProfiles.length&&routeProfiles.every((profile,i)=>{
  const plan=plans[i];
  return plan?.profile===profile.id&&plan.origin===plans[0]?.origin&&!missingRouteCategories(plan).length;
 });
 return {...trip,savedId:r.savedId,comparisonPlans:hasComparison?plans:[],
  comparisonSeed:Number.isSafeInteger(r.comparisonSeed)?r.comparisonSeed:trip.seed};
}
if (!merchantPreviewNonce) {
 try{const raw=JSON.parse(localStorage.getItem('nantou-routes-v2')||localStorage.getItem('nantou-routes-v1')||'[]');state.saved=Array.isArray(raw)?raw.map(normalizeSaved).filter(Boolean).slice(0,12):[]}catch{}
}
const matchingShops=()=>tourPlaces.filter(s=>!state.selected.size||s.tags.some(t=>state.selected.has(t)));
const categoryCount=id=>tourPlaces.filter(s=>s.tags.includes(id)).length;
const tagHtml=id=>`<span class="tag-pill ${id}">${category(id)?.name||''}</span>`;
function locationAnchor(){
 if($('#roam-dialog').open){
  if(roamState.mode==='custom'&&roamState.walk)return roamState.walk.anchor;
  if(roamState.mode==='direct'&&roamState.directPosition)return roamState.directPosition;
 }
 return 'loc'+roamState.step;
}
const resolvedOrigin=()=>state.origin==='current'?locationAnchor():state.origin;
function placeLabel(id){if(id==='nearest')return '就近城门';if(id==='last')return '最后一站';if(id==='return')return '回到出发点';if(id==='south')return '南门';if(id==='north')return '北门';if(id==='east')return '东门';if(id==='current'||id?.startsWith('loc'))return '当前位置（模拟）';return shop(id)?.name||'南门'}
function durationText(n){return n<60?`${n} 分钟`:`${Math.floor(n/60)} 小时${n%60?' '+n%60+' 分':''}`}
let toastTimer;
function toast(message,delay=3800){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),delay)}
function fillAllIcons(){fillIcons()}
function renderInterests(){
 $('[data-action="pick-origin-hotel"]').hidden=!shops.some(s=>s.kind==='hotel');
 $('#interest-grid').innerHTML=categories.map(c=>`<div class="interest-option"><button class="interest-card" data-browse-category="${c.id}" data-family="${c.family}" aria-label="查看${c.name}店铺" aria-haspopup="dialog"><span class="interest-art">${stickerIllustration(c.art)}</span><b>${c.name}</b></button><label class="interest-select"><input type="checkbox" data-interest-select="${c.id}" aria-label="选择${c.name}"><span>想去</span></label></div>`).join('');updateSelection();
}
function updateSelection(){
 const n=state.selected.size,m=state.must.size;
 document.querySelectorAll('[data-interest-select]').forEach(input=>{input.checked=state.selected.has(input.dataset.interestSelect);input.closest('.interest-option').classList.toggle('is-selected',input.checked)});
 $('#selected-summary').textContent=n?`已选 ${n} 类${m?' · '+m+' 家必去':''}`:m?`${m} 家必去店铺`:'';
 $('.selection-line').hidden=!n&&!m;
 $('#clear-selection').hidden=!n&&!m;$('#mobile-selected').textContent=n?`${n} 种喜欢${m?' · '+m+' 个必去':''}`:m?`${m} 个必去地点`:'先选一点喜欢';
 $('#mobile-meta').textContent=`系统安排时间 · ${placeLabel(state.origin)} → ${placeLabel(state.end)}`;
 $('#browse-summary').textContent=m?`${m} 家必去`:'查看全部';
 document.querySelectorAll('.generate-button').forEach(b=>{b.disabled=!n&&!m});
 document.querySelectorAll('[data-time]').forEach(b=>{const active=+b.dataset.time===state.budget;b.classList.toggle('active',active);b.setAttribute('aria-pressed',active)});
 document.querySelectorAll('[name="origin"]').forEach(b=>b.checked=b.value===state.origin);
 $('#origin-note').textContent=state.origin==='current'?`模拟定位 · ${roamWalk[roamState.step].area}`:`从${placeLabel(state.origin)}出发`;
 $('#origin-note').hidden=['south','east'].includes(state.origin);
 $('.departure-caption').hidden=$('#origin-note').hidden&&$('[data-action="pick-origin-hotel"]').hidden;
 $('#end-summary').textContent='终点自动选择较近的南门或北门';
}
function setMust(id){if(isWashroom(shop(id))){startWashroomNavigation(id);return false;}const on=!state.must.has(id);on?state.must.add(id):state.must.delete(id);updateSelection();if($('#shop-dialog').open)renderShops();return on}
function routeEditing(){return ($('#roam-dialog').open&&roamState.mode==='custom')||(!$('#roam-dialog').open&&state.page==='preview')}
function routeForSearch(){
 const inTrip=state.page==='preview'||routeEditing()||
  ($('#roam-dialog').open&&roamState.mode==='direct'&&roamState.returnMode==='custom');
 return inTrip?state.route:null;
}
function showSearchActions(){
 return state.shopPurpose!=='choose'||Boolean(searchKey(state.search));
}
function shopRouteActions(place,route,details=false){
 const id=place.id,name=esc(place.name);
 const scheduled=route?.ids.includes(id);
 const skipped=route?.progress.skipped.includes(id);
 const queued=!route&&state.must.has(id);
 const locked=scheduled&&!skipped;
 const label=locked||queued?'已加入':'加入路线';
 const addAction=route?`data-add-route="${id}" ${locked?'disabled':''}`:`data-queue-route="${id}" aria-pressed="${queued}"`;
 return `<div class="shop-route-actions ${details?'detail-route-actions':''}">
  <button class="shop-add-route" ${addAction} aria-label="${queued?'取消加入':label}：${name}">${label}</button>
  <button class="shop-go-first" data-go-first="${id}" aria-label="先去这里：${name}">先去这里 <span aria-hidden="true">→</span></button>
 </div>`;
}
let shopPhotoObserver;
function shopListArtwork(s){
 if(!s.media?.length)return placeArtwork(s);
 return `<img class="store-photo" data-shop-photo="${s.id}" alt="${esc(s.media[0].alt)}" width="58" height="58">`;
}
function loadVisibleShopPhotos(){
 shopPhotoObserver?.disconnect();
 shopPhotoObserver=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
   if(!isIntersecting)continue;
   const photo=shop(target.dataset.shopPhoto)?.media?.[0];
   if(photo)target.src=photoSource(photo.src);
   shopPhotoObserver.unobserve(target);
  }
 },{root:$('#shop-dialog'),rootMargin:'150px'});
 document.querySelectorAll('#shop-list [data-shop-photo]').forEach(photo=>shopPhotoObserver.observe(photo));
}
function renderShops({resultsOnly=false}={}){
 const filter=state.shopFilter,browsing=category(filter),adding=routeForSearch();
 const pinned=adding?state.route.must:[...state.must];
 const query=searchKey(state.search),terms=state.search.split(/\s+/).map(searchKey).filter(Boolean);
 let base=tourPlaces;
 if(filter==='must')base=shops.filter(s=>pinned.includes(s.id));
 else if(filter==='match'&&state.selected.size)base=tourPlaces.filter(s=>s.tags.some(tag=>state.selected.has(tag)));
 else if(browsing)base=tourPlaces.filter(s=>s.tags.includes(filter));
 else if(filter==='all'&&query)base=shops.filter(s=>s.kind!=='hotel');
 if(!resultsOnly){
  $('#shop-title').textContent=browsing?.name||(filter==='must'?'必去地点':'全部店铺');
  const filters=[['match','我的兴趣'],['all','全部'],['must',`必去 ${pinned.length}`],...categories.map(c=>[c.id,c.name])];
  $('#shop-filters').innerHTML=filters.map(([id,name])=>`<button class="filter-chip ${filter===id?'active':''}" data-filter="${id}" aria-pressed="${filter===id}">${categoryLogo(id)}${name}</button>`).join('');
  const subtags=[...new Set(base.flatMap(s=>s.subtags))];
  $('#shop-subfilters').innerHTML=browsing?['all',...subtags].map(t=>`<button data-subfilter="${esc(t)}" class="subfilter ${t===state.subfilter?'active':''}" aria-pressed="${t===state.subfilter}">${t==='all'?'全部'+browsing.name:esc(t)}</button>`).join(''):'';
 }
 const list=base.filter(s=>state.subfilter==='all'||s.subtags.includes(state.subfilter))
  .map(s=>({s,score:query?shopSearchScore(s,query,terms):0}))
  .filter(({score})=>Number.isFinite(score))
  .sort((a,b)=>a.score-b.score||Number(isSurvey(b.s))-Number(isSurvey(a.s)))
  .map(({s})=>s);
 const card=s=>{
  const washroom=isWashroom(s),dualActions=s.kind==='place'&&(adding||showSearchActions());
  const pending=pinned.includes(s.id);
  const meta=washroom?`${s.street} · 距模拟位置 ${Math.round(walkingDistance(locationAnchor(),s.id))} m`
   :isSurvey(s)?`${s.street} · 建议 ${visitTimeLabel(s)}`:`${s.price} · ${visitTimeLabel(s)}`;
  const washroomAction=`<button class="must-button" data-direct-navigation="${s.id}" aria-label="出发前往${esc(s.name)}">出发</button>`;
  const mustAction=`<button class="must-button" data-must="${s.id}" aria-pressed="${pending}" aria-label="${pending?'取消必去':'标记必去'}：${esc(s.name)}">${icon(pending?'check':'plus')}<span>必去</span></button>`;
  return `<article class="shop-card${dualActions?' shop-card-with-actions':''}">
   <button class="shop-picture" data-detail="${s.id}" aria-label="查看${esc(s.name)}详情">${shopListArtwork(s)}</button>
   <button class="shop-info" data-detail="${s.id}">
    <span class="store-source ${s.nameStatus==='pending'?'pending':''}">${isSurvey(s)?s.nameStatus==='pending'?'实拍 · 店名待确认':'实地调研':'示例店铺'}</span>
    <h3>${esc(s.name)}</h3><div class="shop-tags">${s.subtags.map(t=>`<span class="tag-pill ${s.tags[0]}">${esc(t)}</span>`).join('')}</div><p class="shop-meta">${esc(meta)}</p>
   </button>
   ${washroom?washroomAction:dualActions?shopRouteActions(s,adding):mustAction}
  </article>`;
 };
 $('#shop-list').innerHTML=list.length?list.map(card).join(''):'<div class="empty-state"><h3>没有找到对应的小店</h3><p>试试店名的一部分，或切换到「全部」。</p></div>';
 loadVisibleShopPhotos();
 $('#shop-intro').textContent=`${list.length} 家${state.search?'搜索结果':'店铺'}`;
 $('#must-summary').textContent=state.shopMessage||(list.length&&list.every(isWashroom)
  ?'点击出发，从当前位置直接前往'
  :adding?'选择要加入路线的店铺':state.must.size?`已选 ${state.must.size} 个必去地点`:'');
 const finish=$('#shop-finish');
 const canGenerate=!adding&&showSearchActions()&&(state.must.size||state.selected.size);
 if(canGenerate){
  finish.textContent='生成路线';
  finish.dataset.action='generate-from-search';
  delete finish.dataset.close;
 }else{
  finish.textContent=adding?($('#roam-dialog').open?'查看地图':'查看路线'):'选好了';
  finish.dataset.close='shop-dialog';
  delete finish.dataset.action;
 }
}
function openShops(filter='match',purpose='choose'){
 state.shopFilter=filter;state.subfilter='all';state.search='';state.shopMessage='';state.shopPurpose=purpose;$('#shop-search').value='';renderShops();if(!$('#shop-dialog').open)$('#shop-dialog').showModal();$('#shop-dialog').scrollTop=0;
 requestAnimationFrame(()=>$('#shop-filters .active')?.scrollIntoView({block:'nearest',inline:'center'}));
}
function openDetails(id){
 const s=shop(id);if(!s)return;const inRoute=state.route?.ids.includes(id),editing=routeEditing(),hotel=s.kind==='hotel';
 detailPlaceId=id;detailPhotoIndex=0;const surveyed=isSurvey(s),hasPhotos=s.media?.length;
 const actions=merchantPreviewNonce?'':isWashroom(s)?`<button class="primary-button" data-direct-navigation="${id}">出发 →</button>`:hotel?`<div class="hotel-detail-actions"><button class="secondary-button" data-set-hotel="${id}" data-target="origin">设为出发点</button></div>`:s.kind==='place'&&(editing||$('#shop-dialog').open&&showSearchActions())?shopRouteActions(s,routeForSearch(),true):`<button class="primary-button" data-detail-must="${id}">${icon(state.must.has(id)?'check':'plus')}${state.must.has(id)?'取消必去标记':s.kind==='service'?'加入待选路线':'设为必去地点'}</button>`;
 const closeButton = merchantPreviewNonce ? '' : `<button class="icon-button" data-close="detail-dialog" aria-label="关闭店铺详情">${icon('close')}</button>`;
 const mapLink = surveyed && !merchantPreviewNonce ? `<button class="detail-map-link" data-locate-place="${id}">${icon('pin')} 在地图中查看 · ${s.street} ↗</button>` : '';
 $('#detail-dialog').innerHTML=`${closeButton?`<div class="detail-sheet-toolbar">${closeButton}</div>`:''}<div class="detail-art ${hasPhotos?'has-photo':''}">${hasPhotos?`<button class="detail-photo-open" data-open-photo="${id}" aria-label="放大${esc(s.name)}实拍照片"><img id="detail-photo" src="${esc(photoSource(s.media[0].src))}" alt="${esc(s.media[0].alt)}"><span>查看店铺大图 ↗</span></button>`:stickerIllustration(s.art)}</div>${hasPhotos&&s.media.length>1?`<div class="detail-photo-nav"><button data-detail-photo="-1" aria-label="上一张店铺照片" disabled>←</button><span id="detail-photo-count">1 / ${s.media.length} 张照片</span><button data-detail-photo="1" aria-label="下一张店铺照片">→</button></div>`:''}<div class="detail-body"><div class="detail-kicker"><span class="detail-category">${categoryLogo(s.tags[0])}${category(s.tags[0]).name}</span></div><h2 id="detail-title">${esc(s.name)}</h2><div class="shop-tags">${s.subtags.map(t=>`<span class="tag-pill ${s.tags[0]}">${esc(t)}</span>`).join('')}</div>${typeof merchantContent==='function'?merchantContent(s):''}${s.nameStatus==='pending'?'<p class="name-pending-note">门头名称待确认，暂不自动推荐。可按照片核对。</p>':''}${!surveyed?`<p>${esc(s.desc)}</p>`:''}${mapLink}<details class="place-extra"><summary>营业与店铺信息</summary><dl class="place-facts"><div><dt>营业时间</dt><dd>${s.hours||'待核实'}<small>${surveyed?'营业状态待核实':s.status+'，非实时状态'}</small></dd></div><div><dt>${hotel?'住宿价格':'参考价格'}</dt><dd>${s.price||'待核实'}</dd></div><div><dt>建议停留</dt><dd>${hotel?'按住宿安排':visitTimeLabel(s)+'（规划估计）'}${!hotel&&s.visitDuration?`<small>${esc(s.visitDuration.reason)}</small>`:''}${!hotel&&inRoute&&editing?`<small>本路线安排 ${visitMinutes(s,state.route)} 分钟</small>`:''}</dd></div><div><dt>预约要求</dt><dd>${s.reservation||'待核实'}</dd></div><div><dt>特色推荐</dt><dd>${esc(s.feature)}</dd></div><div><dt>地址与入口</dt><dd>${esc(s.address)}${s.floor?' · '+esc(s.floor):''}<small>${esc(s.entry)}</small></dd></div></dl></details>${actions}<p class="demo-note">营业信息待核实，地图位置为示意。</p></div>`;
 if(!$('#detail-dialog').open)$('#detail-dialog').showModal();$('#detail-dialog').scrollTop=0;
}
function stepDetailPhoto(step){const s=shop(detailPlaceId);if(!s?.media?.length)return;detailPhotoIndex=Math.max(0,Math.min(s.media.length-1,detailPhotoIndex+step));const m=s.media[detailPhotoIndex];$('#detail-photo').src=photoSource(m.src);$('#detail-photo').alt=m.alt;$('#detail-photo-count').textContent=`${detailPhotoIndex+1} / ${s.media.length} 张照片`;$('#detail-dialog [data-detail-photo="-1"]').disabled=detailPhotoIndex===0;$('#detail-dialog [data-detail-photo="1"]').disabled=detailPhotoIndex===s.media.length-1;}
function openPhoto(id){photoPlaceId=id;photoIndex=detailPhotoIndex;const s=shop(id);if(!s?.media?.length)return;$('#photo-dialog').innerHTML=`<header><h2 id="photo-title">${esc(s.name)}</h2><button class="icon-button" data-close="photo-dialog" aria-label="关闭实拍大图">${icon('close')}</button></header><div class="photo-full-stage"><img id="photo-full" alt=""></div><div class="detail-photo-nav"><button data-photo-step="-1" aria-label="上一张实拍大图">←</button><span id="photo-full-count" aria-live="polite"></span><button data-photo-step="1" aria-label="下一张实拍大图">→</button></div>`;stepPhoto(0);$('#photo-dialog').showModal();}
function stepPhoto(step){const s=shop(photoPlaceId);photoIndex=Math.max(0,Math.min(s.media.length-1,photoIndex+step));const m=s.media[photoIndex];$('#photo-full').src=photoSource(m.src);$('#photo-full').alt=m.alt;$('#photo-full-count').textContent=`${photoIndex+1} / ${s.media.length} · ${m.source==='merchant'?'商家上传':'调研照片 '+(m.label||String(m.photoId).padStart(3,'0'))}`;$('#photo-dialog [data-photo-step="-1"]').disabled=photoIndex===0;$('#photo-dialog [data-photo-step="1"]').disabled=photoIndex===s.media.length-1;}
function hidePages(page){state.page=page;$('#discover-view').hidden=page!=='home';$('#plans-view').hidden=page!=='plans';$('#route-view').hidden=page!=='preview';$('#mobile-action').hidden=page!=='home';document.body.classList.toggle('route-active',page!=='home');window.scrollTo({top:0,behavior:'instant'})}
function home(){document.querySelectorAll('dialog[open]').forEach(d=>d.close());hidePages('home');renderInterests()}
function routeNotices(r){const missing=missingRouteCategories(r),overBudget=routeOverBudget(r);const notes=[];
 if(overBudget>0)notes.push(`时间来不及：预计需要 ${durationText(r.budget+overBudget)}，比计划多 ${overBudget} 分钟。${r.must.length?'已保留全部 '+r.must.length+' 个必去地点。':''}可以减少站点或增加游玩时间。`);
 if(missing.length)notes.push(`当前路线缺少${missing.map(t=>'「'+category(t).name+'」').join('、')}，可加入对应店铺补齐已选兴趣。`);
 if(!r.ids.length)notes.push('路线没有站点，可以加入店铺后继续。');return notes;
}
function departureSelector(origin,preview=false){
 const current=origin?.startsWith('loc'),selected=current?'current':origin;
 const position=current?StreetMap.areaAt(origin):roamWalk[roamState.step].area;
 const controls=`<div class="route-origin-options" role="group" aria-label="切换路线出发位置">${[['current','当前位置'],['south','南门'],['east','东门']].map(([value,label])=>`<button data-route-origin="${value}" aria-label="从${label}出发" aria-pressed="${selected===value}">${label}</button>`).join('')}</div>${current?`<p class="route-origin-note">模拟定位 · ${position}</p>`:''}`;
 return preview?`<details class="route-departure compact-origin"><summary><span>${icon('pin')}从${placeLabel(origin)}出发</span><span class="change-origin-label">更改</span></summary>${controls}</details>`:`<section class="route-departure" aria-label="路线出发位置"><h2>出发位置</h2>${controls}</section>`;
}
function makeAlternatives(origin,selected=state.selected,must=state.must){
 return createAlternatives(selected,must,state.budget,state.seed,{origin,end:state.end});
}
function ensureAlternatives(){
 if(state.alternatives.length)return;
 const r=state.route;
 if(!r||r.fromRoam)return;
 // Older saves only have the itinerary. Compare from the same saved entrance.
 const interests=new Set(r.tags);
 const required=new Set(r.must);
 if(!interests.size&&!required.size)r.ids.forEach(id=>required.add(id));
 state.alternatives=makeAlternatives(r.origin,interests,required);
}
function chooseRouteOrigin(value){
 if(!['current','south','east'].includes(value))return;
 const origin=value==='current'?locationAnchor():value;
 const previous=state.page==='preview'?state.route?.origin:state.alternatives[0]?.origin;
 state.origin=value;
 if(origin===previous)return;
 if(state.alternatives.length||state.page!=='preview')state.alternatives=makeAlternatives(origin);
 for(const [profile,draft] of state.drafts){
  state.drafts.set(profile,{...replanFromOrigin(draft,origin),savedId:draft.savedId});
 }
 if(state.page==='preview'&&state.route){
  const route=state.route;
  state.route=state.drafts.get(route.profile)||{...replanFromOrigin(route,origin),savedId:route.savedId};
  state.drafts.set(route.profile,state.route);
  renderRoute();
 }else showPlans();
 updateSelection();
 toast(`已改为${placeLabel(origin)}出发，路线已更新。`);
}
function generate(){
 if(!state.selected.size&&!state.must.size)return toast('先选一点喜欢，或标记必去地点。');
 state.seed++;
 state.alternatives=makeAlternatives(resolvedOrigin());
 state.drafts.clear();
 state.route=null;
 showPlans();
}
function displayedAlternative(plan){return state.drafts.get(plan.profile)||plan}
function selectAlternative(index){
 const plan=state.alternatives[index];
 if(!plan)return;
 const route=displayedAlternative(plan);
 if(!route.ids.length||(!state.drafts.has(plan.profile)&&(route.available===false||missingRouteCategories(route).length)))return;
 showRoute(route);
}
function planCard(r,i){
   const p=profileFor(r.profile);
   const isDraft=state.drafts.has(r.profile);
   if(!isDraft&&(r.available===false||!r.ids.length||missingRouteCategories(r).length)){
    return `<article class="plan-card unavailable"><div class="plan-card-head"><h2>${p.name}</h2></div><p>部分已选类别暂无可推荐地点。</p></article>`;
   }
   const ids=activeStopIds(r),stats=routeStats(ids,r);
   const visits=ids.map(shop).filter(s=>s.kind==='place').map(s=>visitMinutes(s,r));
   const min=Math.min(...visits),max=Math.max(...visits);
   const {more,less}=routeCountOptions(r);
   const minNote=visits.length===1?'至少保留一家店':'保留必去店铺和每类兴趣所需的店铺';
   const control=(action,label,sign,enabled,note)=>`<button type="button" data-plan-count="${action}" data-plan-index="${i}" aria-label="${p.name}，${label}一家店铺" ${enabled?'':'disabled title="'+note+'"'}>${sign}</button>`;
   return `<article class="plan-card ${r.profile}" data-count-card="${i}">
    <div class="plan-card-head"><div><h2>${p.name}</h2>${r.customized?`<small class="adjusted-plan">已调整${r.origin!==state.alternatives[i].origin?' · 从'+placeLabel(r.origin)+'出发':''}</small>`:''}</div><b class="plan-duration">${durationText(stats.total)}</b></div>
    <div class="plan-metrics"><span>步行 ${(stats.distance/1000).toFixed(2)} km</span>${visits.length?`<span>每站 ${min===max?min:min+'–'+max} 分</span>`:''}</div>
    ${ids.length?`<p class="plan-stops">${ids.slice(0,3).map(id=>esc(shop(id).name)).join(' → ')}${ids.length>3?' …':''}</p>`:''}
    <div class="plan-controls">
     <div class="plan-count" role="group" aria-label="${p.name}店铺数量">
      ${control('less','减少','−',less,minNote)}
      <output aria-live="polite">${visits.length} 家店</output>
      ${control('more','增加','＋',more,'已选完符合偏好的店铺')}
     </div>
     <button class="plan-choose" data-choose-plan="${i}" ${r.ids.length?'':'disabled'}>查看路线 <span>→</span></button>
    </div>
   </article>`;
}
function adjustPlanCount(button){
 const i=Number(button.dataset.planIndex),change=button.dataset.planCount;
 const plan=state.alternatives[i];
 if(!plan||state.page!=='plans')return;
 const old=displayedAlternative(plan),updated=routeCountOptions(old)[change];
 if(!updated)return;
 const adding=change==='more';
 const id=adding?updated.ids.find(id=>!old.ids.includes(id)):old.ids.find(id=>!updated.ids.includes(id));
 state.drafts.set(plan.profile,updated);
 if(state.route===old)state.route=updated;
 // Only replace the affected card. Keep the current row and keyboard focus in place.
 const card=button.closest('.plan-card');
 card.outerHTML=planCard(updated,i);
 const active=$('[data-count-card="'+i+'"]');
 const next=active.querySelector('[data-plan-count="'+change+'"]:enabled')||active.querySelector('.plan-choose');
 next.focus({preventScroll:true});
 toast((adding?'已加入「':'已移除「')+shop(id).name+'」 · '+durationText(routeStats(updated.ids,updated).total),1800);
}
function showPlans(){
 ensureAlternatives();
 const plans=state.alternatives.map(displayedAlternative);
 const available=plans.some(r=>activeStopIds(r).length&&r.available!==false);
 const tags=state.alternatives[0]?.tags||[];
 hidePages('plans');
 $('#plans-view').innerHTML=`
  <div class="page-top"><button class="back-button" data-action="home">${icon('back')}调整偏好</button><span>增减店铺时保留必去店和所选兴趣</span></div>
  <div class="plans-heading"><h1>${available?'选一条路线':'暂时没有合适路线'}</h1></div>
  ${tags.length?`<p class="plan-interest-summary">${tags.map(t=>category(t).name).join(' · ')}</p>`:''}
  ${departureSelector(state.alternatives[0]?.origin)}
  <div class="plan-cards">${plans.map(planCard).join('')}</div>`;
 $('#plans-view').focus({preventScroll:true});
}
function reasonFor(s,r){if(r.firstStopId===s.id)return '你选为第一站';if(r.must.includes(s.id))return '你选定的必去店铺';const p=profileFor(r.profile);return `${category(s.tags[0]).name} · ${p.id==='short'?'沿途顺路，少绕路':p.id==='slow'?'留足时间，慢慢体验':'多一种'+esc(s.subtags[0])+'体验'}`}
function renderRoute(){
 const r=state.route;
 if(!r)return;
 const ids=activeStopIds(r),stats=routeStats(ids,r),profile=profileFor(r.profile),end=endpoint(r);
 let previous=r.origin;
 const stops=r.ids.map((id,i)=>{
  const s=shop(id),skipped=r.progress.skipped.includes(id),visited=r.progress.visited.includes(id);
  const past=r.progress.completedBeforeReroute?.includes(id);
  const number=`<span class="preview-number">${i+1}</span>`;
  if(skipped||past)return `<li class="preview-stop ${skipped?'skipped':'past-stop'}"><div class="preview-stop-content">${number}<div class="preview-stop-main"><span class="stop-name">${esc(s.name)}</span><div class="stop-meta">${skipped?'已跳过':'调整路线前已到访'}</div></div><button class="text-button restore-stop" data-restore="${id}" aria-label="恢复${esc(s.name)}">恢复</button></div></li>`;
  const distance=walkingDistance(previous,id),first=previous===r.origin;
  previous=id;
  return `<li class="preview-stop">
   <div class="leg-note">${first?'从'+placeLabel(r.origin):'步行至下一站'} · ${Math.ceil(distance/65)} 分钟</div>
   <div class="preview-stop-content">${number}<div class="preview-stop-main">
    <button class="stop-name" data-detail="${id}">${esc(s.name)} <span>↗</span></button>
    <div class="stop-meta">${category(s.tags[0]).name} · 停留 ${visitMinutes(s,r)} 分钟 ${r.must.includes(id)?'<em>必去</em>':''}${visited?' · 已到访':''}</div>
    ${r.fromRoam&&r.must.includes(id)&&r.firstStopId!==id?'':`<p>${reasonFor(s,r)}</p>`}<details class="stop-options"><summary>调整</summary><div class="preview-stop-actions"><button data-replace="${id}" ${r.must.includes(id)?'disabled':''}>${r.must.includes(id)?'已锁定必去':'换一家'}</button><button data-remove="${id}" aria-label="移除${esc(s.name)}">移除</button></div></details>
   </div><button class="preview-stop-art" data-detail="${id}" aria-label="查看${esc(s.name)}详情">${placeArtwork(s)}</button></div>
  </li>`;
 }).join('');
 const exitTime=Math.ceil(walkingDistance(ids.at(-1)||r.origin,end)/65);
 $('#route-view').classList.toggle('roam-preview',!!r.fromRoam);
 $('#route-view').innerHTML=`
  <div class="page-top">
   <button class="back-button" data-action="${r.fromRoam?'resume-roam':'plans'}">${icon('back')}${r.fromRoam?'自由漫游':'比较方案'}</button>
   <div class="preview-page-actions">
    <button class="text-button" data-action="share-route" ${ids.length?'':'disabled'}>分享路线</button>
    <button class="text-button" data-action="save-route" ${r.ids.length?'':'disabled'}>${r.savedId&&!r.dirty?'已保存':'保存路线'}</button>
   </div>
  </div>
  ${r.fromRoam?`<div class="preview-heading"><h1 aria-live="polite">预计游玩 ${durationText(stats.total)}</h1></div>`:
    `<div class="preview-heading"><h1>${profile.name}</h1><span>${r.customized?'已调整':'路线预览'}</span></div>`}
  ${departureSelector(r.origin,true)}
  ${r.fromRoam?'':`<div class="preview-stats"><div><b>${durationText(stats.total)}</b><span>预计游玩时间</span></div><small>${ids.length} 站 · 步行 ${stats.walking} 分钟</small></div>`}
  ${routeNotices(r).map(t=>`<p class="route-notice">${t}</p>`).join('')}
  <div class="preview-list-heading"><h2>沿途 ${ids.length} 站</h2><button class="text-button" data-action="add-shop">＋ 加入店铺</button></div>
  <ol class="preview-stops">${stops}</ol>
  ${r.ids.length?`<div class="preview-end">${icon('pin')}结束地点：${placeLabel(end)}<span>${ids.length?'最后一站后':'从出发点'}步行 ${exitTime} 分钟</span></div>`:''}
  <div class="route-bottom"><button class="primary-button" data-action="custom-map" ${r.ids.length?'':'disabled'}>进入定制地图 →</button></div>`;
}
function showRoute(route){
 state.route=routeCopy(route);
 state.drafts.set(route.profile,state.route);
 hidePages('preview');
 renderRoute();
 $('#route-view').focus({preventScroll:true});
}
function changedRoute(){
 Object.assign(state.route,{dirty:true,customized:true,comparison:null});
 renderRoute();
 if($('#roam-dialog').open&&roamState.mode==='custom')refreshJourneyMap();
}
function queueShopForRoute(id){
 if(shop(id)?.kind!=='place')return;
 const adding=!state.must.has(id);
 if(adding)state.must.add(id);
 else state.must.delete(id);
 state.shopMessage=adding?`已加入 ${shop(id).name}`:'已取消加入';
 updateSelection();
 if($('#detail-dialog').open)$('#detail-dialog').close();
 if($('#shop-dialog').open)renderShops();
 else toast(state.shopMessage);
}
// A route started on the free map is one itinerary, not a set of alternatives.
// Keep the viewport outside the saved trip so reopening it uses the current map.
let freeMapView=null;
function inFreeRoam(){
 return $('#roam-dialog').open&&(roamState.mode==='free'||(roamState.mode==='direct'&&roamState.returnMode==='free'));
}
function startSearchRoute(required){
 const fromRoam=inFreeRoam();
 freeMapView=fromRoam?(roamState.mode==='direct'?roamState.returnView:{
  zoom:roamState.zoom,point:mapViewPoint(),follow:roamState.follow,focusedPlace:roamState.focusedPlace
 }):null;
 state.origin='current';
 state.alternatives=[];
 state.drafts.clear();
 const route=createRoute(state.selected,required,state.budget,++state.seed,{
  origin:locationAnchor(),end:state.end,profile:'short'
 });
 return {...route,fromRoam};
}
function generateFromSearch(){
 if(!state.selected.size&&!state.must.size)return;
 const route=inFreeRoam()?startSearchRoute(state.must):null;
 if(!route&&$('#roam-dialog').open)state.origin='current';
 document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
 updateSelection();
 if(route)return showRoute(route);
 generate();
}
function resumeFreeRoam(){
 if(!state.route?.fromRoam)return;
 state.must=new Set(state.route.must);
 home();
 updateSelection();
 openMap('free',freeMapView);
}
function goToShopFirst(id){
 const place=shop(id);
 if(place?.kind!=='place')return;
 const origin=locationAnchor();
 let route=routeForSearch();
 if(!route)route=startSearchRoute(new Set([...state.must,id]));
 const updated=prioritizeStop(route,id,origin);
 showRoute(updated);
 showPrioritizedRouteMap();
}
function addToRoute(id){
 const s=shop(id),r=state.route;
 if(isWashroom(s)){startWashroomNavigation(id);return;}
 if(!r||!s||s.kind==='hotel')return;
 if(r.ids.includes(id)){
  if(!r.progress.skipped.includes(id))return;
  r.progress.skipped=r.progress.skipped.filter(stop=>stop!==id);
 }
 r.must=[...new Set([...r.must,id])];
 r.ids=orderStops([...r.ids.map(shop),s],r).map(stop=>stop.id);
 changedRoute();
 const over=routeOverBudget(r);
 const message=over>0?`已加入 ${s.name}，预计超出计划 ${over} 分钟。`:`已加入 ${s.name}，路线已更新。`;
 if($('#detail-dialog').open)$('#detail-dialog').close();
 if($('#shop-dialog').open){
  state.shopMessage=message;
  renderShops();
 }
 if($('#utility-dialog').open){state.utilityMessage=esc(message);renderUtilities();}
 toast(message);
}
function saveRoute(){
 const r=state.route;
 if(!r?.ids.length)return;
 ensureAlternatives();
 const savedId=r.savedId||`route-${Date.now()}`;
 const copy=routeCopy({...r,savedId,dirty:false,comparisonPlans:state.alternatives.map(plan=>{const draft=displayedAlternative(plan);return missingRouteCategories(draft).length?plan:draft}),comparisonSeed:state.seed});
 const next=[copy,...state.saved.filter(s=>s.savedId!==savedId)].slice(0,12);
 try{
  localStorage.setItem('nantou-routes-v2',JSON.stringify(next));
  state.saved=next;r.savedId=savedId;r.dirty=false;
  renderRoute();toast('已保存路线和到访进度。');
 }catch{
  toast('当前浏览器无法保存，请允许网站存储后重试。');
 }
}
let routeCardRequest=0,routeCardUrl=null,routeCardFile=null;
const routeCardFilename='南头漫游-路线卡片.png';

function clearRouteCard(){
 if(routeCardUrl)URL.revokeObjectURL(routeCardUrl);
 routeCardUrl=null;
 routeCardFile=null;
 const image=$('#route-card-image');
 image.hidden=true;
 image.removeAttribute('src');
 $('#route-card-actions').hidden=true;
 $('#route-card-share').hidden=true;
 $('#route-card-save').removeAttribute('href');
}

function openRouteCard(){
 const route=state.route,dialog=$('#route-card-dialog');
 if(dialog.open||!route)return;
 const ids=activeStopIds(route);
 if(!ids.length)return;
 const snapshot=routeCopy(route);
 const request=++routeCardRequest;
 const status=$('#route-card-status');
 clearRouteCard();
 status.textContent='正在生成路线卡片…';
 dialog.showModal();
 dialog.querySelector('.route-card-preview').scrollTop=0;
 const fail=()=>{status.textContent='暂时无法生成图片，请关闭后重试。'};
 try{
  renderRouteCard(snapshot).toBlob(blob=>{
   if(request!==routeCardRequest||!dialog.open)return;
   if(!blob)return fail();
   routeCardUrl=URL.createObjectURL(blob);
   const image=$('#route-card-image');
   image.src=routeCardUrl;
   image.alt=`南头漫游路线。从${placeLabel(snapshot.origin)}出发，依次经过${ids.map(id=>shop(id).name).join('、')}，到${placeLabel(endpoint(snapshot))}结束。预计总时间 ${durationText(routeStats(ids,snapshot).total)}。`;
   image.hidden=false;
   const save=$('#route-card-save');
   save.href=routeCardUrl;
   save.download=routeCardFilename;
   $('#route-card-actions').hidden=false;
   status.textContent='';
   if(typeof File==='function'&&typeof navigator.share==='function'&&typeof navigator.canShare==='function'){
    routeCardFile=new File([blob],routeCardFilename,{type:'image/png'});
    try{
     $('#route-card-share').hidden=!navigator.canShare({files:[routeCardFile]});
    }catch{
     $('#route-card-share').hidden=true;
    }
   }
  },'image/png');
 }catch{
  fail();
 }
}

async function shareRouteCardImage(){
 if(!routeCardFile)return;
 try{
  await navigator.share({files:[routeCardFile],title:'南头漫游路线'});
 }catch(error){
  if(error.name!=='AbortError'&&$('#route-card-dialog').open){
   $('#route-card-status').textContent='可先保存图片，再发送给朋友。';
  }
 }
}

$('#route-card-dialog').addEventListener('close',()=>{
 if($('#route-card-dialog').open)return;
 ++routeCardRequest;
 clearRouteCard();
});

function reopenSaved(id){
 const saved=state.saved.find(r=>r.savedId===id);
 if(!saved)return;
 const {comparisonPlans,comparisonSeed,...route}=saved;
 freeMapView=null;
 document.querySelectorAll('dialog[open]').forEach(dialog=>dialog.close());
 const original=comparisonPlans?.[0]||route;
 state.selected=new Set(original.tags);
 state.must=new Set(original.must);
 state.budget=null;state.seed=comparisonSeed??route.seed??0;
 state.origin=route.origin.startsWith('loc')?'current':route.origin;
 state.end=route.end;
 state.drafts.clear();
 state.alternatives=routeCopy(comparisonPlans||[]);
 updateSelection();
 showRoute(route);
}
function renderSaved(){
 $('#saved-list').innerHTML=state.saved.length?state.saved.map(r=>{
  const ids=activeStopIds(r);
  return `<article class="saved-list-item"><h3>${r.fromRoam?'自由漫游路线':profileFor(r.profile).name+'，逛逛南头。'}</h3><p>${ids.length} 站 · ${durationText(routeStats(ids,r).total)} · ${placeLabel(r.origin)}出发</p><p>${ids.map(id=>esc(shop(id).name)).join(' · ')}</p><div class="saved-list-actions"><button class="delete-saved" data-delete-saved="${r.savedId}">删除</button><button class="primary-button compact" data-open-saved="${r.savedId}">继续这条路线</button></div></article>`;
 }).join(''):'<div class="empty-state"><h3>还没有保存的散步计划</h3><p>选一点喜欢，生成路线后就能保存。</p></div>';
}
function openUtilities(kind='service',target='origin',filter='all'){state.utilityKind=kind;state.hotelTarget=target;state.utilityFilter=filter;state.utilityMessage='';renderUtilities();if(!$('#utility-dialog').open)$('#utility-dialog').showModal();$('#utility-dialog').scrollTop=0;}
function renderUtilities(){
 const hotel=state.utilityKind==='hotel',items=shops.filter(s=>s.kind===state.utilityKind).sort((a,b)=>Number(isSurvey(b))-Number(isSurvey(a))),filters=['all',...new Set(items.flatMap(s=>s.subtags))];
 $('#utility-dialog').innerHTML=`<div class="sheet-top"><div><p class="eyebrow">${hotel?'A PLACE TO STAY':'A LITTLE HELP NEARBY'}</p><h2 id="utility-title" class="utility-heading">${categoryLogo(hotel?'hotel':'service')}${hotel?'选一家住宿':'身边的公共服务'}</h2></div><button class="icon-button" data-close="utility-dialog" aria-label="关闭${hotel?'住宿':'公共服务'}面板">${icon('close')}</button></div><p class="utility-intro">${hotel?'设为'+(state.hotelTarget==='origin'?'出发点':'结束地点')+'，一起计入路线规划。':'洗手间可点击「出发」，从当前位置直接前往。'}<small>${hotel?'仅显示已录入的住宿':'仅显示已录入的实拍公共服务点'}</small></p>${hotel?'':`<div class="utility-filters">${filters.map(t=>`<button class="subfilter ${state.utilityFilter===t?'active':''}" data-utility-filter="${t}">${t==='all'?'全部':t}</button>`).join('')}</div>`}<div class="utility-feedback" role="status">${state.utilityMessage||''}</div><div class="utility-list">${items.filter(s=>state.utilityFilter==='all'||s.subtags.includes(state.utilityFilter)).map(s=>`<article class="utility-card"><button class="utility-picture" data-detail="${s.id}" aria-label="查看${s.name}详情">${placeArtwork(s)}</button><div><button class="utility-name" data-detail="${s.id}">${s.name} ↗</button><p>${hotel?s.price:s.subtags.join(' · ')+' · 距模拟位置 '+Math.round(walkingDistance(locationAnchor(),s.id))+' m'}</p><small>${s.area} · ${isSurvey(s)?'实地调研':s.floor}</small></div><button class="utility-add" ${isWashroom(s)?`data-direct-navigation="${s.id}" aria-label="出发前往${esc(s.name)}"`:hotel?`data-set-hotel="${s.id}" data-target="${state.hotelTarget}"`:routeEditing()?`data-add-route="${s.id}" ${state.route.ids.includes(s.id)?'disabled':''}`:`data-pending-service="${s.id}" ${state.must.has(s.id)?'disabled':''}`}>${isWashroom(s)?'出发':hotel?'选这里':routeEditing()?(state.route.ids.includes(s.id)?'已加入':'加入路线'):(state.must.has(s.id)?'已加入':'加入待选')}</button></article>`).join('')}</div>`;
}
function chooseHotel(id){state.origin=id;document.querySelectorAll('dialog[open]').forEach(d=>d.close());hidePages('home');renderInterests();toast('已设为出发点，生成时将计入路线。')}
function updateProgress(id,action){
 const r=state.route;
 if(!r?.ids.includes(id))return;
 const p=r.progress;
 p.visited=p.visited.filter(x=>x!==id);
 p.skipped=p.skipped.filter(x=>x!==id);
 const wasCompleted=p.completedBeforeReroute?.includes(id);
 if(wasCompleted)p.completedBeforeReroute=p.completedBeforeReroute.filter(x=>x!==id);
 if(action==='visit')p.visited.push(id);
 if(action==='skip')p.skipped.push(id);
 if(action==='restore'&&(wasCompleted||id===r.firstStopId)){
  r.ids=orderStops(r.ids.map(shop),r).map(stop=>stop.id);
 }
 r.dirty=true;
 renderRoute();
 if($('#roam-dialog').open&&roamState.mode==='custom')refreshJourneyMap();
 toast(action==='visit'?'已标记到访。':action==='skip'?'已跳过这一站，路线与时间已更新。':'已恢复为待到访。');
}
document.addEventListener('click',e=>{
 const mapName=e.target.closest('[data-map-place]');if(mapName){e.preventDefault();focusMapPlace(shop(mapName.dataset.mapPlace));openDetails(mapName.dataset.mapPlace);return;}
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.directNavigation){startWashroomNavigation(b.dataset.directNavigation);return;}
 if(b.dataset.goFirst){goToShopFirst(b.dataset.goFirst);return;}
 if(b.dataset.queueRoute){queueShopForRoute(b.dataset.queueRoute);return;}
 if(b.dataset.close)$('#'+b.dataset.close).close();
 if(b.dataset.browseCategory)openShops(b.dataset.browseCategory);
 if(b.dataset.routeOrigin)chooseRouteOrigin(b.dataset.routeOrigin);
 if(b.dataset.time){state.budget=+b.dataset.time;updateSelection()}
 if(b.dataset.must)setMust(b.dataset.must);
 if(b.dataset.detail)openDetails(b.dataset.detail);
 if(b.dataset.detailPhoto)stepDetailPhoto(+b.dataset.detailPhoto);
 if(b.dataset.openPhoto)openPhoto(b.dataset.openPhoto);
 if(b.dataset.photoStep)stepPhoto(+b.dataset.photoStep);
 if(b.dataset.locatePlace)locatePlaceOnMap(shop(b.dataset.locatePlace));
 if(b.dataset.detailMust){const on=setMust(b.dataset.detailMust);openDetails(b.dataset.detailMust);toast(on?'已设为必去，生成时一定保留。':'已取消必去标记。')}
 if(b.dataset.filter){state.shopFilter=b.dataset.filter;state.subfilter='all';state.shopMessage='';renderShops()}
 if(b.dataset.subfilter){state.subfilter=b.dataset.subfilter;state.shopMessage='';renderShops()}
 if(b.dataset.planCount){adjustPlanCount(b);return;}
 if(b.dataset.choosePlan!==undefined)selectAlternative(Number(b.dataset.choosePlan));
 if(b.dataset.addRoute)addToRoute(b.dataset.addRoute);
 if(b.dataset.replace){const r=state.route,s=getReplacement(r,b.dataset.replace);if(s){r.ids=orderStops(r.ids.map(id=>id===b.dataset.replace?s:shop(id)),r).map(s=>s.id);r.progress.visited=r.progress.visited.filter(id=>r.ids.includes(id));r.progress.skipped=r.progress.skipped.filter(id=>r.ids.includes(id));r.progress.completedBeforeReroute=r.progress.completedBeforeReroute?.filter(id=>r.ids.includes(id))||[];changedRoute();toast('已换成'+s.name+'，路线顺序已更新。')}else toast('暂无同类店铺可替换。')}
 if(b.dataset.remove){const r=state.route,id=b.dataset.remove;r.ids=r.ids.filter(x=>x!==id);r.must=r.must.filter(x=>x!==id);r.progress.visited=r.progress.visited.filter(x=>x!==id);r.progress.skipped=r.progress.skipped.filter(x=>x!==id);r.progress.completedBeforeReroute=r.progress.completedBeforeReroute?.filter(x=>x!==id)||[];if(r.firstStopId===id)r.firstStopId=null;changedRoute();toast('已按你的选择移除这一站。')}
 if(b.dataset.setHotel)chooseHotel(b.dataset.setHotel,b.dataset.target);
 if(b.dataset.utilityFilter){state.utilityFilter=b.dataset.utilityFilter;renderUtilities()}
 if(b.dataset.pendingService&&isWashroom(shop(b.dataset.pendingService))){startWashroomNavigation(b.dataset.pendingService);return;}
 if(b.dataset.pendingService){state.must.add(b.dataset.pendingService);updateSelection();renderUtilities();toast('已加入待选路线，自由漫游仍不规划路线。')}
 if(b.dataset.visit)updateProgress(b.dataset.visit,'visit');if(b.dataset.skip)updateProgress(b.dataset.skip,'skip');if(b.dataset.restore)updateProgress(b.dataset.restore,'restore');
 if(b.dataset.journeyStop){focusMapPlace(shop(b.dataset.journeyStop));openDetails(b.dataset.journeyStop)}
 if(b.dataset.deleteSaved){const next=state.saved.filter(r=>r.savedId!==b.dataset.deleteSaved);try{localStorage.setItem('nantou-routes-v2',JSON.stringify(next));state.saved=next;renderSaved()}catch{toast('当前浏览器无法更新保存记录。')}}
 if(b.dataset.openSaved)reopenSaved(b.dataset.openSaved);
 switch(b.dataset.action){case'home':home();break;case'clear':state.selected.clear();state.must.clear();updateSelection();break;case'browse':openShops('all');break;case'generate':generate();break;case'generate-from-search':generateFromSearch();break;case'resume-roam':resumeFreeRoam();break;case'plans':showPlans();break;case'add-shop':openShops('all','route');break;case'save-route':saveRoute();break;case'share-route':openRouteCard();break;case'share-card-image':shareRouteCardImage();break;case'saved':renderSaved();$('#saved-dialog').showModal();break;case'map-search':openShops('all',roamState.mode==='custom'?'route':'search');break;case'roam':openFreeRoam();break;case'custom-map':openCustomMap();break;case'pick-origin-hotel':openUtilities('hotel','origin');break;case'services':openUtilities('service');break;case'wc':openUtilities('service','origin','洗手间');break;}
});
document.addEventListener('change',e=>{const t=e.target;if(t.matches('[data-interest-select]')){t.checked?state.selected.add(t.dataset.interestSelect):state.selected.delete(t.dataset.interestSelect);updateSelection()}if(t.name==='origin'){state.origin=t.value;updateSelection()}});
$('#shop-search').addEventListener('input',e=>{state.search=e.target.value.trim();state.shopMessage='';renderShops({resultsOnly:true})});
if (!merchantPreviewNonce) {
 $('#brand-icon').innerHTML=doodleIllustration('history');fillAllIcons();renderInterests();
}
