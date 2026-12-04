'use strict';
/* =========================================================================
   DHULAI PREMIER LEAGUE — a Maharashtra cricket comedy brawler
   Two cricketers, sixty seconds, one very unlucky friend.
   ========================================================================= */

const W = 1000, H = 540, GY = 452;
const B_L = 1, B_R = 2;
const $ = s => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const newInput = () => ({ m: 0, a: 0, b: 0, s: 0 });

/* ------------------------------------------------------------------ DATA */
const CHARS = {
  gambhir: { name: 'Gautam Gambhir', short: 'Gambhir', jersey: '#33408f', trim: '#F5A300', pants: '#eceff4', speed: 300, power: 1.15, style: 'Pressure brawler', sp: 'Never-Ending Argument', line: 'Smile? Match jinkun mag.' },
  kohli: { name: 'Virat Kohli', short: 'Kohli', jersey: '#1f5fd6', trim: '#E24B4A', pants: '#eceff4', speed: 345, power: 1, style: 'Rushdown', sp: 'Aggression Overload', line: 'Chal! Aata bagh!' },
  dhoni: { name: 'MS Dhoni', short: 'Dhoni', jersey: '#e9b61c', trim: '#1f5fd6', pants: '#eceff4', speed: 285, power: 1, style: 'Calm finisher', sp: 'Helicopter Shot', line: 'Process follow kar. Result yeil.' },
  rohit: { name: 'Rohit Sharma', short: 'Rohit', jersey: '#2058b8', trim: '#F5A300', pants: '#eceff4', speed: 270, power: 1.1, style: 'Lazy power hitter', sp: 'Pull Shot Launch', line: 'Kay naav tyacha? Jaude, maarto.' },
  bumrah: { name: 'Jasprit Bumrah', short: 'Bumrah', jersey: '#183d8c', trim: '#ff7a1a', pants: '#eceff4', speed: 300, power: 1, style: 'Ranged yorker king', sp: 'Impossible Yorkers', line: 'Paay sambhal.' },
  hardik: { name: 'Hardik Pandya', short: 'Hardik', jersey: '#0f8f86', trim: '#F5A300', pants: '#eceff4', speed: 320, power: 1.05, style: 'Showman', sp: 'No-Look Six', line: 'Camera kuthe aahe?' },
  bravo: { name: 'DJ Bravo', short: 'Bravo', jersey: '#7a1e3a', trim: '#F5A300', pants: '#2b2b2b', speed: 310, power: 0.95, style: 'Rhythm dancer', sp: 'Champion Dance', line: 'Champion! Aani tu... nahi.' },
};
const CHAR_IDS = Object.keys(CHARS);

const ARENAS = {
  stadium: { name: 'Samudra Stadium', city: 'Mumbai', ev: 'lights' },
  platform: { name: 'Platform No. 3', city: 'Mumbai', ev: 'train' },
  wada: { name: 'Peth Wada', city: 'Pune', ev: 'paati' },
  ghat: { name: 'Godakath Ghat', city: 'Nashik', ev: 'dhol' },
};

const LINES = {
  first: ['Khata ughadla!', 'Pahila fatka! {V} ghabrala.', 'Suruvaat zhali. {V} cha divas sampla.'],
  combo: ['Dhu dhu dhutla! Ekdam dry-clean!', 'Combo chalu, {V} band!', 'Ha combo nahi, ha mahotsav aahe!'],
  six: ['Aai shappath, chendu nahi, manus udala!', 'SIX! Seedha stand madhe!', 'Boundary paar! Vada pav stall var landing!', '{V} hawet! Air India pan itka udat nahi.'],
  four: ['Chauka! Ekdam sundar fatka.', 'Cover drive... chehre var!', 'Fielder nahi, fakt {V}.'],
  wicket: ['Ha out nahi. Ha direct hospital.', 'Wicket! Third umpire chi garaj nahi.', 'Gela! {V} gela! ... Parat yeil.', 'Out nahi, direct knockout!'],
  revive: ['Strategic time-out. Bicharyala paani paaja.', 'Bucket bhar paani. Parat ubha!', '{V} jaga zhala. Chuk kela.'],
  steal: ['Chori! Divsa dhavalya chori!', 'Possession badalla! {V} la vichar nahi.'],
  beg: ['{V} haat jodtoy. Kahi upyog nahi.', '{V}: "Bhau, maaf kar!" Bhau: nahi.', 'Haat jodle! Double runs!'],
  brave: ['Arey waa, himmat! ... Jaude.', '{V} ne mutthi aavlali! Hawa madhe.', 'Comeback attempt: aiyshappath fail.'],
  train: ['Fast local pakadli. Chukichya bajune.', 'Pudhil station: ICU.', '{V} Virar fast madhe! Return ticket nahi.'],
  paati: ['Punekaranchi suchana: thoda halu maara, zop mod hote.', 'Paati padli! Pune cha nyay.', 'Puneri paati: vachun mar kha.'],
  dhol: ['Dhol-tasha shockwave! {V} hawet!', 'Pathak aala, {V} udala!', 'Dhol cha thoka, {V} cha dhoka!'],
  lights: ['Light gelya! Andharat dhulai double!', 'Floodlight failure! Electricity board la phone kara!'],
  last: ['Shevatchi over! Runs double!', 'Last over! Powerplay chalu, power fakt ekach bajula.'],
  vada: ['Vada pav direct tondavar!', 'Garam vada pav, garam gaal!', 'Chutney extra, maar extra!'],
  chappal: ['Kolhapuri chappal! Aai cha ashirwad!', 'Chappal ne swagat!'],
  call: ['Aai cha phone... {V} uchalu shakat nahi.', 'Missed call from Aai. Ghari pan maar aahe.'],
  end: ['Vishay sampla.', 'Round sampla. {V} cha weekend pan sampla.', 'Third umpire, zara bagha: ha ajun jivant aahe ka?'],
  intro: ['Namaskar! Aaj cha saamna: don diggaj, ek bakra.', 'Aani madhe ubha aahe... {V}. Tyala ajun kahi mahit nahi.', 'Aaj batting nahi, fakt dhulai!'],
};
const ARGUE = ['Tu chup!', 'Mala shikvu nako!', 'Kay mhanalas?', 'Ekdam chup!', 'Bol na aata!', 'Aaika!'];
const PATYA = [
  'येथे मार खाणाऱ्यांनी आवाज करू नये. शेजाऱ्यांना त्रास होतो.',
  'दुपारी १ ते ४ मार खाऊ नये. आम्ही झोपलेले असतो.',
  'मार खाऊन झाल्यावर जागा स्वच्छ करून जावे.',
  'या इसमास वाचवण्याचा प्रयत्न करू नये.',
  'चौकशी करू नये. मार दिसतोय ना?',
];
const ADS = ['VADA PAV · ₹15', 'THECHA ENERGY', 'PUNERI PATYA PRINTERS', 'AAI CHA PHONE UCHAL', 'MISAL MAGIC', 'DHULAI DRY CLEANERS', 'CUTTING CHAI', 'BAKRA INSURANCE'];

const CREDITS = [
  ['Gautam Gambhir', 'Gautam_Gambhir_(IPL_2014).jpg'],
  ['Virat Kohli', 'Virat_Kohli_during_the_India_vs_Aus_4th_Test_match_at_Narendra_Modi_Stadium_on_09_March_2023.jpg'],
  ['MS Dhoni', "MS_Dhoni_(Prabhav_'23_-_RiGI_2023).jpg"],
  ['Rohit Sharma', 'Prime_Minister_Of_Bharat_Shri_Narendra_Damodardas_Modi_with_Shri_Rohit_Gurunath_Sharma_(Cropped).jpg'],
  ['Jasprit Bumrah', 'Jasprit_Bumrah_in_PMO_New_Delhi.jpg'],
  ['Hardik Pandya', 'Hardik_Pandya_in_PMO_New_Delhi.jpg'],
  ['DJ Bravo', 'Bravo_at_IIFA_2017_Green_Carpet.jpg'],
];

/* --------------------------------------------------------------- IMAGES */
const IMG = {};
for (const k of [...CHAR_IDS, 'victim', 'victim_cool', 'victim_side', 'victim_smile']) {
  IMG[k] = new Image(); IMG[k].src = 'assets/heads/' + k + '.jpg';
}

/* ----------------------------------------------------------------- SOUND */
const Snd = {
  ctx: null, out: null, muted: false, nb: null, amb: null, beatTimer: null, step: 0,
  init() {
    if (this.ctx) { this.ctx.state !== 'running' && this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.out = this.ctx.createGain(); this.out.gain.value = this.muted ? 0 : 0.8; this.out.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 2; this.nb = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.nb.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { this.ctx = null; }
  },
  setMute(m) { this.muted = m; if (this.out) this.out.gain.value = m ? 0 : 0.8; },
  env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); },
  noise(dur, type, f, q, peak, dec, delay = 0) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + delay;
    const s = c.createBufferSource(); s.buffer = this.nb; s.playbackRate.value = rnd(0.9, 1.1);
    const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const g = c.createGain(); this.env(g, t, 0.004, peak, dec);
    s.connect(fl); fl.connect(g); g.connect(this.out); s.start(t, rnd(0, 1)); s.stop(t + dur);
  },
  tone(f0, f1, dur, type, peak, delay = 0, a = 0.005) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain(); this.env(g, t, a, peak, dur);
    o.connect(g); g.connect(this.out); o.start(t); o.stop(t + dur + a + 0.05);
  },
  play(n) {
    if (!this.ctx || this.muted) return;
    switch (n) {
      case 'slap': this.noise(0.12, 'highpass', 1800, 0.7, 0.9, 0.08); this.tone(320, 120, 0.06, 'triangle', 0.25); break;
      case 'bat': this.noise(0.1, 'bandpass', 2600, 1.5, 1, 0.06); this.tone(900, 500, 0.08, 'square', 0.12); this.tone(140, 50, 0.18, 'sine', 0.7); break;
      case 'ball': this.noise(0.08, 'bandpass', 3200, 3, 0.8, 0.05); this.tone(1200, 700, 0.06, 'square', 0.1); break;
      case 'item': this.noise(0.2, 'lowpass', 700, 1, 0.9, 0.15); this.tone(200, 60, 0.2, 'sine', 0.6); break;
      case 'whoosh': this.noise(0.22, 'bandpass', 900, 0.8, 0.35, 0.18); break;
      case 'swing': this.noise(0.3, 'bandpass', 500, 0.6, 0.45, 0.25); break;
      case 'thud': this.tone(110, 40, 0.25, 'sine', 0.9); this.noise(0.15, 'lowpass', 400, 1, 0.5, 0.12); break;
      case 'wall': this.tone(90, 35, 0.3, 'sine', 1); this.noise(0.2, 'lowpass', 900, 1, 0.8, 0.15); break;
      case 'crowd': this.noise(2.2, 'bandpass', 900, 0.4, 0.5, 1.8); this.noise(2.0, 'bandpass', 1800, 0.6, 0.25, 1.6, 0.1); break;
      case 'bell': [1320, 1980, 2640].forEach((f, i) => this.tone(f, f * 0.995, 1.6, 'sine', 0.25 / (i + 1))); break;
      case 'tutari': this.tone(330, 495, 0.5, 'sawtooth', 0.25, 0, 0.06); this.tone(495, 660, 0.7, 'sawtooth', 0.25, 0.45, 0.04); this.tone(660, 650, 0.6, 'sawtooth', 0.2, 1.0, 0.03); break;
      case 'horn': this.tone(311, 305, 1.1, 'sawtooth', 0.22, 0, 0.05); this.tone(370, 365, 1.1, 'sawtooth', 0.2, 0, 0.05); break;
      case 'announce': [880, 698, 784, 587].forEach((f, i) => this.tone(f, f, 0.32, 'sine', 0.3, i * 0.28)); break;
      case 'warn': [0, 0.3, 0.6].forEach(d => this.tone(700, 700, 0.15, 'square', 0.12, d)); break;
      case 'dhol': this.tone(90, 38, 0.35, 'sine', 1); this.noise(0.1, 'bandpass', 300, 1, 0.6, 0.08); break;
      case 'splash': this.noise(0.6, 'highpass', 1200, 0.5, 0.6, 0.5); break;
      case 'pop': this.tone(500, 900, 0.1, 'sine', 0.3); break;
      case 'throw': this.noise(0.25, 'bandpass', 1300, 1, 0.4, 0.2); this.tone(400, 800, 0.15, 'triangle', 0.15); break;
      case 'yelp': this.tone(rnd(700, 900), rnd(280, 380), 0.22, 'sawtooth', 0.14); break;
      case 'ring': for (let i = 0; i < 4; i++) { this.tone(1400, 1400, 0.08, 'square', 0.08, i * 0.18); this.tone(1100, 1100, 0.08, 'square', 0.08, i * 0.18 + 0.09); } break;
      case 'go': this.tone(523, 523, 0.15, 'square', 0.15); this.tone(784, 784, 0.3, 'square', 0.15, 0.15); break;
      case 'end': [784, 659, 523].forEach((f, i) => this.tone(f, f, 0.25, 'square', 0.13, i * 0.2)); break;
      case 'beat': this.tone(120, 50, 0.2, 'sine', 0.8); this.noise(0.06, 'highpass', 4000, 1, 0.4, 0.05); break;
      case 'click': this.tone(900, 900, 0.03, 'square', 0.08); break;
      case 'airhorn': [0, 0.16, 0.32].forEach((d, i) => { const len = i === 2 ? 0.7 : 0.11; [466, 699, 932].forEach(f => this.tone(f, f * 0.97, len, 'sawtooth', 0.11, d, 0.01)); }); break;
      case 'sad': [392, 370, 349].forEach((f, i) => this.tone(f, f * 0.98, 0.32, 'sawtooth', 0.16, i * 0.36, 0.03));
        for (let k = 0; k < 6; k++) this.tone(330 + (k % 2 ? 8 : -8), 328, 0.16, 'sawtooth', 0.15, 1.08 + k * 0.15, 0.02); break;
      case 'drama': [0, 0.38, 0.6].forEach((d, i) => { this.tone(i === 2 ? 60 : 75, 32, 0.5, 'sine', 1, d); this.noise(0.2, 'lowpass', 500, 1, 0.6, 0.18, d); });
        [523, 554, 740].forEach(f => this.tone(f, f, 1.1, 'sawtooth', 0.05, 0.6, 0.02)); break;
      case 'boom': this.tone(62, 28, 0.9, 'sine', 1); this.noise(0.3, 'lowpass', 300, 1, 0.7, 0.25); break;
    }
  },
  startMatchAudio() {
    if (!this.ctx) return; this.stopMatchAudio();
    const c = this.ctx, s = c.createBufferSource(); s.buffer = this.nb; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
    const g = c.createGain(); g.gain.value = 0.11; s.connect(f); f.connect(g); g.connect(this.out); s.start();
    this.amb = s; this.step = 0;
    const pat = [1, 0, 0, 2, 0, 0, 1, 0, 1, 0, 2, 0, 0, 1, 2, 0];
    this.beatTimer = setInterval(() => {
      if (this.muted) return; const p = pat[this.step++ % 16]; const fast = App.snap && App.snap.tm <= 10;
      if (p === 1) { this.tone(95, 45, 0.22, 'sine', 0.35); }
      if (p === 2) { this.noise(0.05, 'highpass', 3500, 1, 0.12, 0.04); }
      if (fast || this.step % 2 === 0) this.noise(0.03, 'highpass', 6000, 1, 0.05, 0.02);
    }, 140);
  },
  stopMatchAudio() { if (this.amb) { try { this.amb.stop(); } catch (e) { } this.amb = null; } clearInterval(this.beatTimer); },
};


/* ------------------------------------------------------------ MEME SOUNDS
   Every big moment gets a meme caption, a synthesized sting and the line read
   out by the phone's own Hindi voice. Drop a real clip into assets/sfx/<id>.mp3
   (for example assets/sfx/wicket.mp3) and it plays instead. */
