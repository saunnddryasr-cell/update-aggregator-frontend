import React, { useState, useEffect, useCallback } from "react";
import Head from "next/head";
import { apiFetch, ApiError, safeExternalHref } from "@/lib/api";
import { CATEGORY_META, getCategoryMeta } from "@/lib/templates";
import { CategorySlug, PublishLogEntry } from "@/types";

interface PublishLogPageProps {
  token: string;
  onUnauthorized?: () => void;
}

export default function PublishLogPage({ token, onUnauthorized }: PublishLogPageProps) {
  const [logs, setLogs] = useState<PublishLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPlatform, setFilterPlatform] = useState("all");
  const [filterCategory, setFilterCategory] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadLogs = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams();
      if (filterCategory) qs.set("category", filterCategory);
      if (filterPlatform !== "all") qs.set("platform", filterPlatform);
      if (fromDate) qs.set("from", fromDate);
      if (toDate) qs.set("to", toDate);
      if (searchTerm.trim()) qs.set("q", searchTerm.trim());

      const res = await apiFetch<{ entries: PublishLogEntry[]; total: number }>(
        `/api/publish-log?${qs.toString()}`,
        token
      );
      setLogs(res.entries);
      setTotal(res.total);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.();
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : "Failed to load publish log");
    } finally {
      setIsLoading(false);
    }
  }, [token, filterCategory, filterPlatform, fromDate, toDate, searchTerm, onUnauthorized]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  return (
    <>
      <Head>
        <title>Publish Log & History — Update Aggregator Pipeline</title>
      </Head>

      <div className="space-y-6 max-w-5xl">
        <div className="flex flex-col gap-4 pb-4 border-b border-slate-800">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-white">Publish Log & Dispatch History</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Auditable chronological record of broadcast dispatches ({total} matching entries).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Search title, org, publisher..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="text-xs bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-blue-500 w-52"
            />
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="text-xs bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-slate-300"
            >
              <option value="">All Categories</option>
              {(Object.keys(CATEGORY_META) as CategorySlug[]).map((slug) => (
                <option key={slug} value={slug}>
                  {CATEGORY_META[slug].emoji} {CATEGORY_META[slug].label}
                </option>
              ))}
            </select>
            <select
              value={filterPlatform}
              onChange={(e) => setFilterPlatform(e.target.value)}
              className="text-xs bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-slate-300"
            >
              <option value="all">All Platforms</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="telegram">Telegram</option>
              <option value="community">Community</option>
            </select>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              title="From date"
              className="text-xs bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-300"
            />
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              title="To date"
              className="text-xs bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-300"
            />
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
            {errorMsg}
          </div>
        )}

        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/50 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="p-3.5">Dispatched At</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Title & Organization</th>
                <th className="p-3.5">Platform / Channel</th>
                <th className="p-3.5">Published By</th>
                <th className="p-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 font-mono">
                    Loading GET /api/publish-log...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    No matching publish log entries found.
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const raw = log.post.raw_record;
                  const meta = getCategoryMeta(raw.category);
                  return (
                    <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="p-3.5 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                        {log.published_at.replace("T", " ").slice(0, 16)}
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/20 whitespace-nowrap">
                          {meta.emoji} {meta.label}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="font-medium text-white flex items-center gap-1.5">
                          {raw.title}
                          <a
                            href={safeExternalHref(raw.link)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-slate-500 hover:text-blue-400 text-[10px]"
                          >
                            ↗
                          </a>
                        </div>
                        <div className="text-slate-400 text-[11px]">{raw.org}</div>
                      </td>
                      <td className="p-3.5">
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 text-[10px] font-mono border border-slate-700 capitalize">
                          {log.platform}
                        </span>
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">{log.channel_id}</div>
                      </td>
                      <td className="p-3.5 text-slate-300 font-mono text-[11px]">{log.published_by}</td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <span className="text-emerald-400 font-semibold text-xs">✓ Dispatched</span>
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
