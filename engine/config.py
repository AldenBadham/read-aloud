"""What the engine speaks with (config.json) and where its data lives."""

import json
from dataclasses import dataclass
from pathlib import Path

ENGINE_DIR = Path(__file__).resolve().parent


@dataclass(frozen=True)
class Config:
    speech_language: str
    voices: list[dict[str, str]]
    chunk_size: int

    @property
    def voice_ids(self) -> list[str]:
        return [voice["id"] for voice in self.voices]


def load_config() -> Config:
    raw = json.loads((ENGINE_DIR / "config.json").read_text(encoding="utf-8"))
    return Config(**raw)


@dataclass(frozen=True)
class Paths:
    """The data folder: synthesizer, model, lexicon and state."""

    data: Path

    @property
    def synthesizer(self) -> Path:
        return self.data / "bin" / "pocket-tts.exe"

    @property
    def model(self) -> Path:
        return self.data / "model"

    @property
    def lexicon(self) -> Path:
        return self.data / "pronunciation.json"

    @property
    def state(self) -> Path:
        return self.data / "state"
