# -*- coding: utf-8 -*-
"""
music.py :: Susurro Espectral (Caja Musical Desafinada de Terror + Pad Fantasmal)
"""
import numpy as np
import pygame

NOTE_FREQS = {
    "G2": 98.00, "G#2": 103.83, "C#3": 138.59, "D3": 146.83, "F#3": 185.00, "G3": 196.00,
    "G4": 392.00, "G#4": 415.30, "A#4": 466.16, "C#5": 554.37, "D5": 587.33, "D#5": 622.25, "F#5": 739.99, "G5": 783.99,
}

# Vals fantasmal inquietante (caja musical ligeramente desafinada)
WHISPER_SCORE = [
    ("G5", ("G2", "D3"), 0.66), ("D#5", None, 0.44), ("D5", None, 0.44),
    ("C#5", ("C#3", "G3"), 0.66), ("G#4", None, 0.44), ("G4", None, 0.52),
    ("F#5", ("F#3", "D3"), 0.68), ("D5", None, 0.44), ("A#4", None, 0.44),
    ("G#4", ("G#2", "G3"), 0.72), ("G4", ("G2", "D3"), 1.15),
    ("D#5", ("G#2", "D3"), 0.62), ("D5", None, 0.44), ("C#5", ("C#3", "G3"), 0.66),
    ("G5", ("G2", "G3"), 0.92), ("F#5", None, 0.48), ("G4", ("G2", "D3"), 1.35),
]


class SpectralWhisperMusicEngine:
    """Caja musical desafinada + susurro fantasmal en NumPy."""

    def __init__(self, sample_rate: int = 44100):
        self.sample_rate = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.48
        self._note_cache = {}
        self._pad_cache = {}
        self.step_index = 0
        self.step_timer = 0.0
        self.current_note = "G5"
        self.note_pulse = 1.0
        self.chord_glow = 0.5

        try:
            if not pygame.mixer.get_init():
                pygame.mixer.init(frequency=self.sample_rate, size=-16, channels=2, buffer=1024)
            self.available = True
            self._prebuild_audio()
        except pygame.error:
            self.available = False

    def _synth_whisper(self, freq: float, dur: float, is_pad: bool = False) -> pygame.mixer.Sound:
        total = max(1.15, dur + 1.25)
        n = int(self.sample_rate * total)
        t = np.linspace(0.0, total, n, endpoint=False, dtype=np.float32)
        if is_pad:
            wave = 0.55 * np.sin(2.0 * np.pi * freq * t) + 0.35 * np.sin(2.0 * np.pi * freq * 1.012 * t)
            env = np.minimum(t / 0.22, 1.0) * np.exp(-t * 1.0)
            amp = 0.13
        else:
            # Desafinación inquietante de doble púa (beatings suaves)
            detune = 1.0 + 0.007 * np.sin(2.0 * np.pi * 1.8 * t)
            ph = 2.0 * np.pi * freq * np.cumsum(detune) / self.sample_rate
            wave = 0.58 * np.sin(ph) + 0.28 * np.sin(ph * 1.008) + 0.16 * np.sin(ph * 3.0) * np.exp(-t * 3.6)
            env = np.minimum(t / 0.012, 1.0) * np.exp(-t * 1.45)
            amp = 0.24
        mono = wave * env * amp
        stereo = np.stack([mono, mono], axis=1)
        return pygame.sndarray.make_sound(np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16))

    def _prebuild_audio(self):
        for name, chord, dur in WHISPER_SCORE:
            if name and name not in self._note_cache:
                self._note_cache[name] = self._synth_whisper(NOTE_FREQS[name], dur, False)
            if chord:
                for cn in chord:
                    if cn not in self._pad_cache:
                        self._pad_cache[cn] = self._synth_whisper(NOTE_FREQS[cn], dur, True)

    def toggle_mute(self):
        self.muted = not self.muted

    def update(self, dt: float) -> dict:
        self.note_pulse = max(0.0, self.note_pulse - dt * 1.5)
        self.chord_glow = 0.5 + 0.5 * float(np.cos(self.step_index * 0.7))
        self.step_timer -= dt
        if self.step_timer <= 0.0:
            note, chord, dur = WHISPER_SCORE[self.step_index % len(WHISPER_SCORE)]
            self.step_index = (self.step_index + 1) % len(WHISPER_SCORE)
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
                        cs = self._pad_cache[cn]
                        cs.set_volume(self.volume * 0.48)
                        cs.play()
        return {"note": self.current_note, "pulse": self.note_pulse, "warmth": self.chord_glow, "step": self.step_index, "muted": self.muted}
