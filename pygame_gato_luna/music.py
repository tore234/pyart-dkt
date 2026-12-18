# -*- coding: utf-8 -*-
"""
music.py :: Nocturno Lunar (Caja Musical Gótica + Arpa Nocturna en La Menor)
"""
import numpy as np
import pygame

NOTE_FREQS = {
    "A2": 110.00, "E3": 164.81, "F3": 174.61, "G3": 196.00, "G#3": 207.65,
    "A3": 220.00, "B3": 246.94, "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "G#4": 415.30,
    "A4": 440.00, "B4": 493.88, "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.00,
}

# Nocturno en La menor (arpa y caja musical melancólica)
LUNAR_SCORE = [
    ("E5", ("A2", "E3", "C4"), 0.52), ("C5", None, 0.52), ("B4", ("E3", "G#3", "B3"), 0.52), ("A4", None, 0.52),
    ("C5", ("F3", "A3", "C4"), 0.52), ("A4", None, 0.52), ("G4", ("G3", "B3", "D4"), 0.52), ("E4", None, 0.52),
    ("F5", ("F3", "A3", "C4"), 0.52), ("E5", ("A2", "E3", "C4"), 0.52), ("D5", ("G3", "B3", "D4"), 0.52), ("C5", None, 0.52),
    ("B4", ("E3", "G#3", "B3"), 1.04), ("E4", None, 0.52), ("G#4", None, 0.52),
    ("A5", ("A2", "E3", "C4"), 0.52), ("G5", None, 0.52), ("F5", ("F3", "A3", "C4"), 0.52), ("E5", None, 0.52),
    ("D5", ("G3", "B3", "D4"), 0.52), ("C5", ("A2", "E3", "A3"), 0.52), ("B4", ("E3", "G#3", "B3"), 0.52),
    ("A4", ("A2", "E3", "C4"), 1.35),
]


class LunarMusicEngine:
    """Caja musical melancólica + arpa nocturna en NumPy."""

    def __init__(self, sample_rate: int = 44100):
        self.sample_rate = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.50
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

    def _synth_musicbox(self, freq: float, dur: float, is_harp: bool = False) -> pygame.mixer.Sound:
        total = max(0.85, dur + 0.95)
        n = int(self.sample_rate * total)
        t = np.linspace(0.0, total, n, endpoint=False, dtype=np.float32)
        if is_harp:
            wave = 0.65 * np.sin(2.0 * np.pi * freq * t) + 0.25 * np.sin(4.0 * np.pi * freq * t) * np.exp(-t * 2.2)
            env = np.minimum(t / 0.025, 1.0) * np.exp(-t * 1.9)
            amp = 0.14
        else:
            wave = 0.68 * np.sin(2.0 * np.pi * freq * t) + 0.22 * np.sin(6.0 * np.pi * freq * t) * np.exp(-t * 5.0)
            env = np.minimum(t / 0.008, 1.0) * np.exp(-t * 2.3)
            amp = 0.28
        mono = wave * env * amp
        stereo = np.stack([mono, mono], axis=1)
        return pygame.sndarray.make_sound(np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16))

    def _prebuild_audio(self):
        for name, chord, dur in LUNAR_SCORE:
            if name and name not in self._note_cache:
                self._note_cache[name] = self._synth_musicbox(NOTE_FREQS[name], dur, False)
            if chord:
                for cn in chord:
                    if cn not in self._chord_cache:
                        self._chord_cache[cn] = self._synth_musicbox(NOTE_FREQS[cn], dur, True)

    def toggle_mute(self):
        self.muted = not self.muted

    def update(self, dt: float) -> dict:
        self.note_pulse = max(0.0, self.note_pulse - dt * 1.8)
        self.chord_glow = 0.5 + 0.5 * float(np.cos(self.step_index * 0.55))
        self.step_timer -= dt
        if self.step_timer <= 0.0:
            note, chord, dur = LUNAR_SCORE[self.step_index % len(LUNAR_SCORE)]
            self.step_index = (self.step_index + 1) % len(LUNAR_SCORE)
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
        return {
            "note": self.current_note,
            "pulse": self.note_pulse,
            "warmth": self.chord_glow,
            "step": self.step_index,
            "muted": self.muted,
        }
