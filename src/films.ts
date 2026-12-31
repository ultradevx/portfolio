// Three more films for the change of the look, to choose from. The first one is in scene.ts.
import { clamp, part, smooth, slowDown, speedUp, spring, mix, chance } from "./scene";

export type Box = { x: number; y: number; big: number };
export type Stage = {
  draw: CanvasRenderingContext2D;
  front: CanvasRenderingContext2D; // lies over the logo
  width: number;
  height: number;
  night: boolean;
  size: number;
  // The logo of the page before and after the change, if somebody sees it
  before: Box | null;
  after: () => Box | null;
  put: (which: "old" | "new", box: Box, turn?: number, visible?: number) => void;
};
export type Film = { length: number; change: number; old?: boolean; make: (stage: Stage) => (now: number) => void };

const TAU = Math.PI * 2;
type Shade = [number, number, number];
const shade = (a: Shade, b: Shade, p: number) => `rgb(${a.map((value, i) => Math.round(mix(value, b[i], clamp(p)))).join(" ")})`;
const between = (a: Box, b: Box, p: number): Box => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), big: mix(a.big, b.big, p) });

// Starts and stops softly, but not as hard as smooth
const turnAround = (p: number) => (p < 0.5 ? 2 * p ** 2 : 1 - (2 - 2 * p) ** 2 / 2);

// The logo flies from here to its place on the page
export function land({ after, put, night, size }: Stage, from: Box, flies: number) {
  const goal = after();
  const p = smooth(flies);
  document.querySelector(".scene")?.classList.add("over");
  if (goal) {
    const box = between(from, goal, p);
    put("new", { ...box, y: box.y - Math.sin(p * Math.PI) * size * 0.3 });
  } else if (night) put("new", from, 0, 1 - slowDown(flies));
  else put("new", { ...from, y: from.y - speedUp(flies) * (from.y + size * 5) });
}

