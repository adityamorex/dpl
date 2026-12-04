import * as THREE from 'three';
import { scene, renderer, canvasTex, rnd, pick, coarse } from './engine';
import { world, R, fixedBox, groups, G_PROP } from './physics';

/* Mumbai · Samudra Stadium: a floodlit night stadium built entirely in code.
   The fight happens on the pitch, side-on to the camera; stands, crowd,
   skyline and the big screen sit behind it. */

export const BOUND = 13;          // where the fighters can walk
export const SCREEN_X = 17.5;     // sightscreens stop ragdolls

const ADS = [
  ['VADA PAV', '₹15 ONLY', '#F5A300', '#3a1d00'], ['THECHA', 'ENERGY DRINK', '#2E8B3A', '#eaffd0'], ['PUNERI PATYA', 'PRINTERS', '#fff6e0', '#7a0a1c'],
  ['AAI CHA PHONE', 'UCHAL!', '#C8102E', '#fff'], ['MISAL MAGIC', 'TARRI EXTRA', '#ff6b1a', '#2a0a00'], ['DHULAI', 'DRY CLEANERS', '#1f5bd6', '#fff'],
  ['CUTTING CHAI', '24x7', '#f0e0c0', '#5a2d00'], ['KOLHAPURI', 'CHAPPAL CO.', '#8a4b1c', '#ffe9b0'],
];

