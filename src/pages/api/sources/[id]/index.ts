import type { NextApiRequest, NextApiResponse } from "next";
import { requireAdmin } from "@/lib/api-middleware";
import { sendError, validateExternalUrl } from "@/lib/auth";
import { getStore, sanitizeSource } from "@/lib/store";
import { CATEGORY_META } from "@/lib/templates";
import { CategorySlug } from "@/types";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  const id = String(req.query.id ?? "");
  const store = getStore();
  const index = store.sources.findIndex((s) => s.id === id);
  if (index === -1) {
    return sendError(res, 404, "Source not found");
  }

  const source = store.sources[index];

  if (req.method === "PUT") {
    const {
      name,
      category,
      type,
      base_url,
      auth_config,
      field_mapping,
      poll_frequency_minutes,
      enabled,
      parked,
    } = req.body ?? {};

    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) return sendError(res, 400, "Invalid name");
      source.name = name.trim();
    }
    if (category !== undefined) {
      if (typeof category !== "string" || !(category in CATEGORY_META)) {
        return sendError(res, 400, "Invalid category");
      }
      source.category = category as CategorySlug;
    }
    if (type !== undefined) {
      if (type !== "API" && type !== "RSS" && type !== "Scrape") {
        return sendError(res, 400, "Invalid source type");
      }
      source.type = type;
    }
    if (base_url !== undefined) {
      if (typeof base_url !== "string") return sendError(res, 400, "Invalid base_url");
      const urlCheck = validateExternalUrl(base_url);
      if (!urlCheck.valid) return sendError(res, 400, urlCheck.error || "Invalid base_url");
      source.base_url = urlCheck.url!.toString();
    }
    if (poll_frequency_minutes !== undefined) {
      const freq = Number(poll_frequency_minutes);
      if (!Number.isFinite(freq) || freq < 5) {
        return sendError(res, 400, "poll_frequency_minutes must be at least 5");
      }
      source.poll_frequency_minutes = Math.floor(freq);
    }
    if (enabled !== undefined) {
      if (typeof enabled !== "boolean") return sendError(res, 400, "enabled must be a boolean");
      source.enabled = enabled;
      if (enabled && source.parked) {
        source.parked = false;
      }
    }
    if (parked !== undefined && typeof parked === "boolean") {
      source.parked = parked;
      if (parked) source.enabled = false;
    }
    if (field_mapping && typeof field_mapping === "object" && !Array.isArray(field_mapping)) {
      const safeMapping: Record<string, string> = {};
      for (const [k, v] of Object.entries(field_mapping)) {
        if (typeof v === "string" && v.trim()) safeMapping[k] = v.trim();
      }
      source.field_mapping = safeMapping;
    }
    if (auth_config && typeof auth_config === "object") {
      source.auth_config = {
        api_key: typeof auth_config.api_key === "string" ? auth_config.api_key.trim() : source.auth_config?.api_key,
        bearer_token:
          typeof auth_config.bearer_token === "string"
            ? auth_config.bearer_token.trim()
            : source.auth_config?.bearer_token,
      };
      source.has_auth = Boolean(source.auth_config.api_key || source.auth_config.bearer_token);
    }

    return res.status(200).json({ source: sanitizeSource(source) });
  }

  if (req.method === "DELETE") {
    store.sources.splice(index, 1);
    return res.status(200).json({ deleted: true });
  }

  return sendError(res, 405, "Method not allowed");
}
