export interface PooledViewItem {
  readonly poolKey: string;
  active: boolean;
  resetState(): void;
}

export interface PoolWarmupSpec<T extends PooledViewItem> {
  readonly poolKey: string;
  readonly initialCount: number;
  readonly factory: () => T;
}

export const MAX_ACTIVE_POOL_NODES = 200;

export class NodePoolManager<T extends PooledViewItem> {
  private readonly freeLists = new Map<string, T[]>();
  private readonly activeSet = new Set<T>();
  private peakActiveCount = 0;
  private warmedUp = false;

  public warmup(specs: readonly PoolWarmupSpec<T>[]): void {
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

  public isWarmedUp(): boolean {
    return this.warmedUp;
  }

  public acquire(poolKey: string): T {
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

  public release(item: T): void {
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

  public getActiveCount(): number {
    return this.activeSet.size;
  }

  public getPeakActiveCount(): number {
    return this.peakActiveCount;
  }
}
