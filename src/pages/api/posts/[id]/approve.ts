import type { NextApiRequest, NextApiResponse } from "next";
import { authenticateRequest } from "@/lib/api-middleware";
import { sendError } from "@/lib/auth";
import { getStore, publishRawRecordPosts } from "@/lib/store";
import { PlatformKey } from "@/types";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = authenticateRequest(req, res);
  if (!user) return;

  if (req.method !== "POST") {
    return sendError(res, 405, "Method not allowed");
  }

  const id = String(req.query.id ?? "");
  const store = getStore();
  const { variants } = req.body ?? {};
  const nowIso = new Date().toISOString();

  // Check if id is a rawRecordId
  const rawRecord = store.rawRecords.find((r) => r.id === id);
  if (rawRecord) {
    // Apply any inline variant edits before approving
    if (variants && typeof variants === "object") {
      for (const platform of ["whatsapp", "telegram", "community"] as PlatformKey[]) {
        const text = variants[platform];
        const post = store.posts.find((p) => p.rawRecordId === id && p.platform === platform);
        if (post && typeof text === "string" && text !== post.bodyText) {
          post.bodyText = text;
          post.editedBy = user.id;
          post.updatedAt = nowIso;
        }
      }
    }
    const approved = publishRawRecordPosts(store, id, user.email);
    if (approved.length === 0) {
      return sendError(res, 404, "No pending posts found for this record");
    }
    return res.status(200).json({ post: approved[0], approved });
  }

  // Otherwise check single post.id
  const singlePost = store.posts.find((p) => p.id === id);
  if (!singlePost) {
    return sendError(res, 404, "Post not found");
  }

  const approved = publishRawRecordPosts(store, singlePost.rawRecordId, user.email);
  return res.status(200).json({ post: singlePost, approved });
}
