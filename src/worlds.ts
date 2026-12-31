// Three more round worlds for the change of the look, to choose from.
import { type Box, type Film, land, type Stage } from "./films";
import { chance, clamp, mix, part, slowDown, smooth, speedUp, spring } from "./scene";

const TAU = Math.PI * 2;
const RED = "#ff2e4d";
const soft = (p: number) => (p < 0.5 ? 2 * p ** 2 : 1 - (2 - 2 * p) ** 2 / 2);
const bump = (now: number, from: number, to: number) => Math.sin(part(now, from, to) * Math.PI);
type Draw = CanvasRenderingContext2D;

// The day and the night around the world. Both turn with it.
function makeSky({ draw, width, height, night, size }: Stage, round: number) {
  const wide = Math.hypot(width, height) * 1.35;
  const stars = Array.from({ length: 150 }, (_, i) => [(chance(i + 300) - 0.5) * Math.PI * 0.97, mix(round * 0.7, wide * 0.8, chance(i + 400)), 1 + chance(i + 500) * 1.6]);
  const clouds = [[-0.95, 1.95, 1], [-0.42, 2.45, 0.8], [0.5, 2.3, 1.1], [1.02, 1.85, 0.75]];
  const dark = draw.createRadialGradient(0, 0, round * 0.5, 0, 0, wide * 0.62);
  dark.addColorStop(0, "#3a3e47");
  dark.addColorStop(1, "#0a0b0d");
  const light = draw.createRadialGradient(0, 0, round * 0.5, 0, 0, wide * 0.62);
  light.addColorStop(0, "#d9dde5");
  light.addColorStop(1, "#ffffff");
  return (now: number, cx: number, cy: number, angle: number, visible: number, zoom = 1) => {
    draw.save();
    draw.translate(cx, cy);
    draw.globalAlpha = clamp(visible);
    draw.rotate(angle);
    for (const side of [0, 1]) {
      const dusk = side === (night ? 1 : 0);
      draw.fillStyle = dusk ? dark : light;
      draw.fillRect(-wide, -wide, wide * 2, wide + 0.6);
      draw.fillStyle = dusk ? "#f4f1e6" : "#ffffff";
      if (dusk) for (const [at, high, big] of stars) draw.fillRect(Math.sin(at) * high, -Math.cos(at) * high, big, big);
      else for (const [at, high, big] of clouds) {
        draw.save();
        draw.scale(zoom, zoom);
        draw.rotate(at + Math.sin(now / 900) * 0.03);
        const b = size * 0.5 * big;
        draw.beginPath();
        draw.roundRect(-b * 1.6, -high * round - b * 0.55, b * 3.2, b * 0.55, b * 0.3);
        draw.roundRect(-b * 0.9, -high * round - b, b * 1.6, b, b * 0.5);
        draw.fill();
        draw.restore();
      }
      draw.rotate(Math.PI);
    }
    draw.restore();
  };
}

function ground(draw: Draw, round: number, night: boolean) {
  for (const side of [0, 1]) {
    draw.fillStyle = side === (night ? 1 : 0) ? "#060709" : "#9a9fab";
    draw.beginPath();
    draw.arc(0, 0, round, side * Math.PI + Math.PI - 0.004, side * Math.PI + TAU + 0.004);
    draw.fill();
  }
}

