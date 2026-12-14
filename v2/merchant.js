const mq=s=>document.querySelector(s),me=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const merchantPlaces=placeCatalog.filter(s=>s.kind==='place'||s.kind==='hotel');
const merchantPhoto=src=>typeof embeddedSurveyPhotos==='undefined'?src:embeddedSurveyPhotos[src]||src;
const suggestions={food:['正餐','小吃','甜品','面包','咖啡','奶茶','茶饮','酒饮'],retail:['生活杂货','文创','礼品','香氛','饰品','潮玩'],craft:['陶艺','首饰手作','皮具','木作','拓印','DIY'],fashion:['复古服饰','女装','男装','配饰','旅拍','肖像摄影'],history:['古建参观','历史展览','非遗体验'],art:['艺术展览','插画','摄影展','独立出版'],hotel:['住宿','民宿','长住']};
let currentShop=null,draft=null,revision=0,dirty=false,busy=false,activeTab='photos',updatedAt=null,loadToken=0,messageTimer;
const visitorBase=mq('#visitor-link').getAttribute('href');
const previewDialog = mq('#merchant-preview-dialog');
const previewFrame = mq('#merchant-preview-frame');
const previewStatus = mq('#merchant-preview-status');
let activeMerchantPreview = null;

function clearMerchantPreview() {
 if (!activeMerchantPreview) return;
 clearTimeout(activeMerchantPreview.timeout);
 activeMerchantPreview = null;
 previewFrame.hidden = true;
 previewFrame.removeAttribute('src');
}

function closeMerchantPreview() {
 clearMerchantPreview();
 if (previewDialog.open) previewDialog.close();
}

function failMerchantPreview() {
 clearMerchantPreview();
 previewStatus.textContent = '暂时无法加载游客端预览。请返回编辑后重试。';
 previewStatus.hidden = false;
}

function openMerchantPreview() {
 if (!draft || busy || previewDialog.open) return;
 error();
 try {
  const actor = MerchantAuth.requireShop(draft.id);
  const url = new URL(visitorBase, window.location.href);
  if (window.origin === 'null' || url.origin !== window.origin) {
   throw new Error('请使用本机商家预览链接查看发布效果。');
  }
  const record = {
   ...MerchantStore.normalize(draft),
   updatedAt: dirty ? new Date().toISOString() : updatedAt,
   revision
  };
  const nonce = crypto.randomUUID();
  url.hash = 'merchant-preview=' + nonce;
  const timeout = setTimeout(failMerchantPreview, 20000);
  activeMerchantPreview = {actor, nonce, record, timeout};
  mq('#merchant-preview-note').textContent = dirty ? '仅自己可见 · 草稿尚未发布' : '仅自己可见 · 游客端效果';
  previewStatus.textContent = '正在加载预览…';
  previewStatus.hidden = false;
  previewFrame.hidden = true;
  previewDialog.showModal();
  previewFrame.src = url.href;
 } catch (e) {
  closeMerchantPreview();
  if (e.code === 'AUTH') return showLogin(e.message);
  error(e.message);
  mq('#merchant-error').scrollIntoView({block:'nearest'});
 }
}

function receiveMerchantPreview(event) {
 const preview = activeMerchantPreview;
 if (!preview || event.origin !== window.origin || event.data?.nonce !== preview.nonce) return;
 const detailWindow = previewFrame.contentWindow?.frames[0];
 if (!detailWindow || event.source !== detailWindow) return;
 if (MerchantAuth.current() !== preview.actor) return showLogin('登录已过期，请重新登录。');

 switch (event.data.type) {
  case 'nantou-merchant-preview-ready':
   detailWindow.postMessage({type:'nantou-merchant-preview-draft', nonce:preview.nonce, record:preview.record}, event.origin);
   break;
  case 'nantou-merchant-preview-rendered':
   clearTimeout(preview.timeout);
   previewStatus.hidden = true;
   previewFrame.hidden = false;
   break;
  case 'nantou-merchant-preview-error':
   failMerchantPreview();
   break;
  case 'nantou-merchant-preview-close':
   closeMerchantPreview();
   break;
 }
}

