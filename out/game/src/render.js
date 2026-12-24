// Canvas rendering for Emberfall Vale: terrain, route, landmarks, people,
// the cart, HUD, minimap and the full map. Everything is drawn in code.
import { WORLD, LANDMARKS, ROUTE, ROUTE_SOUTH } from './world.js';

const TAU = Math.PI * 2;
export function drawWorld(ctx, view, state, scatter, time) {
  const { cam, w, h } = view;
  // Meadow base with soft biome patches.
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#7fae5c'); grad.addColorStop(0.55, '#679a4e'); grad.addColorStop(1, '#527f42');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.translate(-cam.x, -cam.y);
  for (let i = 0; i < 26; i++) {
    const bx = (i * 613) % WORLD.w, by = (i * 389) % WORLD.h;
    ctx.fillStyle = i % 2 ? 'rgba(255,230,150,0.10)' : 'rgba(30,80,40,0.12)';
    ctx.beginPath(); ctx.ellipse(bx, by, 320, 170, i, 0, TAU); ctx.fill();
  }
  // Snowy north-east shoulder and sandy south shore.
  ctx.fillStyle = 'rgba(240,246,250,0.55)';
  ctx.beginPath(); ctx.ellipse(3050, 260, 620, 330, -0.4, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(232,205,150,0.5)';
  ctx.beginPath(); ctx.ellipse(1700, 2440, 1500, 260, 0, 0, TAU); ctx.fill();
  drawRiver(ctx, time);
  drawRoute(ctx, ROUTE); drawRoute(ctx, ROUTE_SOUTH);
  for (const f of scatter.flowers) { ctx.fillStyle = f.c; ctx.fillRect(f.x, f.y, 4, 4); }
  for (const r of scatter.rocks) drawRock(ctx, r);
  for (const house of scatter.houses) drawHouse(ctx, house);
  for (const l of LANDMARKS) drawLandmark(ctx, l, time);
  // Trees sorted with actors by y for a simple depth feel.
  const actors = [
    ...scatter.trees.map((t) => ({ y: t.y, draw: () => drawTree(ctx, t) })),
    { y: state.cart.y, draw: () => drawCart(ctx, state.cart, time) },
    ...state.npcs.map((n) => ({ y: n.y, draw: () => drawPerson(ctx, n.x, n.y, n.hue, time, n.name) })),
    { y: state.player.y, draw: () => { if (!state.riding) drawPerson(ctx, state.player.x, state.player.y, '#b8433a', time, 'You', state.player.face); } },
  ].sort((a, b) => a.y - b.y);
  for (const a of actors) {
    if (a.y < cam.y - 160 || a.y > cam.y + h + 160) continue;
    a.draw();
  }
  for (const s of state.shards) if (!s.taken) drawShard(ctx, s, time);
  drawObjectiveBeam(ctx, state, time);
  ctx.restore();
  drawVignette(ctx, w, h, state.daylight);
}

function drawRiver(ctx, time) {
  ctx.save();
  ctx.strokeStyle = '#4a90b8'; ctx.lineWidth = 104; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-100, 578); ctx.quadraticCurveTo(1500, 1250, 3500, 2090); ctx.stroke();
  ctx.strokeStyle = 'rgba(160,215,240,0.75)'; ctx.lineWidth = 66;
  ctx.beginPath(); ctx.moveTo(-100, 578); ctx.quadraticCurveTo(1500, 1250, 3500, 2090); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
  for (let i = 0; i < 40; i++) {
    const t = i / 40, x = -100 + t * 3600, y = 578 + t * 1512 + Math.sin(t * 9 + time * 0.001) * 26;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 46, y + 18); ctx.stroke();
  }
  ctx.restore();
}
function drawRoute(ctx, path) {
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 34;
  ctx.beginPath(); path.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.strokeStyle = '#e3c98f'; ctx.lineWidth = 22;
  ctx.beginPath(); path.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,90,50,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([16, 22]);
  ctx.beginPath(); path.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.restore();
}
function drawRock(ctx, r) {
  ctx.fillStyle = '#8d9499';
  ctx.beginPath(); ctx.ellipse(r.x, r.y, 16 * r.s, 11 * r.s, 0.4, 0, TAU); ctx.fill();
  ctx.fillStyle = '#aab2b8';
  ctx.beginPath(); ctx.ellipse(r.x - 4, r.y - 4, 9 * r.s, 6 * r.s, 0.4, 0, TAU); ctx.fill();
}
function drawTree(ctx, t) {
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(t.x + 8, t.y + 6, 26 * t.s, 9 * t.s, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#6b4a2f'; ctx.fillRect(t.x - 4 * t.s, t.y - 16 * t.s, 8 * t.s, 22 * t.s);
  if (t.pine) {
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = ['#2e5d3a', '#35704a', '#3f8455'][i];
      const wdt = (46 - i * 11) * t.s, top = t.y - (58 + i * 26) * t.s;
      ctx.beginPath(); ctx.moveTo(t.x - wdt / 2, top + 44 * t.s); ctx.lineTo(t.x, top); ctx.lineTo(t.x + wdt / 2, top + 44 * t.s); ctx.closePath(); ctx.fill();
    }
  } else {
    for (const [dx, dy, r, c] of [[0, -52, 30, '#4a7d3a'], [-22, -36, 22, '#5b9048'], [22, -38, 24, '#679a4e'], [0, -70, 20, '#74a85a']]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(t.x + dx * t.s, t.y + dy * t.s, r * t.s, 0, TAU); ctx.fill();
    }
  }
}
function drawHouse(ctx, house) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(house.x - 42, house.y + 26, 92, 14);
  ctx.fillStyle = house.stall ? '#f2e3c2' : '#e8dcc0'; ctx.fillRect(house.x - 44, house.y - 26, 88, 58);
  ctx.fillStyle = house.roof;
  ctx.beginPath(); ctx.moveTo(house.x - 54, house.y - 24); ctx.lineTo(house.x, house.y - 66); ctx.lineTo(house.x + 54, house.y - 24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5a4030'; ctx.fillRect(house.x - 10, house.y - 2, 20, 34);
  ctx.fillStyle = '#ffd97a'; ctx.fillRect(house.x - 34, house.y - 12, 16, 16); ctx.fillRect(house.x + 20, house.y - 12, 16, 16);
  ctx.strokeStyle = '#5a4030'; ctx.lineWidth = 2; ctx.strokeRect(house.x - 34, house.y - 12, 16, 16); ctx.strokeRect(house.x + 20, house.y - 12, 16, 16);
}
function label(ctx, x, y, text, color = '#fff8e6') {
  ctx.font = 'bold 21px Georgia, serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(30,40,25,0.85)';
  ctx.strokeText(text, x, y); ctx.fillStyle = color; ctx.fillText(text, x, y);
}
function drawLandmark(ctx, l, time) {
  const { x, y } = l;
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath(); ctx.ellipse(x, y + 34, 86, 20, 0, 0, TAU); ctx.fill();
  if (l.kind === 'mill') {
    ctx.fillStyle = '#d9c9a8'; ctx.fillRect(x - 34, y - 90, 68, 124);
    ctx.fillStyle = '#8a5a3a'; ctx.beginPath(); ctx.moveTo(x - 46, y - 88); ctx.lineTo(x, y - 136); ctx.lineTo(x + 46, y - 88); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(x, y - 96); ctx.rotate(time * 0.00045);
    ctx.strokeStyle = '#f2e3c2'; ctx.lineWidth = 9;
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -86); ctx.stroke(); ctx.fillStyle = '#e8b34b'; ctx.fillRect(-13, -88, 26, 40); }
    ctx.restore();
  } else if (l.kind === 'tower') {
    ctx.fillStyle = '#9aa3a8'; ctx.fillRect(x - 30, y - 170, 60, 204);
    ctx.fillStyle = '#7d878d'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 38 + i * 22, y - 192, 16, 26);
    ctx.fillStyle = '#b8433a'; ctx.beginPath(); ctx.moveTo(x, y - 246); ctx.lineTo(x + 52, y - 228); ctx.lineTo(x, y - 210); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd97a'; ctx.fillRect(x - 9, y - 140, 18, 26);
  } else if (l.kind === 'falls') {
    ctx.fillStyle = '#7d878d'; ctx.beginPath(); ctx.moveTo(x - 120, y + 60); ctx.lineTo(x - 40, y - 150); ctx.lineTo(x + 90, y - 120); ctx.lineTo(x + 130, y + 60); ctx.closePath(); ctx.fill();
    const fall = ctx.createLinearGradient(x, y - 130, x, y + 70);
    fall.addColorStop(0, '#cdeffb'); fall.addColorStop(1, '#4a90b8');
    ctx.fillStyle = fall; ctx.fillRect(x - 26, y - 132, 52, 196);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(x - 34 + i * 12, y + 66 + Math.sin(time * 0.006 + i) * 5, 13, 0, TAU); ctx.fill(); }
  } else if (l.kind === 'shrine') {
    for (const dx of [-62, 62]) { ctx.fillStyle = '#e8dcc0'; ctx.fillRect(x + dx - 13, y - 120, 26, 154); ctx.fillStyle = '#c9a86a'; ctx.fillRect(x + dx - 19, y - 132, 38, 14); }
    ctx.fillStyle = '#a34a3a'; ctx.beginPath(); ctx.moveTo(x - 104, y - 126); ctx.lineTo(x, y - 186); ctx.lineTo(x + 104, y - 126); ctx.closePath(); ctx.fill();
    const glow = 0.65 + Math.sin(time * 0.004) * 0.25;
    ctx.fillStyle = `rgba(255,190,70,${glow})`;
    ctx.beginPath(); ctx.arc(x, y - 56, 27, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff3c9'; ctx.beginPath(); ctx.arc(x, y - 56, 13, 0, TAU); ctx.fill();
  } else if (l.kind === 'bridge') {
    ctx.save(); ctx.translate(x, y); ctx.rotate(0.42);
    ctx.fillStyle = '#9aa3a8'; ctx.fillRect(-150, -34, 300, 68);
    ctx.strokeStyle = '#6f7a80'; ctx.lineWidth = 5;
    for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * 34, -34); ctx.lineTo(i * 34, 34); ctx.stroke(); }
    ctx.fillStyle = '#7d878d'; ctx.fillRect(-150, -46, 300, 12); ctx.fillRect(-150, 34, 300, 12);
    ctx.restore();
  } else if (l.kind === 'ruin') {
    ctx.fillStyle = '#8d9499';
    for (const [dx, hgt] of [[-70, 92], [-24, 140], [26, 66], [72, 112]]) { ctx.fillRect(x + dx - 14, y - hgt, 28, hgt + 34); ctx.fillRect(x + dx - 20, y - hgt - 10, 40, 12); }
    ctx.strokeStyle = '#4a7d3a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x - 70, y - 80); ctx.quadraticCurveTo(x, y - 150, x + 72, y - 100); ctx.stroke();
  } else {
    // Village and market get a signpost and lanterns; houses are drawn separately.
    ctx.fillStyle = '#6b4a2f'; ctx.fillRect(x - 5, y - 78, 10, 112);
    ctx.fillStyle = '#8a5a3a'; ctx.fillRect(x - 52, y - 96, 104, 30);
    for (const dx of [-86, 86]) {
      ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(x + dx, y + 30); ctx.lineTo(x + dx, y - 52); ctx.stroke();
      ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(x + dx, y - 62, 11 + Math.sin(time * 0.005 + dx) * 2, 0, TAU); ctx.fill();
    }
  }
  label(ctx, x, y + 74, l.name, l.color);
}
export function drawPerson(ctx, x, y, hue, time, name, face = 1) {
  const bob = Math.sin(time * 0.008 + x * 0.01) * 2.4;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(x, y + 24, 17, 6, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#3a3f4a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 5, y + 8); ctx.lineTo(x - 8, y + 24); ctx.moveTo(x + 5, y + 8); ctx.lineTo(x + 9, y + 24); ctx.stroke();
  ctx.fillStyle = hue;
  ctx.beginPath(); ctx.moveTo(x - 15, y + 12); ctx.quadraticCurveTo(x - 17, y - 24, x, y - 28);
  ctx.quadraticCurveTo(x + 17, y - 24, x + 15, y + 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b34b'; ctx.fillRect(x - 15, y + 2, 30, 6);
  ctx.fillStyle = '#f0c8a0'; ctx.beginPath(); ctx.arc(x, y - 38 + bob * 0.3, 13, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath(); ctx.arc(x, y - 43 + bob * 0.3, 13, Math.PI, TAU); ctx.fill();
  ctx.fillRect(x - 16, y - 45 + bob * 0.3, 32, 5);
  ctx.fillStyle = '#2b2b2b';
  ctx.beginPath(); ctx.arc(x + face * 5, y - 37 + bob * 0.3, 2, 0, TAU); ctx.fill();
  if (name) label(ctx, x, y - 66, name, '#ffffff');
}
function drawCart(ctx, cart, time) {
  ctx.save(); ctx.translate(cart.x, cart.y); ctx.rotate(cart.angle);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(0, 26, 58, 14, 0, 0, TAU); ctx.fill();
  // Horse
  ctx.fillStyle = '#7a5230';
  ctx.beginPath(); ctx.ellipse(62, 0, 34, 17, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(94, -12, 17, 10, -0.5, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#5a3d24'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const trot = Math.sin(time * 0.012) * (cart.moving ? 9 : 0);
  for (const [lx, ph] of [[44, 0], [78, Math.PI]]) {
    ctx.beginPath(); ctx.moveTo(lx, 12); ctx.lineTo(lx + Math.sin(time * 0.012 + ph) * (cart.moving ? 8 : 0), 34); ctx.stroke();
  }
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.quadraticCurveTo(16, -16, 24, -30); ctx.stroke();
  // Cart bed, canopy, wheels, lanterns
  ctx.fillStyle = '#8a5a3a'; ctx.fillRect(-52, -26, 76, 52);
  ctx.fillStyle = '#a34a3a';
  ctx.beginPath(); ctx.moveTo(-56, -24); ctx.quadraticCurveTo(-14, -66, 28, -24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2e3c2'; ctx.fillRect(-44, -18, 20, 16); ctx.fillRect(-16, -14, 18, 14);
  for (const wy of [-30, 30]) {
    ctx.fillStyle = '#4a3220'; ctx.beginPath(); ctx.arc(-22, wy, 17, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(-22, wy, 11, 0, TAU); ctx.stroke();
  }
  ctx.fillStyle = '#ffd97a'; ctx.beginPath(); ctx.arc(30, -30, 7, 0, TAU); ctx.arc(30, 30, 7, 0, TAU); ctx.fill();
  ctx.restore();
  label(ctx, cart.x, cart.y - 78, 'Village Cart', '#ffe9b0');
}
function drawShard(ctx, s, time) {
  const bob = Math.sin(time * 0.004 + s.x) * 7;
  ctx.save(); ctx.translate(s.x, s.y + bob);
  ctx.fillStyle = 'rgba(255,170,60,0.35)'; ctx.beginPath(); ctx.arc(0, 0, 42, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ff9a3c';
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(17, 0); ctx.lineTo(0, 34); ctx.lineTo(-17, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(17, 0); ctx.lineTo(0, 6); ctx.closePath(); ctx.fill();
  ctx.restore();
  label(ctx, s.x, s.y - 58, 'Ember Shard', '#ffb35c');
}
function drawObjectiveBeam(ctx, state, time) {
  const target = state.objective;
  if (!target) return;
  const pulse = 0.35 + Math.sin(time * 0.005) * 0.18;
  ctx.fillStyle = `rgba(255,215,110,${pulse})`;
  ctx.fillRect(target.x - 7, target.y - 330, 14, 330);
  ctx.strokeStyle = `rgba(255,215,110,${pulse + 0.3})`; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(target.x, target.y, 52 + Math.sin(time * 0.005) * 8, 0, TAU); ctx.stroke();
}
function drawVignette(ctx, w, h, daylight) {
  const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(20,26,40,${0.34 - daylight * 0.14})`);
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
  if (daylight < 0.55) { ctx.fillStyle = `rgba(24,32,72,${(0.55 - daylight) * 0.55})`; ctx.fillRect(0, 0, w, h); }
}

export function drawMinimap(ctx, state, w, h, big = false) {
  const mw = big ? Math.min(w * 0.74, 880) : 252, mh = mw * WORLD.h / WORLD.w;
  const mx = big ? (w - mw) / 2 : w - mw - 18, my = big ? (h - mh) / 2 : 54;
  ctx.save();
  ctx.fillStyle = 'rgba(38,52,36,0.92)';
  roundRect(ctx, mx - 10, my - 34, mw + 20, mh + 48, 14); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 3; roundRect(ctx, mx - 10, my - 34, mw + 20, mh + 48, 14); ctx.stroke();
  ctx.fillStyle = '#ffe9b0'; ctx.font = `bold ${big ? 26 : 17}px Georgia, serif`; ctx.textAlign = 'left';
  ctx.fillText(big ? 'Map of Emberfall Vale — the pilgrim route' : 'Emberfall Vale', mx, my - 12);
  const sx = (x) => mx + x / WORLD.w * mw, sy = (y) => my + y / WORLD.h * mh;
  ctx.fillStyle = '#679a4e'; ctx.fillRect(mx, my, mw, mh);
  ctx.save(); ctx.beginPath(); ctx.rect(mx, my, mw, mh); ctx.clip();
  ctx.strokeStyle = '#4a90b8'; ctx.lineWidth = big ? 13 : 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(sx(-100), sy(578)); ctx.quadraticCurveTo(sx(1500), sy(1250), sx(3500), sy(2090)); ctx.stroke();
  for (const path of [ROUTE, ROUTE_SOUTH]) {
    ctx.strokeStyle = '#e3c98f'; ctx.lineWidth = big ? 7 : 4; ctx.setLineDash([9, 7]);
    ctx.beginPath(); path.forEach(([x, y], i) => i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y))); ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const l of LANDMARKS) {
    ctx.fillStyle = l.color; ctx.beginPath(); ctx.arc(sx(l.x), sy(l.y), big ? 9 : 5.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#26351f'; ctx.lineWidth = 2; ctx.stroke();
    if (big) { ctx.font = 'bold 19px Georgia, serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(38,52,36,0.9)'; ctx.strokeText(l.name, sx(l.x), sy(l.y) - 26); ctx.fillStyle = '#fff8e6'; ctx.fillText(l.name, sx(l.x), sy(l.y) - 26); }
  }
  for (const s of state.shards) if (!s.taken) {
    ctx.fillStyle = '#ff9a3c';
    ctx.save(); ctx.translate(sx(s.x), sy(s.y)); ctx.rotate(Math.PI / 4);
    const r = big ? 9 : 6; ctx.fillRect(-r / 1.4, -r / 1.4, r * 1.4, r * 1.4); ctx.restore();
  }
  if (state.objective) {
    ctx.strokeStyle = '#ffd76e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sx(state.objective.x), sy(state.objective.y), big ? 20 : 13, 0, TAU); ctx.stroke();
  }
  const px = sx(state.riding ? state.cart.x : state.player.x), py = sy(state.riding ? state.cart.y : state.player.y);
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px, py, big ? 10 : 7, 0, TAU); ctx.fill();
  ctx.fillStyle = '#b8433a'; ctx.beginPath(); ctx.arc(px, py, big ? 6 : 4, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.restore();
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
export { roundRect, label };
