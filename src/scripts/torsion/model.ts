const { sin, cos, PI, hypot } = Math;
const tau = 2 * PI;
export const revolution = 18_000;
export const halfLength = 0.67;
export const halfWidth = 0.24;
export const halfDepth = 0.0185;
export const zoom = 0.197;

type Vec3 = [number, number, number];

// Una cámara ortográfica fija. Los extremos de las láminas nunca intervienen
// en el encuadre, ni siquiera cuando cambia la silueta.
const azimuth = -Math.atan(0.33);
const tilt = Math.atan(0.4 / hypot(1, 0.33));
const roll = (4 * PI) / 180;
function project(x: number, y: number, z: number): Vec3 {
  const right = cos(azimuth) * x + sin(azimuth) * y;
  const far = -sin(azimuth) * x + cos(azimuth) * y;
  const up = sin(tilt) * far + cos(tilt) * z;
  return [
    cos(roll) * right - sin(roll) * up,
    sin(roll) * right + cos(roll) * up,
    -cos(tilt) * far + sin(tilt) * z,
  ];
}

// Cada lámina gira sobre la tangente a un anillo ondulado. Se calcula una
// sola vez la orientación inicial de las 128 láminas en el espacio de cámara.
export const plates = Array.from({ length: 128 }, (_, i) => {
  const t = (i * tau) / 128;
  const radius = 1.63;
  const height = 0.313 * sin(2 * t + 1);
  const slope = 0.626 * cos(2 * t + 1);
  const length = hypot(radius, slope);
  const up = project((sin(t) * slope) / length, (-cos(t) * slope) / length, radius / length);
  const radial = project(cos(t), sin(t), 0);
  const angle = 1.5 * t + 0.2;
  return {
    center: project(radius * cos(t), radius * sin(t), height),
    normal: project((-radius * sin(t)) / length, (radius * cos(t)) / length, slope / length),
    long: up.map((v, j) => v * cos(angle) + radial[j] * sin(angle)),
    short: up.map((v, j) => radial[j] * cos(angle) - v * sin(angle)),
    light: 0.5 + 0.5 * cos(t - azimuth + 1.7),
    t,
  };
});

// La torsión es uniforme. La órbita elíptica cambia de dirección de forma
// gradual y el centro sigue avanzando incluso en el punto más alto o bajo.
export function frame(milliseconds: number) {
  const angle = (tau * (milliseconds % revolution)) / revolution;
  return {
    cos: cos(angle),
    sin: sin(angle),
    x: 0.036 * cos(2 * angle),
    y: 0.068 * sin(2 * angle),
    wave: 2 * angle,
  };
}

export type Frame = ReturnType<typeof frame>;