// A small round world with a day side and a night side. It makes half a turn.
export const world: Film = {
  length: 1950,
  change: 400,
  make(stage) {
    const { draw, width, height, night, size, before, put } = stage;
    const TURNS = 420, STANDS = 1330;
    const round = Math.min(height * 0.42, width * 0.95);
    const tall = round * 0.36;
    const far = round + tall + size * 1.35;
    const cy = height * 1.03; // under the edge, so nobody sees where day and night meet below
    const cx = width / 2;
    const wide = Math.hypot(width, height) * 1.3;
    const goal: Box = { x: cx, y: cy - far, big: size };
    // Half of the houses belong to the side that is up first
    const houses = Array.from({ length: 44 }, (_, i) => {
      const side = i < 22 ? 0 : 1;
      return { side, at: (((i % 22) + 0.5) / 22 - 0.5) * Math.PI * 0.97, wide: round * mix(0.13, 0.2, chance(i + 3)), high: tall * mix(0.4, 1, chance(i + 50)), kind: Math.floor(chance(i + 90) * 4), n: i };
    });
    const stars = Array.from({ length: 90 }, (_, i) => [(chance(i + 300) - 0.5) * Math.PI * 0.94, mix(round * 1.5, wide * 0.8, chance(i + 400)), 1 + chance(i + 500) * 1.5]);
    const clouds = [[-0.95, 1.95, 1], [-0.42, 2.45, 0.8], [0.5, 2.3, 1.1], [1.02, 1.85, 0.75]];
    const dark = draw.createRadialGradient(0, 0, round, 0, 0, wide * 0.62);
    dark.addColorStop(0, "#3a3e47");
    dark.addColorStop(1, "#0a0b0d");
    const light = draw.createRadialGradient(0, 0, round, 0, 0, wide * 0.62);
    light.addColorStop(0, "#dfe3ea");
    light.addColorStop(1, "#ffffff");

    return (now) => {
      const comes = slowDown(part(now, 0, 380));
      const goes = part(now, STANDS + 60, 1950);
      const angle = Math.PI * (turnAround(part(now, TURNS, STANDS)) + 0.018 * Math.sin(part(now, STANDS - 40, STANDS + 260) * Math.PI));
      const visible = Math.min(comes * 1.6, 1) * (1 - smooth(part(now, STANDS + 60, 1780)));
      const y = cy + (1 - comes) * round * 1.6 + speedUp(goes) * (round * 1.9 + tall);
      draw.clearRect(0, 0, width, height);
      // Both skies turn with the world
      draw.save();
      draw.translate(cx, cy);
      draw.globalAlpha = Math.min(1, visible);
      draw.rotate(angle);
      for (const side of [0, 1]) {
        const dusk = side === (night ? 1 : 0);
        draw.fillStyle = dusk ? dark : light;
        draw.fillRect(-wide, -wide, wide * 2, wide + 0.6);
        if (dusk) {
          draw.fillStyle = "#f4f1e6";
          for (const [at, high, big] of stars) draw.fillRect(Math.sin(at) * high, -Math.cos(at) * high, big, big);
        } else {
          draw.fillStyle = "#ffffff";
          for (const [at, high, big] of clouds) {
            draw.save();
            draw.rotate(at + Math.sin(now / 900) * 0.03);
            const b = size * 0.5 * big;
            draw.beginPath();
            draw.roundRect(-b * 1.6, -high * round - b * 0.55, b * 3.2, b * 0.55, b * 0.3);
            draw.roundRect(-b * 0.9, -high * round - b, b * 1.6, b, b * 0.5);
            draw.fill();
            draw.restore();
          }
        }
        draw.rotate(Math.PI);
      }
      draw.restore();

      draw.save();
      draw.translate(cx, y);
      draw.rotate(angle);
      for (const house of houses) {
        const dusk = house.side === (night ? 1 : 0);
        draw.save();
        draw.rotate(house.at + house.side * Math.PI);
        // They bend a bit with the speed, and stretch when the world stops
        const up = house.high * spring(part(now, 60 + (house.n % 22) * 9, 440 + (house.n % 22) * 9)) * (1 + 0.16 * Math.sin(part(now, STANDS - 120, STANDS + 200) * Math.PI));
        const top = -round - up;
        const w = house.wide;
        draw.fillStyle = dusk ? ["#17181c", "#0c0d10"][house.n % 2] : ["#c3c8d1", "#abb0bb"][house.n % 2];
        draw.beginPath();
        if (!dusk) draw.roundRect(-w / 2, top, w, up + 12, [w * [0.15, 0.5, 0.35, 0.15][house.kind], w * [0.15, 0.5, 0, 0.15][house.kind], 0, 0]);
        else if (house.kind < 2) draw.rect(-w / 2, top, w, up + 12);
        else {
          draw.rect(-w / 2, top + w * 0.3, w, up);
          draw.rect(-w * 0.32, top + w * 0.14, w * 0.64, up);
          draw.rect(-w * 0.16, top, w * 0.32, up);
          if (house.kind === 3) draw.rect(-w * 0.025, top - w * 0.4, w * 0.05, w * 0.5);
        }
        draw.fill();
        draw.fillStyle = dusk ? "#f4f1e6" : "#ffffff";
        const p = w * 0.13;
        for (let row = 0, line = top + w * 0.46; line < -round - p; row++, line += p * 2.1) {
          if (!dusk) {
            draw.globalAlpha = 0.5;
            draw.fillRect(-w * 0.32, line, w * 0.64, p * 0.36);
            draw.globalAlpha = 1;
          } else for (let i = 0; i < 3; i++) if (chance(house.n * 13 + row * 7 + i) < 0.3) draw.fillRect(-w * 0.32 + i * w * 0.25, line, p, p * 1.2);
        }
        draw.restore();
      }
      // The ground, half and half
      for (const side of [0, 1]) {
        draw.fillStyle = side === (night ? 1 : 0) ? "#060709" : "#9a9fab";
        draw.beginPath();
        draw.arc(0, 0, round, side * Math.PI + Math.PI - 0.004, side * Math.PI + TAU + 0.004);
        draw.fill();
      }
      draw.restore();

      const place = (turn: number): Box => ({ x: cx + Math.sin(turn) * far, y: cy - Math.cos(turn) * far, big: size });
      const old = place(angle);
      const start = before ?? { ...goal, y: -size * 2 };
      const p = smooth(part(now, 0, TURNS));
      if (now < STANDS) put("old", p < 1 ? between(start, goal, p) : old, p < 1 ? 0 : angle * 57.3);
      else put("old", old, 0, 0);
      if (goes > 0) land(stage, goal, part(now, STANDS + 60, 1910));
      else put("new", place(angle + Math.PI), (angle - Math.PI) * 57.3, now < TURNS ? 0 : 1);
    };
  },
};

