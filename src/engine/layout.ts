import type { Part } from '../data/atlas';
import { SYSTEMS } from '../data/systems';

export type Cell = { x: number; y: number };
export type InventoryLayout = { cells: Map<number, Cell>; width: number; height: number };

const GAP = 0.035;
const MIN = 0.03;
const systemOrder = new Map(SYSTEMS.map((s, i) => [s.id, i]));

/**
 * Shelf-pack every visible mesh into a flat "inventory" wall. Pieces are grouped
 * by system first, then tallest first inside each group, so the wall reads in
 * colour bands. The wall's proportions follow the viewport so it fills the screen.
 */
export function packInventory(parts: Part[], visible: number[], aspect: number): InventoryLayout {
  const cards = visible.map((i) => {
    const [min, max] = parts[i].bounds;
    return {
      i,
      w: Math.max(MIN, max[0] - min[0]) + GAP,
      h: Math.max(MIN, max[1] - min[1]) + GAP,
      group: systemOrder.get(parts[i].system) ?? 99,
    };
  });
  const cells = new Map<number, Cell>();
  if (!cards.length) return { cells, width: 0, height: 0 };

  const area = cards.reduce((n, c) => n + c.w * c.h, 0);
  const widest = Math.max(...cards.map((c) => c.w));
  const shape = Math.max(0.55, Math.min(1.9, aspect));
  const rowWidth = Math.max(widest, Math.sqrt(area * shape) * 1.15);

  cards.sort((a, b) => a.group - b.group || b.h - a.h || a.i - b.i);

  let x = 0;
  let y = 0;
  let rowHeight = 0;
  let usedWidth = 0;
  let lastGroup = cards[0].group;
  for (const c of cards) {
    const newGroup = c.group !== lastGroup;
    if (x > 0 && (x + c.w > rowWidth || (newGroup && x > rowWidth * 0.7))) {
      x = 0;
      y += rowHeight;
      rowHeight = 0;
    }
    lastGroup = c.group;
    cells.set(c.i, { x: x + c.w / 2, y: -y - c.h / 2 });
    x += c.w;
    usedWidth = Math.max(usedWidth, x);
    rowHeight = Math.max(rowHeight, c.h);
  }
  const height = y + rowHeight;
  for (const cell of cells.values()) {
    cell.x -= usedWidth / 2;
    cell.y += height / 2;
  }
  return { cells, width: usedWidth, height };
}
