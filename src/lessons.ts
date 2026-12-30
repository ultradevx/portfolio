import { find, onChoose } from "./dom";
import { startPlayer } from "./player";

// Real lessons of my courses, to try on the page
export function startLessons() {
  startLamp();
  const player = startPlayer(find(".quran"), find(".reciter"));
  const picture = find(".demo .picture");
  let showCubes: (() => void) | undefined;

  onChoose(".demo", ({ lesson }) => {
    picture.dataset.lesson = lesson;
    for (const text of document.querySelectorAll<HTMLElement>(".demo > p")) text.hidden = text.dataset.lesson !== lesson;
    if (lesson !== "player") player.pause();
    if (lesson !== "cubes") return;
    if (showCubes) return showCubes();
    // Without WebGL, the picture of the cubes stays
    showCubes = () => {};
    import("./cubes")
      .then(async ({ startCubes }) => {
        showCubes = await startCubes(find<HTMLCanvasElement>(".cube-view"), () => picture.dataset.lesson === "cubes");
        showCubes();
      })
      .catch(() => {});
  });
}

// Lesson 27 of the Raylib course: ten buttons that color a lamp. The lamp starts white,
// like in the lesson, so you see the colors of the picture
function startLamp() {
  const lamp = find(".lamp");
  const buttons = [...lamp.querySelectorAll("button")];
  let shine: ((button: HTMLButtonElement) => void) | undefined;
  for (const button of buttons) {
    button.addEventListener("click", () => {
      lamp.style.setProperty("--light", button.style.getPropertyValue("--color"));
      for (const other of buttons) other.setAttribute("aria-pressed", String(other === button));
      shine?.(button);
    });
  }
  // The light is a shader. Without WebGL, the lamp looks like in the lesson
  const nearby = new IntersectionObserver(([{ isIntersecting }]) => {
    if (!isIntersecting) return;
    nearby.disconnect();
    import("./light")
      .then(async ({ startLight }) => {
        shine = await startLight(lamp, buttons);
      })
      .catch(() => {});
  }, { rootMargin: "400px" });
  nearby.observe(lamp);
}
