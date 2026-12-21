import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { isBuyer, useSession } from "@/lib/auth-client";
import { BrandMark } from "@/components/brand";

export function FullScreenLoader() {
  return (
    <div className="grid min-h-screen place-items-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <BrandMark size={36} className="animate-pulse" />
        <p className="text-[12.5px] text-muted-foreground">Loading your store…</p>
      </div>
    </div>
  );
}

function RedirectTo({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);
  return <FullScreenLoader />;
}

export function AppShell() {
  const { data, isPending } = useSession();

  if (isPending) return <FullScreenLoader />;
  if (!data?.session) return <RedirectTo to="/login" />;
  if (isBuyer((data.user as { role?: string } | undefined)?.role)) return <RedirectTo to="/" />;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-[12px] focus:font-medium focus:text-white"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="main" className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
