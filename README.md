# 《云朵鸭鸭茶铺》（`cloud-duck-teashop` v4.0 Rev.2）

「奶油薄荷蜜桃 · 浅木等距治愈风」**双循环茶铺经营 + 叠层三消**微信小游戏与移动端 Web 即点即玩生产版本。详细视觉、数值与交互契约请查阅 [`docs/design-bible.md`](./docs/design-bible.md)。

## 核心特性（v4.0 Rev.2）

- **四视图高保真奶油果冻视觉契约（单一事实源 `COZY_TOKENS`）**：
  - 全程严格执行 **暖可可描边 `#5A3A28` 与零纯深色**铁律，锁定奶油面板 `#F7F1E5`、薄荷绿 `#7ED6A0 / #4BA371`、蜂蜜黄 `#FFD460 / #D6A127`、蜜桃粉 `#FFA6B8 / #D47288`、天空蓝 `#8AD4F5 / #4FA9D6` 与浅枫木 `#E8C79E ~ #B88958` 色板。
  - 离线 `2x` Lanczos3 高清烘焙 `1512×2688` 等距茶铺底图（左锚安全窗口 `SafeSourceWindow` `x ∈ [8, 629], y ∈ [0, 1344]`）、`OPEN` 粉笔字仿射精灵与 30 帧紧致贴纸图集（枫木/薄荷/深可可三底色边缘环零白晕独立审计）。
  - 随包分发 SIL OFL 1.1 开源圆体子集 `assets/fonts/wco-rounded.ttf`、`assets/fonts/OFL.txt` 与精确字宽表 `assets/configs/font-metrics.json`。
- **双货币 6 货架 × 5 段升级 → 新品解锁经营闭环**：
  - 「金币 + 方糖钻石」双货币经济驱动 6 大等距茶铺货架（`云朵奶茶吧`、`暖暖便当柜`、`咕噜矿泉水`、`冰爽饮料柜`、`星星甜品柜`、`咔滋零食架`）分段升级。
  - 每升满 5 段提升货架与店铺等级，自动触发旋转蜂蜜光束「新品解锁」弹窗，逐步点亮全部 **18 款茶铺餐品贴纸**（饮品 / 便当 / 甜品 / 零食）与 **4 款门头庭院装饰**，并配套每日签到与今日任务闭环。
- **三区叠层棋盘 + 7 格浅枫木托盘 + 并发竞态锁**：
  - 棋盘由 **中央半格错位牌堆（`board`）+ 左右扇形盲叠区（`stack`）+ 中央 3 格移出暂存区（`hold`）+ 7 格内凹枫木托盘** 组成，底部配备 `撤回`、`洗牌`、`移出`（按 1/2/3 张自动水平居中）3 颗果冻道具钮。
  - 状态机原生内置飞行途中高速连点 7 格硬上限锁、同花色实时归拢插入与动画期道具 `TOOL_BUSY` 竞态保护。
  - 5 大茶铺章节 × 16 关 = **80 关 6 种茶铺异形牌阵**（标准金字塔、茶杯阵、便当格、双吧台、小庭院、鸭鸭阵），第 18 关精确锁定 `62 + 10 = 72` 张黄金基准布局，全 80 关通过零道具 DFS 100% 有解与三模型锯齿胜率审计。
- **多机型微信胶囊动态退让与 23 组茶铺 WebAudio 合成拟音**：
  - `PlatformAdapter.getMenuButtonRect()` 对接 `wx.getMenuButtonBoundingClientRect()`，由纯函数 `computeCozyLayout()` 动态保障全机型胶囊水平净空 `>= 17px`、升级抽屉距店长鸭脸底净空 `>= 35.0px`。
  - 零外部音频包，纯 WebAudio 实时合成四态 32 小节 BGM（`shop / calm / rush / boss`）及软鸭鸣 `duck_quack`、奶茶气泡 `tea_bubble`、方糖清脆音 `sugar_chime`、三连轻弹 `move_out_pop`、新品解锁琶音 `unlock_fanfare` 等 23 组拟音。

