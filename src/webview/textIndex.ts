/** Maps between positions on the page and offsets in its plain text. */
export class TextIndex {
  readonly text: string;
  private readonly nodes: Text[] = [];
  private readonly starts: number[] = [];

  constructor(root: Node) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const parts: string[] = [];
    let length = 0;
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      this.nodes.push(node);
      this.starts.push(length);
      parts.push(node.data);
      length += node.data.length;
    }
    this.text = parts.join('');
  }

  range(start: number, end: number): Range {
    const r = document.createRange();
    const a = this.firstWhere(i => this.starts[i] > start) - 1;
    const b = this.firstWhere(i => this.starts[i] >= end) - 1;
    r.setStart(this.nodes[a], start - this.starts[a]);
    r.setEnd(this.nodes[b], end - this.starts[b]);
    return r;
  }

  offset(container: Node, offset: number): number {
    const point = document.createRange();
    point.setStart(container, offset);
    const i = this.firstWhere(n => point.comparePoint(this.nodes[n], 0) >= 0);
    if (container.nodeType === Node.TEXT_NODE) {
      const own = this.nodes[i] === container ? i : i - 1;
      if (this.nodes[own] === container) return this.starts[own] + offset;
    }
    return this.starts[i] ?? this.text.length;
  }

  private firstWhere(test: (i: number) => boolean): number {
    let low = 0;
    let high = this.nodes.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (test(mid)) high = mid;
      else low = mid + 1;
    }
    return low;
  }
}
