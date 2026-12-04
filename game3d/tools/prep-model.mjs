// Keeps only the animations the game uses, then compresses the model.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune, resample, dedup, meshopt, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

const KEEP = new Set(['Idle_Loop', 'Walk_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop', 'Jump_Start', 'Jump_Loop', 'Jump_Land', 'Roll',
  'Punch_Jab', 'Punch_Cross', 'Sword_Attack', 'Sword_Idle', 'Hit_Chest', 'Hit_Head', 'Death01', 'Dance_Loop',
  'Idle_Talking_Loop', 'Crouch_Idle_Loop', 'Crouch_Fwd_Loop', 'PickUp_Table', 'Spell_Simple_Shoot', 'Interact', 'Walk_Formal_Loop']);
const [src, out] = process.argv.slice(2);
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(src);
for (const a of doc.getRoot().listAnimations()) if (!KEEP.has(a.getName())) a.dispose();
await doc.transform(resample(), dedup(), prune(), quantize(), meshopt({ encoder: MeshoptEncoder, level: 'high' }));
await io.write(out, doc);
console.log('kept', doc.getRoot().listAnimations().map(a => a.getName()).join(', '));
