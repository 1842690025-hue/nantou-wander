/* Shallow paper storefronts. Each survey ID has an independent sign, finishes,
   cornice, window arrangement and display. Coordinates are local to 100 × 88.
   Shared, unfiltered relief parts keep the zoomable street scene lightweight. */
const PaperFronts = (() => {
  const styles = {
    // Wall, trim, sign panel, raised letter.
    ivory: ['#eaded0','#a78a6e','#f3e8d6','#634732'],
    stone: ['#d3cbbf','#826a57','#c2b5a5','#3f3832'],
    clay:  ['#c68869','#95543c','#a85c40','#fff0ce'],
    red:   ['#d9a08c','#904332','#a64737','#fff3da'],
    rose:  ['#e8c9ba','#a76857','#f2dcd0','#7c4036'],
    lilac: ['#d6ced8','#8f7d8c','#e6dfea','#5d475d'],
    moss:  ['#c2c6ad','#64715b','#536452','#fff1c5'],
    reed:  ['#d2ccab','#877d4f','#ebe4be','#615432'],
    jade:  ['#a7bab0','#446f64','#416b64','#fff4d5'],
    azure: ['#b8c6cc','#5b7485','#506b82','#fff6dc'],
    sky:   ['#d2dfe0','#7c98a0','#e0e9e5','#374f5c'],
    gold:  ['#e6bf78','#945736','#eabe68','#5c3b29'],
    wood:  ['#d6ae85','#946442','#925d3e','#ffe7b1'],
    tea:   ['#b8977d','#6a4934','#69432e','#f9db98'],
    slate: ['#9e9b96','#5b5850','#575650','#ffebbc'],
    ink:   ['#757d83','#474d54','#3f464c','#fce6b6']
  };
  // sign | finish | roof | glazing | miniature | distinguishing details
  // Photo numbers stay independent of the sorting of the shop list.
  const main = {
    1:'酷宝贝|red|flat|open|box|plant', 2:'iBLOOM|rose|lace|round|toy|arch',
    3:'家家优品|clay|flat|open|box|left', 4:'黄帝茶铺|tea|tile|split|pot|lamp',
    5:'猫山阁榴莲饼|gold|flat|counter|bun|lamp', 6:'MeTang 觅棠|ivory|slot|counter|cake|fern',
    7:'PROEM|ivory|slot|open|vase|fern', 8:'梵音未来|ivory|flat|open|scent|lotus',
    9:'泡芙云|sky|slot|split|gift|left', 10:'岩玉和春春|wood|slat|counter|bun|lamp',
    11:'Kanini|gold|check|counter|cone|board', 12:'打金铺|tea|slat|open|jewel|lamp',
    13:'JiYaMi|slate|temple|open|bag|plant', 14:'does Knot matter|rose|flat|round|dress|fern',
    15:'森小萃|moss|slat|open|dress|plant',16:'WU XING|stone|flat|split|coat|fern',
    17:'小行星森林女巫店|moss|slat|open|vase|fern',18:'SuperFicial|ink|flat|open|coat|board',
    19:'禾室|stone|slot|round|pot|plant',20:'7-ELEVEN|jade|stripe|split|box|left',
    21:'林阿婆麻糍|clay|brick|counter|bun|plant',22:'soarin|tea|lace|round|coat|arch',
    23:'ChiLiKid|ivory|brick|open|toy|lamp',24:'阿公家水牛奶|azure|slot|counter|cake|left',
    25:'ROSEANNA|moss|brick|open|dress|fern',26:'艺术是真空|slate|lace|open|coat|board',
    27:'nitty gritty|ivory|flat|split|vase|plant',28:'bebk home|gold|lace|open|vase|plant',
    29:'juomi|reed|flat|round|fruit|arch',30:'FUNSLOTH|stone|flat|counter|juice|plant',
    31:'鱼浪山|jade|slat|split|vase|left',32:'星巴克|jade|brick|round|coffee|arch',
    33:'新安县衙|slate|temple|hall|art|lamp',34:'哇口引|clay|brick|counter|juice|left',
    35:'丝丝得走|ink|slat|split|dress|plant',36:'报德祠|tea|temple|hall|art|lamp',
    37:'不场|red|flat|open|dress|board',38:'赤耳商店|red|stripe|counter|juice|lamp',
    39:'松永|stone|slot|split|coat|fern',40:'FRIED RICE|ink|slot|open|coat|left',
    41:'同源馆|clay|brick|gallery|art|plant',42:'SIMPLEMILL|wood|slat|split|bag|board',
    43:'古巷新语|wood|brick|round|gift|arch',44:'ANOTHER|ivory|flat|counter|coffee|plant',
    45:'AMINO|tea|tile|split|bun|lamp',46:'LEUNANEE|ivory|slat|split|jewel|left',
    47:'布兰兔|jade|round|round|gift|arch',48:'Rainy & Cloudy|tea|slot|split|jewel|stars',
    49:'太清凉茶|ivory|lace|counter|pot|board',50:'SIF MERMER|gold|flat|open|gift|left',
    51:'Petiole|moss|slat|open|vase|flowers',52:'叻水|azure|flat|counter|juice|lantern',
    53:'宫治和集|tea|brick|split|scent|lamp',54:'澳门老爷冰室|red|lace|open|bowl|left',
    55:'乐聚|slate|brick|split|box|left',56:'呷不停|ivory|slot|counter|bun|board',
    57:'MonMon Shop|red|round|round|toy|arch',58:'摩登巴赫|wood|round|round|scent|fern',
    59:'HABO BURGER|azure|flat|counter|burger|board',60:'咕咚酒九|tea|round|round|wine|plant',
    62:'苔壤首饰|ivory|slat|split|jewel|fern',63:'木丛山|reed|slot|counter|coffee|lamp',
    64:'Shaperone|rose|brick|open|coat|left',65:'山里见味|lilac|slat|counter|fruit|lamp',
    66:'原集日式食堂|tea|slat|open|bowl|curtain',67:'那里·那礼|slate|slot|open|gift|fern',
    68:'关东煮|slate|lace|counter|bowl|lantern',69:'MUSE|stone|round|round|glasses|arch',
    70:'Toko Wangi|wood|flat|split|scent|left',71:'十日谈|stone|slot|open|coffee|barrel',
    72:'O□.studio|reed|flat|open|camera|board',73:'CAMERAKOI|tea|slat|open|camera|plant',
    74:'故土乡情|slate|lace|gallery|art|left',75:'anello|stone|flat|open|bag|plant',
    76:'无风茶居|tea|slat|open|pot|curtain',77:'信国公文氏祠|slate|temple|hall|art|lamp',
    78:'NG PASTA|slate|brick|split|bowl|lamp',79:'正谈炸鸡|ivory|flat|split|bowl|board',
    80:'CHEESE SWEET|ink|flat|counter|cake|lantern',81:'千米亭|clay|lace|round|bowl|arch',
    82:'珠玑入水|wood|slat|counter|cake|lantern',83:'潮玩赏 ATP|stone|flat|split|toy|left',
    84:'félicette|clay|slat|split|cat|board',85:'3D·JP|wood|slat|open|toy|board',
    86:'eofo|ivory|brick|open|jewel|fern',87:'椰皇鸡饭|reed|slot|counter|bowl|plant',
    88:'TORTA TACO|red|round|counter|taco|curtain',89:'B+ café & Bar|slate|flat|open|coffee|fern',
    90:'牛三品牛肉面|wood|flat|open|bowl|lamp',91:'Yun Lab 彩社|clay|slat|open|bowl|fern',
    92:'ROMOMO|red|stripe|counter|cake|board',93:'DASH LAND|ink|slot|split|wine|lamp',
    94:'牛百鲜|red|brick|open|bowl|lantern',95:'禄轩记鸡煲|wood|flat|open|bowl|board',
    96:'VINYLHOUSE|ink|round|round|vinyl|arch',97:'LaArt 珞特|stone|tile|counter|cone|board',
    98:'CTRL+|gold|slat|open|toy|lamp'
  };
  const lane = {
    1:'AIOM home|ink|flat|open|pot|fern',2:'小绿洲|moss|slot|gallery|art|fern',
    3:'AIOM gallery|slate|temple|open|art|lantern',4:'小象撒野|tea|slat|open|bowl|lantern',
    5:'VANNY|slate|brick|split|vase|left',6:'巷饮酒馆|red|check|split|wine|left',
    7:'嗷呜社|azure|flat|split|toy|board',8:'趣你心礼品|rose|stripe|split|gift|bow',
    9:'NantouCat|gold|tile|split|cat|left',10:'上润名陶馆|tea|tile|open|pot|lamp',
    11:'E VINTAGE|sky|round|round|coat|arch',12:'归云香坊|tea|brick|open|scent|lantern',
    13:'艺术工作室|ivory|flat|gallery|art|plant',14:'PuTogether|wood|brick|open|bowl|board',
    15:'探藝风物商店|ivory|flat|gallery|gift|left',16:'Olivia’s Store|lilac|flat|split|toy|bow',
    17:'無事|ivory|slat|counter|coffee|left',18:'初见|rose|flat|split|jewel|flowers',
    19:'AouTau|wood|flat|open|bag|plant',20:'山木说|stone|tile|open|jewel|flowers',
    21:'元松堂|tea|temple|open|beads|plant',22:'半仙贵州小馆|clay|slot|open|bowl|stools',
    23:'洗手间|stone|brick|wc|wc|left',24:'小春日和|ivory|tile|round|bowl|curtain'
  };
  const rect = (x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"${r?' rx="'+r+'"':''}/>`;
  const dot = (x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const path = (d,c)=>`<path d="${d}" fill="${c}"/>`;
  const line = (d,c,w=1)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const rise = '#fff4df', gold='#e6bc79', brown='#79513a', rust='#ba6848', teal='#617c74', ink='#444744';
  const text = (x,y,s,f,c)=>`<text x="${x}" y="${y}" style="font:650 ${f}px 'PingFang SC','Microsoft YaHei',Arial,sans-serif;letter-spacing:0.12px;text-anchor:middle;stroke:none;fill:${c}">${s.replaceAll('&','&amp;').replaceAll('<','&lt;')}</text>`;
  const ref = (p,k)=>'url(#'+p+'-'+k+')';
  const use = (p,k,x=0,y=0,scale=1)=>`<use href="#${p}-${k}" transform="translate(${x} ${y}) scale(${scale})"/>`;
  const repeat = (n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const defs = (p='ppf')=>{
    const gradient = (key,a,b,c,side=false)=>`<linearGradient id="${p}-${key}" ${side?'':'x2="0" y2="1"'}><stop stop-color="${a}"/><stop offset=".54" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
    const pat = (key,w,h,body)=>`<pattern id="${p}-${key}" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${body}</pattern>`;
    const group = (key,body)=>`<g id="${p}-${key}">${body}</g>`;
    const gradientDefs=gradient('shade','#3e282249','#85563307','#f7dcc325')+
      gradient('glass','#624b3a','#ab8058','#eac68f')+
      gradient('wall','#fff9eb25','#fffcf519','#69514045',true)+
      gradient('groove','#514c49','#afa99c','#79736c',true)+
      gradient('porcelain','#b5bfaa','#f6f1db','#b0ad96',true)+
      gradient('oak','#7c5239','#b68d65','#906144',true);
    const patterns=pat('tiles',5,10,rect(0,0,5,10,ref(p,'groove'))+line('M0 9.4h5','#382a2538',.7)+line('M1.2 0V9','#e6d5c95e',.6))+
      pat('brick',12,7,line('M0 0H12M0 3.5H12M3 0v3.5m6 0v3.5','#fff6e888',.6)+rect(4,1,7,2,'#86563a24'))+
      pat('lace',8,8,rect(0,0,8,8,'#94816d')+line('M0 0h8v8H0ZM0 0l8 8M0 8l8-8M4 0l4 4-4 4-4-4Z','#f1e5cf',1.2))+
      pat('battens',4,8,line('M.4 0v8','#fff1d66b',.8)+line('M3 0v8','#623e304d',1))+
      pat('squares',8,8,rect(0,0,4,4,'#fff6dc95')+rect(4,4,4,4,'#fff6dc95'));
    const plant = group('plant',path('M-1-3Q-16-13-10-17Q-3-16 0-5M0-5Q8-22 11-16Q11-11 0-4','#788261')+
      path('M0-5Q-7-22 0-25Q7-23 0-5M-3-3Q-14-7-10-11Q-1-11 0-4','#99a079')+
      line('M0-4v-17m-7 7L0-5l8-9','#e5d9ad',.65)+path('M-7-9H7L5 0H-5Z',ref(p,'porcelain'))+rect(-7,-10,14,2,rise,1));
    const roof=group('roof',path('M2 10H98V22H2Z','#45302146')+
      path('M6 2H94L100 18H0Z',ref(p,'tiles'))+line('M6 2H94','#ddd5c5',1.6)+line('M2 18H98','#4d4540',1.6)+
      repeat(20,i=>dot(i*5+2.5,18,2.2,'#7f7970')+line('M'+(i*5+.4)+' 18q2.2-3.8 4.2 0','#dfd0be',.7)));
    const lamp=group('lamp',line('M0 0V4',brown,1.4)+dot(0,9,2.3,'#ffdb8b')+path('M-5 8Q0-2 5 8Z','#b58b56')+rect(-5,7,10,1,rise));
    const lantern=group('lantern',line('M0 0v17','#e9b968',1.6)+rect(-3,1,6,3,brown)+rect(-5,3,10,10,'#b95742',4)+rect(-1.5,3,3,10,'#d9744e',1.5)+rect(-3,12,6,1.5,gold));
    const base=group('base',rect(1,83,98,4,'#cdbcaa')+rect(1,83,98,1.4,'#fff5e5')+rect(3,86,94,1,'#a6897052'));
    const items=Object.entries(products(p)).map(([key,val])=>group('merch-'+key,val)).join('');
    return gradientDefs+patterns+plant+roof+lamp+lantern+base+items;
  };
  // Window displays share a 30 × 26 coordinate system.
  function products(p){
    const white=ref(p,'porcelain'),bottle=(x,y,c)=>path('M'+x+' '+y+'h4v5l2 4v11h-8V9l2-4Z',c)+rect(x-1,y+10,6,6,rise)+rect(x,y,4,1.8,gold);
    const cup=path('M5 11H21V18Q13 24 5 18Z',rust)+line('M21 12Q30 12 21 18M2 22H26',gold,2)+line('M10 9q-3-3 0-6m6 6q-3-3 0-6',rise,1.3);
    const cake=rect(4,10,22,12,'#f4d098')+rect(4,14,22,2,rise)+path('M4 10Q7 4 12 8T22 7L26 10Z',rise)+dot(10,6,3,rust)+line('M1 23H29',rise,1.4);
    const gift=rect(4,10,22,13,rust)+rect(2,8,26,4,gold)+rect(13,8,4,15,rise)+line('M15 9Q1 3 9 2Q14 2 15 9Q25-4 24 4Q22 8 15 9',rise,1.7);
    return {
      pot: path('M6 9Q-1 19 10 22H20Q31 19 24 9Z',white)+path('M6 13 0 8 2 15 6 17',rise)+line('M23 12Q33 6 26 18 21 22 22 17',rise,2)+rect(6,7,18,2,gold)+dot(15,5,2,rise),
      vase:path('M10 2H20Q16 9 23 13Q27 17 21 23H9Q3 17 7 13Q14 9 10 2Z',white)+line('M5 15h20M8 19h14',teal,1.4),
      box:repeat(3,i=>rect(1+i*10,5+i%2*4,8,18-i%2*4,[teal,gold,rise][i],1)+rect(2+i*10,13,6,4,'#f7ceb1')),
      gift,tea:cup,coffee:cup,cake,
      cat:path('M5 8V1L11 6H19L25 1V8A11 10 0 1 1 5 8Z',ink)+dot(10,12,2,rise)+dot(20,12,2,rise)+line('M0 14l7 2M23 16l7-2',gold),
      toy:dot(7,6,4,'#e5b98a')+dot(23,6,4,'#e5b98a')+dot(15,11,10,gold)+dot(11,10,1.5,brown)+dot(19,10,1.5,brown)+dot(15,15,3.5,rise)+dot(15,14,1.3,brown)+line('M7 21h16',rust,3),
      coat:path('M9 4L12 1H18L21 4L29 7 26 19 22 18 22 25H8V18L4 19 1 7Z','#deb275')+line('M11 2L15 8 19 2M15 8v17M7 15H23',brown)+line('M9 5L6 17M21 5l3 12',rise),
      dress:path('M10 2H20L27 6 24 11 21 9 20 13 26 23Q15 26 4 23L10 13 9 9 6 11 3 6Z',rise)+line('M10 13H20',rust,2)+line('M12 15 9 23M18 15 21 23','#d4b898'),
      bag:line('M8 11Q8-6 16 3Q21 5 21 11',rise,2)+rect(3,9,24,15,rust,2)+path('M3 10 15 17 27 10Z',gold)+dot(15,17,2,rise),
      scent:repeat(3,i=>rect(i*10+1,i===1?8:12,8,i===1?15:11,[teal,rise,gold][i],2)+rect(i*10+3,i===1?4:8,4,4,brown)+rect(i*10+2,14,6,5,'#f3e2be')),
      wine:bottle(5,1,'#3c5546')+bottle(18,3,'#8a4736'),
      camera:rect(1,7,28,16,ink,2)+rect(1,6,28,5,'#e2d7b8')+rect(12,3,8,4,ink)+dot(16,15,8,rise)+dot(16,15,6,'#4e5455')+dot(14,13,2,'#c8d2c3'),
      vinyl:dot(15,13,12,'#414447')+dot(15,13,5,rust)+dot(15,13,1.5,rise)+line('M6 11l4-6M19 22l4-6','#797977'),
      art:rect(3,1,24,23,rise)+rect(6,4,18,17,'#e8d1a8')+dot(17,10,5,rust)+path('M6 21V15L13 11 24 21Z',teal),
      glasses:line('M2 9h26 M2 10q1 15 11 6V9H2m15 0v7q10 9 11-6Z',gold,2),
      jewel:path('M3 7L10 3 11 1H19L20 3 27 7 23 18 18 23H12L7 18Z',rise)+line('M7 5Q15 22 23 5',rust,1.1)+dot(15,14,2.4,gold),
      beads:repeat(11,i=>dot(+(15+10*Math.cos(i*.57)).toFixed(2),+(13+10*Math.sin(i*.57)).toFixed(2),2.8,[rise,teal,gold][i%3])),
      bun:path('M2 22Q0-1 20 6Q29 10 28 22Z',gold)+line('M7 8 11 15M14 6 18 13M21 8 24 14',rise,2),
      fruit:dot(8,16,7,gold)+dot(22,16,7,'#b19767')+dot(15,10,7,'#e49143')+path('M14 4Q26-3 23 3L14 5',teal),
      juice:path('M6 8H24L21 24H9Z','#e79d51')+line('M5 7H25M15 17 19 2H24',rise,2.1)+dot(9,8,4,gold),
      cone:path('M8 12H22L15 25Z',gold)+dot(15,9,7,rise)+dot(12,5,4,'#eda792'),
      bowl:path('M1 12H29Q26 24 15 23Q4 24 1 12',rise)+line('M1 13H29M7 19H23',teal,1.9)+path('M3 12Q9 3 14 10Q19 4 26 12',gold)+line('M15 11 23 1M18 12 26 2',rise,1.5),
      taco:path('M1 22Q0 1 13 6Q25 1 29 22Z',gold)+path('M2 13Q8 0 14 9Q22 0 28 12Z','#a3aa73')+dot(8,9,2,rust),
      burger:path('M2 12Q3 3 15 3T28 12ZM3 18H27V23H3Z',gold)+rect(1,13,28,4,brown,2)+line('M2 13l10 4 8-4 6 1',rise,2)
    };
  }
  function face(s,p='ppf'){
    const [batch,n,sub]=s.id.split('-');
    const spec=sub==='upper'?'UNIQUE ART|ink|flat|gallery|art|left':(batch==='lane'?lane:main)[Number(n)];
    if(!spec)return '';
    const [label,tone,top,layout,goods,detail]=spec.split('|'),[wall,trim,board,letters]=styles[tone];
    const layer=(name,x,y,k)=>use(p,name,x,y,k);
    const tint=k=>ref(p,k);
    const brick=top==='brick'||top==='temple'||layout==='wc';
    let out=rect(2,13,96,71,wall)+rect(2,13,96,71,tint('wall'))+
      (brick?rect(2,13,96,71,tint('brick')):'')+
      line('M3 84V16H97','#fdf3dfaa',1.2)+line('M97 16v68','#6e483453',1.5);
    if(top==='tile'||top==='temple'){
      out+=layer('roof',0,2,1);
      if(top==='temple')out+=path('M1 0Q8 5 14 4H86Q94 5 99 0L96 7H4Z','#777c78')+line('M2 1Q10 6 18 4H83Q92 6 98 1','#c5c5b3');
    }else{
      out+=rect(3,2,94,16,wall)+rect(3,2,94,16,tint('wall'));
      if(top==='slat'||top==='check'||top==='brick')out+=rect(4,3,92,14,tint(top==='slat'?'battens':top==='check'?'squares':'brick'));
      if(top==='round')out+=path('M8 16Q11 4 25 4H75Q89 4 92 16Z',board);
      if(top==='lace'||top==='slot')out+=rect(8,3.5,84,12,top==='lace'?tint('lace'):'#75625999')+
        (top==='slot'?line('M36 3V16M64 3V16',wall,4)+line('M8 5H92','#54443752',2):'');
      if(top==='stripe')out+=rect(3,6,94,3,rust)+rect(3,9,94,3,gold)+rect(3,12,94,3,trim);
      out+=rect(2,1,96,2,rise)+rect(0,16,100,3,wall)+line('M0 16H100',rise)+line('M0 19H100','#61392454');
    }
    out+=rect(3,19,94,19,tint('shade'));
    const units=Array.from(label).reduce((a,l)=>a+(/[^\x00-\xff]/.test(l)?1.04:l===' '?0.34:.68),0);
    const size=Math.min(10.5,76/units),w=Math.min(91,Math.max(47,units*size+13));
    const signX=(100-w)/2;
    out+=rect(signX+.8,21.2,w,14,'#54351e46',1)+rect(signX,20.3,w,14,board,1)+
      line('M'+signX+' 20.8h'+w,'#fff4d961',.8)+text(50,27.4+size*.345,label,size,letters);
    const product=(x,y,k=1)=>layer('merch-'+goods,x,y,k);
    const door=(x,w=22)=>rect(x,38,w,45,trim)+rect(x+2,40,w-4,41,tint('glass'))+
      path('M'+(x+2)+' 40h'+(w-4)+'v6l-'+(w-4)+' 20Z','#fff6e322')+
      rect(x+1,70,w-2,2,trim)+rect(x+3,73,w-6,6,trim)+rect(x+w-5,57,1.7,8,gold,1);
    function display(x,w,item=goods){
      const base=layout==='counter'?66:74,k=Math.min(detail==='curtain' ? .68:1,(w-3)/30);
      return rect(x,38,w,44,trim)+rect(x+1.8,40,w-3.6,base-40,tint('glass'))+
        rect(x+1.8,40,w-3.6,3,'#372e2738')+layer('merch-'+item,x+(w-30*k)/2,base-k*25,k)+
        rect(x+1,base,w-2,16-(base-66),wall)+rect(x-1,base,w+2,2.6,rise)+
        line('M'+x+' '+(base+3)+'h'+w,'#44261844',1)+
        path('M'+(x+3)+' 40h8l-8 12Z','#fff8ed42');
    }
    if(layout==='hall'){
      out+=rect(16,36,68,47,'#51473c')+rect(28,44,44,39,'#957d60')+rect(34,47,32,36,'#583d32')+
        rect(42,49,16,34,'#dcc591')+line('M17 38H83M22 42H78',rust,2)+
        [12,29,67,84].map(x=>rect(x,35,5,49,tint('porcelain'))+rect(x-1,36,7,3,rise)+rect(x-1,80,7,3,'#cdb894')).join('');
    }else if(layout==='wc'){
      out+=rect(8,37,36,47,'#524d46')+rect(11,40,29,43,'#726758')+rect(15,47,19,36,'#eee1c9')+
        rect(47,44,45,23,'#c5a651',2)+text(69,60,'WC →',12,'#423a30');
    }else if(layout==='round'){
      out+=path('M10 83V57Q10 36 31 36H69Q90 36 90 57V83Z',trim)+
        path('M13 83V57Q13 39 31 39H69Q87 39 87 57V83Z',tint('glass'))+
        product(17,47)+rect(13,73,39,10,wall)+rect(12,71,41,2,rise)+
        line('M53 39V83M53 54H86',trim,2)+rect(76,60,2,8,gold);
    }else if(layout==='open'||layout==='gallery'){
      out+=rect(11,37,78,46,trim)+rect(14,39,72,44,'#594535')+rect(19,42,62,39,tint('glass'))+
        path('M12 83L20 76H80L88 83Z','#e4ca9f')+rect(48,48,23,28,'#654b37')+
        rect(51,50,17,26,'#c19867')+product(19,detail==='curtain'?51:48,detail==='curtain' ? .7:.86)+rect(16,69,29,7,wall)+rect(15,68,31,2,rise)+
        (layout==='gallery'?layer('merch-'+(goods==='art'?'vase':'art'),54,45,.88):line('M74 45v31',trim,2));
    }else if(layout==='split'){
      const companion={toy:'gift',pot:'vase',jewel:'beads',dress:'bag',gift:'toy',box:'juice',scent:'vase',cat:'toy',wine:'vinyl',bag:'coat',bowl:'tea',coat:'dress',vase:'pot'};
      out+=display(9,27)+door(38,24)+display(64,27,companion[goods]||goods);
    }else{
      const left=detail==='left'||detail==='fern';
      out+=display(left?33:8,59)+door(left?8:69,23);
      if(goods==='coffee'||goods==='juice')out+=repeat(2,i=>line('M'+((left?41:16)+i*25)+' 83l2-10h9l2 10',brown,1.5)+rect((left?41:16)+i*25,71,13,3,'#c79358'));
    }
    out+=rect(3,35,94,13,tint('shade'))+layer('base',0,0);
    if(detail==='plant'||detail==='flowers'||detail==='fern'){
      out+=layer('plant',9,85,.81)+layer('plant',91,85,detail==='fern'?1:.61);
      if(detail==='flowers')out+=repeat(8,i=>dot(6+12*i,15+i%3*1.7,2.1,'#bb8488'));
    }
    if(detail==='lamp'||detail==='lantern')out+=layer(detail,8,35)+layer(detail,92,35);
    if(detail==='board')out+=path('M78 84L81 65H92L96 84Z',brown)+rect(82,67,9,13,rise)+line('M84 71h5m-5 3h4m-4 3h5',brown,.8);
    if(detail==='curtain')out+=repeat(5,i=>rect(13+i*15,36,14,12,board,1)+line('M'+(14+i*15)+' 46h12',letters));
    if(detail==='bow')out+=path('M84 12Q66-3 70 11Q72 17 83 14L77 19L84 17L88 22L89 15Q98 19 98 7Q94 4 84 12Z',rust)+dot(84,13,3,'#d58572');
    if(detail==='stars')out+=repeat(3,i=>path('M'+(22+i*25)+' 5l1 5 5 1-5 1-1 5-1-5-5-1 5-1Z',rise));
    if(detail==='lotus')out+=path('M50 18Q35 16 33 6Q44 6 50 18Q40 13 50 1Q60 13 50 18Q56 6 67 6Q65 16 50 18',gold);
    if(detail==='stools')out+=repeat(3,i=>line('M'+(3+i*13)+' 87l2-8h7l2 8','#a33e29',2)+rect(3+i*13,77,11,3,'#c65036',1));
    if(detail==='barrel')out+=rect(74,64,18,21,tint('oak'),4)+line('M74 68h18M74 80h18',ink,2);
    return '<g stroke="none" aria-hidden="true">'+out+'</g>';
  }
  function medallion(s,p='ppf'){
    const [batch,n,sub]=s.id.split('-');
    const spec=sub==='upper'?'UNIQUE ART|ink|flat|gallery|art|left':(batch==='lane'?lane:main)[Number(n)];
    const item=spec?.split('|')[4]||'gift';
    if(item==='wc')return '<svg viewBox="0 0 32 32"><text x="16" y="21" fill="#476287" text-anchor="middle" font-size="13">WC</text></svg>';
    return '<svg viewBox="-4 -6 38 38" aria-hidden="true">'+use(p,'merch-'+item,0,0,1)+'</svg>';
  }
  return {face,defs,medallion};
})();
