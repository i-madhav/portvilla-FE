/* The road's shape, in percent of its box: it climbs, and it is never straight. */

type XY = [number, number];

/** Wide, it runs left to right; tall, it climbs from the bottom, stepping from side to side. */
export function roadPoints(count: number, tall: boolean): XY[] {
  if (count === 1) return [tall ? [42, 50] : [28, 46]];
  return Array.from({ length: count }, (_, i): XY => {
    const t = i / (count - 1);
    if (tall) return [i % 2 === 0 ? 42 : 58, 90 - t * 80];
    const wobble = i === 0 || i === count - 1 ? 0 : i % 2 === 1 ? -13 : 11;
    return [8 + t * 82, 78 - t * 60 + wobble];
  });
}

/** A smooth line through every point, leaving each the way it is going. */
export function roadPath(points: XY[], tall: boolean): string {
  return points.map(([x, y], i) => {
    if (i === 0) return `M${x} ${y}`;
    const [a, b] = points[i - 1];
    return tall
      ? `C${a} ${(b + y) / 2} ${x} ${(b + y) / 2} ${x} ${y}`
      : `C${(a + x) / 2} ${b} ${(a + x) / 2} ${y} ${x} ${y}`;
  }).join('');
}