// The camera flies through a street, to the logo at its end
export const flight: Film = {
  length: 1900,
  change: 430,
  make(stage) {
    const { draw, width, height, night, size, put } = stage;
    const FLIES = 260, THERE = 1500, ROWS = 13, GAP = 3.4, NEAR = 0.22;
    const cx = width / 2;
    const horizon = height * 0.66;
    const zoom = Math.max(width * 0.62, height * 0.5);
    const end = ROWS * GAP + 1;
    const houses = Array.from({ length: ROWS * 2 }, (_, i) => {
      const row = Math.floor(i / 2);
      return { side: i % 2 ? 1 : -1, z: 1.4 + row * GAP, deep: GAP * mix(0.72, 0.95, chance(i + 7)), wide: mix(3, 5, chance(i + 20)), high: mix(3.4, 8.2, chance(i + 33)), street: mix(1.5, 1.9, chance(i + 60)), n: i, row };
    });
    const [front, wall, fog]: Shade[] = night ? [[9, 10, 12], [36, 38, 45], [52, 56, 64]] : [[169, 174, 185], [201, 205, 214], [240, 242, 246]];
    const pane = night ? "#f4f1e6" : "#ffffff";
    const stars = Array.from({ length: 60 }, (_, i) => [chance(i + 300) * width, chance(i + 400) * horizon * 0.8, 1 + chance(i + 500) * 1.4]);
    const sky = draw.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, night ? "#0a0b0d" : "#ffffff");
    sky.addColorStop(1, night ? "#3a3e47" : "#e3e6ec");

    return (now) => {
      const camera = end * part(now, FLIES, THERE) ** 1.55;
      const comes = smooth(part(now, 0, 400));
      const gone = smooth(part(now, 1330, 1720));
      const x = (across: number, z: number) => cx + across * zoom / z;
      const y = (up: number, z: number) => horizon - (up - 0.9) * zoom / z;
      draw.clearRect(0, 0, width, height);
      draw.globalAlpha = 1 - gone;
      draw.fillStyle = sky;
      draw.fillRect(0, 0, width, horizon * comes + 1);
      draw.fillStyle = night ? "#101115" : "#cfd3db";
      draw.fillRect(0, height - (height - horizon) * comes, width, height);
      if (night) {
        draw.fillStyle = pane;
        draw.globalAlpha = (1 - gone) * comes * 0.7;
        for (const [sx, sy, big] of stars) draw.fillRect(sx, sy, big, big);
      }
      // The line in the middle of the street
      draw.globalAlpha = (1 - gone) * comes * 0.8;
      draw.fillStyle = night ? "#8d8b84" : "#ffffff";
      for (let z = 0.6; z < end + 6; z += 1.6) {
        const a = z - camera, b = a + 0.7;
        if (b < NEAR) continue;
        const from = Math.max(a, NEAR);
        draw.beginPath();
        draw.moveTo(x(-0.05, from), y(0, from));
        draw.lineTo(x(0.05, from), y(0, from));
        draw.lineTo(x(0.05, b), y(0, b));
        draw.lineTo(x(-0.05, b), y(0, b));
        draw.fill();
      }
      draw.globalAlpha = 1;

      // The logo hangs far away over the end of the street, and comes closer
      const away = end + 5 - camera;
      const near = 5 / away;
      const goal: Box = { x: cx, y: height * 0.3, big: size };
      const box: Box = { x: cx, y: mix(horizon - size * 0.95, goal.y, near ** 0.7), big: size * mix(0.36, 1, near) };
      const on = night ? part(now, 420, 560) : 1;
      if (now < 1460) {
        if (night) {
          const beam = draw.createLinearGradient(0, horizon, 0, box.y);
          beam.addColorStop(0, "rgb(236 235 229 / 0.5)");
          beam.addColorStop(1, "rgb(236 235 229 / 0.12)");
          draw.globalAlpha = on * (1 - gone);
          draw.fillStyle = beam;
          draw.beginPath();
          draw.moveTo(cx - box.big * 0.08, horizon);
          draw.lineTo(cx - box.big * 0.97, box.y);
          draw.lineTo(cx + box.big * 0.97, box.y);
          draw.lineTo(cx + box.big * 0.08, horizon);
          draw.fill();
          draw.globalAlpha = 1;
        }
        put("new", box, night ? 0 : Math.sin(now / 180) * 4, on * comes);
      } else land(stage, between(box, goal, 0), part(now, 1460, 1860));

      for (const house of [...houses].reverse()) {
        const up = house.high * spring(part(now, 20 + house.row * 14 + chance(house.n) * 50, 330 + house.row * 14 + chance(house.n) * 50), 1.2);
        const a = house.z - camera, b = a + house.deep;
        if (up <= 0 || b < NEAR) continue;
        const from = Math.max(a, NEAR);
        const haze = clamp((from - 2) / 30) ** 0.7;
        const inner = house.side * house.street, outer = house.side * (house.street + house.wide);
        // The wall at the street
        draw.fillStyle = shade(wall, fog, haze);
        draw.beginPath();
        draw.moveTo(x(inner, from), y(up, from));
        draw.lineTo(x(inner, b), y(up, b));
        draw.lineTo(x(inner, b), y(0, b));
        draw.lineTo(x(inner, from), y(0, from));
        draw.fill();
        draw.fillStyle = pane;
        draw.globalAlpha = night ? 1 : 0.55;
        const floors = Math.floor(house.high / 0.85);
        for (let floor = 1; floor < floors; floor++) {
          for (let i = 0; i < 3; i++) {
            if (night && chance(house.n * 17 + floor * 5 + i) > 0.36) continue;
            const z1 = a + house.deep * (0.14 + i * 0.29), z2 = z1 + house.deep * 0.15;
            if (z1 < NEAR || z1 > 24) continue;
            const low = floor * 0.85 / house.high * up, high = low + 0.34;
            draw.beginPath();
            draw.moveTo(x(inner, z1), y(high, z1));
            draw.lineTo(x(inner, z2), y(high, z2));
            draw.lineTo(x(inner, z2), y(low, z2));
            draw.lineTo(x(inner, z1), y(low, z1));
            draw.fill();
          }
        }
        draw.globalAlpha = 1;
        if (a < NEAR) continue;
        // The side that looks at the camera
        draw.fillStyle = shade(front, fog, haze);
        const left = Math.min(x(inner, a), x(outer, a));
        const wide = Math.abs(x(outer, a) - x(inner, a));
        draw.fillRect(left, y(up, a), wide, y(0, a) - y(up, a));
        if (a > 24) continue;
        draw.fillStyle = pane;
        draw.globalAlpha = night ? 0.9 : 0.5;
        const unit = zoom / a;
        for (let floor = 1; floor < floors; floor++) {
          for (let i = 0; i < 4; i++) {
            if (night && chance(house.n * 29 + floor * 3 + i) > 0.2) continue;
            draw.fillRect(left + wide * (0.12 + i * 0.21), y(floor * 0.85 / house.high * up + 0.34, a), unit * (night ? 0.24 : 0.5), unit * (night ? 0.32 : 0.12));
          }
        }
        draw.globalAlpha = 1;
      }
    };
  },
};

