import type { NextApiRequest, NextApiResponse } from "next";
import { extractBearerToken, sendError, verifyAuthToken } from "@/lib/auth";
import { getStore, sanitizeUser } from "@/lib/store";
import { UserSession } from "@/types";

export function authenticateRequest(req: NextApiRequest, res: NextApiResponse): UserSession | null {
  const token = extractBearerToken(req);
  if (!token) {
    sendError(res, 401, "Authentication required");
    return null;
  }

  const payload = verifyAuthToken(token);
  if (!payload) {
    sendError(res, 401, "Invalid or expired authentication token");
    return null;
  }

  const store = getStore();
  // Check env-based fallback admin if no user row exists yet for env_admin
  if (payload.sub === "usr_env_admin" && process.env.ADMIN_PASSCODE?.trim()) {
    return {
      id: "usr_env_admin",
      email: payload.email,
      role: "admin",
      isActive: true,
    };
  }

  const user = store.users.find((u) => u.id === payload.sub);
  if (!user || !user.isActive) {
    sendError(res, 401, "Account is inactive or no longer valid");
    return null;
  }

  return sanitizeUser(user);
}

export function requireAdmin(req: NextApiRequest, res: NextApiResponse): UserSession | null {
  const user = authenticateRequest(req, res);
  if (!user) return null;
  if (user.role !== "admin") {
    sendError(res, 403, "Forbidden: Administrator privileges required");
    return null;
  }
  return user;
}

export function parsePagination(req: NextApiRequest): { limit: number; offset: number } {
  const rawLimit = Number(req.query.limit ?? 50);
  const rawOffset = Number(req.query.offset ?? 0);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(Math.floor(rawLimit), 200) : 50;
  const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0;
  return { limit, offset };
}
