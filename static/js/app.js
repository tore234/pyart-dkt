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
  const STORAGE_KEY_DENSITY = 'pyart_grid_density_v1';

  const CURATED_COLLECTIONS = [
    { id: 'ALL', label: 'TODAS', tags: null },
    { id: 'TERROR', label: 'DARK TERROR', tags: ['#terror'] },
    { id: 'GOTHIC', label: 'GOTHIC & KNIGHTS', tags: ['#gothic', '#dark', '#knight'] },
    { id: 'COZY', label: 'NAVIDAD & COZY', tags: ['#winter', '#christmas', '#cozy'] },
    { id: 'VOXEL', label: 'VOXEL', tags: ['#voxel'] },
    { id: 'CAT', label: 'GATITOS', tags: ['#cat'] },
  ];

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
    C2: 65.41, 'C#2': 69.30, D2: 73.42, 'D#2': 77.78, E2: 82.41, F2: 87.31, 'F#2': 92.50, G2: 98.00, 'G#2': 103.83, A2: 110.00, 'A#2': 116.54, B2: 123.47,
    C3: 130.81, 'C#3': 138.59, D3: 146.83, 'D#3': 155.56, E3: 164.81, F3: 174.61, 'F#3': 185.00, G3: 196.00, 'G#3': 207.65, A3: 220.00, 'A#3': 233.08, B3: 246.94,
    C4: 261.63, 'C#4': 277.18, D4: 293.66, 'D#4': 311.13, E4: 329.63, F4: 349.23, 'F#4': 369.99, G4: 392.00, 'G#4': 415.30, A4: 440.00, 'A#4': 466.16, B4: 493.88,
    C5: 523.25, 'C#5': 554.37, D5: 587.33, 'D#5': 622.25, E5: 659.25, F5: 698.46, 'F#5': 739.99, G5: 783.99, 'G#5': 830.61, A5: 880.00, 'A#5': 932.33, B5: 987.77,
    C6: 1046.50, D6: 1174.66, E6: 1318.51,
  };

  // Partituras Dark Medieval / Dark Fantasy / Horror (IDs personalizados)
  const SCORE_MEDIEVAL_SYNTHWAVE = [
    ['E4', 'E2', 0.28], ['F4', 'E2', 0.28], ['G4', 'E2', 0.28], ['B4', 'E2', 0.42],
    ['C5', 'C3', 0.28], ['B4', 'C3', 0.28], ['A4', 'C3', 0.28], ['G4', 'G2', 0.42],
    ['F4', 'F2', 0.28], ['E4', 'E2', 0.28], ['D4', 'D2', 0.28], ['E4', 'E2', 0.56],
    ['B4', 'B2', 0.28], ['C5', 'C3', 0.28], ['D5', 'D3', 0.28], ['E5', 'E2', 0.72],
  ];

  const SCORE_MEDIEVAL_METAL = [
    ['E3', 'E2', 0.22], ['E3', 'E2', 0.22], ['F3', 'F2', 0.22], ['E3', 'E2', 0.22],
    ['G#3', 'E2', 0.22], ['A3', 'A2', 0.22], ['B3', 'B2', 0.44], ['C4', 'C3', 0.22],
    ['B3', 'B2', 0.22], ['A3', 'A2', 0.22], ['G#3', 'E2', 0.22], ['E3', 'E2', 0.44],
    ['D4', 'D3', 0.22], ['C4', 'C3', 0.22], ['B3', 'B2', 0.22], ['A3', 'A2', 0.22],
    ['G#3', 'E2', 0.34], ['F3', 'F2', 0.22], ['E3', 'E2', 0.68],
  ];

  const SCORE_MEDIEVAL_FANTASY = [
    ['G4', 'G2', 0.42], ['A4', null, 0.28], ['B4', 'G2', 0.42], ['C5', 'C3', 0.42],
    ['D5', 'D3', 0.56], ['C5', 'C3', 0.28], ['B4', 'G2', 0.42], ['A4', 'F2', 0.42],
    ['G4', 'G2', 0.42], ['F4', 'F2', 0.28], ['E4', 'C3', 0.42], ['F4', 'D3', 0.42],
    ['G4', 'G2', 0.88],
  ];

  const SCORE_DARK_FANTASY_OST = [
    ['C4', 'C2', 0.92], ['G4', 'G2', 0.72], ['G#4', 'G#2', 0.82], ['G4', 'G2', 0.62],
    ['D#4', 'C2', 0.82], ['F4', 'F2', 0.62], ['D4', 'G2', 0.82], ['C4', 'C2', 1.18],
    ['C5', 'C3', 0.82], ['B4', 'G2', 0.62], ['G#4', 'G#2', 0.82], ['G4', 'G2', 0.82],
    ['F4', 'F2', 0.62], ['D#4', 'D#2', 0.62], ['D4', 'G2', 0.72], ['C4', 'C2', 1.35],
  ];

  const SCORE_HIDE_SLOWED_PIANO = [
    ['E5', 'A2', 0.96], ['C5', 'A2', 0.82], ['B4', 'E2', 0.92], ['A4', 'F2', 1.05],
    ['C5', 'F2', 0.84], ['A4', 'C3', 0.84], ['G4', 'G2', 0.96], ['E4', 'E2', 1.12],
    ['F4', 'D2', 0.92], ['E4', 'E2', 0.92], ['A4', 'A2', 1.48],
  ];

  const SCORE_DARK_FANTASY_CLASSIC = [
    ['F#4', 'F#2', 0.96], ['A4', 'F#2', 0.72], ['C#5', 'C#3', 0.88], ['B4', 'B2', 0.76],
    ['A4', 'D2', 0.84], ['G#4', 'C#2', 0.84], ['F#4', 'F#2', 1.16],
    ['E5', 'A2', 0.88], ['D5', 'D3', 0.76], ['C#5', 'C#3', 0.88], ['B4', 'B2', 0.76],
    ['A4', 'F#2', 0.92], ['G#4', 'C#3', 0.84], ['F#4', 'F#2', 1.36],
  ];

  const SCORE_MEDIEVAL_CASTLE = [
    ['D4', 'D2', 0.52], ['A4', 'D3', 0.52], ['F4', 'F2', 0.52], ['G4', 'G2', 0.52],
    ['A4', 'A2', 0.68], ['G4', 'G2', 0.34], ['F4', 'F2', 0.52], ['E4', 'C3', 0.52],
    ['D4', 'D2', 0.52], ['C4', 'C2', 0.34], ['D4', 'D2', 0.68], ['A4', 'A2', 0.52],
    ['B4', 'G2', 0.52], ['A4', 'A2', 0.52], ['F4', 'F2', 0.52], ['E4', 'A2', 0.52],
    ['D4', 'D2', 1.15],
  ];

  const SCORE_DRAMATIC_EPIC = [
    ['E4', 'E2', 0.34], ['E4', 'E2', 0.34], ['G4', 'G2', 0.34], ['A4', 'A2', 0.52],
    ['B4', 'B2', 0.68], ['C5', 'C3', 0.34], ['B4', 'B2', 0.34], ['A4', 'A2', 0.52],
    ['G4', 'G2', 0.34], ['F#4', 'D2', 0.34], ['E4', 'E2', 0.68],
    ['B4', 'B2', 0.34], ['E5', 'E3', 0.68], ['D5', 'D3', 0.34], ['C5', 'C3', 0.34],
    ['B4', 'B2', 0.68], ['A4', 'A2', 0.34], ['G4', 'G2', 0.34], ['F#4', 'D2', 0.34], ['E4', 'E2', 1.05],
  ];

  const SCORE_MEDIEVAL_VILLAIN = [
    ['C4', 'C2', 0.24], ['C#4', null, 0.24], ['D4', 'G2', 0.24], ['D#4', null, 0.24],
    ['G4', 'C2', 0.36], ['D#4', null, 0.24], ['C4', 'C2', 0.36], ['B3', 'G2', 0.36],
    ['G4', 'G2', 0.24], ['F#4', null, 0.24], ['F4', 'F2', 0.24], ['E4', null, 0.24],
    ['D#4', 'C2', 0.36], ['D4', 'G2', 0.36], ['C4', 'C2', 0.56], ['G3', 'G2', 0.36], ['C4', 'C2', 0.62],
  ];

  const SCORE_HORROR_PANTOMIME = [
    ['D#5', 'A2', 0.42], ['A4', null, 0.42], ['D4', null, 0.42],
    ['G#4', 'D2', 0.42], ['G4', null, 0.42], ['C#4', null, 0.42],
    ['F#5', 'C3', 0.42], ['C5', null, 0.42], ['B4', null, 0.42],
    ['G#4', 'G#2', 0.64], ['A4', 'D#2', 0.42], ['D4', 'D2', 0.96],
  ];

  // Partituras Dark Terror
  const SCORE_TERROR_ABYSS = [
    ['D4', 'D2', 1.25], ['D#4', 'C#2', 0.85], ['G#4', 'D2', 1.15],
    ['G4', 'C2', 0.95], ['C#5', 'C#2', 1.10], ['D5', 'D2', 1.35],
    ['G#4', 'D2', 1.05], ['D#4', 'C#2', 0.90], ['D4', 'D2', 1.55],
  ];

  const SCORE_SUSURRO_ESPECTRAL = [
    ['G5', 'G2', 0.66], ['D#5', null, 0.44], ['D5', null, 0.44],
    ['C#5', 'C#3', 0.66], ['G#4', null, 0.44], ['G4', null, 0.52],
    ['F#5', 'F#3', 0.68], ['D5', null, 0.44], ['A#4', null, 0.44],
    ['G#4', 'G#2', 0.72], ['G4', 'G2', 1.15],
    ['D#5', 'G#2', 0.62], ['D5', null, 0.44], ['C#5', 'C#3', 0.66],
    ['G5', 'G2', 0.92], ['F#5', null, 0.48], ['G4', 'G2', 1.35],
  ];

  // Partituras Batch 3 (Dark Fantasy & Cozy Pixel)
  const SCORE_ELEGIA = [
    ['E4', 'E2', 0.78], ['D4', null, 0.46], ['C4', 'C3', 0.78], ['B3', 'B2', 0.92],
    ['G4', 'G2', 0.72], ['F#4', null, 0.46], ['E4', 'E2', 0.92], ['D4', 'D3', 0.72], ['C4', 'C3', 0.78],
    ['A3', 'A2', 0.85], ['B3', 'B2', 0.96], ['E4', 'E2', 0.68], ['F#4', null, 0.44], ['G4', null, 0.68],
    ['A4', 'A2', 0.78], ['G4', null, 0.44], ['F#4', 'D3', 0.78], ['E4', 'E2', 1.38],
  ];

  const SCORE_HOGAR = [
    ['C5', 'F3', 0.56], ['D5', null, 0.28], ['C5', null, 0.48], ['A4', null, 0.92],
    ['C5', 'F3', 0.56], ['D5', null, 0.28], ['C5', null, 0.48], ['A4', null, 0.92],
    ['F5', 'A#3', 0.78], ['F5', null, 0.44], ['D5', null, 0.92],
    ['E5', 'C4', 0.78], ['E5', null, 0.44], ['C5', null, 0.92],
    ['D5', 'A#3', 0.62], ['D5', null, 0.42], ['F5', null, 0.52], ['E5', null, 0.30], ['D5', null, 0.42],
    ['C5', 'F3', 0.58], ['D5', null, 0.28], ['C5', null, 0.46], ['A4', null, 0.96],
    ['E5', 'C4', 0.64], ['C5', null, 0.42], ['A4', 'F3', 0.64], ['F4', 'F3', 1.25],
  ];

  const SCORE_VOXEL = [
    ['B4', 'G3', 0.72], ['A4', null, 0.56], ['G4', 'C4', 0.88], ['D5', 'G3', 0.72],
    ['B4', 'E4', 0.82], ['A4', 'D4', 0.68], ['G4', 'G3', 0.96],
    ['E5', 'C4', 0.78], ['D5', 'G3', 0.68], ['C5', 'A3', 0.78], ['B4', 'G3', 0.84],
    ['A4', 'D4', 0.96], ['G4', 'C4', 0.72], ['B4', null, 0.52], ['D5', 'G3', 0.84],
    ['F#5', 'D4', 0.76], ['E5', 'C4', 0.76], ['D5', 'G3', 0.82], ['G4', 'G3', 1.38],
  ];

  const SCORE_ATARDECER = [
    ['F#5', 'B2', 0.34], ['D5', null, 0.34], ['B4', null, 0.34], ['D5', null, 0.34],
    ['E5', 'G3', 0.34], ['B4', null, 0.34], ['G4', null, 0.34], ['B4', null, 0.34],
    ['D5', 'D3', 0.34], ['A4', null, 0.34], ['F#4', null, 0.34], ['A4', null, 0.34],
    ['E5', 'A3', 0.34], ['C#5', null, 0.34], ['A4', null, 0.34], ['E5', null, 0.34],
    ['F#5', 'B2', 0.56], ['E5', null, 0.34], ['D5', 'G3', 0.56],
    ['C#5', 'A3', 0.56], ['B4', 'B2', 0.96],
  ];

  // Partituras Dark Gothic
  const SCORE_REQUIEM = [
    ['D4', 'D2', 0.85], ['C#4', 'A2', 0.42], ['D4', 'F3', 0.65],
    ['A#3', 'A#2', 0.85], ['A3', 'A2', 0.95], ['F4', 'D2', 0.78], ['E4', null, 0.42], ['D4', 'A2', 0.78],
    ['G4', 'G2', 0.88], ['F4', null, 0.45], ['E4', 'A2', 0.95], ['A4', 'D2', 0.92], ['G4', null, 0.44], ['F4', null, 0.44], ['E4', null, 0.44],
    ['D4', 'D2', 1.25], ['A4', 'A2', 0.88], ['A#4', 'G2', 0.82], ['A4', null, 0.42], ['G4', null, 0.62],
    ['F4', 'F2', 0.78], ['E4', 'A2', 0.85], ['D4', 'D2', 1.35],
  ];

  const SCORE_LLAMA_ESPECTRAL = [
    ['E5', 'E2', 0.36], ['B4', 'B2', 0.36], ['C5', 'G3', 0.36], ['B4', null, 0.36],
    ['F5', 'F2', 0.36], ['E5', null, 0.36], ['D5', 'A3', 0.36], ['C5', null, 0.36],
    ['B4', 'E2', 0.54], ['G4', 'B2', 0.36], ['A4', null, 0.36], ['B4', 'E3', 0.54],
    ['C5', 'A2', 0.36], ['B4', null, 0.36], ['A4', 'E3', 0.36], ['G4', null, 0.36],
    ['F4', 'F2', 0.54], ['E4', 'E2', 0.54], ['B4', 'B2', 0.54],
    ['E5', 'E2', 0.42], ['F5', null, 0.28], ['E5', null, 0.42], ['D5', 'G2', 0.42],
    ['C5', 'A2', 0.42], ['B4', 'B2', 0.42], ['E5', 'E2', 1.05],
  ];

  const SCORE_CATEDRAL = [
    ['C4', 'C2', 0.92], ['G4', 'G2', 0.56], ['F4', null, 0.44], ['D#4', 'D#3', 0.56],
    ['D4', 'G2', 0.92], ['C4', 'C2', 0.96], ['G#4', 'G#2', 0.85], ['G4', null, 0.52], ['F4', 'F3', 0.68],
    ['G4', 'G2', 1.05], ['C5', 'C2', 0.82], ['B4', null, 0.48], ['A#4', 'A#2', 0.72], ['G#4', 'G#2', 0.76],
    ['G4', 'G2', 0.92], ['D#4', 'C2', 0.64], ['D4', null, 0.52], ['C4', 'C2', 1.45],
  ];

  const SCORE_NOCTURNO = [
    ['E5', 'A2', 0.52], ['C5', 'E3', 0.52], ['B4', 'E3', 0.52], ['A4', null, 0.52],
    ['C5', 'F3', 0.52], ['A4', null, 0.52], ['G4', 'G3', 0.52], ['E4', null, 0.52],
    ['F5', 'F3', 0.52], ['E5', 'A2', 0.52], ['D5', 'G3', 0.52], ['C5', null, 0.52],
    ['B4', 'E3', 1.04], ['E4', null, 0.52], ['G#4', 'G#3', 0.52],
    ['A5', 'A2', 0.52], ['G5', null, 0.52], ['F5', 'F3', 0.52], ['E5', null, 0.52],
    ['D5', 'G3', 0.52], ['C5', 'A2', 0.52], ['B4', 'E3', 0.52], ['A4', 'A2', 1.35],
  ];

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
    medieval_synthwave: SCORE_MEDIEVAL_SYNTHWAVE,
    medieval_metal: SCORE_MEDIEVAL_METAL,
    medieval_fantasy: SCORE_MEDIEVAL_FANTASY,
    dark_fantasy_ost: SCORE_DARK_FANTASY_OST,
    hide_slowed_piano: SCORE_HIDE_SLOWED_PIANO,
    dark_fantasy_classic: SCORE_DARK_FANTASY_CLASSIC,
    medieval_castle: SCORE_MEDIEVAL_CASTLE,
    dramatic_epic: SCORE_DRAMATIC_EPIC,
    medieval_villain: SCORE_MEDIEVAL_VILLAIN,
    horror_pantomime: SCORE_HORROR_PANTOMIME,
    terror_abismo: SCORE_TERROR_ABYSS,
    susurro_espectral: SCORE_SUSURRO_ESPECTRAL,
    elegia_caballero: SCORE_ELEGIA,
    hogar_navidad: SCORE_HOGAR,
    voxel_navidad: SCORE_VOXEL,
    atardecer_pixel: SCORE_ATARDECER,
    requiem_carmesi: SCORE_REQUIEM,
    llama_espectral: SCORE_LLAMA_ESPECTRAL,
    catedral_nocturna: SCORE_CATEDRAL,
    nocturno_lunar: SCORE_NOCTURNO,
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
        const isOrgan = this.preset === 'requiem_carmesi' || this.preset === 'catedral_nocturna' || this.preset === 'dark_fantasy_ost';
        const isTerror = this.preset === 'terror_abismo' || this.preset === 'horror_pantomime';
        const isWhisper = this.preset === 'susurro_espectral';
        const isHarpsi = this.preset === 'llama_espectral' || this.preset === 'medieval_castle';
        const isHeavy = this.preset === 'medieval_metal' || this.preset === 'medieval_synthwave' || this.preset === 'dramatic_epic';
        const isVillain = this.preset === 'medieval_villain';
        const isSlowPiano = this.preset === 'hide_slowed_piano' || this.preset === 'dark_fantasy_classic';
        osc1.type = isHeavy || isTerror || isOrgan ? 'sawtooth' : isVillain || isChip ? 'square' : isWhisper || isSlowPiano ? 'sine' : isHarpsi || isLofi || isJazz ? 'triangle' : 'sine';
        osc1.frequency.setValueAtTime(isWhisper || this.preset === 'horror_pantomime' ? freq * 0.996 : freq, now);

        osc2.type = 'sine';
        const overtone = isHeavy ? 1.5 : isTerror ? 2.13 : isWhisper ? 1.012 : isOrgan ? 2.0 : isHarpsi ? 3.0 : isSlowPiano ? 2.0 : this.preset === 'catedral_nocturna' ? 2.76 : isJazz ? 2.0 : 4.0;
        osc2.frequency.setValueAtTime(freq * overtone, now);

        const g2 = this.ctx.createGain();
        g2.gain.setValueAtTime(isHeavy ? 0.30 : isTerror ? 0.28 : isWhisper ? 0.24 : isOrgan ? 0.22 : isJazz ? 0.12 : 0.18, now);
        g2.gain.exponentialRampToValueAtTime(0.001, now + (isSlowPiano || isTerror || isWhisper ? 1.35 : isOrgan ? 0.85 : isVillain ? 0.20 : 0.30));

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(isHeavy ? 0.18 : isTerror ? 0.15 : isWhisper ? 0.26 : isSlowPiano ? 0.32 : isOrgan ? 0.14 : isVillain || isChip ? 0.13 : 0.34, now + (isTerror ? 0.08 : isSlowPiano ? 0.03 : isOrgan ? 0.04 : 0.012));
        env.gain.exponentialRampToValueAtTime(0.0008, now + Math.max(duration + (isSlowPiano || isTerror || isWhisper ? 1.4 : isOrgan ? 0.95 : isVillain ? 0.18 : 0.65), isVillain ? 0.32 : 1.1));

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

      if (
        this.preset === 'jazz_navidad' ||
        this.preset === 'catedral_nocturna' ||
        this.preset === 'hogar_navidad' ||
        this.preset === 'voxel_navidad' ||
        state.runner.shaderId === 'caballero' ||
        state.runner.shaderId === 'catedral_gothic' ||
        state.runner.shaderId === 'gatito_chimenea' ||
        state.runner.shaderId === 'cabana_voxel' ||
        state.runner.shaderId === 'zorros_voxel' ||
        state.runner.shaderId === 'caballero_llamas' ||
        state.runner.shaderId === 'snoopy_navidad' ||
        state.runner.shaderId === 'rey_ceniza' ||
        state.runner.shaderId === 'soberano_umbral'
      ) {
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
    filteredArtworks: [],
    activeCollection: 'ALL',
    activeTag: 'ALL',
    searchQuery: '',
    gridDensity: 'comfortable',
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
    applyGridDensity(localStorage.getItem(STORAGE_KEY_DENSITY) || 'comfortable', true);
    renderCollectionBar();
    syncDynamicTags();
    renderGallery();
  }

  function applyGridDensity(mode, silent = false) {
    const grid = document.getElementById('galleryGrid');
    const lbl = document.getElementById('densityLabel');
    state.gridDensity = mode === 'compact' ? 'compact' : 'comfortable';
    if (grid) grid.classList.toggle('is-compact', state.gridDensity === 'compact');
    if (lbl) lbl.textContent = state.gridDensity === 'compact' ? 'COMPACTA' : 'CÓMODA';
    localStorage.setItem(STORAGE_KEY_DENSITY, state.gridDensity);
    if (!silent) showToast(`Cuadrícula: modo ${state.gridDensity === 'compact' ? 'compacto' : 'cómodo'}`, 'cyan');
  }

  function toggleGridDensity() {
    applyGridDensity(state.gridDensity === 'compact' ? 'comfortable' : 'compact');
  }

  function toggleTagDrawer(forceOpen) {
    const wrap = document.getElementById('tagDrawerWrap');
    const btn = document.getElementById('tagDrawerToggle');
    const caret = document.getElementById('tagDrawerCaret');
    if (!wrap) return;
    const isHidden = wrap.classList.contains('hidden');
    const open = typeof forceOpen === 'boolean' ? forceOpen : isHidden;
    wrap.classList.toggle('hidden', !open);
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (caret) caret.textContent = open ? '▴' : '▾';
  }

  function artworkMatchesCollection(art, colId) {
    if (!colId || colId === 'ALL') return true;
    const col = CURATED_COLLECTIONS.find((c) => c.id === colId);
    if (!col || !col.tags) return true;
    const tags = (art.tags || []).map((t) => t.toLowerCase());
    return col.tags.some((t) => tags.includes(t));
  }

  function renderCollectionBar() {
    const bar = document.getElementById('collectionBar');
    if (!bar) return;
    bar.innerHTML = CURATED_COLLECTIONS.map((col) => {
      const count = state.artworks.filter((a) => artworkMatchesCollection(a, col.id)).length;
      const active = state.activeCollection === col.id;
      return `<button type="button" role="tab" aria-selected="${active}" data-col="${col.id}" class="collection-pill snap-start ${
        active ? 'active' : ''
      } px-3 py-1.5 min-h-[36px] text-[11px] font-silk uppercase">${col.label} <span class="text-[10px] opacity-70 ml-1">${count}</span></button>`;
    }).join('');
    bar.querySelectorAll('[data-col]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeCollection = btn.getAttribute('data-col') || 'ALL';
        state.activeTag = 'ALL';
        renderCollectionBar();
        syncDynamicTags();
        renderGallery();
      });
    });
  }

  function getFilteredArtworks() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.artworks.filter((art) => {
      if (!artworkMatchesCollection(art, state.activeCollection)) return false;
      const tags = (art.tags || []).map((t) => t.toLowerCase());
      if (state.activeTag !== 'ALL' && !tags.includes(state.activeTag.toLowerCase())) return false;
      if (!q) return true;
      return `${art.title} ${art.description} ${tags.join(' ')}`.toLowerCase().includes(q);
    });
  }

  function openRandomArtwork() {
    const pool = state.filteredArtworks.length ? state.filteredArtworks : state.artworks;
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    openRunner(pick.id, 'terminal');
  }

  function navigateRunner(delta) {
    const pool = state.filteredArtworks.length ? state.filteredArtworks : state.artworks;
    if (!pool.length || !state.runner.activeArtwork) return;
    const idx = pool.findIndex((a) => a.id === state.runner.activeArtwork.id);
    const nextIdx = idx === -1 ? 0 : (idx + delta + pool.length) % pool.length;
    openRunner(pool[nextIdx].id, 'terminal');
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
    state.activeCollection = 'ALL';
    state.activeTag = 'ALL';
    state.searchQuery = '';
    const inp = document.getElementById('searchInput');
    if (inp) inp.value = '';
    renderCollectionBar();
    syncDynamicTags();
    renderGallery();
  }

  function renderGallery() {
    const grid = document.getElementById('galleryGrid');
    const empty = document.getElementById('emptyState');
    const countEl = document.getElementById('galleryResultCount');
    if (!grid) return;

    const list = getFilteredArtworks();
    state.filteredArtworks = list;
    if (countEl) {
      countEl.textContent = `Mostrando ${list.length} de ${state.artworks.length} obras`;
    }

    if (!list.length) {
      grid.innerHTML = '';
      empty?.classList.remove('hidden');
      return;
    }
    empty?.classList.add('hidden');

    grid.innerHTML = list
      .map((art) => {
        const musicLabels = {
          medieval_synthwave: '♪ MEDIEVAL SYNTH',
          medieval_metal: '♪ MEDIEVAL METAL',
          medieval_fantasy: '♪ MEDIEVAL FANTASY',
          dark_fantasy_ost: '♪ DARK FANTASY OST',
          hide_slowed_piano: '♪ HIDE PIANO',
          dark_fantasy_classic: '♪ DARK CLASSIC',
          medieval_castle: '♪ MEDIEVAL CASTLE',
          dramatic_epic: '♪ DRAMATIC EPIC',
          medieval_villain: '♪ VILLAIN MARCH',
          horror_pantomime: '♪ HORROR PANTOMIME',
          terror_abismo: '♪ TERROR ABISMO',
          susurro_espectral: '♪ SUSURRO ESPECTRAL',
          elegia_caballero: '♪ ELEGÍA CABALLERO',
          hogar_navidad: '♪ HOGAR NAVIDAD',
          voxel_navidad: '♪ VOXEL NAVIDEÑO',
          atardecer_pixel: '♪ ATARDECER PIXEL',
          requiem_carmesi: '♪ RÉQUIEM CARMESÍ',
          llama_espectral: '♪ LLAMA ESPECTRAL',
          catedral_nocturna: '♪ CATEDRAL NOCTURNA',
          nocturno_lunar: '♪ NOCTURNO LUNAR',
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
            )}" loading="lazy" decoding="async" class="pixelated w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300" />`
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
    } else if (shaderId === 'rey_esqueleto') {
      for (let i = 0; i < 72; i++) {
        r.embers.push({
          x: Math.random() * GRID_W,
          y: Math.random() * GRID_H,
          vy: 6 + Math.random() * 11,
          phase: Math.random() * Math.PI * 2,
          warm: Math.random() > 0.35,
        });
      }
    } else if (shaderId === 'lich_espectral') {
      for (let i = 0; i < 46; i++) {
        r.stars.push({ x: 2 + Math.random() * (GRID_W - 4), y: 2 + Math.random() * 54, phase: Math.random() * Math.PI * 2 });
      }
      for (let i = 0; i < 84; i++) {
        r.embers.push({
          age: Math.random(),
          spd: 0.25 + Math.random() * 0.42,
          srcStaff: Math.random() < 0.42,
          off: -14 + Math.random() * 32,
          phase: Math.random() * Math.PI * 2,
        });
      }
    } else if (shaderId === 'catedral_gothic') {
      for (let i = 0; i < 36; i++) {
        r.embers.push({
          age: Math.random(),
          spd: 0.45 + Math.random() * 0.5,
          off: -5.5 + Math.random() * 11,
          phase: Math.random() * Math.PI * 2,
        });
      }
      r.bats = [
        { x: 20, y: 34, vx: 15, amp: 3.5, ph: 0.2 },
        { x: 92, y: 19, vx: 11.5, amp: 2.4, ph: 1.7 },
        { x: 146, y: 46, vx: -13, amp: 3.0, ph: 3.1 },
        { x: 58, y: 66, vx: 10, amp: 2.0, ph: 4.5 },
        { x: 168, y: 28, vx: -14.5, amp: 3.2, ph: 2.2 },
      ];
    } else if (
      shaderId === 'rey_ceniza' || shaderId === 'soberano_umbral' || shaderId === 'usurpador_corona' ||
      shaderId === 'castillo_abismo' || shaderId === 'juramento_espectral' || shaderId === 'rosa_guantelete' ||
      shaderId === 'espinas_rosas' || shaderId === 'reposo_amapolas'
    ) {
      const cnt = { rey_ceniza: 74, soberano_umbral: 68, usurpador_corona: 78, castillo_abismo: 82, juramento_espectral: 68, rosa_guantelete: 48, espinas_rosas: 44, reposo_amapolas: 72 }[shaderId];
      const xlo = shaderId === 'rey_ceniza' ? 30 : 0;
      const xw = shaderId === 'rey_ceniza' ? 120 : GRID_W;
      for (let i = 0; i < cnt; i++) {
        r.embers.push({ x: xlo + Math.random() * xw, y: Math.random() * GRID_H, vy: 6 + Math.random() * 10, ph: Math.random() * Math.PI * 2 });
      }
    } else if (shaderId === 'aldea_voxel') {
      r.bulbs = [[118, 60, '#ff5656'], [127, 68, '#70e8ff'], [113, 76, '#ffe05c'], [132, 82, '#ff8048'], [108, 92, '#76f498'], [124, 96, '#ffe05c'], [138, 102, '#70e8ff'], [104, 112, '#ff5656'], [120, 118, '#ffba52'], [142, 122, '#76f498']].map(([x, y, color], i) => ({ x, y, color, group: i }));
      for (let i = 0; i < 90; i++) r.snow.push({ x: Math.random() * GRID_W, y: 17 + Math.random() * 180, vy: 8 + Math.random() * 11, ph: Math.random() * Math.PI * 2 });
    } else if (shaderId === 'zorros_voxel') {
      for (let i = 0; i < 88; i++) r.snow.push({ x: Math.random() * GRID_W, y: Math.random() * GRID_H, vy: 7 + Math.random() * 10, ph: Math.random() * Math.PI * 2 });
    } else if (shaderId === 'gatitos_voxel') {
      r.bulbs = [[122, 92, '#ffe070'], [164, 78, '#ffba52'], [170, 92, '#ff5858'], [174, 134, '#ff7070']].map(([x, y, color], i) => ({ x, y, color, group: i }));
      for (let i = 0; i < 56; i++) r.snow.push({ x: Math.random() * 58, y: Math.random() * 165, vy: 7 + Math.random() * 10, ph: Math.random() * Math.PI * 2 });
    } else if (shaderId === 'caballero_ciudadela') {
      for (let i = 0; i < 96; i++) r.snow.push({ x: Math.random() * GRID_W, y: Math.random() * GRID_H, vx: -5.5 + Math.random() * 3, vy: 9 + Math.random() * 11, ph: Math.random() * Math.PI * 2 });
    } else if (shaderId === 'caballero_azul') {
      for (let i = 0; i < 88; i++) r.snow.push({ x: Math.random() * GRID_W, y: Math.random() * GRID_H, vy: 8 + Math.random() * 11, ph: Math.random() * Math.PI * 2 });
    } else if (shaderId === 'caballero_llamas') {
      for (let i = 0; i < 96; i++) r.embers.push({ x: Math.random() * GRID_W, y: 17 + Math.random() * 180, vy: 8 + Math.random() * 14, ph: Math.random() * Math.PI * 2 });
    } else if (shaderId === 'caballero_nocturno') {
      for (let i = 0; i < 64; i++) r.sparkles.push({ x: Math.random() * GRID_W, y: 17 + Math.random() * 180, vy: 4 + Math.random() * 8, ph: Math.random() * Math.PI * 2 });
    } else if (shaderId === 'snoopy_navidad') {
      r.bulbs = [[114, 88, '#ff4c4c'], [120, 104, '#ffdc5c'], [102, 114, '#ff4c4c'], [126, 124, '#ffba48'], [98, 134, '#ff4c4c'], [132, 148, '#ffdc5c'], [110, 154, '#ff4c4c'], [144, 168, '#ffba48']].map(([x, y, color], i) => ({ x, y, color, group: i }));
      for (let i = 0; i < 62; i++) r.snow.push({ x: 9 + Math.random() * 67, y: 20 + Math.random() * 100, vy: 6 + Math.random() * 9, ph: Math.random() * Math.PI * 2 });
    } else if (shaderId === 'caballero_caido') {
      for (let i = 0; i < 76; i++) {
        r.embers.push({ x: Math.random() * GRID_W, y: 18 + Math.random() * 178, vx: 6 + Math.random() * 9, vy: -7 + Math.random() * 10, ph: Math.random() * Math.PI * 2, light: Math.random() > 0.38 });
      }
    } else if (shaderId === 'gatito_chimenea') {
      r.bulbs = [[37, 65], [44, 66], [55, 67], [66, 68], [79, 68], [92, 66], [106, 63], [138, 69], [153, 72], [165, 67]].map(([x, y], i) => ({ x, y, group: i }));
      for (let i = 0; i < 72; i++) r.snow.push({ x: 31 + Math.random() * 77, y: 58 + Math.random() * 58, vy: 6 + Math.random() * 8, ph: Math.random() * Math.PI * 2 });
      for (let i = 0; i < 24; i++) r.embers.push({ age: Math.random(), off: -10 + Math.random() * 20 });
    } else if (shaderId === 'cabana_voxel') {
      r.bulbs = [[12, 74, 30], [86, 86, 26], [137, 68, 32], [77, 113, 28], [84, 158, 36]].map(([x, y, rad], i) => ({ x, y, rad, group: i }));
      for (let i = 0; i < 58; i++) r.snow.push({ x: 22 + Math.random() * 56, y: 66 + Math.random() * 52, vy: 5 + Math.random() * 7, ph: Math.random() * Math.PI * 2 });
      for (let i = 0; i < 28; i++) r.sparkles.push({ x: 82 + Math.random() * 38, y: 82 + Math.random() * 54, ph: Math.random() * Math.PI * 2 });
    } else if (shaderId === 'atardecer_carmesi') {
      r.bulbs = [
        [20, 102, '#ff4c56'], [28, 104, '#ffe05c'], [17, 111, '#62f08a'], [25, 113, '#ff8a48'], [31, 115, '#ff4c56'],
        [14, 121, '#ffe05c'], [22, 122, '#62f08a'], [32, 124, '#ffc656'], [18, 130, '#ff943e'], [29, 131, '#ff4c56'],
      ].map(([x, y, color], i) => ({ x, y, color, group: i }));
      for (let i = 0; i < 76; i++) r.snow.push({ x: Math.random() * GRID_W, y: 40 + Math.random() * 134, vy: 6 + Math.random() * 10, plus: Math.random() < 0.25, ph: Math.random() * Math.PI * 2 });
    } else if (shaderId === 'gato_luna') {
      for (let i = 0; i < 48; i++) {
        r.sparkles.push({
          x: 4 + Math.random() * (GRID_W - 8),
          y: 4 + Math.random() * 144,
          vx: -3 + Math.random() * 6,
          phase: Math.random() * Math.PI * 2,
          warm: Math.random() < 0.55,
        });
      }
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
    } else if (sid === 'rey_esqueleto') {
      const breath = 0.72 + 0.28 * Math.sin(t * 1.45);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const hg = ctx.createRadialGradient(101 * SCALE, 47 * SCALE, 40 * SCALE, 101 * SCALE, 47 * SCALE, 56 * SCALE);
      hg.addColorStop(0, 'rgba(255,148,74,0)');
      hg.addColorStop(0.5, `rgba(255, 138, 72, ${0.14 * breath + 0.24 * pulse})`);
      hg.addColorStop(1, 'rgba(180,32,42,0)');
      ctx.fillStyle = hg;
      ctx.fillRect(0, 0, W, 120 * SCALE);
      const eg = ctx.createRadialGradient(91 * SCALE, 78 * SCALE, 2, 91 * SCALE, 78 * SCALE, 24);
      eg.addColorStop(0, `rgba(255, 58, 62, ${0.12 + 0.34 * pulse})`);
      eg.addColorStop(1, 'rgba(255, 32, 32, 0)');
      ctx.fillStyle = eg;
      ctx.fillRect(75 * SCALE, 62 * SCALE, 32 * SCALE, 32 * SCALE);
      ctx.restore();

      state.runner.embers.forEach((e) => {
        if (state.runner.isPlaying) {
          e.y = (e.y - e.vy * dt + GRID_H) % GRID_H;
          e.x = (e.x + Math.sin(t * 1.9 + e.phase) * 5.2 * dt + GRID_W) % GRID_W;
        }
        const a = (0.3 + 0.55 * (0.5 + 0.5 * Math.sin(t * 4.5 + e.phase))) * (0.75 + 0.25 * pulse);
        setLogicalPixel(ctx, e.x, e.y, e.warm ? '#ffce78' : '#e0383e', a);
      });
      updateStatusLabels(`✦ ${state.runner.embers.length} brasas | halo carmesí`, 'pulse_crimson_halo()');
    } else if (sid === 'lich_espectral') {
      const flick = 0.72 + 0.16 * Math.sin(t * 6.8) + 0.12 * Math.sin(t * 14.3);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      [[21, 52, 112, '120, 210, 255'], [134, 53, 148, '72, 232, 255']].forEach(([cx, cy, rad, rgb]) => {
        const g = ctx.createRadialGradient(cx * SCALE, cy * SCALE, 4, cx * SCALE, cy * SCALE, rad);
        g.addColorStop(0, `rgba(${rgb}, ${0.18 * flick + 0.26 * pulse})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(cx * SCALE - rad, cy * SCALE - rad, rad * 2, rad * 2);
      });
      ctx.restore();

      state.runner.stars.forEach((s) => {
        const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2.8 + s.phase));
        if (tw > 0.5) setLogicalPixel(ctx, s.x, s.y, '#d2ecff', tw * 0.85);
      });
      state.runner.embers.forEach((e) => {
        if (state.runner.isPlaying) e.age = (e.age + e.spd * dt) % 1;
        const px = e.srcStaff
          ? 21 + e.off * 0.35 + Math.sin(t * 4.0 + e.phase) * 3.2
          : 134 + e.off * 1.1 + e.age * 22 + Math.sin(t * 3.6 + e.phase) * 4.0;
        const py = (e.srcStaff ? 58 : 63) - e.age * 46;
        const a = Math.sin(e.age * Math.PI) * (0.65 + 0.35 * pulse);
        setLogicalPixel(ctx, px, py, e.age < 0.35 ? '#e8faff' : '#96f4ff', a);
      });
      updateStatusLabels(`✦ ${state.runner.embers.length} chispas | llama cian`, 'animate_spectral_flame()');
    } else if (sid === 'catedral_gothic') {
      const flick = 0.72 + 0.16 * Math.sin(t * 7.8) + 0.12 * Math.sin(t * 17.5);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const mg = ctx.createRadialGradient(116 * SCALE, 21 * SCALE, 6, 116 * SCALE, 21 * SCALE, 155);
      mg.addColorStop(0, `rgba(224, 214, 182, ${0.10 + 0.14 * pulse})`);
      mg.addColorStop(1, 'rgba(224,214,182,0)');
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, W, 180 * SCALE);

      const tg = ctx.createRadialGradient(48 * SCALE, 188 * SCALE, 4, 48 * SCALE, 188 * SCALE, 108);
      tg.addColorStop(0, `rgba(255, 224, 128, ${0.24 * flick + 0.22 * pulse})`);
      tg.addColorStop(0.5, `rgba(255, 138, 48, ${0.14 * flick + 0.16 * pulse})`);
      tg.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = tg;
      ctx.fillRect(48 * SCALE - 108, 188 * SCALE - 108, 216, 216);
      ctx.restore();

      (state.runner.bats || []).forEach((b) => {
        if (state.runner.isPlaying) b.x = (b.x + b.vx * dt + GRID_W) % GRID_W;
        const by = Math.floor(b.y + Math.sin(t * 2.1 + b.ph) * b.amp);
        const w = Math.sin(t * 12 + b.ph) > 0 ? 1 : -1;
        [[0, 0], [-1, 0], [1, 0], [-2, w], [2, w], [-3, w], [3, w]].forEach(([dx, dy]) =>
          setLogicalPixel(ctx, b.x + dx, by + dy, '#141218', 0.88)
        );
      });
      state.runner.embers.forEach((e) => {
        if (state.runner.isPlaying) e.age = (e.age + e.spd * dt) % 1;
        const px = 48 + e.off * (0.5 + 0.9 * e.age) + Math.sin(t * 5.2 + e.phase) * 2.4;
        const py = 188 - e.age * 42;
        setLogicalPixel(ctx, px, py, e.age < 0.38 ? '#ffe080' : '#ff7c30', Math.sin(e.age * Math.PI) * 0.9);
      });
      updateStatusLabels(`✦ ${state.runner.embers.length} chispas | 5 murciélagos`, 'flicker_cathedral_torch()');
    } else if (
      sid === 'rey_ceniza' || sid === 'soberano_umbral' || sid === 'usurpador_corona' ||
      sid === 'castillo_abismo' || sid === 'juramento_espectral' || sid === 'rosa_guantelete' ||
      sid === 'espinas_rosas' || sid === 'reposo_amapolas'
    ) {
      const cfg = {
        rey_ceniza: { halos: [[86, 192, 180, '255,86,36', 0.28], [88, 32, 92, '226,162,82', 0.16]], xlo: 30, xw: 120, col: '#ff7230', dir: -1, label: 'ceniza', fn: 'rise_ashen_embers()' },
        soberano_umbral: { halos: [[68, 42, 220, '255,36,42', 0.26], [92, 112, 160, '212,24,34', 0.18]], xlo: 0, xw: GRID_W, col: '#ff3e3e', dir: -1, label: 'umbral', fn: 'bleed_crimson_gate()' },
        usurpador_corona: { halos: [[82, 32, 150, '238,242,250', 0.20], [104, 88, 128, '200,206,216', 0.12]], xlo: 0, xw: GRID_W, col: '#dadee4', dir: 1, label: 'corona', fn: 'thunder_crown_flash()' },
        castillo_abismo: { halos: [[88, 76, 170, '212,218,232', 0.16], [96, 182, 140, '186,194,212', 0.12]], xlo: 0, xw: GRID_W, col: '#e8ecf4', dir: -1, label: 'abismo', fn: 'pulse_abyss_spire()' },
        juramento_espectral: { halos: [[68, 92, 195, '242,222,182', 0.22], [88, 122, 100, '255,238,204', 0.16]], xlo: 0, xw: GRID_W, col: '#f6e6c0', dir: -1, label: 'espectro', fn: 'glow_ghost_maiden()' },
        rosa_guantelete: { halos: [[88, 42, 130, '226,228,232', 0.16], [105, 92, 48, '255,255,255', 0.28], [50, 204, 48, '255,255,255', 0.24]], xlo: 0, xw: GRID_W, col: '#e0e2e8', dir: 1, label: 'rosa', fn: 'glint_iron_gauntlet()' },
        espinas_rosas: { halos: [[18, 56, 110, '226,48,62', 0.20], [102, 42, 95, '226,48,62', 0.18], [168, 74, 100, '226,48,62', 0.18]], xlo: 0, xw: GRID_W, col: '#ce2436', dir: 1, label: 'espinas', fn: 'pulse_blood_roses()' },
        reposo_amapolas: { halos: [[106, 64, 136, '255,178,76', 0.24], [146, 48, 124, '238,114,62', 0.14]], xlo: 0, xw: GRID_W, col: '#ec3e30', dir: 1, label: 'amapola', fn: 'glow_blood_sunset()' },
      }[sid];
      const flick = 0.68 + 0.18 * Math.sin(t * 4.2) + 0.14 * Math.sin(t * 11.4);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      cfg.halos.forEach(([cx, cy, rad, rgb, str]) => {
        const g = ctx.createRadialGradient(cx * SCALE, cy * SCALE, 4, cx * SCALE, cy * SCALE, rad);
        g.addColorStop(0, `rgba(${rgb}, ${str * (0.48 * flick + 0.78 * pulse)})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(cx * SCALE - rad, cy * SCALE - rad, rad * 2, rad * 2);
      });
      ctx.restore();
      state.runner.embers.forEach((p) => {
        if (state.runner.isPlaying) {
          p.y = (p.y + cfg.dir * p.vy * dt + GRID_H) % GRID_H;
          p.x = cfg.xlo + ((p.x - cfg.xlo + Math.sin(t * 1.5 + p.ph) * 3.8 * dt + cfg.xw) % cfg.xw);
        }
        setLogicalPixel(ctx, p.x, p.y, cfg.col, (0.3 + 0.65 * (0.5 + 0.5 * Math.sin(t * 3.4 + p.ph))) * (0.7 + 0.3 * pulse));
      });
      updateStatusLabels(`* ${state.runner.embers.length} partículas | ${cfg.label}`, cfg.fn);
    } else if (
      sid === 'aldea_voxel' || sid === 'zorros_voxel' || sid === 'gatitos_voxel' ||
      sid === 'caballero_ciudadela' || sid === 'caballero_azul' || sid === 'caballero_llamas' ||
      sid === 'caballero_nocturno' || sid === 'snoopy_navidad'
    ) {
      const cfg = {
        aldea_voxel: { halos: [[123, 34, 88, '255,226,112', 0.34], [48, 154, 72, '255,182,86', 0.24]], y0: 17, y1: 197, pcol: '#ecf4ff', label: 'aldea voxel', fn: 'pulse_voxel_tree()' },
        zorros_voxel: { halos: [[85, 168, 140, '255,162,62', 0.32], [150, 50, 88, '255,186,86', 0.26]], y0: 0, y1: 215, pcol: '#eef6ff', label: 'fogata', fn: 'warm_fox_campfire()' },
        gatitos_voxel: { halos: [[48, 61, 96, '255,190,92', 0.28], [153, 108, 80, '255,212,128', 0.26]], y0: 0, y1: 215, pcol: '#eef4ff', label: 'gatitos', fn: 'glow_porch_lantern()' },
        caballero_ciudadela: { halos: [[64, 72, 88, '214,226,246', 0.14], [156, 98, 130, '186,212,244', 0.12]], y0: 0, y1: 215, pcol: '#e8f2ff', label: 'viento', fn: 'mountain_snow_wind()' },
        caballero_azul: { halos: [[38, 128, 104, '96,206,255', 0.20], [118, 172, 56, '124,232,255', 0.20]], y0: 0, y1: 215, pcol: '#92e0ff', label: 'escarcha', fn: 'shimmer_frost_blade()' },
        caballero_llamas: { halos: [[88, 102, 180, '255,98,42', 0.22], [132, 82, 140, '255,134,48', 0.18]], y0: 17, y1: 197, pcol: '#ff7630', label: 'llamas', fn: 'surge_crimson_flames()' },
        caballero_nocturno: { halos: [[102, 92, 120, '82,196,255', 0.22], [108, 124, 104, '255,182,124', 0.14]], y0: 17, y1: 197, pcol: '#8ed6ff', label: 'luna', fn: 'glow_moonlit_armor()' },
        snoopy_navidad: { halos: [[109, 62, 72, '255,224,96', 0.34], [174, 146, 110, '255,158,62', 0.24]], y0: 0, y1: 215, pcol: '#eef6ff', label: 'árbol', fn: 'shine_snoopy_star()' },
      }[sid];
      const flick = 0.72 + 0.16 * Math.sin(t * 6.8) + 0.12 * Math.sin(t * 14.9);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      cfg.halos.forEach(([cx, cy, rad, rgb, str]) => {
        const g = ctx.createRadialGradient(cx * SCALE, cy * SCALE, 4, cx * SCALE, cy * SCALE, rad);
        g.addColorStop(0, `rgba(${rgb}, ${str * (0.55 * flick + 0.7 * pulse)})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(cx * SCALE - rad, cy * SCALE - rad, rad * 2, rad * 2);
      });
      ctx.restore();
      state.runner.bulbs.forEach((b) => {
        const hit = b.group === stepIdx % Math.max(1, state.runner.bulbs.length) ? 0.35 : 0;
        setLogicalPixel(ctx, b.x, b.y, b.color, Math.min(1, 0.38 + 0.32 * pulse + hit));
      });
      const list = state.runner.snow.length ? state.runner.snow : state.runner.embers.length ? state.runner.embers : state.runner.sparkles;
      const rising = sid === 'caballero_llamas' || sid === 'caballero_nocturno';
      list.forEach((p) => {
        if (state.runner.isPlaying) {
          p.y = cfg.y0 + ((p.y - cfg.y0 + (rising ? -1 : 1) * p.vy * dt + (cfg.y1 - cfg.y0)) % (cfg.y1 - cfg.y0));
          const xlo = sid === 'snoopy_navidad' ? 9 : 0;
          const xw = sid === 'snoopy_navidad' ? 67 : sid === 'gatitos_voxel' ? 58 : GRID_W;
          p.x = xlo + ((p.x - xlo + ((p.vx || 0) + Math.sin(t * 1.6 + p.ph) * 2.6) * dt + xw) % xw);
        }
        setLogicalPixel(ctx, p.x, p.y, cfg.pcol, 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(t * 3.8 + p.ph)));
      });
      if (sid === 'snoopy_navidad') {
        for (let i = 0; i < 9; i++) {
          const age = (t * 0.36 + i / 9) % 1;
          setLogicalPixel(ctx, 26 + Math.sin(t * 2.5 + i * 1.3) * (1.5 + age * 2.5), 188 - age * 22, '#eaecf4', Math.sin(age * Math.PI) * 0.48);
        }
      }
      updateStatusLabels(`* ${list.length} partículas | ${cfg.label}`, cfg.fn);
    } else if (sid === 'caballero_caido') {
      const breath = 0.65 + 0.35 * Math.sin(t * 1.2);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const hg = ctx.createRadialGradient(86 * SCALE, 58 * SCALE, 33 * SCALE, 86 * SCALE, 58 * SCALE, 40 * SCALE);
      hg.addColorStop(0, 'rgba(232,228,242,0)');
      hg.addColorStop(0.5, `rgba(232, 228, 242, ${0.14 * breath + 0.28 * pulse})`);
      hg.addColorStop(1, 'rgba(232,228,242,0)');
      ctx.fillStyle = hg;
      ctx.fillRect(0, 17 * SCALE, W, 80 * SCALE);
      ctx.restore();
      state.runner.embers.forEach((e) => {
        if (state.runner.isPlaying) {
          e.x = (e.x + e.vx * dt + GRID_W) % GRID_W;
          e.y = 18 + ((e.y - 18 + (e.vy + Math.sin(t * 1.8 + e.ph) * 3) * dt + 178) % 178);
        }
        setLogicalPixel(ctx, e.x, e.y, e.light ? '#e4e2e8' : '#3e3a42', 0.4 + 0.38 * (0.5 + 0.5 * Math.sin(t * 3.2 + e.ph)));
      });
      updateStatusLabels(`* ${state.runner.embers.length} cenizas | halo plateado`, 'pulse_fallen_halo()');
    } else if (sid === 'gatito_chimenea') {
      const flick = 0.72 + 0.16 * Math.sin(t * 7.2) + 0.12 * Math.sin(t * 15.6);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const fg = ctx.createRadialGradient(159 * SCALE, 125 * SCALE, 6, 159 * SCALE, 125 * SCALE, 125);
      fg.addColorStop(0, `rgba(255, 168, 72, ${0.18 * flick + 0.2 * pulse})`);
      fg.addColorStop(1, 'rgba(255,140,48,0)');
      ctx.fillStyle = fg;
      ctx.fillRect(105 * SCALE, 75 * SCALE, 75 * SCALE, 80 * SCALE);
      state.runner.bulbs.forEach((b) => {
        const hit = b.group === stepIdx % state.runner.bulbs.length ? 0.18 : 0;
        const g = ctx.createRadialGradient(b.x * SCALE, b.y * SCALE, 1, b.x * SCALE, b.y * SCALE, 24);
        g.addColorStop(0, `rgba(255, 206, 116, ${0.18 + 0.22 * pulse + hit})`);
        g.addColorStop(1, 'rgba(255,190,80,0)');
        ctx.fillStyle = g;
        ctx.fillRect(b.x * SCALE - 24, b.y * SCALE - 24, 48, 48);
      });
      ctx.restore();
      state.runner.snow.forEach((f) => {
        if (state.runner.isPlaying) {
          f.y = 58 + ((f.y - 58 + f.vy * dt) % 58);
          f.x = 31 + ((f.x - 31 + (Math.sin(t * 1.3 + f.ph) * 3 - 2.2) * dt + 77) % 77);
        }
        if (f.x > 34 && f.x < 76 && f.y > 92 && f.y < 146) return;
        setLogicalPixel(ctx, f.x, f.y, '#f0f6ff', 0.78);
      });
      state.runner.embers.forEach((e, i) => {
        if (state.runner.isPlaying) e.age = (e.age + 0.55 * dt) % 1;
        setLogicalPixel(ctx, 159 + e.off + Math.sin(t * 4.5 + i) * 2.2, 133 - e.age * 26, '#ffcc6c', Math.sin(e.age * Math.PI) * 0.85);
      });
      for (let i = 0; i < 8; i++) {
        const age = (t * 0.35 + i / 8) % 1;
        setLogicalPixel(ctx, 85 + Math.sin(t * 2.6 + i * 1.4) * (1.5 + age * 2.8) + age * 3.5, 138 - age * 22, '#e8eaf2', Math.sin(age * Math.PI) * 0.45);
      }
      updateStatusLabels(`* ${state.runner.snow.length + state.runner.embers.length} partículas | hogar`, 'warm_hearth_glow()');
    } else if (sid === 'cabana_voxel') {
      const flick = 0.72 + 0.16 * Math.sin(t * 6.5) + 0.12 * Math.sin(t * 14.2);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      [[100, 73, 56, '255,232,138'], [148, 136, 108, '255,154,58']].forEach(([cx, cy, rad, rgb]) => {
        const g = ctx.createRadialGradient(cx * SCALE, cy * SCALE, 4, cx * SCALE, cy * SCALE, rad);
        g.addColorStop(0, `rgba(${rgb}, ${0.18 * flick + 0.28 * pulse})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = g;
        ctx.fillRect(cx * SCALE - rad, cy * SCALE - rad, rad * 2, rad * 2);
      });
      state.runner.bulbs.forEach((b) => {
        const hit = b.group === stepIdx % state.runner.bulbs.length ? 0.18 : 0;
        const g = ctx.createRadialGradient(b.x * SCALE, b.y * SCALE, 2, b.x * SCALE, b.y * SCALE, b.rad * 2.2);
        g.addColorStop(0, `rgba(255, 198, 108, ${0.14 * flick + 0.18 * pulse + hit})`);
        g.addColorStop(1, 'rgba(255,180,80,0)');
        ctx.fillStyle = g;
        ctx.fillRect(b.x * SCALE - b.rad * 2.2, b.y * SCALE - b.rad * 2.2, b.rad * 4.4, b.rad * 4.4);
      });
      ctx.restore();
      state.runner.snow.forEach((f) => {
        if (state.runner.isPlaying) {
          f.y = 66 + ((f.y - 66 + f.vy * dt) % 52);
          f.x = 22 + ((f.x - 22 + (Math.sin(t * 1.4 + f.ph) * 2.5 - 2) * dt + 56) % 56);
        }
        if (!(f.x >= 45 && f.x <= 48) && !(f.x >= 62 && f.x <= 65) && !(f.y >= 88 && f.y <= 91)) setLogicalPixel(ctx, f.x, f.y, '#e4eeff', 0.7);
      });
      state.runner.sparkles.forEach((sp) => {
        const g = 0.5 + 0.5 * Math.sin(t * 3.4 + sp.ph);
        if (g > 0.72) setLogicalPixel(ctx, sp.x, sp.y, '#fff0b6', ((g - 0.72) / 0.28) * (0.55 + 0.45 * pulse));
      });
      updateStatusLabels(`* ${state.runner.snow.length + state.runner.sparkles.length} partículas | voxel`, 'pulse_voxel_lanterns()');
    } else if (sid === 'atardecer_carmesi') {
      const breath = 0.72 + 0.28 * Math.sin(t * 1.4);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sg = ctx.createRadialGradient(114 * SCALE, 97 * SCALE, 18, 114 * SCALE, 97 * SCALE, 165);
      sg.addColorStop(0, `rgba(255, 168, 72, ${0.12 * breath + 0.16 * pulse})`);
      sg.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(45 * SCALE, 40 * SCALE, 135 * SCALE, 135 * SCALE);
      const tsg = ctx.createRadialGradient(24 * SCALE, 89 * SCALE, 2, 24 * SCALE, 89 * SCALE, 44);
      tsg.addColorStop(0, `rgba(255, 232, 128, ${0.22 + 0.34 * pulse})`);
      tsg.addColorStop(1, 'rgba(255,200,80,0)');
      ctx.fillStyle = tsg;
      ctx.fillRect(0, 65 * SCALE, 60 * SCALE, 60 * SCALE);
      ctx.restore();
      state.runner.bulbs.forEach((b) => {
        const hit = b.group === stepIdx % state.runner.bulbs.length ? 0.38 : 0;
        const a = Math.min(1, 0.38 + 0.35 * (0.5 + 0.5 * Math.sin(t * 4.2 + b.group)) + 0.3 * pulse + hit);
        setLogicalPixel(ctx, b.x, b.y, b.color, a);
      });
      state.runner.snow.forEach((f) => {
        if (state.runner.isPlaying) {
          f.y = 40 + ((f.y - 40 + f.vy * dt) % 134);
          f.x = (f.x + (Math.sin(t * 1.4 + f.ph) * 3.2 - 1.5) * dt + GRID_W) % GRID_W;
        }
        setLogicalPixel(ctx, f.x, f.y, '#ffeef0', 0.85);
        if (f.plus) {
          [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([dx, dy]) => {
            if (f.y + dy >= 40 && f.y + dy < 175) setLogicalPixel(ctx, f.x + dx, f.y + dy, '#ffeef0', 0.48);
          });
        }
      });
      updateStatusLabels(`* ${state.runner.snow.length} copos | atardecer`, 'pulse_voxel_sun()');
    } else if (sid === 'gato_luna') {
      const breath = 0.72 + 0.28 * Math.sin(t * 1.35);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const mg = ctx.createRadialGradient(75 * SCALE, 88 * SCALE, 44 * SCALE, 75 * SCALE, 88 * SCALE, 78 * SCALE);
      mg.addColorStop(0, 'rgba(255,224,158,0)');
      mg.addColorStop(0.45, `rgba(255, 224, 158, ${0.12 * breath + 0.16 * pulse})`);
      mg.addColorStop(1, 'rgba(255,224,158,0)');
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, W, 160 * SCALE);
      ctx.restore();

      state.runner.sparkles.forEach((sp) => {
        if (state.runner.isPlaying) sp.x = (sp.x + sp.vx * dt + GRID_W) % GRID_W;
        if (sp.x > 62 && sp.x < 120 && sp.y > 88 && sp.y < 156) return;
        const tw = 0.2 + 0.8 * (0.5 + 0.5 * Math.sin(t * 2.6 + sp.phase));
        setLogicalPixel(ctx, sp.x, sp.y, sp.warm ? '#ffeeba' : '#dae8ff', tw * (0.65 + 0.35 * pulse));
      });
      updateStatusLabels(`✦ ${state.runner.sparkles.length} destellos | luna llena`, 'glow_harvest_moon()');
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
      medieval_synthwave: 'Medieval Dark Synthwave Rock (73601308314044)',
      medieval_metal: 'Medieval Dark Metal (76468025491129)',
      medieval_fantasy: 'Medieval Fantasy Theme (5798034500)',
      dark_fantasy_ost: 'Dark Fantasy Soundtrack (135609653444873)',
      hide_slowed_piano: 'Dark Fantasy "Hide" Slowed Piano (123584554132464)',
      dark_fantasy_classic: 'Dark Fantasy Clásico (1837286563)',
      medieval_castle: 'Medieval Castle (1839906422)',
      dramatic_epic: 'Dramatic Epic Theme (1836103901)',
      medieval_villain: 'Medieval Fantasy Villain (1836102324)',
      horror_pantomime: 'Horror Pantomime (1836272467)',
      terror_abismo: 'Terror del Abismo (Dron + Tritono)',
      susurro_espectral: 'Susurro Espectral (Caja Musical Terror)',
      elegia_caballero: 'Elegía del Caballero (Laúd Medieval)',
      hogar_navidad: 'Hogar de Navidad (Piano Cálido)',
      voxel_navidad: 'Voxel Navideño (Piano Ambiental)',
      atardecer_pixel: 'Atardecer Pixel (Synthwave)',
      requiem_carmesi: 'Réquiem Carmesí (Órgano Gótico)',
      llama_espectral: 'Llama Espectral (Clavecín Oscuro)',
      catedral_nocturna: 'Catedral Nocturna (Campanadas)',
      nocturno_lunar: 'Nocturno Lunar (Arpa Nocturna)',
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
      const tag = (e.target?.tagName || '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select';
      const runnerOpen = !document.getElementById('runnerModal')?.classList.contains('hidden');
      const createOpen = !document.getElementById('createModal')?.classList.contains('hidden');

      if (e.key === 'Escape') {
        if (createOpen) closeCreateModal();
        else if (runnerOpen && !document.fullscreenElement) closeRunner();
        else if (typing && tag === 'input') {
          e.target.blur();
        }
        return;
      }

      if (typing || createOpen) return;

      if (e.key === '/' && !runnerOpen) {
        e.preventDefault();
        document.getElementById('searchInput')?.focus();
      } else if (runnerOpen) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          navigateRunner(1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          navigateRunner(-1);
        } else if (e.key === ' ') {
          e.preventDefault();
          togglePlayPause();
        } else if (e.key.toLowerCase() === 'm') {
          toggleMusicMute();
        } else if (e.key.toLowerCase() === 'f') {
          toggleFullscreenRunner();
        }
      }
    });

    // Swipe horizontal táctil en móvil para cambiar de obra dentro del visor
    let touchStartX = null;
    let touchStartY = null;
    const stageEl = document.getElementById('crtStageContainer');
    stageEl?.addEventListener('touchstart', (e) => {
      const t = e.changedTouches?.[0];
      if (!t) return;
      touchStartX = t.clientX;
      touchStartY = t.clientY;
    }, { passive: true });
    stageEl?.addEventListener('touchend', (e) => {
      if (touchStartX === null || touchStartY === null) return;
      const t = e.changedTouches?.[0];
      if (!t) return;
      const dx = t.clientX - touchStartX;
      const dy = t.clientY - touchStartY;
      touchStartX = null;
      touchStartY = null;
      if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        navigateRunner(dx < 0 ? 1 : -1);
      }
    }, { passive: true });

    // Botón flotante Volver Arriba
    const topBtn = document.getElementById('backToTopBtn');
    window.addEventListener('scroll', () => {
      if (!topBtn) return;
      topBtn.classList.toggle('hidden', window.scrollY < 380);
    }, { passive: true });
  });

  window.PyArt = {
    setTheme,
    cycleTheme,
    toggleCRT,
    toggleMobileMenu,
    toggleTagDrawer,
    toggleGridDensity,
    openRandomArtwork,
    navigateRunner,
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
