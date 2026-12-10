# 微信小游戏 IAA 合规、版权与高可用规范（WeChat Compliance & Reliability）

## 1. 新手零广告保护与激励视频单例契约

- **新手保护期（`adProtected: true`）**：前 3 关开启零广告保护，新手引导与救援体验顺畅不打断。
- **全局唯一激励视频单例**：`WeChatPlatformAdapter` 维护唯一 `RewardedVideoAd` 实例，每次展示结束或报错后严格执行 `offClose` / `offError` 解绑，零监听器泄漏。
- **8 秒超时与每日免费兜底**：内置 `8000ms` 请求超时保护；当广告无填充或超时时，每日提供 1 次免费救急兜底（`NO_FILL_FREE_FALLBACK`），且满槽救援弹窗始终提供零等待的直接重调出口。

## 2. `SaveV4` A/B 双槽校验存档与平滑迁移

- **FNV-1a 双槽原子交替落盘**：使用 `wco_save_v4_a` 与 `wco_save_v4_b` 双存储键按递增 `seq` 交替写入带 FNV-1a 校验和的 JSON 信封；任一槽位因断电或异常写入损坏时，自动无损回退至另一有效槽位。
- **历史存档自动无损升级**：`resolveDualSlotLoad()` 自动检测并迁移旧版 `wco_save_v2_a/b` 与 `wco_save_v1` 存档，按历史已通关进度折算初始金币、方糖钻石与货架等级，老玩家升级零崩溃、零进度丢失。
- **局内断点续玩**：局内关键动作序列实时记入 `activeSession`，小程序切后台被系统回收后重进可无感恢复牌局。

## 3. 开源字体许可与包体体积合规

- **SIL OFL 1.1 随包合规**：内置圆体字库 `assets/fonts/wco-rounded.ttf` 基于 Google Fonts 官方开源 `ZCOOL KuaiLe` 子集化生成，`scripts/build.ts` 在构建期将 `assets/fonts/OFL.txt` 同步拷贝至 `build/wechatgame/fonts/OFL.txt` 与 `build/web/fonts/OFL.txt`，门禁 4 自动核验许可证完整性。
- **零运行时外部依赖与 `1.200 MB` 主包硬预算**：`package.json` 锁定 `"dependencies": {}`，全部高清底图、30 帧紧致贴纸图集、子集字库与压缩代码主包总体积严格控制在 `<= 1.200 MB`（门禁 12 强制校验），远低于微信小游戏 `4.0 MB` 主包上限，首屏冷启动秒开。
