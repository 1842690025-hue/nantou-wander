/* Browser-local login demonstration. This is not a server-side security boundary. */
const MerchantAuth=(()=>{
 let session=null,attempt=0;const MAX_AGE=2*60*60*1000;
 const fail=(message='请先登录自己的商家账号。')=>Object.assign(new Error(message),{code:'AUTH'});
 function current(){if(session&&Date.now()>=session.expiresAt)session=null;return session}
 function requireShop(id){const s=current();if(!s)throw fail();if(s.shopId!==id)throw fail('这个账号只能管理自己的店铺。');return s}
 async function login(username,password){
  const ticket=++attempt;session=null;
  const account=merchantAccounts.find(a=>a.username===String(username).trim().toLowerCase());
  if(!account||typeof password!=='string'||password.length>128)throw fail('账号或密码不正确，请重试。');
  if(!globalThis.crypto?.subtle)throw fail('当前环境无法完成登录，请通过本机预览链接打开。');
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  const result=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(account.salt),iterations:account.iterations,hash:'SHA-256'},key,256);
  const hash=Array.from(new Uint8Array(result),b=>b.toString(16).padStart(2,'0')).join('');
  if(ticket!==attempt||hash!==account.hash)throw fail('账号或密码不正确，请重试。');
  session=Object.freeze({username:account.username,shopId:account.shopId,name:account.name,expiresAt:Date.now()+MAX_AGE});return session;
 }
 function logout(){attempt++;session=null}
 return Object.freeze({login,logout,current,requireShop});
})();
