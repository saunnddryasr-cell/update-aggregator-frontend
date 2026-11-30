import React, { useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { apiFetch, ApiError } from "@/lib/api";
import { CATEGORY_META } from "@/lib/templates";
import { CategorySlug, ManualEntryPayload } from "@/types";

interface ManualEntryPageProps {
  token: string;
  onUnauthorized?: () => void;
}

export default function ManualEntryPage({ token, onUnauthorized }: ManualEntryPageProps) {
  const router = useRouter();
  const [formData, setFormData] = useState<ManualEntryPayload>({
    category: "college_admission",
    title: "",
    org: "",
    description: "",
    deadline: "",
    link: "",
    location: "",
    eligibility: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultState, setResultState] = useState<{ autoPublished: boolean } | null>(null);
  const redirectTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await apiFetch<{ auto_published: boolean }>("/api/manual-entries", token, {
        method: "POST",
        body: JSON.stringify(formData),
      });
      setResultState({ autoPublished: res.auto_published });
      redirectTimerRef.current = setTimeout(() => {
        router.push(res.auto_published ? "/publish-log" : "/review").catch(() => {});
      }, 1400);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.();
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to submit manual entry");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Head>
        <title>Manual Submission — Update Aggregator Pipeline</title>
      </Head>

      <div className="space-y-6 max-w-4xl">
        <div className="pb-4 border-b border-slate-800">
          <h2 className="text-lg font-bold text-white">Manual Opportunity Submission</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Injects an unlisted opportunity into the normalized schema and formats WhatsApp, Telegram, and Community variants on the backend.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
            {error}
          </div>
        )}

        {resultState ? (
          <div className="p-6 bg-slate-900 border border-emerald-500/40 rounded-xl text-center space-y-2">
            <div className="text-2xl text-emerald-400">✓</div>
            <h3 className="text-sm font-bold text-white">Entry Successfully Ingested!</h3>
            <p className="text-xs text-slate-400">
              {resultState.autoPublished
                ? "Category is set to Auto-Publish — formatted and logged directly to Publish Log."
                : "Dispatched via POST /api/manual-entries. Redirecting to Review Queue..."}
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Category <span className="text-rose-400">*</span>
                </label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value as CategorySlug })}
                  className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                >
                  {(Object.keys(CATEGORY_META) as CategorySlug[]).map((slug) => {
                    const meta = CATEGORY_META[slug];
                    return (
                      <option key={slug} value={slug}>
                        {meta.emoji} {meta.label}
                        {meta.manualOnly ? " (Manual-Only Category)" : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Organization / Hiring Entity <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Microsoft India, DRDO, IIT Madras"
                  value={formData.org}
                  onChange={(e) => setFormData({ ...formData, org: e.target.value })}
                  className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Update / Role Title <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. B.Tech Admissions 2027 Counselling Schedule"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Location / Working Mode</label>
                <input
                  type="text"
                  placeholder="e.g. Online / Bangalore / Pan-India"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Eligibility Criteria</label>
                <input
                  type="text"
                  placeholder="e.g. 2025/2026 Batch, Minimum 60% aggregate"
                  value={formData.eligibility}
                  onChange={(e) => setFormData({ ...formData, eligibility: e.target.value })}
                  className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Application Deadline</label>
                <input
                  type="text"
                  placeholder="e.g. 15 Mar 2026"
                  value={formData.deadline}
                  onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                  className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Official Verification Link <span className="text-rose-400">*</span>
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={formData.link}
                  onChange={(e) => setFormData({ ...formData, link: e.target.value })}
                  className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Summary Description <span className="text-rose-400">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Provide a concise description (automatically formatted for WhatsApp, Telegram Markdown, and Community)..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">
                Dispatches to <code className="font-mono text-blue-400">POST /api/manual-entries</code>
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg shadow-md shadow-blue-500/20 transition-all disabled:opacity-50"
              >
                {isSubmitting ? "Formatting & Ingesting..." : "Save & Format Entry ↗"}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
