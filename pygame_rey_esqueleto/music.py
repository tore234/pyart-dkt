# -*- coding: utf-8 -*-
"""
music.py :: Réquiem Carmesí (Órgano de Tubos Gótico + Campana Fúnebre en Re Menor)
Sintetizado en tiempo real con NumPy + pygame.mixer.
"""
import numpy as np
import pygame

NOTE_FREQS = {
    "D2": 73.42, "A2": 110.00, "A#2": 116.54, "G2": 98.00, "F2": 87.31,
    "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.00, "A3": 220.00, "A#3": 233.08, "C#4": 277.18,
    "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.00, "A4": 440.00, "A#4": 466.16,
    "C#5": 554.37, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.00,
}

# Réquiem solemne en Re menor (inspiración Dies Irae / órgano barroco)
REQUIEM_SCORE = [
    ("D4", ("D2", "A2", "F3"), 0.85), ("C#4", None, 0.42), ("D4", None, 0.65),
    ("A#3", ("A#2", "F3", "D4"), 0.85), ("A3", ("A2", "E3", "C#4"), 0.95),
    ("F4", ("D2", "A2", "D3"), 0.78), ("E4", None, 0.42), ("D4", None, 0.78),
    ("G4", ("G2", "D3", "A#3"), 0.88), ("F4", None, 0.45), ("E4", ("A2", "E3", "C#4"), 0.95),
    ("A4", ("D2", "F3", "A3"), 0.92), ("G4", None, 0.44), ("F4", None, 0.44), ("E4", None, 0.44),
    ("D4", ("D2", "A2", "D3"), 1.25), ("A4", ("A2", "E3", "C#4"), 0.88),
    ("A#4", ("G2", "D3", "A#3"), 0.82), ("A4", None, 0.42), ("G4", None, 0.62),
    ("F4", ("F2", "C#4", "A3"), 0.78), ("E4", ("A2", "E3", "A3"), 0.85), ("D4", ("D2", "A2", "F3"), 1.35),
]


class RequiemMusicEngine:
    """Órgano de tubos gótico con armónicos pares y vibrato solemne."""

    def __init__(self, sample_rate: int = 44100):
        self.sample_rate = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.50
        self._note_cache = {}
        self._chord_cache = {}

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

    def _synth_organ(self, freq: float, dur: float, is_chord: bool = False) -> pygame.mixer.Sound:
        total = max(0.9, dur + 0.95)
        n = int(self.sample_rate * total)
        t = np.linspace(0.0, total, n, endpoint=False, dtype=np.float32)
        if is_chord:
            wave = (
                0.55 * np.sin(2.0 * np.pi * freq * t)
                + 0.25 * np.sin(4.0 * np.pi * freq * t)
                + 0.12 * np.sin(6.0 * np.pi * freq * t)
            )
            env = np.minimum(t / 0.16, 1.0) * np.exp(-t * 1.4)
            amp = 0.14
        else:
            vib = 1.0 + 0.0025 * np.sin(2.0 * np.pi * 4.8 * t)
            phase = 2.0 * np.pi * freq * np.cumsum(vib) / self.sample_rate
            wave = (
                0.50 * np.sin(phase)
                + 0.28 * np.sin(2.0 * phase)
                + 0.14 * np.sin(3.0 * phase)
                + 0.08 * np.sin(4.0 * phase)
            )
            env = np.minimum(t / 0.04, 1.0) * np.exp(-t * 1.65)
            amp = 0.28

        mono = np.tanh(wave * env * 1.15) * amp
        stereo = np.stack([mono, mono], axis=1)
        return pygame.sndarray.make_sound(np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16))

    def _prebuild_audio(self):
        for name, chord, dur in REQUIEM_SCORE:
            if name and name not in self._note_cache:
                self._note_cache[name] = self._synth_organ(NOTE_FREQS[name], dur, False)
            if chord:
                for cn in chord:
                    if cn not in self._chord_cache:
                        self._chord_cache[cn] = self._synth_organ(NOTE_FREQS[cn], dur, True)

    def toggle_mute(self):
        self.muted = not self.muted

    def update(self, dt: float) -> dict:
        self.note_pulse = max(0.0, self.note_pulse - dt * 1.9)
        self.chord_glow = 0.5 + 0.5 * float(np.sin(self.step_index * 0.8))

        self.step_timer -= dt
        if self.step_timer <= 0.0:
            note, chord, dur = REQUIEM_SCORE[self.step_index % len(REQUIEM_SCORE)]
            self.step_index = (self.step_index + 1) % len(REQUIEM_SCORE)
            self.step_timer = dur
            self.current_note = note or self.current_note
            self.note_pulse = 1.0

            if self.available and not self.muted:
                if note in self._note_cache:
                    snd = self._note_cache[note]
                    snd.set_volume(self.volume)
                    snd.play()
                if chord:
                    for cn in chord:
                        cs = self._chord_cache[cn]
                        cs.set_volume(self.volume * 0.55)
                        cs.play()

        return {
            "note": self.current_note,
            "pulse": self.note_pulse,
            "warmth": self.chord_glow,
            "step": self.step_index,
            "muted": self.muted,
        }
