import { LAYERS, layersAt } from './layers';

/*
 * The valley at night, lit by one light. The same painted layers and camera
 * depths as the landing's intro, composited in one fragment shader so the light
 * can fall on each layer by how near it is.
 */

const VERT = 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }';

const FRAG = /* glsl */`precision highp float;
  uniform vec2 R; uniform float T, amp, dawn, hush; uniform vec3 orb; uniform vec4 L[7];
  uniform sampler2D t0, t1, t2, t3, t4, t5, t6;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ return noise(p)*.55 + noise(p*2.1+7.)*.3 + noise(p*4.3+3.)*.15; }
  vec2 at(vec4 l, vec2 q){ return (q - l.yz) / l.x + .5; }
  void main(){
    vec2 p = vec2(gl_FragCoord.x, R.y - gl_FragCoord.y);
    float fw = max(R.x, R.y * 16. / 9.); vec2 q = (p - R * .5) / vec2(fw, fw * 9. / 16.);
    vec2 toOrb = (p - orb.xy) / R.y; float d = length(toOrb), core = orb.z / R.y;
    float beat = 1. + amp * .35;
    float far = exp(-max(0., d - core) * 2.5) * beat, mid = exp(-max(0., d - core) * 3.6) * beat, near = exp(-max(0., d - core) * 6.5) * beat;
    vec3 night = vec3(.085, .066, .2), soft = vec3(.655, .545, .98), warm = vec3(1., .97, .92);

    vec3 sky = texture2D(t0, at(L[0], q)).rgb;
    vec3 col = sky * mix(night * .8, vec3(1.), clamp(dawn + far * .62, 0., 1.));
    float ang = atan(toOrb.y, toOrb.x);
    float ray = pow(noise(vec2(ang * 5.5, T * .06)) * .6 + noise(vec2(ang * 13., 4. - T * .04)) * .4, 3.);
    // Something is being read: the light keeps to itself, so no part of it is brighter than another.
    float spill = 1. - hush;
    col += warm * ray * exp(-d * 2.6) * .55 * (1. - dawn * .6) * beat * spill;
    col += soft * near * .28 * spill;

    vec4 c = texture2D(t1, at(L[1], q)) * L[1].w;
    col = c.rgb * mix(night, vec3(1.), clamp(dawn * .95 + mid * .95, 0., 1.05)) + col * (1. - c.a);
    c = texture2D(t2, at(L[2], q)) * L[2].w;
    col = c.rgb * mix(night, vec3(1.), clamp(dawn * .9 + mid * .85, 0., 1.05)) + col * (1. - c.a);

    float m = fbm(vec2(q.x * 3.2 + T * .018, q.y * 7. - T * .01));
    float band = smoothstep(-.02, .16, q.y) * smoothstep(.42, .18, q.y);
    col = mix(col, mix(vec3(.17, .12, .36), vec3(.93, .9, 1.), clamp(far * .75 + dawn, 0., 1.)), m * band * .55);

    c = texture2D(t3, at(L[3], q)) * L[3].w; col = c.rgb * mix(vec3(.3, .26, .5), vec3(1.35), clamp(near * 1.1 + dawn * .8, 0., 1.)) + col * (1. - c.a);
    c = texture2D(t4, at(L[4], q)) * L[4].w; col = c.rgb * mix(vec3(.45), vec3(1.7), clamp(near * 1.3 + dawn * .5, 0., 1.)) + col * (1. - c.a);
    c = texture2D(t5, at(L[5], q)) * L[5].w; col = c.rgb * mix(vec3(.45), vec3(1.9), clamp(near * 1.4 + dawn * .5, 0., 1.)) + col * (1. - c.a);
    c = texture2D(t6, at(L[6], q)) * L[6].w; col = c.rgb * mix(vec3(.4), vec3(1.7), clamp(near * 1.3 + dawn * .4, 0., 1.)) + col * (1. - c.a);

    float glow = exp(-max(0., d - core * .9) * 9.);
    col += mix(soft, warm, .35) * glow * (.34 + amp * .4);
    col = mix(col, col * vec3(.2, .17, .32) + night * .22, hush);
    col *= 1. - .42 * smoothstep(.35, 1.05, length(q * vec2(1.15, 1.5))) * (1. - dawn * .6) * (1. - hush);
    col += (hash(p + fract(T)) - .5) * .022;
    gl_FragColor = vec4(col, 1.);
  }`;

/** Paintings are soft; past this many pixels the shader only costs fill. */
const MAX_PIXELS = 1.5e6;
/** How far the layers lean away from the light, per unit of layer scale. */
const LEAN = { x: 0.012, y: 0.008 };

export interface NightFrame {
  time: number;
  /** The light's voice, 0 to 1. */
  amplitude: number;
  /** 0 night, 1 day. */
  dawn: number;
  /** How far the valley steps back so what stands in it can be read. */
  hush: number;
  /** The light, in CSS pixels. */
  x: number;
  y: number;
  r: number;
  /** Camera depth and vertical tilt (share of the frame's height). */
  cam: number;
  tilt: number;
}

export interface NightValley {
  /** Resolves when every layer that can load has. */
  ready: Promise<void>;
  resize: (width: number, height: number) => void;
  draw: (frame: NightFrame) => void;
  dispose: () => void;
}

/** Null when WebGL is unavailable or the shader does not compile; the caller shows a plain night. */
export function createNightValley(canvas: HTMLCanvasElement): NightValley | null {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
  const program = gl?.createProgram();
  if (!gl || !program) return null;

  for (const [type, source] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  /* One triangle that covers the canvas. */
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniforms = { size: at('R'), time: at('T'), amplitude: at('amp'), dawn: at('dawn'), hush: at('hush'), light: at('orb'), layers: at('L') };

  let disposed = false;
  const textures: WebGLTexture[] = [];
  const load = (src: string, unit: number) => new Promise<void>((done) => {
    const image = new Image();
    /* A layer that fails to load leaves its texture empty and the rest still show. */
    image.onerror = () => done();
    image.onload = () => {
      if (disposed) { done(); return; }
      const texture = gl.createTexture();
      if (texture) {
        textures.push(texture);
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.uniform1i(at(`t${unit}`), unit);
      }
      done();
    };
    image.src = src;
  });

  let width = 1;
  let height = 1;
  let ratio = 1;
  const layers = new Float32Array(LAYERS.length * 4);

  return {
    ready: Promise.all(LAYERS.map(load)).then(() => undefined),
    resize(w, h) {
      width = w;
      height = h;
      ratio = Math.min(1, Math.sqrt(MAX_PIXELS / (w * h)));
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(f) {
      if (gl.isContextLost()) return;
      const leanX = (1 - (2 * f.x) / width) * LEAN.x;
      const leanY = (1 - (2 * f.y) / height) * LEAN.y;
      layersAt(f.cam).forEach((layer, i) =>
        layers.set([layer.scale, leanX * layer.scale, layer.y + f.tilt + leanY * layer.scale, layer.opacity], i * 4));
      gl.uniform2f(uniforms.size, canvas.width, canvas.height);
      gl.uniform1f(uniforms.time, f.time);
      gl.uniform1f(uniforms.amplitude, f.amplitude);
      gl.uniform1f(uniforms.dawn, f.dawn);
      gl.uniform1f(uniforms.hush, f.hush);
      gl.uniform3f(uniforms.light, f.x * ratio, f.y * ratio, f.r * ratio);
      gl.uniform4fv(uniforms.layers, layers);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() {
      disposed = true;
      textures.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
