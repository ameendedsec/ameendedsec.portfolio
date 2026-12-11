export const directions = [
  { bit: 1, opposite: 4, dx: 0, dy: -1, name: "up" },
  { bit: 2, opposite: 8, dx: 1, dy: 0, name: "right" },
  { bit: 4, opposite: 1, dx: 0, dy: 1, name: "down" },
  { bit: 8, opposite: 2, dx: -1, dy: 0, name: "left" }
];

export function rotate(mask, turns = 1) {
  for (let turn = 0; turn < turns; turn++) mask = ((mask << 1) | (mask >> 3)) & 15;
  return mask;
}

export function trace(tiles, size, start, end) {
  const previous = new Map([[start, null]]);
  const queue = [start];
  for (const index of queue) {
    const x = index % size;
    const y = Math.floor(index / size);
    for (const { bit, opposite, dx, dy } of directions) {
      const nx = x + dx;
      const ny = y + dy;
      if (!(tiles[index] & bit) || nx < 0 || nx >= size || ny < 0 || ny >= size) continue;
      const neighbor = ny * size + nx;
      if (!(tiles[neighbor] & opposite) || previous.has(neighbor)) continue;
      previous.set(neighbor, index);
      queue.push(neighbor);
    }
  }

  const path = [];
  if (previous.has(end)) {
    for (let index = end; index !== null; index = previous.get(index)) path.unshift(index);
  }
  return { connected: new Set(queue), path };
}

function layout(name, size, path, seed) {
  const shapes = [3, 5, 6, 9, 10, 12, 7, 11, 13, 14];
  const solution = Array.from({ length: size ** 2 }, (_, index) => shapes[(index * 41 + seed) % shapes.length]);
  const start = path[0];
  const end = path.at(-1);
  path.forEach((index) => { solution[index] = 0; });
  for (let step = 1; step < path.length; step++) {
    const from = path[step - 1];
    const to = path[step];
    const delta = to - from;
    const direction = directions.find(({ dx, dy }) => delta === dy * size + dx);
    solution[from] |= direction.bit;
    solution[to] |= direction.opposite;
  }
  const initial = solution.map((mask, index) =>
    index === start || index === end ? mask : rotate(mask, (index * 7 + seed) % 4)
  );
  if (trace(initial, size, start, end).path.length) initial[path[1]] = rotate(initial[path[1]]);
  return { name, size, path, start, end, initial, solution };
}

export const layouts = [
  layout("01 / Relay · 4 × 4", 4, [4, 5, 1, 2, 6, 10, 11], 7),
  layout("02 / Switchback · 5 × 5", 5, [5, 6, 11, 16, 17, 12, 7, 8, 9, 14], 3),
  layout("03 / Rooftop loop · 6 × 6", 6, [6, 7, 1, 2, 3, 9, 15, 14, 20, 26, 27, 28, 22, 16, 17], 5)
];
