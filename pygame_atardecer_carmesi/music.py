# -*- coding: utf-8 -*-
"""
music.py :: Atardecer Pixel (Synthwave / Chiptune Melódico en Re Mayor / Si Menor)
"""
import numpy as np
import pygame

NOTE_FREQS = {
    "B2": 123.47, "D3": 146.83, "F#3": 185.00, "G3": 196.00, "A3": 220.00, "B3": 246.94,
    "C#4": 277.18, "D4": 293.66, "E4": 329.63, "F#4": 369.99, "G4": 392.00, "A4": 440.00, "B4": 493.88,
    "C#5": 554.37, "D5": 587.33, "E5": 659.25, "F#5": 739.99, "G5": 783.99, "A5": 880.00,
}

# Arpegio synthwave cálido/nostálgico
SUNSET_SCORE = [
    ("F#5", ("B2", "F#3", "D4"), 0.34), ("D5", None, 0.34), ("B4", None, 0.34), ("D5", None, 0.34),
    ("E5", ("G3", "B3", "D4"), 0.34), ("B4", None, 0.34), ("G4", None, 0.34), ("B4", None, 0.34),
    ("D5", ("D3", "A3", "F#4"), 0.34), ("A4", None, 0.34), ("F#4", None, 0.34), ("A4", None, 0.34),
    ("E5", ("A3", "E4", "C#4"), 0.34), ("C#5", None, 0.34), ("A4", None, 0.34), ("E5", None, 0.34),
    ("F#5", ("B2", "F#3", "D4"), 0.56), ("E5", None, 0.34), ("D5", ("G3", "D4"), 0.56),
    ("C#5", ("A3", "E4"), 0.56), ("B4", ("B2", "F#3", "D4"), 0.96),
]


class SunsetSynthEngine:
    """Sintetizador chiptune/synthwave suave con bajos cálidos."""

    def __init__(self, sample_rate: int = 44100):
        self.sample_rate = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.46
        self._note_cache = {}
        self._chord_cache = {}
        self.step_index = 0
        self.step_timer = 0.0
        self.current_note = "F#5"
        self.note_pulse = 1.0
        self.chord_glow = 0.5

        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(frequency=self.sample_rate, size=-16, channels=2, buffer=1024)
            self.available = True
            self._prebuild_audio()
        except pygame.error:
            self.available = False

    def _synth_wave(self, freq: float, dur: float, is_bass: bool = False) -> pygame.mixer.Sound:
        total = max(0.7, dur + 0.65)
        n = int(self.sample_rate * total)
        t = np.linspace(0.0, total, n, endpoint=False, dtype=np.float32)
        if is_bass:
            wave = 0.60 * np.sin(2.0 * np.pi * freq * t) + 0.28 * np.sin(4.0 * np.pi * freq * t)
            env = np.minimum(t / 0.02, 1.0) * np.exp(-t * 2.0)
            amp = 0.14
        else:
            wave = 0.55 * np.sign(np.sin(2.0 * np.pi * freq * t)) * 0.25 + 0.70 * np.sin(2.0 * np.pi * freq * t)
            env = np.minimum(t / 0.01, 1.0) * np.exp(-t * 2.8)
            amp = 0.24
        mono = wave * env * amp
        stereo = np.stack([mono, mono], axis=1)
        return pygame.sndarray.make_sound(np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16))

    def _prebuild_audio(self):
        for name, chord, dur in SUNSET_SCORE:
            if name and name not in self._note_cache:
                self._note_cache[name] = self._synth_wave(NOTE_FREQS[name], dur, False)
            if chord:
                for cn in chord:
                    if cn not in self._chord_cache:
                        self._chord_cache[cn] = self._synth_wave(NOTE_FREQS[cn], dur, True)

    def toggle_mute(self):
        self.muted = not self.muted

    def update(self, dt: float) -> dict:
        self.note_pulse = max(0.0, self.note_pulse - dt * 2.5)
        self.chord_glow = 0.5 + 0.5 * float(np.sin(self.step_index * 0.75))
        self.step_timer -= dt
        if self.step_timer <= 0.0:
            note, chord, dur = SUNSET_SCORE[self.step_index % len(SUNSET_SCORE)]
            self.step_index = (self.step_index + 1) % len(SUNSET_SCORE)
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