const MEMES = {
  start:   { sting: 'drama',   lines: ['Mitron!', 'Shuru karte hain, bina kisi bakwas ke!', 'Bhaiyon aur behno, dhulai shuru!'] },
  six:     { sting: 'airhorn', lines: ['Ye kya ho raha hai?!', 'Bahut hard!', 'Kya baat hai!', 'Ekdum kadak!'] },
  combo:   { sting: 'airhorn', lines: ['Bas kar pagle, rulayega kya?', 'Itna maarna zaroori hai kya?'] },
  wicket:  { sting: 'sad',     lines: ['Moye moye!', 'Khatam, tata, bye bye!', 'Gaya kaam se!'] },
  special: { sting: 'drama',   lines: ['Ye toh hona hi tha!', 'Dekh raha hai Binod?', 'Main jhukega nahi!'] },
  beg:     { sting: 'sad',     lines: ['Bhai kya kar raha hai tu?', 'Mujhe jaane do yaar!', 'Aai shapath, chhod do!'] },
  whiff:   { sting: 'boom',    lines: ['Ho gaya bhai?', 'Itna confidence?', 'Kuch bhi!'] },
  event:   { sting: 'boom',    lines: ['Aaila!', 'Ab kya karega?', 'Ye toh scene ho gaya!'] },
  last10:  { sting: 'drama',   lines: ['Picture abhi baaki hai mere dost!', 'Dus second! Jaldi karo!'] },
  win:     { sting: 'airhorn', lines: ['Mauj kardi!', 'Apna time aa gaya!', 'Jeet gaye bhai!'] },
  lose:    { sting: 'sad',     lines: ['Ek dum se waqt badal diya!', 'Moye moye!', 'Ye dukh kaahe khatam nahi hota?'] },
  tie:     { sting: 'drama',   lines: ['Utha le re Baba!', 'Dono ne hi dhoya!'] },
};
const Meme = {
  on: true, clips: {}, last: 0, voice: null, probed: false,
  init() {
    try { this.on = localStorage.getItem('dpl_meme') !== '0'; } catch (e) { }
    if (window.speechSynthesis) {
      const pickV = () => { const vs = speechSynthesis.getVoices(); this.voice = vs.find(v => /hi[-_]IN/i.test(v.lang)) || vs.find(v => /en[-_]IN/i.test(v.lang)) || null; };
      pickV(); speechSynthesis.onvoiceschanged = pickV;
    }
  },
  unlock() { // called from a tap: lets iOS speak later, and loads any custom clips once
    if (window.speechSynthesis && !this._u) { this._u = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) { } }
    if (this.probed || !Snd.ctx) return; this.probed = true;
    for (const id of Object.keys(MEMES)) {
      fetch(`assets/sfx/${id}.mp3`).then(r => r.ok && /audio|octet/.test(r.headers.get('content-type') || '') ? r.arrayBuffer() : null)
        .then(b => b && Snd.ctx.decodeAudioData(b)).then(buf => { if (buf) this.clips[id] = buf; }).catch(() => { });
    }
  },
  setOn(v) { this.on = v; try { localStorage.setItem('dpl_meme', v ? '1' : '0'); } catch (e) { } if (!v && window.speechSynthesis) speechSynthesis.cancel(); },
  // returns the caption it chose so the caller can show it
  fire(id, force) {
    const m = MEMES[id]; if (!m) return null;
    const now = performance.now(); if (!force && now - this.last < 2600) return null; this.last = now;
    const line = pick(m.lines);
    if (this.on && !Snd.muted && Snd.ctx) {
      if (this.clips[id]) { const src = Snd.ctx.createBufferSource(); src.buffer = this.clips[id]; src.connect(Snd.out); src.start(); }
      else { Snd.play(m.sting); this.say(line, m.sting === 'sad' ? 0.85 : 1.15); }
    }
    return line;
  },
  say(text, pitch) {
    if (!window.speechSynthesis) return;
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/[!?]+/g, '!')); u.lang = this.voice ? this.voice.lang : 'hi-IN'; if (this.voice) u.voice = this.voice; u.rate = 1.05; u.pitch = pitch; u.volume = 1; setTimeout(() => speechSynthesis.speak(u), 250); } catch (e) { }
  },
};

/* ------------------------------------------------------------ SIMULATION */
function newStats() {
  return { hits: 0, slaps: 0, bat: 0, sixes: 0, air: 0, dist: 0, wickets: 0, begs: 0, brave: 0, trains: 0, paatis: 0, dhols: 0, vada: 0, chappal: 0, maxCombo: 0, calls: 0, specials: 0, steals: 0, darks: 0 };
}

class Sim {
  constructor(cfg) {
    this.cfg = cfg; this.round = 0; this.wins = [0, 0]; this.totals = [0, 0]; this.st = newStats();
    this.fx = []; this.over = false; this.result = null; this.carry = { br: [], pl: 0 };
    this.nextRound();
  }
  emit(o) { this.fx.push(o); }
  meme(id) { this.emit({ k: 'meme', id }); }
  say(key) { this.emit({ k: 'say', s: pick(LINES[key]).replace(/\{V\}/g, this.cfg.vname) }); }
  nP() { return this.cfg.p[1] ? 2 : 1; }
  nextRound() {
    this.round++;
    const n = this.nP(); this.p = [];
    for (let i = 0; i < n; i++) {
      this.p.push({ id: this.cfg.p[i], x: n === 1 ? 300 : (i === 0 ? 250 : 750), y: GY, vy: 0, f: i === 0 ? 1 : -1, st: 'idle', an: 0, at: null, m: 0, r: 0, cb: 0, cbT: 0, buff: 0, sp: null, hits: 0, tx: null, buf: null });
    }
    this.v = { x: n === 1 ? 560 : 500, y: GY, vx: 0, vy: 0, rot: 0, vr: 0, st: 'idle', t: 0, h: 100, gl: true, br: this.carry.br, pl: this.carry.pl, splat: 0, cm: 0, fl: 0, sq: 0, last: -1, lastT: 9, airH: 0, free: 0, face: 'cool', held: -1, dir: 1, braveUsed: false };
    this.time = 60; this.phase = 'intro'; this.phaseT = 2.6;
    this.items = []; this.proj = []; this.itemT = rnd(7, 10);
    this.ev = { k: null, t: 0, warn: 0, x: 0, tx: '', got: false, done: false }; this.evTimes = [47, 24]; this.dark = 0;
    this.hitstop = 0; this.seen = [null, null];
    this.brains = [null, this.cfg.mode === 'cpu' ? { t: 0.6, inp: newInput() } : null];
    this.emit({ k: 'round', n: this.round }); if (this.round === 1) this.say('intro');
  }
  behind(i) { return this.p.length === 2 && this.p[i].r < this.p[1 - i].r; }

  step(dt, inputs) {
    if (this.over) return;
    if (this.hitstop > 0) { this.hitstop -= dt; return; }
    if (this.phase === 'intro') {
      this.phaseT -= dt; this.updVictim(dt, true);
      for (let i = 0; i < this.p.length; i++) this.syncSeen(i, this.brains[i] ? this.brains[i].inp : inputs[i]);
      if (this.phaseT <= 0) { this.phase = 'play'; this.emit({ k: 'go' }); if (this.round === 1) this.meme('start'); }
      return;
    }
    if (this.phase === 'end') { this.phaseT -= dt; this.updVictim(dt, true); if (this.phaseT <= 0) this.finishRound(); return; }
    const prev = this.time; this.time -= dt;
    if (prev > 10 && this.time <= 10) { this.say('last'); this.emit({ k: 'snd', n: 'horn' }); this.meme('last10'); }
    if (prev > 35 && this.time <= 35) { this.st.calls += 1 + (Math.random() < 0.4 ? 1 : 0); this.emit({ k: 'call' }); this.say('call'); }
    if (this.time <= 0) { this.time = 0; this.endRound(); return; }
    for (let i = 0; i < this.p.length; i++) this.updPlayer(i, dt, this.brains[i] ? this.cpu(i, dt) : (inputs[i] || newInput()));
    if (this.p.length === 2) {
      const a = this.p[0], b = this.p[1], d = b.x - a.x;
      if (Math.abs(d) < 56) { const push = (56 - Math.abs(d)) / 2 * (d >= 0 ? 1 : -1); a.x = clamp(a.x - push, 40, W - 40); b.x = clamp(b.x + push, 40, W - 40); }
    }
    this.updVictim(dt, false); this.updItems(dt); this.updProj(dt); this.updEvent(dt);
    if (this.dark > 0) this.dark -= dt;
  }
  syncSeen(i, inp) { if (inp) this.seen[i] = { a: inp.a, b: inp.b, s: inp.s }; }

  updPlayer(i, dt, inp) {
    const c = this.p[i], C = CHARS[c.id], v = this.v;
    let s = this.seen[i]; if (!s) s = this.seen[i] = { a: inp.a, b: inp.b, s: inp.s };
    const pa = inp.a > s.a, pb = inp.b > s.b, ps = inp.s > s.s; s.a = inp.a; s.b = inp.b; s.s = inp.s;
    if (c.cbT > 0) { c.cbT -= dt; if (c.cbT <= 0) c.cb = 0; }
    if (c.buff > 0) c.buff -= dt;
    if (c.y < GY || c.vy < 0) { c.vy += 1800 * dt; c.y += c.vy * dt; if (c.y >= GY) { c.y = GY; c.vy = 0; } }
    if (c.sp) { this.updSpecial(i, dt); c.x = clamp(c.x, 40, W - 40); return; }
    const spd = C.speed * (c.buff > 0 ? 1.4 : 1);
    if (c.at) {
      const a = c.at; a.t += dt; c.an = a.t / a.dur;
      if (c.tx !== null && a.t < a.hitAt) { const d = c.tx - c.x; c.x += clamp(d, -1500 * dt, 1500 * dt); }
      if (!a.done && a.t >= a.hitAt) { a.done = true; this.tryHit(i, a.type); }
      if (a.t >= a.dur) { c.at = null; c.st = 'idle'; c.tx = null; }
      if (pa || pb) c.buf = pa ? 'light' : 'heavy';
      if (ps && c.m >= 100) c.buf = 'special';
    } else {
      let mv = 0; if (inp.m & B_L) mv -= 1; if (inp.m & B_R) mv += 1;
      c.x += mv * spd * dt; c.st = mv ? 'walk' : 'idle'; c.an += dt;
      let act = c.buf || (ps && c.m >= 100 ? 'special' : pa ? 'light' : pb ? 'heavy' : null); c.buf = null;
      if (ps && c.m < 100 && !act) this.emit({ k: 'meter', p: i });
      if (act === 'special') this.startSpecial(i);
      else if (act) this.startAttack(i, act);
    }
    c.x = clamp(c.x, 40, W - 40);
    if (!c.at && !c.sp && v.st !== 'gone') c.f = v.x >= c.x ? 1 : -1;
  }

  startAttack(i, type) {
    const c = this.p[i], v = this.v, fast = c.buff > 0 ? 0.72 : 1;
    const d = type === 'light' ? { dur: 0.26, hitAt: 0.09 } : { dur: 0.5, hitAt: 0.25 };
    if (c.id === 'bumrah' && type === 'heavy') { d.dur = 0.55; d.hitAt = 0.3; }
    if (c.id === 'rohit' && type === 'heavy') { d.dur = 0.58; d.hitAt = 0.3; }
    c.at = { type, t: 0, dur: d.dur * fast, hitAt: d.hitAt * fast, done: false }; c.st = type; c.an = 0;
    c.f = v.x >= c.x ? 1 : -1; c.tx = null;
    const dx = v.x - c.x, ad = Math.abs(dx);
    if (!(c.id === 'bumrah' && type === 'heavy') && ad > 70 && ad < 230 && v.st !== 'gone') c.tx = v.x - Math.sign(dx) * 62;
    this.emit({ k: 'snd', n: type === 'light' ? 'whoosh' : 'swing' });
  }

  hittable(i) {
    const v = this.v;
    if (v.st === 'ko' || v.st === 'gone') return false;
    if (v.held >= 0 && v.held !== i) return false;
    return true;
  }

  tryHit(i, type) {
    const c = this.p[i], v = this.v;
    if (c.id === 'bumrah' && type === 'heavy') {
      this.proj.push({ k: 'ball', x: c.x + c.f * 30, y: GY - 120, vx: c.f * 1150, o: i, life: 1.2, rot: 0 });
      this.emit({ k: 'snd', n: 'throw' }); return;
    }
    if (!this.hittable(i)) return;
    const reach = type === 'light' ? 100 : 135;
    const hx = c.x + c.f * reach * 0.5;
    if (Math.abs(v.x - hx) > reach * 0.5 + 40 || Math.abs((v.y - 90) - (c.y - 110)) > 170) return;
    const air = v.y < GY - 5;
    let o;
    if (type === 'light') o = { runs: 1, kx: 230 * c.f, ky: air ? -420 : -80, dmg: 5, kind: 'slap' };
    else o = { runs: air ? 4 : 2, kx: (air ? 540 : 400) * c.f, ky: air ? -640 : -580, dmg: 10, kind: 'bat', big: true };
    if (c.id === 'rohit' && c.hits >= 10) { o.kx *= 1.25; o.dmg *= 1.3; if (type === 'heavy') o.runs += 2; }
    this.hitV(i, o);
  }

  knock(o) {
    const v = this.v;
    if (o.noKb) return;
    if (v.st === 'dance') { return; }
    if (o.ky < -200 || v.y < GY - 5) { v.st = 'air'; v.vx = o.kx; v.vy = o.ky; v.vr = (o.kx >= 0 ? 1 : -1) * rnd(6, 12); }
    else { v.st = 'stun'; v.t = o.stun || 0.32; v.vx = o.kx; }
  }

  hitV(i, o) {
    const c = this.p[i], v = this.v, S = this.st;
    let runs = o.runs;
    if (this.p.length === 2 && v.last >= 0 && v.last !== i) {
      const other = this.p[v.last];
      if (v.lastT < 0.6 && other.cb >= 3) { this.say('steal'); S.steals++; this.emit({ k: 'pop', x: v.x, y: v.y - 250, s: 'CHORI!', c: '#ff6b6b' }); }
      other.cb = 0; other.cbT = 0;
    }
    if (v.y < GY - 5 && o.kind !== 'special') { v.airH++; if (v.airH >= 3) { runs = 6; v.airH = 0; } }
    c.cb++; c.cbT = 1.5; if (c.cb > S.maxCombo) S.maxCombo = c.cb;
    runs = Math.round(runs * Math.min(2, 1 + 0.1 * (c.cb - 1)));
    let tags = [];
    if (v.st === 'beg') { runs *= 2; tags.push('BEGGING x2'); }
    if (v.free > 0) { runs += 6; v.free = 0; tags.push('FREE HIT +6'); }
    if (c.buff > 0 && c.id === 'kohli') runs *= 2;
    if (this.dark > 0) runs *= 2;
    if (this.time <= 10) runs *= 2;
    c.r += runs; c.hits++;
    c.m = Math.min(100, c.m + (o.meter !== undefined ? o.meter : (o.big ? 13 : 8)) * (this.behind(i) ? 1.4 : 1));
    v.last = i; v.lastT = 0; v.fl = 0.14; v.sq = 1;
    if (v.gl) { v.gl = false; if (v.face === 'cool') v.face = 'normal'; this.emit({ k: 'shades', x: v.x, y: v.y - 200, vx: o.kx || 200 }); }
    if (v.st === 'brave') { v.face = 'normal'; }
    v.h -= o.dmg * (CHARS[c.id].power || 1);
    if (Math.random() < 0.25 && v.br.length < 6) v.br.push({ a: rnd(0, 6.28), d: rnd(0.25, 0.7), r: rnd(0.16, 0.26) });
    S.hits++; if (o.kind === 'slap') S.slaps++; if (o.kind === 'bat') S.bat++; if (runs >= 6) S.sixes++;
    if (S.hits === 1) this.say('first');
    this.emit({ k: 'hit', x: v.x, y: v.y - 120, runs, big: !!o.big || runs >= 6, p: i, kind: o.kind, tags });
    if (runs >= 6) { if (Math.random() < 0.55) this.say('six'); this.emit({ k: 'snd', n: 'crowd' }); if (Math.random() < 0.6) this.meme('six'); }
    else if (runs >= 4 && Math.random() < 0.3) this.say('four');
    if (c.cb > 0 && c.cb % 10 === 0) { this.say('combo'); this.meme('combo'); }
    this.hitstop = o.big ? 0.07 : 0.03;
    if (v.h <= 0 && v.st !== 'script') {
      v.h = 0; c.r += 10; S.wickets++; v.st = 'ko'; v.t = 2.4; v.held = -1;
      v.vx = (o.kx || c.f * 300) * 0.8; v.vy = Math.min(o.ky || -500, -500); v.vr = rnd(10, 16) * Math.sign(v.vx || 1);
      v.pl = Math.min(4, v.pl + 1); v.face = 'normal';
      this.say('wicket'); this.emit({ k: 'wicket', x: v.x, y: v.y - 150, p: i }); this.meme('wicket'); this.hitstop = 0.2; return;
    }
    this.knock(o);
  }

  updVictim(dt, passive) {
    const v = this.v;
    v.t -= dt; v.lastT += dt;
    if (v.fl > 0) v.fl -= dt; if (v.sq > 0) v.sq -= dt * 4; if (v.splat > 0) v.splat -= dt; if (v.free > 0) v.free -= dt;
    if (v.st === 'gone' || v.st === 'script') return;
    const airborne = v.y < GY || v.vy < 0;
    if (airborne) {
      v.vy += 1700 * dt; v.x += v.vx * dt; v.y += v.vy * dt; v.rot += v.vr * dt;
      this.st.air += dt; this.st.dist += Math.abs(v.vx * dt) / 40;
      if (v.x < 45) { v.x = 45; if (Math.abs(v.vx) > 150) this.emit({ k: 'wall', x: 30, y: v.y - 90 }); v.vx = Math.abs(v.vx) * 0.5; }
      if (v.x > W - 45) { v.x = W - 45; if (Math.abs(v.vx) > 150) this.emit({ k: 'wall', x: W - 30, y: v.y - 90 }); v.vx = -Math.abs(v.vx) * 0.5; }
      if (v.y >= GY) {
        v.y = GY;
        if (v.vy > 650) { v.vy = -v.vy * 0.3; v.vx *= 0.6; this.emit({ k: 'thud', x: v.x, y: GY }); }
        else { v.vy = 0; v.vx *= 0.3; v.airH = 0; v.vr = 0; if (v.st === 'air') { v.st = 'down'; v.t = 0.7; } }
      }
    } else {
      v.x += v.vx * dt; v.vx *= Math.pow(0.01, dt);
      v.x = clamp(v.x, 45, W - 45);
    }
    if (!airborne || v.st === 'down' || v.st === 'ko') v.rot *= Math.pow(0.0005, dt);
    if (passive) { if (!airborne && !['idle', 'flee'].includes(v.st) && v.t <= 0) { v.st = 'idle'; if (v.h <= 0) v.h = 100; } return; }
    switch (v.st) {
      case 'stun': if (v.t <= 0) v.st = 'idle'; break;
      case 'down': if (v.t <= 0 && !airborne) this.getUp(); break;
      case 'ko':
        if (!airborne && v.t <= 0) { v.st = 'idle'; v.h = 100; v.face = 'smile'; v.t = 1.2; this.say('revive'); this.emit({ k: 'splash', x: v.x, y: v.y - 150 }); }
        break;
      case 'beg': if (v.t <= 0) v.st = 'idle'; break;
      case 'brave':
        if (v.t <= 0) {
          v.st = 'down'; v.t = 1.1; v.vx = v.dir * 250; v.vy = -280; v.vr = v.dir * 14; v.free = 2.5; v.face = 'normal';
          this.st.brave++; this.say('brave'); this.meme('whiff'); this.emit({ k: 'pop', x: v.x, y: v.y - 240, s: 'WHIFF!', c: '#FFF6E0' }); this.emit({ k: 'snd', n: 'whoosh' });
        }
        break;
      case 'dance': if (v.t <= 0) v.st = 'idle'; break;
      case 'idle': case 'flee': this.victimAI(dt); break;
    }
  }
  getUp() {
    const v = this.v; v.st = 'idle'; v.rot = 0;
    if (Math.random() < 0.14) { v.st = 'beg'; v.t = 2.2; this.st.begs++; this.say('beg'); this.meme('beg'); this.emit({ k: 'snd', n: 'yelp' }); }
    else if (!v.braveUsed && this.time < 50 && Math.random() < 0.3) {
      v.braveUsed = true; v.st = 'brave'; v.t = 1.3; v.face = 'brave';
      const n = this.nearest(); v.dir = n && n.x < v.x ? -1 : 1;
      this.emit({ k: 'pop', x: v.x, y: v.y - 250, s: 'AB BAS!', c: '#F5A300' });
    }
  }
  nearest() { let best = null, bd = 1e9; for (const c of this.p) { const d = Math.abs(c.x - this.v.x); if (d < bd) { bd = d; best = c; } } return best; }
  victimAI(dt) {
    const v = this.v; if (v.face === 'smile' && v.t <= 0) v.face = 'normal';
    const n = this.nearest(); if (!n) return;
    const d = v.x - n.x; v.dir = d > 0 ? -1 : 1;
    if (Math.abs(d) < 240) {
      v.st = 'flee'; let dir = d >= 0 ? 1 : -1;
      if ((dir > 0 && v.x > W - 90) || (dir < 0 && v.x < 90)) dir = 0;
      v.x += dir * 150 * dt;
    } else { v.st = 'idle'; v.x += Math.sin(this.time * 2) * 20 * dt; }
    v.x = clamp(v.x, 45, W - 45);
  }

