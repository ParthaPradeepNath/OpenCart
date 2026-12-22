const REVEAL_MS = 800;
const REVEAL_CLASS = "is-scrolling";
const INSTALLED = "__opencartScrollbarReveal";

const timers = new WeakMap<Element, number>();

function reveal(target: Element) {
  target.classList.add(REVEAL_CLASS);
  const current = timers.get(target);
  if (current) window.clearTimeout(current);
  timers.set(
    target,
    window.setTimeout(() => {
      target.classList.remove(REVEAL_CLASS);
      timers.delete(target);
    }, REVEAL_MS)
  );
}

export function installScrollbarReveal() {
  const global = window as Window & { [INSTALLED]?: boolean };
  if (global[INSTALLED]) return;
  global[INSTALLED] = true;

  document.addEventListener(
    "scroll",
    (event) =>
      reveal(
        event.target instanceof HTMLElement
          ? event.target
          : document.documentElement
      ),
    { capture: true, passive: true }
  );
}
