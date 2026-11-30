import type { NextApiRequest, NextApiResponse } from "next";
import { authenticateRequest } from "@/lib/api-middleware";
import { sendError } from "@/lib/auth";
import { getStore } from "@/lib/store";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = authenticateRequest(req, res);
  if (!user) return;

  if (req.method !== "POST") {
    return sendError(res, 405, "Method not allowed");
  }

  const id = String(req.query.id ?? "");
  const store = getStore();
  const nowIso = new Date().toISOString();

  const matching = store.posts.filter((p) => p.id === id || p.rawRecordId === id);
  if (matching.length === 0) {
    return sendError(res, 404, "Post not found");
  }

  for (const post of matching) {
    post.status = "rejected";
    post.editedBy = user.id;
    post.updatedAt = nowIso;
  }

  return res.status(200).json({ post: matching[0] });
}
