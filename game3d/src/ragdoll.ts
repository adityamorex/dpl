import * as THREE from 'three';
import { R, world, groups, G_RAG, G_WORLD, G_PROP } from './physics';
import type { Character } from './character';

/* Prazz's animated ragdoll. While active, Rapier bodies own the pose and we
   write their rotations back into the skeleton. On recovery the ragdoll pose is
   frozen and blended into the animation (the "get-up"). */

type Part = { bone: string, to: string | null, r: number, parent: number, anchorBone: string, mass: number };
const PARTS: Part[] = [
  { bone: 'pelvis', to: 'spine_02', r: 0.15, parent: -1, anchorBone: 'pelvis', mass: 1.3 },
  { bone: 'spine_03', to: 'neck_01', r: 0.16, parent: 0, anchorBone: 'spine_02', mass: 1.5 },
  { bone: 'Head', to: null, r: 0.19, parent: 1, anchorBone: 'neck_01', mass: 0.8 },
  { bone: 'upperarm_l', to: 'lowerarm_l', r: 0.055, parent: 1, anchorBone: 'upperarm_l', mass: 0.35 },
  { bone: 'lowerarm_l', to: 'hand_l', r: 0.05, parent: 3, anchorBone: 'lowerarm_l', mass: 0.3 },
  { bone: 'upperarm_r', to: 'lowerarm_r', r: 0.055, parent: 1, anchorBone: 'upperarm_r', mass: 0.35 },
  { bone: 'lowerarm_r', to: 'hand_r', r: 0.05, parent: 5, anchorBone: 'lowerarm_r', mass: 0.3 },
  { bone: 'thigh_l', to: 'calf_l', r: 0.075, parent: 0, anchorBone: 'thigh_l', mass: 0.6 },
  { bone: 'calf_l', to: 'foot_l', r: 0.065, parent: 7, anchorBone: 'calf_l', mass: 0.45 },
  { bone: 'thigh_r', to: 'calf_r', r: 0.075, parent: 0, anchorBone: 'thigh_r', mass: 0.6 },
  { bone: 'calf_r', to: 'foot_r', r: 0.065, parent: 9, anchorBone: 'calf_r', mass: 0.45 },
];
export const PART_INDEX: Record<string, number> = Object.fromEntries(PARTS.map((p, i) => [p.bone, i]));

const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);

export class Ragdoll {
  c: Character; active = false; bodies: any[] = []; joints: any[] = []; offQ: THREE.Quaternion[] = []; offP = new THREE.Vector3();
  chestFront = new THREE.Vector3(); t = 0; still = 0;
  // get-up blend
  blend = 0; blendDur = 0; snap: Map<THREE.Bone, THREE.Quaternion> = new Map(); snapPelvis = new THREE.Vector3();
  faceUp = true;

  constructor(c: Character) { this.c = c; }

