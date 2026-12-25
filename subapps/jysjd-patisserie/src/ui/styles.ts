/**
 * Cozy Cream-Mint-Peach Jelly Craft UI Stylesheet (`jysjd-patisserie` 2.0)
 * Strictly aligned with the repository's `cozy-cream-minigame-ui` design bible
 * & `patisserie-storefront-hud.png` aesthetic:
 * - Zero pure black (#5A3A28 warm cocoa outlines & soft warm shadows)
 * - Floating sunlit cream/honey HUD (no heavy dark office navbar!)
 * - Mint / Honey / Peach tactile 3D jelly buttons with hard bottom lips & top specular gloss
 * - Cream polka-dot folio drawers with warm honey/peach tabs & coral circular close pin
 */
export const DIEGETIC_CSS = `
@font-face {
  font-family: "JysjdRounded";
  src: url("./assets/packed/jysjd-rounded.ttf") format("truetype");
  font-weight: 400 900;
  font-style: normal;
  font-display: swap;
}

:root {
  --pz-cocoa: #5A3A28;
  --pz-cocoa-soft: #8A6146;
  --pz-latte: #EBD9C2;
  --pz-cream: #FFF7EA;
  --pz-milk: #FFFDF8;
  --pz-maple: #EED5B0;
  --pz-maple-lip: #C9A276;
  --pz-mint: #6FCF97;
  --pz-mint-lip: #3FA56B;
  --pz-honey: #FFD46E;
  --pz-honey-lip: #E5A42A;
  --pz-peach: #FFA9A0;
  --pz-peach-lip: #DF6E68;
  --pz-peach-latte: #E8B8A8;
  --pz-sky: #9AD8F5;
  --pz-font-display: "JysjdRounded", "PingFang SC", "Hiragino Maru Gothic ProN", system-ui, sans-serif;
  --pz-font-mono: "JysjdRounded", ui-monospace, system-ui, sans-serif;
  --pz-font-body: "JysjdRounded", "PingFang SC", system-ui, sans-serif;
}

*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  -webkit-tap-highlight-color: transparent;
}

html, body {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #B9DC86;
  color: var(--pz-cocoa);
  font-family: var(--pz-font-body);
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
}

#app-shell {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

#stage-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
}

#ui-root {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 10;
}

#ui-root button, #ui-root input, #ui-root .pz-interactive {
  pointer-events: auto;
}

button {
  font-family: inherit;
  color: inherit;
  background: none;
  border: none;
  cursor: pointer;
}

.pz-hidden { display: none !important; }

/* ====== FLOATING SUNLIT COZY TOP HUD (ZERO HEAVY DARK BAR!) ====== */
.pz-top-rail {
  position: absolute;
  top: env(safe-area-inset-top, 0px);
  left: 0;
  right: 0;
  height: 64px;
  padding: 8px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  background: transparent;
  pointer-events: none;
}

.pz-desktop .pz-top-rail { height: 74px; padding: 10px 20px; }

.pz-rail-group {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  pointer-events: auto;
}

.pz-enamel-plate {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 999px;
  background: var(--pz-milk);
  border: 2.5px solid var(--pz-cocoa);
  box-shadow: inset 0 -3px 0 #E5D2B8, 0 3px 0 rgba(90,58,40,0.18);
  color: var(--pz-cocoa);
  font-weight: 800;
  font-size: 13.5px;
  white-space: nowrap;
}

.pz-enamel-plate svg {
  width: 17px;
  height: 17px;
  flex-shrink: 0;
  display: block;
}

.pz-enamel-plate.is-accent {
  background: var(--pz-honey);
  box-shadow: inset 0 -4px 0 var(--pz-honey-lip), 0 3px 0 rgba(90,58,40,0.2);
}

.pz-enamel-plate.is-alert {
  background: #FFE5E2;
  border-color: var(--pz-peach-lip);
  color: #8A2C27;
  box-shadow: inset 0 -3px 0 #F5B7B1, 0 3px 0 rgba(90,58,40,0.18);
}

.pz-odometer {
  font-family: var(--pz-font-mono);
  font-variant-numeric: tabular-nums;
  font-weight: 900;
}

.pz-split-flap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 999px;
  background: var(--pz-milk);
  border: 2.5px solid var(--pz-cocoa);
  box-shadow: inset 0 -4px 0 #E5D2B8, 0 3px 0 rgba(90,58,40,0.18);
  color: var(--pz-cocoa);
  white-space: nowrap;
  flex-shrink: 0;
}

.pz-split-flap .pz-flap-num {
  font-family: var(--pz-font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 16px;
  font-weight: 900;
  color: #C96A1E;
}

.pz-split-flap .pz-flap-sub {
  font-size: 12px;
  font-weight: 700;
  color: var(--pz-cocoa-soft);
}

.pz-parchment-title {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  padding: 5px 18px;
  border-radius: 999px;
  background: var(--pz-honey);
  border: 2.5px solid var(--pz-cocoa);
  box-shadow: inset 0 -4px 0 var(--pz-honey-lip), 0 3px 0 rgba(90,58,40,0.2);
  pointer-events: auto;
}

.pz-parchment-title strong {
  font-family: var(--pz-font-display);
  font-size: 15px;
  font-weight: 900;
  color: #FFFFFF;
  -webkit-text-stroke: 3px var(--pz-cocoa);
  paint-order: stroke fill;
  text-shadow: 0 2px 0 var(--pz-cocoa);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.pz-parchment-title span {
  font-size: 10.5px;
  font-weight: 800;
  color: var(--pz-cocoa);
  white-space: nowrap;
}

.pz-brass-round-btn {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--pz-peach);
  border: 2.5px solid var(--pz-cocoa);
  box-shadow: inset 0 -4px 0 var(--pz-peach-lip), 0 3px 0 rgba(90,58,40,0.22);
  transition: transform 90ms ease;
}

.pz-brass-round-btn:active { transform: scale(0.92); }
.pz-brass-round-btn svg { width: 22px; height: 22px; }

.pz-mobile .pz-top-rail {
  padding: 6px 8px;
  gap: 5px;
  height: auto;
  min-height: 54px;
  flex-wrap: wrap;
}
.pz-mobile .pz-rail-group { gap: 5px; flex-wrap: wrap; }
.pz-mobile .pz-brass-round-btn { width: 36px; height: 36px; flex-shrink: 0; }
.pz-mobile .pz-brass-round-btn svg { width: 18px; height: 18px; }
.pz-mobile .pz-enamel-plate { padding: 4px 9px; font-size: 12px; gap: 4px; }
.pz-mobile .pz-split-flap { padding: 4px 10px; gap: 4px; }
.pz-mobile .pz-split-flap .pz-flap-num { font-size: 14px; }
.pz-mobile .pz-parchment-title { padding: 4px 10px; flex: 1 1 auto; }
.pz-mobile .pz-parchment-title strong { font-size: 13px; }
.pz-mobile .pz-parchment-title span { display: none; }

/* ====== DESKTOP TRIPTYCH COZY STORYBOOK WINGS (PUZZLE MODE >= 1024px) ====== */
.pz-wing {
  position: absolute;
  top: 86px;
  bottom: 114px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  border-radius: 22px;
  background: var(--pz-cream);
  border: 2.8px solid var(--pz-cocoa);
  box-shadow: inset 0 -5px 0 #E5D2B8, 0 6px 0 rgba(90,58,40,0.16);
  pointer-events: auto;
  overflow: hidden;
}

.pz-wing-left { left: 14px; }
.pz-wing-right { right: 14px; }

.pz-wing-left-transparent {
  background: linear-gradient(
    180deg,
    rgba(255,247,234,0.96) 0%,
    rgba(255,247,234,0.08) 14%,
    rgba(255,247,234,0.08) 78%,
    rgba(255,247,234,0.96) 100%
  );
  pointer-events: none;
}
.pz-wing-left-transparent .pz-wing-footer { pointer-events: auto; }

.pz-wing-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 6px;
  border-bottom: 2px dashed var(--pz-latte);
  font-size: 13.5px;
  font-weight: 900;
  color: var(--pz-cocoa);
}

.pz-salon-peephole-spacer {
  flex: 1 1 auto;
  min-height: 180px;
  border-radius: 16px;
  border: 2.5px solid var(--pz-cocoa);
  background: transparent;
  pointer-events: none;
}

.pz-manometer-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px;
  border-radius: 16px;
  background: var(--pz-milk);
  border: 2px solid var(--pz-latte);
  box-shadow: 0 3px 0 #EEDFCB;
}

.pz-manometer-dial {
  position: relative;
  width: 64px;
  height: 64px;
  flex-shrink: 0;
}

.pz-manometer-dial svg { width: 64px; height: 64px; }

.pz-manometer-needle {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 3px;
  height: 21px;
  background: var(--pz-peach-lip);
  border-radius: 2px;
  transform-origin: 50% 90%;
  transform: translate(-50%, -90%) rotate(var(--needle-deg, -120deg));
  transition: transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1);
}

.pz-ticket-slip {
  padding: 9px 11px;
  border-radius: 14px;
  background: var(--pz-milk);
  border: 2px solid var(--pz-latte);
  box-shadow: 0 3px 0 #EEDFCB;
  font-size: 12px;
}

.pz-ticket-slip strong {
  display: block;
  font-size: 13px;
  color: var(--pz-cocoa);
  margin-bottom: 4px;
}

/* ====== COZY JELLY BOTTOM DOCK (SALON) & 5-UTENSIL RACK (PUZZLE) ====== */
.pz-bottom-dock {
  position: absolute;
  left: 50%;
  bottom: calc(10px + env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%);
  width: min(96vw, 740px);
  padding: 9px 12px;
  border-radius: 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: var(--pz-cream);
  border: 2.8px solid var(--pz-cocoa);
  box-shadow: inset 0 -5px 0 #E5D2B8, 0 6px 0 rgba(90,58,40,0.2);
  pointer-events: auto;
}

.pz-dock-btn {
  position: relative;
  flex: 1 1 0;
  min-width: 58px;
  padding: 7px 6px 9px;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  background: var(--pz-milk);
  border: 2.2px solid var(--pz-cocoa);
  box-shadow: inset 0 -4px 0 #E7D5BC;
  transition: transform 90ms ease;
}

.pz-dock-btn:active { transform: scale(0.93); }
.pz-dock-btn:disabled { opacity: 0.48; cursor: not-allowed; filter: grayscale(0.35); }
.pz-dock-btn svg { width: 26px; height: 26px; }
.pz-dock-btn .pz-btn-label { font-size: 11.5px; font-weight: 800; color: var(--pz-cocoa); }
.pz-dock-btn .pz-btn-sub { font-size: 10px; font-weight: 700; color: var(--pz-cocoa-soft); }

/* Mint Jelly Primary CTA matching v2_shop@3x.png! */
.pz-service-bell-cta {
  position: relative;
  flex: 1.65 1 0;
  padding: 9px 16px 12px;
  border-radius: 20px;
  background: var(--pz-mint);
  border: 2.8px solid var(--pz-cocoa);
  box-shadow: inset 0 -6px 0 var(--pz-mint-lip), 0 4px 0 rgba(90,58,40,0.22);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  transition: transform 90ms ease;
}

.pz-service-bell-cta::before {
  content: "";
  position: absolute;
  top: 5px;
  left: 14px;
  width: 24px;
  height: 8px;
  border-radius: 999px;
  background: rgba(255,255,255,0.45);
  transform: rotate(-12deg);
}

.pz-service-bell-cta:active { transform: scale(0.94); }
.pz-service-bell-cta strong {
  font-size: 16px;
  font-weight: 900;
  color: #FFFFFF;
  -webkit-text-stroke: 3.2px var(--pz-cocoa);
  paint-order: stroke fill;
  text-shadow: 0 2px 0 var(--pz-cocoa);
}
.pz-service-bell-cta span { font-size: 11px; font-weight: 800; color: #204D32; }

.pz-mobile .pz-bottom-dock {
  width: calc(100vw - 16px);
  padding: 8px;
  gap: 6px;
  border-radius: 20px;
}

.pz-mobile .pz-bottom-dock.is-salon-dock {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  grid-template-rows: auto auto;
  gap: 6px;
}

.pz-mobile .pz-bottom-dock.is-salon-dock .pz-service-bell-cta {
  grid-column: 1 / -1;
  grid-row: 1;
  flex-direction: row;
  justify-content: center;
  gap: 8px;
  padding: 8px 12px 11px;
}

.pz-mobile .pz-bottom-dock .pz-dock-btn { min-width: 0; padding: 6px 2px 8px; }
.pz-mobile .pz-bottom-dock .pz-dock-btn svg { width: 22px; height: 22px; }
.pz-mobile .pz-bottom-dock .pz-btn-label { font-size: 10px; white-space: nowrap; }
.pz-mobile .pz-bottom-dock .pz-btn-sub { font-size: 9px; white-space: nowrap; }

.pz-wax-pip {
  position: absolute;
  top: -9px;
  right: -4px;
  min-width: 22px;
  height: 22px;
  padding: 0 5px;
  border-radius: 999px;
  background: var(--pz-peach);
  border: 2px solid var(--pz-cocoa);
  box-shadow: inset 0 -2px 0 var(--pz-peach-lip);
  color: #FFFFFF;
  -webkit-text-stroke: 2px var(--pz-cocoa);
  paint-order: stroke fill;
  font-size: 10.5px;
  font-weight: 900;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  z-index: 2;
}

.pz-wax-pip.is-gold {
  background: var(--pz-honey);
  box-shadow: inset 0 -2px 0 var(--pz-honey-lip);
}

/* ====== COZY CREAM POLKA-DOT DRAWER MODALS (120Hz INERTIAL SCROLL) ====== */
.pz-modal-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(74, 52, 38, 0.52);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  pointer-events: auto;
  z-index: 30;
}

.pz-folio-sheet {
  position: relative;
  width: min(94vw, 760px);
  max-height: min(86vh, 720px);
  display: flex;
  flex-direction: column;
  border-radius: 26px;
  background-color: var(--pz-cream);
  background-image: radial-gradient(rgba(229, 213, 190, 0.55) 2px, transparent 2px);
  background-size: 16px 16px;
  border: 3px solid var(--pz-cocoa);
  box-shadow: inset 0 -6px 0 #E5D5BE, 0 18px 42px rgba(74, 52, 38, 0.36);
  overflow: hidden;
}

.pz-folio-sheet.is-compact { width: min(92vw, 480px); }

.pz-folio-head {
  flex-shrink: 0;
  padding: 13px 18px;
  background: var(--pz-maple);
  border-bottom: 2.5px solid var(--pz-cocoa);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.pz-folio-head h2 {
  font-family: var(--pz-font-display);
  font-size: 19px;
  font-weight: 900;
  color: #FFFFFF;
  -webkit-text-stroke: 3.4px var(--pz-cocoa);
  paint-order: stroke fill;
  text-shadow: 0 2px 0 var(--pz-cocoa);
}

.pz-folio-tabs {
  flex-shrink: 0;
  display: flex;
  align-items: flex-end;
  gap: 6px;
  padding: 10px 14px 0;
  min-height: 46px;
  background: #F4E6D0;
  border-bottom: 2.5px solid var(--pz-cocoa);
  overflow-x: auto;
}

.pz-folio-tab {
  flex-shrink: 0;
  padding: 8px 15px;
  border-radius: 14px 14px 0 0;
  font-size: 13px;
  font-weight: 800;
  line-height: 1.2;
  color: #FFFFFF;
  -webkit-text-stroke: 2px var(--pz-cocoa);
  paint-order: stroke fill;
  background: var(--pz-peach-latte);
  border: 2.2px solid var(--pz-cocoa);
  border-bottom: none;
  white-space: nowrap;
}

.pz-folio-tab.is-active {
  background: var(--pz-honey);
  padding-top: 10px;
}

.pz-folio-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  padding: 14px 16px 20px;
}

.pz-grid-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 10px;
}

.pz-card {
  padding: 11px 12px;
  border-radius: 16px;
  background: var(--pz-milk);
  border: 2px solid var(--pz-latte);
  box-shadow: 0 3px 0 #EEDFCB;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.pz-card.is-highlight { border-color: var(--pz-honey-lip); background: #FFFDF4; }
.pz-card-row { display: flex; align-items: center; gap: 10px; }

.pz-action-btn {
  padding: 7px 14px 9px;
  border-radius: 14px;
  background: var(--pz-mint);
  border: 2.2px solid var(--pz-cocoa);
  box-shadow: inset 0 -4px 0 var(--pz-mint-lip);
  color: #FFFFFF;
  -webkit-text-stroke: 2.2px var(--pz-cocoa);
  paint-order: stroke fill;
  font-size: 12.5px;
  font-weight: 900;
  white-space: nowrap;
  transition: transform 90ms ease;
}

.pz-action-btn:active { transform: scale(0.93); }

.pz-action-btn.is-secondary {
  background: var(--pz-honey);
  box-shadow: inset 0 -4px 0 var(--pz-honey-lip);
}

.pz-action-btn.is-danger {
  background: var(--pz-peach);
  box-shadow: inset 0 -4px 0 var(--pz-peach-lip);
}

.pz-action-btn:disabled { opacity: 0.45; cursor: not-allowed; }

.pz-pastry {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--pz-size, 48px);
  height: var(--pz-size, 48px);
  border-radius: 13px;
  background: var(--pz-milk);
  border: 2px solid var(--pz-cocoa);
  box-shadow: inset 0 -3px 0 #E2CFB8;
  flex-shrink: 0;
  overflow: hidden;
}

.pz-pastry-svg { width: 88%; height: 88%; display: block; }
.pz-pastry-atlas { display: block; background-repeat: no-repeat; }
.pz-pastry.is-locked { opacity: 0.55; filter: grayscale(0.8); }

.pz-receipt-tape {
  margin: 10px 0;
  padding: 12px 14px;
  border-radius: 14px;
  background: var(--pz-milk);
  border: 2px dashed var(--pz-maple-lip);
  font-size: 12.5px;
}

.pz-toast {
  position: absolute;
  top: 82px;
  left: 50%;
  transform: translateX(-50%);
  padding: 8px 18px;
  border-radius: 999px;
  background: rgba(90, 58, 40, 0.92);
  border: 2px solid var(--pz-honey);
  color: #FFFDF8;
  font-size: 13px;
  font-weight: 800;
  box-shadow: 0 6px 16px rgba(74,52,38,0.3);
  z-index: 40;
  pointer-events: none;
}

.pz-guild-rosette svg { width: 42px; height: 42px; display: block; }
.pz-wax-seal svg { width: 60px; height: 60px; display: block; }
`;
