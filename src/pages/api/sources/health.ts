import type { NextApiRequest, NextApiResponse } from "next";
import { parsePagination, requireAdmin } from "@/lib/api-middleware";
import { sendError } from "@/lib/auth";
import { getStore } from "@/lib/store";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  if (req.method !== "GET") {
    return sendError(res, 405, "Method not allowed");
  }

  const store = getStore();
  const { limit, offset } = parsePagination(req);
  const activeSources = store.sources
    .filter((s) => !s.parked)
    .map((s) => ({
      id: s.id,
      source_key: s.source_key,
      name: s.name,
      type: s.type,
      category: s.category,
      enabled: s.enabled,
      status: s.health,
      last_run_at: s.last_run_at,
      last_success_at: s.last_success_at,
      consecutive_failures: s.consecutive_failures,
      latency_ms: s.latency_ms,
      ingested_24h: s.ingested_24h,
      last_error: s.last_error ?? null,
    }));

  return res.status(200).json({
    sources: activeSources.slice(offset, offset + limit),
    total: activeSources.length,
  });
}
