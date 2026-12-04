/* Synthesised sound (no downloads): punches, bat cracks, body thuds, crowd,
   stingers. Drop real CC0 files into public/sfx/<name>.mp3 to override any. */
let ctx: AudioContext | null = null, master: GainNode, crowdG: GainNode, noiseBuf: AudioBuffer;
export const Sound = { on: localStorage.getItem('dpl3d-sound') !== 'off' };
const files = new Map<string, AudioBuffer | null>();

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new AudioContext();
  master = ctx.createGain(); master.gain.value = Sound.on ? 0.9 : 0; master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // crowd bed: band-passed noise, swells with hype
  const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.6;
  crowdG = ctx.createGain(); crowdG.gain.value = 0.05; n.connect(bp).connect(crowdG).connect(master); n.start();
  for (const k of ['punch', 'bat', 'thud', 'whoosh', 'six', 'ko', 'whistle', 'boing', 'special', 'crowd']) loadFile(k);
}
async function loadFile(k: string) {
  files.set(k, null);
  try { const r = await fetch(`sfx/${k}.mp3`); if (!r.ok) return; const b = await ctx!.decodeAudioData(await r.arrayBuffer()); files.set(k, b); } catch { }
}
export function setSound(on: boolean) { Sound.on = on; localStorage.setItem('dpl3d-sound', on ? 'on' : 'off'); if (ctx) master.gain.value = on ? 0.9 : 0; }
export function crowdLevel(h: number) { if (ctx) crowdG.gain.setTargetAtTime(0.04 + Math.min(1, h) * 0.22, ctx.currentTime, 0.25); }

function file(k: string, vol = 1, rate = 1) {
  const b = files.get(k); if (!b || !ctx) return false;
  const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; const g = ctx.createGain(); g.gain.value = vol; s.connect(g).connect(master); s.start(); return true;
}
function noise(t0: number, dur: number, f: number, q: number, vol: number, type: BiquadFilterType = 'bandpass', sweep = 0) {
  const c = ctx!, s = c.createBufferSource(); s.buffer = noiseBuf; const bf = c.createBiquadFilter(); bf.type = type; bf.frequency.setValueAtTime(f, t0); if (sweep) bf.frequency.exponentialRampToValueAtTime(Math.max(40, f * sweep), t0 + dur); bf.Q.value = q;
  const g = c.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  s.connect(bf).connect(g).connect(master); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
}
function tone(t0: number, dur: number, f0: number, f1: number, vol: number, type: OscillatorType = 'sine') {
  const c = ctx!, o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dur);
  const g = c.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur); o.connect(g).connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
}

export function sfx(k: string, power = 1) {
  if (!ctx || !Sound.on) return;
  const t = ctx.currentTime, p = Math.min(2, power), r = 0.92 + Math.random() * 0.16;
  if (file(k, 0.8 + p * 0.2, r)) return;
  switch (k) {
    case 'whoosh': noise(t, 0.18, 900, 1.2, 0.18 * p, 'bandpass', 3); break;
    case 'punch': tone(t, 0.12, 160 * r, 50, 0.9 * p); noise(t, 0.07, 1800 * r, 0.8, 0.45 * p); noise(t, 0.16, 400, 1, 0.3 * p, 'lowpass'); break;
    case 'bat': tone(t, 0.05, 1900 * r, 900, 0.35 * p, 'triangle'); noise(t, 0.09, 3200 * r, 3, 0.7 * p); tone(t, 0.18, 220 * r, 70, 0.8 * p); noise(t, 0.25, 600, 1, 0.25 * p, 'lowpass'); break;
    case 'thud': tone(t, 0.2, 90 * r, 35, 0.9 * p); noise(t, 0.22, 300, 0.8, 0.35 * p, 'lowpass'); break;
    case 'boing': tone(t, 0.45, 180, 520, 0.35, 'triangle'); break;
    case 'whistle': tone(t, 0.12, 2600, 2500, 0.18, 'square'); tone(t + 0.15, 0.45, 2600, 2550, 0.18, 'square'); break;
    case 'six': for (let i = 0; i < 3; i++) tone(t + i * 0.09, 0.22, 523 * [1, 1.26, 1.5][i], 523 * [1, 1.26, 1.5][i], 0.18, 'sawtooth'); crowdBurst(1.6); break;
    case 'ko': tone(t, 0.9, 300, 60, 0.5, 'sawtooth'); noise(t, 1.2, 500, 0.6, 0.3, 'lowpass', 0.3); crowdBurst(2); break;
    case 'special': tone(t, 0.6, 80, 600, 0.35, 'sawtooth'); noise(t, 0.7, 400, 2, 0.25, 'bandpass', 8); break;
    case 'crowd': crowdBurst(p); break;
    case 'step': noise(t, 0.05, 500, 1, 0.06); break;
  }
}
export function crowdBurst(p = 1) {
  if (!ctx || !Sound.on) return; const t = ctx.currentTime;
  if (file('crowd', 0.6 * p)) return;
  const c = ctx, s = c.createBufferSource(); s.buffer = noiseBuf; const bf = c.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 900; bf.Q.value = 0.5;
  const g = c.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.exponentialRampToValueAtTime(0.35 * p, t + 0.25); g.gain.exponentialRampToValueAtTime(0.001, t + 1.8 + p * 0.5);
  s.connect(bf).connect(g).connect(master); s.start(t, Math.random()); s.stop(t + 2.6);
}
