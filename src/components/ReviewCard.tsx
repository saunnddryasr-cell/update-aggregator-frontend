import React, { useState } from "react";
import { PostItem, PostVariants } from "../types";

interface ReviewCardProps {
  item: PostItem;
  onApprove: (id: string, variants: PostVariants) => Promise<void>;
  onReject: (id: string) => void;
  onSnooze: (id: string) => void;
}

export const ReviewCard: React.FC<ReviewCardProps> = ({
  item,
  onApprove,
  onReject,
  onSnooze,
}) => {
  const [activeTab, setActiveTab] = useState<keyof PostVariants>("whatsapp");
  const [variants, setVariants] = useState<PostVariants>(item.variants);
  const [isPublishing, setIsPublishing] = useState(false);

  const handleTextChange = (text: string) => {
    setVariants((prev) => ({ ...prev, [activeTab]: text }));
  };

  const handleApproveClick = async () => {
    setIsPublishing(true);
    try {
      await onApprove(item.id, variants);
    } finally {
      setIsPublishing(false);
    }
  };

  const isUrgent = item.category.toLowerCase().includes("admit") || item.category.toLowerCase().includes("urgent");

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
              {item.category}
            </span>
            <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-slate-800 text-slate-300">
              Confidence: {item.confidence}%
            </span>
            <span className="text-xs text-slate-500 font-mono">Ingested: {item.ingestedAt}</span>
          </div>

          <h3 className="text-base font-bold text-white">{item.title}</h3>

          <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
            <span>🏛️ <strong>{item.org}</strong></span>
            {item.location && <span>📍 {item.location}</span>}
            {item.eligibility && <span>🎓 {item.eligibility}</span>}
            <span className={`${isUrgent ? "text-rose-400" : "text-amber-400"} font-medium`}>
              ⏳ Deadline: {item.deadline}
            </span>
          </div>
        </div>

        <a
          href={item.sourceLink}
          target="_blank"
          rel="noopener noreferrer"
          className="px-2.5 py-1 text-xs rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 flex items-center gap-1 shrink-0 transition-colors"
        >
          <span>Source Portal</span> ↗
        </a>
      </div>

      {/* Platform Variants Selector & Live Editor */}
      <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-3">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
          <div className="flex items-center gap-1">
            {(["whatsapp", "telegram", "community"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1 rounded text-xs font-medium capitalize transition-all ${
                  activeTab === tab
                    ? "bg-blue-600 text-white font-semibold shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {tab === "whatsapp" ? "WhatsApp (Short)" : tab === "telegram" ? "Telegram (Markdown)" : "Community (Detailed)"}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-slate-400 italic">Inline edits sync to payload</span>
        </div>

        <textarea
          rows={5}
          value={variants[activeTab]}
          onChange={(e) => handleTextChange(e.target.value)}
          className="w-full text-xs font-mono bg-slate-900 border border-slate-800 rounded-md p-3 text-slate-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 leading-relaxed"
        />
      </div>

      {/* Card Actions & Publish Targets */}
      <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-800/60">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>Targets:</span>
          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
            WhatsApp Channel
          </span>
          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">
            Telegram Bot
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onReject(item.id)}
            disabled={isPublishing}
            className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg border border-slate-800 hover:border-rose-500/30 transition-all disabled:opacity-50"
            title="Shortcut: R"
          >
            Reject (R)
          </button>
          <button
            onClick={() => onSnooze(item.id)}
            disabled={isPublishing}
            className="px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-amber-400 hover:bg-amber-500/10 rounded-lg border border-slate-800 hover:border-amber-500/30 transition-all disabled:opacity-50"
            title="Shortcut: S"
          >
            Snooze (S)
          </button>
          <button
            onClick={handleApproveClick}
            disabled={isPublishing}
            className="px-4 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg transition-all shadow-sm shadow-emerald-500/20 flex items-center gap-1.5 disabled:opacity-50"
            title="Shortcut: A"
          >
            <span>✓</span> {isPublishing ? "Publishing..." : "Approve & Publish (A)"}
          </button>
        </div>
      </div>
    </article>
  );
};
