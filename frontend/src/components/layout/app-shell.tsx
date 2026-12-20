import { Outlet, Navigate } from "react-router-dom";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { useSession } from "@/lib/auth-client";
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

export function AppShell() {
  const { data, isPending } = useSession();

  if (isPending) return <FullScreenLoader />;
  if (!data?.session) return <Navigate to="/login" replace />;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
