#!/usr/bin/env bash
# open-pr.sh · my-blog 项目:推送分支 + 在 GitHub 建 PR(gh pr create)
# 用法: my-blog-dev-team/scripts/open-pr.sh [--base <目标分支>] [branch] "<title>" ["<body>"]
#   --base 省略 → master(本项目单仓单线,唯一主线 = master)
#   branch 省略 → 当前分支
# 护栏:永不对 master 推送;合并由负责人点。
set -euo pipefail

BASE="master"
while [ $# -gt 0 ]; do
  case "$1" in
    --base) BASE="${2:?--base 需要值}"; shift 2 ;;
    *) break ;;
  esac
done

REPO_DIR="${MY_BLOG_REPO:-$(git rev-parse --show-toplevel)}"
cd "$REPO_DIR"

BRANCH="${1:-$(git rev-parse --abbrev-ref HEAD)}"
[ $# -gt 0 ] && shift
if [ "$BRANCH" = "$BASE" ] || [ "$BRANCH" = "master" ]; then
  echo "✗ 不能从 $BRANCH 开 PR:AI 永不 push 主线,先切到 req/ · fix/ · refactor/ · docs/ 分支。" >&2
  exit 2
fi

TITLE="${1:-$BRANCH}"
[ $# -gt 0 ] && shift
BODY="${1:-$TITLE}"

git push -u origin "$BRANCH"
if command -v gh >/dev/null 2>&1; then
  gh pr create --base "$BASE" --head "$BRANCH" --title "$TITLE" --body "$BODY"
else
  echo "没有 gh,手动开 PR: https://github.com/zh-qdwl/zh-blog/compare/$BASE...$BRANCH?expand=1"
fi
