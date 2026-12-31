"""run.py's lint line. Run: cd <skill>/_shared/editing/motion-graphic-libraries && ~/.goat-editor/venv/bin/python -B -m unittest test_run"""
import unittest

import run


class LintLine(unittest.TestCase):
    def test_a_pass_says_lint_ok(self):
        self.assertEqual(run.lint_line("0 errors, 2 warnings"), "lint ok (0 errors, 2 warnings)")

    def test_errors_or_unreadable_output_stop(self):
        for out in ("1 error, 0 warnings", "something else"):
            with self.assertRaises(SystemExit):
                run.lint_line(out)


if __name__ == "__main__":
    unittest.main()
