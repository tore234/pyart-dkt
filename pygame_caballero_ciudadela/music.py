# -*- coding: utf-8 -*-
"""
music.py :: Elegía del Caballero (Laúd Medieval + Pedal Grave en Mi Menor)
"""
import numpy as np
import pygame

NOTE_FREQS = {
    "E2": 82.41, "G2": 98.00, "A2": 110.00, "B2": 123.47, "C3": 130.81, "D3": 146.83,
    "E3": 164.81, "F#3": 185.00, "G3": 196.00, "A3": 220.00, "B3": 246.94,
    "C4": 261.63, "D4": 293.66, "E4": 329.63, "F#4": 369.99, "G4": 392.00, "A4": 440.00, "B4": 493.88,
}

ELEGY_SCORE = [
    ("E4", ("E2", "B2", "G3"), 0.78), ("D4", None, 0.46), ("C4", ("C3", "G3", "E3"), 0.78),
    ("B3", ("B2", "F#3", "D3"), 0.92), ("G4", ("G2", "D3", "B3"), 0.72), ("F#4", None, 0.46),
    ("E4", ("E2", "B2", "G3"), 0.92), ("D4", ("D3", "A3", "F#3"), 0.72), ("C4", ("C3", "G3", "E3"), 0.78),
    ("A3", ("A2", "E3", "C3"), 0.85), ("B3", ("B2", "F#3", "D3"), 0.96),
    ("E4", ("E2", "B2", "G3"), 0.68), ("F#4", None, 0.44), ("G4", None, 0.68),
    ("A4", ("A2", "E3", "C3"), 0.78), ("G4", None, 0.44), ("F#4", ("D3", "A3", "F#3"), 0.78),
    ("E4", ("E2", "B2", "E3"), 1.38),
]


class KnightElegyEngine:
    """Laúd / arpa medieval solemne con pedal de cuerdas graves en NumPy."""

    def __init__(self, sample_rate: int = 44100):
        self.sample_rate = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.50
        self._note_cache = {}
        self._chord_cache = {}
        self.step_index = 0
        self.step_timer = 0.0
        self.current_note = "E4"
        self.note_pulse = 1.0
        self.chord_glow = 0.5

        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(frequency=self.sample_rate, size=-16, channels=2, buffer=1024)
            self.available = True
            self._prebuild_audio()
        except pygame.error:
            self.available = False

    def _synth_lute(self, freq: float, dur: float, is_drone: bool = False) -> pygame.mixer.Sound:
        total = max(0.95, dur + 1.05)
        n = int(self.sample_rate * total)
        t = np.linspace(0.0, total, n, endpoint=False, dtype=np.float32)
        if is_drone:
            wave = 0.65 * np.sin(2.0 * np.pi * freq * t) + 0.25 * np.sin(4.0 * np.pi * freq * t)
            env = np.minimum(t / 0.14, 1.0) * np.exp(-t * 1.15)
            amp = 0.14
        else:
            wave = (
                0.55 * np.sin(2.0 * np.pi * freq * t)
                + 0.28 * np.sin(4.0 * np.pi * freq * t) * np.exp(-t * 2.2)
                + 0.14 * np.sin(6.0 * np.pi * freq * t) * np.exp(-t * 4.5)
            )
            env = np.minimum(t / 0.014, 1.0) * np.exp(-t * 1.95)
            amp = 0.28
        mono = wave * env * amp
        stereo = np.stack([mono, mono], axis=1)
        return pygame.sndarray.make_sound(np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16))

    def _prebuild_audio(self):
        for name, chord, dur in ELEGY_SCORE:
            if name and name not in self._note_cache:
                self._note_cache[name] = self._synth_lute(NOTE_FREQS[name], dur, False)
            if chord:
                for cn in chord:
                    if cn not in self._chord_cache:
                        self._chord_cache[cn] = self._synth_lute(NOTE_FREQS[cn], dur, True)

    def toggle_mute(self):
        self.muted = not self.muted

    def update(self, dt: float) -> dict:
        self.note_pulse = max(0.0, self.note_pulse - dt * 1.7)
        self.chord_glow = 0.5 + 0.5 * float(np.sin(self.step_index * 0.6))
        self.step_timer -= dt
        if self.step_timer <= 0.0:
            note, chord, dur = ELEGY_SCORE[self.step_index % len(ELEGY_SCORE)]
            self.step_index = (self.step_index + 1) % len(ELEGY_SCORE)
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
                        cs.set_volume(self.volume * 0.50)
                        cs.play()
        return {"note": self.current_note, "pulse": self.note_pulse, "warmth": self.chord_glow, "step": self.step_index, "muted": self.muted}
