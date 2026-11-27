import React, { useState, useEffect } from "react";
import Head from "next/head";
import { ReviewCard } from "@/components/ReviewCard";
import { PostItem, PostVariants } from "@/types";

interface ReviewQueuePageProps {
  onQueueCountChange?: (count: number) => void;
}

const INITIAL_QUEUE_DATA: PostItem[] = [
  {
    id: "item_post_101",
    category: "Jobs & Hiring",
    title: "Associate Software Engineer — Cloud Infrastructure",
    org: "Google",
    description: "Opportunity to build high-scale cloud backend services and distributed systems.",
    deadline: "Dec 15, 2026",
    location: "Bangalore / Hyderabad (Hybrid)",
    eligibility: "2025 & 2026 Graduating Batches (B.Tech/B.E)",
    sourceLink: "https://careers.google.com",
    confidence: 98,
    ingestedAt: "12 mins ago",
    variants: {
      whatsapp: `🚨 *Jobs: Associate Software Engineer*\n🏛️ *Org:* Google\n📍 *Location:* Bangalore / Hyderabad (Hybrid)\n🎓 *Eligibility:* 2025 & 2026 Graduating Batches\n⏳ *Deadline:* Dec 15, 2026\n\n👉 *Apply / Details:* https://careers.google.com`,
      telegram: `🚀 *Associate Software Engineer* | *Google*\n🏷️ _Jobs & Hiring_\n\n📌 *Summary:* Opportunity to work on distributed cloud infrastructure.\n📍 *Location:* Bangalore / Hyderabad\n🎯 *Eligibility:* 2025 & 2026 Batches\n⏰ *Deadline:* \`Dec 15, 2026\`\n\n🔗 [Click Here to View & Apply](https://careers.google.com)\n\n---\n#Jobs #Google #Opportunities`,
      community: `## 📢 [Jobs] Associate Software Engineer — Google\n\n> **Application Deadline:** Dec 15, 2026\n> **Location:** Bangalore / Hyderabad\n> **Source Link:** [Careers Portal](https://careers.google.com)\n\n### 📌 Overview\nOpportunity to build high-scale cloud backend services.\n\n### 🎯 Eligibility\n- Batches: 2025 & 2026 B.Tech/B.E graduates\n- Minimum GPA: 7.0/10\n\n*Verified via Update Aggregator Pipeline*`,
    },
  },
  {
    id: "item_post_102",
    category: "Admit Card / Urgent",
    title: "GATE 2027 Hall Ticket & Admit Card Download Live",
    org: "IIT Roorkee / GATE Office",
    description: "Admit cards for GATE 2027 examination are now available for registered candidates.",
    deadline: "Feb 07, 2027",
    location: "National Examination Centers",
    eligibility: "All Registered GATE Applicants",
    sourceLink: "https://gate.iitr.ac.in",
    confidence: 99,
    ingestedAt: "35 mins ago",
    variants: {
      whatsapp: `⚠️ *Admit Card: GATE 2027 Hall Ticket Download Live*\n🏛️ *Org:* IIT Roorkee / GATE Office\n📍 *Location:* National Exam Centers\n🚨 *Exam Date:* Feb 07, 2027\n\n👉 *Download Card:* https://gate.iitr.ac.in`,
      telegram: `⚠️ *GATE 2027 Hall Ticket Out* | *IIT Roorkee*\n🏷️ _Admit Card / Exam_\n\n📌 *Status:* Admit cards now downloadable on the official portal.\n🚨 *Exam Date:* \`Feb 07, 2027\`\n\n🔗 [Download Admit Card Directly](https://gate.iitr.ac.in)\n\n---\n#GATE2027 #AdmitCard #IITRoorkee`,
      community: `## 🚨 [Admit Card] GATE 2027 Hall Ticket & Admit Card Download\n\n> **Exam Date:** Feb 07, 2027\n> **Portal Link:** [GATE Portal](https://gate.iitr.ac.in)\n\n### 📌 Important Instructions\nDownload your hall ticket and verify photograph, signature, and exam center code immediately. Report discrepancies to the helpdesk.`,
    },
  },
  {
    id: "item_post_103",
    category: "Scholarships",
    title: "Global AI & Quantum Fellowship 2027",
    org: "Indian Institute of Science (IISc)",
    description: "Full research fellowship covering stipend and tuition for quantum computational research.",
    deadline: "Jan 20, 2027",
    location: "Bangalore",
    eligibility: "Final year undergrads & Masters candidates",
    sourceLink: "https://iisc.ac.in/fellowships",
    confidence: 94,
    ingestedAt: "1 hour ago",
    variants: {
      whatsapp: `🌟 *Scholarship: Global AI & Quantum Fellowship 2027*\n🏛️ *Org:* IISc Bangalore\n📍 *Location:* Bangalore\n🎓 *Eligibility:* Final year undergrads & Masters\n⏳ *Deadline:* Jan 20, 2027\n\n👉 *Details:* https://iisc.ac.in/fellowships`,
      telegram: `🌟 *Global AI & Quantum Fellowship 2027* | *IISc*\n🏷️ _Scholarships_\n\n📌 *Overview:* Full research fellowship covering stipend and tuition.\n⏰ *Deadline:* \`Jan 20, 2027\`\n\n🔗 [Explore Fellowship Details](https://iisc.ac.in/fellowships)\n\n---\n#Scholarship #IISc #Research`,
      community: `## 🌟 [Scholarship] Global AI & Quantum Fellowship 2027 — IISc\n\n> **Deadline:** Jan 20, 2027\n> **Institute:** IISc Bangalore\n> **Link:** [Fellowship Portal](https://iisc.ac.in/fellowships)\n\n### 📌 Fellowship Scope\nFull financial coverage for students pursuing computational intelligence and quantum research.`,
    },
  },
];

