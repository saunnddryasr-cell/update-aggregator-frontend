import type { NextApiRequest, NextApiResponse } from "next";
import { authenticateRequest, parsePagination } from "@/lib/api-middleware";
import { sendError } from "@/lib/auth";
import { buildReviewQueueItems, getStore } from "@/lib/store";
import { PostStatus } from "@/types";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = authenticateRequest(req, res);
  if (!user) return;

  if (req.method !== "GET") {
    return sendError(res, 405, "Method not allowed");
  }

  const statusParam = String(req.query.status ?? "pending") as PostStatus;
  if (!["pending", "approved", "rejected", "snoozed"].includes(statusParam)) {
    return sendError(res, 400, "Invalid status filter");
  }

  const categoryParam = typeof req.query.category === "string" ? req.query.category : undefined;
  const { limit, offset } = parsePagination(req);

  const store = getStore();
  const queueItems = buildReviewQueueItems(store, {
    status: statusParam,
    category: categoryParam,
  });

  // Also include flat posts list for strict Document 8 consumers
  const flatPosts = store.posts
    .filter((p) => {
      if (p.status !== statusParam) return false;
      if (!categoryParam) return true;
      const raw = store.rawRecords.find((r) => r.id === p.rawRecordId);
      return raw?.category === categoryParam;
    })
    .map((p) => ({
      id: p.id,
      raw_record: store.rawRecords.find((r) => r.id === p.rawRecordId) || null,
      platform: p.platform,
      body_text: p.bodyText,
      status: p.status,
    }));

  return res.status(200).json({
    items: queueItems.slice(offset, offset + limit),
    posts: flatPosts.slice(offset, offset + limit),
    total: queueItems.length,
  });
}
