import { reducedMotion } from "./dom";

const PARTS = ".section > h2, .jobs > li, .project, .more-title, .more > li, .teaching, .skills > li, .contact";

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

function countUp(number: HTMLElement) {
  const digits = number.innerText.match(/^[\d.]+/)![0];
  const rest = number.innerText.slice(digits.length);
  const decimals = digits.split(".")[1]?.length ?? 0;
  const started = performance.now();
  const step = (now: number) => {
    const progress = Math.min((now - started) / 1200, 1);
    const slowingDown = 1 - (1 - progress) ** 3;
    number.innerText = (Number(digits) * slowingDown).toFixed(decimals) + rest;
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// Parts below the first screen fade in when you reach them, and the Korek numbers count up
export function startMotion() {
  if (reducedMotion.matches) return;
  const below = [...document.querySelectorAll(PARTS)].filter((part) => part.getBoundingClientRect().top > innerHeight);
  for (const part of below) part.classList.add("rise", "unseen");
  // A jump down the page can pass parts without showing them, so everything above shows as well
  onFirstSight(below, (part) => {
    for (const reached of below.slice(0, below.indexOf(part) + 1)) reached.classList.remove("unseen");
  });
  onFirstSight(document.querySelectorAll(".numbers strong"), countUp);
}
