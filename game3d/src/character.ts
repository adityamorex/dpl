import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { scene, clamp, damp } from './engine';

/* Characters share one skeleton (Quaternius Universal Animation Library, CC0).
   Each gets its own kit colours, a big caricature head with swappable face
   decals, props, and an animation controller with cross-fades plus procedural
   layers (look-at, hit flinch springs, trembling). */

export let BASE: { scene: THREE.Object3D, clips: Map<string, THREE.AnimationClip> };

export async function loadBase(url: string, onProgress: (f: number) => void) {
  const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder);
  const g = await l.loadAsync(url, e => { if (e.total) onProgress(e.loaded / e.total); });
  const clips = new Map<string, THREE.AnimationClip>();
  for (const c of g.animations) clips.set(c.name, c);
  BASE = { scene: g.scene, clips };
}

export type Spec = {
  id: string, name: string,
  skin: number, shirt: number, lower: number, hands: number, pants: number, calf: number, shoes: number,
  hair: 'prazz' | 'neat', beard: 'boxed' | 'stubble' | 'none', glasses?: boolean, pads?: boolean, bat?: boolean, number?: string, back?: string,
  brow: string, face: 'prazz' | 'gambhir',
};

const REGION = (bone: string, s: Spec) => {
  if (/^(Head|neck)/.test(bone)) return s.skin;
  if (/^(spine|clavicle|upperarm)/.test(bone)) return s.shirt;
  if (/^lowerarm/.test(bone)) return s.lower;
  if (/^(hand|index|middle|pinky|ring|thumb)/.test(bone)) return s.hands;
  if (/^(pelvis|thigh)/.test(bone)) return s.pants;
  if (/^calf/.test(bone)) return s.calf;
  if (/^(foot|ball)/.test(bone)) return s.shoes;
  return s.shirt;
};

