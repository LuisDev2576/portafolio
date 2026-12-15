import { halfLength, halfWidth, halfDepth, plates, zoom, type Frame } from './model';

// Permite conservar el mismo movimiento si el dispositivo no ofrece WebGL.
// La profundidad de los centros es fija, por lo que el orden se calcula una vez.
export function canvas2d(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const ordered = [...plates].sort((a, b) => a.center[2] - b.center[2]);
  const face = new Path2D();
  face.roundRect(-halfLength, -halfWidth, 2 * halfLength, 2 * halfWidth, 0.04);
  const paint = ctx.createLinearGradient(0, -halfWidth, 0, halfWidth);
  for (const [offset, color] of [
    [0, '#b2d4ff'],
    [0.06, '#2859cc'],
    [0.24, '#0b225c'],
    [0.5, '#07174a'],
    [0.76, '#0b225c'],
    [0.94, '#2859cc'],
    [1, '#b2d4ff'],
  ] as const)
    paint.addColorStop(offset, color);

  return (frame: Frame) => {
    const unit = zoom * canvas.width;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineJoin = 'round';
    for (const { center, long, short, normal, light } of ordered) {
      const x = canvas.width / 2 + (center[0] + frame.x) * unit;
      const y = canvas.height / 2 - (center[1] + frame.y) * unit;
      const ax = long[0] * frame.cos + short[0] * frame.sin;
      const ay = long[1] * frame.cos + short[1] * frame.sin;
      const az = long[2] * frame.cos + short[2] * frame.sin;
      const bx = short[0] * frame.cos - long[0] * frame.sin;
      const by = short[1] * frame.cos - long[1] * frame.sin;
      const bz = short[2] * frame.cos - long[2] * frame.sin;
      const nx = normal[0] * halfDepth;
      const ny = normal[1] * halfDepth;
      const side = Math.sign(normal[2]);
      // Se proyectan los dos cantos visibles y la cara más próxima.
      ctx.setTransform(unit, 0, 0, -unit, x, y);
      ctx.strokeStyle = '#98bdff';
      ctx.lineWidth = 0.006;
      const edge = (cx: number, cy: number, dx: number, dy: number, sky: number) => {
        ctx.beginPath();
        ctx.moveTo(cx - dx - nx, cy - dy - ny);
        ctx.lineTo(cx - dx + nx, cy - dy + ny);
        ctx.lineTo(cx + dx + nx, cy + dy + ny);
        ctx.lineTo(cx + dx - nx, cy + dy - ny);
        ctx.closePath();
        ctx.fillStyle = 'hsl(220 83% ' + (53 + sky * 17 + light * 10) + '%)';
        ctx.fill();
        ctx.stroke();
      };
      const a = Math.sign(az) * halfLength;
      const b = Math.sign(bz) * halfWidth;
      edge(ax * a, ay * a, bx * halfWidth, by * halfWidth, ay * Math.sign(az));
      edge(bx * b, by * b, ax * halfLength, ay * halfLength, by * Math.sign(bz));
      ctx.setTransform(
        ax * unit,
        -ay * unit,
        bx * unit,
        -by * unit,
        x + side * nx * unit,
        y - side * ny * unit,
      );
      ctx.fillStyle = paint;
      ctx.fill(face);
      ctx.stroke(face);
    }
  };
}
