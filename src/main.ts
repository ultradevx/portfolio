import "./page";
import { find, onChoose, reducedMotion } from "./dom";
import { startDrawings } from "./drawings";
import type { Step } from "./scenes";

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
  .catch(() => document.documentElement.classList.add("no-3d"));
