import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Bell,
  LogOut,
  Moon,
  PanelLeft,
  Search,
  Settings,
  Sun,
  User,
} from "@/components/common/icons";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { type AdminUser, signOut, useSession } from "@/services/auth-client";
import { commitTheme, useUiStore } from "@/stores/ui-store";
import { cn } from "@/utils/cn";

import { CommandPalette } from "./command-palette";

const NOTIFICATIONS = [
  {
    title: "New order #10564",
    body: "2 items · ₹284 · online store",
    time: "4m",
  },
  {
    title: "Low stock: Studio Reference Over-Ear Monitors",
    body: "6 units left, threshold 12",
    time: "22m",
  },
  {
    title: "Refund requested on #10481",
    body: "Customer says the parcel arrived damaged",
    time: "1h",
  },
];

export function Topbar() {
  const { data } = useSession();
  const user = data?.user as AdminUser | undefined;
  const navigate = useNavigate();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const { theme, setTheme, toggleSidebar, setMobileSidebar } = useUiStore();
  const isDark =
    theme === "dark" ||
    (theme === "system" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const toggleTheme = (event: React.MouseEvent<HTMLButtonElement>) => {
    const next = isDark ? "light" : "dark";
    setTheme(next);
    commitTheme(next, { x: event.clientX, y: event.clientY });
  };

  const logout = async () => {
    await signOut();
    window.location.assign("/login");
  };

  return (
    <header className="bg-background/70 sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 px-4 backdrop-blur-xl md:px-6">
      <Button
        variant="ghost"
        size="iconSm"
        className="lg:hidden"
        onClick={() => setMobileSidebar(true)}
        aria-label="Open menu"
      >
        <PanelLeft />
      </Button>
      <Button
        variant="ghost"
        size="iconSm"
        className="hidden lg:inline-flex"
        onClick={toggleSidebar}
        aria-label="Collapse sidebar"
      >
        <PanelLeft />
      </Button>

      <button
        type="button"
        onClick={() => setPaletteOpen(true)}
        className="group border-border bg-surface-muted text-subtle-foreground hover:border-border-strong hover:bg-surface-muted flex h-9 w-full max-w-[320px] items-center gap-2.5 rounded-[10px] border px-3 text-left text-[13px] transition-colors"
      >
        <Search className="size-4" />
        <span className="flex-1">Search anything…</span>
        <kbd className="border-border bg-surface text-muted-foreground rounded-[5px] border px-1.5 py-0.5 text-[10.5px] font-medium">
          ⌘K
        </kbd>
      </button>

      <div className="ml-auto flex items-center gap-1.5">
        <Button
          variant="ghost"
          size="icon"
          onClick={(event) => toggleTheme(event)}
          aria-label="Toggle theme"
        >
          {isDark ? <Sun /> : <Moon />}
        </Button>

        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label="Notifications"
            >
              <Bell />
              <span className="bg-primary ring-surface absolute top-2 right-2 size-1.5 rounded-full ring-2" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[336px] p-0">
            <div className="border-border flex items-center justify-between border-b px-4 py-3">
              <p className="text-[13.5px] font-semibold">Notifications</p>
              <span className="bg-primary-soft text-primary rounded-md px-1.5 py-0.5 text-[11px] font-semibold">
                3 new
              </span>
            </div>
            <div className="divide-border divide-y">
              {NOTIFICATIONS.map((item) => (
                <div
                  key={item.title}
                  className="hover:bg-surface-hover flex gap-3 px-4 py-3 transition-colors"
                >
                  <span className="bg-primary mt-1.5 size-1.5 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12.5px] font-medium">
                      {item.title}
                    </p>
                    <p className="text-muted-foreground mt-0.5 text-[11.5px] leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                  <span className="text-subtle-foreground text-[11px]">
                    {item.time}
                  </span>
                </div>
              ))}
            </div>
            <Link
              to="/orders"
              className="border-border text-primary hover:bg-surface-hover block border-t py-2.5 text-center text-[12.5px] font-medium"
            >
              View all activity
            </Link>
          </PopoverContent>
        </Popover>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="hover:bg-surface-hover ml-1 flex items-center gap-2 rounded-full p-0.5 pr-2 transition-colors"
            >
              <Avatar
                name={user?.name ?? "OpenCart"}
                src={user?.image}
                size={32}
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-[232px]">
            <DropdownMenuLabel>Signed in as</DropdownMenuLabel>
            <div className="px-2.5 pb-2">
              <p className="truncate text-[13px] font-semibold">
                {user?.name ?? "—"}
              </p>
              <p className="text-muted-foreground truncate text-[11.5px]">
                {user?.email ?? ""}
              </p>
              {user?.role ? (
                <span
                  className={cn(
                    "mt-1.5 inline-flex rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold capitalize",
                    "bg-primary-soft text-primary"
                  )}
                >
                  {user.role}
                </span>
              ) : null}
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate("/settings")}>
              <User /> Profile
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate("/settings")}>
              <Settings /> Store settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => void logout()}
              className="text-danger [&_svg]:text-danger"
            >
              <LogOut /> Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </header>
  );
}
