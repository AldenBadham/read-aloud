"""Keeps the synthesizer off the network while it reads.

Pocket TTS asks Hugging Face for another edition of its model each time it
starts, even with everything on disk, and waits long when it cannot. Here it
asks this computer instead, which answers at once that there is none.
"""

import threading
from collections.abc import Iterator
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


class NotFoundHandler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        self.send_response(404)
        self.send_header("Content-Length", "0")
        self.end_headers()

    do_HEAD = do_GET

    def log_message(self, *_: object) -> None:
        pass


@contextmanager
def local_endpoint() -> Iterator[dict[str, str]]:
    """Gives the environment that sends the synthesizer's requests here."""
    with ThreadingHTTPServer(("127.0.0.1", 0), NotFoundHandler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield {"HF_ENDPOINT": f"http://127.0.0.1:{server.server_port}",
                   "NO_PROXY": "127.0.0.1"}
        finally:
            server.shutdown()
