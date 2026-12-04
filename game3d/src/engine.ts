import * as THREE from 'three';

/* Renderer, scene and the landscape view. On a phone held upright the whole
   app is turned sideways in CSS, so the game is always played in landscape. */
export const canvas = document.getElementById('gl') as HTMLCanvasElement;
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 600);
export const coarse = matchMedia('(pointer:coarse)').matches;

export const View = {
  w: innerWidth, h: innerHeight, rot: false, key: '',
  update() {
    const iw = innerWidth, ih = innerHeight, a = document.activeElement as HTMLElement;
    if (a && a.tagName === 'INPUT' && this.key) return;
    const rot = coarse && ih > iw, key = iw + 'x' + ih + rot;
    if (key === this.key) return; this.key = key;
    this.rot = rot; this.w = rot ? ih : iw; this.h = rot ? iw : ih;
    const r = document.documentElement;
    r.classList.toggle('rot', rot);
    r.style.setProperty('--W', this.w + 'px'); r.style.setProperty('--H', this.h + 'px');
    r.style.setProperty('--u', Math.min(this.h / 100, this.w * 0.0055).toFixed(2) + 'px');
    const pr = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2);
    renderer.setPixelRatio(pr); renderer.setSize(this.w, this.h, false);
    camera.aspect = this.w / this.h; camera.updateProjectionMatrix();
  },
  init() {
    const u = () => this.update(), later = () => { u(); setTimeout(u, 150); setTimeout(u, 450); };
    addEventListener('resize', u); addEventListener('orientationchange', later);
    if (window.visualViewport) visualViewport.addEventListener('resize', u);
    u();
  },
  // screen-space position (CSS px inside #app) of a world point
  project(v: THREE.Vector3) {
    const p = v.clone().project(camera);
    return { x: (p.x * 0.5 + 0.5) * this.w, y: (-p.y * 0.5 + 0.5) * this.h, behind: p.z > 1 };
  },
};

export const $ = (s: string) => document.querySelector(s) as HTMLElement;
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
export const damp = (a: number, b: number, lambda: number, dt: number) => lerp(a, b, 1 - Math.exp(-lambda * dt));

export function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d')!; draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4; return t;
}