function message(text){mq('#merchant-message').textContent=text;mq('#merchant-message').hidden=false;clearTimeout(messageTimer);messageTimer=setTimeout(()=>mq('#merchant-message').hidden=true,3000)}
function error(text=''){mq('#merchant-error').textContent=text;mq('#merchant-error').hidden=!text}
function draftFrom(s,r){return r?JSON.parse(JSON.stringify(r)):{id:s.id,productTags:[...s.subtags],photos:[],cover:s.media[0]?.src||'',activities:[]}}
function savedLabel(){return updatedAt?'上次更新 · '+new Date(updatedAt).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):'尚未更新 · 调研资料已备好'}
function syncSave(){mq('#merchant-editor').inert=busy;mq('#merchant-preview').disabled=busy;mq('#merchant-save').disabled=busy||!dirty;mq('#merchant-save').textContent=busy?'正在处理…':'保存并更新';mq('#merchant-logout').disabled=busy;mq('#merchant-upload').disabled=busy;mq('#save-caption').textContent=dirty?'有未保存的修改':'保存后，游客地图立即更新';mq('#merchant-save-state').textContent=dirty?'修改尚未保存':savedLabel();mq('#merchant-save-state').classList.toggle('updated',!!updatedAt&&!dirty)}
function changed(){dirty=true;syncSave();error()}
async function editOwnShop(){
 const actor=MerchantAuth.current();if(!actor)return showLogin();const id=actor.shopId,shop=merchantPlaces.find(s=>s.id===id);if(!shop)return showLogin('账号未绑定有效店铺，请联系运营方。');const token=++loadToken;
 try{MerchantAuth.requireShop(id);const record=await MerchantStore.get(id);if(token!==loadToken||MerchantAuth.requireShop(id)!==actor)return;currentShop=shop;draft=draftFrom(shop,record);revision=record?.revision||0;updatedAt=record?.updatedAt||null;dirty=false;mq('#merchant-conflict').hidden=true;mq('#merchant-login').hidden=true;mq('#merchant-editor').hidden=false;mq('#merchant-save-bar').hidden=false;mq('#visitor-link').href=visitorBase+'?store='+encodeURIComponent(id);mq('#merchant-shop-heading').innerHTML=`${categoryLogo(shop.tags[0])}<div><h1>${me(shop.name)}</h1><p>${me(categoryLogos[shop.tags[0]]?.name)} · ${me(shop.street)}</p><small class="bound-account">已绑定账号 · ${me(actor.username)}</small></div>`;renderEditor();showTab('photos');window.scrollTo(0,0)}catch(e){if(token!==loadToken)return;if(e.code==='AUTH')showLogin(e.message);else showLogin('店铺资料暂时无法读取，请重试。')}
}
function showLogin(note=''){
 closeMerchantPreview();
 MerchantAuth.logout();loadToken++;currentShop=null;draft=null;revision=0;dirty=false;busy=false;updatedAt=null;
 mq('#merchant-editor').hidden=true;mq('#merchant-editor').inert=false;mq('#merchant-save-bar').hidden=true;mq('#merchant-login').hidden=false;mq('#visitor-link').href=visitorBase;mq('#merchant-conflict').hidden=true;
 for(const id of ['merchant-shop-heading','merchant-photos','merchant-activities','merchant-tags'])mq('#'+id).innerHTML='';
 mq('#custom-tag').value='';mq('#merchant-upload').value='';mq('#merchant-login-form').reset();mq('#merchant-password').type='password';mq('#toggle-password').textContent='显示';mq('#toggle-password').setAttribute('aria-label','显示密码');mq('#toggle-password').setAttribute('aria-pressed','false');mq('#login-error').textContent=note;mq('#login-error').hidden=!note;error();window.scrollTo(0,0);
}
async function loginMerchant(e){
 e.preventDefault();const button=mq('#merchant-login-submit');if(button.disabled)return;button.disabled=true;button.textContent='正在登录…';mq('#login-error').hidden=true;
 try{await MerchantAuth.login(mq('#merchant-username').value,mq('#merchant-password').value);mq('#merchant-password').value='';await editOwnShop();}
 catch(e){mq('#merchant-password').value='';mq('#login-error').textContent=e.message;mq('#login-error').hidden=false;mq('#merchant-password').focus()}
 finally{button.disabled=false;button.textContent='登录我的店铺 →'}
}
function renderPhotos(){
 const all=[...currentShop.media.map(m=>({...m,key:m.src})),...draft.photos.map(p=>({...p,key:p.id}))],cover=draft.cover||all[0]?.key;
 mq('#upload-count').textContent=draft.photos.length+' / 6';mq('#merchant-photos').innerHTML=all.map(p=>`<article class="merchant-photo"><img src="${me(merchantPhoto(p.src))}" alt="${me(p.alt)}"><span class="photo-source">${p.source==='merchant'?'新上传':'调研照片'}</span><div class="photo-actions">${cover===p.key?'<span class="cover-label">✓ 当前封面</span>':`<button data-cover-photo="${me(p.key)}">设为封面</button>`}${p.source==='merchant'?`<button data-remove-photo="${p.id}" aria-label="移除${me(p.name||'上传照片')}">移除</button>`:''}</div></article>`).join('');
}
function renderActivities(){mq('#activity-count').textContent=draft.activities.length+' / 3';mq('#add-activity').disabled=draft.activities.length>=3;mq('#merchant-activities').innerHTML=draft.activities.length?draft.activities.map((a,i)=>`<article class="activity-card" data-activity-id="${me(a.id)}"><div class="activity-card-head"><span>活动 ${i+1} · ${MerchantStore.activityStatus(a)}</span><button data-remove-activity="${me(a.id)}">移除活动</button></div><label class="field-label" for="activity-title-${i}">活动标题</label><input id="activity-title-${i}" data-activity-field="title" value="${me(a.title)}" maxlength="40" placeholder="例如：周末手作体验日"><label class="field-label" for="activity-description-${i}">活动内容</label><textarea id="activity-description-${i}" data-activity-field="description" maxlength="300" placeholder="介绍活动亮点、参与方式或优惠内容">${me(a.description)}</textarea><div class="date-fields"><div><label class="field-label" for="activity-start-${i}">开始日期（选填）</label><input id="activity-start-${i}" type="date" data-activity-field="start" value="${me(a.start)}"></div><div><label class="field-label" for="activity-end-${i}">结束日期（选填）</label><input id="activity-end-${i}" type="date" data-activity-field="end" value="${me(a.end)}"></div></div><label class="activity-toggle"><input type="checkbox" data-activity-field="enabled" ${a.enabled?'checked':''}>在游客端展示这条活动</label></article>`).join(''):'<div class="activity-empty">暂时没有活动<br>上新、优惠、体验课，都可以在这里分享。</div>'}
function renderTags(){const tags=[...new Set([...currentShop.subtags,...(suggestions[currentShop.tags[0]]||[]),...draft.productTags])];mq('#tag-count').textContent=draft.productTags.length+' / 8';mq('#merchant-tags').innerHTML=tags.map(t=>`<button data-product-tag="${me(t)}" aria-pressed="${draft.productTags.includes(t)}">${draft.productTags.includes(t)?'✓ ':''}${me(t)}</button>`).join('')}
function renderEditor(){renderPhotos();renderActivities();renderTags();syncSave();error()}
function showTab(id){activeTab=id;document.querySelectorAll('[data-merchant-tab]').forEach(b=>{const on=b.dataset.merchantTab===id;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1});document.querySelectorAll('.editor-panel').forEach(p=>p.hidden=p.id!=='panel-'+id)}
function toggleTag(tag){if(draft.productTags.includes(tag))draft.productTags=draft.productTags.filter(t=>t!==tag);else{if(draft.productTags.length>=8)return error('最多选择 8 个商品类别。');draft.productTags.push(tag)}changed();renderTags()}
function addTag(){const t=mq('#custom-tag').value.trim();if(!t)return;if(draft.productTags.includes(t)){message('这个类别已经选好了。');return;}toggleTag(t);if(draft.productTags.includes(t))mq('#custom-tag').value=''}
async function compressPhoto(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error(file.name+'：请选择 JPG、PNG 或 WebP 图片。');
 if(file.size>10*1024*1024)throw new Error(file.name+'：超过 10 MB，请选择较小的图片。');
 const url=URL.createObjectURL(file);
 try{const img=new Image();await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(new Error(file.name+'：无法读取这张图片。'));img.src=url});if(img.naturalWidth*img.naturalHeight>60000000)throw new Error('照片尺寸过大，请先缩小后再上传。');const scale=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.round(img.naturalWidth*scale);canvas.height=Math.round(img.naturalHeight*scale);const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);return {id:'upload-'+crypto.randomUUID(),src:canvas.toDataURL('image/jpeg',.84),name:file.name,alt:currentShop.name+' · 商家上传照片',source:'merchant'};}finally{URL.revokeObjectURL(url)}
}
async function uploadPhotos(files){if(!currentShop||busy)return;const remaining=6-draft.photos.length;if(files.length>remaining){error('还可以上传 '+remaining+' 张，请减少本次选择的图片数量。');return;}busy=true;syncSave();let added=0,errors=[];for(const f of files){try{const p=await compressPhoto(f);draft.photos.push(p);if(!added&&!draft.cover.startsWith('upload-'))draft.cover=p.id;added++;dirty=true}catch(e){errors.push(e.message)}}busy=false;mq('#merchant-upload').value='';renderPhotos();syncSave();error(errors.join(' '));if(added)message('已添加 '+added+' 张照片，保存后同步到地图。')}
async function saveMerchant(){if(busy||!dirty)return;const token=loadToken,actor=MerchantAuth.current();busy=true;syncSave();error();try{const saved=await MerchantStore.save(draft,revision);if(token!==loadToken||MerchantAuth.current()!==actor)return;draft=JSON.parse(JSON.stringify(saved));revision=saved.revision;updatedAt=saved.updatedAt;dirty=false;mq('#merchant-conflict').hidden=true;message('已保存，游客地图已同步更新。')}catch(e){if(token!==loadToken)return;error(e.message);if(e.code==='CONFLICT')mq('#merchant-conflict').hidden=false;if(e.code==='AUTH')showLogin(e.message)}finally{if(token===loadToken){busy=false;syncSave()}}}
async function checkExternal(id){if(!currentShop||busy||id&&id!==currentShop.id)return;const shop=currentShop,token=loadToken,actor=MerchantAuth.current();if(!actor)return showLogin('登录已过期，请重新登录。');try{const r=await MerchantStore.get(shop.id);if(token!==loadToken||currentShop!==shop||MerchantAuth.current()!==actor)return;if((r?.revision||0)!==revision){if(dirty)mq('#merchant-conflict').hidden=false;else{draft=draftFrom(shop,r);revision=r?.revision||0;updatedAt=r?.updatedAt||null;renderEditor();}}}catch{}}
mq('#merchant-login-form').addEventListener('submit',loginMerchant);
mq('#toggle-password').addEventListener('click',()=>{const field=mq('#merchant-password'),shown=field.type==='password';field.type=shown?'text':'password';mq('#toggle-password').textContent=shown?'隐藏':'显示';mq('#toggle-password').setAttribute('aria-label',shown?'隐藏密码':'显示密码');mq('#toggle-password').setAttribute('aria-pressed',String(shown))});
mq('#merchant-upload').addEventListener('change',e=>uploadPhotos([...e.target.files]));
mq('#merchant-save').addEventListener('click',saveMerchant);
mq('#merchant-preview').addEventListener('click',openMerchantPreview);
mq('#close-merchant-preview').addEventListener('click',closeMerchantPreview);
previewDialog.addEventListener('cancel',event=>{
 event.preventDefault();
 closeMerchantPreview();
});
window.addEventListener('message',receiveMerchantPreview);
mq('#merchant-logout').addEventListener('click',()=>dirty?mq('#discard-dialog').showModal():showLogin());
mq('#keep-editing').addEventListener('click',()=>mq('#discard-dialog').close());
mq('#discard-changes').addEventListener('click',()=>{mq('#discard-dialog').close();showLogin()});
mq('#reload-merchant').addEventListener('click',()=>editOwnShop());
mq('#add-tag').addEventListener('click',addTag);mq('#custom-tag').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addTag()}});
mq('#add-activity').addEventListener('click',()=>{if(draft.activities.length>=3)return;draft.activities.push({id:'activity-'+crypto.randomUUID(),title:'',description:'',start:'',end:'',enabled:true});changed();renderActivities();mq('#activity-title-'+(draft.activities.length-1)).focus()});
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled||busy)return;if(b.dataset.merchantTab)showTab(b.dataset.merchantTab);if(b.dataset.productTag)toggleTag(b.dataset.productTag);if(b.dataset.coverPhoto){draft.cover=b.dataset.coverPhoto;changed();renderPhotos()}if(b.dataset.removePhoto){draft.photos=draft.photos.filter(p=>p.id!==b.dataset.removePhoto);if(draft.cover===b.dataset.removePhoto)draft.cover=draft.photos[0]?.id||currentShop.media[0]?.src||'';changed();renderPhotos()}if(b.dataset.removeActivity){draft.activities=draft.activities.filter(a=>a.id!==b.dataset.removeActivity);changed();renderActivities()}});
document.addEventListener('input',e=>{const field=e.target.dataset.activityField;if(!field||!draft)return;const a=draft.activities.find(a=>a.id===e.target.closest('[data-activity-id]').dataset.activityId);a[field]=field==='enabled'?e.target.checked:e.target.value;changed();e.target.closest('.activity-card').querySelector('.activity-card-head>span').textContent='活动 '+(draft.activities.indexOf(a)+1)+' · '+MerchantStore.activityStatus(a)});
document.querySelector('.merchant-tabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const ids=['photos','activities','categories'],index=e.key==='Home'?0:e.key==='End'?2:(ids.indexOf(activeTab)+(e.key==='ArrowRight'?1:2))%3;showTab(ids[index]);mq('#tab-'+ids[index]).focus()});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
window.addEventListener('focus',()=>checkExternal());MerchantStore.subscribe(checkExternal);showLogin();
const loginSubmit = mq('#merchant-login-submit');
loginSubmit.textContent = '登录我的店铺 →';
loginSubmit.disabled = false;
setInterval(()=>{if(currentShop&&!busy&&!MerchantAuth.current())showLogin('登录已过期，请重新登录。')},15000);
