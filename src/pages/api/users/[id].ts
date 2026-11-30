import type { NextApiRequest, NextApiResponse } from "next";
import { requireAdmin } from "@/lib/api-middleware";
import { sendError } from "@/lib/auth";
import { getStore, sanitizeUser } from "@/lib/store";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  const id = String(req.query.id ?? "");
  if (!id) {
    return sendError(res, 400, "User ID is required");
  }

  const store = getStore();
  const target = store.users.find((u) => u.id === id);
  if (!target) {
    return sendError(res, 404, "User not found");
  }

  if (req.method === "DELETE") {
    if (target.id === admin.id) {
      return sendError(res, 400, "Administrators cannot deactivate their own account");
    }
    target.isActive = false;
    return res.status(200).json({ user: sanitizeUser(target) });
  }

  if (req.method === "PATCH") {
    const { isActive } = req.body ?? {};
    if (typeof isActive !== "boolean") {
      return sendError(res, 400, "isActive boolean is required");
    }
    if (!isActive && target.id === admin.id) {
      return sendError(res, 400, "Administrators cannot deactivate their own account");
    }
    target.isActive = isActive;
    return res.status(200).json({ user: sanitizeUser(target) });
  }

  return sendError(res, 405, "Method not allowed");
}