export function buildArena(quality: number) {
  const A: any = { t: 0, dark: 0, hype: 0, stumps: [] as any[], bowledSent: [false, false] };

  /* --- sky --- */
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { dark: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vP; uniform float dark;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
      void main(){ float y = clamp(vP.y, -0.1, 1.0);
        vec3 top = vec3(0.012,0.02,0.07), mid = vec3(0.05,0.07,0.2), hor = vec3(0.32,0.2,0.36);
        vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, y)); c = mix(c, top, smoothstep(0.18, 0.75, y));
        vec3 q = floor(vP * 380.0); float s = step(0.9975, h(q)) * smoothstep(0.15, 0.5, y);
        c += vec3(s) * 0.9; c *= 1.0 - dark * 0.35; gl_FragColor = vec4(c, 1.0); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), skyMat); scene.add(sky);
  scene.fog = new THREE.Fog(0x0a1030, 140, 420);

  /* --- lights --- */
  const hemi = new THREE.HemisphereLight(0x9fb6ff, 0x1a3a1a, 0.55); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff2dc, 2.6);
  key.position.set(-28, 42, 30); key.target.position.set(0, 0, 0);
  key.castShadow = true; const sm = quality > 0 ? 2048 : 1024; key.shadow.mapSize.set(sm, sm);
  Object.assign(key.shadow.camera, { left: -22, right: 22, top: 14, bottom: -10, near: 10, far: 110 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x8fb0ff, 1.3); rim.position.set(30, 25, -40); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffd9a8, 0.45); fill.position.set(25, 10, 35); scene.add(fill);
  A.lights = { hemi, key, rim, fill, base: [0.55, 2.6, 1.3, 0.45] };

  /* --- ground --- */
  const grass = canvasTex(512, 512, (g, w, h) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2f7a33' : '#38883a'; g.fillRect(i * w / 8, 0, w / 8, h); }
    const im = g.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 22; d[i] += n; d[i + 1] += n * 1.2; d[i + 2] += n * 0.6; }
    g.putImageData(im, 0, 0);
  });
  grass.wrapS = grass.wrapT = THREE.RepeatWrapping; grass.repeat.set(24, 24);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(96, 96), new THREE.MeshStandardMaterial({ map: grass, roughness: 0.95, color: 0xd8ffd0 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  /* --- pitch --- */
  const pitchTex = canvasTex(1024, 160, (g, w, h) => {
    g.fillStyle = '#b89a66'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd(90, 150)|0},${rnd(70, 110)|0},${rnd(40, 70)|0},${rnd(0.05, 0.22)})`; g.beginPath(); g.arc(rnd(0, w), rnd(0, h), rnd(1, 6), 0, 7); g.fill(); }
    for (const sx of [-1, 1]) { // worn patches near the creases
      const cx = w / 2 + sx * (8.6 / 26) * w; const gr = g.createRadialGradient(cx, h / 2, 4, cx, h / 2, 70);
      gr.addColorStop(0, 'rgba(120,90,55,.55)'); gr.addColorStop(1, 'rgba(120,90,55,0)'); g.fillStyle = gr; g.fillRect(cx - 80, 0, 160, h);
    }
    g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 3;
    const X = (x: number) => w / 2 + (x / 26) * w, Z = (z: number) => h / 2 + (z / 3.4) * h;
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(X(s * 10.06), Z(-1.32)); g.lineTo(X(s * 10.06), Z(1.32)); g.stroke();
      g.beginPath(); g.moveTo(X(s * 8.84), 0); g.lineTo(X(s * 8.84), h); g.stroke();
      for (const z of [-1.32, 1.32]) { g.beginPath(); g.moveTo(X(s * 8.84), Z(z)); g.lineTo(X(s * 11.3), Z(z)); g.stroke(); }
    }
  });
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(26, 3.4), new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.92 }));
  pitch.rotation.x = -Math.PI / 2; pitch.position.y = 0.006; pitch.receiveShadow = true; scene.add(pitch);
  // 30-yard circle dots
  const dotMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; const d = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 8), dotMat); d.position.set(Math.cos(a) * 27, 0.01, Math.sin(a) * 23); scene.add(d); }

  /* --- stumps (physics) --- */
  const stumpMat = new THREE.MeshStandardMaterial({ color: 0xf3e6c8, roughness: 0.5 });
  const stumpGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.71, 10);
  const bailGeo = new THREE.CapsuleGeometry(0.011, 0.09, 3, 6); bailGeo.rotateX(Math.PI / 2);
  A.addStumps = () => {
    for (const s of A.stumps) { world.removeRigidBody(s.body); scene.remove(s.mesh); }
    A.stumps = []; A.bowledSent = [false, false];
    for (const [ei, sx] of [[0, -10.06], [1, 10.06]] as const) {
      for (const z of [-0.11, 0, 0.11]) {
        const m = new THREE.Mesh(stumpGeo, stumpMat); m.castShadow = true; scene.add(m);
        const b = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(sx, 0.355, z).setLinearDamping(0.2).setAngularDamping(0.6));
        world.createCollider(R.ColliderDesc.cylinder(0.355, 0.019).setDensity(600).setRestitution(0.3).setCollisionGroups(groups(G_PROP, 0xffff)), b);
        A.stumps.push({ mesh: m, body: b, end: ei });
      }
      for (const z of [-0.055, 0.055]) {
        const m = new THREE.Mesh(bailGeo, stumpMat); m.castShadow = true; scene.add(m);
        const b = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(sx, 0.725, z));
        world.createCollider(R.ColliderDesc.capsule(0.045, 0.011).setDensity(500).setCollisionGroups(groups(G_PROP, 0xffff)), b);
        b.setRotation({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }, true);
        A.stumps.push({ mesh: m, body: b, end: ei, bail: true });
      }
    }
  };
  A.addStumps();
  // stumps stay fixed (stable) until something actually reaches them
  A.STUMP_X = 10.06;
  A.knock = (end: number, vx: number, vy: number) => {
    if (A.bowledSent[end]) return; A.bowledSent[end] = true;
    for (const s of A.stumps) if (s.end === end) {
      s.body.setBodyType(R.RigidBodyType.Dynamic, true);
      s.body.setLinvel({ x: vx * (0.5 + Math.random() * 0.6), y: Math.abs(vy) * 0.4 + (s.bail ? 3 : 1), z: (Math.random() - 0.5) * 2 }, true);
      s.body.setAngvel({ x: (Math.random() - 0.5) * 8, y: 0, z: -Math.sign(vx) * (6 + Math.random() * 8) }, true);
    }
    A.onBowled && A.onBowled(end);
  };

  /* --- sightscreens --- */
  const ssMat = new THREE.MeshStandardMaterial({ color: 0xf4f6ff, roughness: 0.6, emissive: 0x20232c });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.5, metalness: 0.4 });
  for (const s of [-1, 1]) {
    const ss = new THREE.Mesh(new THREE.BoxGeometry(0.25, 4.4, 11), ssMat); ss.position.set(s * (SCREEN_X + 0.15), 2.4, -0.5); ss.castShadow = true; ss.receiveShadow = true; scene.add(ss);
    for (const z of [-5.8, 4.8]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.8, 0.35), frameMat); p.position.set(s * (SCREEN_X + 0.15), 2.4, z); scene.add(p); }
    fixedBox(s * (SCREEN_X + 0.15), 2.4, -0.5, 0.13, 2.2, 5.5, 0, 0.35);
  }

  /* --- vada pav stall (a prop he crashes into) --- */
  const stall = new THREE.Group(); stall.position.set(-13.6, 0, -3.6); stall.rotation.y = 0.5; scene.add(stall);
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.8 });
  const cart = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.95, 1.2), new THREE.MeshStandardMaterial({ color: 0x1f8a4c, roughness: 0.6 })); cart.position.y = 0.75; cart.castShadow = cart.receiveShadow = true; stall.add(cart);
  for (const [x, z] of [[-1.15, -0.5], [1.15, -0.5], [-1.15, 0.5], [1.15, 0.5]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3), wood); l.position.set(x, 1.4, z); stall.add(l); }
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.08, 1.6), new THREE.MeshStandardMaterial({ color: 0xF5A300, roughness: 0.7 })); canopy.position.y = 2.55; canopy.castShadow = true; stall.add(canopy);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.55), new THREE.MeshStandardMaterial({ map: canvasTex(512, 110, (g, w, h) => { g.fillStyle = '#C8102E'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFF6E0'; g.font = '800 64px "Baloo 2", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('VADA PAV · ₹15', w / 2, h / 2 + 4); }), emissive: 0x331010 }));
  sign.position.set(0, 2.2, 0.81); stall.add(sign);
  const kadhai = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x333333, metalness: 0.7, roughness: 0.35, side: THREE.DoubleSide })); kadhai.position.set(0.6, 1.62, 0); stall.add(kadhai);
  const oil = new THREE.Mesh(new THREE.CircleGeometry(0.4, 20), new THREE.MeshStandardMaterial({ color: 0xc98a2b, roughness: 0.2, emissive: 0x2a1500 })); oil.rotation.x = -Math.PI / 2; oil.position.set(0.6, 1.5, 0); stall.add(oil);
  const vadaMat = new THREE.MeshStandardMaterial({ color: 0xd08a2b, roughness: 0.85 });
  for (let i = 0; i < 9; i++) { const v = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), vadaMat); v.scale.y = 0.75; v.position.set(-0.7 + (i % 3) * 0.2, 1.27, -0.2 + Math.floor(i / 3) * 0.2); stall.add(v); }
  const sp = stall.position; fixedBox(sp.x, 0.75, sp.z, 1.3, 0.75, 0.6, stall.rotation.y, 0.5);
  A.stallPos = new THREE.Vector3(sp.x, 1.3, sp.z);

  /* --- boundary rope & ad boards --- */
  const rope = new THREE.Mesh(new THREE.TorusGeometry(46, 0.12, 6, 160), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }));
  rope.rotation.x = Math.PI / 2; rope.position.y = 0.1; rope.scale.set(1, 0.85, 1); scene.add(rope);
  const adTex = ADS.map(([a, b, bg, fg]) => canvasTex(512, 112, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textBaseline = 'middle';
    g.font = '800 58px "Baloo 2", sans-serif'; g.fillText(a, 18, h / 2 + 2); const aw = g.measureText(a).width;
    g.font = '700 30px "Baloo 2", sans-serif'; g.globalAlpha = 0.85; g.fillText(b, 34 + aw, h / 2 + 6); g.globalAlpha = 1;
    g.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
  }));
  const adMats = adTex.map(t => new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.5 }));
  A.adMats = adMats;
  const NB = 76, RB = 49;
  for (let i = 0; i < NB; i++) {
    const a = (i + 0.5) / NB * Math.PI * 2, x = Math.cos(a) * RB, z = Math.sin(a) * RB * 0.86;
    const b = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.0, 0.12), adMats[i % adMats.length]);
    b.position.set(x, 0.5, z); b.lookAt(0, 0.5, 0); scene.add(b);
  }

  /* --- stands (stepped bowl) --- */
  const prof: THREE.Vector2[] = [];
  const tiers = [[55, 1.2, 18, 0.95, 0.5], [76, 14, 11, 0.95, 0.55], [89, 26, 9, 0.95, 0.6]];
  const rows: { r: number, y: number }[] = [];
  prof.push(new THREE.Vector2(53.5, 0), new THREE.Vector2(53.5, 1.2));
  for (const [r0, y0, n, dr, dy] of tiers) {
    if (prof.length > 2) prof.push(new THREE.Vector2(r0 - 0.5, prof[prof.length - 1].y), new THREE.Vector2(r0 - 0.5, y0));
    let r = r0, y = y0;
    for (let i = 0; i < n; i++) { prof.push(new THREE.Vector2(r, y), new THREE.Vector2(r + dr, y)); rows.push({ r: r + dr * 0.55, y }); r += dr; y += dy; prof.push(new THREE.Vector2(r, y)); }
    prof.push(new THREE.Vector2(r + 0.6, y + 1.6));
  }
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 96), new THREE.MeshStandardMaterial({ color: 0x3a3f55, roughness: 0.9, side: THREE.DoubleSide }));
  bowl.scale.set(1, 1, 0.86); bowl.receiveShadow = false; scene.add(bowl);
  // tier fascia lights
  for (const [r, y] of [[75.5, 13.4], [88.5, 25.4]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.18, 4, 140), new THREE.MeshBasicMaterial({ color: 0xffe2a0 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = y; ring.scale.set(1, 0.86, 1); scene.add(ring);
  }
  // roof canopy
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(99, 92, 2, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0xdfe4ee, roughness: 0.5, side: THREE.DoubleSide }));
  roof.position.y = 36; roof.scale.set(1, 1, 0.86); scene.add(roof);

  /* --- crowd: instanced sprite people that bob and cheer --- */
  const atlas = canvasTex(1024, 256, (g, w, h) => {
    const shirts = ['#1f5bd6', '#1f5bd6', '#2b6be8', '#F5A300', '#ffffff', '#C8102E', '#1f5bd6', '#ffd35c'];
    for (let i = 0; i < 8; i++) {
      const cx = (i % 8) * 128 + 64; const up = i % 3 === 0;
      g.fillStyle = pick(['#6b4426', '#8a5a36', '#4d3020', '#a26d45']);
      g.beginPath(); g.arc(cx, 70, 26, 0, 7); g.fill();
      g.fillStyle = '#1a1210'; g.beginPath(); g.arc(cx, 60, 27, Math.PI, 0); g.fill();
      g.fillStyle = shirts[i]; g.beginPath(); g.moveTo(cx - 44, 256); g.quadraticCurveTo(cx - 46, 100, cx, 98); g.quadraticCurveTo(cx + 46, 100, cx + 44, 256); g.fill();
      if (up) { g.lineWidth = 16; g.strokeStyle = shirts[i]; g.beginPath(); g.moveTo(cx - 34, 130); g.lineTo(cx - 52, 40); g.moveTo(cx + 34, 130); g.lineTo(cx + 54, 38); g.stroke(); }
      if (i === 3) { g.fillStyle = '#fff'; g.fillRect(cx - 40, 120, 80, 40); g.fillStyle = '#C8102E'; g.font = '800 26px sans-serif'; g.textAlign = 'center'; g.fillText('6!', cx, 150); }
    }
  });
  const nC = quality > 0 ? 11000 : 6500;
  const cGeo = new THREE.PlaneGeometry(0.62, 1.25); cGeo.translate(0, 0.62, 0);
  const crowdMat = new THREE.ShaderMaterial({
    transparent: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: atlas }, time: { value: 0 }, hype: { value: 0 }, dark: { value: 0 } }]),
    vertexShader: `attribute float aPh; attribute float aV; attribute vec3 aTint; varying vec2 vUv; varying vec3 vTint; varying float vPh;
      uniform float time, hype; \n${THREE.ShaderChunk.fog_pars_vertex}\n
      void main(){ vUv = vec2((uv.x + aV) / 8.0, uv.y); vTint = aTint; vPh = aPh;
        float b = sin(time * (5.0 + hype * 6.0) + aPh * 40.0) * (0.04 + hype * 0.22) * (0.5 + 0.5 * sin(aPh * 13.0));
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position + vec3(0.0, max(b, -0.02), 0.0), 1.0);
        gl_Position = projectionMatrix * mvPosition; \n${THREE.ShaderChunk.fog_vertex}\n }`,
    fragmentShader: `uniform sampler2D map; uniform float dark, time; varying vec2 vUv; varying vec3 vTint; varying float vPh; \n${THREE.ShaderChunk.fog_pars_fragment}\n
      void main(){ vec4 c = texture2D(map, vUv); if (c.a < 0.5) discard;
        vec3 col = c.rgb * vTint * (0.85 - dark * 0.7);
        float torch = step(0.82, fract(vPh * 7.3)) * dark; float d = distance(vUv * vec2(8.0, 1.0), vec2(floor(vUv.x * 8.0) + 0.7, 0.85));
        col += vec3(1.0, 0.95, 0.8) * torch * smoothstep(0.08, 0.0, d) * (0.7 + 0.3 * sin(time * 9.0 + vPh * 50.0)) * 3.0;
        gl_FragColor = vec4(col, 1.0); \n${THREE.ShaderChunk.fog_fragment}\n }`,
  });
  crowdMat.uniforms.map.value = atlas;
  const crowd = new THREE.InstancedMesh(cGeo, crowdMat, nC);
  const aPh = new Float32Array(nC), aV = new Float32Array(nC), aTint = new Float32Array(nC * 3);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3(1, 1, 1);
  let k = 0;
  for (let i = 0; i < nC; i++) {
    const row = rows[Math.floor(Math.random() * rows.length)];
    let a = Math.random() * Math.PI * 2; if ((a * 180 / Math.PI) % 15 < 1.2) a += 0.03; // aisles
    pos.set(Math.cos(a) * row.r, row.y, Math.sin(a) * row.r * 0.86);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-pos.x, -pos.z));
    const s = rnd(0.9, 1.1); scl.set(s, s, s); m4.compose(pos, q, scl); crowd.setMatrixAt(k, m4);
    aPh[k] = Math.random(); aV[k] = Math.floor(Math.random() * 8); const t = rnd(0.75, 1.15); aTint[k * 3] = t; aTint[k * 3 + 1] = t; aTint[k * 3 + 2] = t; k++;
  }
  cGeo.setAttribute('aPh', new THREE.InstancedBufferAttribute(aPh, 1)); cGeo.setAttribute('aV', new THREE.InstancedBufferAttribute(aV, 1)); cGeo.setAttribute('aTint', new THREE.InstancedBufferAttribute(aTint, 3));
  crowd.frustumCulled = false; scene.add(crowd); A.crowdMat = crowdMat;

  /* --- floodlight towers --- */
  const glowTex = canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,235,1)'); gr.addColorStop(0.25, 'rgba(255,235,190,.55)'); gr.addColorStop(1, 'rgba(255,220,160,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const panelTex = canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#222'; g.fillRect(0, 0, w, h); for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) { g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(18 + x * 31, 18 + y * 31, 11, 0, 7); g.fill(); } });
  A.glows = [];
  for (const ang of [-0.75, 0.75, Math.PI - 0.75, Math.PI + 0.75]) {
    const x = Math.cos(ang) * 104, z = Math.sin(ang) * 92;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.4, 62, 8), frameMat); pole.position.set(x, 31, z); scene.add(pole);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(14, 8.5), new THREE.MeshBasicMaterial({ map: panelTex, fog: false })); panel.position.set(x, 64, z); panel.lookAt(0, 0, 0); scene.add(panel);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); glow.position.set(x * 0.985, 64, z * 0.985); glow.scale.set(46, 46, 1); scene.add(glow); A.glows.push(glow);
  }

  /* --- Mumbai skyline beyond the stands --- */
  const sky2 = canvasTex(4096, 512, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    let x = 0;
    while (x < w) {
      const bw = rnd(40, 140), bh = rnd(90, 360) * (Math.random() < 0.08 ? 1.35 : 1), top = h - bh;
      g.fillStyle = `rgb(${rnd(14, 24)|0},${rnd(18, 28)|0},${rnd(36, 52)|0})`; g.fillRect(x, top, bw, bh);
      if (Math.random() < 0.15) { g.fillRect(x + bw / 2 - 3, top - 40, 6, 40); g.fillStyle = '#ff3b3b'; g.fillRect(x + bw / 2 - 4, top - 44, 8, 6); }
      for (let wy = top + 10; wy < h - 8; wy += 14) for (let wx = x + 6; wx < x + bw - 8; wx += 11) if (Math.random() < 0.32) { g.fillStyle = Math.random() < 0.8 ? 'rgba(255,214,140,.85)' : 'rgba(170,210,255,.8)'; g.fillRect(wx, wy, 5, 7); }
      x += bw + rnd(-10, 12);
    }
  });
  sky2.wrapS = THREE.RepeatWrapping;
  const skyline = new THREE.Mesh(new THREE.CylinderGeometry(190, 190, 95, 64, 1, true), new THREE.MeshBasicMaterial({ map: sky2, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  skyline.position.y = 20; scene.add(skyline);

  /* --- big screen --- */
  const scrC = document.createElement('canvas'); scrC.width = 1024; scrC.height = 440;
  const scrT = new THREE.CanvasTexture(scrC); scrT.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(27, 11.6), new THREE.MeshBasicMaterial({ map: scrT, fog: false, toneMapped: false }));
  screen.position.set(-6, 41, -84); screen.rotation.x = 0.12; scene.add(screen);
  const scrFrame = new THREE.Mesh(new THREE.BoxGeometry(28.6, 13.2, 0.8), frameMat); scrFrame.position.copy(screen.position).add(new THREE.Vector3(0, 0, -0.5)); scrFrame.rotation.x = 0.12; scene.add(scrFrame);
  A.screen = { c: scrC, t: scrT, msg: '', msgT: 0, last: '' };
  A.drawScreen = (runs: number, time: number, hp: number, name: string) => {
    const s = A.screen; const key = `${runs}|${Math.ceil(time)}|${Math.round(hp)}|${s.msgT > 0 ? s.msg : ''}|${name}`; if (key === s.last) return; s.last = key;
    const g = scrC.getContext('2d')!, w = scrC.width, h = scrC.height;
    g.fillStyle = '#050a1c'; g.fillRect(0, 0, w, h);
    if (s.msgT > 0) {
      g.fillStyle = '#C8102E'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFF6E0'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 170px "Rozha One", serif'; g.fillText(s.msg, w / 2, h / 2 + 10);
    } else {
      g.fillStyle = '#1f5bd6'; g.fillRect(0, 0, w, 84); g.fillStyle = '#fff'; g.font = '800 54px "Baloo 2", sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
      g.fillText('DPL · SAMUDRA STADIUM', 30, 46); g.textAlign = 'right'; g.fillText(`0:${String(Math.max(0, Math.ceil(time))).padStart(2, '0')}`, w - 30, 46);
      g.textAlign = 'left'; g.fillStyle = '#F5A300'; g.font = '800 150px ui-monospace, Menlo, monospace'; g.fillText(String(runs), 40, 210);
      g.fillStyle = '#cfe0ff'; g.font = '700 46px "Baloo 2", sans-serif'; g.fillText(name + ' · runs', 46, 320);
      g.fillStyle = '#fff'; g.textAlign = 'right'; g.font = '800 60px "Baloo 2", sans-serif'; g.fillText('PRAZZ', w - 40, 170);
      g.fillStyle = '#2a050b'; g.fillRect(w - 440, 210, 400, 46); g.fillStyle = '#ff6b3d'; g.fillRect(w - 440, 210, 400 * Math.max(0, hp) / 100, 46);
      g.fillStyle = '#a9b6dd'; g.font = '700 38px "Baloo 2", sans-serif'; g.fillText('dignity remaining', w - 40, 300);
    }
    g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 2);
    scrT.needsUpdate = true;
  };
  A.flashScreen = (msg: string, t = 1.6) => { A.screen.msg = msg; A.screen.msgT = t; A.screen.last = ''; };

  A.update = (dt: number) => {
    A.t += dt; A.hype = Math.max(0, A.hype - dt * 0.6);
    A.crowdMat.uniforms.time.value = A.t; A.crowdMat.uniforms.hype.value = Math.min(1, A.hype); A.crowdMat.uniforms.dark.value = A.dark;
    skyMat.uniforms.dark.value = A.dark;
    if (A.screen.msgT > 0) { A.screen.msgT -= dt; if (A.screen.msgT <= 0) A.screen.last = ''; }
    const L = A.lights, d = A.dark;
    L.hemi.intensity = L.base[0] * (1 - d * 0.8); L.key.intensity = L.base[1] * (1 - d * 0.86); L.rim.intensity = L.base[2] * (1 - d * 0.6); L.fill.intensity = L.base[3] * (1 - d * 0.5);
    for (const g of A.glows) g.material.opacity = 1 - d * 0.97;
    for (const m of A.adMats) m.emissiveIntensity = 0.55 + d * 0.3;
    const p = new THREE.Vector3(), qq = new THREE.Quaternion();
    for (const s of A.stumps) {
      const t = s.body.translation(), r = s.body.rotation(); s.mesh.position.set(t.x, t.y, t.z); s.mesh.quaternion.set(r.x, r.y, r.z, r.w);
    }
    void p; void qq;
  };
  return A;
}
