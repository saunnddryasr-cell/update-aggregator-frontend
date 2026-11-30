import type { NextApiRequest, NextApiResponse } from "next";
import { parsePagination, requireAdmin } from "@/lib/api-middleware";
import { sendError } from "@/lib/auth";
import { getStore } from "@/lib/store";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  if (req.method !== "GET") {
    return sendError(res, 405, "Method not allowed");
  }

  const store = getStore();
  const { limit, offset } = parsePagination(req);
  return res.status(200).json({
    categories: store.categories.slice(offset, offset + limit),
    total: store.categories.length,
  });
}
