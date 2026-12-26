/** How much of the light at the centre gets past the rings to a spot on the lock. */
const light = `
uniform vec3 uSpin;
const vec3 RINGS = vec3(.56, .93, 1.3);
const float HALF = .125, GAP = .6, PI = 3.14159265;
float opening(float a, float spin, float soft) {
  float d = abs(mod(a - spin + PI, 2. * PI) - PI);
  return 1. - smoothstep(GAP - soft, GAP + soft * .4, d);
}
float reach(vec2 p) {
  float r = length(p), a = atan(p.y, p.x), s = .05 + r * .025, v = 1.;
  v *= mix(1., opening(a, uSpin.x, s), smoothstep(RINGS.x - HALF, RINGS.x + HALF, r));
  v *= mix(1., opening(a, uSpin.y, s), smoothstep(RINGS.y - HALF, RINGS.y + HALF, r));
  v *= mix(1., opening(a, uSpin.z, s), smoothstep(RINGS.z - HALF, RINGS.z + HALF, r));
  return v;
}`;

const place = `
uniform vec2 uCentre, uScale;
uniform float uDepth;
uniform mat3 uTilt;
vec4 project(vec3 p) {
  float w = max((uDepth - p.z) / uDepth, .001);
  // Near and far are .04 and 4 in these units.
  return vec4(uCentre * w + p.xy * uScale, 1.0202 * w - .0808, w);
}`;

export const solidVertex = `
attribute vec3 aPosition, aNormal;
uniform float uTurn;
uniform vec3 uMove;
varying vec3 vLock, vWorld, vNormal;
${place}
void main() {
  float c = cos(uTurn), s = sin(uTurn);
  mat3 spin = mat3(c, s, 0., -s, c, 0., 0., 0., 1.);
  vLock = spin * aPosition + uMove;
  vWorld = uTilt * vLock;
  vNormal = uTilt * (spin * aNormal);
  gl_Position = project(vWorld);
}`;

export const solidFragment = `
precision highp float;
varying vec3 vLock, vWorld, vNormal;
uniform float uDepth, uKind, uGlow, uPower, uHover;
uniform mat3 uTilt;
${light}
float hash(float n) { return fract(sin(n * 91.345) * 43758.5453); }
float lines(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }

// A dark studio with a white panel above, a magenta one on the left and a violet one below.
vec3 studio(vec3 r) {
  vec3 c = mix(vec3(.018, .006, .035), vec3(.10, .035, .17), smoothstep(-.6, .9, r.y));
  c += vec3(1., .94, 1.) * 1.9 * smoothstep(.30, .52, r.y) * smoothstep(.95, .6, r.y) * smoothstep(.75, .15, abs(r.x - .15));
  c += vec3(.95, .12, .52) * 1.5 * smoothstep(-.35, -.75, r.x) * smoothstep(.8, .2, abs(r.y));
  c += vec3(.42, .16, .85) * .9 * smoothstep(-.35, -.8, r.y);
  c += vec3(1., .5, .16) * .8 * smoothstep(.65, .9, r.x) * smoothstep(.6, .1, abs(r.y + .1));
  return c;
}
float brushed(vec3 h, vec3 t, float tight) { float d = dot(h, t); return pow(max(1. - d * d, 0.), tight); }

void main() {
  vec3 n = normalize(vNormal), v = normalize(vec3(0., 0., uDepth) - vWorld);
  float r = length(vLock.xy), facing = max(dot(n, v), 0.);
  vec3 radial = normalize(vec3(vLock.xy, 0.) + 1e-4), tangent = uTilt * vec3(-radial.y, radial.x, 0.);
  float flatTop = smoothstep(.9, .99, dot(n, uTilt * vec3(0., 0., 1.)));
  vec3 base, colour;
  float metal = 1., rough = 0.;

  if (uKind < .5) {            // shield
    float mixer = smoothstep(-1.5, 1.6, vLock.x * .75 + vLock.y * .6);
    base = mix(vec3(.34, .02, .16), vec3(.13, .035, .27), mixer);
    // Shallow turned grooves inside the dial.
    float dial = smoothstep(1.66, 1.63, r) * flatTop;
    float groove = sin(r * 150.) * .06 * dial;
    n = normalize(n + (uTilt * radial) * groove);
    base *= mix(1., .42, dial);
    base *= 1. - .75 * smoothstep(.02, .0, abs(r - 1.66)) * flatTop;
    rough = .25;
  } else if (uKind < 1.5) {    // rings
    base = mix(vec3(.80, .72, .86), vec3(1., .97, 1.), uHover);
    rough = .1;
  } else if (uKind < 2.5) {    // shackle
    base = vec3(.86, .80, .92);
  } else if (uKind < 3.5) {    // signal and core
    float edge = pow(1. - facing, 2.);
    float hot = smoothstep(.19, .0, r) * .8;
    colour = mix(vec3(1.25, .27 + hot, .02 + hot * .55), vec3(.95, .14, .01), edge) * uGlow;
    gl_FragColor = vec4(pow(colour / (colour * .35 + .85), vec3(.4545)) * min(uGlow, 1.), min(uGlow, 1.));
    return;
  } else {                     // dial marks
    base = vec3(.62, .5, .72);
    rough = .3;
  }

  vec3 ref = reflect(-v, n);
  colour = studio(ref) * base * (1. - rough);
  colour += base * (.05 + .10 * max(n.y * .6 + n.z * .4, 0.));

  // Fine lines around the rings and dial stretch highlights into the streaks you see on real turned metal.
  float turned = flatTop * (uKind < .5 ? step(r, 1.63) * .30 : uKind < 1.5 ? 1. : 0.);
  if (turned > 0.) {
    float grain = .72 + .5 * lines(r * 190.) * lines(r * 53. + 7.);
    vec3 l1 = normalize(vec3(.35, .8, .75)), l2 = normalize(vec3(-.85, .1, .7)), l3 = normalize(vec3(.5, -.75, .6));
    vec3 streaks = vec3(1., .95, 1.) * 1.45 * brushed(normalize(l1 + v), tangent, 60.)
      + vec3(1., .20, .60) * 1.15 * brushed(normalize(l2 + v), tangent, 80.)
      + vec3(.50, .26, 1.) * 1.0 * brushed(normalize(l3 + v), tangent, 60.);
    colour = mix(colour, base * (.028 + streaks * grain * .95), turned);
  }
  colour += vec3(.55, .28, .9) * pow(1. - facing, 4.) * .55;

  // The light inside. It only travels where the openings let it.
  vec3 to = -vec3(vLock.xy, vLock.z - .2);
  float far = length(to);
  vec3 lampDirection = uTilt * (to / far);
  float seen = reach(vLock.xy * .985);
  float wrap = max(dot(n, lampDirection), 0.) + .35 * flatTop * step(uKind, .5);
  float top = flatTop * step(.5, uKind) * .06;
  vec3 lamp = vec3(1., .30, .035) * min(uPower, 1.8) * (wrap + top) * seen / (.22 + far * far * .75);
  colour += lamp * (uKind < .5 ? .55 : .9) * mix(base, vec3(1.), .5);

  // Rings darken the dial beside them.
  if (uKind < .5 && flatTop > .5) {
    vec3 gap = abs(vec3(r) - RINGS) - HALF;
    float near = min(gap.x, min(gap.y, gap.z));
    colour *= mix(1., smoothstep(-.02, .11, near) * .75 + .25, 1. - seen * .7);
  }
  colour = colour / (colour * .42 + .72);
  gl_FragColor = vec4(pow(max(colour, 0.), vec3(.4545)), 1.);
}`;

