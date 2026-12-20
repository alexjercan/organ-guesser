import organs from "../organs.json";
import { MAX_LIVES, type Round } from "../game";
import { $ } from "./dom";

export function renderAnatomy(state: Round, animate: boolean) {
  renderOrganBin(state, animate);
  drawBody(state);
  drawECG(state);
}

const anatomyParts: [string, string][] = [
  [
    "M156 46 Q150 32 167 30 Q178 23 187 32 Q203 29 207 43 Q211 59 197 62 Q181 69 162 62 Q150 60 156 46Z",
    "#eea592",
  ],
  ["M191 65 Q199 59 207 65 Q199 73 191 65Z", "#fef9eb"],
  [
    "M181 138 Q174 127 164 141 Q160 153 184 169 Q208 151 204 141 Q195 127 181 138Z",
    "#d95f57",
  ],
  [
    "M176 116 Q150 112 141 141 L139 164 Q150 177 174 163Z M189 116 Q214 112 224 141 L226 164 Q214 177 191 163Z",
    "#e4a6a0",
  ],
  ["M139 176 Q156 169 184 175 Q188 193 169 201 L139 197Z", "#ad7350"],
  [
    "M151 201 Q136 192 137 210 Q133 230 148 228 Q161 220 151 201Z M208 201 Q223 192 223 210 Q227 230 212 228 Q199 220 208 201Z",
    "#bb756a",
  ],
  [
    "M197 167 Q187 180 195 194 Q202 209 215 198 Q223 189 211 180 Q204 174 204 166Z",
    "#e5bb83",
  ],
  ["M163 207 Q181 197 202 206 L199 213 Q185 215 161 215Z", "#dcaa58"],
  ["M216 167 Q227 164 229 177 Q225 193 219 191Z", "#a98aa7"],
  [
    "M164 229 Q158 235 167 239 L190 239 Q195 239 195 244 Q195 248 190 248 L167 248 Q160 248 161 254 Q162 258 168 258 L194 258 L194 252 L169 252 Q165 252 170 251 L191 251 Q201 251 201 244 Q201 233 191 233 L169 233 Q165 233 170 229Z",
    "#e2a38b",
  ],
  [
    "M100 198 Q106 196 111 200 L100 226 Q96 231 89 226Z M248 198 Q254 196 258 200 L271 226 Q265 231 259 226Z",
    "#dcbda0",
  ],
  ["M158 286 L147 384 Q147 393 154 392 L166 292Z", "#faf4da"],
  ["M162 194 Q157 200 162 206 Q169 209 171 201 Q171 196 166 193Z", "#82a96e"],
  ["M148 259 Q143 268 148 274 Q153 278 155 271 L154 260Z", "#c38d77"],
  [
    "M170 100 Q166 94 163 99 Q161 110 169 111 L177 106 L183 106 L191 111 Q199 110 197 99 Q194 94 190 100 L180 104Z",
    "#cb907b",
  ],
  [
    "M168 269 Q180 263 192 269 Q197 279 190 286 L183 289 L183 295 L177 295 L177 289 Q164 285 168 269Z",
    "#d6ae6e",
  ],
  ["M178 111 L182 111 L185 172 Q188 178 183 180 L178 176Z", "#c8a9a0"],
  [
    "M154 219 Q146 219 146 228 L146 255 Q146 267 156 267 L204 267 Q214 267 214 255 L214 229 Q214 219 206 219 L191 219 L191 226 L202 226 Q207 226 207 231 L207 253 Q207 260 201 260 L159 260 Q153 260 153 253 L153 232 Q153 226 159 226 L181 226 L181 219Z",
    "#b78c75",
  ],
  [
    "M140 54 Q131 52 132 64 Q133 75 140 74Z M220 54 Q229 52 228 64 Q227 75 220 74Z",
    "#e0b39c",
  ],
  ["M180 64 L175 73 Q180 77 185 73Z", "#d2b29a"],
  ["M174 81 Q180 78 186 81 L185 85 Q180 89 175 85Z", "#da8d89"],
  ["M180 109 L186 109 L187 127 L184 131 L180 127Z", "#d1bcb0"],
  ["M137 198 Q143 190 151 199Z M208 199 Q215 190 222 198Z", "#d9b469"],
  ["M176 57 Q180 52 184 57 Q185 62 180 63 Q175 62 176 57Z", "#ad7ea7"],
  ["M185 40 Q190 36 195 41 Q195 46 190 47 Q185 46 185 40Z", "#c99fb7"],
  [
    "M177 127 Q173 124 173 132 Q175 140 180 136 Q185 140 188 132 Q188 124 182 127Z",
    "#d5a880",
  ],
  [
    "M149 76 Q142 75 144 84 Q148 90 156 85 Q158 79 149 76Z M207 76 Q216 75 216 84 Q212 90 204 85 Q202 79 207 76Z",
    "#bdac8a",
  ],
  [
    "M165 87 Q160 84 160 90 Q163 95 167 91Z M195 87 Q200 84 200 90 Q197 95 193 91Z",
    "#cd9c96",
  ],
  ["M139 171 Q180 157 226 171 L224 176 Q180 164 141 176Z", "#c6a592"],
  ["M177 110 L182 110 L183 314 Q180 319 177 314Z", "#d5c3a2"],
  [
    "M116 139 Q120 135 124 139 Q128 144 123 149 Q117 151 114 146Z M236 139 Q240 135 244 139 Q248 144 243 149 Q237 151 234 146Z",
    "#8faf85",
  ],
  [
    "M143 222 L146 224 L166 275 L163 276Z M217 222 L214 224 L194 275 L197 276Z",
    "#cbbd8c",
  ],
  ["M177 257 L183 257 L185 272 L175 272Z", "#c39882"],
];
let binAnimation = 0;
function organBounds(path: string) {
  const values = (path.match(/-?\d+(?:\.\d+)?/g) || []).map(Number),
    xs = [],
    ys = [];
  for (let i = 0; i < values.length; i += 2) {
    xs.push(values[i]);
    ys.push(values[i + 1]);
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
export function drawOrganPiece(
  ctx: CanvasRenderingContext2D,
  id: number,
  x: number,
  y: number,
  width: number,
  height: number,
  angle = 0,
) {
  const [shape, color] = anatomyParts[id],
    [x0, y0, x1, y1] = organBounds(shape);
  const scale = Math.min(
    width / Math.max(1, x1 - x0),
    height / Math.max(1, y1 - y0),
  );
  const p = new Path2D(shape);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
  ctx.fillStyle = color;
  ctx.fill(p);
  ctx.strokeStyle = "#a68d7c";
  ctx.lineWidth = 1.5 / scale;
  ctx.stroke(p);
  ctx.restore();
}
function drawBinScene(state: Round, progress = 1) {
  const canvas = $<HTMLCanvasElement>("binCanvas"),
    ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, 420, 230);
  const path = (d: string, f: string, s = "#758479", w = 2) => {
    const p = new Path2D(d);
    ctx.fillStyle = f;
    ctx.fill(p);
    ctx.strokeStyle = s;
    ctx.lineWidth = w;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke(p);
  };
  const oval = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    f: string,
    s = "transparent",
    w = 2,
    rot = 0,
  ) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
    ctx.fillStyle = f;
    ctx.fill();
    ctx.strokeStyle = s;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  const label = (
    t: string,
    x: number,
    y: number,
    fill = "#51624f",
    size = 12,
  ) => {
    ctx.font = "bold " + size + "px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = fill;
    ctx.fillText(t, x, y);
  };

  oval(210, 213, 167, 10, "#e0e5d9");
  path(
    "M37 40 Q37 28 53 28 L367 28 Q383 28 383 40 L394 184 Q394 201 377 201 L43 201 Q26 201 26 184Z",
    "#9eafa5",
    "#788d82",
    2.4,
  );
  path(
    "M44 45 Q44 34 58 34 L362 34 Q376 34 376 45 L385 178 Q385 191 369 191 L51 191 Q35 191 35 178Z",
    "#dce4db",
    "#a0b0a5",
    2,
  );
  path(
    "M59 52 Q59 44 69 44 L351 44 Q361 44 361 52 L369 170 Q369 178 359 178 L61 178 Q51 178 51 170Z",
    "#eff3e8",
    "#b1c2af",
    1.5,
  );
  path("M59 111 L361 111", "transparent", "#c6d3c3", 1.1);
  const slots = [
    [108, 141],
    [210, 141],
    [312, 141],
    [160, 78],
    [262, 78],
  ];
  state.removed.forEach((id, i) => {
    const [x, y] = slots[i],
      last = i === state.removed.length - 1,
      delta = last ? (1 - progress) * 83 : 0;
    drawOrganPiece(
      ctx,
      id,
      x,
      y - delta,
      82,
      48,
      [-0.14, 0.11, -0.06, 0.16, -0.1][i],
    );
  });
  path("M157 191 L263 191 L258 207 L162 207Z", "#fff8e6", "#a7b1a1", 1);
  label("NO REFUNDS", 210, 199, "#687b69", 11);
  // Empty bin/box/tray remains visibly empty; no placeholder or emoji is rendered.
}
function renderOrganBin(state: Round, animate: boolean) {
  const el = $("binCanvas");
  el.setAttribute(
    "aria-label",
    state.removed.length
      ? "Lost and found: " + state.removed.map((i) => organs[i].name).join(", ")
      : "Empty lost and found",
  );
  const token = ++binAnimation;
  try {
    if (animate && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      let startTime: number | undefined;
      const frame = (t: number) => {
        if (token !== binAnimation) return;
        if (startTime === undefined) startTime = t;
        const f = Math.min(1, (t - startTime) / 330);
        drawBinScene(state, 1 - (1 - f) ** 3);
        if (f < 1) requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    } else drawBinScene(state);
  } catch (err) {
    console.warn("Lost and found illustration unavailable", err);
  }
}
const anatomyOrder = [
  10, 11, 29, 18, 16, 21, 3, 0, 24, 23, 1, 19, 20, 26, 27, 25, 2, 28, 4, 22, 5,
  6, 7, 8, 12, 31, 17, 9, 13, 32, 14, 15, 30,
];

function paintPath(
  ctx: CanvasRenderingContext2D,
  d: string,
  fill: string,
  stroke: string,
  width: number,
) {
  const p = new Path2D(d);
  ctx.fillStyle = fill;
  ctx.fill(p);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke(p);
}

function drawBodyBase(ctx: CanvasRenderingContext2D) {
  ctx.clearRect(0, 0, 360, 445);
  ctx.strokeStyle = "#b6c3b4";
  ctx.lineWidth = 1;
  for (let i = 0; i < 445; i += 22) {
    ctx.beginPath();
    ctx.moveTo(20, i);
    ctx.lineTo(340, i);
    ctx.strokeStyle = "rgba(137,160,143,.16)";
    ctx.stroke();
  }
  for (let i = 20; i < 340; i += 22) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 445);
    ctx.stroke();
  }
  paintPath(
    ctx,
    "M180 14 C154 14 139 33 141 56 Q141 78 158 90 L158 103 Q135 106 120 117 Q104 131 97 158 L75 235 Q72 249 83 255 Q92 258 98 246 L127 178 L135 161 L128 233 Q128 252 137 269 L137 316 L128 421 Q139 431 155 422 L174 306 L180 293 L186 306 L205 422 Q221 431 232 421 L223 316 L223 269 Q232 252 232 233 L225 161 L233 178 L262 246 Q268 258 277 255 Q288 249 285 235 L263 158 Q256 131 240 117 Q225 106 202 103 L202 90 Q219 78 219 56 C221 33 206 14 180 14Z",
    "#e5e2ce",
    "#9da999",
    2,
  );
}

