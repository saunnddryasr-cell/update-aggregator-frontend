import React, { useState, useEffect } from "react";
import Head from "next/head";
import { apiFetch } from "@/lib/api";
import { UserSession } from "@/types";

interface LoginPageProps {
  onLoginSuccess: (token: string, user: UserSession) => void;
}

export default function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingInit, setIsCheckingInit] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    apiFetch<{ initialized: boolean; envConfigured: boolean }>("/api/auth/status", null)
      .then((res) => {
        if (!cancelled) {
          setNeedsSetup(!res.initialized && !res.envConfigured);
        }
      })
      .catch(() => {
        if (!cancelled) setNeedsSetup(false);
      })
      .finally(() => {
        if (!cancelled) setIsCheckingInit(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (needsSetup) {
      if (password.length < 8) {
        setError("Administrator password must be at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setIsLoading(true);
    try {
      const endpoint = needsSetup ? "/api/auth/setup" : "/api/auth/login";
      const data = await apiFetch<{ token: string; user: UserSession }>(endpoint, null, {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      onLoginSuccess(data.token, data.user);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to authenticate session";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>{needsSetup ? "Initial Admin Setup" : "Login"} — Update Aggregator Pipeline</title>
      </Head>
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
          <div className="text-center mb-6">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center text-xl text-white mx-auto mb-3 shadow-lg shadow-blue-500/20">
              🔐
            </div>
            <h2 className="text-lg font-bold text-white">
              {needsSetup ? "Initialize Administrator Account" : "Pipeline Login"}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {needsSetup
                ? "Set up the first administrator account for this workspace. Once claimed, login is strictly invite-only."
                : "Accounts exist only by administrator invitation. No public registration."}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-2.5 rounded bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs">
              {error}
            </div>
          )}

          {isCheckingInit ? (
            <div className="py-8 text-center text-xs text-slate-400 font-mono">
              Checking authentication status...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="admin@pipeline.internal"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  {needsSetup ? "Choose Admin Password (min 8 chars)" : "Password"}
                </label>
                <input
                  type="password"
                  required
                  minLength={needsSetup ? 8 : 1}
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              {needsSetup && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Confirm Password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="••••••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              )}

              <div className="p-2.5 rounded-lg bg-blue-950/40 border border-blue-800/50 text-[11px] text-blue-300 leading-relaxed">
                ℹ️ Token is held strictly in memory and attached via Bearer header.{" "}
                <code>GET /api/auth/me</code> resolves role permissions from the server.
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs rounded-lg transition-colors shadow-md shadow-blue-500/20 disabled:opacity-50"
              >
                {isLoading
                  ? "Validating Session..."
                  : needsSetup
                  ? "Create Admin & Enter Dashboard"
                  : "Sign In to Dashboard"}
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
