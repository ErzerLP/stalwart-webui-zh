#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-only
"""Stage the community source tree. Stop for review on new SPDX conventions."""
import re
import sys
from pathlib import Path

ALLOWED = {'AGPL-3.0-only', 'AGPL-3.0-only OR LicenseRef-SEL'}
SEL = 'LicenseRef-SEL'
IDENTIFIER = re.compile(r'SPDX-License-Identifier:\s*([^\r\n]+?)(?:\s*\*/)?\s*$', re.M)


def project(text, *, code):
    kept, snippet = [], None
    for line in text.splitlines(keepends=True):
        mark = line.strip().removeprefix('//').strip()
        if mark == 'SPDX-SnippetBegin':
            if snippet is not None:
                raise ValueError('nested SPDX snippet')
            snippet = []
        elif mark == 'SPDX-SnippetEnd':
            if snippet is None or IDENTIFIER.findall(''.join(snippet)) != [SEL]:
                raise ValueError('unexpected snippet boundary or license')
            snippet = None
        elif 'SPDX-Snippet' in line:
            raise ValueError('unrecognized SPDX snippet marker')
        elif snippet is None:
            kept.append(line)
        else:
            snippet.append(line)
    if snippet is not None:
        raise ValueError('unclosed SPDX snippet')
    text = ''.join(kept)
    licenses = IDENTIFIER.findall(text)
    if licenses == [SEL]:
        return None
    if not (len(licenses) == 1 and licenses[0] in ALLOWED) and (licenses or code):
        raise ValueError(f'missing, mixed or unreviewed license: {licenses}')
    return text


def stage(source, target):
    for file in sorted(source.rglob('*')):
        if file.is_symlink():
            raise ValueError(f'{file}: symbolic links in source are unsupported')
        if not file.is_file():
            continue
        try:
            data = file.read_text()
            code = file.suffix not in {'.json', '.txt'}
            data = project(data, code=code)
        except (UnicodeError, ValueError) as exc:
            raise ValueError(f'{file}: {exc}') from exc
        if data is not None:
            dest = target / file.relative_to(source)
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(data)


if __name__ == '__main__':
    try:
        stage(*map(Path, sys.argv[1:]))
    except ValueError as exc:
        sys.exit(str(exc))
