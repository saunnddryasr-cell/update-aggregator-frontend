import React, { useState, useEffect, useCallback } from "react";
import Head from "next/head";
import { apiFetch, ApiError } from "@/lib/api";
import {
  CategorySetting,
  CategorySlug,
  PublishMode,
  SourceRecord,
  SourceType,
  UserSession,
} from "@/types";

interface SettingsPageProps {
  token: string;
  currentUser: UserSession;
  onUnauthorized?: () => void;
}

export default function SettingsPage({ token, currentUser, onUnauthorized }: SettingsPageProps) {
  const [categories, setCategories] = useState<CategorySetting[]>([]);
  const [sources, setSources] = useState<SourceRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Add Source Form state
  const [targetCategory, setTargetCategory] = useState<CategorySlug>("job");
  const [newSourceType, setNewSourceType] = useState<SourceType>("API");
  const [newSourceKey, setNewSourceKey] = useState("");
  const [newSourceName, setNewSourceName] = useState("");
  const [newSourceUrl, setNewSourceUrl] = useState("");
  const [newSourceAuthKey, setNewSourceAuthKey] = useState("");
  const [pollInterval, setPollInterval] = useState(30);
  const [mapTitle, setMapTitle] = useState("title");
  const [mapOrg, setMapOrg] = useState("org");
  const [mapDeadline, setMapDeadline] = useState("deadline");
  const [mapLink, setMapLink] = useState("url");
  const [isPreviewing, setIsPreviewing] = useState(false);

  const isAdmin = currentUser?.role === "admin";

  const loadSettings = useCallback(async () => {
    if (!token || !isAdmin) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const [catRes, srcRes] = await Promise.all([
        apiFetch<{ categories: CategorySetting[] }>("/api/categories", token),
        apiFetch<{ sources: SourceRecord[] }>("/api/sources", token),
      ]);
      setCategories(catRes.categories);
      setSources(srcRes.sources);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.();
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : "Failed to load settings");
    } finally {
      setIsLoading(false);
    }
  }, [token, isAdmin, onUnauthorized]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  if (!isAdmin) {
    return (
      <div className="p-8 text-center text-slate-400">
        <h2 className="text-base font-bold text-rose-400">Access Denied</h2>
        <p className="text-xs mt-1">Screen restricted to Administrator role accounts only.</p>
      </div>
    );
  }

  const showStatus = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3500);
  };

  const handleToggleCategoryEnabled = async (cat: CategorySetting) => {
    try {
      const updated = await apiFetch<{ category: CategorySlug; enabled: boolean; publish_mode: PublishMode }>(
        `/api/categories/${encodeURIComponent(cat.category)}/publish-mode`,
        token,
        {
          method: "PUT",
          body: JSON.stringify({ enabled: !cat.enabled }),
        }
      );
      setCategories((prev) =>
        prev.map((c) => (c.category === cat.category ? { ...c, enabled: updated.enabled } : c))
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update category");
    }
  };

  const handleModeChange = async (catSlug: CategorySlug, mode: PublishMode) => {
    try {
      const updated = await apiFetch<{ category: CategorySlug; publish_mode: PublishMode }>(
        `/api/categories/${encodeURIComponent(catSlug)}/publish-mode`,
        token,
        {
          method: "PUT",
          body: JSON.stringify({ publish_mode: mode }),
        }
      );
      setCategories((prev) =>
        prev.map((c) => (c.category === catSlug ? { ...c, publish_mode: updated.publish_mode } : c))
      );
      showStatus(`Category "${catSlug}" publish mode updated to ${mode}.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update publish mode");
    }
  };

  const handleToggleSource = async (source: SourceRecord) => {
    try {
      const res = await apiFetch<{ source: SourceRecord }>(
        `/api/sources/${encodeURIComponent(source.id)}`,
        token,
        {
          method: "PUT",
          body: JSON.stringify({ enabled: !source.enabled }),
        }
      );
      setSources((prev) => prev.map((s) => (s.id === source.id ? res.source : s)));
      showStatus(`${res.source.name} ${res.source.enabled ? "enabled" : "disabled"}.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to toggle source");
    }
  };

  const handlePollIntervalChange = async (source: SourceRecord, nextMins: number) => {
    if (!Number.isFinite(nextMins) || nextMins < 5) return;
    try {
      const res = await apiFetch<{ source: SourceRecord }>(
        `/api/sources/${encodeURIComponent(source.id)}`,
        token,
        {
          method: "PUT",
          body: JSON.stringify({ poll_frequency_minutes: nextMins }),
        }
      );
      setSources((prev) => prev.map((s) => (s.id === source.id ? res.source : s)));
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to update poll frequency");
    }
  };

  const handleDeleteSource = async (source: SourceRecord) => {
    try {
      await apiFetch(`/api/sources/${encodeURIComponent(source.id)}`, token, {
        method: "DELETE",
      });
      setSources((prev) => prev.filter((s) => s.id !== source.id));
      showStatus(`Removed connector ${source.name}.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete source");
    }
  };

  const handleRunPreviewCheck = async () => {
    setIsPreviewing(true);
    setTestResult(null);
    try {
      const res = await apiFetch<{ raw_sample: unknown; mapped_sample: unknown }>(
        "/api/sources/draft/preview",
        token,
        {
          method: "POST",
          body: JSON.stringify({
            base_url: newSourceUrl,
            type: newSourceType,
            category: targetCategory,
            field_mapping: {
              title: mapTitle,
              org: mapOrg,
              deadline: mapDeadline,
              link: mapLink,
            },
          }),
        }
      );
      setTestResult(JSON.stringify(res.mapped_sample, null, 2));
    } catch (err: unknown) {
      setTestResult(`Error: ${err instanceof Error ? err.message : "Preview check failed"}`);
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleSaveSource = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const derivedKey =
        newSourceKey.trim() ||
        newSourceName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_")
          .replace(/^_|_$/g, "");

      const res = await apiFetch<{ source: SourceRecord }>("/api/sources", token, {
        method: "POST",
        body: JSON.stringify({
          source_key: derivedKey,
          name: newSourceName,
          category: targetCategory,
          type: newSourceType,
          base_url: newSourceUrl,
          auth_config: newSourceAuthKey.trim() ? { bearer_token: newSourceAuthKey.trim() } : undefined,
          field_mapping: {
            title: mapTitle,
            org: mapOrg,
            deadline: mapDeadline,
            link: mapLink,
          },
          poll_frequency_minutes: pollInterval,
        }),
      });

      setSources((prev) => [...prev, res.source]);
      setShowAddModal(false);
      setNewSourceKey("");
      setNewSourceName("");
      setNewSourceUrl("");
      setNewSourceAuthKey("");
      setTestResult(null);
      showStatus(`Connector "${res.source.name}" saved.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save connector");
    }
  };

  const activeSources = sources.filter((s) => !s.parked);
  const parkedSources = sources.filter((s) => s.parked);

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
              Manage all 13 Document 4 categories, 13 active connectors, parked future sources, polling intervals, and publish modes.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-sm"
          >
            <span>🔌</span> Add Source Plug-in
          </button>
        </div>

        {statusMsg && (
          <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
            {errorMsg}
          </div>
        )}

        {isLoading ? (
          <div className="p-10 text-center text-xs text-slate-400 font-mono bg-slate-900 border border-slate-800 rounded-xl">
            Loading categories & source registry...
          </div>
        ) : (
          <>
            {/* Categories & Active Sources Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {categories.map((cat) => {
                const catSources = activeSources.filter((s) => s.category === cat.category);
                return (
                  <div key={cat.category} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <span>{cat.emoji}</span>
                          <span>{cat.label}</span>
                          <button
                            type="button"
                            onClick={() => handleToggleCategoryEnabled(cat)}
                            className={`text-[10px] font-mono px-1.5 py-0.5 rounded border ${
                              cat.enabled
                                ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                : "bg-slate-800 text-slate-400 border-slate-700"
                            }`}
                          >
                            {cat.enabled ? "Enabled" : "Paused"}
                          </button>
                        </h3>
                        <span className="text-[11px] text-slate-400">
                          {cat.manual_only
                            ? "Manual entry only this phase (Document 4)"
                            : `${catSources.filter((s) => s.enabled).length} active of ${catSources.length} connectors`}
                        </span>
                      </div>

                      <div className="text-right">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                          Publish Mode
                        </span>
                        <select
                          value={cat.publish_mode}
                          onChange={(e) => handleModeChange(cat.category, e.target.value as PublishMode)}
                          className="text-xs bg-slate-800 border border-slate-700 rounded px-2 py-1 text-slate-200"
                        >
                          <option value="manual_approval">Manual Approval</option>
                          <option value="auto_publish">Auto-Publish</option>
                        </select>
                      </div>
                    </div>

                    {catSources.length > 0 && (
                      <div className="space-y-2 border-t border-slate-800 pt-3">
                        {catSources.map((s) => (
                          <div
                            key={s.id}
                            className={`flex items-center justify-between gap-2 p-2.5 rounded bg-slate-950/60 border border-slate-800 text-xs transition-opacity ${
                              !s.enabled ? "opacity-50" : ""
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span title={s.health}>
                                {s.health === "healthy" ? "✅" : s.health === "stale" ? "⚠️" : "❌"}
                              </span>
                              <div className="min-w-0">
                                <div className="font-medium text-slate-200 truncate">{s.name}</div>
                                <div className="text-[10px] text-slate-500 flex items-center gap-1.5 flex-wrap">
                                  <span>{s.type}</span>
                                  <span>•</span>
                                  <span>Poll:</span>
                                  <input
                                    type="number"
                                    min={5}
                                    value={s.poll_frequency_minutes}
                                    onChange={(e) => handlePollIntervalChange(s, Number(e.target.value))}
                                    className="w-12 bg-slate-900 border border-slate-700 rounded px-1 py-0.2 text-slate-200 font-mono"
                                  />
                                  <span>mins</span>
                                  {s.has_auth && <span>• Auth Key Set</span>}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <label className="relative inline-flex items-center cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={s.enabled}
                                  onChange={() => handleToggleSource(s)}
                                  className="sr-only peer"
                                />
                                <div className="w-8 h-4 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-blue-600"></div>
                              </label>
                              <button
                                type="button"
                                onClick={() => handleDeleteSource(s)}
                                className="text-[11px] text-slate-500 hover:text-rose-400"
                                title="Remove connector"
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Future / Parked Sources (Document 2 §2B & Document 4 §Future) */}
            {parkedSources.length > 0 && (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <span>⏸️</span> Parked / Future Sources (Document 4)
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Pre-filled, disabled connectors kept ready for activation when API access or ToS clearance is obtained.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {parkedSources.map((s) => (
                    <div
                      key={s.id}
                      className="p-3 rounded-lg bg-slate-950/60 border border-slate-800 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-semibold text-slate-200">
                          {s.name}{" "}
                          <span className="text-[10px] font-mono text-slate-400">({s.category})</span>
                        </div>
                        {s.parked_reason && (
                          <div className="text-[11px] text-slate-400">{s.parked_reason}</div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleSource(s)}
                        className="px-2.5 py-1 rounded text-[11px] bg-slate-800 hover:bg-blue-600 text-slate-300 hover:text-white border border-slate-700 shrink-0 transition-colors"
                      >
                        Activate
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Add Source Plug-in Modal */}
        {showAddModal && (
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 max-w-lg w-full space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center pb-2 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <span>🔌</span> Add Source Connector Plug-in
                </h3>
                <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">
                  ✕
                </button>
              </div>

              <form onSubmit={handleSaveSource} className="space-y-3.5 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 font-medium block mb-1">Target Category</label>
                    <select
                      value={targetCategory}
                      onChange={(e) => setTargetCategory(e.target.value as CategorySlug)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white"
                    >
                      {categories.map((c) => (
                        <option key={c.category} value={c.category}>
                          {c.emoji} {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-slate-300 font-medium block mb-1">Source Key</label>
                    <input
                      placeholder="e.g. workday_jobs"
                      value={newSourceKey}
                      onChange={(e) => setNewSourceKey(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 font-medium block mb-1">Connector Type</label>
                    <select
                      value={newSourceType}
                      onChange={(e) => setNewSourceType(e.target.value as SourceType)}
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
                    placeholder="https://api.example.com/v1/opportunities"
                    value={newSourceUrl}
                    onChange={(e) => setNewSourceUrl(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-medium block mb-1">
                    API Auth Key / Bearer Token{" "}
                    <span className="text-slate-500 font-normal">(Stored server-side only)</span>
                  </label>
                  <input
                    type="password"
                    placeholder="Optional bearer token or API secret"
                    value={newSourceAuthKey}
                    onChange={(e) => setNewSourceAuthKey(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-2 text-white"
                  />
                </div>

                <div>
                  <label className="text-slate-300 font-medium block mb-1">Field Mapping (Normalized Schema)</label>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      placeholder="title field"
                      value={mapTitle}
                      onChange={(e) => setMapTitle(e.target.value)}
                      className="bg-slate-800 border border-slate-700 rounded p-1.5 text-white font-mono"
                    />
                    <input
                      placeholder="org field"
                      value={mapOrg}
                      onChange={(e) => setMapOrg(e.target.value)}
                      className="bg-slate-800 border border-slate-700 rounded p-1.5 text-white font-mono"
                    />
                    <input
                      placeholder="deadline field"
                      value={mapDeadline}
                      onChange={(e) => setMapDeadline(e.target.value)}
                      className="bg-slate-800 border border-slate-700 rounded p-1.5 text-white font-mono"
                    />
                    <input
                      placeholder="link field"
                      value={mapLink}
                      onChange={(e) => setMapLink(e.target.value)}
                      className="bg-slate-800 border border-slate-700 rounded p-1.5 text-white font-mono"
                    />
                  </div>
                </div>

                {testResult && (
                  <pre className="p-2.5 rounded bg-blue-950/40 border border-blue-800/60 text-blue-300 text-[11px] font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap">
                    {testResult}
                  </pre>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                  <button
                    type="button"
                    disabled={isPreviewing || !newSourceUrl}
                    onClick={handleRunPreviewCheck}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-lg border border-slate-700 disabled:opacity-50"
                  >
                    {isPreviewing ? "Testing..." : "Run Preview Check"}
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
