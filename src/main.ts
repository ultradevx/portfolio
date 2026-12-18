import "@fontsource-variable/archivo/wdth.css";
import "./style.css";
import { find } from "./dom";
import type { Step } from "./scenes";

const root = document.documentElement;
find("#theme").addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("theme", root.dataset.theme);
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

const shot = find<HTMLImageElement>("#shot");
onChoose(".gallery", ({ image, alt }) => {
  shot.src = `/images/lendloop-${image}.jpg`;
  shot.alt = alt ?? "";
});

const copy = find<HTMLButtonElement>("#copy");
copy.addEventListener("click", async () => {
  await navigator.clipboard.writeText("muhamedxalid1@gmail.com");
  copy.textContent = "Copied";
  setTimeout(() => (copy.textContent = "Copy"), 2000);
});

// The page works without 3D, so a browser without WebGL only loses the pictures
import("./scenes")
  .then(({ startDesk, startTeapot }) => {
    const showStep = startTeapot(
      find<HTMLCanvasElement>("#teapot"),
      find<HTMLInputElement>("#detail"),
      find<HTMLOutputElement>("#triangles"),
    );
    onChoose(".demo", ({ step }) => showStep(step as Step));
    return startDesk(find<HTMLCanvasElement>("#desk"), find("#desk-spot"));
  })
  .catch(() => root.classList.add("no-3d"));
