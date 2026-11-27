import React, { useState } from "react";
import Head from "next/head";
import { UserSession } from "@/types";

interface SourceHealthProps {
  currentUser: UserSession;
}

interface TelemetryRow {
  id: string;
  name: string;
  type: string;
  category: string;
  lastRun: string;
  latencyMs: number;
  ingested24h: number;
  status: "healthy" | "stale" | "broken";
  lastError?: string;
}

const TELEMETRY_DATA: TelemetryRow[] = [
  {
    id: "src_1",
    name: "NTA Official Examination Portal",
    type: "Web Scraper",
    category: "Admit Card / Exam",
    lastRun: "3 mins ago",
    latencyMs: 740,
    ingested24h: 18,
    status: "healthy",
  },
  {
    id: "src_2",
    name: "Greenhouse API Connector",
    type: "REST API",
    category: "Jobs & Hiring",
    lastRun: "16 mins ago",
    latencyMs: 320,
    ingested24h: 74,
    status: "healthy",
  },
  {
    id: "src_3",
    name: "TechCareers Aggregator Feed",
    type: "RSS XML",
    category: "Jobs & Hiring",
    lastRun: "1 hour ago",
    latencyMs: 410,
    ingested24h: 0,
    status: "stale",
    lastError: "Warning: HTTP 304 Not Modified. No candidate updates parsed in > 48 hours.",
  },
  {
    id: "src_4",
    name: "State Public Service Commission Scraper",
    type: "Web Scraper",
    category: "Admit Card / Exam",
    lastRun: "5 hours ago",
    latencyMs: 4200,
    ingested24h: 0,
    status: "broken",
    lastError: "Error 503 Service Unavailable: Cloudflare challenge detected or host down. Dispatched alert to Telegram admin group.",
  },
];

export default function SourceHealthPage({ currentUser }: SourceHealthProps) {
  const [selectedError, setSelectedError] = useState<string | null>(null);

  const isAdmin = currentUser.role === "admin";

  if (!isAdmin) {
    return (
      <div className="p-8 text-center text-slate-400">
        <h2 className="text-base font-bold text-rose-400">Access Denied</h2>
        <p className="text-xs mt-1">Screen restricted to Administrator role accounts only.</p>
      </div>
    );
  }

  const healthyCount = TELEMETRY_DATA.filter((s) => s.status === "healthy").length;
  const staleCount = TELEMETRY_DATA.filter((s) => s.status === "stale").length;
  const brokenCount = TELEMETRY_DATA.filter((s) => s.status === "broken").length;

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
        </div>

        {/* Diagnostic Metrics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
            <span className="text-xs text-slate-400">Total Connectors</span>
            <div className="text-xl font-bold text-white mt-1">{TELEMETRY_DATA.length}</div>
            <span className="text-[10px] text-slate-500">4 active routines</span>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-4 rounded-xl">
            <span className="text-xs text-slate-400">Healthy</span>
            <div className="text-xl font-bold text-emerald-400 mt-1">{healthyCount}</div>
            <span className="text-[10px] text-emerald-400/80">Avg latency &lt; 500ms</span>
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
            <span className="text-[10px] text-rose-400">Telegram alert sent</span>
          </div>
        </div>

        {/* Selected Error Drawer / Banner */}
        {selectedError && (
          <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800/60 text-xs text-rose-300 space-y-2">
            <div className="flex justify-between items-center font-bold text-rose-200">
              <span>Connector Exception Trace</span>
              <button onClick={() => setSelectedError(null)} className="text-rose-400 hover:text-white">✕</button>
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
                <th className="p-3.5">Last Poll</th>
                <th className="p-3.5">Latency</th>
                <th className="p-3.5">24h Ingested</th>
                <th className="p-3.5">Health State</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {TELEMETRY_DATA.map((s) => (
                <tr key={s.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="p-3.5 font-medium text-white">{s.name}</td>
                  <td className="p-3.5">
                    <span className="text-slate-300">{s.type}</span>
                    <span className="text-slate-500 text-[10px] block">{s.category}</span>
                  </td>
                  <td className="p-3.5 text-slate-400 font-mono text-[11px]">{s.lastRun}</td>
                  <td className="p-3.5 text-slate-300 font-mono text-[11px]">{s.latencyMs}ms</td>
                  <td className="p-3.5 text-slate-200 font-mono">{s.ingested24h} items</td>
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
                      {s.status === "healthy" ? "✅ Healthy" : s.status === "stale" ? "⚠️ Stale" : "❌ Broken"}
                    </span>
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap">
                    {s.lastError ? (
                      <button
                        onClick={() => setSelectedError(s.lastError!)}
                        className="text-amber-400 hover:underline font-medium"
                      >
                        Inspect Error
                      </button>
                    ) : (
                      <button
                        onClick={() => alert(`Triggering immediate poll for ${s.name}...`)}
                        className="text-blue-400 hover:underline"
                      >
                        Poll Now
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
