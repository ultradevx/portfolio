// What every page needs: the look, the top bar, the videos and the contact part
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/league-spartan/latin-800.css";
import "@fontsource/abril-fatface/latin-400.css";
import "./style.css";
import { find, isClassic, onChoose, onLook, reducedMotion } from "./dom";
import { startMotion } from "./motion";

const root = document.documentElement;
// Phones paint their status bar in this color, so it has to match the top of the page
onLook(() => (find<HTMLMetaElement>("meta[name=theme-color]").content = isClassic() ? "#1a1b1f" : "#ffffff"));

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
  await document.fonts.load(isClassic() ? '800 1em "League Spartan"' : '1em "Abril Fatface"');
  const { left, top, width, height } = switcher.getBoundingClientRect();
  root.style.setProperty("--from", `${left + width / 2}px ${top + height / 2}px`);
  // Only the circle moves now, so it is smooth and every button has its new colors at once
  root.classList.add("changing");
  const transition = document.startViewTransition(change);
  transition.finished.finally(() => root.classList.remove("changing"));
});

startMotion();

// Marks the part of the page you are reading in the top bar
const currentPart = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) {
    const link = document.querySelector(`.bar nav > [href$="#${target.id}"], .bar [data-part="${target.id}"]`);
    link?.setAttribute("aria-current", String(isIntersecting));
  }
}, { rootMargin: "-45% 0px -55%" });
document.querySelectorAll("main section, #contact").forEach((part) => currentPart.observe(part));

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