type House = { at: number; wide: number; high: number; kind: number; n: number };
function house(draw: Draw, round: number, { wide: w, kind, n }: House, up: number, dusk: boolean) {
  const top = -round - up;
  draw.fillStyle = dusk ? ["#17181c", "#0c0d10"][n % 2] : ["#c3c8d1", "#abb0bb"][n % 2];
  draw.beginPath();
  if (!dusk) draw.roundRect(-w / 2, top, w, up + 14, [w * [0.15, 0.5, 0.35, 0.15, 0.06][kind], w * [0.15, 0.5, 0, 0.15, 0.06][kind], 0, 0]);
  else if (kind < 2 || kind === 4) draw.rect(-w / 2, top, w, up + 14);
  else {
    draw.rect(-w / 2, top + w * 0.3, w, up - w * 0.3 + 14);
    draw.rect(-w * 0.32, top + w * 0.14, w * 0.64, up);
    draw.rect(-w * 0.16, top, w * 0.32, up);
    if (kind === 3) draw.rect(-w * 0.025, top - w * 0.4, w * 0.05, w * 0.5);
  }
  draw.fill();
  if (kind === 4) {
    // Something on the roof, and a grid of windows
    const x = w * (n % 2 ? 0.24 : -0.26);
    if (n % 3 === 0) draw.fillRect(x - w * 0.1, top - w * 0.13, w * 0.2, w * 0.14);
    else if (n % 3 === 1) { draw.fillRect(x, top - w * 0.3, w * 0.02, w * 0.31); for (const [k, wide] of [0.2, 0.15, 0.1].entries()) draw.fillRect(x - w * wide / 2 + w * 0.01, top - w * (0.18 + k * 0.05), w * wide, w * 0.018); }
    else { draw.beginPath(); draw.ellipse(x, top, w * 0.12, w * 0.1, 0, Math.PI, TAU); draw.fill(); }
    draw.fillRect(-w * 0.53, top, w * 1.06, w * 0.05);
    const p = w * 0.09;
    for (let row = 0, line = top + w * 0.16; line < -round - p; row++, line += p * 2) for (let i = 0; i < 5; i++) {
      const lit = chance(n * 13 + row * 7 + i) < 0.36;
      draw.fillStyle = dusk ? (lit ? "#f4f1e6" : "#24262c") : "#ffffff";
      draw.globalAlpha = dusk ? 1 : 0.5;
      draw.fillRect(-w * 0.405 + i * w * 0.18, line, p, p * 1.15);
    }
    draw.globalAlpha = 1;
    return;
  }
  draw.fillStyle = dusk ? "#f4f1e6" : "#ffffff";
  const p = w * 0.13;
  for (let row = 0, line = top + w * 0.46; line < -round - p; row++, line += p * 2.1) {
    if (dusk) {
      for (let i = 0; i < 3; i++) if (chance(n * 13 + row * 7 + i) < 0.3) draw.fillRect(-w * 0.32 + i * w * 0.25, line, p, p * 1.2);
    } else {
      draw.globalAlpha = 0.5;
      draw.fillRect(-w * 0.32, line, w * 0.64, p * 0.36);
      draw.globalAlpha = 1;
    }
  }
}

// The logo of the page flies up, turns away with the world, and the other one comes
function makeLogos(stage: Stage, goal: Box, turns: number, stands: number, ends: number) {
  const { before, put, size } = stage;
  return (now: number, place: (turn: number) => Box, angle: number) => {
    const start = before ?? { ...goal, y: -size * 2 };
    const p = smooth(part(now, 0, turns));
    const here = place(angle);
    if (now >= stands) put("old", here, 0, 0);
    else if (p < 1) put("old", { x: mix(start.x, here.x, p), y: mix(start.y, here.y, p), big: mix(start.big, here.big, p) }, angle * 57.3 * p);
    else put("old", here, angle * 57.3);
    if (now > stands + 60) land(stage, goal, part(now, stands + 60, ends));
    else put("new", place(angle + Math.PI), (angle - Math.PI) * 57.3, now < turns * 0.8 ? 0 : 1);
  };
}

