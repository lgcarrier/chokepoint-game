"""Small synthetic inputs for the source spans and local module graph."""
import collections
import csv
import runpy
import tempfile
import unittest
from pathlib import Path

scan = runpy.run_path(str(Path(__file__).with_name("saltline-surfaces.py")))


class InventoryTests(unittest.TestCase):
    def test_spans_keep_line_locations_and_ignore_trivia(self):
        lines = ["const temporary = someOtherFunction(a, b, c);",
                 "const second = aReallySpecificCalculation(a, b);",
                 "return [temporary, second, 0, 1, 2, 3, 4, 5];"]
        source = scan["normalize"]("\n" + "\n".join(lines))
        index = collections.defaultdict(list)
        for i, key in enumerate(source):
            if len(key) >= 16:
                index[key].append((source, i, "game"))
        target = scan["normalize"]("let q = 0;\n\n" + "\n".join(lines).replace(" ", "  "))
        hits = list(scan["spans"](target, index))
        self.assertEqual(len(hits), 1)
        self.assertEqual(hits[0]["lines"], [3, 5])
        self.assertEqual(hits[0]["source"], [2, 4])
        self.assertFalse(list(scan["spans"](target[:-1], index)))

    def test_dynamic_maps_html_and_cycles(self):
        pages = {"chokepoint.html": '<script src="engine/start.js"></script>',
                 "engine/start.js": "import('./runtime.js');",
                 "engine/runtime.js": "import '../loop.js';",
                 "loop.js": "import './engine/start.js';",
                 "registry.json": '[{"id":"sample"},{"id":"packed","package":"cpmap/2"}]',
                 "maps/official/sample/scene.js": ""}
        graph = scan["graph"](pages, "game")
        self.assertEqual(set(graph["reachable"]["chokepoint.html"]), set(pages)-{"registry.json"})
        self.assertEqual(graph["importers"]["engine/start.js"], ["chokepoint.html", "loop.js"])

    def test_markers_are_specific(self):
        marker = scan["MARKER"]
        for word in ("uSlWet", "SL_TRIPLANAR", "material.userData.sl"):
            self.assertTrue(marker.search(word))
        for word in ("slide", "slug", "audits", "userData.slot"):
            self.assertFalse(marker.search(word))

    def test_register_keeps_library_spans_separate_and_rejects_stale_inputs(self):
        target = "engine/example.js"
        hits = [{"section": "bundled-library", "lines": [3, 6], "source": [30, 33]},
                {"section": "game", "lines": [11, 19], "source": [50, 58]}]
        graph = {"reachable": {"engine/simulation/frimas.js": [target]}, "importers": {}}
        snapshot = {"commit": "a", "graph": graph, "matches": {target: {"runs": hits}}}
        result = {"originalSha256": "hash", "projects": {"game": snapshot}}
        name = scan["PROJECTS"]["game"].name
        report = {"reference": {"sha256": "hash"}, "commits": {name: "a"},
                  "files": [{"repository": name, "path": target, "exact": 3}]}
        with tempfile.TemporaryDirectory() as folder:
            out = Path(folder)
            scan["export_review"](result, report, out, {target})
            with (out / "register.csv").open() as f:
                row, = csv.DictReader(f)
            self.assertEqual([row[k] for k in ("exact", "matching_lines", "bundled_library_lines",
                                               "headless_import", "frimas_fragment", "first_surface_line")],
                             ["3", "9", "4", "1", "1", "11"])
            previous = (out / "register.csv").read_bytes()
            for stale in (dict(report, commits={name: "b"}), dict(report, reference={"sha256": "other"})):
                with self.assertRaises(ValueError):
                    scan["export_review"](result, stale, out, None)
                self.assertEqual((out / "register.csv").read_bytes(), previous)


if __name__ == "__main__":
    unittest.main()
