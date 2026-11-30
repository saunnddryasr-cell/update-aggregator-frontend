import React, { useState, useEffect, useCallback } from "react";
import Head from "next/head";
import { ReviewCard } from "@/components/ReviewCard";
import { apiFetch, ApiError } from "@/lib/api";
import { CATEGORY_META } from "@/lib/templates";
import { CategorySlug, PlatformKey, PostVariants, ReviewQueueItem } from "@/types";

interface ReviewQueuePageProps {
  token: string;
  onQueueCountChange?: (count: number) => void;
  onUnauthorized?: () => void;
}

export default function ReviewQueuePage({
  token,
  onQueueCountChange,
  onUnauthorized,
}: ReviewQueuePageProps) {
  const [items, setItems] = useState<ReviewQueueItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(null), 4000);
  };

  const loadQueue = useCallback(async () => {
    if (!token) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const qs = new URLSearchParams({ status: "pending" });
      if (selectedCategory) qs.set("category", selectedCategory);
      const data = await apiFetch<{ items: ReviewQueueItem[]; total: number }>(
        `/api/posts?${qs.toString()}`,
        token
      );
      setItems(data.items);
      onQueueCountChange?.(data.total);
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.();
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : "Failed to load review queue");
    } finally {
      setIsLoading(false);
    }
  }, [token, selectedCategory, onQueueCountChange, onUnauthorized]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const handleSaveEdit = async (
    postId: string,
    bodyText: string,
    rawId: string,
    platform: PlatformKey
  ) => {
    try {
      await apiFetch(`/api/posts/${encodeURIComponent(postId)}`, token, {
        method: "PUT",
        body: JSON.stringify({ body_text: bodyText }),
      });
      setItems((prev) =>
        prev.map((item) =>
          item.id === rawId
            ? { ...item, variants: { ...item.variants, [platform]: bodyText } }
            : item
        )
      );
      showNotification(`Updated ${platform} draft for ${rawId}.`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save post edit");
    }
  };

  const handleApprove = useCallback(
    async (id: string, variants: PostVariants) => {
      try {
        await apiFetch(`/api/posts/${encodeURIComponent(id)}/approve`, token, {
          method: "POST",
          body: JSON.stringify({ variants }),
        });
        setItems((prev) => {
          const next = prev.filter((i) => i.id !== id);
          onQueueCountChange?.(next.length);
          return next;
        });
        showNotification(`Post ${id} approved and dispatched to WhatsApp, Telegram & Community!`);
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : "Failed to approve post");
      }
    },
    [token, onQueueCountChange]
  );

  const handleReject = useCallback(
    async (id: string) => {
      try {
        await apiFetch(`/api/posts/${encodeURIComponent(id)}/reject`, token, {
          method: "POST",
        });
        setItems((prev) => {
          const next = prev.filter((i) => i.id !== id);
          onQueueCountChange?.(next.length);
          return next;
        });
        showNotification(`Post ${id} rejected and removed from queue.`);
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : "Failed to reject post");
      }
    },
    [token, onQueueCountChange]
  );

  const handleSnooze = useCallback(
    async (id: string) => {
      try {
        await apiFetch(`/api/posts/${encodeURIComponent(id)}/snooze`, token, {
          method: "POST",
        });
        setItems((prev) => {
          const next = prev.filter((i) => i.id !== id);
          onQueueCountChange?.(next.length);
          return next;
        });
        showNotification(`Post ${id} snoozed.`);
      } catch (err: unknown) {
        setErrorMsg(err instanceof Error ? err.message : "Failed to snooze post");
      }
    },
    [token, onQueueCountChange]
  );

  const handleBulkApprove = async () => {
    if (items.length === 0) return;
    try {
      const ids = items.map((i) => i.id);
      await apiFetch("/api/posts/bulk-approve", token, {
        method: "POST",
        body: JSON.stringify({ ids }),
      });
      showNotification(`All ${items.length} items bulk-approved and published!`);
      setItems([]);
      onQueueCountChange?.(0);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to bulk approve");
    }
  };

  // Global Keyboard Shortcuts (A: Approve first, R: Reject first, S: Snooze first)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (targetTag && ["INPUT", "TEXTAREA", "SELECT"].includes(targetTag)) return;
      if (!items.length) return;

      const first = items[0];
      if (e.key === "a" || e.key === "A") {
        handleApprove(first.id, first.variants);
      } else if (e.key === "r" || e.key === "R") {
        handleReject(first.id);
      } else if (e.key === "s" || e.key === "S") {
        handleSnooze(first.id);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [items, handleApprove, handleReject, handleSnooze]);

  return (
    <>
      <Head>
        <title>Review Queue — Update Aggregator Pipeline</title>
      </Head>

      <div className="space-y-6 max-w-5xl">
        {/* Header toolbar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">Review Queue</h2>
              <span className="px-2 py-0.5 rounded text-xs font-mono bg-blue-500/20 text-blue-400 border border-blue-500/30 font-semibold">
                {items.length} pending items
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Deduplicated candidate updates awaiting manual review and multi-channel publication.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200"
            >
              <option value="">All Categories</option>
              {(Object.keys(CATEGORY_META) as CategorySlug[]).map((slug) => (
                <option key={slug} value={slug}>
                  {CATEGORY_META[slug].emoji} {CATEGORY_META[slug].label}
                </option>
              ))}
            </select>

            {items.length > 0 && (
              <button
                type="button"
                onClick={handleBulkApprove}
                className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <span>🚀</span> Bulk Approve All
              </button>
            )}

            <button
              type="button"
              onClick={loadQueue}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg border border-slate-700 transition-colors"
            >
              Refresh
            </button>
          </div>
        </div>

        {/* Notification / Error Banners */}
        {bannerMsg && (
          <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
            <span>{bannerMsg}</span>
            <button onClick={() => setBannerMsg(null)} className="text-emerald-400 hover:text-white">
              ✕
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
            <span>{errorMsg}</span>
            <button onClick={() => setErrorMsg(null)} className="text-rose-400 hover:text-white">
              ✕
            </button>
          </div>
        )}

        {/* Cards Queue */}
        {isLoading ? (
          <div className="p-12 text-center text-slate-400 text-xs bg-slate-900 border border-slate-800 rounded-xl font-mono">
            Loading pending posts from GET /api/posts...
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs bg-slate-900 border border-slate-800 rounded-xl space-y-2">
            <div className="text-2xl">✨</div>
            <div className="font-semibold text-slate-300">All caught up!</div>
            <div>
              The Review Queue is currently empty. Automated connectors and manual submissions will deposit new candidate records here.
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {items.map((item) => (
              <ReviewCard
                key={item.id}
                item={item}
                onSaveEdit={handleSaveEdit}
                onApprove={handleApprove}
                onReject={handleReject}
                onSnooze={handleSnooze}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}