## 五层单向工程架构

1. `src/configs/`：视觉几何单一事实源（`theme-tokens.ts`）与严格领域契约（`types.ts`）。
2. `src/core/`：零外部依赖纯函数内核（`cozy-layout.ts`、`teashop-meta.ts`、`level-parser.ts`、`rules.ts`、`tray/tray-machine.ts`、`session-reducer.ts`、`constructive-builder.ts`、`solver.ts`、`daily.ts`、`save.ts`）。
3. `src/infra/`：微信小游戏、Web 与单测 Mock 平台适配器（`interfaces/platform-adapter.ts`）及 WebAudio 拟音/BGM 合成器（`audio/`）。
4. `src/render/`：Canvas 2D 四视图奶油果冻渲染器（`shop-view-painter.ts`、`upgrade-drawer-painter.ts`、`match3-view-painter.ts`、`unlock-modal-painter.ts`、`overlay-painter.ts`、`jelly-components.ts`、`stroke-text-cache.ts`）。
5. `src/app/`：场景路由与 `OverlayStack` 多层弹窗栈编排（`game-app.ts`、`shop-controller.ts`、`play-controller.ts`）及微信 / Web 启动入口（`boot-wx.ts`、`boot-web.ts`）。

## 本地开发与 13 道 CI 验收硬门禁

环境要求：`Node.js >= 22.0.0`、`pnpm >= 9.12.0`。

```bash
pnpm install --frozen-lockfile
pnpm run acceptance
```

`pnpm run acceptance` 按序串行执行全部 **13 道自动化硬门禁**：

1. `pnpm run lint`：Biome 代码规范、无 `console.log` 与单函数认知复杂度 `<= 10` 检查
2. `pnpm run typecheck`：TypeScript 严格类型检查（`strict` + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes`）
3. `pnpm run check:arch`：`dependency-cruiser` 五层单向依赖守卫、`src/core` 零外部依赖与运行时零 `zod`
4. `pnpm run schema:validate`：80 关、6 货架、18 餐品、23 音效、图集 UV、字宽表 Schema 与 `assets/fonts/OFL.txt` 校验
5. `pnpm run check:tokens`：源码/配置/贴纸像素零纯深色（`zeroRgb === 0`）与历史遗留标识符零残留扫描
6. `pnpm run verify:stickers`：30 帧贴纸四角透明、实体探针不透明与浅枫木/薄荷绿/深可可三底色合成边缘环零白晕审计
7. `pnpm run copy:lint`：货架短签 `2~3` 字、UI/设施/餐品/关卡标题 `2~5` 字、禁用词拦截与 `font-metrics.json` 100% 字形命中校验
8. `pnpm run test:layout`：纯 Node 布局引擎 + `font-metrics.json` 多机型真机胶囊夹具几何断言（胶囊净空 `>= 17px`、店长鸭脸净空 `>= 35px`、零碰撞零溢出）
9. `pnpm run test:unit`：Vitest 全路径单测与 `src/core/**/*.ts` 四维覆盖率硬阈值（`Lines >= 90%`、`Branches >= 85%`、`Functions >= 95%`、`Statements >= 90%`）
10. `pnpm run verify:levels`：80 关三元组倍数、含左右扇形盲叠区零道具 DFS 100% 有解与三模型锯齿难度曲线审计
11. `pnpm run build:wx`：`esbuild` 双端生产压缩打包产出微信包 `build/wechatgame/` 与移动端 Web 预览包 `build/web/`（含 `OFL.txt` 与防长按选词保护）
12. `pnpm run check:bundle-budget`：零运行时外部依赖与微信主包体积预算硬门禁（`<= 1.200 MB`）
13. `pnpm run verify:pixel-diff`：`@napi-rs/canvas` 离屏渲染 `@3x`（`1170×2532`）四视图生产帧并与 `v2_{shop,upgrade,match3,unlock}@3x.png` 黄金母版逐区域 RMSE 像素回归校验
