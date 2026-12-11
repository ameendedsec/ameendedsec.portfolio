(() => {
  "use strict";

  const canvas = document.getElementById("cubeCanvas");
  const fallback = document.getElementById("cubeFallback");
  const reset = document.getElementById("cubeReset");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const destinations = ["#about", "#projects", "#expertise", "#lab", "#journey", "#contact"];
  const pose = { x: -.25, y: -.55, vx: 0, vy: 0, active: -1 };
  let drag;
  let animation;
  let visible = false;

  const vertexSource = `#version 300 es
    precision highp float;
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec2 aUV;
    layout(location=2) in float aFace;
    layout(location=3) in vec3 aNormal;

    uniform vec2 uRotation;
    uniform float uAspect;
    out vec2 vUV;
    flat out int vFace;
    out vec3 vN;

    vec3 spin(vec3 p) {
      float cy = cos(uRotation.y), sy = sin(uRotation.y);
      float cx = cos(uRotation.x), sx = sin(uRotation.x);
      p = vec3(cy*p.x + sy*p.z, p.y, -sy*p.x + cy*p.z);
      return vec3(p.x, cx*p.y - sx*p.z, sx*p.y + cx*p.z);
    }

    void main() {
      vec3 p = spin(aPos);
      vN = spin(aNormal);
      vUV = aUV;
      vFace = int(aFace + .5);
      gl_Position = vec4(p.x*2.7/uAspect, p.y*2.7, -p.z*.2, 3.55-p.z);
    }`;

  const fragmentSource = `#version 300 es
    precision highp float;
    in vec2 vUV;
    flat in int vFace;
    in vec3 vN;
    uniform float uTime;
    uniform int uPick;
    uniform int uActive;
    out vec4 outColor;

    void main() {
      if (uPick == 1) {
        outColor = vec4(float(vFace+1)/255., 0., 0., 1.);
        return;
      }
      vec2 uv = vUV;
      float edge = min(min(uv.x, uv.y), min(1.-uv.x, 1.-uv.y));
      float rim = 1.-smoothstep(.008, .027, edge);
      float gridX = 1.-smoothstep(.006, .016, abs(fract(uv.x*8.)-.5));
      float gridY = 1.-smoothstep(.006, .016, abs(fract(uv.y*8.)-.5));
      float track = step(.962, fract(uv.y*4.+float(vFace)*.17)) * step(.15, uv.x) * step(uv.x, .86);
      float pulse = .5+.5*sin(uTime*1.6+float(vFace)*2.);
      float light = max(.24, dot(normalize(vN), normalize(vec3(.25, .65, 1.)))*.5+.4);
      vec3 signal = vec3(.42, .77, .86);
      vec3 glow = (vFace == uActive) ? vec3(.98, .69, .43) : signal;
      vec3 base = vec3(.13, .16, .19)*light;
      base += glow*rim*.76;
      base += vec3(.62, .68, .71)*(gridX+gridY)*.07;
      base += glow*track*(.15+.24*pulse);
      float chip = step(.30, uv.x)*step(uv.x, .70)*step(.37, uv.y)*step(uv.y, .64);
      float inset = step(.32, uv.x)*step(uv.x, .68)*step(.385, uv.y)*step(uv.y, .625);
      base += chip*glow*.38 - inset*glow*.27;
      outColor = vec4(base, .98);
    }`;

  const faces = [
    { corners: [[-.7,-.7,.7],[.7,-.7,.7],[.7,.7,.7],[-.7,.7,.7]], normal: [0,0,1] },
    { corners: [[.7,-.7,-.7],[-.7,-.7,-.7],[-.7,.7,-.7],[.7,.7,-.7]], normal: [0,0,-1] },
    { corners: [[.7,-.7,.7],[.7,-.7,-.7],[.7,.7,-.7],[.7,.7,.7]], normal: [1,0,0] },
    { corners: [[-.7,-.7,-.7],[-.7,-.7,.7],[-.7,.7,.7],[-.7,.7,-.7]], normal: [-1,0,0] },
    { corners: [[-.7,.7,.7],[.7,.7,.7],[.7,.7,-.7],[-.7,.7,-.7]], normal: [0,1,0] },
    { corners: [[-.7,-.7,-.7],[.7,-.7,-.7],[.7,-.7,.7],[-.7,-.7,.7]], normal: [0,-1,0] }
  ];
  const uvs = [[0,0],[1,0],[1,1],[0,1]];
  const triangles = [0,1,2,0,2,3];
  const vertices = faces.flatMap(({ corners, normal }, face) =>
    triangles.flatMap((corner) => [...corners[corner], ...uvs[corner], face, ...normal])
  );

  function setFallback(unavailable) {
    fallback.hidden = !unavailable;
    reset.hidden = unavailable;
    canvas.hidden = unavailable;
  }

  let gl;
  try {
    gl = canvas.getContext("webgl2", { antialias: true, alpha: true });
  } catch {
    gl = null;
  }
  if (!gl) {
    setFallback(true);
    return;
  }

  let graphics;
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }

  function initialize() {
    try {
      const program = gl.createProgram();
      const vertexShader = compile(gl.VERTEX_SHADER, vertexSource);
      const fragmentShader = compile(gl.FRAGMENT_SHADER, fragmentSource);
      gl.attachShader(program, vertexShader);
      gl.attachShader(program, fragmentShader);
      gl.linkProgram(program);
      gl.deleteShader(vertexShader);
      gl.deleteShader(fragmentShader);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));

      const mesh = gl.createVertexArray();
      gl.bindVertexArray(mesh);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
      [[0,3,0],[1,2,3],[2,1,5],[3,3,6]].forEach(([location, size, offset]) => {
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, 9 * 4, offset * 4);
      });
      gl.bindVertexArray(null);

      const uniforms = ["Rotation", "Aspect", "Time", "Pick", "Active"];
      graphics = {
        program,
        mesh,
        locations: Object.fromEntries(uniforms.map((name) => [name, gl.getUniformLocation(program, `u${name}`)]))
      };
      setFallback(false);
      draw();
      scheduleFrame();
    } catch (error) {
      graphics = null;
      setFallback(true);
      console.warn("WebGL navigator unavailable", error);
    }
  }

  function draw(picking = false, time = 0) {
    if (!graphics) return;
    const ratio = Math.min(devicePixelRatio, 2);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.DITHER);
    gl.useProgram(graphics.program);
    gl.bindVertexArray(graphics.mesh);
    const uniforms = graphics.locations;
    gl.uniform2f(uniforms.Rotation, pose.x, pose.y);
    gl.uniform1f(uniforms.Aspect, width / height);
    gl.uniform1f(uniforms.Time, time);
    gl.uniform1i(uniforms.Pick, Number(picking));
    gl.uniform1i(uniforms.Active, pose.active);
    gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 9);
  }

  function frame(time) {
    animation = undefined;
    if (reduceMotion.matches) return draw();
    if (!drag && document.activeElement !== canvas) {
      pose.x += pose.vx;
      pose.y += pose.vy + .0014;
      pose.vx *= .92;
      pose.vy *= .92;
    }
    draw(false, time / 1000);
    scheduleFrame();
  }

  function scheduleFrame() {
    if (visible && graphics && !animation) animation = requestAnimationFrame(frame);
  }

  function selectFace(x = .5, y = .5) {
    if (!graphics || x < 0 || x >= 1 || y < 0 || y >= 1) return;
    draw(true);
    const pixel = new Uint8Array(4);
    gl.readPixels(Math.floor(x * canvas.width), canvas.height - 1 - Math.floor(y * canvas.height), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    const face = pixel[0] - 1;
    const destination = destinations[face];
    if (destination) {
      pose.active = face;
      if (location.hash === destination) document.querySelector(destination).scrollIntoView();
      else location.hash = destination;
    }
    draw();
  }

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    graphics = null;
    cancelAnimationFrame(animation);
    animation = undefined;
    setFallback(true);
  });
  canvas.addEventListener("webglcontextrestored", initialize);

  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0 };
    pose.vx = 0;
    pose.vy = 0;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (drag?.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.distance += Math.abs(dx) + Math.abs(dy);
    pose.x += dy * .012;
    pose.y += dx * .012;
    pose.vx = dy * .009;
    pose.vy = dx * .009;
    scheduleFrame();
  });
  canvas.addEventListener("pointerup", (event) => {
    if (drag?.id !== event.pointerId) return;
    const distance = drag.distance;
    drag = undefined;
    if (distance >= 9) return;
    const bounds = canvas.getBoundingClientRect();
    selectFace((event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height);
  });
  canvas.addEventListener("lostpointercapture", () => { drag = undefined; });

  const directions = new Map([
    ["ArrowUp", [-.22, 0]], ["ArrowDown", [.22, 0]],
    ["ArrowLeft", [0, -.22]], ["ArrowRight", [0, .22]]
  ]);
  canvas.addEventListener("keydown", (event) => {
    const rotation = directions.get(event.key);
    if (rotation) {
      event.preventDefault();
      pose.x += rotation[0];
      pose.y += rotation[1];
      scheduleFrame();
    } else if (event.key === "Enter") {
      event.preventDefault();
      selectFace();
    }
  });

  reset.addEventListener("click", () => {
    Object.assign(pose, { x: -.25, y: -.55, vx: 0, vy: 0, active: -1 });
    scheduleFrame();
  });

  new ResizeObserver(scheduleFrame).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) scheduleFrame();
    else {
      cancelAnimationFrame(animation);
      animation = undefined;
    }
  }).observe(canvas);
  reduceMotion.addEventListener("change", scheduleFrame);
  initialize();
})();
