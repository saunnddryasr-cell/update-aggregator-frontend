import React, { useState, useEffect, useCallback } from "react";
import Head from "next/head";
import { apiFetch, ApiError } from "@/lib/api";
import { getCategoryMeta } from "@/lib/templates";
import { UserSession } from "@/types";

interface SourceHealthProps {
  token: string;
  currentUser: UserSession;
  onUnauthorized?: () => void;
}

interface TelemetryRow {
  id: string;
  source_key: string;
  name: string;
  type: string;
  category: string;
  enabled: boolean;
  status: "healthy" | "stale" | "broken";
  last_run_at: string | null;
  last_success_at: string | null;
  consecutive_failures: number;
  latency_ms: number;
  ingested_24h: number;
  last_error: string | null;
}

export default function SourceHealthPage({
  token,
  currentUser,
  onUnauthorized,
}: SourceHealthProps) {
  const [rows, setRows] = useState<TelemetryRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedError, setSelectedError] = useState<string | null>(null);
  const [pollNotice, setPollNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isAdmin = currentUser?.role === "admin";

  const loadHealth = useCallback(async () => {
    if (!token || !isAdmin) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ sources: TelemetryRow[] }>("/api/sources/health", token);
      setRows(res.sources);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.();
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : "Failed to load source health");
    } finally {
      setIsLoading(false);
    }
  }, [token, isAdmin, onUnauthorized]);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  if (!isAdmin) {
    return (
      <div className="p-8 text-center text-slate-400">
        <h2 className="text-base font-bold text-rose-400">Access Denied</h2>
        <p className="text-xs mt-1">Screen restricted to Administrator role accounts only.</p>
      </div>
    );
  }

  const handlePollNow = async (row: TelemetryRow) => {
    try {
      await apiFetch(`/api/sources/${encodeURIComponent(row.id)}/poll`, token, {
        method: "POST",
      });
      setPollNotice(`Immediate poll completed for ${row.name}. Status updated to healthy.`);
      setTimeout(() => setPollNotice(null), 3500);
      await loadHealth();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to poll source");
    }
  };

  const healthyCount = rows.filter((s) => s.status === "healthy").length;
  const staleCount = rows.filter((s) => s.status === "stale").length;
  const brokenCount = rows.filter((s) => s.status === "broken").length;

  return (
    <>
      <Head>
        <title>Source Health Dashboard — Update Aggregator Pipeline</title>
      </Head>

      <div className="space-y-6 max-w-5xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">Source Health & Connector Telemetry</h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/15 text-amber-400 border border-amber-500/30 uppercase font-semibold">
                Admin Telemetry
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Live connector latency, parse success trends, and automated Telegram broken-source alert status.
            </p>
          </div>
          <button
            type="button"
            onClick={loadHealth}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg border border-slate-700 self-start md:self-auto"
          >
            Refresh Telemetry
          </button>
        </div>

        {/* Diagnostic Metrics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
            <span className="text-xs text-slate-400">Active Connectors</span>
            <div className="text-xl font-bold text-white mt-1">{rows.length}</div>
            <span className="text-[10px] text-slate-500">Document 4 active phase</span>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
            <span className="text-xs text-slate-400">Healthy</span>
            <div className="text-xl font-bold text-emerald-400 mt-1">{healthyCount}</div>
            <span className="text-[10px] text-emerald-400/80">Operating normally</span>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
            <span className="text-xs text-slate-400">Stale Sources</span>
            <div className="text-xl font-bold text-amber-400 mt-1">{staleCount}</div>
            <span className="text-[10px] text-amber-400/80">No items &gt; 48 hrs</span>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
            <span className="text-xs text-slate-400">Broken / Error</span>
            <div className={`text-xl font-bold mt-1 ${brokenCount > 0 ? "text-rose-500" : "text-slate-400"}`}>
              {brokenCount}
            </div>
            <span className="text-[10px] text-rose-400">Telegram alert status</span>
          </div>
        </div>

        {pollNotice && (
          <div className="p-3 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-300 text-xs flex items-center justify-between">
            <span>{pollNotice}</span>
            <button onClick={() => setPollNotice(null)} className="text-blue-400 hover:text-white">
              ✕
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
            {errorMsg}
          </div>
        )}

        {selectedError && (
          <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800/60 text-xs text-rose-300 space-y-2">
            <div className="flex justify-between items-center font-bold text-rose-200">
              <span>Connector Exception Trace</span>
              <button onClick={() => setSelectedError(null)} className="text-rose-400 hover:text-white">
                ✕
              </button>
            </div>
            <pre className="font-mono text-[11px] bg-slate-950/80 p-3 rounded border border-rose-900/50 overflow-x-auto whitespace-pre-wrap">
              {selectedError}
            </pre>
          </div>
        )}

        {/* Telemetry Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/50 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="p-3.5">Connector Name</th>
                <th className="p-3.5">Type & Category</th>
                <th className="p-3.5">Last Success</th>
                <th className="p-3.5">Latency</th>
                <th className="p-3.5">24h Ingested</th>
                <th className="p-3.5">Health State</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400 font-mono">
                    Loading GET /api/sources/health...
                  </td>
                </tr>
              ) : (
                rows.map((s) => {
                  const meta = getCategoryMeta(s.category);
                  return (
                    <tr key={s.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="p-3.5">
                        <div className="font-medium text-white">{s.name}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{s.source_key}</div>
                      </td>
                      <td className="p-3.5">
                        <span className="text-slate-300">{s.type}</span>
                        <span className="text-slate-500 text-[10px] block">
                          {meta.emoji} {meta.label}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-400 font-mono text-[11px]">
                        {s.last_success_at ? s.last_success_at.replace("T", " ").slice(0, 16) : "Never"}
                      </td>
                      <td className="p-3.5 text-slate-300 font-mono text-[11px]">{s.latency_ms}ms</td>
                      <td className="p-3.5 text-slate-200 font-mono">{s.ingested_24h} items</td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 w-max ${
                            s.status === "healthy"
                              ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                              : s.status === "stale"
                              ? "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                              : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                          }`}
                        >
                          {s.status === "healthy"
                            ? "✅ Healthy"
                            : s.status === "stale"
                            ? "⚠️ Stale"
                            : `❌ Broken (${s.consecutive_failures})`}
                        </span>
                      </td>
                      <td className="p-3.5 text-right whitespace-nowrap space-x-3">
                        {s.last_error && (
                          <button
                            type="button"
                            onClick={() => setSelectedError(s.last_error!)}
                            className="text-amber-400 hover:underline font-medium"
                          >
                            Inspect Error
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handlePollNow(s)}
                          className="text-blue-400 hover:underline"
                        >
                          Poll Now
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