  updItems(dt) {
    this.itemT -= dt;
    if (this.itemT <= 0 && this.items.length < 2) { this.itemT = rnd(9, 13); this.items.push({ k: Math.random() < 0.55 ? 'vada' : 'chappal', x: rnd(120, 880), t: 0 }); this.emit({ k: 'snd', n: 'pop' }); }
    for (let j = this.items.length - 1; j >= 0; j--) {
      const it = this.items[j]; it.t += dt;
      if (it.t > 10) { this.items.splice(j, 1); continue; }
      for (let i = 0; i < this.p.length; i++) {
        const c = this.p[i];
        if (Math.abs(c.x - it.x) < 46 && c.y > GY - 40 && !c.sp) {
          this.items.splice(j, 1);
          const dir = this.v.x >= c.x ? 1 : -1;
          this.proj.push({ k: it.k, x: c.x + dir * 20, y: GY - 140, vx: dir * 950, o: i, life: 2, rot: 0 });
          this.emit({ k: 'snd', n: 'throw' }); this.emit({ k: 'pop', x: c.x, y: GY - 250, s: it.k === 'vada' ? 'VADA PAV!' : 'CHAPPAL!', c: '#F5A300' });
          break;
        }
      }
    }
  }
  updProj(dt) {
    const v = this.v;
    for (let j = this.proj.length - 1; j >= 0; j--) {
      const p = this.proj[j]; p.life -= dt;
      const ty = p.k === 'yorker' ? v.y - 25 : v.y - 95;
      p.y += (ty - p.y) * Math.min(1, 5 * dt); p.x += p.vx * dt; p.rot += dt * 16;
      if (Math.abs(p.x - v.x) < 50 && Math.abs(p.y - (v.y - 90)) < 110 && this.hittable(p.o)) { this.proj.splice(j, 1); this.projHit(p); continue; }
      if (p.life <= 0 || p.x < -60 || p.x > W + 60) this.proj.splice(j, 1);
    }
  }
  projHit(p) {
    const v = this.v, dir = p.vx > 0 ? 1 : -1;
    if (p.k === 'ball') { this.hitV(p.o, { runs: 2, kx: dir * 140, ky: -360, dmg: 7, kind: 'ball' }); this.emit({ k: 'snd', n: 'ball' }); }
    else if (p.k === 'yorker') { const last = p.n === 3; this.hitV(p.o, { runs: last ? 6 : 2, kx: dir * (last ? 600 : 60), ky: last ? -900 : -300, dmg: last ? 14 : 6, kind: 'special', meter: 0, big: last }); this.emit({ k: 'snd', n: 'ball' }); this.emit({ k: 'pop', x: v.x, y: v.y - 230, s: last ? 'YORKER!' : 'OUCH! PAAY!', c: '#ff9a3c' }); }
    else if (p.k === 'vada') { v.splat = 3.5; this.st.vada++; this.say('vada'); this.hitV(p.o, { runs: 4, kx: dir * 200, ky: -150, dmg: 12, kind: 'item', big: true }); this.emit({ k: 'splat', x: v.x, y: v.y - 200 }); }
    else if (p.k === 'chappal') { v.cm = 1; this.st.chappal++; this.say('chappal'); this.hitV(p.o, { runs: 4, kx: dir * 460, ky: -560, dmg: 12, kind: 'item', big: true }); }
  }

  envHit(o) {
    const v = this.v;
    if (v.last >= 0 && v.last < this.p.length && this.hittable(v.last)) this.hitV(v.last, o);
    else { v.fl = 0.14; v.sq = 1; this.knock(o); this.emit({ k: 'hit', x: v.x, y: v.y - 120, runs: 0, big: true, p: -1, kind: 'env', tags: [] }); }
  }
  updEvent(dt) {
    const e = this.ev, v = this.v;
    if (!e.k) {
      const nt = this.evTimes[0];
      if (nt !== undefined && this.time <= nt + 3) {
        this.evTimes.shift(); e.k = ARENAS[this.cfg.arena].ev; e.warn = 3; e.t = 0; e.got = false; e.done = false;
        this.emit({ k: 'warn', ev: e.k }); this.emit({ k: 'snd', n: e.k === 'train' ? 'announce' : 'warn' });
      }
      return;
    }
    if (e.warn > 0) { e.warn -= dt; if (e.warn <= 0) this.fireEvent(); return; }
    e.t += dt;
    if (e.k === 'train') {
      e.x = -150 + e.t * 1900;
      if (!e.got && e.x > v.x - 40 && v.st !== 'script') {
        e.got = true; this.st.trains++; this.say('train'); this.meme('event');
        if (v.last >= 0 && this.hittable(v.last)) this.hitV(v.last, { runs: 6, kx: 0, ky: 0, dmg: 15, kind: 'env', big: true, meter: 10, noKb: true });
        v.st = 'gone'; v.held = -1; if (v.h <= 0) v.h = 100;
      }
      if (e.x > W + 1700) {
        if (v.st === 'gone') { v.st = 'air'; v.x = rnd(300, 700); v.y = -60; v.vx = 0; v.vy = 200; v.vr = 10; }
        e.k = null;
      }
    } else if (e.k === 'paati') {
      if (!e.done && e.t >= 0.45) {
        e.done = true; this.st.paatis++; this.say('paati'); this.meme('event'); e.x = v.x;
        if (v.st !== 'gone' && v.st !== 'ko') this.envHit({ runs: 4, kx: 0, ky: 0, dmg: 12, kind: 'env', big: true, stun: 1.6, meter: 8 });
        if (v.st !== 'ko' && v.st !== 'air') { v.st = 'stun'; v.t = 1.6; }
        this.emit({ k: 'snd', n: 'wall' });
      }
      if (e.t > 4.5) e.k = null;
    } else if (e.k === 'dhol') {
      if (!e.done && e.t >= 0.2) {
        e.done = true; this.st.dhols++; this.say('dhol'); this.meme('event'); this.emit({ k: 'snd', n: 'dhol' }); this.emit({ k: 'shock' });
        for (const c of this.p) if (!c.sp) c.vy = -380;
        if (v.st !== 'gone' && v.st !== 'ko') this.envHit({ runs: 2, kx: rnd(-150, 150), ky: -1150, dmg: 8, kind: 'env', big: true, meter: 8 });
      }
      if (e.t > 3) e.k = null;
    } else if (e.k === 'lights') {
      if (e.t > 5) e.k = null;
    }
  }
  fireEvent() {
    const e = this.ev;
    if (e.k === 'paati') e.tx = pick(PATYA);
    if (e.k === 'lights') { this.dark = 5; this.st.darks++; this.say('lights'); this.emit({ k: 'snd', n: 'thud' }); }
    if (e.k === 'train') this.emit({ k: 'snd', n: 'horn' });
  }

  startSpecial(i) {
    const c = this.p[i], C = CHARS[c.id], v = this.v;
    c.m = 0; c.sp = { k: c.id, t: 0, n: 0 }; c.st = 'special'; c.an = 0; c.at = null; c.tx = null;
    this.emit({ k: 'special', p: i, name: C.sp }); this.meme('special'); this.emit({ k: 'snd', n: 'tutari' }); this.st.specials++;
    this.emit({ k: 'bubble', x: c.x, y: c.y - 260, s: C.line, p: i });
    if (c.id === 'kohli') c.buff = 6.5;
    if (c.id === 'dhoni' && this.hittable(i) && v.st !== 'gone') { c.x = clamp(v.x - c.f * 50, 40, W - 40); v.held = i; v.st = 'script'; v.vx = v.vy = 0; }
    if (c.id === 'bravo' && this.hittable(i) && v.st !== 'gone') { v.st = 'dance'; v.t = 4.2; v.vx = 0; v.vy = 0; v.y = GY; v.rot = 0; }
  }
  endSpecial(i) {
    const c = this.p[i], v = this.v; c.sp = null; c.st = 'idle';
    if (v.held === i) { v.held = -1; if (v.st === 'script') { v.st = 'air'; } }
  }
  updSpecial(i, dt) {
    const c = this.p[i], s = c.sp, v = this.v; s.t += dt; c.an = s.t;
    const chase = (sp, off) => { const tx = clamp(v.x - c.f * off, 40, W - 40); c.x += clamp(tx - c.x, -sp * dt, sp * dt); c.f = v.x >= c.x ? 1 : -1; };
    switch (s.k) {
      case 'gambhir':
        chase(900, 62);
        if (s.t > 0.25 + s.n * 0.13 && s.n < 10) {
          s.n++; const last = s.n === 10;
          if (this.hittable(i) && v.st !== 'gone') this.hitV(i, { runs: last ? 4 : 1, kx: c.f * (last ? 650 : 50), ky: last ? -720 : -40, dmg: 3, kind: last ? 'bat' : 'slap', meter: 0, big: last, stun: 0.25 });
          if (s.n % 3 === 1) this.emit({ k: 'bubble', x: c.x, y: c.y - 250, s: pick(ARGUE), p: i });
        }
        if (s.t > 1.9) this.endSpecial(i);
        break;
      case 'kohli':
        if (s.t > 0.7) this.endSpecial(i);
        break;
      case 'dhoni':
        if (v.held === i) {
          const k = Math.min(1, s.t / 0.6);
          v.x = c.x + c.f * 8; v.y = GY - k * 340; v.rot += 22 * dt;
          if (s.t >= 1.25) {
            v.held = -1; v.st = 'air';
            this.hitV(i, { runs: 6, kx: 0, ky: 0, dmg: 38, kind: 'special', meter: 0, big: true, noKb: true });
            if (v.st !== 'ko') { v.st = 'air'; v.vx = c.f * 160; v.vy = 1300; v.vr = 18; } else { v.vy = 1300; }
            this.emit({ k: 'snd', n: 'wall' });
          }
        }
        if (s.t > 1.65) this.endSpecial(i);
        break;
      case 'rohit':
        if (s.t < 0.45) chase(700, 80);
        if (!s.n && s.t >= 0.5) {
          s.n = 1; this.emit({ k: 'snd', n: 'bat' });
          if (this.hittable(i) && Math.abs(v.x - c.x) < 210 && v.st !== 'gone') this.hitV(i, { runs: 6, kx: c.f * 1150, ky: -950, dmg: 26, kind: 'special', meter: 0, big: true });
        }
        if (s.t > 0.85) this.endSpecial(i);
        break;
      case 'bumrah':
        if (s.t > 0.2 + s.n * 0.32 && s.n < 3) {
          s.n++; const dir = v.x >= c.x ? 1 : -1;
          this.proj.push({ k: 'yorker', x: c.x + dir * 30, y: GY - 150, vx: dir * 1400, o: i, life: 1.2, rot: 0, n: s.n });
          this.emit({ k: 'snd', n: 'throw' });
        }
        if (s.t > 1.3) this.endSpecial(i);
        break;
      case 'hardik':
        if (s.t > 0.55) chase(1300, 60);
        if (!s.n && s.t >= 0.8) {
          s.n = 1; this.emit({ k: 'snd', n: 'bat' });
          if (this.hittable(i) && Math.abs(v.x - c.x) < 220 && v.st !== 'gone') {
            this.hitV(i, { runs: 6, kx: 0, ky: 0, dmg: 22, kind: 'special', meter: 0, big: true, noKb: true });
            if (v.st !== 'ko') { v.st = 'air'; } v.vx = c.f * 60; v.vy = -2300; v.vr = 14;
            this.emit({ k: 'pop', x: v.x, y: 120, s: 'NO-LOOK SIX!', c: '#5DCAA5' });
          }
        }
        if (s.t > 1.15) this.endSpecial(i);
        break;
      case 'bravo':
        chase(400, 70);
        if (s.t > 0.4 + s.n * 0.47 && s.n < 8) {
          s.n++; this.emit({ k: 'snd', n: 'beat' });
          if (v.st === 'dance') this.hitV(i, { runs: 2, kx: 0, ky: 0, dmg: 4, kind: 'slap', meter: 0, noKb: true });
        }
        if (s.t > 4.2) { if (v.st === 'dance') { v.st = 'idle'; } this.endSpecial(i); }
        break;
      default: this.endSpecial(i);
    }
  }

  cpu(i, dt) {
    const b = this.brains[i], c = this.p[i], v = this.v, d = this.cfg.diff;
    const R = [0.42, 0.25, 0.13][d], AG = [0.45, 0.72, 0.93][d];
    b.t -= dt; if (b.t > 0) return b.inp; b.t = R * rnd(0.8, 1.2);
    const inp = b.inp; inp.m = 0;
    if (c.sp || c.at) return inp;
    if (v.st === 'gone' || v.st === 'ko') { const it = this.items[0]; if (it) inp.m = it.x > c.x ? B_R : B_L; return inp; }
    if (c.m >= 100 && Math.random() < AG * 0.8) { inp.s++; return inp; }
    const it = this.items.find(t => Math.abs(t.x - c.x) < 260);
    if (it && Math.random() < 0.4 + d * 0.2) { inp.m = it.x > c.x ? B_R : B_L; return inp; }
    const ad = Math.abs(v.x - c.x);
    if (c.id === 'bumrah' && ad > 260 && Math.random() < AG * 0.6) { inp.b++; return inp; }
    if (ad < 110) { if (Math.random() < AG) { if (v.y < GY - 10 || Math.random() < 0.35) inp.b++; else inp.a++; } }
    else if (ad < 220 && Math.random() < AG * 0.5) { inp.a++; }
    else inp.m = v.x > c.x ? B_R : B_L;
    return inp;
  }

  endRound() {
    this.phase = 'end'; this.phaseT = 2.8; this.items = []; this.proj = [];
    for (let i = 0; i < this.p.length; i++) { if (this.p[i].sp) this.endSpecial(i); this.p[i].at = null; this.p[i].st = 'idle'; }
    if (this.v.st === 'gone' || this.v.st === 'script' || this.v.st === 'dance') { this.v.st = 'air'; this.v.held = -1; if (this.v.y > GY) this.v.y = GY; }
    this.ev.k = null; this.dark = 0;
    let w = -1;
    if (this.p.length === 2) { const a = this.p[0].r, b = this.p[1].r; w = a > b ? 0 : b > a ? 1 : -1; if (w >= 0) this.wins[w]++; }
    this.p.forEach((c, i) => this.totals[i] += c.r);
    this.say('end'); this.emit({ k: 'roundEnd', w, r: this.p.map(c => c.r) }); this.emit({ k: 'snd', n: 'end' });
  }
  finishRound() {
    const need = Math.ceil(this.cfg.rounds / 2);
    const done = this.cfg.mode === 'practice' || this.round >= this.cfg.rounds || this.wins[0] >= need || this.wins[1] >= need;
    if (!done) { this.carry = { br: this.v.br, pl: this.v.pl }; this.nextRound(); return; }
    this.over = true;
    let winner = -1;
    if (this.p.length === 2) { winner = this.wins[0] > this.wins[1] ? 0 : this.wins[1] > this.wins[0] ? 1 : (this.totals[0] > this.totals[1] ? 0 : this.totals[1] > this.totals[0] ? 1 : -1); }
    this.result = { mode: this.cfg.mode, p: this.cfg.p, totals: this.totals, wins: this.wins, winner, st: this.st, vname: this.cfg.vname, rounds: this.cfg.rounds, br: this.v.br, pl: this.v.pl };
    this.emit({ k: 'over' });
  }

  snap() {
    const v = this.v;
    return {
      tm: this.time, ph: this.phase, pt: this.phaseT, rd: this.round, nr: this.cfg.rounds, w: this.wins, ar: this.cfg.arena,
      p: this.p.map(c => ({ id: c.id, x: c.x, y: c.y, f: c.f, st: c.st, an: c.an, m: c.m, r: c.r, cb: c.cb, bf: c.buff > 0 ? 1 : 0, sp: c.sp ? c.sp.k : 0, spt: c.sp ? c.sp.t : 0 })),
      v: { x: v.x, y: v.y, rot: v.rot, st: v.st, h: v.h, gl: v.gl, br: v.br, pl: v.pl, sp: v.splat > 0 ? 1 : 0, cm: v.cm, fl: v.fl > 0 ? 1 : 0, sq: Math.max(0, v.sq), face: v.face, dir: v.dir, free: v.free > 0 ? 1 : 0 },
      it: this.items.map(i => ({ k: i.k, x: i.x, t: i.t })), pr: this.proj.map(p => ({ k: p.k, x: p.x, y: p.y, r: p.rot })),
      ev: { k: this.ev.k, w: this.ev.warn, t: this.ev.t, x: this.ev.x, tx: this.ev.tx, got: this.ev.got }, dk: this.dark > 0 ? 1 : 0,
    };
  }
}

