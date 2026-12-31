// The little film between the two looks. To the classic look: the night falls, houses jump up, and a
// searchlight finds the logo. To the modern one: the day comes up, and the logo is a balloon.
// The page changes behind it, while nobody can see it.
import { find } from "./dom";

const LENGTH = 1750;
const COVERED = 540; // from here on, the scene covers the whole page
const CHANGE = 820; // little moves at this moment, so nobody sees when the change takes a bit longer
const LEAVES = 1200;

type House = { x: number; wide: number; high: number; kind: number; layer: number; from: number; to: number; windows: [number, number, number][] };
type Colors = { sky: [string, string]; layers: string[]; window: string };
const NIGHT: Colors = { sky: ["#0a0b0d", "#30333a"], layers: ["#1f2126", "#141519", "#08090b"], window: "#f4f1e6" };
const DAY: Colors = { sky: ["#ffffff", "#eceef3"], layers: ["#dfe2e8", "#c6cad3", "#a9adb8"], window: "#ffffff" };

export const clamp = (value: number) => Math.min(1, Math.max(0, value));
// How far a movement is that begins and ends at these times
export const part = (now: number, from: number, to: number) => clamp((now - from) / (to - from));
export const smooth = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);
export const slowDown = (p: number) => 1 - (1 - p) ** 3;
export const speedUp = (p: number) => p ** 3;
// Goes a bit too far and comes back
export const spring = (p: number, more = 1.7) => 1 + (more + 1) * (p - 1) ** 3 + more * (p - 1) ** 2;
export const mix = (from: number, to: number, p: number) => from + (to - from) * p;
// The same "random" numbers each time, so that the scene always looks good
export const chance = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

function build(width: number, height: number, night: boolean) {
  const houses: House[] = [];
  const unit = Math.max(48, Math.min(width / 15, 120));
  for (let layer = 0, n = 1; layer < 3; layer++) {
    const tall = height * [0.6, 0.44, 0.27][layer];
    for (let x = -unit * chance(layer + 5); x < width; n++) {
      const wide = unit * mix(0.75, 1.35, chance(n));
      const high = tall * mix(0.5, 1, chance(n + 40));
      // From the middle to the sides, and the houses far away first
      const from = 90 + layer * 90 + Math.abs(x + wide / 2 - width / 2) / width * 380 + chance(n + 80) * 60;
      const windows: House["windows"] = [];
      const size = Math.max(4, unit * 0.075);
      if (night) {
        for (let y = high * 0.24; y < high - size; y += size * 3) {
          for (let across = wide * 0.2; across < wide * 0.8 - size; across += size * 2.4) {
            const lucky = chance(n * 31 + across * 3.7 + y * 1.3);
            if (lucky < 0.17) windows.push([across, y, 560 + chance(n + across + y) * 480]);
          }
        }
      }
      houses.push({ x, wide, high, kind: Math.floor(chance(n + 120) * 4), layer, from, to: from + 430, windows });
      x += wide + (layer === 2 ? 0 : unit * 0.12 * chance(n + 160));
    }
  }
  return houses;
}

