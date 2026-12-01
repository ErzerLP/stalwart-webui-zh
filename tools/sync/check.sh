#!/usr/bin/env bash
set -euo pipefail
sha=$(jq -er '.server.sha | select(test("^[0-9a-f]{40}$"))' localization/upstream.json)
version=$(jq -r '.webui.tag' localization/upstream.json)
[[ $version == "v$(node -p "require('./package.json').version")" ]] || { echo 'package.json 与 WebUI 版本锁不一致'; exit 1; }
schema=$(mktemp)
trap 'rm -f "$schema"' EXIT
curl --fail --silent --show-error --location --retry 3 --max-time 90 \
  "https://raw.githubusercontent.com/stalwartlabs/stalwart/$sha/resources/schema/schema_oss.json.gz" -o "$schema"
status=0
if [[ -f localization/REVIEW_REQUIRED.md ]]; then cat localization/REVIEW_REQUIRED.md; status=1; fi
node tools/check-strings.mjs || status=1
node tools/check-schema.mjs "$schema" || status=1
exit "$status"
