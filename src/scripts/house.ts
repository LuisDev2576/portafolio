// La maqueta se almacena como una paleta RGB seguida de cajas o mallas en milímetros.
// Se descomprime una sola vez y únicamente al activar la demo 3D.
async function readHouse() {
  const res = await fetch('/media/casa-sonada/maqueta.bin');
  if (!res.ok || !res.body) throw new Error('No se pudo cargar la maqueta');
  const stream = res.body.pipeThrough(new DecompressionStream('deflate'));
  const raw = new DataView(await new Response(stream).arrayBuffer());
  let pos = 0;
  const byte = () => raw.getUint8(pos++),
    short = () => {
      const n = raw.getInt16(pos, true);
      pos += 2;
      return n;
    };
  const palette = Array.from({ length: byte() }, () => [byte(), byte(), byte()]);
  const vertices: number[] = [],
    faces: number[] = [];
  const unit = [
    0, 2, 1, 1, 2, 3, 4, 5, 6, 6, 5, 7, 0, 1, 4, 4, 1, 5, 2, 6, 3, 3, 6, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5,
    5, 3, 7,
  ];
  while (pos < raw.byteLength) {
    const color = palette[byte()],
      n = short(),
      base = vertices.length / 3;
    function push(x: number, y: number, z: number) {
      vertices.push(x * 0.001 - 7.5, y * 0.001 - 15, z * 0.001 - 0.55);
    }
    function tri(ia: number, ib: number, ic: number) {
      const a = (base + ia) * 3,
        b = (base + ib) * 3,
        c = (base + ic) * 3;
      const dx = vertices[b] - vertices[a],
        dy = vertices[b + 1] - vertices[a + 1],
        dz = vertices[b + 2] - vertices[a + 2];
      const ex = vertices[c] - vertices[a],
        ey = vertices[c + 1] - vertices[a + 1],
        ez = vertices[c + 2] - vertices[a + 2];
      const x = dy * ez - dz * ey,
        y = dz * ex - dx * ez,
        z = dx * ey - dy * ex;
      const norm = Math.hypot(x, y, z);
      if (norm < 0.0000001) return;
      const light = (-0.34 * x - 0.48 * y + 0.84 * z) / norm;
      const sh = 0.68 + 0.433 * Math.max(0, light) + 0.035 * Math.min(0, light);
      const [r, g, bv] = color.map((v, k) =>
        Math.min(
          255,
          Math.max(0, Math.round((v * (k === 0 ? 1.017 : k === 2 ? 0.96 : 1) - 8) * sh + 3)),
        ),
      );
      faces.push(a, b, c, r, g, bv);
    }
    if (!n) {
      const x = short(),
        X = short(),
        y = short(),
        Y = short(),
        z = short(),
        Z = short();
      for (let j = 0; j < 8; j++) push(j & 1 ? X : x, j & 2 ? Y : y, j & 4 ? Z : z);
      for (let j = 0; j < unit.length; j += 3) tri(unit[j], unit[j + 1], unit[j + 2]);
    } else {
      const count = short();
      for (let j = 0; j < n; j++) push(short(), short(), short());
      const k = n > 255 ? short : byte;
      for (let j = 0; j < count; j++) tri(k(), k(), k());
    }
  }
  return { vertices: new Float32Array(vertices), faces: new Uint32Array(faces) };
}

