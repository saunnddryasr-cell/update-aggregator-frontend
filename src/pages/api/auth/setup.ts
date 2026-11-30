import type { NextApiRequest, NextApiResponse } from "next";
import { hashPassword, sendError, signAuthToken } from "@/lib/auth";
import { getStore, sanitizeUser, StoredUser } from "@/lib/store";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") {
    return sendError(res, 405, "Method not allowed");
  }

  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    return sendError(res, 409, "Administrator credentials are configured via environment settings");
  }

  const store = getStore();
  const alreadyInitialized = store.users.some((u) => u.role === "admin" && u.isActive);
  if (alreadyInitialized) {
    return sendError(res, 409, "Initial administrator account has already been claimed");
  }

  const { email, password } = req.body ?? {};
  if (typeof email !== "string" || !email.includes("@") || typeof password !== "string" || password.length < 8) {
    return sendError(res, 400, "Valid email and password (minimum 8 characters) are required");
  }

  const normalizedEmail = email.trim().toLowerCase();
  const nowIso = new Date().toISOString();
  const newAdmin: StoredUser = {
    id: `usr_${Date.now()}`,
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    role: "admin",
    isActive: true,
    createdAt: nowIso,
    createdBy: null,
    lastLogin: nowIso,
  };

  store.users.push(newAdmin);
  const token = signAuthToken({ id: newAdmin.id, email: newAdmin.email, role: newAdmin.role });

  return res.status(201).json({
    token,
    user: sanitizeUser(newAdmin),
  });
}
