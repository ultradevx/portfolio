// What every page needs: the look, the top bar, the videos and the contact part
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/league-spartan/latin-800.css";
import "@fontsource/bevan/latin-400.css";
import "./style.css";
import { find, isClassic, onChoose, onLook, reducedMotion } from "./dom";
import { showReached, startMotion } from "./motion";
import { cinema, type Film, flight, show, world } from "./films";
import { play } from "./scene";
import { erbil, newroz, oneLine } from "./stories";
import { climb, home, planet } from "./worlds";

const root = document.documentElement;
// Phones paint their status bar in this color, so it has to match the top of the page
onLook(() => (find<HTMLMetaElement>("meta[name=theme-color]").content = isClassic() ? "#0a0b0d" : "#ffffff"));

// Changes the page with an animation from style.css
let latest: ViewTransition | undefined;
function animateChange(name: "going", change: () => void) {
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
  if (playing) return;
  playing = true;
  const done = () => { playing = false; };
  if (idea === "city") play(!isClassic(), change, done);
  else show(FILMS[idea], !isClassic(), change, done);
});

// Only for choosing: each button changes the look in its own way
const FILMS: Record<string, Film> = { world, flight, cinema, erbil, newroz, line: oneLine, home, climb, planet };
let idea = "world";
const ideas = document.createElement("div");
ideas.className = "ideas";
for (const [i, name] of ["world", "home", "climb", "planet"].entries()) {
  const button = document.createElement("button");
  button.textContent = `${i + 1} ${{ world: "World", home: "Home and city", climb: "Climber", planet: "Little planet" }[name]}`;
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
