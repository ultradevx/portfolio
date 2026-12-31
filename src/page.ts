// What every page needs: the look, the top bar, the videos and the contact part
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/league-spartan/latin-800.css";
import "@fontsource/bevan/latin-400.css";
import "./style.css";
import { find, isClassic, onChoose, onLook, reducedMotion } from "./dom";
import { showReached, startMotion } from "./motion";
import { play } from "./scene";

const root = document.documentElement;
// Phones paint their status bar in this color, so it has to match the top of the page
onLook(() => (find<HTMLMetaElement>("meta[name=theme-color]").content = isClassic() ? "#0a0b0d" : "#ffffff"));

// Changes the page with an animation from style.css
let latest: ViewTransition | undefined;
function animateChange(name: "changing" | "going", change: () => void) {
  root.classList.remove("changing", "going");
  root.classList.add(name);
  const transition = (latest = document.startViewTransition(change));
  transition.ready.catch(() => {});
  transition.finished.finally(() => {
    if (transition !== latest) return;
    root.classList.remove(name);
    latest = undefined;
  });
}
// While it runs, a click reaches no button. So it ends the animation, and then it counts.
addEventListener("click", async ({ target, clientX, clientY }) => {
  if (!latest || target !== root) return;
  latest.skipTransition();
  await latest.finished;
  const click = new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 });
  document.elementFromPoint(clientX, clientY)?.dispatchEvent(click);
});

let playing = false;
// The other look opens from the button. A browser that can't do that only changes it.
const switcher = find("#theme");
onLook(() => switcher.setAttribute("aria-label", isClassic() ? "Modern look" : "Classic look"));
switcher.addEventListener("click", async () => {
  const change = () => {
    // The headings of the two looks are not equally high, so what you read has to stay in its place
    const reading = document.elementFromPoint(innerWidth / 2, innerHeight / 2)!;
    const { top } = reading.getBoundingClientRect();
    root.dataset.theme = isClassic() ? "light" : "dark";
    localStorage.setItem("theme", root.dataset.theme);
    if (scrollY) scrollBy({ top: reading.getBoundingClientRect().top - top, behavior: "instant" });
  };
  if (reducedMotion.matches || !document.startViewTransition) return change();
  // The page must not wait for the headings of the other look while it changes
  await document.fonts.load(isClassic() ? '800 1em "League Spartan"' : '1em Bevan');
  if (idea === "scene") return playing || (playing = true, play(!isClassic(), change, () => (playing = false)));
  root.dataset.switch = idea;
  const rises = !isClassic();
  animateChange("changing", change);
  if (idea !== "city") return;
  await latest?.ready;
  const high = Math.min(innerHeight * 0.4, 340);
  const down = skyline(innerHeight + 2, high);
  const up = skyline(-high - 2, high);
  root.animate({ clipPath: rises ? [down, up] : [up, down] }, {
    duration: 1300, easing: "cubic-bezier(0.45, 0, 0.35, 1)", fill: "both",
    pseudoElement: rises ? "::view-transition-new(root)" : "::view-transition-old(root)",
  });
});

// The shape of a page that ends in a row of houses at the top. top is where the highest one would begin.
function skyline(top: number, high: number) {
  // Each house has a width, a height and a kind: flat, with steps like in the thirties, or with a needle
  const houses: [number, number, string][] = [[74, 0.3, "flat"], [58, 0.52, "steps"], [92, 0.24, "flat"], [66, 0.7, "needle"], [84, 0.38, "flat"], [54, 0.6, "steps"], [100, 0.2, "flat"], [70, 0.46, "flat"], [62, 0.86, "needle"], [88, 0.34, "steps"]];
  const points: [number, number][] = [];
  for (let x = -20, i = 0; x < innerWidth; i++) {
    const [wide, part, kind] = houses[i % houses.length];
    const y = top + high * (1 - part);
    const step = high * 0.09;
    if (kind === "flat") points.push([x, y], [x + wide, y]);
    else {
      points.push([x, y + step * 2], [x + wide * 0.16, y + step * 2], [x + wide * 0.16, y + step], [x + wide * 0.32, y + step], [x + wide * 0.32, y]);
      if (kind === "needle") points.push([x + wide * 0.46, y], [x + wide * 0.49, y - high * 0.14], [x + wide * 0.51, y - high * 0.14], [x + wide * 0.54, y]);
      points.push([x + wide * 0.68, y], [x + wide * 0.68, y + step], [x + wide * 0.84, y + step], [x + wide * 0.84, y + step * 2], [x + wide, y + step * 2]);
    }
    x += wide;
  }
  const bottom = innerHeight + high * 3;
  points.push([innerWidth + 200, bottom], [-20, bottom]);
  return `polygon(${points.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(", ")})`;
}

