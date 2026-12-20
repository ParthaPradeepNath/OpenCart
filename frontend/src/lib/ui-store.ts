import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ThemeMode = "light" | "dark" | "system";

type UiState = {
  sidebarCollapsed: boolean;
  mobileSidebarOpen: boolean;
  theme: ThemeMode;
  selectedWidgets: string[];
  toggleSidebar: () => void;
  setMobileSidebar: (open: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleWidget: (id: string) => void;
};

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      theme: "light",
      selectedWidgets: [],
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setMobileSidebar: (open) => set({ mobileSidebarOpen: open }),
      setTheme: (theme) => set({ theme }),
      toggleWidget: (id) =>
        set((state) => ({
          selectedWidgets: state.selectedWidgets.includes(id)
            ? state.selectedWidgets.filter((item) => item !== id)
            : [...state.selectedWidgets, id],
        })),
    }),
    {
      name: "opencart.ui",
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        theme: state.theme,
        selectedWidgets: state.selectedWidgets,
      }),
    },
  ),
);

export function applyTheme(theme: ThemeMode) {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = theme === "dark" || (theme === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", isDark);
  document.documentElement.style.colorScheme = isDark ? "dark" : "light";
}
