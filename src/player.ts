import { find } from "./dom";

// Free recordings (CC0) from Wikimedia Commons, see the README. How many seconds they are long
const seconds: Record<number, number> = { 100: 79, 101: 74, 102: 59 };
const reciter = "Aaqib Azeez";
const names = ["100: Al-'Adiyat", "101: Al-Qari'ah", "102: At-Takathur"];
// Which recording belongs to which name
const files = [100, 101, 102];

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

// Lesson 44 of the Raylib course: an app that plays the Quran
export function startPlayer(app: HTMLElement, note: HTMLElement) {
  const credit = note.innerHTML;
  const audio = find<HTMLAudioElement>("audio", app);
  const slider = find<HTMLInputElement>("input", app);
  const play = find<HTMLButtonElement>(".play", app);
  const back = find<HTMLButtonElement>(".back", app);
  const next = find<HTMLButtonElement>(".next", app);
  const mode = find<HTMLButtonElement>(".mode", app);
  let current = 1; // Like in the lesson
  let isPlaying = false;

  function showPlace(place: number) {
    const length = seconds[files[current]];
    slider.value = String(place);
    slider.style.setProperty("--filled", `${Math.min(place / length, 1) * 100}%`);
    slider.setAttribute("aria-valuetext", `${clock(place)} of ${clock(length)}`);
    find(".played", app).textContent = clock(place);
  }

  function showButton() {
    play.classList.toggle("playing", isPlaying);
    play.setAttribute("aria-label", isPlaying ? "Pause" : "Play");
  }

  function start() {
    isPlaying = true;
    showButton();
    audio.play().catch(({ name }: Error) => {
      if (name === "AbortError") return; // Paused before it started
      pause();
      note.textContent = "The sound can't be loaded right now. Please try again later.";
    });
  }

  function pause() {
    isPlaying = false;
    audio.pause();
    showButton();
  }

  function open(surah: number) {
    current = surah;
    audio.src = `/audio/quran-${files[surah]}.mp3`;
    slider.max = String(seconds[files[surah]]);
    find(".surah", app).textContent = names[surah];
    find(".length", app).textContent = clock(seconds[files[surah]]);
    note.innerHTML = credit;
    back.disabled = surah === 0;
    next.disabled = surah === names.length - 1;
    showPlace(0);
    if ("mediaSession" in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: names[surah], artist: reciter });
    if (isPlaying) start();
  }

  play.addEventListener("click", () => (isPlaying ? pause() : start()));
  back.addEventListener("click", () => open(current - 1));
  next.addEventListener("click", () => open(current + 1));
  slider.addEventListener("input", () => {
    audio.currentTime = Number(slider.value);
    showPlace(Number(slider.value));
  });
  mode.addEventListener("click", () => {
    const isLight = app.dataset.mode === "dark";
    app.dataset.mode = isLight ? "light" : "dark";
    mode.setAttribute("aria-pressed", String(isLight));
  });
  audio.addEventListener("timeupdate", () => showPlace(audio.currentTime));
  // Also when the phone pauses it, for example for a call
  audio.addEventListener("pause", () => {
    if (!audio.ended && isPlaying) pause();
  });
  audio.addEventListener("ended", () => {
    pause();
    audio.currentTime = 0;
  });
  open(current);
  showButton();
  return { pause };
}