function flag(draw: Draw, x: number, y: number, big: number, now: number) {
  const step = big / 10;
  draw.fillStyle = "#6b7079";
  draw.fillRect(x - big * 0.05, y - big * 0.1, big * 0.06, big * 1.3);
  for (let i = 0; i < 10; i++) {
    const wave = Math.sin(now / 90 - i * 0.7) * big * 0.05 * (i / 10);
    for (const [k, color] of ["#ed2024", "#ffffff", "#278e43"].entries()) {
      draw.fillStyle = color;
      draw.fillRect(x + i * step, y + wave + k * big * 0.22, step + 0.5, big * 0.22 + 0.4);
    }
  }
  draw.fillStyle = "#febd11";
  draw.beginPath();
  draw.arc(x + big * 0.5, y + big * 0.33 + Math.sin(now / 90 - 3.5) * big * 0.025, big * 0.13, 0, TAU);
  draw.fill();
}

// On the day side is Erbil with its citadel, and on the night side the big city.
export const home: Film = {
  length: 2150,
  change: 400,
  make(stage) {
    const { draw, front, width, height, night, size } = stage;
    const TURNS = 440, STANDS = 1500;
    const round = Math.min(height * 0.44, width * 0.95);
    const tall = round * 0.38;
    const far = round + tall + size * 1.35;
    const cx = width / 2, cy = height * 1.05;
    const goal: Box = { x: cx, y: cy - far, big: size };
    const sky = makeSky(stage, round);
    const logos = makeLogos(stage, goal, TURNS, STANDS, 2110);
    const city: House[] = Array.from({ length: 21 }, (_, i) => {
      const middle = i === 10;
      return { at: ((i + 0.5) / 21 - 0.5) * Math.PI * 0.97, wide: round * (middle ? 0.21 : mix(0.13, 0.19, chance(i + 3))), high: tall * (middle ? 1.02 : mix(0.4, 0.86, chance(i + 50))), kind: middle ? 3 : Math.floor(chance(i + 90) * 4), n: i + 40 };
    });
    // The old houses left and right of the citadel, with trees between them
    const old = Array.from({ length: 22 }, (_, i) => ({ at: (i < 11 ? -1 : 1) * mix(0.5, 1.5, (i % 11) / 10), wide: round * mix(0.1, 0.16, chance(i + 700)), high: tall * mix(0.16, 0.42, chance(i + 720)), n: i, tree: i % 3 === 1 }));
    const ring = (seed: number, low: number, high: number) => Array.from({ length: 31 }, (_, i) => [(i / 30 - 0.5) * Math.PI * 1.0, round + tall * mix(low, high, i % 2 ? chance(i + seed) : chance(i + seed) * 0.35)]);
    const mountains = [ring(810, 0.4, 1.15), ring(860, 0.2, 0.75)];

    function citadel(up: number, now: number) {
      const half = round * 0.4, base = -round * 0.93, hill = tall * 0.3 * up;
      draw.fillStyle = "#b4b9c3";
      draw.beginPath();
      draw.moveTo(-half * 1.38, base);
      draw.lineTo(-half * 1.02, -round - hill);
      draw.lineTo(half * 1.02, -round - hill);
      draw.lineTo(half * 1.38, base);
      draw.fill();
      const COUNT = 13, w = half * 2 / COUNT;
      for (let i = 0; i < COUNT; i++) {
        const gate = i === 6;
        const high = tall * (gate ? 0.5 : mix(0.24, 0.34, chance(i + 40))) * up;
        const x = -half + i * w, y = -round - hill - high;
        draw.fillStyle = gate ? "#7d838f" : ["#9298a4", "#a0a5b1"][i % 2];
        draw.fillRect(gate ? x - w * 0.18 : x, y, gate ? w * 1.36 : w + 0.5, high + 1);
        draw.fillStyle = gate ? "#4a4e57" : "#ffffff";
        draw.globalAlpha = gate ? 1 : 0.62;
        const a = gate ? w * 0.36 : w * 0.17, foot = -round - hill - (gate ? 0 : high * 0.34), tip = gate ? high * 0.62 : high * 0.36;
        for (const dx of gate ? [0.5] : [0.28, 0.72]) {
          draw.beginPath();
          draw.moveTo(x + w * dx - a, foot);
          draw.lineTo(x + w * dx - a, foot - tip * 0.6);
          draw.quadraticCurveTo(x + w * dx - a * 0.8, foot - tip * 0.9, x + w * dx, foot - tip);
          draw.quadraticCurveTo(x + w * dx + a * 0.8, foot - tip * 0.9, x + w * dx + a, foot - tip * 0.6);
          draw.lineTo(x + w * dx + a, foot);
          draw.fill();
        }
        draw.globalAlpha = 1;
      }
      flag(draw, 0, -round - hill - tall * 0.5 * up - tall * 0.27 * up, tall * 0.21 * up, now);
    }

    return (now) => {
      const comes = slowDown(part(now, 0, 400));
      const goes = part(now, STANDS + 60, 2150);
      const angle = Math.PI * (soft(part(now, TURNS, STANDS)) + 0.016 * bump(now, STANDS - 40, STANDS + 260));
      const visible = Math.min(comes * 1.6, 1) * (1 - smooth(part(now, STANDS + 80, 1960)));
      const y = cy + (1 - comes) * round * 1.6 + speedUp(goes) * (round * 1.9 + tall);
      draw.clearRect(0, 0, width, height);
      front.clearRect(0, 0, width, height);
      sky(now, cx, cy, angle, visible);

      // At night, the light of the highest house shines on the logo
      const beam = night ? smooth(part(now, STANDS - 130, STANDS + 60)) * (1 - part(now, STANDS + 60, STANDS + 200)) : 1 - part(now, TURNS - 60, TURNS + 160);
      if (beam > 0 && (night || now > 300)) {
        draw.save();
        draw.globalAlpha = beam * (night ? 1 : part(now, 300, 380)) * 0.32;
        const shine = draw.createLinearGradient(0, cy - round - tall * 1.4, 0, goal.y);
        shine.addColorStop(0, "#f4f1e6");
        shine.addColorStop(1, "rgb(244 241 230 / 0.25)");
        draw.fillStyle = shine;
        draw.beginPath();
        draw.moveTo(cx - 3, cy - round - tall * 1.36);
        draw.lineTo(cx - size * 0.94, goal.y);
        draw.lineTo(cx + size * 0.94, goal.y);
        draw.lineTo(cx + 3, cy - round - tall * 1.36);
        draw.fill();
        draw.restore();
      }

      draw.save();
      draw.translate(cx, y);
      draw.rotate(angle);
      for (const side of [0, 1]) {
        const dusk = side === (night ? 1 : 0);
        const grow = (i: number) => Math.max(0, spring(part(now, 60 + i * 9, 460 + i * 9))) * (1 + 0.14 * bump(now, STANDS - 120, STANDS + 200));
        for (const [k, points] of mountains.entries()) {
          draw.fillStyle = dusk ? ["#292c33", "#1d1f25"][k] : ["#cfd4dc", "#bfc4ce"][k];
          draw.beginPath();
          draw.moveTo(-round, 0);
          for (const [at, r] of points) { const high = round + (r - round) * grow(4); draw.lineTo(Math.sin(at) * high, -Math.cos(at) * high); }
          draw.lineTo(round, 0);
          draw.fill();
          // Snow on the high ones
          if (k || dusk) continue;
          draw.fillStyle = "#ffffff";
          for (let i = 1; i < points.length - 1; i += 2) {
            const [at, r] = points[i];
            if (r < round + tall * 0.68) continue;
            const high = round + (r - round) * grow(4);
            const down = (j: number) => { const [a2, r2] = points[j]; const h2 = round + (r2 - round) * grow(4); return [mix(Math.sin(at) * high, Math.sin(a2) * h2, 0.3), mix(-Math.cos(at) * high, -Math.cos(a2) * h2, 0.3)]; };
            const [ax, ay] = down(i - 1), [bx, by] = down(i + 1);
            draw.beginPath();
            draw.moveTo(Math.sin(at) * high, -Math.cos(at) * high);
            draw.lineTo(ax, ay);
            draw.lineTo(mix(ax, bx, 0.4), mix(ay, by, 0.4) - tall * 0.05);
            draw.lineTo(mix(ax, bx, 0.65), mix(ay, by, 0.65) + tall * 0.03);
            draw.lineTo(bx, by);
            draw.fill();
          }
        }
        if (dusk) for (const one of city) {
          draw.save();
          draw.rotate(one.at);
          house(draw, round, one, one.high * grow(one.n % 21), true);
          draw.restore();
        } else {
          for (const { at, wide, high, n, tree } of old) {
            draw.save();
            draw.rotate(at);
            const up = high * grow(n % 11);
            if (tree) {
              draw.fillStyle = "#868d99";
              draw.beginPath();
              const tip = -round - tall * mix(0.44, 0.62, chance(n + 5)) * grow(n % 11), side = wide * 0.19;
              draw.moveTo(0, tip);
              draw.bezierCurveTo(side * 0.7, mix(tip, -round, 0.3), side * 1.5, mix(tip, -round, 0.75), side * 0.35, -round);
              draw.lineTo(-side * 0.35, -round);
              draw.bezierCurveTo(-side * 1.5, mix(tip, -round, 0.75), -side * 0.7, mix(tip, -round, 0.3), 0, tip);
              draw.fill();
            } else {
              draw.fillStyle = ["#a9aeba", "#9ba1ad"][n % 2];
              draw.fillRect(-wide / 2, -round - up, wide, up + 12);
              if (n % 4 === 0) { draw.beginPath(); draw.arc(0, -round - up, wide * 0.34, Math.PI, TAU); draw.fill(); }
              draw.fillStyle = "#ffffff";
              draw.globalAlpha = 0.55;
              for (const dx of [-0.26, 0.1]) draw.fillRect(wide * dx, -round - up * 0.66, wide * 0.16, up * 0.3);
              draw.globalAlpha = 1;
            }
            draw.restore();
          }
          citadel(grow(0), now);
        }
        draw.rotate(Math.PI);
      }
      ground(draw, round, night);
      draw.restore();
      logos(now, (turn) => ({ x: cx + Math.sin(turn) * far, y: cy - Math.cos(turn) * far, big: size }), angle);
    };
  },
};

