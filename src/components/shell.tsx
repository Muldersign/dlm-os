"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Building2,
  ClipboardList,
  Hourglass,
  Inbox,
  LayoutDashboard,
  ListChecks,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Shield,
  Timer,
  Users,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Avatar, cn } from "./ui";

type NavItem = { href: string; label: string; icon: React.ComponentType<{ size?: number; strokeWidth?: number }>; badge?: number; exact?: boolean };

export function Shell({
  user,
  initialCollapsed,
  inboxAction,
  inboxUnread,
  children,
}: {
  user: { name: string; initials: string; isManagement: boolean };
  initialCollapsed: boolean;
  inboxAction: number;
  inboxUnread: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Sneltoetsen (DESIGN-SYSTEM §5).
    let g = false;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (g) {
        g = false;
        if (e.key === "w") router.push("/");
        if (e.key === "k") router.push("/klanten");
        if (e.key === "i") router.push("/inbox");
        if (e.key === "v") router.push("/werk");
        return;
      }
      if (e.key === "g") g = true;
      if (e.key === "n") router.push("/vastleggen?soort=werkitem");
      if (e.key === "l") router.push("/vastleggen?soort=werklog");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  const toggle = () => {
    setCollapsed((c) => {
      document.cookie = `dlm.sidebar=${c ? "0" : "1"}; path=/; max-age=31536000; samesite=lax`;
      return !c;
    });
  };

  const groups: { title: string; items: NavItem[] }[] = [
    {
      title: "Werkplek",
      items: [
        { href: "/", label: "Mijn werkplek", icon: LayoutDashboard, exact: true },
        { href: "/inbox", label: "Inbox", icon: Inbox, badge: inboxAction || undefined },
        { href: "/werk", label: "Werk & verzoeken", icon: ListChecks },
        { href: "/werklog", label: "Werklog", icon: Timer },
      ],
    },
    {
      title: "Klanten",
      items: [
        { href: "/klanten", label: "Klanten", icon: Building2 },
        { href: "/werk?lijst=wacht_op_klant", label: "Wacht op klant", icon: Hourglass },
      ],
    },
    {
      title: "Organisatie",
      items: [
        { href: "/team", label: "Team", icon: Users },
        ...(user.isManagement ? [{ href: "/werk?lijst=team", label: "Teamoverzicht", icon: ClipboardList }] : []),
        { href: "/instellingen/beveiliging", label: "Beveiliging", icon: Shield },
      ],
    },
  ];

  // Menu-items met een query (bijv. /werk?lijst=team) zijn alleen actief bij precies die lijst.
  const queryItems = groups.flatMap((g) => g.items).filter((i) => i.href.includes("?"));
  const matchesQuery = (href: string) => {
    const [base, q] = href.split("?");
    if (pathname !== base) return false;
    return [...new URLSearchParams(q).entries()].every(([k, v]) => search.get(k) === v);
  };
  const isActive = (i: NavItem) => {
    if (i.href.includes("?")) return matchesQuery(i.href);
    const base = i.href;
    const onPath = i.exact ? pathname === base : pathname === base || pathname.startsWith(base + "/");
    return onPath && !queryItems.some((q) => matchesQuery(q.href));
  };

  return (
    <div className="flex min-h-dvh">
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface-muted md:flex",
          collapsed ? "w-14" : "w-58",
        )}
      >
        <div className="flex h-12 items-center gap-2 border-b border-line px-3">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-brand text-sm font-semibold text-white">D</span>
          {!collapsed && <span className="truncate text-sm font-semibold">De Leo Media OS</span>}
        </div>
        <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label="Hoofdmenu">
          {groups.map((g) => (
            <div key={g.title} className="mb-4">
              {!collapsed && <div className="px-2 pb-1 text-[11px] font-semibold tracking-wide text-muted uppercase">{g.title}</div>}
              {g.items.map((i) => {
                const active = isActive(i);
                const Icon = i.icon;
                return (
                  <Link
                    key={i.href}
                    href={i.href}
                    title={collapsed ? i.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-8 items-center gap-2 rounded-md px-2 text-sm",
                      active ? "bg-brand-soft font-medium text-brand" : "text-ink hover:bg-surface",
                    )}
                  >
                    <Icon size={16} strokeWidth={1.75} />
                    {!collapsed && <span className="flex-1 truncate">{i.label}</span>}
                    {!collapsed && i.badge ? (
                      <span className="tabular rounded-sm bg-brand px-1.5 text-xs text-white">{i.badge}</span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="flex items-center gap-2 border-t border-line p-2">
          {!collapsed && (
            <>
              <Avatar initials={user.initials} title={user.name} />
              <span className="flex-1 truncate text-sm">{user.name}</span>
              <button
                className="rounded-md p-1.5 text-muted hover:bg-surface hover:text-ink"
                title="Uitloggen"
                aria-label="Uitloggen"
                onClick={async () => {
                  await authClient.signOut();
                  window.location.assign("/login");
                }}
              >
                <LogOut size={16} />
              </button>
            </>
          )}
          <button
            className="rounded-md p-1.5 text-muted hover:bg-surface hover:text-ink"
            onClick={toggle}
            aria-label={collapsed ? "Zijbalk uitklappen" : "Zijbalk inklappen"}
            title={collapsed ? "Zijbalk uitklappen" : "Zijbalk inklappen"}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-12 items-center gap-2 border-b border-line bg-surface px-3 md:px-6">
          <Link href="/" className="mr-1 inline-flex h-7 w-7 items-center justify-center rounded-md bg-brand text-sm font-semibold text-white md:hidden">
            D
          </Link>
          <form action="/zoeken" className="relative max-w-md flex-1">
            <Search size={14} className="pointer-events-none absolute top-1/2 left-2 -translate-y-1/2 text-muted" />
            <input
              ref={searchRef}
              name="q"
              type="search"
              placeholder="Zoek klant, werk of persoon"
              aria-label="Zoeken"
              className="h-8 w-full rounded-md border border-line bg-surface-muted pr-14 pl-7 text-sm focus:border-brand focus:bg-surface focus:outline-none"
            />
            <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded-sm border border-line px-1 text-[10px] text-muted sm:block">
              Ctrl K
            </kbd>
          </form>
          <div className="ml-auto flex items-center gap-1">
            <Link
              href="/vastleggen"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-brand px-3 text-sm font-medium text-white hover:bg-brand-strong"
            >
              <Plus size={16} /> <span className="hidden sm:inline">Vastleggen</span>
            </Link>
            <Link href="/inbox" className="relative rounded-md p-2 text-muted hover:bg-surface-muted hover:text-ink" aria-label={`Inbox, ${inboxUnread} ongelezen`}>
              <Inbox size={18} />
              {inboxUnread > 0 && <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-brand" />}
            </Link>
          </div>
        </header>
        <main className="flex-1 pb-16 md:pb-0">{children}</main>

        {/* Mobiel: onderbalk */}
        <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t border-line bg-surface md:hidden" aria-label="Mobiel menu">
          {[
            { href: "/", label: "Werkplek", icon: LayoutDashboard, exact: true },
            { href: "/inbox", label: "Inbox", icon: Inbox, badge: inboxAction || undefined },
            { href: "/vastleggen", label: "Vastleggen", icon: Plus },
            { href: "/klanten", label: "Klanten", icon: Building2 },
            { href: "/werk", label: "Werk", icon: ListChecks },
          ].map((i) => {
            const Icon = i.icon;
            const active = isActive(i);
            return (
              <Link key={i.href} href={i.href} className={cn("relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px]", active ? "text-brand" : "text-muted")}>
                <Icon size={18} strokeWidth={1.75} />
                {i.label}
                {i.badge ? <span className="absolute top-1 right-1/4 rounded-sm bg-brand px-1 text-[10px] text-white">{i.badge}</span> : null}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
