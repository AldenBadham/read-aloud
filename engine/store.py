"""Persistent state, in the state folder.

settings.json    defaults shared by every session: voice, auto
<session>.json   what one session chose: enabled, voice
<session>.job    id of the session's current reading. A reading stops by itself
                 as soon as its file is gone or names another one.
"""

import json
import os
import re
import uuid
from pathlib import Path
from typing import Any


class Store:
    def __init__(self, folder: Path, voice_ids: list[str]) -> None:
        self.folder = folder
        self.voice_ids = voice_ids
        folder.mkdir(parents=True, exist_ok=True)

    # --- Choices ---

    def settings(self) -> dict[str, Any]:
        return {"voice": self.voice_ids[0], "auto": False, **self._read("settings.json")}

    def update_settings(self, **changes: Any) -> None:
        self._write("settings.json", {**self.settings(), **changes})

    def update_session(self, session: str, **changes: Any) -> None:
        name = self._name(session, ".json")
        self._write(name, {**self._read(name), **changes})

    def is_enabled(self, session: str) -> bool:
        """The session's own choice, else the auto setting."""
        own = self._read(self._name(session, ".json")).get("enabled")
        return self.settings()["auto"] if own is None else own

    def voice(self, session: str) -> str:
        own = self._read(self._name(session, ".json")).get("voice")
        voice = own or self.settings()["voice"]
        return voice if voice in self.voice_ids else self.voice_ids[0]

    # --- Readings ---

    def start_job(self, session: str) -> str:
        """Registers a new reading, which ends every other one."""
        self.stop_jobs()
        job = uuid.uuid4().hex
        self._job(session).write_text(job)
        return job

    def is_current(self, session: str, job: str) -> bool:
        try:
            return self._job(session).read_text() == job
        except OSError:
            return False

    def end_job(self, session: str, job: str) -> None:
        if self.is_current(session, job):
            self._job(session).unlink(missing_ok=True)

    def stop_jobs(self, session: str | None = None) -> None:
        jobs = [self._job(session)] if session else self.folder.glob("*.job")
        for job in jobs:
            job.unlink(missing_ok=True)

    # --- Files ---

    def _name(self, session: str, suffix: str) -> str:
        return re.sub(r"[^\w-]", "", session) + suffix

    def _job(self, session: str) -> Path:
        return self.folder / self._name(session, ".job")

    def _read(self, name: str) -> dict[str, Any]:
        try:
            return json.loads((self.folder / name).read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return {}

    def _write(self, name: str, value: dict[str, Any]) -> None:
        # Replaced in one go: another session may be reading it.
        draft = self.folder / f"{name}.{uuid.uuid4().hex}.tmp"
        draft.write_text(json.dumps(value), encoding="utf-8")
        os.replace(draft, self.folder / name)
