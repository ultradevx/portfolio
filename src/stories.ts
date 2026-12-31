// Three films that tell something, to choose from
import { type Box, type Film, land } from "./films";
import { chance, clamp, mix, part, slowDown, smooth, speedUp, spring } from "./scene";

const TAU = Math.PI * 2;
type Tone = [number, number, number];
const tone = (a: Tone, b: Tone, p: number) => `rgb(${a.map((value, i) => Math.round(mix(value, b[i], clamp(p)))).join(" ")})`;
const soft = (p: number) => (p < 0.5 ? 2 * p ** 2 : 1 - (2 - 2 * p) ** 2 / 2);
const RED = "#ff2e4d";

function bird(draw: CanvasRenderingContext2D, x: number, y: number, big: number, flap: number) {
  draw.beginPath();
  draw.moveTo(x - big, y - flap * big * 0.7);
  draw.quadraticCurveTo(x - big * 0.4, y - flap * big * 0.55 - big * 0.12, x, y);
  draw.quadraticCurveTo(x + big * 0.4, y - flap * big * 0.55 - big * 0.12, x + big, y - flap * big * 0.7);
  draw.stroke();
}

// The sun goes down behind the citadel of Erbil, and the light of its windows goes on. Or the other way round.
export const erbil: Film = {
  length: 2350,
  change: 520,
  make(stage) {
    const { draw, front, width, height, night, size, before, put } = stage;
    const LEAVES = 1800;
    const cx = width / 2;
    const goal: Box = { x: cx, y: height * 0.24, big: size };
    const whole = Math.min(width * 1.06, height * 1.55);
    const ground = height * 0.9;
    const unit = Math.min(height, width * 1.3); // so that nothing gets too tall and thin on a phone
    const hill = unit * 0.15;
    const top = whole * 0.37; // half of the width of the walls
    const COUNT = 21;
    const walls = Array.from({ length: COUNT }, (_, i) => {
      const t = (i + 0.5) / COUNT * 2 - 1;
      const gate = i === (COUNT - 1) / 2;
      return { t, gate, i, high: unit * (gate ? 0.18 : mix(0.105, 0.145, chance(i + 11))), on: 1180 + chance(i + 70) * 480 };
    });
    const wide = top * 2 / COUNT;
    const low = Array.from({ length: Math.ceil(width / (unit * 0.075)) + 2 }, (_, i) => ({
      x: (i - 0.6) * unit * 0.075, wide: unit * mix(0.07, 0.1, chance(i + 5)), high: unit * mix(0.045, 0.115, chance(i + 25)), i,
    }));
    const birds = Array.from({ length: 17 }, (_, i) => ({ x: (chance(i + 1) - 0.5) * top * 1.4, y: chance(i + 31) * height * 0.03, away: mix(0.5, 1.15, chance(i + 61)), up: mix(0.22, 0.6, chance(i + 91)), at: 330 + chance(i + 121) * 260, big: height * mix(0.007, 0.013, chance(i + 151)) }));
    const stars = Array.from({ length: 90 }, (_, i) => [chance(i + 300) * width, chance(i + 400) * height * 0.62, 1 + chance(i + 500) * 1.6, chance(i + 600)]);

    return (now) => {
      // 0 is the day, 1 is the night
      const turned = soft(part(now, 640, 1330));
      const dusk = night ? turned : 1 - turned;
      const comes = part(now, 0, 380);
      const gone = smooth(part(now, LEAVES, LEAVES + 330));
      draw.clearRect(0, 0, width, height);
      front.clearRect(0, 0, width, height);

      const sets = soft(part(now, 560, 1120));
      const rises = part(now, 1000, 1640);
      const down: Box = { x: goal.x + width * 0.13 * sets, y: mix(goal.y, ground - hill * 0.4, sets), big: size };
      const p = smooth(part(now, 0, 540));
      const start = before ?? { ...goal, y: -size * 2 };
      const old = p < 1 ? { x: mix(start.x, goal.x, p), y: mix(start.y, goal.y, p), big: mix(start.big, goal.big, p) } : down;
      const up: Box = { x: goal.x - width * 0.13 * (1 - slowDown(rises)), y: mix(ground - hill * 0.4, goal.y, spring(rises, 0.6)), big: size };

      // The sky, with the light around the sun
      draw.globalAlpha = clamp(comes * 1.7) * (1 - gone);
      const sky = draw.createLinearGradient(0, 0, 0, ground);
      sky.addColorStop(0, tone([255, 255, 255], [9, 10, 12], dusk));
      sky.addColorStop(0.6, tone([238, 240, 245], [28, 30, 35], dusk));
      sky.addColorStop(1, tone([212, 216, 225], [66, 71, 81], dusk));
      draw.fillStyle = sky;
      draw.fillRect(0, 0, width, height);
      const shining = now < 1060 ? old : up;
      const far = height * 0.62;
      const glow = draw.createRadialGradient(shining.x, shining.y, shining.big * 0.9, shining.x, shining.y, far);
      const strength = now < 1060 ? 1 - part(now, 900, 1060) : rises;
      const light = dusk > 0.5 ? "236 235 229" : "255 255 255";
      glow.addColorStop(0, `rgb(${light} / ${mix(0.75, 0.2, dusk) * strength})`);
      glow.addColorStop(1, `rgb(${light} / 0)`);
      draw.fillStyle = glow;
      draw.fillRect(0, 0, width, height);
      draw.fillStyle = "#f4f1e6";
      const sight = draw.globalAlpha;
      for (const [x, y, big, twinkle] of stars) {
        draw.globalAlpha = sight * clamp(dusk * 2 - 1 - twinkle * 0.6) * (0.65 + 0.35 * Math.sin(now / 160 + twinkle * 9));
        draw.fillRect(x, y, big, big);
      }
      draw.globalAlpha = 1;

      // Everything on the ground comes up from below and leaves again
      const shift = (order: number) => height * 0.62 * (1 - spring(part(now, 30 + order * 70, 480 + order * 70), 0.8)) + height * 0.75 * speedUp(part(now, LEAVES + (2 - order) * 60, 2260));
      // The mountains far away
      front.save();
      front.translate(0, shift(0));
      front.fillStyle = tone([222, 226, 233], [33, 36, 42], dusk);
      front.beginPath();
      front.moveTo(0, height * 1.6);
      for (let i = 0; i <= 28; i++) front.lineTo(width * i / 28, ground - height * (0.1 + 0.075 * chance(i + 210) + 0.05 * Math.sin(i / 28 * 9)));
      front.lineTo(width, height * 1.6);
      front.fill();
      front.restore();

      // The hill, and the walls on it
      front.save();
      front.translate(cx, ground + shift(1));
      const earth = front.createLinearGradient(0, -hill, 0, height * 0.06);
      earth.addColorStop(0, tone([186, 191, 201], [23, 25, 29], dusk));
      earth.addColorStop(1, tone([164, 170, 181], [14, 15, 18], dusk));
      front.fillStyle = earth;
      front.beginPath();
      front.moveTo(-top * 1.02, -hill * 0.93);
      front.quadraticCurveTo(-top * 1.17, -hill * 0.32, -top * 1.5, 0);
      front.lineTo(-top * 1.5, height * 0.8);
      front.lineTo(top * 1.5, height * 0.8);
      front.lineTo(top * 1.5, 0);
      front.quadraticCurveTo(top * 1.17, -hill * 0.32, top * 1.02, -hill * 0.93);
      front.lineTo(0, -hill * 1.12);
      front.fill();
      // The way up to the gate
      front.fillStyle = tone([214, 218, 226], [44, 47, 54], dusk);
      front.beginPath();
      front.moveTo(-wide * 0.3, -hill * 1.02);
      front.lineTo(wide * 0.3, -hill * 1.02);
      front.lineTo(wide * 1.25, height * 0.03);
      front.lineTo(-wide * 1.25, height * 0.03);
      front.fill();

      for (const wall of [...walls].sort((a, b) => Number(a.gate) - Number(b.gate))) {
        const x = wall.t * top;
        const foot = -hill * (1.04 - 0.12 * wall.t ** 2);
        const w = wide * (wall.gate ? 1.75 : 1.04);
        const high = wall.high;
        const lit = part(now, wall.on, wall.on + 60);
        const shines = night ? lit : 1 - part(now, 620 + chance(wall.i + 70) * 300, 700 + chance(wall.i + 70) * 300);
        // The side of the hill that looks to us is brighter
        const side = 1 - Math.abs(wall.t) * 0.5 - (wall.i % 2) * 0.13;
        front.fillStyle = tone([Math.round(mix(150, 206, side)), Math.round(mix(156, 210, side)), Math.round(mix(168, 219, side))], [Math.round(mix(12, 32, side)), Math.round(mix(13, 34, side)), Math.round(mix(16, 40, side))], dusk);
        front.fillRect(x - w / 2, foot - high, w + 0.6, high + hill * 0.16);
        // The edge of the roof
        front.fillStyle = tone([230, 233, 239], [52, 56, 64], dusk);
        front.fillRect(x - w / 2, foot - high, w + 0.6, Math.max(1.5, high * 0.03));
        const hole = tone([116, 123, 137], [6, 7, 9], dusk);
        const arch = (ax: number, ay: number, aw: number, ah: number) => {
          front.beginPath();
          front.moveTo(ax, ay + ah);
          front.lineTo(ax, ay + aw * 0.55);
          front.quadraticCurveTo(ax + aw * 0.08, ay + aw * 0.1, ax + aw / 2, ay - aw * 0.12);
          front.quadraticCurveTo(ax + aw * 0.92, ay + aw * 0.1, ax + aw, ay + aw * 0.55);
          front.lineTo(ax + aw, ay + ah);
          front.fill();
        };
        if (wall.gate) {
          front.fillStyle = tone([170, 176, 188], [20, 21, 25], dusk);
          arch(x - w * 0.34, foot - high * 0.82, w * 0.68, high * 0.92);
          front.fillStyle = hole;
          arch(x - w * 0.24, foot - high * 0.66, w * 0.48, high * 0.76);
          if (shines > 0) {
            front.globalAlpha = shines * dusk;
            front.fillStyle = "#f4f1e6";
            arch(x - w * 0.24, foot - high * 0.66, w * 0.48, high * 0.76);
            front.globalAlpha = 1;
          }
          // The flag of Kurdistan
          const pole = high * 0.4;
          front.fillStyle = tone([90, 96, 108], [120, 122, 128], dusk);
          front.fillRect(x - 1, foot - high - pole, Math.max(1.6, w * 0.035), pole);
          const fw = w * 0.95, fh = pole * 0.58, fy = foot - high - pole;
          const wave = (i: number) => Math.sin(now / 90 - i * 0.55) * fh * 0.12 * i / 12;
          ["#ed2024", "#ffffff", "#278e43"].forEach((color, stripe) => {
            front.fillStyle = color;
            front.beginPath();
            for (let i = 0; i <= 12; i++) front.lineTo(x + fw * i / 12, fy + fh * stripe / 3 + wave(i));
            for (let i = 12; i >= 0; i--) front.lineTo(x + fw * i / 12, fy + fh * (stripe + 1) / 3 + wave(i));
            front.fill();
          });
          front.fillStyle = "#febd11";
          front.beginPath();
          front.arc(x + fw / 2, fy + fh / 2 + wave(6), fh * 0.17, 0, TAU);
          front.fill();
          continue;
        }
        const rows = high > unit * 0.125 ? 2 : 1;
        for (let row = 0; row < rows; row++) {
          for (let k = 0; k < 2; k++) {
            const aw = w * 0.2, ah = high * (rows === 2 ? 0.25 : 0.36);
            const ax = x - w * 0.3 + k * w * 0.4, ay = foot - high * 0.8 + row * high * 0.4;
            front.fillStyle = hole;
            arch(ax, ay, aw, ah);
            if (chance(wall.i * 7 + row * 3 + k) < 0.62 && shines > 0) {
              front.globalAlpha = shines * dusk;
              front.fillStyle = "#f4f1e6";
              arch(ax, ay, aw, ah);
              front.globalAlpha = 1;
            }
          }
        }
      }
      front.restore();

      // The city around it
      front.save();
      front.translate(0, shift(2));
      const near = tone([138, 144, 157], [7, 8, 10], dusk);
      front.fillStyle = near;
      front.fillRect(0, ground + unit * 0.045, width, height);
      // An old minaret
      const mx = cx + Math.min(width * 0.42, whole * 0.47), mh = unit * 0.34;
      front.beginPath();
      front.moveTo(mx - unit * 0.017, ground + unit * 0.05);
      front.lineTo(mx - unit * 0.011, ground - mh * 0.72);
      front.lineTo(mx - unit * 0.019, ground - mh * 0.74);
      front.lineTo(mx - unit * 0.019, ground - mh * 0.78);
      front.lineTo(mx - unit * 0.008, ground - mh * 0.8);
      front.quadraticCurveTo(mx - unit * 0.008, ground - mh * 0.94, mx, ground - mh);
      front.quadraticCurveTo(mx + unit * 0.008, ground - mh * 0.94, mx + unit * 0.008, ground - mh * 0.8);
      front.lineTo(mx + unit * 0.019, ground - mh * 0.78);
      front.lineTo(mx + unit * 0.019, ground - mh * 0.74);
      front.lineTo(mx + unit * 0.011, ground - mh * 0.72);
      front.lineTo(mx + unit * 0.017, ground + unit * 0.05);
      front.fill();
      for (const house of low) {
        front.fillStyle = house.i % 2 ? near : tone([152, 158, 171], [11, 12, 15], dusk);
        const y = ground + unit * 0.05 - house.high;
        front.fillRect(house.x, y, house.wide, house.high + unit * 0.02);
        for (let i = 0; i < 4; i++) {
          if (chance(house.i * 5 + i + 800) > 0.5) continue;
          const on = 1150 + chance(house.i * 3 + i) * 520;
          front.fillStyle = "#f4f1e6";
          front.globalAlpha = (night ? part(now, on, on + 50) : 1 - part(now, on - 500, on - 440)) * dusk + 0.35 * (1 - dusk);
          front.fillRect(house.x + house.wide * (0.16 + (i % 2) * 0.42), y + height * (0.012 + Math.floor(i / 2) * 0.024), unit * 0.009, unit * 0.012);
          front.globalAlpha = 1;
        }
      }
      // Palm trees
      front.strokeStyle = near;
      front.lineCap = "round";
      for (const [px, ph] of [[0.09, 0.2], [0.14, 0.15], [0.81, 0.13]]) {
        const x = width * px, y = ground + unit * 0.05 - unit * ph;
        const wind = Math.sin(now / 420 + px * 20) * unit * 0.004;
        front.lineWidth = unit * 0.0075;
        front.beginPath();
        front.moveTo(x, ground + unit * 0.06);
        front.quadraticCurveTo(x + unit * 0.012, y + unit * ph * 0.5, x + wind, y);
        front.stroke();
        front.lineWidth = unit * 0.005;
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI * (i / 8) - 0.0;
          const r = unit * 0.05;
          front.beginPath();
          front.moveTo(x + wind, y);
          front.quadraticCurveTo(x + wind + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.75 - r * 0.12, x + wind * 2 + Math.cos(a) * r, y + Math.sin(a) * r * 0.35 + r * 0.28);
          front.stroke();
        }
      }
      front.restore();

      // The pigeons fly up from the walls
      draw.strokeStyle = tone([60, 65, 76], [150, 152, 158], dusk);
      for (const b of birds) {
        const t = part(now, b.at, b.at + 1250);
        if (t <= 0 || t >= 1) continue;
        draw.lineWidth = Math.max(1.2, b.big * 0.2);
        draw.globalAlpha = clamp((1 - t) * 4) * (1 - gone);
        bird(draw, cx + b.x + slowDown(t) * width * 0.36 * b.away, ground - hill - unit * 0.13 - b.y - slowDown(t) * height * b.up, b.big, Math.sin(now / 42 + b.x));
      }
      draw.globalAlpha = 1;

      put("old", old, 0, now < 1120 ? 1 : 0);
      if (now < LEAVES) put("new", up, 0, now > 1000 ? 1 : 0);
      else land(stage, goal, part(now, LEAVES, 2310));
    };
  },
};

