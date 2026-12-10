import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import opentype from "opentype.js";
import type { FontMetricsTable } from "../src/configs/types";

const ASCII_PRINTABLE =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz" +
  " !\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~";

const PUNCTUATION_AND_SYMBOLS = "¥★☆✓✔✕✖×+-·•‹›«»！？，。、：；“”‘’（）【】《》〈〉—…℃％°";

const TEASHOP_SAFETY_VOCAB =
  "零一二三四五六七八九十百千万亿第关章波次步秒分时点天日周月年号级段层格张枚颗杯份盒袋瓶壶碗盘碟勺叉筷" +
  "云朵鸭鸭茶铺办公楼综合店奶油薄荷蜜桃浅枫木等距治愈暖可可果冻微立体小白鸭店长顾客打工鸭吉祥物" +
  "饮料柜奶茶吧矿泉水便当柜甜品柜零食架收银台窗边座位大堂玻璃门电梯绿植小花园天空蓝池塘游泳" +
  "珍珠拿铁鲜柠果茶汽水气泡冰爽海苔饭团厚蛋吐司三明治咖喱饭盒温泉蛋咕噜清冽解渴星星蛋糕奶泡焦糖布丁" +
  "泡芙酥皮爆浆蜂蜜华夫饼格子焦香咔滋薯片芝士曲奇咸甜黄油脆卷一口嘎嘣方糖晶莹甜心徽章纪念" +
  "遮阳棚清凉门头雏菊花箱窗台花香暖灯迎客泳圈庭院戏水珠珠元气露露胖胖肉肉打工人泡泡糖甜汤" +
  "签到任务装修升级上架消消乐全部饮品饭食甜品零食已满级布置使用中解锁撤回洗牌移出新品收下" +
  "每日领奖励完去调制图鉴待选择关卡特调出发设置继续回背景音乐效触感震动简化动效开启关闭" +
  "托盘满啦三张重免费救急次数用调制完成下一完美三星步数目标点亮牌块揭开下层凑出餐七格停来喝" +
  "初开张香软糯松厚暖胃即化酥脆绵密奶盖热乎满格松软香甜金黄浓香入口格子黄油晶莹" +
  "午后阳光微风晴天雨后彩虹露台角落打盹呼呼醒啦加油冲恭喜通关失败复活再试一次分享好友排行最佳新纪录" +
  "首通双倍金币钻石体力礼盒宝箱福袋收集成就勋章引导提示跳过确认取消返回首页主城营业打烊休息" +
  "备料摇萃烘焙出炉热卖招牌限定季节春夏秋冬早午晚安满满轻松愉快开心快乐甜蜜清爽浓郁香醇丝滑弹软萌圆滚滚" +
  "嘎嘎噗通叮咚咕嘟啵啵咔嚓沙沙哗啦滋滋暖融融凉丝丝甜滋滋香喷喷亮晶晶水灵灵软乎乎毛茸茸笑眯眯乐呵呵" +
  "红橙黄绿青蓝紫粉白灰棕金银铜茶奶水冰糖盐蜜果柠桃莓芒椰芋豆麦米面蛋肉鱼虾菜花草木叶星月日云雨雪风" +
  "大小多少高低长短宽窄厚薄深浅冷热温凉干湿轻重快慢早晚新旧好坏美妙巧奇趣乐喜福吉瑞祥和顺畅稳准精巧" +
  "上下左右前后里外中内间旁侧顶底端头尾边角心面线点圈环框槽盘架柜台桌椅门窗墙地顶棚灯牌签标章卡券币钻" +
  "看听闻尝摸点按滑拖拉推拿取放摆排叠翻旋转飞落弹跳闪亮消散聚合成破开合进出升降增减乘除加满空余剩够缺";

const EXCLUDED_JSON_NAMES = new Set(["font-metrics.json", "cozy-atlas.json"]);

function shouldCollectFile(entryName: string): boolean {
  if (EXCLUDED_JSON_NAMES.has(entryName)) return false;
  return entryName.endsWith(".ts") || entryName.endsWith(".json");
}

function walkProjectFiles(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "raw-stickers") {
        walkProjectFiles(full, acc);
      }
    } else if (shouldCollectFile(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

function addPrintableChars(target: Set<string>, text: string): void {
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp >= 0x20 && cp !== 0x7f) {
      target.add(ch);
    }
  }
}

function collectProjectCharset(root: string): string {
  const chars = new Set<string>();
  addPrintableChars(chars, ASCII_PRINTABLE);
  addPrintableChars(chars, PUNCTUATION_AND_SYMBOLS);
  addPrintableChars(chars, TEASHOP_SAFETY_VOCAB);

  const files = [
    ...walkProjectFiles(path.join(root, "assets")),
    ...walkProjectFiles(path.join(root, "src")),
    ...walkProjectFiles(path.join(root, "scripts")),
  ];

  for (const file of files) {
    addPrintableChars(chars, fs.readFileSync(file, "utf8"));
  }
  return [...chars].sort().join("");
}

function tryRunSubsetter(cmd: string, args: readonly string[]): boolean {
  try {
    execFileSync(cmd, args, { stdio: "pipe" });
    return true;
  } catch {
    return false;
  }
}

