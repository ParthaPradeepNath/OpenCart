import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export function ScrollToTop() {
  const { pathname, search, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const jump = () => {
        let target: Element | null = null;
        try {
          target = document.querySelector(hash);
        } catch {
          return true;
        }
        if (!target) return false;
        target.scrollIntoView({ block: "start" });
        return true;
      };
      if (jump()) return;
      const timers = [120, 400, 900].map((delay) =>
        window.setTimeout(jump, delay)
      );
      return () => timers.forEach(clearTimeout);
    }
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, search, hash]);

  return null;
}
