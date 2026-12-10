# 四视图界面、排版与交互规范（UI / UX & Layout Spec）

## 1. 奶油果冻微立体视觉规范

所有色值、圆角、线宽、木纹周期与高光尺寸统一由 `src/configs/theme-tokens.ts`（`COZY_TOKENS`）导出，`src/render/` 严禁硬编码第二套常量：

- **果冻按钮（`drawJellyButton`）**：支持 `mint / honey / peach / sky` 四套语义色，`3px #5A3A28` 圆角外框，底部无模糊硬厚边（`#4BA371 / #D6A127 / #D47288 / #4FA9D6`），左上旋转白色椭圆高光按尺寸分 4 档（主 CTA `22×9`、标准果冻钮 `16×7`、圆钮 `9×5`、迷你加号 `7×4`），按下触发 `scale(0.93)` Q 弹回弹。
- **奶油波点抽屉（`drawPolkaDotPanel`）**：`#F7F1E5` 底板叠加 `16×16px` 周期 `rgba(229, 213, 190, 0.38)` 波点、顶亮边 `#FFFDF9` 与底厚边 `#E5D5BE`。
- **棋盘浅枫木拼接桌面**：`80px` 周期浅枫木竖拼板（`77~78.5px` 拼缝沟槽 `#B88958`、`78.5~80px` 亮边）+ 内缩 `7px` 的 `38px` 圆角奶油虚线车缝框 + `342×312px` 椭圆柔光桌垫；牌块尺寸 `48×52px`（圆角 `11px`），骨瓷白 `#FFFDF8` 牌面配 `5px #D9C2A7` 底厚边，被压锁定牌覆盖 `rgba(190, 162, 134, 0.58)` 燕麦奶半透明蒙版。

## 2. 左锚安全窗口与多机型微信胶囊动态退让

纯函数布局引擎 `computeCozyLayout(viewport, capsuleRect, state, fontMetrics)` 在纯 Node 与真机双端保持 100% 确定性：

1. **`1512×2688`（`2x` 基准 `756×1344`）左锚安全窗口映射**：
   - 安全取景窗口 `SafeSourceWindow` 为 `x ∈ [8, 629], y ∈ [0, 1344]`（有效基准宽 `748px`）。
   - 当视口宽高比 `stageW / stageH <= 748 / 1344`（如 `390×844`、`430×932`、`375×812`、`360×800`）时：`scaleS = stageH / 1344`，`bgOffX = -8 * scaleS`（在 `390×844` 下精确为 `S = 0.62797619`、`offX = -5.0238px`）。
   - 当视口更宽（如 `375×667`）时：`scaleS = Math.max(stageH / 1344, stageW / 756)`，`bgOffX = Math.min(0, Math.max(-8 * scaleS, stageW - 756 * scaleS))`，确保左侧 `饮料柜` 不被裁切且右缘绝不露底。
2. **微信原生胶囊动态避让**：
   - 通过 `PlatformAdapter.getMenuButtonRect()` 读取真实胶囊矩形。
   - 主城左上 HUD 宽度按 `hudWidth = Math.max(196, Math.min(250, capsuleLocalLeft - 12 - 17))` 动态伸缩，确保任意机型 HUD 右沿距胶囊左沿恒 `>= 17.0px`；局内顶栏 `第N关` 铭牌距胶囊左沿恒 `>= 16.0px`。
   - 生产环境默认不绘制假胶囊以防真机重影；仅在门禁 13 `@3x` 回归模式（`renderMockCapsule: true`）或 Web 调试参数 `?safe=on` 下绘制胶囊示意框。
3. **升级抽屉纵向比例缩放与店长鸭脸净空**：
   - 抽屉纵向尺寸乘以 `vScale = Math.min(1, stageH / 844)`：在 `390×844` 下 `vScale = 1.0` 严格锁定面板高 `462px`、卡高 `116px`、探头鸭距店长鸭脸底净空 **`37.5px`**；在 `375×812` / `360×800` 等矮屏机型下净空恒 `>= 35.0px`。

## 3. 双轨/三轨圆体排版与移动端防误触加固

- **描边字度量一致性**：`stroke-text-cache.ts` 与 `measureStrokeTextBox()` 共享同一包围盒公式（`pad = ceil(max(sw, ow) / 2) + 1`，`height = ceil(fs * 1.18 + pad * 2)`），门禁 8 在纯 Node 下对全视图文本宿主执行 100% 零溢出断言。
- **触控防长按与无障碍**：
  - Web 预览页注入 `<html lang="zh-CN" translate="no">`、`<meta name="google" content="notranslate" />`、全局 `user-select: none; -webkit-touch-callout: none; touch-action: none` 及捕获层 `contextmenu / selectstart` 拦截，彻底封死移动端长按选词、复制与翻译菜单。
  - 支持「简化动效」开关与系统 `prefers-reduced-motion`（自动暂停光束旋转与标签呼吸浮动）。