export const beamVertex = `
attribute vec2 aPosition;
varying vec2 vAt;
${place}
void main() {
  vAt = aPosition * 14.;
  gl_Position = project(uTilt * vec3(vAt, .2));
}`;

/** Light hanging in the air, inside the lock and out across the page. */
export const beamFragment = `
precision highp float;
varying vec2 vAt;
uniform float uPower, uTime, uOpen;
${light}
float hash(float n) { return fract(sin(n * 91.345) * 43758.5453); }
float noise(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.), f * f * (3. - 2. * f)); }
void main() {
  float r = length(vAt), a = atan(vAt.y, vAt.x), seen = reach(vAt);
  float rays = .62 + .55 * noise(a * 17. + uTime * .22) * noise(a * 41. - uTime * .16 + 9.);
  float outside = smoothstep(1.45, 1.75, r);
  float air = seen * rays * (.26 / (.34 + r * .55)) * mix(.62, .2 + uOpen * 1.5, outside) * smoothstep(13., 2., r);
  float halo = exp(-r * 5.5) * .32 + exp(-r * 1.3) * .07;
  float ripple = uOpen * exp(-abs(r - fract(uTime * .16) * 9.) * 5.) * seen * .10 * smoothstep(9., 2., r);
  vec3 c = mix(vec3(1., .40, .09), vec3(1., .40, .08), exp(-r * 1.4)) * (air + halo + ripple) * uPower;
  // Breaks up the bands that dark gradients show on most screens.
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 200. * step(.002, c.r);
  gl_FragColor = vec4(c, max(c.r, 0.) * .18);
}`;

export const sparkVertex = `
attribute vec4 aSeed;
uniform float uTime, uBurst, uSize, uAim;
varying float vHeat;
${place}
void main() {
  float life = uBurst < 0. ? 2. : uBurst / (.7 + aSeed.w * 1.5);
  float a = uAim + (aSeed.x - .5) * 1.5, speed = 2.2 + aSeed.y * 6.5;
  float gone = (1. - exp(-uBurst * 1.9)) / 1.9;
  vec3 p = vec3(cos(a), sin(a), 0.) * (.3 + speed * gone) + vec3(0., -.55 * uBurst * uBurst, (aSeed.z - .35) * 3.2 * gone);
  vHeat = 1. - clamp(life, 0., 1.);
  gl_Position = project(uTilt * p);
  gl_PointSize = vHeat > 0. ? uSize * (.4 + aSeed.y) * (.4 + vHeat) / gl_Position.w : 0.;
}`;

export const sparkFragment = `
precision mediump float;
varying float vHeat;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  float s = smoothstep(1., 0., d);
  vec3 c = mix(vec3(1., .2, .03), vec3(1., .82, .5), vHeat * s) * s * s * vHeat * 1.6;
  gl_FragColor = vec4(c, c.r * .3);
}`;