// The climber from the game. step counts his strides, air is 1 in the middle of a leap, and cheer lifts his arm.
function climber(draw: Draw, big: number, step: number, speed: number, air: number, cheer: number, now: number, ink: string) {
  const limb = (x1: number, y1: number, x2: number, y2: number, w1: number, w2: number) => {
    const a = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2, c = Math.cos(a) / 2, s = Math.sin(a) / 2;
    draw.beginPath();
    draw.moveTo(x1 + c * w1, y1 + s * w1);
    draw.lineTo(x2 + c * w2, y2 + s * w2);
    draw.lineTo(x2 - c * w2, y2 - s * w2);
    draw.lineTo(x1 - c * w1, y1 - s * w1);
    draw.fill();
    draw.beginPath();
    draw.arc(x1, y1, w1 / 2, 0, TAU);
    draw.arc(x2, y2, w2 / 2, 0, TAU);
    draw.fill();
  };
  draw.save();
  draw.scale(big, big);
  const lean = 0.26 * speed;
  const hip = { x: 0, y: -0.47 }, neck = { x: Math.sin(lean) * 0.33, y: -0.47 - Math.cos(lean) * 0.33 };
  // The scarf waves behind him
  draw.fillStyle = "#d8283c";
  draw.beginPath();
  const long = mix(0.34, 0.8, speed), lines: [number, number][] = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; lines.push([neck.x - t * long, neck.y + mix(0.42 * t, -0.05 * t, speed) + Math.sin(now / 55 - t * 5) * 0.05 * t]); }
  lines.forEach(([x, y], i) => draw.lineTo(x, y - 0.035 - 0.02 * i / 10));
  draw.lineTo(lines[9][0], lines[9][1]);
  lines.reverse().forEach(([x, y], i) => draw.lineTo(x, y + 0.035 + 0.02 * (10 - i) / 10));
  draw.fill();
  draw.fillStyle = ink;
  const swing = Math.sin(step * Math.PI);
  for (const way of [-1, 1]) {
    // Legs: wide apart in the air, and under him when he stands
    const open = mix(swing * way, way, air) * 0.95 * speed;
    const thigh = open + 0.18 * speed + (1 - speed) * way * 0.12;
    const knee = thigh - (way < 0 || open < 0 ? mix(0.35, 1.15, clamp(0.5 - open)) : 0.75 * clamp(open) + 0.2) * speed;
    const kx = hip.x + Math.sin(thigh) * 0.23, ky = hip.y + Math.cos(thigh) * 0.23;
    const fx = kx + Math.sin(knee) * 0.23, fy = ky + Math.cos(knee) * 0.23;
    limb(hip.x, hip.y, kx, ky, 0.13, 0.09);
    limb(kx, ky, fx, fy, 0.085, 0.055);
    limb(fx, fy, fx + 0.06 * Math.cos(knee * 0.6), fy - 0.06 * Math.sin(knee * 0.6), 0.055, 0.045);
    // Arms: the other way round
    const arm = mix(-open * 1.05 + lean, way * 0.2, 1 - speed);
    const lifted = way > 0 ? cheer : 0;
    const upper = mix(arm, Math.PI * 0.74, lifted), lower = mix(arm + 1.15 * speed, Math.PI * 0.84, lifted);
    const ex = neck.x + Math.sin(upper) * 0.17, ey = neck.y + 0.03 + Math.cos(upper) * 0.17;
    limb(neck.x, neck.y + 0.03, ex, ey, 0.08, 0.06);
    limb(ex, ey, ex + Math.sin(lower) * 0.17, ey + Math.cos(lower) * 0.17, 0.058, 0.045);
  }
  limb(hip.x, hip.y, neck.x, neck.y + 0.02, 0.15, 0.2);
  draw.beginPath();
  draw.arc(neck.x + Math.sin(lean) * 0.15 + 0.01, neck.y - 0.14, 0.098, 0, TAU);
  draw.fill();
  draw.strokeStyle = "#d8283c";
  draw.lineWidth = 0.068;
  draw.lineCap = "round";
  draw.beginPath();
  draw.moveTo(neck.x - 0.055, neck.y - 0.01);
  draw.quadraticCurveTo(neck.x + 0.02, neck.y + 0.025, neck.x + 0.08, neck.y - 0.03);
  draw.stroke();
  draw.restore();
}

