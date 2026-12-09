"use strict";
(function () {
  var gScope = typeof GameGlobal !== "undefined" ? GameGlobal : (typeof globalThis !== "undefined" ? globalThis : this);
  var hostWx = typeof wx !== "undefined" ? wx : gScope.__WX_SHIM__;
  if (!hostWx) {
    throw new Error("WeChat Mini Game runtime wx global is required.");
  }

  var BOOT_LEVELS = [{"levelId":1,"title":"早八阳光唤醒","themeId":"act1_morning","bundleName":"main-boot","baseSeed":20267919,"targetDurationSec":120,"adProtected":true,"zeroTextFingerGuideTaps":2,"itemPool":["coffee_cup","rubber_duck","keycap","desk_cactus"],"waves":[{"startRatio":0,"endRatio":1,"windowTriplets":2,"interleaveDepth":2}],"slots":[{"slotId":"L1_Z0_00","layer":0,"col":2,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L1_Z0_01","layer":0,"col":3,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L1_Z0_02","layer":0,"col":2,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"DOWN"},{"slotId":"L1_Z0_03","layer":0,"col":3,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L1_Z0_04","layer":0,"col":2,"row":1,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L1_Z0_05","layer":0,"col":3,"row":1,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L1_Z0_06","layer":0,"col":1,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L1_Z0_07","layer":0,"col":4,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L1_Z0_08","layer":0,"col":1,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L1_Z0_09","layer":0,"col":4,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L1_Z0_10","layer":0,"col":2,"row":4,"widthUnits":1,"heightUnits":1,"preferredDirection":"DOWN"},{"slotId":"L1_Z0_11","layer":0,"col":3,"row":4,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L1_Z0_12","layer":0,"col":2,"row":0,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L1_Z0_13","layer":0,"col":3,"row":0,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L1_Z0_14","layer":0,"col":1,"row":1,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L1_Z0_15","layer":0,"col":4,"row":1,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L1_Z0_16","layer":0,"col":0,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L1_Z0_17","layer":0,"col":5,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"}]},{"levelId":2,"title":"桌面小物归位","themeId":"act1_morning","bundleName":"main-boot","baseSeed":20275838,"targetDurationSec":120,"adProtected":true,"zeroTextFingerGuideTaps":0,"itemPool":["coffee_cup","rubber_duck","keycap","desk_cactus"],"waves":[{"startRatio":0,"endRatio":0.75,"windowTriplets":2,"interleaveDepth":2},{"startRatio":0.75,"endRatio":1,"windowTriplets":2,"interleaveDepth":2}],"slots":[{"slotId":"L2_Z0_00","layer":0,"col":2,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L2_Z0_01","layer":0,"col":3,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L2_Z0_02","layer":0,"col":2,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L2_Z0_03","layer":0,"col":3,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L2_Z0_04","layer":0,"col":2,"row":1,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L2_Z0_05","layer":0,"col":3,"row":1,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L2_Z0_06","layer":0,"col":1,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L2_Z0_07","layer":0,"col":4,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L2_Z0_08","layer":0,"col":1,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L2_Z0_09","layer":0,"col":4,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L2_Z0_10","layer":0,"col":2,"row":4,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L2_Z0_11","layer":0,"col":3,"row":4,"widthUnits":1,"heightUnits":1,"preferredDirection":"DOWN"},{"slotId":"L2_Z0_12","layer":0,"col":2,"row":0,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L2_Z0_13","layer":0,"col":3,"row":0,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L2_Z0_14","layer":0,"col":1,"row":1,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L2_Z1_15","layer":1,"col":2,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L2_Z1_16","layer":1,"col":2,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L2_Z1_17","layer":1,"col":2,"row":1,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L2_Z1_18","layer":1,"col":1,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L2_Z1_19","layer":1,"col":3,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L2_Z1_20","layer":1,"col":1,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L2_Z1_21","layer":1,"col":3,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L2_Z1_22","layer":1,"col":2,"row":4,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L2_Z1_23","layer":1,"col":2,"row":0,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"}]},{"levelId":3,"title":"晨会前五分钟","themeId":"act1_morning","bundleName":"main-boot","baseSeed":20283757,"targetDurationSec":120,"adProtected":true,"zeroTextFingerGuideTaps":0,"itemPool":["coffee_cup","rubber_duck","keycap","desk_cactus"],"waves":[{"startRatio":0,"endRatio":0.7,"windowTriplets":2,"interleaveDepth":2},{"startRatio":0.7,"endRatio":1,"windowTriplets":2,"interleaveDepth":2}],"slots":[{"slotId":"L3_Z0_00","layer":0,"col":2,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L3_Z0_01","layer":0,"col":3,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L3_Z0_02","layer":0,"col":2,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L3_Z0_03","layer":0,"col":3,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L3_Z0_04","layer":0,"col":2,"row":1,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L3_Z0_05","layer":0,"col":3,"row":1,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L3_Z0_06","layer":0,"col":1,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"DOWN"},{"slotId":"L3_Z0_07","layer":0,"col":4,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L3_Z0_08","layer":0,"col":1,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L3_Z0_09","layer":0,"col":4,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"DOWN"},{"slotId":"L3_Z0_10","layer":0,"col":2,"row":4,"widthUnits":1,"heightUnits":1,"preferredDirection":"DOWN"},{"slotId":"L3_Z0_11","layer":0,"col":3,"row":4,"widthUnits":1,"heightUnits":1,"preferredDirection":"DOWN"},{"slotId":"L3_Z0_12","layer":0,"col":2,"row":0,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L3_Z0_13","layer":0,"col":3,"row":0,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L3_Z0_14","layer":0,"col":1,"row":1,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L3_Z0_15","layer":0,"col":4,"row":1,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L3_Z0_16","layer":0,"col":0,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L3_Z0_17","layer":0,"col":5,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L3_Z0_18","layer":0,"col":0,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"DOWN"},{"slotId":"L3_Z0_19","layer":0,"col":5,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L3_Z0_20","layer":0,"col":1,"row":4,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L3_Z1_21","layer":1,"col":2,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L3_Z1_22","layer":1,"col":2,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"DOWN"},{"slotId":"L3_Z1_23","layer":1,"col":2,"row":1,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"},{"slotId":"L3_Z1_24","layer":1,"col":1,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"DOWN"},{"slotId":"L3_Z1_25","layer":1,"col":3,"row":2,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L3_Z1_26","layer":1,"col":1,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"LEFT"},{"slotId":"L3_Z1_27","layer":1,"col":3,"row":3,"widthUnits":1,"heightUnits":1,"preferredDirection":"RIGHT"},{"slotId":"L3_Z1_28","layer":1,"col":2,"row":4,"widthUnits":1,"heightUnits":1,"preferredDirection":"DOWN"},{"slotId":"L3_Z1_29","layer":1,"col":2,"row":0,"widthUnits":1,"heightUnits":1,"preferredDirection":"UP"}]}];
  var ALL_LEVELS = BOOT_LEVELS.slice();
  var COMPENDIUM_CONFIG = [{"itemId":"coffee_cup","name":"拉花红瓷杯","subtitle":"早八唤醒浓缩","iconGlyph":"☕","accentHex":"#EE3F46","themeId":"act1_morning","unlockTripletsRequired":3,"flavorQuote":"第一口喝的是醇香，第二口喝的是今天绝不加班的决心。"},{"itemId":"rubber_duck","name":"黑框小黄鸭","subtitle":"桌面灵感旁听生","iconGlyph":"🐥","accentHex":"#F5BD1F","themeId":"act1_morning","unlockTripletsRequired":4,"flavorQuote":"只要对它把难题念一遍，答案自己就会浮出来。"},{"itemId":"keycap","name":"海盐机械键","subtitle":"清脆段落手感","iconGlyph":"⌨️","accentHex":"#2B7FFF","themeId":"act1_morning","unlockTripletsRequired":5,"flavorQuote":"咔哒一声按下去，烦恼就像回车键一样翻篇了。"},{"itemId":"desk_cactus","name":"开花仙人球","subtitle":"窗台阳光小卫士","iconGlyph":"🌵","accentHex":"#22B55B","themeId":"act1_morning","unlockTripletsRequired":6,"flavorQuote":"哪怕忙到半个月忘了浇水，它还是悄悄给你开了一朵小红花。"},{"itemId":"earbuds","name":"香芋头戴麦","subtitle":"一键开启安静结界","iconGlyph":"🎧","accentHex":"#9B4DFF","themeId":"act2_overtime","unlockTripletsRequired":8,"flavorQuote":"戴上它的那一秒，喧嚣的办公室立刻变成私人音乐厅。"},{"itemId":"sticky_note","name":"蜜橘便签砖","subtitle":"撕掉一张少一事","iconGlyph":"📝","accentHex":"#F97316","themeId":"act2_overtime","unlockTripletsRequired":10,"flavorQuote":"最解压的瞬间，不是写下待办，而是干完活把它揉成团投进纸篓。"},{"itemId":"wireless_mouse","name":"薄荷静音鼠","subtitle":"丝滑漂移零噪音","iconGlyph":"🖱️","accentHex":"#0FB9C8","themeId":"act2_overtime","unlockTripletsRequired":12,"flavorQuote":"圆润贴合掌心的弧度，连划水翻页都显得格外优雅。"},{"itemId":"stapler","name":"樱粉订书机","subtitle":"咔嚓装订收工","iconGlyph":"🖇️","accentHex":"#EC4899","themeId":"act2_overtime","unlockTripletsRequired":14,"flavorQuote":"清脆一按把厚厚的文件收拢整齐，强迫症瞬间被治愈。"},{"itemId":"usb_drive","name":"焦糖随身盘","subtitle":"口袋里的百宝箱","iconGlyph":"💾","accentHex":"#A16207","themeId":"act3_friday","unlockTripletsRequired":16,"flavorQuote":"小小一枚塞进口袋，装着整整一年的得意作品。"},{"itemId":"energy_drink","name":"青柠气泡罐","subtitle":"冰镇午后醒神水","iconGlyph":"🥫","accentHex":"#7CC618","themeId":"act3_friday","unlockTripletsRequired":18,"flavorQuote":"拉开拉环呲啦一声冒出冷气，夏天的困意一扫而空。"},{"itemId":"paperclip","name":"深海收纳盒","subtitle":"零碎回形针归宿","iconGlyph":"📎","accentHex":"#3E4C7A","themeId":"act3_friday","unlockTripletsRequired":20,"flavorQuote":"散落一桌的小零件全部归位盖好，桌面终于露出了木纹。"},{"itemId":"binder_clip","name":"招财陶瓷喵","subtitle":"准点下班吉祥物","iconGlyph":"🐱","accentHex":"#D97706","themeId":"act3_friday","unlockTripletsRequired":24,"flavorQuote":"摇着金色小铃铛向你招手：今天表现满分，快收拾书包回家吧！"}];
  var REWARDED_AD_UNIT_ID = "";
  var COMPENDIUM_MAP = new Map();
  for (var cIdx = 0; cIdx < COMPENDIUM_CONFIG.length; cIdx++) {
    COMPENDIUM_MAP.set(COMPENDIUM_CONFIG[cIdx].itemId, COMPENDIUM_CONFIG[cIdx]);
  }

  // 12 品类高对比度拮抗色珐琅色盘 + 4x3 精灵图集坐标索引（160x160 单元格）
  var ITEM_VISUALS = {
    coffee_cup:     { col: 0, row: 0, faceTop: "#FF666B", faceBot: "#E32636", side: "#9B1320", cushion: "#FFF6F6", tag: "红杯" },
    rubber_duck:    { col: 1, row: 0, faceTop: "#FFE34D", faceBot: "#F2B209", side: "#AA7100", cushion: "#FFFDF0", tag: "黄鸭" },
    keycap:         { col: 2, row: 0, faceTop: "#5CA8FF", faceBot: "#2166EB", side: "#123C99", cushion: "#F3F8FF", tag: "蓝键" },
    desk_cactus:    { col: 3, row: 0, faceTop: "#52DF85", faceBot: "#18A64D", side: "#0D692E", cushion: "#F2FDF6", tag: "绿植" },
    earbuds:        { col: 0, row: 1, faceTop: "#C47AFF", faceBot: "#8B35F2", side: "#55189E", cushion: "#FAF5FF", tag: "紫麦" },
    sticky_note:    { col: 1, row: 1, faceTop: "#FFA048", faceBot: "#EA620E", side: "#9E3B04", cushion: "#FFF8F1", tag: "橙贴" },
    wireless_mouse: { col: 2, row: 1, faceTop: "#45E0E8", faceBot: "#0CA5BD", side: "#076475", cushion: "#F0FDFF", tag: "青鼠" },
    stapler:        { col: 3, row: 1, faceTop: "#FF7EB8", faceBot: "#E33282", side: "#961650", cushion: "#FFF4F9", tag: "粉钉" },
    usb_drive:      { col: 0, row: 2, faceTop: "#CC8F58", faceBot: "#965A26", side: "#5C320F", cushion: "#FDF8F3", tag: "棕盘" },
    energy_drink:   { col: 1, row: 2, faceTop: "#B4F03A", faceBot: "#73BA10", side: "#447005", cushion: "#F8FEEF", tag: "柠罐" },
    paperclip:      { col: 2, row: 2, faceTop: "#6A7BB0", faceBot: "#3D4B7A", side: "#212947", cushion: "#F4F6FB", tag: "靛盒" },
    binder_clip:    { col: 3, row: 2, faceTop: "#F9B855", faceBot: "#D97706", side: "#8C4503", cushion: "#FFFDF8", tag: "招财喵" }
  };

  // --- [src/core/prng/seeded-prng.ts] ---
/**
 * 确定性 32-bit 伪随机数生成器（基于 Mulberry32 算法）
 */
class SeededPRNG {
  state;

  constructor(seed) {
    const normalized = seed >>> 0;
    this.state = normalized === 0 ? 0x6d2b79f5 : normalized;
  }

  getState() {
    return this.state >>> 0;
  }

  nextFloat() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  nextInt(minInclusive, maxInclusive) {
    if (maxInclusive <= minInclusive) {
      return Math.trunc(minInclusive);
    }
    const span = Math.trunc(maxInclusive) - Math.trunc(minInclusive) + 1;
    return Math.trunc(minInclusive) + Math.floor(this.nextFloat() * span);
  }

  pick(items) {
    if (items.length === 0) {
      throw new Error("SeededPRNG.pick forbids empty array");
    }
    const idx = this.nextInt(0, items.length - 1);
    const chosen = items[idx];
    if (chosen === undefined) {
      throw new Error("SeededPRNG.pick index out of bounds");
    }
    return chosen;
  }

  shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = this.nextInt(0, i);
      const left = copy[i];
      const right = copy[j];
      if (left !== undefined && right !== undefined) {
        copy[i] = right;
        copy[j] = left;
      }
    }
    return copy;
  }

  fork(salt) {
    const mixed = (this.state ^ Math.imul(salt >>> 0, 0x9e3779b1)) >>> 0;
    return new SeededPRNG(mixed);
  }
}

// --- [src/core/topology/slide-topology.ts] ---
const OVERLAP_EPSILON = 4;

function intervalOverlap(aStart, aSize, bStart, bSize) {
  return Math.min(aStart + aSize, bStart + bSize) - Math.max(aStart, bStart);
}

function isOccludedByUpper(target, other) {
  if (other.layer <= target.layer || other.id === target.id) {
    return false;
  }
  const ox = intervalOverlap(target.x, target.width, other.x, other.width);
  const oy = intervalOverlap(target.y, target.height, other.y, other.height);
  return ox > OVERLAP_EPSILON && oy > OVERLAP_EPSILON;
}

