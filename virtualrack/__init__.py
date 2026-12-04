"""VirtualRack - prosty edytor szaf rack (przod/tyl) w przegladarce.

Uzycie jako modul w innym programie:

    from virtualrack import make_server
    server = make_server("127.0.0.1", 8765, "data/layout.json")
    server.serve_forever()
"""

from .server import LayoutStore, make_server

__all__ = ["LayoutStore", "make_server"]
