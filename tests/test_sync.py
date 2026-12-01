import importlib.util
import subprocess
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("channels", ROOT / "tools/sync/channels.py")
channels = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(channels)


class ReleaseSelection(unittest.TestCase):
    def test_stable_same_major_numeric_never_rolls_back(self):
        tags = ["v2", "v2.9.1", "v2.10.0", "v2.11.0-rc.1", "v3.0.0", "v2.21.0", "v2.20.0"]
        rows = [dict(tag_name=t, draft=t=="v2.21.0", prerelease=t=="v2.20.0") for t in tags]
        self.assertEqual(channels.choose("v2.9.0", rows), "v2.10.0")
        self.assertEqual(channels.choose("v2.12.0", rows), "v2.12.0")


class ApplyUpdate(unittest.TestCase):
    def test_clean_release_preserves_fork_files_and_needs_no_review(self):
        with tempfile.TemporaryDirectory() as folder:
            def git(*args):
                return subprocess.check_output(["git", *args], cwd=folder, text=True).strip()
            base = Path(folder)
            git("init", "-qb", "main")
            git("config", "user.name", "test")
            git("config", "user.email", "test@example.invalid")
            (base/"app").write_text("v1")
            git("add", "app"); git("commit", "-qm", "base")
            old = git("rev-parse", "HEAD")
            git("switch", "-qc", "official")
            (base/"app").write_text("bugfix")
            git("add", "app"); git("commit", "-qm", "fix"); new = git("rev-parse", "HEAD")
            git("switch", "-q", "main")
            (base/"zh.json").write_text("中文")
            git("add", "zh.json"); git("commit", "-qm", "fork")
            subprocess.run(["bash", str(ROOT/"tools/sync/apply.sh"), old, new], cwd=folder, check=True)
            self.assertEqual((base/"app").read_text(), "bugfix")
            self.assertEqual((base/"zh.json").read_text(), "中文")
            self.assertFalse((base/"localization/REVIEW_REQUIRED.md").exists())
            self.assertEqual(git("diff", "--cached", "--name-only"), "app")

    def test_conflicting_translation_and_workflow_change_need_review(self):
        script = ROOT / "tools/sync/apply.sh"
        self.assertTrue(script.is_file(), "upstream import tool is missing")
        with tempfile.TemporaryDirectory() as folder:
            def git(*args):
                return subprocess.check_output(["git", *args], cwd=folder, text=True).strip()
            base = Path(folder)
            git("init", "-qb", "main")
            git("config","user.name","test")
            git("config","user.email","test@example.invalid")
            (base/".github/workflows").mkdir(parents=True)
            flow = base/".github/workflows/release.yml"
            flow.write_text("trusted")
            file = base/"app"
            file.write_text("upstream\n")
            git("add","app",".github/workflows/release.yml"); git("commit","-qm","base"); old=git("rev-parse","HEAD")
            git("switch","-qc","upstream")
            file.write_text("official update\n"); flow.write_text("official workflow")
            (base/"clean").write_text("new file")
            git("add","app","clean",".github/workflows/release.yml"); git("commit","-qm","release"); new=git("rev-parse","HEAD")
            git("switch","-q","main")
            file.write_text("translated\n"); git("add","app"); git("commit","-qm","translation")
            subprocess.run(["bash",str(script),old,new],cwd=folder,check=True)
            self.assertEqual(flow.read_text(), "trusted")
            self.assertEqual((base/"clean").read_text(),"new file")
            self.assertIn("app",(base/"localization/REVIEW_REQUIRED.md").read_text())
            self.assertIn("translated",file.read_text())
            self.assertIn("official update",file.read_text())
