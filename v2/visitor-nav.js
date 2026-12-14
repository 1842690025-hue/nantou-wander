// Keep one working tab bar inside the current native modal. The map and its
// trip stay mounted beneath the two tabs so Back restores the same view.
const visitorNav=$('.visitor-nav'), visitorDialog=$('#visitor-dialog');
function placeVisitorNav(){
 if(merchantPreviewNonce)return;
 const map=$('#roam-dialog');
 const target=visitorDialog.open?visitorDialog:map.open?map:document.body;
 if(visitorNav.parentElement!==target)target.append(visitorNav);
 const current=visitorDialog.open?visitorDialog.dataset.tab:!map.open&&state.page==='home'?'home':null;
 for(const button of visitorNav.querySelectorAll('button')){
  if(button.dataset.visitorTab===current)button.setAttribute('aria-current','page');
  else button.removeAttribute('aria-current');
 }
}

function visitorPhoto(place){
 const media=place.media?.[0];
 return media? `<img src="${esc(photoSource(media.src))}" alt="" loading="lazy">`:icon('store');
}
function visitorPlace(place){
 return `<button class="visitor-place" data-detail="${esc(place.id)}">
  ${visitorPhoto(place)}<strong>${esc(place.name)}</strong><small>${esc(place.street)}</small>
 </button>`;
}
function visitorEvents(){
 const events=shops.flatMap(place=>MerchantStore.visibleActivities(place).map(activity=>({
  place,activity,status:MerchantStore.activityStatus(activity)
 })));
 events.sort((a,b)=>a.status===b.status?(a.activity.start||'').localeCompare(b.activity.start||''):a.status==='进行中'?-1:1);
 if(events.length)return events.map(({place,activity,status})=>{
  const date=activity.start||activity.end?`${activity.start||'即日起'} 至 ${activity.end||'长期有效'}`:'持续活动';
  return `<button class="event-entry" data-detail="${esc(place.id)}">
    <span class="event-date"><b class="${status==='进行中'?'live':''}">${status}</b>${esc(date)}</span>
    <strong>${esc(activity.title)}</strong>
    ${activity.description?`<span class="event-desc">${esc(activity.description)}</span>`:''}
    <span class="event-store">${visitorPhoto(place)}<span>${esc(place.name)}<small>${esc(place.street)}</small></span><i aria-hidden="true">›</i></span>
   </button>`;
 }).join('');
 const nearby=['main-045','lane-024','main-033','lane-010'].map(shop).filter(Boolean);
 return `<div class="event-empty">
   <svg viewBox="0 0 112 84" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">
     <path d="M69 38 89 44 54 70 21 61 33 51M72 27 91 32 53 57 19 47 32 38" fill="#fdfaf2"/>
     <path d="M18 33 55 10 90 19 52 44Z" fill="#e9be3a" stroke="none"/>
     <path d="M16 34 54 13 88 21 51 46Z M40 32l17-10 M49 35l11-6M15 20l-6-4m15-2-2-7m73 44 7 2m-12 5 4 6"/>
   </svg>
   <h2>暂时没有新活动</h2>
   <p>商家发布活动后，就能在这里看到。</p>
  </div>
  <div class="visitor-subhead"><h2>逛逛小店</h2><button data-action="browse">查看全部 <span aria-hidden="true">›</span></button></div>
  <div class="visitor-grid">${nearby.map(visitorPlace).join('')}</div>`;
}
function visitorProfile(){
 const trip=state.route;
 const visited=[...new Set([trip,...state.saved].flatMap(r=>r?.progress?.visited||[]))].map(shop).filter(Boolean);
 const must=[...(routeEditing()?trip.must:state.must)].map(shop).filter(Boolean);
 const currentMap=$('#roam-dialog').open;
 const list=(symbol,title,places,hint)=>`<details class="visitor-list">
  <summary class="visitor-row">${icon(symbol)}${title}<small>${places.length} 家</small><i aria-hidden="true">›</i></summary>
  ${places.length?`<div class="visitor-grid">${places.map(visitorPlace).join('')}</div>`:`<p>${hint}</p>`}
 </details>`;
 return `<div class="visitor-cover">
  <div><h2>我的漫游</h2><p>已到访 ${visited.length} 家店铺</p></div>
  <svg viewBox="0 0 134 88" aria-hidden="true" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">
   <circle cx="84" cy="34" r="27" stroke="none" fill="#e8bd39"/>
   <path d="M8 77h116M23 77V47l86-.5.6 30M32 48l-.2 28m68-29v29M44 76V58m44 0v18" fill="#fff9ed"/>
   <path d="M16 31q17 6 21-9h57q6 13 22 9l-7 16-86 1Z" fill="#35495b"/>
   <path d="M34 35v6m10-8v8m11-9v9m11-9v9m11-9v9m11-8v8m10-6v6" stroke="#eee7d6" stroke-width="1.6"/>
   <path d="M55 76v-9c0-15 22-15 22 0v9Z" fill="#35495b"/>
   <path d="M17 14q6-1 9 4 2-5 7-6m77 2q4 0 6 3 1-4 6-5M3 70h9m106-6h9"/>
  </svg>
 </div>
 ${currentMap||trip?.ids.length?`<button class="visitor-row" ${currentMap?'data-close="visitor-dialog"':'data-close="visitor-dialog" data-action="custom-map"'}>${icon('walk')}${currentMap?'返回'+esc($('#roam-title').textContent):'继续上次路线'}<i aria-hidden="true">›</i></button>`:''}
 <button class="visitor-row" data-action="saved">${icon('bookmark')}我的路线<small>${state.saved.length} 条</small><i aria-hidden="true">›</i></button>
 ${list('heart','必去店铺',must,'在店铺详情里选择「设为必去地点」，就能在这里看到。')}
 ${list('pin','到访记录',visited,'在定制地图中标记「已到访」，这里就会记录你的足迹。')}
 <a class="visitor-row visitor-merchant" href="merchant.html" target="_blank" rel="noopener">${icon('store')}商家入口<i aria-hidden="true">↗</i></a>`;
}
function refreshVisitorTab(reset=false){
 if(!visitorDialog.open)return;
 const me=visitorDialog.dataset.tab==='me',content=$('#visitor-content');
 const top=reset?0:content.scrollTop;
 const expanded=reset?[]:[...content.querySelectorAll('details')].map(d=>d.open);
 $('#visitor-title').textContent=me?'个人中心':'活动';
 content.innerHTML=me?visitorProfile():visitorEvents();
 content.querySelectorAll('details').forEach((d,i)=>d.open=!!expanded[i]);
 content.scrollTop=top;
}
if(!merchantPreviewNonce){
 const observer=new MutationObserver(placeVisitorNav);
 for(const modal of [visitorDialog,$('#roam-dialog')])observer.observe(modal,{attributes:true,attributeFilter:['open']});
 for(const page of [$('#plans-view'),$('#route-view')])observer.observe(page,{attributes:true,attributeFilter:['hidden']});
 for(const modal of [$('#saved-dialog'),$('#shop-dialog'),$('#detail-dialog')]){
  modal.addEventListener('close',()=>{if(visitorDialog.open&&visitorDialog.dataset.tab==='me')refreshVisitorTab()});
 }
 visitorNav.addEventListener('click',e=>{
  const tab=e.target.closest('[data-visitor-tab]')?.dataset.visitorTab;
  if(!tab)return;
  if(tab==='home'){
   home();
   placeVisitorNav();
   return;
  }
  if(visitorDialog.open&&visitorDialog.dataset.tab===tab){$('#visitor-content').scrollTop=0;return}
  visitorDialog.dataset.tab=tab;
  if(!visitorDialog.open)visitorDialog.showModal();
  placeVisitorNav();
  refreshVisitorTab(true);
 });
}