function rayDistanceIfBlocking(target, other) {
  if (other.layer !== target.layer || other.id === target.id) {
    return null;
  }
  const ox = intervalOverlap(target.x, target.width, other.x, other.width);
  const oy = intervalOverlap(target.y, target.height, other.y, other.height);

  if (target.direction === "UP" && ox > OVERLAP_EPSILON) {
    const gap = target.y - (other.y + other.height);
    return gap >= -OVERLAP_EPSILON ? Math.max(0, gap) : null;
  }
  if (target.direction === "DOWN" && ox > OVERLAP_EPSILON) {
    const gap = other.y - (target.y + target.height);
    return gap >= -OVERLAP_EPSILON ? Math.max(0, gap) : null;
  }
  if (target.direction === "LEFT" && oy > OVERLAP_EPSILON) {
    const gap = target.x - (other.x + other.width);
    return gap >= -OVERLAP_EPSILON ? Math.max(0, gap) : null;
  }
  if (target.direction === "RIGHT" && oy > OVERLAP_EPSILON) {
    const gap = other.x - (target.x + target.width);
    return gap >= -OVERLAP_EPSILON ? Math.max(0, gap) : null;
  }
  return null;
}

function computeExitDistance(target, bounds) {
  switch (target.direction) {
    case "UP":
      return Math.max(0, target.y + target.height);
    case "DOWN":
      return Math.max(0, bounds.height - target.y);
    case "LEFT":
      return Math.max(0, target.x + target.width);
    case "RIGHT":
      return Math.max(0, bounds.width - target.x);
  }
}

function evaluateTileSlide(tileId, activeTiles, bounds) {
  const target = activeTiles.find((item) => item.id === tileId);
  if (!target) {
    return { canSlide: false, reason: "NOT_FOUND", blockerIds: [], clearancePx: 0 };
  }

  const upperBlockers = activeTiles
    .filter((other) => isOccludedByUpper(target, other))
    .map((other) => other.id);

  if (upperBlockers.length > 0) {
    return { canSlide: false, reason: "OCCLUDED_UPPER", blockerIds: upperBlockers, clearancePx: 0 };
  }

  const rayBlockers = [];
  for (const other of activeTiles) {
    const gap = rayDistanceIfBlocking(target, other);
    if (gap !== null) {
      rayBlockers.push({ id: other.id, gap });
    }
  }

  if (rayBlockers.length > 0) {
    rayBlockers.sort((a, b) => a.gap - b.gap);
    const nearest = rayBlockers[0];
    return {
      canSlide: false,
      reason: "BLOCKED_RAY",
      blockerIds: rayBlockers.map((entry) => entry.id),
      clearancePx: nearest ? nearest.gap : 0
    };
  }

  return {
    canSlide: true,
    reason: "CLEAR",
    blockerIds: [],
    clearancePx: computeExitDistance(target, bounds)
  };
}

function listSlidableTiles(activeTiles, bounds) {
  return activeTiles.filter((tile) => evaluateTileSlide(tile.id, activeTiles, bounds).canSlide);
}

// --- [src/core/tray/tray-machine.ts] ---
const BASE_TRAY_CAPACITY = 7;
const EXTRA_TRAY_CAPACITY = 8;
const MATCH_COUNT = 3;

class TrayMachine {
  capacity= BASE_TRAY_CAPACITY;
  slots= [];
  insertionHistory= [];

  getCapacity() {
    return this.capacity;
  }

  getSlots() {
    return [...this.slots];
  }

  hasInFlight() {
    return this.slots.some((slot) => slot.inFlight);
  }

  reset() {
    this.capacity = BASE_TRAY_CAPACITY;
    this.slots = [];
    this.insertionHistory = [];
  }

  unlockExtraSlot() {
    if (this.capacity >= EXTRA_TRAY_CAPACITY) {
      return false;
    }
    this.capacity = EXTRA_TRAY_CAPACITY;
    return true;
  }

  reserveSlot(options) {
    if (this.slots.length >= this.capacity) {
      return {
        accepted: false,
        targetIndex: -1,
        shiftedFromIndex: -1,
        predictedMatch: false,
        slots: this.getSlots()
      };
    }

    const insertAt = this.findInsertIndex(options.itemType);
    const shiftedFromIndex = insertAt < this.slots.length ? insertAt : -1;
    const entry = {
      tileId: options.tileId,
      itemType: options.itemType,
      inFlight: true
    };

    this.slots.splice(insertAt, 0, entry);
    this.insertionHistory.push(options.tileId);
    const sameTypeTotal = this.slots.filter((s) => s.itemType === options.itemType).length;

    return {
      accepted: true,
      targetIndex: insertAt,
      shiftedFromIndex,
      predictedMatch: sameTypeTotal >= MATCH_COUNT,
      slots: this.getSlots()
    };
  }

  commitArrival(tileId) {
    const idx = this.slots.findIndex((slot) => slot.tileId === tileId);
    if (idx >= 0) {
      const target = this.slots[idx];
      if (target) {
        this.slots[idx] = { ...target, inFlight: false };
      }
    }

    const matchGroup = this.findLandedTriplet();
    if (matchGroup) {
      const removedIds = new Set(matchGroup.map((entry) => entry.tileId));
      this.slots = this.slots.filter((slot) => !removedIds.has(slot.tileId));
      this.insertionHistory = this.insertionHistory.filter((id) => !removedIds.has(id));
      const firstMatched = matchGroup[0];
      return {
        eliminatedItemType: firstMatched ? firstMatched.itemType : null,
        eliminatedTileIds: [...removedIds],
        isDeadlocked: false,
        isCrisisZone: this.slots.length >= this.capacity - 1,
        slots: this.getSlots()
      };
    }

    const allLanded = !this.hasInFlight();
    const isDeadlocked = allLanded && this.slots.length >= this.capacity;
    return {
      eliminatedItemType: null,
      eliminatedTileIds: [],
      isDeadlocked,
      isCrisisZone: this.slots.length >= this.capacity - 1,
      slots: this.getSlots()
    };
  }

  popLastLanded() {
    for (let i = this.insertionHistory.length - 1; i >= 0; i -= 1) {
      const candidateId = this.insertionHistory[i];
      const slotIdx = this.slots.findIndex((s) => s.tileId === candidateId && !s.inFlight);
      if (slotIdx >= 0) {
        const removed = this.slots[slotIdx];
        this.slots.splice(slotIdx, 1);
        this.insertionHistory.splice(i, 1);
        return removed ?? null;
      }
    }
    return null;
  }

  evictForRevive(maxEvictCount = 3) {
    const evicted = [];
    const remaining = [];
    for (const slot of this.slots) {
      if (!slot.inFlight && evicted.length < maxEvictCount) {
        evicted.push(slot);
      } else {
        remaining.push(slot);
      }
    }
    const evictedIds = new Set(evicted.map((e) => e.tileId));
    this.slots = remaining;
    this.insertionHistory = this.insertionHistory.filter((id) => !evictedIds.has(id));
    return evicted;
  }

  findInsertIndex(itemType) {
    for (let i = this.slots.length - 1; i >= 0; i -= 1) {
      const current = this.slots[i];
      if (current && current.itemType === itemType) {
        return i + 1;
      }
    }
    return this.slots.length;
  }

  findLandedTriplet() {
    const grouped = new Map();
    for (const slot of this.slots) {
      if (slot.inFlight) {
        continue;
      }
      const list = grouped.get(slot.itemType) ?? [];
      list.push(slot);
      if (list.length === MATCH_COUNT) {
        return list;
      }
      grouped.set(slot.itemType, list);
    }
    return null;
  }
}

// --- [src/core/director/crisis-director.ts] ---
const CELL_UNIT_PX = 82;
const GRID_PADDING_X = 34;
const GRID_PADDING_Y = 38;
const TILE_GAP_PX = 6;

function slotToGeometry(slot) {
  const layerOffset = slot.layer % 2 === 1 ? 41 : 0;
  const x = GRID_PADDING_X + slot.col * CELL_UNIT_PX + layerOffset;
  const y = GRID_PADDING_Y + slot.row * CELL_UNIT_PX + layerOffset;
  const width = slot.widthUnits * CELL_UNIT_PX - TILE_GAP_PX;
  const height = slot.heightUnits * CELL_UNIT_PX - TILE_GAP_PX;
  return {
    id: slot.slotId,
    layer: slot.layer,
    x,
    y,
    width,
    height,
    direction: slot.preferredDirection
  };
}

function unlockTopLayerBoundaryTile(remaining, working, bounds) {
  const topLayer = Math.max(...remaining.map((t) => t.layer));
  const topTiles = remaining.filter((t) => t.layer === topLayer);
  if (topTiles.length === 0) {
    return;
  }

  let bestTile = topTiles[0];
  let bestDir = "LEFT";
  let bestMargin = Number.POSITIVE_INFINITY;

  for (const tile of topTiles) {
    const margins = [
      { dir: "LEFT", dist: tile.x },
      { dir: "RIGHT", dist: bounds.width - (tile.x + tile.width) },
      { dir: "UP", dist: tile.y },
      { dir: "DOWN", dist: bounds.height - (tile.y + tile.height) }
    ];
    for (const m of margins) {
      if (m.dist < bestMargin) {
        bestMargin = m.dist;
        bestTile = tile;
        bestDir = m.dir;
      }
    }
  }

  if (!bestTile) {
    return;
  }
  const remIdx = remaining.findIndex((t) => t.id === bestTile.id);
  const workIdx = working.findIndex((t) => t.id === bestTile.id);
  const patched = { ...bestTile, direction: bestDir };
  if (remIdx >= 0) remaining[remIdx] = patched;
  if (workIdx >= 0) working[workIdx] = patched;
}

function edgePriorityScore(tile, bounds) {
  const cx = tile.x + tile.width / 2 - bounds.width / 2;
  const cy = tile.y + tile.height / 2 - bounds.height / 2;
  return tile.layer * 10_000 + Math.hypot(cx, cy);
}

function extractGuaranteedPeelSequence(rawSlots, prng, bounds) {
  const placeholderType = "coffee_cup";
  const working = rawSlots.map((slot) => ({
    ...slotToGeometry(slot),
    itemType: placeholderType
  }));

  const remaining = [...working];
  const peelOrderIds = [];

  while (remaining.length > 0) {
    let slidable = listSlidableTiles(remaining, bounds);
    let guard = 0;
    while (slidable.length === 0 && guard < 8) {
      guard += 1;
      unlockTopLayerBoundaryTile(remaining, working, bounds);
      slidable = listSlidableTiles(remaining, bounds);
    }
    if (slidable.length === 0) {
      break;
    }

    const maxLayer = Math.max(...slidable.map((t) => t.layer));
    const topSlidable = slidable
      .filter((t) => t.layer === maxLayer)
      .sort((a, b) => edgePriorityScore(b, bounds) - edgePriorityScore(a, bounds));

    const topBand = topSlidable.slice(0, Math.min(3, topSlidable.length));
    const chosen = prng.pick(topBand);
    peelOrderIds.push(chosen.id);
    const removeIdx = remaining.findIndex((t) => t.id === chosen.id);
    if (removeIdx >= 0) {
      remaining.splice(removeIdx, 1);
    }
  }

  return { orderedTiles: working, peelOrderIds };
}

function resolveWaveForRatio(waves, ratio) {
  for (const wave of waves) {
    if (ratio >= wave.startRatio && ratio < wave.endRatio) {
      return wave;
    }
  }
  return (
    waves[waves.length - 1] ?? {
      startRatio: 0,
      endRatio: 1,
      windowTriplets: 2,
      interleaveDepth: 1
    }
  );
}

function buildCrisisInterleavedBatch(distinctTypes, interleaveDepth, prng) {
  if (distinctTypes.length === 3 && interleaveDepth >= 3) {
    const [a, b, c] = distinctTypes;
    if (a !== undefined && b !== undefined && c !== undefined) {
      const firstSix = prng.shuffle([a, a, b, b, c, c]);
      const lastThree = prng.shuffle([a, b, c]);
      return [...firstSix, ...lastThree];
    }
  }
  const flat = [];
  for (const item of distinctTypes) {
    flat.push(item, item, item);
  }
  return interleaveDepth <= 1 ? flat : prng.shuffle(flat);
}

function assignWaveTriplets(peelOrderIds, config, prng) {
  const totalTiles = peelOrderIds.length;
  if (totalTiles % 3 !== 0) {
    throw new Error(`Level ${config.levelId} slot count ${totalTiles} must be divisible by 3`);
  }
  const pool = prng.shuffle(config.itemPool);
  const cruisePool = pool.slice(0, Math.min(2, pool.length));
  const crisisPool = pool.length > 2 ? pool.slice(2) : pool;
  const hasCrisisFinal = !config.adProtected && totalTiles >= 27;
  const crisisBoundary = hasCrisisFinal ? totalTiles - 9 : totalTiles;

  const typeByTileId = new Map();
  let cursor = 0;
  let cruiseIdx = 0;
  let crisisIdx = 0;

  while (cursor < totalTiles) {
    const progress = cursor / totalTiles;
    const wave = resolveWaveForRatio(config.waves, progress);
    const limitTile = cursor < crisisBoundary ? crisisBoundary : totalTiles;
    const availTriplets = (limitTile - cursor) / 3;
    const batchTriplets = Math.max(1, Math.min(3, Math.min(wave.windowTriplets, availTriplets)));
    const selectedTypes = [];

    if (cursor < crisisBoundary && wave.interleaveDepth <= 1) {
      for (let t = 0; t < batchTriplets; t += 1) {
        const chosen = cruisePool[(cruiseIdx + t) % cruisePool.length] ?? "coffee_cup";
        selectedTypes.push(chosen);
      }
      cruiseIdx += 1;
    } else {
      const source = cursor >= crisisBoundary ? crisisPool : pool;
      for (let t = 0; t < batchTriplets; t += 1) {
        const chosen = source[(crisisIdx + t) % source.length] ?? "coffee_cup";
        selectedTypes.push(chosen);
      }
      crisisIdx += batchTriplets;
    }

    const depth = cursor >= crisisBoundary ? 3 : wave.interleaveDepth;
    const orderedBatch = buildCrisisInterleavedBatch(selectedTypes, depth, prng);
    for (let k = 0; k < orderedBatch.length; k += 1) {
      const slotId = peelOrderIds[cursor + k];
      const itemType = orderedBatch[k];
      if (slotId !== undefined && itemType !== undefined) {
        typeByTileId.set(slotId, itemType);
      }
    }
    cursor += orderedBatch.length;
  }

  return typeByTileId;
}

function buildDeterministicBoard(options) {
  const prng = new SeededPRNG((options.config.baseSeed ^ options.seed) >>> 0);
  const { orderedTiles, peelOrderIds } = extractGuaranteedPeelSequence(
    options.config.slots,
    prng.fork(101),
    options.bounds
  );
  const typeByTileId = assignWaveTriplets(peelOrderIds, options.config, prng.fork(202));

  const tiles = orderedTiles.map((tile) => ({
    ...tile,
    itemType: typeByTileId.get(tile.id) ?? "coffee_cup"
  }));

  return {
    tiles,
    guaranteedSolutionOrder: peelOrderIds.filter((id) => typeByTileId.has(id))
  };
}

function shuffleRemainingTiles(activeTiles, prng, bounds) {
  const slidableIds = new Set(listSlidableTiles(activeTiles, bounds).map((t) => t.id));
  const types = prng.shuffle(activeTiles.map((t) => t.itemType));
  const grouped = new Map();
  for (const item of types) {
    const bucket = grouped.get(item) ?? [];
    bucket.push(item);
    grouped.set(item, bucket);
  }
  const prioritized = [...grouped.values()].sort((a, b) => b.length - a.length).flat();
  const frontFirst = [...activeTiles].sort(
    (a, b) => Number(slidableIds.has(b.id)) - Number(slidableIds.has(a.id))
  );
  const reassigned = new Map();
  frontFirst.forEach((tile, index) => {
    reassigned.set(tile.id, prioritized[index] ?? tile.itemType);
  });
  return activeTiles.map((tile) => ({
    ...tile,
    itemType: reassigned.get(tile.id) ?? tile.itemType
  }));
}

