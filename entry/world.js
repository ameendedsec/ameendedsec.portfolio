import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { buildWorld } from "./world-model.js";
import { feeds } from "./scene-data.js";
import { go, motionReduced, state } from "./world-state.js";

const stage = document.getElementById("world-screen");
const canvas = document.getElementById("world-canvas");
const status = document.getElementById("world-status");
const markers = document.getElementById("world-markers");

export function startWorld(portrait, initialFeed) {
  let renderer;
  try {
    const context = canvas.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "low-power" });
    if (!context) {
      showWorldFallback();
      return false;
    }
    renderer = new T.WebGLRenderer({ canvas, context, antialias: true, powerPreference: "low-power" });
  } catch {
    showWorldFallback();
    return false;
  }

  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.34;
  const scene = new T.Scene();
  scene.background = new T.Color("#272e37");
  scene.fog = new T.FogExp2("#272e37", .023);
  scene.add(new T.HemisphereLight("#dae4ef", "#79808a", 2.08));
  const fill = new T.DirectionalLight("#d2e1f2", 2.15);
  fill.position.set(-6, 9, 4);
  scene.add(fill);
  const rim = new T.DirectionalLight("#f0c4a0", .84);
  rim.position.set(4, 3, -7);
  scene.add(rim);

  const camera = new T.PerspectiveCamera(42, 1, .08, 100);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping = !motionReduced();
  orbit.dampingFactor = .15;
  orbit.minDistance = 5;
  orbit.maxDistance = 36;
  orbit.maxPolarAngle = Math.PI * .48;
  orbit.minPolarAngle = .14;
  orbit.minTargetRadius = 0;
  orbit.maxTargetRadius = 9;
  orbit.cursor.set(0, 1, 0);

  let world;
  try {
    world = buildWorld(scene, portrait);
  } catch {
    renderer.dispose();
    showWorldFallback();
    return false;
  }

  const ray = new T.Raycaster();
  const pointer = new T.Vector2();
  const projected = new T.Vector3();
  const focus = new T.Vector3();
  const heading = new T.Vector3();
  const move = new T.Vector3();
  let visible = true;
  let ready = true;
  let hovered = "";
  let selected = "";
  let animation;
  let destination;
  let down;
  let cameraTimer;

  const tags = new Map();
  world.objectsById.forEach((_, id) => {
    const tag = document.createElement("span");
    tag.dataset.marker = id;
    tag.textContent = document.querySelector(`[data-object="${id}"]`)?.textContent || id;
    tag.hidden = true;
    tags.set(id, tag);
    markers.append(tag);
  });

  function projectTags() {
    for (const [id, tag] of tags) {
      const shouldShow = (state.scan && id !== "graffiti") || hovered === id || selected === id;
      if (shouldShow) projected.copy(world.objectsById.get(id).marker).project(camera);
      tag.hidden = !shouldShow || projected.z < -1 || projected.z > 1 || Math.abs(projected.x) > .91 || Math.abs(projected.y) > .84;
      if (!tag.hidden) {
        tag.style.left = `${(projected.x + 1) * 50}%`;
        tag.style.top = `${(1 - projected.y) * 50}%`;
        tag.classList.toggle("selected", id === selected || id === hovered);
      }
    }
  }

  function frame(time) {
    animation = undefined;
    if (!ready || !visible || document.hidden) return;

    if (destination) {
      const speed = motionReduced() ? 1 : .15;
      camera.position.lerp(destination.position, speed);
      orbit.target.lerp(destination.target, speed);
      if (camera.position.distanceToSquared(destination.position) + orbit.target.distanceToSquared(destination.target) < .0016) {
        camera.position.copy(destination.position);
        orbit.target.copy(destination.target);
        destination = undefined;
      }
    }

    orbit.update();
    if (state.scan) {
      world.links.forEach(({ curve, pulse }, index) => {
        const fraction = motionReduced() ? .55 : (time * .00049 + index * .11) % 1;
        curve.getPointAt(fraction, pulse.position);
      });
    }
    renderer.render(scene, camera);
    projectTags();
    if (destination || (state.scan && !motionReduced())) requestFrame();
  }

  function requestFrame() {
    if (!animation && visible && !document.hidden) animation = requestAnimationFrame(frame);
  }

  function changeFeed(id, immediate = false) {
    const feed = feeds.find((item) => item.id === id) ?? feeds[0];
    const position = new T.Vector3(...feed.position);
    const target = new T.Vector3(...feed.target);
    if (immediate || motionReduced()) {
      camera.position.copy(position);
      orbit.target.copy(target);
      orbit.update();
      destination = undefined;
    } else {
      destination = { position, target };
      clearTimeout(cameraTimer);
      stage.classList.add("feed-shift");
      cameraTimer = setTimeout(() => stage.classList.remove("feed-shift"), 360);
    }
    stage.dataset.camera = feed.id;
    requestFrame();
  }

  function resize() {
    const { clientWidth: width, clientHeight: height } = stage;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.fov = width < 520 ? 51 : 42;
    camera.updateProjectionMatrix();
    const automatic = width < 660 || (navigator.deviceMemory ?? 8) <= 4 ? 1 : 1.55;
    renderer.setPixelRatio(Math.min(devicePixelRatio, automatic));
    renderer.setSize(width, height, false);
    requestFrame();
  }

  function highlight() {
    world.highlight(hovered || selected);
    requestFrame();
  }

  function pick(event) {
    const bounds = canvas.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(world.groups, true).find(({ object }) => !object.userData.ignorePick);
    let object = hit?.object;
    while (object && !object.userData.object) object = object.parent;
    return object?.userData.object ?? "";
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (event.isPrimary) down = [event.clientX, event.clientY];
  });
  canvas.addEventListener("pointerup", (event) => {
    if (!down || !event.isPrimary) return;
    const distance = Math.hypot(event.clientX - down[0], event.clientY - down[1]);
    down = undefined;
    if (distance > 7) return;
    const id = pick(event);
    if (id) go("inspect", id);
  });
  canvas.addEventListener("pointercancel", () => { down = undefined; });
  canvas.addEventListener("pointermove", (event) => {
    if (event.buttons || event.pointerType !== "mouse") return;
    const id = pick(event);
    if (id === hovered) return;
    hovered = id;
    stage.classList.toggle("has-hover", Boolean(hovered));
    highlight();
    go("peek", id);
  });
  canvas.addEventListener("pointerleave", () => {
    hovered = "";
    stage.classList.remove("has-hover");
    highlight();
    go("peek", "");
  });

  canvas.addEventListener("keydown", (event) => {
    const keys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    destination = undefined;
    camera.getWorldDirection(heading);
    heading.setY(0).normalize();
    const lateral = /[ad]|Left|Right/.test(event.key);
    if (lateral) move.set(-heading.z, 0, heading.x);
    else move.copy(heading);
    const reverse = ["ArrowDown", "ArrowLeft", "a", "s"].includes(event.key);
    move.multiplyScalar(reverse ? -.48 : .48);
    focus.copy(orbit.target).add(move);
    if (Math.abs(focus.x) > 8 || Math.abs(focus.z) > 6) return;
    orbit.target.copy(focus);
    camera.position.add(move);
    requestFrame();
  });

  orbit.addEventListener("change", requestFrame);
  orbit.addEventListener("start", () => { destination = undefined; });
  document.addEventListener("visibilitychange", requestFrame);
  document.addEventListener("experience-change", ({ detail: { key, value } }) => {
    if (key === "feed") changeFeed(value);
    if (key === "motion") orbit.enableDamping = !motionReduced();
    if (key === "scan") {
      stage.classList.toggle("scan-view", value);
      world.setScan(value);
    }
    requestFrame();
  });
  document.addEventListener("world-highlight", ({ detail }) => {
    selected = detail;
    highlight();
  });
  document.getElementById("reset-camera").addEventListener("click", () => changeFeed(state.feed));
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    ready = false;
    showWorldFallback();
  });
  canvas.addEventListener("webglcontextrestored", () => {
    ready = true;
    stage.dataset.renderer = "webgl";
    canvas.hidden = false;
    status.hidden = true;
    resize();
  });
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) requestFrame();
  }).observe(stage);
  stage.dataset.renderer = "webgl";
  canvas.hidden = false;
  status.hidden = true;
  stage.classList.toggle("scan-view", state.scan);
  world.setScan(state.scan);
  changeFeed(initialFeed, true);
  resize();
  renderer.render(scene, camera);
  projectTags();
  return true;
}

export function showWorldFallback() {
  stage.dataset.renderer = "fallback";
  canvas.hidden = true;
  status.hidden = false;
  status.textContent = "Static rooftop view. Portfolio links and object profiles are available.";
}
