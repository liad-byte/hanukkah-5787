#!/usr/bin/env python3
"""Static server for the Hanukkah 5787 site.
Binds an absolute directory so it never calls os.getcwd() (sandbox-denied here)."""
import http.server, socketserver, functools, sys
from pathlib import Path

DIR = str(Path(__file__).resolve().parent / "site")
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8797
Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=DIR)
socketserver.TCPServer.allow_reuse_address = True
with socketserver.TCPServer(("127.0.0.1", PORT), Handler) as httpd:
    print(f"serving {DIR} at http://localhost:{PORT}")
    httpd.serve_forever()
