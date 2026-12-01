"""Vercel entrypoint: runs the existing router (chat, contact, health, clean URLs)."""
import sys
from pathlib import Path
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from server import RouterHandler  # noqa: E402


class handler(RouterHandler):
    def do_POST(self) -> None:
        # Vercel rewrites append "?path=<segment>" to the request URL, but the
        # router matches POST routes on the exact path, so drop the query string.
        self.path = urlsplit(self.path).path
        super().do_POST()
