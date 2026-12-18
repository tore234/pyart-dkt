/**
 * PyArt Mini-Game v2 :: Caballeros vs Demonios (Pixel Art Arena — PC & Móvil)
 * Sprites animados frame-a-frame (Armored Knight + 6 enemigos x 6 estados),
 * 4 escenarios medievales rotativos, braseros animados, combo y loot drops.
 */
(() => {
  'use strict';

  const HS_KEY = 'pyart_kvd_highscore_v1';
  const W = 480;
  const H = 300;
  // Zona jugable 2.5D alineada con el suelo de los 4 escenarios
  const ARENA = { left: 22, right: 458, top: 158, bottom: 286 };

  // Dimensiones de celda de los sprite sheets
  const MOB_CW = 64;
  const MOB_CH = 56;
  const BRAZIER_CW = 40;
  const BRAZIER_CH = 44;

  const SPRITE_PATHS = {
    knight_idle: '/static/img/game/knight_idle.png',
    knight_run1: '/static/img/game/knight_run1.png',
    knight_run2: '/static/img/game/knight_run2.png',
    knight_atk1: '/static/img/game/knight_atk1.png',
    knight_atk2: '/static/img/game/knight_atk2.png',
    mob_slime: '/static/img/game/mob_slime.png',
    mob_goblin: '/static/img/game/mob_goblin.png',
    mob_skeleton: '/static/img/game/mob_skeleton.png',
    mob_orc: '/static/img/game/mob_orc.png',
    mob_ghost: '/static/img/game/mob_ghost.png',
    mob_demon: '/static/img/game/mob_demon.png',
    bg_courtyard: '/static/img/game/bg_courtyard.png',
    bg_throne: '/static/img/game/bg_throne.png',
    bg_dungeon: '/static/img/game/bg_dungeon.png',
    bg_battlefield: '/static/img/game/bg_battlefield.png',
    brazier_sheet: '/static/img/game/brazier_sheet.png',
    chest: '/static/img/game/chest.png',
    gold_pile: '/static/img/game/gold_pile.png',
    hp_bar_0: '/static/img/game/hp_bar_0.png',
    hp_bar_1: '/static/img/game/hp_bar_1.png',
    hp_bar_2: '/static/img/game/hp_bar_2.png',
    hp_bar_3: '/static/img/game/hp_bar_3.png',
    hp_bar_4: '/static/img/game/hp_bar_4.png',
    hp_bar_5: '/static/img/game/hp_bar_5.png',
  };

  // Ancla exacta (bodyCenterX desde el borde izquierdo, footY desde arriba) en píxeles de PNG
  // para que el caballero jamás "salte" al desplegar el arco gigante de espada.
  const KNIGHT_FRAMES = {
    knight_idle: { w: 24, h: 40, ax: 12, ay: 38 },
    knight_run1: { w: 30, h: 37, ax: 16, ay: 35 },
    knight_run2: { w: 33, h: 37, ax: 18, ay: 35 },
    knight_atk1: { w: 64, h: 56, ax: 24, ay: 52 },
    knight_atk2: { w: 35, h: 42, ax: 10, ay: 39 },
  };

  const ARENAS = [
    { key: 'bg_courtyard', name: 'PATIO DEL CASTILLO', braziers: [[34, 174], [446, 174]], tint: 'rgba(255,235,160,0.06)' },
    { key: 'bg_throne', name: 'SALÓN DEL TRONO', braziers: [[42, 172], [438, 172]], tint: 'rgba(239,68,68,0.08)' },
    { key: 'bg_dungeon', name: 'TABERNA Y MAZMORRA', braziers: [[32, 176], [448, 176]], tint: 'rgba(251,146,60,0.09)' },
    { key: 'bg_battlefield', name: 'CAMPO DE BATALLA', braziers: [[36, 174], [444, 174]], tint: 'rgba(249,115,22,0.10)' },
  ];

  // Sprites cargados
  const sprites = {};
  Object.entries(SPRITE_PATHS).forEach(([k, src]) => {
    const im = new Image();
    im.src = src;
    sprites[k] = im;
  });

  // ==================== AUDIO RETRO WEB AUDIO ====================
  const sfx = {
    ctx: null,
    enabled: true,
    bgmTimer: null,
    bgmStep: 0,
    ensure() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    },
    tone(freq, dur, type = 'square', vol = 0.075, slideTo = null) {
      if (!this.enabled) return;
      this.ensure();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    },
    slash(power) { this.tone(power ? 460 : 340, 0.12, 'sawtooth', power ? 0.09 : 0.07, 110); },
    hit() { this.tone(185, 0.08, 'square', 0.085, 62); },
    kill(combo) {
      const pitch = 400 + Math.min(260, combo * 28);
      this.tone(pitch, 0.08, 'triangle', 0.08, 220);
      setTimeout(() => this.tone(pitch * 1.38, 0.12, 'square', 0.055, pitch * 0.7), 50);
    },
    dash() { this.tone(240, 0.13, 'triangle', 0.07, 540); },
    hurt() { this.tone(150, 0.22, 'sawtooth', 0.11, 48); },
    pickup() {
      this.tone(587, 0.08, 'sine', 0.085);
      setTimeout(() => this.tone(880, 0.13, 'sine', 0.085), 65);
    },
    chest() {
      [523, 659, 784, 1046].forEach((f, idx) => {
        setTimeout(() => this.tone(f, 0.12, 'triangle', 0.075), idx * 55);
      });
    },
    wave(isBoss) {
      const notes = isBoss ? [196, 185, 174, 146] : [294, 440, 587];
      notes.forEach((f, idx) => {
        setTimeout(() => this.tone(f, isBoss ? 0.22 : 0.18, isBoss ? 'sawtooth' : 'triangle', isBoss ? 0.08 : 0.075), idx * 120);
      });
    },
    startBgm() {
      this.stopBgm();
      const lead = [146.8, 146.8, 174.6, 164.8, 146.8, 130.8, 146.8, 220.0];
      const bass = [73.4, 73.4, 87.3, 82.4, 73.4, 65.4, 73.4, 110.0];
      this.bgmTimer = setInterval(() => {
        if (!this.enabled || !game.running || game.paused || game.mode !== 'playing') return;
        const i = this.bgmStep % lead.length;
        this.tone(bass[i], 0.23, 'sawtooth', 0.022);
        if (i % 2 === 0) this.tone(lead[i], 0.17, 'square', 0.018);
        this.bgmStep++;
      }, 270);
    },
    stopBgm() {
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    },
  };

  // ==================== ESTADO DEL JUEGO ====================
  const input = {
    keys: new Set(),
    joy: { active: false, pointerId: null, dx: 0, dy: 0 },
    attackQueued: false,
    dashQueued: false,
  };

  const game = {
    canvas: null,
    ctx: null,
    rafId: null,
    lastTs: 0,
    running: false,
    paused: false,
    mode: 'title', // title | playing | gameover
    score: 0,
    highScore: Number(localStorage.getItem(HS_KEY) || '0'),
    wave: 1,
    waveBanner: 0,
    spawnLeft: 0,
    spawnTimer: 0,
    shake: 0,
    hitstop: 0,
    time: 0,
    combo: 0,
    comboTimer: 0,
    player: null,
    enemies: [],
    corpses: [],
    projectiles: [],
    particles: [],
    floatTexts: [],
    pickups: [],
    embers: [],
    demoMobs: [],
  };

  function getComboMultiplier() {
    if (game.combo >= 12) return 5;
    if (game.combo >= 6) return 3;
    if (game.combo >= 3) return 2;
    return 1;
  }

  function makePlayer() {
    return {
      x: W / 2,
      y: 224,
      facing: 1,
      angle: 0,
      moving: false,
      runPhase: 0,
      hp: 5,
      maxHp: 5,
      invuln: 0,
      attackCd: 0,
      attackAnim: 0,
      attackDur: 0.22,
      dashCd: 0,
      dashMaxCd: 0.85,
      dashTimer: 0,
      dashDx: 1,
      dashDy: 0,
      powerTimer: 0,
      powerMax: 6.5,
      stepDustCd: 0,
    };
  }

  function seedEmbers() {
    game.embers = [];
    for (let i = 0; i < 22; i++) {
      game.embers.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: -6 + Math.random() * 14,
        vy: -12 - Math.random() * 20,
        size: Math.random() > 0.6 ? 2 : 1,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  function seedDemoMobs() {
    game.demoMobs = [
      { kind: 'slime', x: 108, y: 210, dir: 1, spd: 18, phase: 0.2 },
      { kind: 'goblin', x: 356, y: 226, dir: -1, spd: 22, phase: 1.1 },
      { kind: 'skeleton', x: 404, y: 256, dir: -1, spd: 19, phase: 2.3 },
      { kind: 'demon', x: 84, y: 260, dir: 1, spd: 16, phase: 0.7 },
    ];
  }

  function startMatch() {
    sfx.ensure();
    game.mode = 'playing';
    game.paused = false;
    game.score = 0;
    game.wave = 1;
    game.combo = 0;
    game.comboTimer = 0;
    game.enemies = [];
    game.corpses = [];
    game.projectiles = [];
    game.particles = [];
    game.floatTexts = [];
    game.pickups = [];
    game.player = makePlayer();
    startWave(1);
    updateOverlays();
    updateHud();
    sfx.startBgm();
  }

  function getCurrentArena() {
    return ARENAS[(game.wave - 1) % ARENAS.length];
  }

  function startWave(w) {
    game.wave = w;
    game.waveBanner = 2.1;
    game.spawnLeft = 4 + w * 2;
    game.spawnTimer = 0.45;
    const isBossWave = w % 3 === 0;
    sfx.wave(isBossWave);

    // Jefe cada 3 oleadas (Demonio gigante en 3/9/15..., Caudillo Orco gigante en 6/12/18...)
    if (isBossWave) {
      const isDemonBoss = w % 6 !== 0;
      const kind = isDemonBoss ? 'demon' : 'orc';
      const maxHp = 22 + w * 6;
      const sideX = Math.random() < 0.5 ? ARENA.left + 16 : ARENA.right - 16;
      game.enemies.push({
        kind,
        boss: true,
        bossName: isDemonBoss ? 'SEÑOR DEMONIO' : 'CAUDILLO ORCO',
        x: sideX,
        y: ARENA.top + 38 + Math.random() * 58,
        hp: maxHp,
        maxHp,
        speed: isDemonBoss ? 44 : 42,
        scale: isDemonBoss ? 1.58 : 1.52,
        radius: 22,
        hitFlash: 0,
        hurtTimer: 0,
        attackAnim: 0,
        shootCd: 1.7,
        meleeCd: 0.9,
        facing: sideX < W / 2 ? 1 : -1,
        walkPhase: Math.random() * 6,
        score: 550 + w * 120,
      });
    }
    updateHud();
  }

  function spawnEnemy() {
    const edge = Math.floor(Math.random() * 3);
    let x = W / 2;
    let y = ARENA.top + 20;
    if (edge === 0) {
      x = ARENA.left + 6;
      y = ARENA.top + 12 + Math.random() * (ARENA.bottom - ARENA.top - 24);
    } else if (edge === 1) {
      x = ARENA.right - 6;
      y = ARENA.top + 12 + Math.random() * (ARENA.bottom - ARENA.top - 24);
    } else {
      x = ARENA.left + 28 + Math.random() * (ARENA.right - ARENA.left - 56);
      y = ARENA.top + 6;
    }

    const roll = Math.random();
    let kind = 'slime';
    if (game.wave >= 4 && roll > 0.78) kind = 'demon';
    else if (game.wave >= 3 && roll > 0.62) kind = 'orc';
    else if (game.wave >= 3 && roll > 0.45) kind = 'ghost';
    else if (game.wave >= 2 && roll > 0.30) kind = 'skeleton';
    else if (roll > 0.44) kind = 'goblin';

    const table = {
      slime:    { hp: 2 + Math.floor(game.wave / 5), speed: 40 + game.wave * 1.4, scale: 0.88, r: 12, score: 45,  ranged: true,  cd: 2.8 },
      goblin:   { hp: 2 + Math.floor(game.wave / 4), speed: 62 + game.wave * 1.8, scale: 0.96, r: 12, score: 60,  ranged: false, cd: 0 },
      skeleton: { hp: 3 + Math.floor(game.wave / 4), speed: 54 + game.wave * 1.6, scale: 1.00, r: 13, score: 80,  ranged: false, cd: 0 },
      orc:      { hp: 5 + Math.floor(game.wave / 3), speed: 45 + game.wave * 1.3, scale: 1.08, r: 15, score: 120, ranged: false, cd: 0 },
      ghost:    { hp: 3 + Math.floor(game.wave / 5), speed: 46 + game.wave * 1.4, scale: 0.98, r: 12, score: 105, ranged: true,  cd: 2.2 },
      demon:    { hp: 5 + Math.floor(game.wave / 3), speed: 49 + game.wave * 1.5, scale: 1.06, r: 14, score: 145, ranged: true,  cd: 2.4 },
    };
    const sp = table[kind];

    game.enemies.push({
      kind,
      boss: false,
      x,
      y,
      hp: sp.hp,
      maxHp: sp.hp,
      speed: sp.speed,
      scale: sp.scale,
      radius: sp.r,
      ranged: sp.ranged,
      hitFlash: 0,
      hurtTimer: 0,
      attackAnim: 0,
      shootCd: sp.cd * (0.65 + Math.random() * 0.6),
      meleeCd: 0.5,
      facing: x < W / 2 ? 1 : -1,
      walkPhase: Math.random() * 6,
      score: sp.score,
    });
  }

  function addBurst(x, y, color, count = 10, spd = 95) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.35 + Math.random() * 0.75) * spd;
      game.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 12,
        life: 0.24 + Math.random() * 0.28,
        maxLife: 0.52,
        size: Math.random() > 0.45 ? 3 : 2,
        color,
      });
    }
  }

  function addFloatText(x, y, text, color = '#ffffff', big = false) {
    game.floatTexts.push({
      x: x + (Math.random() - 0.5) * 10,
      y,
      vy: big ? -42 : -30,
      text,
      color,
      big,
      life: big ? 0.95 : 0.72,
      maxLife: big ? 0.95 : 0.72,
    });
  }

  function addScore(points) {
    game.score += points;
    if (game.score > game.highScore) {
      game.highScore = game.score;
      localStorage.setItem(HS_KEY, String(game.highScore));
    }
  }

  function getMoveVec() {
    let dx = 0;
    let dy = 0;
    if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) dx -= 1;
    if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) dx += 1;
    if (input.keys.has('ArrowUp') || input.keys.has('KeyW')) dy -= 1;
    if (input.keys.has('ArrowDown') || input.keys.has('KeyS')) dy += 1;
    if (input.joy.active) {
      dx += input.joy.dx;
      dy += input.joy.dy;
    }
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    return { dx, dy };
  }

  function performAttack() {
    const p = game.player;
    if (!p || p.attackCd > 0) return;
    const isPower = p.powerTimer > 0;
    p.attackDur = isPower ? 0.18 : 0.23;
    p.attackCd = isPower ? 0.20 : 0.27;
    p.attackAnim = p.attackDur;
    const range = isPower ? 54 : 44;
    const dmg = isPower ? 4 : 2;
    sfx.slash(isPower);

    // Hitbox adelantada en dirección donde mira el caballero (coincide con el arco blanco)
    const reachX = p.x + p.facing * 26;
    const reachY = p.y - 10;

    let hits = 0;
    let kills = 0;
    for (let i = game.enemies.length - 1; i >= 0; i--) {
      const e = game.enemies[i];
      const ey = e.y - 12 * e.scale;
      const d = Math.hypot(e.x - reachX, ey - reachY);
      const backCheck = Math.hypot(e.x - (p.x + p.facing * 8), ey - reachY);
      if (d <= e.radius + range * 0.72 || backCheck <= e.radius + 14) {
        e.hp -= dmg;
        e.hitFlash = 0.12;
        e.hurtTimer = 0.22;
        const ka = Math.atan2(e.y - p.y, e.x - p.x);
        const push = e.boss ? 7 : 20;
        e.x = Math.max(ARENA.left + 8, Math.min(ARENA.right - 8, e.x + Math.cos(ka) * push));
        e.y = Math.max(ARENA.top + 8, Math.min(ARENA.bottom - 6, e.y + Math.sin(ka) * push));
        addBurst(e.x, ey, isPower ? '#fde047' : '#ff5252', isPower ? 10 : 7, 115);
        addFloatText(e.x, ey - 10, isPower ? `-${dmg}!` : `-${dmg}`, isPower ? '#fde047' : '#f8fafc', isPower);
        hits++;

        if (e.hp <= 0) {
          kills++;
          game.combo++;
          game.comboTimer = 2.6;
          const mult = getComboMultiplier();
          const gained = e.score * mult;
          addScore(gained);

          addFloatText(e.x, e.y - 26, mult > 1 ? `+${gained} x${mult}` : `+${gained}`, mult >= 3 ? '#fbbf24' : '#67e8f9', e.boss || mult >= 3);
          addBurst(e.x, ey, e.boss ? '#fbbf24' : '#e2e8f0', e.boss ? 28 : 13, e.boss ? 155 : 105);

          // Cadáver animado con frame DIE (5) que se desvanece suavemente en el suelo
          game.corpses.push({
            kind: e.kind,
            x: e.x,
            y: e.y,
            facing: e.facing,
            scale: e.scale,
            life: e.boss ? 2.2 : 1.4,
            maxLife: e.boss ? 2.2 : 1.4,
          });

          // Drops: cofre (cura +2) o pila de oro (+150 y Aura Dorada)
          const dropChance = e.boss ? 1.0 : 0.27;
          if (Math.random() < dropChance) {
            const needHeal = p.hp <= p.maxHp - 2;
            const kind = e.boss ? 'chest' : (Math.random() < (needHeal ? 0.56 : 0.36) ? 'chest' : 'gold');
            game.pickups.push({
              x: e.x,
              y: e.y,
              kind,
              life: 11,
            });
          }
          game.enemies.splice(i, 1);
          sfx.kill(game.combo);
          updateHud();
        }
      }
    }

    if (hits > 0) {
      game.shake = Math.min(6, 2.2 + hits * 1.1);
      if (kills > 0) game.hitstop = Math.min(0.036, 0.018 + kills * 0.008);
      sfx.hit();
    }
  }

  function performDash() {
    const p = game.player;
    if (!p || p.dashCd > 0) return;
    const { dx, dy } = getMoveVec();
    p.dashDx = dx || p.facing;
    p.dashDy = dy;
    p.dashTimer = 0.14;
    p.dashCd = p.dashMaxCd;
    p.invuln = Math.max(p.invuln, 0.24);
    sfx.dash();
    addBurst(p.x, p.y - 6, '#38bdf8', 9, 80);
  }

  function damagePlayer(amount = 1) {
    const p = game.player;
    if (!p || p.invuln > 0) return;
    p.hp -= amount;
    p.invuln = 0.9;
    game.combo = 0;
    game.comboTimer = 0;
    game.shake = 6.5;
    sfx.hurt();
    addBurst(p.x, p.y - 12, '#ef4444', 14, 115);
    addFloatText(p.x, p.y - 34, `-${amount}`, '#f87171', true);
    const barImg = document.getElementById('mgHpBarImg');
    if (barImg) {
      barImg.classList.remove('mg-hp-shake');
      void barImg.offsetWidth;
      barImg.classList.add('mg-hp-shake');
    }
    updateHud();
    if (p.hp <= 0) {
      game.mode = 'gameover';
      sfx.stopBgm();
      updateOverlays();
    }
  }

  function update(dt) {
    game.time += dt;

    // Brasas/motas ambientales siempre animadas
    const arenaIdx = (game.wave - 1) % ARENAS.length;
    for (const em of game.embers) {
      em.x += (em.vx + Math.sin(game.time * 2 + em.phase) * 7) * dt;
      em.y += em.vy * dt;
      if (em.y < -4) { em.y = H + 4; em.x = Math.random() * W; }
      if (em.x < -6) em.x = W + 4;
      if (em.x > W + 6) em.x = -4;
    }

    if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 20);
    if (game.waveBanner > 0) game.waveBanner = Math.max(0, game.waveBanner - dt);

    // En pantalla de título animar escena viva de fondo
    if (game.mode === 'title') {
      for (const m of game.demoMobs) {
        m.x += m.dir * m.spd * dt;
        m.phase += dt * 7;
        if (m.x < 36) m.dir = 1;
        if (m.x > W - 36) m.dir = -1;
      }
      return;
    }

    if (game.mode !== 'playing' || game.paused) return;
    if (game.hitstop > 0) {
      game.hitstop = Math.max(0, game.hitstop - dt);
      return;
    }

    // Combo decay
    if (game.comboTimer > 0) {
      game.comboTimer -= dt;
      if (game.comboTimer <= 0) {
        game.combo = 0;
        updateHud();
      }
    }

    const p = game.player;
    p.invuln = Math.max(0, p.invuln - dt);
    p.attackCd = Math.max(0, p.attackCd - dt);
    p.attackAnim = Math.max(0, p.attackAnim - dt);
    p.dashCd = Math.max(0, p.dashCd - dt);
    p.powerTimer = Math.max(0, p.powerTimer - dt);
    p.stepDustCd = Math.max(0, p.stepDustCd - dt);

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.x += p.dashDx * 295 * dt;
      p.y += p.dashDy * 220 * dt;
      p.moving = true;
      if (p.stepDustCd <= 0) {
        p.stepDustCd = 0.04;
        game.particles.push({ x: p.x, y: p.y - 2, vx: -p.dashDx * 30, vy: -8, life: 0.18, maxLife: 0.18, size: 3, color: '#7dd3fc' });
      }
    } else {
      const { dx, dy } = getMoveVec();
      const spd = p.powerTimer > 0 ? 132 : 114;
      p.x += dx * spd * dt;
      p.y += dy * spd * 0.78 * dt;
      p.moving = dx !== 0 || dy !== 0;
      if (p.moving) {
        p.runPhase += dt * 10;
        p.angle = Math.atan2(dy, dx);
        if (dx !== 0) p.facing = dx > 0 ? 1 : -1;
        if (p.stepDustCd <= 0) {
          p.stepDustCd = 0.14;
          const dustCol = arenaIdx === 0 ? '#a3b86c' : arenaIdx === 1 ? '#94a3b8' : '#78716c';
          game.particles.push({ x: p.x, y: p.y - 1, vx: -dx * 16, vy: -12, life: 0.22, maxLife: 0.22, size: 2, color: dustCol });
        }
      }
    }
    p.x = Math.max(ARENA.left, Math.min(ARENA.right, p.x));
    p.y = Math.max(ARENA.top, Math.min(ARENA.bottom, p.y));

    if (input.attackQueued || input.keys.has('Space') || input.keys.has('KeyJ')) {
      performAttack();
      input.attackQueued = false;
    }
    if (input.dashQueued || input.keys.has('ShiftLeft') || input.keys.has('ShiftRight') || input.keys.has('KeyK')) {
      performDash();
      input.dashQueued = false;
    }

    // Spawn de enemigos
    if (game.spawnLeft > 0) {
      game.spawnTimer -= dt;
      if (game.spawnTimer <= 0) {
        spawnEnemy();
        game.spawnLeft--;
        game.spawnTimer = Math.max(0.48, 1.32 - game.wave * 0.08);
      }
    } else if (game.enemies.length === 0) {
      startWave(game.wave + 1);
    }

    // Enemigos
    for (const e of game.enemies) {
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.hurtTimer > 0) e.hurtTimer -= dt;
      if (e.attackAnim > 0) e.attackAnim -= dt;
      if (e.meleeCd > 0) e.meleeCd -= dt;

      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      e.facing = dx >= 0 ? 1 : -1;
      e.walkPhase += dt * (e.boss ? 5.5 : 8);

      const frozen = e.hurtTimer > 0.1;
      if (!frozen) {
        if (e.ranged && !e.boss) {
          const moveSign = dist < 84 ? -0.55 : dist > 155 ? 1 : 0.15;
          e.x += (dx / dist) * e.speed * moveSign * dt;
          e.y += (dy / dist) * e.speed * 0.78 * moveSign * dt;
          e.shootCd -= dt;
          if (e.shootCd <= 0) {
            e.attackAnim = 0.38;
            e.shootCd = Math.max(1.3, 2.5 - game.wave * 0.06);
            const pCol = e.kind === 'slime' ? '#84cc16' : e.kind === 'ghost' ? '#38bdf8' : '#fb923c';
            const pSpd = e.kind === 'demon' ? 142 : e.kind === 'ghost' ? 126 : 112;
            game.projectiles.push({
              x: e.x + e.facing * 10,
              y: e.y - 12 * e.scale,
              vx: (dx / dist) * pSpd,
              vy: (dy / dist) * pSpd * 0.85,
              life: 3.8,
              col: pCol,
              size: e.kind === 'demon' ? 9 : 7,
            });
          }
        } else {
          e.x += (dx / dist) * e.speed * dt;
          e.y += (dy / dist) * e.speed * 0.78 * dt;
          if (e.boss) {
            e.shootCd -= dt;
            if (e.shootCd <= 0) {
              e.attackAnim = 0.48;
              e.shootCd = 2.4;
              const isDemon = e.kind === 'demon';
              for (let k = -1; k <= 1; k++) {
                const a = Math.atan2(dy, dx) + k * 0.34;
                game.projectiles.push({
                  x: e.x + e.facing * 18,
                  y: e.y - 20 * e.scale,
                  vx: Math.cos(a) * (isDemon ? 128 : 114),
                  vy: Math.sin(a) * (isDemon ? 114 : 102),
                  life: 4.0,
                  col: isDemon ? '#f97316' : '#a3e635',
                  size: 10,
                });
              }
            }
          }
        }
      }

      e.x = Math.max(ARENA.left, Math.min(ARENA.right, e.x));
      e.y = Math.max(ARENA.top, Math.min(ARENA.bottom, e.y));

      if (dist < e.radius + 11) {
        if (e.meleeCd <= 0) {
          e.attackAnim = 0.32;
          e.meleeCd = 0.9;
        }
        damagePlayer(1);
      }
    }

    // Proyectiles
    for (let i = game.projectiles.length - 1; i >= 0; i--) {
      const b = game.projectiles[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < 0 || b.x > W || b.y < 120 || b.y > H) {
        game.projectiles.splice(i, 1);
      } else if (Math.hypot(b.x - p.x, b.y - (p.y - 12)) < 13) {
        damagePlayer(1);
        game.projectiles.splice(i, 1);
      }
    }

    // Cadáveres desvaneciéndose
    for (let i = game.corpses.length - 1; i >= 0; i--) {
      game.corpses[i].life -= dt;
      if (game.corpses[i].life <= 0) game.corpses.splice(i, 1);
    }

    // Pickups (cofre y pila de oro)
    for (let i = game.pickups.length - 1; i >= 0; i--) {
      const pk = game.pickups[i];
      pk.life -= dt;
      if (pk.life <= 0) {
        game.pickups.splice(i, 1);
        continue;
      }
      if (Math.hypot(pk.x - p.x, pk.y - p.y) < 20) {
        if (pk.kind === 'chest') {
          sfx.chest();
          const healed = Math.min(2, p.maxHp - p.hp);
          p.hp = Math.min(p.maxHp, p.hp + 2);
          addScore(100);
          addBurst(pk.x, pk.y - 6, '#ef4444', 10, 85);
          addFloatText(pk.x, pk.y - 20, healed > 0 ? `+${healed} ♥  +100` : '+100', '#fda4af', true);
        } else {
          sfx.pickup();
          addScore(150);
          p.powerTimer = p.powerMax;
          addBurst(pk.x, pk.y - 6, '#fde047', 14, 100);
          addFloatText(pk.x, pk.y - 20, 'PODER +150', '#fde047', true);
        }
        game.pickups.splice(i, 1);
        updateHud();
      }
    }

    // Partículas y textos flotantes
    for (let i = game.particles.length - 1; i >= 0; i--) {
      const pt = game.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) game.particles.splice(i, 1);
    }
    for (let i = game.floatTexts.length - 1; i >= 0; i--) {
      const ft = game.floatTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) game.floatTexts.splice(i, 1);
    }
  }

  function drawBackground(ctx) {
    const arena = getCurrentArena();
    const bg = sprites[arena.key];
    if (bg && bg.complete && bg.naturalWidth > 0) {
      ctx.drawImage(bg, 0, 0, W, H);
    } else {
      ctx.fillStyle = '#12101a';
      ctx.fillRect(0, 0, W, H);
    }
    if (arena.tint) {
      ctx.fillStyle = arena.tint;
      ctx.fillRect(0, 0, W, H);
    }

    // Braseros animados (6 frames) con halo cálido parpadeante
    const bSheet = sprites.brazier_sheet;
    const bFrame = Math.floor(game.time * 9) % 6;
    const flicker = 0.88 + Math.sin(game.time * 13) * 0.12;
    arena.braziers.forEach(([bx, by]) => {
      const g = ctx.createRadialGradient(bx, by - 12, 2, bx, by - 10, 48 * flicker);
      g.addColorStop(0, 'rgba(255, 190, 72, 0.34)');
      g.addColorStop(0.55, 'rgba(255, 96, 24, 0.12)');
      g.addColorStop(1, 'rgba(255, 64, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(bx - 52, by - 60, 104, 96);

      if (bSheet && bSheet.complete && bSheet.naturalWidth > 0) {
        ctx.drawImage(
          bSheet,
          bFrame * BRAZIER_CW, 0, BRAZIER_CW, BRAZIER_CH,
          Math.round(bx - BRAZIER_CW * 0.42), Math.round(by - BRAZIER_CH * 0.78),
          Math.round(BRAZIER_CW * 0.84), Math.round(BRAZIER_CH * 0.84)
        );
      }
    });
  }

  function drawMobFrame(ctx, kind, frameIdx, x, y, facing, scale = 1, flash = false, alpha = 1) {
    const im = sprites[`mob_${kind}`];
    const dw = Math.round(MOB_CW * scale * 0.88);
    const dh = Math.round(MOB_CH * scale * 0.88);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(x), Math.round(y));

    // Sombra bajo los pies (excepto en cadáveres muy desvanecidos)
    if (frameIdx !== 5) {
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(0, -1, dw * 0.28, Math.max(3, 4 * scale), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (facing < 0) ctx.scale(-1, 1);
    if (im && im.complete && im.naturalWidth > 0) {
      if (flash) ctx.filter = 'brightness(2.5) saturate(0.2)';
      ctx.drawImage(im, frameIdx * MOB_CW, 0, MOB_CW, MOB_CH, Math.round(-dw / 2), Math.round(-dh + 2), dw, dh);
    } else {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-10, -24, 20, 24);
    }
    ctx.restore();
  }

  function drawKnight(ctx, p) {
    let key = 'knight_idle';
    let bob = 0;
    if (p.attackAnim > 0) {
      const ratio = 1 - p.attackAnim / p.attackDur;
      key = ratio < 0.62 ? 'knight_atk1' : 'knight_atk2';
    } else if (p.moving) {
      key = Math.floor(p.runPhase) % 2 === 0 ? 'knight_run1' : 'knight_run2';
    } else {
      bob = Math.sin(game.time * 4.5) * 1.1;
    }

    const meta = KNIGHT_FRAMES[key];
    const im = sprites[key];

    ctx.save();
    ctx.translate(Math.round(p.x), Math.round(p.y));

    // Aura dorada de poder
    if (p.powerTimer > 0) {
      const pulse = 1 + Math.sin(game.time * 16) * 0.1;
      const g = ctx.createRadialGradient(0, -18, 4, 0, -18, 28 * pulse);
      g.addColorStop(0, 'rgba(253, 224, 71, 0.35)');
      g.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(-32, -50, 64, 64);
    }

    // Sombra bajo los pies
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(0, -1, 13, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sprite espejado según facing
    ctx.save();
    if (p.facing < 0) ctx.scale(-1, 1);
    if (im && im.complete && im.naturalWidth > 0) {
      if (p.powerTimer > 0 && p.attackAnim > 0) {
        ctx.filter = 'drop-shadow(0 0 3px #fde047)';
      }
      ctx.drawImage(im, Math.round(-meta.ax), Math.round(-meta.ay + bob), meta.w, meta.h);
    } else {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-10, -34, 20, 34);
    }
    ctx.restore();

    // Mini barra de cooldown de Dash (cyan) debajo del caballero
    if (p.dashCd > 0) {
      const bw = 24;
      const pct = 1 - p.dashCd / p.dashMaxCd;
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(-bw / 2, 4, bw, 3);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-bw / 2, 4, Math.round(bw * pct), 3);
    }
    // Mini barra dorada de Poder (gold_pile) debajo
    if (p.powerTimer > 0) {
      const bw = 28;
      const pct = p.powerTimer / p.powerMax;
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(-bw / 2, p.dashCd > 0 ? 8 : 4, bw, 3);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-bw / 2, p.dashCd > 0 ? 8 : 4, Math.round(bw * pct), 3);
    }

    ctx.restore();
  }

  function render() {
    const ctx = game.ctx;
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    if (game.shake > 0) {
      ctx.translate((Math.random() - 0.5) * game.shake * 2, (Math.random() - 0.5) * game.shake * 2);
    }

    drawBackground(ctx);

    // Cadáveres en el suelo (por debajo de entidades vivas)
    game.corpses.forEach((c) => {
      const alpha = Math.min(1, c.life / Math.min(0.6, c.maxLife));
      drawMobFrame(ctx, c.kind, 5, c.x, c.y, c.facing, c.scale, false, alpha);
    });

    // Pickups (cofre y pila de oro)
    game.pickups.forEach((pk) => {
      const bob = Math.sin(game.time * 6) * 2;
      const blink = pk.life < 2.5 && Math.floor(game.time * 12) % 2 === 0;
      if (blink) return;
      const im = sprites[pk.kind === 'chest' ? 'chest' : 'gold_pile'];
      ctx.save();
      ctx.translate(Math.round(pk.x), Math.round(pk.y + bob));
      const g = ctx.createRadialGradient(0, -6, 2, 0, -6, 18);
      g.addColorStop(0, pk.kind === 'chest' ? 'rgba(248,113,113,0.4)' : 'rgba(253,224,71,0.45)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-18, -24, 36, 36);
      if (im && im.complete && im.naturalWidth > 0) {
        const pw = 24;
        const ph = Math.round((im.height / im.width) * pw);
        ctx.drawImage(im, -pw / 2, -ph, pw, ph);
      }
      ctx.restore();
    });

    // Escena viva en pantalla de título
    if (game.mode === 'title') {
      const sortedDemo = [...game.demoMobs].sort((a, b) => a.y - b.y);
      sortedDemo.forEach((m) => {
        const f = Math.floor(m.phase) % 2 === 0 ? 1 : 2;
        drawMobFrame(ctx, m.kind, f, m.x, m.y, m.dir, m.kind === 'demon' ? 1.15 : 0.95);
      });
      if (game.player) drawKnight(ctx, { ...game.player, x: W / 2, y: 236, moving: false, attackAnim: 0, dashCd: 0, powerTimer: 0 });
    } else {
      // Ordenamiento por profundidad Y (2.5D)
      const drawList = [];
      game.enemies.forEach((e) => drawList.push({ y: e.y, type: 'enemy', data: e }));
      if (game.player) drawList.push({ y: game.player.y, type: 'player', data: game.player });
      drawList.sort((a, b) => a.y - b.y);

      drawList.forEach((item) => {
        if (item.type === 'player') {
          const p = item.data;
          const blink = p.invuln > 0 && Math.floor(game.time * 18) % 2 === 0;
          if (!blink) drawKnight(ctx, p);
        } else {
          const e = item.data;
          let frameIdx = 0;
          if (e.hurtTimer > 0) frameIdx = 4;
          else if (e.attackAnim > 0) frameIdx = 3;
          else frameIdx = Math.floor(e.walkPhase) % 2 === 0 ? 1 : 2;
          drawMobFrame(ctx, e.kind, frameIdx, e.x, e.y, e.facing, e.scale, e.hitFlash > 0, 1);

          if (!e.boss && e.hp < e.maxHp) {
            const bw = 22;
            const by = Math.round(e.y - 36 * e.scale);
            ctx.fillStyle = '#09090d';
            ctx.fillRect(Math.round(e.x - bw / 2), by, bw, 3);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(Math.round(e.x - bw / 2), by, Math.round(bw * Math.max(0, e.hp / e.maxHp)), 3);
          }
        }
      });
    }

    // Proyectiles
    game.projectiles.forEach((b) => {
      const hs = Math.round(b.size / 2);
      ctx.fillStyle = b.col;
      ctx.fillRect(Math.round(b.x - hs), Math.round(b.y - hs), b.size, b.size);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(b.x - hs / 2), Math.round(b.y - hs / 2), Math.max(2, Math.round(b.size / 2)), Math.max(2, Math.round(b.size / 2)));
    });

    // Partículas de combate
    game.particles.forEach((pt) => {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    });
    ctx.globalAlpha = 1;

    // Brasas/motas ambientales flotando sobre la escena
    const arenaIdx = (game.wave - 1) % ARENAS.length;
    const emberCol = arenaIdx === 0 ? 'rgba(255,250,210,0.45)' : 'rgba(255,176,72,0.55)';
    ctx.fillStyle = emberCol;
    game.embers.forEach((em) => {
      ctx.fillRect(Math.round(em.x), Math.round(em.y), em.size, em.size);
    });

    // Números flotantes (daño, curación, combo)
    game.floatTexts.forEach((ft) => {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.font = ft.big ? 'bold 10px "Silkscreen", monospace' : 'bold 8px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#09090d';
      ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
      ctx.restore();
    });

    // Barra de vida de Jefe
    const boss = game.enemies.find((e) => e.boss);
    if (boss && game.mode === 'playing') {
      const bw = 248;
      const bx = Math.round((W - bw) / 2);
      ctx.fillStyle = 'rgba(0,0,0,0.82)';
      ctx.fillRect(bx - 2, 10, bw + 4, 15);
      ctx.fillStyle = boss.kind === 'demon' ? '#ea580c' : '#65a30d';
      ctx.fillRect(bx, 12, Math.round(bw * Math.max(0, boss.hp / boss.maxHp)), 11);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 2, 10, bw + 4, 15);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 9px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(boss.bossName, W / 2, 21);
    }

    // Banner de oleada + nombre del escenario
    if (game.waveBanner > 0 && game.mode === 'playing') {
      const arena = getCurrentArena();
      ctx.save();
      ctx.globalAlpha = Math.min(1, game.waveBanner);
      ctx.fillStyle = 'rgba(7, 7, 12, 0.78)';
      ctx.fillRect(W / 2 - 115, 74, 230, 44);
      ctx.strokeStyle = game.wave % 3 === 0 ? '#ef4444' : '#fde047';
      ctx.lineWidth = 1;
      ctx.strokeRect(W / 2 - 115, 74, 230, 44);
      ctx.textAlign = 'center';
      ctx.fillStyle = game.wave % 3 === 0 ? '#f87171' : '#fde047';
      ctx.font = 'bold 12px "Press Start 2P", monospace';
      ctx.fillText(game.wave % 3 === 0 ? `JEFE OLEADA ${game.wave}` : `OLEADA ${game.wave}`, W / 2, 95);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '8px "Silkscreen", monospace';
      ctx.fillText(arena.name, W / 2, 110);
      ctx.restore();
    }

    if (game.paused && game.mode === 'playing') {
      ctx.fillStyle = 'rgba(0,0,0,0.62)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 18px "Press Start 2P", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSA', W / 2, H / 2 + 6);
    }

    ctx.restore();
  }

  function loop(ts) {
    if (!game.running) return;
    if (!game.lastTs) game.lastTs = ts;
    const dt = Math.min(0.05, (ts - game.lastTs) / 1000);
    game.lastTs = ts;
    update(dt);
    render();
    game.rafId = requestAnimationFrame(loop);
  }

  function updateHud() {
    const hpEl = document.getElementById('mgHp');
    const hpImg = document.getElementById('mgHpBarImg');
    const waveEl = document.getElementById('mgWave');
    const scoreEl = document.getElementById('mgScore');
    const hiEl = document.getElementById('mgHigh');
    const comboEl = document.getElementById('mgCombo');
    const p = game.player;
    const maxHp = p ? p.maxHp : 5;
    const hp = p ? Math.max(0, Math.min(maxHp, p.hp)) : maxHp;
    const frame = Math.max(0, Math.min(5, Math.round((hp / maxHp) * 5)));
    if (hpImg) {
      const targetSrc = `/static/img/game/hp_bar_${frame}.png`;
      if (hpImg.getAttribute('src') !== targetSrc) hpImg.setAttribute('src', targetSrc);
      hpImg.alt = `Vida ${hp}/${maxHp}`;
    }
    if (hpEl) hpEl.textContent = `${hp}/${maxHp}`;
    if (waveEl) waveEl.textContent = `OLEADA ${game.wave}`;
    if (scoreEl) scoreEl.textContent = `${game.score}`;
    if (hiEl) hiEl.textContent = `${game.highScore}`;
    if (comboEl) {
      const mult = getComboMultiplier();
      if (mult > 1 && game.mode === 'playing') {
        comboEl.textContent = `x${mult}`;
        comboEl.classList.remove('hidden');
      } else {
        comboEl.classList.add('hidden');
      }
    }
  }

  function updateOverlays() {
    const ov = document.getElementById('mgOverlay');
    const title = document.getElementById('mgOverlayTitle');
    const sub = document.getElementById('mgOverlaySub');
    const startImg = document.getElementById('mgOverlayBtnImg');
    if (!ov) return;
    if (game.mode === 'playing') {
      ov.classList.add('hidden');
      return;
    }
    ov.classList.remove('hidden');
    if (game.mode === 'gameover') {
      if (title) title.textContent = 'HAS CAÍDO';
      if (sub) sub.textContent = `Puntos: ${game.score}  ·  Récord: ${game.highScore}  ·  Oleada ${game.wave}`;
      if (startImg) startImg.src = '/static/img/game/btn_play.png';
    } else {
      if (title) title.textContent = 'CABALLEROS VS DEMONIOS';
      if (sub) sub.textContent = '4 reinos medievales · 6 monstruos animados · Jefes';
      if (startImg) startImg.src = '/static/img/game/btn_start.png';
    }
  }

  function open() {
    const modal = document.getElementById('miniGameModal');
    if (!modal) return;
    game.canvas = document.getElementById('miniGameCanvas');
    game.ctx = game.canvas?.getContext('2d');
    if (game.canvas) {
      game.canvas.width = W;
      game.canvas.height = H;
    }
    modal.classList.remove('hidden');
    game.running = true;
    game.lastTs = 0;
    game.mode = 'title';
    game.wave = 1;
    game.combo = 0;
    game.player = makePlayer();
    seedEmbers();
    seedDemoMobs();
    updateOverlays();
    updateHud();
    if (game.rafId) cancelAnimationFrame(game.rafId);
    game.rafId = requestAnimationFrame(loop);
  }

  function resetJoystick() {
    input.joy.active = false;
    input.joy.pointerId = null;
    input.joy.dx = 0;
    input.joy.dy = 0;
    const base = document.getElementById('mgJoystickBase');
    const knob = document.getElementById('mgJoystickKnob');
    base?.classList.remove('is-active');
    if (knob) knob.style.transform = 'translate3d(0, 0, 0)';
  }

  function close() {
    const modal = document.getElementById('miniGameModal');
    modal?.classList.add('hidden');
    game.running = false;
    game.paused = false;
    resetJoystick();
    sfx.stopBgm();
    if (game.rafId) {
      cancelAnimationFrame(game.rafId);
      game.rafId = null;
    }
  }

  function toggleAudio() {
    sfx.enabled = !sfx.enabled;
    const img = document.getElementById('mgAudioBtnImg');
    if (img) img.src = sfx.enabled ? '/static/img/game/btn_on.png' : '/static/img/game/btn_off.png';
  }

  function togglePause() {
    if (game.mode !== 'playing') return;
    game.paused = !game.paused;
  }

  function bindTouchControls() {
    const base = document.getElementById('mgJoystickBase');
    const knob = document.getElementById('mgJoystickKnob');
    const maxR = 36;
    const deadzone = 0.14;

    const updateFromPointer = (clientX, clientY) => {
      if (!base || !knob) return;
      const rect = base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let ox = clientX - cx;
      let oy = clientY - cy;
      const dist = Math.hypot(ox, oy);
      if (dist > maxR) {
        ox = (ox / dist) * maxR;
        oy = (oy / dist) * maxR;
      }
      knob.style.transform = `translate3d(${ox.toFixed(1)}px, ${oy.toFixed(1)}px, 0)`;
      const nx = ox / maxR;
      const ny = oy / maxR;
      const mag = Math.hypot(nx, ny);
      if (mag < deadzone) {
        input.joy.dx = 0;
        input.joy.dy = 0;
      } else {
        const scaled = (mag - deadzone) / (1 - deadzone);
        input.joy.dx = (nx / mag) * scaled;
        input.joy.dy = (ny / mag) * scaled;
      }
    };

    base?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (input.joy.pointerId !== null) return;
      input.joy.active = true;
      input.joy.pointerId = e.pointerId;
      base.classList.add('is-active');
      try { base.setPointerCapture(e.pointerId); } catch (_) {}
      updateFromPointer(e.clientX, e.clientY);
    });
    base?.addEventListener('pointermove', (e) => {
      if (!input.joy.active || e.pointerId !== input.joy.pointerId) return;
      e.preventDefault();
      updateFromPointer(e.clientX, e.clientY);
    });
    const releaseJoy = (e) => {
      if (e.pointerId !== input.joy.pointerId) return;
      resetJoystick();
    };
    base?.addEventListener('pointerup', releaseJoy);
    base?.addEventListener('pointercancel', releaseJoy);
    base?.addEventListener('lostpointercapture', releaseJoy);

    const atk = document.getElementById('mgTouchAttack');
    atk?.addEventListener('pointerdown', (e) => { e.preventDefault(); input.attackQueued = true; atk.classList.add('is-pressed'); });
    atk?.addEventListener('pointerup', () => atk.classList.remove('is-pressed'));
    atk?.addEventListener('pointercancel', () => atk.classList.remove('is-pressed'));
    const dsh = document.getElementById('mgTouchDash');
    dsh?.addEventListener('pointerdown', (e) => { e.preventDefault(); input.dashQueued = true; dsh.classList.add('is-pressed'); });
    dsh?.addEventListener('pointerup', () => dsh.classList.remove('is-pressed'));
    dsh?.addEventListener('pointercancel', () => dsh.classList.remove('is-pressed'));
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindTouchControls();
    document.getElementById('miniGameCanvas')?.addEventListener('pointerdown', () => {
      if (game.mode === 'playing' && !game.paused) input.attackQueued = true;
    });
    document.addEventListener('keydown', (e) => {
      if (!game.running) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'Escape') { close(); return; }
      if (e.code === 'KeyP') { togglePause(); return; }
      input.keys.add(e.code);
    });
    document.addEventListener('keyup', (e) => {
      input.keys.delete(e.code);
    });
  });

  window.PyArtGame = { open, close, startMatch, toggleAudio, togglePause };
})();
