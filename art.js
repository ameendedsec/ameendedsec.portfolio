"use strict";

function paintCanvas(id, paint) {
  const canvas = document.getElementById(id);
  const context = canvas.getContext("2d");
  if (!context) return;

  function draw() {
    const { width, height } = canvas.getBoundingClientRect();
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint(context, width, height);
  }

  new ResizeObserver(draw).observe(canvas);
}

function trace(context, points) {
  context.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
}

function node(context, x, y, strong = false) {
  context.fillStyle = strong ? "#d6ff6c" : "#93b65c";
  context.strokeStyle = strong ? "#d6ff6c99" : "#93b65c77";
  context.strokeRect(x - 5, y - 5, 10, 10);
  context.fillRect(x - 2, y - 2, 4, 4);
}

paintCanvas("chain-art", (context, width, height) => {
  const centerX = width * .53;
  const centerY = height * .53;
  const unit = Math.min(width * .09, height * .19);
  const hub = [centerX, centerY];
  const nodes = [
    [width * .14, height * .54],
    [width * .29, height * .26],
    [width * .83, height * .27],
    [width * .87, height * .64],
    [width * .64, height * .82],
    [width * .23, height * .78]
  ];

  const light = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, width * .53);
  light.addColorStop(0, "#8bcd522b");
  light.addColorStop(1, "#080d0900");
  context.fillStyle = light;
  context.fillRect(0, 0, width, height);

  context.strokeStyle = "#8bae5762";
  context.setLineDash([3, 4]);
  for (const point of nodes) {
    const midX = (point[0] + centerX) / 2;
    trace(context, [point, [midX, point[1]], [midX, centerY], hub]);
    context.stroke();
  }
  context.setLineDash([]);
  nodes.forEach(([x, y], index) => node(context, x, y, index === 3));

  for (let tier = 2; tier >= 0; tier--) {
    const y = centerY + (tier - 1) * unit * .47;
    const top = [[centerX, y - unit * .57], [centerX + unit * 1.43, y], [centerX, y + unit * .57], [centerX - unit * 1.43, y]];
    const corners = [top[3], top[2], top[1], [top[1][0], y + unit * .24], [centerX, y + unit * .81], [top[3][0], y + unit * .24]];
    trace(context, corners);
    context.closePath();
    context.fillStyle = "#1b2d14";
    context.strokeStyle = "#b1d775aa";
    context.fill();
    context.stroke();
    trace(context, top);
    context.closePath();
    context.fillStyle = tier === 0 ? "#314b1d" : "#263a1a";
    context.fill();
    context.stroke();
  }

  node(context, centerX, centerY - unit * .47, true);
  context.font = "9px Plex, monospace";
  context.fillStyle = "#c2d6a6";
  context.fillText("01", nodes[0][0] + 9, nodes[0][1] - 7);
  context.fillText("02", nodes[2][0] - 19, nodes[2][1] - 8);
  context.fillText("03", nodes[3][0] - 19, nodes[3][1] + 14);
});