// Only for choosing: each button changes the look in its own way
let idea = "scene";
const ideas = document.createElement("div");
ideas.className = "ideas";
for (const name of ["scene", "city", "film"]) {
  const button = document.createElement("button");
  button.textContent = `${{ scene: "New", city: "City", film: "Film" }[name]}`;
  button.onclick = () => { idea = name; switcher.click(); };
  ideas.append(button);
}
document.body.append(ideas);

startMotion();

// A line in the top bar shows which part of the page you are reading. It moves to the next one.
const nav = find(".bar nav");
const line = document.createElement("span");
line.className = "here";
nav.append(line);
function moveLine() {
  const link = nav.querySelector<HTMLElement>('[aria-current="true"]');
  line.style.scale = `${link?.offsetWidth ?? 0} 1`;
  if (!link) return;
  const box = link.getBoundingClientRect();
  const around = nav.getBoundingClientRect();
  line.style.translate = `${box.left - around.left}px ${box.bottom - around.top}px`;
}
const currentPart = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    const link = nav.querySelector(`:scope > [href$="#${target.id}"], [data-part="${target.id}"]`);
    link?.setAttribute("aria-current", String(isIntersecting));
  }
  moveLine();
}, { rootMargin: "-45% 0px -55%" });
document.querySelectorAll("main section, #contact").forEach((part) => currentPart.observe(part));
new ResizeObserver(moveLine).observe(nav);

// A link in the top bar goes straight to its part, without rushing past everything between.
// With the keyboard it stays a normal jump, so the next Tab goes on from there.
find(".bar").addEventListener("click", (event) => {
  const link = (event.target as Element).closest<HTMLAnchorElement>("a[href*='#']");
  if (!link || !event.detail || event.metaKey || event.ctrlKey || event.shiftKey || link.pathname !== location.pathname) return;
  const part = document.querySelector<HTMLElement>(link.hash);
  if (!part || reducedMotion.matches || !document.startViewTransition) return;
  event.preventDefault();
  const way = Math.sign(part.getBoundingClientRect().top - parseFloat(getComputedStyle(root).scrollPaddingTop));
  root.style.setProperty("--way", String(way));
  animateChange("going", () => {
    if (location.hash !== link.hash) history.pushState(null, "", link.hash);
    part.scrollIntoView({ behavior: "instant" });
    showReached();
  });
});

// The menus in the top bar close after a choice, on Escape and on a click outside
for (const menu of document.querySelectorAll<HTMLElement>(".menu")) {
  const opener = find<HTMLButtonElement>("button", menu);
  const open = (isOpen: boolean) => opener.setAttribute("aria-expanded", String(isOpen));
  opener.addEventListener("click", () => open(opener.getAttribute("aria-expanded") === "false"));
  menu.addEventListener("click", ({ target }) => (target as Element).closest("a") && open(false));
  menu.addEventListener("keydown", ({ key }) => {
    if (key !== "Escape") return;
    open(false);
    opener.focus();
  });
  for (const type of ["pointerdown", "focusin"]) {
    addEventListener(type, ({ target }) => menu.contains(target as Node) || open(false));
  }
}

// The buttons below a picture show other pictures in its place
for (const shot of document.querySelectorAll<HTMLImageElement>(".gallery > img")) {
  let chosen = 0;
  onChoose(".gallery", async ({ image, alt }) => {
    const choice = ++chosen;
    const next = new Image();
    next.src = `${import.meta.env.BASE_URL}images/${image}.jpg`;
    await next.decode().catch(() => {});
    if (choice !== chosen) return;
    shot.src = next.src;
    shot.alt = alt ?? "";
  });
}

// The game video plays by itself while it is on screen, like a GIF. It only gets
// buttons when it can't do that, because drawing them makes scrolling stop
for (const film of document.querySelectorAll<HTMLVideoElement>("video")) {
  if (reducedMotion.matches) {
    film.controls = true;
    continue;
  }
  const onScreen = new IntersectionObserver(([{ isIntersecting }]) => {
    if (!isIntersecting) return film.pause();
    film.play().catch((error: Error) => (film.controls ||= error.name === "NotAllowedError"));
  }, { threshold: 0.4 });
  onScreen.observe(film);
}

const copy = find<HTMLButtonElement>("#copy");
copy.addEventListener("click", async () => {
  await navigator.clipboard.writeText("muhamedxalid1@gmail.com");
  copy.textContent = "Copied";
  setTimeout(() => (copy.textContent = "Copy"), 2000);
});
