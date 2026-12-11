import "./experience.js";
import "../app.js";
import "../art.js";
import "./puzzle.js";
import "./experience.css";

import { state } from "./state.js";

let portraitStarted = false;
function preparePortrait() {
  if (portraitStarted || state.mode !== "immersive") return;
  portraitStarted = true;
  import("./portrait.js").then(({ startPortrait }) => startPortrait()).catch(() => {});
}
preparePortrait();
document.addEventListener("experience-change", ({ detail }) => {
  if (detail.key === "mode") preparePortrait();
});

const cube = document.getElementById("cube-navigator");
const observer = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  import("../cube.js");
}, { rootMargin: "170px" });
observer.observe(cube);
