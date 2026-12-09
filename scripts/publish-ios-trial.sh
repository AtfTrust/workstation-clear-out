#!/usr/bin/env bash
set -euo pipefail

# 《工位清个空》iOS 微信小游戏一键构建 / 扫码预览 / 上传体验版工具
# 默认已绑定 AppID: wx93db284072175f5a

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
BUILD_DIR="${PROJECT_ROOT}/build/wechatgame"
APP_ID="${WX_GAME_APP_ID:-wx93db284072175f5a}"
KEY_FILE="${PROJECT_ROOT}/private.${APP_ID}.key"
WX_CLI="/Applications/wechatwebdevtools.app/Contents/MacOS/cli"

MODE="${1:-preview}" # preview | upload | build-only
VERSION="${2:-1.0.0}"
DESC="${3:-《工位清个空》iOS真机试玩体验版}"

echo "==> [1/3] 生成原生微信小游戏包 (build/wechatgame, AppID=${APP_ID})..."
WX_GAME_APP_ID="${APP_ID}" node "${PROJECT_ROOT}/scripts/build-wx-standalone.mjs"

if [[ "${MODE}" == "build-only" ]]; then
  echo "==> 构建完成！可直接打开微信开发者工具导入目录: ${BUILD_DIR}"
  exit 0
fi

# 优先检测是否存在微信公众平台代码上传密钥 private.wx93db284072175f5a.key（支持无人值守免扫码上传）
if [[ -f "${KEY_FILE}" ]]; then
  echo "==> [2/3] 检测到上传私钥 ${KEY_FILE}，使用官方 miniprogram-ci 免扫码执行 (${MODE})..."
  if [[ "${MODE}" == "upload" ]]; then
    npx --yes miniprogram-ci upload \
      --pp "${BUILD_DIR}" \
      --pkp "${KEY_FILE}" \
      --appid "${APP_ID}" \
      --uv "${VERSION}" \
      --ud "${DESC}" \
      -r 1
    echo "==> [3/3] 上传成功！请前往 https://mp.weixin.qq.com 「管理 -> 版本管理」设为体验版并分享体验二维码。"
    exit 0
  else
    npx --yes miniprogram-ci preview \
      --pp "${BUILD_DIR}" \
      --pkp "${KEY_FILE}" \
      --appid "${APP_ID}" \
      --uv "${VERSION}" \
      --ud "${DESC}" \
      --qrcode-format terminal
    exit 0
  fi
fi

# 未提供私钥时使用本机微信开发者工具 CLI
if [[ ! -x "${WX_CLI}" ]]; then
  echo "未检测到微信开发者工具 CLI (${WX_CLI})。"
  echo "请先在终端运行: brew install --cask wechatwebdevtools"
  echo "并在打开微信开发者工具后，进入「设置 -> 安全设置」开启「服务端口」，随后重新运行本脚本。"
  exit 1
fi

echo "==> [2/3] 调用本机微信开发者工具 CLI 执行 (${MODE})..."
if [[ "${MODE}" == "upload" ]]; then
  "${WX_CLI}" upload --project "${BUILD_DIR}" -v "${VERSION}" -d "${DESC}"
  echo "==> [3/3] 体验版上传完成！登录 mp.weixin.qq.com「版本管理」选为体验版即可生成长期试玩二维码。"
else
  "${WX_CLI}" preview --project "${BUILD_DIR}" --qr-format terminal
fi