function runFontSubsetTool(srcFont: string, tmpCharsFile: string, outFont: string): string {
  const fontToolsArgs = [
    "-m",
    "fontTools.subset",
    srcFont,
    `--text-file=${tmpCharsFile}`,
    `--output-file=${outFont}`,
    "--layout-features=",
    "--no-hinting",
    "--desubroutinize",
  ];

  if (tryRunSubsetter("/usr/bin/python3", fontToolsArgs)) return "/usr/bin/python3 fontTools";
  if (tryRunSubsetter("python3", fontToolsArgs)) return "python3 fontTools";

  const pyftArgs = [
    srcFont,
    `--text-file=${tmpCharsFile}`,
    `--output-file=${outFont}`,
    "--layout-features=",
    "--no-hinting",
    "--desubroutinize",
  ];
  if (tryRunSubsetter("pyftsubset", pyftArgs)) return "pyftsubset";

  const hbArgs = [srcFont, `--text-file=${tmpCharsFile}`, `--output-file=${outFont}`];
  if (tryRunSubsetter("hb-subset", hbArgs)) return "hb-subset";

  throw new Error(
    "No font subsetting tool succeeded (tried /usr/bin/python3 fontTools, python3 fontTools, pyftsubset, hb-subset)",
  );
}

function exportFontMetrics(ttfPath: string, charset: string, outJsonPath: string): number {
  const buf = fs.readFileSync(ttfPath);
  const arrayBuf = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const font = opentype.parse(arrayBuf);

  const advanceWidths: Record<string, number> = {};
  const sortedChars = [...new Set([...charset])].sort();

  for (const ch of sortedChars) {
    const glyphIndex = font.charToGlyphIndex(ch);
    if (glyphIndex > 0) {
      const glyph = font.glyphs.get(glyphIndex);
      const adv = glyph?.advanceWidth ?? font.unitsPerEm;
      advanceWidths[ch] = Math.round(adv);
    }
  }

  // Space (U+0020) can map to a valid glyph index; ensure space advanceWidth is present
  if (advanceWidths[" "] === undefined) {
    const spaceGlyph = font.charToGlyph(" ");
    advanceWidths[" "] = Math.round(spaceGlyph.advanceWidth ?? Math.round(font.unitsPerEm * 0.32));
  }

  const metrics: FontMetricsTable = {
    fontFamily: "WcoRounded",
    unitsPerEm: font.unitsPerEm,
    ascender: font.ascender,
    descender: font.descender,
    defaultAdvanceWidth: font.unitsPerEm,
    advanceWidths,
  };

  fs.mkdirSync(path.dirname(outJsonPath), { recursive: true });
  fs.writeFileSync(outJsonPath, `${JSON.stringify(metrics, null, 2)}\n`, "utf8");
  return Object.keys(advanceWidths).length;
}

function ensureOflLicense(root: string, fontsDir: string): void {
  const targetOfl = path.join(fontsDir, "OFL.txt");
  if (fs.existsSync(targetOfl)) return;
  const fallbackOfl = path.join(root, "assets/raw-stickers/OFL.txt");
  if (fs.existsSync(fallbackOfl)) {
    fs.copyFileSync(fallbackOfl, targetOfl);
    return;
  }
  throw new Error(`Missing SIL OFL 1.1 license at ${targetOfl}`);
}

function main(): void {
  const root = process.cwd();
  const defaultRawFont = path.join(root, "assets/raw-stickers/ZCOOLKuaiLe-Regular.ttf");
  const srcFont = process.env.WCO_SOURCE_TTF ?? defaultRawFont;
  if (!fs.existsSync(srcFont)) {
    throw new Error(`Source TTF not found at ${srcFont}`);
  }

  const fontsDir = path.join(root, "assets/fonts");
  fs.mkdirSync(fontsDir, { recursive: true });
  ensureOflLicense(root, fontsDir);

  const outFont = path.join(fontsDir, "wco-rounded.ttf");
  const tmpCharsFile = path.join(fontsDir, ".charset.tmp.txt");
  const charset = collectProjectCharset(root);
  fs.writeFileSync(tmpCharsFile, charset, "utf8");

  let backendUsed = "";
  try {
    backendUsed = runFontSubsetTool(srcFont, tmpCharsFile, outFont);
  } finally {
    if (fs.existsSync(tmpCharsFile)) {
      fs.unlinkSync(tmpCharsFile);
    }
  }

  const metricsPath = path.join(root, "assets/configs/font-metrics.json");
  const exportedCount = exportFontMetrics(outFont, charset, metricsPath);
  const fontSizeKb = (fs.statSync(outFont).size / 1024).toFixed(1);
  const metricsSizeKb = (fs.statSync(metricsPath).size / 1024).toFixed(1);

  process.stdout.write(
    `[font:subset] PASS — wco-rounded.ttf=${fontSizeKb} KB (${backendUsed}), font-metrics.json=${metricsSizeKb} KB (${exportedCount} glyphs, OFL.txt verified).\n`,
  );
}

main();