/* -------------------------------------------------------------- RENDERER */
const cv = $('#cv'), ctx = cv.getContext('2d');

/* Phones held upright (or with rotation lock on) get the whole game turned
   sideways in CSS, so it is always played in landscape. */
const View = {
  w: innerWidth, h: innerHeight, rot: false, key: '',
  update() {
    const iw = innerWidth, ih = innerHeight, a = document.activeElement;
    if (a && a.tagName === 'INPUT' && this.key) return; // keyboard open: keep layout
    const rot = matchMedia('(pointer:coarse)').matches && ih > iw;
    const key = iw + 'x' + ih + rot; if (key === this.key) return; this.key = key;
    this.rot = rot; this.w = rot ? ih : iw; this.h = rot ? iw : ih;
    const r = document.documentElement.style;
    document.documentElement.classList.toggle('rot', rot); document.documentElement.classList.toggle('short', this.h <= 430);
    r.setProperty('--W', this.w + 'px'); r.setProperty('--H', this.h + 'px');
    r.setProperty('--u', Math.min(this.h / 100, this.w * 0.0055).toFixed(2) + 'px');
    R.resize();
  },
  init() {
    const u = () => this.update(), later = () => { u(); setTimeout(u, 120); setTimeout(u, 400); };
    addEventListener('resize', u); addEventListener('orientationchange', later);
    if (window.visualViewport) visualViewport.addEventListener('resize', u);
    document.addEventListener('focusout', () => setTimeout(u, 300));
    u();
  },
};
const Wake = {
  l: null,
  async on() { try { if (navigator.wakeLock && !this.l && !document.hidden) { this.l = await navigator.wakeLock.request('screen'); this.l.addEventListener('release', () => { this.l = null; }); } } catch (e) { } },
};

