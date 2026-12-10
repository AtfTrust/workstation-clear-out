export type OverlayId =
  | "UPGRADE_DRAWER"
  | "UNLOCK_MODAL"
  | "CHECK_IN"
  | "DAILY_TASKS"
  | "SHELF_CATALOG"
  | "STAGE_MAP"
  | "PAUSE"
  | "BOX_FULL"
  | "STAGE_CLEAR";

export class OverlayStack {
  private readonly items: OverlayId[] = [];

  public top(): OverlayId | null {
    return this.items[this.items.length - 1] ?? null;
  }

  public isEmpty(): boolean {
    return this.items.length === 0;
  }

  public size(): number {
    return this.items.length;
  }

  public has(id: OverlayId): boolean {
    return this.items.includes(id);
  }

  public list(): readonly OverlayId[] {
    return [...this.items];
  }

  public push(id: OverlayId): OverlayId {
    const existingIndex = this.items.indexOf(id);
    if (existingIndex >= 0) {
      this.items.splice(existingIndex, 1);
    }
    this.items.push(id);
    return id;
  }

  public pop(): OverlayId | null {
    return this.items.pop() ?? null;
  }

  public remove(id: OverlayId): boolean {
    const idx = this.items.indexOf(id);
    if (idx < 0) return false;
    this.items.splice(idx, 1);
    return true;
  }

  public replaceAll(id: OverlayId): void {
    this.items.length = 0;
    this.items.push(id);
  }

  public clear(): void {
    this.items.length = 0;
  }
}