function drawHouse(draw: CanvasRenderingContext2D, house: House, now: number, height: number, night: boolean, colors: Colors) {
  const up = part(now, house.from, house.to);
  if (up <= 0) return;
  // The near houses leave first
  const down = speedUp(part(now, LEAVES + (2 - house.layer) * 70 + chance(house.x) * 70, LENGTH - 80 + (2 - house.layer) * 30));
  const top = height - house.high * spring(up) + (house.high + 40) * down;
  // While it jumps, it is a bit narrower
  const thin = house.wide * 0.09 * Math.sin(up * Math.PI);
  const x = house.x + thin;
  const wide = house.wide - thin * 2;
  const bottom = height + 200;
  draw.fillStyle = colors.layers[house.layer];
  draw.beginPath();
  if (!night) {
    const round = wide * [0.12, 0.3, 0.12, 0.5][house.kind];
    draw.roundRect(x, top, wide, bottom - top, house.kind === 1 ? [round, 0, 0, 0] : [round, round, 0, 0]);
    draw.fill();
    draw.fillStyle = colors.window;
    draw.globalAlpha = 0.45;
    const lines = clamp((now - house.to) / 300);
    for (let y = top + house.high * 0.2; y < height; y += Math.max(9, house.wide * 0.16)) draw.fillRect(x + wide * 0.16, y, wide * 0.68 * lines, Math.max(1.5, house.wide * 0.028));
    draw.globalAlpha = 1;
    return;
  }
  const step = house.wide * 0.16;
  if (house.kind < 2) draw.rect(x, top, wide, bottom - top);
  else {
    draw.rect(x, top + step * 2, wide, bottom);
    draw.rect(x + wide * 0.16, top + step, wide * 0.68, bottom);
    draw.rect(x + wide * 0.32, top, wide * 0.36, bottom);
    if (house.kind === 3) draw.rect(x + wide * 0.48, top - step * 2.4 * clamp((up - 0.5) * 2), wide * 0.04, step * 3);
  }
  draw.fill();
  draw.fillStyle = colors.window;
  const size = Math.max(4, wide * 0.07);
  for (const [across, y, on] of house.windows) {
    if (now > on && top + y > top + step * 2) draw.fillRect(house.x + across, top + y, size, size * 1.35);
  }
}

