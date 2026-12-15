"""Downloads the synthesizer, a model and a voice, when the person asks for them."""

import hashlib
import io
import os
import tempfile
import time
import urllib.request
import zipfile
from pathlib import Path

from background import POLL_S, launch, locked
from catalog import Language, Voice
from library import Library
from store import Store

SYNTHESIZER_URL = ("https://github.com/kyutai-labs/pocket-tts/releases/download/v4.0.1/"
                   "pocket-tts-3.3.0-x86_64-pc-windows-msvc.zip")
SYNTHESIZER_SHA256 = "98753041f2e65744b989776f87bccb93f1f574a08afe1890c5427ec94cd6309c"
NETWORK_TIMEOUT_S = 30
BLOCK_SIZE = 1 << 16


class Cancelled(Exception):
    pass


def start(data: Path, library: Library, store: Store, session: str,
          language: Language, voice: Voice) -> None:
    if not is_running(store):
        job = store.start_install(language.id, voice.id, library.received_megabytes(),
                                  library.missing_megabytes(language))
        launch(data, session, "fetch", job)


def is_running(store: Store) -> bool:
    """Whether the install under way is alive: its process holds the lock."""
    install = store.install()
    if install is None or install["error"]:
        return False
    if time.time() - install["startedAt"] < 10:
        return True
    with locked(store.folder / "install.lock", lambda: False) as is_free:
        return not is_free


class Installer:
    def __init__(self, library: Library, store: Store, job: str) -> None:
        self.library = library
        self.store = store
        self.job = job

    def run(self, language: Language, voice: Voice) -> None:
        with locked(self.store.folder / "install.lock", self._is_wanted) as is_held:
            if not is_held:
                return
            try:
                if not self.library.synthesizer.exists():
                    self._fetch_synthesizer()
                self._fetch_voice(language, voice)
            except Cancelled:
                return
            except Exception as error:
                self.store.fail_install(self.job, str(error))
                return
            if self._is_wanted():
                self.store.choose(language.id, voice.id)
                self.store.end_install()

    def _is_wanted(self) -> bool:
        install = self.store.install()
        return install is not None and install["id"] == self.job

    def _fetch_synthesizer(self) -> None:
        archive = bytearray()
        with urllib.request.urlopen(SYNTHESIZER_URL, timeout=NETWORK_TIMEOUT_S) as response:
            while block := response.read(BLOCK_SIZE):
                if not self._is_wanted():
                    raise Cancelled
                archive += block
        if hashlib.sha256(archive).hexdigest() != SYNTHESIZER_SHA256:
            raise ValueError("pocket-tts: unexpected SHA-256")
        target = self.library.synthesizer
        target.parent.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(io.BytesIO(archive)) as files:
            name = next(n for n in files.namelist() if Path(n).name == target.name)
            draft = target.with_suffix(".tmp")
            draft.write_bytes(files.read(name))
        os.replace(draft, target)

    def _fetch_voice(self, language: Language, voice: Voice) -> None:
        """Has the synthesizer say something: it downloads what it lacks."""
        self.library.model.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory(
                prefix="read-aloud-", ignore_cleanup_errors=True) as folder:
            process = self.library.synthesize(
                language, voice, language.greeting, Path(folder) / "sample.wav", environment={})
            while process.poll() is None:
                if not self._is_wanted():
                    process.kill()
                    raise Cancelled
                time.sleep(POLL_S)
            if process.returncode != 0:
                raise RuntimeError(process.stderr.read().decode("utf-8", "replace")[:300])
        self.library.drop_duplicates()
        if language.config:
            self.library.add_community_voice(language, voice)
