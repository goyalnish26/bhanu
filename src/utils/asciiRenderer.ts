/**
 * Shared WebGL2 glyph renderer for the ASCII sequences.
 * Engines fill one colour + glyph index per cell; the GPU draws every letter at native device pixels.
 */

const MAX_DPR = 3;
const MIN_CELL_DEVICE_PX = 5;

export const FONT_STACK =
  'ui-monospace, "Cascadia Mono", Consolas, "JetBrains Mono", "Courier New", monospace';

const CELL_VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0);
}`;

const CELL_FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D uInk;
uniform sampler2D uBack;
uniform sampler2D uAtlas;
uniform vec2 uCanvas;
uniform vec2 uCell;
uniform vec2 uGrid;
uniform vec2 uOffset;
uniform vec2 uGlyph;
uniform vec3 uZoom;
out vec4 outColor;
void main() {
  vec2 p = vec2(gl_FragCoord.x, uCanvas.y - gl_FragCoord.y);
  p = (p - uZoom.xy) / uZoom.z + uZoom.xy + uOffset;
  vec2 cell = floor(p / uCell);
  vec4 ink = texelFetch(uInk, ivec2(cell), 0);
  vec3 back = texture(uBack, p / (uCell * uGrid)).rgb;
  float glyph = floor(ink.a * 255.0 + 0.5);
  vec2 inside = clamp((p / uCell - cell) * uGlyph, vec2(0.5), uGlyph - 0.5);
  float mask = texture(uAtlas, (vec2(glyph * uGlyph.x, 0.0) + inside) / vec2(textureSize(uAtlas, 0))).r;
  outColor = vec4(mix(back, max(ink.rgb, back), mask), 1.0);
}`;

const POINT_VERTEX = `#version 300 es
layout(location = 0) in vec2 aPosition;
layout(location = 1) in vec3 aColor;
uniform vec2 uCanvas;
uniform vec2 uOffset;
uniform float uSize;
out vec3 vColor;
void main() {
  vec2 clip = (aPosition - uOffset) / uCanvas * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  gl_PointSize = uSize;
  vColor = aColor;
}`;

const POINT_FRAGMENT = `#version 300 es
precision highp float;
in vec3 vColor;
out vec4 outColor;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  outColor = vec4(vColor, 1.0 - smoothstep(0.55, 1.0, d));
}`;

export interface GridOptions {
  /** Desired letter width in CSS pixels. */
  cellCssWidth: number;
  /** Letter width divided by line height. */
  aspect: number;
  chars: readonly string[];
  weight: number;
  /** Largest zoom passed to draw(), so letters stay sharp while zoomed. */
  maxZoom?: number;
}

export class AsciiRenderer {
  cols = 0;
  rows = 0;
  cellW = 1;
  cellH = 1;
  /** RGB ink colour plus glyph index per cell. */
  ink = new Uint8Array(0);
  /** RGB backdrop per cell, blended smoothly between cells. */
  back = new Uint8Array(0);

