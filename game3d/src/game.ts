import * as THREE from 'three';
import { renderer, scene, camera, View, coarse, $, clamp, lerp, rnd, pick, damp } from './engine';
import { world } from './physics';
import { BOUND } from './arena';
import { Character, BASE } from './character';
import { Ragdoll } from './ragdoll';
import { sfx, crowdLevel, crowdBurst, unlockAudio, setSound, Sound } from './audio';

/* The vertical slice: Gambhir vs Prazz at Samudra Stadium.
   Player = Gambhir. Prazz is AI: nervous, fleeing, begging, sometimes brave. */

const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const tmp = v3(), tmp2 = v3();

type Move = { clip: string, speed: number, reach: number, dmg: number, runs: number, react: string, push: number, launch?: number[], word: string[], sound: string, contact?: number, cancel: number };
const MOVES: Record<string, Move> = {
  jab: { clip: 'Punch_Jab', speed: 1.55, reach: 1.05, dmg: 4, runs: 1, react: 'Hit_Head', push: 0.9, word: ['DHAP!', 'THAP!', 'PAT!'], sound: 'punch', cancel: 0.62 },
  cross: { clip: 'Punch_Cross', speed: 1.4, reach: 1.12, dmg: 6, runs: 2, react: 'Hit_Chest', push: 2.0, word: ['DHISHOOM!', 'FATAK!', 'DHADAM!'], sound: 'punch', cancel: 0.6 },
  bat: { clip: 'Sword_Attack', speed: 1.3, reach: 1.6, dmg: 11, runs: 4, react: 'Hit_Chest', push: 3, launch: [6.5, 4.2], word: ['THWACK!', 'FOUR!'], sound: 'bat', cancel: 0.78 },
  shove: { clip: 'Punch_Cross', speed: 1.15, reach: 1.3, dmg: 7, runs: 3, react: 'Hit_Chest', push: 3, launch: [5.8, 3.2], word: ['NIKAL!', 'CHAL HAT!'], sound: 'punch', cancel: 0.7 },
  smash: { clip: 'Sword_Attack', speed: 1.45, reach: 1.9, dmg: 30, runs: 12, react: 'Hit_Chest', push: 4, launch: [15, 9.5], word: ['MAXIMUM!'], sound: 'bat', cancel: 0.85 },
};

const SAY = {
  hit: ['Aai ga!', 'Bhau, halu!', 'Mummyyy!', 'Ata bas na!', 'Chuk zali!', 'Ouch re!'],
  beg: ['Sorry bhau!', 'Mala sod na!', 'Mi kahi nahi kela!', 'Party deto, sod!', 'Ghari jau de!'],
  taunt: ['Pakad ke dikha!', 'Kya re, thakla?', 'Ithe ye na!', 'Slow motion bowler!'],
  brave: ['Aata bagh!', 'Ye ye!'], ouch: ['Haath gela!', 'Aai, bot!'],
  getup: ['Mi theek aahe…', 'Kuthe aahe mi?', 'Kon jinkla?'],
  gam: ['Chal nikal!', 'Line pe aa!', 'Samjha kya?', 'Ek aur!', 'Bas itna hi?'],
  lecture: ['SAMJHA?', 'DISCIPLINE!', 'FOCUS!', 'BLAH BLAH!'],
};
const TICK = {
  start: ['Toss jinkla Gambhir ne. Prazz ne dhulai nivadli.', 'Floodlights on, Prazz nervous, crowd ready.'],
  first: ['First blood! Prazz already regretting his life choices.'],
  combo: ['Yeh combo nahi, yeh syllabus hai!', 'Non-stop dhulai, no strategic timeout!'],
  six: ['That has gone miles! Kya maara hai!', 'Vada pav stall ducking for cover!'],
  bowled: ['BOWLED HIM! Prazz knocked over his own stumps!'],
  juggle: ['Keeping him up like a tennis ball!'],
  brave: ['Prazz fights back… and immediately regrets it.'],
  special: ['GAUTI GUSSA! Someone check the boundary rope.'],
  low: ['Last ten seconds, Prazz is praying.'],
  ko: ['Prazz is OUT. Dignity: zero.'],
};

