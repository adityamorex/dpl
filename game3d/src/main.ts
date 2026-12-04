import './style.css';
import * as THREE from 'three';
import { View, coarse, $ } from './engine';
import { initPhysics } from './physics';
import { buildArena } from './arena';
import { loadBase, Character, SPECS } from './character';
import { createGame } from './game';

async function boot() {
  View.init();
  if (coarse) document.documentElement.classList.add('coarse');
  const msg = $('#load-msg'), bar = $('#load-bar');
  msg.textContent = 'Rolling the pitch…';
  await initPhysics();
  const arena = buildArena(coarse ? 0 : 1);
  msg.textContent = 'Waking up the players…';
  await loadBase('models/ual.glb', f => { bar.style.width = (20 + f * 70).toFixed(0) + '%'; });
  const gam = new Character(SPECS.gambhir), prz = new Character(SPECS.prazz);
  try { await document.fonts.ready; } catch { }
  bar.style.width = '100%';
  const game = createGame(arena, gam, prz);
  if (location.hostname === 'localhost' || location.search.includes('debug')) Object.assign(window as any, { game, arena, gam, prz, THREE });
}
boot().catch(e => { $('#load-msg').textContent = 'Could not start: ' + (e?.message || e); console.error(e); });
