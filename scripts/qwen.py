#!/usr/bin/env python3
"""Ask the local Qwen endpoint (OpenAI-compatible, no usage cost) and print the reply.

  python3 scripts/qwen.py [--model NAME] [--system TEXT] [--schema FILE]
                          [--image PATH ...] [--max-tokens N] < prompt

At most 2 requests run at once across all callers (file-lock slots).
For bulk, low-judgment work: catalog entries, parameter extraction, screenshot triage.
"""
from __future__ import annotations

import argparse
import base64
import fcntl
import json
import mimetypes
import os
import re
import sys
import time
import urllib.error
import urllib.request
from contextlib import contextmanager
from pathlib import Path
from typing import Optional, Sequence

REPO = Path(__file__).resolve().parents[1]
DEFAULT_BASE = "http://derby2.tailb804be.ts.net:8420/v1"
DEFAULT_MODEL = "qwen-3.8"
SLOTS = 2
TIMEOUT_S = 300


class QwenError(RuntimeError):
    pass


def _api_key() -> str:
    key = os.environ.get("DERBY_API_KEY")
    if key:
        return key
    env_file = REPO / ".env"
    if env_file.exists():
        for line in env_file.read_text().splitlines():
            name, sep, value = line.strip().partition("=")
            if sep and name.strip() == "DERBY_API_KEY":
                return value.strip().strip("\"'")
    raise QwenError("DERBY_API_KEY not set (env or .env)")


@contextmanager
def _slot():
    """Hold one of SLOTS lock files for the duration of a request."""
    slot_dir = Path(os.environ.get("QWEN_SLOT_DIR") or REPO / ".claude" / "qwen-slots")
    slot_dir.mkdir(parents=True, exist_ok=True)
    handles = [open(slot_dir / ("slot-%d.lock" % i), "w") for i in range(SLOTS)]
    try:
        while True:
            for fh in handles:
                try:
                    fcntl.flock(fh, fcntl.LOCK_EX | fcntl.LOCK_NB)
                except BlockingIOError:
                    continue
                try:
                    yield
                finally:
                    fcntl.flock(fh, fcntl.LOCK_UN)
                return
            time.sleep(0.2)
    finally:
        for fh in handles:
            fh.close()


def _image_part(path: str) -> dict:
    mime = mimetypes.guess_type(path)[0] or "image/png"
    data = base64.b64encode(Path(path).read_bytes()).decode()
    return {"type": "image_url", "image_url": {"url": "data:%s;base64,%s" % (mime, data)}}


def chat(prompt: str, model: str = DEFAULT_MODEL, system: Optional[str] = None,
         schema: Optional[dict] = None, images: Sequence[str] = (),
         max_tokens: int = 4096, extra: Optional[dict] = None) -> str:
    """Send one chat request and return the assistant message content.

    extra: more request-body fields, e.g. {"reasoning_effort": "none"} to skip thinking (much faster).
    """
    messages = []
    if system:
        messages.append({"role": "system", "content": system})
    content = [{"type": "text", "text": prompt}] + [_image_part(p) for p in images]
    messages.append({"role": "user", "content": content})
    body = {"model": model, "messages": messages, "max_tokens": max_tokens}
    if extra:
        body.update(extra)
    if schema is not None:
        body["response_format"] = {"type": "json_schema",
                                   "json_schema": {"name": "out", "schema": schema, "strict": True}}
    base = os.environ.get("QWEN_BASE_URL") or DEFAULT_BASE
    req = urllib.request.Request(base.rstrip("/") + "/chat/completions",
                                 data=json.dumps(body).encode(), method="POST",
                                 headers={"Content-Type": "application/json",
                                          "Authorization": "Bearer " + _api_key()})
    with _slot():
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT_S) as resp:
                payload = json.loads(resp.read())
        except urllib.error.HTTPError as exc:
            raise QwenError("HTTP %d: %s" % (exc.code, exc.read()[:2000].decode("utf-8", "replace")))
        except urllib.error.URLError as exc:
            raise QwenError("cannot reach %s: %s" % (base, exc.reason))
    text = payload["choices"][0]["message"].get("content") or ""
    return re.sub(r"^\s*<think>.*?</think>\s*", "", text, flags=re.S)


def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--model", default=DEFAULT_MODEL)
    ap.add_argument("--system")
    ap.add_argument("--schema", help="JSON Schema file; output is compact JSON")
    ap.add_argument("--image", action="append", default=[])
    ap.add_argument("--max-tokens", type=int, default=4096)
    args = ap.parse_args(argv)
    schema = json.loads(Path(args.schema).read_text()) if args.schema else None
    try:
        out = chat(sys.stdin.read(), model=args.model, system=args.system, schema=schema,
                   images=args.image, max_tokens=args.max_tokens)
    except QwenError as exc:
        print("qwen.py: %s" % exc, file=sys.stderr)
        return 1
    if schema is not None:
        try:
            out = json.dumps(json.loads(out), separators=(",", ":"))
        except ValueError:
            print("qwen.py: reply is not valid JSON: %s" % out[:500], file=sys.stderr)
            return 1
    print(out)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
