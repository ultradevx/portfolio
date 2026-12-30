import { find, onChoose } from "./dom";

// A real lesson of the Raylib course: ten buttons that color a lamp. The lamp starts white,
// like in the lesson, so you see the colors of the picture
export function startLessons() {
  const lamp = find(".lamp");
  const buttons = [...lamp.querySelectorAll("button")];
  for (const button of buttons) {
    button.addEventListener("click", () => {
      lamp.style.setProperty("--light", button.style.getPropertyValue("--color"));
      for (const other of buttons) other.setAttribute("aria-pressed", String(other === button));
    });
  }

  onChoose(".demo", ({ lesson }) => {
    find(".demo .picture").dataset.lesson = lesson;
    for (const text of document.querySelectorAll<HTMLElement>(".demo > p")) text.hidden = text.dataset.lesson !== lesson;
  });
}