// play shows the scene and calls change when the page is hidden behind it. The function that it returns
// ends it at once.
export function play(night: boolean, change: () => void, done: () => void) {
  const colors = night ? NIGHT : DAY;
  const width = innerWidth;
  const height = innerHeight;
  const sharp = Math.min(devicePixelRatio, 2);
  const scene = document.createElement("div");
  scene.className = `scene ${night ? "night" : "day"}`;
  scene.setAttribute("aria-hidden", "true");
  scene.innerHTML = `<canvas width="${Math.round(width * sharp)}" height="${Math.round(height * sharp)}"></canvas><svg viewBox="0 0 300 480"><path class="string" d="M150 252v11m-7 0h14l-7-11zM150 263c-14 60 22 100-8 217" /><circle class="disc" cx="150" cy="130" r="122" /><g class="logo" transform="translate(72 48) scale(1.34)"><use class="outline" href="#logo-outline" /><use class="back" href="#logo-back" /><use class="front" href="#logo-front" /><use class="eyes" href="#logo-eyes" /></g></svg>`;
  document.body.append(scene);
  const draw = find<HTMLCanvasElement>("canvas", scene).getContext("2d")!;
  draw.scale(sharp, sharp);
  const badge = scene.querySelector("svg")!;
  const logo = scene.querySelector<SVGGElement>(".logo")!;
  const houses = build(width, height, night);
  const stars = night ? Array.from({ length: 46 }, (_, i) => [chance(i + 300) * width, chance(i + 400) * height * 0.62, 1 + chance(i + 500) * 1.4]) : [];
  const sky = draw.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0.1, colors.sky[0]);
  sky.addColorStop(1, colors.sky[1]);

  const size = Math.min(width * 0.19, height * 0.17);
  const lamp = [width / 2, height * 0.86];
  const goal = [width / 2, height * 0.29];
  const long = lamp[1] - goal[1];
  // On a phone the light starts closer to the middle, or nobody would see it
  const first = -Math.min(1.05, Math.asin(Math.min(1, (width / 2 - size * 0.6) / long)));
  let changed = false;
  let real: Element | null = null; // the logo in the sky of the page, if somebody sees it

  function show(now: number) {
    draw.clearRect(0, 0, width, height);
    // The night comes from above, the day from below
    const comes = smooth(part(now, 0, COVERED));
    draw.globalAlpha = 1 - smooth(part(now, LEAVES + 40, LENGTH - 130));
    draw.fillStyle = sky;
    if (night) draw.fillRect(0, 0, width, height * comes);
    else draw.fillRect(0, height * (1 - comes), width, height);
    const visible = draw.globalAlpha;
    draw.fillStyle = colors.window;
    for (const [x, y, wide] of stars) {
      draw.globalAlpha = visible * 0.7 * part(now, 420 + x / width * 250, 620 + x / width * 250);
      draw.fillRect(x, y, wide, wide);
    }
    draw.globalAlpha = 1;

    let x = goal[0];
    let y = goal[1];
    let big = size;
    let turn = 0;
    if (night) {
      // The searchlight looks around, and stops
      const angle = mix(first, 0, spring(part(now, 430, 960), 1.1));
      const on = part(now, 430, 520);
      x = lamp[0] + Math.sin(angle) * long;
      y = lamp[1] - Math.cos(angle) * long;
      const away = part(now, LEAVES, LEAVES + 260);
      for (const house of houses) if (house.layer === 0) drawHouse(draw, house, now, height, night, colors);
      const side = [Math.cos(angle), Math.sin(angle)];
      const light = draw.createLinearGradient(lamp[0], lamp[1], x, y);
      light.addColorStop(0, "rgb(236 235 229 / 0.5)");
      light.addColorStop(1, "rgb(236 235 229 / 0.14)");
      draw.globalAlpha = on * (1 - away);
      draw.fillStyle = light;
      draw.beginPath();
      draw.moveTo(lamp[0] - side[0] * size * 0.1, lamp[1] - side[1] * size * 0.1);
      draw.lineTo(x - side[0] * size * 0.97, y - side[1] * size * 0.97);
      draw.lineTo(x + side[0] * size * 0.97, y + side[1] * size * 0.97);
      draw.lineTo(lamp[0] + side[0] * size * 0.1, lamp[1] + side[1] * size * 0.1);
      draw.fill();
      draw.globalAlpha = 1;
      const lit = part(now, 900, 1000);
      logo.style.opacity = String(lit < 0.35 ? lit * 2 : lit < 0.6 ? 0.25 : lit);
      badge.style.opacity = String(on);
      big = size * (1 + 0.12 * Math.sin(part(now, 930, 1160) * Math.PI));
    } else {
      for (const house of houses) if (house.layer === 0) drawHouse(draw, house, now, height, night, colors);
      const rise = part(now, 380, 1080);
      y = mix(height + size * 1.3, goal[1], spring(rise, 0.9));
      turn = Math.sin(now / 190) * 7 * (1 - part(now, 800, 1500));
    }
    for (const house of houses) if (house.layer > 0) drawHouse(draw, house, now, height, night, colors);

    // The logo flies to its place on the page. Without one, the light goes out, or the balloon flies away.
    const flies = part(now, LEAVES, LENGTH - 40);
    if (flies > 0) {
      if (real) {
        const box = real.getBoundingClientRect();
        const p = smooth(flies);
        x = mix(x, box.left + box.width / 2, p);
        y = mix(y, box.top + box.height / 2, p) - Math.sin(p * Math.PI) * size * 0.35;
        big = mix(big, box.width / 2 / (124.5 / 122), p);
      } else if (night) badge.style.opacity = String(1 - slowDown(flies));
      else y = mix(y, -size * 5, speedUp(flies));
    }
    const scale = big / 122;
    badge.style.transform = `translate(${x - 150 * scale}px, ${y - 130 * scale}px) scale(${scale}) rotate(${turn}deg)`;
  }

  const root = document.documentElement;
  function changePage() {
    changed = true;
    root.classList.add("behind-scene");
    change();
    const disc = document.querySelector("#top .signal .disc");
    const box = disc?.getBoundingClientRect();
    if (box && box.top > -box.height / 2 && box.bottom < innerHeight + box.height) real = disc!;
    root.classList.toggle("logo-comes", Boolean(real));
  }

  // A slow moment, like the change of the page, only stops the film for a moment. It never jumps.
  let now = 0;
  let before = 0;
  let frame = requestAnimationFrame(function next(time) {
    now += before ? Math.min(time - before, 34) : 0;
    before = time;
    if (now >= CHANGE && !changed) changePage();
    if (now >= LENGTH) return end();
    show(now);
    frame = requestAnimationFrame(next);
  });
  function end() {
    cancelAnimationFrame(frame);
    if (!changed) changePage();
    root.classList.remove("behind-scene", "logo-comes");
    root.classList.add("lit"); // the lamp of the page is on already
    scene.remove();
    done();
  }
  // Somebody who can't wait gets the page now, and the click counts there
  scene.addEventListener("click", ({ clientX, clientY }) => {
    end();
    document.elementFromPoint(clientX, clientY)?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
  });
}
