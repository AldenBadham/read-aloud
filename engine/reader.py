"""Reads a text aloud: synthesis in a thread, playback in order (Windows)."""

import array
import json
import queue
import subprocess
import tempfile
import threading
import time
import wave
import winsound
from pathlib import Path

import speech_text
from background import POLL_S, locked
from catalog import Language, Voice
from library import Library
from offline import local_endpoint
from store import Store

SYNTHESIS_TIMEOUT_S = 120
CHUNK_SIZE = 280


class Reader:
    def __init__(self, library: Library, store: Store, session: str, job: str) -> None:
        self.library = library
        self.store = store
        self.session = session
        self.job = job

    def read(self, text: str, language: Language, voice: Voice, lexicon: Path) -> None:
        try:
            words = json.loads(lexicon.read_text(encoding="utf-8")) if lexicon.exists() else {}
            chunks = speech_text.split(speech_text.clean(text, words), CHUNK_SIZE)
            # One reading at a time: wait for the one just replaced to fall silent.
            playback = self.store.folder / "playback.lock"
            with locked(playback, lambda: not self._is_stopped()) as is_held:
                if is_held:
                    self._speak(chunks, language, voice)
        finally:
            self.store.end_job(self.session, self.job)

    def _is_stopped(self) -> bool:
        return not self.store.is_current(self.session, self.job)

    def _speak(self, chunks: list[str], language: Language, voice: Voice) -> None:
        sounds = queue.Queue(maxsize=2)
        with tempfile.TemporaryDirectory(
                prefix="read-aloud-", ignore_cleanup_errors=True) as folder:
            producer = threading.Thread(
                target=self._produce, args=(chunks, language, voice, Path(folder), sounds))
            producer.start()
            while not self._is_stopped():
                try:
                    sound = sounds.get(timeout=POLL_S)
                except queue.Empty:
                    if producer.is_alive():
                        continue
                    break
                if sound is None:
                    break
                self._play(sound)
            winsound.PlaySound(None, 0)
            producer.join()

    def _produce(self, chunks: list[str], language: Language, voice: Voice,
                 folder: Path, sounds: queue.Queue) -> None:
        with local_endpoint() as environment:
            for index, chunk in enumerate(chunks):
                if self._is_stopped():
                    return
                sound = folder / f"{index}.wav"
                process = self.library.synthesize(language, voice, chunk, sound, environment)
                if self._is_done(process):
                    self._put(sounds, sound)
        self._put(sounds, None)

    def _put(self, sounds: queue.Queue, item: Path | None) -> None:
        while not self._is_stopped():
            try:
                sounds.put(item, timeout=POLL_S)
                return
            except queue.Full:
                pass

    def _is_done(self, process: subprocess.Popen) -> bool:
        _, errors = process.communicate(timeout=SYNTHESIS_TIMEOUT_S)
        if process.returncode != 0:
            (self.store.folder / "error.log").write_bytes(errors[-2000:])
        return process.returncode == 0

    def _play(self, sound: Path) -> None:
        set_volume(sound, self.store.settings()["volume"])
        with wave.open(str(sound)) as wav:
            end = time.monotonic() + wav.getnframes() / wav.getframerate()
        winsound.PlaySound(str(sound), winsound.SND_FILENAME | winsound.SND_ASYNC)
        while time.monotonic() < end and not self._is_stopped():
            time.sleep(POLL_S)


def set_volume(sound: Path, percent: int) -> None:
    """Scales a 16-bit sound file in place."""
    with wave.open(str(sound)) as wav:
        parameters = wav.getparams()
        samples = array.array("h", wav.readframes(parameters.nframes)) \
            if parameters.sampwidth == 2 and percent != 100 else None
    if samples is not None:
        scaled = array.array("h", (sample * percent // 100 for sample in samples))
        with wave.open(str(sound), "wb") as wav:
            wav.setparams(parameters)
            wav.writeframes(scaled.tobytes())
