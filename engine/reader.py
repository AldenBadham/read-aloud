"""Reads a text aloud: synthesis in a thread, playback in order (Windows)."""

import json
import msvcrt
import os
import queue
import subprocess
import sys
import tempfile
import threading
import time
import wave
import winsound
from pathlib import Path
from typing import BinaryIO

import speech_text
from config import ENGINE_DIR, Config, Paths
from store import Store

SYNTHESIS_TIMEOUT_S = 120
POLL_S = 0.04


def launch(paths: Paths, store: Store, session: str, text: str) -> None:
    """Starts a detached reading, so the caller gets its answer at once."""
    job = store.start_job(session)
    process = subprocess.Popen(
        [sys.executable, "-I", "-B", ENGINE_DIR,
         "--data", paths.data, "--session", session, "read", job],
        stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        creationflags=subprocess.CREATE_NO_WINDOW | subprocess.CREATE_NEW_PROCESS_GROUP,
        cwd=paths.data)
    process.stdin.write(text.encode("utf-8"))
    process.stdin.close()


class Reader:
    def __init__(self, config: Config, paths: Paths, store: Store,
                 session: str, job: str) -> None:
        self.config = config
        self.paths = paths
        self.store = store
        self.session = session
        self.job = job
        self.voice = store.voice(session)

    def read(self, text: str) -> None:
        try:
            chunks = speech_text.split(
                speech_text.clean(text, self._lexicon()), self.config.chunk_size)
            # One reading at a time: wait for the one just replaced to fall silent.
            with open(self.paths.state / "playback.lock", "a+b") as lock:
                if self._acquire(lock):
                    self._speak(chunks)
        finally:
            self.store.end_job(self.session, self.job)

    def _is_stopped(self) -> bool:
        return not self.store.is_current(self.session, self.job)

    def _lexicon(self) -> dict[str, str]:
        try:
            return json.loads(self.paths.lexicon.read_text(encoding="utf-8"))
        except FileNotFoundError:
            return {}

    def _acquire(self, lock: BinaryIO) -> bool:
        while not self._is_stopped():
            try:
                lock.seek(0)
                msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
                return True
            except OSError:
                time.sleep(POLL_S)
        return False

    def _speak(self, chunks: list[str]) -> None:
        sounds = queue.Queue(maxsize=2)
        with tempfile.TemporaryDirectory(
                prefix="read-aloud-", ignore_cleanup_errors=True) as folder:
            producer = threading.Thread(
                target=self._produce, args=(chunks, Path(folder), sounds))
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

    def _produce(self, chunks: list[str], folder: Path, sounds: queue.Queue) -> None:
        for index, chunk in enumerate(chunks):
            if self._is_stopped():
                return
            sound = folder / f"{index}.wav"
            if self._synthesize(chunk, sound):
                self._put(sounds, sound)
        self._put(sounds, None)

    def _put(self, sounds: queue.Queue, item: Path | None) -> None:
        while not self._is_stopped():
            try:
                sounds.put(item, timeout=POLL_S)
                return
            except queue.Full:
                pass

    def _synthesize(self, chunk: str, sound: Path) -> bool:
        result = subprocess.run(
            [self.paths.synthesizer, "generate", "-q",
             "--language", self.config.speech_language, "--voice", self.voice,
             f"--text={chunk}", "--output-path", sound],
            env={**os.environ, "HF_HOME": str(self.paths.model), "HF_HUB_OFFLINE": "1"},
            creationflags=subprocess.CREATE_NO_WINDOW | subprocess.BELOW_NORMAL_PRIORITY_CLASS,
            stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, timeout=SYNTHESIS_TIMEOUT_S)
        if result.returncode != 0:
            (self.paths.state / "error.log").write_bytes(result.stderr[-2000:])
        return result.returncode == 0

    def _play(self, sound: Path) -> None:
        with wave.open(str(sound)) as wav:
            end = time.monotonic() + wav.getnframes() / wav.getframerate()
        winsound.PlaySound(str(sound), winsound.SND_FILENAME | winsound.SND_ASYNC)
        while time.monotonic() < end and not self._is_stopped():
            time.sleep(POLL_S)
