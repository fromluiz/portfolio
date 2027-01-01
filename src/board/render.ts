import { createBoard, travel, type BoardPart } from './model';
import { surface } from './geometry';
import { width, height } from './pcb';
import { underside } from './underside';

export interface View {
  x: number;
  y: number;
  scale: number;
  pitch: number;
  yaw: number;
  distance: number;
}

interface Appearance {
  darkMix?: number;
  lightX?: number;
  lightY?: number;
  part?: BoardPart;
  amount?: number;
}

const vertex = `#version 300 es
layout(location = 0) in vec3 position;
layout(location = 1) in vec3 normal;
layout(location = 2) in vec3 color;
layout(location = 3) in float finish;
uniform vec2 viewport;
uniform vec2 center;
uniform vec2 angle;
uniform float zoom;
uniform float distanceZ;
uniform vec4 press;
uniform vec2 lamp;
out vec3 local;
out vec3 paint;
out vec3 face;
out vec2 toLamp;
flat out float pressure;
flat out int kind;

vec3 rotate(vec3 p) {
  vec2 s = sin(angle), c = cos(angle);
  p.xz = mat2(c.y, -s.y, s.y, c.y) * p.xz;
  p.yz = mat2(c.x, s.x, -s.x, c.x) * p.yz;
  return p;
}
void main() {
  vec3 point = position;
  kind = int(finish);
  bool activePart = float(gl_VertexID) >= press.x && float(gl_VertexID) < press.y;
  pressure = activePart ? press.w : 0.;
  // Keep the bases attached to the board as the top of the package moves.
  if (activePart) point.z -= min(point.z * .65, press.z);
  vec3 p = rotate(point - vec3(center, 0.));
  gl_Position = vec4(p.xy * vec2(2., -2.) * zoom / viewport, -p.z / 700., 1. - p.z / distanceZ);
  local = position;
  face = rotate(normal);
  toLamp = (lamp * vec2(${width}.0, ${height}.0) * .5 - p.xy) / 390.;
  paint = color;
}`;

// A rotated halftone screen, fixed in display pixels. The ink coverage varies with
// the light on each surface. Analytic edge filtering keeps dots stable on a phone.
const fragment = `#version 300 es
precision highp float;
uniform sampler2D artwork;
uniform sampler2D backPrint;
uniform float density;
uniform float zoom;
uniform float dark;
uniform vec2 lamp;
uniform vec2 angle;
in vec3 local;
in vec3 paint;
in vec3 face;
in vec2 toLamp;
flat in float pressure;
flat in int kind;
out vec4 pixel;

float grain(vec2 p) {
  vec3 a = fract(p.xyx * vec3(.1031,.1030,.0973));
  a += dot(a, a.yzx + 33.33);
  return fract((a.x + a.y) * a.z);
}
void main() {
  vec3 base = paint;
  if (kind == ${surface.underside} && face.z < 0.) discard;
  if (kind == 1 || kind == 3 || kind == 4 || kind == ${surface.underside}) {
    vec2 uv = local.xy / vec2(${width}.0, ${height}.0);
    vec4 print = kind == ${surface.underside} ? texture(backPrint, vec2(1.-uv.x, uv.y)) : texture(artwork, uv);
    if (print.a < .5) discard;
    base = print.rgb;
  }
  vec3 N = normalize(face);
  vec3 key = normalize(vec3(-.48, -.76, .72));
  float light = clamp(.54 + .76*dot(N,key), .27, 1.35);
  light += .08 - local.y * .00024 - local.x * .00008;
  bool metal = kind == ${surface.metal} || kind == ${surface.shield};
  if (metal) {
    // The brushed bands follow the grain when the board turns. A softer
    // reflection follows the cursor in view space, including on the back.
    float sweep = dot(lamp * cos(angle.yx), vec2(2.7, 1.6));
    float band = local.x*.065 + local.y*.023 + N.x*4. + N.y*3. - sweep;
    light *= .87 + .22*sin(band) + .08*cos(2.5*band);
    light += pow(max(0., dot(reflect(-key, N), vec3(0,0,1))), 6.);
    float sheen = pow(max(0., dot(N, normalize(vec3(toLamp, 2.3)))), 14.);
    float reach = smoothstep(0., .3, length(lamp));
    light += reach * sheen * (.98*sheen*sheen - .28);
    // Roll the brightest highlights off before the halftone whites clip.
    float glare = max(0., light - .92);
    light -= max(reach, dark) * glare * glare / (glare + .26);
  }
  if (kind == 3) {
    light += .18 * sin(.015*local.x + .011*local.y + N.x);
  }
  vec3 bounce = vec3(0.);
  if (dark > 0.) {
    if (kind == ${surface.board} || kind == ${surface.underside} || (kind == ${surface.matte} && local.z < 0.)) {
      // Separate the two masks (#163db9 and #153999) from the pale routes.
      // The red excess over the mask's R/B ratio retains subpixel coverage.
      bool back = kind == ${surface.underside};
      float maskRatio = back ? 21./153. : 22./185.;
      float route = max(0., base.r - maskRatio * base.b) * (back ? 5.5 : 4.4);
      float blue = smoothstep(.04, .4, base.b - base.r);
      vec3 mask = base.b * vec3(.034, .055, .095);
      vec3 ink = vec3(.03, .44, 1.1) * min(1., route);
      ink += vec3(.31, .62, .46) * max(0., route - 1.);
      base = mix(base, mask, dark * blue);
      bounce = ink * blue;
    } else {
      if (metal) {
        // Silver fillets sit against the board, below the taller housings.
        float solder = (1. - smoothstep(4., 8., local.z)) * smoothstep(.65, .84, base.b);
        bounce += solder * vec3(.08, .24, .38);
        base *= mix(vec3(1.), vec3(.65, .76, .9), dark);
      } else if (kind == ${surface.printed}) {
        base *= mix(vec3(1.), vec3(.55, .63, .78), dark * (1. - smoothstep(.28, .62, base.g)));
      }
      float rim = max(0., dot(N.xy, vec2(.8, .6)));
      bounce += rim * vec3(.015, .14, .29);
    }
    // Light from the matrix catches the surrounding metal and lens bevels.
    if (local.z >= 0.) {
      vec2 d = (local.xy - vec2(511., 466.25)) / vec2(146., 98.);
      float spill = exp2(-dot(d,d)) * (metal ? 1. : .22 + .7 * length(N.xy));
      bounce += spill * vec3(.01, .19, .45);
    }
  }
  vec3 lit = clamp((base * light + bounce * dark) * (1. - .28 * pressure), .0, 1.);
  float value = dot(lit, vec3(.27, .61, .12));
  float pitch = clamp(3.35 + (zoom-1.)*.48, 2.85, 5.2);
  vec2 screen = mat2(.7071, .7071, -.7071, .7071) * gl_FragCoord.xy / (density*pitch);
  float aa = .56/(density*pitch);
  float radius = .46 * sqrt(1.-value);
  float dots = 1. - smoothstep(radius-aa, radius+aa, length(fract(screen)-.5));
  float strength = kind == 1 || kind == ${surface.underside} ? .46 : .84;
  vec3 highlight = lit * (1. + .34 * (1.-value)) + .04 * (1.-value);
  vec3 shade = lit * .18;
  vec3 result = mix(lit, mix(highlight,shade,dots),strength);
  if (kind == 5) result = base;
  float noise = grain(gl_FragCoord.xy) - .5;
  pixel = vec4(result + .065*noise, 1.);
}`;

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader) || 'Board shader');
  return shader;
}