// --- [src/core/compendium/compendium-machine.ts] ---
class CompendiumMachine {
  entries;
  counts = new Map();

  constructor(entries, initialCounts) {
    this.entries = entries;
    for (const entry of entries) {
      const seedCount = initialCounts?.[entry.itemId] ?? 0;
      this.counts.set(entry.itemId, Math.max(0, Math.trunc(seedCount)));
    }
  }

  recordTripletCleared(itemId) {
    const prev = this.counts.get(itemId) ?? 0;
    const next = prev + 1;
    this.counts.set(itemId, next);
    const config = this.entries.find((e) => e.itemId === itemId);
    if (!config) {
      return null;
    }
    return this.toProgress(config, next);
  }

  exportCounts() {
    return {
      coffee_cup: this.counts.get("coffee_cup") ?? 0,
      sticky_note: this.counts.get("sticky_note") ?? 0,
      keycap: this.counts.get("keycap") ?? 0,
      paperclip: this.counts.get("paperclip") ?? 0,
      wireless_mouse: this.counts.get("wireless_mouse") ?? 0,
      stapler: this.counts.get("stapler") ?? 0,
      usb_drive: this.counts.get("usb_drive") ?? 0,
      earbuds: this.counts.get("earbuds") ?? 0,
      energy_drink: this.counts.get("energy_drink") ?? 0,
      binder_clip: this.counts.get("binder_clip") ?? 0,
      desk_cactus: this.counts.get("desk_cactus") ?? 0,
      rubber_duck: this.counts.get("rubber_duck") ?? 0
    };
  }

  getSummary() {
    const items = this.entries.map((entry) =>
      this.toProgress(entry, this.counts.get(entry.itemId) ?? 0)
    );
    const unlockedCount = items.filter((i) => i.unlocked).length;
    const locked = items
      .filter((i) => !i.unlocked)
      .sort((a, b) => b.progressRatio - a.progressRatio || a.remainingToUnlock - b.remainingToUnlock);

    return {
      unlockedCount,
      totalCount: items.length,
      items,
      nearestHookItem: locked[0] ?? null
    };
  }

  toProgress(config, count) {
    const req = Math.max(1, config.unlockTripletsRequired);
    const unlocked = count >= req;
    return {
      itemId: config.itemId,
      name: config.name,
      clearedTriplets: count,
      requiredTriplets: req,
      unlocked,
      progressRatio: Math.min(1, count / req),
      remainingToUnlock: Math.max(0, req - count)
    };
  }
}

// --- [src/core/game-session.ts] ---
const DEFAULT_BOUNDS = { width: 560, height: 640 };
const THREE_MINUTES_MS = 180_000;

class GameSession {
  config;
  bounds;
  prng;
  tray = new TrayMachine();
  initialTileMap = new Map();
  activeTiles= [];
  holdingDock= [];
  phase= "PLAYING";
  totalTileCount = 0;
  clearedTileCount = 0;
  validTapCount = 0;
  firstCrisisRatio= null;
  elapsedMs = 0;
  priorActiveMs;
  rewardedStatus= "NONE";
  replayLog= [];

  constructor(options) {
    this.config = options.config;
    this.bounds = options.bounds ?? DEFAULT_BOUNDS;
    this.priorActiveMs = options.priorCumulativeActiveMs ?? 0;
    this.prng = new SeededPRNG((options.config.baseSeed ^ options.seed) >>> 0);

    const built = buildDeterministicBoard({
      config: options.config,
      seed: options.seed,
      bounds: this.bounds
    });
    this.activeTiles = [...built.tiles];
    this.totalTileCount = built.tiles.length;
    for (const tile of built.tiles) {
      this.initialTileMap.set(tile.id, tile);
    }
  }

  getPhase() {
    return this.phase;
  }

  getActiveTiles() {
    return [...this.activeTiles];
  }

  getHoldingDock() {
    return [...this.holdingDock];
  }

  getTraySlots() {
    return this.tray.getSlots();
  }

  getTrayCapacity() {
    return this.tray.getCapacity();
  }

  getProgressRatio() {
    return this.totalTileCount === 0 ? 1 : this.clearedTileCount / this.totalTileCount;
  }

  isFingerGuideVisible() {
    return (
      this.config.levelId === 1 &&
      this.validTapCount < this.config.zeroTextFingerGuideTaps
    );
  }

  tickElapsed(deltaMs) {
    if (this.phase === "PLAYING" && deltaMs > 0) {
      this.elapsedMs += deltaMs;
    }
  }

  previewTile(tileId) {
    const docked = this.holdingDock.find((t) => t.id === tileId);
    if (docked) {
      return { canSlide: true, reason: "CLEAR", blockerIds: [], clearancePx: 120 };
    }
    return evaluateTileSlide(tileId, this.activeTiles, this.bounds);
  }

  tapTile(tileId) {
    if (this.phase !== "PLAYING") {
      return {
        accepted: false,
        slideCheck: { canSlide: false, reason: "NOT_FOUND", blockerIds: [], clearancePx: 0 },
        targetSlotIndex: -1,
        shiftedFromIndex: -1,
        fingerGuideActive: this.isFingerGuideVisible()
      };
    }

    const dockedIdx = this.holdingDock.findIndex((t) => t.id === tileId);
    const dockedTile = dockedIdx >= 0 ? this.holdingDock[dockedIdx] : undefined;
    if (dockedTile) {
      const reserved = this.tray.reserveSlot({
        tileId: dockedTile.id,
        itemType: dockedTile.itemType
      });
      if (!reserved.accepted) {
        return {
          accepted: false,
          slideCheck: { canSlide: true, reason: "CLEAR", blockerIds: [], clearancePx: 0 },
          targetSlotIndex: -1,
          shiftedFromIndex: -1,
          fingerGuideActive: this.isFingerGuideVisible()
        };
      }
      this.holdingDock.splice(dockedIdx, 1);
      this.validTapCount += 1;
      this.replayLog.push(`DOCK:${tileId}`);
      return {
        accepted: true,
        slideCheck: { canSlide: true, reason: "CLEAR", blockerIds: [], clearancePx: 120 },
        targetSlotIndex: reserved.targetIndex,
        shiftedFromIndex: reserved.shiftedFromIndex,
        fingerGuideActive: this.isFingerGuideVisible()
      };
    }

    const check = evaluateTileSlide(tileId, this.activeTiles, this.bounds);
    if (!check.canSlide) {
      return {
        accepted: false,
        slideCheck: check,
        targetSlotIndex: -1,
        shiftedFromIndex: -1,
        fingerGuideActive: this.isFingerGuideVisible()
      };
    }

    const target = this.activeTiles.find((t) => t.id === tileId);
    if (!target) {
      return {
        accepted: false,
        slideCheck: check,
        targetSlotIndex: -1,
        shiftedFromIndex: -1,
        fingerGuideActive: this.isFingerGuideVisible()
      };
    }

    const reserved = this.tray.reserveSlot({ tileId: target.id, itemType: target.itemType });
    if (!reserved.accepted) {
      return {
        accepted: false,
        slideCheck: check,
        targetSlotIndex: -1,
        shiftedFromIndex: -1,
        fingerGuideActive: this.isFingerGuideVisible()
      };
    }

    this.activeTiles = this.activeTiles.filter((t) => t.id !== tileId);
    this.validTapCount += 1;
    this.replayLog.push(`TAP:${tileId}`);

    return {
      accepted: true,
      slideCheck: check,
      targetSlotIndex: reserved.targetIndex,
      shiftedFromIndex: reserved.shiftedFromIndex,
      fingerGuideActive: this.isFingerGuideVisible()
    };
  }

  completeFlight(tileId) {
    const commit = this.tray.commitArrival(tileId);
    if (commit.eliminatedTileIds.length > 0) {
      this.clearedTileCount += commit.eliminatedTileIds.length;
    }
    if (commit.isCrisisZone && this.firstCrisisRatio === null) {
      this.firstCrisisRatio = this.getProgressRatio();
    }
    if (
      this.activeTiles.length === 0 &&
      this.holdingDock.length === 0 &&
      this.tray.getSlots().length === 0
    ) {
      this.phase = "WON";
    } else if (commit.isDeadlocked) {
      this.phase = "CRISIS_REVIVE";
    }
    return commit;
  }

  applyUndo() {
    if (this.phase !== "PLAYING") {
      return null;
    }
    const popped = this.tray.popLastLanded();
    if (!popped) {
      return null;
    }
    const original = this.initialTileMap.get(popped.tileId);
    if (!original) {
      return null;
    }
    this.activeTiles.push(original);
    this.replayLog.push(`UNDO:${original.id}`);
    return original;
  }

  applyShuffle() {
    this.activeTiles = shuffleRemainingTiles(this.activeTiles, this.prng, this.bounds);
    this.replayLog.push("SHUFFLE");
    return this.getActiveTiles();
  }

  applyExtraSlot(adSource) {
    const unlocked = this.tray.unlockExtraSlot();
    if (unlocked) {
      this.rewardedStatus = adSource;
      if (this.phase === "CRISIS_REVIVE") {
        this.phase = "PLAYING";
      }
      this.replayLog.push("EXTRA_SLOT");
    }
    return unlocked;
  }

  applyRevive(adSource) {
    const evicted = this.tray.evictForRevive(3);
    const restored = [];
    for (const item of evicted) {
      const origin = this.initialTileMap.get(item.tileId);
      if (origin) {
        this.holdingDock.push({ ...origin, itemType: item.itemType });
        restored.push(origin);
      }
    }
    this.rewardedStatus = adSource;
    this.phase = "PLAYING";
    this.replayLog.push("REVIVE");
    return restored;
  }

  abandonSession() {
    this.phase = "ABANDONED";
    if (this.rewardedStatus === "NONE") {
      this.rewardedStatus = "CANCELLED";
    }
  }

  getReplayLog() {
    return [...this.replayLog];
  }

  exportTelemetry() {
    return {
      levelId: this.config.levelId,
      elapsedMs: this.elapsedMs,
      threeMinActiveReached: this.priorActiveMs + this.elapsedMs >= THREE_MINUTES_MS,
      firstCrisisProgressRatio: this.firstCrisisRatio,
      rewardedAdStatus: this.rewardedStatus
    };
  }
}

// --- [src/ui/pools/node-pool-manager.ts] ---
const MAX_ACTIVE_POOL_NODES = 200;

class NodePoolManager {
  freeLists = new Map();
  activeSet = new Set();
  peakActiveCount = 0;
  warmedUp = false;

  warmup(specs) {
    for (const spec of specs) {
      const bucket = this.freeLists.get(spec.poolKey) ?? [];
      for (let i = 0; i < spec.initialCount; i += 1) {
        const node = spec.factory();
        node.active = false;
        node.resetState();
        bucket.push(node);
      }
      this.freeLists.set(spec.poolKey, bucket);
    }
    this.warmedUp = true;
  }

  isWarmedUp() {
    return this.warmedUp;
  }

  acquire(poolKey) {
    if (this.activeSet.size >= MAX_ACTIVE_POOL_NODES) {
      throw new Error(`Active pooled nodes exceeded hard limit ${MAX_ACTIVE_POOL_NODES}`);
    }
    const bucket = this.freeLists.get(poolKey);
    const item = bucket?.pop();
    if (!item) {
      throw new Error(`Pool "${poolKey}" exhausted; mid-session instantiate() is forbidden`);
    }
    item.active = true;
    this.activeSet.add(item);
    if (this.activeSet.size > this.peakActiveCount) {
      this.peakActiveCount = this.activeSet.size;
    }
    return item;
  }

  release(item) {
    if (!this.activeSet.has(item)) {
      return;
    }
    this.activeSet.delete(item);
    item.active = false;
    item.resetState();
    const bucket = this.freeLists.get(item.poolKey) ?? [];
    bucket.push(item);
    this.freeLists.set(item.poolKey, bucket);
  }

  getActiveCount() {
    return this.activeSet.size;
  }

  getPeakActiveCount() {
    return this.peakActiveCount;
  }
}

// --- [src/ui/views/board-item-view.ts] ---
const MIN_HITBOX_PT = 44;
const PRESS_PREVIEW_SCALE = 1.12;
const DRAG_CANCEL_THRESHOLD_PX = 24;
const BLOCKED_SHAKE_AMPLITUDE_PX = 6;
const BLOCKER_FLASH_DURATION_MS = 400;





function computeExpandedHitBox(tile) {
  const width = Math.max(MIN_HITBOX_PT, tile.width);
  const height = Math.max(MIN_HITBOX_PT, tile.height);
  const x = tile.x - (width - tile.width) / 2;
  const y = tile.y - (height - tile.height) / 2;
  return { x, y, width, height };
}

function isPointInsideHitBox(px, py, box) {
  return px >= box.x && px <= box.x + box.width && py >= box.y && py <= box.y + box.height;
}

function distanceOutsideHitBox(px, py, box) {
  const dx = Math.max(box.x - px, 0, px - (box.x + box.width));
  const dy = Math.max(box.y - py, 0, py - (box.y + box.height));
  return Math.hypot(dx, dy);
}

class BoardGestureController {
  pressedTile= null;
  hitBox= null;
  cancelled = false;

  onPointerDown(tile) {
    this.pressedTile = tile;
    this.hitBox = computeExpandedHitBox(tile);
    this.cancelled = false;
    return {
      activeTileId: tile.id,
      scale: PRESS_PREVIEW_SCALE,
      showDirectionArrow: true,
      cancelledByDragOut: false
    };
  }

  onPointerMove(px, py) {
    if (!this.pressedTile || !this.hitBox) {
      return { activeTileId: null, scale: 1, showDirectionArrow: false, cancelledByDragOut: false };
    }
    const outDist = distanceOutsideHitBox(px, py, this.hitBox);
    if (outDist > DRAG_CANCEL_THRESHOLD_PX) {
      this.cancelled = true;
    }
    return {
      activeTileId: this.cancelled ? null : this.pressedTile.id,
      scale: this.cancelled ? 1 : PRESS_PREVIEW_SCALE,
      showDirectionArrow: !this.cancelled,
      cancelledByDragOut: this.cancelled
    };
  }

  onPointerUp() {
    const confirmedTileId = !this.cancelled && this.pressedTile ? this.pressedTile.id : null;
    const wasCancelled = this.cancelled;
    this.pressedTile = null;
    this.hitBox = null;
    this.cancelled = false;
    return { confirmedTileId, wasCancelled };
  }

  static computeBlockedFeedback(check, elapsedMs) {
    if (check.canSlide || elapsedMs >= BLOCKER_FLASH_DURATION_MS) {
      return { offsetPx: 0, flashBlockerIds: [] };
    }
    const decay = 1 - elapsedMs / BLOCKER_FLASH_DURATION_MS;
    const wave = Math.sin((elapsedMs / BLOCKER_FLASH_DURATION_MS) * Math.PI * 6);
    return {
      offsetPx: wave * BLOCKED_SHAKE_AMPLITUDE_PX * decay,
      flashBlockerIds: check.blockerIds
    };
  }
}

// --- [src/ui/views/tray-flight-controller.ts] ---
const FLIGHT_DURATION_MS = 180;
const SLOT_SHIFT_DURATION_MS = 110;
const REVIVE_CLOSE_BTN_MIN_PT = 32;



function cubicBezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
}

