"""Walk mode's style step: spec "style" over styles/defaults.json, and the caption safe zone.
Run: cd <skill>/_shared/editing/motion-graphic-libraries && ~/.goat-editor/venv/bin/python -B -m unittest mgl.test_style
"""
import json
import tempfile
import unittest
from pathlib import Path

import numpy as np

from mgl import walk

D = json.loads((Path(walk.__file__).resolve().parent.parent / "styles/defaults.json").read_text())


def rule(css, sel):
    """The body of the first CSS rule for this selector."""
    return css.split(sel + "{", 1)[1].split("}", 1)[0]


def chunks(n=3):
    return [{"start": 1.0 * k, "end": 1.0 * k + 0.8} for k in range(n)]


class StyleStep(unittest.TestCase):
    def test_no_style_gives_the_defaults_css(self):
        st = walk.style_of({})
        self.assertEqual(st["caption"], D["caption"])
        self.assertEqual(st["title"], D["title"])
        c, t = D["caption"], D["title"]
        css = walk.style_css(st)
        cap = rule(css, ".cap")
        self.assertIn(f"color:{c['fill']};font:{c['weight']} {c['size_px']}px/64px '{c['font']}'", cap)
        self.assertIn(f"text-shadow:{c['shadow']}", cap)
        self.assertIn("width:1080px", cap)
        self.assertNotIn("background", cap)
        self.assertNotIn("stroke", cap)
        self.assertNotIn(".cap .ac", css)
        self.assertIn(f"font:{t['weight']} {t['size_px']}px/.9 '{t['font']}'", rule(css, ".bg"))
        self.assertIn("text-transform:uppercase", rule(css, ".bg"))
        self.assertIn(f"color:{t['fill']}", rule(css, ".lock"))
        self.assertIn("left:120px;width:840px", rule(css, ".lock"))      # lockups wrap inside x 120-960
        self.assertIn(f"--accent:{D['accent']}", css)
        self.assertIn("inter-cyrillic-ext.woff2", css)                    # bundled Inter, Ө ө Ү ү included
        self.assertEqual(css, walk.style_css(walk.style_of({"style": {}})))

    def test_old_onest_font_set_is_a_clear_error(self):
        for fx in ("onest", {"set": "onest", "accent": "#6FA8FF"}):
            with self.assertRaises(SystemExit) as e:
                walk.style_of({"fonts": fx})
            self.assertIn('"style"', str(e.exception))
        self.assertFalse(hasattr(walk, "FONT_SETS"))

    def test_yellow_boxed_caption(self):
        st = walk.style_of({"style": {"caption": {"fill": "#FFE600", "box": True, "highlight": "#FF5CA8", "stroke": "#000000"}}})
        self.assertEqual(st["caption"]["font"], D["caption"]["font"])    # untouched keys keep the default
        css = walk.style_css(st)
        cap = rule(css, ".cap")
        self.assertIn("color:#FFE600;", cap)
        self.assertIn(f"background:{D['caption']['box_color']}", cap)
        self.assertIn("width:max-content", cap)
        self.assertIn("-webkit-text-stroke:3px #000000", cap)
        self.assertIn("color:#FF5CA8", rule(css, ".cap .ac"))
        lh, pad = walk.cap_metrics(st["caption"])
        self.assertEqual((lh, pad > 0), (64, True))

    def test_caption_y_is_clamped_into_the_safe_zone(self):
        ts, chin = np.array([0.0, 10.0]), np.array([900.0, 900.0])
        for y, h in ((1500, 64), (100, 64), (1500, 98), (2000, 64 + 124)):
            cs = chunks()
            walk.place(cs, ts, chin, y=y, h=h)
            for c in cs:
                self.assertGreaterEqual(c["yc"] - h / 2, 270, (y, h))
                self.assertLessEqual(c["yc"] + h / 2, 1248, (y, h))
        cs = chunks()
        walk.place(cs, ts, chin, y=700)
        self.assertEqual({c["yc"] for c in cs}, {700})                   # inside: kept as given
        for band, y in D["bands"].items():                                # the edit spec's band names work as y
            cs = chunks()
            walk.place(cs, ts, chin, y=walk.band_y(band))
            self.assertEqual({c["yc"] for c in cs}, {y}, band)
        self.assertEqual((walk.band_y(None), walk.band_y(500)), (None, 500))
        cs = chunks()
        walk.place(cs, ts, np.array([1400.0, 1400.0]))                    # face-follow under a low chin
        self.assertTrue(all(c["yc"] + 32 <= 1248 for c in cs))

    def test_bigger_font_gets_fewer_chars_per_caption(self):
        st = walk.style_of({"style": {"caption": {"size_px": 81}}})
        cfg = walk.captions_cfg({"captions": {"pause": 0.3}}, st)
        self.assertEqual((cfg["max_words"], cfg["pause"]), (D["captions"]["max_words"], 0.3))
        self.assertLessEqual(cfg["max_chars"], D["captions"]["max_chars"] * D["caption"]["size_px"] // 81)
        self.assertEqual(walk.captions_cfg({}, walk.style_of({}))["max_chars"], D["captions"]["max_chars"])

    def test_sound_hits_at_anchors_seconds_and_every_cut(self):
        hits = walk.sound_hits([{"at": "cuts"}, {"at": "w", "sound": "pop", "db": -24}], {"w": 1.5}.get, [1.0, 2.1])
        self.assertEqual(hits, [("tap", 1.0, -30), ("tap", 2.1, -30), ("pop", 1.5, -24)])
        with self.assertRaises(SystemExit):     # no whoosh in the engine: a clear error, not a silent ding
            walk.sound_hits([{"at": 1.0, "sound": "whoosh"}], float, [])


def tiny_project(spec):
    """A 3-second project folder with one keep, six words and a still face track, for walk.build with skip_audio."""
    d = Path(tempfile.mkdtemp())
    (d / "assets").mkdir()
    (d / "spec.json").write_text(json.dumps({"mode": "walk", **spec}))
    (d / "assets/edit-decisions.json").write_text(json.dumps({"duration": 3.0, "keeps": [{"start": 0, "end": 3.0}]}))
    words = [{"text": w, "start": 0.4 * k, "end": 0.4 * k + 0.3} for k, w in enumerate("one two three four five six".split())]
    (d / "assets/transcript.json").write_text(json.dumps({"words": words}))
    (d / "assets/face-track.json").write_text(json.dumps({"samples": [{"t": t / 2, "cx": 540, "cy": 700, "size": 300, "found": True} for t in range(7)]}))
    return d


class NoAnchors(unittest.TestCase):
    def test_spec_without_anchors_builds(self):
        d = tiny_project({})
        plan = walk.build(d, skip_audio=True)
        self.assertEqual(plan["anchors"], {})
        self.assertGreater(plan["captionChunks"], 0)

    def test_a_missing_anchor_is_a_clear_stop(self):
        d = tiny_project({"sfx": [{"at": "nope", "sound": "pop"}]})
        with self.assertRaises(SystemExit) as e:
            walk.build(d, skip_audio=True)
        self.assertIn("nope", str(e.exception))
        self.assertIn("anchors", str(e.exception))


class BoxedTitle(unittest.TestCase):
    def test_title_box_defaults_off_and_turns_on(self):
        self.assertEqual((D["title"]["box"], D["title"]["box_color"]), (False, "rgba(0,0,0,.72)"))
        self.assertNotIn("background", walk.style_css(walk.style_of({})).split(".lock{", 1)[1].split("\n", 1)[0])
        css = walk.style_css(walk.style_of({"style": {"title": {"box": True, "box_color": "#E91E8C"}}}))
        self.assertIn("background:#E91E8C", rule(css, ".bg"))
        self.assertIn("background:#E91E8C", rule(css, ".sm"))



class TitleSafeZone(unittest.TestCase):
    def test_title_top_and_bottom_stay_inside_the_safe_zone(self):
        t, ti = walk.style_of({})["title"], {"small": "a", "big": "B"}
        h = 90 + round(140 * .9) - 6                                       # small row + big row, as the CSS sets them
        self.assertEqual(walk.title_top(ti, t, 1400.0), 1248 - h)          # under a low chin: the bottom is clamped
        self.assertEqual(walk.title_top(ti, t, 100.0), 270)                # above the zone: the top is clamped
        self.assertEqual(walk.title_top(ti, t, 500.0), 524)                # inside: under the chin, as before
        self.assertEqual(walk.title_top({**ti, "top": 270}, t, 1400.0), 270)
        boxed = walk.style_of({"style": {"title": {"box": True}}})["title"]
        self.assertLess(walk.title_top(ti, boxed, 1400.0), 1248 - h)       # a box adds padding, so it sits higher

    def test_build_keeps_the_title_inside_under_a_low_face(self):
        d = tiny_project({"title": {"small": "a", "big": "B", "hold": 1.0}})
        track = json.loads((d / "assets/face-track.json").read_text())
        for x in track["samples"]:
            x["cy"] = 1300                                                  # chin about 1480, below the zone
        (d / "assets/face-track.json").write_text(json.dumps(track))
        walk.build(d, skip_audio=True)
        top = int((d / "index.html").read_text().split('id="title"', 1)[1].split("top:", 1)[1].split("px", 1)[0])
        self.assertEqual(top + 90 + round(140 * .9) - 6, 1248)


if __name__ == "__main__":
    unittest.main()