export function createRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, depth: true });
  if (!gl) return;
  const program = gl.createProgram()!;
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = compile(gl, type, source);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program) || 'Board program');
  gl.useProgram(program);
  const { vertices, mask, parts, obstacles } = createBoard();
  const count = vertices.length / 10;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  for (const index of [0,1,2,3]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, index === 3 ? 1 : 3, gl.FLOAT, false, 40, index*12);
  }
  const upload = (image: HTMLCanvasElement) => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.generateMipmap(gl.TEXTURE_2D);
  };
  upload(mask);
  let backReady = false;
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const viewport = uniform('viewport'), center = uniform('center'), angle = uniform('angle');
  const zoom = uniform('zoom'), distance = uniform('distanceZ'), density = uniform('density');
  const press = uniform('press'), dark = uniform('dark'), lamp = uniform('lamp');
  const draw = (view: View, w: number, h: number, ratio: number, {
    darkMix = 0, lightX = 0, lightY = 0, part = 'reset', amount = 0,
  }: Appearance = {}) => {
    // Defer the extra texture until the first turn toward the back.
    if (!backReady && Math.cos(view.yaw)*Math.cos(view.pitch) < .5) {
      gl.activeTexture(gl.TEXTURE1);
      upload(underside());
      gl.uniform1i(uniform('backPrint'), 1);
      backReady = true;
    }
    const dw = Math.round(w * ratio), dh = Math.round(h * ratio);
    if (canvas.width !== dw || canvas.height !== dh) {
      canvas.width = dw;
      canvas.height = dh;
      gl.viewport(0, 0, dw, dh);
    }
    // Browser zoom can change the CSS viewport and pixel ratio while the
    // drawing buffer stays the same size. Keep the mesh in sync with the SVG.
    gl.uniform2f(viewport,w,h);
    gl.uniform1f(density,ratio);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(center,view.x,view.y);
    gl.uniform2f(angle,view.pitch,view.yaw);
    gl.uniform1f(zoom,view.scale);
    gl.uniform1f(distance,view.distance);
    const [first, end] = parts[part];
    gl.uniform4f(press,first,end,amount * travel[part],amount);
    gl.uniform1f(dark,darkMix);
    gl.uniform2f(lamp,lightX,lightY);
    gl.drawArrays(gl.TRIANGLES, 0, count);
  };
  return Object.assign(draw, { obstacles });
}
