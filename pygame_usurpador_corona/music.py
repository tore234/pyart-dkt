# -*- coding: utf-8 -*-
"""
music.py :: Dramatic Epic Theme (1836103901) (Síntesis NumPy + pygame.mixer)
"""
import numpy as np
import pygame

NOTE_FREQS = {
    "C2": 65.41, "C#2": 69.30, "D2": 73.42, "D#2": 77.78, "E2": 82.41, "F2": 87.31, "F#2": 92.50, "G2": 98.00, "G#2": 103.83, "A2": 110.00, "B2": 123.47,
    "C3": 130.81, "C#3": 138.59, "D3": 146.83, "D#3": 155.56, "E3": 164.81, "F3": 174.61, "F#3": 185.00, "G3": 196.00, "G#3": 207.65, "A3": 220.00, "B3": 246.94,
    "C4": 261.63, "C#4": 277.18, "D4": 293.66, "D#4": 311.13, "E4": 329.63, "F4": 349.23, "F#4": 369.99, "G4": 392.00, "G#4": 415.30, "A4": 440.00, "B4": 493.88,
    "C5": 523.25, "C#5": 554.37, "D5": 587.33, "D#5": 622.25, "E5": 659.25, "F5": 698.46, "F#5": 739.99, "G5": 783.99,
}

SCORE = [('E4', ('E2', 'B2'), 0.34), ('E4', ('E2',), 0.34), ('G4', ('G2', 'D3'), 0.34), ('A4', ('A2', 'E3'), 0.52), ('B4', ('B2', 'F#3'), 0.68), ('C5', ('C3',), 0.34), ('B4', ('B2',), 0.34), ('A4', ('A2',), 0.52), ('G4', ('G2',), 0.34), ('F#4', ('D2',), 0.34), ('E4', ('E2', 'B2'), 0.68), ('B4', ('B2',), 0.34), ('E5', ('E3',), 0.68), ('D5', ('D3',), 0.34), ('C5', ('C3',), 0.34), ('B4', ('B2',), 0.68), ('A4', ('A2',), 0.34), ('G4', ('G2',), 0.34), ('F#4', ('D2',), 0.34), ('E4', ('E2', 'B2'), 1.05)]
TIMBRE = 'heavy'


class AbyssTerrorMusicEngine:
    def __init__(self, sample_rate: int = 44100):
        self.sample_rate = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.48
        self._note_cache = {}
        self._chord_cache = {}
        self.step_index = 0
        self.step_timer = 0.0
        self.current_note = SCORE[0][0]
        self.note_pulse = 1.0
        self.chord_glow = 0.5
        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(frequency=self.sample_rate, size=-16, channels=2, buffer=1024)
            self.available = True
            self._prebuild_audio()
        except pygame.error:
            self.available = False

    def _synth(self, freq: float, dur: float, is_bass: bool = False) -> pygame.mixer.Sound:
        total = max(0.55 if TIMBRE == "villain" else 1.0, dur + (0.25 if TIMBRE == "villain" else 1.15))
        n = int(self.sample_rate * total)
        t = np.linspace(0.0, total, n, endpoint=False, dtype=np.float32)
        if is_bass:
            w = 0.65 * np.sin(2.0 * np.pi * freq * t) + 0.25 * np.sin(4.0 * np.pi * freq * t)
            if TIMBRE == "heavy":
                w = np.tanh(w * 2.2)
            env = np.minimum(t / 0.05, 1.0) * np.exp(-t * (1.8 if TIMBRE == "heavy" else 1.1))
            amp = 0.14
        elif TIMBRE == "heavy":
            w = np.tanh(1.9 * (0.6 * np.sin(2.0 * np.pi * freq * t) + 0.35 * np.sin(3.0 * np.pi * freq * t) + 0.25 * np.sin(4.0 * np.pi * freq * t)))
            env = np.minimum(t / 0.012, 1.0) * np.exp(-t * 2.2)
            amp = 0.22
        elif TIMBRE == "villain":
            w = np.sign(np.sin(2.0 * np.pi * freq * t)) * 0.45 + 0.55 * np.sin(2.0 * np.pi * freq * t)
            env = np.minimum(t / 0.006, 1.0) * np.exp(-t * 5.2)
            amp = 0.20
        elif TIMBRE == "horror":
            w = 0.52 * np.sin(2.0 * np.pi * freq * t) + 0.28 * np.sin(2.0 * np.pi * freq * 2.13 * t) * np.exp(-t * 1.6) + 0.16 * np.sin(2.0 * np.pi * freq * 2.76 * t) * np.exp(-t * 2.5)
            env = np.minimum(t / 0.015, 1.0) * np.exp(-t * 1.15)
            amp = 0.24
        elif TIMBRE == "slow_piano":
            w = 0.72 * np.sin(2.0 * np.pi * freq * t) + 0.20 * np.sin(4.0 * np.pi * freq * t) * np.exp(-t * 1.8)
            env = np.minimum(t / 0.028, 1.0) * np.exp(-t * 1.05)
            amp = 0.28
        else:
            w = 0.55 * np.sin(2.0 * np.pi * freq * t) + 0.28 * np.sin(4.0 * np.pi * freq * t) + 0.14 * np.sin(6.0 * np.pi * freq * t)
            env = np.minimum(t / 0.02, 1.0) * np.exp(-t * 1.65)
            amp = 0.25
        mono = np.tanh(w * env) * amp
        stereo = np.stack([mono, mono], axis=1)
        return pygame.sndarray.make_sound(np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16))

    def _prebuild_audio(self):
        for name, chord, dur in SCORE:
            if name and name not in self._note_cache:
                self._note_cache[name] = self._synth(NOTE_FREQS[name], dur, False)
            if chord:
                for cn in chord:
                    if cn not in self._chord_cache:
                        self._chord_cache[cn] = self._synth(NOTE_FREQS[cn], dur, True)

    def toggle_mute(self):
        self.muted = not self.muted

    def update(self, dt: float) -> dict:
        self.note_pulse = max(0.0, self.note_pulse - dt * (3.2 if TIMBRE == "villain" else 1.7))
        self.chord_glow = 0.5 + 0.5 * float(np.sin(self.step_index * 0.7))
        self.step_timer -= dt
        if self.step_timer <= 0.0:
            note, chord, dur = SCORE[self.step_index % len(SCORE)]
            self.step_index = (self.step_index + 1) % len(SCORE)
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
