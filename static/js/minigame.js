/**
 * PyArt Mini-Game v6 :: Ánima Errante — Caballeros vs Demonios
 * - Eres un Espíritu Poseedor que salta entre héroes otorgándoles aura y poder
 * - Rescata aliados encerrados en jaulas (Llave del Alma o rompiendo barrotes)
 * - Los aliados luchan con IA autónoma; cambia de cuerpo con Tab / R / icono Espíritu
 * - Bestiario completo de 10 enemigos (512x256, 8 frames) que atacan, brincan y bloquean
 * - 5 Fases x 5 Escenarios, 25 héroes, Jefe Final Dragón Carmesí, música adaptativa y voces
 */
(() => {
  'use strict';

  const HS_KEY = 'pyart_kvd_highscore_v1';
  const HERO_KEY = 'pyart_kvd_hero_v4';
  const THEME_KEY = 'pyart_mg_theme';
  const W = 640;
  const H = 360;

  const BEST_CELL = 128;
  const HERO_CW = 128;
  const HERO_CH = 128;
  const KNIGHT_CW = 90;
  const KNIGHT_CH = 70;
  const KNIGHT_AX = 45;
  const KNIGHT_AY = 60;
  const BRAZIER_CW = 40;
  const BRAZIER_CH = 44;
  const DRAGON_SIZE = 112;
  const MAX_SQUAD = 3;

  const BESTIARY_NAMES = [
    'guardian_hierro',
    'hechicero_vacio',
    'esqueleto_guerrero',
    'goblin_daga',
    'orco_soldado',
    'slime_agua',
    'no_muerto_abisal',
    'espectro_sombra',
    'bestia_cornuda',
    'centinela_ocular',
  ];

  const BASE_SPRITES = {
    knight_sword: '/static/img/game/knight_sword.png',
    knight_hammer: '/static/img/game/knight_hammer.png',
    knight_idle: '/static/img/game/knight_idle.png',
    dragon_move: '/static/img/game/dragon_move.png',
    dragon_attack: '/static/img/game/dragon_attack.png',
    dragon_death: '/static/img/game/dragon_death.png',
    fx_dragon_fire: '/static/img/game/fx_dragon_fire.png',
    fx_dust: '/static/img/game/fx_dust.png',
    ico_spirit: '/static/img/game/ui/ico_spirit.png',
    grimoire_sheet: '/static/img/game/ui/grimoire_sheet.webp',
    brazier_sheet: '/static/img/game/brazier_sheet.png',
    chest: '/static/img/game/chest.png',
    gold_pile: '/static/img/game/gold_pile.png',
    hp_bar_0: '/static/img/game/hp_bar_0.png',
    hp_bar_1: '/static/img/game/hp_bar_1.png',
    hp_bar_2: '/static/img/game/hp_bar_2.png',
    hp_bar_3: '/static/img/game/hp_bar_3.png',
    hp_bar_4: '/static/img/game/hp_bar_4.png',
    hp_bar_5: '/static/img/game/hp_bar_5.png',
    mob_dark_knight: '/static/img/game/mob_dark_knight.png',
    mob_berserker: '/static/img/game/mob_berserker.png',
    mob_demon: '/static/img/game/mob_demon.png',
    mob_wraith: '/static/img/game/mob_wraith.png',
    mob_void_slime: '/static/img/game/mob_void_slime.png',
    mob_forest_slime: '/static/img/game/mob_forest_slime.png',
    mob_swamp_slime: '/static/img/game/mob_swamp_slime.png',
    mob_fire_slime: '/static/img/game/mob_fire_slime.png',
    mob_swamp_orc: '/static/img/game/mob_swamp_orc.png',
    mob_lava_knight: '/static/img/game/mob_lava_knight.png',
  };
  BESTIARY_NAMES.forEach((n) => {
    BASE_SPRITES[`best_${n}`] = `/static/img/game/bestiary/${n}.webp`;
  });

  // Arquetipo + categoría + perfil vocal
  const CLASS_SPECS = {
    knight_crimson:         { cat: 'Guerreros', ranged: false, dmg: 2, range: 58, cd: 0.25, spd: 142, spCd: 6.2, color: '#fbbf24', voice: 168, wave: 'sawtooth' },
    '01_arcanista':         { cat: 'Mágicos',   ranged: true,  dmg: 2, projCol: '#38bdf8', projSpd: 315, cd: 0.29, spd: 138, spCd: 5.0, color: '#38bdf8', voice: 295, wave: 'triangle' },
    '02_druida':            { cat: 'Mágicos',   ranged: true,  dmg: 2, projCol: '#4ade80', projSpd: 295, cd: 0.31, spd: 138, spCd: 5.6, color: '#4ade80', voice: 255, wave: 'sine' },
    '03_piromante':         { cat: 'Mágicos',   ranged: true,  dmg: 3, projCol: '#fb923c', projSpd: 300, cd: 0.33, spd: 136, spCd: 5.2, color: '#f97316', voice: 205, wave: 'sawtooth' },
    '04_ocultista':         { cat: 'Mágicos',   ranged: true,  dmg: 2, projCol: '#f43f5e', projSpd: 305, cd: 0.30, spd: 138, spCd: 5.4, color: '#e11d48', voice: 235, wave: 'triangle' },
    '05_guardabosques':     { cat: 'Ágiles',    ranged: true,  dmg: 2, projCol: '#a3e635', projSpd: 390, cd: 0.24, spd: 152, spCd: 4.8, color: '#84cc16', voice: 270, wave: 'triangle' },
    '06_sombra':            { cat: 'Ágiles',    ranged: false, dmg: 2, range: 52, cd: 0.19, spd: 170, spCd: 4.4, color: '#818cf8', voice: 280, wave: 'square' },
    '07_monje':             { cat: 'Ágiles',    ranged: false, dmg: 2, range: 52, cd: 0.18, spd: 162, spCd: 4.6, color: '#38bdf8', voice: 196, wave: 'triangle' },
    '08_orco_duelista':     { cat: 'Guerreros', ranged: false, dmg: 3, range: 60, cd: 0.26, spd: 148, spCd: 5.0, color: '#f87171', voice: 122, wave: 'sawtooth' },
    '09_barbaro':           { cat: 'Guerreros', ranged: false, dmg: 4, range: 66, cd: 0.35, spd: 136, spCd: 5.4, color: '#f59e0b', voice: 108, wave: 'sawtooth' },
    '10_paladin':           { cat: 'Tanques',   ranged: false, dmg: 2, range: 58, cd: 0.27, spd: 134, spCd: 6.0, color: '#facc15', voice: 165, wave: 'triangle' },
    '11_orco_conquistador': { cat: 'Tanques',   ranged: false, dmg: 3, range: 64, cd: 0.33, spd: 132, spCd: 5.4, color: '#ef4444', voice: 102, wave: 'sawtooth' },
    '12_enano_defensor':    { cat: 'Tanques',   ranged: false, dmg: 3, range: 56, cd: 0.30, spd: 130, spCd: 5.2, color: '#60a5fa', voice: 132, wave: 'square' },
  };

  // Estadísticas y comportamiento del Bestiario (salto, bloqueo, proyectil, provocación)
  const BESTIARY_SPECS = {
    slime_agua:         { hp: 3, speed: 52, scale: 0.64, r: 16, score: 55,  ranged: true,  cd: 2.7, col: '#38bdf8', canJump: true,  canBlock: false, label: 'Slime de Agua',    taunt: '¡BLUB! ¡TE VOY A DERROTAR!' },
    goblin_daga:        { hp: 3, speed: 78, scale: 0.72, r: 17, score: 70,  ranged: false, cd: 0,   canJump: true,  canBlock: false, label: 'Goblin Daga',      taunt: '¡JIJI! ¡NO PASARÁS!' },
    esqueleto_guerrero: { hp: 4, speed: 66, scale: 0.74, r: 18, score: 90,  ranged: false, cd: 0,   canJump: true,  canBlock: false, label: 'Esqueleto',        taunt: '¡TUS HUESOS SERÁN MÍOS!' },
    orco_soldado:       { hp: 7, speed: 56, scale: 0.80, r: 21, score: 125, ranged: false, cd: 0,   canJump: false, canBlock: true,  label: 'Orco Soldado',     taunt: '¡TE VOY A APLASTAR!' },
    no_muerto_abisal:   { hp: 6, speed: 60, scale: 0.76, r: 19, score: 115, ranged: false, cd: 0,   canJump: false, canBlock: false, label: 'No Muerto',        taunt: '¡ÚNETE A LA TUMBA!' },
    espectro_sombra:    { hp: 5, speed: 64, scale: 0.74, r: 18, score: 130, ranged: true,  cd: 2.1, col: '#60a5fa', canJump: false, canBlock: false, label: 'Espectro',         taunt: '¡TU ALMA SE APAGARÁ!' },
    hechicero_vacio:    { hp: 6, speed: 52, scale: 0.78, r: 19, score: 155, ranged: true,  cd: 2.0, col: '#c084fc', canJump: false, canBlock: true,  label: 'Hechicero',        taunt: '¡EL VACÍO TE RECLAMA!' },
    guardian_hierro:    { hp: 10, speed: 46, scale: 0.84, r: 23, score: 185, ranged: false, cd: 0,  canJump: false, canBlock: true,  label: 'Guardián',         taunt: '¡NADIE CRUZA ESTE UMBRAL!' },
    bestia_cornuda:     { hp: 11, speed: 64, scale: 0.88, r: 24, score: 210, ranged: false, cd: 0,  canJump: true,  canBlock: true,  label: 'Bestia Cornuda',   taunt: '¡TE VOY A DERROTAR!' },
    centinela_ocular:   { hp: 6, speed: 58, scale: 0.72, r: 18, score: 165, ranged: true,  cd: 1.9, col: '#34d399', canJump: false, canBlock: false, label: 'Centinela',        taunt: '¡NO PUEDES ESCONDERTE!' },
    // 5 enemigos existentes con tira horizontal 768x96 (6 frames de 128x96)
    caballero_oscuro:   { hp: 9, speed: 56, scale: 0.72, r: 22, score: 175, ranged: false, cd: 0,   canJump: false, canBlock: true,  strip: true, spriteKey: 'mob_dark_knight',  cw: 128, ch: 96, theme: 'crypt',  label: 'Caballero Oscuro', taunt: '¡MI ESPADA TE VENCERÁ!' },
    berserker_rojo:     { hp: 7, speed: 82, scale: 0.72, r: 20, score: 160, ranged: false, cd: 0,   canJump: true,  canBlock: false, strip: true, spriteKey: 'mob_berserker',    cw: 128, ch: 96, theme: 'forest', label: 'Berserker Rojo',   taunt: '¡TE VOY A DESTROZAR!' },
    demonio_menor:      { hp: 7, speed: 60, scale: 0.74, r: 20, score: 170, ranged: true,  cd: 1.9, col: '#f97316', canJump: false, canBlock: false, strip: true, spriteKey: 'mob_demon',        cw: 128, ch: 96, theme: 'fire',   label: 'Demonio Menor',    taunt: '¡ARDE ANTE MÍ!' },
    espectro_sangre:    { hp: 6, speed: 68, scale: 0.70, r: 19, score: 165, ranged: true,  cd: 2.0, col: '#f43f5e', canJump: true,  canBlock: false, strip: true, spriteKey: 'mob_wraith',       cw: 128, ch: 96, theme: 'crypt',  label: 'Espectro Carmesí', taunt: '¡SANGRE POR SANGRE!' },
    slime_vacio:        { hp: 5, speed: 58, scale: 0.68, r: 18, score: 110, ranged: true,  cd: 2.3, col: '#c084fc', canJump: true,  canBlock: false, strip: true, spriteKey: 'mob_void_slime',   cw: 128, ch: 96, theme: 'swamp',  label: 'Slime del Vacío',  taunt: '¡TE VOY A ABSORBER!' },
    // 5 nuevos enemigos temáticos por bioma (768x96, 6 frames de 128x96)
    slime_musgo:        { hp: 4, speed: 56, scale: 0.68, r: 18, score: 85,  ranged: true,  cd: 2.5, col: '#4ade80', canJump: true,  canBlock: false, strip: true, spriteKey: 'mob_forest_slime', cw: 128, ch: 96, theme: 'forest', label: 'Slime Musgoso',    taunt: '¡LAS HOJAS TE ATRAPARÁN!' },
    slime_pantano:      { hp: 6, speed: 54, scale: 0.70, r: 19, score: 120, ranged: true,  cd: 2.2, col: '#a3e635', canJump: true,  canBlock: false, strip: true, spriteKey: 'mob_swamp_slime',  cw: 128, ch: 96, theme: 'swamp',  label: 'Slime de Ramitas', taunt: '¡EL LODO TE TRAGARÁ!' },
    orco_pantano:       { hp: 8, speed: 58, scale: 0.74, r: 21, score: 145, ranged: false, cd: 0,   canJump: false, canBlock: true,  strip: true, spriteKey: 'mob_swamp_orc',    cw: 128, ch: 96, theme: 'swamp',  label: 'Orco del Pantano', taunt: '¡FUERA DE MI CIÉNAGA!' },
    slime_fuego:        { hp: 6, speed: 62, scale: 0.72, r: 19, score: 140, ranged: true,  cd: 2.0, col: '#fb923c', canJump: true,  canBlock: false, strip: true, spriteKey: 'mob_fire_slime',   cw: 128, ch: 96, theme: 'fire',   label: 'Slime de Fuego',   taunt: '¡TE VOY A QUEMAR!' },
    caballero_magma:    { hp: 11, speed: 58, scale: 0.76, r: 23, score: 195, ranged: false, cd: 0,  canJump: false, canBlock: true,  strip: true, spriteKey: 'mob_lava_knight',  cw: 128, ch: 96, theme: 'fire',   label: 'Caballero de Magma', taunt: '¡ARDE CON LA LAVA!' },
  };

  const HERO_FILTERS = ['Todos', 'Mágicos', 'Ágiles', 'Guerreros', 'Tanques'];

  const PHASE_META = {
    1: {
      mood: 'war', mobs: ['slime_musgo', 'goblin_daga', 'orco_soldado', 'berserker_rojo'], bossKind: 'bestia_cornuda', bossName: 'BESTIA DEL BOSQUE', bossTaunt: '¡NO SALDRÁS VIVO DEL BOSQUE!', hubStage: 1,
      chapter: 'ACTO I · EL CHOQUE DE REINOS',
      lore: 'Tras la colisión de las naciones, el Bosque Encantado arde en caos. Dicen que el Dragón inició la guerra, pero sus huellas parecen demasiado cercanas...',
      outro: 'La Bestia cae y el bosque calla. Entre las cenizas encuentras un emblema roto idéntico al que llevas contigo. Una sombra te sigue hacia las Catacumbas.',
    },
    2: {
      mood: 'terror', mobs: ['esqueleto_guerrero', 'no_muerto_abisal', 'espectro_sombra', 'espectro_sangre', 'caballero_oscuro'], bossKind: 'guardian_hierro', bossName: 'GUARDIÁN SEPULCRAL', bossTaunt: '¡TU ALMA SE QUEDARÁ AQUÍ!', hubStage: 0,
      chapter: 'ACTO II · ECOS DE LOS CAÍDOS',
      lore: 'Las Catacumbas guardan los restos de quienes cayeron en la gran guerra entre mundos. Los muertos no te temen a ti... temen a la presencia que camina a tu lado.',
      outro: 'El Guardián Sepulcral murmura tu nombre antes de desmoronarse. "No protejo una tumba... contengo un pecado". El rastro conduce al Pantano.',
    },
    3: {
      mood: 'war', mobs: ['slime_pantano', 'orco_pantano', 'slime_vacio', 'hechicero_vacio', 'no_muerto_abisal'], bossKind: 'hechicero_vacio', bossName: 'HECHICERO DEL VACÍO', bossTaunt: '¡TE VOY A DERROTAR CON EL VACÍO!', hubStage: 0,
      chapter: 'ACTO III · GRIETAS DEL VACÍO',
      lore: 'El Pantano Corrupto une dos naciones partidas en dos. Cada vez que cambias de huésped, tu reflejo en el agua oscura tarda un segundo en volver a mirarte.',
      outro: 'El Hechicero ríe al caer: "El Dragón solo arde para tapar la grieta... la que alguien a tu lado abrió". Solo quedan dos reinos antes del final.',
    },
    4: {
      mood: 'terror', mobs: ['slime_fuego', 'caballero_magma', 'demonio_menor', 'bestia_cornuda', 'centinela_ocular'], bossKind: 'bestia_cornuda', bossName: 'BESTIA ABISAL', bossTaunt: '¡CAERÁS EN EL ABISMO!', hubStage: 0,
      chapter: 'ACTO IV · CENIZAS DE HUMANIDAD',
      lore: 'Las Cavernas del Abismo hierven bajo el eco de mil batallas. La humanidad agoniza y el cielo rojo se abre hacia la morada del Dragón Carmesí.',
      outro: 'Una voz idéntica a la tuya susurra desde el silencio: "Ya casi llegas... solo falta eliminar al último obstáculo". La Fortaleza del Dragón aguarda.',
    },
    5: {
      mood: 'war', mobs: ['slime_fuego', 'caballero_magma', 'demonio_menor', 'espectro_sangre', 'berserker_rojo', 'bestia_cornuda'], bossKind: 'dragon', bossName: 'DRAGÓN CARMESÍ', bossTaunt: '¡SOY TU FIN! ¡TE VOY A DERROTAR!', hubStage: 0,
      chapter: 'ACTO FINAL · LA FORTALEZA CARMESÍ',
      lore: 'Los reinos en colisión convergen aquí. Reúne hasta tres héroes y enfréntate al Dragón que trae caos y destrucción... o descubre por fin la verdad.',
      outro: 'El Dragón cae... y el silencio lo revela todo.',
    },
  };

  // ==================== CACHÉ DE IMÁGENES ====================
  const sprites = {};
  const dynamicImgCache = new Map();
  Object.entries(BASE_SPRITES).forEach(([k, src]) => {
    const im = new Image(); im.src = src; sprites[k] = im;
  });
  function getCachedImage(src) {
    if (!src) return null;
    if (dynamicImgCache.has(src)) return dynamicImgCache.get(src);
    const im = new Image(); im.src = src; dynamicImgCache.set(src, im);
    return im;
  }

  // ==================== AUDIO ADAPTATIVO & VOCES ====================
  const sfx = {
    ctx: null, enabled: true, bgmTimer: null, bgmStep: 0, mood: 'peaceful',
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    },
    tone(freq, dur, type = 'square', vol = 0.065, slideTo = null) {
      if (!this.enabled) return;
      this.ensure(); if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(30, freq), now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(28, slideTo), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(now); osc.stop(now + dur + 0.02);
    },
    noiseBuf: null,
    noiseHit(dur = 0.06, vol = 0.05, hpFreq = 1800) {
      if (!this.enabled) return;
      this.ensure(); if (!this.ctx) return;
      if (!this.noiseBuf) {
        const sr = this.ctx.sampleRate || 44100;
        const len = Math.floor(sr * 0.2);
        this.noiseBuf = this.ctx.createBuffer(1, len, sr);
        const d = this.noiseBuf.getChannelData(0);
        for (let k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
      }
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'highpass'; flt.frequency.setValueAtTime(hpFreq, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(flt); flt.connect(gain); gain.connect(this.ctx.destination);
      src.start(now); src.stop(now + dur + 0.01);
    },
    drum(vol = 0.11, startF = 128) {
      this.tone(startF, 0.14, 'sine', vol, 32);
      this.tone(startF * 0.6, 0.09, 'triangle', vol * 0.6, 28);
    },
    voiceBlip(basePitch = 180, wave = 'triangle', vol = 0.045) {
      if (!this.enabled) return;
      this.ensure(); if (!this.ctx) return;
      const j = 0.90 + Math.random() * 0.20;
      if (basePitch <= 175) {
        // Voz masculina grave, resonante y fuerte (fundamental + sub-octava filtrada)
        const now = this.ctx.currentTime;
        const dur = 0.085;
        const f = Math.max(48, basePitch * 0.72 * j);
        const flt = this.ctx.createBiquadFilter();
        flt.type = 'lowpass'; flt.frequency.setValueAtTime(520, now);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(Math.max(vol, 0.095), now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        const o1 = this.ctx.createOscillator();
        const o2 = this.ctx.createOscillator();
        o1.type = 'sawtooth'; o1.frequency.setValueAtTime(f, now);
        o1.frequency.exponentialRampToValueAtTime(f * 0.88, now + dur);
        o2.type = 'triangle'; o2.frequency.setValueAtTime(f * 0.5, now);
        o2.frequency.exponentialRampToValueAtTime(f * 0.45, now + dur);
        o1.connect(flt); o2.connect(flt); flt.connect(gain); gain.connect(this.ctx.destination);
        o1.start(now); o2.start(now); o1.stop(now + dur + 0.02); o2.stop(now + dur + 0.02);
      } else {
        this.tone(basePitch * j, 0.055, wave, vol, basePitch * (0.94 + Math.random() * 0.14));
      }
    },
    voiceShout(basePitch = 180, wave = 'sawtooth') {
      if (!this.enabled) return;
      this.ensure(); if (!this.ctx) return;
      if (basePitch <= 175) {
        // Grito grave y potente para guerreros/jefes/hombres
        const now = this.ctx.currentTime;
        const dur = 0.21;
        const f = Math.max(46, basePitch * 0.78);
        const flt = this.ctx.createBiquadFilter();
        flt.type = 'lowpass'; flt.frequency.setValueAtTime(640, now);
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        const o1 = this.ctx.createOscillator();
        const o2 = this.ctx.createOscillator();
        o1.type = 'sawtooth'; o1.frequency.setValueAtTime(f * 1.12, now);
        o1.frequency.exponentialRampToValueAtTime(f * 0.65, now + dur);
        o2.type = 'triangle'; o2.frequency.setValueAtTime(f * 0.56, now);
        o2.frequency.exponentialRampToValueAtTime(f * 0.36, now + dur);
        o1.connect(flt); o2.connect(flt); flt.connect(gain); gain.connect(this.ctx.destination);
        o1.start(now); o2.start(now); o1.stop(now + dur + 0.02); o2.stop(now + dur + 0.02);
      } else {
        this.tone(basePitch * 1.15, 0.14, wave, 0.075, basePitch * 0.72);
      }
    },
    slash(power) { this.tone(power ? 460 : 340, 0.10, 'sawtooth', power ? 0.075 : 0.058, 110); },
    shoot() { this.tone(540, 0.08, 'triangle', 0.052, 300); },
    jump() { this.tone(240, 0.11, 'sine', 0.058, 460); },
    block() { this.tone(420, 0.08, 'square', 0.06, 220); },
    guardBreak() {
      this.tone(180, 0.16, 'sawtooth', 0.09, 60);
      setTimeout(() => this.tone(620, 0.14, 'square', 0.07, 290), 40);
    },
    parry() {
      this.tone(987, 0.09, 'triangle', 0.1, 1318);
      setTimeout(() => this.tone(1568, 0.18, 'sine', 0.08, 1175), 45);
    },
    possess() {
      this.tone(523, 0.11, 'sine', 0.08, 1046);
      setTimeout(() => this.tone(784, 0.16, 'triangle', 0.065, 1318), 55);
    },
    rescue() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.16, 'triangle', 0.085), i * 65));
    },
    special() {
      this.tone(320, 0.16, 'sawtooth', 0.075, 680);
      setTimeout(() => this.tone(587, 0.22, 'triangle', 0.07, 240), 65);
    },
    hit() { this.tone(185, 0.08, 'square', 0.072, 62); },
    kill(combo) {
      const p = 390 + Math.min(260, combo * 22);
      this.tone(p, 0.08, 'triangle', 0.07, 210);
      setTimeout(() => this.tone(p * 1.35, 0.10, 'square', 0.048, p * 0.75), 45);
    },
    dash() { this.tone(250, 0.12, 'triangle', 0.06, 560); },
    hurt() { this.tone(142, 0.22, 'sawtooth', 0.095, 46); },
    heal() { [440, 554, 659, 880].forEach((f, i) => setTimeout(() => this.tone(f, 0.15, 'sine', 0.065), i * 55)); },
    pickup() { this.tone(587, 0.08, 'sine', 0.075); setTimeout(() => this.tone(880, 0.13, 'sine', 0.075), 65); },
    portal() { [294, 440, 587, 784].forEach((f, i) => setTimeout(() => this.tone(f, 0.16, 'triangle', 0.065), i * 65)); },
    setMood(newMood) {
      if (this.mood !== newMood) { this.mood = newMood; this.bgmStep = 0; if (this.bgmTimer) this.startBgm(); }
      const badge = document.getElementById('mgMusicMood');
      if (badge) badge.textContent = { peaceful: '♪ PAZ', war: '♪ GUERRA', terror: '♪ TERROR', boss: '♪ JEFE' }[newMood] || '♪ PAZ';
    },
    startBgm() {
      this.stopBgm();
      const tempo = this.mood === 'boss' ? 142 : this.mood === 'war' ? 165 : this.mood === 'terror' ? 210 : 260;
      const peacefulLead = [220, 261.6, 329.6, 392, 329.6, 293.7, 261.6, 246.9, 220, 261.6, 329.6, 440, 392, 329.6, 293.7, 246.9];
      const peacefulBass = [110, 110, 130.8, 130.8, 146.8, 146.8, 98, 123.5, 110, 110, 130.8, 130.8, 146.8, 146.8, 164.8, 123.5];
      const warLead = [293.7, 0, 329.6, 349.2, 392, 0, 349.2, 329.6, 293.7, 349.2, 440, 0, 392, 349.2, 329.6, 293.7];
      const warBass = [73.4, 146.8, 73.4, 146.8, 87.3, 174.6, 82.4, 164.8, 73.4, 146.8, 98, 196, 87.3, 174.6, 82.4, 164.8];
      const terrorLead = [138.6, 0, 196, 130.8, 146.8, 0, 207.7, 138.6, 130.8, 0, 196, 123.5, 138.6, 196, 261.6, 246.9];
      const terrorBass = [65.4, 65.4, 130.8, 65.4, 69.3, 69.3, 138.6, 69.3, 65.4, 65.4, 130.8, 65.4, 73.4, 73.4, 146.8, 61.7];
      const bossLead = [293.7, 349.2, 440, 349.2, 415.3, 349.2, 440, 523.3, 466.2, 440, 349.2, 293.7, 329.6, 440, 554.4, 440];
      const bossBass = [73.4, 73.4, 146.8, 73.4, 69.3, 69.3, 138.6, 73.4, 87.3, 87.3, 174.6, 82.4, 73.4, 73.4, 164.8, 110];

      this.bgmTimer = setInterval(() => {
        if (!this.enabled || !game.running || game.paused || game.mode === 'title' || game.mode === 'gameover') return;
        const i = this.bgmStep % 16;
        if (this.mood === 'peaceful') {
          this.tone(peacefulLead[i], 0.22, 'triangle', 0.03);
          if (i % 2 === 0) this.tone(peacefulBass[i], 0.34, 'sine', 0.025);
          if (i % 4 === 2) this.noiseHit(0.035, 0.015, 3600);
        } else if (this.mood === 'terror') {
          this.tone(terrorBass[i], 0.16, 'sawtooth', 0.03);
          if (terrorLead[i]) this.tone(terrorLead[i] * 1.5, 0.16, 'square', 0.018);
          if (i % 4 === 0) this.drum(0.08, 92);
          if (i % 4 === 2) this.noiseHit(0.06, 0.035, 1600);
          if (i % 2 === 1) this.noiseHit(0.025, 0.018, 4200);
        } else if (this.mood === 'boss') {
          this.tone(bossBass[i], 0.12, 'sawtooth', 0.036);
          this.tone(bossLead[i], 0.11, 'square', 0.024);
          if (i % 2 === 0) this.drum(0.09, 132);
          if (i % 4 === 2 || i === 15) this.noiseHit(0.075, 0.055, 1300);
          if (i % 2 === 1) this.noiseHit(0.028, 0.024, 4000);
        } else {
          this.tone(warBass[i], 0.14, 'sawtooth', 0.03);
          if (warLead[i]) this.tone(warLead[i], 0.13, 'square', 0.022);
          if (i % 4 === 0 || i === 10) this.drum(0.085, 124);
          if (i % 4 === 2) this.noiseHit(0.065, 0.045, 1500);
          if (i % 2 === 1) this.noiseHit(0.028, 0.022, 4200);
        }
        this.bgmStep++;
      }, tempo);
    },
    stopBgm() { if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; } },
  };

  // ==================== ESTADO DEL JUEGO ====================
  const input = {
    keys: new Set(),
    joy: { active: false, pointerId: null, dx: 0, dy: 0 },
    blockHeld: false,
    attackQueued: false,
    jumpQueued: false,
    specialQueued: false,
    dashQueued: false,
    talkQueued: false,
    switchQueued: false,
  };

  const game = {
    canvas: null, ctx: null, rafId: null, lastTs: 0,
    running: false, paused: false,
    mode: 'title', // title | hub | combat | gameover
    data: null, dataLoaded: false,
    selectedHeroId: localStorage.getItem(HERO_KEY) || 'knight_crimson',
    heroFilter: 'Todos',
    theme: localStorage.getItem(THEME_KEY) || 'dark',
    cutinTimer: 0, stageCutinDone: false,
    phaseIdx: 0, stageIdx: 0,
    arena: { left: 28, right: 612, top: 215, bottom: 338 },
    score: 0,
    highScore: Number(localStorage.getItem(HS_KEY) || '0'),
    stageBanner: 0,
    spawnLeft: 0, spawnTimer: 0, stageCleared: false,
    shake: 0, hitstop: 0, time: 0,
    combo: 0, comboTimer: 0,
    // Escuadrón de aliados + Espíritu Poseedor
    squad: [],
    activeIdx: 0,
    soulKeys: 0,
    spirit: { x: 110, y: 200, trail: [], transferring: false, fx: 0, fy: 0, tx: 0, ty: 0, toIdx: 0, t: 0, dur: 0.22 },
    cages: [],
    crates: [], shockwaves: [], hazards: [],
    exitDoor: { active: false, x: W - 46, y: 270, nextP: 0, nextS: 0, isFinal: false },
    npcs: [], nearbyNpc: null,
    enemies: [], corpses: [],
    projectiles: [], playerProjs: [],
    particles: [], vfx: [], rings: [], floatTexts: [], pickups: [], embers: [],
    dialogueOpen: false, dlgTimer: null,
    portal: { x: 590, y: 278, r: 34 },
  };

  function getCurrentPhase() {
    return (game.data && game.data.phases.length) ? game.data.phases[game.phaseIdx % game.data.phases.length] : null;
  }
  function getCurrentStage() {
    const ph = getCurrentPhase();
    return ph ? ph.stages[game.stageIdx % ph.stages.length] : null;
  }
  function getHeroById(id) {
    if (!game.data || !game.data.heroes.length) {
      return {
        id: 'knight_crimson', name: 'Caballero Carmesí', classKey: 'knight_crimson',
        role: 'Vanguardia clásica', skill: 'Martillo de Guerra',
        skillDesc: 'Empuña un martillo pesado con ondas de choque',
        portrait: '/static/img/game/knight_idle.png',
        sheet: '/static/img/game/knight_sword.png', isLegacy: true,
      };
    }
    return game.data.heroes.find((h) => h.id === id) || game.data.heroes[0];
  }
  function getActiveAlly() {
    return game.squad[game.activeIdx] || game.squad[0] || null;
  }
  function getSelectedHero() {
    const a = getActiveAlly();
    return a ? a.hero : getHeroById(game.selectedHeroId);
  }
  function getHeroSpec(hero) {
    const h = hero || getSelectedHero();
    return CLASS_SPECS[h.classKey] || CLASS_SPECS.knight_crimson;
  }

  function syncArenaBounds(stage) {
    const gy = stage && stage.groundY ? stage.groundY : 272;
    const top = Math.max(185, Math.min(258, gy - 32));
    const bottom = Math.max(top + 56, Math.min(346, gy + 58));
    game.arena = { left: 28, right: W - 28, top, bottom };
    game.portal = { x: W - 46, y: Math.round((top + bottom) / 2), r: 34 };
  }

  function getResourceSpec(classKey) {
    if (classKey === '05_guardabosques') return { resType: 'arrows', maxRes: 6 };
    const sp = CLASS_SPECS[classKey] || CLASS_SPECS.knight_crimson;
    if (sp.cat === 'Mágicos') return { resType: 'mana', maxRes: 100 };
    return { resType: 'fury', maxRes: 100 };
  }

  function initAllyResource(a) {
    const rs = getResourceSpec(a.hero.classKey);
    a.resType = rs.resType;
    a.maxRes = rs.maxRes;
    a.res = rs.resType === 'fury' ? 0 : rs.maxRes;
    a.reloadTimer = 0;
  }

  function makeAlly(hero, x, y) {
    const spec = getHeroSpec(hero);
    const rs = getResourceSpec(hero.classKey);
    getCachedImage(hero.sheet);
    getCachedImage(hero.portrait);
    return {
      hero,
      spec,
      x, y, z: 0, vz: 0,
      resType: rs.resType, maxRes: rs.maxRes, res: rs.resType === 'fury' ? 0 : rs.maxRes, reloadTimer: 0,
      facing: 1, moving: false, runPhase: Math.random() * 4,
      hp: 5, maxHp: 5, alive: true,
      invuln: 0,
      attackCd: 0, attackAnim: 0, attackDur: 0.24,
      skillAnim: 0, skillDur: 0.42, skillCd: 0, skillMaxCd: spec.spCd,
      dashCd: 0, dashMaxCd: 0.85, dashTimer: 0, dashDx: 1, dashDy: 0,
      blocking: false, wasBlocking: false, parryWindow: 0, guardStamina: 100,
      powerTimer: 0, powerMax: 6.5, shieldTimer: 0, hurtTimer: 0,
      stepDustCd: 0,
      aiTimer: 0.4 + Math.random() * 0.6,
      aiHealCd: 4.0,
    };
  }

  function initSquad() {
    const h = getHeroById(game.selectedHeroId);
    const yMid = Math.round((game.arena.top + game.arena.bottom) / 2);
    game.squad = [makeAlly(h, 110, yMid)];
    game.activeIdx = 0;
    game.soulKeys = 0;
    game.spirit.x = 110;
    game.spirit.y = yMid - 54;
    game.spirit.trail = [];
    game.spirit.transferring = false;
    renderSquadBar();
  }

  // ==================== POSESIÓN ESPIRITUAL ====================
  function possessAlly(targetIdx, isReincarnate = false) {
    if (game.spirit.transferring) return;
    const target = game.squad[targetIdx];
    if (!target || !target.alive || targetIdx === game.activeIdx) return;

    const from = getActiveAlly();
    game.spirit.transferring = true;
    game.spirit.fx = from ? from.x : game.spirit.x;
    game.spirit.fy = from ? from.y - 54 - from.z : game.spirit.y;
    game.spirit.tx = target.x;
    game.spirit.ty = target.y - 54 - target.z;
    game.spirit.toIdx = targetIdx;
    game.spirit.t = 0;
    game.spirit.dur = isReincarnate ? 0.3 : 0.22;
    sfx.possess();
    addBurst(game.spirit.fx, game.spirit.fy, '#67e8f9', 10, 95);
  }

  function switchToNextAlly(isReincarnate = false) {
    if (game.squad.length < 2) return false;
    for (let step = 1; step < game.squad.length; step++) {
      const idx = (game.activeIdx + step) % game.squad.length;
      if (game.squad[idx].alive) {
        possessAlly(idx, isReincarnate);
        return true;
      }
    }
    return false;
  }

  function renderSquadBar() {
    const bar = document.getElementById('mgSquadBar');
    const swBtn = document.getElementById('mgTouchSwitch');
    if (swBtn) swBtn.classList.toggle('hidden', game.squad.filter((a) => a.alive).length < 2 || game.mode === 'title' || game.mode === 'gameover');
    if (!bar) return;
    if (game.mode === 'title' || game.squad.length === 0) { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    bar.innerHTML = '';
    game.squad.forEach((a, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isPoss = idx === game.activeIdx;
      btn.className = `mg-squad-slot ${isPoss ? 'is-possessed' : ''} ${!a.alive ? 'is-down' : ''}`;
      btn.title = `${a.hero.name} (${a.hp}/${a.maxHp})`;
      const pct = Math.max(0, Math.min(100, Math.round((a.hp / a.maxHp) * 100)));
      btn.innerHTML = `<img src="${a.hero.portrait}" alt="${a.hero.name}" class="pixelated" /><span class="mg-sq-hp"><i style="width:${pct}%"></i></span>`;
      btn.addEventListener('click', () => { if (a.alive) possessAlly(idx); });
      bar.appendChild(btn);
    });
  }

  // ==================== JAULAS DE RESCATE ====================
  function spawnStageCage() {
    game.cages = [];
    if (!game.data) return;
    const isFinalPhase = game.phaseIdx === 4;
    const cap = isFinalPhase ? MAX_SQUAD : 2;
    if (game.squad.length >= cap) return;
    // Fases 1-4: 1 jaula solo al final de la fase (stageIdx === 4)
    // Fase 5 (Dragón): jaula en zonas 2, 4 y (si falta) 5 para juntar 3 héroes
    const allowedStage = isFinalPhase
      ? (game.stageIdx === 1 || game.stageIdx === 3 || game.stageIdx === 4)
      : (game.stageIdx === 4);
    if (!allowedStage) return;

    const owned = new Set(game.squad.map((a) => a.hero.id));
    const available = game.data.heroes.filter((h) => !owned.has(h.id));
    if (!available.length) return;
    const prisoner = available[Math.floor(Math.random() * available.length)];
    getCachedImage(prisoner.sheet);
    getCachedImage(prisoner.portrait);
    const cx = Math.round(W * 0.56 + (Math.random() - 0.5) * 140);
    const cy = Math.round(game.arena.top + 18 + Math.random() * (game.arena.bottom - game.arena.top - 36));
    game.cages.push({
      hero: prisoner,
      x: cx, y: cy,
      hp: 3, maxHp: 3,
      shake: 0,
      opened: false,
    });
  }

  function rescueCage(cage) {
    if (!cage || cage.opened) return;
    cage.opened = true;
    sfx.rescue();
    addRing(cage.x, cage.y - 16, 95, '#fde047', 0.48);
    spawnVfx('fx_dust', cage.x, cage.y + 4, 6, 64, 64, 14, 1.4, 1);
    addBurst(cage.x, cage.y - 24, '#fde047', 24, 165);
    addBurst(cage.x, cage.y - 24, '#67e8f9', 16, 130);

    const cap = game.phaseIdx === 4 ? MAX_SQUAD : 2;
    if (game.squad.length < cap) {
      const ally = makeAlly(cage.hero, cage.x, cage.y);
      game.squad.push(ally);
      addFloatText(cage.x, cage.y - 68, `¡${cage.hero.name.toUpperCase()} SE UNE!`, '#fde047', true);
      addScore(250);
    } else {
      addScore(350);
      addFloatText(cage.x, cage.y - 68, 'ALMA LIBERADA +350', '#67e8f9', true);
    }
    renderSquadBar();
    updateHud();
  }

  function setupNpcs() {
    const yMid = Math.round((game.arena.top + game.arena.bottom) / 2);
    game.npcs = [
      { id: 'aldric', name: 'Comandante Aldric', heroId: '10_paladin_A', x: 472, y: yMid - 4, facing: -1, accent: '#e8c37a', voice: 162, wave: 'triangle' },
      { id: 'lyra',   name: 'Maestra Lyra',      heroId: '01_arcanista_B', x: 318, y: yMid - 12, facing: -1, accent: '#7dd3fc', voice: 305, wave: 'sine' },
      { id: 'sylvan', name: 'Druida Sylvan',     heroId: '02_druida_A',    x: 196, y: yMid + 14, facing: 1, accent: '#86efac', voice: 132, wave: 'triangle' },
    ];
    game.npcs.forEach((n) => {
      n.sheetSrc = `/static/img/game/heroes/${n.heroId}.webp`;
      n.portraitSrc = `/static/img/game/portraits/${n.heroId}.webp`;
      getCachedImage(n.sheetSrc); getCachedImage(n.portraitSrc);
    });
  }

  function seedEmbers() {
    game.embers = [];
    for (let i = 0; i < 28; i++) {
      game.embers.push({ x: Math.random() * W, y: Math.random() * H, vx: -8 + Math.random() * 18, vy: -14 - Math.random() * 24, size: Math.random() > 0.65 ? 2 : 1, phase: Math.random() * Math.PI * 2 });
    }
  }

  async function loadV4Data() {
    if (game.dataLoaded) return;
    try {
      const res = await fetch('/static/img/game/v4_data.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      game.data = await res.json();
      game.dataLoaded = true;
      const st = getCurrentStage(); if (st) getCachedImage(st.src);
      const h = getHeroById(game.selectedHeroId); if (h) { getCachedImage(h.sheet); getCachedImage(h.portrait); }
      renderHeroFilters(); renderHeroSelectorGrid(); updateHeroVisuals(); updateHud();
    } catch (err) { console.error('PyArtGame v6 data error:', err); }
  }

  function updateHeroVisuals() {
    const h = getSelectedHero();
    const hudPort = document.getElementById('mgHeroPortrait');
    const ovHero = document.getElementById('mgOvHeroImg');
    if (hudPort && h.portrait) hudPort.src = h.portrait;
    if (ovHero && h.portrait) ovHero.src = h.portrait;
    renderHeroSpotlight();
    renderSquadBar();
  }

  // ==================== DIÁLOGOS RPG ====================
  function openDialogue(speaker, portraitSrc, text, choices = [], voicePitch = 175, voiceWave = 'triangle') {
    const box = document.getElementById('mgDialogueBox');
    const spEl = document.getElementById('mgDlgSpeaker');
    const ptEl = document.getElementById('mgDlgPortrait');
    const txEl = document.getElementById('mgDlgText');
    const chEl = document.getElementById('mgDlgChoices');
    const modal = document.getElementById('miniGameModal');
    if (!box || !txEl || !chEl) return;

    if (game.dlgTimer) clearInterval(game.dlgTimer);
    game.dialogueOpen = true;
    modal?.classList.add('mg-in-dialogue');
    resetJoystick(); input.blockHeld = false;

    if (spEl) spEl.textContent = speaker;
    if (ptEl && portraitSrc) ptEl.src = portraitSrc;
    txEl.textContent = ''; chEl.innerHTML = '';

    let idx = 0; let tick = 0;
    game.dlgTimer = setInterval(() => {
      idx += 2;
      txEl.textContent = text.slice(0, idx);
      if (tick % 2 === 0 && idx < text.length) sfx.voiceBlip(voicePitch, voiceWave, 0.036);
      tick++;
      if (idx >= text.length) { clearInterval(game.dlgTimer); game.dlgTimer = null; }
    }, 22);

    choices.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mg-dlg-btn ${c.primary ? 'is-primary' : ''}`;
      btn.textContent = c.label;
      btn.addEventListener('click', () => c.onClick && c.onClick());
      chEl.appendChild(btn);
    });
    box.classList.remove('hidden');
  }

  function closeDialogue() {
    if (game.dlgTimer) { clearInterval(game.dlgTimer); game.dlgTimer = null; }
    game.dialogueOpen = false;
    document.getElementById('mgDialogueBox')?.classList.add('hidden');
    document.getElementById('miniGameModal')?.classList.remove('mg-in-dialogue');
  }

  function playStorySequence(beats, finalChoices = null) {
    if (!beats || !beats.length) return;
    let i = 0;
    const show = () => {
      const b = beats[i];
      if (b.mood) sfx.setMood(b.mood);
      const isLast = i === beats.length - 1;
      const choices = isLast
        ? (finalChoices || [{ label: '⚔ Continuar', primary: true, onClick: () => closeDialogue() }])
        : [
            { label: 'Siguiente ▸', primary: true, onClick: () => { i++; show(); } },
            { label: 'Saltar', onClick: () => { i = beats.length - 1; show(); } },
          ];
      openDialogue(b.speaker, b.portrait, b.text, choices, b.voice || 175, b.wave || 'triangle');
    };
    show();
  }

  function openPhasePickerDialogue(npc) {
    const choices = (game.data?.phases || []).map((ph, i) => ({
      label: `F${ph.phase}: ${ph.name.split(' ')[0]}`,
      primary: i === game.phaseIdx,
      onClick: () => {
        game.phaseIdx = i; game.stageIdx = 0; enterHub(false);
        openDialogue(npc.name, npc.portraitSrc, `Fase ${ph.phase}: ${ph.name}. ${PHASE_META[ph.phase]?.lore || ''}`, [
          { label: '⚔ Entrar a Batalla', primary: true, onClick: () => { closeDialogue(); startStage(i, 0); } },
          { label: 'Cerrar', onClick: () => closeDialogue() },
        ], npc.voice, npc.wave);
      },
    }));
    choices.push({ label: 'Volver', onClick: () => interactNpc(npc) });
    openDialogue(npc.name, npc.portraitSrc, 'Selecciona el reino. En cada zona puedes liberar aliados en jaulas y poseerlos.', choices, npc.voice, npc.wave);
  }

  function interactNpc(npc) {
    if (!npc) return;
    const ph = getCurrentPhase(); const st = getCurrentStage();
    const pnum = ph ? ph.phase : 1;
    const meta = PHASE_META[pnum] || PHASE_META[1];
    const h = getSelectedHero();

    if (npc.id === 'aldric') {
      openDialogue(npc.name, npc.portraitSrc, `${meta.lore} Próximo frente: ${st ? st.name : 'Frente'} (F${pnum}-${game.stageIdx + 1}).`, [
        { label: '⚔ Entrar a Batalla', primary: true, onClick: () => { closeDialogue(); startStage(game.phaseIdx, game.stageIdx); } },
        { label: '🗺 Elegir Fase (1-5)', onClick: () => openPhasePickerDialogue(npc) },
        { label: 'Cerrar', onClick: () => closeDialogue() },
      ], npc.voice, npc.wave);
    } else if (npc.id === 'lyra') {
      openDialogue(npc.name, npc.portraitSrc, `Cuando los reinos colisionaron, una sombra se ató a tu alma. Ahora habitas en ${h.name} (escuadrón: ${game.squad.length}/${MAX_SQUAD}). ¿Cambias de huésped?`, [
        { label: '🎭 Orden de Héroes', primary: true, onClick: () => { closeDialogue(); openHeroSelect(); } },
        { label: 'Cerrar', onClick: () => closeDialogue() },
      ], npc.voice, npc.wave);
    } else if (npc.id === 'sylvan') {
      const hurtAny = game.squad.some((a) => !a.alive || a.hp < a.maxHp);
      openDialogue(npc.name, npc.portraitSrc, hurtAny ? 'Incluso tras tanta guerra y destrucción, mis raíces sanarán a tu escuadrón... aunque noto una sombra oscura junto a ti.' : 'Tus héroes están sanos, pero la oscuridad junto a tu costado no deja de crecer.', [
        {
          label: hurtAny ? '♥ Sanar y revivir escuadrón' : '✔ Escuadrón sano',
          primary: hurtAny,
          onClick: () => {
            game.squad.forEach((a) => { a.alive = true; a.hp = a.maxHp; });
            sfx.heal();
            const act = getActiveAlly();
            if (act) { addBurst(act.x, act.y - 24, '#4ade80', 18, 125); addFloatText(act.x, act.y - 52, 'ESCUADRÓN 5/5 ♥', '#86efac', true); }
            updateHud(); renderSquadBar(); closeDialogue();
          },
        },
        { label: 'Cerrar', onClick: () => closeDialogue() },
      ], npc.voice, npc.wave);
    }
  }

  // ==================== SELECTOR INTELIGENTE DE HÉROES ====================
  function renderHeroSpotlight() {
    const el = document.getElementById('mgHeroSpotlight'); if (!el) return;
    const h = getSelectedHero(); const spec = getHeroSpec(h);
    const voiceLabel = spec.voice < 140 ? 'Grave' : spec.voice < 220 ? 'Barítono' : 'Agudo';
    el.innerHTML = `
      <div class="shrink-0 w-12 h-12 sm:w-14 sm:h-14 bg-black/60 border-2 border-[#67e8f9] flex items-center justify-center overflow-hidden">
        <img src="${h.portrait}" alt="${h.name}" class="pixelated w-full h-full object-contain" />
      </div>
      <div class="flex-1 min-w-0">
        <div class="flex flex-wrap items-center gap-1.5">
          <span class="font-silk text-xs text-[#f0dfc0]">${h.name}</span>
          <span class="text-[9px] px-1.5 py-0.5 bg-[#261a24] border border-[#6e5230] text-[#e8c37a]">${spec.cat}</span>
          <span class="text-[9px] px-1.5 py-0.5 bg-[#082f49] border border-[#67e8f9] text-[#a5f3fc]">Voz: ${voiceLabel}</span>
        </div>
        <p class="text-[10px] font-mono-code text-[#c8b9a6] truncate mt-0.5">⚡ <strong class="text-[#f5d68e]">${h.skill}</strong> — ${h.skillDesc}</p>
      </div>
    `;
  }

  function renderHeroFilters() {
    const el = document.getElementById('mgHeroFilters'); if (!el) return;
    el.innerHTML = '';
    HERO_FILTERS.forEach((cat) => {
      const btn = document.createElement('button'); btn.type = 'button';
      btn.className = `mg-filter-pill ${game.heroFilter === cat ? 'is-active' : ''}`;
      btn.textContent = cat;
      btn.addEventListener('click', () => { game.heroFilter = cat; renderHeroFilters(); renderHeroSelectorGrid(); });
      el.appendChild(btn);
    });
  }

  function renderHeroSelectorGrid() {
    const grid = document.getElementById('mgHeroGrid'); if (!grid || !game.data) return;
    grid.innerHTML = '';
    const groups = []; const seen = new Map();
    game.data.heroes.forEach((h) => {
      if (!seen.has(h.classKey)) { const g = { classKey: h.classKey, variants: [h] }; seen.set(h.classKey, g); groups.push(g); }
      else seen.get(h.classKey).variants.push(h);
    });

    groups.forEach((g) => {
      const spec = CLASS_SPECS[g.classKey] || CLASS_SPECS.knight_crimson;
      if (game.heroFilter !== 'Todos' && spec.cat !== game.heroFilter) return;
      const curId = getSelectedHero().id;
      const selVar = g.variants.find((v) => v.id === curId) || g.variants[0];
      const isAct = g.variants.some((v) => v.id === curId);
      const card = document.createElement('div');
      card.className = `mg-class-card ${isAct ? 'is-selected' : ''}`;
      const baseTitle = selVar.name.replace(/\s+[AB]$/, '');

      const top = document.createElement('button'); top.type = 'button';
      top.className = 'flex items-center gap-2.5 text-left w-full';
      top.innerHTML = `
        <div class="shrink-0 w-12 h-12 bg-black/55 border border-[#4a3929] flex items-center justify-center overflow-hidden">
          <img src="${selVar.portrait}" alt="${baseTitle}" class="pixelated h-11 w-auto object-contain" loading="lazy" />
        </div>
        <div class="min-w-0 flex-1">
          <div class="text-[10px] font-silk text-[#f0dfc0] truncate">${baseTitle}</div>
          <div class="text-[9px] font-mono-code text-[#a8c5d9] truncate">${spec.cat} · ${spec.ranged ? 'Distancia' : 'Cuerpo'}</div>
          <div class="text-[9px] font-mono-code text-[#e8c37a] truncate">⚡ ${selVar.skill}</div>
        </div>
      `;
      top.addEventListener('click', () => selectHero(selVar.id));
      card.appendChild(top);

      if (g.variants.length > 1) {
        const vr = document.createElement('div'); vr.className = 'flex items-center justify-between pt-1 border-t border-[#2b221c]';
        vr.innerHTML = `<span class="text-[9px] font-mono-code text-[#9a8b78]">Variante</span>`;
        const bw = document.createElement('div'); bw.className = 'flex items-center gap-1';
        g.variants.forEach((v) => {
          const vb = document.createElement('button'); vb.type = 'button';
          vb.className = `mg-var-btn ${v.id === curId ? 'is-active' : ''}`;
          vb.textContent = v.variant;
          vb.addEventListener('click', (e) => { e.stopPropagation(); selectHero(v.id); });
          bw.appendChild(vb);
        });
        vr.appendChild(bw); card.appendChild(vr);
      }
      grid.appendChild(card);
    });
  }

  function openHeroSelect() {
    const m = document.getElementById('mgHeroSelectModal'); if (!m) return;
    renderHeroSpotlight(); renderHeroFilters(); renderHeroSelectorGrid(); m.classList.remove('hidden');
  }
  function closeHeroSelect() { document.getElementById('mgHeroSelectModal')?.classList.add('hidden'); }
  function randomHero() {
    if (!game.data?.heroes?.length) return;
    selectHero(game.data.heroes[Math.floor(Math.random() * game.data.heroes.length)].id);
  }
  function selectHero(heroId) {
    game.selectedHeroId = heroId;
    localStorage.setItem(HERO_KEY, heroId);
    const h = getHeroById(heroId);
    const spec = getHeroSpec(h);
    getCachedImage(h.sheet); getCachedImage(h.portrait);
    // Transformar el huésped actual en el héroe elegido
    const act = getActiveAlly();
    if (act) {
      act.hero = h; act.spec = spec; act.skillCd = 0; act.skillMaxCd = spec.spCd; act.powerTimer = 0;
      initAllyResource(act);
      addBurst(act.x, act.y - 24, '#67e8f9', 14, 110);
      addFloatText(act.x, act.y - 56, `¡${h.name.toUpperCase()}!`, '#67e8f9', true);
    }
    sfx.possess(); sfx.voiceShout(spec.voice, spec.wave);
    updateHeroVisuals(); renderHeroSelectorGrid(); closeHeroSelect(); updateHud();
  }

  function triggerEnemyCutin(enemy, quoteOverride = null, badgeLabel = null) {
    const banner = document.getElementById('mgCutinBanner');
    const cv = document.getElementById('mgCutinSprite');
    const nameEl = document.getElementById('mgCutinName');
    const quoteEl = document.getElementById('mgCutinQuote');
    const badgeEl = document.getElementById('mgCutinBadge');
    if (!banner || !cv || !enemy) return;

    const sp = BESTIARY_SPECS[enemy.kind] || {};
    const cctx = cv.getContext('2d');
    if (cctx) {
      cctx.clearRect(0, 0, cv.width, cv.height);
      cctx.imageSmoothingEnabled = false;
      if (enemy.isDragon && sprites.dragon_attack?.complete) {
        cctx.drawImage(sprites.dragon_attack, 3 * DRAGON_SIZE, 0, DRAGON_SIZE, DRAGON_SIZE, 0, 0, cv.width, cv.height);
      } else if (sp.strip && sprites[sp.spriteKey]?.complete) {
        const cw = sp.cw || 128; const ch = sp.ch || 96;
        const dh = Math.round((ch / cw) * cv.width);
        cctx.drawImage(sprites[sp.spriteKey], 3 * cw, 0, cw, ch, 0, Math.round((cv.height - dh) / 2), cv.width, dh);
      } else if (sprites[`best_${enemy.kind}`]?.complete) {
        cctx.drawImage(sprites[`best_${enemy.kind}`], 1 * BEST_CELL, 1 * BEST_CELL, BEST_CELL, BEST_CELL, 0, 0, cv.width, cv.height);
      }
    }
    const label = enemy.boss ? (enemy.bossName || sp.label || 'JEFE') : (sp.label || enemy.kind).toUpperCase();
    if (badgeEl) badgeEl.textContent = badgeLabel || (enemy.boss ? '⚔ JEFE DE FASE' : '✦ DESAFIANTE');
    if (nameEl) nameEl.textContent = label;
    if (quoteEl) quoteEl.textContent = quoteOverride || sp.taunt || '¡TE VOY A DERROTAR!';

    banner.classList.remove('hidden', 'is-playing');
    void banner.offsetWidth;
    banner.classList.add('is-playing');
    game.cutinTimer = 1.9;
    if (enemy.boss) { sfx.drum(0.11, 72); sfx.voiceShout(98, 'sawtooth'); }
    else sfx.voiceShout(155, 'triangle');
  }

  function applyTheme(mode, notify = false) {
    const t = mode === 'kawaii' ? 'kawaii' : 'dark';
    game.theme = t;
    localStorage.setItem(THEME_KEY, t);
    const modal = document.getElementById('miniGameModal');
    modal?.classList.toggle('mg-theme-kawaii', t === 'kawaii');
    document.getElementById('mgThemeKawaiiBtn')?.classList.toggle('is-theme-active', t === 'kawaii');
    document.getElementById('mgThemeDarkBtn')?.classList.toggle('is-theme-active', t === 'dark');
    if (notify) {
      sfx.pickup();
      const act = getActiveAlly();
      if (act) addFloatText(act.x, act.y - 68, t === 'kawaii' ? '🌸 ¡MODO KAWAII!' : '💀 MODO DARK', t === 'kawaii' ? '#f9a8d4' : '#e2e8f0', true);
    }
  }

  function setTheme(mode) { applyTheme(mode, true); }

  // ==================== TRANSICIONES ====================
  function enterHub(showWelcome = true) {
    closeDialogue();
    game.mode = 'hub'; game.paused = false; game.stageCleared = false;
    game.enemies = []; game.corpses = []; game.projectiles = []; game.playerProjs = [];
    game.pickups = []; game.rings = []; game.vfx = []; game.cages = [];
    game.crates = []; game.shockwaves = []; game.hazards = [];
    game.exitDoor.active = false;
    game.cutinTimer = 0; game.stageCutinDone = false;
    document.getElementById('mgCutinBanner')?.classList.add('hidden');
    const ph = getCurrentPhase(); const pnum = ph ? ph.phase : 1;
    const st = ph ? (ph.stages[PHASE_META[pnum]?.hubStage ?? 0] || ph.stages[0]) : null;
    if (st) { getCachedImage(st.src); syncArenaBounds(st); }
    if (!game.squad.length) initSquad();
    const yMid = Math.round((game.arena.top + game.arena.bottom) / 2);
    game.squad.forEach((a, i) => {
      a.alive = true; a.hp = Math.max(a.hp, 2);
      a.x = Math.max(46, 118 - i * 28); a.y = yMid + (i % 2 === 0 ? 6 : -10);
      a.z = 0; a.vz = 0; a.facing = 1; a.blocking = false;
    });
    setupNpcs(); game.stageBanner = 2.0; sfx.setMood('peaceful');
    updateOverlays(); updateHud(); renderSquadBar(); sfx.startBgm();
    if (showWelcome && game.npcs[0]) addFloatText(game.npcs[0].x, game.npcs[0].y - 72, 'Habla con los NPCs [E]', '#f5d68e', true);
  }

  function startMatch() {
    sfx.ensure();
    game.score = 0; game.combo = 0; game.comboTimer = 0;
    game.phaseIdx = 0; game.stageIdx = 0;
    initSquad();
    enterHub(false);
    const h = getSelectedHero(); const spec = getHeroSpec(h);
    playStorySequence([
      {
        speaker: 'CRÓNICA DEL COLAPSO',
        portrait: '/static/img/game/ui/ico_spirit.png',
        text: 'Hace tiempo, los reinos entraron en colisión. Mundos de otras naciones entraron en guerra, muerte y destrucción...',
        voice: 145, wave: 'sine', mood: 'terror',
      },
      {
        speaker: 'TU MISIÓN',
        portrait: h.portrait,
        text: 'Tu objetivo es salvar a la humanidad del Dragón Carmesí que trae caos y destrucción... aunque una sombra familiar nunca se aparta de tu costado.',
        voice: spec.voice, wave: spec.wave, mood: 'peaceful',
      },
    ], [{ label: '⚔ Comenzar', primary: true, onClick: () => closeDialogue() }]);
  }

  function spawnStageCrates(isBoss) {
    const aBot = game.arena.bottom;
    const aTop = game.arena.top;
    const yMid = Math.round((aTop + aBot) / 2);
    game.crates = [
      { x: 185, y: Math.min(aBot - 8, yMid + 22), hp: 2, maxHp: 2, shake: 0, broken: false },
      { x: isBoss ? W - 210 : W - 135, y: Math.max(aTop + 14, yMid - 16), hp: 2, maxHp: 2, shake: 0, broken: false },
    ];
  }

  function breakCrate(cr) {
    if (!cr || cr.broken) return;
    cr.broken = true;
    sfx.guardBreak();
    addBurst(cr.x, cr.y - 12, '#c28141', 14, 120);
    addBurst(cr.x, cr.y - 12, '#fde047', 6, 90);
    const hasClosedCage = game.cages.some((c) => !c.opened);
    const r = Math.random();
    let kind = 'orb';
    if (hasClosedCage && r < 0.25) kind = 'key';
    else if (r < 0.58) kind = 'orb';
    else if (r < 0.82) kind = 'chest';
    else kind = 'gold';
    game.pickups.push({ x: cr.x, y: cr.y, kind, life: 16 });
    addFloatText(cr.x, cr.y - 34, '¡BOTÍN!', '#fde047', false);
  }

  function startStage(pIdx, sIdx) {
    closeDialogue();
    const prevPhase = game.phaseIdx;
    const nextPhase = pIdx % (game.data?.phases?.length || 5);
    game.phaseIdx = nextPhase;
    game.stageIdx = sIdx % 5;
    game.mode = 'combat'; game.paused = false; game.stageCleared = false;
    game.enemies = []; game.corpses = []; game.projectiles = []; game.playerProjs = [];
    game.pickups = []; game.rings = []; game.vfx = []; game.shockwaves = []; game.hazards = [];
    game.exitDoor.active = false;
    game.cutinTimer = 0; game.stageCutinDone = false;
    document.getElementById('mgCutinBanner')?.classList.add('hidden');
    const st = getCurrentStage();
    if (st) { getCachedImage(st.src); syncArenaBounds(st); }
    if (!game.squad.length) initSquad();
    let dismissedAlly = false;
    if (nextPhase !== prevPhase && game.squad.length > 1) {
      const keeper = getActiveAlly() || game.squad[0];
      game.squad = [keeper];
      game.activeIdx = 0;
      dismissedAlly = true;
    }
    const yMid = Math.round((game.arena.top + game.arena.bottom) / 2);
    game.squad.forEach((a, i) => {
      if (!a.alive) { a.alive = true; a.hp = 2; }
      a.x = Math.max(42, 108 - i * 24); a.y = yMid + (i % 2 === 0 ? 8 : -10);
      a.z = 0; a.vz = 0; a.facing = 1; a.blocking = false;
    });
    if (!game.squad[game.activeIdx]?.alive) game.activeIdx = 0;
    if (dismissedAlly) addFloatText(140, yMid - 64, 'Tu aliado regresa al Santuario', '#f4b8c8', true);
    const pnum = st ? st.phase : 1;
    const meta = PHASE_META[pnum] || PHASE_META[1];
    const isBoss = st && st.type === 'arena_jefe';
    spawnStageCrates(isBoss);
    spawnStageCage();
    game.stageBanner = 2.2;

    sfx.setMood(isBoss ? 'boss' : meta.mood);
    sfx.portal();

    game.spawnLeft = isBoss ? 6 + game.phaseIdx : 8 + game.phaseIdx * 3 + game.stageIdx;
    game.spawnTimer = 0.5;

    if (isBoss) {
      const isDrag = meta.bossKind === 'dragon';
      const maxHp = isDrag ? 135 : 54 + pnum * 14;
      const bx = W - 115; const by = yMid;
      const bSpec = BESTIARY_SPECS[meta.bossKind] || { scale: 1.15, canJump: false, canBlock: true };
      const bossEnt = {
        kind: meta.bossKind, boss: true, bossName: meta.bossName, isDragon: isDrag,
        x: bx, y: by, z: 0, vz: 0, hp: maxHp, maxHp,
        speed: isDrag ? 68 : 64,
        scale: isDrag ? 1.78 : (bSpec.scale * 1.56),
        radius: isDrag ? 42 : 30,
        canJump: !isDrag && bSpec.canJump, canBlock: !isDrag,
        hitFlash: 0, hurtTimer: 0, windupTimer: 0, attackAnim: 0,
        attackDur: isDrag ? 0.72 : 0.45,
        blocking: false, blockTimer: 0, blockCd: 3.4, jumpCd: 3.0,
        shootCd: 1.35, meleeCd: 0.8, shockCd: isDrag ? 4.0 : 4.6, hazardCd: 3.2,
        dashTimer: 0, dashDx: -1, summoned: false, phase2Cutin: false,
        facing: -1, walkPhase: 0,
        slowTimer: 0, rootTimer: 0, burnTimer: 0, markTimer: 0, stunTimer: 0,
        score: 1400 + pnum * 400,
      };
      game.enemies.push(bossEnt);
      spawnVfx('fx_dust', bx, by + 6, 6, 64, 64, 12, isDrag ? 2.1 : 1.5, 1);
      game.stageCutinDone = true;
      setTimeout(() => { if (game.mode === 'combat' && game.enemies.includes(bossEnt)) triggerEnemyCutin(bossEnt, meta.bossTaunt || '¡TE VOY A DERROTAR!', '⚔ JEFE DE FASE'); }, 220);
    }

    updateOverlays(); updateHud(); renderSquadBar(); sfx.startBgm();
    if (game.stageIdx === 0 && meta.chapter) {
      const h = getSelectedHero(); const spec = getHeroSpec(h);
      openDialogue(
        meta.chapter, h.portrait, meta.lore,
        [{ label: '⚔ Avanzar', primary: true, onClick: () => closeDialogue() }],
        spec.voice, spec.wave
      );
    }
  }

  function spawnEnemy(forcedX = null, forcedY = null) {
    const ph = getCurrentPhase(); const pnum = ph ? ph.phase : 1;
    const pool = (PHASE_META[pnum] || PHASE_META[1]).mobs;
    const kind = pool[Math.floor(Math.random() * pool.length)];
    const sp = BESTIARY_SPECS[kind] || BESTIARY_SPECS.goblin_daga;
    const fromRight = Math.random() < 0.75;
    const x = forcedX !== null ? forcedX : (fromRight ? W - 26 : 30);
    const y = forcedY !== null ? forcedY : (game.arena.top + 8 + Math.random() * (game.arena.bottom - game.arena.top - 16));
    const eHp = Math.round((sp.hp + pnum * 1.6) * 1.55);

    const eEnt = {
      kind, boss: false, isDragon: false,
      x, y, z: 0, vz: 0,
      hp: eHp, maxHp: eHp,
      speed: sp.speed + pnum * 2 + 10, scale: sp.scale, radius: sp.r, ranged: sp.ranged,
      projCol: sp.col || '#fb923c',
      canJump: sp.canJump, canBlock: sp.canBlock,
      hitFlash: 0, hurtTimer: 0, windupTimer: 0, attackAnim: 0, attackDur: 0.36,
      blocking: false, blockTimer: 0, blockCd: 2.3 + Math.random() * 2.0,
      jumpCd: 1.9 + Math.random() * 2.1,
      shootCd: (sp.cd || 2.0) * (0.58 + Math.random() * 0.5),
      meleeCd: 0.5, facing: fromRight ? -1 : 1, walkPhase: Math.random() * 6,
      slowTimer: 0, rootTimer: 0, burnTimer: 0, markTimer: 0, stunTimer: 0,
      score: sp.score,
    };
    game.enemies.push(eEnt);
    if (!forcedX && !game.stageCutinDone && !game.dialogueOpen && game.cutinTimer <= 0) {
      game.stageCutinDone = true;
      triggerEnemyCutin(eEnt, sp.taunt || '¡TE VOY A DERROTAR!', '✦ DESAFIANTE');
    }
  }

  // ==================== VFX / COMBATE ====================
  function spawnVfx(key, x, y, frames, cw, ch, fps = 14, scale = 1, facing = 1) {
    game.vfx.push({ key, x, y, frames, cw, ch, fps, scale, facing, age: 0, dur: frames / fps });
  }
  function addRing(x, y, maxR, color, dur = 0.35) { game.rings.push({ x, y, maxR, color, age: 0, dur }); }
  function addBurst(x, y, color, count = 10, spd = 110) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2; const v = (0.35 + Math.random() * 0.75) * spd;
      game.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14, life: 0.24 + Math.random() * 0.3, maxLife: 0.54, size: Math.random() > 0.45 ? 3 : 2, color });
    }
  }
  function addFloatText(x, y, text, color = '#f0dfc0', big = false) {
    game.floatTexts.push({ x: x + (Math.random() - 0.5) * 14, y, vy: big ? -42 : -30, text, color, big, life: big ? 1.0 : 0.74, maxLife: big ? 1.0 : 0.74 });
  }
  function addScore(points) {
    game.score += points;
    if (game.score > game.highScore) { game.highScore = game.score; localStorage.setItem(HS_KEY, String(game.highScore)); }
  }
  function getComboMultiplier() { return game.combo >= 12 ? 5 : game.combo >= 6 ? 3 : game.combo >= 3 ? 2 : 1; }

  function hitEnemy(e, rawDmg, knockX = 0, knockY = 0, isHeavy = false) {
    // Bloqueo enemigo -> solo Especial / Salto / Parry rompe la guardia
    if (e.blocking) {
      if (isHeavy) {
        e.blocking = false; e.blockTimer = 0; e.stunTimer = 1.4; e.hitFlash = 0.16;
        sfx.guardBreak();
        addRing(e.x, e.y - 24, 52, '#fbbf24', 0.32);
        addFloatText(e.x, e.y - 58, '¡GUARDIA ROTA!', '#fde047', true);
        rawDmg = Math.round(rawDmg * 1.4);
      } else {
        rawDmg = Math.max(1, Math.floor(rawDmg * 0.5));
        sfx.block();
        addBurst(e.x, e.y - 26, '#cbd5e1', 6, 80);
        addFloatText(e.x, e.y - 46, 'BLOQUEADO', '#cbd5e1', false);
      }
    }
    const mult = e.markTimer > 0 ? 1.5 : 1;
    const dmg = Math.max(1, Math.round(rawDmg * mult));
    e.hp -= dmg; e.hitFlash = 0.12; e.hurtTimer = 0.18; e.windupTimer = 0;
    const pushMul = e.boss ? 0.32 : 1;
    e.x = Math.max(game.arena.left, Math.min(game.arena.right, e.x + knockX * pushMul));
    e.y = Math.max(game.arena.top, Math.min(game.arena.bottom, e.y + knockY * pushMul));
    addBurst(e.x, e.y - 26, isHeavy ? '#fde047' : '#ef4444', isHeavy ? 11 : 7, 120);
    addFloatText(e.x, e.y - 46 - (e.z || 0), isHeavy ? `-${dmg}!` : `-${dmg}`, isHeavy ? '#fde047' : (e.markTimer > 0 ? '#f43f5e' : '#f0dfc0'), isHeavy);
    return e.hp <= 0;
  }

  function processEnemyDeaths() {
    let kills = 0;
    for (let i = game.enemies.length - 1; i >= 0; i--) {
      const e = game.enemies[i]; if (e.hp > 0) continue;
      kills++; game.combo++; game.comboTimer = 2.8;
      const mult = getComboMultiplier(); const gained = e.score * mult;
      addScore(gained);
      addFloatText(e.x, e.y - 58, mult > 1 ? `+${gained} x${mult}` : `+${gained}`, mult >= 3 ? '#fbbf24' : '#7dd3fc', e.boss || mult >= 3);
      addBurst(e.x, e.y - 22, e.boss ? '#fbbf24' : '#e2e8f0', e.boss ? 32 : 14, e.boss ? 175 : 115);

      if (e.isDragon) {
        game.corpses.push({ kind: 'dragon', isDragon: true, animatedDeath: true, age: 0, x: e.x, y: e.y, facing: e.facing, scale: e.scale, life: 2.0, maxLife: 2.0 });
        spawnVfx('fx_dust', e.x, e.y + 4, 6, 64, 64, 10, 1.7, e.facing);
      } else {
        game.corpses.push({ kind: e.kind, isDragon: false, x: e.x, y: e.y, facing: e.facing, scale: e.scale, life: e.boss ? 2.2 : 1.5, maxLife: e.boss ? 2.2 : 1.5 });
      }
      // Drops: llave del alma (si hay jaula cerrada), cofre o pila de oro
      const hasClosedCage = game.cages.some((c) => !c.opened);
      const r = Math.random();
      if (hasClosedCage && r < 0.28) {
        game.pickups.push({ x: e.x, y: e.y, kind: 'key', life: 16 });
      } else if (r < (e.boss ? 1.0 : 0.48)) {
        const act = getActiveAlly();
        const needHeal = act && act.hp <= act.maxHp - 2;
        game.pickups.push({ x: e.x, y: e.y, kind: e.boss ? 'chest' : (Math.random() < (needHeal ? 0.56 : 0.36) ? 'chest' : 'gold'), life: 12 });
      }
      game.enemies.splice(i, 1);
      sfx.kill(game.combo); updateHud();
    }
    if (kills > 0) { game.hitstop = Math.min(0.036, 0.016 + kills * 0.008); game.shake = Math.min(7, 2.5 + kills * 1.2); }
  }

  // ==================== ACCIONES DE ALIADO (JUGADOR E IA) ====================
  function performAllyAttack(a, isPossessed = true) {
    if (!a || !a.alive || a.attackCd > 0 || a.blocking) return;
    const h = a.hero; const spec = a.spec;
    // Lógica de recarga / recursos por arquetipo
    if (a.resType === 'arrows') {
      if (a.reloadTimer > 0) return;
      if (a.res <= 0) {
        a.reloadTimer = 1.05;
        if (isPossessed) addFloatText(a.x, a.y - 54 - a.z, 'RECARGA...', '#bef264', false);
        return;
      }
      a.res--;
      if (a.res <= 0) {
        a.reloadTimer = 1.05;
        if (isPossessed) addFloatText(a.x, a.y - 54 - a.z, 'RECARGANDO...', '#bef264', false);
      }
    } else if (a.resType === 'mana') {
      if (a.res < 12) {
        if (isPossessed) addFloatText(a.x, a.y - 54 - a.z, 'SIN MANÁ', '#38bdf8', false);
        return;
      }
      a.res = Math.max(0, a.res - 12);
    }

    const spiritBoost = isPossessed ? 1.3 : 0.85;
    const isHammer = h.classKey === 'knight_crimson' && a.powerTimer > 0;
    const isAir = a.z > 8;
    a.attackDur = isHammer ? 0.22 : Math.max(0.18, spec.cd - 0.03);
    a.attackCd = (isHammer ? 0.23 : spec.cd) * (isPossessed ? 1 : 1.45);
    a.attackAnim = a.attackDur;

    if (spec.ranged) {
      if (isPossessed) sfx.shoot();
      game.playerProjs.push({
        x: a.x + a.facing * 24, y: a.y - 30 - a.z,
        vx: a.facing * spec.projSpd, vy: 0,
        dmg: Math.max(1, Math.round(spec.dmg * spiritBoost)),
        col: spec.projCol,
        size: h.classKey === '03_piromante' ? 11 : 8,
        pierce: false, heavy: isAir, life: 1.8, hitIds: new Set(),
      });
      if (isPossessed) updateHud();
      return;
    }

    if (isPossessed) sfx.slash(isHammer);
    const range = isHammer ? 76 : spec.range;
    let dmg = Math.max(1, Math.round((isHammer ? 4 : spec.dmg) * spiritBoost));
    let furyCrit = false;
    if (a.resType === 'fury' && a.res >= 100) {
      furyCrit = true; a.res = 0; dmg = Math.round(dmg * 1.6);
      if (isPossessed) {
        addFloatText(a.x, a.y - 62 - a.z, '¡FURIA CRÍTICA!', '#fb923c', true);
        addBurst(a.x, a.y - 24 - a.z, '#fb923c', 12, 130);
      }
    }
    const reachX = a.x + a.facing * (isHammer ? 38 : 32);
    const reachY = a.y - 16 - a.z;
    if (isHammer) spawnVfx('fx_dust', reachX, a.y + 2 - a.z, 6, 64, 64, 16, 0.95, a.facing);

    // Golpear jaulas y cajas destructibles
    if (isPossessed) {
      for (const cg of game.cages) {
        if (!cg.opened && Math.hypot(cg.x - reachX, cg.y - (a.y - 16)) < 48) {
          cg.hp--; cg.shake = 0.22; sfx.block();
          addBurst(cg.x, cg.y - 20, '#e2e8f0', 7, 90);
          if (cg.hp <= 0) rescueCage(cg);
        }
      }
      for (const cr of game.crates) {
        if (!cr.broken && Math.hypot(cr.x - reachX, (cr.y - 12) - reachY) < 46) {
          cr.hp--; cr.shake = 0.2; sfx.hit();
          addBurst(cr.x, cr.y - 12, '#c28141', 6, 85);
          if (cr.hp <= 0) breakCrate(cr);
        }
      }
    }

    let hits = 0;
    for (const e of game.enemies) {
      const d = Math.hypot(e.x - reachX, (e.y - 16 - (e.z || 0)) - reachY);
      if (d <= e.radius + range * 0.65) {
        const ka = Math.atan2(e.y - a.y, e.x - a.x);
        hitEnemy(e, dmg, Math.cos(ka) * (isHammer ? 30 : 20), Math.sin(ka) * 10, isHammer || isAir || furyCrit);
        hits++;
      }
    }
    if (hits > 0) {
      if (a.resType === 'fury' && !furyCrit) a.res = Math.min(a.maxRes, a.res + hits * 14);
      if (isPossessed) { game.shake = Math.min(6, 2 + hits); sfx.hit(); updateHud(); }
      processEnemyDeaths();
    }
  }

  function performSpecial() {
    const p = getActiveAlly();
    if (!p || !p.alive || p.skillCd > 0 || game.mode !== 'combat' || game.dialogueOpen) return;
    if (p.resType === 'mana' && p.res < 30) {
      addFloatText(p.x, p.y - 54 - p.z, 'MANÁ BAJO (30)', '#38bdf8', false);
      return;
    }
    if (p.resType === 'mana') p.res = Math.max(0, p.res - 30);
    else if (p.resType === 'arrows') { p.res = p.maxRes; p.reloadTimer = 0; }
    else if (p.resType === 'fury' && p.res >= 100) {
      p.res = 0;
      addFloatText(p.x, p.y - 84 - p.z, '¡ESPECIAL DE FURIA!', '#fb923c', true);
    }
    const h = p.hero; const spec = p.spec;
    p.skillCd = spec.spCd; p.skillDur = 0.44; p.skillAnim = p.skillDur;
    sfx.special(); sfx.voiceShout(spec.voice, spec.wave);
    addFloatText(p.x, p.y - 72 - p.z, h.skill.toUpperCase(), spec.color, true);
    updateHud();

    switch (h.classKey) {
      case 'knight_crimson': p.powerTimer = p.powerMax; addRing(p.x, p.y - 14, 76, '#fbbf24', 0.4); break;
      case '01_arcanista':
        addRing(p.x + p.facing * 95, p.y - 14, 96, '#38bdf8', 0.48);
        game.enemies.forEach((e) => { if (Math.hypot(e.x - (p.x + p.facing * 95), e.y - p.y) < 120) { e.slowTimer = 3.5; hitEnemy(e, 5, 0, 0, true); } });
        break;
      case '02_druida':
        game.squad.forEach((al) => { if (al.alive) al.hp = Math.min(al.maxHp, al.hp + 1); });
        addRing(p.x, p.y - 10, 140, '#4ade80', 0.48);
        addFloatText(p.x, p.y - 54, 'ESCUADRÓN +1 ♥', '#86efac', true);
        game.enemies.forEach((e) => { if (Math.hypot(e.x - p.x, e.y - p.y) < 140) { e.rootTimer = 2.8; hitEnemy(e, 3, 0, 0, true); } });
        updateHud(); renderSquadBar();
        break;
      case '03_piromante':
        addRing(p.x + p.facing * 120, p.y - 16, 118, '#f97316', 0.5);
        spawnVfx('fx_dragon_fire', p.x + p.facing * 120, p.y - 14, 7, 64, 80, 14, 1.35, p.facing);
        game.enemies.forEach((e) => { if (Math.hypot(e.x - (p.x + p.facing * 120), e.y - p.y) < 130) { e.burnTimer = 3.2; hitEnemy(e, 6, Math.sign(e.x - p.x) * 18, 0, true); } });
        break;
      case '04_ocultista':
        addRing(p.x, p.y - 16, 180, '#f43f5e', 0.46);
        game.enemies.forEach((e) => { if (Math.hypot(e.x - p.x, e.y - p.y) < 195) { e.markTimer = 5.5; hitEnemy(e, 4, 0, 0, true); } });
        break;
      case '05_guardabosques':
        [-0.28, -0.14, 0, 0.14, 0.28].forEach((a) => {
          game.playerProjs.push({ x: p.x + p.facing * 20, y: p.y - 30 - p.z, vx: p.facing * Math.cos(a) * 410, vy: Math.sin(a) * 410, dmg: 4, col: '#bef264', size: 8, pierce: true, heavy: true, life: 1.5, hitIds: new Set() });
        });
        break;
      case '06_sombra': {
        const target = [...game.enemies].sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
        if (target) {
          addBurst(p.x, p.y - 20, '#818cf8', 12, 110);
          p.x = Math.max(game.arena.left, Math.min(game.arena.right, target.x - p.facing * 26));
          p.y = target.y; p.invuln = Math.max(p.invuln, 0.5);
          hitEnemy(target, 8, p.facing * 24, 0, true);
          spawnVfx('fx_dust', target.x, target.y + 2, 6, 64, 64, 16, 1.0, p.facing);
        }
        break;
      }
      case '07_monje':
        game.playerProjs.push({ x: p.x + p.facing * 26, y: p.y - 24 - p.z, vx: p.facing * 320, vy: 0, dmg: 6, col: '#38bdf8', size: 20, pierce: true, heavy: true, life: 0.9, hitIds: new Set() });
        break;
      case '08_orco_duelista':
        addRing(p.x, p.y - 18, 96, '#f87171', 0.36);
        game.enemies.forEach((e) => { if (Math.hypot(e.x - p.x, e.y - p.y) < 105) hitEnemy(e, 7, Math.sign(e.x - p.x) * 32, 0, true); });
        break;
      case '09_barbaro':
        game.shake = 8; addRing(p.x, p.y, 120, '#f59e0b', 0.44);
        spawnVfx('fx_dust', p.x, p.y + 4, 6, 64, 64, 14, 1.6, p.facing);
        game.enemies.forEach((e) => { if (Math.hypot(e.x - p.x, e.y - p.y) < 130) { e.stunTimer = 2.4; hitEnemy(e, 6, Math.sign(e.x - p.x) * 28, 0, true); } });
        break;
      case '10_paladin':
        p.shieldTimer = 3.8; addRing(p.x, p.y - 20, 80, '#facc15', 0.45);
        addFloatText(p.x, p.y - 50, 'ESCUDO RADIANTE', '#fef08a', true);
        break;
      case '11_orco_conquistador':
        p.dashDx = p.facing; p.dashDy = 0; p.dashTimer = 0.24; p.invuln = Math.max(p.invuln, 0.42);
        spawnVfx('fx_dust', p.x, p.y + 2, 6, 64, 64, 16, 1.25, p.facing);
        game.enemies.forEach((e) => { if (Math.abs(e.y - p.y) < 42 && (e.x - p.x) * p.facing > -10 && Math.abs(e.x - p.x) < 140) hitEnemy(e, 6, p.facing * 48, 0, true); });
        break;
      case '12_enano_defensor':
        p.shieldTimer = 2.6; game.projectiles = []; addRing(p.x, p.y - 16, 112, '#60a5fa', 0.42);
        game.enemies.forEach((e) => { if (Math.hypot(e.x - p.x, e.y - p.y) < 120) { e.stunTimer = 1.6; hitEnemy(e, 5, Math.sign(e.x - p.x) * 44, 0, true); } });
        break;
    }
    processEnemyDeaths();
    game.shake = Math.max(game.shake, 4.5);
  }

  function getMoveVec() {
    let dx = 0; let dy = 0;
    if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) dx -= 1;
    if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) dx += 1;
    if (input.keys.has('ArrowUp') || input.keys.has('KeyW')) dy -= 1;
    if (input.keys.has('ArrowDown') || input.keys.has('KeyS')) dy += 1;
    if (input.joy.active) { dx += input.joy.dx; dy += input.joy.dy; }
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    return { dx, dy };
  }

  function performJump(a) {
    if (!a || !a.alive || a.z > 0) return;
    a.vz = 285;
    if (a === getActiveAlly()) sfx.jump();
    spawnVfx('fx_dust', a.x, a.y + 2, 6, 64, 64, 18, 0.65, a.facing);
  }

  function performDash(a) {
    if (!a || !a.alive || a.dashCd > 0) return;
    const { dx, dy } = getMoveVec();
    a.dashDx = dx || a.facing; a.dashDy = dy;
    a.dashTimer = 0.16; a.dashCd = a.dashMaxCd; a.invuln = Math.max(a.invuln, 0.25);
    sfx.dash(); addBurst(a.x, a.y - 8, '#7dd3fc', 9, 95);
    spawnVfx('fx_dust', a.x, a.y + 2, 6, 64, 64, 18, 0.8, a.facing);
  }

  function damageAlly(a, amount = 1, sourceProj = null) {
    if (!a || !a.alive || a.invuln > 0 || game.mode !== 'combat') return;
    const isPoss = a === getActiveAlly();

    if (a.blocking && a.guardStamina > 0) {
      if (a.parryWindow > 0) {
        sfx.parry(); a.invuln = 0.55; a.guardStamina = Math.min(100, a.guardStamina + 25);
        if (a.resType === 'mana') a.res = Math.min(a.maxRes, a.res + 25);
        else if (a.resType === 'fury') a.res = Math.min(a.maxRes, a.res + 30);
        else if (a.resType === 'arrows') { a.res = a.maxRes; a.reloadTimer = 0; }
        game.hitstop = 0.05; game.shake = 5;
        addRing(a.x, a.y - 24 - a.z, 78, '#fde047', 0.36); addBurst(a.x, a.y - 26 - a.z, '#fef08a', 16, 150);
        addFloatText(a.x, a.y - 54 - a.z, '¡PARRY!', '#fde047', true);
        if (isPoss) updateHud();
        game.enemies.forEach((e) => { if (Math.hypot(e.x - a.x, e.y - a.y) < 92) { e.stunTimer = 1.6; e.blocking = false; e.hitFlash = 0.15; } });
        if (sourceProj) {
          game.playerProjs.push({ x: a.x, y: a.y - 26, vx: -sourceProj.vx * 1.45, vy: -sourceProj.vy * 1.2, dmg: 6, col: '#fde047', size: 12, pierce: true, heavy: true, life: 1.5, hitIds: new Set() });
        }
        return;
      }
      a.guardStamina = Math.max(0, a.guardStamina - 35); a.invuln = 0.38;
      if (isPoss) sfx.block();
      addBurst(a.x + a.facing * 14, a.y - 26, '#cbd5e1', 8, 95);
      addFloatText(a.x, a.y - 50, 'BLOQUEO', '#e2e8f0', false);
      return;
    }
    if (a.shieldTimer > 0) {
      a.invuln = 0.45; addBurst(a.x, a.y - 22, '#facc15', 8, 90);
      addFloatText(a.x, a.y - 46, 'ESCUDO', '#fef08a', false);
      if (isPoss) sfx.block(); return;
    }

    a.hp -= amount; a.invuln = isPoss ? 0.95 : 1.05; a.hurtTimer = 0.28;
    if (isPoss) {
      game.combo = 0; game.comboTimer = 0; game.shake = 7;
      sfx.hurt(); sfx.voiceShout(a.spec.voice * 0.85, a.spec.wave);
      const barImg = document.getElementById('mgHpBarImg');
      if (barImg) { barImg.classList.remove('mg-hp-shake'); void barImg.offsetWidth; barImg.classList.add('mg-hp-shake'); }
    }
    addBurst(a.x, a.y - 18, '#ef4444', 12, 120);
    addFloatText(a.x, a.y - 44 - a.z, `-${amount}`, '#f87171', isPoss);

    if (a.hp <= 0) {
      a.hp = 0; a.alive = false;
      addFloatText(a.x, a.y - 56, 'CAÍDO', '#fca5a5', true);
      const hasOtherAlive = game.squad.some((o) => o.alive);
      if (!hasOtherAlive) {
        game.mode = 'gameover'; sfx.stopBgm(); updateOverlays();
      } else if (isPoss) {
        // Reencarnación automática del Espíritu en el siguiente aliado vivo
        switchToNextAlly(true);
        addFloatText(a.x, a.y - 72, '¡REENCARNANDO!', '#67e8f9', true);
      }
    }
    updateHud(); renderSquadBar();
  }

  // ==================== IA AUTÓNOMA DE ALIADOS ====================
  function updateAllyAI(a, leader, dt) {
    if (!a.alive) return;
    if (game.mode === 'hub') {
      const targetX = leader.x - leader.facing * (44 + game.squad.indexOf(a) * 24);
      const targetY = leader.y + (game.squad.indexOf(a) % 2 === 0 ? 12 : -12);
      const dx = targetX - a.x; const dy = targetY - a.y; const d = Math.hypot(dx, dy);
      if (d > 14) {
        a.x += (dx / d) * 105 * dt; a.y += (dy / d) * 85 * dt;
        a.facing = dx >= 0 ? 1 : -1; a.moving = true; a.runPhase += dt * 8;
      } else a.moving = false;
      a.blocking = false;
      return;
    }

    // IA de combate autónoma
    a.aiHealCd = Math.max(0, a.aiHealCd - dt);
    // Druida aliado cura al escuadrón periódicamente
    if (a.hero.classKey === '02_druida' && a.aiHealCd <= 0) {
      const wounded = game.squad.find((o) => o.alive && o.hp < o.maxHp);
      if (wounded) {
        a.aiHealCd = 7.0; wounded.hp = Math.min(wounded.maxHp, wounded.hp + 1);
        addRing(wounded.x, wounded.y - 12, 42, '#4ade80', 0.4);
        addFloatText(wounded.x, wounded.y - 46, '+1 ♥', '#86efac', false);
        updateHud(); renderSquadBar();
      }
    }

    // Saltar proyectiles cercanos
    if (a.z === 0 && Math.random() < 0.04) {
      const danger = game.projectiles.find((b) => Math.hypot(b.x - a.x, b.y - (a.y - 20)) < 54);
      if (danger) performJump(a);
    }

    const nearest = [...game.enemies].sort((e1, e2) => Math.hypot(e1.x - a.x, e1.y - a.y) - Math.hypot(e2.x - a.x, e2.y - a.y))[0];
    if (!nearest) {
      // Seguir al poseído
      const dx = leader.x - a.x; const dy = leader.y - a.y; const d = Math.hypot(dx, dy);
      if (d > 58) { a.x += (dx / d) * 105 * dt; a.y += (dy / d) * 82 * dt; a.facing = dx >= 0 ? 1 : -1; a.moving = true; a.runPhase += dt * 8; }
      else a.moving = false;
      a.blocking = false; return;
    }

    const dx = nearest.x - a.x; const dy = nearest.y - a.y; const dist = Math.hypot(dx, dy) || 1;
    a.facing = dx >= 0 ? 1 : -1;

    // Bloquear si poca vida y enemigo muy cerca
    if (a.hp <= 2 && dist < 44 && !a.spec.ranged && a.guardStamina > 30) {
      a.blocking = true; a.moving = false;
      return;
    }
    a.blocking = false;

    if (a.spec.ranged) {
      const desired = 190;
      if (dist < 110) { a.x -= (dx / dist) * a.spec.spd * 0.68 * dt; a.moving = true; a.runPhase += dt * 7; }
      else if (dist > desired + 40) { a.x += (dx / dist) * a.spec.spd * 0.72 * dt; a.y += (dy / dist) * a.spec.spd * 0.6 * dt; a.moving = true; a.runPhase += dt * 7; }
      else { a.y += (dy / dist) * 58 * dt; a.moving = false; }
      if (Math.abs(dy) < 38) performAllyAttack(a, false);
    } else {
      if (dist > 44) {
        a.x += (dx / dist) * a.spec.spd * 0.82 * dt; a.y += (dy / dist) * a.spec.spd * 0.68 * dt;
        a.moving = true; a.runPhase += dt * 8.5;
      } else {
        a.moving = false; performAllyAttack(a, false);
      }
    }
    a.x = Math.max(game.arena.left, Math.min(game.arena.right, a.x));
    a.y = Math.max(game.arena.top, Math.min(game.arena.bottom, a.y));
  }

  function onStageCleared() {
    if (game.stageCleared) return;
    game.stageCleared = true; sfx.heal();
    const st = getCurrentStage();
    const isLastOfPhase = game.stageIdx === 4;
    const isFinalVictory = game.phaseIdx === 4 && isLastOfPhase;
    const nextP = isLastOfPhase ? (game.phaseIdx + 1) % 5 : game.phaseIdx;
    const nextS = isLastOfPhase ? 0 : game.stageIdx + 1;
    const yMid = Math.round((game.arena.top + game.arena.bottom) / 2);
    game.exitDoor = { active: true, x: W - 46, y: yMid, nextP, nextS, isFinal: isFinalVictory };
    const h = getSelectedHero(); const spec = getHeroSpec(h);
    const ph = getCurrentPhase(); const pnum = ph ? ph.phase : 1;
    const meta = PHASE_META[pnum] || PHASE_META[1];

    if (isFinalVictory) {
      playStorySequence([
        {
          speaker: 'DRAGÓN CARMESÍ',
          portrait: '/static/img/game/dragon_icon.png',
          text: 'Al caer el dragón, su voz retumba entre las cenizas: "Yo no causé la colisión de mundos... solo contenía la destrucción que trajiste contigo."',
          voice: 95, wave: 'sawtooth',
        },
        {
          speaker: 'LA SOMBRA A TU LADO',
          portrait: '/static/img/game/ui/ico_spirit.png',
          text: 'Miras a tu costado. El espíritu que te acompañó en cada batalla se detiene frente a ti... y al disiparse la niebla, refleja tu propio rostro.',
          voice: 128, wave: 'sine', mood: 'terror',
        },
        {
          speaker: 'EL VERDADERO ENEMIGO',
          portrait: h.portrait,
          text: `Te das cuenta de la verdad: el verdadero enemigo siempre lo has tenido al lado tuyo... y eres tú mismo. (Puntuación final: ${game.score}).`,
          voice: spec.voice, wave: spec.wave, mood: 'terror',
        },
      ], [
        { label: '🔄 Nuevo Ciclo', primary: true, onClick: () => startMatch() },
        { label: '🚪 Recorrer', onClick: () => { closeDialogue(); addFloatText(game.exitDoor.x - 16, game.exitDoor.y - 68, 'CRUZA EL FINAL →', '#fde047', true); } },
        { label: '🏕 Santuario', onClick: () => enterHub(false) },
      ]);
      return;
    }

    openDialogue(
      'ZONA DESPEJADA', h.portrait,
      isLastOfPhase
        ? `${meta.outro} Entra por la puerta →`
        : `"${st?.name || ''}" despejada. Cierra el menú para explorar o entra por la puerta →`,
      [
        { label: isLastOfPhase ? `➡ Fase ${nextP + 1}` : '➡ Siguiente Zona', primary: true, onClick: () => startStage(nextP, nextS) },
        { label: '🚪 Recorrer', onClick: () => { closeDialogue(); addFloatText(game.exitDoor.x - 16, game.exitDoor.y - 68, 'ENTRA POR LA PUERTA →', '#fde047', true); } },
        { label: '🎭 Héroes', onClick: () => { closeDialogue(); openHeroSelect(); } },
        { label: '🏕 Santuario', onClick: () => enterHub(false) },
      ],
      spec.voice, spec.wave
    );
  }

  // ==================== UPDATE LOOP ====================
  function update(dt) {
    game.time += dt;
    for (const em of game.embers) {
      em.x += (em.vx + Math.sin(game.time * 2 + em.phase) * 8) * dt; em.y += em.vy * dt;
      if (em.y < -4) { em.y = H + 4; em.x = Math.random() * W; }
      if (em.x < -6) em.x = W + 4; if (em.x > W + 6) em.x = -4;
    }

    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 20);
    if (game.stageBanner > 0) game.stageBanner = Math.max(0, game.stageBanner - dt);
    if (game.cutinTimer > 0) {
      game.cutinTimer = Math.max(0, game.cutinTimer - dt);
      if (game.cutinTimer <= 0) document.getElementById('mgCutinBanner')?.classList.add('hidden');
    }
    if (game.mode === 'title' || game.mode === 'gameover' || game.paused) return;
    if (game.hitstop > 0) { game.hitstop = Math.max(0, game.hitstop - dt); return; }

    // Actualizar transferencia animada del Espíritu Poseedor
    if (game.spirit.transferring) {
      game.spirit.t += dt / game.spirit.dur;
      const t = Math.min(1, game.spirit.t);
      const ease = 1 - Math.pow(1 - t, 3);
      game.spirit.x = game.spirit.fx + (game.spirit.tx - game.spirit.fx) * ease;
      game.spirit.y = game.spirit.fy + (game.spirit.ty - game.spirit.fy) * ease - Math.sin(t * Math.PI) * 34;
      game.spirit.trail.push({ x: game.spirit.x, y: game.spirit.y, life: 0.25 });
      if (t >= 1) {
        game.spirit.transferring = false;
        game.activeIdx = game.spirit.toIdx;
        const nHost = getActiveAlly();
        if (nHost) {
          nHost.invuln = Math.max(nHost.invuln, 0.55);
          if (nHost.resType === 'arrows') { nHost.res = nHost.maxRes; nHost.reloadTimer = 0; }
          addRing(nHost.x, nHost.y - 16 - nHost.z, 62, '#67e8f9', 0.36);
          addFloatText(nHost.x, nHost.y - 62 - nHost.z, '¡POSEÍDO!', '#67e8f9', true);
          sfx.voiceShout(nHost.spec.voice, nHost.spec.wave);
        }
        updateHeroVisuals(); updateHud(); renderSquadBar();
      }
    } else {
      const act = getActiveAlly();
      if (act) {
        const hoverY = act.y - 58 - act.z + Math.sin(game.time * 6) * 3;
        game.spirit.x += (act.x - game.spirit.x) * Math.min(1, dt * 16);
        game.spirit.y += (hoverY - game.spirit.y) * Math.min(1, dt * 16);
        if (Math.random() < 0.35) game.spirit.trail.push({ x: game.spirit.x + (Math.random() - 0.5) * 6, y: game.spirit.y + 4, life: 0.22 });
      }
    }
    for (let i = game.spirit.trail.length - 1; i >= 0; i--) {
      game.spirit.trail[i].life -= dt; if (game.spirit.trail[i].life <= 0) game.spirit.trail.splice(i, 1);
    }

    // Cambio de aliado (Tab / R / icono Espíritu)
    if (input.switchQueued && !game.dialogueOpen) {
      switchToNextAlly(false);
      input.switchQueued = false;
    }

    // Actualizar todos los miembros del escuadrón
    const p = getActiveAlly();
    if (!p) return;
    game.squad.forEach((a, idx) => {
      a.invuln = Math.max(0, a.invuln - dt); a.attackCd = Math.max(0, a.attackCd - dt);
      a.attackAnim = Math.max(0, a.attackAnim - dt); a.skillCd = Math.max(0, a.skillCd - dt);
      a.skillAnim = Math.max(0, a.skillAnim - dt); a.dashCd = Math.max(0, a.dashCd - dt);
      a.powerTimer = Math.max(0, a.powerTimer - dt); a.shieldTimer = Math.max(0, a.shieldTimer - dt);
      a.hurtTimer = Math.max(0, a.hurtTimer - dt); a.stepDustCd = Math.max(0, a.stepDustCd - dt);
      a.parryWindow = Math.max(0, a.parryWindow - dt);
      // Recarga / regeneración de recurso por clase
      if (a.resType === 'mana') a.res = Math.min(a.maxRes, a.res + 24 * dt);
      else if (a.resType === 'arrows' && a.reloadTimer > 0) {
        a.reloadTimer -= dt;
        if (a.reloadTimer <= 0) { a.reloadTimer = 0; a.res = a.maxRes; if (idx === game.activeIdx) updateHud(); }
      }
      // Física vertical lineal
      if (a.z > 0 || a.vz !== 0) {
        a.z += a.vz * dt; a.vz -= 720 * dt;
        if (a.z <= 0) {
          a.z = 0; a.vz = 0;
          spawnVfx('fx_dust', a.x, a.y + 2, 6, 64, 64, 18, 0.52, a.facing);
        }
      }
      if (a.blocking) a.guardStamina = Math.max(0, a.guardStamina - dt * 16);
      else a.guardStamina = Math.min(100, a.guardStamina + dt * 28);
      if (idx !== game.activeIdx && !game.dialogueOpen) updateAllyAI(a, p, dt);
    });
    updateResourcePill(p);

    // Control directo del huésped poseído
    const wantBlock = !game.dialogueOpen && game.mode === 'combat' && (input.blockHeld || input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') || input.keys.has('KeyC'));
    if (wantBlock && p.guardStamina > 2 && p.z === 0) {
      if (!p.wasBlocking) p.parryWindow = 0.24;
      p.blocking = true;
    } else p.blocking = false;
    p.wasBlocking = p.blocking;

    document.getElementById('mgTouchSpecial')?.classList.toggle('is-cooldown', p.skillCd > 0);
    document.getElementById('mgTouchDash')?.classList.toggle('is-cooldown', p.dashCd > 0);

    if (!game.dialogueOpen && p.alive) {
      if (p.dashTimer > 0) {
        p.dashTimer -= dt; p.x += p.dashDx * 380 * dt; p.y += p.dashDy * 260 * dt; p.moving = true;
      } else {
        const { dx, dy } = getMoveVec();
        let spd = p.spec.spd * 1.37; // Mayor agilidad del Espíritu Poseedor (+37% vel)
        if (p.blocking) spd *= 0.52;
        p.x += dx * spd * dt; p.y += dy * spd * 0.78 * dt;
        p.moving = dx !== 0 || dy !== 0;
        if (p.moving) {
          p.runPhase += dt * 9.5; if (dx !== 0) p.facing = dx > 0 ? 1 : -1;
          if (p.z === 0 && p.stepDustCd <= 0) { p.stepDustCd = 0.16; game.particles.push({ x: p.x, y: p.y - 2, vx: -dx * 16, vy: -12, life: 0.22, maxLife: 0.22, size: 2, color: '#67e8f9' }); }
        }
      }
      p.x = Math.max(game.arena.left, Math.min(game.arena.right, p.x));
      p.y = Math.max(game.arena.top, Math.min(game.arena.bottom, p.y));
    } else p.moving = false;

    if (input.jumpQueued || input.keys.has('Space') || input.keys.has('KeyK')) { performJump(p); input.jumpQueued = false; }

    if (game.mode === 'hub') {
      let closest = null; let bestD = 58;
      for (const n of game.npcs) { const d = Math.hypot(n.x - p.x, n.y - p.y); if (d < bestD) { bestD = d; closest = n; } }
      game.nearbyNpc = closest;
      document.getElementById('mgTouchTalk')?.classList.toggle('hidden', !closest || game.dialogueOpen);
      if (input.talkQueued && closest && !game.dialogueOpen) interactNpc(closest);
      input.talkQueued = false; input.attackQueued = false; input.specialQueued = false;
      if (input.dashQueued || input.keys.has('KeyL')) { performDash(p); input.dashQueued = false; }
      if (!game.dialogueOpen && Math.hypot(p.x - game.portal.x, p.y - game.portal.y) < game.portal.r) { startStage(game.phaseIdx, game.stageIdx); return; }
    } else {
      document.getElementById('mgTouchTalk')?.classList.add('hidden');
      if (game.comboTimer > 0) { game.comboTimer -= dt; if (game.comboTimer <= 0) { game.combo = 0; updateHud(); } }
      if (input.attackQueued || input.keys.has('KeyJ')) { performAllyAttack(p, true); input.attackQueued = false; }
      if (input.specialQueued || input.keys.has('KeyQ')) { performSpecial(); input.specialQueued = false; }
      if (input.dashQueued || input.keys.has('KeyL')) { performDash(p); input.dashQueued = false; }

      // Jaulas: abrir con Llave del Alma al acercarse
      for (const cg of game.cages) {
        if (cg.shake > 0) cg.shake = Math.max(0, cg.shake - dt);
        if (!cg.opened && game.soulKeys > 0 && Math.hypot(p.x - cg.x, p.y - cg.y) < 38) {
          game.soulKeys--; rescueCage(cg);
        }
      }
      // Cajas destructibles (shake timer)
      for (const cr of game.crates) if (cr.shake > 0) cr.shake = Math.max(0, cr.shake - dt);

      // Puerta de salida al siguiente nivel
      if (game.exitDoor.active && !game.dialogueOpen && Math.hypot(p.x - game.exitDoor.x, p.y - game.exitDoor.y) < 34) {
        sfx.portal();
        const { nextP, nextS, isFinal } = game.exitDoor;
        game.exitDoor.active = false;
        if (isFinal) startMatch(); else startStage(nextP, nextS);
        return;
      }

      if (!game.stageCleared && !game.dialogueOpen && game.cutinTimer <= 0) {
        if (game.spawnLeft > 0) {
          game.spawnTimer -= dt;
          if (game.spawnTimer <= 0) { spawnEnemy(); game.spawnLeft--; game.spawnTimer = Math.max(0.48, 1.25 - game.phaseIdx * 0.12); }
        } else if (game.enemies.length === 0) onStageCleared();
      }

      // Proyectiles aliados
      for (let i = game.playerProjs.length - 1; i >= 0; i--) {
        const b = game.playerProjs[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        let remove = b.life <= 0 || b.x < -10 || b.x > W + 10 || b.y < 80 || b.y > H + 10;
        if (!remove) {
          for (const e of game.enemies) {
            if (b.hitIds.has(e)) continue;
            if (Math.hypot(b.x - e.x, b.y - (e.y - 24 - (e.z || 0))) < e.radius + b.size) {
              b.hitIds.add(e); hitEnemy(e, b.dmg, Math.sign(b.vx) * 14, 0, b.heavy || b.dmg >= 4);
              sfx.hit(); if (!b.pierce) { remove = true; break; }
            }
          }
          // También daña jaulas y cajas
          if (!remove) {
            for (const cg of game.cages) {
              if (!cg.opened && Math.hypot(b.x - cg.x, b.y - (cg.y - 20)) < 28) {
                cg.hp--; cg.shake = 0.2; sfx.block(); remove = true;
                if (cg.hp <= 0) rescueCage(cg);
                break;
              }
            }
          }
          if (!remove) {
            for (const cr of game.crates) {
              if (!cr.broken && Math.hypot(b.x - cr.x, b.y - (cr.y - 14)) < 26) {
                cr.hp--; cr.shake = 0.2; sfx.hit(); remove = true;
                addBurst(cr.x, cr.y - 12, '#c28141', 6, 85);
                if (cr.hp <= 0) breakCrate(cr);
                break;
              }
            }
          }
          processEnemyDeaths();
        }
        if (remove) game.playerProjs.splice(i, 1);
      }

      // Enemigos (Bestiario con telegrafiado windup, salto y bloqueo)
      const livingSquad = game.squad.filter((a) => a.alive);
      if (!game.dialogueOpen && game.cutinTimer <= 0) for (const e of game.enemies) {
        if (e.hitFlash > 0) e.hitFlash -= dt; if (e.hurtTimer > 0) e.hurtTimer -= dt;
        if (e.attackAnim > 0) e.attackAnim -= dt; if (e.meleeCd > 0) e.meleeCd -= dt;
        if (e.slowTimer > 0) e.slowTimer -= dt; if (e.rootTimer > 0) e.rootTimer -= dt;
        if (e.markTimer > 0) e.markTimer -= dt; if (e.stunTimer > 0) e.stunTimer -= dt;
        if (e.blockCd > 0) e.blockCd -= dt; if (e.jumpCd > 0) e.jumpCd -= dt;
        if (e.burnTimer > 0) { const prev = Math.floor(e.burnTimer); e.burnTimer -= dt; if (Math.floor(e.burnTimer) !== prev) hitEnemy(e, 1, 0, 0, false); }

        // Física vertical de salto enemigo
        if (e.z > 0 || e.vz !== 0) {
          e.z += e.vz * dt; e.vz -= 640 * dt;
          if (e.z <= 0) {
            e.z = 0; e.vz = 0;
            if (e.kind === 'orco_soldado' || e.kind === 'guardian_hierro' || e.kind === 'bestia_cornuda') {
              spawnVfx('fx_dust', e.x, e.y + 4, 6, 64, 64, 16, 0.9, e.facing);
              game.shockwaves.push({ x: e.x, y: e.y, r: 10, maxR: 95, spd: 120, color: '#f59e0b', hitSet: new Set() });
            }
          }
        }
        if (e.blocking) {
          e.blockTimer -= dt;
          if (e.blockTimer <= 0) { e.blocking = false; e.blockCd = 3.0; }
        }

        // Elegir aliado vivo más cercano
        const target = livingSquad.sort((a1, a2) => Math.hypot(a1.x - e.x, a1.y - e.y) - Math.hypot(a2.x - e.x, a2.y - e.y))[0] || p;
        const dx = target.x - e.x; const dy = target.y - e.y; const dist = Math.hypot(dx, dy) || 1;
        e.facing = dx >= 0 ? 1 : -1;
        e.walkPhase += dt * (e.boss ? 5.5 : 8);

        const immobile = e.hurtTimer > 0.1 || e.rootTimer > 0 || e.stunTimer > 0 || e.blocking;
        const enraged = e.hp <= e.maxHp * (e.isDragon ? 0.5 : 0.45);
        const spdMul = (e.slowTimer > 0 ? 0.45 : 1) * (enraged ? 1.2 : 1);

        // Jefes: refuerzos (<60% HP), cut-in Fase 2 (<50% HP), zonas explosivas, doble onda y embestida
        if (e.boss && !immobile) {
          if (!e.phase2Cutin && e.hp <= e.maxHp * 0.5) {
            e.phase2Cutin = true;
            triggerEnemyCutin(e, '¡BASTA DE JUEGOS! ¡TE VOY A DERROTAR!', '🔥 FURIA');
          }
          if (!e.summoned && e.hp <= e.maxHp * 0.6) {
            e.summoned = true;
            addFloatText(e.x, e.y - 84, '¡REFUERZOS!', '#f87171', true);
            [-54, 54].forEach((ox) => {
              const rx = Math.max(game.arena.left + 12, Math.min(game.arena.right - 12, e.x + ox));
              spawnEnemy(rx, e.y + (ox < 0 ? 12 : -12));
              spawnVfx('fx_dust', rx, e.y + 4, 6, 64, 64, 14, 1.0, 1);
            });
          }
          e.shockCd = (e.shockCd ?? 4.2) - dt;
          if (e.shockCd <= 0) {
            e.shockCd = (e.isDragon && enraged) ? 3.0 : (e.isDragon ? 4.0 : 4.6);
            game.shockwaves.push({ x: e.x, y: e.y, r: 16, maxR: e.isDragon ? 320 : 250, spd: e.isDragon ? 170 : 145, color: e.isDragon ? '#ef4444' : '#f59e0b', hitSet: new Set() });
            if (enraged) {
              game.shockwaves.push({ x: e.x, y: e.y, r: 4, maxR: e.isDragon ? 260 : 200, spd: e.isDragon ? 132 : 112, color: '#fb923c', hitSet: new Set() });
              e.dashTimer = 0.28; e.dashDx = e.facing;
              spawnVfx(e.isDragon ? 'fx_dragon_fire' : 'fx_dust', e.x, e.y - 6, 6, 64, e.isDragon ? 80 : 64, 14, 1.1, e.facing);
            }
            game.shake = Math.max(game.shake, 6);
            sfx.drum(0.09, 68);
          }
          e.hazardCd = (e.hazardCd ?? 3.2) - dt;
          if (e.hazardCd <= 0) {
            e.hazardCd = enraged ? 2.5 : 3.5;
            const count = enraged ? 3 : 2;
            for (let k = 0; k < count; k++) {
              const allyTarget = livingSquad[k % livingSquad.length] || p;
              const hx = Math.max(game.arena.left + 20, Math.min(game.arena.right - 20, allyTarget.x + (k > 0 ? (Math.random() - 0.5) * 90 : 0)));
              const hy = Math.max(game.arena.top + 10, Math.min(game.arena.bottom - 10, allyTarget.y + (k > 0 ? (Math.random() - 0.5) * 44 : 0)));
              game.hazards.push({ x: hx, y: hy, r: 30, timer: 0.85, maxTimer: 0.85 });
            }
            addFloatText(e.x, e.y - 66, '¡CUIDADO!', '#fb923c', true);
          }
        }
        if (e.dashTimer > 0) {
          e.dashTimer -= dt;
          e.x += (e.dashDx || e.facing) * 235 * dt;
          if (Math.random() < 0.45) game.particles.push({ x: e.x, y: e.y - 10, vx: -(e.dashDx || e.facing) * 40, vy: -20, life: 0.25, maxLife: 0.25, size: 3, color: e.isDragon ? '#ef4444' : '#f59e0b' });
        }

        // Telegrafiado de ataque -> lanza golpe/proyectil al terminar windup
        if (e.windupTimer > 0) {
          e.windupTimer -= dt;
          if (e.windupTimer <= 0) {
            e.attackAnim = e.attackDur || 0.36;
            if (e.ranged || e.boss) {
              const isDrag = e.isDragon;
              let spread;
              if (isDrag) spread = enraged ? [-3, -2, -1, 0, 1, 2, 3] : [-2, -1, 0, 1, 2];
              else if (e.boss) spread = enraged ? [-2, -1, 0, 1, 2] : [-1, 0, 1];
              else if (enraged) spread = [-1, 0, 1];
              else if (game.phaseIdx >= 2) spread = [-0.5, 0.5];
              else spread = [0];
              if (isDrag) spawnVfx('fx_dragon_fire', e.x + e.facing * 44, e.y - 54, 7, 64, 80, 14, 1.35, e.facing);
              spread.forEach((k) => {
                const a = Math.atan2(dy, dx) + k * (isDrag && enraged ? 0.2 : 0.23);
                const ps = isDrag ? (enraged ? 192 : 178) : 170;
                game.projectiles.push({ x: e.x + e.facing * (isDrag ? 28 : 20), y: e.y - (isDrag ? 44 : 28), vx: Math.cos(a) * ps, vy: Math.sin(a) * ps * 0.85, life: 4.2, col: e.projCol || (isDrag ? '#ef4444' : '#f97316'), size: isDrag ? 13 : 9 });
              });
            } else {
              if (enraged && (e.kind === 'orco_soldado' || e.kind === 'guardian_hierro' || e.kind === 'bestia_cornuda')) {
                spawnVfx('fx_dust', e.x + e.facing * 18, e.y + 2, 6, 64, 64, 16, 0.85, e.facing);
                game.shockwaves.push({ x: e.x, y: e.y, r: 8, maxR: 95, spd: 120, color: '#f59e0b', hitSet: new Set() });
              }
              if (dist < e.radius + 32 && target.z < 20) damageAlly(target, 1);
            }
          }
          continue;
        }

        if (!immobile) {
          // Salto táctico enemigo
          if (e.canJump && e.z === 0 && e.jumpCd <= 0 && dist > 60 && dist < 210) {
            e.vz = 225; e.jumpCd = 3.0 + Math.random() * 2.2;
          }
          // Bloqueo táctico enemigo
          if (e.canBlock && e.blockCd <= 0 && dist < 130 && Math.random() < 0.018) {
            e.blocking = true; e.blockTimer = 1.05; continue;
          }

          if (e.ranged && !e.boss) {
            const moveSign = dist < 120 ? -0.5 : dist > 230 ? 1 : 0.1;
            e.x += (dx / dist) * e.speed * spdMul * moveSign * dt;
            e.y += (dy / dist) * e.speed * spdMul * 0.72 * moveSign * dt;
            e.shootCd -= dt;
            if (e.shootCd <= 0) { e.windupTimer = 0.4; e.shootCd = Math.max(1.2, (2.5 - game.phaseIdx * 0.1) * (enraged ? 0.72 : 1)); }
          } else {
            e.x += (dx / dist) * e.speed * spdMul * dt;
            e.y += (dy / dist) * e.speed * spdMul * 0.75 * dt;
            if (e.boss) {
              e.shootCd -= dt;
              if (e.shootCd <= 0) { e.windupTimer = enraged ? 0.42 : 0.48; e.shootCd = (e.isDragon ? 2.0 : 2.35) * (enraged ? 0.76 : 1); }
            } else if (dist < e.radius + 22 && e.meleeCd <= 0) {
              e.windupTimer = 0.32; e.meleeCd = enraged ? 0.86 : 1.15;
            }
          }
        }
        e.x = Math.max(game.arena.left, Math.min(game.arena.right, e.x));
        e.y = Math.max(game.arena.top, Math.min(game.arena.bottom, e.y));
      }
      processEnemyDeaths();

      // Zonas explosivas telegrafiadas de jefes
      for (let i = game.hazards.length - 1; i >= 0; i--) {
        const hz = game.hazards[i];
        hz.timer -= dt;
        if (hz.timer <= 0) {
          spawnVfx('fx_dragon_fire', hz.x, hz.y - 12, 7, 64, 80, 15, 0.95, 1);
          spawnVfx('fx_dust', hz.x, hz.y + 4, 6, 64, 64, 16, 0.95, 1);
          addBurst(hz.x, hz.y - 12, '#ef4444', 12, 110);
          game.shake = Math.max(game.shake, 7);
          sfx.drum(0.085, 58);
          for (const a of game.squad) {
            if (!a.alive || a.z >= 24) continue;
            if (Math.hypot(a.x - hz.x, (a.y - hz.y) * 1.4) < hz.r) damageAlly(a, 1);
          }
          game.hazards.splice(i, 1);
        }
      }

      // Ondas de choque del suelo (dañan aliados con z < 18)
      for (let i = game.shockwaves.length - 1; i >= 0; i--) {
        const sw = game.shockwaves[i];
        sw.r += sw.spd * dt;
        for (const a of game.squad) {
          if (!a.alive || a.z >= 18 || sw.hitSet.has(a)) continue;
          const d = Math.hypot(a.x - sw.x, (a.y - sw.y) * 2.0);
          if (Math.abs(d - sw.r) < 16) {
            sw.hitSet.add(a);
            damageAlly(a, 1);
          }
        }
        if (sw.r >= sw.maxR) game.shockwaves.splice(i, 1);
      }

      // Proyectiles enemigos
      for (let i = game.projectiles.length - 1; i >= 0; i--) {
        const b = game.projectiles[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        let remove = b.life <= 0 || b.x < -10 || b.x > W + 10 || b.y < 80 || b.y > H + 10;
        if (!remove) {
          for (const a of game.squad) {
            if (!a.alive || Math.abs(b.y - (a.y - 22 - a.z)) > 20) continue;
            if (Math.hypot(b.x - a.x, b.y - (a.y - 22 - a.z)) < 16) { damageAlly(a, 1, b); remove = true; break; }
          }
        }
        if (remove) game.projectiles.splice(i, 1);
      }

      // Pickups (llave magnetizada, orbe recurso, cofre cura escuadrón, oro da poder)
      for (let i = game.pickups.length - 1; i >= 0; i--) {
        const pk = game.pickups[i]; pk.life -= dt;
        if (pk.life <= 0) { game.pickups.splice(i, 1); continue; }
        const pz = pk.z || 0;
        const dp = Math.hypot(pk.x - p.x, pk.y - p.y);
        if ((pk.kind === 'key' || pk.kind === 'orb') && dp < 95 && dp > 1) {
          pk.x += ((p.x - pk.x) / dp) * 180 * dt;
          pk.y += ((p.y - pk.y) / dp) * 180 * dt;
        }
        if (dp < 28 && Math.abs(p.z - pz) < 34) {
          if (pk.kind === 'key') {
            game.soulKeys++; sfx.pickup();
            addFloatText(pk.x, pk.y - 26 - pz, '🔑 LLAVE DEL ALMA', '#fde047', true);
          } else if (pk.kind === 'orb') {
            sfx.pickup();
            if (p.resType === 'mana') p.res = Math.min(p.maxRes, p.res + 45);
            else if (p.resType === 'arrows') { p.res = p.maxRes; p.reloadTimer = 0; }
            else p.res = Math.min(p.maxRes, p.res + 45);
            p.skillCd = Math.max(0, p.skillCd - 1.5);
            addFloatText(pk.x, pk.y - 26 - pz, p.resType === 'arrows' ? '🏹 CARCAJ LLENO' : p.resType === 'mana' ? '💧 +45 MANÁ' : '🔥 +45 FURIA', '#7dd3fc', true);
          } else if (pk.kind === 'chest') {
            sfx.heal();
            p.hp = Math.min(p.maxHp, p.hp + 2);
            game.squad.forEach((al) => { if (al !== p && al.alive) al.hp = Math.min(al.maxHp, al.hp + 1); });
            addScore(100); addFloatText(pk.x, pk.y - 28 - pz, 'CURA +100 ♥', '#86efac', true);
          } else {
            sfx.pickup(); addScore(150); p.powerTimer = p.powerMax; p.skillCd = 0;
            addFloatText(pk.x, pk.y - 28 - pz, 'PODER +150', '#fde047', true);
          }
          game.pickups.splice(i, 1); updateHud(); renderSquadBar();
        }
      }
    }

    for (let i = game.corpses.length - 1; i >= 0; i--) { const c = game.corpses[i]; c.life -= dt; if (c.animatedDeath) c.age += dt; if (c.life <= 0) game.corpses.splice(i, 1); }
    for (let i = game.vfx.length - 1; i >= 0; i--) { game.vfx[i].age += dt; if (game.vfx[i].age >= game.vfx[i].dur) game.vfx.splice(i, 1); }
    for (let i = game.rings.length - 1; i >= 0; i--) { game.rings[i].age += dt; if (game.rings[i].age >= game.rings[i].dur) game.rings.splice(i, 1); }
    for (let i = game.particles.length - 1; i >= 0; i--) { const pt = game.particles[i]; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; if (pt.life <= 0) game.particles.splice(i, 1); }
    for (let i = game.floatTexts.length - 1; i >= 0; i--) { const ft = game.floatTexts[i]; ft.y += ft.vy * dt; ft.life -= dt; if (ft.life <= 0) game.floatTexts.splice(i, 1); }
  }

  // ==================== RENDERIZADO ====================
  function drawBackground(ctx) {
    const st = getCurrentStage(); const bg = st ? getCachedImage(st.src) : null;
    if (bg && bg.complete && bg.naturalWidth > 0) ctx.drawImage(bg, 0, 0, W, H);
    else { ctx.fillStyle = '#0e0b14'; ctx.fillRect(0, 0, W, H); }
    const vig = ctx.createRadialGradient(W / 2, H / 2, 160, W / 2, H / 2, 420);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.36)');
    ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);

    if (game.mode === 'hub') {
      const bSheet = sprites.brazier_sheet; const bFrame = Math.floor(game.time * 9) % 6; const fl = 0.88 + Math.sin(game.time * 12) * 0.12;
      [[64, game.arena.top + 8], [W - 104, game.arena.top + 8]].forEach(([bx, by]) => {
        const g = ctx.createRadialGradient(bx, by - 12, 2, bx, by - 10, 56 * fl);
        g.addColorStop(0, 'rgba(255, 196, 72, 0.36)'); g.addColorStop(1, 'rgba(255, 64, 0, 0)');
        ctx.fillStyle = g; ctx.fillRect(bx - 56, by - 64, 112, 112);
        if (bSheet && bSheet.complete && bSheet.naturalWidth > 0) ctx.drawImage(bSheet, bFrame * BRAZIER_CW, 0, BRAZIER_CW, BRAZIER_CH, Math.round(bx - 18), Math.round(by - 36), 36, 40);
      });
      const px = game.portal.x; const py = game.portal.y; const pulse = 1 + Math.sin(game.time * 6) * 0.1;
      const pg = ctx.createRadialGradient(px, py - 18, 4, px, py - 18, 44 * pulse);
      pg.addColorStop(0, 'rgba(185, 28, 28, 0.68)'); pg.addColorStop(0.5, 'rgba(126, 34, 206, 0.34)'); pg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pg; ctx.fillRect(px - 48, py - 66, 96, 96);
      ctx.strokeStyle = '#e8c37a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px, py - 16, 18 * pulse, 28 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.font = 'bold 9px "Silkscreen", monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#171313'; ctx.fillText('BATALLA →', px + 1, py - 51);
      ctx.fillStyle = '#f0dfc0'; ctx.fillText('BATALLA →', px, py - 52);
    }
  }

  function drawHeroSprite(ctx, sheetSrc, isLegacy, col, row, x, y, z, facing, scale = 1, flash = false, power = false) {
    const im = isLegacy ? sprites[power ? 'knight_hammer' : 'knight_sword'] : getCachedImage(sheetSrc);
    const shScale = Math.max(0.45, 1 - z / 90);
    ctx.save(); ctx.translate(Math.round(x), Math.round(y));
    ctx.fillStyle = 'rgba(0,0,0,0.48)'; ctx.beginPath(); ctx.ellipse(0, -1, 18 * scale * shScale, 5 * scale * shScale, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(0, Math.round(-z)); if (facing < 0) ctx.scale(-1, 1);
    if (im && im.complete && im.naturalWidth > 0) {
      if (flash) ctx.filter = 'brightness(2.4)';
      if (isLegacy) ctx.drawImage(im, col * KNIGHT_CW, row * KNIGHT_CH, KNIGHT_CW, KNIGHT_CH, -KNIGHT_AX * scale, -KNIGHT_AY * scale, KNIGHT_CW * scale, KNIGHT_CH * scale);
      else { const dw = Math.round(92 * scale); const dh = Math.round(92 * scale); ctx.drawImage(im, col * HERO_CW, row * HERO_CH, HERO_CW, HERO_CH, -Math.round(dw / 2), -Math.round(dh * 0.87), dw, dh); }
    }
    ctx.restore();
  }

  function drawCage(ctx, cg) {
    if (cg.opened) return;
    const jx = cg.shake > 0 ? (Math.random() - 0.5) * 6 : 0;
    ctx.save(); ctx.translate(Math.round(cg.x + jx), Math.round(cg.y));
    // Glow dorado suave para llamar la atención del jugador
    const g = ctx.createRadialGradient(0, -28, 6, 0, -28, 46);
    g.addColorStop(0, 'rgba(253, 224, 71, 0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(-46, -74, 92, 92);
    // Héroe prisionero dentro de los barrotes
    drawHeroSprite(ctx, cg.hero.sheet, cg.hero.isLegacy, Math.floor(game.time * 3) % 2, 0, 0, 0, 0, -1, 0.82, false, false);
    // Barrotes de hierro pixel art
    ctx.fillStyle = '#27272a'; ctx.fillRect(-26, -64, 52, 5); ctx.fillRect(-26, -4, 52, 5);
    ctx.fillStyle = '#52525b';
    for (let bx = -24; bx <= 24; bx += 12) ctx.fillRect(bx, -64, 4, 64);
    ctx.strokeStyle = '#d49e4f'; ctx.lineWidth = 1; ctx.strokeRect(-26, -64, 52, 65);
    // Indicador flotante
    const bob = Math.sin(game.time * 6) * 2;
    ctx.font = 'bold 8px "Silkscreen", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#171313'; ctx.fillText(game.soulKeys > 0 ? '🔑 ABRIR' : `RESCATAR (${cg.hp})`, 1, -71 + bob);
    ctx.fillStyle = '#fde047'; ctx.fillText(game.soulKeys > 0 ? '🔑 ABRIR' : `RESCATAR (${cg.hp})`, 0, -72 + bob);
    ctx.restore();
  }

  function drawAlly(ctx, a, isPoss) {
    if (!a.alive) return;
    const h = a.hero; let row = 0; let col = 0;
    const isHammer = h.isLegacy && a.powerTimer > 0;
    if (h.isLegacy) {
      if (a.attackAnim > 0) { row = 3; col = Math.floor(Math.max(0, Math.min(0.999, 1 - a.attackAnim / a.attackDur)) * 4); }
      else if (a.z > 2 || a.dashTimer > 0) { row = 2; col = a.vz >= 0 ? 0 : 1; }
      else if (a.moving) { row = 1; col = Math.floor(a.runPhase) % 3; }
      else { row = 0; col = Math.floor(game.time * 6) % 5; }
    } else {
      if (a.hurtTimer > 0) { row = 1; col = 4; }
      else if (a.skillAnim > 0) { row = 1; col = a.skillAnim > a.skillDur * 0.55 ? 2 : 3; }
      else if (a.attackAnim > 0) { row = 1; col = a.attackAnim > a.attackDur * 0.55 ? 0 : 1; }
      else if (a.z > 2 || a.dashTimer > 0) { row = 0; col = 4; }
      else if (a.moving) { row = 0; col = 2 + (Math.floor(a.runPhase) % 2); }
      else { row = 0; col = Math.floor(game.time * 3.5) % 2; }
    }

    // Aro cian de posesión bajo el huésped del Espíritu
    if (isPoss) {
      ctx.save(); ctx.strokeStyle = 'rgba(103, 232, 249, 0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(a.x, a.y - 1, 22, 7, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    if (a.shieldTimer > 0 || a.powerTimer > 0) {
      ctx.save();
      const g = ctx.createRadialGradient(a.x, a.y - 26 - a.z, 6, a.x, a.y - 26 - a.z, 40);
      g.addColorStop(0, a.shieldTimer > 0 ? 'rgba(250,204,21,0.34)' : 'rgba(253,224,71,0.26)');
      g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(a.x - 44, a.y - 70 - a.z, 88, 88); ctx.restore();
    }

    if (!(a.invuln > 0 && Math.floor(game.time * 18) % 2 === 0)) {
      drawHeroSprite(ctx, h.sheet, h.isLegacy, col, row, a.x, a.y, a.z, a.facing, h.isLegacy ? 1.16 : 0.92, false, isHammer);
    }

    if (a.blocking) {
      ctx.save(); ctx.strokeStyle = a.parryWindow > 0 ? '#fde047' : '#cbd5e1'; ctx.lineWidth = a.parryWindow > 0 ? 4 : 2.5;
      ctx.beginPath(); ctx.arc(a.x + a.facing * 20, a.y - 26 - a.z, 18, a.facing > 0 ? -1.05 : Math.PI - 1.05, a.facing > 0 ? 1.05 : Math.PI + 1.05); ctx.stroke(); ctx.restore();
    }

    // Mini barra de vida para aliados autónomos
    if (!isPoss && game.mode === 'combat') {
      const bw = 26;
      ctx.fillStyle = '#09090d'; ctx.fillRect(a.x - bw / 2, a.y - 68, bw, 3);
      ctx.fillStyle = '#4ade80'; ctx.fillRect(a.x - bw / 2, a.y - 68, Math.round(bw * (a.hp / a.maxHp)), 3);
    }
    if (isPoss && game.mode === 'combat') {
      const bw = 34; let by = a.y + 4 - a.z;
      // Mini-barra de recurso (flechas / maná / furia)
      if (a.resType === 'arrows') {
        const pipW = 4; const gap = 2; const startX = Math.round(a.x - ((a.maxRes * (pipW + gap) - gap) / 2));
        for (let k = 0; k < a.maxRes; k++) {
          ctx.fillStyle = a.reloadTimer > 0 ? '#64748b' : (k < a.res ? '#bef264' : 'rgba(0,0,0,0.65)');
          ctx.fillRect(startX + k * (pipW + gap), by, pipW, 3);
        }
        by += 4;
      } else {
        ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(a.x - bw / 2, by, bw, 3);
        ctx.fillStyle = a.resType === 'mana' ? '#38bdf8' : (a.res >= 100 ? '#fde047' : '#fb923c');
        ctx.fillRect(a.x - bw / 2, by, Math.round(bw * Math.max(0, a.res / a.maxRes)), 3);
        by += 4;
      }
      if (a.guardStamina < 99) { ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(a.x - bw / 2, by, bw, 3); ctx.fillStyle = '#cbd5e1'; ctx.fillRect(a.x - bw / 2, by, Math.round(bw * (a.guardStamina / 100)), 3); by += 4; }
      if (a.skillCd > 0) { ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.fillRect(a.x - bw / 2, by, bw, 3); ctx.fillStyle = '#c084fc'; ctx.fillRect(a.x - bw / 2, by, Math.round(bw * (1 - a.skillCd / a.skillMaxCd)), 3); }
    }
  }

  function drawSpirit(ctx) {
    // Estela de luz del Espíritu
    game.spirit.trail.forEach((tr) => {
      ctx.save(); ctx.globalAlpha = Math.max(0, tr.life * 3);
      ctx.fillStyle = '#67e8f9'; ctx.beginPath(); ctx.arc(tr.x, tr.y, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    });
    const im = sprites.ico_spirit;
    const sz = game.spirit.transferring ? 24 : 18;
    ctx.save();
    const g = ctx.createRadialGradient(game.spirit.x, game.spirit.y, 2, game.spirit.x, game.spirit.y, 18);
    g.addColorStop(0, 'rgba(103, 232, 249, 0.72)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(game.spirit.x - 18, game.spirit.y - 18, 36, 36);
    if (im && im.complete && im.naturalWidth > 0) ctx.drawImage(im, Math.round(game.spirit.x - sz / 2), Math.round(game.spirit.y - sz / 2), sz, sz);
    ctx.restore();
  }

  function drawBestiaryEnemy(ctx, e, col, row, alpha = 1) {
    const sp = BESTIARY_SPECS[e.kind];
    const isStrip = !!(sp && sp.strip);
    const im = isStrip ? sprites[sp.spriteKey] : sprites[`best_${e.kind}`];
    const cw = isStrip ? (sp.cw || 128) : BEST_CELL;
    const ch = isStrip ? (sp.ch || 96) : BEST_CELL;
    const dw = Math.round(cw * e.scale); const dh = Math.round(ch * e.scale);
    const shScale = Math.max(0.45, 1 - (e.z || 0) / 90);
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(Math.round(e.x), Math.round(e.y));
    if (!(row === 1 && col === 3)) {
      ctx.fillStyle = 'rgba(0,0,0,0.44)'; ctx.beginPath(); ctx.ellipse(0, -1, dw * 0.22 * shScale, 5 * shScale, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.translate(0, Math.round(-(e.z || 0)));
    if (e.facing < 0) ctx.scale(-1, 1);
    if (im && im.complete && im.naturalWidth > 0) {
      if (e.hitFlash > 0) ctx.filter = 'brightness(2.5) saturate(0.2)';
      if (isStrip) {
        // Hoja horizontal exacta: 6 cuadros de 128x96 (0:idle, 1-2:walk, 3:atk, 4:hurt, 5:die)
        let fi = 0;
        if (row === 1 && col === 3) fi = 5;
        else if (row === 1 && col === 2) fi = 4;
        else if (row === 1 && col === 0) fi = 3;
        else if (row === 1 && col === 1) fi = 3;
        else fi = 1 + (col % 2);
        ctx.drawImage(im, fi * cw, 0, cw, ch, -Math.round(dw / 2), -Math.round(dh * 0.90), dw, dh);
      } else {
        ctx.drawImage(im, col * BEST_CELL, row * BEST_CELL, BEST_CELL, BEST_CELL, -Math.round(dw / 2), -Math.round(dh * 0.85), dw, dh);
      }
    }
    ctx.restore();

    // Micro-efectos temáticos animados según bioma (fuego, pantano, bosque)
    if (alpha > 0.5 && sp && sp.theme && !(row === 1 && col === 3)) {
      const t = game.time * 6 + e.x * 0.1;
      const ox = Math.sin(t) * 10;
      const oy = ((t * 5) % 18);
      if (sp.theme === 'fire') {
        ctx.fillStyle = oy > 9 ? '#fde047' : '#f97316';
        ctx.fillRect(Math.round(e.x + ox), Math.round(e.y - 36 - oy - (e.z || 0)), 3, 3);
      } else if (sp.theme === 'swamp') {
        ctx.fillStyle = '#a3e635';
        ctx.fillRect(Math.round(e.x + ox), Math.round(e.y - 26 - oy * 0.7 - (e.z || 0)), 2, 2);
      } else if (sp.theme === 'forest') {
        ctx.fillStyle = oy > 9 ? '#86efac' : '#f9a8d4';
        ctx.fillRect(Math.round(e.x + ox), Math.round(e.y - 28 - oy * 0.6 - (e.z || 0)), 2, 2);
      }
    }

    // Escudo oscuro visible al bloquear
    if (e.blocking) {
      ctx.save(); ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(e.x + e.facing * 18, e.y - 28 - (e.z || 0), 18, e.facing > 0 ? -1 : Math.PI - 1, e.facing > 0 ? 1 : Math.PI + 1); ctx.stroke(); ctx.restore();
    }
    // Signo de advertencia durante windup para incentivar Parry/Salto
    if (e.windupTimer > 0) {
      ctx.save(); ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#fde047'; ctx.fillText('!', e.x, e.y - 68 * e.scale - (e.z || 0)); ctx.restore();
    }
  }

  function drawDragon(ctx, e, mode = 'move', deathFrame = -1) {
    let key = 'dragon_move'; let frameIdx = 0; let hover = Math.sin(game.time * 4.5 + e.x * 0.05) * 6;
    if (mode === 'death') { key = 'dragon_death'; frameIdx = Math.max(0, Math.min(5, deathFrame)); hover = 0; }
    else if (mode === 'attack') { key = 'dragon_attack'; frameIdx = Math.floor(Math.max(0, Math.min(0.999, 1 - e.attackAnim / (e.attackDur || 0.72))) * 9); hover *= 0.4; }
    else frameIdx = Math.floor(game.time * 7.5 + (e.walkPhase || 0)) % 7;
    const im = sprites[key]; const dw = Math.round(DRAGON_SIZE * (e.scale || 1.78)); const dh = Math.round(DRAGON_SIZE * (e.scale || 1.78));
    const raged = mode !== 'death' && e.maxHp && e.hp <= e.maxHp * 0.5;
    ctx.save(); ctx.translate(Math.round(e.x), Math.round(e.y));
    if (mode !== 'death') {
      const auraR = raged ? 84 + Math.sin(game.time * 12) * 10 : 72;
      const ag = ctx.createRadialGradient(0, -dh * 0.36 + hover, 8, 0, -dh * 0.36 + hover, auraR);
      ag.addColorStop(0, raged ? 'rgba(239, 68, 68, 0.44)' : 'rgba(153, 27, 27, 0.28)');
      ag.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ag; ctx.fillRect(-auraR, -dh * 0.36 + hover - auraR, auraR * 2, auraR * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.48)'; ctx.beginPath(); ctx.ellipse(0, -1, dw * 0.28, 9, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (e.facing < 0) ctx.scale(-1, 1);
    if (im && im.complete && im.naturalWidth > 0) { if (e.hitFlash > 0) ctx.filter = 'brightness(2.4) saturate(0.2)'; ctx.drawImage(im, frameIdx * DRAGON_SIZE, 0, DRAGON_SIZE, DRAGON_SIZE, Math.round(-dw / 2), Math.round(-dh + 30 + hover), dw, dh); }
    ctx.restore();
  }

  function drawCrate(ctx, cr) {
    if (cr.broken) return;
    const ox = cr.shake > 0 ? Math.sin(game.time * 65) * 2.5 : 0;
    const cx = Math.round(cr.x + ox);
    const cy = Math.round(cr.y);
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.beginPath(); ctx.ellipse(cx, cy + 1, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#784821'; ctx.fillRect(cx - 12, cy - 22, 24, 22);
    ctx.fillStyle = '#a06430'; ctx.fillRect(cx - 10, cy - 20, 20, 4);
    ctx.fillStyle = '#3b2310'; ctx.fillRect(cx - 12, cy - 12, 24, 2); ctx.fillRect(cx - 1, cy - 22, 2, 22);
    ctx.strokeStyle = cr.hp < cr.maxHp ? '#fbbf24' : '#18100a'; ctx.lineWidth = 1.5; ctx.strokeRect(cx - 12, cy - 22, 24, 22);
    ctx.restore();
  }

  function drawExitDoor(ctx) {
    if (!game.exitDoor.active) return;
    const { x, y, isFinal } = game.exitDoor;
    const pulse = 1 + Math.sin(game.time * 6) * 0.08;
    const bSheet = sprites.brazier_sheet;
    const bFrame = Math.floor(game.time * 9) % 6;
    ctx.save();
    // Resplandor mágico de la puerta
    const pg = ctx.createRadialGradient(x, y - 24, 4, x, y - 24, 52 * pulse);
    pg.addColorStop(0, isFinal ? 'rgba(253,224,71,0.72)' : 'rgba(168,85,247,0.62)');
    pg.addColorStop(0.55, 'rgba(244,184,200,0.28)');
    pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg; ctx.fillRect(x - 56, y - 78, 112, 108);
    // Arco de piedra/madera medieval
    ctx.fillStyle = '#2d232c'; ctx.fillRect(x - 20, y - 50, 40, 50);
    ctx.fillStyle = '#4a3a35'; ctx.fillRect(x - 24, y - 54, 48, 8);
    ctx.strokeStyle = '#f5d68e'; ctx.lineWidth = 2; ctx.strokeRect(x - 20, y - 50, 40, 50);
    // Interior luminoso
    ctx.fillStyle = isFinal ? '#fde68a' : '#7c3aed';
    ctx.fillRect(x - 14, y - 42, 28, 42);
    ctx.fillStyle = isFinal ? '#fffbeb' : '#f4b8c8';
    ctx.globalAlpha = 0.65 + Math.sin(game.time * 8) * 0.25;
    ctx.fillRect(x - 9, y - 36, 18, 36);
    ctx.globalAlpha = 1;
    // Braseros laterales animados
    if (bSheet && bSheet.complete && bSheet.naturalWidth > 0) {
      ctx.drawImage(bSheet, bFrame * BRAZIER_CW, 0, BRAZIER_CW, BRAZIER_CH, Math.round(x - 36), Math.round(y - 28), 22, 25);
      ctx.drawImage(bSheet, bFrame * BRAZIER_CW, 0, BRAZIER_CW, BRAZIER_CH, Math.round(x + 14), Math.round(y - 28), 22, 25);
    }
    const bob = Math.sin(game.time * 6) * 2;
    ctx.font = 'bold 8px "Silkscreen", monospace'; ctx.textAlign = 'center';
    const lbl = isFinal ? 'FINAL →' : 'SIGUIENTE →';
    ctx.fillStyle = '#171313'; ctx.fillText(lbl, x + 1, y - 60 + bob);
    ctx.fillStyle = '#fde047'; ctx.fillText(lbl, x, y - 61 + bob);
    ctx.restore();
  }

  function drawNpc(ctx, n) {
    drawHeroSprite(ctx, n.sheetSrc, false, Math.floor(game.time * 2.5 + n.x * 0.02) % 2, 0, n.x, n.y, 0, n.facing, 0.88, false, false);
    ctx.save(); ctx.font = 'bold 8px "Silkscreen", monospace'; ctx.textAlign = 'center';
    ctx.fillStyle = '#171313'; ctx.fillText(n.name.split(' ')[1] || n.name, n.x + 1, n.y - 69);
    ctx.fillStyle = n.accent; ctx.fillText(n.name.split(' ')[1] || n.name, n.x, n.y - 70);
    if (game.nearbyNpc && game.nearbyNpc.id === n.id && !game.dialogueOpen) {
      const bob = Math.sin(game.time * 7) * 2;
      ctx.fillStyle = 'rgba(15,11,18,0.94)'; ctx.fillRect(n.x - 36, n.y - 92 + bob, 72, 16);
      ctx.strokeStyle = '#d49e4f'; ctx.strokeRect(n.x - 36, n.y - 92 + bob, 72, 16);
      ctx.fillStyle = '#f0dfc0'; ctx.fillText('[E] HABLAR', n.x, n.y - 81 + bob);
    }
    ctx.restore();
  }

  function render() {
    const ctx = game.ctx; if (!ctx) return;
    ctx.imageSmoothingEnabled = false; ctx.save();
    if (game.shake > 0) ctx.translate((Math.random() - 0.5) * game.shake * 2, (Math.random() - 0.5) * game.shake * 2);

    drawBackground(ctx);

    if (game.mode === 'combat' && game.exitDoor.active) drawExitDoor(ctx);

    game.hazards.forEach((hz) => {
      const pct = Math.max(0, Math.min(1, 1 - hz.timer / hz.maxTimer));
      ctx.save();
      ctx.strokeStyle = `rgba(239,68,68,${0.55 + pct * 0.45})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(hz.x, hz.y, hz.r, hz.r * 0.48, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = `rgba(239,68,68,${0.12 + pct * 0.34})`;
      ctx.beginPath(); ctx.ellipse(hz.x, hz.y, hz.r * pct, hz.r * 0.48 * pct, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });

    game.shockwaves.forEach((sw) => {
      const a = Math.max(0, 1 - sw.r / sw.maxR);
      ctx.save(); ctx.globalAlpha = a * 0.9; ctx.strokeStyle = sw.color; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(sw.x, sw.y, sw.r, sw.r * 0.42, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    });

    game.rings.forEach((r) => {
      const t = r.age / r.dur; ctx.save(); ctx.globalAlpha = 1 - t; ctx.strokeStyle = r.color; ctx.lineWidth = Math.max(1, 5 * (1 - t));
      ctx.beginPath(); ctx.ellipse(r.x, r.y, r.maxR * t, r.maxR * 0.48 * t, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    });

    game.corpses.forEach((c) => {
      const alpha = Math.min(1, c.life / Math.min(0.6, c.maxLife));
      if (c.isDragon) { ctx.save(); ctx.globalAlpha = alpha; drawDragon(ctx, { ...c, hitFlash: 0 }, 'death', Math.min(5, Math.floor((c.age || 0) * 6))); ctx.restore(); }
      else drawBestiaryEnemy(ctx, { ...c, hitFlash: 0, blocking: false, windupTimer: 0, z: 0 }, 3, 1, alpha);
    });

    game.pickups.forEach((pk) => {
      const bob = Math.sin(game.time * 6) * 2;
      const pz = pk.z || 0;
      if (pk.kind === 'key') {
        ctx.save(); ctx.translate(Math.round(pk.x), Math.round(pk.y - 12 - pz + bob));
        ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🔑', 0, 4); ctx.restore();
      } else if (pk.kind === 'orb') {
        ctx.save(); ctx.translate(Math.round(pk.x), Math.round(pk.y - 12 - pz + bob));
        ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(7, 0); ctx.lineTo(0, 8); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#e0f2fe'; ctx.fillRect(-2, -3, 4, 4); ctx.restore();
      } else {
        const im = sprites[pk.kind === 'chest' ? 'chest' : 'gold_pile'];
        if (im && im.complete && im.naturalWidth > 0) { const pw = 28; const ph = Math.round((im.height / im.width) * pw); ctx.drawImage(im, Math.round(pk.x - pw / 2), Math.round(pk.y - ph - pz + bob), pw, ph); }
      }
    });

    // Ordenamiento Y (2.5D)
    const drawList = [];
    if (game.mode === 'hub') game.npcs.forEach((n) => drawList.push({ y: n.y, type: 'npc', data: n }));
    if (game.mode === 'combat' || game.mode === 'gameover') {
      game.enemies.forEach((e) => drawList.push({ y: e.y, type: 'enemy', data: e }));
      game.cages.forEach((cg) => { if (!cg.opened) drawList.push({ y: cg.y, type: 'cage', data: cg }); });
      game.crates.forEach((cr) => { if (!cr.broken) drawList.push({ y: cr.y, type: 'crate', data: cr }); });
    }
    if (game.mode !== 'title') game.squad.forEach((a, idx) => { if (a.alive) drawList.push({ y: a.y, type: 'ally', data: a, isPoss: idx === game.activeIdx }); });
    drawList.sort((a, b) => a.y - b.y);

    drawList.forEach((it) => {
      if (it.type === 'npc') drawNpc(ctx, it.data);
      else if (it.type === 'cage') drawCage(ctx, it.data);
      else if (it.type === 'crate') drawCrate(ctx, it.data);
      else if (it.type === 'ally') drawAlly(ctx, it.data, it.isPoss);
      else {
        const e = it.data;
        if (e.isDragon) drawDragon(ctx, e, e.attackAnim > 0 ? 'attack' : 'move');
        else {
          let row = 0; let col = 0;
          if (e.hurtTimer > 0) { row = 1; col = 2; }
          else if (e.windupTimer > 0) { row = 1; col = 0; }
          else if (e.attackAnim > 0) { row = 1; col = 1; }
          else { row = 0; col = 2 + (Math.floor(e.walkPhase) % 2); }
          drawBestiaryEnemy(ctx, e, col, row, 1);
          if (!e.boss && e.hp < e.maxHp) {
            const bw = 30;
            ctx.fillStyle = '#09090d'; ctx.fillRect(Math.round(e.x - bw / 2), Math.round(e.y - 68 * e.scale), bw, 4);
            ctx.fillStyle = e.markTimer > 0 ? '#f43f5e' : '#b91c1c'; ctx.fillRect(Math.round(e.x - bw / 2), Math.round(e.y - 68 * e.scale), Math.round(bw * Math.max(0, e.hp / e.maxHp)), 4);
          }
        }
        if (e.slowTimer > 0) { ctx.fillStyle = 'rgba(56,189,248,0.6)'; ctx.fillRect(e.x - 10, e.y - 74 * e.scale, 8, 4); }
        if (e.rootTimer > 0) { ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y - 2, 18, 6, 0, 0, Math.PI * 2); ctx.stroke(); }
        if (e.burnTimer > 0) { ctx.fillStyle = '#fb923c'; ctx.fillRect(e.x + 2, e.y - 74 * e.scale, 6, 6); }
        if (e.stunTimer > 0) { ctx.fillStyle = '#fde047'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.fillText('★', e.x, e.y - 74 * e.scale); }
      }
    });

    if (game.mode !== 'title') drawSpirit(ctx);

    game.playerProjs.forEach((b) => { ctx.fillStyle = b.col; ctx.fillRect(Math.round(b.x - b.size / 2), Math.round(b.y - b.size / 2), b.size, b.size); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(b.x - b.size / 4), Math.round(b.y - b.size / 4), Math.max(2, Math.round(b.size / 2)), Math.max(2, Math.round(b.size / 2))); });
    game.projectiles.forEach((b) => { ctx.fillStyle = b.col; ctx.fillRect(Math.round(b.x - b.size / 2), Math.round(b.y - b.size / 2), b.size, b.size); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(b.x - b.size / 4), Math.round(b.y - b.size / 4), Math.max(2, Math.round(b.size / 2)), Math.max(2, Math.round(b.size / 2))); });
    game.particles.forEach((pt) => { ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife); ctx.fillStyle = pt.color; ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size); });
    ctx.globalAlpha = 1;

    game.vfx.forEach((fx) => {
      const im = sprites[fx.key]; if (!im || !im.complete || im.naturalWidth === 0) return;
      const fi = Math.min(fx.frames - 1, Math.floor(fx.age * fx.fps)); const dw = Math.round(fx.cw * fx.scale); const dh = Math.round(fx.ch * fx.scale);
      ctx.save(); ctx.translate(Math.round(fx.x), Math.round(fx.y)); if (fx.facing < 0) ctx.scale(-1, 1);
      ctx.drawImage(im, fi * fx.cw, 0, fx.cw, fx.ch, -Math.round(dw / 2), -Math.round(dh * 0.68), dw, dh); ctx.restore();
    });

    if (game.theme === 'kawaii') {
      ctx.fillStyle = 'rgba(249, 168, 212, 0.14)';
      ctx.fillRect(0, 0, W, H);
      ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
      game.embers.forEach((em, idx) => {
        ctx.fillStyle = idx % 3 === 0 ? '#f9a8d4' : (idx % 3 === 1 ? '#fde68a' : '#ddd6fe');
        ctx.fillText(idx % 3 === 0 ? '♡' : (idx % 3 === 1 ? '✦' : '✿'), Math.round(em.x), Math.round(em.y));
      });
    } else {
      ctx.fillStyle = game.phaseIdx === 0 ? 'rgba(255,245,195,0.42)' : 'rgba(255,155,80,0.42)';
      game.embers.forEach((em) => ctx.fillRect(Math.round(em.x), Math.round(em.y), em.size, em.size));
    }

    game.floatTexts.forEach((ft) => {
      ctx.save(); ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.font = ft.big ? 'bold 11px "Silkscreen", monospace' : 'bold 9px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#171313'; ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color; ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y)); ctx.restore();
    });

    const boss = game.enemies.find((e) => e.boss);
    if (boss && game.mode === 'combat') {
      const bw = boss.isDragon ? 360 : 300; const bx = Math.round((W - bw) / 2);
      ctx.fillStyle = 'rgba(10,7,12,0.88)'; ctx.fillRect(bx - 2, 12, bw + 4, 18);
      ctx.fillStyle = boss.isDragon ? '#991b1b' : '#b45309'; ctx.fillRect(bx, 14, Math.round(bw * Math.max(0, boss.hp / boss.maxHp)), 14);
      ctx.strokeStyle = '#d49e4f'; ctx.lineWidth = boss.isDragon ? 2 : 1; ctx.strokeRect(bx - 2, 12, bw + 4, 18);
      ctx.fillStyle = '#f0dfc0'; ctx.font = 'bold 10px "Silkscreen", monospace'; ctx.textAlign = 'center'; ctx.fillText(boss.bossName, W / 2, 24);
    }

    if (game.stageBanner > 0 && (game.mode === 'combat' || game.mode === 'hub')) {
      const st = getCurrentStage();
      ctx.save(); ctx.globalAlpha = Math.min(1, game.stageBanner);
      ctx.fillStyle = 'rgba(12,8,14,0.86)'; ctx.fillRect(W / 2 - 158, 86, 316, 50);
      ctx.strokeStyle = game.mode === 'hub' ? '#86efac' : (st?.type === 'arena_jefe' ? '#b91c1c' : '#d49e4f');
      ctx.strokeRect(W / 2 - 158, 86, 316, 50); ctx.textAlign = 'center';
      ctx.fillStyle = game.mode === 'hub' ? '#86efac' : '#f0dfc0'; ctx.font = 'bold 12px "Press Start 2P", monospace';
      ctx.fillText(game.mode === 'hub' ? `SANTUARIO F${st?.phase || 1}` : (st?.type === 'arena_jefe' ? '¡JEFE DE FASE!' : `F${st?.phase || 1}-${game.stageIdx + 1}`), W / 2, 108);
      ctx.fillStyle = '#e8c37a'; ctx.font = '9px "Silkscreen", monospace'; ctx.fillText(st ? st.name.toUpperCase() : '', W / 2, 126); ctx.restore();
    }

    if (game.paused && game.mode !== 'title') {
      ctx.fillStyle = 'rgba(6,4,8,0.68)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#f0dfc0'; ctx.font = 'bold 20px "Press Start 2P", monospace'; ctx.textAlign = 'center'; ctx.fillText('PAUSA', W / 2, H / 2 + 6);
    }
    ctx.restore();
  }

  function loop(ts) {
    if (!game.running) return;
    if (!game.lastTs) game.lastTs = ts;
    const dt = Math.min(0.05, (ts - game.lastTs) / 1000); game.lastTs = ts;
    update(dt); render(); game.rafId = requestAnimationFrame(loop);
  }

  let lastResTxt = '';
  function updateResourcePill(p) {
    const resEl = document.getElementById('mgResourcePill');
    if (!resEl || !p) return;
    let txt; let col;
    if (p.resType === 'arrows') {
      txt = p.reloadTimer > 0 ? 'RECARGA...' : `🏹 ${p.res}/${p.maxRes}`;
      col = p.reloadTimer > 0 ? '#fde047' : '#bef264';
    } else if (p.resType === 'mana') {
      txt = `💧 ${Math.round(p.res)} MP`;
      col = p.res < 30 ? '#f87171' : '#7dd3fc';
    } else {
      txt = `🔥 ${Math.round(p.res)} FURIA`;
      col = p.res >= 100 ? '#fde047' : '#fb923c';
    }
    if (txt !== lastResTxt) { lastResTxt = txt; resEl.textContent = txt; resEl.style.color = col; }
  }

  function updateHud() {
    const p = getActiveAlly();
    const maxHp = p ? p.maxHp : 5;
    const hp = p ? Math.max(0, Math.min(maxHp, p.hp)) : maxHp;
    const frame = Math.max(0, Math.min(5, Math.round((hp / maxHp) * 5)));
    const hpImg = document.getElementById('mgHpBarImg');
    if (hpImg) { const src = `/static/img/game/hp_bar_${frame}.png`; if (hpImg.getAttribute('src') !== src) hpImg.setAttribute('src', src); hpImg.alt = `Vida ${hp}/${maxHp}`; }
    const hpEl = document.getElementById('mgHp'); if (hpEl) hpEl.textContent = `${hp}/${maxHp}`;
    const st = getCurrentStage();
    const stageEl = document.getElementById('mgStageLabel');
    if (stageEl) stageEl.textContent = game.mode === 'hub' ? `F${st?.phase || 1} · SANTUARIO` : `F${st?.phase || 1}-${game.stageIdx + 1} · ${st?.name || 'ARENA'}`;
    const scoreEl = document.getElementById('mgScore'); if (scoreEl) scoreEl.textContent = `${game.score}`;
    const hiEl = document.getElementById('mgHigh'); if (hiEl) hiEl.textContent = `${game.highScore}`;
    const comboEl = document.getElementById('mgCombo');
    if (comboEl) { const m = getComboMultiplier(); if (m > 1 && game.mode === 'combat') { comboEl.textContent = `x${m}`; comboEl.classList.remove('hidden'); } else comboEl.classList.add('hidden'); }
    lastResTxt = '';
    updateResourcePill(p);
    renderSquadBar();
  }

  function updateOverlays() {
    const modal = document.getElementById('miniGameModal'); const ov = document.getElementById('mgOverlay');
    const title = document.getElementById('mgOverlayTitle'); const sub = document.getElementById('mgOverlaySub');
    const startImg = document.getElementById('mgOverlayBtnImg'); if (!ov) return;
    if (game.mode === 'hub' || game.mode === 'combat') { ov.classList.add('hidden'); modal?.classList.remove('mg-in-menu'); return; }
    ov.classList.remove('hidden'); modal?.classList.add('mg-in-menu');
    if (game.mode === 'gameover') {
      if (title) title.textContent = 'TU ESCUADRÓN CAYÓ';
      if (sub) sub.textContent = `Puntos: ${game.score}  ·  Récord: ${game.highScore}  ·  Fase ${game.phaseIdx + 1}-${game.stageIdx + 1}`;
      if (startImg) startImg.src = '/static/img/game/ui/btn_continuar.webp';
    } else {
      if (title) title.textContent = 'ÁNIMA ERRANTE';
      if (sub) sub.textContent = 'Los reinos colisionaron · Detén al Dragón · Descubre la verdad';
      if (startImg) startImg.src = '/static/img/game/ui/btn_combate.webp';
    }
  }

  function open() {
    const modal = document.getElementById('miniGameModal'); if (!modal) return;
    game.canvas = document.getElementById('miniGameCanvas'); game.ctx = game.canvas?.getContext('2d');
    if (game.canvas) { game.canvas.width = W; game.canvas.height = H; }
    modal.classList.remove('hidden'); game.running = true; game.lastTs = 0; game.mode = 'title';
    applyTheme(game.theme, false);
    seedEmbers(); loadV4Data(); initSquad(); updateHeroVisuals(); updateOverlays(); updateHud();
    if (game.rafId) cancelAnimationFrame(game.rafId); game.rafId = requestAnimationFrame(loop);
  }
  function resetJoystick() {
    input.joy.active = false; input.joy.pointerId = null; input.joy.dx = 0; input.joy.dy = 0;
    document.getElementById('mgJoystickBase')?.classList.remove('is-active');
    const knob = document.getElementById('mgJoystickKnob'); if (knob) knob.style.transform = 'translate3d(0,0,0)';
  }
  function close() {
    closeDialogue(); closeHeroSelect(); input.blockHeld = false;
    document.getElementById('miniGameModal')?.classList.add('hidden');
    game.running = false; game.paused = false; resetJoystick(); sfx.stopBgm();
    if (game.rafId) { cancelAnimationFrame(game.rafId); game.rafId = null; }
  }
  function toggleAudio() {
    sfx.enabled = !sfx.enabled; const img = document.getElementById('mgAudioBtnImg');
    if (img) img.src = sfx.enabled ? '/static/img/game/btn_on.png' : '/static/img/game/btn_off.png';
  }
  function togglePause() { if (game.mode === 'title' || game.mode === 'gameover') return; game.paused = !game.paused; }

  function bindTouchControls() {
    const base = document.getElementById('mgJoystickBase'); const knob = document.getElementById('mgJoystickKnob');
    const deadzone = 0.14;
    const upd = (cx0, cy0) => {
      if (!base || !knob) return; const rect = base.getBoundingClientRect();
      const maxR = Math.max(22, (rect.width - (knob.offsetWidth || 40)) / 2);
      let ox = cx0 - (rect.left + rect.width / 2); let oy = cy0 - (rect.top + rect.height / 2);
      const d = Math.hypot(ox, oy); if (d > maxR) { ox = (ox / d) * maxR; oy = (oy / d) * maxR; }
      knob.style.transform = `translate3d(${ox.toFixed(1)}px,${oy.toFixed(1)}px,0)`;
      const mag = Math.hypot(ox / maxR, oy / maxR);
      if (mag < deadzone) { input.joy.dx = 0; input.joy.dy = 0; }
      else { const s = (mag - deadzone) / (1 - deadzone); input.joy.dx = ((ox / maxR) / mag) * s; input.joy.dy = ((oy / maxR) / mag) * s; }
    };
    base?.addEventListener('pointerdown', (e) => { e.preventDefault(); if (input.joy.pointerId !== null) return; input.joy.active = true; input.joy.pointerId = e.pointerId; base.classList.add('is-active'); try { base.setPointerCapture(e.pointerId); } catch (_) {} upd(e.clientX, e.clientY); });
    base?.addEventListener('pointermove', (e) => { if (!input.joy.active || e.pointerId !== input.joy.pointerId) return; e.preventDefault(); upd(e.clientX, e.clientY); });
    const rel = (e) => { if (e.pointerId !== input.joy.pointerId) return; resetJoystick(); };
    base?.addEventListener('pointerup', rel); base?.addEventListener('pointercancel', rel); base?.addEventListener('lostpointercapture', rel);

    const bindTap = (id, fn) => {
      const el = document.getElementById(id); if (!el) return;
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); el.classList.add('is-pressed'); });
      el.addEventListener('pointerup', () => el.classList.remove('is-pressed'));
      el.addEventListener('pointercancel', () => el.classList.remove('is-pressed'));
    };
    bindTap('mgTouchAttack', () => { input.attackQueued = true; });
    bindTap('mgTouchJump', () => { input.jumpQueued = true; });
    bindTap('mgTouchSpecial', () => { input.specialQueued = true; });
    bindTap('mgTouchDash', () => { input.dashQueued = true; });
    bindTap('mgTouchTalk', () => { input.talkQueued = true; });
    bindTap('mgTouchSwitch', () => { input.switchQueued = true; });

    const blk = document.getElementById('mgTouchBlock');
    if (blk) {
      const down = (e) => { e.preventDefault(); input.blockHeld = true; blk.classList.add('is-pressed'); };
      const up = () => { input.blockHeld = false; blk.classList.remove('is-pressed'); };
      blk.addEventListener('pointerdown', down); blk.addEventListener('pointerup', up); blk.addEventListener('pointercancel', up); blk.addEventListener('pointerleave', up);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindTouchControls();
    const cv = document.getElementById('miniGameCanvas');
    cv?.addEventListener('contextmenu', (e) => e.preventDefault());
    cv?.addEventListener('pointerdown', (e) => {
      if (game.dialogueOpen || game.paused) return;
      if (game.mode === 'hub') {
        const rect = cv.getBoundingClientRect();
        const cx = ((e.clientX - rect.left) / rect.width) * W;
        const cy = ((e.clientY - rect.top) / rect.height) * H;
        const hitNpc = game.npcs.find((n) => Math.hypot(n.x - cx, (n.y - 30) - cy) < 42);
        if (hitNpc) { interactNpc(hitNpc); return; }
        if (Math.hypot(game.portal.x - cx, game.portal.y - cy) < 44) { startStage(game.phaseIdx, game.stageIdx); return; }
      } else if (game.mode === 'combat') {
        if (e.button === 2) input.specialQueued = true; else input.attackQueued = true;
      }
    });

    document.addEventListener('keydown', (e) => {
      if (!game.running) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
      if (e.code === 'Escape') {
        if (!document.getElementById('mgHeroSelectModal')?.classList.contains('hidden')) closeHeroSelect();
        else if (game.dialogueOpen) closeDialogue();
        else close();
        return;
      }
      if (e.code === 'KeyP') { togglePause(); return; }
      if (e.code === 'KeyH' && game.mode !== 'title') { openHeroSelect(); return; }
      if (e.code === 'KeyE') { input.talkQueued = true; return; }
      if (e.code === 'KeyQ') { input.specialQueued = true; return; }
      if (e.code === 'Tab' || e.code === 'KeyR') { input.switchQueued = true; return; }
      if (e.code === 'Space' || e.code === 'KeyK') { input.jumpQueued = true; }
      input.keys.add(e.code);
    });
    document.addEventListener('keyup', (e) => input.keys.delete(e.code));
  });

  // ==================== ANIMACIÓN GRIMORIO DE ENTRADA ====================
  const GRIMOIRE_SEQ = [
    { fi: 2,  ms: 90  }, // presionado
    { fi: 3,  ms: 100 }, // desbloquear broche
    { fi: 4,  ms: 100 }, // levantar cubierta
    { fi: 5,  ms: 100 }, // apertura media
    { fi: 6,  ms: 100 }, // cubierta vertical
    { fi: 7,  ms: 100 }, // apertura avanzada
    { fi: 8,  ms: 110 }, // libro abierto
    { fi: 9,  ms: 110 }, // pasar páginas
    { fi: 10, ms: 110 }, // sello rúnico
    { fi: 11, ms: 100 }, // activar sello
    { fi: 12, ms: 100 }, // rayo mágico
    { fi: 13, ms: 100 }, // portal
    { fi: 14, ms: 110 }, // portal ampliado
    { fi: 15, ms: 160 }, // destello de entrada
  ];
  let grimoirePlaying = false;
  let grimoireTimer = null;

  function finishGrimoire() {
    if (grimoireTimer) { clearTimeout(grimoireTimer); grimoireTimer = null; }
    const ov = document.getElementById('grimoireIntroOverlay');
    const fl = document.getElementById('grimoireFlash');
    fl?.classList.remove('is-active');
    ov?.classList.add('hidden');
    grimoirePlaying = false;
    open();
  }

  function skipGrimoire() {
    if (!grimoirePlaying) return;
    finishGrimoire();
  }

  function openWithGrimoire() {
    if (grimoirePlaying) return;
    sfx.ensure();
    const ov = document.getElementById('grimoireIntroOverlay');
    const cv = document.getElementById('grimoireCanvas');
    const fl = document.getElementById('grimoireFlash');
    const sheet = sprites.grimoire_sheet;
    if (!ov || !cv || !sheet || !sheet.complete || sheet.naturalWidth === 0) {
      open();
      return;
    }

    const gctx = cv.getContext('2d');
    if (!gctx) { open(); return; }
    gctx.imageSmoothingEnabled = false;

    grimoirePlaying = true;
    fl?.classList.remove('is-active');
    ov.classList.remove('hidden');

    let step = 0;
    const playStep = () => {
      if (!grimoirePlaying) return;
      if (step >= GRIMOIRE_SEQ.length) {
        finishGrimoire();
        return;
      }
      const { fi, ms } = GRIMOIRE_SEQ[step];
      const row = Math.floor(fi / 4);
      const col = fi % 4;
      gctx.clearRect(0, 0, 192, 192);
      gctx.drawImage(sheet, col * 192, row * 192, 192, 192, 0, 0, 192, 192);

      // SFX sincronizados con el grimorio
      if (fi === 3) sfx.tone(240, 0.1, 'square', 0.06, 120); // broche metálico
      else if (fi === 8 || fi === 9) sfx.tone(520, 0.08, 'triangle', 0.035, 340); // pasar páginas
      else if (fi === 10) sfx.tone(220, 0.22, 'sawtooth', 0.045, 330); // sello rúnico
      else if (fi === 12) sfx.tone(330, 0.24, 'sawtooth', 0.055, 660); // rayo mágico
      else if (fi === 13) sfx.portal(); // portal abierto
      else if (fi === 15) fl?.classList.add('is-active'); // destello dorado de entrada

      step++;
      grimoireTimer = setTimeout(playStep, ms);
    };

    playStep();
  }

  window.PyArtGame = {
    open, openWithGrimoire, skipGrimoire, close, startMatch, enterHub, startStage,
    openHeroSelect, closeHeroSelect, selectHero, randomHero,
    switchAlly: () => switchToNextAlly(false),
    closeDialogue, toggleAudio, togglePause, setTheme,
  };
})();
