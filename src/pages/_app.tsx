import React, { useState, useEffect, useCallback } from "react";
import type { AppProps } from "next/app";
import { useRouter } from "next/router";
import "@/styles/globals.css";
import { AppLayout } from "@/components/AppLayout";
import { apiFetch } from "@/lib/api";
import { UserSession } from "@/types";

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();

  // In-memory JWT & session state only (Document 2 §2 & §4)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserSession | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(false);
  const [queueCount, setQueueCount] = useState<number>(0);

  const isRedirectingLoginRef = React.useRef(false);

  const handleLogout = useCallback(() => {
    setToken(null);
    setUser(null);
    setQueueCount(0);
    if (router.pathname !== "/login" && !isRedirectingLoginRef.current) {
      isRedirectingLoginRef.current = true;
      router
        .replace("/login")
        .catch(() => {})
        .finally(() => {
          isRedirectingLoginRef.current = false;
        });
    }
  }, [router]);

  // Redirect unauthenticated requests to /login
  useEffect(() => {
    if (
      !token &&
      router.pathname !== "/login" &&
      router.pathname !== "/404" &&
      router.pathname !== "/_error" &&
      !isRedirectingLoginRef.current
    ) {
      isRedirectingLoginRef.current = true;
      router
        .replace("/login")
        .catch(() => {})
        .finally(() => {
          isRedirectingLoginRef.current = false;
        });
    }
  }, [token, router.pathname, router]);

  // Verify token only when token changes via GET /api/auth/me (Document 2 §2A)
  useEffect(() => {
    if (!token) {
      setUser(null);
      return;
    }

    let cancelled = false;
    setIsCheckingAuth(true);
    apiFetch<{ user: UserSession }>("/api/auth/me", token)
      .then((res) => {
        if (cancelled) return;
        setUser(res.user);
        return apiFetch<{ total: number }>("/api/posts?status=pending&limit=1", token)
          .then((q) => {
            if (!cancelled) setQueueCount(q.total);
          })
          .catch(() => {});
      })
      .catch(() => {
        if (!cancelled) {
          setToken(null);
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setIsCheckingAuth(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  if (router.pathname === "/login") {
    return (
      <Component
        {...pageProps}
        onLoginSuccess={(newToken: string, loggedInUser: UserSession) => {
          setToken(newToken);
          setUser(loggedInUser);
          router.replace("/review").catch(() => {});
        }}
      />
    );
  }

  if (!token || !user) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="text-xs text-slate-400 font-mono">
          {isCheckingAuth ? "Verifying session via GET /api/auth/me..." : "Redirecting to login..."}
        </div>
      </div>
    );
  }

  return (
    <AppLayout user={user} queueCount={queueCount} onLogout={handleLogout}>
      <Component
        {...pageProps}
        token={token}
        currentUser={user}
        onQueueCountChange={setQueueCount}
        onUnauthorized={handleLogout}
      />
    </AppLayout>
  );
}