  activate(vel: THREE.Vector3, hitPart = 'spine_03', impulse?: THREE.Vector3, spin = 0) {
    if (this.active) { if (impulse) this.push(hitPart, impulse, vel); return; }
    const c = this.c; c.root.updateMatrixWorld(true);
    this.blend = 0; this.snap.clear(); this.t = 0; this.still = 0;
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(c.root.quaternion);
    const chestQ = c.bones['spine_03'].getWorldQuaternion(new THREE.Quaternion());
    this.chestFront.copy(fwd).applyQuaternion(chestQ.clone().invert());
    PARTS.forEach((p, i) => {
      const b = c.bones[p.bone], a = b.getWorldPosition(new THREE.Vector3());
      let e: THREE.Vector3;
      if (p.to) e = c.bones[p.to].getWorldPosition(new THREE.Vector3());
      else e = a.clone().add(new THREE.Vector3(0, 0.26, 0).applyQuaternion(b.getWorldQuaternion(q1)).setLength(0.26));
      if (p.bone === 'Head') e = a.clone().add(new THREE.Vector3(0, 0.26, 0));
      const len = Math.max(0.02, a.distanceTo(e)), dir = e.clone().sub(a).normalize(), mid = a.clone().add(e).multiplyScalar(0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(Y, dir);
      const half = Math.max(0.01, len / 2 - p.r * 0.6);
      const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(mid.x, mid.y, mid.z).setRotation({ x: q.x, y: q.y, z: q.z, w: q.w })
        .setLinvel(vel.x, vel.y, vel.z).setLinearDamping(0.08).setAngularDamping(1.4).setCcdEnabled(true));
      const col = (p.bone === 'Head' || p.bone === 'pelvis') ? R.ColliderDesc.ball(p.r) : R.ColliderDesc.capsule(half, p.r);
      const vol = p.bone === 'Head' || p.bone === 'pelvis' ? 4.19 * p.r ** 3 : Math.PI * p.r * p.r * (2 * half + 1.33 * p.r);
      world.createCollider(col.setDensity(p.mass * 60 / vol / 60).setFriction(0.85).setRestitution(0.18).setCollisionGroups(groups(G_RAG, G_WORLD | G_PROP)), body);
      this.bodies.push(body);
      this.offQ.push(q.clone().invert().multiply(b.getWorldQuaternion(new THREE.Quaternion())));
      if (i === 0) this.offP.copy(a).sub(mid).applyQuaternion(q.clone().invert());
      if (p.parent >= 0) {
        const pb = this.bodies[p.parent], anc = c.bones[p.anchorBone].getWorldPosition(new THREE.Vector3());
        const pt = pb.translation(), pr = pb.rotation(), pq = new THREE.Quaternion(pr.x, pr.y, pr.z, pr.w).invert();
        const la = anc.clone().sub(new THREE.Vector3(pt.x, pt.y, pt.z)).applyQuaternion(pq);
        const lb = anc.clone().sub(mid).applyQuaternion(q.clone().invert());
        const jd = R.JointData.spherical({ x: la.x, y: la.y, z: la.z }, { x: lb.x, y: lb.y, z: lb.z });
        const j = world.createImpulseJoint(jd, pb, body, true); j.setContactsEnabled(false); this.joints.push(j);
      }
    });
    if (spin) {
      this.bodies[1].setAngvel({ x: 0, y: 0, z: spin }, true); this.bodies[0].setAngvel({ x: 0, y: 0, z: spin * 0.8 }, true);
      // flailing limbs
      const k = Math.min(3, Math.abs(spin)) * 3;
      for (let i = 3; i < this.bodies.length; i++) this.bodies[i].setAngvel({ x: (Math.random() - 0.5) * k * 2, y: (Math.random() - 0.5) * k, z: (Math.random() - 0.5) * k * 2 }, true);
    }
    if (impulse) this.push(hitPart, impulse);
    this.active = true; c.ragActive = true;
  }

  push(part: string, imp: THREE.Vector3, vel?: THREE.Vector3) {
    if (vel) for (const b of this.bodies) { const lv = b.linvel(); b.setLinvel({ x: lv.x * 0.3 + vel.x, y: Math.max(lv.y, 0) * 0.3 + vel.y, z: lv.z * 0.3 + vel.z }, true); }
    const b = this.bodies[PART_INDEX[part] ?? 1]; b.applyImpulse({ x: imp.x, y: imp.y, z: imp.z }, true);
  }

  pelvisPos(out = new THREE.Vector3()) { const t = this.bodies[0].translation(); return out.set(t.x, t.y, t.z); }
  part(name: string, out = new THREE.Vector3()) { const t = this.bodies[PART_INDEX[name]].translation(); return out.set(t.x, t.y, t.z); }
  speed() { const v = this.bodies[0].linvel(); return Math.hypot(v.x, v.y, v.z); }