const R = {
  sc: 1, ox: 0, oy: 0, dpr: 1, bg: null, bgKey: '', t: 0,
  parts: [], floats: [], shake: 0, meme: null, banner: null, ticker: null, tickerQ: [], flash: 0, warn: null, call: 0, bubbles: [], shades: [], crowd: 0, intro: null,
  resize() {
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(View.w * this.dpr); cv.height = Math.round(View.h * this.dpr);
    this.sc = Math.min(cv.width / W, cv.height / H);
    this.ox = (cv.width / this.sc - W) / 2; this.oy = (cv.height / this.sc - H) / 2;
    this.bgKey = '';
  },
  reset() { this.meme = null; this.parts = []; this.floats = []; this.banner = null; this.ticker = null; this.tickerQ = []; this.warn = null; this.call = 0; this.bubbles = []; this.shades = []; this.flash = 0; this.shake = 0; },
  world(sx = 0, sy = 0) { ctx.setTransform(this.sc, 0, 0, this.sc, (this.ox + sx) * this.sc, (this.oy + sy) * this.sc); },
  getBg(arena) {
    const key = arena + cv.width + 'x' + cv.height;
    if (this.bgKey === key) return this.bg;
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
    const g = c.getContext('2d'); g.setTransform(this.sc, 0, 0, this.sc, this.ox * this.sc, this.oy * this.sc);
    drawArena(g, arena, -this.ox, -this.oy, W + this.ox, H + this.oy);
    this.bg = c; this.bgKey = key; return c;
  },
  consume(fx, me) {
    for (const e of fx) {
      switch (e.k) {
        case 'hit': {
          const big = e.big, n = big ? 16 : 8;
          for (let i = 0; i < n; i++) this.parts.push({ x: e.x, y: e.y, vx: rnd(-1, 1) * (big ? 520 : 300), vy: rnd(-1, 0.3) * (big ? 520 : 300), life: rnd(0.25, 0.5), ml: 0.5, c: pick(['#fff', '#F5A300', '#ffd35c']), s: rnd(3, big ? 8 : 5), k: 'spark' });
          if (e.runs > 0) this.floats.push({ x: e.x + rnd(-20, 20), y: e.y - 60, s: e.runs >= 6 ? 'SIX! +' + e.runs : '+' + e.runs, c: e.runs >= 6 ? '#ff4d6d' : e.runs >= 4 ? '#5DCAA5' : '#FFF6E0', life: 1, sz: e.runs >= 6 ? 46 : e.runs >= 4 ? 36 : 28 });
          (e.tags || []).forEach((t, i) => this.floats.push({ x: e.x, y: e.y - 110 - i * 30, s: t, c: '#F5A300', life: 1.1, sz: 24 }));
          if (e.runs >= 6) { this.shake = Math.max(this.shake, 14); this.flash = 0.18; this.crowd = 1.5; }
          else if (big) this.shake = Math.max(this.shake, 8); else this.shake = Math.max(this.shake, 3);
          Snd.play(e.kind === 'slap' ? 'slap' : e.kind === 'ball' ? 'ball' : e.kind === 'item' ? 'item' : 'bat');
          if (Math.random() < 0.25) Snd.play('yelp');
          if (e.p === me && navigator.vibrate && big && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) try { navigator.vibrate(30); } catch (x) { }
          break;
        }
        case 'wicket':
          this.banner = { s: 'WICKET!', sub: 'Out nahi, direct knockout', t: 1.5, c: '#ff4d6d' }; this.shake = 18; this.flash = 0.3; this.crowd = 2;
          for (let i = 0; i < 24; i++) this.parts.push({ x: e.x, y: e.y, vx: rnd(-600, 600), vy: rnd(-700, 100), life: rnd(0.5, 1), ml: 1, c: pick(['#F5A300', '#fff', '#E24B4A']), s: rnd(4, 9), k: 'star' });
          Snd.play('bell'); Snd.play('crowd'); break;
        case 'splash':
          for (let i = 0; i < 26; i++) this.parts.push({ x: e.x + rnd(-30, 30), y: e.y - 60, vx: rnd(-200, 200), vy: rnd(-50, 350), life: rnd(0.4, 0.8), ml: 0.8, c: '#7fc4ff', s: rnd(3, 7), k: 'drop' });
          this.floats.push({ x: e.x, y: e.y - 110, s: 'PAANI!', c: '#7fc4ff', life: 1, sz: 30 }); Snd.play('splash'); break;
        case 'splat':
          for (let i = 0; i < 14; i++) this.parts.push({ x: e.x, y: e.y, vx: rnd(-300, 300), vy: rnd(-300, 100), life: rnd(0.3, 0.6), ml: 0.6, c: pick(['#c98a2b', '#e8b04a', '#3a7d2c']), s: rnd(4, 8), k: 'drop' });
          break;
        case 'wall': this.shake = Math.max(this.shake, 12); Snd.play('wall'); this.floats.push({ x: e.x < 500 ? e.x + 60 : e.x - 60, y: e.y, s: 'DHAPAK!', c: '#fff', life: 0.8, sz: 34 }); break;
        case 'thud': this.shake = Math.max(this.shake, 6); Snd.play('thud'); for (let i = 0; i < 10; i++) this.parts.push({ x: e.x, y: GY, vx: rnd(-250, 250), vy: rnd(-200, -40), life: 0.5, ml: 0.5, c: '#bfae8f', s: rnd(5, 10), k: 'dust' }); break;
        case 'shades': this.shades.push({ x: e.x, y: e.y, vx: (e.vx > 0 ? 1 : -1) * 260, vy: -500, r: 0, life: 2 }); this.floats.push({ x: e.x, y: e.y - 40, s: 'CHASHMA GELA!', c: '#FFF6E0', life: 1, sz: 22 }); break;
        case 'pop': this.floats.push({ x: e.x, y: e.y, s: e.s, c: e.c, life: 1.2, sz: 30 }); break;
        case 'bubble': this.bubbles.push({ x: e.x, y: e.y, s: e.s, life: 1.3 }); break;
        case 'special': this.banner = { s: e.name.toUpperCase() + '!', sub: CHARS[App.snap && App.snap.p[e.p] ? App.snap.p[e.p].id : 'kohli'] ? '' : '', t: 1.4, c: e.p === 0 ? '#F5A300' : '#ff6b6b', special: true }; this.flash = 0.25; this.shake = 6; break;
        case 'say': this.tickerQ.push(e.s); break;
        case 'meme': { const line = Meme.fire(e.id, e.id === 'wicket' || e.id === 'start' || e.id === 'last10'); if (line) this.meme = { s: line, t: 2.2 }; break; }
        case 'snd': Snd.play(e.n); break;
        case 'warn': this.warn = { k: e.ev, t: 3 }; break;
        case 'call': this.call = 2.6; Snd.play('ring'); break;
        case 'shock': this.shake = 16; this.parts.push({ x: 0, y: GY, life: 0.6, ml: 0.6, k: 'ring' }); break;
        case 'go': this.intro = { s: 'DHULAI!', t: 0.9 }; Snd.play('go'); break;
        case 'round': this.intro = { s: 'ROUND ' + e.n, t: 2.4, round: true }; break;
        case 'roundEnd': this.endInfo = { w: e.w, r: e.r, t: 2.8 }; break;
        case 'meter': this.floats.push({ x: 500, y: 300, s: 'Meter not full yet', c: '#aab6dc', life: 0.7, sz: 20 }); break;
      }
    }
  },
  update(dt) {
    this.t += dt;
    for (const p of this.parts) { p.life -= dt; if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.k === 'dust' ? 300 : 900) * dt; } }
    this.parts = this.parts.filter(p => p.life > 0);
    for (const f of this.floats) { f.life -= dt; f.y -= 60 * dt; } this.floats = this.floats.filter(f => f.life > 0);
    for (const b of this.bubbles) { b.life -= dt; b.y -= 20 * dt; } this.bubbles = this.bubbles.filter(b => b.life > 0);
    for (const s of this.shades) { s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 1400 * dt; s.r += dt * 12; if (s.y > GY) { s.y = GY; s.vy *= -0.3; s.vx *= 0.6; } } this.shades = this.shades.filter(s => s.life > 0);
    this.shake *= Math.pow(0.002, dt); if (this.shake < 0.3) this.shake = 0;
    if (this.flash > 0) this.flash -= dt; if (this.crowd > 0) this.crowd -= dt; if (this.call > 0) this.call -= dt;
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }
    if (this.meme) { this.meme.t -= dt; if (this.meme.t <= 0) this.meme = null; }
    if (this.intro) { this.intro.t -= dt; if (this.intro.t <= 0) this.intro = null; }
    if (this.endInfo) { this.endInfo.t -= dt; if (this.endInfo.t <= 0) this.endInfo = null; }
    if (this.warn) { this.warn.t -= dt; if (this.warn.t <= 0) this.warn = null; }
    if (this.ticker) { this.ticker.t -= dt; if (this.ticker.t <= 0) this.ticker = null; }
    if (!this.ticker && this.tickerQ.length) { const s = this.tickerQ.shift(); if (this.tickerQ.length > 2) this.tickerQ.splice(0, this.tickerQ.length - 2); this.ticker = { s, t: 2.6 }; }
  },
  draw(s, me, labels) {
    const arena = s ? s.ar : App.arena;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#0b1430'; ctx.fillRect(0, 0, cv.width, cv.height);
    const sx = this.shake ? rnd(-1, 1) * this.shake : 0, sy = this.shake ? rnd(-1, 1) * this.shake : 0;
    ctx.drawImage(this.getBg(arena), sx * this.sc, sy * this.sc);
    this.world(sx, sy);
    drawArenaDyn(ctx, arena, s, this);
    if (s) {
      for (const it of s.it) drawItem(ctx, it, this.t);
      const order = s.p.map((p, i) => i);
      drawShadow(ctx, s.v.x, s.v.st === 'gone' ? -1 : s.v.y);
      for (const i of order) drawShadow(ctx, s.p[i].x, s.p[i].y);
      drawVictim(ctx, s.v, this.t, s);
      for (const i of order) drawCric(ctx, s.p[i], this.t, i === me, i);
      for (const p of s.pr) drawProj(ctx, p);
    } else {
      drawShadow(ctx, 640, GY);
      drawVictim(ctx, { x: 640, y: GY, rot: 0, st: 'idle', h: 100, gl: true, br: [], pl: 0, sp: 0, cm: 0, fl: 0, sq: 0, face: 'cool', dir: -1 }, this.t, null);
    }
    for (const sh of this.shades) drawShades(ctx, sh.x, sh.y, sh.r, 1.2);
    for (const p of this.parts) {
      ctx.globalAlpha = clamp(p.life / p.ml, 0, 1);
      if (p.k === 'ring') { const k = 1 - p.life / p.ml; ctx.strokeStyle = '#F5A300'; ctx.lineWidth = 10 * (1 - k) + 2; ctx.beginPath(); ctx.ellipse(500, GY, 60 + k * 700, 20 + k * 120, 0, 0, 7); ctx.stroke(); }
      else if (p.k === 'star') drawStar(ctx, p.x, p.y, p.s, p.c);
      else { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    for (const b of this.bubbles) drawBubble(ctx, b.x, b.y, b.s, clamp(b.life * 3, 0, 1));
    for (const f of this.floats) { ctx.globalAlpha = clamp(f.life * 2, 0, 1); txt(ctx, f.s, f.x, f.y, f.sz, f.c, 'center', true); }
    ctx.globalAlpha = 1;
    if (s && s.dk) {
      ctx.fillStyle = 'rgba(2,4,12,.86)';
      ctx.beginPath(); ctx.rect(-this.ox - 20, -this.oy - 20, W + 2 * this.ox + 40, H + 2 * this.oy + 40);
      ctx.arc(s.v.x, s.v.y - 110, 150, 0, 7, true); ctx.fill('evenodd');
      txt(ctx, 'LIGHTS OUT · RUNS x2', 500, 140, 30, '#F5A300', 'center', true);
    }
    if (this.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${this.flash * 1.5})`; ctx.fillRect(-this.ox - 20, -this.oy - 20, W + 2 * this.ox + 40, H + 2 * this.oy + 40); }
    this.world(0, 0);
    if (s) drawHUD(ctx, s, me, labels, this);
    else drawAttract(ctx, this);
  },
};

/* --------------------------------------------------------- DRAW HELPERS */
function txt(g, s, x, y, size, col, align = 'center', stroke = false, font = "'Baloo 2', system-ui, sans-serif", weight = 800) {
  g.font = `${weight} ${size}px ${font}`; g.textAlign = align; g.textBaseline = 'middle';
  if (stroke) { g.lineJoin = 'round'; g.lineWidth = Math.max(3, size / 6); g.strokeStyle = 'rgba(10,14,30,.9)'; g.strokeText(s, x, y); }
  g.fillStyle = col; g.fillText(s, x, y);
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function drawStar(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr2 = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } g.closePath(); g.fill(); }
function drawShadow(g, x, y) { if (y < 0) return; const k = clamp(1 - (GY - y) / 500, 0.3, 1); g.fillStyle = `rgba(0,0,0,${0.28 * k})`; g.beginPath(); g.ellipse(x, GY + 4, 46 * k, 10 * k, 0, 0, 7); g.fill(); }
function drawShades(g, x, y, r, s) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.fillStyle = '#111'; rr(g, -26, -7, 22, 14, 5); g.fill(); rr(g, 4, -7, 22, 14, 5); g.fill(); g.fillRect(-6, -4, 12, 3); g.restore(); }
function head(g, img, x, y, r, flip, ring, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); if (flip) g.scale(-1, 1);
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.closePath();
  g.save(); g.clip();
  if (img && img.complete && img.naturalWidth) g.drawImage(img, -r, -r, 2 * r, 2 * r); else { g.fillStyle = '#c9946a'; g.fill(); }
  g.restore(); g.lineWidth = 4; g.strokeStyle = ring; g.stroke(); g.restore();
}
function drawBubble(g, x, y, s, a) {
  g.globalAlpha = a; g.font = "800 20px 'Baloo 2', sans-serif"; const w = g.measureText(s).width + 26;
  g.fillStyle = '#FFF6E0'; rr(g, x - w / 2, y - 20, w, 40, 14); g.fill(); g.beginPath(); g.moveTo(x - 8, y + 19); g.lineTo(x, y + 34); g.lineTo(x + 8, y + 19); g.fill();
  txt(g, s, x, y + 1, 20, '#412402'); g.globalAlpha = 1;
}

function drawCric(g, p, t, isMe, idx) {
  const C = CHARS[p.id]; if (!C) return;
  const f = p.f;
  g.save(); g.translate(p.x, p.y);
  let walk = p.st === 'walk' ? Math.sin(t * 14) : 0;
  let bob = p.st === 'idle' ? Math.sin(t * 3 + idx) * 2 : -Math.abs(walk) * 4;
  let bodyRot = 0, batA = 1.25, armF = 0, armUp = 0, spin = null, pose = false, shades = false, dance = 0;
  const an = p.an;
  if (p.st === 'light') { armF = Math.sin(clamp(an, 0, 1) * Math.PI); bodyRot = armF * 0.12; }
  if (p.st === 'heavy') {
    if (p.id === 'bumrah') { batA = 1.25; armUp = an < 0.55 ? -an * 8 : -4.4 + (an - 0.55) * 6; }
    else if (an < 0.45) batA = 1.25 - (an / 0.45) * 3.6; else if (an < 0.62) batA = -2.35 + ((an - 0.45) / 0.17) * 3.4; else batA = 1.05 + (an - 0.62) * 1.2;
    bodyRot = an < 0.45 ? -0.12 : 0.14;
  }
  if (p.st === 'special') {
    const st = p.spt;
    switch (p.sp) {
      case 'gambhir': armF = Math.abs(Math.sin(st * 24)); bodyRot = 0.1; break;
      case 'kohli': pose = true; armUp = 1; bob -= Math.abs(Math.sin(st * 20)) * 8; break;
      case 'dhoni': spin = st * 26; break;
      case 'rohit': if (st < 0.5) batA = 1.25 - (st / 0.5) * 3.6; else batA = -2.35 + Math.min(1, (st - 0.5) / 0.12) * 3.6; bodyRot = st < 0.5 ? -0.15 : 0.2; break;
      case 'bumrah': armUp = -st * 20; break;
      case 'hardik': if (st < 0.8) { shades = true; pose = true; } else { batA = -2.3 + Math.min(1, (st - 0.8) / 0.12) * 3.5; shades = true; } break;
      case 'bravo': dance = st; break;
    }
  }
  if (p.bf) { g.globalAlpha = 0.35 + 0.15 * Math.sin(t * 20); g.fillStyle = '#ff2a2a'; g.beginPath(); g.ellipse(0, -110, 70, 130, 0, 0, 7); g.fill(); g.globalAlpha = 1; }
  if (dance) { bodyRot = Math.sin(dance * 13) * 0.25; bob -= Math.abs(Math.sin(dance * 13)) * 12; }
  g.scale(f, 1);
  // legs
  g.lineCap = 'round'; g.strokeStyle = C.pants; g.lineWidth = 17;
  const legA = walk * 0.5 + (dance ? Math.sin(dance * 13) * 0.4 : 0);
  for (const [dx, a] of [[-10, legA], [10, -legA]]) {
    g.beginPath(); g.moveTo(dx, -64 + bob); g.lineTo(dx + Math.sin(a) * 58, -6); g.stroke();
    g.fillStyle = '#222'; g.beginPath(); g.ellipse(dx + Math.sin(a) * 58 + 6, -4, 13, 6, 0, 0, 7); g.fill();
  }
  g.translate(0, bob); g.rotate(bodyRot);
  // torso
  g.fillStyle = C.jersey; rr(g, -28, -146, 56, 86, 16); g.fill();
  g.fillStyle = C.trim; g.fillRect(-28, -100, 56, 6); g.beginPath(); g.moveTo(-12, -146); g.lineTo(0, -132); g.lineTo(12, -146); g.closePath(); g.fill();
  // back arm with bat
  const sh = { x: 6, y: -130 };
  g.strokeStyle = '#c58b5c'; g.lineWidth = 12;
  if (spin !== null) {
    g.beginPath(); g.moveTo(sh.x, sh.y); g.lineTo(sh.x + 4, sh.y - 60); g.stroke();
    g.save(); g.translate(sh.x + 4, sh.y - 66); g.rotate(spin); drawBat(g, 0, 0, 0, 1); g.rotate(Math.PI); drawBat(g, 0, 0, 0, 1); g.restore();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.beginPath(); g.ellipse(sh.x + 4, sh.y - 66, 110, 26, 0, 0, 7); g.stroke();
  } else if (pose) {
    g.beginPath(); g.moveTo(sh.x, sh.y); g.lineTo(sh.x + 18, sh.y - 58); g.stroke();
    g.fillStyle = '#c58b5c'; g.beginPath(); g.arc(sh.x + 20, sh.y - 64, 10, 0, 7); g.fill();
    drawBat(g, -18, sh.y + 4, -0.9, 1);
  } else if (dance) {
    const a = Math.sin(dance * 13);
    g.beginPath(); g.moveTo(sh.x, sh.y); g.lineTo(sh.x + 30, sh.y - 40 - a * 20); g.stroke();
    g.beginPath(); g.moveTo(-sh.x, sh.y); g.lineTo(-sh.x - 30, sh.y - 40 + a * 20); g.stroke();
  } else if (armUp) {
    const a = armUp; const hx = sh.x + Math.cos(a - Math.PI / 2) * 52, hy = sh.y + Math.sin(a - Math.PI / 2) * 52;
    g.beginPath(); g.moveTo(sh.x, sh.y); g.lineTo(hx, hy); g.stroke();
    g.fillStyle = '#e8e2d0'; g.beginPath(); g.arc(hx, hy, 9, 0, 7); g.fill(); g.strokeStyle = '#c0392b'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy, 9, -0.6, 0.6); g.stroke();
  } else {
    const hx = sh.x + Math.cos(batA) * 40, hy = sh.y + Math.sin(batA) * 40;
    g.beginPath(); g.moveTo(sh.x, sh.y); g.lineTo(hx, hy); g.stroke();
    drawBat(g, hx, hy, batA, 1);
    if (p.st === 'heavy' && p.an > 0.42 && p.an < 0.75) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 6; g.beginPath(); g.arc(sh.x, sh.y, 120, -1.6, 1.2); g.stroke(); }
  }
  // front arm (punch)
  if (!pose && !dance) {
    g.strokeStyle = '#d29a6a'; g.lineWidth = 12;
    const ex = -4 + armF * 70, ey = -112 - armF * 8;
    g.beginPath(); g.moveTo(-6, -128); g.lineTo(ex, ey); g.stroke();
    g.fillStyle = '#d29a6a'; g.beginPath(); g.arc(ex, ey, armF > 0.3 ? 11 : 8, 0, 7); g.fill();
    if (armF > 0.6) { g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 3; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(ex - 30 - k * 8, ey - 10 + k * 10); g.lineTo(ex - 14, ey - 10 + k * 10); g.stroke(); } }
  }
  // head
  head(g, IMG[p.id], 0, -186, 42, false, C.trim, 0);
  if (shades) drawShades(g, 0, -196, 0, 1.25);
  g.restore();
  // marker above head
  const col = idx === 0 ? '#F5A300' : '#ff6b6b';
  g.fillStyle = col; g.beginPath(); g.moveTo(p.x - 9, p.y - 246 + bob); g.lineTo(p.x + 9, p.y - 246 + bob); g.lineTo(p.x, p.y - 234 + bob); g.closePath(); g.fill();
  if (isMe) txt(g, 'YOU', p.x, p.y - 260 + bob, 18, col, 'center', true);
}
function drawBat(g, x, y, a, s) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  g.fillStyle = '#3b2a1a'; rr(g, -4, -5, 30, 10, 4); g.fill();
  g.fillStyle = '#e9c98b'; rr(g, 24, -8, 74, 16, 6); g.fill();
  g.fillStyle = '#c9a265'; g.fillRect(28, 3, 66, 4);
  g.restore();
}

function drawVictim(g, v, t, s) {
  if (v.st === 'gone') return;
  const lying = (v.st === 'down' || v.st === 'ko') && v.y >= GY - 2;
  g.save(); g.translate(v.x, v.y);
  const dir = v.dir || 1;
  if (lying) { g.translate(-dir * 20, -26); g.rotate(-dir * Math.PI / 2 * 0.98); g.translate(0, 26); }
  else if (v.rot) { g.translate(0, -100); g.rotate(v.rot); g.translate(0, 100); }
  if (v.sq > 0) g.scale(1 + v.sq * 0.25, 1 - v.sq * 0.18);
  const tremble = (v.st === 'idle' || v.st === 'flee') ? Math.sin(t * 45) * 1.4 : 0;
  g.translate(tremble, 0);
  const kneel = v.st === 'beg', danceA = v.st === 'dance' ? Math.sin(t * 13) : 0;
  const run = v.st === 'flee' ? Math.sin(t * 16) : 0;
  const yo = kneel ? 34 : 0;
  // legs
  g.lineCap = 'round'; g.strokeStyle = '#2b3d66'; g.lineWidth = 18;
  if (kneel) {
    for (const dx of [-11, 11]) { g.beginPath(); g.moveTo(dx, -64 + yo); g.lineTo(dx + 4, -10); g.lineTo(dx - 26, -6); g.stroke(); }
  } else {
    const air = v.y < GY - 5 && !lying;
    const a = air ? Math.sin(t * 22) * 0.6 : run * 0.6 + danceA * 0.5;
    for (const [dx, aa] of [[-11, a], [11, -a]]) {
      g.beginPath(); g.moveTo(dx, -64); g.lineTo(dx + Math.sin(aa) * 58, -6); g.stroke();
      g.fillStyle = '#5a3a22'; g.beginPath(); g.ellipse(dx + Math.sin(aa) * 58 + 5, -4, 13, 6, 0, 0, 7); g.fill();
    }
  }
  g.translate(0, yo);
  // shirt
  g.fillStyle = '#dfe3ea'; rr(g, -30, -150, 60, 92, 16); g.fill();
  g.strokeStyle = '#b8bfcc'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -140); g.lineTo(0, -62); g.stroke();
  g.fillStyle = '#c4cad6'; g.beginPath(); g.moveTo(-16, -150); g.lineTo(0, -134); g.lineTo(16, -150); g.closePath(); g.fill();
  for (let k = 0; k < 4; k++) { g.fillStyle = '#9aa3b4'; g.beginPath(); g.arc(3, -126 + k * 18, 2.2, 0, 7); g.fill(); }
  if (v.st === 'ko' || v.st === 'down') { g.fillStyle = 'rgba(120,80,40,.25)'; g.beginPath(); g.ellipse(-8, -90, 18, 12, 0.4, 0, 7); g.fill(); }
  // arms
  g.strokeStyle = '#c8956a'; g.lineWidth = 12;
  let arms;
  const air = v.y < GY - 5;
  if (v.st === 'beg') arms = [[-30, -128, -6, -112], [30, -128, 6, -112]];
  else if (v.st === 'brave') arms = [[-30, -128, -70 * dir, -150], [30, -128, 52 * dir, -128]];
  else if (v.st === 'dance') arms = [[-30, -128, -50, -170 - danceA * 30], [30, -128, 50, -170 + danceA * 30]];
  else if (air || v.st === 'ko') { const a = Math.sin(t * 24); arms = [[-30, -128, -66, -170 + a * 25], [30, -128, 66, -170 - a * 25]]; }
  else if (v.st === 'flee') arms = [[-30, -128, -48 + run * 20, -96], [30, -128, 48 - run * 20, -96]];
  else arms = [[-30, -128, -10, -100], [30, -128, 10, -100]];
  for (const [a, b, c, d] of arms) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); g.fillStyle = '#c8956a'; g.beginPath(); g.arc(c, d, 8, 0, 7); g.fill(); }
  // head
  const hy = -196, r = 48;
  const img = v.face === 'cool' ? IMG.victim_cool : v.face === 'brave' ? IMG.victim_side : v.face === 'smile' ? IMG.victim_smile : IMG.victim;
  const wob = v.st === 'stun' ? Math.sin(t * 30) * 0.15 : 0;
  head(g, img, 0, hy, r, dir < 0, '#FFF6E0', wob);
  g.save(); g.translate(0, hy); g.rotate(wob);
  g.beginPath(); g.arc(0, 0, r - 2, 0, 7); g.clip();
  for (const b of (v.br || [])) { g.fillStyle = 'rgba(110,40,140,.32)'; g.beginPath(); g.arc(Math.cos(b.a) * b.d * r, Math.sin(b.a) * b.d * r + 6, b.r * r, 0, 7); g.fill(); }
  if (v.fl) { g.fillStyle = 'rgba(255,40,40,.42)'; g.fillRect(-r, -r, 2 * r, 2 * r); }
  if (v.cm) { g.strokeStyle = 'rgba(160,40,20,.85)'; g.lineWidth = 3; g.beginPath(); g.ellipse(-4, -26, 11, 17, 0.3, 0, 7); g.stroke(); g.beginPath(); g.moveTo(-10, -30); g.lineTo(2, -22); g.stroke(); }
  if (v.sp) { g.fillStyle = '#d9a441'; g.beginPath(); g.arc(-8, 2, 26, 0, 7); g.fill(); g.fillStyle = '#b77d2a'; g.beginPath(); g.arc(-14, -4, 9, 0, 7); g.arc(4, 10, 7, 0, 7); g.fill(); g.fillStyle = '#3f8f3a'; g.beginPath(); g.arc(10, -8, 6, 0, 7); g.fill(); }
  g.restore();
  for (let k = 0; k < (v.pl || 0); k++) { const px = [-26, 22, -8, 30][k], py = hy + [-22, -30, 24, 10][k]; g.save(); g.translate(px, py); g.rotate(0.6 * (k % 2 ? 1 : -1)); g.fillStyle = '#f0d9a8'; g.fillRect(-14, -5, 28, 10); g.rotate(1.5); g.fillRect(-14, -5, 28, 10); g.restore(); }
  if (v.st === 'ko') { for (const ex of [-12, 12]) { g.strokeStyle = '#111'; g.lineWidth = 4; g.beginPath(); g.moveTo(ex - 7, hy - 15); g.lineTo(ex + 7, hy - 1); g.moveTo(ex + 7, hy - 15); g.lineTo(ex - 7, hy - 1); g.stroke(); } }
  if (v.st === 'beg') { g.fillStyle = '#7fc4ff'; for (const ex of [-14, 14]) { const yy = ((t * 120 + ex * 3) % 60); g.beginPath(); g.arc(ex, hy + yy, 4, 0, 7); g.fill(); } }
  g.restore();
  // stars
  if (v.st === 'ko' || v.st === 'stun' || v.st === 'down') {
    const cx = lying ? v.x - dir * 170 : v.x, cy = lying ? GY - 40 : v.y - 250;
    for (let k = 0; k < 4; k++) { const a = t * 5 + k * Math.PI / 2; drawStar(g, cx + Math.cos(a) * 46, cy + Math.sin(a) * 12, 9, '#F5A300'); }
  }
  if (s && v.st !== 'ko' && !lying) {
    const bx = v.x - 50, by = v.y - 268 - (v.st === 'beg' ? -34 : 0);
    g.fillStyle = 'rgba(10,14,30,.7)'; rr(g, bx - 2, by - 2, 104, 12, 5); g.fill();
    g.fillStyle = v.h > 50 ? '#5DCAA5' : v.h > 25 ? '#F5A300' : '#E24B4A'; rr(g, bx, by, Math.max(4, v.h), 8, 4); g.fill();
    txt(g, App.vname.toUpperCase(), v.x, by - 14, 16, '#FFF6E0', 'center', true);
  }
  if (v.free) txt(g, 'FREE HIT', v.x, v.y - 310, 20, '#F5A300', 'center', true);
}
function drawItem(g, it, t) {
  const y = GY - 22 + Math.sin(t * 5 + it.x) * 5;
  if (it.t > 8 && Math.floor(t * 8) % 2) return;
  g.fillStyle = 'rgba(245,163,0,.25)'; g.beginPath(); g.arc(it.x, y, 30, 0, 7); g.fill();
  if (it.k === 'vada') drawVada(g, it.x, y, 0); else drawChappal(g, it.x, y, 0);
}
function drawVada(g, x, y, r) { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = '#e6b35a'; g.beginPath(); g.ellipse(0, -6, 22, 11, 0, Math.PI, 0); g.fill(); g.fillStyle = '#c98a2b'; g.beginPath(); g.ellipse(0, 0, 20, 7, 0, 0, 7); g.fill(); g.fillStyle = '#3a7d2c'; g.fillRect(-16, -2, 32, 3); g.fillStyle = '#e6b35a'; g.beginPath(); g.ellipse(0, 6, 22, 9, 0, 0, Math.PI); g.fill(); g.restore(); }
function drawChappal(g, x, y, r) { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = '#8b4a1f'; g.beginPath(); g.ellipse(0, 0, 26, 11, 0, 0, 7); g.fill(); g.strokeStyle = '#d98b3a'; g.lineWidth = 4; g.beginPath(); g.arc(-4, -2, 9, Math.PI, 0); g.stroke(); g.fillStyle = '#e0b04a'; g.beginPath(); g.arc(8, -2, 3, 0, 7); g.fill(); g.restore(); }
function drawProj(g, p) {
  if (p.k === 'vada') return drawVada(g, p.x, p.y, p.r);
  if (p.k === 'chappal') return drawChappal(g, p.x, p.y, p.r);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 8; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - (p.x > 500 ? -1 : 1) * 0, p.y); g.stroke();
  g.fillStyle = '#c0392b'; g.beginPath(); g.arc(p.x, p.y, 9, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, 9, p.r, p.r + 1.4); g.stroke();
}

/* --------------------------------------------------------------- ARENAS */
function seeded(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function drawArena(g, arena, x0, y0, x1, y1) {
  const w = x1 - x0, R1 = seeded(7);
  const sky = (stops) => { const gr = g.createLinearGradient(0, y0, 0, 420); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(x0, y0, w, 430 - y0); };
  if (arena === 'stadium') {
    sky([[0, '#060b1e'], [1, '#18275a']]);
    // stands
    g.fillStyle = '#121c44'; g.beginPath(); g.moveTo(x0, 200); g.lineTo(x1, 200); g.lineTo(x1, 380); g.lineTo(x0, 380); g.fill();
    g.fillStyle = '#0e173a'; g.fillRect(x0, 270, w, 6);
    const cols = ['#F5A300', '#E24B4A', '#5DCAA5', '#85B7EB', '#FFF6E0', '#ED93B1', '#1f5fd6'];
    for (let y = 214; y < 372; y += 11) for (let x = x0; x < x1; x += 11) { g.fillStyle = cols[Math.floor(R1() * cols.length)]; g.globalAlpha = 0.35 + R1() * 0.4; g.beginPath(); g.arc(x + R1() * 6, y + R1() * 4, 4, 0, 7); g.fill(); }
    g.globalAlpha = 1;
    // floodlights
    for (const fx of [x0 + 60, x1 - 60]) {
      g.fillStyle = '#2a3566'; g.fillRect(fx - 4, 40, 8, 170);
      g.fillStyle = '#fffbe6'; rr(g, fx - 40, 20, 80, 34, 4); g.fill();
      g.fillStyle = 'rgba(255,251,220,.08)'; g.beginPath(); g.moveTo(fx - 40, 54); g.lineTo(fx + 40, 54); g.lineTo(500 + (fx < 500 ? 200 : -200), 460); g.lineTo(500 + (fx < 500 ? -100 : 100), 460); g.fill();
    }
    // ad boards
    g.fillStyle = '#0b1430'; g.fillRect(x0, 380, w, 34);
    let ax = x0 + 10, k = 0; g.font = "800 16px 'Baloo 2',sans-serif";
    while (ax < x1) { const s = ADS[k++ % ADS.length]; const tw = g.measureText(s).width + 40; g.fillStyle = k % 2 ? '#C8102E' : '#F5A300'; g.fillRect(ax, 384, tw - 8, 26); txt(g, s, ax + (tw - 8) / 2, 398, 16, k % 2 ? '#FFF6E0' : '#3a2300'); ax += tw; }
    // field
    const gr = g.createLinearGradient(0, 414, 0, y1); gr.addColorStop(0, '#2f8f3d'); gr.addColorStop(1, '#1f6a2b'); g.fillStyle = gr; g.fillRect(x0, 414, w, y1 - 414);
    for (let x = x0; x < x1; x += 80) { g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(x, 414, 40, y1 - 414); }
    g.fillStyle = '#c9b27a'; g.beginPath(); g.moveTo(330, 430); g.lineTo(670, 430); g.lineTo(720, y1); g.lineTo(280, y1); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3; g.beginPath(); g.moveTo(320, 470); g.lineTo(680, 470); g.stroke();
  } else if (arena === 'platform') {
    sky([[0, '#4b2a7a'], [0.6, '#e2654a'], [1, '#f6a55a']]);
    g.fillStyle = 'rgba(255,200,120,.9)'; g.beginPath(); g.arc(780, 250, 46, 0, 7); g.fill();
    // skyline
    g.fillStyle = '#2c1d4a'; let x = x0; while (x < x1) { const bw = 40 + R1() * 70, bh = 60 + R1() * 150; g.fillRect(x, 300 - bh, bw, bh + 10); for (let wy = 300 - bh + 10; wy < 300; wy += 16) for (let wx = x + 6; wx < x + bw - 8; wx += 14) { if (R1() < 0.35) { g.fillStyle = '#ffd27a'; g.fillRect(wx, wy, 6, 8); g.fillStyle = '#2c1d4a'; } } x += bw + 4; }
    // wires
    g.strokeStyle = '#1a1030'; g.lineWidth = 2; for (const wy of [150, 165]) { g.beginPath(); g.moveTo(x0, wy); g.quadraticCurveTo(500, wy + 25, x1, wy); g.stroke(); }
    // track
    g.fillStyle = '#5b5046'; g.fillRect(x0, 300, w, 92); g.fillStyle = '#3d342c'; for (let tx = x0; tx < x1; tx += 26) g.fillRect(tx, 352, 14, 30);
    g.fillStyle = '#9aa0a8'; g.fillRect(x0, 356, w, 5); g.fillRect(x0, 376, w, 5);
    // platform
    g.fillStyle = '#8d8a84'; g.fillRect(x0, 392, w, y1 - 392); g.fillStyle = '#F5C400'; g.fillRect(x0, 392, w, 8);
    for (let tx = x0; tx < x1; tx += 60) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(tx, 400, 2, y1 - 400); }
    // roof + pillars
    g.fillStyle = '#2d5a3c'; g.fillRect(x0, y0, w, 84 - y0); g.fillStyle = '#1e3f2a'; for (let px = x0 + 40; px < x1; px += 70) { g.beginPath(); g.moveTo(px, 84); g.lineTo(px + 35, 104); g.lineTo(px + 70, 84); g.fill(); }
    for (const px of [120, 880]) { g.fillStyle = '#2d5a3c'; g.fillRect(px - 8, 84, 16, 310); }
    // station board
    g.fillStyle = '#F5C400'; rr(g, 150, 90, 190, 48, 4); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 3; g.stroke();
    txt(g, 'धुलाई रोड', 245, 104, 16, '#111', 'center', false, "'Rozha One',serif", 400); txt(g, 'DHULAI ROAD', 245, 126, 16, '#111');
    // chai stall
    g.fillStyle = '#7a3b1e'; g.fillRect(x1 - 150, 300, 130, 96); g.fillStyle = '#C8102E'; g.fillRect(x1 - 160, 290, 150, 18); txt(g, 'CUTTING CHAI ₹10', x1 - 85, 299, 13, '#FFF6E0');
    g.fillStyle = '#c0c0c0'; for (let k = 0; k < 4; k++) g.fillRect(x1 - 140 + k * 26, 330, 12, 16);
  } else if (arena === 'wada') {
    sky([[0, '#8fc7e8'], [1, '#f6dcae']]);
    // walls
    g.fillStyle = '#c48a52'; g.fillRect(x0, 110, w, 300);
    for (let y = 120; y < 400; y += 24) for (let x2 = x0 + ((y / 24) % 2) * 20; x2 < x1; x2 += 40) { g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(x2, y, 38, 22); }
    g.fillStyle = '#4a2a14'; g.fillRect(x0, 104, w, 14); g.fillRect(x0, 236, w, 12);
    for (let px = x0 + 30; px < x1; px += 150) {
      g.fillStyle = '#4a2a14'; g.fillRect(px, 110, 14, 300);
      g.fillStyle = '#2a1a10'; rr(g, px + 40, 140, 60, 84, 30); g.fill(); g.strokeStyle = '#8a5a2a'; g.lineWidth = 4; g.stroke();
      g.strokeStyle = '#6a3a1a'; g.lineWidth = 3; for (let bx = px + 30; bx < px + 120; bx += 12) { g.beginPath(); g.moveTo(bx, 248); g.lineTo(bx, 290); g.stroke(); }
      g.fillStyle = '#6a3a1a'; g.fillRect(px + 24, 244, 100, 6); g.fillRect(px + 24, 288, 100, 6);
    }
    // tulsi vrindavan
    g.fillStyle = '#e9e1cf'; rr(g, 460, 330, 80, 70, 6); g.fill(); g.fillStyle = '#C8102E'; g.fillRect(470, 346, 60, 6);
    g.fillStyle = '#2f7d32'; for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(478 + k * 7, 318 - (k % 3) * 8, 10, 16, 0, 0, 7); g.fill(); }
    // scooter
    g.fillStyle = '#3d8fd1'; rr(g, x0 + 60, 352, 90, 34, 14); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(x0 + 75, 392, 13, 0, 7); g.arc(x0 + 135, 392, 13, 0, 7); g.fill();
    // floor
    g.fillStyle = '#b58a5a'; g.fillRect(x0, 400, w, y1 - 400);
    for (let y = 400; y < y1; y += 30) for (let x2 = x0; x2 < x1; x2 += 60) { g.strokeStyle = 'rgba(80,50,20,.25)'; g.lineWidth = 1; g.strokeRect(x2 + ((y / 30) % 2) * 30, y, 60, 30); }
    // rangoli
    g.save(); g.translate(500, 495); g.scale(1, 0.35); const rc = ['#C8102E', '#F5A300', '#2E8B3A', '#1f5fd6', '#fff']; for (let k = 5; k > 0; k--) { g.fillStyle = rc[k - 1]; g.beginPath(); for (let a = 0; a < 16; a++) { const ang = a * Math.PI / 8, rad = k * 18 + (a % 2 ? 8 : 0); g.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad); } g.fill(); } g.restore();
  } else if (arena === 'ghat') {
    sky([[0, '#7ec3ea'], [0.7, '#fbd9b0'], [1, '#ffe7c2']]);
    g.fillStyle = 'rgba(255,240,200,.9)'; g.beginPath(); g.arc(220, 190, 40, 0, 7); g.fill();
    g.fillStyle = '#6f8fa8'; g.beginPath(); g.moveTo(x0, 280); for (let x2 = x0; x2 <= x1; x2 += 60) g.lineTo(x2, 220 + Math.sin(x2 / 90) * 40 + R1() * 20); g.lineTo(x1, 300); g.lineTo(x0, 300); g.fill();
    g.fillStyle = '#4f7a5c'; g.beginPath(); g.moveTo(x0, 300); for (let x2 = x0; x2 <= x1; x2 += 40) g.lineTo(x2, 262 + Math.sin(x2 / 60 + 2) * 18); g.lineTo(x1, 310); g.lineTo(x0, 310); g.fill();
    // temples
    for (const [tx, s] of [[640, 1], [780, 0.7], [330, 0.8]]) { g.fillStyle = '#d8c3a0'; g.fillRect(tx - 34 * s, 300 - 50 * s, 68 * s, 50 * s); g.beginPath(); g.moveTo(tx - 28 * s, 300 - 50 * s); g.quadraticCurveTo(tx, 300 - 150 * s, tx + 28 * s, 300 - 50 * s); g.fill(); g.fillStyle = '#C8102E'; g.beginPath(); g.moveTo(tx, 300 - 140 * s); g.lineTo(tx + 22 * s, 300 - 130 * s); g.lineTo(tx, 300 - 122 * s); g.fill(); g.fillStyle = '#2a1a10'; rr(g, tx - 10 * s, 300 - 32 * s, 20 * s, 32 * s, 8 * s); g.fill(); }
    // river
    g.fillStyle = '#3f86b5'; g.fillRect(x0, 300, w, 56);
    // steps
    for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#9a948a' : '#aaa499'; g.fillRect(x0, 356 + k * 12, w, 12); }
    // ground
    g.fillStyle = '#b49a6a'; g.fillRect(x0, 404, w, y1 - 404); g.fillStyle = '#7fae4a'; g.fillRect(x0, 404, w, 8);
    for (let k = 0; k < 60; k++) { g.fillStyle = 'rgba(80,60,30,.25)'; g.beginPath(); g.arc(x0 + R1() * w, 420 + R1() * (y1 - 420), 2 + R1() * 3, 0, 7); g.fill(); }
    // grape crates & onion sacks
    for (const [cx2, k] of [[x0 + 40, 0], [x0 + 95, 1], [x1 - 70, 0]]) { if (k) { g.fillStyle = '#c9a46a'; g.beginPath(); g.ellipse(cx2, 392, 26, 30, 0, 0, 7); g.fill(); g.fillStyle = '#8e3b6e'; g.beginPath(); g.arc(cx2, 374, 7, 0, 7); g.fill(); } else { g.fillStyle = '#8a5a2a'; g.fillRect(cx2 - 30, 370, 60, 40); g.fillStyle = '#6c2b6b'; for (let j = 0; j < 8; j++) { g.beginPath(); g.arc(cx2 - 22 + j * 6.5, 370, 6, 0, 7); g.fill(); } } }
  }
}
function drawArenaDyn(g, arena, s, R) {
  const t = R.t;
  if (arena === 'stadium') {
    // scoreboard
    g.fillStyle = '#05080f'; rr(g, 380, 104, 240, 74, 6); g.fill(); g.strokeStyle = '#F5A300'; g.lineWidth = 3; g.stroke();
    if (s && s.p.length) {
      const a = s.p[0].r, b = s.p[1] ? s.p[1].r : 0;
      txt(g, 'DPL', 500, 120, 14, '#F5A300', 'center', false, 'ui-monospace,Menlo,monospace', 700);
      txt(g, s.p[1] ? `${a}  -  ${b}` : `${a}`, 500, 152, 30, '#ffdf6b', 'center', false, 'ui-monospace,Menlo,monospace', 700);
    } else { txt(g, 'DHULAI', 500, 128, 22, '#ffdf6b', 'center', false, 'ui-monospace,Menlo,monospace', 700); txt(g, 'TONIGHT', 500, 156, 18, '#ffdf6b', 'center', false, 'ui-monospace,Menlo,monospace', 700); }
    if (R.crowd > 0) for (let k = 0; k < 14; k++) { g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(rnd(-R.ox, W + R.ox), rnd(210, 370), rnd(2, 4), 0, 7); g.fill(); }
  } else if (arena === 'platform') {
    // indicator board
    g.fillStyle = '#0a0a0a'; rr(g, 660, 90, 200, 44, 4); g.fill();
    const e = s && s.ev;
    const msg = e && e.k === 'train' ? (e.w > 0 ? `FAST LOCAL  ${Math.ceil(e.w)}` : 'FAST LOCAL  ARRIVING') : 'SLOW  CSMT  4 MIN';
    txt(g, msg, 760, 112, 16, '#ff9a1a', 'center', false, 'ui-monospace,Menlo,monospace', 700);
    if (e && e.k === 'train' && e.w <= 0) drawTrain(g, e.x, s, t);
  } else if (arena === 'wada') {
    const e = s && s.ev;
    if (e && e.k === 'paati') {
      const by = e.w > 0 ? -200 : Math.min(GY - 330, -200 + (e.t / 0.45) * (GY - 130));
      const bx = e.w > 0 ? s.v.x : (e.x || s.v.x);
      g.save(); g.translate(bx, by); g.rotate(e.w > 0 ? 0 : Math.sin(t * 3) * 0.04);
      g.fillStyle = '#fffdf2'; rr(g, -130, -50, 260, 100, 6); g.fill(); g.strokeStyle = '#C8102E'; g.lineWidth = 5; g.stroke();
      g.fillStyle = '#5a3a1a'; g.fillRect(-4, -90, 8, 40);
      wrapText(g, e.tx || 'सूचना', 0, 0, 236, 17, '#7a0a1c');
      g.restore();
    }
  } else if (arena === 'ghat') {
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2;
    for (let k = 0; k < 8; k++) { const x = ((k * 137 + t * 30) % (W + 2 * R.ox)) - R.ox; g.beginPath(); g.moveTo(x, 318 + (k % 3) * 12); g.lineTo(x + 40, 318 + (k % 3) * 12); g.stroke(); }
    const e = s && s.ev;
    if (e && e.k === 'dhol') for (const dx of [70, 930]) drawDhol(g, dx, GY, t);
  }
}
function wrapText(g, s, x, y, maxW, size, col) {
  g.font = `700 ${size}px 'Baloo 2', sans-serif`; const words = s.split(' '); const lines = []; let line = '';
  for (const w2 of words) { const tl = line ? line + ' ' + w2 : w2; if (g.measureText(tl).width > maxW && line) { lines.push(line); line = w2; } else line = tl; }
  lines.push(line); const lh = size * 1.25, sy = y - (lines.length - 1) * lh / 2;
  lines.forEach((l, i) => txt(g, l, x, sy + i * lh, size, col, 'center', false, "'Baloo 2', sans-serif", 700));
}
function drawTrain(g, fx, s, t) {
  const len = 1500, top = 230;
  for (let c = 0; c < 5; c++) {
    const x = fx - c * 300 - 290; if (x > W + 400 || x + 290 < -400) continue;
    g.fillStyle = '#e8e2d4'; rr(g, x, top, 290, 130, 10); g.fill();
    g.fillStyle = '#7a1e3a'; g.fillRect(x, top + 70, 290, 18); g.fillStyle = '#F5C400'; g.fillRect(x, top + 88, 290, 6);
    g.fillStyle = '#26324f'; for (let k = 0; k < 5; k++) g.fillRect(x + 20 + k * 54, top + 18, 36, 34);
    g.fillStyle = '#1a1a1a'; g.fillRect(x + 120, top + 14, 48, 116);
    g.fillStyle = '#333'; g.beginPath(); g.arc(x + 40, top + 132, 14, 0, 7); g.arc(x + 250, top + 132, 14, 0, 7); g.fill();
    if (c === 0) { g.fillStyle = '#ffe9a0'; g.beginPath(); g.arc(x + 282, top + 30, 9, 0, 7); g.fill(); }
    if (c === 0 && s && s.v.st === 'gone') { head(g, IMG.victim, x + 144, top + 52, 26, false, '#FFF6E0', Math.sin(t * 20) * 0.2); g.strokeStyle = '#c8956a'; g.lineWidth = 8; g.beginPath(); g.moveTo(x + 160, top + 70); g.lineTo(x + 190, top + 40 + Math.sin(t * 25) * 10); g.stroke(); txt(g, 'VACHVA!', x + 150, top - 16, 22, '#FFF6E0', 'center', true); }
  }
  g.fillStyle = 'rgba(255,255,255,.25)'; for (let k = 0; k < 6; k++) g.fillRect(fx - len - 100 - k * 40, top + 40 + k * 14, 80, 3);
}
function drawDhol(g, x, y, t) {
  const b = Math.abs(Math.sin(t * 9));
  g.save(); g.translate(x, y);
  g.fillStyle = '#fff'; rr(g, -18, -130, 36, 70, 10); g.fill(); g.fillStyle = '#ff7a1a'; g.fillRect(-18, -130, 36, 10);
  g.strokeStyle = '#2b2b2b'; g.lineWidth = 12; g.beginPath(); g.moveTo(-8, -62); g.lineTo(-10, -4); g.moveTo(8, -62); g.lineTo(10, -4); g.stroke();
  g.fillStyle = '#c58b5c'; g.beginPath(); g.arc(0, -150, 20, 0, 7); g.fill(); g.fillStyle = '#ff7a1a'; g.fillRect(-20, -172, 40, 10);
  g.fillStyle = '#a0522d'; g.beginPath(); g.ellipse(0, -84, 34, 22, 0, 0, 7); g.fill(); g.fillStyle = '#e8d6b0'; g.beginPath(); g.ellipse(-34, -84, 6, 22, 0, 0, 7); g.ellipse(34, -84, 6, 22, 0, 0, 7); g.fill();
  g.strokeStyle = '#5a3a1a'; g.lineWidth = 4; g.beginPath(); g.moveTo(20, -110); g.lineTo(44, -100 - b * 20); g.stroke();
  g.restore();
}

/* ------------------------------------------------------------------ HUD */
function drawHUD(g, s, me, labels, R) {
  const L = -R.ox + 14, Rr = W + R.ox - 14, T = -R.oy + 10;
  const panel = (i, right) => {
    const p = s.p[i]; if (!p) return; const C = CHARS[p.id], col = i === 0 ? '#F5A300' : '#ff6b6b';
    const x = right ? Rr - 250 : L;
    g.fillStyle = 'rgba(10,16,40,.78)'; rr(g, x, T, 250, 66, 12); g.fill();
    head(g, IMG[p.id], right ? x + 218 : x + 32, T + 33, 24, false, col);
    const tx = right ? x + 184 : x + 66, al = right ? 'right' : 'left';
    txt(g, (labels[i] || '') + ' · ' + C.short, tx, T + 16, 15, '#aab6dc', al);
    txt(g, String(p.r), tx, T + 40, 30, col, al, false, 'ui-monospace,Menlo,monospace', 800);
    const mx = right ? x + 14 : x + 120, mw = 112;
    g.fillStyle = '#0b1430'; rr(g, mx, T + 50, mw, 9, 4); g.fill();
    g.fillStyle = p.m >= 100 ? (Math.floor(R.t * 8) % 2 ? '#fff' : col) : col; rr(g, mx, T + 50, Math.max(4, mw * p.m / 100), 9, 4); g.fill();
    if (p.m >= 100) txt(g, 'SPECIAL READY', mx + mw / 2, T + 78, 13, col, 'center', true);
    if (p.cb >= 3) txt(g, `${p.cb} HIT COMBO`, right ? Rr - 125 : L + 125, T + 98, 20, '#FFF6E0', 'center', true);
    if (s.w && s.nr > 1) for (let k = 0; k < Math.ceil(s.nr / 2); k++) { g.fillStyle = k < s.w[i] ? col : 'rgba(255,255,255,.2)'; g.beginPath(); g.arc(right ? x + 150 - k * 14 : x + 100 + k * 14, T + 16, 5, 0, 7); g.fill(); }
  };
  panel(0, false); if (s.p.length > 1) panel(1, true);
  // timer
  const tm = Math.ceil(s.tm), last = s.tm <= 10 && s.ph === 'play';
  g.fillStyle = 'rgba(10,16,40,.78)'; rr(g, 440, T, 120, 58, 12); g.fill();
  txt(g, `0:${String(tm).padStart(2, '0')}`, 500, T + 26, 32, last ? (Math.floor(R.t * 4) % 2 ? '#ff4d6d' : '#fff') : '#FFF6E0', 'center', false, 'ui-monospace,Menlo,monospace', 800);
  txt(g, s.nr > 1 ? `Round ${s.rd} of ${s.nr}` : ARENAS[s.ar].name, 500, T + 48, 12, '#aab6dc');
  if (last) txt(g, 'LAST OVER · RUNS x2', 500, T + 76, 18, '#ff4d6d', 'center', true);
  // warnings
  if (R.warn) {
    const k = R.warn.k, m = { train: 'FAST LOCAL APPROACHING!', paati: 'PUNERI PAATI INCOMING!', dhol: 'DHOL-TASHA PATHAK!', lights: 'FLOODLIGHTS FLICKERING...' }[k];
    if (Math.floor(R.t * 5) % 2) txt(g, '⚠ ' + m + ' ' + Math.ceil(R.warn.t), 500, 112, 24, '#F5A300', 'center', true);
  }
  // call gag
  if (R.call > 0) {
    const x = Rr - 210, y = 120 + Math.sin(R.t * 30) * 2;
    g.fillStyle = '#111'; rr(g, x, y, 200, 70, 14); g.fill(); g.strokeStyle = '#5DCAA5'; g.lineWidth = 2; g.stroke();
    txt(g, 'Aai calling…', x + 100, y + 24, 18, '#fff'); txt(g, 'Nobody is answering', x + 100, y + 50, 13, '#aab6dc');
  }
  // banners
  if (R.intro) {
    const k = R.intro;
    g.fillStyle = 'rgba(200,16,46,.92)'; g.fillRect(-R.ox, 220, W + 2 * R.ox, 90);
    txt(g, k.s, 500, 265, 64, '#FFF6E0', 'center', true, "'Rozha One', serif", 400);
  } else if (R.banner) {
    const b = R.banner, k = clamp((1.4 - b.t) * 6, 0, 1);
    g.save(); g.translate((1 - k) * -600, 0);
    g.fillStyle = 'rgba(5,8,20,.85)'; g.beginPath(); g.moveTo(-R.ox, 200); g.lineTo(W + R.ox, 180); g.lineTo(W + R.ox, 270); g.lineTo(-R.ox, 290); g.fill();
    txt(g, b.s, 500, 236, 50, b.c, 'center', true, "'Rozha One', serif", 400);
    if (b.sub) txt(g, b.sub, 500, 276, 18, '#FFF6E0');
    g.restore();
  }
  if (s.ph === 'end' && R.endInfo) {
    const e = R.endInfo; let m = 'Vishay sampla.';
    if (s.p.length > 1) m = e.w < 0 ? 'Tie! Prazz still lost.' : `${CHARS[s.p[e.w].id].short} wins the round!`;
    else m = `${s.p[0].r} runs off ${App.vname}!`;
    g.fillStyle = 'rgba(5,8,20,.85)'; g.fillRect(-R.ox, 200, W + 2 * R.ox, 100);
    txt(g, 'TIME!', 500, 228, 40, '#F5A300', 'center', true, "'Rozha One', serif", 400); txt(g, m, 500, 272, 24, '#FFF6E0');
  }
  // meme caption: classic white text with a heavy black outline
  if (R.meme) {
    const m = R.meme, pop = clamp((2.2 - m.t) * 8, 0, 1), sc = 0.6 + 0.4 * pop + (m.t < 0.3 ? 0 : Math.sin(R.t * 18) * 0.015);
    g.save(); g.globalAlpha = clamp(m.t * 3, 0, 1); g.translate(500, R.banner || R.intro ? 330 : 205); g.rotate(-0.03); g.scale(sc, sc);
    g.font = "800 40px 'Baloo 2', Impact, sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 40; while (g.measureText(m.s.toUpperCase()).width > 760 && size > 22) { size -= 2; g.font = `800 ${size}px 'Baloo 2', Impact, sans-serif`; }
    g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#000'; g.strokeText(m.s.toUpperCase(), 0, 0);
    g.fillStyle = '#fff'; g.fillText(m.s.toUpperCase(), 0, 0); g.restore();
  }
  // commentary ticker
  if (R.ticker) {
    const a = clamp(R.ticker.t * 3, 0, 1); g.globalAlpha = a;
    g.font = "700 18px 'Baloo 2', sans-serif"; const w = Math.min(560, g.measureText(R.ticker.s).width + 40);
    g.fillStyle = 'rgba(5,8,20,.82)'; rr(g, 500 - w / 2, H - 46, w, 34, 10); g.fill();
    txt(g, R.ticker.s, 500, H - 29, 18, '#FFF6E0', 'center', false, "'Baloo 2', sans-serif", 700);
    g.globalAlpha = 1;
  }
}
function drawAttract(g, R) {}

/* ---------------------------------------------------------------- INPUT */
const Input = {
  inp: newInput(), keys: new Set(), touch: { L: false, R: false },
  recompute() { let m = 0; if (this.keys.has('L') || this.touch.L) m |= B_L; if (this.keys.has('R') || this.touch.R) m |= B_R; if (m !== this.inp.m) { this.inp.m = m; Net.sendInput(); } },
  press(k) { this.inp[k]++; Net.sendInput(); },
  init() {
    const KM = { KeyA: 'L', ArrowLeft: 'L', KeyD: 'R', ArrowRight: 'R' }, KP = { KeyJ: 'a', KeyZ: 'a', KeyK: 'b', KeyX: 'b', KeyL: 's', Space: 's', KeyC: 's' };
    addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      if (KM[e.code]) { this.keys.add(KM[e.code]); this.recompute(); e.preventDefault(); }
      else if (KP[e.code] && !e.repeat && App.inMatch) { this.press(KP[e.code]); e.preventDefault(); }
      else if (e.code === 'Escape' && App.inMatch) App.togglePause();
    });
    addEventListener('keyup', e => { if (KM[e.code]) { this.keys.delete(KM[e.code]); this.recompute(); } });
    // Movement pad: one area for both arrows. A thumb can slide between them, and
    // keeps moving if it drifts off the pad, until it lifts.
    const pad = $('.pad-l'), tL = $('#tL'), tR = $('#tR'), held = new Map();
    const dirAt = (x, y) => { const el = document.elementFromPoint(x, y); return !el ? null : el.closest('#tL') ? 'L' : el.closest('#tR') ? 'R' : null; };
    const near = (x, y) => { const a = tL.getBoundingClientRect(), b = tR.getBoundingClientRect(); const d = r => Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)); return d(a) <= d(b) ? 'L' : 'R'; };
    const sync = () => {
      let L = false, Rr = false; for (const d of held.values()) { if (d === 'L') L = true; else if (d === 'R') Rr = true; }
      this.touch.L = L; this.touch.R = Rr; tL.classList.toggle('down', L); tR.classList.toggle('down', Rr); this.recompute();
    };
    pad.addEventListener('pointerdown', e => { e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) { } held.set(e.pointerId, dirAt(e.clientX, e.clientY) || near(e.clientX, e.clientY)); sync(); });
    pad.addEventListener('pointermove', e => { if (!held.has(e.pointerId)) return; const d = dirAt(e.clientX, e.clientY); if (d && d !== held.get(e.pointerId)) { held.set(e.pointerId, d); sync(); } });
    const lift = e => { if (held.delete(e.pointerId)) sync(); };
    pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift); pad.addEventListener('lostpointercapture', lift);
    const tap = (id, k) => {
      const el = $(id);
      el.addEventListener('pointerdown', e => { e.preventDefault(); this.press(k); el.classList.add('down'); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('down'), 140); });
    };
    tap('#tA', 'a'); tap('#tB', 'b'); tap('#tS', 's');
    for (const el of document.querySelectorAll('#ctl')) el.addEventListener('contextmenu', e => e.preventDefault());
    this.releaseAll = () => { held.clear(); this.keys.clear(); sync(); };
    addEventListener('blur', () => this.releaseAll());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.releaseAll(); });
  },
};

/* -------------------------------------------------------------- NETWORK */
const Net = {
  ws: null, role: null, code: null, lastIn: 0,
  url(code, role) { return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?room=${code}&role=${role}`; },
  connect(code, role) {
    this.close();
    return new Promise((res, rej) => {
      let ws; try { ws = new WebSocket(this.url(code, role)); } catch (e) { rej('net'); return; }
      this.ws = ws; this.role = role; this.code = code; let settled = false;
      const to = setTimeout(() => { if (!settled) { settled = true; rej('timeout'); try { ws.close(); } catch (e) { } } }, 7000);
      ws.onmessage = e => {
        let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (!settled) { if (m.t === 'ok') { settled = true; clearTimeout(to); res(); return; } if (m.t === 'err') { settled = true; clearTimeout(to); rej(m.m); return; } }
        App.onNet(m);
      };
      ws.onerror = () => { if (!settled) { settled = true; clearTimeout(to); rej('net'); } };
      ws.onclose = () => { if (!settled) { settled = true; clearTimeout(to); rej('net'); } else if (this.ws === ws) { this.ws = null; App.onNet({ t: 'closed' }); } };
    });
  },
  send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); },
  sendInput() { if (App.mode === 'friend' && this.role === 'guest' && App.inMatch) { this.send({ t: 'in', m: Input.inp.m, a: Input.inp.a, b: Input.inp.b, s: Input.inp.s }); this.lastIn = performance.now(); } },
  close() { if (this.ws) { const w = this.ws; this.ws = null; try { w.close(); } catch (e) { } } this.role = null; },
};

