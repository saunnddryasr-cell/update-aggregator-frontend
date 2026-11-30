import type { NextApiRequest, NextApiResponse } from "next";
import { parsePagination, requireAdmin } from "@/lib/api-middleware";
import { sendError, validateExternalUrl } from "@/lib/auth";
import { getStore, sanitizeSource, StoredSource } from "@/lib/store";
import { CATEGORY_META } from "@/lib/templates";
import { CategorySlug } from "@/types";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  const store = getStore();

  if (req.method === "GET") {
    const { limit, offset } = parsePagination(req);
    const list = store.sources.map(sanitizeSource);
    return res.status(200).json({
      sources: list.slice(offset, offset + limit),
      total: list.length,
    });
  }

  if (req.method === "POST") {
    const {
      source_key,
      name,
      category,
      type,
      base_url,
      auth_config,
      field_mapping,
      poll_frequency_minutes,
    } = req.body ?? {};

    if (typeof source_key !== "string" || !/^[a-z0-9_-]{2,64}$/i.test(source_key.trim())) {
      return sendError(res, 400, "Valid source_key (alphanumeric, underscores, hyphens) is required");
    }
    if (typeof name !== "string" || !name.trim()) {
      return sendError(res, 400, "Source name is required");
    }
    if (typeof category !== "string" || !(category in CATEGORY_META)) {
      return sendError(res, 400, "Valid category slug is required");
    }
    if (type !== "API" && type !== "RSS" && type !== "Scrape") {
      return sendError(res, 400, "Type must be 'API', 'RSS', or 'Scrape'");
    }
    if (typeof base_url !== "string") {
      return sendError(res, 400, "base_url is required");
    }
    const urlCheck = validateExternalUrl(base_url);
    if (!urlCheck.valid) {
      return sendError(res, 400, urlCheck.error || "Invalid base_url");
    }

    const normalizedKey = source_key.trim().toLowerCase();
    if (store.sources.some((s) => s.source_key.toLowerCase() === normalizedKey)) {
      return sendError(res, 409, "A source with this source_key already exists");
    }

    const pollFreq = Number(poll_frequency_minutes ?? 30);
    if (!Number.isFinite(pollFreq) || pollFreq < 5) {
      return sendError(res, 400, "poll_frequency_minutes must be at least 5");
    }

    const safeMapping: Record<string, string> = {};
    if (field_mapping && typeof field_mapping === "object" && !Array.isArray(field_mapping)) {
      for (const [k, v] of Object.entries(field_mapping)) {
        if (typeof v === "string" && v.trim()) safeMapping[k] = v.trim();
      }
    }

    const hasAuth = Boolean(
      auth_config &&
        typeof auth_config === "object" &&
        ((typeof auth_config.api_key === "string" && auth_config.api_key.trim()) ||
          (typeof auth_config.bearer_token === "string" && auth_config.bearer_token.trim()))
    );

    const created: StoredSource = {
      id: `src_${Date.now()}`,
      source_key: normalizedKey,
      name: name.trim(),
      category: category as CategorySlug,
      type,
      base_url: urlCheck.url!.toString(),
      has_auth: hasAuth,
      auth_config: hasAuth
        ? {
            api_key: typeof auth_config.api_key === "string" ? auth_config.api_key.trim() : undefined,
            bearer_token:
              typeof auth_config.bearer_token === "string" ? auth_config.bearer_token.trim() : undefined,
          }
        : undefined,
      field_mapping: safeMapping,
      poll_frequency_minutes: Math.floor(pollFreq),
      enabled: true,
      parked: false,
      health: "healthy",
      last_run_at: null,
      last_success_at: null,
      consecutive_failures: 0,
      latency_ms: 0,
      ingested_24h: 0,
    };

    store.sources.push(created);
    return res.status(201).json({ source: sanitizeSource(created) });
  }

  return sendError(res, 405, "Method not allowed");
}
