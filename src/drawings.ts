import { reducedMotion } from "./dom";

const LOOP = 9;
const FADE = 0.3;

// data-from and data-to are the seconds at which a part of a drawing comes and goes
function play(part: SVGElement) {
  const from = Number(part.dataset.from) / LOOP;
  const to = Number(part.dataset.to ?? LOOP - FADE) / LOOP;
  const isLine = part.classList.contains("draw");
  const hidden = isLine ? { strokeDashoffset: 1, opacity: 0 } : { opacity: 0 };
  const shown = isLine ? { strokeDashoffset: 0, opacity: 1 } : { opacity: 1 };
  part.animate(
    [
      { ...hidden, offset: 0 },
      { ...hidden, offset: from },
      { ...shown, offset: from + FADE / LOOP },
      { ...shown, offset: to },
      { ...hidden, offset: Math.min(to + FADE / LOOP, 1) },
      { ...hidden, offset: 1 },
    ],
    { duration: LOOP * 1000, iterations: Infinity },
  );
}

// One of the parts I built is always open, because its drawing fills the place next to the list
function keepOneOpen() {
  for (const summary of document.querySelectorAll<HTMLElement>(".show summary")) {
    summary.addEventListener("click", (event) => {
      if ((summary.parentElement as HTMLDetailsElement).open) event.preventDefault();
    });
  }
}

export function startDrawings() {
  keepOneOpen();
  if (reducedMotion.matches) return;
  document.querySelectorAll<SVGElement>(".drawing [data-from]").forEach(play);

  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      for (const animation of target.getAnimations({ subtree: true })) {
        if (isIntersecting) animation.play();
        else animation.pause();
      }
    }
  });
  document.querySelectorAll(".drawing").forEach((drawing) => observer.observe(drawing));
}
