"""Inventory Git objects, matching source spans and local imports, without evaluating the game."""
import argparse
import collections
import csv
import hashlib
import json
from pathlib import Path
import posixpath
import re
import subprocess


ROOT = Path(__file__).resolve().parents[1]
PROJECTS = {"game": ROOT, "server": ROOT.parent / "chokepoint-game-server",
            "ml": ROOT.parent / "chokepoint-game-ml"}
SOURCE = {".js", ".mjs", ".cjs", ".ts", ".css", ".html", ".py", ".sql",
          ".glsl", ".frag", ".vert", ".wgsl"}
ORIGINAL = "f7081ef7b2fde5880e3c58184c720b2aa3b9115efe58ff71b48f6820d4f16f90"
MARKER = re.compile(r"\b(?:SL_[A-Z_]+|SALTLINE_[A-Z_]+|[uv]Sl[A-Z]\w*|sl[A-Z]\w*|userData\.sl\b)")
IMPORT = re.compile(r"""(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*)['"](\.{1,2}/[^'"\n]+\.(?:js|cjs|mjs|json))['"]""")
HTML = re.compile(r"""<(?:link|script)\b[^>]*?\b(?:src|href)=['"]([^'"\n]+\.(?:js|css))['"]""")


def git(root, *args):
    return subprocess.check_output(["git", *args], cwd=root)


def read_tree(root, revision):
    """Read the selected commit only. Never follow symlinks or inspect ignored files."""
    tree = git(root, "ls-tree", "-rlz", revision)
    with subprocess.Popen(["git", "cat-file", "--batch"], cwd=root,
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE) as blobs:
        for entry in tree.decode().split("\0"):
            if not entry:
                continue
            meta, path = entry.split("\t", 1)
            mode, kind, oid, size = meta.split()
            if kind != "blob" or not mode.startswith("100"):
                raise ValueError("Review non-file entry " + path)
            ext = Path(path).suffix.lower()
            body = None
            if ext in SOURCE or ext in (".json", ".cpmap"):
                blobs.stdin.write((oid + "\n").encode())
                blobs.stdin.flush()
                header = blobs.stdout.readline().decode().split()
                if header != [oid, "blob", size]:
                    raise ValueError("Object mismatch " + path)
                body = blobs.stdout.read(int(size)).decode()
                if blobs.stdout.read(1) != b"\n":
                    raise ValueError("Incomplete object " + path)
            yield path, oid, int(size), body
        blobs.stdin.close()
        if blobs.wait():
            raise RuntimeError("Reading Git objects failed")


def normalize(text):
    return ["".join(line.split()) for line in text.split("\n")]


def spans(lines, index):
    """Nonoverlapping spans anchored on informative lines. Prefer the longest origin at a start."""
    previous_end = 0
    for i, line in enumerate(lines):
        if i < previous_end or line not in index:
            continue
        best = None
        for origin, j, section in index[line]:
            start, source = i, j
            while start > previous_end and source > 0 and lines[start-1] == origin[source-1]:
                start -= 1
                source -= 1
            end = i + 1
            while end < len(lines) and j + end - i < len(origin) and lines[end] == origin[j + end - i]:
                end += 1
            while start < i and len(lines[start]) < 4:
                start += 1
                source += 1
            while end > i + 1 and len(lines[end-1]) < 4:
                end -= 1
            body = lines[start:end]
            length = sum(map(len, body))
            if length < (45 if section == "markup" else 100) or sum(len(v) >= 8 for v in body) < 3:
                continue
            if best is None or length > best["chars"]:
                best = dict(lines=[start+1, end], source=[source+1, source+end-start],
                            section=section, chars=length)
        if best:
            yield best
            previous_end = best["lines"][1]


def imports(path, text, paths):
    pattern = HTML if path.endswith(".html") else IMPORT
    for match in pattern.finditer(text):
        target = posixpath.normpath(posixpath.join(posixpath.dirname(path), match.group(1)))
        if target in paths:
            yield target


def graph(data, project):
    paths = set(data)
    edges = {p: set(imports(p, text, paths)) for p, text in data.items()}
    if project == "game":
        # The scene import is a runtime concatenation over the validated registry.
        for row in json.loads(data["registry.json"]):
            if "package" not in row:
                scene = "maps/official/" + row["id"] + "/scene.js"
                if scene not in paths:
                    raise ValueError("Missing official scene " + scene)
                edges["engine/start.js"].add(scene)
    reverse = collections.defaultdict(list)
    for source, targets in edges.items():
        for target in targets:
            reverse[target].append(source)
    reach = {}
    for root in ("chokepoint.html", "engine/simulation/frimas.js", "engine/simulation/prediction.js",
                 "index.html", "src/server.mjs", "sites-browser/worker.mjs", "public/client.js"):
        if root not in paths:
            continue
        queue = collections.deque([root])
        seen = {root}
        while queue:
            for path in edges[queue.popleft()] - seen:
                seen.add(path)
                queue.append(path)
        reach[root] = sorted(seen)
    return {"imports": {p: sorted(e) for p, e in edges.items() if e},
            "importers": {p: sorted(reverse[p]) for p in sorted(reverse)}, "reachable": reach}


