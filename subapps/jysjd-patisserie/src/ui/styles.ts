/**
 * Belle Époque Diegetic Craft Stylesheet (`jysjd-patisserie` 2.0)
 * Driven by live CSS custom properties bound from `ThemeMaterialPack`.
 */
export const DIEGETIC_CSS = `
:root {
  --pz-surface: #FAF4EA;
  --pz-surface-2: #E5DCD2;
  --pz-celadon: #A8C8B8;
  --pz-wainscot: #2E4A43;
  --pz-rose: #F2C6CE;
  --pz-brass: #C89B3C;
  --pz-foil: #F7E39C;
  --pz-ink: #2B1A12;
  --pz-shadow: #1E1310;
  --pz-coulis: #C93B4E;
  --pz-amber: #D97A2B;
  --pz-flambe: #FFB347;
  --pz-font-display: "Playfair Display", "Noto Serif SC", "Songti SC", Georgia, serif;
  --pz-font-mono: "Cinzel", "JetBrains Mono", ui-monospace, monospace;
  --pz-font-body: "Plus Jakarta Sans", "PingFang SC", system-ui, sans-serif;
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
  background: var(--pz-wainscot);
  color: var(--pz-ink);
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

/* ====== BRASS & ENAMEL TOP RAIL ====== */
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
  background: linear-gradient(180deg, rgba(46,74,67,0.96) 0%, rgba(32,53,47,0.92) 100%);
  border-bottom: 2.5px solid var(--pz-brass);
  box-shadow: 0 4px 16px rgba(30,19,16,0.34), inset 0 -1px 0 rgba(247,227,156,0.45);
  pointer-events: auto;
}

.pz-desktop .pz-top-rail { height: 74px; padding: 10px 20px; }

.pz-rail-group {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.pz-enamel-plate {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 12px;
  border-radius: 999px;
  background: linear-gradient(180deg, #FFFDF9 0%, #EFE5D5 100%);
  border: 1.8px solid var(--pz-brass);
  box-shadow: 0 2px 6px rgba(30,19,16,0.28), inset 0 1px 0 #FFFFFF;
  color: var(--pz-ink);
  font-weight: 700;
  font-size: 13px;
  white-space: nowrap;
}

.pz-enamel-plate svg {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  display: block;
}

.pz-enamel-plate.is-accent {
  background: linear-gradient(180deg, #FFE4B5 0%, #E7B85B 100%);
  border-color: #7C5818;
}

.pz-enamel-plate.is-alert {
  background: linear-gradient(180deg, #FFE6EA 0%, #F4B9C3 100%);
  border-color: var(--pz-coulis);
  color: #6B1723;
}

.pz-odometer {
  font-family: var(--pz-font-mono);
  font-variant-numeric: tabular-nums;
  font-weight: 800;
  letter-spacing: 0.02em;
}

.pz-split-flap {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 10px;
  background: linear-gradient(180deg, #2B1A12 0%, #3E271C 49%, #23140E 51%, #331F16 100%);
  border: 2px solid var(--pz-brass);
  color: #FAF4EA;
  white-space: nowrap;
  flex-shrink: 0;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.16), 0 3px 8px rgba(0,0,0,0.35);
}

.pz-split-flap .pz-flap-num {
  font-family: var(--pz-font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 17px;
  font-weight: 800;
  color: var(--pz-foil);
}

.pz-split-flap .pz-flap-sub {
  font-size: 11px;
  opacity: 0.84;
}

.pz-parchment-title {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 0;
  padding: 4px 14px;
  border-radius: 6px;
  background: linear-gradient(180deg, #FFFBF2 0%, #F3E8D4 100%);
  border: 1.5px solid var(--pz-brass);
  box-shadow: 0 3px 8px rgba(30,19,16,0.28);
}

.pz-parchment-title strong {
  font-family: var(--pz-font-display);
  font-size: 14px;
  color: var(--pz-ink);
  letter-spacing: 0.03em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

.pz-parchment-title span {
  font-size: 11px;
  color: #6E503E;
  white-space: nowrap;
}

.pz-mobile .pz-top-rail {
  padding: 6px 8px;
  gap: 6px;
}

.pz-mobile .pz-rail-group { gap: 6px; }
.pz-mobile .pz-brass-round-btn { width: 34px; height: 34px; flex-shrink: 0; }
.pz-mobile .pz-brass-round-btn svg { width: 18px; height: 18px; }
.pz-mobile .pz-enamel-plate { padding: 4px 8px; font-size: 12px; gap: 4px; }
.pz-mobile .pz-split-flap { padding: 4px 8px; gap: 4px; }
.pz-mobile .pz-split-flap .pz-flap-num { font-size: 14px; }
.pz-mobile .pz-parchment-title { padding: 4px 8px; flex: 1 1 auto; }
.pz-mobile .pz-parchment-title strong { font-size: 12px; }
.pz-mobile .pz-parchment-title span { display: none; }

.pz-brass-round-btn {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(180deg, #FAF0D4 0%, #D9B45A 55%, #B5872E 100%);
  border: 2px solid #6E4F16;
  box-shadow: 0 3px 8px rgba(30,19,16,0.35), inset 0 1px 1px #FFF9E6;
  transition: transform 110ms ease;
}

.pz-brass-round-btn:active { transform: scale(0.92); }
.pz-brass-round-btn svg { width: 22px; height: 22px; }

/* ====== DESKTOP TRIPTYCH WINGS (PUZZLE MODE >= 1024px) ====== */
.pz-wing {
  position: absolute;
  top: 88px;
  bottom: 114px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  border-radius: 16px;
  background: linear-gradient(180deg, rgba(250,244,234,0.95) 0%, rgba(235,224,207,0.94) 100%);
  border: 2.5px solid var(--pz-brass);
  box-shadow: 0 8px 24px rgba(30,19,16,0.34), inset 0 0 0 1px rgba(255,255,255,0.7);
  pointer-events: auto;
  overflow: hidden;
}

.pz-wing-left {
  left: 14px;
  background: linear-gradient(180deg, rgba(46,74,67,0.92) 0%, rgba(32,53,47,0.9) 100%);
  color: #FAF4EA;
}

.pz-wing-right { right: 14px; }

.pz-wing-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 6px;
  border-bottom: 1.5px solid rgba(200,155,60,0.45);
  font-family: var(--pz-font-display);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.pz-salon-peephole-spacer {
  flex: 1 1 auto;
  min-height: 180px;
  border-radius: 12px;
  border: 2px solid rgba(200,155,60,0.7);
  box-shadow: inset 0 0 20px rgba(0,0,0,0.35);
  background: transparent;
  pointer-events: none;
}

.pz-wing-left-transparent {
  background: linear-gradient(180deg, rgba(46,74,67,0.94) 0%, rgba(46,74,67,0.14) 16%, rgba(46,74,67,0.14) 74%, rgba(46,74,67,0.95) 100%);
  pointer-events: none;
}
.pz-wing-left-transparent .pz-wing-footer { pointer-events: auto; }

.pz-manometer-card {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 12px;
  background: linear-gradient(180deg, #FFFDF8 0%, #EFE4D0 100%);
  border: 1.6px solid var(--pz-brass);
}

.pz-manometer-dial {
  position: relative;
  width: 66px;
  height: 66px;
  flex-shrink: 0;
}

.pz-manometer-dial svg { width: 66px; height: 66px; }

.pz-manometer-needle {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 2.5px;
  height: 22px;
  background: var(--pz-coulis);
  border-radius: 2px;
  transform-origin: 50% 90%;
  transform: translate(-50%, -90%) rotate(var(--needle-deg, -120deg));
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

.pz-ticket-slip {
  padding: 8px 10px;
  border-radius: 8px;
  background: #FFFDF7;
  border: 1.4px dashed #B99864;
  box-shadow: 0 2px 5px rgba(30,19,16,0.1);
  font-size: 12px;
}

.pz-ticket-slip strong {
  display: block;
  font-family: var(--pz-font-display);
  font-size: 12.5px;
  color: var(--pz-ink);
  margin-bottom: 4px;
}

/* ====== BOTTOM DOCK (SALON) & CHEF 5-UTENSIL RACK (PUZZLE) ====== */
.pz-bottom-dock {
  position: absolute;
  left: 50%;
  bottom: calc(10px + env(safe-area-inset-bottom, 0px));
  transform: translateX(-50%);
  width: min(96vw, 760px);
  padding: 10px 14px;
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  background: linear-gradient(180deg, #FBF5EA 0%, #EBDEC8 100%);
  border: 2.5px solid var(--pz-brass);
  box-shadow: 0 10px 28px rgba(30,19,16,0.42), inset 0 1px 0 #FFFFFF;
  pointer-events: auto;
}

.pz-dock-btn {
  position: relative;
  flex: 1 1 0;
  min-width: 58px;
  padding: 7px 6px;
  border-radius: 13px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  background: linear-gradient(180deg, #FFFDF8 0%, #F1E6D4 100%);
  border: 1.5px solid rgba(200,155,60,0.65);
  box-shadow: 0 2px 5px rgba(30,19,16,0.14);
  transition: transform 110ms ease, filter 110ms ease;
}

.pz-dock-btn:active { transform: scale(0.94); }
.pz-dock-btn:disabled { opacity: 0.45; cursor: not-allowed; filter: grayscale(0.45); }
.pz-dock-btn svg { width: 28px; height: 28px; }
.pz-dock-btn .pz-btn-label { font-size: 11px; font-weight: 700; color: var(--pz-ink); }
.pz-dock-btn .pz-btn-sub { font-size: 10px; color: #785B45; }

.pz-service-bell-cta {
  flex: 1.65 1 0;
  padding: 10px 16px;
  border-radius: 16px;
  background: linear-gradient(180deg, #F5DA82 0%, #D4A13B 58%, #A6751D 100%);
  border: 2px solid #5F3F0D;
  box-shadow: 0 6px 16px rgba(30,19,16,0.34), inset 0 1px 1px #FFF9DC;
  color: #2B1A12;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  transition: transform 110ms ease;
}

.pz-service-bell-cta:active { transform: scale(0.96); }
.pz-service-bell-cta strong {
  font-family: var(--pz-font-display);
  font-size: 15px;
  letter-spacing: 0.04em;
}
.pz-service-bell-cta span { font-size: 11px; font-weight: 600; opacity: 0.88; }

.pz-bottom-dock.is-salon-dock {
  flex-wrap: nowrap;
}

.pz-mobile .pz-bottom-dock {
  width: calc(100vw - 16px);
  padding: 8px 8px;
  gap: 6px;
  border-radius: 16px;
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
  padding: 8px 12px;
}

.pz-mobile .pz-bottom-dock .pz-dock-btn {
  min-width: 0;
  padding: 6px 3px;
}

.pz-mobile .pz-bottom-dock .pz-dock-btn svg {
  width: 22px;
  height: 22px;
}

.pz-mobile .pz-bottom-dock .pz-btn-label {
  font-size: 10px;
  white-space: nowrap;
}

.pz-mobile .pz-bottom-dock .pz-btn-sub {
  font-size: 9px;
  white-space: nowrap;
}

.pz-wax-pip {
  position: absolute;
  top: -9px;
  right: -4px;
  min-width: 20px;
  height: 20px;
  padding: 0 5px;
  border-radius: 999px;
  background: radial-gradient(circle at 35% 30%, #EE7A88 0%, #C93B4E 55%, #751C29 100%);
  border: 1.5px solid #FAF4EA;
  color: #FFFDF8;
  font-family: var(--pz-font-mono);
  font-size: 10px;
  font-weight: 800;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 5px rgba(30,19,16,0.35);
  z-index: 2;
}

.pz-wax-pip.is-gold {
  background: radial-gradient(circle at 35% 30%, #FFF2B8 0%, #C89B3C 65%, #755312 100%);
  color: #2B1A12;
}

/* ====== WAX-SEALED LINEN FOLIO MODALS (120Hz INERTIAL SCROLL) ====== */
.pz-modal-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(24, 15, 11, 0.58);
  backdrop-filter: blur(4px);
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
  border-radius: 18px;
  background: linear-gradient(180deg, #FDF8EE 0%, #F2E7D5 100%);
  border: 3px solid var(--pz-brass);
  box-shadow: 0 24px 60px rgba(18,10,6,0.55), inset 0 0 0 2px rgba(255,255,255,0.65);
  overflow: hidden;
}

.pz-folio-sheet.is-compact { width: min(92vw, 480px); }

.pz-folio-head {
  flex-shrink: 0;
  padding: 14px 18px;
  background: linear-gradient(180deg, #2E4A43 0%, #223832 100%);
  border-bottom: 2.5px solid var(--pz-brass);
  color: #FAF4EA;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.pz-folio-head h2 {
  font-family: var(--pz-font-display);
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.pz-folio-tabs {
  flex-shrink: 0;
  display: flex;
  align-items: flex-end;
  gap: 6px;
  padding: 10px 14px 0;
  min-height: 44px;
  background: #E8DCC7;
  border-bottom: 2px solid var(--pz-brass);
  overflow-x: auto;
}

.pz-folio-tab {
  flex-shrink: 0;
  padding: 8px 14px;
  border-radius: 10px 10px 0 0;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.2;
  color: #5E4535;
  background: rgba(255,253,249,0.68);
  border: 1.5px solid rgba(200,155,60,0.45);
  border-bottom: none;
  white-space: nowrap;
}

.pz-folio-tab.is-active {
  background: #FDF8EE;
  color: var(--pz-ink);
  border-color: var(--pz-brass);
  box-shadow: 0 -2px 6px rgba(30,19,16,0.08);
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
  border-radius: 12px;
  background: #FFFDF8;
  border: 1.5px solid #D9C6A5;
  box-shadow: 0 2px 6px rgba(30,19,16,0.08);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.pz-card.is-highlight { border-color: var(--pz-brass); background: #FFFBF0; }
.pz-card-row { display: flex; align-items: center; gap: 10px; }

.pz-action-btn {
  padding: 7px 12px;
  border-radius: 10px;
  background: linear-gradient(180deg, #F3D986 0%, #C89B3C 100%);
  border: 1.5px solid #6E4F16;
  color: #2B1A12;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.pz-action-btn.is-secondary {
  background: linear-gradient(180deg, #FAF4EA 0%, #E7DAC4 100%);
  border-color: #9E8360;
}

.pz-action-btn.is-danger {
  background: linear-gradient(180deg, #E8677A 0%, #B82E42 100%);
  border-color: #6B1723;
  color: #FFFDF8;
}

.pz-action-btn:disabled { opacity: 0.45; cursor: not-allowed; }

.pz-pastry {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--pz-size, 48px);
  height: var(--pz-size, 48px);
  border-radius: 12px;
  background: linear-gradient(180deg, #FFFDF9 0%, #F4ECE0 100%);
  border: 1.5px solid #D8C8B4;
  flex-shrink: 0;
  overflow: hidden;
}

.pz-pastry-svg { width: 88%; height: 88%; display: block; }
.pz-pastry-atlas { display: block; background-repeat: no-repeat; }
.pz-pastry.is-locked { opacity: 0.55; filter: grayscale(0.8); }

/* Letterpress Receipt Tape inside Win Ribbon Box */
.pz-receipt-tape {
  margin: 10px 0;
  padding: 12px 14px;
  border-radius: 4px;
  background: #FFFDF7;
  border-top: 2px dashed #B59564;
  border-bottom: 2px dashed #B59564;
  font-family: var(--pz-font-mono);
  font-size: 12px;
}

.pz-toast {
  position: absolute;
  top: 84px;
  left: 50%;
  transform: translateX(-50%);
  padding: 8px 18px;
  border-radius: 999px;
  background: rgba(43,26,18,0.92);
  border: 1.8px solid var(--pz-brass);
  color: #FAF4EA;
  font-size: 13px;
  font-weight: 700;
  box-shadow: 0 8px 20px rgba(0,0,0,0.35);
  z-index: 40;
  pointer-events: none;
}

.pz-guild-rosette svg { width: 38px; height: 38px; display: block; }
.pz-wax-seal svg { width: 64px; height: 64px; display: block; }
`;
