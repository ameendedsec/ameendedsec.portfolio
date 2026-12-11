import * as THREE from "three";
import { motionReduced, state } from "./state.js";
import figureUrl from "../assets/rahil-foreground.webp";
import depthUrl from "../assets/portrait-depth.webp";

const panel = document.querySelector(".portrait-panel");
const canvas = document.getElementById("portrait-canvas");

export async function startPortrait() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch {
    return;
  }

  const loader = new THREE.TextureLoader();
  let textures;
  try {
    textures = await Promise.all([loader.loadAsync(figureUrl), loader.loadAsync(depthUrl)]);
  } catch {
    renderer.dispose();
    return;
  }

  const [diffuse, depth] = textures;
  diffuse.colorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 10);
  camera.position.z = 3;
  const target = new THREE.Vector2();
  const displacement = new THREE.Vector2();
  const geometry = new THREE.PlaneGeometry(1.63, 2, 77, 94);
  const shader = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      portraitMap: { value: diffuse },
      depthMap: { value: depth },
      movement: { value: displacement },
      scan: { value: Number(state.scan) }
    },
    vertexShader: `
      uniform sampler2D depthMap;
      uniform vec2 movement;
      varying vec2 coordinates;
      varying float surface;
      void main() {
        coordinates = uv;
        surface = texture2D(depthMap, uv).r;
        vec3 vertex = position;
        vertex.z += surface*.37;
        vertex.x += movement.x*(.025 + surface*.096);
        vertex.y += movement.y*(.014 + surface*.062);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(vertex,1.);
      }`,
    fragmentShader: `
      uniform sampler2D portraitMap;
      uniform sampler2D depthMap;
      uniform vec2 movement;
      uniform float scan;
      varying vec2 coordinates;
      varying float surface;
      void main() {
        vec4 color = texture2D(portraitMap, coordinates);
        float left = texture2D(depthMap, coordinates-vec2(.005,0.)).r;
        float right = texture2D(depthMap, coordinates+vec2(.005,0.)).r;
        float depthLight = 1. + (left-right)*(2.5+movement.x);
        vec3 tint = mix(color.rgb, color.rgb*vec3(.94,1.04,1.10), scan*.55);
        gl_FragColor = vec4(tint*depthLight,color.a);
        #include <colorspace_fragment>
      }`
  });
  const mesh = new THREE.Mesh(geometry, shader);
  mesh.scale.setScalar(.96);
  mesh.position.y = -.015;
  scene.add(mesh);

  let frame;
  let visible = true;
  let ready = true;
  function render() {
    frame = undefined;
    if (!ready || !visible || document.hidden) return;
    displacement.lerp(target, .16);
    renderer.render(scene, camera);
    if (displacement.distanceToSquared(target) > .00004) requestRender();
  }
  function requestRender() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function resize() {
    if (!panel.clientWidth || !panel.clientHeight) return;
    const { clientWidth: width, clientHeight: height } = panel;
    const aspect = width / height;
    camera.left = -aspect;
    camera.right = aspect;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, state.quality === "low" ? 1 : 1.75));
    renderer.setSize(width, height, false);
    requestRender();
  }

  new ResizeObserver(resize).observe(panel);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) requestRender();
  }).observe(panel);
  panel.addEventListener("pointermove", (event) => {
    if (motionReduced()) return;
    const rect = panel.getBoundingClientRect();
    const sensitivity = event.pointerType === "touch" ? .7 : 1.65;
    target.set(((event.clientX - rect.left) / rect.width - .5) * sensitivity,
      -((event.clientY - rect.top) / rect.height - .5) * sensitivity);
    requestRender();
  });
  panel.addEventListener("pointerleave", () => {
    target.set(0, 0);
    requestRender();
  });
  document.addEventListener("visibilitychange", requestRender);
  document.addEventListener("experience-change", ({ detail: { key } }) => {
    if (key === "scan") shader.uniforms.scan.value = Number(state.scan);
    if (key === "motion" && motionReduced()) {
      displacement.set(0, 0);
      target.set(0, 0);
    }
    if (key === "quality") resize();
    requestRender();
  });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    ready = false;
    panel.classList.remove("depth-ready");
  });
  canvas.addEventListener("webglcontextrestored", () => {
    ready = true;
    panel.classList.add("depth-ready");
    resize();
  });
  panel.classList.add("depth-ready");
  resize();
}