// Proyección ortográfica con prueba de profundidad. Al arrastrar se reduce la
// resolución y se omite el sombreado de contacto para mantener la respuesta.
function drawPlan(
  canvas: HTMLCanvasElement,
  geometry: Awaited<ReturnType<typeof readHouse>>,
  angle: number,
  pitch: number,
  moving = false,
) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  const scale = Math.min(moving ? 1 : 2.2, (moving ? 540 : 1440) / Math.max(w, h));
  const width = Math.round(w * scale),
    height = Math.round(h * scale);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const ctx = canvas.getContext('2d')!,
    pixels = ctx.createImageData(width, height),
    rgba = pixels.data;
  const depth = new Float32Array(width * height);
  depth.fill(-100);
  const t = (angle * Math.PI) / 180,
    s = Math.sin(t),
    c = Math.cos(t),
    v = (pitch * Math.PI) / 180,
    d = Math.sin(v),
    e = Math.cos(v);
  const m = Math.min(
    width / (Math.abs(c) * 15 + Math.abs(s) * 30 + 2),
    height / ((Math.abs(c) * 30 + Math.abs(s) * 15) * d + 2.4 * e + 2),
  );
  const { vertices: vs, faces: fs } = geometry,
    P = new Float32Array(vs.length);
  for (let i = 0; i < vs.length; i += 3) {
    const x = vs[i],
      y = vs[i + 1],
      z = vs[i + 2],
      f = s * x - c * y;
    P[i] = width / 2 + (c * x + s * y) * m;
    P[i + 1] = height / 2 + (d * f - e * z) * m;
    P[i + 2] = e * f + d * z;
  }
  for (let i = 0; i < fs.length; i += 6) {
    const a = fs[i],
      b = fs[i + 1],
      k = fs[i + 2],
      x = P[a],
      y = P[a + 1],
      z = P[a + 2];
    const x1 = P[b],
      y1 = P[b + 1],
      x2 = P[k],
      y2 = P[k + 1];
    const ux = x1 - x,
      uy = y1 - y,
      uz = P[b + 2] - z,
      vx = x2 - x,
      vy = y2 - y,
      vz = P[k + 2] - z;
    const det = ux * vy - uy * vx;
    if (Math.abs(det) < 0.0001) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(x, x1, x2))),
      xM = Math.min(width - 1, Math.floor(Math.max(x, x1, x2)));
    const y0 = Math.max(0, Math.ceil(Math.min(y, y1, y2))),
      yM = Math.min(height - 1, Math.floor(Math.max(y, y1, y2)));
    const dp = vy / det,
      dq = -uy / det;
    for (let j = y0; j <= yM; j++) {
      let p = (vy * (x0 - x) - vx * (j - y)) / det,
        q = (ux * (j - y) - uy * (x0 - x)) / det;
      for (let l = x0, idx = j * width + x0; l <= xM; l++, idx++, p += dp, q += dq) {
        if (p < -0.0001 || q < -0.0001 || p + q > 1.0001) continue;
        const surface = z + p * uz + q * vz;
        if (surface < depth[idx]) continue;
        depth[idx] = surface;
        const u = idx * 4;
        rgba[u] = fs[i + 3];
        rgba[u + 1] = fs[i + 4];
        rgba[u + 2] = fs[i + 5];
        rgba[u + 3] = 255;
      }
    }
  }
  if (!moving) {
    const radius = Math.max(3, Math.round(m * 0.25)),
      near = Math.max(1, Math.round(radius * 0.33));
    const offsets = [1, -1, width, -width, width + 1, width - 1, -width + 1, -width - 1];
    const taps = offsets.flatMap((n) => [n * near, n * radius]);
    for (let i = radius * width; i < depth.length - radius * width; i++) {
      if (depth[i] < -50) continue;
      let occ = 0;
      for (let j = 0; j < 16; j++) {
        const f = depth[i + taps[j]] - depth[i];
        if (f > (j % 2 ? 0.3 : 0.11) && f < 3.8) occ += Math.min(1, f * 2.5);
      }
      const factor = 1 - occ * 0.035;
      rgba[i * 4] *= factor;
      rgba[i * 4 + 1] *= factor;
      rgba[i * 4 + 2] *= factor;
    }
  }
  ctx.putImageData(pixels, 0, 0);
}

export async function mountHouse(root: HTMLElement) {
  const canvas = root.querySelector('canvas')!;
  const status = root.querySelector<HTMLElement>('[data-model-status]')!;
  const stage = canvas.parentElement!;
  const toolbar = root.querySelector<HTMLElement>('.model-toolbar [role=group]')!;
  status.textContent = 'Cargando maqueta…';
  toolbar.hidden = true;
  const geometry = await readHouse();
  if (!canvas.getContext('2d')) throw new Error('Canvas no disponible');
  let frame = 0;
  let angle = 32;
  let pitch = 53;
  let drag: { id: number; x: number; y: number; angle: number; pitch: number } | undefined;
  const render = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (canvas.clientWidth === 0 || canvas.clientHeight === 0) return;
      drawPlan(canvas, geometry, angle, pitch, !!drag);
      stage.classList.add('ready');
    });
  };

  const observer = new ResizeObserver(render);
  observer.observe(canvas);
  canvas.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0 || !ev.isPrimary) return;
    drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, angle, pitch };
    canvas.setPointerCapture(ev.pointerId);
  });
  canvas.addEventListener('pointermove', (ev) => {
    if (!drag || drag.id !== ev.pointerId) return;
    angle = (drag.angle + ((ev.clientX - drag.x) * 220) / canvas.clientWidth) % 360;
    pitch = Math.min(88, Math.max(24, drag.pitch + ((ev.clientY - drag.y) * 96) / canvas.clientHeight));
    render();
  });
  canvas.addEventListener('lostpointercapture', (ev) => {
    if (!drag || drag.id !== ev.pointerId) return;
    drag = undefined;
    render();
  });
  for (const button of toolbar.querySelectorAll<HTMLButtonElement>('[data-rotation]')) {
    button.addEventListener('click', () => {
      const step = Number(button.dataset.rotation);
      angle = step ? (angle + step) % 360 : 32;
      if (!step) pitch = 53;
      render();
    });
  }
  status.textContent = 'Arrastra para girar';
  toolbar.hidden = false;
  render();
}
