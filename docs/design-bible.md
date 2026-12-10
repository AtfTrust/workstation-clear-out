# 《云朵鸭鸭茶铺》v4.0 Rev.2 设计圣经（Design Bible）

本文件为《云朵鸭鸭茶铺》（`cloud-duck-teashop` v4.0 Rev.2）唯一权威的产品、双循环玩法、数值与视觉规范。任何功能迭代、关卡调整与界面实现均须与本规范及 `src/configs/theme-tokens.ts` 保持严格一致。

## 1. 核心定位与双循环闭环

- **视觉与角色母题**：「奶油薄荷蜜桃 · 浅木等距治愈风」阳光茶铺，头戴薄荷小帽的小白鸭店长与软萌顾客鸭在明亮通透的浅枫木小店中调制茶饮、便当、甜品与小零食。
- **双循环核心闭环**：
  1. **三消出餐循环（视图 3）**：在「中央半格叠层牌堆（`board`）+ 左右扇形盲叠区（`stack`）+ 中央 3 格移出暂存区（`hold`）」中点选无遮挡餐品牌进入 7 格浅枫木托盘，凑齐 3 张同款即刻爆破出餐，过关按「零复活 + 最大占槽余量」评定 1~3 星并发放金币与首通方糖钻石。
  2. **茶铺经营循环（视图 1 → 视图 2 → 视图 4）**：回到等距主城，消耗金币点亮 6 大货架的 5 段式薄荷进度槽；每升满 5 段提升货架与店铺等级，弹出旋转蜂蜜光束「新品解锁」弹窗，点亮新餐品贴纸并发放方糖钻石奖励，同时支持门头庭院装饰切换、每日签到与今日任务领奖。

## 2. 6 大货架、18 款茶铺餐品与 4 款店铺装饰

所有经营配置收敛于 `assets/configs/facilities.json`，严格对应 `ALL_FACILITY_IDS`、`ALL_ITEM_IDS` 与 `ALL_DECOR_IDS`：

### 2.1 六大等距货架（5 段升级曲线）
升级单段费用公式：`cost = segmentCosts[segmentsLit] + (level - 1) * levelCostStep`。

| 货架 ID | 设施名称 | 悬浮短签 | 分类 | 基准预览态与价格 | 满 5 段里程碑新品 |
| --- | --- | --- | --- | --- | --- |
| `teabar` | 云朵奶茶吧 | 奶茶吧 | `drink` | `Lv.12` · `4/5` · `1.5K` (`1500`) | `pearl_latte`（珍珠拿铁） |
| `bento` | 暖暖便当柜 | 便当柜 | `bento` | `Lv.9` · `3/5` · `980` | `rice_ball` / `egg_sandwich` / `curry_box` |
| `water` | 咕噜矿泉水 | 矿泉水 | `drink` | `Lv.5` · `2/5` · `690` | `mint_soda`（薄荷汽水） |
| `cooler` | 冰爽饮料柜 | 饮料柜 | `drink` | `Lv.4` · `1/5` · `555` | `lemon_tea`（鲜柠果茶） |
| `dessert` | 星星甜品柜 | 甜品柜 | `dessert` | `Lv.6` · `2/5` · `830` | `milk_pudding` / `cream_puff` / `honey_waffle` |
| `snack` | 咔滋零食架 | 零食架 | `snack` | `Lv.3` · `1/5` · `450` | `cheese_cookie` / `seaweed_roll` / `sugar_cube` |

### 2.2 十八款茶铺餐品（4 大筛选分类）
- **饮品（`drink`）**：`cloud_milktea`（云朵奶茶）、`gulu_water`（咕噜泉水）、`pearl_latte`（珍珠拿铁）、`lemon_tea`（鲜柠果茶）、`mint_soda`（薄荷汽水）。
- **便当（`bento`）**：`warm_bento`（暖暖便当）、`rice_ball`（海苔饭团）、`egg_sandwich`（厚蛋吐司）、`curry_box`（咖喱饭盒）。
- **甜品（`dessert`）**：`star_cake`（星星蛋糕）、`milk_pudding`（奶泡布丁）、`cream_puff`（奶油泡芙）、`honey_waffle`（蜂蜜华夫）。
- **零食（`snack`）**：`crisp_snack`（咔滋薯片）、`duck_badge`（鸭鸭徽章）、`cheese_cookie`（芝士曲奇）、`seaweed_roll`（海苔脆卷）、`sugar_cube`（蜜桃方糖）。

### 2.3 四款门头与庭院装饰
- `mint_awning`（薄荷遮阳棚）、`daisy_planter`（雏菊花箱）、`honey_lamp`（蜂蜜暖灯）、`pond_float`（小鸭泳圈）。

## 3. 三道具、三区棋盘与并发不变量

- **3 颗果冻道具钮（`3 × 102×56px`）**：
  - `撤回`（`undo`，薄荷绿，`120` 金币 / `12` 方糖）：将最近一张落入托盘且尚未消除的牌原路退回原区域（`board / stack / hold`）。
  - `洗牌`（`shuffle`，蜂蜜黄，`160` 金币 / `15` 方糖）：对场上所有未进槽存活牌（`board + stack + hold`）重排花色并播放 Y 轴 `cos(πt)` 翻牌动效。
  - `移出`（`moveOut`，蜜桃粉，`220` 金币 / `20` 方糖）：当中央 `hold` 暂存区为空且托盘至少有 1 张已落定牌时，将托盘最左侧 `count = min(3, landedCount)` 张牌移至 `y = 474` 暂存区，横坐标按 `x = HOLD_X[i] + (3 - count) * 26` 自动水平居中（`HOLD_X = [119, 171, 223]`）。
- **并发与竞态铁律**：
  - 托盘占格按 `landed + flying` 联合计数，达 `7` 格立即锁死新点击，严禁第 8 张牌飞入。
  - 飞行途中连点新牌时，按实时队列自动归拢插入同花色末尾并重排槽位目标坐标；仅当同花色已有 `>= 3` 张处于 `"landed"` 状态时才触发 340ms 爆破消除。
  - 任一牌处于飞行或消除批次动画期间，点击 `撤回 / 洗牌 / 移出` 统一返回 `TOOL_BUSY` 并触发按钮微晃反馈，确保零丢牌、零错位。

## 4. 视觉色板、字体与弹窗栈铁律

1. **暖可可零纯深色契约**：所有外描边、硬投影与深色文字统一采用暖可可棕 `#5A3A28` 系，源码、配置与贴纸像素保持 `zeroRgb === 0`；木材统一使用浅枫木色阶（`#F7E2C6` / `#E8C79E` / `#DDB98B` / `#CFA272` / `#B88958`）。
2. **双轨/三轨圆角描边字与 OFL 合规**：内置 Google Fonts 官方 SIL OFL 1.1 `ZCOOL KuaiLe` 子集 `assets/fonts/wco-rounded.ttf` 与 `assets/fonts/OFL.txt`，通过离屏缓存渲染圆角外描边字，并由 `assets/configs/font-metrics.json` 保障全字符 100% 命中与零宿主溢出。
3. **`OverlayStack` 多层弹窗栈**：所有半屏抽屉与弹窗（`UPGRADE_DRAWER`、`UNLOCK_MODAL`、`SHELF_MODAL`、`CHECK_IN_MODAL`、`TASK_MODAL`、`STAGE_MAP`、`PAUSE`、`BOX_FULL`、`STAGE_CLEAR`）统一进出 `OverlayStack`；例如在升级抽屉点满第 5 段时压栈弹出「新品解锁」，点击「收下」平滑出栈回到抽屉，杜绝浮层互盖死锁。
