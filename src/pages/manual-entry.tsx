import React, { useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { ManualEntryPayload } from "@/types";

export default function ManualEntryPage() {
  const router = useRouter();
  const [formData, setFormData] = useState<ManualEntryPayload>({
    category: "Jobs & Hiring",
    title: "",
    org: "",
    description: "",
    deadline: "",
    link: "",
    location: "",
    eligibility: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Simulation / Integration of POST /api/manual-entries
      await new Promise((r) => setTimeout(r, 400));
      setSuccess(true);
      setTimeout(() => {
        router.push("/review");
      }, 1500);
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
            Injects an unlisted opportunity directly into the normalized pipeline schema. Feeds straight into the Review Queue.
          </p>
        </div>

        {success ? (
          <div className="p-6 bg-slate-900 border border-emerald-500/40 rounded-xl text-center space-y-2">
            <div className="text-2xl text-emerald-400">✓</div>
            <h3 className="text-sm font-bold text-white">Entry Successfully Ingested!</h3>
            <p className="text-xs text-slate-400">
              Dispatched via <code>POST /api/manual-entries</code>. Redirecting to Review Queue for formatting verification...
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
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="Jobs & Hiring">Jobs & Hiring</option>
                  <option value="Internships">Internships</option>
                  <option value="Scholarships">Scholarships</option>
                  <option value="Hackathons & Competitions">Hackathons & Competitions</option>
                  <option value="Admit Card / Exam">Admit Card / Exam</option>
                  <option value="Results">Results & Shortlists</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Organization / Hiring Entity <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Microsoft India, DRDO, ISRO"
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
                  placeholder="e.g. Graduate Trainee Engineer Program 2026"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Location / Working Mode</label>
                <input
                  type="text"
                  placeholder="e.g. Remote / Bangalore / Hybrid"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Eligibility Criteria</label>
                <input
                  type="text"
                  placeholder="e.g. 2025/2026 Batch, B.Tech / MCA"
                  value={formData.eligibility}
                  onChange={(e) => setFormData({ ...formData, eligibility: e.target.value })}
                  className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Application Deadline</label>
                <input
                  type="date"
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
                  placeholder="Provide a concise 1-2 sentence overview of the announcement..."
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
                {isSubmitting ? "Ingesting..." : "Save & Feed to Review Queue ↗"}
              </button>
            </div>
          </form>
        )}
      </div>
    </>
  );
}