// The climber runs over the roofs, from the day into the night. The world turns under him.
export const climb: Film = {
  length: 2600,
  change: 420,
  make(stage) {
    const { draw, front, width, height, night, size } = stage;
    const TURNS = 480, STANDS = 1960;
    const round = Math.min(height * 0.6, width * 1.35);
    const man = Math.min(height * 0.17, width * 0.36);
    const tall = round * 0.26;
    const cx = width / 2, cy = height * 0.8 + round;
    const far = round + height * 0.8 - Math.max(height * 0.2, size * 1.25);
    const goal: Box = { x: cx, y: cy - far, big: size };
    const sky = makeSky(stage, round);
    const logos = makeLogos(stage, goal, TURNS, STANDS, 2560);
    const COUNT = 11;
    const houses = Array.from({ length: COUNT * 2 }, (_, i) => {
      const middle = i % COUNT === (COUNT - 1) / 2;
      return { side: i < COUNT ? 0 : 1, at: (((i % COUNT) + 0.5) / COUNT - 0.5) * Math.PI, wide: round * Math.PI / COUNT * mix(0.74, 0.86, chance(i + 3)), high: tall * (middle ? 0.62 : mix(0.3, 1, chance(i + 58))), kind: 4, n: i };
    });
    // The roofs he meets, in the order of the turn
    const way = houses.map((one) => ({ turn: ((-(one.at + one.side * Math.PI)) % TAU + TAU) % TAU, high: one.high })).filter(({ turn }) => turn < Math.PI + 0.01 || turn > TAU - 0.01).map((roof) => (roof.turn > TAU - 0.01 ? { ...roof, turn: 0 } : roof)).sort((a, b) => a.turn - b.turn);

    return (now) => {
      const comes = slowDown(part(now, 0, 400));
      const goes = part(now, STANDS + 160, 2600);
      const q = part(now, TURNS, STANDS);
      const angle = Math.PI * soft(q);
      const visible = Math.min(comes * 1.6, 1) * (1 - smooth(part(now, STANDS + 160, 2420)));
      const down = (1 - comes) * round * 0.9 + speedUp(goes) * height * 0.95;
      const y = cy + down;
      draw.clearRect(0, 0, width, height);
      front.clearRect(0, 0, width, height);
      sky(now, cx, cy, angle, visible);
      front.save();
      front.translate(cx, y);
      front.rotate(angle);
      for (const one of houses) {
        front.save();
        front.rotate(one.at + one.side * Math.PI);
        house(front, round, one, one.high * spring(part(now, 60 + (one.n % COUNT) * 12, 440 + (one.n % COUNT) * 12)), one.side === (night ? 1 : 0));
        front.restore();
      }
      ground(front, round, night);
      front.restore();

      // From the edge of one roof he leaps to the next one
      const next = Math.max(1, way.findIndex(({ turn }) => turn > angle + 1e-6) === -1 ? way.length - 1 : way.findIndex(({ turn }) => turn > angle + 1e-6));
      const a = way[next - 1], b = way[next];
      const between = clamp((angle - a.turn) / (b.turn - a.turn));
      const flies = part(between, 0.3, 0.72);
      const air = Math.sin(flies * Math.PI);
      const speed = smooth(part(now, TURNS - 40, TURNS + 260)) * (1 - smooth(part(now, STANDS - 260, STANDS)));
      const roof = mix(a.high, b.high, smooth(flies)) * (now < 500 ? spring(part(now, 120, 500)) : 1);
      const foot = y - round - roof - air * man * 0.36 * Math.max(speed, 0.35 * Number(angle > 0 && angle < Math.PI));
      const cheer = smooth(part(now, STANDS - 160, STANDS + 60));
      // He is dark in the day and light in the night, just where the line between them is
      for (const side of [0, 1]) {
        const dusk = side === (night ? 1 : 0);
        front.save();
        front.translate(cx, cy);
        front.rotate(angle + side * Math.PI);
        front.beginPath();
        front.rect(-width * 3, -height * 4, width * 6, height * 4);
        front.clip();
        front.rotate(-angle - side * Math.PI);
        front.translate(0, foot - cy);
        climber(front, man * spring(part(now, 100, 420), 0.8), next + between - 0.5, speed, air * speed, cheer, now, dusk ? "#f4f1e6" : "#14151a");
        front.restore();
      }
      logos(now, (turn) => ({ x: cx + Math.sin(turn) * far, y: cy - Math.cos(turn) * far, big: size }), angle);
    };
  },
};

