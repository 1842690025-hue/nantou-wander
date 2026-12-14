/* Detail-only facades. The map, the route and the entrances all use the
   original coordinates. The overlaid shop row is anchored at the curb. */
const StreetRow=(()=>{
 const paperPattern=()=>{
 const asUrl=(w,h,svg)=>'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+svg+'</svg>')+'")';
 const grain=asUrl(121,121,'<filter id="s"><feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="4" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter><rect width="100%" height="100%" opacity=".114" filter="url(#s)"/>');
 const wall=asUrl(405,337,`<defs>
   <g id="leaf"><path fill="#926936" opacity=".18" d="M-18 3q-9-14 5-19 3-17 17-7 10-5 15 5 12 11-2 19-4 8-17 8-10 4-18-6Z"/><path fill="#b5b694" d="M-20 0q-9-14 5-19 3-17 17-7 10-5 15 5 12 11-2 19-4 8-17 8-10 4-18-6Z"/><path d="M0 10v-26M0-2l-10-10M0 1l11-11" fill="none" stroke="#fff7e4" stroke-width="1.5"/></g>
  </defs>
  <use href="#leaf" x="294" y="113"/><use href="#leaf" transform="translate(68 264) scale(.8)"/>
 `);
 return {grain,wall};
};
 const textures=paperPattern();
 const prints={
  'main-032':['atlas',158,546,221,166], 'main-033':['atlas',449,530,298,176],
  'main-044':['main',61,646,275,282], 'main-045':['main',336,641,276,287],
  'main-047':['main',611,642,259,286], 'lane-009':['lane',60,741,253,261],
  'lane-010':['lane',314,746,255,201], 'lane-011':['lane',569,742,242,257]
 };
 const tokens={
  'main-044':['main',151,521,86],'main-045':['main',414,521,87],'main-047':['main',678,522,87],
  'lane-009':['lane',151,594,90],'lane-010':['lane',398,593,90],'lane-011':['lane',638,593,89],
  'lane-021':['atlas',619,899,77],'main-033':['atlas',695,296,88],'main-032':['atlas',151,900,78]
 };
 const names={
  'main-002':'iBLOOM','main-006':'觅棠','main-017':'小行星森林','main-021':'林阿婆麻糍',
  'main-022':'soarin','main-023':'驰乐','main-024':'阿公家水牛奶','main-051':'微风之物',
  'main-055':'乐聚','main-058':'摩登巴赫','main-079':'正谈炸鸡','main-082':'珠玑入水',
  'main-083':'潮玩赏','main-091':'Yun Lab 彩社','main-094':'牛百鲜','main-097':'珞特',
  'lane-001':'AIOM home','lane-021':'元松堂手作',
  'main-069':'MUSE','main-071':'十日谈','main-074':'故土乡情','main-084':'félicette','main-093':'DASH LAND',
  'main-025':'ROSEANNA','main-037':'不场','main-038':'赤耳商店','main-072':'O□.studio',
  'main-078':'NG PASTA','lane-003':'AIOM gallery','lane-014':'PuTogether',
  'main-044':'ANOTHER','main-045':'AMINO','main-047':'布兰兔','main-046':'LEUNANEE',
  'lane-009':'NantouCat','lane-010':'上润名陶馆','main-075-upper':'楼上 · UNIQUE ART'};
 const labelFor=s=>names[s.id]||s.mapLabel||s.name;
 const isLink=s=>s.streetIndex===4;
 const gaps=new Map();
 for(const s of shops){
  const axis=isLink(s)?1:0,x=s.entrance[axis];
  const distances=shops.filter(other=>other.side===s.side&&other.streetIndex===s.streetIndex)
   .map(other=>Math.abs(other.entrance[axis]-x)).filter(d=>d>.1);
  gaps.set(s.id,Math.min(...distances,isLink(s)?13:s.streetIndex===2?19:x<300?11:8.5));
 }
 function shopWidth(w,h){return Math.min(113,w*.277,Math.max(60,(h-163)*.445))}
 function closeZoom(s){
  if(isLink(s))return 11;
  const z=s.streetIndex===2?10.5:s.entrance[0]<300?18:27.5;
  const root=document.querySelector('#roam-map-scroll');
  if(!root?.clientWidth)return z;
  const factor=Math.min(1,shopWidth(root.clientWidth,root.clientHeight)*1.04/(root.clientWidth*.277));
  return Math.max(8.6,Math.round(z*factor*10)/10);
 }
 function picture([sheet,x,y,w,h=w]){
  return `<svg viewBox="${x} ${y} ${w} ${h}" aria-hidden="true" preserveAspectRatio="none" overflow="hidden"><use href="#nt-print-${sheet}"/></svg>`;
 }
 const faces=new Map();
 function render(s){
  if(faces.has(s.id))return faces.get(s.id);
  const art=prints[s.id]?picture(prints[s.id]):`<svg viewBox="0 0 100 88" aria-hidden="true" preserveAspectRatio="none">${PaperFronts.face(s)}</svg>`;
  const token=tokens[s.id]?picture(tokens[s.id]):PaperFronts.medallion(s);
  const label=labelFor(s);
  const content=`<span class="nt-facade" aria-hidden="true">${art}</span><span class="nt-caption" data-sign-side="${s.side}" title="${esc(s.name)}">${esc(label)}</span><span class="nt-charm" aria-hidden="true">${token}</span>`;
  faces.set(s.id,content);
  return content;
 }
 function annotate(world,id){
  for(const n of world.querySelectorAll('.nt-door'))n.classList.toggle('current',n.dataset.streetDoor===id);
 }
 function streetText(scale){
  const text=[];
  for(const [i,r] of StreetMap.roads.entries()){
   const axis=i===0||i===4?1:0;
   const a=r[0][axis],b=r.at(-1)[axis],count=Math.max(1,Math.round((b-a)*scale/360));
   const m=i===1?400:i===2?230:(a+b)/2,unit=(b-a)/count;
   for(let k=-count;k<=count;k++){
    const spot=m+k*unit;
    if((spot-a)*scale<48||(b-spot)*scale<48)continue;
    const j=r.findIndex(p=>p[axis]>=spot);
    const u=r[j-1],v=r[j];
    if(!u||!v)continue;
    const f=(spot-u[axis])/(v[axis]-u[axis]),x=u[0]+(v[0]-u[0])*f,y=u[1]+(v[1]-u[1])*f;
    if([[300,310],[311,585],[311,655],[162.5,585],[162.5,652]].some(([xx,yy])=>Math.hypot(x-xx,y-yy)*scale<60))continue;
    const label=i===1?(x<300?'中山西街':'中山东街'):i===0?(y<310?'中山北街':'中山南街'):['','','春景街','西侧支巷二','连接小巷'][i];
    const angle= Math.atan2(v[1]-u[1],v[0]-u[0]);
    text.push(`<i class="nt-street-text" style="left:${x/7.2}%;top:${y/8}%;transform:translate(-50%,-50%) rotate(${angle}rad)">${label}</i>`);
   }
  }
  return text.join('');
 }
 // Use the original route geometry at the wider scale and place
 // directional chevrons between stops along the same centerline.
 function routeGuides(scale){
  const route=activeMapRoute();
  if(!route)return '';
  const end=route.navigation==='direct'?route.destination:endpoint(route);
  let html='',d=72;
  const placed=[];
  const stops=[route.origin||'south',...route.ids,end].filter(Boolean).map(id=>StreetMap.pointFor(id));
  for(const leg of StreetMap.geometry(route.ids,route.origin||'south',end)){
   for(let i=1;i<leg.points.length;i++){
    const [x,y]=leg.points[i-1],[x1,y1]=leg.points[i],dx=x1-x,dy=y1-y;
    const length=Math.hypot(dx,dy)*scale;
    for(;d<length;d+=114){
     const a=x+dx*d/length,b=y+dy*d/length;
     if(stops.some(([u,v])=>Math.hypot(a-u,b-v)*scale<22)||placed.some(([u,v])=>Math.hypot(a-u,b-v)*scale<35))continue;
     placed.push([a,b]);
     html+=`<i class="nt-direction" aria-hidden="true" style="left:${a/7.2}%;top:${b/8}%;transform:translate(-50%,-50%) rotate(${Math.atan2(dy,dx)+Math.PI/4}rad)"></i>`;
    }
    d-=length;
   }
  }
  return html;
 }
 function layout(scroller){
  const world=scroller.querySelector('.map-world'),close=roamState.zoom>8;
  scroller.classList.toggle('nt-near',close);
  if(!close)return;
  const w=scroller.clientWidth,h=scroller.clientHeight,scale=world.getBoundingClientRect().width/720;
  const stamp=[w,h,roamState.zoom].join('/');
  if(w<10||h<10)return;
  if(world.dataset.rowSize===stamp){annotate(world,roamState.focusedPlace);return}
  const limit=shopWidth(w,h);
  scroller.classList.toggle('nt-shallow',h<322);
  scroller.classList.toggle('nt-midheight',h<407);
  world.dataset.rowSize=stamp;
  const svg=world.querySelector('.street-map');
  let row=world.querySelector('.nt-frontages');
  if(!row){
   world.style.setProperty('--nt-texture',textures.grain);
   world.style.setProperty('--nt-wallpaper',textures.wall);
   svg.querySelector('defs').insertAdjacentHTML('beforeend',PaperFronts.defs('ppf'));
   row=document.createElement('div');
   row.className='nt-frontages';
   world.appendChild(row);
   for(const pin of world.querySelectorAll('.map-stop')){
    const s=shop(pin.dataset.journeyStop);
    const [x,y]=s.entrance;
    pin.style.setProperty('--entry-x',x/7.2+'%');pin.style.setProperty('--entry-y',y/8+'%');
    pin.style.setProperty('--pin-shift',s.id.endsWith('-upper')?'16px':s.side==='up'?'-13px':s.side==='down'?'13px':'0px');
   }
  }
  const guided=!!world.querySelector('.map-route-line');
  const range=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const html=shops.map(s=>{
   const [x,y]=s.entrance,side=s.side,up=side==='up',link=isLink(s),upper=s.id.endsWith('-upper');
   let available=gaps.get(s.id)*scale;
   let width=range(available-1.3,19,limit);
   if(link)width=Math.min(width,75,scale*13);
   if(s.streetIndex===2&&side==='down'){
    width=Math.min(width,Math.abs(x-162.5)*scale*2-38);
   }
   width=Math.max(width,20);
   const img=prints[s.id],aspect=img?img[4]/img[3]:.88;
   const height=Math.min(aspect*width,limit*1.04);
   const margin=s.streetIndex===1?23:link?13:17;
   const normal=(side==='left'||up)?-1:1;
   const dist=margin+(upper?limit+58:0);
   const dx=link?normal*(dist+width/2):0;
   const dy=link?0:normal*(dist+height/2);
   const compact=width<65||upper||link||s.id==='main-075';
   const labelWidth=Math.max(width,Math.min(available-2,110));
   const icon=Math.min(42,width*.4,Math.max(26,h*(h<407 ? .077 : .099)));
   return `<button type="button" class="nt-door nt-${side}${compact?' tight':''}${upper?' attic':''}" aria-label="查看${esc(s.name)}实拍" data-street-door="${s.id}" style="left:calc(${x/7.2}% + ${dx}px);top:calc(${y/8}% + ${dy}px);width:${width}px;height:${height}px;--tag-w:${labelWidth-3}px;--charm:${icon}px">${render(s)}</button>`;
  }).join('');
  const decorations=guided?routeGuides(scale):streetText(scale);
  row.innerHTML=html+decorations+['south','east','north'].map((id,i)=>{
   const [x,y]=StreetMap.pointFor(id);
   const art=picture(['atlas',345,1380,163,138]);
   return `<div class="nt-neargate" style="left:${x/7.2}%;top:${y/8}%">${art}<span>${['南城门','东城门','北门'][i]}</span></div>`;
  }).join('');
  annotate(world,roamState.focusedPlace);
 }
 function center(s){
  if(isLink(s))return [162.5,628];
  if(s.id.endsWith('-upper'))return [s.entrance[0],s.entrance[1]+12];
  return s.entrance;
 }
 return {closeZoom,layout,center,annotate,labelFor};
})();
