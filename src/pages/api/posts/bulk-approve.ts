import type { NextApiRequest, NextApiResponse } from "next";
import { authenticateRequest } from "@/lib/api-middleware";
import { sendError } from "@/lib/auth";
import { getStore, publishRawRecordPosts } from "@/lib/store";
import { PostRecord } from "@/types";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = authenticateRequest(req, res);
  if (!user) return;

  if (req.method !== "POST") {
    return sendError(res, 405, "Method not allowed");
  }

  const { ids } = req.body ?? {};
  if (!Array.isArray(ids) || ids.length === 0) {
    return sendError(res, 400, "ids array is required");
  }

  const store = getStore();
  const approved: PostRecord[] = [];
  const handledRawIds = new Set<string>();

  for (const rawOrPostId of ids) {
    if (typeof rawOrPostId !== "string") continue;

    // If rawRecordId matches directly
    const rawMatch = store.rawRecords.find((r) => r.id === rawOrPostId);
    if (rawMatch && !handledRawIds.has(rawMatch.id)) {
      handledRawIds.add(rawMatch.id);
      approved.push(...publishRawRecordPosts(store, rawMatch.id, user.email));
      continue;
    }

    // Or if individual post ID matches
    const postMatch = store.posts.find((p) => p.id === rawOrPostId);
    if (postMatch && !handledRawIds.has(postMatch.rawRecordId)) {
      handledRawIds.add(postMatch.rawRecordId);
      approved.push(...publishRawRecordPosts(store, postMatch.rawRecordId, user.email));
    }
  }

  return res.status(200).json({ approved });
}
