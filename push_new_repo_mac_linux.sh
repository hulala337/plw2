#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

echo "============================================================"
echo "  Pelican Workbench x PelicanPet - 全新独立仓库一键初始化推送"
echo "============================================================"
read -rp "请粘贴你在 GitHub 新建的空仓库地址 (例如 https://github.com/你的用户名/新仓库名.git): " REPO_URL
if [[ -z "${REPO_URL}" ]]; then
  echo "[错误] 仓库地址不能为空！"
  exit 1
fi

if [[ -d ".git" ]]; then
  echo "检测到已有 .git 目录，正在重置为干净的单主干分支 main ..."
  rm -rf .git
fi

git init -b main 2>/dev/null || { git init && git checkout -b main; }
git add .
git commit -m "feat: initial commit of Pelican Workbench x PelicanPet (Lv.1-20 & full B01 art assets)"
git branch -M main
git remote add origin "${REPO_URL}"
echo "正在推送到 ${REPO_URL} (main 分支)..."
git push -u origin main
echo "[成功] 全量源码与全部美术资产已推送至新仓库 main 主分支！"