// The camera flies away until you see the whole little planet, and comes back on the other side.
export const planet: Film = {
  length: 2500,
  change: 420,
  make(stage) {
    const { draw, front, width, height, night, size } = stage;
    const TURNS = 420, STANDS = 1880;
    const round = Math.min(height * 0.42, width * 0.95);
    const tall = round * 0.36;
    const far = round + tall + size * 1.35;
    const cx = width / 2, near = height * 1.03;
    const small = Math.min(height * 0.47 / (far + size * 1.1), width * 0.49 / (far + size * 1.1));
    const goal: Box = { x: cx, y: near - far, big: size };
    const sky = makeSky(stage, round);
    const logos = makeLogos(stage, goal, TURNS, STANDS, 2460);
    const houses = Array.from({ length: 44 }, (_, i) => ({ side: i < 22 ? 0 : 1, at: (((i % 22) + 0.5) / 22 - 0.5) * Math.PI * 0.97, wide: round * mix(0.13, 0.2, chance(i + 3)), high: tall * mix(0.4, 1, chance(i + 50)), kind: Math.floor(chance(i + 90) * 4), n: i }));

    return (now) => {
      const comes = slowDown(part(now, 0, 380));
      const goes = part(now, STANDS + 60, 2500);
      const out = smooth(part(now, 360, 920)) - smooth(part(now, 1330, STANDS));
      const zoom = mix(1, small, out);
      const cy = mix(near, height / 2, out);
      const angle = Math.PI * (soft(part(now, 620, 1720)) + 0.018 * bump(now, STANDS - 60, STANDS + 220));
      const visible = Math.min(comes * 1.6, 1) * (1 - smooth(part(now, STANDS + 60, 2320)));
      const y = cy + (1 - comes) * round * 1.6 + speedUp(goes) * (round * 1.9 + tall);
      draw.clearRect(0, 0, width, height);
      front.clearRect(0, 0, width, height);
      sky(now, cx, cy, angle, visible, zoom);
      draw.save();
      draw.translate(cx, y);
      draw.scale(zoom, zoom);
      draw.rotate(angle);
      for (const one of houses) {
        draw.save();
        draw.rotate(one.at + one.side * Math.PI);
        house(draw, round, one, one.high * spring(part(now, 60 + (one.n % 22) * 9, 440 + (one.n % 22) * 9)) * (1 + 0.16 * bump(now, STANDS - 120, STANDS + 200)), one.side === (night ? 1 : 0));
        draw.restore();
      }
      ground(draw, round, night);
      draw.restore();

      // A little red plane flies once around the world
      const trip = part(now, 700, 1640);
      if (trip > 0 && trip < 1) {
        const turn = (t: number) => -2.1 + soft(t) * 5.6;
        const high = (round + tall * 1.14) * zoom;
        front.save();
        front.translate(cx, cy);
        front.globalAlpha = Math.min(1, trip * 8, (1 - trip) * 8);
        front.strokeStyle = RED;
        front.lineWidth = Math.max(1.5, height * 0.0035);
        front.setLineDash([height * 0.012, height * 0.01]);
        front.beginPath();
        front.arc(0, 0, high, turn(Math.max(0, trip - 0.24)) - Math.PI / 2, turn(trip) - Math.PI / 2);
        front.stroke();
        front.rotate(turn(trip));
        front.translate(0, -high);
        const b = height * 0.026;
        front.fillStyle = RED;
        front.beginPath();
        front.moveTo(b * 1.25, 0);
        front.quadraticCurveTo(b * 0.9, -b * 0.26, b * 0.3, -b * 0.24);
        front.lineTo(-b * 0.9, -b * 0.16);
        front.lineTo(-b * 1.25, -b * 0.62);
        front.lineTo(-b * 1.45, -b * 0.62);
        front.lineTo(-b * 1.25, b * 0.1);
        front.quadraticCurveTo(0, b * 0.36, b * 1.25, 0);
        front.fill();
        front.beginPath();
        front.moveTo(b * 0.35, b * 0.04);
        front.lineTo(-b * 0.5, b * 0.75);
        front.lineTo(-b * 0.8, b * 0.75);
        front.lineTo(-b * 0.3, b * 0.04);
        front.fill();
        front.restore();
      }
      logos(now, (turn) => ({ x: cx + Math.sin(turn) * far * zoom, y: cy - Math.cos(turn) * far * zoom, big: size * zoom }), angle);
    };
  },
};
