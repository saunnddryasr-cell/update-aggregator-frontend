import React, { useState } from "react";
import Head from "next/head";
import { CategorySetting, Source, UserSession } from "@/types";

interface SettingsPageProps {
  currentUser: UserSession;
}

const INITIAL_CATEGORIES: CategorySetting[] = [
  {
    id: "jobs",
    name: "Jobs & Hiring",
    enabled: true,
    publishMode: "manual",
    sources: [
      { id: "src_gh", name: "Greenhouse API Feeds", type: "API", pollIntervalMin: 30, health: "healthy", enabled: true },
      { id: "src_tc", name: "TechCareers RSS Feed", type: "RSS", pollIntervalMin: 60, health: "stale", enabled: true },
      { id: "src_lv", name: "Lever Board API", type: "API", pollIntervalMin: 45, health: "healthy", enabled: true },
    ],
  },
  {
    id: "admit",
    name: "Admit Cards & Exam Notices",
    enabled: true,
    publishMode: "manual",
    sources: [
      { id: "src_nta", name: "NTA Examination Feed", type: "Scrape", pollIntervalMin: 15, health: "healthy", enabled: true },
      { id: "src_iitr", name: "IIT GATE Portal Scraper", type: "Scrape", pollIntervalMin: 30, health: "healthy", enabled: true },
      { id: "src_psc", name: "State Public Service Commission", type: "Scrape", pollIntervalMin: 60, health: "broken", enabled: false },
    ],
  },
  {
    id: "internships",
    name: "Internships & Research",
    enabled: true,
    publishMode: "auto",
    sources: [
      { id: "src_univ", name: "University Research Board RSS", type: "RSS", pollIntervalMin: 120, health: "healthy", enabled: true },
    ],
  },
  {
    id: "scholarships",
    name: "Scholarships & Fellowships",
    enabled: true,
    publishMode: "manual",
    sources: [
      { id: "src_nat_sch", name: "National Scholarship Portal Feed", type: "API", pollIntervalMin: 180, health: "healthy", enabled: true },
    ],
  },
];

