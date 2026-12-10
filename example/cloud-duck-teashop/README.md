# 云朵鸭鸭茶铺（`cloud-duck-teashop`）· V2 四视图 UI 案例

基于仓库内 [`cozy-cream-minigame-ui`](../../.agents/skills/cozy-cream-minigame-ui/SKILL.md) 规范产出的微信小游戏四视图视觉定稿案例，涵盖：

1. **主城营业页**（`?view=shop`）：9:16 浅枫木等距茶铺、6 组货架悬浮短签、小黑板 `OPEN`、左上双货币 HUD（避让微信胶囊 `>=17px`）、浅枫木 Dock 与薄荷绿果冻「消消乐」主按钮。
2. **设施升级抽屉**（`?view=upgrade`）：半屏暖奶油抽屉、高低切换页签、薄荷帽白鸭探头挂件、3 张设施升级卡与分段进度条。
3. **消消乐棋盘页**（`?view=match3`）：3 层对称堆叠牌堆（72 张牌）、燕麦奶茶压牌蒙版、7 格浅枫木收集槽，支持点选消除、撤回、洗牌、移出真实试玩。
4. **新品解锁弹窗**（`?view=unlock`）：旋转蜂蜜黄放射光束、双层描边标题「新品解锁」、丝带云朵奶茶贴纸与「收下」按钮。

## 本地预览

由于 `ui-mockup.html` 内置 Canvas 像素级自动抠图与源码 QA 扫描，需通过本地 HTTP 服务打开（勿直接用 `file://`）：

```bash
cd example/cloud-duck-teashop/design-preview
python3 -m http.server 8777 --bind 127.0.0.1
```

访问 `http://127.0.0.1:8777/ui-mockup.html?view=shop`，可通过顶部调试栏或 `?view=shop|upgrade|match3|unlock&safe=on|off` 切换视图与微信胶囊安全区参考框。

## 目录结构

- `design-preview/ui-mockup.html`：单文件四视图交互原型与内置 QA 自检面板
- `design-preview/assets/`：4 张零文字、零纯黑分层美术资产（`bg_office_shop.png`、`facilities_2x2.png`、`match_tiles_3x2.png`、`mascot_mint_duck.png`）
- `design-preview/screenshots/`：390×844 `@3x` 四视图与胶囊安全区验收截图
