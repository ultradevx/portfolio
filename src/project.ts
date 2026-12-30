import "./page";
import "./project.css";

// Two pictures of the same place. The line between them follows the slider
for (const slider of document.querySelectorAll<HTMLInputElement>(".both input")) {
  const move = () => slider.parentElement!.style.setProperty("--at", String(slider.valueAsNumber / 100));
  slider.addEventListener("input", move);
  // The browser keeps the position when you come back to the page
  move();
}
