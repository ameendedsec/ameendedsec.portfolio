import * as T from "three";
import { objects } from "./scene-data.js";

const positions = {
  portrait: [-6.15, 0, -4.4, 3.9],
  laptop: [-3.55, 0, -.65, 2.1],
  router: [4.2, 0, -.8, 2.0],
  camera: [7.05, 0, -4.4, 4.05],
  archive: [-6.1, 0, 2.5, 1.6],
  cube: [.15, 0, -3.0, 2.45],
  comms: [5.1, 0, 3.2, 2.7],
  terminal: [-.95, 0, 2.8, 2.5],
  graffiti: [3.25, 2.35, -6.18, .82]
};

export function buildWorld(scene, portrait) {
  const objectsById = new Map();
  const materials = [];
  const glass = [];
  const geometry = new T.BoxGeometry(1, 1, 1);
  const networkColor = new T.Color("#79d9e8");
  const palette = {};
  const links = [];
  const up = new T.Vector3(0, 1, 0);

  function material(name, color, properties = {}) {
    if (palette[name]) return palette[name];
    const mat = new T.MeshStandardMaterial({ color, roughness: .84, metalness: .15, ...properties });
    materials.push({ mat, color: mat.color.clone() });
    palette[name] = mat;
    return mat;
  }

  const concrete = material("concrete", 0x454b52, { metalness: 0, roughness: .98 });
  const walls = material("wall", 0x555d65);
  const steel = material("steel", 0x58646d, { metalness: .65 });
  const dark = material("dark", 0x282e34);
  const trim = material("trim", 0x333c44);
  const plate = material("plate", 0x6d7780, { metalness: .46 });
  const tape = material("tape", 0xb88552, { metalness: .01 });
  const warm = material("orange", 0xa45d38, { metalness: .25 });
  const display = material("display", 0x4e6978, { emissive: 0x2a485b, emissiveIntensity: .52, roughness: .42 });
  const leds = material("leds", 0x83d5e5, { emissive: 0x4c8a9f, emissiveIntensity: .57 });
  const lamp = material("lamp", 0xe1c3a9, { emissive: 0xd5ab85, emissiveIntensity: 1.8 });

  function box(parent, mat, x, y, z, width, height, depth) {
    const mesh = new T.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    parent.add(mesh);
    return mesh;
  }

  function segment(parent, mat, from, to, width) {
    const start = new T.Vector3(...from);
    const vector = new T.Vector3(...to).sub(start);
    const middle = start.addScaledVector(vector, .5);
    const mesh = box(parent, mat, middle.x, middle.y, middle.z, width, vector.length(), width);
    mesh.quaternion.setFromUnitVectors(up, vector.normalize());
    return mesh;
  }

  const shade = new T.CanvasTexture(makeCanvas(64, 64, (ctx) => {
    const fade = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
    fade.addColorStop(0, "#000a");
    fade.addColorStop(1, "#0000");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, 64, 64);
  }));
  function shadow(parent, radius = 1.4) {
    const mesh = new T.Mesh(new T.PlaneGeometry(radius * 2, radius * 2),
      new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = .009;
    mesh.userData.ignorePick = true;
    parent.add(mesh);
  }

  box(scene, concrete, 0, -.36, 0, 19.4, .71, 13.5);
  box(scene, material("facade", 0x323940), 0, -4.1, 0, 18.95, 7.65, 13.1);
  for (let level = 0; level < 3; level++) {
    const y = -1.3 - level * 2.1;
    for (let bay = 0; bay < 9; bay++) {
      const x = -7.8 + bay * 1.94;
      box(scene, dark, x, y, 6.56, 1.18, .62, .05);
      if ((level + bay) % 4 === 0) box(scene, tape, x, y, 6.6, .85, .37, .03);
    }
    for (let bay = 0; bay < 6; bay++) {
      const z = -5.1 + bay * 1.97;
      box(scene, dark, 9.49, y, z, .05, .62, 1.12);
    }
  }
  box(scene, walls, 0, 1.41, -6.45, 19.4, 2.85, .35);
  box(scene, dark, 0, 2.86, -6.44, 19.55, .15, .56);
  box(scene, dark, -9.55, .45, .1, .25, .9, 12.8);
  box(scene, dark, 9.55, .45, .1, .25, .9, 12.8);
  box(scene, dark, 0, .23, 6.65, 19.1, .47, .23);

  const floorGrid = new T.GridHelper(19, 25, 0x64717a, 0x4c5760);
  floorGrid.scale.z = .69;
  floorGrid.position.y = .003;
  scene.add(floorGrid);
  for (let i = -7; i <= 7; i++) {
    box(scene, dark, i * 1.18, 1.05, -6.22, .028, 2.06, .03);
    if (Math.abs(i) < 5) box(scene, tape, i * .92, .01, 5.7, .58, .014, .15).rotation.y = -.52;
  }
  for (const edge of [-9.4, 9.4]) {
    for (const z of [-5, -2, 1, 4, 6.1]) box(scene, steel, edge, 1.1, z, .1, 1.22, .1);
    box(scene, steel, edge, 1.55, .3, .1, .095, 11.6);
    box(scene, steel, edge, 1.18, .3, .055, .055, 11.6);
  }
  for (const x of [-8.35, 8.4]) {
    box(scene, dark, x, .088, -3.3, .22, .17, 6.2);
    box(scene, plate, x, .18, -2.76, .26, .045, 1.55);
    for (let i = 0; i < 7; i++) box(scene, dark, x, .205, -3.4 + i * .22, .20, .008, .045);
  }

  const backBar = [-8.4, 3.2, -5.9];
  const frontBar = [8.85, 3.9, -5.9];
  [backBar, frontBar].forEach(([x, y, z]) => {
    segment(scene, steel, [x, 0, z], [x, y, z], .08);
    box(scene, lamp, x, y, z + .14, .37, .12, .28);
  });
  const cableCurve = new T.CatmullRomCurve3([
    new T.Vector3(...backBar), new T.Vector3(-1.5, 2.65, -5.94), new T.Vector3(...frontBar)
  ]);
  scene.add(new T.Mesh(new T.TubeGeometry(cableCurve, 28, .018, 5, false), dark));

  const skyline = [
    [-10,-21,4,9,4], [-4,-27,5,11,4], [2,-23,4,10,4], [7,-19,3.3,8,3.3],
    [12,-21,3.7,12.5,3], [17,-16,4,8.5,3], [-17,-15,5,12,4], [-23,-11,5,14,4.5],
    [19,-6,4,12,4], [-18,-2,4,7,4], [21,4,5,10,4], [9,-34,7,16,6],
    [-15,-33,6,15.5,5], [22,-29,6,15,5], [-26,-25,6,13,6], [-1,-38,4,16,4],
    [28,-13,5,14.8,4], [-29,2,6,12,5], [28,9,4,10,4], [1,-29,3,8,5]
  ];
  const buildingMaterials = [material("sky1", 0x363e47), material("sky2", 0x464d56), material("sky3", 0x2d353e)];
  const windowTransforms = [];
  for (const [number, [x, z, width, height, depth]] of skyline.entries()) {
    const roof = height - 7.8;
    box(scene, buildingMaterials[number % 3], x, roof - height / 2, z, width, height, depth);
    box(scene, dark, x, roof + .01, z, width + .08, .11, depth + .08);
    if (number % 4 === 0) {
      box(scene, steel, x, roof + .6, z, .08, 1.2, .08);
      box(scene, warm, x, roof + 1.25, z, .12, .12, .12);
    }
    for (let row = 0; row < height - 1; row++) {
      for (let col = 0; col < width - 1; col++) {
        if ((row * 19 + col * 13 + number * 17) % 7 > 3) continue;
        windowTransforms.push([x - width / 2 + .62 + col, roof - .6 - row, z + depth / 2 + .013]);
      }
    }
  }

  const lit = new T.MeshBasicMaterial({ color: 0xa8927b });
  const windows = new T.InstancedMesh(geometry, lit, windowTransforms.length);
  const transform = new T.Object3D();
  windowTransforms.forEach(([x, y, z], index) => {
    transform.position.set(x, y, z);
    transform.scale.set(.42, .19, .025);
    transform.updateMatrix();
    windows.setMatrixAt(index, transform.matrix);
    windows.setColorAt(index, new T.Color(index % 6 ? 0xa6a7a7 : 0xffdfb9));
  });
  scene.add(windows);

  function texture(canvas, width, height, callback) {
    const tex = new T.CanvasTexture(makeCanvas(width, height, callback));
    tex.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshBasicMaterial({ map: tex, transparent: true });
    glass.push(mat);
    const mesh = new T.Mesh(new T.PlaneGeometry(...canvas), mat);
    return mesh;
  }

  function screen(group, width, height, x, y, z, draw) {
    const mesh = texture([width, height], 320, 180, draw);
    mesh.position.set(x, y, z);
    group.add(mesh);
  }

  function desk(g, width = 2.3, height = 1.02) {
    box(g, steel, 0, height, 0, width, .12, 1.06);
    box(g, dark, 0, height - .16, 0, width - .1, .16, .9);
    for (const x of [-width * .43, width * .43]) {
      for (const z of [-.37, .37]) box(g, steel, x, height * .5, z, .10, height, .11);
    }
  }

  function add(id, build) {
    const [x, y, z, height] = positions[id];
    const group = new T.Group();
    group.name = id;
    group.userData.object = id;
    group.position.set(x,y,z);
    if (id !== "graffiti") shadow(group);
    build(group);
    scene.add(group);
    objectsById.set(id, { group, marker: new T.Vector3(x, y + height, z), outline: null });
  }

  add("portrait", (g) => {
    box(g, steel, -.91, 1.49, 0, .11, 2.98, .16);
    box(g, steel, .91, 1.49, 0, .11, 2.98, .16);
    box(g, dark, 0, 2.35, 0, 1.88, 2.7, .16);
    box(g, tape, 0, 3.69, .090, 1.88, .075, .035);
    if (portrait) {
      const photo = new T.Texture(portrait);
      photo.colorSpace = T.SRGBColorSpace;
      photo.needsUpdate = true;
      const poster = new T.Mesh(new T.PlaneGeometry(1.72, 2.18), new T.MeshBasicMaterial({ map: photo, transparent: true }));
      poster.position.set(0, 2.55, .095);
      g.add(poster);
    }
    screen(g, 1.68, .35, 0, 1.24, .102, (ctx) => {
      ctx.fillStyle = "#d5e3e9";
      ctx.font = "bold 60px monospace";
      ctx.fillText("AMEEN_S", 6, 128);
    });
  });

  add("laptop", (g) => {
    desk(g, 2.25);
    box(g, plate, 0, 1.13, .11, 1.29, .075, .84);
    box(g, dark, 0, 1.47, -.28, 1.30, .70, .09);
    screen(g, 1.13, .57, 0, 1.47, -.23, (ctx) => {
      ctx.fillStyle = "#14242d";
      ctx.fillRect(0, 0, 320, 180);
      ctx.fillStyle = "#9cdaea";
      ctx.font = "bold 29px monospace";
      ctx.fillText("CHAINSHIELD", 20, 57);
      ctx.strokeStyle = "#81a9ba";
      [[127,60],[132,88],[146,111],[117,73]].forEach(([width,height], i) => ctx.strokeRect(20 + i * 73, 165 - height * .65, width * .39, height * .65));
    });
    box(g, trim, 0, 1.17, .13, .96, .02, .44);
  });

  add("router", (g) => {
    desk(g, 2.13, .91);
    box(g, trim, 0, 1.13, .01, 1.61, .32, .83);
    box(g, plate, 0, 1.30, .01, 1.62, .05, .84);
    for (const x of [-.70, .70]) {
      const antenna = box(g, dark, x, 1.63, -.31, .055, .76, .06);
      antenna.rotation.z = x * .22;
    }
    for (let i = 0; i < 6; i++) box(g, i < 4 ? leds : tape, -.60 + i * .18, 1.13, .44, .095, .046, .02);
    for (let i = 0; i < 6; i++) box(g, dark, -.58 + i * .21, 1.328, -.13, .16, .015, .21);
  });

  add("camera", (g) => {
    box(g, plate, 0, .06, 0, .73, .12, .66);
    segment(g, steel, [0, .10, 0], [0, 3.6, 0], .11);
    segment(g, steel, [0, 3.54, 0], [-.45, 3.72, .16], .065);
    const housing = new T.Group();
    housing.position.set(-.46, 3.70, .28);
    housing.rotation.set(.19, -.42, 0);
    g.add(housing);
    box(housing, plate, 0, 0, 0, .50, .32, .61);
    box(housing, dark, 0, .18, .01, .57, .035, .71);
    box(housing, dark, 0, 0, .32, .26, .25, .08);
    box(housing, display, 0, 0, .366, .135, .135, .028);
    box(housing, warm, .16, -.09, .345, .05, .06, .03);
  });

  add("archive", (g) => {
    for (const [x, y, z, width] of [[.06,.43,0,1.91], [.13,1.06,-.06,1.52]]) {
      box(g, warm, x, y, z, width, .71, .99);
      box(g, plate, x, y + .36, z, width + .06, .067, 1.02);
      for (const edge of [-.32,.32]) box(g, dark, x+width*edge, y, z + .503, .12, .68, .036);
      screen(g, .69, .24, x, y + .04, z + .513, (ctx) => {
        ctx.fillStyle = "#171d23";
        ctx.fillRect(0, 0, 320, 180);
        ctx.fillStyle = "#e9ddd3";
        ctx.font = "bold 51px monospace";
        ctx.fillText("ARCHIVE", 38, 112);
      });
    }
  });

  add("cube", (g) => {
    box(g, plate, 0, .11, 0, 1.32, .22, 1.29);
    box(g, steel, 0, .67, 0, .97, 1.15, .93);
    box(g, dark, 0, 1.28, 0, 1.21, .17, 1.2);
    const cube = new T.Group();
    cube.position.y = 1.87;
    cube.rotation.y = .32;
    g.add(cube);
    box(cube, trim, 0, 0, 0, 1.08, 1.08, 1.08);
    for (const direction of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      const side = new T.Group();
      side.rotation.y = direction;
      cube.add(side);
      box(side, dark, 0, 0, .55, .76, .74, .028);
      box(side, plate, 0, 0, .568, .42, .42, .027);
      for (const sign of [-1, 1]) {
        box(side, leds, sign*.36, .26, .566, .09, .045, .044);
        box(side, steel, sign*.49, 0, .56, .08, .97, .045);
      }
    }
  });

  add("comms", (g) => {
    box(g, steel, 0, .12, 0, .75, .22, .6);
    box(g, trim, 0, 1.05, 0, .25, 2.02, .24);
    box(g, plate, 0, 2.10, .08, .71, .86, .39);
    box(g, dark, 0, 2.24, .283, .56, .43, .025);
    box(g, display, 0, 2.24, .30, .46, .30, .026);
    for (let i = 0; i < 4; i++) box(g, dark, 0, 1.86 + i*.038, .28, .33, .013, .029);
    box(g, warm, .21, 1.82, .302, .105, .082, .036);
  });

  add("terminal", (g) => {
    desk(g, 2.66);
    box(g, dark, 0, 1.31, -.21, .14, .46, .17);
    box(g, steel, 0, 1.79, -.21, 1.83, .94, .15);
    screen(g, 1.69, .79, 0, 1.79, -.13, (ctx) => {
      ctx.fillStyle = "#10212b";
      ctx.fillRect(0, 0, 320, 180);
      ctx.fillStyle = "#a4dee9";
      ctx.font = "23px monospace";
      ctx.fillText("visitor@ameen", 20, 52);
      ctx.fillText("> help", 20, 90);
      ctx.fillStyle = "#6a98a8";
      ctx.fillRect(22, 116, 219, 5);
      ctx.fillRect(22, 132, 169, 5);
    });
    box(g, trim, 0, 1.13, .31, 1.37, .086, .37);
    for (let i = 0; i < 12; i++) box(g, plate, -.6 + i * .108, 1.179, .31, .073, .008, .22);
    box(g, dark, 1.03, .54, .0, .41, .79, .77);
    box(g, leds, 1.03, .72, .392, .046, .048, .022);
  });

  add("graffiti", (g) => {
    screen(g, 5.25, 1.9, 0, -.62, 0, (ctx) => {
      ctx.save();
      ctx.scale(.5, .5);
      ctx.translate(36, 24);
      ctx.rotate(-.06);
      ctx.fillStyle = "#c6cdd2";
      ctx.font = "900 91px sans-serif";
      ctx.fillText("CUT THE", 10, 115);
      ctx.fillStyle = "#eab582";
      ctx.fillText("NOISE.", 40, 207);
      ctx.fillStyle = "#abc1cf";
      ctx.font = "bold 31px monospace";
      ctx.fillText("/AMEEN_S", 252, 268);
      ctx.strokeStyle = "#c6cdd2";
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(408, 126);
      ctx.lineTo(526, 151);
      ctx.lineTo(470, 194);
      ctx.moveTo(526, 151);
      ctx.lineTo(488, 96);
      ctx.stroke();
      ctx.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 460; i++) {
        ctx.fillRect(i * 37 % 550, i * 79 % 276, 1 + i % 4, 1 + i % 3);
      }
      ctx.restore();
    });
  });

  const bright = new T.LineBasicMaterial({ color: networkColor, transparent: true, opacity: .73 });
  const signal = new T.MeshBasicMaterial({ color: networkColor });
  const linkGroup = new T.Group();
  const groups = [...objectsById.values()].map(({ group }) => group);
  function link(from, to) {
    const start = objectsById.get(from).marker.clone();
    const end = objectsById.get(to).marker.clone();
    const mid = start.clone().lerp(end, .5);
    mid.y += .7;
    const curve = new T.QuadraticBezierCurve3(start, mid, end);
    const path = new T.BufferGeometry().setFromPoints(curve.getPoints(20));
    const line = new T.Line(path, bright);
    const pulse = new T.Mesh(new T.SphereGeometry(.043, 6, 5), signal);
    linkGroup.add(line, pulse);
    links.push({ curve, pulse });
  }
  for (const item of objects.filter(({ id }) => !["router", "graffiti"].includes(id))) link("router", item.id);
  linkGroup.visible = false;
  scene.add(linkGroup);

  const outline = new T.BoxHelper(new T.Object3D(), 0xffbd78);
  outline.visible = false;
  scene.add(outline);
  for (const { group } of objectsById.values()) {
    const edges = new T.BoxHelper(group, 0x78a4b7);
    edges.visible = false;
    scene.add(edges);
    objectsById.get(group.name).outline = edges;
  }

  function setScan(active) {
    linkGroup.visible = active;
    for (const { mat, color } of materials) {
      const brightness = color.r * .21 + color.g * .72 + color.b * .07;
      mat.color.copy(color);
      if (active) mat.color.setRGB(brightness * .77, brightness * .81, brightness * .86);
    }
    glass.forEach((entry) => entry.color.set(active ? 0xbacbd6 : 0xffffff));
    objectsById.forEach(({ outline: edges }, id) => { edges.visible = active && id !== "graffiti"; });
  }

  function highlight(id) {
    outline.visible = Boolean(id && objectsById.has(id));
    if (outline.visible) outline.setFromObject(objectsById.get(id).group);
  }

  return { objectsById, groups, links, setScan, highlight };
}

function makeCanvas(width, height, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  draw(context);
  return canvas;
}
