/**
 * Preview-only legacy silhouettes recovered from the app's original gallery.
 * Fixed-pixel details are capped before they can cross in narrow previews.
 */
export type LegacyFrameShape = 'panel' | 'tall' | 'v1' | 'v2' | 'v3' | 'v4' | 'v5' | 'v6' | 'v7' | 'live-right';

export function getLegacyFramePoints(shape: LegacyFrameShape, width: number, height: number): string {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 1 || height <= 1) return '';

  // Leave half a pixel beyond each edge for the centered one-pixel stroke.
  const w = width - 1;
  const h = height - 1;
  const cut = (px: number) => Math.min(px, w / 3, h / 3);
  const chamfer = (tl: number, tr: number, br: number, bl: number): [number, number][] => [
    [cut(tl), 0], [w - cut(tr), 0], [w, cut(tr)], [w, h - cut(br)],
    [w - cut(br), h], [cut(bl), h], [0, h - cut(bl)], [0, cut(tl)],
  ];
  let points: [number, number][];

  switch (shape) {
    case 'panel':
      points = chamfer(15, 15, 15, 15);
      break;
    case 'tall':
      points = chamfer(20, 40, 20, 20);
      break;
    case 'v1': {
      const c = cut(20);
      const halfNotch = Math.min(40, (w / 2 - c) * 0.9);
      points = [
        [c, 0], [w - c, 0], [w, c], [w, h - c], [w - c, h],
        [w / 2 + halfNotch, h], [w / 2, h - Math.min(10, h / 4)], [w / 2 - halfNotch, h],
        [c, h], [0, h - c], [0, c],
      ];
      break;
    }
    case 'v2':
      points = chamfer(20, 20, 30, 30);
      break;
    case 'v3':
      points = [[0, 0], [w * 0.8, 0], [w, Math.min(20, h / 3)], [w, h], [cut(20), h], [0, h - cut(20)]];
      break;
    case 'v4':
      points = chamfer(15, 0, 0, 15);
      break;
    case 'v5':
      points = chamfer(0, 0, 15, 0);
      break;
    case 'v6':
      points = chamfer(0, 15, 0, 0);
      break;
    case 'v7': {
      const halfNotch = Math.min(20, w / 3);
      points = [[0, 0], [w / 2 - halfNotch, 0], [w / 2, Math.min(10, h / 4)], [w / 2 + halfNotch, 0], [w, 0], [w, h], [0, h]];
      break;
    }
    case 'live-right':
      points = [[w * 0.15, 0], [w, 0], [w, h], [0, h]];
      break;
  }

  return points
    .filter(([x, y], index) => {
      if (index === 0) return true;
      if (index === points.length - 1 && x === points[0][0] && y === points[0][1]) return false;
      return x !== points[index - 1][0] || y !== points[index - 1][1];
    })
    .map(([x, y]) => (x + 0.5) + ',' + (y + 0.5))
    .join(' ');
}
