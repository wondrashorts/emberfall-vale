// Emberfall Vale: cross an open valley on foot or by cart, gather five
// ember shards from its landmarks, and light the Shrine of First Light.
import { WORLD, LANDMARKS, SHARDS, NPCS, scatterWorld, inRiver, nearRoute } from './world.js';
import { drawWorld, drawMinimap, roundRect } from './render.js';
import { bindInput, moveVector, mouse } from './input.js';
import { unlockAudio, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const scatter = scatterWorld();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  mode: shot ? 'play' : 'title', // title | play | win
  player: { x: 520, y: 1900, face: 1, speed: 0 },
  cart: { x: 760, y: 1830, angle: -0.55, moving: false },
  riding: false,
  shards: SHARDS.map((s) => ({ ...s, taken: false })),
  npcs: NPCS,
  objective: null,
  message: '',
  messageUntil: 0,
  dialogue: null,
  showMap: false,
  daylight: 0.9,
  startedAt: performance.now(),
  finishedIn: 0,
  stepAt: 0,
};
updateObjective();

function updateObjective() {
  const next = state.shards.find((s) => !s.taken);
  state.objective = next
    ? { x: next.x, y: next.y, text: `Find the ember shard at ${next.place}` }
    : { x: 3020, y: 1900, text: 'Carry all five shards to the Shrine of First Light' };
}
function say(text, seconds = 4) {
  state.message = text;
  state.messageUntil = performance.now() + seconds * 1000;
  statusEl.textContent = text;
}
function shardsHeld() { return state.shards.filter((s) => s.taken).length; }

bindInput(canvas, (key) => {
  unlockAudio();
  if (state.mode === 'title' && (key === 'enter' || key === ' ')) startGame();
  else if (state.mode === 'win' && key === 'r') location.reload();
  else if (key === 'm') state.showMap = !state.showMap;
  else if (key === 'e') interact();
  else if (key === 'escape') { state.showMap = false; state.dialogue = null; }
});
canvas.addEventListener('mousedown', () => {
  unlockAudio();
  if (state.mode === 'title') startGame();
});
function startGame() {
  state.mode = 'play';
  state.startedAt = performance.now();
  say('Mara: Five ember shards fell across the vale. Follow the golden route — or wander. The cart is yours.', 6);
}

function interact() {
  if (state.mode !== 'play') return;
  const p = state.player;
  if (state.riding) {
    state.riding = false;
    p.x = state.cart.x + 46; p.y = state.cart.y + 30;
    say('You step down from the cart.'); sfx.cart(); return;
  }
  if (Math.hypot(p.x - state.cart.x, p.y - state.cart.y) < 95) {
    state.riding = true;
    say('You take the reins. The cart is fast on roads, slow in the river. E to step down.'); sfx.cart(); return;
  }
  const npc = state.npcs.find((n) => Math.hypot(p.x - n.x, p.y - n.y) < 95);
  if (npc) { state.dialogue = npc; sfx.talk(); return; }
  state.dialogue = null;
}