def export_review(result, report, destination, fragment):
    """Join only reports from the same three commits and the same source artifact."""
    if report["reference"]["sha256"] != result["originalSha256"]:
        raise ValueError("Reference artifacts differ")
    for project, snapshot in result["projects"].items():
        name = PROJECTS[project].name
        if report["commits"].get(name) != snapshot["commit"]:
            raise ValueError("JavaScript and surface scans use different revisions of " + name)
    with (destination / "register.csv").open("w", newline="") as reg, \
            (destination / "regions.csv").open("w", newline="") as regions:
        rows = csv.writer(reg, lineterminator="\n")
        details = csv.writer(regions, lineterminator="\n")
        rows.writerow(["project", "path", "evidence", "exact", "renamed", "outermost", "token_runs",
                       "matching_lines", "bundled_library_lines", "marker_lines", "importers",
                       "headless_import", "frimas_fragment", "first_surface_line", "original_surface_line"])
        details.writerow(["project", "path", "evidence", "target_start", "target_end",
                          "reference_start", "reference_end"])
        for project, snapshot in result["projects"].items():
            name = PROJECTS[project].name
            entries = {f["path"]: f for f in report["files"] if f["repository"] == name and
                       (f.get("exact") or f.get("renamed") or f.get("runs"))}
            graph_data = snapshot["graph"]
            simulation = graph_data["reachable"].get("engine/simulation/frimas.js", [])
            for path in sorted(set(entries) | set(snapshot["matches"])):
                file = entries.get(path, {})
                signals = snapshot["matches"].get(path, {})
                runs = signals.get("runs", [])
                markers = signals.get("markerLines", [])
                first = [markers[0] if markers else "", ""]
                if runs:
                    primary = next((r for r in runs if r["section"] != "bundled-library"), runs[0])
                    first = [primary["lines"][0], primary["source"][0]]
                lines = collections.Counter()
                for run in runs:
                    kind = run["section"]
                    begin, end = run["lines"]
                    lines[kind] += end - begin + 1
                    details.writerow([project, path, kind, begin, end, *run["source"]])
                evidence = ("function" if file.get("exact") or file.get("renamed") else
                            "tokens" if file else "style" if lines["style"] else
                            "markup" if lines["markup"] else "game text" if lines["game"] else
                            "interface" if markers else "library only")
                numeric = [file.get(key, 0) for key in ("exact", "renamed", "outermost", "runs")]
                packed = int(path in fragment) if project == "game" and fragment is not None else ""
                rows.writerow([project, path, evidence, *numeric, lines["game"]+lines["style"]+lines["markup"],
                               lines["bundled-library"], len(markers), len(graph_data["importers"].get(path, [])),
                               int(path in simulation) if project == "game" else "", packed, *first])


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--original", type=Path, default=ROOT.parent / "saltline-remix/original.html")
    cli.add_argument("--ref", default="pre-saltline-rewrite-v1")
    cli.add_argument("--out", required=True, type=Path)
    cli.add_argument("--js-report", type=Path, help="summary.json from saltline-js-inventory.mjs")
    cli.add_argument("--frimas", type=Path, help="Relative asset paths from a local Frimas export, one per line")
    args = cli.parse_args()
    raw = args.original.read_bytes()
    if hashlib.sha256(raw).hexdigest() != ORIGINAL:
        raise ValueError("Unexpected original.html. Review section boundaries before comparing.")
    original = normalize(raw.decode())
    index = collections.defaultdict(list)
    for i, line in enumerate(original):
        if len(line) >= 16:
            section = ("style" if i < 336 else "markup" if i < 345 else
                       "bundled-library" if i < 4177 else "game")
            index[line].append((original, i, section))

    args.out.mkdir(parents=True, exist_ok=True)
    result = {"originalSha256": ORIGINAL, "projects": {}}
    with (args.out / "files.csv").open("w", newline="") as out:
        writer = csv.writer(out)
        writer.writerow(["project", "path", "blob", "bytes", "review", "runs", "markerLines"])
        for project, root in PROJECTS.items():
            revision = git(root, "rev-parse", "--verify", "--end-of-options", args.ref + "^{commit}").decode().strip()
            counts = collections.Counter()
            matches, data = {}, {}
            for path, oid, size, text in read_tree(root, revision):
                runs, markers = [], []
                category = "metadata only"
                if text is not None:
                    ext = Path(path).suffix.lower()
                    category = "source" if ext in SOURCE else "data"
                    if category == "data":
                        json.loads(text)
                    if path.startswith("vendor/"):
                        category = "vendor"
                    data[path] = text
                    runs = list(spans(normalize(text), index))
                    markers = [n for n, line in enumerate(text.split("\n"), 1) if MARKER.search(line)]
                    if runs or markers:
                        matches[path] = {"runs": runs, "markerLines": markers}
                counts[category] += 1
                writer.writerow([project, path, oid, size, category, len(runs), len(markers)])
            result["projects"][project] = {"commit": revision, "counts": counts, "matches": matches,
                                           "graph": graph(data, project)}
            print(project, revision, dict(counts), len(matches), "files with signals")
    (args.out / "surfaces.json").write_text(json.dumps(result, indent=2, sort_keys=True) + "\n")
    if args.js_report:
        fragment = set(args.frimas.read_text().splitlines()) if args.frimas else None
        if fragment is not None and not {"chokepoint.html", "engine/simulation/frimas.js"} <= fragment:
            raise ValueError("Unrecognized Frimas file list")
        export_review(result, json.loads(args.js_report.read_text()), args.out, fragment)


if __name__ == "__main__":
    main()
