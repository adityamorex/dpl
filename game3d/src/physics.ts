import RAPIER from '@dimforge/rapier3d-compat';

/* Rapier physics: the ground, props and Prazz's ragdoll live here. */
export let R: typeof RAPIER;
export let world: RAPIER.World;

// collision groups: (membership << 16) | filter
export const G_WORLD = 0x0001, G_RAG = 0x0002, G_PROP = 0x0004;
export const groups = (member: number, filter: number) => (member << 16) | filter;

export async function initPhysics() {
  await RAPIER.init();
  R = RAPIER;
  world = new RAPIER.World({ x: 0, y: -9.81 * 1.25, z: 0 });
  world.timestep = 1 / 60;
  // ground
  const g = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0, -0.5, 0));
  world.createCollider(RAPIER.ColliderDesc.cuboid(120, 0.5, 120).setFriction(0.9).setRestitution(0.15).setCollisionGroups(groups(G_WORLD, 0xffff)), g);
}

export function fixedBox(x: number, y: number, z: number, hx: number, hy: number, hz: number, rotY = 0, restitution = 0.3) {
  const q = { x: 0, y: Math.sin(rotY / 2), z: 0, w: Math.cos(rotY / 2) };
  const b = world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(x, y, z).setRotation(q));
  world.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setRestitution(restitution).setFriction(0.7).setCollisionGroups(groups(G_WORLD, 0xffff)), b);
  return b;
}
