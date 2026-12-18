# -*- coding: utf-8 -*-
"""
music.py :: Llama Espectral (Clavecín / Dungeon Synth Helado en Mi Frigio)
"""
import numpy as np
import pygame

NOTE_FREQS = {
    "E2": 82.41, "F2": 87.31, "G2": 98.00, "A2": 110.00, "B2": 123.47,
    "E3": 164.81, "F3": 174.61, "G3": 196.00, "A3": 220.00, "B3": 246.94,
    "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "A4": 440.00, "B4": 493.88,
    "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99,
}

# Arpegios góticos en Mi frigio / menor (estética dungeon synth / castillo helado)
LICH_SCORE = [
    ("E5", ("E2", "B2", "G3"), 0.36), ("B4", None, 0.36), ("C5", None, 0.36), ("B4", None, 0.36),
    ("F5", ("F2", "C4", "A3"), 0.36), ("E5", None, 0.36), ("D5", None, 0.36), ("C5", None, 0.36),
    ("B4", ("E2", "B2", "E3"), 0.54), ("G4", None, 0.36), ("A4", None, 0.36), ("B4", None, 0.54),
    ("C5", ("A2", "E3", "A3"), 0.36), ("B4", None, 0.36), ("A4", None, 0.36), ("G4", None, 0.36),
    ("F4", ("F2", "A2", "F3"), 0.54), ("E4", ("E2", "B2", "G3"), 0.54), ("B4", None, 0.54),
    ("E5", ("E2", "G3", "B3"), 0.42), ("F5", None, 0.28), ("E5", None, 0.42), ("D5", ("G2", "B2", "D4"), 0.42),
    ("C5", ("A2", "E3", "C4"), 0.42), ("B4", ("B2", "F3", "D4"), 0.42), ("E5", ("E2", "B2", "E3"), 1.05),
]


class SpectralMusicEngine:
    """Clavecín cristalino + pad frío en NumPy."""

    def __init__(self, sample_rate: int = 44100):
        self.sample_rate = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.48
        self._note_cache = {}
        self._chord_cache = {}
        self.step_index = 0
        self.step_timer = 0.0
        self.current_note = "E5"
        self.note_pulse = 1.0
        self.chord_glow = 0.5

        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(frequency=self.sample_rate, size=-16, channels=2, buffer=1024)
            self.available = True
            self._prebuild_audio()
        except pygame.error:
            self.available = False

    def _synth_harpsichord(self, freq: float, dur: float, is_pad: bool = False) -> pygame.mixer.Sound:
        total = max(0.75, dur + 0.70)
        n = int(self.sample_rate * total)
        t = np.linspace(0.0, total, n, endpoint=False, dtype=np.float32)
        if is_pad:
            wave = 0.60 * np.sin(2.0 * np.pi * freq * t) + 0.30 * np.sin(2.0 * np.pi * freq * 1.004 * t)
            env = np.minimum(t / 0.14, 1.0) * np.exp(-t * 1.6)
            amp = 0.12
        else:
            wave = (
                0.45 * np.sin(2.0 * np.pi * freq * t)
                + 0.32 * np.sin(4.0 * np.pi * freq * t) * np.exp(-t * 2.5)
                + 0.18 * np.sin(6.0 * np.pi * freq * t) * np.exp(-t * 4.5)
            )
            env = np.minimum(t / 0.008, 1.0) * np.exp(-t * 3.1)
            amp = 0.28

        mono = wave * env * amp
        stereo = np.stack([mono, mono], axis=1)
        return pygame.sndarray.make_sound(np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16))

    def _prebuild_audio(self):
        for name, chord, dur in LICH_SCORE:
            if name and name not in self._note_cache:
                self._note_cache[name] = self._synth_harpsichord(NOTE_FREQS[name], dur, False)
            if chord:
                for cn in chord:
                    if cn not in self._chord_cache:
                        self._chord_cache[cn] = self._synth_harpsichord(NOTE_FREQS[cn], dur, True)

    def toggle_mute(self):
        self.muted = not self.muted

    def update(self, dt: float) -> dict:
        self.note_pulse = max(0.0, self.note_pulse - dt * 2.6)
        self.chord_glow = 0.5 + 0.5 * float(np.cos(self.step_index * 0.65))
        self.step_timer -= dt
        if self.step_timer <= 0.0:
            note, chord, dur = LICH_SCORE[self.step_index % len(LICH_SCORE)]
            self.step_index = (self.step_index + 1) % len(LICH_SCORE)
            self.step_timer = dur
            self.current_note = note or self.current_note
            self.note_pulse = 1.0
            if self.available and not self.muted:
                if note in self._note_cache:
                    s = self._note_cache[note]
                    s.set_volume(self.volume)
                    s.play()
                if chord:
                    for cn in chord:
                        cs = self._chord_cache[cn]
                        cs.set_volume(self.volume * 0.5)
                        cs.play()
        return {
            "note": self.current_note,
            "pulse": self.note_pulse,
            "warmth": self.chord_glow,
            "step": self.step_index,
            "muted": self.muted,
        }