  // write body transforms into the skeleton (after the physics step)
  drive(dt: number) {
    if (!this.active) return;
    this.t += dt;
    // keep the fight readable: pull gently back to the z=0 plane
    for (const b of this.bodies) { const t = b.translation(); if (Math.abs(t.z) > 0.6) { const lv = b.linvel(); b.setLinvel({ x: lv.x, y: lv.y, z: lv.z - t.z * dt * 3 }, true); } }
    const c = this.c;
    PARTS.forEach((p, i) => {
      const body = this.bodies[i], r = body.rotation(), bone = c.bones[p.bone];
      q1.set(r.x, r.y, r.z, r.w).multiply(this.offQ[i]);
      bone.parent!.updateWorldMatrix(true, false);
      bone.parent!.getWorldQuaternion(q2);
      bone.quaternion.copy(q2.invert().multiply(q1));
      if (i === 0) {
        const t = body.translation(); v1.set(t.x, t.y, t.z).add(v2.copy(this.offP).applyQuaternion(new THREE.Quaternion(r.x, r.y, r.z, r.w)));
        bone.position.copy(bone.parent!.worldToLocal(v1));
      }
      bone.updateMatrixWorld(true);
    });
    this.still = this.speed() < 0.35 ? this.still + dt : 0;
  }

  settled() { return this.active && ((this.still > 0.45 && this.t > 0.9) || this.t > 4.5); }

  // freeze the ragdoll pose, move the character under it, start blending to animation
  recover(faceX: number, dur = 0.85) {
    if (!this.active) return;
    const c = this.c, saved = new Map<THREE.Bone, { q: THREE.Quaternion, p: THREE.Vector3 }>();
    c.root.updateMatrixWorld(true);
    const chestQ = c.bones['spine_03'].getWorldQuaternion(new THREE.Quaternion());
    this.faceUp = this.chestFront.clone().applyQuaternion(chestQ).y > 0;
    for (const n in c.bones) { const b = c.bones[n]; saved.set(b, { q: b.getWorldQuaternion(new THREE.Quaternion()), p: b.getWorldPosition(new THREE.Vector3()) }); }
    const pp = this.pelvisPos();
    for (const j of this.joints) world.removeImpulseJoint(j, true);
    for (const b of this.bodies) world.removeRigidBody(b);
    this.bodies = []; this.joints = []; this.offQ = []; this.active = false; c.ragActive = false;
    c.root.position.set(pp.x, 0, pp.z); c.facing = faceX; c.yaw = faceX > 0 ? Math.PI / 2 : -Math.PI / 2; c.root.rotation.y = c.yaw;
    c.root.updateMatrixWorld(true);
    // re-express the frozen world pose in the new root frame
    const order: THREE.Bone[] = []; c.model.traverse((o: any) => { if (o.isBone) order.push(o); });
    for (const b of order) {
      const s = saved.get(b)!; b.parent!.updateWorldMatrix(true, false);
      b.quaternion.copy(b.parent!.getWorldQuaternion(q2).invert().multiply(s.q));
      if (b.name === 'pelvis') b.position.copy(b.parent!.worldToLocal(s.p.clone()));
      b.updateMatrixWorld(true);
      this.snap.set(b, b.quaternion.clone());
    }
    this.snapPelvis.copy(c.bones['pelvis'].position);
    this.blend = 0.0001; this.blendDur = dur;
  }

  // called right after the mixer has posed the skeleton
  post(dt: number) {
    if (this.blend <= 0) return;
    this.blend += dt / this.blendDur;
    const k = Math.min(1, this.blend), e = k * k * (3 - 2 * k);
    for (const [b, q] of this.snap) b.quaternion.slerpQuaternions(q, b.quaternion.clone(), e);
    const pb = this.c.bones['pelvis']; pb.position.lerpVectors(this.snapPelvis, pb.position.clone(), e);
    if (k >= 1) { this.blend = 0; this.snap.clear(); }
  }
  get blending() { return this.blend > 0; }
}
