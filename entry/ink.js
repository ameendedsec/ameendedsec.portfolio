const vertexSource = `
  attribute vec2 corner;
  varying vec2 uv;
  void main() {
    uv = corner * .5 + .5;
    gl_Position = vec4(corner, 0., 1.);
  }
`;

const fragmentSource = `
  precision mediump float;
  uniform sampler2D paper;
  uniform vec2 textureScale;
  uniform float clock;
  uniform float reveal;
  uniform float interference;
  uniform float cut;
  varying vec2 uv;

  float hash(vec2 point) {
    return fract(sin(dot(point, vec2(127.1, 311.7))) * 43758.5453);
  }

  float noise(vec2 point) {
    vec2 cell = floor(point);
    vec2 f = fract(point);
    f = f * f * (3. - 2. * f);
    return mix(mix(hash(cell), hash(cell + vec2(1., 0.)), f.x),
               mix(hash(cell + vec2(0., 1.)), hash(cell + 1.), f.x), f.y);
  }

  void main() {
    float pulse = floor(clock * 12.);
    float band = hash(vec2(floor(uv.y * 115.), pulse));
    float ripple = (band - .5) * interference * .095;
    vec2 source = (uv - .5) * textureScale + .5;
    source.x += ripple;
    float pixels = step(.90, hash(vec2(floor(uv.y * 51.), pulse + 24.))) * interference;
    source = mix(source, floor(source * 145.) / 145., pixels);
    float value = texture2D(paper, clamp(source, 0., 1.)).r;
    float grain = hash(floor(gl_FragCoord.xy * .69) + pulse * .23) - .5;
    float edge = smoothstep(.20, .64, value + grain * .10);
    vec3 charcoal = vec3(.041, .040, .034);
    vec3 ivory = vec3(.88, .86, .81);
    float invertedStripe = pixels * step(.67, uv.x) * .62;
    edge = mix(edge, 1. - edge, invertedStripe);
    vec3 printed = mix(charcoal, ivory, mix(edge, value, .22));
    float halftone = step(.74, fract(gl_FragCoord.x / 4.)) * step(.74, fract(gl_FragCoord.y / 4.));
    printed *= 1. - halftone * (1. - value) * .52;

    float ripped = noise(vec2(uv.y * 12., .7)) * .14 + noise(vec2(uv.y * 86., 2.4)) * .032;
    float clear = smoothstep(.18 + ripped, .28 + ripped, reveal + .11 * (uv.x + band));
    vec3 signal = mix(vec3(.023), vec3(.115), step(.989, band) * interference);
    float seam = .53 + ripped - .068;
    float distanceToSeam = abs(uv.x - seam);
    float brush = (1. - smoothstep(.02, .039, distanceToSeam + (1. - reveal) * .06)) * .87;
    vec3 color = mix(signal, mix(printed, charcoal, brush), clear);
    float edgeNoise = (hash(vec2(floor(uv.y * 198.), 3.)) - .5) * .041;
    float flood = (1. - smoothstep(0., .027, distanceToSeam + edgeNoise - cut * .83)) * step(.01, cut);
    color = mix(color, vec3(.023), flood);
    float opening = max(0., cut - .20) * 1.02;
    float torn = smoothstep(opening - .035, opening, distanceToSeam + edgeNoise);
    float alpha = cut < .20 ? 1. : torn;
    gl_FragColor = vec4(color, alpha);
  }
`;

export function createInk(canvas, artwork, onLoss) {
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" });
  if (!gl) return null;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    const error = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(error);
  }

  const program = gl.createProgram();
  const vert = compile(gl.VERTEX_SHADER, vertexSource);
  const frag = compile(gl.FRAGMENT_SHADER, fragmentSource);
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  gl.deleteShader(vert);
  gl.deleteShader(frag);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const error = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(error);
  }

  gl.useProgram(program);
  const vertices = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, artwork);

  const uniforms = Object.fromEntries(["textureScale", "clock", "reveal", "interference", "cut"].map((name) => [name, gl.getUniformLocation(program, name)]));

  function draw({ clock, reveal, interference, cut }) {
    const vw = canvas.clientWidth;
    const vh = canvas.clientHeight;
    if (!vw || !vh || gl.isContextLost()) return;
    const density = Math.min(devicePixelRatio || 1, vw < 670 ? 1 : 1.3, Math.sqrt(1_100_000 / (vw * vh)));
    const w = Math.round(vw * density);
    const h = Math.round(vh * density);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    const screen = w / h;
    const art = artwork.naturalWidth / artwork.naturalHeight;
    gl.uniform2f(uniforms.textureScale, Math.min(1, screen / art), Math.min(1, art / screen));
    gl.uniform1f(uniforms.clock, clock);
    gl.uniform1f(uniforms.reveal, reveal);
    gl.uniform1f(uniforms.interference, interference);
    gl.uniform1f(uniforms.cut, cut);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  const lost = (event) => {
    event.preventDefault();
    onLoss();
  };
  canvas.addEventListener("webglcontextlost", lost);

  function destroy() {
    canvas.removeEventListener("webglcontextlost", lost);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.deleteTexture(texture);
    gl.deleteBuffer(vertices);
    gl.deleteProgram(program);
  }

  return { draw, destroy };
}
