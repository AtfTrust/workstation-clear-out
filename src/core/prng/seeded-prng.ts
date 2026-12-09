/**
 * 确定性 32-bit 伪随机数生成器（基于 Mulberry32 算法）
 */
export class SeededPRNG {
  private state: number;

  public constructor(seed: number) {
    const normalized = seed >>> 0;
    this.state = normalized === 0 ? 0x6d2b79f5 : normalized;
  }

  public getState(): number {
    return this.state >>> 0;
  }

  public nextFloat(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  public nextInt(minInclusive: number, maxInclusive: number): number {
    if (maxInclusive <= minInclusive) {
      return Math.trunc(minInclusive);
    }
    const span = Math.trunc(maxInclusive) - Math.trunc(minInclusive) + 1;
    return Math.trunc(minInclusive) + Math.floor(this.nextFloat() * span);
  }

  public pick<T>(items: readonly T[]): T {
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

  public shuffle<T>(items: readonly T[]): T[] {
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

  public fork(salt: number): SeededPRNG {
    const mixed = (this.state ^ Math.imul(salt >>> 0, 0x9e3779b1)) >>> 0;
    return new SeededPRNG(mixed);
  }
}
