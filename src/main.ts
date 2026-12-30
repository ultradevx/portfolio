import "@fontsource-variable/archivo/wdth.css";
import "./style.css";
import { find, reducedMotion } from "./dom";
import { startDrawings } from "./drawings";
import { startMotion } from "./motion";
import type { Step } from "./scenes";

const root = document.documentElement;
// Phones paint their status bar in this color, so it has to match the top of the page
const colorPhoneBar = () => find<HTMLMetaElement>("meta[name=theme-color]").content = root.dataset.theme === "dark" ? "#0f1118" : "#eaf2fd";
colorPhoneBar();
find("#theme").addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("theme", root.dataset.theme);
  colorPhoneBar();
});

function onChoose(group: string, choose: (data: DOMStringMap) => void) {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>(`${group} .tabs button`)];
  for (const button of buttons) {
    button.addEventListener("click", () => {
      for (const other of buttons) {
        other.setAttribute("aria-pressed", String(other === button));
      }
      choose(button.dataset);
    });
  }
}

// The first time the teapot is on screen it is built step by step, unless you already use it
function buildOnFirstSight(demo: HTMLElement) {
  if (reducedMotion.matches) return;
  let isUsed = false;
  for (const type of ["pointerdown", "keydown"]) demo.addEventListener(type, () => (isUsed = true));
  const steps = demo.querySelectorAll<HTMLButtonElement>(".tabs button");
  const onScreen = new IntersectionObserver(([{ isIntersecting }]) => {
    if (!isIntersecting) return;
    onScreen.disconnect();
    steps.forEach((step, place) => setTimeout(() => isUsed || step.click(), place * 1300));
  }, { threshold: 0.6 });
  onScreen.observe(demo);
}

startDrawings();
startMotion();

// Marks the part of the page you are reading in the top bar
const currentPart = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    const link = document.querySelector(`.bar nav > [href="#${target.id}"], .bar [data-part="${target.id}"]`);
    link?.setAttribute("aria-current", String(isIntersecting));
  }
}, { rootMargin: "-45% 0px -55%" });
document.querySelectorAll("main section, #contact").forEach((part) => currentPart.observe(part));

// The Experience menu in the top bar closes after a choice, on Escape and on a click outside
const menu = find(".menu");
const opener = find<HTMLButtonElement>(".menu button");
const openMenu = (isOpen: boolean) => opener.setAttribute("aria-expanded", String(isOpen));
opener.addEventListener("click", () => openMenu(opener.getAttribute("aria-expanded") === "false"));
menu.addEventListener("click", ({ target }) => (target as Element).closest("a") && openMenu(false));
menu.addEventListener("keydown", ({ key }) => {
  if (key !== "Escape") return;
  openMenu(false);
  opener.focus();
});
for (const type of ["pointerdown", "focusin"]) {
  addEventListener(type, ({ target }) => menu.contains(target as Node) || openMenu(false));
}

const shot = find<HTMLImageElement>("#shot");
let chosen = 0;
onChoose(".gallery", async ({ image, alt }) => {
  const choice = ++chosen;
  const next = new Image();
  next.src = `${import.meta.env.BASE_URL}images/lendloop-${image}.jpg`;
  await next.decode().catch(() => {});
  if (choice !== chosen) return;
  shot.src = next.src;
  shot.alt = alt ?? "";
});

// The game video plays by itself while it is on screen, like a GIF. It only gets
// buttons when it can't do that, because drawing them makes scrolling stop
const film = find<HTMLVideoElement>(".project video");
if (reducedMotion.matches) {
  film.controls = true;
} else {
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

// The page works without 3D, so a browser without WebGL only loses the pictures
import("./scenes")
  .then(async ({ startDesk, startTeapot }) => {
    await startDesk(find<HTMLCanvasElement>("#desk"), find("#desk-spot"));
    const showStep = await startTeapot(
      find<HTMLCanvasElement>("#teapot"),
      find<HTMLInputElement>("#detail"),
      find<HTMLOutputElement>("#triangles"),
    );
    onChoose(".demo", ({ step }) => showStep(step as Step));
    buildOnFirstSight(find(".demo"));
  })
  .catch(() => root.classList.add("no-3d"));
