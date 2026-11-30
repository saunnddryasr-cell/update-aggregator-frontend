import type { NextApiRequest, NextApiResponse } from "next";
import { getStore } from "@/lib/store";
import { sendError } from "@/lib/auth";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return sendError(res, 405, "Method not allowed");
  }

  const store = getStore();
  const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
  const hasAdmin = store.users.some((u) => u.role === "admin" && u.isActive);

  return res.status(200).json({
    initialized: envConfigured || hasAdmin,
    envConfigured,
  });
}
