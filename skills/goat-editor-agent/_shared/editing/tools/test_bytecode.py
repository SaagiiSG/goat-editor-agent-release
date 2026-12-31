"""Tools the docs run directly never write __pycache__ next to themselves (the skill folder is not the buyer's).
Run: ~/.goat-editor/venv/bin/python -B -m unittest tools.test_bytecode (from _shared/editing)"""
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent


class NoBytecode(unittest.TestCase):
    def test_tools_with_local_imports_write_no_pycache(self):
        d = Path(tempfile.mkdtemp())    # copies, so a failing run never writes inside the skill
        for f in ("hdrmap.py", "prep_broll.py", "make_master.py"):
            shutil.copy(HERE / f, d / f)
        env = {k: v for k, v in os.environ.items() if k != "PYTHONDONTWRITEBYTECODE"}
        for f in ("prep_broll.py", "make_master.py"):
            subprocess.run([sys.executable, str(d / f)], env=env, capture_output=True, timeout=60)
        self.assertFalse((d / "__pycache__").exists(), sorted(p.name for p in (d / "__pycache__").glob("*")) if (d / "__pycache__").exists() else "")


if __name__ == "__main__":
    unittest.main()
