/**
 * Tiny zero-dependency DOM helpers for the Diegetic Craft Layer.
 *
 * Rendering model: every component owns a stable root element and re-renders its
 * inner markup ONLY when its data signature changes (no per-frame DOM churn).
 * Actions are encoded as JSON in `data-act` attributes and dispatched through a
 * single delegated listener, so re-rendering never leaks listeners.
 */
import type { UIAction } from "../contracts/types";

const ESCAPE_MAP: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** HTML-escape any text or attribute value interpolated into markup. */
export function esc(value: string | number): string {
  return String(value).replace(/[&<>"']/g, (ch) => ESCAPE_MAP[ch] ?? ch);
}

/** Encode a UI action into a safe `data-act` attribute string. */
export function act(action: UIAction): string {
  return `data-act="${esc(JSON.stringify(action))}"`;
}

/** Encode a press-and-hold action (destructive confirmations). */
export function holdAct(action: UIAction): string {
  return `data-hold-act="${esc(JSON.stringify(action))}"`;
}

export function parseAction(raw: string | undefined): UIAction | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && typeof (parsed as { type?: unknown }).type === "string") {
      return parsed as UIAction;
    }
  } catch {
    return null;
  }
  return null;
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  html?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

/** Set innerHTML only when the signature changed. Returns true when re-rendered. */
export class SignatureSlot {
  private signature = "";
  constructor(readonly host: HTMLElement) {}

  render(signature: string, build: () => string): boolean {
    if (signature === this.signature) return false;
    this.signature = signature;
    this.host.innerHTML = build();
    return true;
  }

  invalidate(): void {
    this.signature = "";
  }
}

export function setText(node: Element | null, text: string): void {
  if (node && node.textContent !== text) node.textContent = text;
}

export function toggleClass(node: Element, cls: string, on: boolean): void {
  if (node.classList.contains(cls) !== on) node.classList.toggle(cls, on);
}

export function setStyleVar(node: HTMLElement, name: string, value: string): void {
  if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value);
}

export function formatCoins(value: number): string {
  return Math.max(0, Math.floor(value)).toLocaleString("en-US");
}

export function clamp(value: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, value));
}

/** Deterministic small hash for procedural portrait / ornament variation. */
export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