// Newroz: people with torches walk up the mountain and light the fire. In the morning, spring is here.
export const newroz: Film = {
  length: 2450,
  old: false,
  change: 560,
  make(stage) {
    const { draw, front, width, height, night, size, put } = stage;
    const LEAVES = 1920, TOP = 1330;
    const cx = width / 2;
    const goal: Box = { x: cx, y: height * 0.25, big: size };
    const peak = height * 0.5;
    const broad = Math.max(width * 0.36, height * 0.5);

    // A ridge with small rocks, always the same one
    const ridge = (seed: number, base: number, tall: number, steps: number) => Array.from({ length: steps + 1 }, (_, i) => [width * (i / steps), base - tall * (0.35 + 0.65 * chance(seed + i)) * (i % 2 ? 1 : 0.55)]);
    const ranges = [ridge(20, height * 0.74, height * 0.26, 9), ridge(60, height * 0.86, height * 0.22, 12)];
    const slope = (y: number) => (y - peak) / (height - peak); // 0 at the top, 1 at the foot
    const left = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [cx - broad * t * (1 + 0.1 * (chance(i + 7) - 0.5)) - (i % 2) * height * 0.012, mix(peak, height * 1.02, t)]; });
    const right = Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [cx + broad * t * (1 + 0.1 * (chance(i + 47) - 0.5)) + (i % 2) * height * 0.012, mix(peak, height * 1.02, t)]; });

    // The way up goes from side to side
    const LEGS = 7;
    const corners = Array.from({ length: LEGS + 1 }, (_, i) => {
      const t = 1 - i / LEGS;
      const y = mix(peak, height * 0.99, t ** 1.12);
      return [i === LEGS ? cx : cx + (i % 2 ? -1 : 1) * broad * 0.62 * slope(y) ** 0.9, y];
    });
    const lengths = corners.slice(1).map(([x, y], i) => Math.hypot(x - corners[i][0], y - corners[i][1]));
    const total = lengths.reduce((a, b) => a + b);
    function way(p: number) {
      let rest = clamp(p) * total;
      for (let i = 0; i < LEGS; i++) {
        if (rest <= lengths[i] || i === LEGS - 1) {
          const t = Math.min(1, rest / lengths[i]);
          return [mix(corners[i][0], corners[i + 1][0], t), mix(corners[i][1], corners[i + 1][1], t)];
        }
        rest -= lengths[i];
      }
      return corners[LEGS];
    }

    // The light of a fire, painted once
    const fire = document.createElement("canvas");
    fire.width = fire.height = 128;
    const paint = fire.getContext("2d")!;
    const glow = paint.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, "rgb(255 244 236 / 1)");
    glow.addColorStop(0.09, "rgb(255 214 200 / 0.95)");
    glow.addColorStop(0.2, "rgb(255 70 90 / 0.55)");
    glow.addColorStop(0.5, "rgb(255 46 77 / 0.14)");
    glow.addColorStop(1, "rgb(255 46 77 / 0)");
    paint.fillStyle = glow;
    paint.fillRect(0, 0, 128, 128);
    const shine = (x: number, y: number, big: number) => front.drawImage(fire, x - big, y - big, big * 2, big * 2);

    const TORCHES = 54;
    const stars = Array.from({ length: 110 }, (_, i) => [chance(i + 300) * width, chance(i + 400) * height * 0.7, 1 + chance(i + 500) * 1.6, chance(i + 600)]);
    const sparks = Array.from({ length: 70 }, (_, i) => ({ at: TOP + chance(i + 1) * 620, side: chance(i + 41) - 0.5, up: mix(0.12, 0.42, chance(i + 81)), life: mix(420, 900, chance(i + 121)), turn: chance(i + 161) * 9 }));
    const flowers = Array.from({ length: Math.round(Math.min(46, width / 20)) }, (_, i) => ({ x: chance(i + 700) * width, deep: chance(i + 750), at: 900 + chance(i + 790) * 520 }));
    const birds = Array.from({ length: 11 }, (_, i) => ({ row: Math.ceil(i / 2), side: i % 2 ? 1 : -1 }));
    const [skyTop, skyLow, far, middle, sunny, shady, meadow] = night
      ? ["#08090b", "#343840", "#24272d", "#191b1f", "#17181c", "#0c0d0f", "#050607"]
      : ["#ffffff", "#e3e7ee", "#e6e9ef", "#d3d8e1", "#dde1e8", "#b3b9c5", "#949ba9"];
    const sky = draw.createLinearGradient(0, 0, 0, height * 0.9);
    sky.addColorStop(0, skyTop);
    sky.addColorStop(1, skyLow);

    return (now) => {
      draw.clearRect(0, 0, width, height);
      front.clearRect(0, 0, width, height);
      const comes = smooth(part(now, 0, 470));
      const gone = smooth(part(now, LEAVES, LEAVES + 340));
      draw.globalAlpha = 1 - gone;
      draw.fillStyle = sky;
      if (night) draw.fillRect(0, 0, width, height * comes + 1);
      else draw.fillRect(0, height * (1 - comes), width, height);
      const shift = (order: number) => height * 0.8 * (1 - spring(part(now, order * 80, 430 + order * 80), 0.7)) + height * 0.95 * speedUp(part(now, LEAVES + (3 - order) * 45, 2380));

      const lit = night ? part(now, TOP + 40, TOP + 170) : 0;
      const rises = part(now, 620, 1420);
      const y = night ? goal.y : mix(peak + size * 1.3, goal.y, spring(rises, 0.6));
      if (night) {
        draw.fillStyle = "#f4f1e6";
        for (const [sx, sy, big, twinkle] of stars) {
          draw.globalAlpha = (1 - gone) * part(now, 380 + twinkle * 500, 600 + twinkle * 500) * (0.6 + 0.4 * Math.sin(now / 150 + twinkle * 9));
          draw.fillRect(sx, sy, big, big);
        }
      }
      // The light around the logo
      const power = night ? lit * (1 - gone) : rises * (1 - gone);
      if (power > 0) {
        const halo = draw.createRadialGradient(cx, y, size * 0.9, cx, y, height * 0.6);
        halo.addColorStop(0, night ? `rgb(236 235 229 / ${0.26 * power})` : `rgb(255 255 255 / ${power})`);
        halo.addColorStop(1, night ? "rgb(236 235 229 / 0)" : "rgb(255 255 255 / 0)");
        draw.globalAlpha = 1;
        draw.fillStyle = halo;
        draw.fillRect(0, 0, width, height);
      }
      draw.globalAlpha = 1;

      ranges.forEach((points, i) => {
        front.save();
        front.translate(0, shift(i));
        front.fillStyle = i ? middle : far;
        front.beginPath();
        front.moveTo(-10, height * 2);
        for (const [px, py] of points) front.lineTo(px, py);
        front.lineTo(width + 10, height * 2);
        front.fill();
        front.restore();
      });

      // The mountain has a side in the light and one in the shade
      front.save();
      front.translate(0, shift(2));
      const crest = Array.from({ length: 9 }, (_, i) => [cx + (i % 2 ? 1 : -1) * broad * 0.055 * Math.min(1, i / 2) + broad * 0.1 * (i / 8), mix(peak, height * 1.02, i / 8)]);
      const face = (edge: number[][], color: string) => {
        front.fillStyle = color;
        front.beginPath();
        front.moveTo(cx, peak);
        for (const [px, py] of edge) front.lineTo(px, py);
        front.lineTo(edge[edge.length - 1][0], height * 2);
        front.lineTo(crest[8][0], height * 2);
        for (const [px, py] of [...crest].reverse()) front.lineTo(px, py);
        front.fill();
      };
      face(left, sunny);
      face(right, shady);
      // Snow
      const snow = (edge: number[][], color: string) => {
        front.fillStyle = color;
        front.beginPath();
        front.moveTo(cx, peak);
        for (const [px, py] of edge.slice(0, 4)) front.lineTo(px, py);
        const [ex, ey] = edge[3];
        for (let i = 1; i <= 5; i++) front.lineTo(mix(ex, crest[2][0], i / 5), mix(ey, crest[2][1], i / 5) + (i % 2 ? -1 : 1) * height * 0.022 * (i < 5 ? 1 : 0));
        front.lineTo(crest[1][0], crest[1][1]);
        front.fill();
      };
      snow(left, night ? "#4a4e57" : "#ffffff");
      snow(right, night ? "#2a2d33" : "#e9ecf1");
      // The way
      front.strokeStyle = night ? "rgb(255 255 255 / 0.13)" : "rgb(255 255 255 / 0.75)";
      front.lineWidth = Math.max(1.5, height * 0.004);
      front.lineJoin = "round";
      front.beginPath();
      corners.forEach(([px, py], i) => (i ? front.lineTo(px, py) : front.moveTo(px, py)));
      front.stroke();

      if (night) {
        const lead = part(now, 380, TOP);
        front.globalCompositeOperation = "lighter";
        for (let i = 0; i < TORCHES; i++) {
          const place = lead - i / TORCHES;
          if (place <= 0) continue;
          const [tx, ty] = way(place);
          const near = 0.55 + 0.75 * slope(ty);
          const flicker = 0.85 + 0.25 * Math.sin(now / 37 + i * 2.1) * Math.sin(now / 61 + i);
          shine(tx, ty - height * 0.012 * near + Math.sin(now / 70 + i) * 0.8, height * 0.027 * near * flicker);
        }
        // The big fire at the top
        const burns = part(now, TOP - 30, TOP + 260);
        if (burns > 0) {
          const flame = spring(burns, 2.4) * (1 + 0.1 * Math.sin(now / 45));
          front.globalAlpha = 0.9;
          shine(cx, peak - height * 0.01, height * 0.13 * flame);
          front.globalAlpha = 0.35;
          shine(cx, peak, height * 0.42 * flame);
          front.globalAlpha = 1;
        }
        front.globalCompositeOperation = "source-over";
        if (burns > 0) {
          for (const [big, color] of [[1, RED], [0.6, "#ff8d96"], [0.32, "#fff4ec"]] as const) {
            const h = height * 0.062 * big * spring(burns, 2) * (1 + 0.12 * Math.sin(now / 50 + big * 7));
            const w = height * 0.021 * big;
            const lean = Math.sin(now / 80) * w * 0.5;
            front.fillStyle = color;
            front.beginPath();
            front.moveTo(cx - w, peak);
            front.quadraticCurveTo(cx - w * 1.25, peak - h * 0.45, cx + lean, peak - h);
            front.quadraticCurveTo(cx + w * 1.25, peak - h * 0.4, cx + w, peak);
            front.quadraticCurveTo(cx, peak + w * 0.7, cx - w, peak);
            front.fill();
          }
        }
        // The sparks fly behind the logo
        draw.save();
        draw.translate(0, shift(2));
        draw.globalCompositeOperation = "lighter";
        for (const spark of sparks) {
          const t = (now - spark.at) / spark.life;
          if (t <= 0 || t >= 1) continue;
          const big = height * 0.0085 * (1.3 - t);
          draw.globalAlpha = (1 - t) * (1 - gone);
          draw.drawImage(fire, cx + spark.side * height * 0.62 * t + Math.sin(t * 6 + spark.turn) * height * 0.014 - big, peak - height * (0.03 + spark.up * slowDown(t)) - big, big * 2, big * 2);
        }
        draw.restore();
        front.globalAlpha = 1;
        front.globalCompositeOperation = "source-over";
      }
      front.restore();

      // The meadow in front of it
      front.save();
      front.translate(0, shift(3));
      const hillTop = (x: number) => height * 0.955 - Math.sin(x / width * 3.6 + 0.4) * height * 0.035;
      if (!night) {
        // Morning mist
        front.fillStyle = "#ffffff";
        for (let i = 0; i < 4; i++) {
          const wide = width * mix(0.35, 0.7, chance(i + 900));
          front.globalAlpha = 0.5 * (1 - part(now, 900, 1700)) * part(now, 300, 600);
          front.beginPath();
          front.roundRect(width * chance(i + 910) - wide / 2 + now * 0.05 * (i % 2 ? 1 : -1), height * (0.72 + i * 0.055), wide, height * 0.028, height * 0.014);
          front.fill();
        }
        front.globalAlpha = 1;
      }
      front.fillStyle = meadow;
      front.beginPath();
      front.moveTo(0, height * 2);
      for (let i = 0; i <= 24; i++) front.lineTo(width * i / 24, hillTop(width * i / 24));
      front.lineTo(width, height * 2);
      front.fill();
      if (!night) {
        for (const flower of flowers) {
          const grows = spring(part(now, flower.at, flower.at + 380), 1.6);
          if (grows <= 0) continue;
          const big = height * mix(0.008, 0.015, flower.deep);
          const fy = hillTop(flower.x) + height * 0.055 * flower.deep;
          const lean = Math.sin(now / 260 + flower.x) * big * 0.4;
          const stem = big * 3.1 * grows;
          front.strokeStyle = "#5f6675";
          front.lineWidth = Math.max(1, big * 0.18);
          front.beginPath();
          front.moveTo(flower.x, fy);
          front.quadraticCurveTo(flower.x, fy - stem * 0.6, flower.x + lean, fy - stem);
          front.stroke();
          front.fillStyle = RED;
          for (let k = 0; k < 4; k++) {
            const a = k / 4 * TAU + 0.5;
            front.beginPath();
            front.arc(flower.x + lean + Math.cos(a) * big * 0.42 * grows, fy - stem + Math.sin(a) * big * 0.34 * grows, big * 0.55 * grows, 0, TAU);
            front.fill();
          }
          front.fillStyle = "#16171d";
          front.beginPath();
          front.arc(flower.x + lean, fy - stem, big * 0.27 * grows, 0, TAU);
          front.fill();
        }
      }
      front.restore();
      if (!night) {
        draw.strokeStyle = "#5b6170";
        draw.lineCap = "round";
        const t = part(now, 700, 2250);
        draw.globalAlpha = clamp(t * 6) * (1 - gone);
        for (const { row, side } of birds) {
          const big = height * 0.0125;
          draw.lineWidth = Math.max(1.3, big * 0.18);
          bird(draw, mix(-0.05, 0.95, t) * width - row * big * 2.4, height * 0.43 - t * height * 0.22 + side * row * big * 1.5, big, Math.sin(now / 60 - row * 0.7));
        }
        draw.globalAlpha = 1;
      }

      const seen = night ? (lit < 0.35 ? lit * 2 : lit < 0.6 ? 0.25 : lit) : part(now, 600, 640);
      const jump = night ? 1 + 0.12 * Math.sin(part(now, TOP + 90, TOP + 330) * Math.PI) : 1;
      const box = { x: cx, y, big: size * jump };
      if (now < LEAVES) put("new", box, night ? 0 : Math.sin(now / 210) * 4 * (1 - part(now, 1300, 1900)), seen);
      else land(stage, box, part(now, LEAVES, 2410));
    };
  },
};