function update(dt, time) {
  if (state.mode !== 'play') return;
  const mv = moveVector();
  const actor = state.riding ? state.cart : state.player;
  const onRoad = nearRoute(actor.x, actor.y, 46);
  const wet = inRiver(actor.x, actor.y);
  let speed = state.riding ? (onRoad ? 430 : 300) : (mv.sprint ? 330 : 215);
  if (wet) speed *= 0.42;
  actor.moving = mv.moving;
  if (mv.moving) {
    actor.x = clamp(actor.x + mv.x * speed * dt, 40, WORLD.w - 40);
    actor.y = clamp(actor.y + mv.y * speed * dt, 40, WORLD.h - 40);
    if (state.riding) state.cart.angle = Math.atan2(mv.y, mv.x);
    else if (mv.x !== 0) state.player.face = Math.sign(mv.x);
    if (!state.riding && time - state.stepAt > 280) { state.stepAt = time; sfx.step(); }
    state.dialogue = null;
  }
  if (state.riding) { state.player.x = state.cart.x; state.player.y = state.cart.y; }
  // Mouse: hold to walk toward the pointer, for mouse-first players.
  if (mouse.down && !mv.moving) {
    const cam = camera();
    const tx = cam.x + mouse.x, ty = cam.y + mouse.y;
    const dx = tx - actor.x, dy = ty - actor.y, d = Math.hypot(dx, dy);
    if (d > 24) {
      actor.x = clamp(actor.x + dx / d * speed * dt, 40, WORLD.w - 40);
      actor.y = clamp(actor.y + dy / d * speed * dt, 40, WORLD.h - 40);
      if (state.riding) state.cart.angle = Math.atan2(dy, dx);
      else state.player.face = Math.sign(dx) || 1;
    }
  }
  for (const s of state.shards) {
    if (!s.taken && Math.hypot(actor.x - s.x, actor.y - s.y) < 58) {
      s.taken = true; sfx.shard(); updateObjective();
      say(`Ember shard gathered at ${s.place} — ${shardsHeld()} of 5. ${state.objective.text}.`, 5);
    }
  }
  if (shardsHeld() === 5 && Math.hypot(actor.x - 3020, actor.y - 1900) < 110) {
    state.mode = 'win';
    state.finishedIn = Math.round((performance.now() - state.startedAt) / 1000);
    sfx.win();
  }
  // Slow day cycle: dawn gold to dusk blue and back.
  state.daylight = 0.72 + Math.sin(time * 0.00004) * 0.28;
}
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function camera() {
  const w = canvas.width, h = canvas.height;
  const focus = state.riding ? state.cart : state.player;
  return {
    x: clamp(focus.x - w / 2, 0, Math.max(0, WORLD.w - w)),
    y: clamp(focus.y - h / 2, 0, Math.max(0, WORLD.h - h)),
  };
}

// Screenshot scenes: deterministic framing of real gameplay states.
function applyShot() {
  if (!shot) return;
  state.mode = 'play';
  if (shot === 'village') {
    state.player.x = 420; state.player.y = 1860;
    say('Lantern Village — gather 5 ember shards, light the Shrine of First Light', 999);
  } else if (shot === 'route') {
    state.riding = true; state.cart.x = 1660; state.cart.y = 1280; state.cart.angle = -0.5; state.cart.moving = true;
    state.player.x = 1660; state.player.y = 1280;
    state.shards[0].taken = true; state.shards[1].taken = true; updateObjective();
    say('Crossing Stonebridge by cart — follow the pilgrim route to the Watchtower', 999);
  } else if (shot === 'falls') {
    state.player.x = 2820; state.player.y = 640;
    state.shards.forEach((s, i) => { s.taken = i < 3; }); updateObjective();
    say('Ember Falls — the fourth shard sings above the water', 999);
  } else if (shot === 'map') {
    state.player.x = 1880; state.player.y = 1980;
    state.shards[0].taken = true; updateObjective();
    state.showMap = true;
    say('The whole vale: eight landmarks, one route, five shards', 999);
  }
}
applyShot();

