import { useEffect } from "react";
import { Outlet } from "react-router-dom";

import { BrandMark } from "@/components/common/brand";
import { Sidebar } from "@/admin/components/layout/sidebar";
import { Topbar } from "@/admin/components/layout/topbar";
import { isBuyer, useSession } from "@/services/auth-client";

export function FullScreenLoader() {
  return (
    <div className="bg-background grid min-h-screen place-items-center">
      <div className="flex flex-col items-center gap-3">
        <BrandMark size={36} className="animate-pulse" />
        <p className="text-muted-foreground text-[12.5px]">
          Loading your store…
        </p>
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
  if (isBuyer((data.user as { role?: string } | undefined)?.role))
    return <RedirectTo to="/" />;

  return (
    <div className="bg-background flex h-screen overflow-hidden">
      <a
        href="#main"
        className="focus:bg-primary sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-[12px] focus:px-3 focus:py-2 focus:text-[12px] focus:font-medium focus:text-white"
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
