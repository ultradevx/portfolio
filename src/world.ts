// The film between the two looks: a small round world with a day side and a night side makes half a turn.
// The modern side is always on the left, and the classic one on the right. So the world turns to the right
// for the modern look, and to the left for the classic one. The logo stays above the world, and the line between
// the two sides changes it piece by piece.
// The page changes behind the film, while nobody can see it.

const FLIES = 440;
const CHANGE = 440; // the logo has just arrived and the world still stands, so nobody sees if this takes a moment
const GROWN = 640; // all houses are up
const TURNS = 600;
const STANDS = 3500;
const LENGTH = 4120;

type Box = { x: number; y: number; big: number };
type Stage = {
  draw: CanvasRenderingContext2D;
  width: number;
  height: number;
  night: boolean;
  size: number;
  sharp: number; // pixels of the screen for each pixel of the page
  // The logo of the page before and after the change, if somebody sees it
  before: Box | null;
  after: () => Box | null;
  put: (which: "old" | "new", box: Box, turn?: number, visible?: number) => void;
  // Shows of each logo only what is on its own side of the line
  cut: (line: { x: number; y: number; angle: number } | null) => void;
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));
// How far a movement is that begins and ends at these times
const part = (now: number, from: number, to: number) => clamp((now - from) / (to - from));
const smooth = (p: number) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);
// Starts and stops softly, and takes its time in the middle, where the line goes over the logo
const turnAround = (p: number) => p - (0.3 * Math.sin(2 * Math.PI * p)) / (2 * Math.PI) - (0.7 * Math.sin(4 * Math.PI * p)) / (4 * Math.PI);
const slowDown = (p: number) => 1 - (1 - p) ** 3;
const speedUp = (p: number) => p ** 3;
// Goes a bit too far and comes back
const spring = (p: number) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
const mix = (from: number, to: number, p: number) => from + (to - from) * p;
const between = (a: Box, b: Box, p: number): Box => ({ x: mix(a.x, b.x, p), y: mix(a.y, b.y, p), big: mix(a.big, b.big, p) });
// The same "random" numbers each time, so that the world always looks good
const chance = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

// The logo flies from here to its place on the page
function land({ after, put, night, size }: Stage, from: Box, flies: number) {
  const goal = after();
  const p = smooth(flies);
  if (goal) {
    const box = between(from, goal, p);
    put("new", { ...box, y: box.y - Math.sin(p * Math.PI) * size * 0.3 });
  } else if (night) put("new", from, 0, 1 - slowDown(flies));
  else put("new", { ...from, y: from.y - speedUp(flies) * (from.y + size * 5) });
}

