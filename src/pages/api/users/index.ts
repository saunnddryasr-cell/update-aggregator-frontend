import type { NextApiRequest, NextApiResponse } from "next";
import { parsePagination, requireAdmin } from "@/lib/api-middleware";
import { hashPassword, sendError } from "@/lib/auth";
import { getStore, sanitizeUser, StoredUser } from "@/lib/store";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  const admin = requireAdmin(req, res);
  if (!admin) return;

  const store = getStore();

  if (req.method === "GET") {
    const { limit, offset } = parsePagination(req);
    const allUsers = store.users.map(sanitizeUser);
    return res.status(200).json({
      users: allUsers.slice(offset, offset + limit),
      total: allUsers.length,
    });
  }

  if (req.method === "POST") {
    const { email, password, role } = req.body ?? {};
    if (typeof email !== "string" || !email.includes("@")) {
      return sendError(res, 400, "Valid email address is required");
    }
    if (typeof password !== "string" || password.length < 8) {
      return sendError(res, 400, "Password must be at least 8 characters");
    }
    if (role !== "admin" && role !== "user") {
      return sendError(res, 400, "Role must be 'admin' or 'user'");
    }

    const normalizedEmail = email.trim().toLowerCase();
    const exists = store.users.some((u) => u.email.toLowerCase() === normalizedEmail);
    if (exists) {
      return sendError(res, 409, "An account with this email already exists");
    }

    const newUser: StoredUser = {
      id: `usr_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      role,
      isActive: true,
      createdAt: new Date().toISOString(),
      createdBy: admin.id,
      lastLogin: null,
    };

    store.users.push(newUser);
    return res.status(201).json({ user: sanitizeUser(newUser) });
  }

  return sendError(res, 405, "Method not allowed");
}
