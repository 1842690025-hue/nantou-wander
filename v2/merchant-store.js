/* Shared browser-local merchant records. Public reads, with prototype ownership checks before writes. Not a server security boundary. */
const MerchantStore=(()=>{
 const DB='nantou-merchant-v1',TABLE='shops',SIGNAL='nantou-merchant-update',listeners=new Set();let dbPromise,channel;
 const clean=(value,max)=>String(value??'').trim().slice(0,max);
 const validDate=s=>!s||/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 function normalize(raw){
  if(!raw||!/^(?:main-\d{3}(?:-upper)?|lane-\d{3})$/.test(raw.id))throw new Error('店铺资料无效，请重新登录。');
  const productTags=[...new Set((raw.productTags||[]).map(t=>clean(t,16)).filter(Boolean))];
  if(!productTags.length||productTags.length>8)throw new Error('请选择 1–8 个商品类别。');
  const photos=(raw.photos||[]).map(p=>({id:clean(p.id,80),src:String(p.src||''),alt:clean(p.alt,80)||'商家上传照片',name:clean(p.name,100),source:'merchant'}));
  if(photos.length>6||new Set(photos.map(p=>p.id)).size!==photos.length)throw new Error('最多上传 6 张照片。');
  if(photos.some(p=>!/^upload-[\w-]+$/.test(p.id)||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.src)||p.src.length>2400000))throw new Error('照片格式无效，请重新选择 JPG、PNG 或 WebP 图片。');
  const activities=(raw.activities||[]).map(a=>({id:clean(a.id,80),title:clean(a.title,40),description:clean(a.description,300),start:clean(a.start,10),end:clean(a.end,10),enabled:a.enabled!==false}));
  if(activities.length>3)throw new Error('最多保留 3 条活动。');
  for(const a of activities){if(!a.title)throw new Error('请填写活动标题，或移除空白活动。');if(!validDate(a.start)||!validDate(a.end)||a.start&&a.end&&a.start>a.end)throw new Error('请检查活动日期，结束日期不能早于开始日期。');}
  return {id:raw.id,productTags,photos,cover:clean(raw.cover,180),activities};
 }
 function today(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
 function activityStatus(a,date=today()){return !a.enabled?'已下架':a.end&&a.end<date?'已结束':a.start&&a.start>date?'即将开始':'进行中'}
 function visibleActivities(s){return (s.merchantActivities||[]).filter(a=>['进行中','即将开始'].includes(activityStatus(a)))}
 function apply(place,raw){
  const r=normalize(raw),base=place._surveyMedia||(place._surveyMedia=place.media.map(m=>({...m})));
  const media=[...base.map(m=>({...m})),...r.photos.map(p=>({...p}))],cover=media.findIndex(p=>(p.id||p.src)===r.cover);
  if(cover>0)media.unshift(...media.splice(cover,1));
  place.media=media;place.subtags=r.productTags;place.merchantActivities=r.activities;place.merchantUpdatedAt=raw.updatedAt;place.merchantRevision=raw.revision;
  return place;
 }
 function open(){
  if(dbPromise)return dbPromise;
  dbPromise=new Promise((resolve,reject)=>{
   if(typeof indexedDB==='undefined')return reject(new Error('当前浏览器不能保存资料，请使用普通浏览模式。'));
   const request=indexedDB.open(DB,1);
   request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(TABLE))request.result.createObjectStore(TABLE,{keyPath:'id'})};
   request.onsuccess=()=>{const db=request.result;db.onversionchange=()=>{db.close();dbPromise=null};resolve(db)};
   request.onerror=()=>reject(new Error('无法打开本地资料，请检查浏览器存储设置。'));
   request.onblocked=()=>reject(new Error('请关闭旧版商家页面后重试。'));
  });return dbPromise;
 }
 async function getAll(){const db=await open();return new Promise((resolve,reject)=>{const req=db.transaction(TABLE).objectStore(TABLE).getAll();req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
 async function get(id){const db=await open();return new Promise((resolve,reject)=>{const req=db.transaction(TABLE).objectStore(TABLE).get(id);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error)})}
 function emit(id){listeners.forEach(fn=>fn(id))}
 async function save(raw,expectedRevision=0){
  if(typeof MerchantAuth==='undefined')throw Object.assign(new Error('请先登录自己的商家账号。'),{code:'AUTH'});
  const actor=MerchantAuth.requireShop(raw?.id),record=normalize(raw),db=await open();
  if(MerchantAuth.requireShop(record.id)!==actor)throw Object.assign(new Error('登录状态已改变，请重新登录。'),{code:'AUTH'});
  const saved=await new Promise((resolve,reject)=>{
   const tx=db.transaction(TABLE,'readwrite'),store=tx.objectStore(TABLE),read=store.get(record.id);let result,conflict=false,authError=null;
   read.onsuccess=()=>{try{if(MerchantAuth.requireShop(record.id)!==actor)throw Object.assign(new Error('登录状态已改变，请重新登录。'),{code:'AUTH'})}catch(e){authError=e;tx.abort();return;}const previous=read.result;if((previous?.revision||0)!==expectedRevision){conflict=true;tx.abort();return;}result={...record,updatedAt:new Date().toISOString(),revision:(previous?.revision||0)+1};store.put(result)};
   tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(authError||Object.assign(new Error(conflict?'这家店已在另一页面更新，请重新载入最新资料后编辑。':'保存失败，可能是浏览器存储空间不足；请减少照片后重试。'),{code:conflict?'CONFLICT':'STORAGE'}));
   tx.onerror=()=>{};
  });
  channel?.postMessage({id:saved.id});try{localStorage.setItem(SIGNAL,JSON.stringify({id:saved.id,at:Date.now(),nonce:Math.random()}))}catch{}
  emit(saved.id);return saved;
 }
 if(typeof window!=='undefined'){
  if(typeof BroadcastChannel!=='undefined'){channel=new BroadcastChannel(SIGNAL);channel.onmessage=e=>emit(e.data?.id)}
  window.addEventListener('storage',e=>{if(e.key===SIGNAL){try{emit(JSON.parse(e.newValue)?.id)}catch{}}});
 }
 return {normalize,apply,activityStatus,visibleActivities,getAll,get,save,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)}};
})();
if(typeof module!=='undefined')module.exports=MerchantStore;
