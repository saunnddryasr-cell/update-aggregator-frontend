import React, { useState } from "react";
import type { AppProps } from "next/app";
import { useRouter } from "next/router";
import "@/styles/globals.css";
import { AppLayout } from "@/components/AppLayout";
import { UserSession, UserRole } from "@/types";

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter();

  // Mock initial session matching GET /api/auth/me
  const [user, setUser] = useState<UserSession>({
    id: "usr_admin_001",
    email: "admin@pipeline.internal",
    role: "admin",
    isActive: true,
  });

  const [queueCount, setQueueCount] = useState<number>(3);

  const handleLogout = () => {
    router.push("/login");
  };

  const handleSwitchRole = (role: UserRole) => {
    setUser((prev) => ({
      ...prev,
      role,
      email: role === "admin" ? "admin@pipeline.internal" : "moderator@pipeline.internal",
    }));

    // If currently on admin-only route and switching to user, redirect to review queue
    if (role === "user" && ["/settings", "/users", "/health"].includes(router.pathname)) {
      router.push("/review");
    }
  };

  if (router.pathname === "/login") {
    return (
      <Component
        {...pageProps}
        onLoginSuccess={(token: string, role?: UserRole) => {
          if (role) handleSwitchRole(role);
          router.push("/review");
        }}
      />
    );
  }

  return (
    <AppLayout
      user={user}
      queueCount={queueCount}
      onLogout={handleLogout}
      onSwitchRole={handleSwitchRole}
    >
      <Component
        {...pageProps}
        currentUser={user}
        onQueueCountChange={setQueueCount}
      />
    </AppLayout>
  );
}