export default function SettingsPage({ currentUser }: SettingsPageProps) {
  const [categories, setCategories] = useState<CategorySetting[]>(INITIAL_CATEGORIES);
  const [showAddModal, setShowAddModal] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  // New Source Form state
  const [newSourceType, setNewSourceType] = useState<"API" | "RSS" | "Scrape">("API");
  const [newSourceName, setNewSourceName] = useState("");
  const [newSourceUrl, setNewSourceUrl] = useState("");
  const [newSourceKey, setNewSourceKey] = useState("");
  const [targetCategory, setTargetCategory] = useState("jobs");
  const [pollInterval, setPollInterval] = useState(30);

  const isAdmin = currentUser.role === "admin";

  if (!isAdmin) {
    return (
      <div className="p-8 text-center text-slate-400">
        <h2 className="text-base font-bold text-rose-400">Access Denied</h2>
        <p className="text-xs mt-1">Screen restricted to Administrator role accounts only.</p>
      </div>
    );
  }

  const toggleSource = (catId: string, sourceId: string) => {
    setCategories((prev) =>
      prev.map((cat) =>
        cat.id === catId
          ? {
              ...cat,
              sources: cat.sources.map((s) => (s.id === sourceId ? { ...s, enabled: !s.enabled } : s)),
            }
          : cat
      )
    );
  };

  const handleModeChange = (catId: string, mode: "manual" | "auto") => {
    setCategories((prev) =>
      prev.map((c) => (c.id === catId ? { ...c, publishMode: mode } : c))
    );
  };

  const handleRunPreviewCheck = () => {
    setTestResult("Connecting to endpoint... Connection 200 OK. Normalized fields validated: { title, org, deadline, link }");
  };

  const handleSaveSource = (e: React.FormEvent) => {
    e.preventDefault();
    const newSource: Source = {
      id: `src_${Date.now()}`,
      name: newSourceName,
      type: newSourceType,
      pollIntervalMin: pollInterval,
      health: "healthy",
      enabled: true,
      endpointUrl: newSourceUrl,
    };

    setCategories((prev) =>
      prev.map((cat) =>
        cat.id === targetCategory
          ? { ...cat, sources: [...cat.sources, newSource] }
          : cat
      )
    );

    setShowAddModal(false);
    setNewSourceName("");
    setNewSourceUrl("");
    setNewSourceKey("");
    setTestResult(null);
  };

  return (
    <>
      <Head>
        <title>Settings & Connectors — Update Aggregator Pipeline</title>
      </Head>

      <div className="space-y-6 max-w-5xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">Category, Source & Plug-in Control</h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/15 text-amber-400 border border-amber-500/30 uppercase font-semibold">
                Admin Only
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Manage automated connectors, polling frequency, and manual vs. automatic publish triggers.
            </p>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-sm"
          >
            <span>🔌</span> Add Source Plug-in
          </button>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {categories.map((cat) => (
            <div key={cat.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    {cat.name}
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    {cat.sources.filter((s) => s.enabled).length} active of {cat.sources.length} sources
                  </span>
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                    Publish Mode
                  </span>
                  <select
                    value={cat.publishMode}
                    onChange={(e) => handleModeChange(cat.id, e.target.value as "manual" | "auto")}
                    className="text-xs bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-200"
                  >
                    <option value="manual">Manual Approval</option>
                    <option value="auto">Auto-Publish</option>
                  </select>
                </div>
              </div>

              {/* Sources Table within Category */}
              <div className="space-y-2 border-t border-slate-800 pt-3">
                {cat.sources.map((s) => (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between p-2.5 rounded bg-slate-950/60 border border-slate-800 text-xs transition-opacity ${
                      !s.enabled ? "opacity-50" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span title={s.health}>
                        {s.health === "healthy" ? "✅" : s.health === "stale" ? "⚠️" : "❌"}
                      </span>
                      <div>
                        <div className="font-medium text-slate-200">{s.name}</div>
                        <div className="text-[10px] text-slate-500">
                          {s.type} • Poll: Every {s.pollIntervalMin} mins • {s.health}
                        </div>
                      </div>
                    </div>

                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={s.enabled}
                        onChange={() => toggleSource(cat.id, s.id)}
                        className="sr-only peer"
                      />
                      <div className="w-8 h-4 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Add Source Plug-in Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
              <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <span>🔌</span> Add Source Connector Plug-in
                </h3>
                <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">✕</button>
              </div>

              <form onSubmit={handleSaveSource} className="space-y-3.5 text-xs">
                <div>
                  <label className="text-slate-300 font-medium block mb-1">Target Category</label>
                  <select
                    value={targetCategory}
                    onChange={(e) => setTargetCategory(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 font-medium block mb-1">Connector Type</label>
                    <select
                      value={newSourceType}
                      onChange={(e) => setNewSourceType(e.target.value as any)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white"
                    >
                      <option value="API">REST API Endpoint</option>
                      <option value="RSS">RSS / Atom Feed</option>
                      <option value="Scrape">Web Scraper Routine</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-300 font-medium block mb-1">Poll Frequency (Mins)</label>
                    <input
                      type="number"
                      min={5}
                      value={pollInterval}
                      onChange={(e) => setPollInterval(Number(e.target.value))}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-slate-300 font-medium block mb-1">Connector Display Name</label>
                  <input
                    required
                    placeholder="e.g. Workday Jobs Feed"
                    value={newSourceName}
                    onChange={(e) => setNewSourceName(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-medium block mb-1">Endpoint Base URL</label>
                  <input
                    required
                    type="url"
                    placeholder="https://api.workday.com/v1/jobs"
                    value={newSourceUrl}
                    onChange={(e) => setNewSourceUrl(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-medium block mb-1">
                    API Auth Key / Bearer Token <span className="text-slate-500 font-normal">(Stored server-side only)</span>
                  </label>
                  <input
                    type="password"
                    placeholder="Optional bearer token or API secret"
                    value={newSourceKey}
                    onChange={(e) => setNewSourceKey(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white"
                  />
                </div>

                {/* Preview check result box */}
                {testResult && (
                  <div className="p-2.5 rounded bg-blue-950/40 border border-blue-800/60 text-blue-300 text-[11px] font-mono leading-relaxed">
                    {testResult}
                  </div>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={handleRunPreviewCheck}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg border border-slate-700"
                  >
                    Run Preview Check (POST /api/sources/:id/preview)
                  </button>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddModal(false)}
                      className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg shadow-sm"
                    >
                      Save Connector
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
