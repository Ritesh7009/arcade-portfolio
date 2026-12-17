"""Exercise the built services with disposable SQLite data, then run Chromium."""
import json
import os
import sqlite3
import subprocess
import sys
import time
from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
API = "http://127.0.0.1:4000/api"
WEB = "http://127.0.0.1:4173"
PROD = "https://ritesh.dev"


def request(path, status=200, body=None, headers=None, method=None):
    req = Request(API + path, json.dumps(body).encode() if body else None,
                  {"Content-Type": "application/json", **(headers or {})}, method=method)
    try:
        response = urlopen(req, timeout=3)
    except HTTPError as error:
        response = error
    with response:
        assert response.status == status, (path, response.status)
        return response.headers, json.loads(response.read() or b"null")


@contextmanager
def service(command, env, ready):
    proc = subprocess.Popen(command, cwd=ROOT, env=env)
    try:
        for _ in range(80):
            if proc.poll() is not None:
                raise RuntimeError("Service exited before readiness")
            try:
                with urlopen(ready, timeout=2) as response:
                    if response.status == 200:
                        break
            except (URLError, TimeoutError):
                pass
            time.sleep(.25)
        else:
            raise TimeoutError(ready)
        if proc.poll() is not None:
            raise RuntimeError("Service did not start")
        yield
    finally:
        proc.terminate()
        try:
            proc.wait(10)
        except subprocess.TimeoutExpired:
            proc.kill()
            proc.wait()
            raise
        if ready == API + "/health":
            assert proc.returncode == 0, "API shutdown failed"


def verify(tmp):
    db = tmp / "nested" / "arcade.db"
    snapshot, restored = tmp / "snapshot.db", tmp / "restored.db"
    env = dict(os.environ, PORT="4000", NODE_ENV="production", DB_PATH=str(db),
               ALLOW_JSON_FALLBACK="false", CONTACT_WEBHOOK_URL="",
               CORS_ORIGINS=f"{PROD},https://www.ritesh.dev,{WEB}")
    api = ["node", "backend/dist/index.js"]
    health = API + "/health"
    message = "Hello!\n\nनमस्ते"
    with service(api, env, health):
        assert request("/health")[1]["store"] == "sqlite"
        assert request("/projects", headers={"Origin": PROD})[0]["Access-Control-Allow-Origin"] == PROD
        request("/projects", 403, headers={"Origin": PROD + ".example.org"})
        headers, _ = request("/contact", 204, method="OPTIONS", headers={
            "Origin": PROD, "Access-Control-Request-Method": "POST",
            "Access-Control-Request-Headers": "content-type"})
        assert headers["Access-Control-Allow-Origin"] == PROD
        assert "POST" in headers["Access-Control-Allow-Methods"]
        assert "content-type" in headers["Access-Control-Allow-Headers"].lower()
        request("/contact", 201, dict(name="Verifier", email="verify@example.org", message=message))
        request("/scores", 201, dict(name="RESTART", game="pong", score=11))
        request("/contacts", 404)
        subprocess.run(["node", "backend/dist/backup.js", db, snapshot], check=True, cwd=ROOT)
    subprocess.run(["node", "backend/dist/backup.js", snapshot, restored], check=True, cwd=ROOT)
    for path in (db, restored):
        env["DB_PATH"] = str(path)
        with service(api, env, health):
            assert request("/scores?game=pong")[1]["scores"][0]["name"] == "RESTART"
            conn = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
            try:
                assert conn.execute("PRAGMA journal_mode").fetchone() == ("wal",)
                assert conn.execute("SELECT message FROM contacts").fetchall() == [(message,)]
            finally:
                conn.close()
            cli = subprocess.check_output(["node", "backend/dist/contacts.js"], env=env, cwd=ROOT)
            assert message.encode() in cli
            if path == restored:
                print("PASS restart, WAL snapshot, restoration, CLI, CORS and preflight", flush=True)
                with service(["node", "frontend/node_modules/vite/bin/vite.js", "preview", "--host",
                              "127.0.0.1", "--strictPort", "--port", "4173", "frontend"],
                             env, WEB + "/"):
                    subprocess.run([sys.executable, "e2e/portfolio_e2e.py"], cwd=ROOT, check=True,
                                   env=dict(env, E2E_BASE_URL=WEB), timeout=240)
                    if os.getenv("LIGHTHOUSE_BIN"):
                        try:
                            subprocess.run([
                                os.environ["LIGHTHOUSE_BIN"], WEB, "--quiet", "--output=json",
                                "--chrome-flags=--headless --no-sandbox --disable-dev-shm-usage",
                                "--output-path=" + os.environ["LIGHTHOUSE_REPORT"],
                            ], check=True, timeout=150)
                        except (OSError, subprocess.SubprocessError) as error:
                            print(f"Advisory Lighthouse run failed: {error}", file=sys.stderr)


if __name__ == "__main__":
    with TemporaryDirectory(prefix="arcade-verify-") as directory:
        verify(Path(directory))
