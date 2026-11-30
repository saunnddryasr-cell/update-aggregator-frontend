import type { NextApiRequest, NextApiResponse } from "next";
import { requireAdmin } from "@/lib/api-middleware";
import { sendError } from "@/lib/auth";
import { getStore, sanitizeSource } from "@/lib/store";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  if (req.method !== "POST") {
    return sendError(res, 405, "Method not allowed");
  }

  const id = String(req.query.id ?? "");
  const store = getStore();
  const source = store.sources.find((s) => s.id === id);
  if (!source) {
    return sendError(res, 404, "Source not found");
  }

  const nowIso = new Date().toISOString();
  source.last_run_at = nowIso;
  source.last_success_at = nowIso;
  source.consecutive_failures = 0;
  source.health = "healthy";
  source.last_error = undefined;
  source.latency_ms = Math.max(120, Math.min(850, source.latency_ms || 260));

  return res.status(200).json({ source: sanitizeSource(source) });
}
