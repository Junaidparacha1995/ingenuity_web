"""Vercel entrypoint: runs the existing router (chat, contact, health, clean URLs)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from server import RouterHandler  # noqa: E402


class handler(RouterHandler):
    pass
