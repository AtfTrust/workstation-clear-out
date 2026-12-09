#!/usr/bin/env bash
set -euo pipefail

# 《工位清个空》一键远端推送工具（支持 Git 远端仓库推送 & 微信小游戏远端体验版直传）
# 用法 1（推送代码到 Git 远端）:     ./scripts/push-to-remote.sh git https://github.com/<你的用户名>/workstation-clear-out.git
# 用法 2（直接上传微信小游戏体验版）: ./scripts/push-to-remote.sh wechat 1.1.0 "新增初始化可关闭玩法看板"
# 用法 3（双端同时推送）:            ./scripts/push-to-remote.sh all https://github.com/<你的用户名>/workstation-clear-out.git 1.1.0

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${PROJECT_ROOT}"

TARGET="${1:-wechat}"

push_git_remote() {
  local repo_url="${1:-}"
  echo "==> [Git] 准备推送工程代码至远端仓库..."
  if [[ ! -d ".git" ]]; then
    git init -b main
  fi
  if [[ -n "${repo_url}" ]]; then
    if git remote get-url origin >/dev/null 2>&1; then
      git remote set-url origin "${repo_url}"
    else
      git remote add origin "${repo_url}"
    fi
  fi
  if ! git remote get-url origin >/dev/null 2>&1; then
    echo "错误: 尚未配置 Git origin 远端地址。请传入仓库 URL，例如:"
    echo "  ./scripts/push-to-remote.sh git git@github.com:yourname/workstation-clear-out.git"
    exit 1
  fi
  node scripts/build-wx-standalone.mjs
  git add -A
  if ! git diff --cached --quiet; then
    git commit -m "feat: add dismissible illustrated onboarding how-to-play board & 3D vinyl art"
  fi
  git branch -M main
  git push -u origin main
  echo "==> [Git] 已成功推送至 $(git remote get-url origin) (main 分支)！"
}

push_wechat_remote() {
  local ver="${1:-1.1.0}"
  local desc="${2:-《工位清个空》新增可关闭初始化玩法看板}"
  echo "==> [WeChat] 准备构建并推送至微信小游戏远端后台 (AppID: ${WX_GAME_APP_ID:-wx93db284072175f5a})..."
  bash "${SCRIPT_DIR}/publish-ios-trial.sh" upload "${ver}" "${desc}"
}

case "${TARGET}" in
  git)
    push_git_remote "${2:-}"
    ;;
  wechat)
    push_wechat_remote "${2:-1.1.0}" "${3:-《工位清个空》新增可关闭初始化玩法看板}"
    ;;
  all)
    push_git_remote "${2:-}"
    push_wechat_remote "${3:-1.1.0}" "${4:-《工位清个空》新增可关闭初始化玩法看板}"
    ;;
  *)
    echo "未知目标: ${TARGET}（可选值: git | wechat | all）"
    exit 1
    ;;
esac
