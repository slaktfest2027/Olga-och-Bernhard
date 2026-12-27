"""Local preview server for the släktfest page.

Serves the site and stands in for the Google Sheet: the page posts answers to
/rsvp when it runs on localhost, and they are appended to
tools/.dev-answers.jsonl instead of the real sheet.

    python tools/dev_server.py            # http://localhost:5173
    python tools/dev_server.py --fail     # every answer fails, to see the error message
    python tools/dev_server.py --slow 3   # answers take 3 seconds
"""

import argparse
import json
import time
from datetime import datetime
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ANSWERS = Path(__file__).resolve().parent / ".dev-answers.jsonl"


class Handler(SimpleHTTPRequestHandler):
    fail = False
    slow = 0.0

    def do_POST(self):
        if self.path != "/rsvp":
            self.send_error(404)
            return
        length = int(self.headers.get("Content-Length") or 0)
        body = self.rfile.read(min(length, 100_000))
        time.sleep(self.slow)
        if self.fail:
            self.send_error(500, "Simulated failure (--fail)")
            return
        try:
            answer = json.loads(body.decode("utf-8"))
            ok = isinstance(answer.get("attending"), bool) and bool(answer.get("persons"))
        except (ValueError, AttributeError):
            answer, ok = None, False
        if ok:
            answer["received"] = datetime.now().isoformat(timespec="seconds")
            with ANSWERS.open("a", encoding="utf-8") as f:
                f.write(json.dumps(answer, ensure_ascii=False) + "\n")
        self._json({"ok": ok})

    def _json(self, obj):
        data = json.dumps(obj).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def end_headers(self):
        # Always serve the files as they are on disk right now.
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--port", type=int, default=5173)
    parser.add_argument("--fail", action="store_true", help="make every answer fail")
    parser.add_argument("--slow", type=float, default=0.0, metavar="SECONDS")
    args = parser.parse_args()

    Handler.fail = args.fail
    Handler.slow = args.slow
    server = ThreadingHTTPServer(("127.0.0.1", args.port), partial(Handler, directory=str(ROOT)))
    print(f"http://localhost:{args.port}  (answers go to {ANSWERS.name})")
    server.serve_forever()


if __name__ == "__main__":
    main()
