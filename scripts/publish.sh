#!/bin/sh
# dist/ を gh-pages ブランチに置く。作業中のブランチと作業ツリーには触らない。
set -eu
cd "$(dirname "$0")/.."

case "$(git config user.email)" in
  *@users.noreply.github.com) ;;
  *) echo "git の user.email が GitHub の noreply アドレスではありません" >&2; exit 1 ;;
esac

npm run build
touch dist/.nojekyll

if grep -rIlE "$HOME|/Users/|/home/" dist; then
  echo "dist/ に手元のパスが含まれています" >&2
  exit 1
fi

GIT_INDEX_FILE="$(mktemp -d)/index"
export GIT_INDEX_FILE
git --work-tree=dist add --all --force .
tree=$(git write-tree)
unset GIT_INDEX_FILE

git fetch --quiet origin gh-pages 2>/dev/null && parent=$(git rev-parse FETCH_HEAD) || parent=
commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "$(git rev-parse --short HEAD) を公開

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>")
git push origin "$commit:refs/heads/gh-pages"
