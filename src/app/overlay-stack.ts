export type ActiveOverlay =
  | "NONE"
  | "PAUSE"
  | "BOX_FULL"
  | "STAGE_CLEAR"
  | "CLOCK_OUT"
  | "STAGE_MAP"
  | "CHEATSHEET";

export type StackOverlayId = Exclude<ActiveOverlay, "NONE">;

export class OverlayStack {
  private stack: StackOverlayId[] = [];

  public top(): ActiveOverlay {
    return this.stack[this.stack.length - 1] ?? "NONE";
  }

  public isEmpty(): boolean {
    return this.stack.length === 0;
  }

  public has(id: StackOverlayId): boolean {
    return this.stack.includes(id);
  }

  public push(id: StackOverlayId): void {
    this.stack = [...this.stack.filter((entry) => entry !== id), id];
  }

  public pop(): ActiveOverlay {
    this.stack = this.stack.slice(0, -1);
    return this.top();
  }

  public remove(id: StackOverlayId): void {
    this.stack = this.stack.filter((entry) => entry !== id);
  }

  public replaceAll(target: ActiveOverlay): void {
    this.stack = target === "NONE" ? [] : [target];
  }

  public clear(): void {
    this.stack = [];
  }

  public snapshot(): readonly StackOverlayId[] {
    return [...this.stack];
  }
}