// A small round world with a day side and a night side. It makes half a turn.
function makeWorld(stage: Stage) {
  const { draw, width, height, night, size, sharp, before, put, cut } = stage;
  const round = Math.min(height * 0.42, width * 0.95);
  const tall = round * 0.36;
  const far = round + tall + size * 1.35;
  const cy = height * 1.03; // under the edge, so nobody sees where day and night meet below
  const cx = width / 2;
  const wide = Math.hypot(width, height) * 1.3;
  const goal: Box = { x: cx, y: cy - far, big: size };
  const turns = night ? -1 : 1;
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

  function drawWorld(to: CanvasRenderingContext2D, now: number) {
    for (const house of houses) {
      const dusk = house.side === (night ? 1 : 0);
      to.save();
      to.rotate(house.at + house.side * Math.PI);
      // They bend a bit with the speed, and stretch when the world stops
      const up = house.high * spring(part(now, 60 + (house.n % 22) * 9, 440 + (house.n % 22) * 9)) * (1 + 0.16 * Math.sin(part(now, STANDS - 120, STANDS + 200) * Math.PI));
      const top = -round - up;
      const w = house.wide;
      to.fillStyle = dusk ? ["#17181c", "#0c0d10"][house.n % 2] : ["#c3c8d1", "#abb0bb"][house.n % 2];
      to.beginPath();
      if (!dusk) to.roundRect(-w / 2, top, w, up + 12, [w * [0.15, 0.5, 0.35, 0.15][house.kind], w * [0.15, 0.5, 0, 0.15][house.kind], 0, 0]);
      else if (house.kind < 2) to.rect(-w / 2, top, w, up + 12);
      else {
        to.rect(-w / 2, top + w * 0.3, w, up);
        to.rect(-w * 0.32, top + w * 0.14, w * 0.64, up);
        to.rect(-w * 0.16, top, w * 0.32, up);
        if (house.kind === 3) to.rect(-w * 0.025, top - w * 0.4, w * 0.05, w * 0.5);
      }
      to.fill();
      to.fillStyle = dusk ? "#f4f1e6" : "#ffffff";
      const p = w * 0.13;
      for (let row = 0, line = top + w * 0.46; line < -round - p; row++, line += p * 2.1) {
        if (!dusk) {
          to.globalAlpha = 0.5;
          to.fillRect(-w * 0.32, line, w * 0.64, p * 0.36);
          to.globalAlpha = 1;
        } else for (let i = 0; i < 3; i++) if (chance(house.n * 13 + row * 7 + i) < 0.3) to.fillRect(-w * 0.32 + i * w * 0.25, line, p, p * 1.2);
      }
      to.restore();
    }
    // The ground, half and half
    for (const side of [0, 1]) {
      to.fillStyle = side === (night ? 1 : 0) ? "#060709" : "#9a9fab";
      to.beginPath();
      to.arc(0, 0, round, side * Math.PI + Math.PI - 0.004, side * Math.PI + 2 * Math.PI + 0.004);
      to.fill();
    }
  }
  const reach = round + tall * 1.5;
  let picture: HTMLCanvasElement | undefined;
  function takePicture(now: number) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.ceil(reach * 2 * sharp);
    const to = canvas.getContext("2d")!;
    to.scale(canvas.width / reach / 2, canvas.height / reach / 2);
    to.translate(reach, reach);
    drawWorld(to, now);
    return canvas;
  }

  return (now: number) => {
    const comes = slowDown(part(now, 0, 380));
    const goes = part(now, STANDS + 60, LENGTH);
    const turned = turnAround(part(now, TURNS, STANDS));
    const angle = turns * Math.PI * (turned + 0.018 * Math.sin(part(now, STANDS - 40, STANDS + 260) * Math.PI));
    const visible = Math.min(comes * 1.6, 1) * (1 - smooth(part(now, STANDS + 60, LENGTH - 170)));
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
    // While it turns, the world is one picture. That is quick to draw, so the turn is smooth.
    if (now > GROWN && now < STANDS - 120) {
      picture ??= takePicture(now);
      draw.drawImage(picture, -reach, -reach, reach * 2, reach * 2);
    } else drawWorld(draw, now);
    draw.restore();

    // It meets the line, and then it goes along with it for a moment. So people see each piece change.
    const sway = -turns * Math.sin(2 * Math.PI * turned);
    const above: Box = { x: goal.x + sway * size * 0.6, y: goal.y + Math.sin(turned * Math.PI) * size * 0.2, big: size };
    const start = before ?? { ...goal, y: -size * 2 };
    if (goes > 0) land(stage, goal, part(now, STANDS + 60, LENGTH - 40));
    else put("new", above, sway * 7, now < TURNS ? 0 : 1);
    if (now < TURNS) put("old", between(start, goal, smooth(part(now, 0, FLIES))));
    else put("old", above, sway * 7, now < STANDS ? 1 : 0);
    cut(now < TURNS || now >= STANDS ? null : { x: cx, y: cy, angle });
  };
}

const LOGO = `<path class="string" d="M150 252v11m-7 0h14l-7-11zM150 263c-14 60 22 100-8 217" /><circle class="disc" cx="150" cy="130" r="122" /><g class="logo" transform="translate(72 48) scale(1.34)"><use class="outline" href="#logo-outline" /><use class="back" href="#logo-back" /><use class="front" href="#logo-front" /><use class="eyes" href="#logo-eyes" /></g>`;

