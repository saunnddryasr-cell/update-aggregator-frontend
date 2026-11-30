import type { NextApiRequest, NextApiResponse } from "next";
import { authenticateRequest } from "@/lib/api-middleware";
import { sendError } from "@/lib/auth";
import { getStore } from "@/lib/store";
import { PlatformKey } from "@/types";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = authenticateRequest(req, res);
  if (!user) return;

  if (req.method !== "PUT") {
    return sendError(res, 405, "Method not allowed");
  }

  const id = String(req.query.id ?? "");
  const store = getStore();
  const { body_text, variants } = req.body ?? {};
  const nowIso = new Date().toISOString();

  // Case 1: Editing a specific platform post by post.id
  const singlePost = store.posts.find((p) => p.id === id);
  if (singlePost) {
    if (typeof body_text !== "string" || !body_text.trim()) {
      return sendError(res, 400, "body_text is required");
    }
    singlePost.bodyText = body_text;
    singlePost.editedBy = user.id;
    singlePost.updatedAt = nowIso;
    return res.status(200).json({ post: singlePost });
  }

  // Case 2: Editing platform variants on a rawRecordId
  const matchingPosts = store.posts.filter((p) => p.rawRecordId === id);
  if (matchingPosts.length > 0 && variants && typeof variants === "object") {
    for (const platform of ["whatsapp", "telegram", "community"] as PlatformKey[]) {
      const text = variants[platform];
      const target = matchingPosts.find((p) => p.platform === platform);
      if (target && typeof text === "string") {
        target.bodyText = text;
        target.editedBy = user.id;
        target.updatedAt = nowIso;
      }
    }
    return res.status(200).json({ posts: matchingPosts });
  }

  return sendError(res, 404, "Post not found");
}