/* ---------- face decals ---------- */
const FACE_W = 512, FACE_H = 400;
function drawFace(g: CanvasRenderingContext2D, expr: string, s: Spec) {
  g.clearRect(0, 0, FACE_W, FACE_H);
  const cx = FACE_W / 2, ey = 150, ex = 78, ink = '#1b0f0a';
  const brow = s.brow;
  const eye = (x: number, open: number, look = 0, pupil = 1) => {
    if (open <= 0.05) { g.strokeStyle = ink; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 30, ey + 4); g.quadraticCurveTo(x, ey + 14, x + 30, ey + 4); g.stroke(); return; }
    g.fillStyle = '#fffdf7'; g.beginPath(); g.ellipse(x, ey, 31, 27 * open, 0, 0, 7); g.fill();
    g.fillStyle = ink; g.beginPath(); g.ellipse(x + look * 9, ey + 2, 14 * pupil, 16 * pupil * Math.min(1, open + 0.2), 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + look * 9 + 5, ey - 5, 4.5, 0, 7); g.fill();
    g.strokeStyle = 'rgba(40,20,10,.6)'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, ey, 31, 27 * open, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  };
  const browL = (x: number, y: number, tilt: number, w = 13) => { g.strokeStyle = brow; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 32, y + tilt); g.quadraticCurveTo(x, y - 8, x + 32, y - tilt); g.stroke(); };
  const spiral = (x: number) => { g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); for (let a = 0; a < 14; a += 0.25) { const r = a * 2.1; g.lineTo(x + Math.cos(a) * r, ey + Math.sin(a) * r); } g.stroke(); };
  const xEye = (x: number) => { g.strokeStyle = ink; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 20, ey - 18); g.lineTo(x + 20, ey + 18); g.moveTo(x + 20, ey - 18); g.lineTo(x - 20, ey + 18); g.stroke(); };
  const my = 296;
  const mouth = (kind: string) => {
    g.lineCap = 'round';
    if (kind === 'flat') { g.strokeStyle = ink; g.lineWidth = 10; g.beginPath(); g.moveTo(cx - 34, my); g.lineTo(cx + 34, my); g.stroke(); }
    else if (kind === 'frown') { g.strokeStyle = ink; g.lineWidth = 10; g.beginPath(); g.moveTo(cx - 38, my + 12); g.quadraticCurveTo(cx, my - 14, cx + 38, my + 12); g.stroke(); }
    else if (kind === 'smile') { g.fillStyle = '#5a1010'; g.beginPath(); g.moveTo(cx - 48, my - 8); g.quadraticCurveTo(cx, my + 50, cx + 48, my - 8); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.fillRect(cx - 36, my - 8, 72, 12); }
    else if (kind === 'grimace') { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(cx - 50, my - 18, 100, 38, 10); g.fill(); g.strokeStyle = ink; g.lineWidth = 6; g.stroke(); g.beginPath(); g.moveTo(cx - 50, my + 1); g.lineTo(cx + 50, my + 1); for (let i = -2; i <= 2; i++) { g.moveTo(cx + i * 20, my - 18); g.lineTo(cx + i * 20, my + 20); } g.stroke(); }
    else if (kind === 'o') { g.fillStyle = '#3a0808'; g.beginPath(); g.ellipse(cx, my + 4, 22, 30, 0, 0, 7); g.fill(); }
    else if (kind === 'scream') { g.fillStyle = '#3a0808'; g.beginPath(); g.ellipse(cx, my + 8, 40, 44, 0, 0, 7); g.fill(); g.fillStyle = '#e05a6a'; g.beginPath(); g.ellipse(cx, my + 30, 24, 14, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(cx - 30, my - 30, 60, 10); }
    else if (kind === 'shout') { g.fillStyle = '#3a0808'; g.beginPath(); g.moveTo(cx - 52, my - 14); g.lineTo(cx + 52, my - 14); g.quadraticCurveTo(cx + 40, my + 46, cx, my + 46); g.quadraticCurveTo(cx - 40, my + 46, cx - 52, my - 14); g.fill(); g.fillStyle = '#fff'; g.fillRect(cx - 44, my - 14, 88, 12); }
    else if (kind === 'wobble') { g.strokeStyle = ink; g.lineWidth = 9; g.beginPath(); g.moveTo(cx - 44, my + 6); for (let i = 0; i <= 8; i++) g.lineTo(cx - 44 + i * 11, my + (i % 2 ? -6 : 8)); g.stroke(); }
    else if (kind === 'smirk') { g.strokeStyle = ink; g.lineWidth = 10; g.beginPath(); g.moveTo(cx - 36, my + 4); g.quadraticCurveTo(cx + 10, my + 16, cx + 40, my - 12); g.stroke(); }
    else if (kind === 'tongue') { g.strokeStyle = ink; g.lineWidth = 9; g.beginPath(); g.moveTo(cx - 40, my); g.quadraticCurveTo(cx, my + 14, cx + 40, my); g.stroke(); g.fillStyle = '#e05a6a'; g.beginPath(); g.ellipse(cx + 14, my + 22, 16, 20, 0.3, 0, 7); g.fill(); }
  };
  const tears = () => { g.fillStyle = 'rgba(120,190,255,.95)'; for (const x of [cx - ex, cx + ex]) { g.beginPath(); g.moveTo(x - 24, ey + 22); g.quadraticCurveTo(x - 34, ey + 70, x - 22, ey + 90); g.quadraticCurveTo(x - 10, ey + 70, x - 18, ey + 22); g.fill(); } };
  const blush = (a = 0.5) => { g.fillStyle = `rgba(230,70,70,${a})`; for (const x of [cx - 120, cx + 120]) { g.beginPath(); g.ellipse(x, ey + 72, 34, 18, 0, 0, 7); g.fill(); } };
  const sweat = () => { g.fillStyle = 'rgba(150,210,255,.95)'; g.beginPath(); g.moveTo(cx + 170, ey - 70); g.quadraticCurveTo(cx + 150, ey - 30, cx + 170, ey - 22); g.quadraticCurveTo(cx + 190, ey - 30, cx + 170, ey - 70); g.fill(); };
  const stache = () => { if (s.beard === 'boxed') { g.fillStyle = '#140c08'; g.beginPath(); g.moveTo(cx - 58, my - 22); g.quadraticCurveTo(cx, my - 52, cx + 58, my - 22); g.quadraticCurveTo(cx, my - 30, cx - 58, my - 22); g.fill(); } };

  const E = expr;
  if (E === 'blink') { eye(cx - ex, 0); eye(cx + ex, 0); browL(cx - ex, ey - 52, 0); browL(cx + ex, ey - 52, 0); stache(); mouth(s.face === 'gambhir' ? 'flat' : 'wobble'); return; }
  if (E === 'stern') { eye(cx - ex, 0.65); eye(cx + ex, 0.65); browL(cx - ex, ey - 40, -12); browL(cx + ex, ey - 40, 12); mouth('flat'); }
  else if (E === 'angry') { eye(cx - ex, 0.55, 0.3); eye(cx + ex, 0.55, 0.3); browL(cx - ex, ey - 34, -22, 15); browL(cx + ex, ey - 34, 22, 15); mouth('frown'); }
  else if (E === 'shout') { eye(cx - ex, 0.75, 0.4); eye(cx + ex, 0.75, 0.4); browL(cx - ex, ey - 36, -24, 15); browL(cx + ex, ey - 36, 24, 15); mouth('shout'); }
  else if (E === 'grin') { eye(cx - ex, 0.5); eye(cx + ex, 0.5); browL(cx - ex, ey - 50, 4); browL(cx + ex, ey - 50, -4); mouth('smirk'); }
  else if (E === 'nervous') { eye(cx - ex, 0.95, -0.5, 0.75); eye(cx + ex, 0.95, -0.5, 0.75); browL(cx - ex, ey - 56, 14); browL(cx + ex, ey - 56, -14); stache(); mouth('wobble'); sweat(); }
  else if (E === 'fear') { eye(cx - ex, 1.1, 0, 0.55); eye(cx + ex, 1.1, 0, 0.55); browL(cx - ex, ey - 62, 18); browL(cx + ex, ey - 62, -18); stache(); mouth('grimace'); sweat(); }
  else if (E === 'shock') { eye(cx - ex, 1.2, 0, 0.45); eye(cx + ex, 1.2, 0, 0.45); browL(cx - ex, ey - 70, 6); browL(cx + ex, ey - 70, -6); stache(); mouth('o'); }
  else if (E === 'pain') { eye(cx - ex, 0); eye(cx + ex, 0); g.strokeStyle = ink; g.lineWidth = 9; for (const [x, d] of [[cx - ex, 1], [cx + ex, -1]]) { g.beginPath(); g.moveTo(x - 26 * d, ey - 16); g.lineTo(x + 18 * d, ey); g.lineTo(x - 26 * d, ey + 16); g.stroke(); } browL(cx - ex, ey - 46, 16); browL(cx + ex, ey - 46, -16); stache(); mouth('scream'); }
  else if (E === 'dazed') { spiral(cx - ex); spiral(cx + ex); browL(cx - ex, ey - 54, 8); browL(cx + ex, ey - 54, -8); stache(); mouth('tongue'); }
  else if (E === 'disbelief') { eye(cx - ex, 1.0, 0, 0.6); eye(cx + ex, 0.6, 0, 0.6); browL(cx - ex, ey - 66, 10); browL(cx + ex, ey - 42, -4); stache(); mouth('flat'); }
  else if (E === 'brave') { eye(cx - ex, 0.6, 0.5); eye(cx + ex, 0.6, 0.5); browL(cx - ex, ey - 38, -16, 15); browL(cx + ex, ey - 38, 16, 15); stache(); mouth('grimace'); }
  else if (E === 'embarrassed') { eye(cx - ex, 0.45, -0.8); eye(cx + ex, 0.45, -0.8); browL(cx - ex, ey - 54, 12); browL(cx + ex, ey - 54, -12); blush(0.6); stache(); mouth('wobble'); }
  else if (E === 'cry') { eye(cx - ex, 0); eye(cx + ex, 0); browL(cx - ex, ey - 52, 20); browL(cx + ex, ey - 52, -20); tears(); stache(); mouth('scream'); }
  else if (E === 'ko') { xEye(cx - ex); xEye(cx + ex); stache(); mouth('tongue'); }
  else if (E === 'happy') { eye(cx - ex, 0.4); eye(cx + ex, 0.4); browL(cx - ex, ey - 56, 4); browL(cx + ex, ey - 56, -4); stache(); mouth('smile'); }
  else { eye(cx - ex, 0.85); eye(cx + ex, 0.85); browL(cx - ex, ey - 52, 0); browL(cx + ex, ey - 52, 0); stache(); mouth(s.face === 'gambhir' ? 'flat' : 'wobble'); }
  if (s.face === 'prazz' && E !== 'ko') stache();
}

