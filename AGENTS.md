# cloud-duck-teashop（《云朵鸭鸭茶铺》v4.0 Rev.2）工程与验收规范

## 1. 五层单向架构边界（`.dependency-cruiser.cjs` 强约束）
- `src/configs/`：视觉与布局单一事实源（`theme-tokens.ts` `COZY_TOKENS`）及全局领域/存档契约（`types.ts` `SaveV4`）。
- `src/core/`：零外部依赖纯函数核心（`cozy-layout.ts`、`teashop-meta.ts`、`level-parser.ts`、`rules.ts`、`tray/tray-machine.ts`、`session-reducer.ts`、`constructive-builder.ts`、`solver.ts`、`daily.ts`、`save.ts`），仅允许依赖 `src/core/` 与 `src/configs/`。
- `src/infra/`：微信小游戏（`WeChatPlatformAdapter.getMenuButtonRect()`）、移动端 Web 与单测 Mock 平台适配器，以及 23 组茶铺拟音与四态 32 小节 BGM 合成器（`audio/foley-synth.ts`、`audio/bgm-sequencer.ts`）。
- `src/render/`：基于 `COZY_TOKENS` 与 `computeCozyLayout()` 的 Canvas 2D 四视图奶油果冻渲染器（`shop-view-painter.ts`、`upgrade-drawer-painter.ts`、`match3-view-painter.ts`、`unlock-modal-painter.ts`、`overlay-painter.ts`、`jelly-components.ts`、`stroke-text-cache.ts`）。
- `src/app/`：四视图控制器、`OverlayStack` 多层弹窗栈（`game-app.ts`、`shop-controller.ts`、`play-controller.ts`）及微信 / Web 启动入口（`boot-wx.ts`、`boot-web.ts`）。

## 2. 视觉、文案与质量红线
- **配色与材质铁律**：描边与硬投影统一采用暖可可棕 `#5A3A28`，全仓源码、配置与贴纸非透明像素严格保持零纯深色（`zeroRgb === 0`）；木材仅使用浅枫木色阶（`#F7E2C6 ~ #B88958`），吉祥物与顾客统一为软萌小白鸭。
- **短标签与字体合规**：货架悬浮短签 `2~3` 字，按钮、设施、餐品与关卡名 `2~5` 字；内置 SIL OFL 1.1 圆体子集 `assets/fonts/wco-rounded.ttf` 并随双端构建产物同步分发 `OFL.txt`。
- **只读黄金母版**：`example/cloud-duck-teashop/design-preview/` 下的原图与 `@3x` 母版截图为门禁 13 只读基准，禁止任何脚本覆写。

## 3. 构建与 13 道全量验收门禁
- 使用 `esbuild`（`scripts/build.ts`）同时产出微信小游戏目录 `build/wechatgame/`（主包 `<= 1.200 MB`）与移动端 Web 预览 `build/web/`。
- 全量验收命令：`pnpm run acceptance`（按序串行执行 `lint` → `typecheck` → `check:arch` → `schema:validate` → `check:tokens` → `verify:stickers` → `copy:lint` → `test:layout` → `test:unit` → `verify:levels` → `build:wx` → `check:bundle-budget` → `verify:pixel-diff` 共 13 道硬门禁）。
