"""Tests for scripts/qwen.py against a local stub of the OpenAI-compatible endpoint."""
import base64
import json
import os
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

QWEN = Path(__file__).resolve().parent / "qwen.py"
KEY = "test-key-123-abc"


class Stub:
    def __init__(self, delay=0.0, status=200, content="stub-reply"):
        self.delay, self.status, self.content = delay, status, content
        self.requests, self.in_flight, self.max_in_flight = [], 0, 0
        self.lock = threading.Lock()
        stub = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass

            def do_POST(self):
                body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                with stub.lock:
                    stub.requests.append({"path": self.path, "auth": self.headers.get("Authorization"),
                                          "body": body})
                    stub.in_flight += 1
                    stub.max_in_flight = max(stub.max_in_flight, stub.in_flight)
                time.sleep(stub.delay)
                with stub.lock:
                    stub.in_flight -= 1
                if stub.status != 200:
                    payload = json.dumps({"error": "boom"}).encode()
                else:
                    payload = json.dumps({"choices": [{"message": {"role": "assistant",
                                                                   "content": stub.content}}]}).encode()
                self.send_response(stub.status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.base = "http://127.0.0.1:%d/v1" % self.server.server_address[1]

    def close(self):
        self.server.shutdown()
        self.server.server_close()


class QwenTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.stub = None

    def tearDown(self):
        if self.stub:
            self.stub.close()
        self.tmp.cleanup()

    def start(self, **kw):
        self.stub = Stub(**kw)
        self.env = dict(os.environ, QWEN_BASE_URL=self.stub.base, DERBY_API_KEY=KEY,
                        QWEN_SLOT_DIR=os.path.join(self.tmp.name, "slots"))

    def run_qwen(self, prompt, *args):
        return subprocess.run([sys.executable, str(QWEN), *args], input=prompt,
                              capture_output=True, text=True, env=self.env, timeout=60)

    def test_sends_auth_model_and_prompt(self):
        self.start()
        r = self.run_qwen("hello there", "--model", "Qwen 3.8-LP")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(r.stdout.strip(), "stub-reply")
        req = self.stub.requests[0]
        self.assertEqual(req["path"], "/v1/chat/completions")
        self.assertEqual(req["auth"], "Bearer " + KEY)
        self.assertEqual(req["body"]["model"], "Qwen 3.8-LP")
        self.assertEqual(req["body"]["messages"][-1]["content"][0]["text"], "hello there")

    def test_schema_sets_response_format(self):
        self.start(content='{"a": 1,  "b": [2]}')
        schema = {"type": "object", "properties": {"a": {"type": "integer"}}}
        sp = Path(self.tmp.name) / "s.json"
        sp.write_text(json.dumps(schema))
        r = self.run_qwen("give json", "--schema", str(sp))
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(r.stdout.strip(), '{"a":1,"b":[2]}')
        rf = self.stub.requests[0]["body"]["response_format"]
        self.assertEqual(rf, {"type": "json_schema",
                              "json_schema": {"name": "out", "schema": schema, "strict": True}})

    def test_image_is_data_url(self):
        self.start()
        img = Path(self.tmp.name) / "shot.png"
        img.write_bytes(b"\x89PNG\r\n\x1a\nfake")
        r = self.run_qwen("describe", "--image", str(img))
        self.assertEqual(r.returncode, 0, r.stderr)
        parts = self.stub.requests[0]["body"]["messages"][-1]["content"]
        urls = [p["image_url"]["url"] for p in parts if p["type"] == "image_url"]
        self.assertEqual(urls, ["data:image/png;base64," +
                                base64.b64encode(b"\x89PNG\r\n\x1a\nfake").decode()])

    def test_chat_extra_fields_reach_the_request_body(self):
        from unittest import mock
        self.start()
        sys.path.insert(0, str(QWEN.parent))
        import qwen
        with mock.patch.dict(os.environ, {k: self.env[k] for k in ("QWEN_BASE_URL", "DERBY_API_KEY", "QWEN_SLOT_DIR")}):
            self.assertEqual(qwen.chat("hi", extra={"reasoning_effort": "none"}), "stub-reply")
        self.assertEqual(self.stub.requests[-1]["body"]["reasoning_effort"], "none")
        self.assertEqual(self.stub.requests[-1]["body"]["model"], qwen.DEFAULT_MODEL)

    def test_never_more_than_two_concurrent(self):
        self.start(delay=1.0)
        procs = [subprocess.Popen([sys.executable, str(QWEN)], stdin=subprocess.PIPE,
                                  stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
                                  env=self.env) for _ in range(4)]
        for p in procs:  # feed every process first; communicate() one-by-one would serialize them
            p.stdin.write("hi")
            p.stdin.close()
        for p in procs:
            err = p.stderr.read()
            p.wait(timeout=60)
            self.assertEqual(p.returncode, 0, err)
        self.assertEqual(len(self.stub.requests), 4)
        self.assertEqual(self.stub.max_in_flight, 2)

    def test_http_error_exits_1_without_key(self):
        self.start(status=500)
        r = self.run_qwen("hi")
        self.assertEqual(r.returncode, 1)
        self.assertIn("500", r.stderr)
        self.assertNotIn(KEY, r.stderr)


if __name__ == "__main__":
    unittest.main()