/* ---------- head ---------- */
function buildHead(s: Spec) {
  const head = new THREE.Group(), r = 0.168;
  const skinM = new THREE.MeshStandardMaterial({ color: s.skin, roughness: 0.58 });
  const hairM = new THREE.MeshStandardMaterial({ color: 0x15100d, roughness: 0.75 });
  const skull = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28), skinM); skull.scale.set(0.98, 1.06, 1.0); skull.castShadow = true; head.add(skull);
  // jaw: a slightly wider lower face
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(r * 0.86, 28, 18), skinM); jaw.position.set(0, -0.055, 0.02); jaw.scale.set(1.02, 0.85, 0.98); jaw.castShadow = true; head.add(jaw);
  for (const sx of [-1, 1]) { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 10), skinM); ear.position.set(sx * r * 0.97, -0.01, -0.005); ear.scale.set(0.55, 1, 0.8); head.add(ear); }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), skinM); nose.position.set(0, -0.025, r * 1.0); nose.scale.set(0.9, 1.05, 0.95); head.add(nose);

  if (s.beard !== 'none') {
    const bm = new THREE.MeshStandardMaterial({ color: s.beard === 'boxed' ? 0x17100b : 0x3a2a20, roughness: 0.9, transparent: s.beard === 'stubble', opacity: s.beard === 'stubble' ? 0.55 : 1 });
    const beard = new THREE.Mesh(new THREE.SphereGeometry(r * 0.9, 32, 20, Math.PI * 0.08, Math.PI * 0.84, Math.PI * 0.52, Math.PI * 0.36), bm);
    beard.position.set(0, -0.052, 0.021); beard.scale.set(1.04, 0.88, 1.03); beard.rotation.y = 0; head.add(beard);
    // the sphere segment is centred on -Z by default: turn it to face front
    beard.rotation.y = -Math.PI / 2;
  }
  if (s.hair === 'prazz') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 1.06, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.42), hairM); cap.position.set(0, 0.026, -0.012); cap.scale.set(1.02, 1.12, 1.06); cap.rotation.x = -0.42; cap.castShadow = true; head.add(cap);
    for (const [x, y, z, sc] of [[0, 0.155, 0.08, 1.2], [-0.07, 0.15, 0.06, 1], [0.07, 0.15, 0.05, 1], [0.03, 0.172, 0.02, 1.1], [-0.04, 0.17, -0.03, 1], [0.08, 0.14, -0.05, 0.9]]) {
      const t = new THREE.Mesh(new THREE.SphereGeometry(0.058 * sc, 14, 10), hairM); t.position.set(x, y, z); t.scale.set(1.2, 0.7, 1); t.castShadow = true; head.add(t);
    }
    const fade = new THREE.Mesh(new THREE.SphereGeometry(r * 1.012, 32, 12, Math.PI / 2 + 0.95, Math.PI * 2 - 1.9, Math.PI * 0.3, Math.PI * 0.22), new THREE.MeshStandardMaterial({ color: 0x3a2c24, roughness: 0.9 })); fade.position.y = 0.01; fade.scale.set(0.99, 1.06, 1.0); head.add(fade);
  } else {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 1.035, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.36), hairM); cap.position.set(0, 0.012, -0.01); cap.scale.set(1.0, 1.06, 1.03); cap.rotation.x = -0.3; cap.castShadow = true; head.add(cap);
    const fr = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), hairM); fr.position.set(-0.05, 0.15, 0.1); fr.scale.set(1.8, 0.55, 0.8); fr.rotation.z = 0.25; head.add(fr);
  }
  // face decal
  const faces = new Map<string, THREE.CanvasTexture>();
  const faceMat = new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const face = new THREE.Mesh(new THREE.SphereGeometry(r * 1.012, 40, 30, Math.PI / 2 - 0.85, 1.7, 0.98, 1.18), faceMat);
  face.scale.set(0.98, 1.06, 1.0); face.renderOrder = 2; head.add(face);
  const setFace = (e: string) => {
    let t = faces.get(e);
    if (!t) { const c = document.createElement('canvas'); c.width = FACE_W; c.height = FACE_H; drawFace(c.getContext('2d')!, e, s); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; faces.set(e, t); }
    if (faceMat.map !== t) { faceMat.map = t; faceMat.needsUpdate = true; }
  };
  setFace('neutral');
  if (s.glasses) {
    const fm = new THREE.MeshStandardMaterial({ color: 0xd9d4cc, roughness: 0.3, transparent: true, opacity: 0.85 });
    const lm = new THREE.MeshStandardMaterial({ color: 0xaad4ff, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.16, depthWrite: false });
    for (const sx of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.047, 0.0075, 8, 24), fm); ring.position.set(sx * 0.058, 0.02, r * 1.06); ring.scale.set(1.15, 0.9, 1); head.add(ring);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.046, 20), lm); lens.position.copy(ring.position); lens.scale.copy(ring.scale); head.add(lens);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.008, 0.16), fm); arm.position.set(sx * 0.115, 0.024, r * 0.55); arm.rotation.y = sx * 0.12; head.add(arm);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.007, 0.007), fm); bridge.position.set(0, 0.03, r * 1.08); head.add(bridge);
  }
  return { head, setFace, r };
}

