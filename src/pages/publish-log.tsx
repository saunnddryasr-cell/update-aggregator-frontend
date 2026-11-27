import React, { useState } from "react";
import Head from "next/head";
import { PublishLogItem } from "@/types";

const INITIAL_LOGS: PublishLogItem[] = [
  {
    id: "log_101",
    timestamp: "Today, 19:42",
    category: "Jobs & Hiring",
    title: "Software Engineer II — Distributed Payments",
    org: "Stripe",
    platforms: ["WhatsApp Channel", "Telegram Bot"],
    publishedBy: "admin@pipeline.internal",
    reachEstimate: "2.4k reach",
    sourceLink: "https://stripe.com/jobs",
  },
  {
    id: "log_102",
    timestamp: "Today, 16:15",
    category: "Scholarships",
    title: "Summer Research Fellowship 2027",
    org: "Indian Institute of Science (IISc)",
    platforms: ["Telegram Bot"],
    publishedBy: "Auto-Publish Mode",
    reachEstimate: "1.1k reach",
    sourceLink: "https://iisc.ac.in",
  },
  {
    id: "log_103",
    timestamp: "Yesterday, 11:20",
    category: "Admit Card / Exam",
    title: "ISRO Scientist/Engineer Written Test Hall Ticket",
    org: "ISRO / ICRB",
    platforms: ["WhatsApp Channel", "Telegram Bot", "Community Forum"],
    publishedBy: "moderator@pipeline.internal",
    reachEstimate: "5.8k reach",
    sourceLink: "https://isro.gov.in",
  },
];

export default function PublishLogPage() {
  const [logs] = useState<PublishLogItem[]>(INITIAL_LOGS);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPlatform, setFilterPlatform] = useState("All");

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.org.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.category.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesPlatform =
      filterPlatform === "All" ||
      log.platforms.some((p) => p.toLowerCase().includes(filterPlatform.toLowerCase()));

    return matchesSearch && matchesPlatform;
  });

  return (
    <>
      <Head>
        <title>Publish Log & History — Update Aggregator Pipeline</title>
      </Head>

      <div className="space-y-6 max-w-5xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-white">Publish Log & Dispatch History</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Auditable chronological record of all broadcast dispatches sent across subscribers.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Search by title, org..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="text-xs bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white focus:outline-none focus:border-blue-500 w-52"
            />
            <select
              value={filterPlatform}
              onChange={(e) => setFilterPlatform(e.target.value)}
              className="text-xs bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-slate-300"
            >
              <option value="All">All Platforms</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Telegram">Telegram</option>
              <option value="Community">Community</option>
            </select>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/50 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="p-3.5">Dispatched At</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Title & Organization</th>
                <th className="p-3.5">Platforms</th>
                <th className="p-3.5">Published By</th>
                <th className="p-3.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="p-3.5 text-slate-400 font-mono text-[11px] whitespace-nowrap">
                    {log.timestamp}
                  </td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/20">
                      {log.category}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <div className="font-medium text-white flex items-center gap-1.5">
                      {log.title}
                      <a
                        href={log.sourceLink}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-500 hover:text-blue-400 text-[10px]"
                      >
                        ↗
                      </a>
                    </div>
                    <div className="text-slate-400 text-[11px]">{log.org}</div>
                  </td>
                  <td className="p-3.5">
                    <div className="flex gap-1 flex-wrap">
                      {log.platforms.map((p) => (
                        <span
                          key={p}
                          className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px] font-mono border border-slate-700"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="p-3.5 text-slate-300 font-mono text-[11px]">
                    {log.publishedBy}
                  </td>
                  <td className="p-3.5 text-right whitespace-nowrap">
                    <span className="text-emerald-400 font-semibold text-xs">
                      ✓ Sent {log.reachEstimate && `(${log.reachEstimate})`}
                    </span>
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
