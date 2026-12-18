# -*- coding: utf-8 -*-
"""
music.py :: Hogar de Navidad (Piano Rhodes / Caja Musical Cálida en Fa Mayor + Chimenea)
"""
import numpy as np
import pygame

NOTE_FREQS = {
    "F3": 174.61, "G3": 196.00, "A3": 220.00, "A#3": 233.08, "C4": 261.63, "D4": 293.66, "E4": 329.63,
    "F4": 349.23, "G4": 392.00, "A4": 440.00, "A#4": 466.16, "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46,
}

# Noche de Paz / arrullo acogedor en Fa mayor
HEARTH_SCORE = [
    ("C5", ("F3", "A3", "C4"), 0.56), ("D5", None, 0.28), ("C5", None, 0.48), ("A4", None, 0.92),
    ("C5", ("F3", "A3", "C4"), 0.56), ("D5", None, 0.28), ("C5", None, 0.48), ("A4", None, 0.92),
    ("F5", ("A#3", "D4", "F4"), 0.78), ("F5", None, 0.44), ("D5", None, 0.92),
    ("E5", ("C4", "E4", "G4"), 0.78), ("E5", None, 0.44), ("C5", None, 0.92),
    ("D5", ("A#3", "D4", "F4"), 0.62), ("D5", None, 0.42), ("F5", None, 0.52), ("E5", None, 0.30), ("D5", None, 0.42),
    ("C5", ("F3", "A3", "C4"), 0.58), ("D5", None, 0.28), ("C5", None, 0.46), ("A4", None, 0.96),
    ("E5", ("C4", "E4", "G4"), 0.64), ("C5", None, 0.42), ("A4", ("F3", "A3", "C4"), 0.64), ("F4", ("F3", "C4", "F4"), 1.25),
]


class HearthMusicEngine:
    """Piano cálido lo-fi navideño con armónicos suaves."""

    def __init__(self, sample_rate: int = 44100):
        self.sample_rate = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.50
        self._note_cache = {}
        self._chord_cache = {}
        self.step_index = 0
        self.step_timer = 0.0
        self.current_note = "C5"
        self.note_pulse = 1.0
        self.chord_glow = 0.5

        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(frequency=self.sample_rate, size=-16, channels=2, buffer=1024)
            self.available = True
            self._prebuild_audio()
        except pygame.error:
            self.available = False

    def _synth_rhodes(self, freq: float, dur: float, is_chord: bool = False) -> pygame.mixer.Sound:
        total = max(0.85, dur + 0.95)
        n = int(self.sample_rate * total)
        t = np.linspace(0.0, total, n, endpoint=False, dtype=np.float32)
        if is_chord:
            wave = 0.65 * np.sin(2.0 * np.pi * freq * t) + 0.22 * np.sin(4.0 * np.pi * freq * t)
            env = np.minimum(t / 0.05, 1.0) * np.exp(-t * 1.6)
            amp = 0.13
        else:
            wave = 0.72 * np.sin(2.0 * np.pi * freq * t) + 0.22 * np.sin(4.0 * np.pi * freq * t) * np.exp(-t * 2.8)
            env = np.minimum(t / 0.015, 1.0) * np.exp(-t * 1.95)
            amp = 0.28
        mono = wave * env * amp
        stereo = np.stack([mono, mono], axis=1)
        return pygame.sndarray.make_sound(np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16))

    def _prebuild_audio(self):
        for name, chord, dur in HEARTH_SCORE:
            if name and name not in self._note_cache:
                self._note_cache[name] = self._synth_rhodes(NOTE_FREQS[name], dur, False)
            if chord:
                for cn in chord:
                    if cn not in self._chord_cache:
                        self._chord_cache[cn] = self._synth_rhodes(NOTE_FREQS[cn], dur, True)

    def toggle_mute(self):
        self.muted = not self.muted

    def update(self, dt: float) -> dict:
        self.note_pulse = max(0.0, self.note_pulse - dt * 1.8)
        self.chord_glow = 0.5 + 0.5 * float(np.sin(self.step_index * 0.6))
        self.step_timer -= dt
        if self.step_timer <= 0.0:
            note, chord, dur = HEARTH_SCORE[self.step_index % len(HEARTH_SCORE)]
            self.step_index = (self.step_index + 1) % len(HEARTH_SCORE)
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
                        cs.set_volume(self.volume * 0.48)
                        cs.play()
        return {"note": self.current_note, "pulse": self.note_pulse, "warmth": self.chord_glow, "step": self.step_index, "muted": self.muted}