  private glyphW = 1;
  private glyphH = 1;
  private readonly textures: WebGLTexture[];
  private readonly uniforms = new Map<string, WebGLUniformLocation | null>();
  private readonly emptyVao: WebGLVertexArrayObject;
  private readonly pointVao: WebGLVertexArrayObject;
  private readonly pointBuffer: WebGLBuffer;
  private disposed = false;

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly gl: WebGL2RenderingContext,
    private readonly cellProgram: WebGLProgram,
    private readonly pointProgram: WebGLProgram,
  ) {
    this.textures = [0, 1, 2].map((unit) => {
      const texture = gl.createTexture()!;
      const filter = unit === 0 ? gl.NEAREST : gl.LINEAR;
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return texture;
    });
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

    this.emptyVao = gl.createVertexArray()!;
    this.pointVao = gl.createVertexArray()!;
    this.pointBuffer = gl.createBuffer()!;
    gl.bindVertexArray(this.pointVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pointBuffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 20, 8);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** Returns null when WebGL2 is unavailable; callers then skip the sequence. */
  static create(canvas: HTMLCanvasElement): AsciiRenderer | null {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: 'high-performance',
    });
    if (!gl) return null;
    const cells = buildProgram(gl, CELL_VERTEX, CELL_FRAGMENT);
    const points = buildProgram(gl, POINT_VERTEX, POINT_FRAGMENT);
    if (!cells || !points) {
      if (cells) gl.deleteProgram(cells);
      if (points) gl.deleteProgram(points);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return null;
    }
    return new AsciiRenderer(canvas, gl, cells, points);
  }

  /** Matches the canvas to its on-screen size. Returns false when nothing changed. */
  resize(options: GridOptions): boolean {
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const width = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const height = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (this.cols > 0 && this.canvas.width === width && this.canvas.height === height) return false;

    this.canvas.width = width;
    this.canvas.height = height;
    this.cellW = Math.max(MIN_CELL_DEVICE_PX, Math.round(options.cellCssWidth * dpr));
    this.cellH = Math.round(this.cellW / options.aspect);
    this.cols = Math.ceil(width / this.cellW);
    this.rows = Math.ceil(height / this.cellH);
    this.ink = new Uint8Array(this.cols * this.rows * 4);
    this.back = new Uint8Array(this.cols * this.rows * 4);
    this.buildAtlas(options);

    const { gl } = this;
    for (const unit of [0, 1]) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, this.textures[unit]);
      gl.texImage2D(
        gl.TEXTURE_2D, 0, gl.RGBA8, this.cols, this.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, null,
      );
    }
    return true;
  }

  private buildAtlas({ chars, weight, maxZoom = 1 }: GridOptions) {
    this.glyphW = Math.ceil(this.cellW * maxZoom);
    this.glyphH = Math.ceil(this.cellH * maxZoom);
    const atlas = document.createElement('canvas');
    atlas.width = this.glyphW * chars.length;
    atlas.height = this.glyphH;
    const ctx = atlas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.font = `${weight} 100px ${FONT_STACK}`;
    const fontPx = (this.glyphW / ctx.measureText('0').width) * 100;
    ctx.font = `${weight} ${fontPx}px ${FONT_STACK}`;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    chars.forEach((ch, i) => {
      ctx.save();
      ctx.beginPath();
      ctx.rect(i * this.glyphW, 0, this.glyphW, this.glyphH);
      ctx.clip();
      ctx.fillText(ch, i * this.glyphW, this.glyphH * 0.54);
      ctx.restore();
    });

    const { gl } = this;
    const rgba = ctx.getImageData(0, 0, atlas.width, atlas.height).data;
    const mask = new Uint8Array(atlas.width * atlas.height);
    for (let i = 0; i < mask.length; i += 1) mask[i] = rgba[i * 4 + 3];
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[2]);
    gl.texImage2D(
      gl.TEXTURE_2D, 0, gl.R8, atlas.width, atlas.height, 0, gl.RED, gl.UNSIGNED_BYTE, mask,
    );
  }

  private uniform(program: WebGLProgram, name: string) {
    const key = (program === this.cellProgram ? 'c' : 'p') + name;
    if (!this.uniforms.has(key)) this.uniforms.set(key, this.gl.getUniformLocation(program, name));
    return this.uniforms.get(key)!;
  }

  /** Draws the grid, zoomed around a point given as canvas fractions. */
  draw(zoom = 1, originX = 0.5, originY = 0.5) {
    const { gl, canvas, cols, rows, cellW, cellH, cellProgram: program } = this;
    const [offsetX, offsetY] = this.gridOffset();

    [this.ink, this.back].forEach((data, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.RGBA, gl.UNSIGNED_BYTE, data);
    });

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.BLEND);
    gl.useProgram(program);
    gl.uniform1i(this.uniform(program, 'uInk'), 0);
    gl.uniform1i(this.uniform(program, 'uBack'), 1);
    gl.uniform1i(this.uniform(program, 'uAtlas'), 2);
    gl.uniform2f(this.uniform(program, 'uCanvas'), canvas.width, canvas.height);
    gl.uniform2f(this.uniform(program, 'uCell'), cellW, cellH);
    gl.uniform2f(this.uniform(program, 'uGrid'), cols, rows);
    gl.uniform2f(this.uniform(program, 'uOffset'), offsetX, offsetY);
    gl.uniform2f(this.uniform(program, 'uGlyph'), this.glyphW, this.glyphH);
    gl.uniform3f(
      this.uniform(program, 'uZoom'), originX * canvas.width, originY * canvas.height, zoom,
    );
    gl.bindVertexArray(this.emptyVao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Draws soft round dots over the grid from packed x, y, r, g, b values in grid pixels. */
  drawPoints(points: Float32Array, count: number, size: number) {
    if (count === 0) return;
    const { gl, canvas, pointProgram: program } = this;
    const [offsetX, offsetY] = this.gridOffset();
    gl.useProgram(program);
    gl.uniform2f(this.uniform(program, 'uCanvas'), canvas.width, canvas.height);
    gl.uniform2f(this.uniform(program, 'uOffset'), offsetX, offsetY);
    gl.uniform1f(this.uniform(program, 'uSize'), size);
    gl.bindVertexArray(this.pointVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.pointBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW, 0, count * 5);
    gl.enable(gl.BLEND);
    gl.drawArrays(gl.POINTS, 0, count);
  }

  /** Releases GPU resources and asks the browser to reclaim the WebGL2 context. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const { gl } = this;
    for (const texture of this.textures) gl.deleteTexture(texture);
    gl.deleteVertexArray(this.emptyVao);
    gl.deleteVertexArray(this.pointVao);
    gl.deleteBuffer(this.pointBuffer);
    gl.deleteProgram(this.cellProgram);
    gl.deleteProgram(this.pointProgram);
    this.uniforms.clear();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }

  /** Whole-pixel shift that centres the slightly larger grid on the canvas. */
  private gridOffset(): [number, number] {
    return [
      Math.floor((this.cols * this.cellW - this.canvas.width) / 2),
      Math.floor((this.rows * this.cellH - this.canvas.height) / 2),
    ];
  }
}

function buildProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  console.error('ASCII shader failed to link:', gl.getProgramInfoLog(program));
  return null;
}
