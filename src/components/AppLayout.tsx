import React, { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { UserSession } from "../types";

interface AppLayoutProps {
  user: UserSession;
  queueCount?: number;
  children: ReactNode;
  onLogout: () => void;
}

export const AppLayout: React.FC<AppLayoutProps> = ({
  user,
  queueCount = 0,
  children,
  onLogout,
}) => {
  const router = useRouter();
  const isAdmin = user.role === "admin";

  const inFlightNavRef = React.useRef(false);
  const queuedPathRef = React.useRef<string | null>(null);

  const performNavigation = React.useCallback(
    async (path: string) => {
      const currentPath = typeof window !== "undefined" ? window.location.pathname : router.pathname;
      if (currentPath === path && !inFlightNavRef.current) return;
      if (inFlightNavRef.current) {
        queuedPathRef.current = path;
        return;
      }

      inFlightNavRef.current = true;
      try {
        await router.push(path);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "";
        const cancelled = (err as { cancelled?: boolean } | null)?.cancelled;
        if (!cancelled && !msg.includes("Abort fetching component")) {
          console.error(err);
        }
      } finally {
        inFlightNavRef.current = false;
        const nextPath = queuedPathRef.current;
        queuedPathRef.current = null;
        if (nextPath && nextPath !== path) {
          void performNavigation(nextPath);
        }
      }
    },
    [router]
  );

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, path: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    void performNavigation(path);
  };

  const navItemClass = (path: string) =>
    `flex items-center justify-between px-3 py-2 text-xs font-medium rounded-lg transition-all ${
      router.pathname === path
        ? "bg-blue-600/10 text-blue-400 border border-blue-500/20"
        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/60"
    }`;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Global Bar */}
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur px-6 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-white shadow-md shadow-blue-500/20">
            ⚡
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-wide text-white flex items-center gap-2">
              Update Aggregator
              <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                Pipeline v2.0
              </span>
            </h1>
            <p className="text-[11px] text-slate-400">Multi-Channel Ingestion & Broadcast System</p>
          </div>
        </div>

        {/* Authenticated User Info */}
        <div className="flex items-center gap-3">
          <div
            className={`px-2.5 py-1 rounded-md text-[11px] font-mono border ${
              isAdmin
                ? "bg-amber-500/10 text-amber-300 border-amber-500/30"
                : "bg-slate-800 text-slate-300 border-slate-700"
            }`}
          >
            Role: {isAdmin ? "Admin" : "User"}
          </div>

          <div className="h-5 w-px bg-slate-800"></div>

          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center text-xs font-bold font-mono">
              {isAdmin ? "AD" : "US"}
            </div>
            <div className="text-xs">
              <div className="font-medium text-slate-200">{user.email}</div>
              <div className="text-[11px] text-emerald-400 flex items-center gap-1 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                <span>Authenticated</span>
              </div>
            </div>
            <button
              onClick={onLogout}
              className="ml-2 text-xs text-slate-400 hover:text-rose-400 px-2 py-1 rounded hover:bg-slate-800/80 transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar Navigation */}
        <aside className="w-64 border-r border-slate-800 bg-slate-900/40 p-4 flex flex-col justify-between shrink-0">
          <div className="space-y-6">
            <div>
              <div className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase px-3 mb-2">
                Queue & History
              </div>
              <nav className="space-y-1">
                <Link
                  href="/review"
                  prefetch={false}
                  onClick={(e) => handleNavClick(e, "/review")}
                  className={navItemClass("/review")}
                >
                  <span className="flex items-center gap-2.5">
                    <span>📥</span> Review Queue
                  </span>
                  {queueCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-blue-600 text-white font-mono font-bold">
                      {queueCount}
                    </span>
                  )}
                </Link>

                <Link
                  href="/manual-entry"
                  prefetch={false}
                  onClick={(e) => handleNavClick(e, "/manual-entry")}
                  className={navItemClass("/manual-entry")}
                >
                  <span className="flex items-center gap-2.5">
                    <span>➕</span> Manual Submission
                  </span>
                </Link>

                <Link
                  href="/publish-log"
                  prefetch={false}
                  onClick={(e) => handleNavClick(e, "/publish-log")}
                  className={navItemClass("/publish-log")}
                >
                  <span className="flex items-center gap-2.5">
                    <span>📜</span> Publish Log
                  </span>
                </Link>
              </nav>
            </div>

            {/* Admin Only Section (Document 2 §3 UX Gate) */}
            {isAdmin && (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-3 mb-2">
                  <span className="text-[11px] font-semibold tracking-wider text-amber-500/80 uppercase">
                    Admin Zone
                  </span>
                  <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    Restricted
                  </span>
                </div>
                <nav className="space-y-1">
                  <Link
                    href="/settings"
                    prefetch={false}
                    onClick={(e) => handleNavClick(e, "/settings")}
                    className={navItemClass("/settings")}
                  >
                    <span className="flex items-center gap-2.5">
                      <span>⚙️</span> Categories & Sources
                    </span>
                  </Link>

                  <Link
                    href="/users"
                    prefetch={false}
                    onClick={(e) => handleNavClick(e, "/users")}
                    className={navItemClass("/users")}
                  >
                    <span className="flex items-center gap-2.5">
                      <span>👥</span> User Management
                    </span>
                  </Link>

                  <Link
                    href="/health"
                    prefetch={false}
                    onClick={(e) => handleNavClick(e, "/health")}
                    className={navItemClass("/health")}
                  >
                    <span className="flex items-center justify-between w-full">
                      <span className="flex items-center gap-2.5">
                        <span>🩺</span> Source Health
                      </span>
                      <span className="w-2 h-2 rounded-full bg-emerald-400" title="Active"></span>
                    </span>
                  </Link>
                </nav>
              </div>
            )}
          </div>

          {/* Keyboard Shortcuts Reminder */}
          <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-400 space-y-1.5">
            <div className="font-semibold text-slate-300 flex items-center gap-1.5">
              <span>⚡</span> Review Shortcuts
            </div>
            <div className="flex justify-between">
              <span>Approve & Publish:</span>{" "}
              <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700 text-slate-200 font-mono">
                A
              </kbd>
            </div>
            <div className="flex justify-between">
              <span>Reject:</span>{" "}
              <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700 text-slate-200 font-mono">
                R
              </kbd>
            </div>
            <div className="flex justify-between">
              <span>Snooze:</span>{" "}
              <kbd className="px-1.5 py-0.5 bg-slate-800 rounded border border-slate-700 text-slate-200 font-mono">
                S
              </kbd>
            </div>
          </div>
        </aside>

        {/* Content Body */}
        <main className="flex-1 p-6 overflow-y-auto bg-slate-950">{children}</main>
      </div>
    </div>
  );
};
