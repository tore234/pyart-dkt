# -*- coding: utf-8 -*-
"""
music.py :: Catedral Nocturna (Órgano Gótico + Campanadas de Medianoche en Do Menor)
"""
import numpy as np
import pygame

NOTE_FREQS = {
    "C2": 65.41, "D2": 73.42, "D#2": 77.78, "G2": 98.00, "G#2": 103.83, "A#2": 116.54,
    "C3": 130.81, "D3": 146.83, "D#3": 155.56, "F3": 174.61, "G3": 196.00, "G#3": 207.65, "A#3": 233.08, "B3": 246.94,
    "C4": 261.63, "D4": 293.66, "D#4": 311.13, "F4": 349.23, "G4": 392.00, "G#4": 415.30, "A#4": 466.16, "B4": 493.88,
    "C5": 523.25, "D5": 587.33, "D#5": 622.25, "G5": 783.99,
}

# Tema nocturno de catedral con campanas de medianoche en Do menor
CATHEDRAL_SCORE = [
    ("C4", ("C2", "G2", "D#3"), 0.92), ("G4", None, 0.56), ("F4", None, 0.44), ("D#4", None, 0.56),
    ("D4", ("G2", "D3", "B3"), 0.92), ("C4", ("C2", "G2", "D#3"), 0.96),
    ("G#4", ("G#2", "D#3", "C4"), 0.85), ("G4", None, 0.52), ("F4", ("F3", "G#3", "C4"), 0.68),
    ("G4", ("G2", "B3", "D4"), 1.05), ("C5", ("C2", "G2", "D#3"), 0.82), ("B4", None, 0.48),
    ("A#4", ("A#2", "F3", "D4"), 0.72), ("G#4", ("G#2", "D#3", "C4"), 0.76),
    ("G4", ("G2", "D3", "B3"), 0.92), ("D#4", ("C2", "G2", "D#3"), 0.64), ("D4", None, 0.52),
    ("C4", ("C2", "G2", "C3"), 1.45),
]


class CathedralMusicEngine:
    """Órgano grave + campana metálica de catedral + crepitar suave de antorcha."""

    def __init__(self, sample_rate: int = 44100):
        self.sample_rate = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.48
        self._note_cache = {}
        self._chord_cache = {}
        self.step_index = 0
        self.step_timer = 0.0
        self.current_note = "C4"
        self.note_pulse = 1.0
        self.chord_glow = 0.5

        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(frequency=self.sample_rate, size=-16, channels=2, buffer=1024)
            self.available = True
            self._prebuild_audio()
        except pygame.error:
            self.available = False

    def _synth_bell_organ(self, freq: float, dur: float, is_bell: bool = False) -> pygame.mixer.Sound:
        total = max(1.1, dur + 1.2)
        n = int(self.sample_rate * total)
        t = np.linspace(0.0, total, n, endpoint=False, dtype=np.float32)
        if is_bell:
            wave = (
                0.55 * np.sin(2.0 * np.pi * freq * t)
                + 0.25 * np.sin(2.0 * np.pi * freq * 2.0 * t) * np.exp(-t * 1.4)
                + 0.16 * np.sin(2.0 * np.pi * freq * 2.76 * t) * np.exp(-t * 2.6)
            )
            env = np.minimum(t / 0.012, 1.0) * np.exp(-t * 1.25)
            amp = 0.24
        else:
            wave = 0.62 * np.sin(2.0 * np.pi * freq * t) + 0.26 * np.sin(4.0 * np.pi * freq * t)
            env = np.minimum(t / 0.14, 1.0) * np.exp(-t * 1.2)
            amp = 0.14
        mono = np.tanh(wave * env) * amp
        stereo = np.stack([mono, mono], axis=1)
        return pygame.sndarray.make_sound(np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16))

    def _prebuild_audio(self):
        for name, chord, dur in CATHEDRAL_SCORE:
            if name and name not in self._note_cache:
                self._note_cache[name] = self._synth_bell_organ(NOTE_FREQS[name], dur, True)
            if chord:
                for cn in chord:
                    if cn not in self._chord_cache:
                        self._chord_cache[cn] = self._synth_bell_organ(NOTE_FREQS[cn], dur, False)

    def toggle_mute(self):
        self.muted = not self.muted

    def update(self, dt: float) -> dict:
        self.note_pulse = max(0.0, self.note_pulse - dt * 1.6)
        self.chord_glow = 0.5 + 0.5 * float(np.sin(self.step_index * 0.7))
        self.step_timer -= dt
        if self.step_timer <= 0.0:
            note, chord, dur = CATHEDRAL_SCORE[self.step_index % len(CATHEDRAL_SCORE)]
            self.step_index = (self.step_index + 1) % len(CATHEDRAL_SCORE)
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
                        cs.set_volume(self.volume * 0.52)
                        cs.play()
        return {
            "note": self.current_note,
            "pulse": self.note_pulse,
            "warmth": self.chord_glow,
            "step": self.step_index,
            "muted": self.muted,
        }
