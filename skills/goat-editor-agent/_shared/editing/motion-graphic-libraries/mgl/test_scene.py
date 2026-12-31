"""Walk mode's "label" scene draw: a pill sized to its text, inside the safe area.
Run: cd <skill>/_shared/editing/motion-graphic-libraries && ~/.goat-editor/venv/bin/python -B -m unittest mgl.test_scene
"""
import re
import unittest

from mgl import scene


def pill(text, **kw):
    """-> (absolute left, absolute right, font size) of the label's pill."""
    it = {"draw": "label", "text": text, **kw}
    svg, _ = scene.build({"items": [it], "h": 140}, "g", 0, 3, lambda a: 0.0)
    tx, ty, s = map(float, re.search(r'translate\(([-\d.]+),([-\d.]+)\) scale\(([-\d.]+)\)', svg).groups())
    w = float(re.search(r'<rect[^>]* width="([-\d.]+)"', svg).group(1))
    left = float(re.search(r'<rect[^>]* x="([-\d.]+)"', svg).group(1))
    size = float(re.search(r'<text[^>]*font-size="([-\d.]+)"', svg).group(1))
    return tx + s * left, tx + s * (left + w), size


class Label(unittest.TestCase):
    def test_grows_with_text(self):
        a, b = pill("Гель"), pill("Гель удаан тэсдэг")
        self.assertGreater(b[1] - b[0], a[1] - a[0])

    def test_long_text_shrinks_and_fits(self):
        l, r, size = pill("Барааныхаа бичлэг эсвэл зураг илгээнэ үү")
        self.assertLess(size, 52)
        self.assertLessEqual(r - l, 840)

    def test_stays_in_safe_area(self):
        for x in (0, 60, 540, 1020, 1080, None):    # None: no x given
            l, r, _ = pill("Гель", **({} if x is None else {"x": x}))
            self.assertGreaterEqual(l, 120 - 0.1)
            self.assertLessEqual(r, 960 + 0.1)

    def test_escapes_xml(self):
        svg, _ = scene.build({"items": [{"draw": "label", "text": "A & <B>"}]}, "g", 0, 3, lambda a: 0.0)
        self.assertIn("A &amp; &lt;B&gt;", svg)

    def test_uses_passed_font(self):
        items = [{"draw": "label", "text": "x"}, {"draw": "chip", "text": "y"}]
        svg, _ = scene.build({"items": items}, "g", 0, 3, lambda a: 0.0, font="'Foo Bar',sans-serif")
        self.assertIn("'Foo Bar',sans-serif", svg)
        self.assertNotIn("Source Code Pro", svg)


if __name__ == "__main__":
    unittest.main()
