import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const CELL = 160;
const OUT_COLS = 6;
const OUT_ROWS = 4;

const INK = "#4A3022";

function wrapWatercolorSvg(inner: string): Buffer {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${CELL}" height="${CELL}" viewBox="0 0 160 160">
  <defs>
    <filter id="wc" x="-10%" y="-10%" width="120%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="1.4" xChannelSelector="R" yChannelSelector="G"/>
    </filter>
  </defs>
  <g filter="url(#wc)" stroke-linecap="round" stroke-linejoin="round">
    ${inner}
  </g>
</svg>`;
  return Buffer.from(svg);
}

const NEW_SPRITE_SVGS: Readonly<Record<number, string>> = {
  // 2: red_stamp (朱红公章 - wooden turned handle + vermilion ink pad base)
  2: `
    <ellipse cx="80" cy="132" rx="42" ry="12" fill="rgba(74,48,34,0.16)"/>
    <rect x="34" y="96" width="92" height="28" rx="10" fill="#E35342" stroke="${INK}" stroke-width="4.2"/>
    <rect x="40" y="101" width="80" height="8" rx="4" fill="#F78879" opacity="0.7"/>
    <rect x="44" y="84" width="72" height="16" rx="6" fill="#C98A55" stroke="${INK}" stroke-width="4"/>
    <path d="M64 84 C64 62, 56 54, 58 38 C60 23, 100 23, 102 38 C104 54, 96 62, 96 84 Z" fill="#B5703D" stroke="${INK}" stroke-width="4.2"/>
    <ellipse cx="73" cy="38" rx="8" ry="11" fill="#DDA06D" opacity="0.65"/>
  `,
  // 12: boba_tea (珍珠奶茶 - dome lid, green straw, milk tea gradient, dark tapioca pearls)
  12: `
    <ellipse cx="80" cy="138" rx="34" ry="10" fill="rgba(74,48,34,0.15)"/>
    <path d="M88 16 L102 18 L90 72 L78 70 Z" fill="#6BBF76" stroke="${INK}" stroke-width="3.8"/>
    <path d="M46 56 L114 56 L104 132 C103 137, 57 137, 56 132 Z" fill="#F2CFA0" stroke="${INK}" stroke-width="4.2"/>
    <path d="M51 74 L109 74 L103 130 L57 130 Z" fill="#DDA972"/>
    <path d="M44 56 C44 34, 116 34, 116 56 Z" fill="#FFFDF7" fill-opacity="0.82" stroke="${INK}" stroke-width="4"/>
    <rect x="40" y="52" width="80" height="9" rx="4.5" fill="#FFF5E4" stroke="${INK}" stroke-width="3.8"/>
    <circle cx="67" cy="118" r="6.2" fill="#43281C"/><circle cx="82" cy="121" r="6.2" fill="#43281C"/>
    <circle cx="95" cy="116" r="5.8" fill="#43281C"/><circle cx="74" cy="107" r="5.8" fill="#43281C"/>
    <circle cx="89" cy="105" r="5.5" fill="#43281C"/>
  `,
  // 13: egg_tart (焦糖蛋挞 - flaky scalloped pastry shell + glossy golden custard + caramel spots)
  13: `
    <ellipse cx="80" cy="126" rx="52" ry="14" fill="rgba(74,48,34,0.16)"/>
    <path d="M24 78 C24 112, 46 124, 80 124 C114 124, 136 112, 136 78 C136 52, 112 40, 80 40 C48 40, 24 52, 24 78 Z" fill="#E6B16A" stroke="${INK}" stroke-width="4.2"/>
    <ellipse cx="80" cy="74" rx="52" ry="30" fill="#F5CA7B" stroke="${INK}" stroke-width="3.8"/>
    <ellipse cx="80" cy="73" rx="42" ry="23" fill="#FFD954" stroke="#C9872B" stroke-width="2.6"/>
    <ellipse cx="66" cy="69" rx="11" ry="6" fill="#A64B1C" opacity="0.82"/>
    <ellipse cx="95" cy="77" rx="10" ry="5.5" fill="#A64B1C" opacity="0.78"/>
    <ellipse cx="79" cy="83" rx="7" ry="4" fill="#B85A24" opacity="0.7"/>
    <ellipse cx="64" cy="61" rx="10" ry="4" fill="#FFF8D6" opacity="0.75"/>
  `,
  // 14: thermos_mug (保温焖杯 - coral-apricot insulated mug with silver rim & side handle)
  14: `
    <ellipse cx="78" cy="136" rx="36" ry="10" fill="rgba(74,48,34,0.16)"/>
    <path d="M108 62 C130 62, 130 106, 108 106" fill="none" stroke="${INK}" stroke-width="10"/>
    <path d="M108 62 C130 62, 130 106, 108 106" fill="none" stroke="#F49D6E" stroke-width="4.5"/>
    <rect x="44" y="42" width="66" height="90" rx="18" fill="#F28C5E" stroke="${INK}" stroke-width="4.2"/>
    <rect x="52" y="52" width="12" height="68" rx="6" fill="#FFC29E" opacity="0.55"/>
    <rect x="42" y="34" width="70" height="14" rx="7" fill="#D9E2E8" stroke="${INK}" stroke-width="3.8"/>
    <rect x="58" y="24" width="38" height="12" rx="6" fill="#5D4031" stroke="${INK}" stroke-width="3.5"/>
  `,
  // 15: mint_candy (薄荷糖盒 - rounded aqua-mint pocket tin with fresh green leaf)
  15: `
    <ellipse cx="80" cy="134" rx="42" ry="11" fill="rgba(74,48,34,0.15)"/>
    <rect x="34" y="32" width="92" height="98" rx="22" fill="#7FD4C1" stroke="${INK}" stroke-width="4.2"/>
    <rect x="42" y="40" width="76" height="82" rx="16" fill="#A8E8DA"/>
    <line x1="35" y1="54" x2="125" y2="54" stroke="${INK}" stroke-width="3.4"/>
    <path d="M80 68 C98 68, 104 88, 80 104 C56 88, 62 68, 80 68 Z" fill="#46A868" stroke="${INK}" stroke-width="3.4"/>
    <line x1="80" y1="73" x2="80" y2="100" stroke="#D9F7E4" stroke-width="2.4"/>
  `,
  // 16: urgent_contract (加急合同 - stacked cream paper pages + red wax/chop stamp + lines)
  16: `
    <ellipse cx="82" cy="138" rx="42" ry="10" fill="rgba(74,48,34,0.15)"/>
    <rect x="42" y="24" width="82" height="106" rx="8" transform="rotate(5 83 77)" fill="#EFE2CC" stroke="${INK}" stroke-width="3.6"/>
    <rect x="36" y="26" width="82" height="106" rx="8" fill="#FFFDF7" stroke="${INK}" stroke-width="4.2"/>
    <rect x="48" y="38" width="36" height="10" rx="4" fill="#E86A58"/>
    <line x1="48" y1="60" x2="104" y2="60" stroke="#9B826E" stroke-width="4"/>
    <line x1="48" y1="74" x2="104" y2="74" stroke="#9B826E" stroke-width="4"/>
    <line x1="48" y1="88" x2="86" y2="88" stroke="#9B826E" stroke-width="4"/>
    <circle cx="94" cy="104" r="15" fill="#E35342" fill-opacity="0.88" stroke="#B52F22" stroke-width="3"/>
    <circle cx="94" cy="104" r="9" fill="none" stroke="#FFF6EE" stroke-width="2"/>
  `,
  // 17: id_badge (工牌挂绳 - sky blue neck strap + silver clip + cream ID card)
  17: `
    <ellipse cx="80" cy="138" rx="36" ry="9" fill="rgba(74,48,34,0.14)"/>
    <path d="M54 18 L76 58 L84 58 L106 18" fill="none" stroke="#4F96D1" stroke-width="11"/>
    <path d="M54 18 L76 58 L84 58 L106 18" fill="none" stroke="${INK}" stroke-width="3.6"/>
    <rect x="71" y="52" width="18" height="14" rx="4" fill="#D5DEE5" stroke="${INK}" stroke-width="3.4"/>
    <rect x="42" y="64" width="76" height="68" rx="12" fill="#FFFDF8" stroke="${INK}" stroke-width="4.2"/>
    <rect x="44" y="66" width="72" height="16" rx="7" fill="#5BA4DE"/>
    <circle cx="64" cy="101" r="11" fill="#FAD29E" stroke="${INK}" stroke-width="3"/>
    <line x1="83" y1="95" x2="106" y2="95" stroke="#7E6554" stroke-width="4"/>
    <line x1="83" y1="108" x2="101" y2="108" stroke="#B09886" stroke-width="4"/>
  `,
  // 18: usb_drive (银色U盘 - angled cobalt blue body + metallic USB-A plug)
  18: `
    <ellipse cx="80" cy="134" rx="40" ry="10" fill="rgba(74,48,34,0.15)"/>
    <g transform="rotate(-28 80 80)">
      <rect x="60" y="22" width="40" height="32" rx="5" fill="#DCE4EC" stroke="${INK}" stroke-width="4"/>
      <rect x="67" y="30" width="8" height="10" rx="2" fill="${INK}"/>
      <rect x="85" y="30" width="8" height="10" rx="2" fill="${INK}"/>
      <rect x="52" y="50" width="56" height="78" rx="16" fill="#4D7EC4" stroke="${INK}" stroke-width="4.2"/>
      <rect x="60" y="58" width="12" height="58" rx="6" fill="#82ADE8" opacity="0.6"/>
      <circle cx="80" cy="112" r="6" fill="#FFFDF7" stroke="${INK}" stroke-width="3"/>
    </g>
  `,
  // 19: power_bank (快充电源 - warm coral-amber battery brick with bold yellow lightning icon)
  19: `
    <ellipse cx="80" cy="136" rx="40" ry="10" fill="rgba(74,48,34,0.16)"/>
    <rect x="42" y="26" width="76" height="106" rx="20" fill="#F07B58" stroke="${INK}" stroke-width="4.2"/>
    <rect x="50" y="34" width="60" height="90" rx="14" fill="#F99B7B"/>
    <path d="M86 48 L64 82 L80 82 L73 112 L98 76 L82 76 Z" fill="#FFE46B" stroke="${INK}" stroke-width="3.6"/>
  `,
  // 20: calculator (小计算器 - cream retro pocket calculator with LCD screen & colorful keys)
  20: `
    <ellipse cx="80" cy="138" rx="42" ry="10" fill="rgba(74,48,34,0.16)"/>
    <rect x="38" y="22" width="84" height="110" rx="16" fill="#F5EAD6" stroke="${INK}" stroke-width="4.2"/>
    <rect x="48" y="34" width="64" height="24" rx="6" fill="#B8D4B4" stroke="${INK}" stroke-width="3.4"/>
    <rect x="50" y="68" width="16" height="14" rx="4" fill="#FFFDF8" stroke="${INK}" stroke-width="2.8"/>
    <rect x="72" y="68" width="16" height="14" rx="4" fill="#FFFDF8" stroke="${INK}" stroke-width="2.8"/>
    <rect x="94" y="68" width="16" height="14" rx="4" fill="#F4A259" stroke="${INK}" stroke-width="2.8"/>
    <rect x="50" y="88" width="16" height="14" rx="4" fill="#FFFDF8" stroke="${INK}" stroke-width="2.8"/>
    <rect x="72" y="88" width="16" height="14" rx="4" fill="#FFFDF8" stroke="${INK}" stroke-width="2.8"/>
    <rect x="94" y="88" width="16" height="34" rx="5" fill="#6BBF76" stroke="${INK}" stroke-width="2.8"/>
    <rect x="50" y="108" width="38" height="14" rx="4" fill="#FFFDF8" stroke="${INK}" stroke-width="2.8"/>
  `,
  // 21: eye_mask (蒸汽眼罩 - soft lavender plush sleep mask with ear loops & peaceful eyelashes)
  21: `
    <ellipse cx="80" cy="126" rx="52" ry="11" fill="rgba(74,48,34,0.15)"/>
    <path d="M26 78 C12 72, 12 94, 28 90" fill="none" stroke="${INK}" stroke-width="3.8"/>
    <path d="M134 78 C148 72, 148 94, 132 90" fill="none" stroke="${INK}" stroke-width="3.8"/>
    <path d="M26 74 C26 50, 62 48, 80 56 C98 48, 134 50, 134 74 C134 104, 104 114, 80 100 C56 114, 26 104, 26 74 Z" fill="#B596DC" stroke="${INK}" stroke-width="4.2"/>
    <path d="M44 78 C52 86, 64 86, 70 78" fill="none" stroke="${INK}" stroke-width="3.8"/>
    <path d="M90 78 C96 86, 108 86, 116 78" fill="none" stroke="${INK}" stroke-width="3.8"/>
  `,
  // 22: hand_cream (洋甘菊霜 - peach-pink squeeze tube with chamomile flower & wooden cap)
  22: `
    <ellipse cx="80" cy="136" rx="34" ry="9" fill="rgba(74,48,34,0.15)"/>
    <g transform="rotate(14 80 80)">
      <path d="M52 28 L108 28 L98 108 L62 108 Z" fill="#F8B4B4" stroke="${INK}" stroke-width="4.2"/>
      <line x1="52" y1="36" x2="108" y2="36" stroke="${INK}" stroke-width="3.2"/>
      <rect x="66" y="108" width="28" height="22" rx="6" fill="#E8C284" stroke="${INK}" stroke-width="3.8"/>
      <circle cx="80" cy="68" r="14" fill="#FFFDF6" stroke="${INK}" stroke-width="2.6"/>
      <circle cx="80" cy="68" r="6" fill="#F6C344"/>
    </g>
  `,
  // 23: cat_cushion (猫爪靠垫 - fluffy cream-ginger paw cushion with 4 pink toe beans)
  23: `
    <ellipse cx="80" cy="134" rx="48" ry="12" fill="rgba(74,48,34,0.16)"/>
    <path d="M30 84 C26 52, 50 32, 80 34 C110 32, 134 52, 130 84 C132 114, 110 128, 80 128 C50 128, 28 114, 30 84 Z" fill="#FBE6C2" stroke="${INK}" stroke-width="4.2"/>
    <ellipse cx="80" cy="98" rx="22" ry="16" fill="#F2949C" stroke="${INK}" stroke-width="3"/>
    <ellipse cx="49" cy="72" rx="9" ry="11" transform="rotate(-18 49 72)" fill="#F2949C" stroke="${INK}" stroke-width="2.8"/>
    <ellipse cx="69" cy="60" rx="9" ry="11" transform="rotate(-6 69 60)" fill="#F2949C" stroke="${INK}" stroke-width="2.8"/>
    <ellipse cx="91" cy="60" rx="9" ry="11" transform="rotate(6 91 60)" fill="#F2949C" stroke="${INK}" stroke-width="2.8"/>
    <ellipse cx="111" cy="72" rx="9" ry="11" transform="rotate(18 111 72)" fill="#F2949C" stroke="${INK}" stroke-width="2.8"/>
  `,
};

async function main(): Promise<void> {
  const imagesDir = path.resolve(process.cwd(), "assets/images");
  const currentAtlasPath = path.join(imagesDir, "items_atlas.png");
  const backup12Path = path.resolve(
    "/working_dir/c_29d9cec493870e98/artifacts/file_generation/ttl=63d/intermediate/items_atlas_12_backup.png",
  );

  const meta = await sharp(currentAtlasPath).metadata();
  if (meta.width === 640 && meta.height === 480 && !fs.existsSync(backup12Path)) {
    fs.mkdirSync(path.dirname(backup12Path), { recursive: true });
    fs.copyFileSync(currentAtlasPath, backup12Path);
  }

  const source12Path = fs.existsSync(backup12Path) ? backup12Path : currentAtlasPath;
  const composites: sharp.OverlayOptions[] = [];

  for (let idx = 0; idx < 24; idx += 1) {
    const outCol = idx % OUT_COLS;
    const outRow = Math.trunc(idx / OUT_COLS);
    const customSvg = NEW_SPRITE_SVGS[idx];

    let tileBuf: Buffer;
    if (customSvg) {
      tileBuf = await sharp(wrapWatercolorSvg(customSvg)).resize(CELL, CELL).png().toBuffer();
    } else {
      const oldCol = idx % 4;
      const oldRow = Math.trunc(idx / 4);
      tileBuf = await sharp(source12Path)
        .extract({ left: oldCol * CELL, top: oldRow * CELL, width: CELL, height: CELL })
        .png()
        .toBuffer();
    }

    composites.push({
      input: tileBuf,
      left: outCol * CELL,
      top: outRow * CELL,
    });
  }

  await sharp({
    create: {
      width: OUT_COLS * CELL,
      height: OUT_ROWS * CELL,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(composites)
    .png({ palette: true, quality: 92, compressionLevel: 9, effort: 8 })
    .toFile(currentAtlasPath);

  const kb = (fs.statSync(currentAtlasPath).size / 1024).toFixed(1);
  process.stdout.write(`[expand-items-atlas] Wrote 24-item 6x4 items_atlas.png (${kb} KB)\n`);
}

void main();