// An old cinema: the picture closes around the logo, the hand of the countdown goes around once, and it opens
export const cinema: Film = {
  length: 1950,
  change: 480,
  make(stage) {
    const { draw, width, height, night, size, before, after, put } = stage;
    const CLOSED = 460, STARTS = 560, ROUND = 1260, OPENS = 1400;
    const wide = Math.hypot(width, height);
    const middle: Box = { x: width / 2, y: height * 0.46, big: size };
    const first = before ?? { ...middle, big: 0 };
    const looks = { dark: { page: "#0c0d10", line: "#d9d7d0", weak: "#1b1d22" }, light: { page: "#e4e7ed", line: "#16171d", weak: "#d3d7df" } };
    const [old, next] = night ? [looks.light, looks.dark] : [looks.dark, looks.light];

    function leader({ page, line, weak }: typeof old, cx: number, cy: number, shake: number, x = cx, y = cy, grows = 1) {
      draw.fillStyle = page;
      draw.fillRect(0, 0, width, height);
      // Dust and scratches, others in each picture of the film
      draw.fillStyle = line;
      draw.globalAlpha = 0.35;
      for (let i = 0; i < 9; i++) draw.fillRect(chance(shake + i) * width, chance(shake + i + 50) * height, 1.5 + chance(shake + i + 9) * 2, 1.5 + chance(shake + i + 19) * 4);
      draw.globalAlpha = 0.14;
      draw.fillRect(chance(Math.floor(shake / 3) + 5) * width, 0, 1.5, height);
      draw.fillRect(chance(Math.floor(shake / 2) + 77) * width, 0, 1, height);
      draw.globalAlpha = 1;
      draw.strokeStyle = weak;
      draw.lineWidth = 3;
      draw.beginPath();
      draw.moveTo(0, cy);
      draw.lineTo(width, cy);
      draw.moveTo(cx, 0);
      draw.lineTo(cx, height);
      draw.stroke();
      draw.strokeStyle = line;
      draw.lineWidth = Math.max(3, size * 0.035);
      for (const ring of [1.55, 1.85]) {
        draw.beginPath();
        draw.arc(x, y, size * ring * grows, 0, TAU);
        draw.stroke();
      }
    }

    return (now) => {
      const picture = Math.floor(now / 70);
      const shake = now > CLOSED && now < OPENS ? (chance(picture) - 0.5) * 2.5 : 0;
      draw.clearRect(0, 0, width, height);
      // The logo goes to the middle while the picture closes around it
      const closes = smooth(part(now, 0, CLOSED));
      const moves = smooth(part(now, CLOSED - 160, STARTS + 40));
      const here = between(first, middle, moves);
      const cy = middle.y + shake;
      const seen = part(now, CLOSED - 120, STARTS);
      const goal = after();

      if (now < STARTS) {
        draw.save();
        draw.globalAlpha = 1;
        leader(old, middle.x, cy, picture);
        // The rings only come when the picture is nearly closed
        draw.globalAlpha = 1 - seen;
        draw.fillStyle = old.page;
        draw.fillRect(0, 0, width, height);
        draw.restore();
        hole(first.x, first.y, wide * (1 - closes) ** 1.4 , old.line);
      } else {
        const turn = smooth(part(now, STARTS, ROUND));
        // When the picture opens, the hole pushes the rings outwards
        const center = goal ?? middle;
        const opens = part(now, OPENS, 1930);
        const p = smooth(opens);
        const rings = [mix(middle.x, center.x, p), mix(cy, center.y, p), 1 + wide * part(now, OPENS + 60, 1930) ** 2.2 / (size * 0.9)] as const;
        leader(old, middle.x, cy, picture);
        if (turn > 0) {
          draw.save();
          draw.beginPath();
          draw.moveTo(middle.x, cy);
          draw.arc(middle.x, cy, wide, -Math.PI / 2, -Math.PI / 2 + TAU * turn);
          draw.closePath();
          draw.clip();
          leader(next, middle.x, cy, picture, ...rings);
          draw.restore();
          if (turn < 1) {
            draw.save();
            draw.translate(middle.x, cy);
            draw.rotate(TAU * turn);
            draw.fillStyle = next.line;
            draw.fillRect(-2, -wide, 4, wide);
            draw.restore();
          }
        }
      }
      const opens = part(now, OPENS, 1930);
      if (opens > 0) {
        const center = goal ?? middle;
        const p = part(now, OPENS + 60, 1930);
        hole(mix(middle.x, center.x, smooth(opens)), mix(middle.y, center.y, smooth(opens)), size * 0.9 + wide * p ** 2.2, next.line);
      }

      // The hand changes the logo too
      const jump = 1 + 0.1 * Math.sin(part(now, ROUND - 60, ROUND + 170) * Math.PI);
      const turn = smooth(part(now, STARTS, ROUND));
      const box = { ...here, y: here.y + shake, big: (before ? here.big : size * spring(part(now, CLOSED - 160, STARTS + 40))) * jump };
      put("old", box, 0, turn < 0.5 ? 1 : 0);
      if (opens > 0) land(stage, { ...middle }, opens);
      else put("new", box, 0, turn < 0.5 ? 0 : 1);
    };

    // Through the hole you see the page
    function hole(x: number, y: number, big: number, line: string) {
      draw.save();
      draw.globalCompositeOperation = "destination-out";
      draw.beginPath();
      draw.arc(x, y, Math.max(0, big), 0, TAU);
      draw.fill();
      draw.restore();
      draw.strokeStyle = line;
      draw.lineWidth = Math.max(3, size * 0.05);
      draw.beginPath();
      draw.arc(x, y, Math.max(0, big), 0, TAU);
      draw.stroke();
    }
  },
};