// One line, from a small house to the logo. It ends where it closes the circle.
export const oneLine: Film = {
  length: 2650,
  old: false,
  change: 420,
  make(stage) {
    const { draw, width, height, night, size, put } = stage;
    const STARTS = 260, CLOSES = 1640, FULL = 2020, LEAVES = 2130;
    const goal: Box = { x: width / 2, y: height * 0.3, big: size };
    const [paper, ink, next] = night ? ["#ffffff", "#16171d", "#0a0b0d"] : ["#0a0b0d", "#f1f0ec", "#ffffff"];
    const UNITS = 27.5;
    const u = Math.max(Math.min(width * 0.94 / UNITS, height * 0.062), height * 0.04);
    // On a phone the drawing is wider than the screen, and the camera goes with the line
    const world = UNITS * u < width ? width : UNITS * u + width * 0.16;
    const circle = { x: world - width / 2, y: height * 0.3 };
    const x0 = world / 2 - UNITS * u / 2;
    const base = height * 0.86;
    let camera = 0;
    const points: [number, number][] = [];
    const details: { at: number; draw: (p: number) => void }[] = [];
    let length = 0;
    const lengths: number[] = [];
    let ux = 0;
    const go = (x: number, y: number) => {
      const p: [number, number] = [x, y];
      const last = points[points.length - 1];
      if (last) length += Math.hypot(x - last[0], y - last[1]);
      points.push(p);
      lengths.push(length);
    };
    // Moves by units, y goes up
    const to = (dx: number, y: number) => { ux += dx; go(x0 + ux * u, base - y * u); };
    const mark = (paint: (p: number) => void) => details.push({ at: length, draw: paint });
    const at = (x: number, y: number) => [x0 + x * u, base - y * u] as const;
    const stroke = (list: (readonly [number, number])[], p: number) => {
      draw.beginPath();
      const end = p * (list.length - 1);
      list.forEach(([x, y], i) => {
        if (i === 0) draw.moveTo(x, y);
        else if (i <= end) draw.lineTo(x, y);
        else if (i - 1 < end) draw.lineTo(mix(list[i - 1][0], x, end - i + 1), mix(list[i - 1][1], y, end - i + 1));
      });
      draw.stroke();
    };

    // From the edge of the screen to a small house
    go(-10, base);
    go(x0 + 0.4 * u, base);
    ux = 0.4;
    const house = ux;
    to(0, 1.9); to(-0.35, 1.75); to(1.75, 3.3); to(0.75, 2.6); to(0, 3.2); to(0.4, 3.2); to(0, 2.25); to(0.6, 1.75); to(-0.35, 1.9); to(0, 0);
    mark((p) => stroke([at(house + 1.05, 0), at(house + 1.05, 1.1), at(house + 1.75, 1.1), at(house + 1.75, 0)], p));
    // A tree
    to(1, 0);
    const tree = ux;
    to(0, 1.1);
    { const [tx, ty] = at(tree, 2.05); for (let i = 0; i <= 30; i++) { const a = Math.PI / 2 + i / 30 * TAU; go(tx + Math.cos(a) * u * 0.92, ty + Math.sin(a) * u * 0.95); } }
    to(0.12, 1.1); to(0, 0);
    // The laptop
    to(1.1, 0);
    const laptop = ux;
    to(0, 0.35); to(0.7, 0.35); to(0, 3.7); to(4.6, 3.7); to(0, 0.35); to(0.7, 0.35); to(0, 0);
    mark((p) => {
      stroke([at(laptop + 1.5, 2.9), at(laptop + 1.05, 2.45), at(laptop + 1.5, 2)], clamp(p * 2));
      stroke([at(laptop + 2.05, 1.85), at(laptop + 2.45, 3.05)], clamp(p * 2 - 0.4));
      stroke([at(laptop + 2.95, 2.9), at(laptop + 3.4, 2.45), at(laptop + 2.95, 2)], clamp(p * 2 - 0.8));
      stroke([at(laptop + 1.05, 1.15), at(laptop + 3.6, 1.15)], clamp(p * 2 - 1));
      stroke([at(laptop + 4, 2.9), at(laptop + 4.9, 2.9)], clamp(p * 2 - 0.9));
      stroke([at(laptop + 4, 2.4), at(laptop + 4.6, 2.4)], clamp(p * 2 - 1));
    });
    // The citadel
    to(1.1, 0);
    const citadel = ux;
    to(0.7, 1.3);
    for (const high of [2.7, 3, 2.65]) { to(0, high); to(0.75, high); }
    to(0, 3.7); to(1.3, 3.7);
    for (const high of [2.75, 3.05, 2.7]) { to(0, high); to(0.75, high); }
    to(0, 1.3); to(0.7, 0);
    mark((p) => {
      const arch = (x: number, y: number, w: number, h: number) => stroke([at(x, y), at(x, y + h * 0.7), at(x + w * 0.2, y + h * 0.92), at(x + w / 2, y + h), at(x + w * 0.8, y + h * 0.92), at(x + w, y + h * 0.7), at(x + w, y)], p);
      arch(citadel + 3.25, 1.3, 0.7, 1.55);
      for (const x of [0.95, 1.7, 2.45, 4.48, 5.23, 5.98]) arch(citadel + x, 1.75, 0.27, 0.6);
      stroke([at(citadel + 0.7, 1.3), at(citadel + 6.5, 1.3)], p);
    });
    // The city
    to(0.6, 0); to(0, 4.4); to(1.1, 4.4); to(0, 6.1); to(0.45, 6.1); to(0, 6.7); to(0.35, 6.7); to(0.12, 7.9); to(0.12, 6.7); to(0.35, 6.7); to(0, 6.1); to(0.45, 6.1); to(0, 3.4);
    const city = ux;
    mark((p) => {
      for (let i = 0; i < 5; i++) stroke([at(city - 1.4, 1.1 + i * 0.95), at(city - 0.45, 1.1 + i * 0.95)], clamp(p * 1.6 - i * 0.12));
      for (let i = 0; i < 3; i++) stroke([at(city - 2.6, 1.1 + i * 0.95), at(city - 2.05, 1.1 + i * 0.95)], clamp(p * 1.6 - i * 0.12));
    });
    to(1.25, 3.4);
    to(0, 5.2);
    // Up over the city, and once around the logo
    const [ex, ey] = points[points.length - 1];
    const r = size * 1.02;
    const top = circle.y - r;
    for (let i = 1; i <= 60; i++) { const t = i / 60, q = 1 - t; go(q ** 3 * ex + 3 * q * q * t * (ex + u * 0.6) + 3 * q * t * t * mix(circle.x, ex, 0.8) + t ** 3 * circle.x, q ** 3 * ey + 3 * q * q * t * top + 3 * q * t * t * top + t ** 3 * top); }
    for (let i = 1; i <= 72; i++) { const a = -Math.PI / 2 - i / 72 * TAU; go(circle.x + Math.cos(a) * r, circle.y + Math.sin(a) * r); }

    return (now) => {
      draw.clearRect(0, 0, width, height);
      const comes = clamp(part(now, 0, 260) * 1.2);
      const opens = part(now, CLOSES + 40, FULL);
      const gone = smooth(part(now, LEAVES, LEAVES + 320));
      if (opens < 1) {
        draw.globalAlpha = comes;
        draw.fillStyle = paper;
        draw.fillRect(0, 0, width, height);
        draw.globalAlpha = 1;
        const p = part(now, STARTS, CLOSES);
        // It starts slowly, runs, and closes the circle calmly
        const drawn = length * (0.62 * p + 0.38 * soft(p));
        const thick = Math.max(2, Math.min(u * 0.13, 5));
        let run = 1;
        while (run < points.length - 1 && lengths[run] < drawn) run++;
        const reached = Math.max(...points.slice(0, run + 1).map(([x]) => x));
        // The camera moves softly behind the point
        const wanted = (world - width) * soft(clamp((reached - width * 0.3) / (ex - width * 0.3)));
        camera = now < STARTS ? 0 : camera + (wanted - camera) * 0.35;
        if (now > CLOSES) camera = world - width;
        draw.save();
        draw.translate(-camera, 0);
        draw.strokeStyle = ink;
        draw.lineWidth = thick;
        draw.lineJoin = draw.lineCap = "round";
        draw.beginPath();
        let tip = points[0];
        draw.moveTo(...tip);
        for (let i = 1; i < points.length; i++) {
          if (lengths[i] <= drawn) { draw.lineTo(...points[i]); tip = points[i]; continue; }
          const t = (drawn - lengths[i - 1]) / (lengths[i] - lengths[i - 1]);
          tip = [mix(points[i - 1][0], points[i][0], t), mix(points[i - 1][1], points[i][1], t)];
          draw.lineTo(...tip);
          break;
        }
        draw.stroke();
        draw.lineWidth = thick * 0.75;
        for (const detail of details) {
          const q = clamp((drawn - detail.at) / (length * 0.09));
          if (q > 0) detail.draw(slowDown(q));
        }
        // The red point is where it happens
        if (now > STARTS && now < CLOSES + 60) {
          draw.fillStyle = RED;
          draw.beginPath();
          draw.arc(...tip, thick * 2.1, 0, TAU);
          draw.fill();
        }
        draw.restore();
      }
      if (now > CLOSES - 10) {
        // The closed circle fills, and becomes the new look
        const big = r + Math.hypot(width, height) * opens ** 2.4;
        draw.globalAlpha = 1 - gone;
        draw.fillStyle = next;
        draw.beginPath();
        draw.arc(goal.x, goal.y, big, 0, TAU);
        draw.fill();
        draw.globalAlpha = 1;
      }
      const seen = part(now, CLOSES - 10, CLOSES + 50);
      const box = { ...goal, big: size * mix(0.94, 1, spring(part(now, CLOSES - 10, CLOSES + 260), 3)) };
      if (now < LEAVES) put("new", box, 0, seen);
      else land(stage, goal, part(now, LEAVES, 2610));
    };
  },
};
