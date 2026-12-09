# workstation-clear-out（《工位清个空》v2.0）工程与验收规范

## 1. 架构分层
- `src/configs/`：领域与存档类型定义（`types.ts`）。
- `src/core/`：零外部依赖的纯函数核心（`level-parser.ts`、`rules.ts`、`tray/tray-machine.ts`、`session-reducer.ts`、`solver.ts`、`constructive-builder.ts`、`daily.ts`、`meta.ts`、`save.ts`）。
- `src/infra/`：微信小游戏、Web 预览与单测 Mock 平台适配器，以及多材质拟音合成器（`audio/foley-synth.ts`）。
- `src/render/`：手绘动漫风 Canvas 2D 渲染器、柔和圆体排版（`typography.ts`）与缓动动画。
- `src/app/`：场景状态机（`game-app.ts`）、零文字橘猫引导导演（`tutorial-director.ts`）、3 卡可交互玩法小抄（`cheatsheet-controller.ts`）及微信 / Web 启动入口。

## 2. 构建与全量门禁
- 使用 `esbuild`（`scripts/build.ts`）同时编译产出微信小游戏目录 `build/wechatgame/` 与浏览器可玩预览 `build/web/`。
- 全量验收命令：`pnpm run acceptance`（依次执行 Biome 代码规范与认知复杂度检查、TypeScript 严格类型检查、`dependency-cruiser` 架构边界检查、Zod 配置校验、反 AI 禁用词与字数检查、Vitest 单测、18 关有解性与难度单调递进校验、esbuild 打包及主包体积预算检查）。
