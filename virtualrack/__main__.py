import argparse
import errno
import sys

from .server import make_server


def main() -> None:
    parser = argparse.ArgumentParser(prog="virtualrack", description="Edytor szaf rack")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--data", default="data/layout.json", help="plik z ukladem szaf")
    args = parser.parse_args()

    try:
        server = make_server(args.host, args.port, args.data)
    except OSError as exc:
        if exc.errno != errno.EADDRINUSE:
            raise
        sys.exit(f"Port {args.port} jest zajety - VirtualRack pewnie juz dziala: http://{args.host}:{args.port}\n"
                 f"Zatrzymaj tamten proces (lsof -ti tcp:{args.port} | xargs kill) albo podaj inny --port.")
    print(f"VirtualRack: http://{args.host}:{args.port}  (dane: {args.data})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
