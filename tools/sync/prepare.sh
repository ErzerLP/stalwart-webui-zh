#!/usr/bin/env bash
set -euo pipefail
pins=localization/upstream.json
next=$(mktemp)
trap 'rm -f "$next"' EXIT
python3 tools/sync/channels.py > "$next"
if jq -e --slurp '.[0] == .[1]' "$pins" "$next" >/dev/null; then
  release_tag="$(jq -r .webui.tag "$pins")-zh.$(git rev-parse --short=12 HEAD)"
  if ! gh release view "$release_tag" --repo "$GH_REPO" --json isDraft --jq .isDraft | grep -qx false; then
    echo 'repair_release=true' >> "$GITHUB_OUTPUT"
  fi
  echo '已是最新正式版。' >> "$GITHUB_STEP_SUMMARY"
  exit 0
fi
web=$(jq -r .webui.tag "$next")
server=$(jq -r .server.tag "$next")
old=$(jq -r .webui.sha "$pins")
new=$(jq -r .webui.sha "$next")
branch="sync/webui-$web-server-$server"
base=$(git rev-parse HEAD)
if ! git ls-remote --exit-code --heads origin "refs/heads/$branch" >/dev/null; then
  git switch -c "$branch"
  git fetch --no-tags https://github.com/stalwartlabs/webui.git "$old" "$new"
  bash tools/sync/apply.sh "$old" "$new"
  cp "$next" "$pins"
  git add -- "$pins"
  git -c user.name='github-actions[bot]' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -m "同步官方 WebUI $web 和服务端 schema $server"
  git push origin "HEAD:refs/heads/$branch"
fi
lookup_pr() {
  gh api --method GET "repos/$GH_REPO/pulls" -f base=main -f state=all -f head="${GH_REPO%/*}:$branch" \
    | jq -c --arg repo "$GH_REPO" --arg branch "$branch" \
      '[.[] | select(.base.repo.full_name==$repo and .head.repo.full_name==$repo and .head.ref==$branch and .base.ref=="main")] | sort_by(.number) | last'
}
record=$(lookup_pr)
pr=$(jq -r 'if .state=="open" then .number elif .state then "closed" else "" end' <<< "$record")
if [[ $pr == closed ]]; then
  echo "该版本的同步 PR 已关闭；如需重试，请重新打开。" >> "$GITHUB_STEP_SUMMARY"
  exit 0
fi
if [[ -z $pr ]]; then
  body=$(mktemp)
  cat > "$body" <<EOF
同步 [WebUI $web](https://github.com/stalwartlabs/webui/releases/tag/$web) 和 [服务端 $server](https://github.com/stalwartlabs/stalwart/releases/tag/$server)。

[查看本次检查]($GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID)。未翻译或原意变化的词条会列入检查报告；存在导入冲突时，按 localization/REVIEW_REQUIRED.md 处理后删除该文件。检查通过且基线未变时才会自动合并。
EOF
  gh pr create --repo "$GH_REPO" --base main --head "$branch" --title "同步官方 WebUI $web / Stalwart $server" --body-file "$body"
  rm -f "$body"
  record=$(lookup_pr)
  pr=$(jq -er '.number' <<< "$record")
fi
head=$(jq -er '.head.sha' <<< "$record")
remote_head=$(git ls-remote --heads origin "refs/heads/$branch" | cut -f1)
[[ $remote_head == "$head" ]]
printf 'pr=%s\nbase=%s\nhead=%s\n' "$pr" "$base" "$head" >> "$GITHUB_OUTPUT"
