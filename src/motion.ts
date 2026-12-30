import { reducedMotion } from "./dom";

const PARTS = ".section > h2, .korek > *, .jobs > li, .project, .more > li, .teaching > *, .skills > li, .part";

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

// Parts below the first screen fade in when you reach them, and the light at the end turns on
export function startMotion() {
  if (reducedMotion.matches) return;
  const below = [...document.querySelectorAll(PARTS)].filter((part) => part.getBoundingClientRect().top > innerHeight);
  for (const part of below) part.classList.add("rise", "unseen");
  // A jump down the page can pass parts without showing them, so everything above shows as well
  onFirstSight(below, (part) => {
    for (const reached of below.slice(0, below.indexOf(part) + 1)) reached.classList.remove("unseen");
  });
  const lamps = document.querySelectorAll("#contact .signal");
  for (const lamp of lamps) lamp.classList.add("waits");
  onFirstSight(lamps, (lamp) => lamp.classList.remove("waits"));
}
