import type { NextApiRequest, NextApiResponse } from "next";
import { requireAdmin } from "@/lib/api-middleware";
import { sendError, validateExternalUrl } from "@/lib/auth";
import { getStore } from "@/lib/store";

function extractPath(obj: Record<string, unknown>, path: string): string | undefined {
  const parts = path.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (current && typeof current === "object" && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof current === "string" || typeof current === "number" ? String(current) : undefined;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  if (req.method !== "POST") {
    return sendError(res, 405, "Method not allowed");
  }

  const id = String(req.query.id ?? "");
  const store = getStore();
  const existing = id !== "draft" ? store.sources.find((s) => s.id === id) : undefined;

  if (id !== "draft" && !existing) {
    return sendError(res, 404, "Source not found");
  }

  const targetUrl = existing ? existing.base_url : String(req.body?.base_url ?? "");
  const category = existing ? existing.category : String(req.body?.category ?? "job");
  const mapping: Record<string, string> = existing
    ? existing.field_mapping
    : req.body?.field_mapping && typeof req.body.field_mapping === "object"
    ? req.body.field_mapping
    : { title: "title", org: "org", deadline: "deadline", link: "url" };

  const urlCheck = validateExternalUrl(targetUrl);
  if (!urlCheck.valid || !urlCheck.url) {
    return sendError(res, 400, urlCheck.error || "Valid external http/https base_url is required");
  }

  // Live fetch with strict timeout & SSRF-validated external URL
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const headers: Record<string, string> = {
      Accept: "application/json, application/rss+xml, text/html;q=0.9",
      "User-Agent": "UpdateAggregatorPipeline/2.0",
    };
    if (existing?.auth_config?.bearer_token) {
      headers.Authorization = `Bearer ${existing.auth_config.bearer_token}`;
    }

    const upstream = await fetch(urlCheck.url.toString(), {
      method: "GET",
      headers,
      signal: controller.signal,
      redirect: "manual",
    });
    clearTimeout(timeout);

    const contentType = upstream.headers.get("content-type") || "";
    const textBody = await upstream.text();

    let rawSample: Record<string, unknown>;
    if (contentType.includes("application/json")) {
      const parsed = JSON.parse(textBody);
      const firstItem = Array.isArray(parsed)
        ? parsed[0]
        : Array.isArray(parsed?.results)
        ? parsed.results[0]
        : Array.isArray(parsed?.data)
        ? parsed.data[0]
        : parsed;
      rawSample =
        firstItem && typeof firstItem === "object"
          ? (firstItem as Record<string, unknown>)
          : { status: upstream.status, preview: textBody.slice(0, 300) };
    } else {
      rawSample = {
        http_status: upstream.status,
        content_type: contentType || "text/plain",
        snippet: textBody.replace(/\s+/g, " ").slice(0, 260),
      };
    }

    const mappedSample = {
      category,
      title: extractPath(rawSample, mapping.title || "title") || "Validated Endpoint Sample",
      org: extractPath(rawSample, mapping.org || "org") || urlCheck.url.hostname,
      deadline: extractPath(rawSample, mapping.deadline || "deadline") || undefined,
      link: extractPath(rawSample, mapping.link || "url") || urlCheck.url.toString(),
    };

    return res.status(200).json({
      raw_sample: rawSample,
      mapped_sample: mappedSample,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to reach source endpoint";
    return sendError(res, 502, `Preview fetch failed: ${message}`);
  }
}
