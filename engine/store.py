"""Persistent state, in the state folder.

settings.json    shared by every session: language, voice by language, auto...
<session>.json   what one session chose: enabled
<session>.job    id of the session's current reading. A reading stops by itself
                 as soon as its file is gone or names another one.
install.json     the download under way, or the one that failed.
"""

import json
import os
import re
import time
import uuid
from pathlib import Path
from typing import Any

DEFAULTS = {
    "language": "english",
    "voices": {},
    "auto": False,
    "extent": "full",
    "interrupt": True,
    "volume": 100,
}


class Store:
    def __init__(self, folder: Path) -> None:
        self.folder = folder
        folder.mkdir(parents=True, exist_ok=True)

    # --- Choices ---

    def settings(self) -> dict[str, Any]:
        saved = self._read("settings.json")
        if "voice" in saved and "language" not in saved:
            # Version 1.0 spoke French only.
            saved |= {"language": "french", "voices": {"french": saved["voice"]}}
        return {**DEFAULTS, **saved}

    def update_settings(self, **changes: Any) -> None:
        self._write("settings.json", {**self.settings(), **changes})

    def choose(self, language: str, voice: str) -> None:
        voices = {**self.settings()["voices"], language: voice}
        self.update_settings(language=language, voices=voices)

    def enable(self, session: str, is_enabled: bool) -> None:
        self._write(self._name(session, ".json"), {"enabled": is_enabled})

    def is_enabled(self, session: str) -> bool:
        """The session's own choice, else the auto setting."""
        own = self._read(self._name(session, ".json")).get("enabled")
        return self.settings()["auto"] if own is None else own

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

    # --- Install ---

    def start_install(self, language: str, voice: str,
                      received: int, missing: int | None) -> str:
        """In megabytes: what was there before, and what there is to download."""
        job = uuid.uuid4().hex
        self._write("install.json", {"id": job, "language": language, "voice": voice,
                                     "startedAt": time.time(), "alreadyReceived": received, "missing": missing,
                                     "error": None})
        return job

    def install(self) -> dict[str, Any] | None:
        return self._read("install.json") or None

    def fail_install(self, job: str, error: str) -> None:
        install = self.install()
        if install and install["id"] == job:
            self._write("install.json", {**install, "error": error or "?"})

    def end_install(self) -> None:
        (self.folder / "install.json").unlink(missing_ok=True)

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
