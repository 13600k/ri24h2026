"""Test-only stub of the mw1max model endpoints (embeddings, rerank) and of a plain GET server.

Used by test_kblib.py and test_kb_db.py; never imported by production code.
"""
from __future__ import annotations

import hashlib
import json
import re
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


def fake_vector(text: str, dims: int) -> list:
    """Deterministic bag-of-words vector: each word adds 1 to a hashed bucket (never all zero)."""
    vec = [1e-3] * dims
    for word in re.findall(r"[a-z0-9]+", text.lower()):
        vec[int(hashlib.md5(word.encode()).hexdigest(), 16) % dims] += 1.0
    return vec


class ModelStub:
    """POST /v1/embeddings, POST /v1/rerank, GET <anything>.

    embed_fail: number of embedding requests to answer with HTTP 500 before succeeding (-1 = always).
    get_statuses: statuses for successive GETs (the last one repeats); a 200 returns get_body.
    rerank_max_chars: like llama.cpp's batch limit, a rerank request with any longer document gets HTTP 500
    "input (...) is too large to process".
    """

    def __init__(self, dims: int = 4, embed_fail: int = 0, get_statuses=(200,), get_body: bytes = b"ok",
                 rerank_max_chars: int = 0):
        self.dims, self.embed_fail, self.rerank_max_chars = dims, embed_fail, rerank_max_chars
        self.get_statuses, self.get_body = list(get_statuses), get_body
        self.requests = []
        self.lock = threading.Lock()
        stub = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def _send(self, status, payload: bytes, ctype="application/json"):
                self.send_response(status)
                self.send_header("Content-Type", ctype)
                self.send_header("Content-Length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)

            def do_GET(self):
                with stub.lock:
                    stub.requests.append({"method": "GET", "path": self.path,
                                          "ua": self.headers.get("User-Agent")})
                    n = sum(1 for r in stub.requests if r["method"] == "GET")
                    status = stub.get_statuses[min(n, len(stub.get_statuses)) - 1]
                self._send(status, stub.get_body if status == 200 else b"{}",
                           "application/octet-stream")

            def do_POST(self):
                body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                with stub.lock:
                    stub.requests.append({"method": "POST", "path": self.path, "body": body,
                                          "auth": self.headers.get("Authorization")})
                if self.path.endswith("/embeddings"):
                    with stub.lock:
                        fail = stub.embed_fail != 0
                        if stub.embed_fail > 0:
                            stub.embed_fail -= 1
                    if fail:
                        return self._send(500, b'{"error":"down"}')
                    data = [{"index": i, "embedding": fake_vector(t, stub.dims)}
                            for i, t in enumerate(body["input"])]
                    return self._send(200, json.dumps({"data": data[::-1]}).encode())
                if self.path.endswith("/rerank"):
                    if stub.rerank_max_chars and any(len(d) > stub.rerank_max_chars for d in body["documents"]):
                        return self._send(500, b'{"error":{"code":500,"message":"input (626 tokens) is too large to '
                                               b'process. increase the physical batch size"}}')
                    q = set(re.findall(r"[a-z0-9]+", body["query"].lower()))
                    scores = []
                    for i, doc in enumerate(body["documents"]):
                        words = set(re.findall(r"[a-z0-9]+", doc.lower()))
                        scores.append((i, len(q & words) / max(len(q), 1)))
                    scores.sort(key=lambda s: -s[1])
                    results = [{"index": i, "relevance_score": s} for i, s in scores[: body.get("top_n", len(scores))]]
                    return self._send(200, json.dumps({"results": results}).encode())
                self._send(404, b"{}")

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.base = "http://127.0.0.1:%d" % self.server.server_address[1]

    def posts(self, suffix: str) -> list:
        return [r for r in self.requests if r["method"] == "POST" and r["path"].endswith(suffix)]

    def close(self):
        self.server.shutdown()
        self.server.server_close()