function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener('resize', resize); resize();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt, now);
  const w = canvas.width, h = canvas.height;
  drawWorld(ctx, { cam: camera(), w, h }, state, scatter, now);
  if (state.mode === 'title') drawTitle(w, h, now);
  else {
    drawHud(w, h, now);
    drawMinimap(ctx, state, w, h, state.showMap);
    if (state.mode === 'win') drawWin(w, h);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function panel(x, y, w, h, alpha = 0.88) {
  ctx.fillStyle = `rgba(28,38,28,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2.5; roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}
function drawHud(w, h, now) {
  panel(18, 18, 470, 118);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b0'; ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('Emberfall Vale', 38, 56);
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = '#fff8e6';
  ctx.fillText(`◆ Ember shards  ${shardsHeld()} / 5`, 38, 88);
  ctx.font = '17px Georgia, serif'; ctx.fillStyle = '#d8e6c8';
  wrapText(state.objective.text, 38, 114, 432, 21);
  panel(18, h - 64, 760, 46, 0.78);
  ctx.fillStyle = '#fff8e6'; ctx.font = '17px Georgia, serif';
  ctx.fillText('WASD / hold mouse — move · Shift — sprint · E — cart / talk · M — map', 38, h - 35);
  if (state.message && now < state.messageUntil) {
    ctx.font = 'bold 21px Georgia, serif';
    const tw = Math.min(w - 80, ctx.measureText(state.message).width + 56);
    panel((w - tw) / 2, h - 138, tw, 56, 0.92);
    ctx.fillStyle = '#ffe9b0'; ctx.textAlign = 'center';
    ctx.fillText(state.message, w / 2, h - 103, tw - 36);
    ctx.textAlign = 'left';
  }
  if (state.dialogue) {
    panel(w / 2 - 360, h - 250, 720, 96, 0.94);
    ctx.fillStyle = '#ffd97a'; ctx.font = 'bold 21px Georgia, serif';
    ctx.fillText(state.dialogue.name, w / 2 - 330, h - 214);
    ctx.fillStyle = '#fff8e6'; ctx.font = '19px Georgia, serif';
    wrapText(state.dialogue.line, w / 2 - 330, h - 184, 660, 24);
  }
  // Compass toward the objective.
  const actor = state.riding ? state.cart : state.player;
  const ang = Math.atan2(state.objective.y - actor.y, state.objective.x - actor.x);
  const dist = Math.round(Math.hypot(state.objective.x - actor.x, state.objective.y - actor.y) / 10);
  ctx.save(); ctx.translate(w - 70, h - 76);
  ctx.fillStyle = 'rgba(28,38,28,0.88)'; ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.rotate(ang); ctx.fillStyle = '#ffd76e';
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(-12, -11); ctx.lineTo(-4, 0); ctx.lineTo(-12, 11); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#fff8e6'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(`${dist} m`, w - 70, h - 14); ctx.textAlign = 'left';
}
function wrapText(text, x, y, maxW, lineH) {
  const words = text.split(' '); let line = '', yy = y;
  for (const word of words) {
    if (ctx.measureText(line + word).width > maxW && line) { ctx.fillText(line, x, yy); line = ''; yy += lineH; }
    line += word + ' ';
  }
  ctx.fillText(line.trim(), x, yy);
}
function drawTitle(w, h, now) {
  ctx.fillStyle = 'rgba(18,28,22,0.45)'; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(30,40,25,0.9)';
  ctx.strokeText('EMBERFALL VALE', w / 2, h * 0.34);
  const g = ctx.createLinearGradient(0, h * 0.24, 0, h * 0.38);
  g.addColorStop(0, '#fff3c9'); g.addColorStop(1, '#e8a34b');
  ctx.fillStyle = g; ctx.fillText('EMBERFALL VALE', w / 2, h * 0.34);
  ctx.font = '26px Georgia, serif'; ctx.fillStyle = '#fff8e6';
  ctx.fillText('An open world errand: five ember shards, eight landmarks, one valley to cross', w / 2, h * 0.34 + 52);
  ctx.font = '21px Georgia, serif'; ctx.fillStyle = '#d8e6c8';
  ctx.fillText('Walk or take the village cart · follow the pilgrim route or wander free', w / 2, h * 0.34 + 92);
  const pulse = 0.75 + Math.sin(now * 0.005) * 0.25;
  ctx.font = 'bold 30px Georgia, serif'; ctx.fillStyle = `rgba(255,217,122,${pulse})`;
  ctx.fillText('Press Enter or click to begin', w / 2, h * 0.34 + 168);
  ctx.textAlign = 'left';
}
function drawWin(w, h) {
  ctx.fillStyle = 'rgba(30,26,14,0.55)'; ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.font = 'bold 76px Georgia, serif'; ctx.fillStyle = '#ffd97a';
  ctx.fillText('THE VALE REMEMBERS THE DAWN', w / 2, h * 0.4);
  ctx.font = '27px Georgia, serif'; ctx.fillStyle = '#fff8e6';
  ctx.fillText(`All five ember shards lit the Shrine of First Light in ${state.finishedIn} seconds.`, w / 2, h * 0.4 + 58);
  ctx.font = '22px Georgia, serif'; ctx.fillStyle = '#d8e6c8';
  ctx.fillText('Press R to wander the vale again', w / 2, h * 0.4 + 108);
  ctx.textAlign = 'left';
}