export default function ReviewQueuePage({ onQueueCountChange }: ReviewQueuePageProps) {
  const [items, setItems] = useState<PostItem[]>(INITIAL_QUEUE_DATA);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  useEffect(() => {
    onQueueCountChange?.(items.length);
  }, [items.length, onQueueCountChange]);

  // Global Keyboard Shortcuts (A: Approve first, R: Reject first, S: Snooze first)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes((e.target as HTMLElement).tagName)) return;
      if (!items.length) return;

      const firstId = items[0].id;
      if (e.key === "a" || e.key === "A") {
        handleApprove(firstId, items[0].variants);
      } else if (e.key === "r" || e.key === "R") {
        handleReject(firstId);
      } else if (e.key === "s" || e.key === "S") {
        handleSnooze(firstId);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [items]);

  const showNotification = (msg: string) => {
    setBannerMsg(msg);
    setTimeout(() => setBannerMsg(null), 4000);
  };

  const handleApprove = async (id: string, variants: PostVariants) => {
    // Simulated PUT /api/posts/:id
    showNotification(`Post ${id} approved and dispatched to WhatsApp & Telegram channels!`);
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleReject = (id: string) => {
    showNotification(`Post ${id} rejected and removed from queue.`);
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleSnooze = (id: string) => {
    showNotification(`Post ${id} snoozed for 4 hours.`);
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleBulkApprove = async () => {
    // Simulated POST /api/posts/bulk-approve
    showNotification(`All ${items.length} items bulk-approved and published!`);
    setItems([]);
  };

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

          <div className="flex items-center gap-2.5">
            {items.length > 0 && (
              <button
                onClick={handleBulkApprove}
                className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <span>🚀</span> Bulk Approve All
              </button>
            )}
            <button
              onClick={() => setItems([])}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded-lg border border-slate-700 transition-colors"
            >
              Clear Queue
            </button>
          </div>
        </div>

        {/* Notification Banner */}
        {bannerMsg && (
          <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between animate-fadeIn">
            <span>{bannerMsg}</span>
            <button onClick={() => setBannerMsg(null)} className="text-emerald-400 hover:text-white">
              ✕
            </button>
          </div>
        )}

        {/* Cards Queue */}
        {items.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-xs bg-slate-900 border border-slate-800 rounded-xl space-y-2">
            <div className="text-2xl">✨</div>
            <div className="font-semibold text-slate-300">All caught up!</div>
            <div>The Review Queue is currently empty. Automated connectors will deposit new candidate records here.</div>
          </div>
        ) : (
          <div className="space-y-5">
            {items.map((item) => (
              <ReviewCard
                key={item.id}
                item={item}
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
