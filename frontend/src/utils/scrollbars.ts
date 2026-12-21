const IDLE_MS = 900;
const SCROLL_KEYS = new Set([
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  "Home",
  "End",
  " ",
]);

let idleTimer: number | undefined;
let started = false;

function revealScrollbars() {
  const root = document.documentElement;
  root.classList.add("is-scrolling");
  window.clearTimeout(idleTimer);
  idleTimer = window.setTimeout(
    () => root.classList.remove("is-scrolling"),
    IDLE_MS
  );
}

export function watchScrollbars() {
  if (started || typeof window === "undefined") return;
  started = true;

  window.addEventListener("scroll", revealScrollbars, {
    capture: true,
    passive: true,
  });
  window.addEventListener("wheel", revealScrollbars, { passive: true });
  window.addEventListener("touchmove", revealScrollbars, { passive: true });
  window.addEventListener("keydown", (event) => {
    if (SCROLL_KEYS.has(event.key)) revealScrollbars();
  });
}
