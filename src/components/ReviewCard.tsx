import React, { useState, useEffect } from "react";
import { PlatformKey, PostVariants, ReviewQueueItem } from "@/types";
import { getCategoryMeta } from "@/lib/templates";
import { safeExternalHref } from "@/lib/api";

interface ReviewCardProps {
  item: ReviewQueueItem;
  onSaveEdit: (postId: string, bodyText: string, rawId: string, platform: PlatformKey) => Promise<void>;
  onApprove: (id: string, variants: PostVariants) => Promise<void>;
  onReject: (id: string) => Promise<void>;
  onSnooze: (id: string) => Promise<void>;
}

export const ReviewCard: React.FC<ReviewCardProps> = ({
  item,
  onSaveEdit,
  onApprove,
  onReject,
  onSnooze,
}) => {
  const [activeTab, setActiveTab] = useState<PlatformKey>("whatsapp");
  const [variants, setVariants] = useState<PostVariants>(item.variants);
  const [isBusy, setIsBusy] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setVariants(item.variants);
  }, [item.id, item.variants]);

  const raw = item.raw_record;
  const { emoji, label } = getCategoryMeta(raw.category);
  const isUrgent = raw.category === "admit_card" || raw.category === "exam_notification";
  const activePostId = item.posts[activeTab]?.id || item.id;
  const isDirty = variants[activeTab] !== item.variants[activeTab];

  const handleTextChange = (text: string) => {
    setVariants((prev) => ({ ...prev, [activeTab]: text }));
    setSavedNotice(false);
  };

  const handleSaveCurrentTab = async () => {
    setIsSavingEdit(true);
    try {
      await onSaveEdit(activePostId, variants[activeTab], item.id, activeTab);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleApproveClick = async () => {
    setIsBusy(true);
    try {
      await onApprove(item.id, variants);
    } finally {
      setIsBusy(false);
    }
  };

  const handleRejectClick = async () => {
    setIsBusy(true);
    try {
      await onReject(item.id);
    } finally {
      setIsBusy(false);
    }
  };

  const handleSnoozeClick = async () => {
    setIsBusy(true);
    try {
      await onSnooze(item.id);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <article className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm hover:border-slate-700 transition-all">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 mb-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-semibold border flex items-center gap-1.5 ${
                isUrgent
                  ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
                  : "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
              }`}
            >
              {isUrgent && <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>}
              <span>{emoji}</span>
              <span>{label}</span>
            </span>
            {raw.confidence !== undefined && (
              <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-slate-800 text-slate-300">
                Confidence: {raw.confidence}%
              </span>
            )}
            <span className="text-xs text-slate-500 font-mono">
              Source: {raw.sourceName} • {raw.scrapedAt.slice(0, 10)}
            </span>
          </div>

          <h3 className="text-base font-bold text-white">{raw.title}</h3>

          <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
            <span>
              🏛️ <strong>{raw.org}</strong>
            </span>
            {raw.location && <span>📍 {raw.location}</span>}
            {raw.eligibility && <span>🎓 {raw.eligibility}</span>}
            {raw.deadline && (
              <span className={`${isUrgent ? "text-rose-400" : "text-amber-400"} font-medium`}>
                ⏳ Deadline: {raw.deadline}
              </span>
            )}
          </div>
        </div>

        <a
          href={safeExternalHref(raw.link)}
          target="_blank"
          rel="noopener noreferrer"
          className="px-2.5 py-1 text-xs rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 flex items-center gap-1 shrink-0 transition-colors"
        >
          <span>Source Portal</span> ↗
        </a>
      </div>

      {/* Platform Variants Selector & Live Editor */}
      <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2 mb-3">
          <div className="flex items-center gap-1 flex-wrap">
            {(["whatsapp", "telegram", "community"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1 rounded text-xs font-medium capitalize transition-all ${
                  activeTab === tab
                    ? "bg-blue-600 text-white font-semibold shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {tab === "whatsapp"
                  ? "WhatsApp (Short)"
                  : tab === "telegram"
                  ? "Telegram (Markdown)"
                  : "Community (Detailed)"}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {savedNotice && (
              <span className="text-[11px] text-emerald-400 font-mono">Saved to draft ✓</span>
            )}
            {isDirty && (
              <button
                type="button"
                disabled={isSavingEdit}
                onClick={handleSaveCurrentTab}
                className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-blue-300 border border-blue-500/30 text-[11px] font-medium disabled:opacity-50"
              >
                {isSavingEdit ? "Saving..." : "Save Edit (PUT /api/posts/:id)"}
              </button>
            )}
          </div>
        </div>

        <textarea
          rows={6}
          value={variants[activeTab]}
          onChange={(e) => handleTextChange(e.target.value)}
          className="w-full text-xs font-mono bg-slate-900 border border-slate-800 rounded-md p-3 text-slate-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 leading-relaxed"
        />
      </div>

      {/* Card Actions & Publish Targets */}
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-slate-800/60">
        <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
          <span>Targets:</span>
          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
            WhatsApp Channel
          </span>
          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
            Telegram Bot
          </span>
          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
            Community Forum
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRejectClick}
            disabled={isBusy}
            className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg border border-slate-800 hover:border-rose-500/30 transition-all disabled:opacity-50"
            title="Shortcut: R"
          >
            Reject (R)
          </button>
          <button
            type="button"
            onClick={handleSnoozeClick}
            disabled={isBusy}
            className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-amber-400 hover:bg-amber-500/10 rounded-lg border border-slate-800 hover:border-amber-500/30 transition-all disabled:opacity-50"
            title="Shortcut: S"
          >
            Snooze (S)
          </button>
          <button
            type="button"
            onClick={handleApproveClick}
            disabled={isBusy}
            className="px-4 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-all shadow-sm shadow-emerald-500/20 flex items-center gap-1.5 disabled:opacity-50"
            title="Shortcut: A"
          >
            <span>✓</span> {isBusy ? "Publishing..." : "Approve & Publish (A)"}
          </button>
        </div>
      </div>
    </article>
  );
};
