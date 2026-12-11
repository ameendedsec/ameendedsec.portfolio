import { directions, layouts, rotate, trace } from "./puzzle-model.js";
import { sound } from "./state.js";

const board = document.getElementById("puzzle-board");
const select = document.getElementById("puzzle-select");
const status = document.getElementById("puzzle-status");
const counter = document.querySelector("#puzzle-moves b");
const reward = document.getElementById("puzzle-reward");
let layout;
let tiles;
let moves;
let solved;

layouts.forEach(({ name }, index) => select.add(new Option(name, index)));

function update(hint = -1) {
  const { connected, path } = trace(tiles, layout.size, layout.start, layout.end);
  board.dataset.solved = String(Boolean(path.length));
  tiles.forEach((mask, index) => {
    const element = board.children[index];
    element.classList.toggle("energized", connected.has(index));
    element.classList.toggle("path", path.includes(index));
    element.classList.toggle("hint", hint === index);
    const ports = directions.filter(({ bit }) => mask & bit);
    element.dataset.ports = String(mask);
    for (const { name } of directions) element.classList.toggle(name, ports.some((port) => port.name === name));
    if (index !== layout.start && index !== layout.end) {
      element.setAttribute("aria-label", `Row ${Math.floor(index / layout.size) + 1}, column ${index % layout.size + 1}: ports ${ports.map(({ name }) => name).join(", ")}. Rotate clockwise.`);
    }
  });
  counter.textContent = moves;
  if (path.length && !solved) {
    status.textContent = `Route connected in ${moves} moves.`;
    sound("solved");
  } else if (!path.length && solved) {
    status.textContent = "Route interrupted.";
  }
  solved = Boolean(path.length);
  reward.hidden = !solved;
}

function resetPuzzle() {
  layout = layouts[Number(select.value)];
  moves = 0;
  solved = false;
  tiles = [...layout.initial];
  status.textContent = "";
  board.replaceChildren();
  board.style.setProperty("--tiles", layout.size);

  tiles.forEach((_, index) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.dataset.tile = index;
    const endpoint = index === layout.start ? "Source" : index === layout.end ? "Destination" : "";
    tile.innerHTML = '<span class="port port-up"></span><span class="port port-right"></span><span class="port port-down"></span><span class="port port-left"></span><span class="tile-center"></span>';
    if (endpoint) {
      tile.disabled = true;
      tile.classList.add("endpoint");
      tile.setAttribute("aria-label", endpoint);
      tile.querySelector(".tile-center").textContent = endpoint === "Source" ? "S" : "D";
    }
    board.append(tile);
  });

  update();
}

board.addEventListener("click", (event) => {
  const tile = event.target.closest("[data-tile]");
  if (!tile || tile.disabled) return;
  const index = Number(tile.dataset.tile);
  tiles[index] = rotate(tiles[index]);
  moves++;
  if (!solved) status.textContent = "";
  update();
});
select.addEventListener("change", resetPuzzle);
document.getElementById("puzzle-reset").addEventListener("click", resetPuzzle);
document.getElementById("puzzle-hint").addEventListener("click", () => {
  const index = layout.path.find((tile) => tiles[tile] !== layout.solution[tile]);
  if (solved || index === undefined) return;
  status.textContent = `Try adjusting row ${Math.floor(index / layout.size) + 1}, column ${index % layout.size + 1}.`;
  update(index);
});
resetPuzzle();