const LOGO = `<path class="string" d="M150 252v11m-7 0h14l-7-11zM150 263c-14 60 22 100-8 217" /><circle class="disc" cx="150" cy="130" r="122" /><g class="logo" transform="translate(72 48) scale(1.34)"><use class="outline" href="#logo-outline" /><use class="back" href="#logo-back" /><use class="front" href="#logo-front" /><use class="eyes" href="#logo-eyes" /></g>`;

export function show(film: Film, night: boolean, change: () => void, done: () => void) {
  const width = innerWidth, height = innerHeight;
  const sharp = Math.min(devicePixelRatio, 2);
  const root = document.documentElement;
  const scene = document.createElement("div");
  scene.className = "scene";
  scene.setAttribute("aria-hidden", "true");
  scene.innerHTML = `<canvas width="${Math.round(width * sharp)}" height="${Math.round(height * sharp)}"></canvas><canvas class="front" width="${Math.round(width * sharp)}" height="${Math.round(height * sharp)}"></canvas><svg class="${night ? "day" : "night"}" viewBox="0 0 300 480">${LOGO}</svg><svg class="${night ? "night" : "day"}" viewBox="0 0 300 480">${LOGO}</svg>`;
  const draw = scene.querySelector("canvas")!.getContext("2d")!;
  draw.scale(sharp, sharp);
  const front = scene.querySelector<HTMLCanvasElement>(".front")!.getContext("2d")!;
  front.scale(sharp, sharp);
  const [old, next] = scene.querySelectorAll("svg");
  old.style.opacity = next.style.opacity = "0";

  function look(): Box | null {
    const box = document.querySelector("#top .signal .disc")?.getBoundingClientRect();
    if (!box || box.bottom < -box.height / 2 || box.top > height + box.height / 2) return null;
    return { x: box.left + box.width / 2, y: box.top + box.height / 2, big: box.width / 2 / (124.5 / 122) };
  }
  let real = false;
  const stage: Stage = {
    draw, front, width, height, night, size: Math.min(width * 0.19, height * 0.17), before: look(), after: () => (real ? look() : null),
    put(which, { x, y, big }, turn = 0, visible = 1) {
      const badge = which === "old" ? old : next;
      const scale = big / 122;
      badge.style.opacity = String(visible);
      // It turns around the middle of the disc
      badge.style.transform = `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${scale}) translate(-150px, -130px)`;
    },
  };
  const paint = film.make(stage);
  document.body.append(scene);
  let changed = false, now = 0, before = 0;
  function changePage() {
    changed = true;
    root.classList.add("behind-scene");
    scene.style.pointerEvents = "none";
    change();
    scene.style.pointerEvents = "";
    real = Boolean(look());
    root.classList.toggle("logo-comes", real);
  }
  let frame = requestAnimationFrame(function next(time) {
    now += before ? Math.min(time - before, 34) : 0;
    before = time;
    if (now >= film.change && !changed) changePage();
    if (now >= film.length) return end();
    paint(now);
    if (stage.before && film !== flight && film.old !== false) root.classList.add("logo-comes");
    frame = requestAnimationFrame(next);
  });
  function end() {
    cancelAnimationFrame(frame);
    if (!changed) changePage();
    root.classList.remove("behind-scene", "logo-comes");
    root.classList.add("lit");
    scene.remove();
    done();
  }
  scene.addEventListener("click", ({ clientX, clientY }) => {
    end();
    document.elementFromPoint(clientX, clientY)?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
  });
}
