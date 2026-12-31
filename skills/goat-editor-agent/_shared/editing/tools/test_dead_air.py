"""dead_air.py with no arguments prints a usage line. Run: ~/.goat-editor/venv/bin/python -B -m unittest tools.test_dead_air (from _shared/editing)"""
import subprocess
import sys
import unittest
from pathlib import Path


class Usage(unittest.TestCase):
    def test_no_args_prints_usage_and_exits_2(self):
        r = subprocess.run([sys.executable, str(Path(__file__).with_name("dead_air.py"))], capture_output=True, text=True)
        self.assertEqual(r.returncode, 2)
        self.assertIn("usage:", r.stderr)
        self.assertNotIn("Traceback", r.stderr)


if __name__ == "__main__":
    unittest.main()
