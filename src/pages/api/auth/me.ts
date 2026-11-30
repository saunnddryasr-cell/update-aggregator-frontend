import type { NextApiRequest, NextApiResponse } from "next";
import { authenticateRequest } from "@/lib/api-middleware";
import { sendError } from "@/lib/auth";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET") {
    return sendError(res, 405, "Method not allowed");
  }

  const user = authenticateRequest(req, res);
  if (!user) return;

  return res.status(200).json({ user });
}
