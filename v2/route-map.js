/* Original schematic city drawing. Routes, doorways, and distances share one graph. */
const mapPalette={...brandColors};
const mapSymbols={
 meal:'<path d="M-7-3h14q0 10-7 10T-7-3ZM-8-5h16M-4-11v4M1-11v4M5-11v4"/>',
 snack:'<path d="m-7 9 14-18M-4 1q-9-4-2-9 6 0 5 5M1-4q2-9 8-4 3 5-3 7M-8 5q-4-6 1-8 6 2 4 6"/>',
 dessert:'<path d="M-8 0 6-8l3 16H-8ZM-8 2H8M0-6q0-6 4-5"/>',
 tea:'<path d="M-7-5H7L5 10H-4ZM-8-5H8M2-5l3-8h5M-4 3H5"/>',
 bread:'<path d="M-8 0q-4-10 4-10 4-4 8 0 8-1 5 9L7 9H-6ZM-3-6v5M2-6v5"/>',
 craft:'<path d="M-5-10H5l-2 7q9 4 6 11H-9q-3-7 6-11ZM-5-7H5M-5 2l10 3"/>',
 art:'<path d="M-9-9H9V9H-9ZM-6 6l5-8 4 5 3-3M4-5h1"/>',
 history:'<path d="M-9-3H9V10H3V4q-3-5-6 0v6H-9ZM-11-4l4-7H7l4 7M-6-10v-3M0-10v-3M6-10v-3"/>'
};
Object.assign(mapSymbols,{food:mapSymbols.meal,retail:'<path d="M-8-4H8l1 14H-9ZM-4-4v-5q4-7 8 0v5M-4 2H4"/>',fashion:'<path d="m-5-9 5 3 5-3 8 7-5 5-3-3v11H-5V0l-3 3-5-5Z"/>',hotel:'<path d="m-11-2 11-11 11 11M-8-4V11H8V-4M-3 11V3H3v8M-4-4h8"/>',service:'<circle r="12"/><path d="M0-2v10m-3 0h6M0-8v2"/>'});
const mapIcon=id=>categoryLogo(artFamily[id]||id);
function mapPlacePoint(s){const [x,y]=s.entrance,offset=s.mapOffset??(s.region?.startsWith('branch')?22:34);return s.side==='left'?[x-offset,y]:s.side==='right'?[x+offset,y]:s.side==='up'?[x,y-offset]:[x,y+offset]}
// Center the narrow connecting lane so its two sides fit in the phone viewport.
function mapFocusPoint(s){return s.region==='branch-link'?[s.entrance[0],627]:mapPlacePoint(s)}
const mapRectOverlap=(a,b)=>a[0]<b[0]+b[2]&&a[0]+a[2]>b[0]&&a[1]<b[1]+b[3]&&a[1]+a[3]>b[1];
function buildMapBackground(){
 const streetPaths=StreetMap.roads.map((r,i)=>`<path d="M${r.map(p=>p.join(',')).join(' L')}" stroke-width="${i<2?30:i===4?12:18}"/>`).join('');
 const curbs=StreetMap.roads.map((r,i)=>`<path d="M${r.map(p=>p.join(',')).join(' L')}" stroke-width="${i<2?33:i===4?15:21}"/>`).join('');
 // Passive, north-up base illustration in the original 720 × 800 survey space.
 // Only this function supplies paint. The road network and interactive layers
 // remain independent of the artwork.
 const sheets={atlas:'assets/paper/atlas.png',main:'assets/paper/main.png',lane:'assets/paper/lane.png'};
 const paperSource=src=>{
  if(!src.startsWith('data:'))return src;
  const raw=atob(src.slice(src.indexOf(',')+1)),bytes=new Uint8Array(raw.length);
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  return URL.createObjectURL(new Blob([bytes],{type:'image/png'}));
 };
 const sourceDefs=Object.entries(sheets).map(([name,url])=>
  `<image id="nt-print-${name}" href="${paperSource(url)}" width="${name==='lane'?913:912}" height="${name==='lane'?1723:1724}"/>`).join('');
 const cut=(ref,x,y,w,h)=>{
  const [name,left,top,sw,sh]=ref;
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" overflow="hidden" preserveAspectRatio="none" viewBox="${left} ${top} ${sw} ${sh}"><use href="#nt-print-${name}"/></svg>`;
 };
 const defs=`<defs>
  ${sourceDefs}
  <linearGradient id="nt-shadow" x2="0" y2="1"><stop stop-color="#74553c" stop-opacity=".27"/><stop offset="1" stop-color="#74553c" stop-opacity="0"/></linearGradient>
  <linearGradient id="nt-leaf" x2=".65" y2="1"><stop stop-color="#c3c6a3"/><stop offset="1" stop-color="#9da07b"/></linearGradient>
  <linearGradient id="nt-vellum" x2="0" y2="1">
   <stop stop-color="#f1ede2"/><stop offset=".1" stop-color="#f4ebe0"/><stop offset=".88" stop-color="#f3e9dc"/><stop offset="1" stop-color="#f1ede2"/>
  </linearGradient>
  <linearGradient id="nt-edge" x2="0" y2="1">
   <stop stop-color="#f1ede2"/><stop offset=".045" stop-color="#f1ede2" stop-opacity="0"/><stop offset=".955" stop-color="#f1ede2" stop-opacity="0"/><stop offset="1" stop-color="#f1ede2"/>
  </linearGradient>
  <pattern id="nt-grain" patternUnits="userSpaceOnUse" width="147" height="137">
   <filter id="nt-noise" width="100%" height="100%" x="0%" y="0%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".76" numOctaves="3" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
   </filter>
   <rect width="147" height="137" filter="url(#nt-noise)" opacity=".108"/>
  </pattern>
  <pattern id="nt-stone" width="17" height="9" patternUnits="userSpaceOnUse">
   <rect width="17" height="9" fill="#ebdecc"/><path d="M0 0H17V9H0ZM0 4.5H17M8.5 4.5V9" stroke="#fcf6ef" stroke-width=".8" fill="none"/>
  </pattern>
  <clipPath id="nt-tree-shape"><path d="M-18 2 Q-21-5-14-8 Q-15-15-8-14 Q-4-21 3-17 Q9-20 12-13 Q18-13 16-6 Q22-1 17 4 Q18 9 12 9 Q8 14 3 12 L-1 13 Q-8 15-11 11 Q-19 12-17 6 Q-22 5-18 2Z"/></clipPath>
  <g id="nt-tree">
   <g clip-path="url(#nt-tree-shape)" transform="translate(1.5 3.3)" opacity=".19"><rect x="-25" y="-25" width="50" height="50" fill="#7d5e40"/></g>
   <g clip-path="url(#nt-tree-shape)"><rect x="-22" y="-20" width="44" height="36" fill="url(#nt-leaf)"/>
    ${cut(['main',506,247,162,143],-19,-18,38,32)}
   </g>
   <path d="M.5 17Q1 3-1 1" stroke="#5e583d" opacity=".35" fill="none" stroke-width="1.25"/>
   <path d="M0 17Q1 2-1-1M0 8L-6 3M0 5L7-2" stroke="#fff4dd" fill="none" stroke-width=".86"/>
  </g>
  <clipPath id="nt-gate-shape"><path d="M-31 21V-6H-19V-14L-29-18L-29-29L-20-26H20L29-29L29-18L20-14V-6H31V21Z"/></clipPath>
  <g id="nt-gate" clip-path="url(#nt-gate-shape)">
   <rect x="-31" y="12" width="64" height="8" fill="url(#nt-shadow)"/>
   ${cut(['atlas',345,1380,163,138],-30.5,-30,61,51)}
  </g>
 </defs>`;

 const rect=(x,y,w,h,color)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
 const tree=(x,y,r,i=0)=>`<use href="#nt-tree" transform="translate(${x} ${y}) scale(${i%2?-r:r} ${r})"/>`;
 const grove=arr=>arr.map(([x,y,size],i)=>tree(x,y,size,i)).join('');
 // Show landmark gates, public squares and greenery only. Shopfronts belong
 // to the close street view, where each has a corresponding survey record.
 const fields=`<rect width="720" height="800" fill="url(#nt-vellum)"/>
  <path d="M80 12H228L254 50V105L222 135H118L80 111Z M336 656H394L426 689V733H341Z M356 375H450L470 405L459 420H365Z" fill="#d7d8b7"/>
  <path d="M84 106Q191 110 210 77T254 52M162 105L172 127" fill="none" stroke="#fbf2dc" stroke-width="7"/>
  ${rect(349,359,112,57,'url(#nt-stone)')}${rect(283,751,59,27,'url(#nt-stone)')}
  ${grove([[106,29,1],[135,25,1.3],[169,21,1.1],[210,33,1.36],[224,52,1.19],[94,61,1.25],[128,60,1.1],[163,49,.8],[193,57,.93],[109,94,1.36],[145,100,1],[228,96,.9],[202,114,1.16],[166,118,.83]])}
  ${grove([[41,143,.93],[114,196,.8],[27,256,.7],[352,26,.94],[393,85,.74],[598,123,1.04],[623,153,.72],[691,236,.81],[497,225,.83],[568,235,.65],
  [20,419,.9],[73,428,1.15],[173,427,.75],[259,388,.86],[216,482,.85],[193,503,.68],[37,521,1.2],[56,505,.76],[48,622,.9],[61,716,.9],[202,733,.98],[261,755,.85],
  [365,399,1],[408,388,.83],[440,401,1.05],[568,452,1.08],[655,484,1.2],[468,515,.85],[510,565,1.33],[608,534,.85],[384,555,.81],[385,582,.63],[661,633,.98],[584,699,1.26],[454,683,.9],[368,677,.87],[394,702,1.14],[367,721,.77],[341,762,.61]])}
  ${grove([[386,147,.7],[423,179,.88]])}`;
 const gate=(x,y,a=0)=>`<use href="#nt-gate" transform="translate(${x} ${y}) rotate(${a})"/>`;
 return `${defs}
 <style>
  .street-map .nt-base .survey-road-curb{stroke:#c9af8f}
  .street-map .nt-base .survey-road{stroke:#fff7e7}
  .street-map .nt-base .survey-street-names{fill:#685e4d;stroke:#fff7e7;stroke-width:2.1px}
  .street-map .nt-base .survey-landmarks,.street-map .nt-base .survey-map-title{fill:#3c514e;paint-order:stroke;stroke:#f7efdf;stroke-width:3.4px;stroke-linejoin:round}
  .street-map .nt-base .survey-map-title{fill:#293f52}
  .street-map .nt-base .survey-landmarks{font-weight:600;font-size:14px}
  .street-map .nt-base .survey-street-names{font-size:14.5px}
  .street-map .nt-base .survey-branch-name{font-size:10.8px;letter-spacing:.3px}
 </style>
 <g class="nt-base" pointer-events="none">
 ${fields}
 <g class="survey-road-curb" fill="none">${curbs}</g><g class="survey-road" fill="none">${streetPaths}</g>
 ${gate(310,735)}${gate(680,340,90)}${gate(275,92)}
 <rect width="720" height="800" fill="url(#nt-edge)"/>
 <rect width="720" height="800" fill="url(#nt-grain)" style="mix-blend-mode:multiply"/>

 <g class="survey-landmarks"><text x="275" y="64" text-anchor="middle">北门</text><text x="167" y="151" text-anchor="middle">中山公园</text><text x="167" y="165" text-anchor="middle" class="survey-small">古城墙遗址 · 竹园</text><text x="412" y="435" text-anchor="middle">报德广场</text><text x="385" y="753" text-anchor="middle">书院广场</text><text x="310" y="786" text-anchor="middle">南城门</text><text x="661" y="392" text-anchor="middle">东城门</text></g>
 <g class="survey-street-names"><text x="275" y="177" text-anchor="middle" writing-mode="tb">中山北街</text><text x="309" y="450" text-anchor="middle" writing-mode="tb">中山南街</text><text x="161" y="293" text-anchor="middle" transform="rotate(3 161 293)">中山西街</text><text x="504" y="320" text-anchor="middle" transform="rotate(4 504 320)">中山东街</text><text x="225" y="587" text-anchor="middle" class="survey-branch-name">春景街 · 支巷一</text><text x="164" y="619" text-anchor="middle" writing-mode="tb" class="survey-branch-name">连接小巷</text><text x="225" y="655" text-anchor="middle" class="survey-branch-name">西侧支巷二</text></g>
 <g class="survey-compass" transform="translate(653 70)"><path d="m0-15-6 26 6-7 6 7Z" fill="#66725c"/><text y="-23" text-anchor="middle">N</text></g><g class="survey-map-title"><text x="500" y="77">南头 · 街巷漫游</text><text x="500" y="94" class="survey-small">NANTOU STREET WALK</text></g></g>`;
}
let mapBackgroundCache='';
function renderMapCanvas(route=null,expanded=false){
 const ids=route?.ids||[],selected=new Set(ids),direct=route?.navigation==='direct',end=direct?route.destination:route?endpoint(route):null;
 const legs=route?StreetMap.geometry(ids,route.origin||'south',end):[],points=legs.flatMap((leg,i)=>i?leg.points.slice(1):leg.points),line=points.length>1?'M'+points.map(p=>p.join(',')).join(' L'):'';
 const placed=route?[StreetMap.pointFor(route.origin||'south'),...(end?[StreetMap.entrances[end]]:[])]:[],markers=(direct?[]:ids).map(id=>{const [x,y]=StreetMap.pointFor(id),offsets=[[0,0],[-42,0],[42,0],[0,-42],[0,42],[-35,-35],[35,35]];const p=offsets.map(([dx,dy])=>[x+dx,y+dy]).find(([px,py])=>px>20&&px<700&&py>20&&py<775&&placed.every(q=>Math.hypot(q[0]-px,q[1]-py)>43))||[x,y];placed.push(p);return {id,p,door:[x,y]}});
 const occupied=markers.map(m=>[m.p[0]-23,m.p[1]-23,46,46]);
 const labels=markers.map(({id,p:[x,y]})=>{const name=shop(id).name,width=name.length*15;const options=[[x+28,y-8],[x-28-width,y-8],[x-width/2,y-43],[x-width/2,y+28]];const pos=options.find(([tx,ty])=>tx>8&&tx+width<712&&ty>8&&ty+20<777&&!occupied.some(b=>mapRectOverlap([tx,ty,width,20],b)));if(!pos)return '';occupied.push([...pos,width,20]);return `<a href="#" data-map-place="${id}" aria-label="查看${name}详情"><text x="${pos[0]}" y="${pos[1]+15}" class="map-shop-name">${name}</text></a>`}).join('');
 const arrows=legs.flatMap(leg=>leg.points.slice(1).map((p,i)=>{const a=leg.points[i],length=Math.abs(p[0]-a[0])+Math.abs(p[1]-a[1]);if(length<45)return '';return `<path d="M-5-5 0 0-5 5" transform="translate(${(a[0]+p[0])/2} ${(a[1]+p[1])/2}) rotate(${Math.atan2(p[1]-a[1],p[0]-a[0])*180/Math.PI})"/>`})).join('');
 const otherLabels='';
 const nameButtons=shops.map(s=>{const [x,y]=mapPlacePoint(s),vertical=s.side==='left'||s.side==='right';return `<button class="map-place-name ${s.dataSource==='survey'?'survey-place-name':''} ${vertical?s.side:'horizontal '+s.side} ${s.region==='branch1'&&s.side==='down'?'branch-front-name':''}" style="left:${x/720*100}%;top:${y/800*100}%;--place-color:${mapPalette[s.tags[0]]}" ${selected.has(s.id)?'data-journey-stop':'data-detail'}="${s.id}" data-sign-side="${s.side}" aria-label="查看${esc(s.name)}详情" title="${esc(s.name)}">${esc(StreetRow.labelFor(s))}</button>`}).join('');
 const poi=shops.filter(s=>!selected.has(s.id)).map(s=>{const [x,y]=mapPlacePoint(s);return `<button class="map-poi ${s.dataSource==='survey'?'survey-poi':''} ${s.tags[0]} ${s.kind==='service'?'service-poi':''}" style="left:${x/720*100}%;top:${y/800*100}%;--poi-color:${mapPalette[s.tags[0]]};background:${mapPalette[s.tags[0]]}" data-map-poi="${s.id}" aria-label="查看${s.name}详情">${mapIcon(s.tags[0])}</button>`}).join('');
 const pins=markers.map(({id,p:[x,y]},i)=>{const number=route.numbering?.[id]||i+1,visited=route.progress?.visited.includes(id);return `<button class="map-stop ${visited?'is-visited':''} ${i===ids.length-1&&!end?'map-stop-end':''}" style="left:${x/720*100}%;top:${y/800*100}%" data-journey-stop="${id}" aria-label="第 ${number} 站：${shop(id).name}${visited?'，已到访':''}，查看详情"><span>${visited?'✓':number}</span></button>`}).join('');
 const lead=markers.filter(m=>m.p.join()!==m.door.join()).map(m=>`<path d="M${m.door}L${m.p}"/>`).join('');
 let anchors='';if(route){
 const anchor=(id,kind,text)=>{const [x,y]=StreetMap.pointFor(id);return `<div class="map-endpoint ${kind} ${x>590?'edge-left':''}" style="left:${x/720*100}%;top:${y/800*100}%"><b>${text}</b><small>${placeLabel(id)}</small></div>`};
 if(direct){const [x,y]=StreetMap.entrances[end];anchors+=`<button class="map-direct-destination" style="left:${x/720*100}%;top:${y/800*100}%" data-detail="${end}" aria-label="查看${shop(end).name}入口照片">${mapIcon('service')}<span>洗手间</span></button>`;}
 else{anchors+=anchor(route.origin||'south','start',end===route.origin?'起终':'起');if(end&&end!==route.origin)anchors+=anchor(end,'finish','终');}
 }
 if(!mapBackgroundCache)mapBackgroundCache=buildMapBackground();
 return `<div class="map-world" style="--map-zoom:${expanded?2:1}"><svg class="street-map" viewBox="0 0 720 800" role="img" aria-label="南头古城街巷示意地图，两条交叉主街、南街西侧两条支巷及支巷间的连接小巷。${route?'从'+placeLabel(route.origin)+(direct?'出发，直达':'出发，依次经过')+ids.map(id=>shop(id).name).join('、'):'自由漫游，无定制路线'}">${mapBackgroundCache}${otherLabels}${line?`<path class="map-route-halo" d="${line}"/><path class="map-route-line" d="${line}"/><g class="map-route-arrows">${arrows}</g>`:''}<g class="map-pin-leaders">${lead}</g>${labels}</svg>${poi}${pins}${anchors}${nameButtons}</div>`;
}
function mapFamilyLegend(){return `<div class="map-family-legend" aria-label="店铺分类颜色图例">${[...categories,...auxiliaryCategories].filter(c=>shops.some(s=>s.tags.includes(c.id))).map(c=>`<span>${categoryLogo(c.id)}${c.name}</span>`).join('')}</div>`}
