"""Tests for scripts/onshape-mcp.sh (loads .env, maps key names, runs onshape-mcp)."""
import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

LAUNCHER = Path(__file__).resolve().parent / "onshape-mcp.sh"
STUB_NPX = '#!/bin/sh\nenv\necho "ARGS: $*"\n'


class LauncherTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        root = Path(self.tmp.name)
        (root / "scripts").mkdir()
        (root / "bin").mkdir()
        shutil.copy(LAUNCHER, root / "scripts" / "onshape-mcp.sh")
        npx = root / "bin" / "npx"
        npx.write_text(STUB_NPX)
        npx.chmod(0o755)
        self.root = root
        env = {k: v for k, v in os.environ.items() if not k.startswith("ONSHAPE_")}
        env["PATH"] = "%s:%s" % (root / "bin", os.environ["PATH"])
        self.env = env

    def tearDown(self):
        self.tmp.cleanup()

    def run_launcher(self, dotenv):
        if dotenv is not None:
            (self.root / ".env").write_bytes(dotenv.encode())
        return subprocess.run(["sh", str(self.root / "scripts" / "onshape-mcp.sh")],
                              capture_output=True, text=True, env=self.env,
                              cwd=self.tmp.name, timeout=30)

    def test_maps_env_names(self):
        r = self.run_launcher("ONSHAPE_PUBLIC_API_KEY=pub\nONSHAPE_SECRET_API_KEY=sec\n")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("ONSHAPE_MCP_AUTH__ACCESS_KEY=pub\n", r.stdout)
        self.assertIn("ONSHAPE_MCP_AUTH__SECRET_KEY=sec\n", r.stdout)
        self.assertIn("ONSHAPE_MCP_AUTH__METHOD=basic\n", r.stdout)
        self.assertIn("ARGS: --yes onshape-mcp@0.5.3", r.stdout)

    def test_crlf_env_is_stripped(self):
        r = self.run_launcher("ONSHAPE_PUBLIC_API_KEY=pub\r\nONSHAPE_SECRET_API_KEY=sec\r\n")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertIn("ONSHAPE_MCP_AUTH__ACCESS_KEY=pub\n", r.stdout)
        self.assertIn("ONSHAPE_MCP_AUTH__SECRET_KEY=sec\n", r.stdout)

    def test_missing_key_fails_with_name(self):
        r = self.run_launcher("ONSHAPE_PUBLIC_API_KEY=pub\n")
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("ONSHAPE_SECRET_API_KEY", r.stderr)
        self.assertNotIn("ARGS:", r.stdout)

    def test_other_env_vars_not_passed_to_server(self):
        r = self.run_launcher("ONSHAPE_PUBLIC_API_KEY=pub\nONSHAPE_SECRET_API_KEY=sec\n"
                              "DERBY_API_KEY=qwen-secret\n")
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertFalse("qwen-secret" in r.stdout, "DERBY_API_KEY leaked to the server env")
        self.assertFalse("ONSHAPE_PUBLIC_API_KEY=" in r.stdout, "source key name leaked")

    def test_env_is_parsed_not_executed(self):
        marker = self.root / "pwned"
        r = self.run_launcher("ONSHAPE_USER=a b c\nONSHAPE_PASSWORD=x$(touch %s);y\n"
                              "ONSHAPE_PUBLIC_API_KEY=\"pub\"\nexport ONSHAPE_SECRET_API_KEY=sec\n" % marker)
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertFalse(marker.exists(), ".env was executed as shell")
        self.assertIn("ONSHAPE_MCP_AUTH__ACCESS_KEY=pub\n", r.stdout)
        self.assertIn("ONSHAPE_MCP_AUTH__SECRET_KEY=sec\n", r.stdout)

    def test_missing_env_file_fails(self):
        r = self.run_launcher(None)
        self.assertNotEqual(r.returncode, 0)
        self.assertIn("missing", r.stderr)
        self.assertIn(".env", r.stderr)


if __name__ == "__main__":
    unittest.main()
