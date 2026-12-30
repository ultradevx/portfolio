export function find<T extends HTMLElement = HTMLElement>(selector: string, inside: ParentNode = document): T {
  const element = inside.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

// The dark look is the classic one, in black and white
export const isClassic = () => document.documentElement.dataset.theme === "dark";

export function onLook(show: () => void) {
  show();
  new MutationObserver(show).observe(document.documentElement, { attributeFilter: ["data-theme"] });
}

// Buttons next to each other, of which one is chosen
export function onChoose(group: string, choose: (data: DOMStringMap) => void) {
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
