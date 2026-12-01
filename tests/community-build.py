# SPDX-License-Identifier: AGPL-3.0-only
import pathlib
import subprocess
import sys
import tempfile
import unittest

SCRIPT = pathlib.Path(__file__).resolve().parents[1] / 'tools' / 'community-source.py'
AGPL = '// SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-SEL\n'
SEL = '// SPDX-License-Identifier: LicenseRef-SEL\n'


class CommunitySource(unittest.TestCase):
    def prepare(self, files):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        source, dest = [pathlib.Path(tmp.name) / p for p in ('src', 'out')]
        source.mkdir()
        for filename, content in files.items():
            (source / filename).write_text(content)
        proc = subprocess.run([sys.executable, SCRIPT, source, dest], capture_output=True, text=True)
        return proc, dest

    def test_excludes_proprietary_modules_and_preserves_adjacent_permission_checks(self):
        src = AGPL + 'checkPermission();\n// SPDX-SnippetBegin\n' + SEL + 'privateCode();\n// SPDX-SnippetEnd\nrender();\n'
        proc, dest = self.prepare({'route.ts': src, 'ee.ts': SEL + 'privateCode();\n'})
        self.assertEqual(proc.returncode, 0, proc.stderr)
        self.assertEqual((dest / 'route.ts').read_text(), AGPL + 'checkPermission();\nrender();\n')
        self.assertFalse((dest / 'ee.ts').exists())

    def test_unknown_licenses_and_malformed_boundaries_are_not_publishable(self):
        for src in ['hello();', '// SPDX-License-Identifier: LicenseRef-Unknown\nx();',
                    AGPL + '// SPDX-SnippetBegin\n' + SEL + 'x();',
                    AGPL + '// SPDX-SnippetEnd\n', AGPL + SEL + 'privateCode();']:
            with self.subTest(src=src):
                proc, _ = self.prepare({'component.tsx': src})
                self.assertNotEqual(proc.returncode, 0)
                self.assertIn('component.tsx', proc.stderr)


if __name__ == '__main__':
    unittest.main()
