"""The languages and voices on offer: catalog.json, then the person's own."""

import json
from dataclasses import dataclass
from pathlib import Path

OWN_CATALOG = Path(__file__).resolve().parent / "catalog.json"


@dataclass(frozen=True)
class Language:
    id: str
    # ISO code: shown first to who uses the app in it.
    locale: str
    name: str
    greeting: str
    enabled: str
    # A community model: address of its YAML file. None: one of Pocket TTS's own.
    config: str | None = None


@dataclass(frozen=True)
class Voice:
    id: str
    name: str
    # The language the speaker was recorded in: elsewhere, an accent is heard.
    origin: str
    license: str | None
    source: str
    # A community model's voice: the recording to imitate.
    audio: str | None = None


class CatalogError(Exception):
    """A catalog was written wrong; the message says where."""


class Catalog:
    def __init__(self, *files: Path) -> None:
        languages: dict[str, Language] = {}
        voices: dict[str, Voice] = {}
        for file in filter(Path.exists, files):
            try:
                content = json.loads(file.read_text(encoding="utf-8"))
                languages |= {raw["id"]: Language(**raw) for raw in content.get("languages", [])}
                voices |= {raw["id"]: Voice(**raw) for raw in content.get("voices", [])}
            except (ValueError, KeyError, TypeError) as error:
                raise CatalogError(f"{file.name}: {error}") from error
        for voice in voices.values():
            if voice.origin not in languages:
                raise CatalogError(f"{voice.id}: no language {voice.origin}")
        self.languages = languages
        self.voices = voices

    def voices_of(self, language: Language) -> list[Voice]:
        """Native speakers first. Ready-made voices only suit Pocket TTS's own models."""
        if language.config:
            return [v for v in self.voices.values() if v.audio and v.origin == language.id]
        ready_made = [v for v in self.voices.values() if not v.audio]
        return sorted(ready_made, key=lambda v: (v.origin != language.id, v.name))
