/**
 * Deterministic binary min-heap in parallel typed arrays, shared by the fine A* and the portal
 * hierarchy so both searches use one allocation-free open set with identical tie-breaking.
 */
export class OpenSetMinHeap {
  private nodes: Int32Array;
  private costs: Float64Array;
  private priorities: Float64Array;
  private count = 0;
  private poppedNode = -1;
  private poppedCost = 0;

  constructor(capacity = 1024) {
    this.nodes = new Int32Array(capacity);
    this.costs = new Float64Array(capacity);
    this.priorities = new Float64Array(capacity);
  }

  get length(): number {
    return this.count;
  }

  /** Node index of the entry the last `pop` removed. */
  get lastNode(): number {
    return this.poppedNode;
  }

  /** Path cost of the entry the last `pop` removed. */
  get lastCost(): number {
    return this.poppedCost;
  }

  reset(): void {
    this.count = 0;
    this.poppedNode = -1;
    this.poppedCost = 0;
  }

  push(node: number, g: number, priority: number): void {
    if (this.count === this.nodes.length) this.grow();
    let index = this.count++;
    this.nodes[index] = node;
    this.costs[index] = g;
    this.priorities[index] = priority;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (!this.isHigherPriority(index, parent)) break;
      this.swap(index, parent);
      index = parent;
    }
  }

  pop(): void {
    if (this.count === 0) {
      this.poppedNode = -1;
      this.poppedCost = 0;
      return;
    }
    this.poppedNode = this.nodes[0]!;
    this.poppedCost = this.costs[0]!;
    this.count--;
    if (this.count === 0) return;
    this.nodes[0] = this.nodes[this.count]!;
    this.costs[0] = this.costs[this.count]!;
    this.priorities[0] = this.priorities[this.count]!;
    let index = 0;
    for (;;) {
      const left = index * 2 + 1;
      const right = left + 1;
      let best = index;
      if (left < this.count && this.isHigherPriority(left, best)) best = left;
      if (right < this.count && this.isHigherPriority(right, best)) best = right;
      if (best === index) break;
      this.swap(index, best);
      index = best;
    }
  }

  private isHigherPriority(a: number, b: number): boolean {
    const pa = this.priorities[a]!;
    const pb = this.priorities[b]!;
    return pa < pb || (pa === pb && this.nodes[a]! < this.nodes[b]!);
  }

  private swap(a: number, b: number): void {
    const node = this.nodes[a]!;
    this.nodes[a] = this.nodes[b]!;
    this.nodes[b] = node;
    const cost = this.costs[a]!;
    this.costs[a] = this.costs[b]!;
    this.costs[b] = cost;
    const priority = this.priorities[a]!;
    this.priorities[a] = this.priorities[b]!;
    this.priorities[b] = priority;
  }

  private grow(): void {
    const capacity = this.nodes.length * 2;
    const nodes = new Int32Array(capacity);
    nodes.set(this.nodes);
    this.nodes = nodes;
    const costs = new Float64Array(capacity);
    costs.set(this.costs);
    this.costs = costs;
    const priorities = new Float64Array(capacity);
    priorities.set(this.priorities);
    this.priorities = priorities;
  }
}
