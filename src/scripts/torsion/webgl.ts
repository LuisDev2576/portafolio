import vertexShader from './cobalt.vert?raw';
import { halfLength, halfWidth, halfDepth, plates, zoom, type Frame } from './model';

const fragmentShader = `#version 300 es
precision mediump float;
in vec3 color;
out vec4 pixel;
void main() { pixel = vec4(color, 1.0); }
`;

// Secciones sucesivas desde el centro de una cara hasta el de la opuesta.
// Cada fila contiene sangría, profundidad, inclinación, exposición y brillo.
function plateMesh() {
  const front = [
    [0.124, halfDepth, 0, 0.06, 0],
    [0.041, halfDepth, 0, 0.29, 0],
    [0.009, halfDepth, 0, 0.84, 0],
    [0.0026, 0.0159, 0.71, 0.97, 1],
    [0, 0.0095, 1, 1, 0.4],
  ];
  const back = [...front].reverse().map(([d, z, ...rest]) => [d, -z, ...rest]);
  const vertices: number[] = [];
  const triangles: number[] = [];
  const steps = 5;
  const ring = steps * 4;
  for (const [inset, z, bevel, light, edge] of [...front, ...back]) {
    const r = Math.max(0.008, 0.0456 - inset);
    const nz = Math.sign(z) * Math.sqrt(1 - bevel ** 2);
    for (let i = 0; i < ring; i++) {
      const corner = Math.floor(i / steps);
      const angle = ((corner + (i % steps) / (steps - 1)) * Math.PI) / 2;
      const x = corner === 0 || corner === 3 ? 1 : -1;
      const y = corner < 2 ? 1 : -1;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      vertices.push(
        (halfLength - inset - r) * x + r * dx,
        (halfWidth - inset - r) * y + r * dy,
        z,
        dx * bevel,
        dy * bevel,
        nz,
        light,
        edge,
        dx,
        dy,
      );
    }
  }

  const last = (front.length + back.length - 1) * ring;
  for (let i = 1; i < ring - 1; i++) {
    triangles.push(0, i, i + 1, last, last + i + 1, last + i);
  }
  for (let a = 0; a < last; a++) {
    const b = (a + 1) % ring === 0 ? a + 1 - ring : a + 1;
    triangles.push(a, a + ring, b, b, a + ring, b + ring);
  }
  return { vertices, indices: new Uint16Array(triangles) };
}

export function webgl(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', {
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  });
  if (!gl) return null;

  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexShader],
    [gl.FRAGMENT_SHADER, fragmentShader],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  gl.useProgram(program);

  // La malla y las bases locales permanecen en la GPU durante toda la sesión.
  const attributes = (values: number[], sizes: number[], first: number, divisor: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW);
    const stride = sizes.reduce((sum, size) => sum + size, 0);
    let offset = 0;
    for (const [i, size] of sizes.entries()) {
      const index = first + i;
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index, size, gl.FLOAT, false, 4 * stride, 4 * offset);
      gl.vertexAttribDivisor(index, divisor);
      offset += size;
    }
  };
  const { vertices, indices } = plateMesh();
  attributes(vertices, [3, 3, 2, 2], 0, 0);
  const instances = plates.flatMap((p) => [
    ...p.center,
    ...p.long,
    ...p.short,
    ...p.normal,
    p.light,
    3 * p.t,
  ]);
  attributes(instances, [3, 3, 3, 3, 2], 4, 1);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  const scale = gl.getUniformLocation(program, 'scale');
  const spin = gl.getUniformLocation(program, 'spin');
  const drift = gl.getUniformLocation(program, 'drift');
  const wave = gl.getUniformLocation(program, 'wave');
  return (frame: Frame) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(scale, 2 * zoom, (2 * zoom * canvas.width) / canvas.height);
    gl.uniform2f(spin, frame.cos, frame.sin);
    gl.uniform2f(drift, frame.x, frame.y);
    gl.uniform1f(wave, frame.wave);
    gl.drawElementsInstanced(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0, plates.length);
  };
}
