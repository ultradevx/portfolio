import { reducedMotion } from "./dom";

const PARTS = ".section > h2, .korek > *, .jobs > li, .contact > *, .project, .more > li, .teaching > *, .skills > li, .part";

function onFirstSight(parts: Iterable<Element>, show: (part: HTMLElement) => void) {
  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      show(target as HTMLElement);
    }
  }, { rootMargin: "0px 0px -8%" });
  for (const part of parts) observer.observe(part);
}

// Parts below the first screen fade in when you reach them
export function startMotion() {
  if (reducedMotion.matches) return;
  const below = [...document.querySelectorAll(PARTS)].filter((part) => part.getBoundingClientRect().top > innerHeight);
  for (const part of below) part.classList.add("rise", "unseen");
  onFirstSight(below, showReached);
}

// A jump down the page can pass parts without showing them, so everything above shows as well
export function showReached() {
  for (const part of document.querySelectorAll(".unseen")) {
    if (part.getBoundingClientRect().top < innerHeight) part.classList.remove("unseen");
  }
}
