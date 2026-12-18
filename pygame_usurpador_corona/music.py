# -*- coding: utf-8 -*-
"""
music.py :: Terror del Abismo (Dron Subgrave + Campanas Disonantes con Tritono)
"""
import numpy as np
import pygame

NOTE_FREQS = {
    "C2": 65.41, "C#2": 69.30, "D2": 73.42, "G#2": 103.83, "A2": 110.00,
    "C3": 130.81, "C#3": 138.59, "D3": 146.83, "G#3": 207.65,
    "D4": 293.66, "D#4": 311.13, "G4": 392.00, "G#4": 415.30, "A4": 440.00,
    "C#5": 554.37, "D5": 587.33,
}

# Tritono / segunda menor ominosa (estilo horror gótico industrial)
ABYSS_SCORE = [
    ("D4", ("D2", "G#2"), 1.25), ("D#4", ("C#2", "G#2"), 0.85), ("G#4", ("D2", "C3"), 1.15),
    ("G4", ("C2", "G#2"), 0.95), ("C#5", ("C#2", "G#2"), 1.10), ("D5", ("D2", "A2"), 1.35),
    ("G#4", ("D2", "G#2"), 1.05), ("D#4", ("C#2", "C#3"), 0.90), ("D4", ("D2", "D3"), 1.55),
]


class AbyssTerrorMusicEngine:
    """Dron subgrave saturado + campanas metálicas inarmónicas de terror."""

    def __init__(self, sample_rate: int = 44100):
        self.sample_rate = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.50
        self._note_cache = {}
        self._drone_cache = {}
        self.step_index = 0
        self.step_timer = 0.0
        self.current_note = "D4"
        self.note_pulse = 1.0
        self.chord_glow = 0.5

        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(frequency=self.sample_rate, size=-16, channels=2, buffer=1024)
            self.available = True
            self._prebuild_audio()
        except pygame.error:
            self.available = False

    def _synth_horror(self, freq: float, dur: float, is_drone: bool = False) -> pygame.mixer.Sound:
        total = max(1.4, dur + 1.45)
        n = int(self.sample_rate * total)
        t = np.linspace(0.0, total, n, endpoint=False, dtype=np.float32)
        if is_drone:
            wobble = 1.0 + 0.008 * np.sin(2.0 * np.pi * 0.45 * t)
            ph = 2.0 * np.pi * freq * np.cumsum(wobble) / self.sample_rate
            wave = 0.65 * np.sin(ph) + 0.35 * np.tanh(1.8 * np.sin(ph * 1.414))
            env = np.minimum(t / 0.25, 1.0) * np.exp(-t * 0.72)
            amp = 0.16
        else:
            # Campana disonante con parciales metálicos 1.0 / 2.13 / 2.76
            wave = (
                0.50 * np.sin(2.0 * np.pi * freq * t)
                + 0.26 * np.sin(2.0 * np.pi * freq * 2.13 * t) * np.exp(-t * 1.5)
                + 0.18 * np.sin(2.0 * np.pi * freq * 2.76 * t) * np.exp(-t * 2.2)
            )
            env = np.minimum(t / 0.015, 1.0) * np.exp(-t * 1.05)
            amp = 0.24
        mono = np.tanh(wave * env * 1.2) * amp
        stereo = np.stack([mono, mono], axis=1)
        return pygame.sndarray.make_sound(np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16))

    def _prebuild_audio(self):
        for name, chord, dur in ABYSS_SCORE:
            if name and name not in self._note_cache:
                self._note_cache[name] = self._synth_horror(NOTE_FREQS[name], dur, False)
            if chord:
                for cn in chord:
                    if cn not in self._drone_cache:
                        self._drone_cache[cn] = self._synth_horror(NOTE_FREQS[cn], dur, True)

    def toggle_mute(self):
        self.muted = not self.muted

    def update(self, dt: float) -> dict:
        self.note_pulse = max(0.0, self.note_pulse - dt * 1.35)
        self.chord_glow = 0.5 + 0.5 * float(np.sin(self.step_index * 0.9))
        self.step_timer -= dt
        if self.step_timer <= 0.0:
            note, chord, dur = ABYSS_SCORE[self.step_index % len(ABYSS_SCORE)]
            self.step_index = (self.step_index + 1) % len(ABYSS_SCORE)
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
                        cs = self._drone_cache[cn]
                        cs.set_volume(self.volume * 0.55)
                        cs.play()
        return {"note": self.current_note, "pulse": self.note_pulse, "warmth": self.chord_glow, "step": self.step_index, "muted": self.muted}
