#!/bin/sh
# Bot holatini bot-state shoxchasiga tarixsiz bitta commit qilib yozadi: sh tools/holat.sh <git papka>
# --force-with-lease: GitHubdagi shoxcha biz oxirgi koʻrgan holatda boʻlsagina almashtiriladi.
# Shoxcha oʻqilmay, papka boʻsh ochilgan boʻlsa push rad etiladi va obunachilar oʻchib ketmaydi.
set -e
cd "$1"
git add -A
git diff --cached --quiet && exit 0
[ -s state.enc ] || { echo "state.enc yoʻq yoki boʻsh: yozilmadi" >&2; exit 1; }
eski=$(git rev-parse -q --verify HEAD || true)
yangi=$(git -c user.name=bogbon-bot -c user.email=bogbon-bot@users.noreply.github.com commit-tree "$(git write-tree)" -m holat)
git push -q --force-with-lease="refs/heads/bot-state:$eski" origin "$yangi:refs/heads/bot-state"
git update-ref HEAD "$yangi"
