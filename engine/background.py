"""Work that outlives the command that asked for it, and locks between processes."""

import msvcrt
import subprocess
import sys
import time
from collections.abc import Callable, Iterator
from contextlib import contextmanager
from pathlib import Path

ENGINE_DIR = Path(__file__).resolve().parent
POLL_S = 0.04


def launch(data: Path, session: str, *command: str, stdin: str = "") -> None:
    """Runs one of the engine's commands detached, so the caller answers at once."""
    process = subprocess.Popen(
        [sys.executable, "-I", "-B", ENGINE_DIR, "--data", data, "--session", session, *command],
        stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        creationflags=subprocess.CREATE_NO_WINDOW | subprocess.CREATE_NEW_PROCESS_GROUP,
        cwd=data)
    process.stdin.write(stdin.encode("utf-8"))
    process.stdin.close()


@contextmanager
def locked(file: Path, is_waiting: Callable[[], bool]) -> Iterator[bool]:
    """Holds the lock; gives False when the wait was ended first. A dead holder frees it."""
    with open(file, "a+b") as lock:
        while True:
            try:
                lock.seek(0)
                msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
                break
            except OSError:
                if not is_waiting():
                    yield False
                    return
                time.sleep(POLL_S)
        yield True