export function createGame(arena: any, gam: Character, prz: Character) {
  const rag = new Ragdoll(prz); prz.post = d => rag.post(d);

  /* ---------- measure contact frames from the clips ---------- */
  const contactOf = (clipName: string, mode: 'reach' | 'speed') => {
    const clip = BASE.clips.get(clipName)!, a = gam.actions.get(clipName)!;
    gam.mixer.stopAllAction(); a.reset().play(); a.setEffectiveWeight(1);
    let best = -1e9, bt = clip.duration * 0.4; const prev = v3(); const N = 48;
    gam.root.position.set(0, 0, 0); gam.root.rotation.y = 0; gam.root.updateMatrixWorld(true);
    for (let i = 0; i <= N; i++) {
      a.time = clip.duration * i / N; gam.mixer.update(0); gam.model.updateMatrixWorld(true);
      const ch = gam.root.worldToLocal(gam.bones['spine_03'].getWorldPosition(v3()));
      const hl = gam.root.worldToLocal(gam.bones['hand_l'].getWorldPosition(v3())), hr = gam.root.worldToLocal(gam.bones['hand_r'].getWorldPosition(v3()));
      const p = hl.z > hr.z ? hl : hr;
      const score = mode === 'reach' ? Math.max(hl.z, hr.z) - ch.z : (i ? hr.distanceTo(prev) : 0);
      if (score > best && i > 2 && i < N * 0.75) { best = score; bt = a.time; } prev.copy(mode === 'reach' ? p : hr);
    }
    gam.mixer.stopAllAction(); gam.cur = null; return bt;
  };
  MOVES.jab.contact = contactOf('Punch_Jab', 'reach');
  MOVES.cross.contact = contactOf('Punch_Cross', 'reach');
  MOVES.shove.contact = MOVES.cross.contact;
  MOVES.bat.contact = contactOf('Sword_Attack', 'speed');
  MOVES.smash.contact = MOVES.bat.contact;
  const prazzJab = (() => { return contactOf('Punch_Jab', 'reach'); })();
  gam.play('Sword_Idle', { fade: 0 });

  /* ---------- input ---------- */
  const I = { mx: 0, jump: false, punch: false, bat: false, batUp: false, grab: false, special: false, keys: new Set<string>() };
  addEventListener('keydown', e => {
    if (e.repeat) return; const k = e.key.toLowerCase(); I.keys.add(k); unlockAudio();
    if (k === 'w' || k === 'arrowup') I.jump = true;
    if (k === 'j') I.punch = true; if (k === 'k') I.bat = true; if (k === 'l') I.grab = true; if (k === ' ') { I.special = true; e.preventDefault(); }
    if (k === 'escape' || k === 'p') togglePause();
  });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); I.keys.delete(k); if (k === 'k') I.batUp = true; });
  const keyMx = () => (I.keys.has('d') || I.keys.has('arrowright') ? 1 : 0) - (I.keys.has('a') || I.keys.has('arrowleft') ? 1 : 0);
  // touch stick
  const stick = $('#stick'), knob = $('#knob'); let stickId = -1, stickX = 0, stickY = 0;
  const stickMove = (e: PointerEvent) => {
    const r = stick.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    if (View.rot) { const t = dx; dx = dy; dy = -t; } // app is rotated 90deg
    const R = r.width / 2, l = Math.hypot(dx, dy), s = l > R ? R / l : 1; dx *= s; dy *= s;
    stickX = dx / R; stickY = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`;
    if (stickY < -0.62 && !(stick as any)._j) { I.jump = true; (stick as any)._j = 1; } if (stickY > -0.4) (stick as any)._j = 0;
  };
  stick.addEventListener('pointerdown', e => { unlockAudio(); stickId = e.pointerId; stick.setPointerCapture(e.pointerId); stickMove(e); });
  stick.addEventListener('pointermove', e => { if (e.pointerId === stickId) stickMove(e); });
  const stickEnd = (e: PointerEvent) => { if (e.pointerId !== stickId) return; stickId = -1; stickX = stickY = 0; knob.style.transform = ''; };
  stick.addEventListener('pointerup', stickEnd); stick.addEventListener('pointercancel', stickEnd);
  const btn = (id: string, down: () => void, up?: () => void) => {
    const el = $(id);
    el.addEventListener('pointerdown', e => { e.preventDefault(); unlockAudio(); el.classList.add('down'); el.setPointerCapture(e.pointerId); down(); });
    const u = () => { if (!el.classList.contains('down')) return; el.classList.remove('down'); up && up(); };
    el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u);
  };
  btn('#t-lt', () => I.punch = true); btn('#t-hv', () => I.bat = true, () => I.batUp = true); btn('#t-gr', () => I.grab = true); btn('#t-sp', () => I.special = true);
  const vib = (ms: number) => { try { if ((navigator as any).userActivation?.hasBeenActive && navigator.vibrate) navigator.vibrate(ms); } catch { } };

  /* ---------- FX ---------- */
  const starTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.25, 'rgba(255,220,120,.9)'); gr.addColorStop(1, 'rgba(255,140,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 18 : 62; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); return new THREE.CanvasTexture(c); })();
  const dustTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(190,150,105,.75)'); gr.addColorStop(1, 'rgba(190,150,105,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  type P = { s: THREE.Sprite, life: number, max: number, vel: THREE.Vector3, grow: number, spin: number };
  const parts: P[] = [];
  const spawn = (tex: THREE.Texture, pos: THREE.Vector3, size: number, life: number, vel = v3(), grow = 2, add = true, spin = 0) => {
    const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, color: add ? 0xffd27a : 0xffffff, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, rotation: Math.random() * 6 });
    const s = new THREE.Sprite(m); s.position.copy(pos); s.scale.setScalar(size); scene.add(s); parts.push({ s, life, max: life, vel, grow, spin });
  };
  const spark = (pos: THREE.Vector3, power: number) => { spawn(starTex, pos, 0.35 + power * 0.35, 0.16, v3(), 5); for (let i = 0; i < 4 + power * 4; i++) spawn(starTex, pos, 0.08, 0.25, v3(rnd(-3, 3), rnd(0, 4), rnd(-1, 2)), 0.5); };
  const dust = (pos: THREE.Vector3, n = 6) => { for (let i = 0; i < n; i++) spawn(dustTex, tmp.set(pos.x + rnd(-0.3, 0.3), 0.15, pos.z + rnd(-0.2, 0.2)), 0.5, 0.9, v3(rnd(-1, 1), rnd(0.3, 1), rnd(-0.4, 0.4)), 1.6, false); };
  const updateParts = (dt: number) => {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life -= dt; if (p.life <= 0) { scene.remove(p.s); p.s.material.dispose(); parts.splice(i, 1); continue; }
      p.s.position.addScaledVector(p.vel, dt); p.vel.y -= dt * 3; const k = p.life / p.max; p.s.material.opacity = k; p.s.scale.multiplyScalar(1 + p.grow * dt);
    }
  };
  // floating words
  const floats: { el: HTMLElement, pos: THREE.Vector3, t: number, max: number, rise: number }[] = [];
  const floatEl = $('#floats');
  const word = (text: string, pos: THREE.Vector3, size = 6, color = '#FFD35C', life = 0.9, cls = '') => {
    const el = document.createElement('div'); el.className = 'fl ' + cls; el.textContent = text;
    el.style.fontSize = `calc(var(--u)*${size})`; el.style.color = color; floatEl.appendChild(el);
    floats.push({ el, pos: pos.clone(), t: 0, max: life, rise: cls ? 0.25 : 0.8 });
  };
  const say = (who: Character, lines: string[], chance = 1) => { if (Math.random() > chance) return; if (who === prz && G.sayT > 0) return; if (who === prz) G.sayT = 1.6; word(pick(lines), headPos(who).add(v3(0, 0.45, 0)), 3.6, '#fff', 1.6, 'say'); };
  const updateFloats = (dt: number) => {
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i]; f.t += dt; if (f.t >= f.max) { f.el.remove(); floats.splice(i, 1); continue; }
      const p = View.project(tmp.copy(f.pos).add(v3(0, f.t * f.rise, 0))), k = f.t / f.max, pop = f.t < 0.08 ? 0.5 + f.t / 0.08 * 0.9 : 1.4 - Math.min(0.4, (f.t - 0.08) * 3);
      f.el.style.left = p.x + 'px'; f.el.style.top = p.y + 'px'; f.el.style.opacity = String(k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1);
      f.el.style.transform = `translate(-50%,-50%) scale(${pop.toFixed(3)})`;
    }
  };
  const headPos = (c: Character) => c.worldBone('Head', v3()).add(v3(0, 0.12, 0));
  const ticker = (lines: string[]) => { const el = $('#hud-ticker'); el.textContent = pick(lines); el.style.opacity = '1'; G.tickT = 3.2; };
  const banner = (big: string, small = '', t = 1.4) => { const el = $('#hud-banner'); el.querySelector('b')!.textContent = big; el.querySelector('span')!.textContent = small; (el.querySelector('span') as HTMLElement).style.display = small ? '' : 'none'; el.classList.add('on'); G.bannerT = t; };
  const toast = (msg: string) => { const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout((t as any)._t); (t as any)._t = setTimeout(() => t.style.display = 'none', 1600); };

  /* ---------- state ---------- */
  const G: any = {
    mode: 'menu', paused: false, time: 60, runs: 0, hp: 100, meter: 0, ts: 1, tsTarget: 1, tsHold: 0, hitStop: 0, trauma: 0, fovPunch: 0,
    combo: 0, comboT: 0, chain: 0, sayT: 0, tickT: 0, bannerT: 0, endT: 0, ko: false,
    stats: { hits: 0, maxCombo: 0, falls: 0, sixes: 0, juggles: 0, bowled: 0, special: 0, biggest: 0, lectures: 0 },
    firstHit: false, lowSaid: false,
  };
  const P: any = { st: 'idle', t: 0, vy: 0, y: 0, move: null as Move | null, hit: false, charge: 0, queued: '', power: 1, runT: 0, spec: 0, lec: 0, lecTick: 0 };
  const Z: any = { st: 'idle', t: 0, think: 1, vx: 0, dur: 0, struck: false, getupT: 0, prevVy: 0 };

  const prazzX = () => rag.active ? rag.pelvisPos(tmp2).x : prz.root.position.x;
  const standing = () => !rag.active && !rag.blending && Z.st !== 'getup' && Z.st !== 'ko';

  function reset() {
    rag.active && rag.recover(-1, 0.01); rag.blend = 0; rag.snap.clear();
    gam.root.position.set(-1.6, 0, 0); gam.facing = 1; gam.yaw = Math.PI / 2;
    prz.root.position.set(1.6, 0, 0); prz.facing = -1; prz.yaw = -Math.PI / 2;
    G.rpMark = 0; Object.assign(G, { time: 60, runs: 0, hp: 100, meter: 0, ts: 1, tsTarget: 1, tsHold: 0, hitStop: 0, trauma: 0, combo: 0, chain: 0, ko: false, endT: 0, firstHit: false, lowSaid: false });
    G.stats = { hits: 0, maxCombo: 0, falls: 0, sixes: 0, juggles: 0, bowled: 0, special: 0, biggest: 0, lectures: 0 };
    Object.assign(P, { st: 'idle', t: 0, vy: 0, y: 0, move: null, hit: false, charge: 0, queued: '', spec: 0 });
    Object.assign(Z, { st: 'idle', t: 0, think: 1.2, vx: 0 });
    gam.play('Sword_Idle', { fade: 0 }); prz.play('Idle_Talking_Loop', { fade: 0 }); prz.expression('nervous', 0.01); gam.expression('stern', 0.01);
    prz.tremble = 0; arena.addStumps(); arena.dark = 0; arena.hype = 0.3; recorder.clear();
    for (const p of parts) scene.remove(p.s); parts.length = 0; for (const f of floats) f.el.remove(); floats.length = 0;
  }

  /* ---------- hits ---------- */
  function slowmo(ts: number, hold: number) { G.ts = ts; G.tsTarget = ts; G.tsHold = hold; }
  function addRuns(n: number, at: THREE.Vector3) {
    const mult = 1 + Math.min(2, G.combo * 0.1); const r = Math.round(n * mult); G.runs += r;
    word('+' + r, at.clone().add(v3(0.3, 0.3, 0)), 3.4, '#9EF0FF', 0.8);
    G.stats.biggest = Math.max(G.stats.biggest, r);
  }
  function hitPrazz(m: Move, power: number, f: number, at: THREE.Vector3) {
    const dmg = m.dmg * power;
    G.hp = Math.max(0, G.hp - dmg); G.stats.hits++;
    G.combo = G.comboT > 0 ? G.combo + 1 : 1; G.comboT = 1.7; G.stats.maxCombo = Math.max(G.stats.maxCombo, G.combo);
    G.meter = Math.min(100, G.meter + dmg * 1.7);
    addRuns(m.runs * power, at);
    sfx(m.sound, power); vib(m.launch ? 40 : 18);
    G.hitStop = Math.max(G.hitStop, 0.045 + Math.min(0.13, power * (m.launch ? 0.09 : 0.035)));
    G.trauma = Math.min(1, G.trauma + (m.launch ? 0.55 : 0.22) * power); G.fovPunch = Math.min(1, G.fovPunch + (m.launch ? 0.8 : 0.35));
    spark(at, power * (m.launch ? 1.6 : 0.8));
    word(pick(m.word), at.clone().add(v3(0, 0.25, 0)), m.launch ? 8 : 6, m.launch ? '#FFB020' : '#FFD35C', 0.8);
    arena.hype = Math.min(1.5, arena.hype + (m.launch ? 0.7 : 0.2)); if (m.launch) crowdBurst(0.7 + power * 0.3);
    if (!G.firstHit) { G.firstHit = true; ticker(TICK.first); }
    if (G.combo === 6 || G.combo === 12) ticker(TICK.combo);
    gam.expression(pick(['grin', 'angry', 'shout']), 0.5);
    const juggle = rag.active;
    const ko = G.hp <= 0 && !G.ko;
    if (juggle) {
      G.stats.juggles++; if (G.stats.juggles === 2) ticker(TICK.juggle);
      word('JUGGLE!', at.clone().add(v3(0, 0.6, 0)), 4, '#ff7ad9', 0.8);
      rag.push('spine_03', v3(f * 2.2 * power, 3.2 + power, 0), v3(f * (m.launch ? m.launch[0] * 0.7 : 2.4) * power, (m.launch ? m.launch[1] * 0.8 : 3.8), 0));
      prz.expression('pain', 0.8);
    } else if (m.launch || ko || (m === MOVES.cross && G.chain >= 3)) {
      const L = m.launch || [4.2, 3.4], boost = ko ? 1.35 : 1;
      launch(v3(f * L[0] * power * boost, L[1] * Math.sqrt(power) * boost, rnd(-0.4, 0.4)), f * -rnd(3, 7) * power);
      if (m === MOVES.cross) G.chain = 0;
    } else {
      prz.play(m.react, { fade: 0.04, restart: true, speed: 1.15 }); prz.hitFlinch(v3(f, 0.2, 0), 0.6 * power);
      Z.st = 'stagger'; Z.t = 0; Z.dur = 0.42 + (m === MOVES.cross ? 0.12 : 0); Z.vx = f * m.push; prz.facing = -f;
      prz.expression(pick(['pain', 'shock', 'pain']), 0.45); say(prz, SAY.hit, 0.35);
    }
    if (ko) knockout();
  }
  function launch(vel: THREE.Vector3, spin: number) {
    prz.root.updateMatrixWorld(true); rag.activate(vel, 'spine_03', undefined, spin); G.rpMark = recorder.total;
    Z.st = 'rag'; Z.t = 0; G.stats.falls++; prz.expression('pain', 1.2); say(prz, SAY.hit, 0.8);
    sfx('whoosh', 1.2);
    if (Math.abs(vel.x) > 9) { G.stats.sixes++; sfx('six'); arena.flashScreen('SIX!', 2); ticker(TICK.six); banner('SIX!', 'Prazz has left the building', 1.4); }
  }
  function knockout() {
    G.ko = true; G.rpMark = recorder.total; slowmo(0.22, 1.3); banner('OUT!', 'Prazz c & b Gambhir', 2.2); sfx('ko'); ticker(TICK.ko); arena.flashScreen('OUT!', 4);
    prz.expression('ko', 99); gam.expression('shout', 2); setTimeout(() => say(gam, SAY.gam), 600);
  }
  arena.onBowled = () => { if (G.mode !== 'fight') return; G.stats.bowled++; G.runs += 10; banner('BOWLED!', '+10 · knocked his own stumps', 1.6); ticker(TICK.bowled); sfx('crowd', 1.5); arena.hype = 1.5; arena.flashScreen('BOWLED!', 2.5); };

  /* ---------- player (Gambhir) ---------- */
  function startMove(name: string, power = 1) {
    const m = MOVES[name]; P.st = 'attack'; P.move = m; P.hit = false; P.t = 0; P.power = power; P.queued = '';
    const sp = m.speed * (name === 'bat' ? lerp(1.15, 0.95, P.charge) : 1);
    gam.play(m.clip, { fade: 0.06, restart: true, speed: sp }); sfx('whoosh', 0.6 + power * 0.3);
    // auto-face Prazz when attacking
    const px = prazzX(); if (Math.abs(px - gam.root.position.x) < 4) gam.facing = Math.sign(px - gam.root.position.x) || gam.facing;
  }
  function updatePlayer(dt: number) {
    const gx = gam.root.position.x, px = prazzX(), dx = px - gx, f = gam.facing, d = Math.abs(dx);
    const mx = G.mode === 'fight' && !G.ko ? clamp(keyMx() + stickX * 1.3, -1, 1) : 0;
    P.t += dt;
    const canAct = G.mode === 'fight' && !G.ko && P.st !== 'special';
    // special
    if (I.special && canAct && P.st !== 'lecture') {
      if (G.meter >= 100) startSpecial(); else { toast('Special needs a full meter'); }
    }
    if (P.st === 'special') { updateSpecial(dt); return; }
    if (P.st === 'lecture') { updateLecture(dt); return; }
    if (P.st === 'charge') {
      P.charge = Math.min(1, P.charge + dt / 0.8); gam.tremble = P.charge; gam.setSpeed(1 + P.charge);
      if (gam.bat) (gam.bat.children[1] as any).material.emissive.setRGB(P.charge * 0.9, P.charge * 0.4, 0);
      if (P.charge >= 1 && !P.full) { P.full = true; sfx('boing'); word('FULL POWER', headPos(gam).add(v3(0, 0.4, 0)), 3, '#FFB020', 0.7); }
      if (I.batUp || !canAct) { gam.tremble = 0; if (gam.bat) (gam.bat.children[1] as any).material.emissive.setRGB(0, 0, 0); startMove('bat', 1 + P.charge * 0.9); }
      return;
    }
    if (P.st === 'attack') {
      const m = P.move as Move, a = gam.cur!, frac = a.time / a.getClip().duration;
      if (!P.hit && a.time >= m.contact!) { P.hit = true; resolveHit(m); }
      if (I.punch) P.queued = 'punch'; if (I.bat) P.queued = 'bat';
      if (frac >= m.cancel && P.queued) { const q = P.queued; P.queued = ''; P.st = 'idle'; if (q === 'punch') startMove(m === MOVES.jab ? 'cross' : 'jab'); else { P.st = 'charge'; P.charge = 0; P.full = false; gam.play('Sword_Idle', { fade: 0.08 }); } return; }
      if (frac >= 0.97 || (frac >= m.cancel + 0.1 && Math.abs(mx) > 0.3)) { P.st = 'idle'; G.chain = m === MOVES.jab || m === MOVES.cross ? G.chain : 0; }
      // small lunge
      if (frac < 0.5) gam.root.position.x += f * dt * (m === MOVES.bat ? 0.8 : 0.5);
      clampGam(); return;
    }
    // airborne
    if (P.y > 0 || P.vy > 0) {
      P.vy -= 22 * dt; P.y += P.vy * dt; gam.root.position.x += mx * 3.4 * dt;
      if (P.y <= 0) { P.y = 0; P.vy = 0; gam.play('Jump_Land', { fade: 0.05, speed: 2.2 }); P.st = 'land'; P.t = 0; sfx('thud', 0.4); dust(gam.root.position, 3);
        // stomp on a downed Prazz
        if (rag.active && Math.abs(px - gam.root.position.x) < 0.9) { const at = rag.part('spine_03', v3()); hitPrazz({ ...MOVES.cross, word: ['DHAM!', 'PACHAK!'], launch: undefined }, 1.2, gam.facing, at); }
      }
      gam.root.position.y = P.y; clampGam(); return;
    }
    if (P.st === 'land' && P.t < 0.18) return;
    // ground actions
    if (canAct) {
      if (I.jump) { P.vy = 7.2; P.y = 0.001; gam.play('Jump_Start', { fade: 0.05, speed: 2.4 }); setTimeout(() => { if (P.y > 0) gam.play('Jump_Loop', { fade: 0.15 }); }, 180); sfx('whoosh', 0.5); return; }
      if (I.punch) { G.chain = (G.chain || 0) + 1; startMove(G.chain % 2 ? 'jab' : 'cross'); return; }
      if (I.bat) { P.st = 'charge'; P.charge = 0; P.full = false; gam.play('Sword_Idle', { fade: 0.08, speed: 1 }); return; }
      if (I.grab) { tryGrab(); return; }
    }
    // locomotion: always face Prazz unless far away
    if (d < 5 && !rag.active) gam.facing = Math.sign(dx) || f; else if (Math.abs(mx) > 0.2) gam.facing = Math.sign(mx);
    if (Math.abs(mx) > 0.15) {
      const toward = Math.sign(mx) === gam.facing;
      P.runT = toward ? P.runT + dt : 0;
      const sprint = toward && P.runT > 0.55, sp = toward ? (sprint ? 5.4 : 3.6) : 2.3;
      gam.root.position.x += mx * sp * dt;
      gam.play(toward ? (sprint ? 'Sprint_Loop' : 'Jog_Fwd_Loop') : 'Walk_Loop', { fade: 0.18, speed: toward ? 1.05 : -1.1 });
      P.st = 'move';
    } else { P.runT = 0; if (P.st !== 'idle' || (gam.curName !== 'Sword_Idle')) { P.st = 'idle'; gam.play('Sword_Idle', { fade: 0.2 }); } }
    clampGam();
  }
  function clampGam() {
    const p = gam.root.position; p.x = clamp(p.x, -BOUND, BOUND);
    if (standing() && Z.st !== 'grabbed') { const dx = prz.root.position.x - p.x; if (Math.abs(dx) < 0.82) { const push = (0.82 - Math.abs(dx)) * Math.sign(dx || 1); prz.root.position.x += push * 0.7; p.x -= push * 0.3; } }
  }
  function resolveHit(m: Move) {
    const f = gam.facing, gx = gam.root.position.x;
    if (rag.active) {
      // juggle: any ragdoll part in front and low enough
      let best = 9, at = v3();
      for (const part of ['pelvis', 'spine_03', 'Head']) { const p = rag.part(part, v3()), dx = (p.x - gx) * f; if (dx > -0.2 && dx < m.reach + 0.25 && p.y < 2.1 && Math.abs(p.z) < 1.2 && dx < best) { best = dx; at = p; } }
      if (best < 9) hitPrazz(m, P.power, f, at); else whiff();
      return;
    }
    const dx = (prz.root.position.x - gx) * f;
    if (dx > -0.25 && dx < m.reach + 0.35 && P.y < 0.5 && Z.st !== 'getup' && Z.st !== 'ko') {
      const at = m === MOVES.jab ? headPos(prz).add(v3(-f * 0.1, -0.05, 0.1)) : prz.worldBone('spine_03', v3()).add(v3(-f * 0.12, 0, 0.12));
      hitPrazz(m, P.power, f, at);
    } else whiff();
  }
  function whiff() { G.chain = 0; if (Math.random() < 0.3 && standing()) { say(prz, ['Miss!', 'Hehe!', 'Arre nahi laga!'], 1); prz.expression('grin', 0.6); } }

  function tryGrab() {
    const dx = (prz.root.position.x - gam.root.position.x) * gam.facing;
    if (standing() && Z.st !== 'stagger' && dx > -0.3 && dx < 1.5) {
      P.st = 'lecture'; P.lec = 0; P.lecTick = 0.15; G.stats.lectures++;
      Z.st = 'grabbed'; Z.t = 0; prz.facing = -gam.facing; prz.play('Crouch_Idle_Loop', { fade: 0.12 }); prz.expression('fear', 2); prz.tremble = 1;
      gam.play('Idle_Talking_Loop', { fade: 0.12, speed: 1.8 }); gam.expression('shout', 2); sfx('whoosh', 0.6);
      banner('LECTURE!', 'Gambhir explains discipline', 1.0);
    } else { gam.play('Punch_Jab', { fade: 0.05, restart: true, speed: 1.2 }); P.st = 'attack'; P.move = { ...MOVES.jab, contact: 99 }; P.hit = true; sfx('whoosh', 0.4); }
  }
  function updateLecture(dt: number) {
    P.lec += dt; P.lecTick -= dt;
    const tx = gam.root.position.x + gam.facing * 0.78; prz.root.position.x = damp(prz.root.position.x, tx, 12, dt);
    if (P.lecTick <= 0 && P.lec < 1.2) {
      P.lecTick = 0.3; prz.hitFlinch(v3(gam.facing, 0.3, 0), 0.35); G.runs += 1; G.meter = Math.min(100, G.meter + 3); G.hp = Math.max(1, G.hp - 1.5);
      word(pick(SAY.lecture), headPos(gam).add(v3(gam.facing * 0.2, 0.35, 0)), 3.6, '#ff8a6a', 0.6); sfx('punch', 0.25); G.trauma = Math.min(1, G.trauma + 0.06);
    }
    if (P.lec >= 1.25) { prz.tremble = 0; Z.st = 'idle'; startMove('shove'); }
  }

  /* ---------- special: GAUTI GUSSA ---------- */
  function startSpecial() {
    G.meter = 0; G.stats.special++; P.st = 'special'; P.spec = 0; P.specPhase = 0; P.hit = false;
    slowmo(0.12, 0.9); $('#letterbox').classList.add('on'); arena.dark = 0;
    banner('GAUTI GUSSA!', '2011 final mode · ON', 1.6); sfx('special'); ticker(TICK.special);
    gam.expression('shout', 3); gam.play('Sword_Idle', { fade: 0.1, speed: 2 }); gam.tremble = 1;
    if (standing()) { Z.st = 'frozen'; prz.play('Idle_Loop', { fade: 0.1 }); prz.expression('shock', 3); prz.tremble = 1; }
    cam.shot = 'special';
  }
  function updateSpecial(dt: number) {
    P.spec += dt / Math.max(0.05, G.ts); // real time
    arena.dark = Math.min(0.85, arena.dark + dt * 4 / Math.max(0.05, G.ts));
    const f = gam.facing, px = prazzX(), dx = (px - gam.root.position.x) * f;
    if (P.specPhase === 0 && P.spec > 0.9) { P.specPhase = 1; gam.tremble = 0; gam.play('Sprint_Loop', { fade: 0.1, speed: 1.3 }); G.ts = G.tsTarget = 1; G.tsHold = 0; cam.shot = 'fight'; arena.hype = 1.5; crowdBurst(1.2); }
    if (P.specPhase === 1) {
      gam.facing = Math.sign(px - gam.root.position.x) || f; gam.root.position.x += gam.facing * 7 * dt; clampGam();
      if (dx < 1.5 || P.spec > 2.2) { P.specPhase = 2; startMoveKeep('smash'); }
    }
    if (P.specPhase === 2) {
      const a = gam.cur!; if (!P.hit && a.time >= MOVES.smash.contact!) { P.hit = true; P.power = 1.2; resolveHit(MOVES.smash); slowmo(0.25, 1.4); cam.shot = 'launch'; }
      if (a.time / a.getClip().duration > 0.95 || P.spec > 5) { endSpecial(); }
    }
  }
  function startMoveKeep(name: string) { const m = MOVES[name]; P.move = m; P.hit = false; gam.play(m.clip, { fade: 0.05, restart: true, speed: m.speed }); sfx('whoosh', 1.2); }
  function endSpecial() { P.st = 'idle'; $('#letterbox').classList.remove('on'); gam.play('Sword_Idle', { fade: 0.2 }); prz.tremble = 0; if (Z.st === 'frozen') Z.st = 'idle'; cam.shot = 'fight'; }

  /* ---------- Prazz AI ---------- */
  function setZ(st: string, dur = 1) { Z.st = st; Z.t = 0; Z.dur = dur; }
  function updatePrazz(dt: number) {
    Z.t += dt; G.sayT -= dt;
    const gx = gam.root.position.x, zx = prz.root.position.x, dx = gx - zx, d = Math.abs(dx), toG = Math.sign(dx) || 1;
    if (rag.active) {
      // ground impacts → dust + thud
      const vy = rag.bodies[0].linvel().y, pp = rag.pelvisPos(tmp);
      if (Z.prevVy < -3.2 && vy > -1 && pp.y < 0.45) { dust(pp, 7); sfx('thud', Math.min(1.5, -Z.prevVy / 6)); G.trauma = Math.min(1, G.trauma + 0.18); vib(15); }
      Z.prevVy = vy;
      // flying into the stumps
      for (const end of [0, 1]) { const sx = end ? arena.STUMP_X : -arena.STUMP_X; if (!arena.bowledSent[end]) for (const part of ['pelvis', 'spine_03', 'Head', 'calf_l', 'calf_r']) { const q = rag.part(part, v3()); if (Math.abs(q.x - sx) < 0.3 && q.y < 0.95 && Math.abs(q.z) < 0.4) { const lv = rag.bodies[0].linvel(); arena.knock(end, lv.x, lv.y); spark(v3(sx, 0.6, 0), 1); sfx('bat', 0.8); break; } } }
      if (Math.abs(pp.x) > BOUND + 3.5 && !G.ko) { /* flew far: fine */ }
      if (!G.ko && rag.settled()) {
        rag.recover(Math.sign(gx - pp.x) || -1, 0.9); prz.play('Crouch_Idle_Loop', { fade: 0 }); setZ('getup', 1.05); prz.expression('dazed', 1.6);
        prz.root.position.x = clamp(prz.root.position.x, -BOUND - 3.5, BOUND + 3.5);
      }
      return;
    }
    if (G.ko || Z.st === 'ko') return;
    // drift back to the fight plane after landing off-axis
    prz.root.position.z = damp(prz.root.position.z, 0, 2.5, dt);
    switch (Z.st) {
      case 'getup':
        if (Z.t > 0.55 && prz.curName === 'Crouch_Idle_Loop') prz.play('Idle_Loop', { fade: 0.35 });
        if (Z.t > Z.dur) { setZ('idle', 0); Z.think = 0.6; say(prz, SAY.getup, 0.5); prz.expression('dazed', 0.8); }
        return;
      case 'stagger':
        prz.root.position.x += Z.vx * dt; Z.vx *= Math.exp(-6 * dt);
        if (Z.t > Z.dur) { setZ('idle', 0); Z.think = rnd(0.1, 0.35); prz.play('Idle_Talking_Loop', { fade: 0.2 }); }
        break;
      case 'grabbed': case 'frozen': return;
      case 'flee':
        prz.facing = -toG; prz.root.position.x += -toG * 4.3 * dt;
        if (Math.abs(prz.root.position.x) > BOUND - 0.3 || Z.t > Z.dur) { setZ('idle', 0); Z.think = 0.2; prz.facing = toG; prz.play('Idle_Talking_Loop', { fade: 0.2 }); }
        break;
      case 'back':
        prz.facing = toG; prz.root.position.x += -toG * 1.6 * dt;
        if (Math.abs(prz.root.position.x) > BOUND - 0.3 || Z.t > Z.dur) { setZ('idle', 0); Z.think = 0.3; prz.play('Idle_Talking_Loop', { fade: 0.2 }); }
        break;
      case 'brave': {
        const a = prz.cur!;
        if (!Z.struck && a.time >= prazzJab) {
          Z.struck = true;
          if (d < 1.25) { sfx('punch', 0.3); word('tuk.', headPos(gam).add(v3(0, -0.1, 0)), 3, '#ccc', 0.6); gam.expression('grin', 1); gam.hitFlinch(v3(toG * -1, 0, 0), 0.05);
            setTimeout(() => { prz.expression('pain', 1); say(prz, SAY.ouch); sfx('boing'); }, 160); ticker(TICK.brave); }
        }
        if (a.time / a.getClip().duration > 0.9) { setZ('flee', 0.9); prz.play('Sprint_Loop', { fade: 0.12 }); }
        return;
      }
      case 'beg': case 'dance':
        if (Z.t > Z.dur || (Z.st === 'dance' && d < 2.4)) { setZ('idle', 0); Z.think = 0.15; prz.play('Idle_Talking_Loop', { fade: 0.2 }); if (Z.st === 'dance') prz.expression('fear', 0.6); }
        break;
    }
    { const x = prz.root.position.x; if (Math.abs(x) > BOUND) prz.root.position.x = damp(x, Math.sign(x) * BOUND, 2.2, dt); }
    if (Z.st === 'idle') {
      prz.facing = toG; Z.think -= dt;
      if (prz.faceHold <= 0) prz.expression(d < 2.2 ? 'fear' : 'nervous');
      if (Z.think <= 0 && G.mode === 'fight') {
        const cornered = Math.abs(zx) > BOUND - 1.2 && Math.sign(zx) === -toG, r = Math.random();
        Z.think = rnd(0.5, 1.2);
        if (d < 1.7) {
          if (cornered) { if (r < 0.6) beg(); else brave(); }
          else if (r < 0.38) back(); else if (r < 0.58) beg(); else if (r < 0.72) brave(); else flee();
        } else if (d < 4.2) { if (r < 0.35) {} else if (r < 0.7) back(); else if (r < 0.85 && G.hp > 40) dance(); else if (!cornered) flee(); }
        else { if (r < 0.5 && G.hp > 25) dance(); }
      }
    }
  }
  function back() { setZ('back', rnd(0.6, 1.1)); prz.play('Walk_Loop', { fade: 0.2, speed: -1.15 }); }
  function flee() { setZ('flee', rnd(0.7, 1.1)); prz.play('Sprint_Loop', { fade: 0.12 }); prz.expression('fear', 0.8); say(prz, ['Bachaooo!', 'Mummyyy!', 'Nako nako!'], 0.6); }
  function beg() { setZ('beg', rnd(0.9, 1.4)); prz.play('Crouch_Idle_Loop', { fade: 0.2 }); prz.expression('cry', 1.2); say(prz, SAY.beg); }
  function brave() { setZ('brave', 1); Z.struck = false; prz.play('Punch_Jab', { fade: 0.08, restart: true, speed: 0.9 }); prz.expression('brave', 0.8); say(prz, SAY.brave, 0.7); }
  function dance() { setZ('dance', rnd(1.4, 2.2)); prz.play('Dance_Loop', { fade: 0.2 }); prz.expression('happy', 1.5); say(prz, SAY.taunt); }

  /* ---------- camera director ---------- */
  const cam: any = { pos: v3(0, 1.6, 6), look: v3(0, 1, 0), fov: 38, shot: 'fight', t: 0, intro: null };
  function updateCamera(dt: number, rdt: number) {
    const gp = gam.root.position, zp = rag.active ? rag.pelvisPos(v3()) : prz.root.position.clone();
    let pos = v3(), look = v3(), fov = 36, lam = 5;
    if (cam.shot === 'special') {
      const h = headPos(gam); pos.set(h.x + gam.facing * 1.3, h.y + 0.02, 0.62); look.copy(h).add(v3(0, -0.05, 0)); fov = 30; lam = 9;
    } else if (cam.shot === 'launch' && rag.active) {
      pos.set(zp.x - gam.facing * 1.5, Math.max(0.9, zp.y + 0.6), 5.4); look.copy(zp); fov = 40; lam = 6;
    } else if (cam.shot === 'ko' && rag.active) {
      pos.set(zp.x + 2.2, 1.05, 3.6); look.copy(zp).add(v3(-0.5, 0.15, 0)); fov = 36; lam = 2.5;
    } else if (cam.shot === 'intro') { pos.copy(cam.introPos); look.copy(cam.introLook); fov = cam.introFov; lam = cam.introLam; }
    else {
      // frame both fighters; past ~9 m apart, favour Prazz (he's the show)
      const raw = Math.abs(gp.x - zp.x), far = clamp((raw - 7) / 5, 0, 1);
      const fx = lerp((gp.x + zp.x) / 2, zp.x - Math.sign(zp.x - gp.x) * 1.5, far);
      const spread = lerp(raw, 3, far), fy = rag.active ? Math.max(0.95, Math.min(zp.y, 3) * 0.4 + 0.75) : 1.05;
      const halfW = spread / 2 + 1.25, tanH = Math.tan(THREE.MathUtils.degToRad(18)) * camera.aspect;
      const dist = clamp(Math.max(4.3, halfW / tanH), 4.3, 12);
      pos.set(fx + 0.35, 1.45 + spread * 0.07 + (fy - 1) * 0.5, dist); look.set(fx, fy, 0); fov = 36;
      if (cam.shot === 'launch' && !rag.active) cam.shot = 'fight';
    }
    cam.pos.x = damp(cam.pos.x, pos.x, lam, rdt); cam.pos.y = damp(cam.pos.y, pos.y, lam, rdt); cam.pos.z = damp(cam.pos.z, pos.z, lam, rdt);
    cam.look.x = damp(cam.look.x, look.x, lam * 1.4, rdt); cam.look.y = damp(cam.look.y, look.y, lam * 1.4, rdt); cam.look.z = damp(cam.look.z, look.z, lam * 1.4, rdt);
    cam.fov = damp(cam.fov, fov, 6, rdt);
    G.trauma = Math.max(0, G.trauma - rdt * 1.6); G.fovPunch = Math.max(0, G.fovPunch - rdt * 4);
    const sh = G.trauma * G.trauma, t = performance.now() / 1000;
    camera.position.copy(cam.pos).add(v3(Math.sin(t * 47) * sh * 0.12, Math.sin(t * 59 + 1) * sh * 0.1, 0));
    camera.lookAt(cam.look.x + Math.sin(t * 31) * sh * 0.05, cam.look.y, cam.look.z);
    camera.rotateZ(Math.sin(t * 23) * sh * 0.03);
    camera.fov = cam.fov - G.fovPunch * 4; camera.updateProjectionMatrix();
    void dt;
  }
  const snapCam = () => { cam.pos.copy(camera.position); };

  /* ---------- replay recorder ---------- */
  const recorder = (() => {
    const MAX = 420; const frames: { t: number, g: Float32Array, z: Float32Array, cp: THREE.Vector3, cl: THREE.Vector3 }[] = [];
    const boneList = (c: Character) => { const a: THREE.Bone[] = []; c.model.traverse((o: any) => o.isBone && a.push(o)); return a; };
    const gb = boneList(gam), zb = boneList(prz);
    const pack = (c: Character, bones: THREE.Bone[]) => { const f = new Float32Array(bones.length * 4 + 8); let i = 0; for (const b of bones) { f[i++] = b.quaternion.x; f[i++] = b.quaternion.y; f[i++] = b.quaternion.z; f[i++] = b.quaternion.w; } const pb = c.bones['pelvis'].position; f[i++] = pb.x; f[i++] = pb.y; f[i++] = pb.z; const r = c.root.position; f[i++] = r.x; f[i++] = r.y; f[i++] = r.z; f[i++] = c.root.rotation.y; f[i++] = c.faceNow.length; return f; };
    const faces: string[][] = [];
    const unpack = (c: Character, bones: THREE.Bone[], f: Float32Array) => { let i = 0; for (const b of bones) { b.quaternion.set(f[i], f[i + 1], f[i + 2], f[i + 3]); i += 4; } c.bones['pelvis'].position.set(f[i], f[i + 1], f[i + 2]); i += 3; c.root.position.set(f[i], f[i + 1], f[i + 2]); i += 3; c.root.rotation.y = f[i]; };
    let simT = 0, total = 0;
    return {
      get total() { return total; },
      clear() { frames.length = 0; faces.length = 0; simT = 0; total = 0; },
      rec(dt: number) { simT += dt; total++; frames.push({ t: simT, g: pack(gam, gb), z: pack(prz, zb), cp: camera.position.clone(), cl: cam.look.clone() }); faces.push([gam.faceNow, prz.faceNow]); if (frames.length > MAX) { frames.shift(); faces.shift(); } },
      get length() { return frames.length; },
      play(i: number) { const k = Math.floor(clamp(i, 0, frames.length - 1)), fr = frames[k]; unpack(gam, gb, fr.g); unpack(prz, zb, fr.z); if (faces[k]) { if (gam.faceNow !== faces[k][0]) gam.setFace(faces[k][0]); if (prz.faceNow !== faces[k][1]) prz.setFace(faces[k][1]); } return fr; },
    };
  })();

  /* ---------- screens and flow ---------- */
  const show = (id: string | null) => { for (const s of document.querySelectorAll('.scr')) s.classList.toggle('on', '#' + s.id === id); };
  const hud = (on: boolean) => { $('#hud').classList.toggle('on', on); $('#touch').classList.toggle('on', on && coarse); };
  const meterEl = document.createElement('div'); meterEl.className = 'meter'; meterEl.innerHTML = '<i></i><span>GUSSA</span>'; $('#hud').appendChild(meterEl);

  // roster
  const ROSTER = [['gambhir', 'Gambhir'], ['dhoni', 'Dhoni'], ['kohli', 'Kohli'], ['rohit', 'Rohit'], ['hardik', 'Hardik'], ['bumrah', 'Bumrah']];
  const roster = $('#roster'); roster.innerHTML = '';
  for (const [id, nm] of ROSTER) { const c = document.createElement('div'); c.className = 'rcard' + (id === 'gambhir' ? ' on' : ' lock'); c.innerHTML = `<img src="../assets/heads/${id}.jpg" alt="" onerror="this.remove()"><span>${nm}</span>`; c.onclick = () => { if (id !== 'gambhir') toast(nm + ' unlocks after the vertical slice'); }; roster.appendChild(c); }
  $('#sel-moves').innerHTML = [['Punch', 'Jab-cross chain, 3rd hit knocks down'], ['Bat', 'Hold to charge, release to launch'], ['Grab', 'The Lecture, then a shove'], ['Special', 'Gauti Gussa: full meter, sends him for six']].map(([a, b]) => `<span><b>${a}</b> ${b}</span>`).join('');

  $('#b-play').onclick = () => { unlockAudio(); show('#s-select'); G.mode = 'select'; };
  $('#b-sel-back').onclick = () => { show('#s-title'); G.mode = 'menu'; };
  $('#b-fight').onclick = () => { unlockAudio(); startIntro(); };
  const sb = $('#b-sound'); sb.textContent = 'Sound: ' + (Sound.on ? 'on' : 'off'); sb.onclick = () => { setSound(!Sound.on); sb.textContent = 'Sound: ' + (Sound.on ? 'on' : 'off'); };
  $('#b-pause').onclick = () => togglePause();
  $('#b-resume').onclick = () => togglePause(false);
  $('#b-quit').onclick = () => { togglePause(false); toMenu(); };
  $('#b-rematch').onclick = () => startIntro(true);
  $('#b-menu').onclick = () => toMenu();
  $('#b-replay').onclick = () => startReplay();
  $('#b-share').onclick = async () => {
    const text = `I scored ${G.runs} runs off Prazz in DPL 3D (Dhulai Premier League). Prazz was awarded "${$('#res-title').textContent}".`;
    try { if (navigator.share) await navigator.share({ text, url: location.href }); else { await navigator.clipboard.writeText(text + ' ' + location.href); toast('Copied to clipboard'); } } catch { }
  };
  $('#b-skip').onclick = () => { if (G.mode === 'intro') beginFight(); else if (G.mode === 'replay') endReplay(); };

  function togglePause(v?: boolean) {
    if (G.mode !== 'fight') return; G.paused = v ?? !G.paused; $('#s-pause').classList.toggle('on', G.paused);
  }
  function toMenu() { G.mode = 'menu'; hud(false); show('#s-title'); $('#letterbox').classList.remove('on'); $('#namecard').classList.remove('on'); reset(); cam.shot = 'menu'; }

  // intro: three shots with name cards
  function startIntro(quick = false) {
    reset(); show(null); hud(false); G.mode = 'intro'; G.introT = quick ? 3.3 : 0; cam.shot = 'intro';
    $('#letterbox').classList.add('on'); $('#b-skip').classList.add('on'); sfx('crowd', 1);
    gam.play('Sword_Idle', { fade: 0 }); prz.play('Idle_Talking_Loop', { fade: 0 });
  }
  const namecard = (k: string, n: string, s: string) => { $('#nc-k').textContent = k; $('#nc-n').textContent = n; $('#nc-s').textContent = s; const el = $('#namecard'); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); };
  function updateIntro(dt: number) {
    const t0 = G.introT; G.introT += dt; const t = G.introT;
    const at = (x: number) => t0 < x && t >= x;
    if (t < 1.4) { const a = t / 1.4; cam.introPos = v3(lerp(-9, -4, a), lerp(7, 3.2, a), lerp(16, 9, a)); cam.introLook = v3(0, 1.4, -6 + a * 6); cam.introFov = 42; cam.introLam = 3; }
    else if (t < 3.0) { const h = headPos(gam); cam.introPos = v3(h.x + 1.55, h.y - 0.02, 0.75); cam.introLook = h.clone().add(v3(0, -0.15, 0)); cam.introFov = 30; cam.introLam = 4; }
    else if (t < 4.6) { const h = headPos(prz); cam.introPos = v3(h.x - 1.55, h.y - 0.05, 0.75); cam.introLook = h.clone().add(v3(0, -0.15, 0)); cam.introFov = 30; cam.introLam = 4; }
    if (at(0.05)) { arena.flashScreen('DHULAI NIGHT', 3); arena.hype = 1; }
    if (at(1.4)) { namecard('Opening batter', 'GAUTAM GAMBHIR', '"Pressure brawler. Never stops arguing."'); gam.expression('angry', 1.6); gam.play('Idle_Loop', { fade: 0.2 }); sfx('crowd', 0.8); }
    if (at(3.0)) { namecard("Today's bakra", 'PRAZZ', '"Bhau, mi kahi kela nahi!"'); prz.expression('fear', 1.6); prz.tremble = 0.8; say(prz, ['Bhau, mi kahi kela nahi!']); }
    if (t >= 4.6) beginFight();
  }
  function beginFight() {
    G.mode = 'fight'; cam.shot = 'fight'; prz.tremble = 0; gam.play('Sword_Idle', { fade: 0.25 }); hud(true); show(null);
    $('#letterbox').classList.remove('on'); $('#namecard').classList.remove('on'); $('#b-skip').classList.remove('on');
    banner('DHULAI SHURU!', '60 seconds · make him pay', 1.3); sfx('whistle'); ticker(TICK.start); crowdBurst(1);
    for (const f of floats) f.el.remove(); floats.length = 0;
  }
  function endMatch() {
    G.mode = 'result'; hud(false); cam.shot = rag.active ? 'ko' : 'fight';
    const best = +(localStorage.getItem('dpl3d-best') || 0), isBest = G.runs > best; if (isBest) localStorage.setItem('dpl3d-best', String(G.runs));
    $('#res-k').textContent = G.ko ? 'Prazz is OUT' : 'Stumps · Prazz survived';
    $('#res-runs').textContent = String(G.runs);
    const title = G.runs < 40 ? 'Lucky Escape' : G.runs < 90 ? 'Dhulai Certified' : G.runs < 150 ? 'Full Vada Pav Treatment' : G.runs < 220 ? 'Man of the Mismatch' : 'Hall of Shame, Lifetime';
    $('#res-title').textContent = title;
    $('#res-hi').textContent = isBest ? 'NEW BEST' : 'Best ' + Math.max(best, G.runs);
    $('#res-hibar').style.width = Math.min(100, G.runs / 2.5) + '%';
    const s = G.stats;
    $('#res-stats').innerHTML = [['Hits landed', s.hits], ['Best combo', s.maxCombo], ['Times floored', s.falls], ['Juggles', s.juggles], ['Sixes', s.sixes], ['Bowled himself', s.bowled], ['Lectures given', s.lectures], ['Gauti Gussa', s.special], ['Biggest hit', s.biggest + ' runs'], ['Dignity left', Math.round(G.hp) + '%']].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');
    setTimeout(() => { if (G.mode === 'result') show('#s-result'); }, 300);
  }
  // replay: last seconds, half speed, orbiting camera
  function startReplay() {
    if (recorder.length < 10) { toast('Nothing to replay'); return; }
    G.mode = 'replay'; G.rpI = Math.max(0, Math.min(recorder.length - 60, (G.rpMark ?? 0) - (recorder.total - recorder.length) - 75)); show(null); $('#letterbox').classList.add('on'); $('#b-skip').classList.add('on');
    rpTag.style.display = 'block'; G.rpWasRag = rag.active; G.rpI0 = G.rpI;
  }
  function endReplay() { G.mode = 'result'; $('#letterbox').classList.remove('on'); $('#b-skip').classList.remove('on'); rpTag.style.display = 'none'; show('#s-result'); }
  const rpTag = document.createElement('div'); rpTag.className = 'rp-tag'; rpTag.textContent = 'REPLAY'; $('#app').appendChild(rpTag);

  /* ---------- HUD ---------- */
  let lastHud = '';
  function updateHud() {
    const key = [G.runs, Math.ceil(G.time), Math.round(G.hp), Math.floor(G.meter), G.combo].join(',');
    if (key === lastHud) return; lastHud = key;
    $('#hud-runs').textContent = String(G.runs); $('#hud-time').textContent = String(Math.max(0, Math.ceil(G.time)));
    $('#hud-time').parentElement!.classList.toggle('low', G.time <= 10);
    $('#hud-hp').style.width = G.hp + '%';
    const c = $('#hud-combo'); if (G.combo >= 2 && G.comboT > 0) { c.innerHTML = `${G.combo} HIT<small>x${(1 + Math.min(2, G.combo * 0.1)).toFixed(1)} runs</small>`; c.style.opacity = '1'; } else c.style.opacity = '0';
    const sp = $('#t-sp'); sp.style.setProperty('--m', String(G.meter)); sp.classList.toggle('full', G.meter >= 100);
    (meterEl.firstChild as HTMLElement).style.width = G.meter + '%'; meterEl.classList.toggle('full', G.meter >= 100);
    arena.drawScreen(G.runs, Math.max(0, Math.ceil(G.time)), Math.round(G.hp), 'GAMBHIR');
  }

  /* ---------- main loop ---------- */
  let last = performance.now();
  show('#s-title'); cam.shot = 'menu'; reset();
  renderer.setAnimationLoop(() => {
    const now = performance.now(), rdt = Math.min(0.05, (now - last) / 1000); last = now;
    View.update();
    if (G.paused) { renderer.render(scene, camera); return; }
    if (G.mode === 'replay') { replayFrame(rdt); return; }
    // time scale: hit-stop freezes the sim, slow-mo eases back
    if (G.tsHold > 0) G.tsHold -= rdt; else G.ts = damp(G.ts, 1, 3.5, rdt);
    let sdt = rdt * G.ts; if (G.hitStop > 0) { G.hitStop -= rdt; sdt = 0; }

    if (G.mode === 'intro') updateIntro(rdt);
    if (G.mode === 'fight' || G.mode === 'result' || G.mode === 'intro') {
      if (sdt > 0) { updatePlayer(sdt); updatePrazz(sdt); }
      I.jump = I.punch = I.bat = I.batUp = I.grab = I.special = false;
    }
    if (G.mode === 'fight') {
      if (!G.ko) { G.time -= sdt; if (G.time <= 10 && !G.lowSaid) { G.lowSaid = true; ticker(TICK.low); } }
      if (G.comboT > 0) { G.comboT -= sdt; if (G.comboT <= 0) G.combo = 0; }
      if (G.time <= 0 && !G.ko && P.st !== 'special') {
        G.time = 0; G.mode = 'ending'; banner('STUMPS!', 'Prazz survives… barely', 2); sfx('whistle');
        if (standing()) { prz.play('Dance_Loop', { fade: 0.2 }); prz.expression('happy', 9); say(prz, ['Survived re!', 'Hehehe!']); }
        gam.expression('angry', 9); gam.play('Sword_Idle', { fade: 0.2 }); setTimeout(endMatch, 2400);
      }
      if (G.ko) { G.endT += rdt; if (G.endT > 1.0 && cam.shot !== 'ko') cam.shot = 'ko'; if (G.endT > 3.6) endMatch(); }
      recorder.rec(sdt);
    } else if (G.mode === 'ending') { updatePrazz(sdt); }
    if (G.mode === 'menu' || G.mode === 'select') {
      // idle showcase: slow orbit
      const t = now / 1000 * 0.12; cam.shot = 'intro'; cam.introPos = v3(Math.sin(t) * 7.5, 2.4, Math.cos(t) * 7.5); cam.introLook = v3(0, 1.1, 0); cam.introFov = 38; cam.introLam = 2;
      if (prz.curName !== 'Idle_Talking_Loop' && !rag.active) prz.play('Idle_Talking_Loop');
    }
    gam.update(sdt || 0, sdt); prz.update(sdt || 0, sdt);
    if (sdt > 0) { world.timestep = clamp(sdt, 1 / 400, 1 / 30); world.step(); }
    rag.drive(sdt);
    G.tickT -= rdt; if (G.tickT <= 0) $('#hud-ticker').style.opacity = '0';
    G.bannerT -= rdt; if (G.bannerT <= 0) $('#hud-banner').classList.remove('on');
    if (P.st !== 'special' && arena.dark > 0) arena.dark = Math.max(0, arena.dark - rdt * 0.7);
    arena.update(sdt || rdt * 0.2); crowdLevel(arena.hype);
    updateParts(sdt || 0); updateFloats(rdt);
    updateCamera(sdt, rdt);
    if (G.mode === 'fight' || G.mode === 'ending') updateHud();
    renderer.render(scene, camera);
  });
  function replayFrame(rdt: number) {
    G.rpI += rdt * 60 * 0.5;
    if (G.rpI >= recorder.length - 1) { endReplay(); return; }
    const fr = recorder.play(G.rpI);
    gam.root.updateMatrixWorld(true); prz.root.updateMatrixWorld(true);
    const focus = prz.worldBone('pelvis', v3()), t = (G.rpI - G.rpI0) / 60;
    const ang = 0.9 + t * 0.35;
    camera.position.set(focus.x - Math.sin(ang) * 3.6, Math.max(0.7, focus.y + 0.5), Math.cos(ang) * 3.6);
    camera.lookAt(focus.x, Math.max(0.6, focus.y), focus.z); camera.fov = 34; camera.updateProjectionMatrix();
    arena.update(rdt * 0.5); void fr;
    renderer.render(scene, camera);
  }
  snapCam();
  return { G, P, Z, rag, cam, I, hitPrazz, MOVES };
}
