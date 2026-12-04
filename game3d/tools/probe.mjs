import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import fs from 'fs';
const buf = fs.readFileSync('public/models/ual.glb');
const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder);
l.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', g => {
  const s = g.scene; s.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(s); console.log('box', box.min.toArray().map(v=>v.toFixed(2)), box.max.toArray().map(v=>v.toFixed(2)));
  s.traverse(o => { if (o.isSkinnedMesh) console.log('mesh', o.name, o.geometry.attributes.position.count, 'verts; skel bones', o.skeleton.bones.length, 'mat', Array.isArray(o.material) ? o.material.map(m=>m.name) : o.material.name, 'groups', o.geometry.groups.length); });
  const p = new THREE.Vector3();
  for (const n of ['root','pelvis','spine_03','Head','hand_r','hand_l','foot_l','upperarm_r','lowerarm_r','thigh_l','calf_l']) { const b = s.getObjectByName(n); b.getWorldPosition(p); console.log(n, p.toArray().map(v=>v.toFixed(3)).join(','), 'scale', b.getWorldScale(new THREE.Vector3()).x.toFixed(3)); }
  for (const a of g.animations) console.log(a.name, a.duration.toFixed(2), a.tracks.length);
  console.log('arm parent chain', (()=>{let o=s.getObjectByName('root'),c=[];while(o){c.push(o.name+':'+o.scale.x.toFixed(2));o=o.parent;}return c.join('<');})());
}, e => console.error('ERR', e));
