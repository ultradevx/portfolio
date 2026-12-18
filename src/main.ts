import "@fontsource-variable/archivo/wdth.css";
import "./style.css";
import { find } from "./dom";

const root = document.documentElement;
find("#theme").addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("theme", root.dataset.theme);
});

const shot = find<HTMLImageElement>("#shot");
const tabs = [...document.querySelectorAll<HTMLButtonElement>(".tabs button")];
for (const tab of tabs) {
  tab.addEventListener("click", () => {
    shot.src = `/images/lendloop-${tab.dataset.image}.jpg`;
    shot.alt = tab.dataset.alt ?? "";
    for (const other of tabs) {
      other.setAttribute("aria-pressed", String(other === tab));
    }
  });
}

const copy = find<HTMLButtonElement>("#copy");
copy.addEventListener("click", async () => {
  await navigator.clipboard.writeText("muhamedxalid1@gmail.com");
  copy.textContent = "Copied";
  setTimeout(() => (copy.textContent = "Copy"), 2000);
});

// The page works without 3D, so a browser without WebGL only loses the pictures
import("./scenes")
  .then(({ startDesk, startSphere }) => {
    startSphere(
      find<HTMLCanvasElement>("#sphere"),
      find<HTMLInputElement>("#detail"),
      find<HTMLOutputElement>("#triangles"),
    );
    return startDesk(find<HTMLCanvasElement>("#desk"), find("#desk-spot"));
  })
  .catch(() => root.classList.add("no-3d"));
