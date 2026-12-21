import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ThemeMode = "light" | "dark" | "system";

type UiState = {
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  theme: ThemeMode;
  widgetLayout: string[];
  removedCards: string[];
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileSidebar: (open: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  addWidget: (id: string, index?: number) => void;
  removeWidget: (id: string) => void;
  moveWidget: (fromIndex: number, toIndex: number) => void;
  setWidgetLayout: (ids: string[]) => void;
  removeCard: (id: string) => void;
  restoreCard: (id: string) => void;
};

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      theme: "light",
      widgetLayout: [],
      removedCards: [],
      toggleSidebar: () =>
        set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
      setMobileSidebar: (open) => set({ mobileSidebarOpen: open }),
      setTheme: (theme) => set({ theme }),
      addWidget: (id, index) =>
        set((state) => {
          if (state.widgetLayout.includes(id)) return state;
          const next = [...state.widgetLayout];
          next.splice(
            Math.min(Math.max(index ?? next.length, 0), next.length),
            0,
            id
          );
          return { widgetLayout: next };
        }),
      removeWidget: (id) =>
        set((state) => ({
          widgetLayout: state.widgetLayout.filter((item) => item !== id),
        })),
      moveWidget: (fromIndex, toIndex) =>
        set((state) => {
          const next = [...state.widgetLayout];
          const [moved] = next.splice(fromIndex, 1);
          if (!moved) return state;
          next.splice(Math.min(Math.max(toIndex, 0), next.length), 0, moved);
          return { widgetLayout: next };
        }),
      setWidgetLayout: (ids) => set({ widgetLayout: ids }),
      removeCard: (id) =>
        set((state) =>
          state.removedCards.includes(id)
            ? state
            : { removedCards: [...state.removedCards, id] }
        ),
      restoreCard: (id) =>
        set((state) => ({
          removedCards: state.removedCards.filter((item) => item !== id),
        })),
    }),
    {
      name: "opencart.ui",
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        theme: state.theme,
        widgetLayout: state.widgetLayout,
        removedCards: state.removedCards,
      }),
    }
  )
);

export function applyTheme(theme: ThemeMode) {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = theme === "dark" || (theme === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
}

type TransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => ViewTransition;
};

let activeTransition: ViewTransition | null = null;

export function commitTheme(
  theme: ThemeMode,
  origin?: { x: number; y: number }
) {
  const doc = document as TransitionDocument;
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (!doc.startViewTransition || reduceMotion) {
    applyTheme(theme);
    return;
  }

  activeTransition?.skipTransition();
  const transition = doc.startViewTransition(() => applyTheme(theme));
  activeTransition = transition;

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? 0;
  const radius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  void transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${radius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 450,
          easing: "ease-in-out",
          pseudoElement: "::view-transition-new(root)",
        }
      );
    })
    .catch(() => {});

  void transition.finished.finally(() => {
    if (activeTransition === transition) activeTransition = null;
  });
}
