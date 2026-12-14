import { ORB2D_FRAG, ORB2D_VERT } from '@app/lib/orb/orb2dShaders';

/*
 * The orb's shaders were written for three.js, which declares these for them.
 * Declaring them here keeps the shader text exactly as written.
 */
const VERT_PRELUDE = `precision highp float;
attribute vec3 position;
attribute vec2 uv;
uniform mat4 modelViewMatrix;
uniform mat4 projectionMatrix;
`;
const FRAG_PRELUDE = 'precision highp float;\n';

/*
 * The plane's half-width in clip space at state scale 1. The disc edge sits at
 * 0.88 of the plane, so its diameter is 0.88 × 0.6 = 0.528 of the canvas: the
 * proportion the landing mockup was laid out with.
 */
const PLANE_HALF = 0.6;

/** The disc's diameter as a share of the orb's box, at state scale 1. */
export const DISC_RATIO = 0.88 * PLANE_HALF;

/* Two triangles over the plane: x, y, z, then u, v. */
const QUAD = new Float32Array([
  -1, -1, 0, 0, 0,
   1, -1, 0, 1, 0,
  -1,  1, 0, 0, 1,
  -1,  1, 0, 0, 1,
   1, -1, 0, 1, 0,
   1,  1, 0, 1, 1,
]);

const IDENTITY = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

export interface OrbRenderer {
  /** Draws one frame. `scale` is the state scale from `useOrbState` (idle 1). */
  draw: (time: number, amplitude: number, scale: number) => void;
  /** Sizes the drawing buffer for a box of `size` CSS pixels. */
  resize: (size: number) => void;
  dispose: () => void;
}

/*
 * The drawing buffer's cap: at most 1.5 device pixels per CSS pixel, and at
 * most this many pixels a side. The orb is a soft glow, so a larger buffer
 * only costs fill: the hero's box is 900+ px on a wide screen, and a 2x buffer
 * there was 3.3 million pixels of shader every frame.
 */
const MAX_DPR = 1.5;
const MAX_SIDE = 1024;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
}

/**
 * Draws the agent orb (`ORB2D_VERT` / `ORB2D_FRAG`) into a square canvas;
 * `resize` sets its buffer before the first draw. Returns null when WebGL is
 * unavailable or the shaders do not compile; the caller shows its fallback
 * disc instead.
 */
export function createOrbRenderer(canvas: HTMLCanvasElement): OrbRenderer | null {
  /* Unpremultiplied: the shader writes (colour, alpha) as three's blending expected. */
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false });
  if (!gl) return null;

  const vert = compile(gl, gl.VERTEX_SHADER, VERT_PRELUDE + ORB2D_VERT);
  const frag = compile(gl, gl.FRAGMENT_SHADER, FRAG_PRELUDE + ORB2D_FRAG);
  const program = gl.createProgram();
  if (!vert || !frag || !program) return null;
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, QUAD, gl.STATIC_DRAW);
  const stride = 5 * 4;
  const position = gl.getAttribLocation(program, 'position');
  const uv = gl.getAttribLocation(program, 'uv');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 3, gl.FLOAT, false, stride, 0);
  gl.enableVertexAttribArray(uv);
  gl.vertexAttribPointer(uv, 2, gl.FLOAT, false, stride, 3 * 4);

  const uTime = gl.getUniformLocation(program, 'uTime');
  const uAmplitude = gl.getUniformLocation(program, 'uAmplitude');
  const uModelView = gl.getUniformLocation(program, 'modelViewMatrix');
  gl.uniformMatrix4fv(gl.getUniformLocation(program, 'projectionMatrix'), false, IDENTITY);
  const modelView = new Float32Array(IDENTITY);

  gl.clearColor(0, 0, 0, 0);

  return {
    /* At the largest size it is shown; the page scales it with a transform. */
    resize(size) {
      const pixels = Math.min(MAX_SIDE, Math.round(size * Math.min(window.devicePixelRatio || 1, MAX_DPR)));
      if (canvas.width === pixels) return;
      canvas.width = pixels;
      canvas.height = pixels;
      gl.viewport(0, 0, pixels, pixels);
    },
    draw(time, amplitude, scale) {
      if (gl.isContextLost()) return;
      modelView[0] = PLANE_HALF * scale;
      modelView[5] = PLANE_HALF * scale;
      gl.uniformMatrix4fv(uModelView, false, modelView);
      gl.uniform1f(uTime, time);
      gl.uniform1f(uAmplitude, amplitude);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    },
    dispose() {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      /*
       * The context itself is not forced lost: a canvas that is drawn into
       * again (StrictMode runs effects twice) gets the same context back.
       * It goes with the canvas element.
       */
    },
  };
}

/**
 * A speaking orb's amplitude when no real audio reaches it (a decorative orb,
 * or the moment before the agent's track arrives). Same waveform as OrbCore2D.
 */
export function mockAmplitude(time: number): number {
  return Math.max(0, Math.sin(time * 9.5) * 0.38 + Math.sin(time * 14.8) * 0.22 + Math.sin(time * 5.1) * 0.18 + 0.22);
}
