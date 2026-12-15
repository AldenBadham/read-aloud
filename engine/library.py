"""What is on this computer: the synthesizer, the models and the voices."""

import json
import os
import subprocess
from pathlib import Path

from catalog import Catalog, Language, Voice

# What Pocket TTS, one of its own models and one of its voices weigh.
SYNTHESIZER_MEGABYTES = 8
MODEL_MEGABYTES = 219
VOICE_MEGABYTES = 6
NO_TELEMETRY = {"HF_HUB_DISABLE_TELEMETRY": "1", "DO_NOT_TRACK": "1"}


class Library:
    def __init__(self, data: Path, catalog: Catalog) -> None:
        self.synthesizer = data / "bin" / "pocket-tts.exe"
        self.model = data / "model"
        self.catalog = catalog
        # Files of a community model have no known place: they are listed here.
        self.community_list = self.model / "community.json"

    def received_megabytes(self) -> int:
        """What downloads have brought, until their duplicates are dropped."""
        sizes = [blob.stat().st_size for blob in self.model.glob("hub/*/blobs/*")]
        return sum(sizes) // 1_000_000 + (
            SYNTHESIZER_MEGABYTES if self.synthesizer.exists() else 0)

    def missing_megabytes(self, language: Language) -> int | None:
        """What one more voice downloads; not known for a community model."""
        if language.config:
            return None
        return (VOICE_MEGABYTES
                + (0 if self.has_model(language) else MODEL_MEGABYTES)
                + (0 if self.synthesizer.exists() else SYNTHESIZER_MEGABYTES))

    def has_model(self, language: Language) -> bool:
        if language.config:
            return any(name.startswith(f"{language.id}/") for name in self._community())
        return self._has(language, "model.safetensors")

    def has_voice(self, language: Language, voice: Voice) -> bool:
        if not self.synthesizer.exists():
            return False
        if language.config:
            return f"{language.id}/{voice.id}" in self._community()
        return self.has_model(language) and self._has(
            language, f"embeddings/{voice.id}.safetensors")

    def add_community_voice(self, language: Language, voice: Voice) -> None:
        names = sorted({*self._community(), f"{language.id}/{voice.id}"})
        self.community_list.write_text(json.dumps(names), encoding="utf-8")

    def synthesize(self, language: Language, voice: Voice, text: str, sound: Path,
                   environment: dict[str, str]) -> subprocess.Popen:
        """Starts writing the text's sound; downloads what is missing, unless kept offline."""
        model = ["--config", language.config] if language.config else ["--language", language.id]
        return subprocess.Popen(
            [self.synthesizer, "generate", "-q", *model, "--voice", voice.audio or voice.id,
             f"--text={text}", "--output-path", sound],
            env={**os.environ, "HF_HOME": str(self.model), **NO_TELEMETRY,
                 **environment},
            creationflags=subprocess.CREATE_NO_WINDOW | subprocess.BELOW_NORMAL_PRIORITY_CLASS,
            stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

    def drop_duplicates(self) -> None:
        """Windows gets a copy, not a link, of each download: keeps the one that is read."""
        for blob in self.model.glob("hub/*/blobs/*"):
            blob.unlink(missing_ok=True)

    def _has(self, language: Language, file: str) -> bool:
        return any(self.model.glob(f"hub/*/snapshots/*/languages/{language.id}/{file}"))

    def _community(self) -> list[str]:
        try:
            return json.loads(self.community_list.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return []
