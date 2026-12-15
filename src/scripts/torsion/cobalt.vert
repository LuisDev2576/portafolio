#version 300 es
// Una sola malla biselada. Las posiciones y las normales locales comparten
// la misma rotación, de modo que el reflejo sigue la curvatura del borde.
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 exposure;
layout(location=3) in vec2 contour;

layout(location=4) in vec3 center;
layout(location=5) in vec3 axisA;
layout(location=6) in vec3 axisB;
layout(location=7) in vec3 tangent;
layout(location=8) in vec2 lighting;

uniform vec2 scale;
uniform vec2 spin;
uniform vec2 drift;
uniform float wave;
out vec3 color;

float saturate(float x) {
  return clamp(x, 0.0, 1.0);
}

void main() {
  mat3 axes = mat3(
    axisA * spin.x + axisB * spin.y,
    axisB * spin.x - axisA * spin.y,
    tangent
  );
  vec3 p = axes * position;
  vec3 n = axes * normal;
  vec3 rim = axes * vec3(contour, 0.0);
  vec3 view = center + p;
  gl_Position = vec4((view.xy + drift) * scale, -view.z / 6.0, 1.0);

  // Luz del cielo y tres reflejos suaves de estudio.
  float outside = saturate(0.46 + dot(rim, vec3(-0.18, 0.5, 0.17)) + 0.26*p.y + 0.07*center.y);
  float sky = saturate(0.48 + dot(n, vec3(-0.23, 0.43, 0.18)) + 0.12*p.y);
  float broad = max(0.0, dot(n, vec3(-0.56, 0.64, 0.527)));
  float hot = max(0.0, dot(n, vec3(0.42, 0.75, 0.51)));
  float blue = max(0.0, dot(n, vec3(0.76, -0.30, 0.575)));
  float white = 0.82*pow(broad,12.0) + 0.96*pow(hot,22.0) + 0.38*pow(blue,18.0);

  float face = exposure.x;
  float side = 1.0 - abs(normal.z);
  float gleam = 0.10 * pow(0.5 + 0.5*cos(lighting.y + wave), 7.0);
  float fill = face*(0.44 + outside*0.49 + sky*0.11) + 0.02 + lighting.x*0.07 + gleam + sky*0.12;
  float glint = white*(0.08 + face*0.30 + side*0.12) + exposure.y*(0.13 + 0.30*sky) + gleam*0.55;
  float steel = side*(0.33 + 0.33*sky + 0.25*outside);
  float shine = saturate(glint + steel*0.28);
  float strip = (center.x + 0.153 - 0.118*sin(wave) + 0.53*p.x - 0.05*p.y) / 0.286;
  float band = 0.75 / (1.0 + strip*strip);
  float kick = saturate((-center.x - 1.17)*1.5) * saturate((0.72 - center.z)*0.75);
  float panel = band*(0.42 + side*0.41 + sky*0.29)*(0.25 + face*0.75) + kick*(0.48 + 0.48*sky);

  vec3 cobalt = vec3(2.0 + 13.0*fill*fill, 11.0, 54.0)
      + fill  * vec3(11.0, 55.0, 133.0)
      + sky   * vec3(0.0, 13.0, 22.0)
      + steel * vec3(63.0, 64.0, 58.0)
      + shine * vec3(115.0, 110.0, 108.0)
      + panel * vec3(110.0, 83.0, 29.0);
  color = min(cobalt / 255.0, vec3(1.0));
}
