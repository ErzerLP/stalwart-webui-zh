#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-only
set -euo pipefail
repo=$(cd "$(dirname "$0")/.." && pwd)
cd "$repo"
if [[ ! -x node_modules/.bin/vite ]]; then npm ci --no-audit --no-fund; fi
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT

# No local .env files or inherited VITE_* variables (including bearer tokens)
# belong in a release. Only stage the code that will actually be distributed.
python3 tools/community-source.py src "$stage/src"
cp index.html package{,-lock}.json tsconfig*.json vite.config.ts "$stage/"
mkdir "$stage/public"
for asset in public/*; do
    case "$asset" in
        public/favicon.ico|public/logo.svg|public/oauth-client.json) cp "$asset" "$stage/public/" ;;
        *) echo "Review the license of the new public asset: $asset" >&2; exit 1 ;;
    esac
done
ln -s "$repo/node_modules" "$stage/node_modules"
mkdir -p "$repo/.ignore"
workspace_revision=$(git rev-parse HEAD)
slug=${GITHUB_REPOSITORY:-ErzerLP/stalwart-webui-zh}
cd "$stage"
for v in ${!VITE_@}; do unset "$v"; done
npm run build

cp "$repo/LICENSES/AGPL-3.0-only.txt" dist/LICENSES/
for pkg in inter jetbrains-mono plus-jakarta-sans; do
    cp "node_modules/@fontsource-variable/$pkg/LICENSE" "dist/LICENSES/font-$pkg.txt"
done
# CSS imports are processed before Vite collects JavaScript licenses.
for pkg in tailwindcss tw-animate-css; do
    cp "node_modules/$pkg/LICENSE" "dist/LICENSES/$pkg.txt"
done
for notice in src/i18n/NOTICE*.txt; do
    if [[ -f "$notice" ]]; then cp "$notice" dist/LICENSES/; fi
done
cat > SOURCE.txt <<EOF
Stalwart WebUI 社区版 · 简体中文
上游：https://github.com/stalwartlabs/webui
原作者：Stalwart Labs LLC
本分支提供简体中文界面与社区版打包，修改来源：https://github.com/$slug/tree/$workspace_revision
代码许可证：GNU AGPL 3.0 (only)，见 LICENSES/AGPL-3.0-only.txt。第三方通知见 LICENSES/。
随包 community-source.tar.gz 包含构建本界面的社区版源代码和依赖锁文件，无须以 GitHub 链接为准。
重建前端：解压源码，在该目录执行 npm ci 和 npm run build（Node.js 22.19+）。
EOF
cp SOURCE.txt dist/
tar -czf dist/community-source.tar.gz src public SOURCE.txt index.html package*.json tsconfig*.json vite.config.ts -C dist LICENSES

# Validate before atomically replacing a previous working build. Keep the
# server's manifest (id/version/minServerVersion) exactly as Vite emitted it.
python3 - "$repo/.ignore" <<'PY'
import json, os, sys, tempfile, zipfile
from pathlib import Path
root = Path('dist')
pkg = json.loads(Path('package.json').read_text())
manifest = json.loads((root / 'stalwart-app.json').read_text())
if (manifest['id'], manifest['version'], manifest['minServerVersion']) != (
        'webui', pkg['version'], pkg['stalwart']['minServerVersion']):
    raise SystemExit('Invalid Stalwart application manifest')
for name in ['index.html', 'oauth-client.json', 'LICENSES/dependencies.md', 'LICENSES/AGPL-3.0-only.txt', 'community-source.tar.gz']:
    if not (root / name).stat().st_size:
        raise SystemExit(f'Missing or empty required asset: {name}')
file = tempfile.NamedTemporaryFile(dir=sys.argv[1], suffix='.zip', delete=False)
try:
    with file, zipfile.ZipFile(file, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
        for entry in sorted(root.rglob('*')):
            if entry.is_file():
                archive.write(entry, entry.relative_to(root))
    os.replace(file.name, Path(sys.argv[1]) / 'webui.zip')
finally:
    Path(file.name).unlink(missing_ok=True)
PY
echo "Built $repo/.ignore/webui.zip"
