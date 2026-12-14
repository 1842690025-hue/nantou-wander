/* Rehydrate and synchronize local merchant edits without changing the current trip. */
function merchantContent(shop) {
 if (shop.kind !== 'place' && shop.kind !== 'hotel') return '';
 const activities = MerchantStore.visibleActivities(shop);
 const updated = shop.merchantUpdatedAt ? new Date(shop.merchantUpdatedAt).toLocaleString('zh-CN', {
  month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hour12:false
 }) : '';
 const cards = activities.map(activity => {
  const dates = activity.start || activity.end
   ? `${esc(activity.start || '即日起')} — ${esc(activity.end || '持续进行')}`
   : '持续活动';
  return `<article class="visitor-activity">
   <span>${MerchantStore.activityStatus(activity)}</span>
   <h4>${esc(activity.title)}</h4>
   ${activity.description ? `<p>${esc(activity.description)}</p>` : ''}
   <small>${dates}</small>
  </article>`;
 }).join('');
 return `<section class="merchant-content" aria-labelledby="detail-activity-title">
  <div class="merchant-content-heading">
   <h3 id="detail-activity-title">店铺活动</h3>
   ${updated ? `<p class="merchant-updated">商家更新 · ${esc(updated)}</p>` : ''}
  </div>
  ${cards || '<p class="merchant-activity-empty">暂无活动</p>'}
 </section>`;
}
async function syncMerchantRecords(id,initial=false){
 try{
  const records=id?[await MerchantStore.get(id)]:await MerchantStore.getAll(),changed=[];
  for(const r of records){if(!r)continue;const s=shop(r.id);if(!s||!['place','hotel'].includes(s.kind)||s.merchantRevision>=r.revision)continue;MerchantStore.apply(s,r);changed.push(s.id)}
  if(!changed.length)return;
  if($('#shop-dialog').open){const scroll=$('#shop-dialog').scrollTop;renderShops();$('#shop-dialog').scrollTop=scroll}
  if(state.page==='preview')renderRoute();
  if($('#detail-dialog').open&&changed.includes(detailPlaceId)){const scroll=$('#detail-dialog').scrollTop;openDetails(detailPlaceId);$('#detail-dialog').scrollTop=scroll}
  if($('#photo-dialog').open&&changed.includes(photoPlaceId)){photoIndex=Math.min(photoIndex,shop(photoPlaceId).media.length-1);stepPhoto(0)}
  if($('#roam-dialog').open)updateRoamPosition();
  if(typeof refreshVisitorTab==='function')refreshVisitorTab();
  if(!initial)toast('店铺资料已更新。');
 }catch(e){if(initial)console.warn('Merchant updates unavailable:',e.message);else toast('店铺更新暂时无法读取，请稍后重试。')}
}
async function startMerchantVisitor() {
 MerchantStore.subscribe(id=>syncMerchantRecords(id));
 window.addEventListener('focus',()=>syncMerchantRecords());
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncMerchantRecords()});
 await syncMerchantRecords(null,true);
 let query=location.search;try{if(!query&&window.parent!==window)query=window.parent.location.search}catch{}
 const id=new URLSearchParams(query).get('store');if(id&&shop(id))openDetails(id);
}

function startMerchantDraftPreview(nonce) {
 const origin = window.origin;
 const send = type => window.top.postMessage({type, nonce}, origin);
 function receiveDraft(event) {
  const message = event.data;
  if (event.source !== window.top || event.origin !== origin
      || message?.type !== 'nantou-merchant-preview-draft' || message.nonce !== nonce) return;
  window.removeEventListener('message', receiveDraft);
  try {
   const record = message.record;
   const place = shop(record?.id);
   if (!place || !['place', 'hotel'].includes(place.kind)) throw new Error('Invalid preview shop');
   // This catalog is private to the preview iframe. Never load or publish shared records here.
   MerchantStore.apply(place, record);
   openDetails(place.id);
   send('nantou-merchant-preview-rendered');
  } catch {
   send('nantou-merchant-preview-error');
  }
 }
 window.addEventListener('message', receiveDraft);
 $('#detail-dialog').addEventListener('cancel', event => {
  event.preventDefault();
  send('nantou-merchant-preview-close');
 });
 send('nantou-merchant-preview-ready');
}

if (merchantPreviewNonce) startMerchantDraftPreview(merchantPreviewNonce);
else startMerchantVisitor();
