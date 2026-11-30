import type { NextApiRequest, NextApiResponse } from "next";
import { sendError, signAuthToken, verifyPassword, verifyTimingSafeString } from "@/lib/auth";
import { getStore, sanitizeUser } from "@/lib/store";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return sendError(res, 405, "Method not allowed");
  }

  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    return sendError(res, 400, "Email and password are required");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const store = getStore();
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();

  // Configured ADMIN_PASSCODE overrides fallback for admin sign-in
  const matchedUser = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);

  if (envPasscode) {
    const isAdminEnvMatch =
      (!matchedUser || matchedUser.role === "admin") &&
      (matchedUser?.isActive ?? true) &&
      verifyTimingSafeString(password, envPasscode);

    if (isAdminEnvMatch) {
      const nowIso = new Date().toISOString();
      if (matchedUser) {
        matchedUser.lastLogin = nowIso;
        const token = signAuthToken({ id: matchedUser.id, email: matchedUser.email, role: matchedUser.role });
        return res.status(200).json({ token, user: sanitizeUser(matchedUser) });
      }
      const envUser = {
        id: "usr_env_admin",
        email: normalizedEmail,
        role: "admin" as const,
        isActive: true,
        lastLogin: nowIso,
      };
      const token = signAuthToken({ id: envUser.id, email: envUser.email, role: envUser.role });
      return res.status(200).json({ token, user: envUser });
    }
  }

  // Standard database user verification (Document 6 §3 & §6: generic error on mismatch/inactive)
  if (!matchedUser || !matchedUser.isActive || !verifyPassword(password, matchedUser.passwordHash)) {
    return sendError(res, 401, "Invalid email or password");
  }

  matchedUser.lastLogin = new Date().toISOString();
  const token = signAuthToken({
    id: matchedUser.id,
    email: matchedUser.email,
    role: matchedUser.role,
  });

  return res.status(200).json({
    token,
    user: sanitizeUser(matchedUser),
  });
}
