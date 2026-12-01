#!/usr/bin/env bash
# Run only on a clean, disposable candidate branch.
set -euo pipefail
old=$1
new=$2
patch=$(mktemp)
trap 'rm -f "$patch"' EXIT
report=localization/REVIEW_REQUIRED.md
git diff --binary --full-index "$old" "$new" -- . ':(exclude).github/workflows/**' > "$patch"
if [[ -s $patch ]] && ! git apply --3way --index "$patch"; then
  if [[ -z $(git ls-files -u) ]]; then
    # If Git cannot stage any part of the patch (e.g. rename/delete),
    # present the official files for explicit three-way review, never auto-merge.
    mapfile -d '' -t changed < <(git diff --no-renames --name-only -z "$old" "$new" -- . ':(exclude).github/workflows/**')
    for path in "${changed[@]}"; do
      if git cat-file -e "$new:$path" 2>/dev/null; then
        git restore --source="$new" --staged --worktree -- "$path"
      else
        git rm --ignore-unmatch -- "$path"
      fi
    done
  else
    mapfile -d '' -t changed < <(git diff --name-only --diff-filter=U -z)
    git add -- "${changed[@]}"
  fi
  mkdir -p localization
  {
    echo '上游导入存在冲突。请对照 PR 基线和两个官方版本逐项合并，验证后删除此文件。'
    printf '旧版：%s；新版：%s\n' "$old" "$new"
    printf -- '- %s\n' "${changed[@]}"
  } > "$report"
fi
if ! git diff --quiet "$old" "$new" -- .github/workflows; then
  mkdir -p localization
  echo '官方 GitHub Actions 发生变化：本次保留 fork 的发布流程，请检查上游构建要求并在确认后删除此文件。' >> "$report"
fi
if [[ -f $report ]]; then git add -- "$report"; fi
