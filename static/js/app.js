/**
 * PyArt :: HD Pixel Art Shader Engine (180x215 -> 720x860 Nearest-Neighbor)
 * + Web Audio API Procedural Synthesizer (Celesta / Lo-Fi / Gothic Harp)
 * + Live-Coding Studio Panel (scene.py / music.py / main.py)
 */
(() => {
  'use strict';

  const STORAGE_KEY_ARTWORKS = 'pyart_custom_artworks_v2';
  const STORAGE_KEY_THEME = 'pyart_dkt_theme_v1';
  const STORAGE_KEY_CRT = 'pyart_crt_enabled_v1';

  const GRID_W = 180;
  const GRID_H = 215;
  const SCALE = 4; // 720 x 860 exact integer pixels

  const THEME_CONFIG = {
    crimson: { label: 'CRIMSON', badgeClass: 'text-red-400', logo: '/static/img/dktore-red-main.png' },
    ice: { label: 'ICE NEON', badgeClass: 'text-cyan-400', logo: '/static/img/dktore-blue.png' },
    bone: { label: 'BONE WHITE', badgeClass: 'text-gray-100', logo: '/static/img/dktore-white.png' },
  };

  // ==================== PARTITURAS PROCEDURALES ====================
  const NOTE_FREQS = {
    C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.00, A2: 110.00, B2: 123.47,
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, 'A#3': 233.08, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, 'F#4': 369.99, G4: 392.00, 'G#4': 415.30, A4: 440.00, 'A#4': 466.16, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, 'F#5': 739.99, G5: 783.99, A5: 880.00, 'A#5': 932.33, B5: 987.77,
    C6: 1046.50, D6: 1174.66, E6: 1318.51,
  };

  // Campanas de Navidad (Jingle Bells)
  const SCORE_CAMPANAS = [
    ['E5', 'C4', 0.34], ['E5', null, 0.34], ['E5', 'G4', 0.68],
    ['E5', 'C4', 0.34], ['E5', null, 0.34], ['E5', 'G4', 0.68],
    ['E5', 'C4', 0.34], ['G5', null, 0.34], ['C5', 'G4', 0.48], ['D5', null, 0.22], ['E5', 'C4', 1.10],
    ['F5', 'F4', 0.34], ['F5', null, 0.34], ['F5', 'A4', 0.46], ['F5', null, 0.24],
    ['F5', 'C4', 0.34], ['E5', null, 0.34], ['E5', 'G4', 0.34], ['E5', null, 0.18], ['E5', null, 0.18],
    ['E5', 'G3', 0.34], ['D5', null, 0.34], ['D5', 'B4', 0.34], ['E5', null, 0.34],
    ['D5', 'G3', 0.68], ['G5', 'G4', 0.68],
    ['E5', 'C4', 0.34], ['E5', null, 0.34], ['E5', 'G4', 0.68],
    ['E5', 'C4', 0.34], ['E5', null, 0.34], ['E5', 'G4', 0.68],
    ['E5', 'C4', 0.34], ['G5', null, 0.34], ['C5', 'G4', 0.48], ['D5', null, 0.22], ['E5', 'C4', 1.10],
    ['F5', 'F4', 0.34], ['F5', null, 0.34], ['F5', 'A4', 0.46], ['F5', null, 0.24],
    ['F5', 'C4', 0.34], ['E5', null, 0.34], ['E5', 'G4', 0.34], ['E5', null, 0.18], ['E5', null, 0.18],
    ['G5', 'G3', 0.34], ['G5', null, 0.34], ['F5', 'D4', 0.34], ['D5', null, 0.34],
    ['C5', 'C4', 1.25],
  ];

  // Árbol de Navidad (O Tannenbaum)
  const SCORE_ARBOL = [
    ['C5', null, 0.46],
    ['F5', 'F3', 0.68], ['F5', null, 0.24], ['F5', 'A3', 0.88], ['G5', null, 0.46],
    ['A5', 'F3', 0.68], ['A5', null, 0.24], ['A5', 'C4', 0.90], ['A5', null, 0.46],
    ['G5', 'C4', 0.46], ['A5', null, 0.46], ['A#5', 'A#3', 0.90], ['E5', 'C4', 0.46],
    ['G5', 'C4', 0.46], ['F5', 'F3', 1.15], ['C5', null, 0.46],
    ['F5', 'F3', 0.68], ['F5', null, 0.24], ['F5', 'A3', 0.88], ['G5', null, 0.46],
    ['A5', 'F3', 0.68], ['A5', null, 0.24], ['A5', 'C4', 0.90], ['A5', null, 0.46],
    ['G5', 'C4', 0.46], ['A5', null, 0.46], ['A#5', 'A#3', 0.90], ['E5', 'C4', 0.46],
    ['G5', 'C4', 0.46], ['F5', 'F3', 1.15],
    ['C6', 'A3', 0.46], ['C6', null, 0.46], ['A5', 'F3', 0.46], ['D5', 'A#3', 1.10],
    ['A#5', 'G3', 0.46], ['A#5', null, 0.46], ['G5', 'C4', 0.46], ['C5', null, 1.10],
    ['A5', 'F3', 0.68], ['G5', null, 0.24], ['F5', 'F3', 1.25],
  ];

  // Ambiente Navideño de Jazz (Noche de Paz en arreglo cálido jazz)
  const SCORE_JAZZ = [
    ['G4', 'C2', 0.72], ['A4', 'G2', 0.24], ['G4', 'E2', 0.48],
    ['E4', 'A2', 0.96], ['B4', 'D2', 0.48],
    ['G4', 'G2', 0.72], ['A4', 'B2', 0.24], ['G4', 'G2', 0.48],
    ['E4', 'C3', 0.96], ['G4', 'E2', 0.48],
    ['D5', 'F2', 0.96], ['D5', 'A2', 0.48],
    ['B4', 'G2', 0.96], ['F4', 'D2', 0.48],
    ['C5', 'C2', 0.96], ['C5', 'E2', 0.48],
    ['G4', 'G2', 0.96], ['E4', 'B2', 0.48],
    ['A4', 'F2', 0.96], ['A4', 'C3', 0.48],
    ['C5', 'F2', 0.72], ['B4', 'A2', 0.24], ['A4', 'C3', 0.48],
    ['G4', 'C2', 0.72], ['A4', 'E2', 0.24], ['G4', 'G2', 0.48],
    ['E4', 'A2', 0.96], ['G4', 'D2', 0.48],
    ['D5', 'G2', 0.96], ['D5', 'B2', 0.48],
    ['F5', 'G2', 0.72], ['D5', 'F2', 0.24], ['B4', 'D2', 0.48],
    ['C5', 'C2', 1.20], ['E5', 'E2', 0.24],
    ['C5', 'G2', 0.96], ['B4', 'D2', 0.48],
    ['G4', 'C2', 0.72], ['E4', 'G2', 0.24], ['D4', 'B2', 0.48],
    ['C4', 'C2', 1.44],
  ];

  // Mañana de Navidad (We Wish You a Merry Christmas)
  const SCORE_MANANA = [
    ['D5', 'G3', 0.46],
    ['G5', null, 0.46], ['G5', null, 0.24], ['A5', null, 0.24], ['G5', null, 0.24], ['F#5', null, 0.24],
    ['E5', 'C4', 0.46], ['E5', null, 0.46], ['E5', null, 0.46],
    ['A5', 'A3', 0.46], ['A5', null, 0.24], ['B5', null, 0.24], ['A5', null, 0.24], ['G5', null, 0.24],
    ['F#5', 'D3', 0.46], ['D5', null, 0.46], ['D5', null, 0.46],
    ['B5', 'G3', 0.46], ['B5', null, 0.24], ['C6', null, 0.24], ['B5', null, 0.24], ['A5', null, 0.24],
    ['G5', 'E3', 0.46], ['E5', null, 0.46], ['D5', null, 0.24], ['D5', null, 0.24],
    ['E5', 'C4', 0.46], ['A5', 'D3', 0.46], ['F#5', null, 0.46],
    ['G5', 'G3', 1.05],
    ['D5', null, 0.46], ['G5', 'G3', 0.46], ['G5', null, 0.46], ['G5', null, 0.46],
    ['F#5', 'D3', 0.92], ['F#5', null, 0.46],
    ['G5', 'E3', 0.46], ['F#5', null, 0.46], ['E5', null, 0.46],
    ['D5', 'D3', 0.95], ['A5', 'A3', 0.46],
    ['B5', 'G3', 0.46], ['A5', null, 0.46], ['G5', null, 0.46],
    ['D5', 'D3', 0.46], ['D5', null, 0.46],
    ['E5', 'C4', 0.46], ['A5', 'D3', 0.46], ['F#5', null, 0.46],
    ['G5', 'G3', 1.25],
  ];

  // Navidad, Navidad, Dulce Navidad (Coro + Estrofa completa)
  const SCORE_DULCE_NAVIDAD = [
    ['E5', 'C4', 0.32], ['E5', null, 0.32], ['E5', 'G3', 0.64],
    ['E5', 'C4', 0.32], ['E5', null, 0.32], ['E5', 'G3', 0.64],
    ['E5', 'C4', 0.32], ['G5', null, 0.32], ['C5', 'G3', 0.44], ['D5', null, 0.20], ['E5', 'C4', 1.05],
    ['F5', 'F3', 0.32], ['F5', null, 0.32], ['F5', 'A3', 0.44], ['F5', null, 0.22],
    ['F5', 'C4', 0.32], ['E5', null, 0.32], ['E5', 'G3', 0.32], ['E5', null, 0.16], ['E5', null, 0.16],
    ['E5', 'G3', 0.32], ['D5', null, 0.32], ['D5', 'B3', 0.32], ['E5', null, 0.32],
    ['D5', 'G3', 0.64], ['G5', 'G4', 0.64],
    ['E5', 'C4', 0.32], ['E5', null, 0.32], ['E5', 'G3', 0.64],
    ['E5', 'C4', 0.32], ['E5', null, 0.32], ['E5', 'G3', 0.64],
    ['E5', 'C4', 0.32], ['G5', null, 0.32], ['C5', 'G3', 0.44], ['D5', null, 0.20], ['E5', 'C4', 1.05],
    ['F5', 'F3', 0.32], ['F5', null, 0.32], ['F5', 'A3', 0.44], ['F5', null, 0.22],
    ['F5', 'C4', 0.32], ['E5', null, 0.32], ['E5', 'G3', 0.32], ['E5', null, 0.16], ['E5', null, 0.16],
    ['G5', 'G3', 0.32], ['G5', null, 0.32], ['F5', 'D4', 0.32], ['D5', null, 0.32],
    ['C5', 'C4', 1.15],
    ['G4', 'C4', 0.32], ['E5', null, 0.32], ['D5', 'G3', 0.32], ['C5', null, 0.32], ['G4', 'C4', 0.96],
    ['G4', 'C4', 0.32], ['E5', null, 0.32], ['D5', 'G3', 0.32], ['C5', null, 0.32], ['A4', 'F3', 0.96],
    ['A4', 'F3', 0.32], ['F5', null, 0.32], ['E5', 'C4', 0.32], ['D5', null, 0.32], ['B4', 'G3', 0.96],
    ['G5', 'G3', 0.32], ['G5', null, 0.32], ['F5', 'D4', 0.32], ['D5', null, 0.32], ['E5', 'C4', 0.96],
    ['G4', 'C4', 0.32], ['E5', null, 0.32], ['D5', 'G3', 0.32], ['C5', null, 0.32], ['G4', 'C4', 0.96],
    ['G4', 'C4', 0.32], ['E5', null, 0.32], ['D5', 'G3', 0.32], ['C5', null, 0.32], ['A4', 'F3', 0.96],
    ['A4', 'F3', 0.32], ['F5', null, 0.32], ['E5', 'C4', 0.32], ['D5', null, 0.32], ['G5', 'G3', 0.32],
    ['G5', null, 0.32], ['G5', 'B3', 0.32], ['G5', null, 0.32], ['A5', 'F3', 0.32], ['G5', null, 0.32],
    ['F5', 'G3', 0.32], ['D5', null, 0.32], ['C5', 'C4', 1.15],
  ];

  const SCORES = {
    dulce_navidad: SCORE_DULCE_NAVIDAD,
    campanas: SCORE_CAMPANAS,
    arbol: SCORE_ARBOL,
    jazz_navidad: SCORE_JAZZ,
    manana_navidad: SCORE_MANANA,
    // Alias retrocompatibles
    celesta: SCORE_CAMPANAS,
    chiptune: SCORE_ARBOL,
    gothic: SCORE_JAZZ,
    lofi: SCORE_MANANA,
  };

  // ==================== MOTOR MUSICAL WEB AUDIO API ====================
  const audioEngine = {
    ctx: null,
    masterGain: null,
    fireSource: null,
    fireGain: null,
    muted: false,
    volume: 0.65,
    preset: 'campanas',
    stepIndex: 0,
    stepTimer: 0,
    currentNote: 'E5',
    pulse: 1.0,

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume * 0.45;
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return true;
    },

    startFireCrackle() {
      if (!this.ensureContext() || !this.ctx || this.fireSource) return;
      const sr = this.ctx.sampleRate;
      const len = sr * 4;
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const base = (Math.random() * 2 - 1) * 0.04;
        const pop = Math.random() < 0.0012 ? (Math.random() * 2 - 1) * 0.65 : 0;
        data[i] = base + pop;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 1100;
      filt.Q.value = 0.7;
      const fg = this.ctx.createGain();
      fg.gain.value = this.muted ? 0 : 0.22;
      src.connect(filt);
      filt.connect(fg);
      fg.connect(this.masterGain);
      src.start();
      this.fireSource = src;
      this.fireGain = fg;
    },

    stopFireCrackle() {
      if (this.fireSource) {
        try { this.fireSource.stop(); } catch {}
        this.fireSource = null;
        this.fireGain = null;
      }
    },

    playVoice(freq, duration, isBass = false) {
      if (this.muted || !this.ensureContext() || !this.ctx) return;
      const now = this.ctx.currentTime;

      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const env = this.ctx.createGain();

      if (isBass) {
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(freq, now);
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(freq * 2.0, now);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(0.18, now + 0.03);
        env.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(duration * 1.8, 1.4));
      } else {
        const isChip = this.preset === 'arbol' || this.preset === 'chiptune';
        const isLofi = this.preset === 'manana_navidad' || this.preset === 'lofi';
        const isJazz = this.preset === 'jazz_navidad' || this.preset === 'gothic';
        osc1.type = isLofi || isJazz ? 'triangle' : isChip ? 'square' : 'sine';
        osc1.frequency.setValueAtTime(freq, now);

        osc2.type = 'sine';
        const overtone = isJazz ? 2.0 : 4.0;
        osc2.frequency.setValueAtTime(freq * overtone, now);

        const g2 = this.ctx.createGain();
        g2.gain.setValueAtTime(isJazz ? 0.12 : 0.18, now);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.30);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(isChip ? 0.12 : 0.34, now + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(duration + 0.65, 1.1));

        osc1.connect(env);
        osc2.connect(g2);
        g2.connect(env);
        env.connect(this.masterGain);

        osc1.start(now);
        osc2.start(now);
        const stopAt = now + Math.max(duration + 0.7, 1.2);
        osc1.stop(stopAt);
        osc2.stop(stopAt);
        return;
      }

      osc1.connect(env);
      osc2.connect(env);
      env.connect(this.masterGain);
      osc1.start(now);
      osc2.start(now);
      const stopBass = now + Math.max(duration * 1.9, 1.5);
      osc1.stop(stopBass);
      osc2.stop(stopBass);
    },

    reset(presetName) {
      const canonical = {
        celesta: 'campanas',
        chiptune: 'arbol',
        gothic: 'jazz_navidad',
        lofi: 'manana_navidad',
      };
      const resolved = canonical[presetName] || presetName;
      this.preset = SCORES[resolved] ? resolved : 'campanas';
      this.stepIndex = 0;
      this.stepTimer = 0.02;
      this.pulse = 1.0;

      const sel = document.getElementById('musicTrackSelect');
      if (sel && sel.value !== this.preset) sel.value = this.preset;

      if (this.preset === 'jazz_navidad' || state.runner.shaderId === 'caballero') {
        this.startFireCrackle();
      } else {
        this.stopFireCrackle();
      }
    },

    tick(dt) {
      const score = SCORES[this.preset] || SCORES.campanas;
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        const [mel, bass, dur] = score[this.stepIndex % score.length];
        this.currentNote = mel;
        this.pulse = 1.0;
        if (mel && NOTE_FREQS[mel]) this.playVoice(NOTE_FREQS[mel], dur, false);
        if (bass && NOTE_FREQS[bass]) this.playVoice(NOTE_FREQS[bass], dur, true);
        this.stepIndex = (this.stepIndex + 1) % score.length;
        this.stepTimer = dur;
      }
      this.pulse = Math.max(0, this.pulse - dt * 2.1);
    },

    setVolume(val0to100) {
      this.volume = Math.max(0, Math.min(1, Number(val0to100) / 100));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setValueAtTime(
          this.muted ? 0 : this.volume * 0.45,
          this.ctx.currentTime
        );
      }
    },

    toggleMute() {
      this.muted = !this.muted;
      if (!this.muted) this.ensureContext();
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setValueAtTime(
          this.muted ? 0 : this.volume * 0.45,
          this.ctx.currentTime
        );
      }
      return this.muted;
    },
  };

  // ==================== ESTADO GLOBAL ====================
  const state = {
    artworks: [],
    activeTag: 'ALL',
    searchQuery: '',
    theme: 'crimson',
    crtEnabled: true,
    imageCache: {},
    runner: {
      activeArtwork: null,
      shaderId: 'aldea',
      sourceFiles: {},
      activeFile: 'scene.py',
      codeLinesHtml: [],
      isPlaying: true,
      isMinimized: false,
      isMaximized: false,
      ledMosaic: true,
      elapsedT: 0,
      rafId: null,
      lastTick: 0,
      fpsStart: 0,
      fpsCount: 0,
      snow: [],
      stars: [],
      bulbs: [],
      sparkles: [],
      embers: [],
    },
  };

  // ==================== UTILIDADES ====================
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, variant = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const borderCol =
      variant === 'error'
        ? 'border-red-500 text-red-200'
        : variant === 'cyan'
        ? 'border-cyan-400 text-cyan-100'
        : 'border-amber-400 text-amber-100';
    const el = document.createElement('div');
    el.className = `pixel-box px-4 py-2.5 text-xs font-silk ${borderCol} pointer-events-auto transition-opacity duration-300`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, 3200);
  }

  // ==================== TEMAS DKT & CRT ====================
  function setTheme(themeName, silent = false) {
    const key = THEME_CONFIG[themeName] ? themeName : 'crimson';
    state.theme = key;
    document.documentElement.setAttribute('data-theme', key);
    localStorage.setItem(STORAGE_KEY_THEME, key);

    const cfg = THEME_CONFIG[key];
    ['navBrandLogo', 'heroBrandLogo', 'footerBrandLogo'].forEach((id) => {
      const img = document.getElementById(id);
      if (img) img.src = cfg.logo;
    });

    const badge = document.getElementById('heroThemeBadge');
    if (badge) {
      badge.textContent = cfg.label;
      badge.className = `absolute top-2 right-2.5 text-[10px] font-silk ${cfg.badgeClass}`;
    }

    document.querySelectorAll('[data-theme-btn]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-theme-btn') === key);
    });

    if (!silent) showToast(`Aura DKT cambiada a ${cfg.label}`, 'cyan');
  }

  function cycleTheme() {
    const order = ['crimson', 'ice', 'bone'];
    setTheme(order[(order.indexOf(state.theme) + 1) % order.length]);
  }

  function toggleCRT(forceVal) {
    state.crtEnabled = typeof forceVal === 'boolean' ? forceVal : !state.crtEnabled;
    document.body.classList.toggle('crt-disabled', !state.crtEnabled);
    localStorage.setItem(STORAGE_KEY_CRT, state.crtEnabled ? '1' : '0');
    const label = document.getElementById('crtStatusText');
    if (label) {
      label.textContent = state.crtEnabled ? 'ON' : 'OFF';
      label.className = state.crtEnabled ? 'text-cyan-400' : 'text-gray-500';
    }
  }

  function toggleMobileMenu() {
    document.getElementById('mobileMenuPanel')?.classList.toggle('hidden');
  }

  // ==================== CATÁLOGO & GALERÍA ====================
  function loadLocalArtworks() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY_ARTWORKS) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveLocalArtworks(list) {
    try {
      localStorage.setItem(STORAGE_KEY_ARTWORKS, JSON.stringify(list));
    } catch {}
  }

  function initCatalog() {
    let initial = [];
    const tag = document.getElementById('initialArtworksData');
    if (tag && tag.textContent.trim()) {
      try {
        initial = JSON.parse(tag.textContent);
      } catch (e) {
        console.error(e);
      }
    }
    const local = loadLocalArtworks();
    const seen = new Set(initial.map((a) => a.id));
    const merged = [...initial];
    local.forEach((item) => {
      if (item && item.id && !seen.has(item.id)) {
        merged.push(item);
        seen.add(item.id);
      }
    });
    state.artworks = merged;

    // Precargar imágenes base Pixel Art HD
    state.artworks.forEach((art) => {
      if (art.thumbnail && !state.imageCache[art.thumbnail]) {
        const im = new Image();
        im.src = art.thumbnail;
        state.imageCache[art.thumbnail] = im;
      }
    });

    const cnt = document.getElementById('statArtworkCount');
    if (cnt) cnt.textContent = String(state.artworks.length);
    syncDynamicTags();
    renderGallery();
  }

  function syncDynamicTags() {
    const bar = document.getElementById('tagFilterBar');
    if (!bar) return;
    const tagsSet = new Set(['#pixel', '#music', '#winter', '#lofi', '#gothic', '#shaders']);
    state.artworks.forEach((a) => (a.tags || []).forEach((t) => tagsSet.add(t.toLowerCase())));

    const html = [
      `<button type="button" data-tag="ALL" class="tag-pill ${
        state.activeTag === 'ALL' ? 'active' : ''
      } px-3 py-1.5 text-xs font-silk uppercase">TODOS</button>`,
    ];
    tagsSet.forEach((tag) => {
      const act = state.activeTag.toLowerCase() === tag;
      html.push(
        `<button type="button" data-tag="${escapeHtml(tag)}" class="tag-pill ${
          act ? 'active' : ''
        } px-3 py-1.5 text-xs font-mono-code">${escapeHtml(tag)}</button>`
      );
    });
    bar.innerHTML = html.join('');
    bar.querySelectorAll('[data-tag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeTag = btn.getAttribute('data-tag') || 'ALL';
        syncDynamicTags();
        renderGallery();
      });
    });
  }

  function filterByTag(tag) {
    state.activeTag = tag;
    syncDynamicTags();
    renderGallery();
  }

  function resetFilters() {
    state.activeTag = 'ALL';
    state.searchQuery = '';
    const inp = document.getElementById('searchInput');
    if (inp) inp.value = '';
    syncDynamicTags();
    renderGallery();
  }

  function renderGallery() {
    const grid = document.getElementById('galleryGrid');
    const empty = document.getElementById('emptyState');
    if (!grid) return;

    const q = state.searchQuery.trim().toLowerCase();
    const list = state.artworks.filter((art) => {
      const tags = (art.tags || []).map((t) => t.toLowerCase());
      if (state.activeTag !== 'ALL' && !tags.includes(state.activeTag.toLowerCase())) return false;
      if (!q) return true;
      return `${art.title} ${art.description} ${tags.join(' ')}`.toLowerCase().includes(q);
    });

    if (!list.length) {
      grid.innerHTML = '';
      empty?.classList.remove('hidden');
      return;
    }
    empty?.classList.add('hidden');

    grid.innerHTML = list
      .map((art) => {
        const musicLabels = {
          dulce_navidad: '♪ DULCE NAVIDAD',
          campanas: '♪ CAMPANAS',
          arbol: '♪ ÁRBOL NAVIDAD',
          jazz_navidad: '♪ JAZZ NAVIDEÑO',
          manana_navidad: '♪ MAÑANA NAVIDAD',
          chiptune: '♪ ÁRBOL NAVIDAD',
          lofi: '♪ MAÑANA NAVIDAD',
          gothic: '♪ JAZZ NAVIDEÑO',
          celesta: '♪ CAMPANAS',
        };
        const musicName = musicLabels[art.music_preset] || '♪ CAMPANAS';

        const previewBlock = art.thumbnail
          ? `<img src="${escapeHtml(art.thumbnail)}" alt="${escapeHtml(
              art.title
            )}" class="pixelated w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300" />`
          : `<pre class="font-mono-code text-[10px] leading-tight text-amber-200 p-3">${escapeHtml(
              (art.preview || []).join('\n')
            )}</pre>`;

        const tagsHtml = (art.tags || [])
          .map(
            (t) =>
              `<button type="button" onclick="window.PyArt.filterByTag('${escapeHtml(
                t
              )}')" class="text-[11px] font-mono-code px-2 py-0.5 bg-[#09090d] border border-[#232334] text-gray-400 hover:text-cyan-400 hover:border-cyan-500">${escapeHtml(
                t
              )}</button>`
          )
          .join('');

        const delBtn = !art.builtin
          ? `<button type="button" onclick="window.PyArt.deleteCustomArtwork('${escapeHtml(
              art.id
            )}')" class="px-2 py-0.5 text-[10px] bg-red-950/60 border border-red-800 text-red-300 hover:bg-red-700 hover:text-white" title="Eliminar">🗑</button>`
          : '';

        return `
        <article class="pixel-box pixel-card flex flex-col justify-between p-4 sm:p-5">
          <div>
            <div class="flex items-center justify-between gap-2 mb-3 text-[11px] font-silk">
              <span class="px-2 py-0.5 bg-[#090c14] border border-cyan-900/70 text-cyan-300">
                ${escapeHtml(art.resolution || '180x215 HD')}
              </span>
              <div class="flex items-center gap-1.5">
                <span class="px-2 py-0.5 bg-amber-950/40 border border-amber-700/50 text-amber-300">
                  ${musicName}
                </span>
                ${delBtn}
              </div>
            </div>

            <div
              onclick="window.PyArt.openRunner('${escapeHtml(art.id)}', 'terminal')"
              class="ascii-preview-screen mb-4 h-64 flex items-center justify-center cursor-pointer group relative"
              title="Ejecutar ${escapeHtml(art.title)} con música a 30 FPS"
            >
              ${previewBlock}
              <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-3">
                <span class="font-silk text-xs text-white bg-red-600/90 px-2.5 py-1">▶ EJECUTAR 30 FPS + ♪</span>
              </div>
            </div>

            <h3 class="font-silk text-base sm:text-lg text-white mb-1.5 tracking-wide">${escapeHtml(
              art.title
            )}</h3>
            <p class="text-xs text-gray-400 leading-relaxed mb-4">${escapeHtml(art.description)}</p>
          </div>

          <div class="space-y-4">
            <div class="flex flex-wrap gap-1.5">${tagsHtml}</div>
            <div class="pt-3 border-t border-[#1c1c28] flex items-center gap-2">
              <button
                type="button"
                onclick="window.PyArt.openRunner('${escapeHtml(art.id)}', 'terminal')"
                class="btn-gothic-primary flex-1 py-2 px-3 text-xs font-silk uppercase tracking-wider flex items-center justify-center gap-1.5"
              >
                <span>▶ EJECUTAR + ♪</span>
              </button>
              <button
                type="button"
                onclick="window.PyArt.openRunner('${escapeHtml(art.id)}', 'code')"
                class="btn-tech-outline py-2 px-2.5 text-xs font-mono-code"
                title="Ver archivos Python (scene.py / music.py / main.py)"
              >
                &lt;/&gt;
              </button>
              <button
                type="button"
                onclick="window.PyArt.copyArtworkCode('${escapeHtml(art.id)}')"
                class="btn-tech-outline py-2 px-2.5 text-xs"
                title="Copiar código Python"
              >
                📋
              </button>
            </div>
          </div>
        </article>`;
      })
      .join('');
  }

  function deleteCustomArtwork(id) {
    saveLocalArtworks(loadLocalArtworks().filter((x) => x.id !== id));
    state.artworks = state.artworks.filter((x) => x.id !== id);
    const cnt = document.getElementById('statArtworkCount');
    if (cnt) cnt.textContent = String(state.artworks.length);
    syncDynamicTags();
    renderGallery();
    showToast('Obra eliminada del almacén local.');
  }

  // ==================== COLOREADO DE SINTAXIS PYTHON ====================
  function highlightPythonLines(code) {
    const lines = String(code || '').replace(/\r\n/g, '\n').split('\n');
    const tokenRegex =
      /(#.*$)|(""".*?"""|'''.*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(def|return|if|elif|else|for|while|in|import|from|as|try|except|True|False|None|and|or|not|with|class|self)\b|\b(print|range|len|int|float|str|list|dict|set|enumerate|min|max|abs|round|open)\b|\b(\d+(?:\.\d+)?)\b/g;

    return lines.map((rawLine, idx) => {
      let html = '';
      let lastIndex = 0;
      tokenRegex.lastIndex = 0;
      let m;
      while ((m = tokenRegex.exec(rawLine)) !== null) {
        if (m.index > lastIndex) html += escapeHtml(rawLine.slice(lastIndex, m.index));
        const [full, com, str, kw, fn, num] = m;
        if (com) html += `<span class="py-com">${escapeHtml(com)}</span>`;
        else if (str) html += `<span class="py-str">${escapeHtml(str)}</span>`;
        else if (kw) html += `<span class="py-kw">${escapeHtml(kw)}</span>`;
        else if (fn) html += `<span class="py-fn">${escapeHtml(fn)}</span>`;
        else if (num) html += `<span class="py-num">${escapeHtml(num)}</span>`;
        else html += escapeHtml(full);
        lastIndex = tokenRegex.lastIndex;
      }
      if (lastIndex < rawLine.length) html += escapeHtml(rawLine.slice(lastIndex));
      return { num: String(idx + 1).padStart(3, '0'), html: html || ' ' };
    });
  }

  function renderFullCodeViewer() {
    const viewer = document.getElementById('pythonCodeViewer');
    const files = state.runner.sourceFiles || {};
    const code = files[state.runner.activeFile] || '# Sin código';
    const parsed = highlightPythonLines(code);
    state.runner.codeLinesHtml = parsed;

    if (viewer) {
      viewer.innerHTML = parsed
        .map(
          (l) =>
            `<div class="flex"><span class="select-none text-gray-600 pr-4 text-right w-11">${l.num}</span><span class="flex-1 whitespace-pre">${l.html}</span></div>`
        )
        .join('');
    }
  }

  function renderFileSelectorTabs() {
    const names = Object.keys(state.runner.sourceFiles || {});
    if (!names.length) return;

    ['liveEditorFileTabs', 'fullCodeFileTabs'].forEach((containerId) => {
      const box = document.getElementById(containerId);
      if (!box) return;
      box.innerHTML = names
        .map((fn) => {
          const active = fn === state.runner.activeFile;
          return `<button type="button" onclick="window.PyArt.selectSourceFile('${escapeHtml(
            fn
          )}')" class="px-2.5 py-1 text-xs font-mono-code rounded ${
            active
              ? 'bg-[#1c2744] text-amber-300 border-b-2 border-amber-400 font-bold'
              : 'bg-[#0e1322] text-gray-400 hover:text-white'
          }">${escapeHtml(fn)}</button>`;
        })
        .join('');
    });
  }

  function selectSourceFile(filename) {
    if (!state.runner.sourceFiles[filename]) return;
    state.runner.activeFile = filename;
    renderFileSelectorTabs();
    renderFullCodeViewer();
    updateLiveCodePanel();
  }

  function updateLiveCodePanel() {
    const box = document.getElementById('liveCodeScrollBox');
    const lines = state.runner.codeLinesHtml;
    if (!box || !lines || !lines.length) return;

    const visible = 15;
    const scrollPos = Math.floor(state.runner.elapsedT * 1.6) % lines.length;
    const activeRow = Math.floor(state.runner.elapsedT * 3.2) % visible;

    const rowsHtml = [];
    for (let i = 0; i < visible; i++) {
      const item = lines[(scrollPos + i) % lines.length];
      const isHi = i === activeRow;
      rowsHtml.push(
        `<div class="flex items-center px-2 py-0.5 ${
          isHi ? 'bg-[#1a2542] border-l-2 border-amber-400 text-white' : ''
        }">
          <span class="select-none w-10 text-right pr-3 ${
            isHi ? 'text-amber-300 font-bold' : 'text-slate-600'
          }">${item.num}</span>
          <span class="flex-1 whitespace-pre truncate">${item.html}</span>
        </div>`
      );
    }
    box.innerHTML = rowsHtml.join('');
  }

  // ==================== INICIALIZACIÓN DE PARTÍCULAS PIXEL ART HD ====================
  function initShaderParticles(shaderId) {
    const r = state.runner;
    r.snow = [];
    r.stars = [];
    r.bulbs = [];
    r.sparkles = [];
    r.embers = [];

    if (shaderId === 'aldea') {
      // Estrellas nocturnas (y=4..58)
      for (let i = 0; i < 55; i++) {
        const sx = 22 + ((i * 29) % 138);
        const sy = 4 + ((i * 17) % 52);
        if (sy < 110 - 0.5 * Math.max(0, sx - 45)) {
          r.stars.push({ x: sx, y: sy, phase: i * 0.7, cross: i % 5 === 0, warm: i % 4 === 0 });
        }
      }
      // Luces navideñas multicolores en el pino derecho (cx=168, y=44..188) y alero
      const cols = ['#ff4860', '#ffd64a', '#3ae884', '#42dcff', '#ff78e2'];
      for (let i = 0; i < 40; i++) {
        const rel = i / 39;
        const by = Math.floor(44 + rel * 144);
        const bx = Math.min(GRID_W - 2, Math.max(138, Math.floor(168 + Math.sin(i * 2.15) * (4 + rel * 22))));
        if (!(bx >= 160 && bx <= 179 && by >= 100 && by <= 128)) {
          r.bulbs.push({ x: bx, y: by, color: cols[i % cols.length], group: i % 5 });
        }
      }
      for (let lx = 28; lx < 76; lx += 6) {
        r.bulbs.push({ x: lx, y: 137, color: '#ffd276', group: lx % 5 });
      }
      for (let i = 0; i < 190; i++) {
        const layer = i % 10 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
        r.snow.push({
          x: Math.random() * GRID_W,
          y: Math.random() * GRID_H,
          layer,
          speed: layer === 2 ? 23 : layer === 1 ? 14.5 : 8.5,
          phase: Math.random() * Math.PI * 2,
        });
      }
    } else if (shaderId === 'gatito') {
      // 6 estrellas navideñas colgantes sobre la ventana
      [
        [1, 40, 50, 0.0],
        [17, 27, 58, 1.05],
        [49, 34, 64, 2.1],
        [104, 42, 64, 3.15],
        [147, 26, 58, 4.2],
        [167, 37, 54, 5.25],
      ].forEach(([x, y, rad, phase], i) => {
        r.bulbs.push({ x, y, rad, phase, group: i });
      });

      // Destellos sobre el pino nevado y la nieve tras el cristal
      for (let i = 0; i < 28; i++) {
        const sx = i % 2 === 0 ? 38 + ((i * 19) % 48) : 104 + ((i * 23) % 45);
        const sy = 44 + ((i * 29) % 110);
        const inCat = sy >= 133 && ((sx - 103) / 46) ** 2 + ((sy - 160) / 27) ** 2 <= 1;
        if (!inCat && !(sy >= 103 && sy <= 111)) {
          r.sparkles.push({ x: sx, y: sy, phase: i * 0.85 });
        }
      }

      // 145 copos en parallax estrictamente dentro de los cristales exteriores
      for (let i = 0; i < 145; i++) {
        const layer = i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
        r.snow.push({
          x: 35 + Math.random() * 117,
          y: Math.random() * 164,
          layer,
          speed: layer === 2 ? 22 : layer === 1 ? 15 : 9.2,
          phase: Math.random() * Math.PI * 2,
        });
      }
    } else if (shaderId === 'cumbre') {
      // Estrellas del cielo (evitando la luna en (145, 22) y la montaña en x=103)
      for (let i = 0; i < 72; i++) {
        const sx = 4 + ((i * 47) % 172);
        const sy = 4 + ((i * 31) % 78);
        const inMtn = sy >= 66 && Math.abs(sx - 103) < (sy - 66) * 1.15 + 3;
        if (!inMtn && Math.hypot(sx - 145, sy - 22) > 16) {
          r.stars.push({ x: sx, y: sy, phase: i * 0.9, cross: i % 8 === 0, warm: i % 4 === 0 });
        }
      }
      for (let i = 0; i < 44; i++) {
        const sx = 4 + ((i * 53) % 172);
        const sy = 164 + ((i * 29) % 47);
        const nearCreature = sx > 48 && sx < 84 && sy > 168 && sy < 198;
        const inPuddle = sy > 204 && sx > 72 && sx < 140;
        if (!nearCreature && !inPuddle) r.sparkles.push({ x: sx, y: sy, phase: i * 0.7 });
      }
      for (let i = 0; i < 200; i++) {
        const layer = i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
        r.snow.push({
          x: Math.random() * GRID_W,
          y: Math.random() * GRID_H,
          layer,
          speed: [8, 14, 22][layer] * (0.85 + Math.random() * 0.3),
          phase: Math.random() * Math.PI * 2,
        });
      }
    } else if (shaderId === 'caballero') {
      // Chispas en espiral desde la fogata (x=140, y=164) + nieve diagonal parallax
      for (let i = 0; i < 52; i++) {
        r.embers.push({
          life: Math.random(),
          speed: 0.32 + Math.random() * 0.34,
          phase: Math.random() * Math.PI * 2,
          rad: 4 + Math.random() * 11,
        });
      }
      for (let i = 0; i < 180; i++) {
        const layer = i % 8 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
        r.snow.push({
          x: Math.random() * GRID_W,
          y: Math.random() * GRID_H,
          layer,
          speed: [7.5, 13.5, 21][layer] * (0.85 + Math.random() * 0.3),
          phase: Math.random() * Math.PI * 2,
        });
      }
    } else if (shaderId === 'gatito_luces') {
      r.bulbs = [
        { x: 59, y: 134, color: '#ef4444', group: 0 },
        { x: 106, y: 135, color: '#ef4444', group: 1 },
        { x: 114, y: 142, color: '#4ade80', group: 2 },
        { x: 86, y: 144, color: '#fde047', group: 3 },
        { x: 100, y: 147, color: '#38bdf8', group: 4 },
        { x: 79, y: 156, color: '#4ade80', group: 0 },
        { x: 103, y: 157, color: '#f97316', group: 1 },
        { x: 62, y: 157, color: '#ef4444', group: 2 },
        { x: 89, y: 160, color: '#facc15', group: 3 },
        { x: 120, y: 158, color: '#4ade80', group: 4 },
        { x: 52, y: 169, color: '#86efac', group: 0 },
        { x: 114, y: 171, color: '#ef4444', group: 1 },
        { x: 100, y: 176, color: '#38bdf8', group: 2 },
        { x: 83, y: 180, color: '#4ade80', group: 3 },
        { x: 69, y: 181, color: '#ef4444', group: 4 },
        { x: 42, y: 189, color: '#86efac', group: 0 },
        { x: 31, y: 193, color: '#fde047', group: 1 },
        { x: 38, y: 201, color: '#38bdf8', group: 2 },
        { x: 48, y: 209, color: '#f97316', group: 3 },
      ];
    } else {
      // Partículas personalizadas
      for (let i = 0; i < 68; i++) {
        r.embers.push({
          x: 35 + Math.random() * 120,
          y: Math.random() * GRID_H,
          speed: 12 + Math.random() * 20,
          phase: Math.random() * Math.PI * 2,
          hot: Math.random() > 0.45,
        });
      }
    }
  }

  // ==================== PINTADO PIXEL ART NÍTIDO (4x4 BLOQUES LÓGICOS) ====================
  function setLogicalPixel(ctx, lx, ly, color, alpha = 1.0) {
    const x = lx | 0;
    const y = ly | 0;
    if (x < 0 || x >= GRID_W || y < 0 || y >= GRID_H) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE);
  }

  function renderPixelArtFrame(dt) {
    const canvas = document.getElementById('pixelArtCanvas');
    const art = state.runner.activeArtwork;
    if (!canvas || !art) return;

    const W = GRID_W * SCALE; // 720
    const H = GRID_H * SCALE; // 860
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }

    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const t = state.runner.elapsedT;
    const pulse = audioEngine.pulse;
    const stepIdx = audioEngine.stepIndex;

    // 1. Pintar base Pixel Art HD
    const bgImg = art.thumbnail ? state.imageCache[art.thumbnail] : null;
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      ctx.globalAlpha = 1.0;
      ctx.drawImage(bgImg, 0, 0, W, H);
    } else {
      ctx.fillStyle = '#070913';
      ctx.fillRect(0, 0, W, H);
    }

    const sid = state.runner.shaderId;

    if (sid === 'aldea') {
      // Estrellas titilantes
      state.runner.stars.forEach((s) => {
        const tw = 0.5 + 0.5 * Math.sin(t * 2.9 + s.phase);
        const col = s.warm ? '#ffe8ba' : '#e0eeff';
        setLogicalPixel(ctx, s.x, s.y, col, 0.35 + 0.65 * tw);
        if (s.cross && tw > 0.76) {
          setLogicalPixel(ctx, s.x - 1, s.y, col, 0.45);
          setLogicalPixel(ctx, s.x + 1, s.y, col, 0.45);
          setLogicalPixel(ctx, s.x, s.y - 1, col, 0.45);
          setLogicalPixel(ctx, s.x, s.y + 1, col, 0.45);
        }
      });

      // Halo cálido sincronizado con la música sobre farol derecho (171, 113), ventana (45, 159) y sendero (98, 184)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const glowStrength = 0.14 + 0.26 * pulse + 0.04 * Math.sin(t * 7.0);
      const halos = [
        [171 * SCALE, 113 * SCALE, 95, `rgba(255, 190, 82, ${glowStrength})`],
        [45 * SCALE, 159 * SCALE, 92, `rgba(255, 165, 66, ${glowStrength * 0.85})`],
        [141 * SCALE, 134 * SCALE, 56, `rgba(255, 178, 72, ${glowStrength * 0.65})`],
        [98 * SCALE, 184 * SCALE, 150, `rgba(255, 196, 102, ${glowStrength * 0.45})`],
      ];
      halos.forEach(([gx, gy, gr, colStr]) => {
        const g = ctx.createRadialGradient(gx, gy, 4, gx, gy, gr);
        g.addColorStop(0, colStr);
        g.addColorStop(1, 'rgba(255, 160, 50, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
      });
      ctx.restore();

      // Estrella del pino derecho + foquitos navideños sincronizados a las notas de celesta
      const starA = Math.min(1, 0.7 + 0.3 * Math.sin(t * 6) + 0.3 * pulse);
      [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) =>
        setLogicalPixel(ctx, 166 + dx, 66 + dy, '#fff099', starA)
      );

      let litCount = 0;
      state.runner.bulbs.forEach((b) => {
        const hit = b.group === stepIdx % 5;
        const val = 0.45 + 0.45 * Math.sin(t * 4.5 + b.x * 0.4) + (hit ? 0.65 * pulse : 0.15 * pulse);
        if (val > 0.6) litCount++;
        const a = Math.max(0.2, Math.min(1, val));
        setLogicalPixel(ctx, b.x, b.y, b.color, a);
        if (val > 0.82) {
          setLogicalPixel(ctx, b.x - 1, b.y, b.color, a * 0.3);
          setLogicalPixel(ctx, b.x + 1, b.y, b.color, a * 0.3);
        }
      });

      // Nieve cayendo en diagonal con parallax
      const wind = 5.5 + 2.0 * Math.sin(t * 0.45);
      state.runner.snow.forEach((f) => {
        if (state.runner.isPlaying) {
          f.y = (f.y + f.speed * dt) % GRID_H;
          f.x = (f.x + (wind * (0.4 + 0.35 * f.layer) + Math.sin(t * 1.8 + f.phase) * 3.5) * dt + GRID_W) % GRID_W;
        }
        if (f.layer === 0) {
          setLogicalPixel(ctx, f.x, f.y, '#c8dcff', 0.65);
        } else if (f.layer === 1) {
          setLogicalPixel(ctx, f.x, f.y, '#f2f8ff', 0.92);
        } else {
          setLogicalPixel(ctx, f.x, f.y, '#ffffff', 1.0);
          setLogicalPixel(ctx, f.x - 1, f.y, '#d6e8ff', 0.65);
          setLogicalPixel(ctx, f.x + 1, f.y, '#d6e8ff', 0.65);
          setLogicalPixel(ctx, f.x, f.y - 1, '#d6e8ff', 0.65);
          setLogicalPixel(ctx, f.x, f.y + 1, '#d6e8ff', 0.65);
        }
      });

      updateStatusLabels(`❄ ${state.runner.snow.length} copos | ✦ ${litCount} luces`, 'scene.render(t) -> apply_lantern_bloom()');
    } else if (sid === 'gatito') {
      const inGlassPane = (px, py) => {
        const gx = Math.floor(px);
        const gy = Math.floor(py);
        if (!((gx >= 35 && gx <= 90) || (gx >= 101 && gx <= 152))) return false;
        if (!(gy <= 21 || (gy >= 38 && gy <= 103) || (gy >= 111 && gy <= 164))) return false;
        if (gy >= 133 && ((gx - 103) / 46) ** 2 + ((gy - 160) / 27) ** 2 <= 1) return false;
        for (let i = 0; i < state.runner.bulbs.length; i++) {
          const st = state.runner.bulbs[i];
          if ((gx - st.x) ** 2 + (gy - st.y) ** 2 <= 42) return false;
        }
        return true;
      };

      // Halos dorados pulsantes sobre las 6 estrellas colgantes y brillo cálido en el gatito
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      state.runner.bulbs.forEach((st) => {
        const tw = 0.55 + 0.45 * Math.sin(t * 2.4 + st.phase);
        const hit = st.group === stepIdx % 6 ? 0.16 : 0.0;
        const a = Math.min(0.55, 0.12 + 0.16 * tw + 0.22 * pulse + hit);
        const grad = ctx.createRadialGradient(st.x * SCALE, st.y * SCALE, 2, st.x * SCALE, st.y * SCALE, st.rad);
        grad.addColorStop(0, `rgba(255, 232, 160, ${a})`);
        grad.addColorStop(0.45, `rgba(255, 192, 86, ${a * 0.55})`);
        grad.addColorStop(1, 'rgba(255, 170, 60, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(st.x * SCALE - st.rad, st.y * SCALE - st.rad, st.rad * 2, st.rad * 2);
      });
      const catGlow = 0.05 + 0.09 * pulse;
      const cg = ctx.createRadialGradient(92 * SCALE, 152 * SCALE, 6, 92 * SCALE, 152 * SCALE, 140);
      cg.addColorStop(0, `rgba(255, 188, 92, ${catGlow})`);
      cg.addColorStop(1, 'rgba(255, 168, 72, 0)');
      ctx.fillStyle = cg;
      ctx.fillRect(92 * SCALE - 140, 152 * SCALE - 140, 280, 280);
      ctx.restore();

      // Nieve en parallax estrictamente detrás de los 6 cristales exteriores
      const wind = -3.6 + 2.4 * Math.sin(t * 0.65);
      state.runner.snow.forEach((f) => {
        if (state.runner.isPlaying) {
          f.y = (f.y + f.speed * dt) % 165;
          f.x = 35 + ((f.x - 35 + (wind * (0.5 + 0.3 * f.layer) + Math.sin(t * 1.5 + f.phase) * 3.4) * dt + 118) % 118);
        }
        if (!inGlassPane(f.x, f.y)) return;
        if (f.layer === 0) {
          setLogicalPixel(ctx, f.x, f.y, '#bad0ee', 0.65);
        } else if (f.layer === 1) {
          setLogicalPixel(ctx, f.x, f.y, '#e4f0ff', 0.85);
        } else {
          setLogicalPixel(ctx, f.x, f.y, '#f8fbff', 0.96);
          [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => {
            if (inGlassPane(f.x + dx, f.y + dy)) {
              setLogicalPixel(ctx, f.x + dx, f.y + dy, '#dceafc', 0.6);
            }
          });
        }
      });

      // Destellos exteriores sobre la nieve y el pino nevado
      let spCount = 0;
      state.runner.sparkles.forEach((sp, idx) => {
        const g = Math.sin(t * 3.1 + sp.phase) + pulse * 0.75;
        if (g > 0.82 && inGlassPane(sp.x, sp.y)) {
          spCount++;
          const col = idx % 3 === 0 ? '#eef6ff' : '#ffffff';
          setLogicalPixel(ctx, sp.x, sp.y, col, 0.88);
        }
      });

      // Vapor suave elevándose desde la taza caliente (161, 168)
      for (let i = 0; i < 14; i++) {
        const age = ((t * 0.36 + i / 14) % 1.0);
        const sy = Math.floor(168 - age * 33);
        const sx = Math.floor(161 + Math.sin(t * 2.5 + i * 1.3) * (1.8 + age * 2.4) + ((i % 5) - 2) * 1.2);
        const alpha = Math.sin(age * Math.PI) * 0.38;
        if (alpha > 0.04) {
          setLogicalPixel(ctx, sx, sy, '#eceef8', alpha);
          setLogicalPixel(ctx, sx + 1, sy, '#dce2f4', alpha * 0.7);
        }
      }

      updateStatusLabels(`❄ ${state.runner.snow.length} copos | ✦ 6 estrellas`, 'scene.render(t) -> animate_hanging_stars()');
    } else if (sid === 'cumbre') {
      // Estrellas titilantes
      state.runner.stars.forEach((s) => {
        const tw = 0.5 + 0.5 * Math.sin(t * 2.6 + s.phase);
        const col = s.warm ? '#ffecbe' : '#e2eeff';
        setLogicalPixel(ctx, s.x, s.y, col, 0.25 + 0.75 * tw);
        if (s.cross && tw > 0.65) {
          [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => setLogicalPixel(ctx, s.x + dx, s.y + dy, col, 0.55));
          [[-2, 0], [2, 0], [0, -2], [0, 2]].forEach(([dx, dy]) => setLogicalPixel(ctx, s.x + dx, s.y + dy, col, 0.28));
        }
      });

      // Halos sobre la estrella de la cumbre (103, 51), ventana cálida (67, 136) y luna (145, 22)
      const flick = 0.88 + 0.07 * Math.sin(t * 6.1) + 0.04 * Math.sin(t * 13.7) + 0.22 * pulse;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      [
        [103, 51, 52, `rgba(255, 218, 72, ${0.20 + 0.55 * pulse})`],
        [67, 136, 68, `rgba(255, 174, 70, ${0.14 * flick})`],
        [145, 22, 72, `rgba(236, 236, 212, ${0.10 + 0.05 * Math.sin(t * 1.2)})`],
      ].forEach(([gx, gy, gr, c]) => {
        const g = ctx.createRadialGradient(gx * SCALE, gy * SCALE, 2, gx * SCALE, gy * SCALE, gr);
        g.addColorStop(0, c);
        g.addColorStop(1, 'rgba(255, 170, 70, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(gx * SCALE - gr, gy * SCALE - gr, gr * 2, gr * 2);
      });
      ctx.restore();

      // Humo suave de la chimenea (x=62, y=94)
      for (let i = 0; i < 9; i++) {
        const age = (t * 0.5 + i / 9) % 1;
        const sy = Math.floor(92 - age * 26);
        const sx = Math.floor(63 + Math.sin(t * 1.3 + i * 1.7) * age * 3 + age * 6);
        const a = (1 - age) * 0.5;
        setLogicalPixel(ctx, sx, sy, '#e0e8fa', a);
        if (age >= 0.38) {
          setLogicalPixel(ctx, sx + 1, sy, '#e0e8fa', a);
          setLogicalPixel(ctx, sx, sy + 1, '#e0e8fa', a);
          setLogicalPixel(ctx, sx + 1, sy + 1, '#e0e8fa', a);
        }
      }

      // Rayos luminosos en la estrella de la cumbre al sonar cada nota
      if (pulse > 0.35) {
        [5, 6].forEach((d) =>
          [[d, 0], [-d, 0], [0, d], [0, -d]].forEach(([dx, dy]) =>
            setLogicalPixel(ctx, 103 + dx, 51 + dy, '#ffd646', pulse * (d === 5 ? 0.8 : 0.5))
          )
        );
      }

      // Reflejo en el charco congelado (y=205..214, x=76..136)
      const rx0 = 80 + ((t * 14) % 52);
      for (let yy = 206; yy <= 213; yy++) {
        const xx = Math.round(rx0 + (yy - 206));
        if (xx > 74 && xx < 138) setLogicalPixel(ctx, xx, yy, '#d2e8ff', 0.45);
      }
      setLogicalPixel(ctx, 104, 210, '#ffd646', 0.35 + 0.55 * pulse);

      // Destellos sobre la nieve sincronizados
      let spCount = 0;
      state.runner.sparkles.forEach((sp, idx) => {
        const g = Math.sin(t * 3.4 + sp.phase) + pulse * 0.9;
        if (g > 0.85) {
          spCount++;
          const col = idx % 3 === 0 ? '#fff4c4' : '#ffffff';
          setLogicalPixel(ctx, sp.x, sp.y, col, 1);
          if (g > 1.25) [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => setLogicalPixel(ctx, sp.x + dx, sp.y + dy, col, 0.65));
        }
      });

      // Nieve diagonal con parallax
      const swind = 6 + 2.5 * Math.sin(t * 0.45);
      state.runner.snow.forEach((f) => {
        if (state.runner.isPlaying) {
          f.y = (f.y + f.speed * dt) % GRID_H;
          f.x = (f.x + (swind * (0.5 + 0.4 * f.layer) + Math.sin(t * 1.7 + f.phase) * 3) * dt + GRID_W) % GRID_W;
        }
        if (f.layer === 0) setLogicalPixel(ctx, f.x, f.y, '#c4d6fa', 0.6);
        else if (f.layer === 1) setLogicalPixel(ctx, f.x, f.y, '#f0f6ff', 1);
        else {
          [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => setLogicalPixel(ctx, f.x + dx, f.y + dy, '#d6e6ff', 0.65));
          setLogicalPixel(ctx, f.x, f.y, '#ffffff', 1);
        }
      });

      const fnames = ['scene.render(t)', 'draw_mountain_star(pulse)', 'wave_banner(t, wind)', 'emit_chimney_smoke(t)', 'animate_creature(t)', 'update_snow_parallax(dt)'];
      updateStatusLabels(`❄ ${state.runner.snow.length} copos | ✦ ${spCount} destellos`, fnames[Math.floor(t / 2) % fnames.length]);
    } else if (sid === 'caballero') {
      const energy = 0.35 + 0.55 * pulse + 0.1 * Math.sin(t * 7.5);

      // Reflejo cálido del fuego en el río congelado (y=126..150, x=90..162)
      for (let ry = 126; ry <= 149; ry += 2) {
        const waveShift = Math.sin(ry * 0.65 + t * 5.2) * 5;
        for (let rx = 94; rx <= 156; rx += 3) {
          if (Math.sin(rx * 0.25 + ry * 0.6 + t * 4.5 + waveShift) > 0.3) {
            setLogicalPixel(ctx, rx, ry, '#ff9838', 0.26 + 0.32 * pulse);
          }
        }
      }

      // Halos dinámicos en fogata (142, 152), nieve y armadura del caballero (64, 114)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      [
        [142, 152, 135, `rgba(255, 138, 38, ${0.18 + 0.28 * pulse})`],
        [64, 114, 108, `rgba(255, 178, 86, ${0.09 + 0.16 * pulse})`],
      ].forEach(([gx, gy, gr, col]) => {
        const g = ctx.createRadialGradient(gx * SCALE, gy * SCALE, 4, gx * SCALE, gy * SCALE, gr);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(255, 120, 30, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(gx * SCALE - gr, gy * SCALE - gr, gr * 2, gr * 2);
      });
      ctx.restore();

      // Llamas procedurales ondulando en x=122..162, y=114..166
      for (let ly = 114; ly <= 166; ly++) {
        const relY = (166 - ly) / 48;
        const sway = Math.sin(ly * 0.25 - t * 9.0) * (1.4 + 2.2 * relY);
        const halfW = Math.max(1.2, 12 * Math.pow(Math.max(0, 1 - relY / (0.95 + 0.34 * pulse)), 0.72));
        for (let lx = 122; lx <= 162; lx++) {
          const dx = Math.abs(lx - 142 - sway) / halfW;
          const heat = (1 - dx) * (1 - relY / 1.1) + 0.18 * Math.sin(lx * 0.6 + ly * 0.35 - t * 11);
          if (heat > 0.24) {
            const col = heat > 0.78 ? '#fff8c6' : heat > 0.58 ? '#ffcc3e' : heat > 0.40 ? '#f87618' : '#d42a10';
            setLogicalPixel(ctx, lx, ly, col, 0.90);
          }
        }
      }

      // Chispas en espiral ascendente desde (142, 158)
      state.runner.embers.forEach((e) => {
        if (state.runner.isPlaying) e.life = (e.life + e.speed * dt) % 1;
        const ex = 142 + Math.sin(t * 3.5 + e.phase + e.life * 6.5) * e.rad * (0.4 + e.life);
        const ey = 158 - e.life * (52 + 18 * energy);
        setLogicalPixel(ctx, ex, ey, e.life < 0.45 ? '#ffe878' : '#ff6e26', 1 - e.life);
      });

      // Nieve cayendo en diagonal con parallax
      const wind = 4.5 + 1.8 * Math.sin(t * 0.5);
      state.runner.snow.forEach((f) => {
        if (state.runner.isPlaying) {
          f.y = (f.y + f.speed * dt) % GRID_H;
          f.x = (f.x + (wind * (0.45 + 0.35 * f.layer) + Math.sin(t * 1.6 + f.phase) * 2.8) * dt + GRID_W) % GRID_W;
        }
        if (f.layer === 0) setLogicalPixel(ctx, f.x, f.y, '#c4d6f8', 0.6);
        else if (f.layer === 1) setLogicalPixel(ctx, f.x, f.y, '#f0f6ff', 1);
        else {
          [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => setLogicalPixel(ctx, f.x + dx, f.y + dy, '#d8e8ff', 0.6));
          setLogicalPixel(ctx, f.x, f.y, '#ffffff', 1);
        }
      });

      const fnames = ['scene.render(t)', 'update_fire_flames(t, energy)', 'reflect_armor_glow(pulse)', 'spiral_sparks(dt, crackle)', 'update_snow_parallax(dt)'];
      updateStatusLabels(`❄ ${state.runner.snow.length} copos | 🔥 fogata ${(energy * 100) | 0}%`, fnames[Math.floor(t / 2) % fnames.length]);
    } else if (sid === 'gatito_luces') {
      // Parpadeo periódico exacto sobre los ojos dorado-ámbar (cx=76 y 103, cy=111)
      if ((t % 3.5) < 0.14) {
        [76, 103].forEach((ecx) => {
          for (let dy = -5; dy <= 5; dy++) {
            for (let dx = -6; dx <= 6; dx++) {
              if ((dx / 6.2) ** 2 + (dy / 5.4) ** 2 <= 1) {
                setLogicalPixel(ctx, ecx + dx, 111 + dy, dy === 1 && Math.abs(dx) <= 4 ? '#050508' : '#13141b', 1);
              }
            }
          }
        });
      }

      // Halo y pulso en la estrella roja del resorte (cx=89, cy=58)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sg = ctx.createRadialGradient(89 * SCALE, 58 * SCALE, 2, 89 * SCALE, 58 * SCALE, 44);
      sg.addColorStop(0, `rgba(255, 92, 66, ${0.14 + 0.36 * pulse})`);
      sg.addColorStop(1, 'rgba(255, 60, 40, 0)');
      ctx.fillStyle = sg;
      ctx.fillRect(89 * SCALE - 44, 58 * SCALE - 44, 88, 88);
      ctx.restore();

      // 19 bombillas exactas realzadas con halo de color al ritmo de Dulce Navidad
      let litCount = 0;
      state.runner.bulbs.forEach((b) => {
        const hit = b.group === stepIdx % 5;
        const val = 0.42 + 0.35 * Math.sin(t * 4.4 + b.x * 0.31) + (hit ? 0.72 * pulse : 0.12 * pulse);
        if (val > 0.6) litCount++;

        if (val > 0.62) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const bg = ctx.createRadialGradient(b.x * SCALE + 2, b.y * SCALE + 2, 1, b.x * SCALE + 2, b.y * SCALE + 2, 18);
          bg.addColorStop(0, b.color);
          bg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.globalAlpha = Math.min(0.55, (val - 0.5) * 0.58);
          ctx.fillStyle = bg;
          ctx.fillRect(b.x * SCALE - 16, b.y * SCALE - 16, 36, 36);
          ctx.restore();
          setLogicalPixel(ctx, b.x, b.y, '#fffff0', Math.min(0.75, (val - 0.55) * 0.9));
        }
      });

      const fnames = ['scene.render(t)', 'draw_fairy_lights(step, pulse)', 'pulse_spring_star(pulse)', 'blink_amber_eyes(t)'];
      updateStatusLabels(`* ${litCount}/${state.runner.bulbs.length} luces | Dulce Navidad`, fnames[Math.floor(t / 2) % fnames.length]);
    } else {
      // Obra personalizada ASCII / Pixel Matrix con partículas reactivas a la música
      ctx.globalAlpha = 1.0;
      ctx.fillStyle = '#060811';
      ctx.fillRect(0, 0, W, H);
      const rawLines = String(art.ascii_art || (art.preview || []).join('\n')).split('\n');
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.fillStyle = pulse > 0.45 ? '#fde047' : '#38bdf8';
      const startY = Math.max(40, (H - rawLines.length * 20) / 2);
      rawLines.forEach((line, idx) => {
        ctx.fillText(line, 36, startY + idx * 20);
      });
      state.runner.embers.forEach((e) => {
        if (state.runner.isPlaying) {
          e.y = (e.y + (art.effect_mode === 'snow' ? 1 : -1) * e.speed * dt + GRID_H) % GRID_H;
        }
        setLogicalPixel(ctx, e.x, e.y, art.effect_mode === 'snow' ? '#e0f2fe' : '#ef4444', 0.8);
      });
      updateStatusLabels(`✦ ${state.runner.embers.length} partículas`, 'custom_shader.render(t)');
    }

    // Mosaico LED / ASCII sutil estilo terrydjo.arts (rejilla de subpíxeles 4x4 nítida)
    if (state.runner.ledMosaic) {
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#000000';
      for (let y = 0; y < H; y += SCALE) {
        ctx.fillRect(0, y, W, 1);
      }
      for (let x = 0; x < W; x += SCALE) {
        ctx.fillRect(x, 0, 1, H);
      }
    }
    ctx.globalAlpha = 1.0;
  }

  function updateStatusLabels(particlesText, funcText) {
    const noteTop = document.getElementById('liveNoteTopBadge');
    const noteBot = document.getElementById('statusNoteLabel');
    const partEl = document.getElementById('statusParticlesLabel');
    const fnEl = document.getElementById('statusFuncLabel');
    const noteTxt = `♪ ${audioEngine.currentNote}`;
    if (noteTop) noteTop.textContent = noteTxt;
    if (noteBot) noteBot.textContent = noteTxt;
    if (partEl) partEl.textContent = particlesText;
    if (fnEl) fnEl.textContent = funcText;
  }

  // ==================== BUCLE 30 FPS ====================
  function loopTick(ts) {
    if (!state.runner.activeArtwork) return;
    if (!state.runner.lastTick) {
      state.runner.lastTick = ts;
      state.runner.fpsStart = ts;
    }

    const interval = 1000 / 30;
    const elapsed = ts - state.runner.lastTick;

    if (elapsed >= interval) {
      const dt = Math.min(0.08, elapsed / 1000);
      state.runner.lastTick = ts - (elapsed % interval);

      if (state.runner.isPlaying) {
        state.runner.elapsedT += dt;
        audioEngine.tick(dt);
        if (!state.runner.isMinimized) {
          renderPixelArtFrame(dt);
          updateLiveCodePanel();
        }

        state.runner.fpsCount++;
        if (ts - state.runner.fpsStart >= 500) {
          const fps = Math.round((state.runner.fpsCount * 1000) / (ts - state.runner.fpsStart));
          state.runner.fpsCount = 0;
          state.runner.fpsStart = ts;
          const el = document.getElementById('liveFpsCounter');
          if (el) el.textContent = String(Math.min(30, Math.max(24, fps)));
        }
      }
    }

    state.runner.rafId = window.requestAnimationFrame(loopTick);
  }

  function stopLoop() {
    if (state.runner.rafId) {
      window.cancelAnimationFrame(state.runner.rafId);
      state.runner.rafId = null;
    }
  }

  // ==================== ABRIR Y CONTROLAR EL VISOR ====================
  async function openRunner(artId, initialTab = 'terminal') {
    const art = state.artworks.find((a) => a.id === artId);
    if (!art) return;

    stopLoop();
    audioEngine.ensureContext();

    state.runner.activeArtwork = art;
    state.runner.shaderId = art.shader_id || (art.builtin ? 'aldea' : 'custom');
    state.runner.isPlaying = true;
    state.runner.isMinimized = false;
    state.runner.elapsedT = 0;
    state.runner.lastTick = 0;

    audioEngine.reset(art.music_preset || 'celesta');
    updateMuteButtonUI();
    initShaderParticles(state.runner.shaderId);

    document.getElementById('minimizedDock')?.classList.add('hidden');
    document.getElementById('runnerModal')?.classList.remove('hidden');
    document.getElementById('mobileMenuPanel')?.classList.add('hidden');
    setMobileRunnerMenu(window.innerWidth < 768);
    const pathEl = document.getElementById('runnerWindowPath');
    if (pathEl) pathEl.textContent = `pyart://studio/${art.project_dir || art.id}`;

    // Preparar archivos fuente iniciales
    state.runner.sourceFiles = art.source_files || { 'scene.py': art.code || '# Cargando...' };
    state.runner.activeFile = Object.keys(state.runner.sourceFiles)[0] || 'scene.py';
    renderFileSelectorTabs();
    renderFullCodeViewer();
    updateLiveCodePanel();
    switchRunnerTab(initialTab);

    // Sincronizar con backend Flask /api/run/<id>
    try {
      const res = await fetch(`/api/run/${encodeURIComponent(art.id)}`, {
        method: art.builtin ? 'GET' : 'POST',
        headers: art.builtin ? undefined : { 'Content-Type': 'application/json' },
        body: art.builtin
          ? undefined
          : JSON.stringify({
              title: art.title,
              ascii_art: art.ascii_art,
              effect_mode: art.effect_mode,
              music_preset: art.music_preset,
            }),
      });
      const data = await res.json();
      if (res.ok && data.ok && data.source_files && Object.keys(data.source_files).length) {
        state.runner.sourceFiles = data.source_files;
        renderFileSelectorTabs();
        renderFullCodeViewer();
      }
    } catch {}

    renderPixelArtFrame(0.033);
    state.runner.rafId = window.requestAnimationFrame(loopTick);
  }

  function switchRunnerTab(tab) {
    const isTerm = tab === 'terminal';
    document.getElementById('runnerTabTerminal')?.classList.toggle('hidden', !isTerm);
    document.getElementById('runnerTabCode')?.classList.toggle('hidden', isTerm);

    const b1 = document.getElementById('tabBtnTerminal');
    const b2 = document.getElementById('tabBtnCode');
    if (b1 && b2) {
      b1.className = isTerm
        ? 'px-3.5 py-1.5 text-xs font-silk uppercase border border-red-600 bg-red-950/40 text-white'
        : 'px-3.5 py-1.5 text-xs font-silk uppercase border border-[#262636] bg-[#101017] text-gray-400 hover:text-white';
      b2.className = !isTerm
        ? 'px-3.5 py-1.5 text-xs font-silk uppercase border border-cyan-500 bg-cyan-950/40 text-white'
        : 'px-3.5 py-1.5 text-xs font-silk uppercase border border-[#262636] bg-[#101017] text-gray-400 hover:text-white';
    }
  }

  function togglePlayPause() {
    state.runner.isPlaying = !state.runner.isPlaying;
    const btn = document.getElementById('btnPlayPause');
    if (btn) btn.textContent = state.runner.isPlaying ? '❚❚ PAUSAR' : '▶ REANUDAR';
  }

  function restartAnimation() {
    state.runner.elapsedT = 0;
    audioEngine.reset(state.runner.activeArtwork?.music_preset || 'celesta');
    state.runner.isPlaying = true;
    const btn = document.getElementById('btnPlayPause');
    if (btn) btn.textContent = '❚❚ PAUSAR';
    renderPixelArtFrame(0.016);
  }

  function toggleLedMosaic() {
    state.runner.ledMosaic = !state.runner.ledMosaic;
    const lbl = document.getElementById('ledStatus');
    if (lbl) {
      lbl.textContent = state.runner.ledMosaic ? 'ON' : 'OFF';
      lbl.className = state.runner.ledMosaic ? 'text-cyan-400' : 'text-gray-500';
    }
    renderPixelArtFrame(0);
  }

  function updateMuteButtonUI() {
    const btn = document.getElementById('btnMuteAudio');
    if (!btn) return;
    if (audioEngine.muted) {
      btn.textContent = '♪ MÚSICA: MUTE';
      btn.className = 'px-3 py-1.5 text-xs font-silk uppercase border border-gray-600 bg-[#14141d] text-gray-400';
    } else {
      btn.textContent = '♪ MÚSICA: ON';
      btn.className = 'px-3 py-1.5 text-xs font-silk uppercase border border-amber-500/70 bg-amber-950/40 text-amber-200 hover:bg-amber-900/50';
    }
  }

  function setMusicTrack(trackName) {
    audioEngine.ensureContext();
    audioEngine.reset(trackName);
    const labelMap = {
      dulce_navidad: 'Navidad, Navidad, Dulce Navidad',
      campanas: 'Campanas de Navidad',
      arbol: 'Árbol de Navidad',
      jazz_navidad: 'Ambiente Navideño de Jazz',
      manana_navidad: 'Mañana de Navidad',
    };
    showToast(`♪ Reproduciendo: ${labelMap[trackName] || trackName}`, 'cyan');
  }

  function toggleMusicMute() {
    audioEngine.toggleMute();
    if (audioEngine.fireGain && audioEngine.ctx) {
      audioEngine.fireGain.gain.setValueAtTime(audioEngine.muted ? 0 : 0.22, audioEngine.ctx.currentTime);
    }
    updateMuteButtonUI();
  }

  function setMusicVolume(val) {
    audioEngine.setVolume(val);
    if (audioEngine.muted && Number(val) > 0) {
      audioEngine.muted = false;
      audioEngine.setVolume(val);
      updateMuteButtonUI();
    }
  }

  function setMobileRunnerMenu(collapsed) {
    const win = document.getElementById('runnerWindow');
    const btn = document.getElementById('mobileChromeToggleBtn');
    if (!win) return;
    win.classList.toggle('mobile-menu-collapsed', Boolean(collapsed));
    if (btn) {
      btn.textContent = collapsed ? '▼ MENÚ' : '▲ OCULTAR';
    }
  }

  function toggleMobileRunnerMenu() {
    const win = document.getElementById('runnerWindow');
    if (!win) return;
    setMobileRunnerMenu(!win.classList.contains('mobile-menu-collapsed'));
  }

  function minimizeRunner() {
    if (!state.runner.activeArtwork) return;
    state.runner.isMinimized = true;
    document.getElementById('runnerModal')?.classList.add('hidden');
    const titleEl = document.getElementById('minimizedTitle');
    if (titleEl) titleEl.textContent = state.runner.activeArtwork.title;
    document.getElementById('minimizedDock')?.classList.remove('hidden');
  }

  function restoreRunner() {
    state.runner.isMinimized = false;
    document.getElementById('minimizedDock')?.classList.add('hidden');
    document.getElementById('runnerModal')?.classList.remove('hidden');
  }

  function toggleMaximizeRunner() {
    const win = document.getElementById('runnerWindow');
    if (!win) return;
    state.runner.isMaximized = !state.runner.isMaximized;
    win.classList.toggle('is-maximized', state.runner.isMaximized);
  }

  async function toggleFullscreenRunner() {
    const win = document.getElementById('runnerWindow');
    if (!win) return;
    try {
      if (!document.fullscreenElement) await win.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      toggleMaximizeRunner();
    }
  }

  function closeRunner() {
    stopLoop();
    audioEngine.stopFireCrackle();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    state.runner.activeArtwork = null;
    state.runner.isMinimized = false;
    document.getElementById('runnerModal')?.classList.add('hidden');
    document.getElementById('minimizedDock')?.classList.add('hidden');
  }

  // ==================== COPIAR Y DESCARGAR CÓDIGO PYTHON ====================
  async function copyClipboard(text, label) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    showToast(`✔ ${label} copiado al portapapeles`, 'cyan');
  }

  function copyArtworkCode(artId) {
    const art = state.artworks.find((a) => a.id === artId);
    if (!art) return;
    const files = art.source_files || {};
    const mainCode = files['scene.py'] || art.code || '';
    copyClipboard(mainCode, `Código de "${art.title}"`);
  }

  function copyActiveCode() {
    const code = state.runner.sourceFiles[state.runner.activeFile];
    if (!code) return;
    copyClipboard(code, state.runner.activeFile);
  }

  function downloadActiveCode() {
    const fname = state.runner.activeFile || 'scene.py';
    const code = state.runner.sourceFiles[fname];
    if (!code) return;
    const blob = new Blob([code], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Descargando ${fname}...`, 'cyan');
  }

  // ==================== CREAR NUEVO ARTE CON MÚSICA ====================
  function openCreateModal() {
    document.getElementById('createModal')?.classList.remove('hidden');
  }

  function closeCreateModal() {
    document.getElementById('createModal')?.classList.add('hidden');
  }

  function fillSampleAscii() {
    const sample = [
      '         ★         ',
      '        /o\\        ',
      '       / * \\       ',
      '      /o   *\\      ',
      '     /_______\\     ',
      '        |||        ',
      '   ~~~  |||  ~~~   ',
    ].join('\n');
    const ta = document.getElementById('artAscii');
    const ti = document.getElementById('artTitle');
    if (ta) ta.value = sample;
    if (ti && !ti.value.trim()) ti.value = 'Pino Invernal Musical';
  }

  async function handleCreateSubmit(ev) {
    ev.preventDefault();
    const title = document.getElementById('artTitle')?.value.trim() || '';
    const musicPreset = document.getElementById('artMusicPreset')?.value || 'celesta';
    const effectMode = document.getElementById('artEffectMode')?.value || 'snow';
    const tagsRaw = document.getElementById('artTags')?.value || '#pixel, #music';
    const description = document.getElementById('artDescription')?.value.trim() || '';
    const asciiArt = document.getElementById('artAscii')?.value || '';
    const code = document.getElementById('artCode')?.value.trim() || '';

    if (!title || !asciiArt.trim()) {
      showToast('Completa el título y la matriz.', 'error');
      return;
    }

    let item = null;
    try {
      const res = await fetch('/api/artworks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          description,
          tags: tagsRaw,
          effect_mode: effectMode,
          music_preset: musicPreset,
          ascii_art: asciiArt,
          code,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) item = data.artwork;
    } catch {}

    if (!item) {
      const tags = tagsRaw
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .map((t) => (t.startsWith('#') ? t : `#${t}`));
      const fallbackCode = code || `# PyArt :: ${title}\nART = r'''\n${asciiArt}\n'''\nprint(ART)\n`;
      item = {
        id: `custom-${Date.now()}`,
        title,
        description: description || 'Obra personalizada con sincronía musical.',
        tags,
        shader_id: 'custom',
        music_preset: musicPreset,
        effect_mode: effectMode,
        fps: 30,
        resolution: 'Custom Matrix',
        preview: asciiArt.split('\n').slice(0, 9),
        ascii_art: asciiArt,
        code: fallbackCode,
        source_files: { 'scene.py': fallbackCode },
        builtin: false,
      };
    }

    const stored = loadLocalArtworks();
    stored.unshift(item);
    saveLocalArtworks(stored);

    state.artworks.unshift(item);
    const cnt = document.getElementById('statArtworkCount');
    if (cnt) cnt.textContent = String(state.artworks.length);
    syncDynamicTags();
    renderGallery();
    document.getElementById('createArtForm')?.reset();
    closeCreateModal();
    showToast(`"${item.title}" guardada con música sincronizada`, 'cyan');
  }

  // ==================== INIT ====================
  document.addEventListener('DOMContentLoaded', () => {
    setTheme(localStorage.getItem(STORAGE_KEY_THEME) || 'crimson', true);
    if (localStorage.getItem(STORAGE_KEY_CRT) === '0') toggleCRT(false);

    initCatalog();

    document.getElementById('searchInput')?.addEventListener('input', (e) => {
      state.searchQuery = e.target.value || '';
      renderGallery();
    });

    document.getElementById('createArtForm')?.addEventListener('submit', handleCreateSubmit);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!document.getElementById('createModal')?.classList.contains('hidden')) closeCreateModal();
        else if (!document.getElementById('runnerModal')?.classList.contains('hidden') && !document.fullscreenElement) {
          closeRunner();
        }
      }
    });
  });

  window.PyArt = {
    setTheme,
    cycleTheme,
    toggleCRT,
    toggleMobileMenu,
    filterByTag,
    resetFilters,
    openRunner,
    switchRunnerTab,
    selectSourceFile,
    togglePlayPause,
    restartAnimation,
    toggleLedMosaic,
    toggleMusicMute,
    setMusicTrack,
    setMusicVolume,
    minimizeRunner,
    toggleMobileRunnerMenu,
    restoreRunner,
    toggleMaximizeRunner,
    toggleFullscreenRunner,
    closeRunner,
    copyArtworkCode,
    copyActiveCode,
    downloadActiveCode,
    openCreateModal,
    closeCreateModal,
    fillSampleAscii,
    deleteCustomArtwork,
  };
})();
