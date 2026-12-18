# -*- coding: utf-8 -*-
"""
music.py :: Síntesis de Audio Invernal Lo-Fi / Caja Musical (NumPy + pygame.mixer)
Melodía relajante en acordes Maj7/Add9 cuyas notas sincronizan los micro-destellos
sobre la nieve, el halo cálido de la cabaña y los reflejos en el contorno del gatito.
"""
import numpy as np
import pygame

NOTE_FREQS = {
    "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.00, "A3": 220.00, "B3": 246.94,
    "C4": 261.63, "D4": 293.66, "E4": 329.63, "F#4": 369.99,
    "G4": 392.00, "A4": 440.00, "B4": 493.88,
    "C5": 523.25, "D5": 587.33, "E5": 659.25, "F#5": 739.99, "G5": 783.99, "A5": 880.00, "B5": 987.77, "C6": 1046.50,
}

# Mañana de Navidad (We Wish You a Merry Christmas) en caja musical lo-fi cálida
WINTER_LOFI_SCORE = [
    ("D5", ("G3", "B3", "D4"), 0.46),
    ("G5", None, 0.46), ("G5", None, 0.24), ("A5", None, 0.24), ("G5", None, 0.24), ("F#5", None, 0.24),
    ("E5", ("C4", "E4", "G4"), 0.46), ("E5", None, 0.46), ("E5", None, 0.46),
    ("A5", ("A3", "C4", "E4"), 0.46), ("A5", None, 0.24), ("B5", None, 0.24), ("A5", None, 0.24), ("G5", None, 0.24),
    ("F#5", ("D3", "F#4", "A4"), 0.46), ("D5", None, 0.46), ("D5", None, 0.46),
    ("B5", ("G3", "B3", "D4"), 0.46), ("B5", None, 0.24), ("C6", None, 0.24), ("B5", None, 0.24), ("A5", None, 0.24),
    ("G5", ("E3", "G4", "B4"), 0.46), ("E5", None, 0.46), ("D5", None, 0.24), ("D5", None, 0.24),
    ("E5", ("C4", "E4", "G4"), 0.46), ("A5", ("D3", "F#4", "A4"), 0.46), ("F#5", None, 0.46),
    ("G5", ("G3", "B3", "D4"), 1.05),
    ("D5", None, 0.46), ("G5", ("G3", "B3", "D4"), 0.46), ("G5", None, 0.46), ("G5", None, 0.46),
    ("F#5", ("D3", "F#4", "A4"), 0.92), ("F#5", None, 0.46),
    ("G5", ("E3", "G4", "B4"), 0.46), ("F#5", None, 0.46), ("E5", None, 0.46),
    ("D5", ("D3", "F#4", "A4"), 0.95), ("A5", ("A3", "C4", "E4"), 0.46),
    ("B5", ("G3", "B3", "D4"), 0.46), ("A5", None, 0.46), ("G5", None, 0.46),
    ("D5", ("D3", "F#4", "A4"), 0.46), ("D5", None, 0.46),
    ("E5", ("C4", "E4", "G4"), 0.46), ("A5", ("D3", "F#4", "A4"), 0.46), ("F#5", None, 0.46),
    ("G5", ("G3", "B3", "D4"), 1.25),
]


class WinterLofiMusicEngine:
    """Sintetizador procedural Lo-Fi / Caja Musical con acordes suaves en NumPy."""

    def __init__(self, sample_rate: int = 44100):
        self.sample_rate = sample_rate
        self.available = False
        self.muted = False
        self.volume = 0.52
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

    def _make_musicbox_note(self, freq: float, duration: float) -> pygame.mixer.Sound:
        length = max(duration + 0.75, 1.2)
        n = int(self.sample_rate * length)
        t = np.linspace(0.0, length, n, endpoint=False, dtype=np.float32)

        attack = np.minimum(1.0, t / 0.014)
        # Ligero wow/flutter estilo tape lo-fi
        tape_mod = 1.0 + 0.0014 * np.sin(2.0 * np.pi * 3.6 * t)
        env1 = attack * np.exp(-2.8 * t)
        env2 = attack * np.exp(-8.5 * t)

        wave = (
            0.66 * np.sin(2.0 * np.pi * freq * tape_mod * t) * env1
            + 0.22 * np.sin(2.0 * np.pi * (freq * 2.0) * t) * env1 * 0.75
            + 0.09 * np.sin(2.0 * np.pi * (freq * 3.98) * t) * env2
            + 0.05 * np.sin(2.0 * np.pi * (freq * 6.02) * t) * env2
        ) * 0.40

        delay = int(0.011 * self.sample_rate)
        left = wave
        right = np.roll(wave, delay)
        right[:delay] = wave[:delay] * 0.4
        pcm = np.clip(np.column_stack((left, right)) * 32767.0, -32767, 32767).astype(np.int16)
        return pygame.sndarray.make_sound(pcm)

    def _make_lofi_chord(self, notes: tuple, duration: float) -> pygame.mixer.Sound:
        length = max(duration * 2.6, 2.2)
        n = int(self.sample_rate * length)
        t = np.linspace(0.0, length, n, endpoint=False, dtype=np.float32)

        attack = np.minimum(1.0, t / 0.08)
        env = attack * np.exp(-1.15 * t)
        mix = np.zeros_like(t)
        for name in notes:
            f = NOTE_FREQS[name]
            mix += np.sin(2.0 * np.pi * f * t) + 0.18 * np.sin(2.0 * np.pi * (f * 2.0) * t)

        mix = (mix / max(1, len(notes))) * env * 0.22
        # Textura suave de aire invernal muy sutil
        rng = np.random.default_rng(42)
        breeze = rng.normal(0.0, 0.0025, n).astype(np.float32) * env
        left = mix + breeze
        right = mix - breeze
        pcm = np.clip(np.column_stack((left, right)) * 32767.0, -32767, 32767).astype(np.int16)
        return pygame.sndarray.make_sound(pcm)

    def _prebuild_audio(self):
        for mel, chord, dur in WINTER_LOFI_SCORE:
            if mel and mel not in self._note_cache:
                self._note_cache[mel] = self._make_musicbox_note(NOTE_FREQS[mel], dur)
            if chord and chord not in self._chord_cache:
                self._chord_cache[chord] = self._make_lofi_chord(chord, dur)

    def toggle_mute(self):
        self.muted = not self.muted
        return self.muted

    def update(self, dt: float) -> dict:
        self.step_timer -= dt
        if self.step_timer <= 0.0:
            mel, chord, dur = WINTER_LOFI_SCORE[self.step_index % len(WINTER_LOFI_SCORE)]
            self.current_note = mel
            self.note_pulse = 1.0
            if chord:
                self.chord_glow = 1.0

            if self.available and not self.muted:
                snd = self._note_cache.get(mel)
                if snd:
                    snd.set_volume(self.volume)
                    snd.play()
                if chord:
                    csnd = self._chord_cache.get(chord)
                    if csnd:
                        csnd.set_volume(self.volume * 0.85)
                        csnd.play()

            self.step_index = (self.step_index + 1) % len(WINTER_LOFI_SCORE)
            self.step_timer = dur

        self.note_pulse = max(0.0, self.note_pulse - dt * 1.95)
        self.chord_glow = max(0.25, self.chord_glow - dt * 0.75)

        return {
            "note": self.current_note,
            "pulse": self.note_pulse,
            "warmth": self.chord_glow,
            "step": self.step_index,
            "muted": self.muted,
        }