function sampleFlightTrajectory(from, to, elapsedMs) {
  const totalBounceMs = FLIGHT_DURATION_MS + 90;
  if (elapsedMs < FLIGHT_DURATION_MS) {
    const t = Math.max(0, Math.min(1, elapsedMs / FLIGHT_DURATION_MS));
    const midX = (from.x + to.x) / 2;
    const liftY = Math.min(from.y, to.y) - 72;
    const x = cubicBezier(from.x, from.x * 0.65 + midX * 0.35, to.x * 0.75 + midX * 0.25, to.x, t);
    const y = cubicBezier(from.y, liftY, liftY + 24, to.y, t);
    return { x, y, scaleX: 1.04, scaleY: 1.04, completed: false };
  }

  if (elapsedMs < totalBounceMs) {
    const bt = (elapsedMs - FLIGHT_DURATION_MS) / 90;
    const scale = bt < 0.45 ? 1.08 - (0.14 * bt) / 0.45 : 0.94 + (0.06 * (bt - 0.45)) / 0.55;
    return {
      x: to.x,
      y: to.y,
      scaleX: scale,
      scaleY: 2 - scale,
      completed: false
    };
  }

  return { x: to.x, y: to.y, scaleX: 1, scaleY: 1, completed: true };
}

function sampleSlotShiftOffset(fromX, toX, elapsedMs) {
  const t = Math.max(0, Math.min(1, elapsedMs / SLOT_SHIFT_DURATION_MS));
  const easeOut = 1 - (1 - t) * (1 - t);
  return fromX + (toX - fromX) * easeOut;
}

  // 加载 3D 潮玩物件精灵合图与实木皮革桌面背景
  var atlasImg = null;
  var atlasReady = false;
  var deskBgImg = null;
  var deskBgReady = false;
  var introBannerImg = null;
  var introBannerReady = false;

  if (hostWx.createImage) {
    try {
      atlasImg = hostWx.createImage();
      atlasImg.onload = function () { atlasReady = true; };
      var assetMap = gScope.__WCO_ASSET_MAP__ || {};
      atlasImg.src = assetMap["images/items_atlas.png"] || "images/items_atlas.png";

      deskBgImg = hostWx.createImage();
      deskBgImg.onload = function () { deskBgReady = true; };
      deskBgImg.src = assetMap["images/desk_bg.jpg"] || "images/desk_bg.jpg";

      introBannerImg = hostWx.createImage();
      introBannerImg.onload = function () { introBannerReady = true; };
      introBannerImg.src = assetMap["images/intro_banner.jpg"] || "images/intro_banner.jpg";
    } catch (_e) {}
  }

  var STORAGE_KEY = "wco_wx_save_v2";
  var VIBRATE_COOLDOWN_MS = 80;

  function loadSaveData() {
    var fallback = {
      schemaVersion: 1,
      highestUnlockedLevel: 1,
      clearedTripletsByItem: {
        coffee_cup: 0, sticky_note: 0, keycap: 0, paperclip: 0,
        wireless_mouse: 0, stapler: 0, usb_drive: 0, earbuds: 0,
        energy_drink: 0, binder_clip: 0, desk_cactus: 0, rubber_duck: 0
      },
      lastFreeFallbackDate: "",
      freeFallbackUsedCount: 0,
      cumulativeActiveMs: 0,
      soundEnabled: true,
      vibrationEnabled: true,
      hideIntroOnBoot: false
    };
    try {
      var raw = hostWx.getStorageSync(STORAGE_KEY);
      if (!raw) return fallback;
      var parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      var lvl = typeof parsed.highestUnlockedLevel === "number" && parsed.highestUnlockedLevel >= 1
        ? Math.trunc(parsed.highestUnlockedLevel)
        : 1;
      return Object.assign({}, fallback, parsed, {
        highestUnlockedLevel: lvl,
        clearedTripletsByItem: Object.assign({}, fallback.clearedTripletsByItem, parsed.clearedTripletsByItem || {})
      });
    } catch (_e) {
      return fallback;
    }
  }

  var saveData = loadSaveData();
  function persistSave(patch) {
    saveData = Object.assign({}, saveData, patch);
    try { hostWx.setStorageSync(STORAGE_KEY, JSON.stringify(saveData)); } catch (_e) {}
  }

  var lastVibrateMs = -1000;
  function vibrateLight(nowMs) {
    if (!saveData.vibrationEnabled || nowMs - lastVibrateMs < VIBRATE_COOLDOWN_MS) return;
    lastVibrateMs = nowMs;
    try { if (hostWx.vibrateShort) hostWx.vibrateShort({ type: "light" }); } catch (_e) {}
  }

  // 温暖木琴与机械键帽物理质感原声合成器
  var webAudioCtx = null;
  function ensureAudioCtx() {
    if (!webAudioCtx && hostWx.createWebAudioContext) {
      try { webAudioCtx = hostWx.createWebAudioContext(); } catch (_e) { webAudioCtx = null; }
    }
    if (webAudioCtx && webAudioCtx.state === "suspended" && webAudioCtx.resume) {
      try { webAudioCtx.resume(); } catch (_e) {}
    }
    return webAudioCtx;
  }

  function playWoodNote(aCtx, freq, startTime, duration, vol, waveType) {
    var osc = aCtx.createOscillator();
    var gain = aCtx.createGain();
    osc.type = waveType || "sine";
    osc.connect(gain);
    gain.connect(aCtx.destination);
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  function playCue(cueId, comboStep) {
    if (!saveData.soundEnabled) return;
    var aCtx = ensureAudioCtx();
    if (!aCtx) return;
    try {
      var now = aCtx.currentTime;
      var pitch = 1 + Math.min(6, comboStep || 0) * 0.06;
      if (cueId === "tap_preview") {
        playWoodNote(aCtx, 580, now, 0.045, 0.08, "sine");
        playWoodNote(aCtx, 1160, now, 0.025, 0.03, "triangle");
      } else if (cueId === "slide_whoosh") {
        var osc = aCtx.createOscillator();
        var g = aCtx.createGain();
        osc.type = "sine";
        osc.connect(g); g.connect(aCtx.destination);
        osc.frequency.setValueAtTime(440 * pitch, now);
        osc.frequency.exponentialRampToValueAtTime(740 * pitch, now + 0.11);
        g.gain.setValueAtTime(0.11, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now); osc.stop(now + 0.13);
      } else if (cueId === "blocked_thud") {
        playWoodNote(aCtx, 150, now, 0.09, 0.14, "triangle");
        playWoodNote(aCtx, 95, now + 0.03, 0.09, 0.12, "sine");
      } else if (cueId === "tray_land") {
        playWoodNote(aCtx, 493.88 * pitch, now, 0.065, 0.1, "sine");
      } else if (cueId === "match_clear") {
        var triad = [523.25 * pitch, 659.25 * pitch, 783.99 * pitch, 1046.5 * pitch];
        for (var i = 0; i < triad.length; i++) {
          playWoodNote(aCtx, triad[i], now + i * 0.045, 0.24, 0.13, "sine");
        }
      } else if (cueId === "level_win") {
        var notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
        for (var j = 0; j < notes.length; j++) {
          playWoodNote(aCtx, notes[j], now + j * 0.075, 0.36, 0.14, "triangle");
        }
      }
    } catch (_e) {}
  }

  var rewardedAdSingleton = null;
  function consumeDailyFreeFallback() {
    var today = new Date().toISOString().slice(0, 10);
    var used = saveData.lastFreeFallbackDate === today ? saveData.freeFallbackUsedCount : 0;
    if (used >= 1) return { granted: false, reason: "QUOTA_EXHAUSTED" };
    persistSave({ lastFreeFallbackDate: today, freeFallbackUsedCount: used + 1 });
    return { granted: true, source: "NO_FILL_FREE_FALLBACK" };
  }

  function requestRewardedVideo() {
    if (!REWARDED_AD_UNIT_ID || !hostWx.createRewardedVideoAd) {
      return Promise.resolve(consumeDailyFreeFallback());
    }
    if (!rewardedAdSingleton) {
      rewardedAdSingleton = hostWx.createRewardedVideoAd({ adUnitId: REWARDED_AD_UNIT_ID });
    }
    var ad = rewardedAdSingleton;
    return new Promise(function (resolve) {
      var onClose = function (res) {
        cleanup();
        resolve(res && res.isEnded ? { granted: true, source: "COMPLETED" } : { granted: false, reason: "USER_CLOSED_EARLY" });
      };
      var onError = function () { cleanup(); resolve(consumeDailyFreeFallback()); };
      var cleanup = function () { ad.offClose(onClose); ad.offError(onError); };
      ad.onClose(onClose);
      ad.onError(onError);
      ad.show().catch(function () { ad.load().then(function () { return ad.show(); }).catch(onError); });
    });
  }

  var subpackagesLoaded = false;
  function preloadSubpackages() {
    if (subpackagesLoaded) return;
    if (hostWx.loadSubpackage) {
      hostWx.loadSubpackage({
        name: "theme-act2",
        success: function () {
          if (gScope.__WCO_ACT2_LEVELS__ && ALL_LEVELS.length <= 3) {
            ALL_LEVELS = BOOT_LEVELS.concat(gScope.__WCO_ACT2_LEVELS__);
          }
          subpackagesLoaded = true;
        },
        fail: function () {}
      });
      hostWx.loadSubpackage({ name: "audio-dialect", success: function () {}, fail: function () {} });
    }
  }

  try {
    if (hostWx.showShareMenu) hostWx.showShareMenu({ withShareTicket: true, menus: ["shareAppMessage", "shareTimeline"] });
    if (hostWx.onShareAppMessage) {
      hostWx.onShareAppMessage(function () { return { title: "点亮色箭头凑齐三个，帮我把这张办公桌清空下班！" }; });
    }
  } catch (_e) {}

  var canvas = hostWx.createCanvas();
  var ctx = canvas.getContext("2d");
  var BOARD_BOUNDS = { width: 560, height: 640 };

  var compendium = new CompendiumMachine(COMPENDIUM_CONFIG, saveData.clearedTripletsByItem);
  var gestureCtrl = new BoardGestureController();
  var visualPool = new NodePoolManager();
  visualPool.warmup([
    {
      poolKey: "flight",
      initialCount: 24,
      factory: function () {
        return {
          poolKey: "flight", active: false, tileId: "", itemType: "coffee_cup",
          fromX: 0, fromY: 0, targetSlotIndex: 0, elapsedMs: 0, committed: false,
          resetState: function () { this.tileId = ""; this.elapsedMs = 0; this.committed = false; }
        };
      }
    },
    {
      poolKey: "particle",
      initialCount: 120,
      factory: function () {
        return {
          poolKey: "particle", active: false, x: 0, y: 0, vx: 0, vy: 0,
          color: "#F5BD1F", size: 5, lifeMs: 0, maxLifeMs: 420,
          resetState: function () { this.lifeMs = 0; }
        };
      }
    }
  ]);

  var activeFlights = [];
  var activeParticles = [];
  var uiHitRegions = [];

  var currentLevelIdx = 0;
  var currentSeed = 10007;
  var session = null;
  var solutionHintIds = [];
  var highlightedHintTileId = null;
  var hintExpireMs = 0;

  var activeModal = null;
  var compendiumPage = 0;
  var pressedState = { activeTileId: null, activeItemType: null, scale: 1, showDirectionArrow: false, cancelledByDragOut: false, isDock: false, dockHit: null };
  var blockedAnim = { tileId: null, check: null, startMs: 0 };
  var trayShiftAnim = { fromIndex: -1, startMs: 0 };
  var fingerGuideDismissed = false;

  var freeUndoLeft = 1;
  var freeShuffleLeft = 1;
  var extraSlotUsed = false;
  var comboCount = 0;
  var lastMatchMs = 0;
  var toastMsg = "";
  var toastExpireMs = 0;
  var lastUnlockedItemId = "coffee_cup";

  var layout = {
    winW: 390, winH: 844, dpr: 2,
    stageLeft: 0, stageW: 390,
    topRowY: 50, topRowH: 34, topMaxRightX: 282,
    progY: 94, boardTop: 132, boardBottom: 636,
    boardScale: 0.6, boardOffsetX: 20, boardOffsetY: 135,
    dockY: 644, trayY: 696, trayH: 68, trayX: 12, trayW: 366, slotSize: 44, slotGap: 5,
    propsY: 774, propsH: 50
  };

  function showToast(text, nowMs) {
    toastMsg = text;
    toastExpireMs = (nowMs || Date.now()) + 1600;
  }

  function recomputeViewportLayout() {
    var info = hostWx.getWindowInfo ? hostWx.getWindowInfo() : hostWx.getSystemInfoSync();
    var winW = Math.max(320, info.windowWidth || 390);
    var winH = Math.max(568, info.windowHeight || 844);
    var dpr = Math.min(info.pixelRatio || 2, 3);

    canvas.width = Math.floor(winW * dpr);
    canvas.height = Math.floor(winH * dpr);

    var isWide = winW / winH > 9 / 16 + 0.05;
    var stageW = isWide ? Math.round(winH * (9 / 16)) : winW;
    var stageLeft = Math.round((winW - stageW) / 2);

    var safeArea = info.safeArea || { left: 0, top: 44, right: winW, bottom: winH - 24 };
    var capsule = hostWx.getMenuButtonBoundingClientRect
      ? hostWx.getMenuButtonBoundingClientRect()
      : { left: winW - 97, top: 48, width: 87, height: 32, right: winW - 10, bottom: 80 };

    var topRowY = Math.max(safeArea.top + 4, capsule.top);
    var topRowH = Math.max(32, capsule.height || 32);
    var topMaxRightX = isWide
      ? stageLeft + stageW - 12
      : Math.min(stageLeft + stageW - 12, capsule.left - 8);

    var safeBottom = Math.min(winH, safeArea.bottom || (winH - 16));
    var propsH = 52;
    var propsY = safeBottom - 12 - propsH;
    var trayH = 68;
    var trayY = propsY - 10 - trayH;
    var dockY = trayY - 50;
    var progY = topRowY + topRowH + 10;

    var boardTop = progY + 34;
    var boardBottom = dockY - 6;
    var availBoardH = Math.max(180, boardBottom - boardTop);
    var availBoardW = stageW - 32;

    var minBX = 0, maxBX = BOARD_BOUNDS.width, minBY = 0, maxBY = BOARD_BOUNDS.height;
    if (session && session.getActiveTiles().length > 0) {
      var at = session.getActiveTiles();
      minBX = Math.min.apply(null, at.map(function (t) { return t.x; }));
      maxBX = Math.max.apply(null, at.map(function (t) { return t.x + t.width; }));
      minBY = Math.min.apply(null, at.map(function (t) { return t.y; }));
      maxBY = Math.max.apply(null, at.map(function (t) { return t.y + t.height; }));
    }
    var spanW = Math.max(270, maxBX - minBX + 44);
    var spanH = Math.max(270, maxBY - minBY + 44);
    var scale = Math.min(availBoardW / spanW, availBoardH / spanH, 0.94);

    var centerX = (minBX + maxBX) / 2;
    var centerY = (minBY + maxBY) / 2;
    var boardOffsetX = Math.round(stageLeft + stageW / 2 - centerX * scale);
    var boardOffsetY = Math.round(boardTop + availBoardH / 2 - centerY * scale);

    var cap = session ? session.getTrayCapacity() : 7;
    var trayX = stageLeft + 12;
    var trayW = stageW - 24;
    var slotGap = 5;
    var slotSize = Math.min(46, Math.floor((trayW - 20 - slotGap * (cap - 1)) / cap));

    layout = {
      winW: winW, winH: winH, dpr: dpr, isWide: isWide,
      stageLeft: stageLeft, stageW: stageW,
      topRowY: topRowY, topRowH: topRowH, topMaxRightX: topMaxRightX,
      progY: progY, boardTop: boardTop, boardBottom: boardBottom,
      boardScale: scale, boardOffsetX: boardOffsetX, boardOffsetY: boardOffsetY,
      dockY: dockY, trayY: trayY, trayH: trayH, trayX: trayX, trayW: trayW,
      slotSize: slotSize, slotGap: slotGap,
      propsY: propsY, propsH: propsH
    };
  }

  function clearPools() {
    while (activeFlights.length > 0) visualPool.release(activeFlights.pop());
    while (activeParticles.length > 0) visualPool.release(activeParticles.pop());
  }

  function startLevel(idx) {
    preloadSubpackages();
    clearPools();
    currentLevelIdx = Math.max(0, Math.min(ALL_LEVELS.length - 1, idx));
    var cfg = ALL_LEVELS[currentLevelIdx];
    currentSeed = (cfg.baseSeed ^ 0x5f3759df) >>> 0;

    var built = buildDeterministicBoard({ config: cfg, seed: currentSeed, bounds: BOARD_BOUNDS });
    solutionHintIds = built.guaranteedSolutionOrder.slice();

    session = new GameSession({
      config: cfg,
      seed: currentSeed,
      bounds: BOARD_BOUNDS,
      priorCumulativeActiveMs: saveData.cumulativeActiveMs
    });

    activeModal = null;
    freeUndoLeft = 1;
    freeShuffleLeft = 1;
    extraSlotUsed = false;
    comboCount = 0;
    highlightedHintTileId = null;
    pressedState = { activeTileId: null, activeItemType: null, scale: 1, showDirectionArrow: false, cancelledByDragOut: false, isDock: false, dockHit: null };
    blockedAnim = { tileId: null, check: null, startMs: 0 };
    fingerGuideDismissed = false;
    recomputeViewportLayout();
  }

  function boardToScreen(bx, by) {
    return { x: layout.boardOffsetX + bx * layout.boardScale, y: layout.boardOffsetY + by * layout.boardScale };
  }

  function screenToBoard(sx, sy) {
    return { x: (sx - layout.boardOffsetX) / layout.boardScale, y: (sy - layout.boardOffsetY) / layout.boardScale };
  }

  function getTraySlotCenter(slotIdx) {
    var cap = session ? session.getTrayCapacity() : 7;
    var totalW = cap * layout.slotSize + (cap - 1) * layout.slotGap;
    var startX = layout.trayX + (layout.trayW - totalW) / 2;
    return {
      x: startX + slotIdx * (layout.slotSize + layout.slotGap) + layout.slotSize / 2,
      y: layout.trayY + layout.trayH / 2 - 1
    };
  }

  function getDockSlotRect(dockIdx, total) {
    var size = 44;
    var gap = 8;
    var totalW = total * size + Math.max(0, total - 1) * gap;
    var startX = layout.stageLeft + (layout.stageW - totalW) / 2;
    return { x: startX + dockIdx * (size + gap), y: layout.dockY + 2, width: size, height: size };
  }

  function pickBoardOrDockTile(sx, sy) {
    if (!session) return null;
    var docked = session.getHoldingDock();
    for (var d = 0; d < docked.length; d++) {
      var dr = getDockSlotRect(d, docked.length);
      if (sx >= dr.x && sx <= dr.x + dr.width && sy >= dr.y && sy <= dr.y + dr.height) {
        return { tile: docked[d], isDock: true, screenRect: dr };
      }
    }
    if (sy < layout.boardTop - 16 || sy > layout.trayY - 4) return null;

    var bPt = screenToBoard(sx, sy);
    var minHit = Math.max(44 / layout.boardScale, 44);
    var tiles = session.getActiveTiles().slice().sort(function (a, b) { return b.layer - a.layer; });
    for (var i = 0; i < tiles.length; i++) {
      var t = tiles[i];
      if (bPt.x >= t.x && bPt.x <= t.x + t.width && bPt.y >= t.y && bPt.y <= t.y + t.height) {
        return { tile: t, isDock: false };
      }
    }
    for (var j = 0; j < tiles.length; j++) {
      var t2 = tiles[j];
      var w = Math.max(minHit, t2.width);
      var h = Math.max(minHit, t2.height);
      var hx = t2.x - (w - t2.width) / 2;
      var hy = t2.y - (h - t2.height) / 2;
      if (bPt.x >= hx && bPt.x <= hx + w && bPt.y >= hy && bPt.y <= hy + h) {
        return { tile: t2, isDock: false };
      }
    }
    return null;
  }

  function spawnParticles(cx, cy, color) {
    for (var i = 0; i < 16; i++) {
      if (visualPool.getActiveCount() >= 195) break;
      try {
        var p = visualPool.acquire("particle");
        var ang = (Math.PI * 2 * i) / 16;
        var spd = 1.8 + (i % 3) * 1.2;
        p.x = cx; p.y = cy;
        p.vx = Math.cos(ang) * spd;
        p.vy = Math.sin(ang) * spd - 1.3;
        p.color = i % 3 === 0 ? "#FFFBEB" : color;
        p.size = i % 2 === 0 ? 5.5 : 3.8;
        p.lifeMs = 0;
        p.maxLifeMs = 390;
        activeParticles.push(p);
      } catch (_e) { break; }
    }
  }

  function commitTileTap(hitInfo, nowMs) {
    if (!session || session.getPhase() !== "PLAYING") return;
    var tile = hitInfo.tile;
    var startPos = hitInfo.isDock
      ? { x: hitInfo.screenRect.x + hitInfo.screenRect.width / 2, y: hitInfo.screenRect.y + hitInfo.screenRect.height / 2 }
      : boardToScreen(tile.x + tile.width / 2, tile.y + tile.height / 2);

    var res = session.tapTile(tile.id);
    if (!res.accepted) {
      playCue("blocked_thud", 0);
      vibrateLight(nowMs);
      blockedAnim = { tileId: tile.id, check: res.slideCheck, startMs: nowMs };
      if (res.slideCheck.reason === "OCCLUDED_UPPER") {
        showToast("被上面的物件压住啦，先点带亮色箭头的方块", nowMs);
      } else if (res.slideCheck.reason === "BLOCKED_RAY") {
        showToast("出口被挡住啦，先移开前面闪烁的物件", nowMs);
      } else {
        showToast("木盒满啦，用下方道具腾个位置吧", nowMs);
      }
      return;
    }

    playCue("slide_whoosh", comboCount);
    vibrateLight(nowMs);
    if (highlightedHintTileId === tile.id) highlightedHintTileId = null;
    if (res.shiftedFromIndex >= 0) {
      trayShiftAnim = { fromIndex: res.shiftedFromIndex, startMs: nowMs };
    }

    var nx = 0, ny = 0;
    if (!hitInfo.isDock) {
      if (tile.direction === "UP") ny = -18;
      if (tile.direction === "DOWN") ny = 18;
      if (tile.direction === "LEFT") nx = -18;
      if (tile.direction === "RIGHT") nx = 18;
    }
    var fl = visualPool.acquire("flight");
    fl.tileId = tile.id;
    fl.itemType = tile.itemType;
    fl.fromX = startPos.x + nx;
    fl.fromY = startPos.y + ny;
    fl.targetSlotIndex = res.targetSlotIndex;
    fl.elapsedMs = 0;
    fl.committed = false;
    activeFlights.push(fl);
  }

  function handleUiAction(actionId, nowMs) {
    var cfg = ALL_LEVELS[currentLevelIdx];
    if (actionId === "OPEN_LEVELS") {
      preloadSubpackages();
      activeModal = "LEVELS";
    } else if (actionId === "OPEN_COMPENDIUM") {
      compendiumPage = 0;
      activeModal = "COMPENDIUM";
    } else if (actionId === "OPEN_INTRO") {
      activeModal = "INTRO";
    } else if (actionId === "CLOSE_INTRO") {
      activeModal = null;
    } else if (actionId === "TOGGLE_HIDE_INTRO") {
      persistSave({ hideIntroOnBoot: !saveData.hideIntroOnBoot });
    } else if (actionId === "TOGGLE_SOUND") {
      persistSave({ soundEnabled: !saveData.soundEnabled });
      showToast(saveData.soundEnabled ? "已开启原木音效" : "已切换安静模式", nowMs);
    } else if (actionId === "RESTART_LEVEL") {
      startLevel(currentLevelIdx);
      showToast("桌面重新摆好啦", nowMs);
    } else if (actionId === "CLOSE_MODAL") {
      if (activeModal === "CRISIS") {
        session.abandonSession();
        startLevel(currentLevelIdx);
      } else {
        activeModal = null;
      }
    } else if (actionId === "ABANDON_RESTART") {
      session.abandonSession();
      startLevel(currentLevelIdx);
    } else if (actionId === "CONFIRM_REVIVE") {
      if (cfg.adProtected) {
        session.applyRevive("COMPLETED");
        activeModal = null;
        showToast("前 3 件已移到暂存盘，继续加油！", nowMs);
      } else {
        requestRewardedVideo().then(function (ad) {
          if (ad.granted) {
            session.applyRevive(ad.source);
            activeModal = null;
            showToast("前 3 件已移到暂存盘，冲刺清空！", Date.now());
          } else {
            showToast("今日免费救援已用完，重新挑战试试吧", Date.now());
          }
        });
      }
    } else if (actionId === "NEXT_LEVEL") {
      if (currentLevelIdx + 1 < ALL_LEVELS.length) startLevel(currentLevelIdx + 1);
      else startLevel(0);
    } else if (actionId.indexOf("PICK_LEVEL_") === 0) {
      startLevel(parseInt(actionId.replace("PICK_LEVEL_", ""), 10));
    } else if (actionId === "COMP_PREV") {
      compendiumPage = Math.max(0, compendiumPage - 1);
    } else if (actionId === "COMP_NEXT") {
      compendiumPage = Math.min(1, compendiumPage + 1);
    } else if (actionId === "PROP_UNDO") {
      if (!session || session.getPhase() !== "PLAYING") return;
      var landed = session.getTraySlots().filter(function (s) { return !s.inFlight; });
      if (landed.length === 0) { showToast("收纳盒里还没有物件哦", nowMs); return; }
      if (freeUndoLeft > 0 || cfg.adProtected) {
        if (freeUndoLeft > 0) freeUndoLeft--;
        session.applyUndo();
        showToast("已放回桌面原位", nowMs);
      } else {
        requestRewardedVideo().then(function (ad) {
          if (ad.granted) { session.applyUndo(); showToast("已放回桌面原位", Date.now()); }
          else showToast("今日免费次数已用完", Date.now());
        });
      }
    } else if (actionId === "PROP_SHUFFLE") {
      if (!session || session.getPhase() !== "PLAYING") return;
      if (freeShuffleLeft > 0 || cfg.adProtected) {
        if (freeShuffleLeft > 0) freeShuffleLeft--;
        session.applyShuffle();
        showToast("桌面小物已重新洗牌配对", nowMs);
      } else {
        requestRewardedVideo().then(function (ad) {
          if (ad.granted) { session.applyShuffle(); showToast("桌面小物已重新洗牌", Date.now()); }
          else showToast("今日免费次数已用完", Date.now());
        });
      }
    } else if (actionId === "PROP_EXTRA") {
      if (!session || extraSlotUsed) { showToast("收纳盒已扩充到最大 8 格啦", nowMs); return; }
      if (cfg.adProtected) {
        extraSlotUsed = session.applyExtraSlot("COMPLETED");
        recomputeViewportLayout();
        showToast("木盒已扩充到 8 格！", nowMs);
      } else {
        requestRewardedVideo().then(function (ad) {
          if (ad.granted) {
            extraSlotUsed = session.applyExtraSlot(ad.source);
            recomputeViewportLayout();
            showToast("木盒已扩充到 8 格！", Date.now());
          } else showToast("今日免费次数已用完", Date.now());
        });
      }
    } else if (actionId === "PROP_HINT") {
      if (!session || session.getPhase() !== "PLAYING") return;
      var slidable = listSlidableTiles(session.getActiveTiles(), BOARD_BOUNDS);
      var tc = new Map();
      session.getTraySlots().forEach(function (s) { tc.set(s.itemType, (tc.get(s.itemType) || 0) + 1); });
      var best = slidable.find(function (t) { return (tc.get(t.itemType) || 0) === 2; }) ||
                 slidable.find(function (t) { return (tc.get(t.itemType) || 0) === 1; });
      if (!best) {
        var activeSet = new Set(session.getActiveTiles().map(function (t) { return t.id; }));
        for (var k = 0; k < solutionHintIds.length; k++) {
          var sid = solutionHintIds[k];
          if (activeSet.has(sid) && session.previewTile(sid).canSlide) {
            best = session.getActiveTiles().find(function (t) { return t.id === sid; });
            break;
          }
        }
      }
      if (!best && slidable.length > 0) best = slidable[0];
      if (best) {
        highlightedHintTileId = best.id;
        hintExpireMs = nowMs + 2400;
        showToast("试试点金框闪亮的这一件", nowMs);
      }
    }
  }

  var pressedUiAction = null;
  function findUiRegion(x, y) {
    for (var i = uiHitRegions.length - 1; i >= 0; i--) {
      var r = uiHitRegions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
    }
    return null;
  }

  hostWx.onTouchStart(function (res) {
    ensureAudioCtx();
    var touch = (res.touches && res.touches[0]) || (res.changedTouches && res.changedTouches[0]);
    if (!touch) return;
    var tx = touch.clientX !== undefined ? touch.clientX : touch.pageX;
    var ty = touch.clientY !== undefined ? touch.clientY : touch.pageY;

    var uiHit = findUiRegion(tx, ty);
    if (uiHit) {
      pressedUiAction = uiHit.id;
      playCue("tap_preview", 0);
      return;
    }
    if (activeModal === "INTRO") {
      pressedUiAction = "CLOSE_INTRO";
      return;
    }
    if (activeModal) return;

    var hit = pickBoardOrDockTile(tx, ty);
    if (!hit) return;
    fingerGuideDismissed = true;
    playCue("tap_preview", 0);

    if (hit.isDock) {
      pressedState = { activeTileId: hit.tile.id, activeItemType: hit.tile.itemType, scale: 1.12, showDirectionArrow: false, cancelledByDragOut: false, isDock: true, dockHit: hit };
    } else {
      var bPt = screenToBoard(tx, ty);
      gestureCtrl.onPointerDown(hit.tile);
      gestureCtrl.onPointerMove(bPt.x, bPt.y);
      pressedState = { activeTileId: hit.tile.id, activeItemType: hit.tile.itemType, scale: 1.12, showDirectionArrow: true, cancelledByDragOut: false, isDock: false, dockHit: null };
    }
  });

  hostWx.onTouchMove(function (res) {
    if (!pressedState.activeTileId || pressedState.isDock || !session) return;
    var touch = (res.touches && res.touches[0]) || (res.changedTouches && res.changedTouches[0]);
    if (!touch) return;
    var tx = touch.clientX !== undefined ? touch.clientX : touch.pageX;
    var ty = touch.clientY !== undefined ? touch.clientY : touch.pageY;

    var tile = session.getActiveTiles().find(function (t) { return t.id === pressedState.activeTileId; });
    if (!tile) return;
    var sp = boardToScreen(tile.x, tile.y);
    var sw = Math.max(44, tile.width * layout.boardScale);
    var sh = Math.max(44, tile.height * layout.boardScale);
    var dx = Math.max(sp.x - tx, 0, tx - (sp.x + sw));
    var dy = Math.max(sp.y - ty, 0, ty - (sp.y + sh));
    if (Math.hypot(dx, dy) > 24 && !pressedState.cancelledByDragOut) {
      pressedState.cancelledByDragOut = true;
      pressedState.scale = 1;
      pressedState.showDirectionArrow = false;
      showToast("已取消选中", Date.now());
    }
  });

  hostWx.onTouchEnd(function (res) {
    var nowMs = Date.now();
    var touch = (res.changedTouches && res.changedTouches[0]) || (res.touches && res.touches[0]);
    if (pressedUiAction) {
      var act = pressedUiAction;
      pressedUiAction = null;
      if (touch) {
        var tx = touch.clientX !== undefined ? touch.clientX : touch.pageX;
        var ty = touch.clientY !== undefined ? touch.clientY : touch.pageY;
        var endHit = findUiRegion(tx, ty);
        if ((endHit && endHit.id === act) || (!endHit && act === "CLOSE_INTRO" && activeModal === "INTRO")) {
          vibrateLight(nowMs);
          handleUiAction(act, nowMs);
        }
      }
      return;
    }

    if (!pressedState.activeTileId && !pressedState.cancelledByDragOut) return;
    if (!pressedState.cancelledByDragOut && session) {
      if (pressedState.isDock && pressedState.dockHit) {
        commitTileTap(pressedState.dockHit, nowMs);
      } else {
        var t = session.getActiveTiles().find(function (item) { return item.id === pressedState.activeTileId; });
        if (t) commitTileTap({ tile: t, isDock: false }, nowMs);
      }
    }
    gestureCtrl.onPointerUp();
    pressedState = { activeTileId: null, activeItemType: null, scale: 1, showDirectionArrow: false, cancelledByDragOut: false, isDock: false, dockHit: null };
  });

  if (hostWx.onTouchCancel) {
    hostWx.onTouchCancel(function () {
      pressedUiAction = null;
      gestureCtrl.onPointerUp();
      pressedState = { activeTileId: null, activeItemType: null, scale: 1, showDirectionArrow: false, cancelledByDragOut: false, isDock: false, dockHit: null };
    });
  }
  if (hostWx.onWindowResize) hostWx.onWindowResize(function () { recomputeViewportLayout(); });

  // ===========================================================================
  // 手工木质文具 & 珐琅潮玩方块绘制引擎
  // ===========================================================================
  function roundRect(c, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }

  function registerUiBtn(id, x, y, w, h) {
    uiHitRegions.push({ id: id, x: x, y: y, w: w, h: h });
  }

  function drawWoodPlaqueBtn(c, id, x, y, w, h, label, styleKind) {
    var isDarkWood = styleKind === "walnut";
    var isJade = styleKind === "jade";
    var lip = 3.5;

    roundRect(c, x, y + lip, w, h, 12);
    c.fillStyle = isJade ? "#0F6B3E" : (isDarkWood ? "#2E1D12" : "#C4AD92");
    c.fill();

    roundRect(c, x, y, w, h, 12);
    var grad = c.createLinearGradient(x, y, x, y + h);
    if (isJade) {
      grad.addColorStop(0, "#24B46B");
      grad.addColorStop(1, "#15884E");
    } else if (isDarkWood) {
      grad.addColorStop(0, "#5C3D28");
      grad.addColorStop(1, "#452C1B");
    } else {
      grad.addColorStop(0, "#FFFDF9");
      grad.addColorStop(1, "#F2E6D5");
    }
    c.fillStyle = grad;
    c.fill();

    c.lineWidth = 1.2;
    c.strokeStyle = isJade ? "#6EE7B7" : (isDarkWood ? "#7C553B" : "#D6C1A7");
    c.stroke();

    c.fillStyle = isJade || isDarkWood ? "#FFF9F0" : "#4A3222";
    c.font = "bold 12px -apple-system, 'PingFang SC', sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(label, x + w / 2, y + h / 2 + 0.5);
    registerUiBtn(id, x, y, w, h + lip);
  }

  function drawItemSprite(c, itemType, x, y, w, h) {
    var vis = ITEM_VISUALS[itemType] || ITEM_VISUALS.coffee_cup;
    if (atlasReady && atlasImg) {
      c.drawImage(atlasImg, vis.col * 160, vis.row * 160, 160, 160, x, y, w, h);
    } else {
      var meta = COMPENDIUM_MAP.get(itemType) || COMPENDIUM_CONFIG[0];
      c.font = Math.round(Math.min(w, h) * 0.62) + "px 'Apple Color Emoji',sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(meta.iconGlyph, x + w / 2, y + h / 2 + 1);
    }
  }

  // 核心出口边缘方向标：仅可滑出方块亮起鲜艳纯白描边彩色箭头，受阻方块为暗灰凹印小标
  function drawExitEdgeArrow(c, dir, x, y, w, h, vis, canSlide, matchReadyPulse) {
    var cx = x + w / 2;
    var cy = y + h / 2;
    var isHoriz = dir === "LEFT" || dir === "RIGHT";

    if (!canSlide) {
      // 同层受阻：低调半透明灰槽小箭头，绝不抢夺视线
      var gx = cx, gy = cy;
      if (dir === "UP") gy = y + 7;
      if (dir === "DOWN") gy = y + h - 7;
      if (dir === "LEFT") gx = x + 7;
      if (dir === "RIGHT") gx = x + w - 7;

      c.save();
      c.fillStyle = "rgba(71, 85, 105, 0.36)";
      c.beginPath();
      c.arc(gx, gy, 5.5, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = "rgba(255, 255, 255, 0.65)";
      c.lineWidth = 1.4;
      c.lineCap = "round";
      c.beginPath();
      var s = 2.4;
      if (dir === "UP") { c.moveTo(gx - s, gy + 1); c.lineTo(gx, gy - s); c.lineTo(gx + s, gy + 1); }
      else if (dir === "DOWN") { c.moveTo(gx - s, gy - 1); c.lineTo(gx, gy + s); c.lineTo(gx + s, gy - 1); }
      else if (dir === "LEFT") { c.moveTo(gx + 1, gy - s); c.lineTo(gx - s, gy); c.lineTo(gx + 1, gy + s); }
      else { c.moveTo(gx - 1, gy - s); c.lineTo(gx + s, gy); c.lineTo(gx - 1, gy + s); }
      c.stroke();
      c.restore();
      return;
    }

    // 当前可滑出！在滑出边缘绘制高饱和突出式亮色箭头胶囊 + 纯白描边
    var pillW = isHoriz ? 18 : 27;
    var pillH = isHoriz ? 27 : 18;
    var px = cx - pillW / 2;
    var py = cy - pillH / 2;
    if (dir === "UP") py = y - 6;
    if (dir === "DOWN") py = y + h - pillH + 6;
    if (dir === "LEFT") px = x - 6;
    if (dir === "RIGHT") px = x + w - pillW + 6;

    c.save();
    roundRect(c, px, py + 1.5, pillW, pillH, 7);
    c.fillStyle = "rgba(25, 15, 8, 0.28)";
    c.fill();

    roundRect(c, px, py, pillW, pillH, 7);
    c.fillStyle = matchReadyPulse ? "#F59E0B" : vis.faceBot;
    c.fill();
    c.lineWidth = 2.1;
    c.strokeStyle = "#FFFFFF";
    c.stroke();

    // 醒目纯白粗箭头
    var ax = px + pillW / 2;
    var ay = py + pillH / 2;
    var a = 4.3;
    c.strokeStyle = "#FFFFFF";
    c.lineWidth = 2.3;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    if (dir === "UP") {
      c.moveTo(ax, ay + a); c.lineTo(ax, ay - a);
      c.moveTo(ax - a * 0.85, ay - 0.3); c.lineTo(ax, ay - a); c.lineTo(ax + a * 0.85, ay - 0.3);
    } else if (dir === "DOWN") {
      c.moveTo(ax, ay - a); c.lineTo(ax, ay + a);
      c.moveTo(ax - a * 0.85, ay + 0.3); c.lineTo(ax, ay + a); c.lineTo(ax + a * 0.85, ay + 0.3);
    } else if (dir === "LEFT") {
      c.moveTo(ax + a, ay); c.lineTo(ax - a, ay);
      c.moveTo(ax - 0.3, ay - a * 0.85); c.lineTo(ax - a, ay); c.lineTo(ax - 0.3, ay + a * 0.85);
    } else {
      c.moveTo(ax - a, ay); c.lineTo(ax + a, ay);
      c.moveTo(ax + 0.3, ay - a * 0.85); c.lineTo(ax + a, ay); c.lineTo(ax + 0.3, ay + a * 0.85);
    }
    c.stroke();
    c.restore();
  }

  function drawEnamelTile(c, itemType, x, y, w, h, opts) {
    var vis = ITEM_VISUALS[itemType] || ITEM_VISUALS.coffee_cup;
    var bevel = opts.bevel !== undefined ? opts.bevel : 6;
    var rad = Math.max(9, Math.min(w, h) * 0.22);
    var upperOcc = Boolean(opts.occluded);
    var rayBlocked = !upperOcc && opts.direction && !opts.canSlide;

    // 1. 3D 珐琅立体底座厚度层
    roundRect(c, x, y + bevel, w, h, rad);
    c.fillStyle = vis.side;
    c.fill();

    // 2. 高饱和度彩色珐琅主框（一眼区分红/黄/蓝/绿/紫/橙！）
    roundRect(c, x, y, w, h, rad);
    var faceGrad = c.createLinearGradient(x, y, x, y + h);
    faceGrad.addColorStop(0, vis.faceTop);
    faceGrad.addColorStop(1, vis.faceBot);
    c.fillStyle = faceGrad;
    c.fill();

    // 顶部珐琅高光细边
    c.lineWidth = 1.2;
    c.strokeStyle = "rgba(255, 255, 255, 0.55)";
    c.stroke();

    // 3. 温润奶白陶瓷内衬软垫（让中央 3D 潮玩插画 100% 锐利突出）
    var inset = Math.max(4.5, Math.min(w, h) * 0.125);
    var innerW = w - inset * 2;
    var innerH = h - inset * 2;
    var innerRad = Math.max(6, rad - inset * 0.65);
    roundRect(c, x + inset, y + inset, innerW, innerH, innerRad);
    c.fillStyle = vis.cushion;
    c.fill();

    // 4. 绘制 3D 潮玩实物精灵图
    var padSprite = Math.max(2.5, Math.min(w, h) * 0.08);
    drawItemSprite(c, itemType, x + padSprite, y + padSprite, w - padSprite * 2, h - padSprite * 2);

    // 5. 遮挡/受阻自然阴影层级压暗
    if (upperOcc) {
      roundRect(c, x, y, w, h + bevel, rad);
      c.fillStyle = "rgba(38, 24, 14, 0.46)";
      c.fill();
    } else if (rayBlocked) {
      roundRect(c, x, y, w, h, rad);
      c.fillStyle = "rgba(42, 28, 18, 0.27)";
      c.fill();
    }

    // 6. 配对呼应光环 / 阻挡闪烁框 / 凑齐二缺一金环
    if (opts.highlightColor) {
      roundRect(c, x - 1.5, y - 1.5, w + 3, h + 3, rad + 1.5);
      c.lineWidth = opts.highlightWidth || 3;
      c.strokeStyle = opts.highlightColor;
      c.stroke();
    }

    // 7. 滑出边缘方向箭头（下层被压住时不画箭头，彻底保持画面干净）
    if (opts.direction && !upperOcc) {
      drawExitEdgeArrow(c, opts.direction, x, y, w, h, vis, Boolean(opts.canSlide), Boolean(opts.matchReady));
    }
  }

  function drawIntroBoardModal(c) {
    var cardW = Math.min(346, layout.stageW - 22);
    var cardH = Math.min(502, layout.winH - 44);
    var cardX = layout.stageLeft + (layout.stageW - cardW) / 2;
    var cardY = Math.round((layout.winH - cardH) / 2);

    // 吸收卡片内部空白点击，防止误触发背景关闭
    registerUiBtn("NOOP_CARD_BODY", cardX, cardY, cardW, cardH);

    // 实木夹板立体底托 + 顶部黄铜夹头
    roundRect(c, cardX, cardY + 6, cardW, cardH, 24);
    c.fillStyle = "#4E3220";
    c.fill();

    roundRect(c, cardX, cardY, cardW, cardH, 24);
    c.fillStyle = "#FFFDF8";
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = "#DEC8AE";
    c.stroke();

    // 顶部黄铜文具夹装饰
    var clipW = 76;
    roundRect(c, cardX + (cardW - clipW) / 2, cardY - 7, clipW, 14, 7);
    c.fillStyle = "#C8964B";
    c.fill();
    c.lineWidth = 1.2;
    c.strokeStyle = "#8C5E22";
    c.stroke();

    // 顶部 16:9 阳光微缩工位横幅插画
    var banX = cardX + 12;
    var banY = cardY + 12;
    var banW = cardW - 24;
    var banH = 128;
    c.save();
    roundRect(c, banX, banY, banW, banH, 16);
    c.clip();
    if (introBannerReady && introBannerImg) {
      c.drawImage(introBannerImg, banX, banY, banW, banH);
    } else {
      c.fillStyle = "#9C6B43";
      c.fillRect(banX, banY, banW, banH);
    }
    var banGrad = c.createLinearGradient(0, banY + 48, 0, banY + banH);
    banGrad.addColorStop(0, "rgba(32, 18, 9, 0)");
    banGrad.addColorStop(1, "rgba(32, 18, 9, 0.82)");
    c.fillStyle = banGrad;
    c.fillRect(banX, banY + 48, banW, banH - 48);

    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillStyle = "#FFFDF7";
    c.font = "bold 18px -apple-system, 'PingFang SC', sans-serif";
    c.fillText("工位清个空 · 玩法看板", banX + 14, banY + banH - 31);
    c.fillStyle = "#FDE68A";
    c.font = "bold 11px -apple-system, 'PingFang SC', sans-serif";
    c.fillText("三步收拾清爽桌面，准点打卡下班", banX + 14, banY + banH - 12);
    c.restore();

    // 右上角醒目可关闭按钮（>=38x38pt 触控区，0ms 立即关闭）
    var closeX = banX + banW - 42;
    var closeY = banY + 8;
    roundRect(c, closeX, closeY, 34, 34, 17);
    c.fillStyle = "rgba(255, 253, 248, 0.94)";
    c.fill();
    c.lineWidth = 1.5;
    c.strokeStyle = "#5C3D28";
    c.stroke();
    c.fillStyle = "#3E2718";
    c.font = "bold 15px -apple-system, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("✕", closeX + 17, closeY + 17.5);
    registerUiBtn("CLOSE_INTRO", closeX - 4, closeY - 4, 42, 42);

    // 三张图文并茂的实物图解步骤卡
    var rowX = cardX + 14;
    var rowW = cardW - 28;
    var rowH = 74;
    var startY = banY + banH + 12;

    // --- 步骤 1：先点外圈亮色箭头 ---
    roundRect(c, rowX, startY, rowW, rowH, 14);
    c.fillStyle = "#F7EFE3";
    c.fill();
    c.lineWidth = 1;
    c.strokeStyle = "#E6D5BF";
    c.stroke();

    drawEnamelTile(c, "keycap", rowX + 12, startY + 11, 48, 48, {
      bevel: 4, occluded: false, canSlide: true, direction: "RIGHT"
    });
    c.textAlign = "left";
    c.fillStyle = "#3E2718";
    c.font = "bold 13px -apple-system, 'PingFang SC', sans-serif";
    c.fillText("① 先点带「亮色箭头」的方块", rowX + 76, startY + 25);
    c.fillStyle = "#785840";
    c.font = "11.5px -apple-system, 'PingFang SC', sans-serif";
    c.fillText("外圈亮起白边彩箭头的方块可直接滑出", rowX + 76, startY + 49);

    // --- 步骤 2：凑齐 3 个同色同款消除 ---
    var r2Y = startY + rowH + 8;
    roundRect(c, rowX, r2Y, rowW, rowH, 14);
    c.fillStyle = "#F7EFE3";
    c.fill();
    c.strokeStyle = "#E6D5BF";
    c.stroke();

    for (var k = 0; k < 3; k++) {
      drawEnamelTile(c, "coffee_cup", rowX + 6 + k * 21, r2Y + 25 - (k === 1 ? 4 : 0), 20, 20, {
        bevel: 2.5, occluded: false, highlightColor: "#FDE047", highlightWidth: 1.5
      });
    }
    c.textAlign = "left";
    c.fillStyle = "#3E2718";
    c.font = "bold 13px -apple-system, 'PingFang SC', sans-serif";
    c.fillText("② 凑齐「3 个同色同款」即消除", rowX + 76, r2Y + 25);
    c.fillStyle = "#785840";
    c.font = "11.5px -apple-system, 'PingFang SC', sans-serif";
    c.fillText("滑入底部木盒自动归拢，满 3 个立刻清空", rowX + 76, r2Y + 49);

    // --- 步骤 3：按住看路线 · 木盒限 7 格 ---
    var r3Y = r2Y + rowH + 8;
    roundRect(c, rowX, r3Y, rowW, rowH, 14);
    c.fillStyle = "#F7EFE3";
    c.fill();
    c.strokeStyle = "#E6D5BF";
    c.stroke();

    drawEnamelTile(c, "rubber_duck", rowX + 12, r3Y + 13, 44, 44, {
      bevel: 4, occluded: false, canSlide: true, direction: "UP"
    });
    c.save();
    c.strokeStyle = "#22C55E";
    c.lineWidth = 2.5;
    c.setLineDash([4, 3]);
    c.beginPath(); c.moveTo(rowX + 34, r3Y + 12); c.lineTo(rowX + 34, r3Y + 3); c.stroke();
    c.restore();

    c.textAlign = "left";
    c.fillStyle = "#3E2718";
    c.font = "bold 13px -apple-system, 'PingFang SC', sans-serif";
    c.fillText("③ 按住探路 · 7 格木盒别塞满", rowX + 76, r3Y + 25);
    c.fillStyle = "#785840";
    c.font = "11.5px -apple-system, 'PingFang SC', sans-serif";
    c.fillText("按住预览滑出通道，手指拖出松手可取消", rowX + 76, r3Y + 49);

    // 底部「下次不再自动弹出」开关 + 醒目「开始清工位」主按钮
    var togY = r3Y + rowH + 8;
    c.fillStyle = "#6E503B";
    c.font = "11.5px -apple-system, 'PingFang SC', sans-serif";
    c.textAlign = "center";
    var checkMark = saveData.hideIntroOnBoot ? "☑ " : "☐ ";
    c.fillText(checkMark + "下次启动不再自动弹出（点顶部 ? 可随时查看）", cardX + cardW / 2, togY + 11);
    registerUiBtn("TOGGLE_HIDE_INTRO", rowX, togY - 2, rowW, 26);

    var ctaY = togY + 26;
    drawWoodPlaqueBtn(c, "CLOSE_INTRO", rowX, ctaY, rowW, 44, "开始清工位 →", "jade");
  }

  function drawModalOverlay(c) {
    if (!activeModal || !session) return;
    c.fillStyle = "rgba(28, 19, 12, 0.62)";
    c.fillRect(0, 0, layout.winW, layout.winH);

    if (activeModal === "INTRO") {
      drawIntroBoardModal(c);
      return;
    }

    var cardW = Math.min(342, layout.stageW - 26);
    var cardH = activeModal === "LEVELS" || activeModal === "COMPENDIUM" ? 442 : 286;
    var cardX = layout.stageLeft + (layout.stageW - cardW) / 2;
    var cardY = Math.round((layout.winH - cardH) / 2);

    // 木质相框背板 + 羊皮纸内卡
    roundRect(c, cardX, cardY + 5, cardW, cardH, 24);
    c.fillStyle = "#5C3D28";
    c.fill();

    roundRect(c, cardX, cardY, cardW, cardH, 24);
    c.fillStyle = "#FFFDF8";
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = "#DEC8AE";
    c.stroke();

    var closeX = cardX + cardW - 48;
    var closeY = cardY + 12;
    roundRect(c, closeX, closeY, 36, 36, 18);
    c.fillStyle = "#F3E8D8";
    c.fill();
    c.fillStyle = "#5C3D28";
    c.font = "bold 15px -apple-system, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("✕", closeX + 18, closeY + 18);
    registerUiBtn("CLOSE_MODAL", closeX, closeY, 36, 36);

    var cfg = ALL_LEVELS[currentLevelIdx];
    c.textAlign = "left";
    c.fillStyle = "#3E2718";
    c.font = "bold 18px -apple-system, 'PingFang SC', sans-serif";

    if (activeModal === "CRISIS") {
      var pct = Math.round(session.getProgressRatio() * 100);
      c.fillText("木盒装满啦（已收 " + pct + "%）", cardX + 20, cardY + 32);
      c.fillStyle = "#6E503B";
      c.font = "13px -apple-system, 'PingFang SC', sans-serif";
      c.fillText("桌面马上就清空了！把木盒里前 3 件小物", cardX + 20, cardY + 70);
      c.fillText("挪到上方暂存盘，就能继续收尾下班～", cardX + 20, cardY + 92);

      drawWoodPlaqueBtn(c, "CONFIRM_REVIVE", cardX + 20, cardY + 132, cardW - 40, 48,
        cfg.adProtected ? "免费挪出 3 件继续" : "挪出 3 件继续整理", "jade");
      drawWoodPlaqueBtn(c, "ABANDON_RESTART", cardX + 20, cardY + 198, cardW - 40, 42,
        "重新摆放本关", "cream");
    } else if (activeModal === "WIN") {
      var tele = session.exportTelemetry();
      var sec = Math.max(1, Math.round(tele.elapsedMs / 1000));
      c.fillText("桌面清爽度 100%！", cardX + 20, cardY + 32);
      c.fillStyle = "#6E503B";
      c.font = "13px -apple-system, 'PingFang SC', sans-serif";
      c.fillText("第 " + cfg.levelId + " 关「" + cfg.title + "」耗时 " + sec + " 秒完成", cardX + 20, cardY + 64);

      var sum = compendium.getSummary();
      roundRect(c, cardX + 20, cardY + 88, cardW - 40, 88, 16);
      c.fillStyle = "#F7EFE2";
      c.fill();

      var showcaseId = sum.nearestHookItem ? sum.nearestHookItem.itemId : lastUnlockedItemId;
      drawItemSprite(c, showcaseId, cardX + 28, cardY + 98, 68, 68);

      c.fillStyle = "#4A3222";
      c.font = "bold 13px -apple-system, 'PingFang SC', sans-serif";
      if (sum.nearestHookItem) {
        c.fillText("下一件收藏：" + sum.nearestHookItem.name, cardX + 106, cardY + 120);
        c.fillStyle = "#8C6246";
        c.font = "12px -apple-system, 'PingFang SC', sans-serif";
        c.fillText("再凑齐 " + sum.nearestHookItem.remainingToUnlock + " 组即可收入图鉴", cardX + 106, cardY + 146);
      } else {
        c.fillText("12 件桌面潮玩已全部集齐！", cardX + 106, cardY + 132);
      }

      var nextLabel = currentLevelIdx + 1 < ALL_LEVELS.length
        ? "收拾下一张桌面（第 " + (cfg.levelId + 1) + " 关） →"
        : "全部清空 · 再玩一轮";
      drawWoodPlaqueBtn(c, "NEXT_LEVEL", cardX + 20, cardY + 198, cardW - 40, 48, nextLabel, "jade");
    } else if (activeModal === "LEVELS") {
      c.fillText("选择办公桌关卡", cardX + 20, cardY + 32);
      var cols = 3;
      var cellW = Math.floor((cardW - 40 - 16) / cols);
      var cellH = 50;
      for (var l = 0; l < ALL_LEVELS.length; l++) {
        var row = Math.floor(l / cols);
        var col = l % cols;
        var lx = cardX + 20 + col * (cellW + 8);
        var ly = cardY + 62 + row * (cellH + 8);
        var isCur = l === currentLevelIdx;
        roundRect(c, lx, ly, cellW, cellH, 12);
        c.fillStyle = isCur ? "#24B46B" : "#F7EFE2";
        c.fill();
        c.strokeStyle = isCur ? "#15884E" : "#DEC8AE";
        c.lineWidth = 1.2;
        c.stroke();

        c.fillStyle = isCur ? "#FFFFFF" : "#4A3222";
        c.font = "bold 12px -apple-system, 'PingFang SC', sans-serif";
        c.textAlign = "center";
        c.fillText("第 " + ALL_LEVELS[l].levelId + " 关", lx + cellW / 2, ly + 19);
        c.fillStyle = isCur ? "rgba(255,255,255,0.9)" : "#8C6246";
        c.font = "10px -apple-system, 'PingFang SC', sans-serif";
        c.fillText(ALL_LEVELS[l].title.slice(0, 6), lx + cellW / 2, ly + 36);
        registerUiBtn("PICK_LEVEL_" + l, lx, ly, cellW, cellH);
      }
      drawWoodPlaqueBtn(c, "RESTART_LEVEL", cardX + 20, cardY + cardH - 58, cardW - 40, 40, "重新整理当前关卡", "cream");
    } else if (activeModal === "COMPENDIUM") {
      var cSum = compendium.getSummary();
      c.fillText("桌面潮玩收藏册 (" + cSum.unlockedCount + "/" + cSum.totalCount + ")", cardX + 20, cardY + 32);
      var pageItems = cSum.items.slice(compendiumPage * 6, compendiumPage * 6 + 6);
      var cw = Math.floor((cardW - 40 - 10) / 2);
      var ch = 96;
      for (var m = 0; m < pageItems.length; m++) {
        var pr = pageItems[m];
        var mCfg = COMPENDIUM_MAP.get(pr.itemId);
        var vis = ITEM_VISUALS[pr.itemId] || ITEM_VISUALS.coffee_cup;
        var mr = Math.floor(m / 2);
        var mc = m % 2;
        var mx = cardX + 20 + mc * (cw + 10);
        var my = cardY + 58 + mr * (ch + 8);
        roundRect(c, mx, my, cw, ch, 14);
        c.fillStyle = pr.unlocked ? "#FFF9F0" : "#F5EFE6";
        c.fill();
        c.strokeStyle = pr.unlocked ? vis.faceBot : "#E2D3C1";
        c.lineWidth = pr.unlocked ? 1.8 : 1;
        c.stroke();

        drawItemSprite(c, pr.itemId, mx + 6, my + 12, 48, 48);

        c.textAlign = "left";
        c.fillStyle = "#3E2718";
        c.font = "bold 12px -apple-system, 'PingFang SC', sans-serif";
        c.fillText(mCfg.name, mx + 56, my + 26);
        c.fillStyle = vis.faceBot;
        c.font = "bold 11px -apple-system, sans-serif";
        c.fillText(pr.clearedTriplets + " / " + pr.requiredTriplets + " 组", mx + 56, my + 46);

        c.fillStyle = "#7C5B43";
        c.font = "10px -apple-system, 'PingFang SC', sans-serif";
        c.fillText(pr.unlocked ? mCfg.subtitle : "集齐组数解锁故事", mx + 10, my + 78);
      }
      drawWoodPlaqueBtn(c, "COMP_PREV", cardX + 20, cardY + cardH - 56, 112, 36, "← 上一页", "cream");
      drawWoodPlaqueBtn(c, "COMP_NEXT", cardX + cardW - 132, cardY + cardH - 56, 112, 36, "下一页 →", "cream");
    }
  }

  var lastFrameMs = Date.now();
  var rafFn = typeof requestAnimationFrame === "function"
    ? requestAnimationFrame
    : (canvas.requestAnimationFrame ? canvas.requestAnimationFrame.bind(canvas) : function (cb) { return setTimeout(cb, 16); });

  function mainLoop() {
    var nowMs = Date.now();
    var dt = Math.min(50, Math.max(0, nowMs - lastFrameMs));
    lastFrameMs = nowMs;
    uiHitRegions.length = 0;

    if (session && !activeModal) {
      session.tickElapsed(dt);
      if (session.getPhase() === "PLAYING") saveData.cumulativeActiveMs += dt;
    }

    for (var i = activeFlights.length - 1; i >= 0; i--) {
      var fl = activeFlights[i];
      fl.elapsedMs += dt;
      var dest = getTraySlotCenter(fl.targetSlotIndex);
      var sample = sampleFlightTrajectory({ x: fl.fromX, y: fl.fromY }, dest, fl.elapsedMs);

      if (fl.elapsedMs >= FLIGHT_DURATION_MS && !fl.committed && session) {
        fl.committed = true;
        playCue("tray_land", comboCount);
        var commit = session.completeFlight(fl.tileId);
        if (commit.eliminatedItemType) {
          lastUnlockedItemId = commit.eliminatedItemType;
          comboCount = nowMs - lastMatchMs < 3600 ? comboCount + 1 : 1;
          lastMatchMs = nowMs;
          playCue("match_clear", comboCount);
          var vis = ITEM_VISUALS[commit.eliminatedItemType] || ITEM_VISUALS.coffee_cup;
          spawnParticles(dest.x, dest.y, vis.faceBot);
          var prog = compendium.recordTripletCleared(commit.eliminatedItemType);
          persistSave({ clearedTripletsByItem: compendium.exportCounts() });
          if (prog && prog.unlocked && prog.clearedTriplets === prog.requiredTriplets) {
            showToast("新收藏入手：「" + prog.name + "」！", nowMs);
          } else if (comboCount >= 2) {
            showToast("连消 ×" + comboCount + " · 干脆利落！", nowMs);
          }
        }
        if (session.getPhase() === "WON") {
          playCue("level_win", 0);
          var cfgNow = ALL_LEVELS[currentLevelIdx];
          persistSave({
            highestUnlockedLevel: Math.max(saveData.highestUnlockedLevel, cfgNow.levelId + 1),
            cumulativeActiveMs: saveData.cumulativeActiveMs
          });
          activeModal = "WIN";
        } else if (session.getPhase() === "CRISIS_REVIVE") {
          activeModal = "CRISIS";
        }
      }
      if (sample.completed) visualPool.release(activeFlights.splice(i, 1)[0]);
    }

    for (var pIdx = activeParticles.length - 1; pIdx >= 0; pIdx--) {
      var pt = activeParticles[pIdx];
      pt.lifeMs += dt;
      pt.x += pt.vx;
      pt.y += pt.vy;
      pt.vy += 0.09;
      if (pt.lifeMs >= pt.maxLifeMs) visualPool.release(activeParticles.splice(pIdx, 1)[0]);
    }

    ctx.save();
    ctx.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0);

    // 1. 桌面背景绘制（实木桌面 + 缝线皮垫）
    ctx.fillStyle = "#3A2618";
    ctx.fillRect(0, 0, layout.winW, layout.winH);

    if (deskBgReady && deskBgImg) {
      ctx.drawImage(deskBgImg, layout.stageLeft, 0, layout.stageW, layout.winH);
    } else {
      ctx.fillStyle = "#EADBC8";
      ctx.fillRect(layout.stageLeft, 0, layout.stageW, layout.winH);
    }

    // 2. 顶部实木铭牌栏（避让右上角微信胶囊 >= 8px）
    var cfg = ALL_LEVELS[currentLevelIdx];
    var curX = layout.stageLeft + 12;
    var availTopW = layout.topMaxRightX - curX;
    var sndBtnW = 33;
    var helpBtnW = 33;
    var fixedRightW = sndBtnW + helpBtnW + 15;
    var flexW = Math.max(140, availTopW - fixedRightW);
    var lvlBtnW = Math.min(132, Math.floor(flexW * 0.57));
    var compBtnW = Math.min(82, flexW - lvlBtnW);

    drawWoodPlaqueBtn(ctx, "OPEN_LEVELS", curX, layout.topRowY, lvlBtnW, layout.topRowH,
      "第 " + cfg.levelId + " 关 ▾", "walnut");
    var cSumTop = compendium.getSummary();
    drawWoodPlaqueBtn(ctx, "OPEN_COMPENDIUM", curX + lvlBtnW + 5, layout.topRowY, compBtnW, layout.topRowH,
      "图鉴 " + cSumTop.unlockedCount + "/" + cSumTop.totalCount, "cream");
    drawWoodPlaqueBtn(ctx, "TOGGLE_SOUND", curX + lvlBtnW + compBtnW + 10, layout.topRowY, sndBtnW, layout.topRowH,
      saveData.soundEnabled ? "♪" : "✕", "cream");
    drawWoodPlaqueBtn(ctx, "OPEN_INTRO", curX + lvlBtnW + compBtnW + sndBtnW + 15, layout.topRowY, helpBtnW, layout.topRowH,
      "?", "cream");

    // 3. 皮革缝线收纳进度条（直观显示已收件数 + 重摆按钮）
    var totalCount = cfg.slots.length;
    var ratio = session ? session.getProgressRatio() : 0;
    var clearedCount = Math.round(ratio * totalCount);

    var progX = layout.stageLeft + 12;
    var progW = layout.stageW - 24 - 58;
    roundRect(ctx, progX, layout.progY, progW, 26, 13);
    ctx.fillStyle = "rgba(74, 50, 34, 0.82)";
    ctx.fill();

    var barX = progX + 10;
    var barW = progW - 88;
    roundRect(ctx, barX, layout.progY + 8, barW, 10, 5);
    ctx.fillStyle = "rgba(255, 248, 235, 0.2)";
    ctx.fill();

    if (ratio > 0) {
      roundRect(ctx, barX, layout.progY + 8, Math.max(10, barW * ratio), 10, 5);
      ctx.fillStyle = "#F5BD1F";
      ctx.fill();
    }

    ctx.fillStyle = "#FFF8EB";
    ctx.font = "bold 11px -apple-system, 'PingFang SC', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(clearedCount + " / " + totalCount + " 件", progX + progW - 10, layout.progY + 13.5);

    drawWoodPlaqueBtn(ctx, "RESTART_LEVEL", progX + progW + 6, layout.progY - 1, 52, 26, "重摆", "cream");

    if (session) {
      // 统计木盒中各品类已有数量，用于「二缺一」黄金提示与按下同色呼应
      var trayTypeCounts = new Map();
      var slots = session.getTraySlots();
      for (var tcIdx = 0; tcIdx < slots.length; tcIdx++) {
        var stItem = slots[tcIdx].itemType;
        trayTypeCounts.set(stItem, (trayTypeCounts.get(stItem) || 0) + 1);
      }

      var tiles = session.getActiveTiles().slice().sort(function (a, b) {
        return a.layer - b.layer || a.y - b.y || a.x - b.x;
      });

      var blockerSet = new Set();
      var shakeOffset = 0;
      if (blockedAnim.tileId && blockedAnim.check) {
        var fb = BoardGestureController.computeBlockedFeedback(blockedAnim.check, nowMs - blockedAnim.startMs);
        shakeOffset = fb.offsetPx;
        fb.flashBlockerIds.forEach(function (id) { blockerSet.add(id); });
        if (nowMs - blockedAnim.startMs >= BLOCKER_FLASH_DURATION_MS) {
          blockedAnim = { tileId: null, check: null, startMs: 0 };
        }
      }

      // 盘面柔和接触底影
      ctx.fillStyle = "rgba(42, 24, 12, 0.20)";
      for (var s = 0; s < tiles.length; s++) {
        var st = tiles[s];
        var ssp = boardToScreen(st.x, st.y);
        var ssw = st.width * layout.boardScale;
        var ssh = st.height * layout.boardScale;
        roundRect(ctx, ssp.x + 2, ssp.y + 8 + st.layer * 2, ssw, ssh, Math.max(9, ssw * 0.22));
        ctx.fill();
      }

      var previewTile = null;
      var previewCheck = null;
      var pulseWave = 0.5 + 0.5 * Math.sin(nowMs / 180);

      for (var tIdx = 0; tIdx < tiles.length; tIdx++) {
        var t = tiles[tIdx];
        var chk = session.previewTile(t.id);
        var isUpperOcc = chk.reason === "OCCLUDED_UPPER";
        var isPr = pressedState.activeTileId === t.id && !pressedState.cancelledByDragOut;
        var isSamePairEcho = pressedState.activeItemType === t.itemType && !isPr && !isUpperOcc;
        var isFl = blockerSet.has(t.id);
        var isHn = highlightedHintTileId === t.id && nowMs < hintExpireMs;
        var isMatchReady = chk.canSlide && (trayTypeCounts.get(t.itemType) || 0) === 2;

        var sp = boardToScreen(t.x, t.y);
        var sw = t.width * layout.boardScale;
        var sh = t.height * layout.boardScale;
        var dx = sp.x, dy = sp.y;

        if (blockedAnim.tileId === t.id) {
          if (t.direction === "LEFT" || t.direction === "RIGHT") dx += shakeOffset;
          else dy += shakeOffset;
        }
        if (isPr) {
          var nw = sw * 1.12, nh = sh * 1.12;
          dx -= (nw - sw) / 2; dy -= (nh - sh) / 2;
          sw = nw; sh = nh;
          previewTile = t; previewCheck = chk;
        }

        var hl = null;
        var hlW = 3;
        if (isFl) {
          hl = Math.floor((nowMs - blockedAnim.startMs) / 80) % 2 === 0 ? "#FF3B30" : "#FDE047";
          hlW = 3.5;
        } else if (isPr) {
          hl = chk.canSlide ? "#FFFFFF" : "#FF3B30";
          hlW = 3.5;
        } else if (isHn) {
          hl = "#FDE047";
          hlW = 4;
        } else if (isSamePairEcho) {
          hl = "rgba(255, 255, 255, 0.92)";
          hlW = 2.8;
        } else if (isMatchReady) {
          hl = pulseWave > 0.5 ? "#FDE047" : "#FFFBEB";
          hlW = 2.6;
        }

        drawEnamelTile(ctx, t.itemType, dx, dy, sw, sh, {
          bevel: isUpperOcc ? 4 : 6 + t.layer,
          occluded: isUpperOcc,
          canSlide: chk.canSlide,
          matchReady: isMatchReady,
          direction: t.direction,
          highlightColor: hl,
          highlightWidth: hlW
        });
      }

      // 按下方向滑出走廊轨迹光束
      if (previewTile && previewCheck && pressedState.showDirectionArrow) {
        var psp = boardToScreen(previewTile.x + previewTile.width / 2, previewTile.y + previewTile.height / 2);
        var dist = previewCheck.canSlide ? 96 : Math.max(26, previewCheck.clearancePx * layout.boardScale + 18);
        var ex = psp.x, ey = psp.y;
        if (previewTile.direction === "UP") ey -= dist;
        if (previewTile.direction === "DOWN") ey += dist;
        if (previewTile.direction === "LEFT") ex -= dist;
        if (previewTile.direction === "RIGHT") ex += dist;
        ctx.save();
        ctx.strokeStyle = previewCheck.canSlide ? "#22C55E" : "#EF4444";
        ctx.lineWidth = 4;
        ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.moveTo(psp.x, psp.y); ctx.lineTo(ex, ey); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath(); ctx.arc(ex, ey, 6, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // 第 1 关首步温柔手势光圈（优先指向同色能凑对的可滑出块）
      if (session.isFingerGuideVisible() && !fingerGuideDismissed && !activeModal) {
        var sl = listSlidableTiles(tiles, BOARD_BOUNDS);
        if (sl.length > 0) {
          var gp = boardToScreen(sl[0].x + sl[0].width / 2, sl[0].y + sl[0].height / 2);
          var wv = Math.sin(nowMs / 190);
          ctx.save();
          ctx.strokeStyle = "#FFFFFF";
          ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.arc(gp.x, gp.y, 24 + wv * 4, 0, Math.PI * 2); ctx.stroke();
          ctx.font = "28px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("👆", gp.x + 4, gp.y + 26 + wv * 4);
          ctx.restore();
        }
      }

      // 4. 暂存盘
      var docked = session.getHoldingDock();
      if (docked.length > 0) {
        for (var dIdx = 0; dIdx < docked.length; dIdx++) {
          var dr = getDockSlotRect(dIdx, docked.length);
          drawEnamelTile(ctx, docked[dIdx].itemType, dr.x, dr.y, dr.width, dr.height, { bevel: 4, occluded: false });
        }
      }

      // 5. 榉木雕刻 7+1 格桌面收纳盒
      var cap = session.getTrayCapacity();
      var crisis = slots.length >= cap - 1;

      // 木盒立体前唇阴影
      roundRect(ctx, layout.trayX, layout.trayY + 5, layout.trayW, layout.trayH, 18);
      ctx.fillStyle = "#52341E";
      ctx.fill();

      // 木盒边框主体
      roundRect(ctx, layout.trayX, layout.trayY, layout.trayW, layout.trayH, 18);
      var woodGrad = ctx.createLinearGradient(0, layout.trayY, 0, layout.trayY + layout.trayH);
      woodGrad.addColorStop(0, crisis ? "#D97706" : "#B8895A");
      woodGrad.addColorStop(1, crisis ? "#B45309" : "#8F6139");
      ctx.fillStyle = woodGrad;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = crisis ? "#FDE047" : "#D6AE82";
      ctx.stroke();

      // 内部深色毛毡底衬
      roundRect(ctx, layout.trayX + 6, layout.trayY + 6, layout.trayW - 12, layout.trayH - 12, 13);
      ctx.fillStyle = "#472E1B";
      ctx.fill();

      for (var si = 0; si < cap; si++) {
        var sc = getTraySlotCenter(si);
        var sx = sc.x - layout.slotSize / 2;
        var sy = sc.y - layout.slotSize / 2;

        roundRect(ctx, sx, sy, layout.slotSize, layout.slotSize, 10);
        ctx.fillStyle = "rgba(24, 14, 7, 0.36)";
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(255, 235, 205, 0.14)";
        ctx.stroke();

        var se = slots[si];
        if (se && !se.inFlight) {
          var drawSx = sx;
          if (trayShiftAnim.fromIndex >= 0 && si >= trayShiftAnim.fromIndex) {
            var el = nowMs - trayShiftAnim.startMs;
            if (el < SLOT_SHIFT_DURATION_MS) {
              var prevC = getTraySlotCenter(Math.max(0, si - 1));
              drawSx = sampleSlotShiftOffset(prevC.x - layout.slotSize / 2, sx, el);
            }
          }
          var pairCountInTray = trayTypeCounts.get(se.itemType) || 0;
          drawEnamelTile(ctx, se.itemType, drawSx + 1, sy + 1, layout.slotSize - 2, layout.slotSize - 2, {
            bevel: 3.5,
            occluded: false,
            highlightColor: pairCountInTray >= 2 ? "#FDE047" : null,
            highlightWidth: 2
          });
        } else if (se && se.inFlight) {
          roundRect(ctx, sx + 2, sy + 2, layout.slotSize - 4, layout.slotSize - 4, 9);
          ctx.strokeStyle = "#FDE047";
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      }

      // 6. 飞行中物件与消除火花
      for (var fi = 0; fi < activeFlights.length; fi++) {
        var fObj = activeFlights[fi];
        var fDest = getTraySlotCenter(fObj.targetSlotIndex);
        var fSmp = sampleFlightTrajectory({ x: fObj.fromX, y: fObj.fromY }, fDest, fObj.elapsedMs);
        var fw = (layout.slotSize - 2) * fSmp.scaleX;
        var fh = (layout.slotSize - 2) * fSmp.scaleY;
        drawEnamelTile(ctx, fObj.itemType, fSmp.x - fw / 2, fSmp.y - fh / 2, fw, fh, {
          bevel: 4,
          occluded: false,
          highlightColor: "#FFFFFF",
          highlightWidth: 2.2
        });
      }
      for (var pi = 0; pi < activeParticles.length; pi++) {
        var po = activeParticles[pi];
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - po.lifeMs / po.maxLifeMs);
        ctx.fillStyle = po.color;
        ctx.beginPath(); ctx.arc(po.x, po.y, po.size, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // 7. 底部 4 枚复古 PBT 机械键帽道具按钮
    var propItems = [
      { id: "PROP_UNDO", title: "撤回", badge: freeUndoLeft > 0 ? "1" : "+" },
      { id: "PROP_SHUFFLE", title: "洗牌", badge: freeShuffleLeft > 0 ? "1" : "+" },
      { id: "PROP_EXTRA", title: extraSlotUsed ? "已加格" : "加一格", badge: extraSlotUsed ? "✓" : "+1" },
      { id: "PROP_HINT", title: "找配对", badge: "★" }
    ];
    var pGap = 9;
    var pW = Math.floor((layout.stageW - 24 - pGap * 3) / 4);
    for (var b = 0; b < 4; b++) {
      var bx = layout.stageLeft + 12 + b * (pW + pGap);
      var by = layout.propsY;
      var kh = layout.propsH - 4;

      // 键帽底座
      roundRect(ctx, bx, by + 4, pW, kh, 14);
      ctx.fillStyle = "#B8A287";
      ctx.fill();

      // 键帽顶面
      roundRect(ctx, bx, by, pW, kh, 14);
      var kGrad = ctx.createLinearGradient(bx, by, bx, by + kh);
      kGrad.addColorStop(0, "#FFFDF9");
      kGrad.addColorStop(1, "#EFE3D2");
      ctx.fillStyle = kGrad;
      ctx.fill();
      ctx.strokeStyle = "#D8C4AC";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // 内凹键帽面线
      roundRect(ctx, bx + 4, by + 3, pW - 8, kh - 8, 10);
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = "#4A3222";
      ctx.font = "bold 13px -apple-system, 'PingFang SC', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(propItems[b].title, bx + pW / 2, by + kh / 2 + 1);

      // 右上角朱砂印章角标
      var badgeX = bx + pW - 18;
      var badgeY = by - 3;
      roundRect(ctx, badgeX, badgeY, 20, 16, 8);
      ctx.fillStyle = b === 3 ? "#D97706" : "#C83E2B";
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 10px -apple-system, sans-serif";
      ctx.fillText(propItems[b].badge, badgeX + 10, badgeY + 8.5);

      registerUiBtn(propItems[b].id, bx, by, pW, layout.propsH);
    }

    // 8. 温润木牌轻提示
    if (toastMsg && nowMs < toastExpireMs) {
      ctx.font = "bold 12px -apple-system, 'PingFang SC', sans-serif";
      var tw = Math.min(layout.stageW - 28, ctx.measureText(toastMsg).width + 32);
      var tx0 = layout.stageLeft + (layout.stageW - tw) / 2;
      var ty0 = layout.boardTop + 6;
      roundRect(ctx, tx0, ty0, tw, 30, 15);
      ctx.fillStyle = "rgba(62, 39, 24, 0.92)";
      ctx.fill();
      ctx.strokeStyle = "#D6AE82";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#FFF8EB";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(toastMsg, tx0 + tw / 2, ty0 + 15.5);
    }

    drawModalOverlay(ctx);
    ctx.restore();
    rafFn(mainLoop);
  }

  startLevel(0);
  if (!saveData.hideIntroOnBoot) {
    activeModal = "INTRO";
  }
  rafFn(mainLoop);
})();