// Shows the film and calls change when the page is hidden behind it. A click ends it at once.
export function showWorld(night: boolean, change: () => void, done: () => void) {
  // On a phone the film also fills the place behind the bar at the bottom, which is not a part of innerHeight
  const phone = matchMedia("(pointer: coarse)").matches;
  const width = innerWidth, height = phone ? Math.min(innerHeight + 130, Math.max(innerHeight, screen.height)) : innerHeight;
  // On a very large screen, it is a little less sharp, and smooth
  const sharp = Math.max(1, Math.min(devicePixelRatio, 2, Math.sqrt(5e6 / (width * height))));
  const root = document.documentElement;
  const scene = document.createElement("div");
  scene.className = "scene";
  scene.setAttribute("aria-hidden", "true");
  scene.innerHTML = `<canvas width="${Math.round(width * sharp)}" height="${Math.round(height * sharp)}" style="width: ${width}px; height: ${height}px"></canvas><div class="${night ? "day" : "night"}"><svg viewBox="0 0 300 480">${LOGO}</svg></div><div class="${night ? "night" : "day"}"><svg viewBox="0 0 300 480">${LOGO}</svg></div>`;
  const draw = scene.querySelector("canvas")!.getContext("2d")!;
  draw.scale(sharp, sharp);
  const [old, next] = scene.querySelectorAll("svg");
  old.style.opacity = next.style.opacity = "0";

  // Where the logo of the page is, if somebody sees it
  function look(): Box | null {
    const box = document.querySelector("#top .signal .disc")?.getBoundingClientRect();
    if (!box || box.bottom < -box.height / 2 || box.top > height + box.height / 2) return null;
    return { x: box.left + box.width / 2, y: box.top + box.height / 2, big: box.width / 2 / (124.5 / 122) };
  }
  let real = false;
  const size = Math.min(width * 0.19, height * 0.17), seen = look();
  // A browser draws each logo once, and then it only moves that picture. So it has the largest size that it gets
  // in the film, because a small picture isn't sharp when it grows.
  const full = Math.max(size, seen?.big ?? 0) / 122;
  for (const badge of [old, next]) {
    badge.style.width = `${300 * full}px`;
    badge.style.height = `${480 * full}px`;
  }
  const stage: Stage = {
    draw, width, height, night, sharp, size, before: seen, after: () => (real ? look() : null),
    put(which, { x, y, big }, turn = 0, visible = 1) {
      const badge = which === "old" ? old : next;
      const scale = big / 122 / full;
      badge.style.opacity = String(visible);
      // It turns around the middle of the disc
      badge.style.transform = `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${scale}) translate(${-150 * full}px, ${-130 * full}px)`;
    },
    cut(line) {
      const far = 2 * (width + height);
      for (const [badge, side] of [[old, 1], [next, -1]] as const) {
        const half = badge.parentElement!;
        if (!line) { half.style.clipPath = ""; continue; }
        // The line, and a large half of the window next to it
        const [ax, ay] = [Math.cos(line.angle) * far, Math.sin(line.angle) * far];
        const [ux, uy] = [ay * side, -ax * side];
        const corners = [[-ax, -ay], [ax, ay], [ax + ux, ay + uy], [-ax + ux, -ay + uy]];
        half.style.clipPath = `polygon(${corners.map(([x, y]) => `${line.x + x}px ${line.y + y}px`).join(", ")})`;
      }
    },
  };
  const paint = makeWorld(stage);
  // On a phone the film lies where you are on the page, and it never makes the page longer
  function cover() {
    if (!phone) return;
    scene.style.top = `${scrollY}px`;
    scene.style.height = "0";
    scene.style.height = `${Math.min(height, root.scrollHeight - scrollY)}px`;
  }
  cover();
  scene.style.setProperty("--sky", night ? "#ffffff" : "#0a0b0d");
  document.body.append(scene);
  // Nobody can scroll the page away under the film
  const stay = (event: Event) => event.preventDefault();
  scene.addEventListener("touchmove", stay, { passive: false });
  scene.addEventListener("wheel", stay, { passive: false });
  const stayKeys = (event: KeyboardEvent) => {
    if ([" ", "ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key)) event.preventDefault();
  };
  addEventListener("keydown", stayKeys);
  let changed = false, now = 0, before = 0;
  function changePage() {
    changed = true;
    root.classList.add("behind-scene");
    scene.style.pointerEvents = "none"; // the change looks for the text that you read, under the film
    change();
    scene.style.pointerEvents = "";
    cover(); // the change moves the page a little
    real = Boolean(look());
    root.classList.toggle("logo-comes", real);
  }
  // When the change takes a moment, the film waits for it. It never jumps.
  let frame = requestAnimationFrame(function step(time) {
    now += before ? Math.min(time - before, 34) : 0;
    before = time;
    if (now >= CHANGE && !changed) changePage();
    if (now >= LENGTH) return end();
    paint(now);
    if (now > (TURNS + STANDS) / 2) scene.style.setProperty("--sky", night ? "#0a0b0d" : "#ffffff");
    if (stage.before && !changed) root.classList.add("logo-comes");
    // The desk draws its new look once, and then it waits until somebody can see it
    root.classList.toggle("covered", now > CHANGE + 60 && now < STANDS);
    frame = requestAnimationFrame(step);
  });
  function end() {
    cancelAnimationFrame(frame);
    if (!changed) changePage();
    root.classList.remove("behind-scene", "logo-comes", "covered");
    root.classList.add("lit"); // the lamp of the page is on already
    removeEventListener("keydown", stayKeys);
    scene.remove();
    done();
  }
  // The click counts on the page behind it
  scene.addEventListener("click", ({ clientX, clientY }) => {
    end();
    document.elementFromPoint(clientX, clientY)?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
  });
}
