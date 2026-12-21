import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NotchToaster } from "notch-toast";
import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./app";
import { installScrollbarReveal } from "./lib/scrollbar-reveal";
import { applyTheme, useUiStore } from "./lib/ui-store";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Root() {
  const theme = useUiStore((state) => state.theme);

  useEffect(() => {
    applyTheme(theme);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => applyTheme(theme);
    media.addEventListener("change", handler);
    return () => media.removeEventListener("change", handler);
  }, [theme]);

  return (
    <BrowserRouter basename="/admin">
      <App />
      <NotchToaster position="bottom-center" mode="floating" animation="smooth" />
    </BrowserRouter>
  );
}

applyTheme(useUiStore.getState().theme);
installScrollbarReveal();

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <Root />
    </QueryClientProvider>
  </StrictMode>,
);
