"""Minimalny serwer HTTP: pliki statyczne edytora + zapis/odczyt ukladu jako JSON."""

from __future__ import annotations

import json
import os
import re
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

STATIC_DIR = Path(__file__).parent / "static"

# Serwowane sa tylko pliki lezace bezposrednio w static/ o prostej nazwie (bez "/" i ".."),
# wiec nowy plik .js/.css nie wymaga restartu serwera.
STATIC_NAME = re.compile(r"^/([A-Za-z0-9_-]+\.(html|js|css|svg))$")
CONTENT_TYPES = {
    "html": "text/html; charset=utf-8",
    "js": "text/javascript; charset=utf-8",
    "css": "text/css; charset=utf-8",
    "svg": "image/svg+xml",
}

MAX_BODY = 5 * 1024 * 1024
EMPTY_LAYOUT = {"racks": []}


class LayoutStore:
    """Trzyma uklad szaf w jednym pliku JSON."""

    def __init__(self, path: str | os.PathLike) -> None:
        self.path = Path(path)
        self._lock = threading.Lock()

    def load(self) -> dict:
        with self._lock:
            try:
                return json.loads(self.path.read_text(encoding="utf-8"))
            except FileNotFoundError:
                return dict(EMPTY_LAYOUT)

    def save(self, layout: dict) -> None:
        if not isinstance(layout, dict) or not isinstance(layout.get("racks"), list):
            raise ValueError("layout must be an object with a 'racks' list")
        with self._lock:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            tmp = self.path.with_suffix(self.path.suffix + ".tmp")
            tmp.write_text(json.dumps(layout, ensure_ascii=False, indent=2), encoding="utf-8")
            os.replace(tmp, self.path)


def _make_handler(store: LayoutStore) -> type[BaseHTTPRequestHandler]:
    class Handler(BaseHTTPRequestHandler):
        def _send(self, status: int, body: bytes, content_type: str) -> None:
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(body)

        def _send_json(self, status: int, payload: dict) -> None:
            self._send(status, json.dumps(payload, ensure_ascii=False).encode("utf-8"),
                       "application/json; charset=utf-8")

        def do_GET(self) -> None:  # noqa: N802
            path = self.path.split("?", 1)[0]
            if path == "/api/layout":
                self._send_json(200, store.load())
                return
            match = STATIC_NAME.match("/index.html" if path == "/" else path)
            file = STATIC_DIR / match.group(1) if match else None
            if file is None or not file.is_file():
                self._send_json(404, {"error": "not found"})
                return
            self._send(200, file.read_bytes(), CONTENT_TYPES[match.group(2)])

        def do_PUT(self) -> None:  # noqa: N802
            if self.path.split("?", 1)[0] != "/api/layout":
                self._send_json(404, {"error": "not found"})
                return
            try:
                length = int(self.headers.get("Content-Length", "0"))
            except ValueError:
                length = -1
            if length < 0 or length > MAX_BODY:
                self._send_json(413, {"error": "body too large"})
                return
            try:
                store.save(json.loads(self.rfile.read(length).decode("utf-8")))
            except (ValueError, UnicodeDecodeError) as exc:
                self._send_json(400, {"error": str(exc)})
                return
            self._send_json(200, {"ok": True})

        def log_message(self, fmt: str, *args) -> None:  # cisza w konsoli
            pass

    return Handler


def make_server(host: str = "127.0.0.1", port: int = 8765,
                data_path: str | os.PathLike = "data/layout.json") -> ThreadingHTTPServer:
    return ThreadingHTTPServer((host, port), _make_handler(LayoutStore(data_path)))
