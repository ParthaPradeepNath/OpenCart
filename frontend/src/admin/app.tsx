import "@/admin/styles/admin.css";

import { AppRoutes } from "./routes/app-routes";
import { installScrollbarReveal } from "./utils/scrollbar-reveal";

installScrollbarReveal();

export function AdminApp() {
  return (
    <div className="admin-shell bg-background text-foreground min-h-screen">
      <AppRoutes />
    </div>
  );
}
