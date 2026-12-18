# -*- coding: utf-8 -*-
"""
music.py :: Voxel Navideño (Piano Ambiental Nostálgico en Sol Mayor)
"""
import numpy as np
import pygame

NOTE_FREQS = {
    "G3": 196.00, "A3": 220.00, "B3": 246.94, "C4": 261.63, "D4": 293.66, "E4": 329.63, "F#4": 369.99,
    "G4": 392.00, "A4": 440.00, "B4": 493.88, "C5": 523.25, "D5": 587.33, "E5": 659.25, "F#5": 739.99, "G5": 783.99,
}

# Piano ambiental melancólico/cálido en Sol mayor
VOXEL_SCORE = [
    ("B4", ("G3", "D4"), 0.72), ("A4", None, 0.56), ("G4", ("C4", "E4"), 0.88), ("D5", ("G3", "B3"), 0.72),
    ("B4", ("E4", "G4"), 0.82), ("A4", ("D4", "F#4"), 0.68), ("G4", ("G3", "B3"), 0.96),
    ("E5", ("C4", "G4"), 0.78), ("D5", ("G3", "B3"), 0.68), ("C5", ("A3", "E4"), 0.78), ("B4", ("G3", "D4"), 0.84),
    ("A4", ("D4", "F#4"), 0.96), ("G4", ("C4", "E4"), 0.72), ("B4", None, 0.52), ("D5", ("G3", "B3"), 0.84),
    ("F#5", ("D4", "A4"), 0.76), ("E5", ("C4", "E4"), 0.76), ("D5", ("G3", "D4"), 0.82), ("G4", ("G3", "B3", "D4"), 1.38),
]


class VoxelMusicEngine:
    """Piano felt suave con reverberación simulada en NumPy."""

    def __init__(self, sample_rate: int = 44100):
        self.sample_rate = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.50
        self._note_cache = {}
        self._chord_cache = {}
        self.step_index = 0
        self.step_timer = 0.0
        self.current_note = "B4"
        self.note_pulse = 1.0
        self.chord_glow = 0.5

        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(frequency=self.sample_rate, size=-16, channels=2, buffer=1024)
            self.available = True
            self._prebuild_audio()
        except pygame.error:
            self.available = False

    def _synth_felt_piano(self, freq: float, dur: float, is_pad: bool = False) -> pygame.mixer.Sound:
        total = max(1.1, dur + 1.15)
        n = int(self.sample_rate * total)
        t = np.linspace(0.0, total, n, endpoint=False, dtype=np.float32)
        if is_pad:
            wave = 0.70 * np.sin(2.0 * np.pi * freq * t) + 0.18 * np.sin(4.0 * np.pi * freq * t)
            env = np.minimum(t / 0.09, 1.0) * np.exp(-t * 1.4)
            amp = 0.12
        else:
            wave = 0.78 * np.sin(2.0 * np.pi * freq * t) + 0.16 * np.sin(4.0 * np.pi * freq * t) * np.exp(-t * 2.5)
            env = np.minimum(t / 0.018, 1.0) * np.exp(-t * 1.55)
            amp = 0.30
        mono = wave * env * amp
        stereo = np.stack([mono, mono], axis=1)
        return pygame.sndarray.make_sound(np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16))

    def _prebuild_audio(self):
        for name, chord, dur in VOXEL_SCORE:
            if name and name not in self._note_cache:
                self._note_cache[name] = self._synth_felt_piano(NOTE_FREQS[name], dur, False)
            if chord:
                for cn in chord:
                    if cn not in self._chord_cache:
                        self._chord_cache[cn] = self._synth_felt_piano(NOTE_FREQS[cn], dur, True)

    def toggle_mute(self):
        self.muted = not self.muted

    def update(self, dt: float) -> dict:
        self.note_pulse = max(0.0, self.note_pulse - dt * 1.5)
        self.chord_glow = 0.5 + 0.5 * float(np.cos(self.step_index * 0.6))
        self.step_timer -= dt
        if self.step_timer <= 0.0:
            note, chord, dur = VOXEL_SCORE[self.step_index % len(VOXEL_SCORE)]
            self.step_index = (self.step_index + 1) % len(VOXEL_SCORE)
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
