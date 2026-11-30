import type { NextApiRequest, NextApiResponse } from "next";
import { authenticateRequest } from "@/lib/api-middleware";
import { sendError, validateExternalUrl } from "@/lib/auth";
import { getStore, publishRawRecordPosts } from "@/lib/store";
import { CATEGORY_META, formatPostVariants } from "@/lib/templates";
import { CategorySlug, PlatformKey, PostRecord, RawRecord } from "@/types";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = authenticateRequest(req, res);
  if (!user) return;

  if (req.method !== "POST") {
    return sendError(res, 405, "Method not allowed");
  }

  const { category, title, org, description, deadline, link, location, eligibility } = req.body ?? {};

  if (typeof category !== "string" || !(category in CATEGORY_META)) {
    return sendError(res, 400, "Valid category is required");
  }
  if (typeof title !== "string" || !title.trim()) {
    return sendError(res, 400, "Title is required");
  }
  if (typeof org !== "string" || !org.trim()) {
    return sendError(res, 400, "Organization is required");
  }
  if (typeof description !== "string" || !description.trim()) {
    return sendError(res, 400, "Description is required");
  }
  if (typeof link !== "string" || !link.trim()) {
    return sendError(res, 400, "Official link is required");
  }

  const urlCheck = validateExternalUrl(link);
  if (!urlCheck.valid || !urlCheck.url) {
    return sendError(res, 400, urlCheck.error || "Invalid verification link URL");
  }

  const nowIso = new Date().toISOString();
  const rawRecord: RawRecord = {
    id: `raw_manual_${Date.now()}`,
    category: category as CategorySlug,
    title: title.trim(),
    org: org.trim(),
    description: description.trim(),
    deadline: typeof deadline === "string" && deadline.trim() ? deadline.trim() : undefined,
    location: typeof location === "string" && location.trim() ? location.trim() : undefined,
    eligibility: typeof eligibility === "string" && eligibility.trim() ? eligibility.trim() : undefined,
    link: urlCheck.url.toString(),
    sourceName: "Manual Entry",
    scrapedAt: nowIso,
    confidence: 100,
  };

  const store = getStore();
  store.rawRecords.unshift(rawRecord);

  // Format using Document 7 Post Templates
  const variants = formatPostVariants(rawRecord);
  const createdPosts: PostRecord[] = (["whatsapp", "telegram", "community"] as PlatformKey[]).map(
    (platform) => ({
      id: `post_${rawRecord.id}_${platform}`,
      rawRecordId: rawRecord.id,
      platform,
      bodyText: variants[platform],
      status: "pending",
      editedBy: null,
      updatedAt: nowIso,
    })
  );

  store.posts.unshift(...createdPosts);

  // Check Category publish_mode (Document 2 §2D: auto_publish skips queue straight to Publish Log)
  const categorySetting = store.categories.find((c) => c.category === rawRecord.category);
  const isAutoPublish = categorySetting?.publish_mode === "auto_publish";
  if (isAutoPublish) {
    publishRawRecordPosts(store, rawRecord.id, `Auto-Publish Mode (${user.email})`);
  }

  return res.status(201).json({
    raw_record: rawRecord,
    posts: createdPosts,
    auto_published: isAutoPublish,
  });
}