/* ---------- props ---------- */
function buildBat() {
  const bat = new THREE.Group();
  const willow = new THREE.MeshStandardMaterial({ color: 0xead3a0, roughness: 0.55 });
  const grip = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.8 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.3, 10), grip); handle.position.y = 0.0; bat.add(handle);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.56, 0.05), willow); blade.position.y = -0.43; blade.castShadow = true; bat.add(blade);
  const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.054, 0.05, 12, 1, false, 0, Math.PI), willow); toe.rotation.set(Math.PI / 2, 0, Math.PI / 2); toe.position.y = -0.71; bat.add(toe);
  const sticker = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.2), new THREE.MeshStandardMaterial({ color: 0xC8102E, roughness: 0.5 })); sticker.position.set(0, -0.34, 0.026); bat.add(sticker);
  return bat;
}
function buildPad() {
  const pad = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xf4f4ef, roughness: 0.6 });
  for (let i = -1; i <= 1; i++) { const p = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.42, 4, 8), m); p.position.set(i * 0.045, 0, 0); p.castShadow = true; pad.add(p); }
  const knee = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), m); knee.position.set(0, 0.26, 0.02); knee.scale.set(1.1, 0.8, 0.8); pad.add(knee);
  return pad;
}
function numberTex(num: string, name: string, bg: number) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d')!;
  g.fillStyle = '#' + bg.toString(16).padStart(6, '0'); g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#F5A300'; g.textAlign = 'center'; g.font = '800 44px "Baloo 2", sans-serif'; g.fillText(name, 128, 60);
  g.font = '800 150px "Baloo 2", sans-serif'; g.fillText(num, 128, 210);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- character ---------- */
