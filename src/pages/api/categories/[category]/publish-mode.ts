import type { NextApiRequest, NextApiResponse } from "next";
import { requireAdmin } from "@/lib/api-middleware";
import { sendError } from "@/lib/auth";
import { getStore } from "@/lib/store";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  if (req.method !== "PUT") {
    return sendError(res, 405, "Method not allowed");
  }

  const categorySlug = String(req.query.category ?? "");
  const store = getStore();
  const cat = store.categories.find((c) => c.category === categorySlug);
  if (!cat) {
    return sendError(res, 404, "Category not found");
  }

  const { publish_mode, enabled } = req.body ?? {};
  if (publish_mode !== undefined) {
    if (publish_mode !== "manual_approval" && publish_mode !== "auto_publish") {
      return sendError(res, 400, "publish_mode must be 'manual_approval' or 'auto_publish'");
    }
    cat.publish_mode = publish_mode;
  }

  if (enabled !== undefined) {
    if (typeof enabled !== "boolean") {
      return sendError(res, 400, "enabled must be a boolean");
    }
    cat.enabled = enabled;
  }

  return res.status(200).json({
    category: cat.category,
    publish_mode: cat.publish_mode,
    enabled: cat.enabled,
  });
}