const karnatakaOutline = [
  [0.77, 0.024], [0.729, 0.022], [0.739, 0.01], [0.718, 0.0], [0.672, 0.044],
  [0.637, 0.039], [0.629, 0.079], [0.59, 0.081], [0.601, 0.092], [0.579, 0.113],
  [0.541, 0.102], [0.499, 0.125], [0.51, 0.167], [0.41, 0.166], [0.344, 0.143],
  [0.331, 0.157], [0.349, 0.174], [0.352, 0.218], [0.265, 0.219], [0.251, 0.236],
  [0.188, 0.221], [0.185, 0.246], [0.134, 0.254], [0.134, 0.27], [0.107, 0.278],
  [0.085, 0.262], [0.065, 0.281], [0.04, 0.28], [0.062, 0.299], [0.053, 0.319],
  [0.094, 0.33], [0.061, 0.35], [0.084, 0.352], [0.071, 0.379], [0.056, 0.379],
  [0.063, 0.389], [0.001, 0.406], [0.037, 0.408], [0.056, 0.461], [0.037, 0.466],
  [0.051, 0.477], [0.047, 0.498], [0.0, 0.518], [0.002, 0.532], [0.039, 0.545],
  [0.116, 0.669], [0.173, 0.83], [0.204, 0.826], [0.213, 0.844], [0.276, 0.854],
  [0.264, 0.863], [0.296, 0.868], [0.284, 0.874], [0.295, 0.899], [0.381, 0.929],
  [0.396, 0.948], [0.45, 0.944], [0.452, 0.963], [0.517, 0.976], [0.518, 0.989],
  [0.613, 1.0], [0.627, 0.971], [0.742, 0.976], [0.757, 0.949], [0.797, 0.948],
  [0.82, 0.924], [0.752, 0.905], [0.784, 0.887], [0.78, 0.844], [0.812, 0.843],
  [0.825, 0.817], [0.921, 0.83], [0.949, 0.804], [0.973, 0.815], [0.961, 0.803],
  [1.0, 0.754], [0.953, 0.747], [0.959, 0.71], [0.889, 0.702], [0.897, 0.672],
  [0.859, 0.675], [0.863, 0.655], [0.764, 0.695], [0.748, 0.696], [0.743, 0.672],
  [0.688, 0.66], [0.676, 0.67], [0.686, 0.684], [0.647, 0.687], [0.657, 0.659],
  [0.624, 0.625], [0.653, 0.624], [0.654, 0.641], [0.68, 0.649], [0.719, 0.645],
  [0.736, 0.666], [0.745, 0.653], [0.721, 0.645], [0.736, 0.632], [0.725, 0.631],
  [0.759, 0.627], [0.759, 0.611], [0.735, 0.601], [0.734, 0.621], [0.711, 0.6],
  [0.682, 0.6], [0.671, 0.618], [0.634, 0.614], [0.622, 0.592], [0.642, 0.579],
  [0.595, 0.562], [0.618, 0.513], [0.595, 0.507], [0.598, 0.492], [0.666, 0.503],
  [0.685, 0.479], [0.642, 0.431], [0.676, 0.407], [0.655, 0.379], [0.689, 0.365],
  [0.761, 0.369], [0.756, 0.321], [0.78, 0.316], [0.7, 0.289], [0.751, 0.271],
  [0.74, 0.261], [0.759, 0.21], [0.732, 0.18], [0.761, 0.15], [0.8, 0.143],
  [0.746, 0.127], [0.793, 0.071], [0.77, 0.062], [0.782, 0.026], [0.77, 0.024]
];

paintCanvas("map-art", (context, width, height) => {
  const mapHeight = height * .83;
  const mapWidth = mapHeight * .72;
  const left = width * .5 - mapWidth / 2;
  const top = height * .09;
  const point = ([x, y]) => [left + x * mapWidth, top + y * mapHeight];

  const glow = context.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, height * .58);
  glow.addColorStop(0, "#8ab75a27");
  glow.addColorStop(1, "#11181100");
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

  context.strokeStyle = "#91ab7361";
  context.setLineDash([3, 5]);
  for (const radius of [.22, .36, .49]) {
    context.beginPath();
    context.arc(width / 2, height * .52, height * radius, 0, Math.PI * 2);
    context.stroke();
  }
  context.setLineDash([]);

  trace(context, karnatakaOutline.map(point));
  context.closePath();
  context.fillStyle = "#303d25";
  context.strokeStyle = "#b5d681";
  context.fill();
  context.stroke();

  const marker = point([.779, .799]);
  const [x, y] = marker;
  context.strokeStyle = "#c7dca48a";
  trace(context, [[x, y], [x + 15, y - 19], [Math.min(x + 61, width - 21), y - 19]]);
  context.stroke();
  node(context, ...marker, true);
  context.font = "8px Plex, monospace";
  context.fillStyle = "#d3e1bc";
  context.fillText("BLR", x + 19, y - 24);
});