/* ------------------------------------------------------------------ APP */
const App = {
  mode: null, arena: 'stadium', diff: 1, rounds: 1, picks: [null, null], active: 0, sim: null, snap: null, netSnap: null, remote: newInput(),
  inMatch: false, paused: false, vname: 'Prazz', me: 0, peer: false, lastSend: 0, netFx: [], over: false, result: null,
  show(id) { document.querySelectorAll('.screen').forEach(s => { if (!s.classList.contains('modal')) s.classList.toggle('on', s.id === id); }); },
  modal(id, on) { $(id).classList.toggle('on', on); },
  toast(s, ms = 2200) { const t = $('#toast'); t.textContent = s; t.style.display = 'block'; clearTimeout(this._tt); this._tt = setTimeout(() => t.style.display = 'none', ms); },
  init() {
    try { Snd.muted = localStorage.getItem('dpl_mute') === '1'; } catch (e) { }
    this.syncName();
    $('#b-sound').textContent = 'Sound: ' + (Snd.muted ? 'off' : 'on');
    Meme.init(); $('#b-meme').textContent = 'Meme sounds: ' + (Meme.on ? 'on' : 'off');
    const on = (id, fn) => $(id).addEventListener('click', e => { e.preventDefault(); Snd.init(); Meme.unlock(); Snd.play('click'); Wake.on(); fn(e); });
    on('#b-start', () => { this.fullscreen(); const q = new URLSearchParams(location.search).get('room'); if (q) { this.show('s-room'); $('#join-code').value = q.toUpperCase(); this.join(); } else this.show('s-menu'); });
    on('#b-back-title', () => this.show('s-title'));
    on('#b-meme', () => { Meme.setOn(!Meme.on); $('#b-meme').textContent = 'Meme sounds: ' + (Meme.on ? 'on' : 'off'); if (Meme.on) Meme.fire('six', true); });
    on('#b-sound', () => { Snd.setMute(!Snd.muted); $('#b-sound').textContent = 'Sound: ' + (Snd.muted ? 'off' : 'on'); try { localStorage.setItem('dpl_mute', Snd.muted ? '1' : '0'); } catch (x) { } });
    on('#b-cpu', () => { this.mode = 'cpu'; this.me = 0; this.picks = [null, pick(CHAR_IDS)]; this.active = 0; this.openSelect(); });
    on('#b-practice', () => { this.mode = 'practice'; this.me = 0; this.picks = [null, null]; this.active = 0; this.openSelect(); });
    on('#b-friend', () => { this.mode = 'friend'; this.show('s-room'); this.resetRoomUI(); });
    on('#b-room-back', () => { Net.close(); this.show('s-menu'); });
    on('#b-create', () => this.create());
    on('#b-join', () => this.join());
    on('#b-share', () => this.shareRoom());
    on('#b-copy', () => { const l = this.roomLink(); if (!l) return; (navigator.clipboard ? navigator.clipboard.writeText(l) : Promise.reject()).then(() => this.toast('Link copied')).catch(() => this.toast(l, 5000)); });
    on('#b-sel-back', () => { if (this.mode === 'friend') { Net.close(); this.show('s-room'); this.resetRoomUI(); } else this.show('s-menu'); });
    on('#b-fight', () => this.fight());
    on('#b-pause', () => this.togglePause());
    on('#b-resume', () => this.togglePause(false));
    on('#b-quit', () => { this.modal('#s-pause', false); this.paused = false; this.quitMatch(); });
    on('#b-rematch', () => this.rematch());
    on('#b-change', () => this.changePlayers());
    on('#b-shareres', () => this.shareResult());
    on('#b-res-menu', () => { Net.close(); this.mode = null; this.show('s-menu'); });
    on('#b-credits', () => this.modal('#s-credits', true));
    on('#b-credits-close', () => this.modal('#s-credits', false));
    $('#credit-list').innerHTML = CREDITS.map(([n, f]) => `<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f)}" target="_blank" rel="noopener">${n}</a>`).join('');
    $('#join-code').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); });
    $('#join-code').addEventListener('keydown', e => { if (e.key === 'Enter') { Snd.init(); this.join(); } });
    this.buildSelect();
    if (new URLSearchParams(location.search).get('room')) $('#b-start').textContent = 'Join friend\'s room';
  },
  syncName() { document.querySelectorAll('.vn').forEach(e => e.textContent = this.vname); },
  fullscreen() {
    if (!matchMedia('(pointer:coarse)').matches) return;
    const d = document.documentElement; try { const p = (d.requestFullscreen || d.webkitRequestFullscreen || (() => null)).call(d, { navigationUI: 'hide' }); if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } }).catch(() => { }); } catch (e) { }
  },

  /* ---- rooms ---- */
  resetRoomUI() { $('#room-code').textContent = '----'; $('#room-status').textContent = 'Tap "Create room" to start'; $('#b-create').style.display = ''; $('#join-status').textContent = 'Opening a shared link joins automatically.'; this.peer = false; },
  roomLink() { return Net.code && Net.role === 'host' ? `${location.origin}${location.pathname}?room=${Net.code}` : ''; },
  async create() {
    const code = Array.from({ length: 4 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.floor(Math.random() * 24)]).join('');
    $('#room-status').textContent = 'Creating room…';
    try {
      await Net.connect(code, 'host');
      $('#room-code').textContent = code; $('#b-create').style.display = 'none';
      $('#room-status').textContent = 'Waiting for your friend to join…';
      this.me = 0; this.picks = [null, null];
    } catch (e) { $('#room-status').textContent = e === 'taken' ? 'Code clash, try again' : 'Could not reach the room server.'; }
  },
  async join() {
    const code = ($('#join-code').value || '').toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) { $('#join-status').textContent = 'Enter the 4-letter code'; return; }
    this.mode = 'friend'; $('#join-status').textContent = 'Joining ' + code + '…';
    try {
      await Net.connect(code, 'guest'); this.me = 1; this.picks = [null, null];
      Net.send({ t: 'hello', name: this.vname });
      history.replaceState(null, '', location.pathname);
      this.openSelect();
    } catch (e) {
      $('#join-status').textContent = { noroom: 'No room with that code. Check it with your friend.', full: 'That room already has two players.', bad: 'That code looks wrong.' }[e] || 'Could not reach the room server.';
    }
  },
  shareRoom() {
    const l = this.roomLink(); if (!l) { this.toast('Create a room first'); return; }
    const text = `Aaj ${this.vname} chi dhulai! Join my DPL room ${Net.code}: ${l}`;
    if (navigator.share) navigator.share({ title: 'Dhulai Premier League', text, url: l }).catch(() => { });
    else window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  },
  onNet(m) {
    switch (m.t) {
      case 'peer':
        if (m.left) {
          this.peer = false;
          if (this.inMatch || this.over || $('#s-select').classList.contains('on')) { this.toast('Your friend left the room'); this.endMatchUI(); Net.close(); this.show('s-menu'); }
          else $('#room-status').textContent = 'Friend left. Waiting…';
          return;
        }
        if (m.n === 2) { this.peer = true; if (Net.role === 'host') { this.toast('Friend joined!'); Snd.play('go'); this.openSelect(); this.sendLobby(); } }
        break;
      case 'closed': if (this.mode === 'friend') { this.toast('Disconnected from the room'); this.endMatchUI(); this.show('s-menu'); } break;
      case 'hello': if (Net.role === 'host') this.sendLobby(); break;
      case 'pick': if (Net.role === 'host') { this.picks[1] = m.c; this.sendLobby(); this.renderSelect(); } break;
      case 'lobby': if (Net.role === 'guest') { this.picks = [m.h, m.g]; this.arena = m.arena; this.rounds = m.rounds; if (m.vname) { this.vname = m.vname; this.syncName(); } this.renderSelect(); if (!$('#s-select').classList.contains('on') && !this.inMatch) this.openSelect(); } break;
      case 'start': if (Net.role === 'guest') { this.arena = m.cfg.arena; this.vname = m.cfg.vname; this.syncName(); this.beginMatch(m.cfg); } break;
      case 's': if (Net.role === 'guest' && this.inMatch) { this.netSnap = m.s; if (m.fx && m.fx.length) R.consume(m.fx, this.me); } break;
      case 'in': if (Net.role === 'host') { this.remote = { m: m.m, a: m.a, b: m.b, s: m.s }; } break;
      case 'over': if (Net.role === 'guest') this.showResult(m.res); break;
      case 'rematch': if (Net.role === 'host') this.rematch(); break;
      case 'tolobby': if (Net.role === 'guest') { this.endMatchUI(); this.openSelect(); } else this.changePlayers(); break;
    }
  },
  sendLobby() { if (Net.role === 'host') Net.send({ t: 'lobby', h: this.picks[0], g: this.picks[1], arena: this.arena, rounds: this.rounds, vname: this.vname }); },

  /* ---- select ---- */
  buildSelect() {
    $('#grid').innerHTML = CHAR_IDS.map(id => `<div class="card" data-id="${id}"><img src="assets/heads/${id}.jpg" alt=""><div class="nm">${CHARS[id].short}</div><div class="sty">${CHARS[id].sp}</div></div>`).join('') + '<div class="card rnd" data-id="random">?</div>';
    $('#grid').addEventListener('click', e => { const c = e.target.closest('.card'); if (!c) return; Snd.init(); Snd.play('click'); let id = c.dataset.id; if (id === 'random') id = pick(CHAR_IDS); this.choose(id); });
    $('#arena-chips').innerHTML = Object.entries(ARENAS).map(([k, a]) => `<button class="chip" data-a="${k}">${a.city} · ${a.name}</button>`).join('');
    $('#arena-chips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b || this.isGuest()) return; Snd.play('click'); this.arena = b.dataset.a; R.bgKey = ''; this.renderSelect(); this.sendLobby(); });
    $('#diff-chips').innerHTML = ['Gully', 'Ranji', 'World Cup Final'].map((d, i) => `<button class="chip" data-d="${i}">${d}</button>`).join('');
    $('#diff-chips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; Snd.play('click'); this.diff = +b.dataset.d; this.renderSelect(); });
    $('#round-chips').innerHTML = [1, 3].map(n => `<button class="chip" data-r="${n}">${n === 1 ? '1 round · 60 s' : 'Best of 3'}</button>`).join('');
    $('#round-chips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b || this.isGuest()) return; Snd.play('click'); this.rounds = +b.dataset.r; this.renderSelect(); this.sendLobby(); });
    for (const i of [0, 1]) $('#slot' + i).addEventListener('click', () => { if (this.mode === 'cpu') { this.active = i; this.renderSelect(); } });
  },
  isGuest() { return this.mode === 'friend' && Net.role === 'guest'; },
  choose(id) {
    if (this.mode === 'friend') { this.picks[this.me] = id; if (Net.role === 'guest') Net.send({ t: 'pick', c: id }); else this.sendLobby(); }
    else if (this.mode === 'practice') this.picks[0] = id;
    else { this.picks[this.active] = id; if (this.active === 0) this.active = 1; }
    this.renderSelect();
  },
  openSelect() { this.show('s-select'); this.renderSelect(); },
  renderSelect() {
    const m = this.mode;
    $('#sel-title').textContent = m === 'practice' ? 'Net practice · pick your cricketer' : m === 'cpu' ? (this.active === 0 ? 'Pick your cricketer' : 'Pick the computer\'s cricketer') : 'Pick your cricketer';
    $('#sel-room').textContent = m === 'friend' && Net.code ? 'Room ' + Net.code : '';
    const slotIdx = m === 'friend' ? [this.me, 1 - this.me] : [0, 1];
    const lab = m === 'friend' ? ['You', this.peer || Net.role === 'guest' ? 'Friend' : 'Waiting…'] : ['You', 'CPU'];
    [0, 1].forEach(k => {
      const el = $('#slot' + k), id = this.picks[slotIdx[k]];
      el.style.display = (m === 'practice' && k === 1) ? 'none' : '';
      el.querySelector('.who').textContent = lab[k];
      const img = el.querySelector('img'); if (id) { img.src = 'assets/heads/' + id + '.jpg'; img.classList.add('has'); } else img.classList.remove('has');
      el.querySelector('.nm').textContent = id ? CHARS[id].short : (m === 'friend' && k === 1 ? 'choosing…' : 'Tap a card');
      el.querySelector('.st').textContent = id ? CHARS[id].style : '';
      el.classList.toggle('active', m === 'cpu' ? this.active === k : k === 0);
    });
    document.querySelectorAll('#grid .card').forEach(c => { const id = c.dataset.id; c.classList.toggle('p0', this.picks[slotIdx[0]] === id); c.classList.toggle('p1', m !== 'practice' && this.picks[slotIdx[1]] === id); });
    document.querySelectorAll('#arena-chips .chip').forEach(b => { b.classList.toggle('on', b.dataset.a === this.arena); b.disabled = this.isGuest(); });
    document.querySelectorAll('#diff-chips .chip').forEach(b => b.classList.toggle('on', +b.dataset.d === this.diff));
    document.querySelectorAll('#round-chips .chip').forEach(b => { b.classList.toggle('on', +b.dataset.r === this.rounds); b.disabled = this.isGuest(); });
    $('#opt-diff').style.display = m === 'cpu' ? '' : 'none';
    $('#opt-rounds').style.display = m === 'practice' ? 'none' : '';
    const ready = m === 'practice' ? !!this.picks[0] : !!(this.picks[0] && this.picks[1]);
    $('#b-fight').style.display = this.isGuest() ? 'none' : '';
    $('#b-fight').disabled = !ready;
    $('#sel-wait').textContent = this.isGuest() ? (this.picks[1] ? 'Your friend starts the match' : 'Pick your cricketer') : (m === 'friend' && !this.picks[1] ? 'Waiting for your friend to pick' : '');
  },
  fight() {
    const m = this.mode; if (m === 'practice' ? !this.picks[0] : !(this.picks[0] && this.picks[1])) { this.toast('Pick cricketers first'); return; }
    const cfg = { mode: m, p: m === 'practice' ? [this.picks[0], null] : [this.picks[0], this.picks[1]], arena: this.arena, diff: this.diff, rounds: m === 'practice' ? 1 : this.rounds, vname: this.vname };
    if (m === 'friend') Net.send({ t: 'start', cfg });
    this.beginMatch(cfg);
  },
  beginMatch(cfg) {
    this.cfg = cfg; this.over = false; this.result = null; this.paused = false;
    R.reset(); R.bgKey = '';
    if (this.mode === 'friend' && Net.role === 'guest') { this.sim = null; this.netSnap = null; }
    else { this.sim = new Sim(cfg); this.remote = newInput(); }
    this.inMatch = true; this.show(null); $('#ctl').classList.add('on'); this.modal('#s-pause', false);
    Snd.startMatchAudio();
  },
  endMatchUI() { this.inMatch = false; this.sim = null; this.netSnap = null; this.snap = null; $('#ctl').classList.remove('on'); this.modal('#s-pause', false); Snd.stopMatchAudio(); },
  togglePause(force) {
    if (!this.inMatch) return; const on = force === undefined ? !this.paused : force;
    this.paused = on && this.mode !== 'friend' ? true : false; this.modal('#s-pause', on);
  },
  quitMatch() { if (this.mode === 'friend') { Net.close(); } this.endMatchUI(); this.show('s-menu'); },
  rematch() {
    if (this.mode === 'friend' && Net.role === 'guest') { Net.send({ t: 'rematch' }); $('#res-wait').textContent = 'Asked your friend for a rematch…'; return; }
    $('#res-wait').textContent = ''; this.fight();
  },
  changePlayers() {
    if (this.mode === 'friend') { if (Net.role === 'guest') { Net.send({ t: 'tolobby' }); } else Net.send({ t: 'tolobby' }); }
    this.endMatchUI(); this.openSelect(); if (this.mode === 'friend') this.sendLobby();
  },

  /* ---- result ---- */
  showResult(res) {
    this.result = res; this.over = true;
    this.inMatch = false; $('#ctl').classList.remove('on'); Snd.stopMatchAudio();
    const S = res.st, names = res.p.map(id => id ? CHARS[id].short : '');
    const hi = Math.round(clamp(S.hits * 0.2 + S.sixes * 1 + S.wickets * 5 + S.trains * 4 + S.paatis * 3 + S.dhols * 2 + S.begs * 2 + S.brave * 3 + S.vada * 2 + S.chappal * 2 + S.specials * 1.5, 0, 100));
    const title = this.titleFor(S, hi);
    const youIdx = this.me;
    if (res.mode === 'practice') { $('#res-mode').textContent = 'Net practice'; $('#res-win').textContent = `${res.totals[0]} runs`; $('#res-score').textContent = `${names[0]} vs ${res.vname}. Best: ${this.best(res.totals[0])}`; }
    else {
      $('#res-mode').textContent = res.mode === 'cpu' ? 'vs computer' : 'vs friend';
      const w = res.winner;
      $('#res-win').textContent = w < 0 ? 'Tie! Only Prazz lost.' : (w === youIdx ? 'You win! ' : (res.mode === 'cpu' ? 'CPU wins. ' : 'Friend wins. ')) + `${names[w]} ${res.rounds > 1 ? res.wins[w] + '–' + res.wins[1 - w] : ''}`;
      $('#res-score').textContent = `${names[0]} ${res.totals[0]} runs · ${names[1]} ${res.totals[1]} runs`;
    }
    $('#res-title').textContent = title; $('#res-hi').textContent = `Humiliation index ${hi}/100`;
    setTimeout(() => $('#res-hibar').style.width = hi + '%', 50); $('#res-hibar').style.width = '0';
    const rows = [['Total fatke taken', S.hits], ['Slaps', S.slaps], ['Bat hits', S.bat], ['Sixes conceded', S.sixes], ['Wickets (knockouts)', S.wickets], ['Air time', S.air.toFixed(1) + ' s'], ['Distance travelled', Math.round(S.dist) + ' m'], ['Longest beating', S.maxCombo + ' hits'], ['Specials received', S.specials], ['Vada pavs to face', S.vada], ['Chappals received', S.chappal], ['Times begged', S.begs], ['Failed comebacks', S.brave], [res.mode === 'practice' ? 'Arena events survived' : 'Possession steals', res.mode === 'practice' ? S.trains + S.paatis + S.dhols + S.darks : S.steals]];
    if (S.trains) rows.push(['Fast locals caught', S.trains]); if (S.paatis) rows.push(['Puneri paatis', S.paatis]); if (S.dhols) rows.push(['Dhol launches', S.dhols]);
    rows.push(['Missed calls from Aai', S.calls]);
    $('#res-stats').innerHTML = rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
    $('#res-wait').textContent = this.mode === 'friend' && Net.role === 'guest' ? '' : '';
    this.drawResFace(res);
    this.lastShare = `${res.vname} just got thrashed in Dhulai Premier League! ${S.hits} blows, ${S.sixes} sixes, ${S.wickets} knockouts, ${S.calls} missed calls from Aai. Title: "${title}". Humiliation index ${hi}/100.`;
    this.show('s-result'); Snd.play('crowd');
    setTimeout(() => Meme.fire(res.mode === 'practice' ? 'win' : res.winner < 0 ? 'tie' : res.winner === this.me ? 'win' : 'lose', true), 700);
  },
  best(r) { try { const b = Math.max(r, +(localStorage.getItem('dpl_best') || 0)); localStorage.setItem('dpl_best', b); return b; } catch (e) { return r; } },
  titleFor(S, hi) {
    if (hi >= 90) return "Maharashtra's Most Beaten Man";
    if (S.trains >= 2) return 'Fast Local Frequent Flyer';
    if (S.paatis >= 2) return 'Puneri Public Nuisance';
    if (S.dhols >= 2) return 'Dhol-Tasha Frisbee';
    if (S.vada >= 2) return 'Vada Pav Victim';
    if (S.chappal >= 2) return 'Kolhapuri Collector';
    if (S.begs >= 3) return 'Professional Beggar';
    if (S.dist > 220) return 'Human Boundary Rope';
    if (S.sixes >= 8) return 'Sixer Material';
    if (S.wickets >= 3) return 'Nashik Knockout Legend';
    return 'Certified Cricket Punching Bag';
  },
  drawResFace(res) {
    const c = $('#res-face'), g = c.getContext('2d'); g.clearRect(0, 0, 220, 220);
    g.save(); g.translate(110, 110); g.scale(2.1, 2.1);
    const v = { br: res.br || [], pl: res.pl || 0 };
    head(g, IMG.victim, 0, 0, 48, false, '#FFF6E0');
    g.save(); g.beginPath(); g.arc(0, 0, 46, 0, 7); g.clip();
    for (const b of v.br.slice(0, 4)) { g.fillStyle = 'rgba(110,40,140,.3)'; g.beginPath(); g.arc(Math.cos(b.a) * b.d * 48, Math.sin(b.a) * b.d * 48 + 6, b.r * 36, 0, 7); g.fill(); }
    g.restore();
    for (let k = 0; k < Math.min(2, Math.max(1, v.pl)); k++) { const px = [-34, 32][k], py = [-30, -34][k]; g.save(); g.translate(px, py); g.rotate(0.6 * (k % 2 ? 1 : -1)); g.fillStyle = '#f0d9a8'; g.fillRect(-10, -4, 20, 8); g.rotate(1.5); g.fillRect(-10, -4, 20, 8); g.restore(); }
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; drawStar(g, Math.cos(a) * 50, -40 + Math.sin(a) * 10, 7, '#F5A300'); }
    g.restore();
  },
  shareResult() {
    const text = this.lastShare + ' Play: ' + location.origin + location.pathname;
    if (navigator.share) navigator.share({ title: 'Dhulai Premier League', text }).catch(() => { });
    else window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  },

  /* ---- loop ---- */
  frame(dt) {
    let s = null;
    if (this.inMatch && this.sim) {
      if (!this.paused) {
        const inputs = [Input.inp, this.mode === 'friend' ? this.remote : null];
        this.sim.step(dt, inputs);
      }
      s = this.sim.snap();
      const fx = this.sim.fx.splice(0);
      R.consume(fx, this.me);
      if (this.mode === 'friend') {
        this.netFx.push(...fx.filter(e => e.k !== 'meter' || e.p === 1));
        const now = performance.now();
        if (now - this.lastSend > 33) { Net.send({ t: 's', s, fx: this.netFx }); this.netFx = []; this.lastSend = now; }
      }
      if (this.sim.over && !this.over) { const res = this.sim.result; if (this.mode === 'friend') Net.send({ t: 'over', res }); this.showResult(res); this.sim = null; }
    } else if (this.inMatch && this.netSnap) {
      s = this.smooth(this.netSnap, dt);
      if (performance.now() - Net.lastIn > 120) Net.sendInput();
    }
    this.snap = s;
    if (s) { const sp = $('#tS'), me = s.p[this.me]; if (me) { sp.style.setProperty('--m', Math.round(me.m)); sp.classList.toggle('full', me.m >= 100); } }
    R.update(dt);
    const labels = this.mode === 'cpu' ? ['YOU', 'CPU'] : this.mode === 'friend' ? (this.me === 0 ? ['YOU', 'FRIEND'] : ['FRIEND', 'YOU']) : ['YOU'];
    R.draw(s, this.me, labels);
  },
  smooth(n, dt) {
    const o = this._sm; if (!o || !o.p || o.p.length !== n.p.length || o.ar !== n.ar) { this._sm = JSON.parse(JSON.stringify(n)); return this._sm; }
    const k = Math.min(1, dt * 18);
    const lerp = (a, b) => a + (b - a) * k;
    const out = Object.assign({}, n);
    out.p = n.p.map((p, i) => Object.assign({}, p, { x: Math.abs(p.x - o.p[i].x) > 200 ? p.x : lerp(o.p[i].x, p.x), y: lerp(o.p[i].y, p.y) }));
    const jump = Math.abs(n.v.x - o.v.x) > 250 || Math.abs(n.v.y - o.v.y) > 250;
    out.v = Object.assign({}, n.v, { x: jump ? n.v.x : lerp(o.v.x, n.v.x), y: jump ? n.v.y : lerp(o.v.y, n.v.y) });
    this._sm = out; return out;
  },
};

/* ----------------------------------------------------------------- BOOT */
View.init(); Input.init(); App.init();
let last = performance.now();
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; App.frame(dt); requestAnimationFrame(loop); }
requestAnimationFrame(loop);
document.fonts && document.fonts.ready.then(() => { R.bgKey = ''; });
document.addEventListener('visibilitychange', () => { if (document.hidden && App.inMatch && App.mode !== 'friend') App.togglePause(true); if (!document.hidden && App.inMatch) Wake.on(); });