export function drawAnatomyMap(
  canvas: HTMLCanvasElement,
  selected: number,
  discovered: ReadonlySet<number>,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx || !discovered.has(selected)) return;
  drawBodyBase(ctx);
  ctx.save();
  ctx.globalAlpha = 0.22;
  for (const index of anatomyOrder) {
    if (index === selected || !discovered.has(index)) continue;
    const [shape, color] = anatomyParts[index];
    paintPath(ctx, shape, color, "#a68d7c", 1.3);
  }
  ctx.restore();

  const [shape, color] = anatomyParts[selected];
  paintPath(ctx, shape, color, "#a68d7c", 1.6);
  const [x, y] = organs[selected].pos;
  ctx.strokeStyle = ctx.fillStyle = "#eb664e";
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.arc(x, y, 19, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 19, y);
  ctx.lineTo(311, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(311, y, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawBody(state: Round) {
  const c = $<HTMLCanvasElement>("body"),
    ctx = c.getContext("2d");
  if (!ctx) return;
  drawBodyBase(ctx);
  const path = (d: string, fill: string, stroke = "#788b7e", width = 1.5) =>
    paintPath(ctx, d, fill, stroke, width);
  path("M182 108 L182 280", "transparent", "#bcc4ad", 2);

  // Each accepted answer corresponds to exactly one separately drawn anatomy layer.
  anatomyOrder.forEach((i) => {
    if (state.removed.includes(i)) {
      // Subtle ghost outline shows a vacant slot, rather than a graphic injury.
      ctx.setLineDash([3, 5]);
      path(anatomyParts[i][0], "transparent", "#bdc4b5", 1);
      ctx.setLineDash([]);
    } else {
      const [d, f] = anatomyParts[i];
      path(d, f, "#a68d7c", 1.4);
    }
  });
  const last = state.history[0],
    dead = state.status === "lost";
  if (last) {
    const [x, y] = organs[last.i].pos;
    ctx.strokeStyle = last.result === "OUT OF RANGE" ? "#db745d" : "#59936c";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.strokeStyle = "#69796d";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  if (dead) {
    for (const x of [165, 195]) {
      ctx.beginPath();
      ctx.moveTo(x - 3, 66 - 3);
      ctx.lineTo(x + 3, 66 + 3);
      ctx.moveTo(x + 3, 66 - 3);
      ctx.lineTo(x - 3, 66 + 3);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = "#778477";
    ctx.beginPath();
    ctx.arc(165, 65, 2.4, 0, Math.PI * 2);
    ctx.fill();
    if (!state.removed.includes(1)) {
      ctx.beginPath();
      ctx.arc(199, 65, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.beginPath();
  if (state.status === "won") {
    ctx.moveTo(173, 79);
    ctx.quadraticCurveTo(180, 85, 187, 79);
  } else if (state.lives <= 2 && state.lives > 0) {
    ctx.moveTo(174, 81);
    ctx.quadraticCurveTo(180, 75, 186, 81);
  } else {
    ctx.moveTo(174, 79);
    ctx.lineTo(186, 79);
  }
  ctx.stroke();
}
function drawECG(state: Round) {
  const c = $<HTMLCanvasElement>("ecg"),
    ctx = c.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "#385a43";
  ctx.lineWidth = 1;
  for (let i = 0; i < c.width; i += 15) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 45);
    ctx.stroke();
  }
  for (let i = 0; i < 45; i += 11) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(c.width, i);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.strokeStyle = state.status === "lost" ? "#ff8b79" : "#a8e8ab";
  ctx.lineWidth = 2;
  ctx.moveTo(0, 24);
  if (state.status === "lost") {
    ctx.lineTo(c.width, 24);
  } else {
    const gap =
      state.status === "won"
        ? 82
        : Math.max(41, 85 - (MAX_LIVES - state.lives) * 4);
    for (let x = 0; x < c.width; x += gap) {
      ctx.lineTo(x + 10, 24);
      ctx.lineTo(x + 16, 20);
      ctx.lineTo(x + 21, 24);
      ctx.lineTo(x + 26, 29);
      ctx.lineTo(x + 30, 4);
      ctx.lineTo(x + 34, 38);
      ctx.lineTo(x + 39, 24);
      ctx.lineTo(x + gap, 24);
    }
  }
  ctx.stroke();
}
