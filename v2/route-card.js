/* The export uses the same street graph, stop order and estimates as the itinerary. */
function renderRouteCard(route) {
 const ids = activeStopIds(route);
 const origin = route.origin || 'south';
 const finish = endpoint(route);
 const stats = routeStats(ids, route);
 const legs = StreetMap.geometry(ids, origin, finish);
 const canvas = document.createElement('canvas');
 const ctx = canvas.getContext('2d');
 if (!ctx) throw new Error('无法绘制路线卡片');

 const width = 780;
 const margin = 42;
 const contentWidth = width - margin * 2;
 const colors = {
  paper:'#f6f2e9', navy:'#243747', muted:'#59635e', border:'#d6d1c5',
  map:'#eceee3', road:'#faf9f3', curb:'#c8cebd', gold:'#87621b', white:'#fffdf6'
 };
 const font = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei",system-ui,sans-serif';
 const setFont = (size, weight = 400) => { ctx.font = `${weight} ${size}px ${font}`; };
 const wrap = (value, limit) => {
  const lines = [];
  let line = '';
  for (const token of String(value).split(/(\s+)/u).filter(Boolean)) {
   if (ctx.measureText(line + token).width <= limit) {
    if (line || token.trim()) line += token;
    continue;
   }
   if (line.trim()) lines.push(line.trimEnd());
   line = '';
   if (!token.trim()) continue;
   for (const glyph of token) {
    if (line && ctx.measureText(line + glyph).width > limit) {
     lines.push(line);
     line = '';
    }
    line += glyph;
   }
  }
  if (line || !lines.length) lines.push(line.trimEnd());
  return lines;
 };
 const write = (value, x, y, size, weight = 400, color = colors.navy, align = 'left') => {
  setFont(size, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
 };
 const lineBetween = (points, color, stroke) => {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.strokeStyle = color;
  ctx.lineWidth = stroke;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.stroke();
 };
 const rounded = (x, y, w, h, radius, color) => {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
 };
 const circle = ([x, y], radius, fill, stroke = null) => {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
   ctx.strokeStyle = stroke;
   ctx.lineWidth = 2;
   ctx.stroke();
  }
 };

 // The known catalog fits on a single tall image. Long trips use numbered pairs
 // to keep the whole list readable without a very tall mobile canvas.
 const columns = ids.length > 20 ? 2 : 1;
 const gutter = columns === 1 ? 0 : 28;
 const columnWidth = (contentWidth - gutter) / columns;
 setFont(27, 550);
 const rows = [];
 ids.forEach((id, index) => {
  const row = Math.floor(index / columns);
  const stop = {number:index + 1, lines:wrap(shop(id).name, columnWidth - 60)};
  (rows[row] ||= []).push(stop);
 });
 const rowHeights = rows.map(row => Math.max(60, ...row.map(stop => stop.lines.length * 36 + 22)));
 const listHeight = rowHeights.reduce((sum, height) => sum + height, 0) || 56;
 setFont(28, 650);
 const endpointLines = [placeLabel(origin), placeLabel(finish)].map(label => wrap(label, 294));
 const extraHeaderHeight = (Math.max(...endpointLines.map(lines => lines.length)) - 1) * 27;
 const map = {x:margin, y:260 + extraHeaderHeight, w:contentWidth, h:390};
 const listTop = map.y + map.h + 70;
 const footer = listTop + listHeight + 42;
 const height = footer + 48;
 const resolution = Math.min(1, 4096 / height);
 canvas.width = Math.floor(width * resolution);
 canvas.height = Math.floor(height * resolution);
 ctx.scale(canvas.width / width, canvas.height / height);
 ctx.fillStyle = colors.paper;
 ctx.fillRect(0, 0, width, height);

 write('南头古城', margin, 62, 28, 650);
 write('漫游路线', margin, 121, 54, 700);
 write('预计总时间', width - margin, 66, 23, 500, colors.muted, 'right');
 write(durationText(stats.total), width - margin, 116, 37, 700, colors.navy, 'right');
 lineBetween([[margin,164],[width - margin,164]], colors.border, 2);

 const endpointX = [margin, 434];
 for (const [index, parts] of endpointLines.entries()) {
  const x = endpointX[index];
  write(index === 0 ? '起点' : '终点', x, 190, 22, 500, colors.muted);
  parts.forEach((part, row) => write(part, x, 223 + row * 27, 28, 650));
 }
 write('→', 377, 222, 32, 500, colors.muted, 'center');

 rounded(map.x, map.y, map.w, map.h, 18, colors.map);
 write('路线小图', map.x + 22, map.y + 30, 21, 600, colors.muted);
 write('↑ 北', map.x + map.w - 22, map.y + 30, 21, 600, colors.muted, 'right');
 const scale = Math.min((map.w - 80) / 620, (map.h - 84) / 643);
 const centerX = map.x + map.w / 2;
 const centerY = map.y + map.h / 2 + 16;
 const project = ([x, y]) => [centerX + (x - 370) * scale, centerY + (y - 413.5) * scale];
 for (const [index, road] of StreetMap.roads.entries()) {
  const stroke = index < 2 ? 17 : 10;
  const points = road.map(project);
  lineBetween(points, colors.curb, stroke + 2);
  lineBetween(points, colors.road, stroke);
 }
 const routePoints = legs.flatMap((leg, index) => leg.points.slice(index === 0 ? 0 : 1)).map(project);
 lineBetween(routePoints, colors.white, 10);
 lineBetween(routePoints, colors.navy, 6);

 const startPoint = project(StreetMap.pointFor(origin));
 const finishPoint = project(StreetMap.entrances[finish]);
 const sameAnchor = Math.hypot(startPoint[0] - finishPoint[0], startPoint[1] - finishPoint[1]) < 1;
 const markers = sameAnchor ? [startPoint] : [startPoint, finishPoint];
 const markerOffsets = [[0,0],[-22,0],[22,0],[0,-22],[0,22],[-19,-19],[19,-19],[-19,19],[19,19]];
 ids.forEach((id, i) => {
  const point = project(StreetMap.pointFor(id));
  // Dense routes retain all stop dots and their ordered list below the map.
  const marker = ids.length > 12 ? null : markerOffsets
   .map(([dx, dy]) => [point[0] + dx, point[1] + dy])
   .find(([x, y]) => markers.every(([mx, my]) => Math.hypot(mx - x, my - y) > 24));
  if (!marker) {
   circle(point, 3.5, colors.white, colors.navy);
   return;
  }
  if (marker[0] !== point[0] || marker[1] !== point[1]) lineBetween([point, marker], colors.navy, 1.5);
  circle(marker, 10.5, colors.white, colors.navy);
  write(String(i + 1), marker[0], marker[1], 12, 700, colors.navy, 'center');
  markers.push(marker);
 });
 const gateTag = (point, label, color, side = 1) => {
  const [x, y] = point;
  const w = label.length > 1 ? 46 : 28;
  const left = x + (side > 0 ? 13 : -13 - w);
  circle(point, 6.5, color, colors.white);
  rounded(left, y - 13, w, 26, 5, color);
  write(label, left + w / 2, y, 16, 650, colors.white, 'center');
 };
 gateTag(startPoint, sameAnchor ? '起终' : '起', colors.navy);
 if (!sameAnchor) gateTag(finishPoint, '终', colors.gold, -1);

 write(`沿途 ${ids.length} 站`, margin, listTop - 29, 30, 650);
 if (!ids.length) write('沿路线前往终点', margin, listTop + 24, 26, 400, colors.muted);
 let y = listTop;
 rows.forEach((row, index) => {
  lineBetween([[margin,y],[width - margin,y]], colors.border, 1);
  row.forEach((stop, column) => {
   const x = margin + column * (columnWidth + gutter);
   if (column) lineBetween([[x - gutter / 2,y + 9],[x - gutter / 2,y + rowHeights[index] - 9]], colors.border, 1);
   circle([x + 21, y + 28], 17, colors.navy);
   write(String(stop.number), x + 21, y + 28, stop.number >= 100 ? 16 : 20, 650, colors.white, 'center');
   stop.lines.forEach((part, i) => write(part, x + 54, y + 29 + i * 36, 27, 550));
  });
  y += rowHeights[index];
 });
 lineBetween([[margin,footer - 16],[width - margin,footer - 16]], colors.border, 2);
 write('路线为示意，时间为估算', margin, footer + 12, 20, 400, colors.muted);
 return canvas;
}
