# workstation-clear-out（《工位清个空》）AI 开发与验收环境规范

## 1. 核心架构与免编辑器直编支持
- 四层解耦架构：`src/core/`（纯领域逻辑核） -> `src/infra/`（`wx.*` 平台防腐层） -> `src/ui/`（2.5D 视图与 `NodePool`） -> `src/configs/` & `assets/`。
- **双轨构建支持**：
  1. 本机无需安装 Cocos Creator 3.8.4 GUI 即可直接运行 `node scripts/build-wx-standalone.mjs`（或 `pnpm run build:wx`），在 `0.2 秒` 内编译产出完整的微信小游戏原生可运行目录 `build/wechatgame/`（已绑定 `AppID: wx93db284072175f5a`，主包 `< 0.15 MB <= 3.6 MB`）。
  2. 同时保留完整的 `assets/scenes/MainGame.scene` 与 `assets/scripts/CocosGameRoot.ts`，支持后续在 Cocos Creator 3.8.4 编辑器内打开二次扩展。
