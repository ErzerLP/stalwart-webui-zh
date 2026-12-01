"""Resolve published upstream releases; ignore rolling tags and prereleases."""
import json
import re
import subprocess
from pathlib import Path

PINS = Path("localization/upstream.json")
VERSION = re.compile(r"v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)")


def choose(current, releases):
    floor = tuple(map(int, VERSION.fullmatch(current).groups()))
    candidates = [floor]
    for row in releases:
        match = VERSION.fullmatch(row["tag_name"])
        if match and not row["draft"] and not row["prerelease"]:
            parts = tuple(map(int, match.groups()))
            if parts[0] == floor[0]:
                candidates.append(parts)
    return "v" + ".".join(map(str, max(candidates)))


def api(*args):
    return subprocess.check_output(["gh", "api", *args], text=True)


def resolve():
    pins = json.loads(PINS.read_text())
    for key, repo in (("webui", "stalwartlabs/webui"), ("server", "stalwartlabs/stalwart")):
        pages = json.loads(api(f"repos/{repo}/releases?per_page=100", "--paginate", "--slurp"))
        tag = choose(pins[key]["tag"], (row for page in pages for row in page))
        sha = api(f"repos/{repo}/commits/{tag}", "--jq", ".sha").strip()
        if not re.fullmatch("[0-9a-f]{40}", sha):
            raise ValueError(f"Invalid commit for {repo}@{tag}")
        if tag == pins[key]["tag"] and sha != pins[key]["sha"]:
            raise ValueError(f"Release tag moved: {repo}@{tag}. Review the pin.")
        pins[key] = {"tag": tag, "sha": sha}
    return pins


if __name__ == "__main__":
    print(json.dumps(resolve(), indent=2))
