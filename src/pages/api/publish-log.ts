import type { NextApiRequest, NextApiResponse } from "next";
import { authenticateRequest, parsePagination } from "@/lib/api-middleware";
import { sendError } from "@/lib/auth";
import { getStore } from "@/lib/store";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = authenticateRequest(req, res);
  if (!user) return;

  if (req.method !== "GET") {
    return sendError(res, 405, "Method not allowed");
  }

  const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
  const platform = typeof req.query.platform === "string" ? req.query.platform.trim().toLowerCase() : "";
  const from = typeof req.query.from === "string" ? req.query.from.trim() : "";
  const to = typeof req.query.to === "string" ? req.query.to.trim() : "";
  const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";

  const store = getStore();
  const filtered = store.publishLogs.filter((entry) => {
    if (category && entry.post.raw_record.category !== category) return false;
    if (platform && platform !== "all" && entry.platform !== platform) return false;
    if (from && entry.published_at.slice(0, 10) < from) return false;
    if (to && entry.published_at.slice(0, 10) > to) return false;
    if (q) {
      const hay = `${entry.post.raw_record.title} ${entry.post.raw_record.org} ${entry.post.raw_record.category} ${entry.published_by}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const { limit, offset } = parsePagination(req);
  return res.status(200).json({
    entries: filtered.slice(offset, offset + limit),
    total: filtered.length,
  });
}