export class Character {
  spec: Spec; root = new THREE.Group(); model: THREE.Object3D; bones: Record<string, THREE.Bone> = {};
  mixer: THREE.AnimationMixer; actions = new Map<string, THREE.AnimationAction>(); cur: THREE.AnimationAction | null = null; curName = '';
  setFace: (e: string) => void; faceNow = 'neutral'; faceHold = 0; blinkT = 2;
  facing = 1; yaw = Math.PI / 2; materials: THREE.MeshStandardMaterial[] = []; flash = 0;
  // procedural layers
  flinch = new THREE.Vector3(); flinchV = new THREE.Vector3(); tremble = 0; lookTarget: THREE.Vector3 | null = null; headTurn = 0;
  extraRot: Record<string, THREE.Quaternion> = {};
  bat?: THREE.Group; ragActive = false; post?: (dt: number) => void;

  constructor(spec: Spec) {
    this.spec = spec;
    this.model = SkeletonUtils.clone(BASE.scene);
    this.model.traverse((o: any) => {
      if (o.isBone) this.bones[o.name] = o;
      if (o.isSkinnedMesh) {
        o.geometry = o.geometry.clone();
        const geo = o.geometry, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight, n = geo.attributes.position.count;
        const col = new Float32Array(n * 3), c = new THREE.Color();
        for (let i = 0; i < n; i++) {
          let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k); } }
          c.setHex(REGION(o.skeleton.bones[best].name, spec)).convertSRGBToLinear(); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
        }
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0.0, emissive: 0x000000 });
        o.material = m; this.materials.push(m); o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      }
    });
    this.root.add(this.model); scene.add(this.root);
    this.model.updateMatrixWorld(true);
    // head on the head bone (placed in rest pose, then attached)
    const H = buildHead(spec); this.setFace = (e) => { this.faceNow = e; H.setFace(e); };
    const hb = this.bones['Head'], hp = new THREE.Vector3(); hb.getWorldPosition(hp);
    H.head.position.copy(hp).add(new THREE.Vector3(0, 0.135, 0.02)); this.root.add(H.head); hb.attach(H.head);
    H.head.traverse((o: any) => { if (o.material && o.material.isMeshStandardMaterial) this.materials.push(o.material); });
    // hide the mannequin's own head under ours
    hb.scale.setScalar(0.85);
    if (spec.pads) for (const side of ['l', 'r']) {
      const cb = this.bones['calf_' + side], fb = this.bones['foot_' + side], a = new THREE.Vector3(), b = new THREE.Vector3(); cb.getWorldPosition(a); fb.getWorldPosition(b);
      const pad = buildPad(); pad.position.copy(a).lerp(b, 0.48).add(new THREE.Vector3(0, 0, 0.065)); this.root.add(pad); cb.attach(pad);
    }
    if (spec.bat) {
      const bat = buildBat(), hb2 = this.bones['hand_r'], p = new THREE.Vector3(); hb2.getWorldPosition(p);
      bat.position.copy(p).add(new THREE.Vector3(-0.085, -0.01, 0.0)); bat.rotation.set(Math.PI / 2, 0, 0); this.root.add(bat); hb2.attach(bat); this.bat = bat;
    }
    if (spec.number) {
      const sb = this.bones['spine_03'], p = new THREE.Vector3(); sb.getWorldPosition(p);
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), new THREE.MeshStandardMaterial({ map: numberTex(spec.number, spec.back || '', spec.shirt), roughness: 0.55 }));
      plate.position.copy(p).add(new THREE.Vector3(0, -0.06, -0.135)); plate.rotation.y = Math.PI; this.root.add(plate); sb.attach(plate);
    }
    this.mixer = new THREE.AnimationMixer(this.model);
    for (const [name, clip] of BASE.clips) this.actions.set(name, this.mixer.clipAction(clip));
    this.play('Idle_Loop', { fade: 0 });
  }

  play(name: string, o: { fade?: number, loop?: boolean, speed?: number, restart?: boolean, at?: number } = {}) {
    const a = this.actions.get(name)!; if (!a) return;
    const fade = o.fade ?? 0.15, loop = o.loop ?? /_Loop$|Idle$/.test(name);
    if (this.cur === a && !o.restart) { a.timeScale = o.speed ?? 1; return a; }
    a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.timeScale = o.speed ?? 1;
    a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = !loop;
    if (o.at) a.time = o.at;
    if (this.cur && this.cur !== a && fade > 0) { a.play(); this.cur.crossFadeTo(a, fade, false); }
    else { if (this.cur && this.cur !== a) this.cur.stop(); a.play(); }
    this.cur = a; this.curName = name; return a;
  }
  setSpeed(s: number) { if (this.cur) this.cur.timeScale = s; }

  hitFlinch(dir: THREE.Vector3, amt: number) { this.flinchV.addScaledVector(dir, amt * 14); this.flash = 0.12; }
  expression(e: string, hold = 0) { if (this.faceHold > 0 && hold <= 0) return; this.faceHold = hold; this.setFace(e); }

  update(dt: number, animDt: number) {
    if (!this.ragActive) { this.mixer.update(animDt); this.post?.(animDt); }
    // facing
    const target = this.facing > 0 ? Math.PI / 2 : -Math.PI / 2;
    let d = target - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * 14);
    this.root.rotation.y = this.yaw;
    // flinch spring (in character-local space, applied to spine and head)
    const k = 160, c = 16;
    this.flinchV.addScaledVector(this.flinch, -k * dt).multiplyScalar(Math.max(0, 1 - c * dt)); this.flinch.addScaledVector(this.flinchV, dt);
    const f = this.flinch, sp = this.bones['spine_02'], hd = this.bones['Head'], nk = this.bones['neck_01'];
    const qa = new THREE.Quaternion(), e = new THREE.Euler();
    if (!this.ragActive && (f.lengthSq() > 1e-6 || this.tremble > 0)) {
      const tr = this.tremble * 0.035, t = performance.now() / 1000;
      e.set(clamp(f.z, -0.6, 0.6) * 0.5 + Math.sin(t * 41) * tr, 0, clamp(-f.x, -0.6, 0.6) * 0.5 + Math.sin(t * 37) * tr); qa.setFromEuler(e); sp.quaternion.multiply(qa);
      e.set(clamp(f.z, -0.9, 0.9) * 0.6, clamp(f.x, -0.9, 0.9) * 0.6, clamp(-f.x, -0.8, 0.8) * 0.4); qa.setFromEuler(e); hd.quaternion.multiply(qa);
    }
    if (this.headTurn && !this.ragActive) { qa.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.headTurn); nk.quaternion.multiply(qa); }
    if (!this.ragActive) for (const n in this.extraRot) this.bones[n].quaternion.multiply(this.extraRot[n]);
    // hit flash
    if (this.flash > 0) this.flash -= dt;
    const fl = Math.max(0, this.flash) / 0.12;
    for (const m of this.materials) m.emissive.setRGB(fl * 0.9, fl * 0.85, fl * 0.8);
    // face: blink, holds
    if (this.faceHold > 0) this.faceHold -= dt;
    this.blinkT -= dt;
    if (this.blinkT <= 0) { const prev = this.faceNow; if (!['ko', 'pain', 'dazed', 'cry', 'blink'].includes(prev)) { this.setFace('blink'); setTimeout(() => { if (this.faceNow === 'blink') this.setFace(prev); }, 110); } this.blinkT = 2 + Math.random() * 3; }
    void damp;
  }

  worldBone(name: string, out = new THREE.Vector3()) { return this.bones[name].getWorldPosition(out); }
}

export const SPECS: Record<string, Spec> = {
  gambhir: { id: 'gambhir', name: 'GAMBHIR', skin: 0xd59a6e, shirt: 0x1f5bd6, lower: 0xd59a6e, hands: 0xf2f2ee, pants: 0x183c8f, calf: 0xf2f2ee, shoes: 0xf5f5f5, hair: 'neat', beard: 'stubble', pads: true, bat: true, number: '5', back: 'GAMBHIR', brow: '#1a120d', face: 'gambhir' },
  prazz: { id: 'prazz', name: 'PRAZZ', skin: 0xa86e47, shirt: 0xf0a8bc, lower: 0xf0a8bc, hands: 0xa86e47, pants: 0x2e4a78, calf: 0x2e4a78, shoes: 0x6b4a32, hair: 'prazz', beard: 'boxed', glasses: true, brow: '#0f0906', face: 'prazz' },
};
