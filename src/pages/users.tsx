import React, { useState } from "react";
import Head from "next/head";
import { UserSession, UserRole } from "@/types";

interface UserManagementPageProps {
  currentUser: UserSession;
}

const INITIAL_USERS: UserSession[] = [
  {
    id: "usr_admin_001",
    email: "admin@pipeline.internal",
    role: "admin",
    isActive: true,
    lastLogin: "Just now",
  },
  {
    id: "usr_mod_002",
    email: "moderator@pipeline.internal",
    role: "user",
    isActive: true,
    lastLogin: "Yesterday, 14:10",
  },
  {
    id: "usr_rev_003",
    email: "reviewer.desk@pipeline.internal",
    role: "user",
    isActive: false,
    lastLogin: "Nov 12, 2026",
  },
];

export default function UserManagementPage({ currentUser }: UserManagementPageProps) {
  const [users, setUsers] = useState<UserSession[]>(INITIAL_USERS);
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRole, setNewRole] = useState<UserRole>("user");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const isAdmin = currentUser.role === "admin";

  if (!isAdmin) {
    return (
      <div className="p-8 text-center text-slate-400">
        <h2 className="text-base font-bold text-rose-400">Access Denied</h2>
        <p className="text-xs mt-1">Screen restricted to Administrator role accounts only.</p>
      </div>
    );
  }

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    const created: UserSession = {
      id: `usr_${Date.now()}`,
      email: newEmail,
      role: newRole,
      isActive: true,
      lastLogin: "Never",
    };

    setUsers([...users, created]);
    setNewEmail("");
    setNewPassword("");
    setStatusMsg(`User ${created.email} created successfully (POST /api/users)`);
    setTimeout(() => setStatusMsg(null), 3500);
  };

  const handleToggleActive = (userItem: UserSession) => {
    if (userItem.id === currentUser.id) return; // Prevent self-deactivation

    setUsers((prev) =>
      prev.map((u) => (u.id === userItem.id ? { ...u, isActive: !u.isActive } : u))
    );
    setStatusMsg(
      `User ${userItem.email} has been ${userItem.isActive ? "soft-deactivated (DELETE /api/users/:id)" : "reactivated"}.`
    );
    setTimeout(() => setStatusMsg(null), 3500);
  };

  return (
    <>
      <Head>
        <title>User Management — Update Aggregator Pipeline</title>
      </Head>

      <div className="space-y-6 max-w-5xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white">Operator Accounts & User Roles</h2>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-amber-500/15 text-amber-400 border border-amber-500/30 uppercase font-semibold">
                Admin Only
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Provision administrative and moderator accounts. Accounts exist strictly via administrator invitation.
            </p>
          </div>
        </div>

        {statusMsg && (
          <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
            {statusMsg}
          </div>
        )}

        {/* Add User Form */}
        <form onSubmit={handleAddUser} className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">Invite New Pipeline Operator</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Email Address</label>
              <input
                required
                type="email"
                placeholder="operator@pipeline.internal"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Temporary Password</label>
              <input
                required
                type="password"
                placeholder="Initial temporary password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Role Assignment</label>
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className="w-full text-xs bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-blue-500"
              >
                <option value="user">User (Reviewer / Moderator)</option>
                <option value="admin">Administrator (Full Access)</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg shadow-sm"
            >
              Provision Account
            </button>
          </div>
        </form>

        {/* Accounts Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/50 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="p-3.5">User Identity</th>
                <th className="p-3.5">Assigned Role</th>
                <th className="p-3.5">Account Status</th>
                <th className="p-3.5">Last Login</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {users.map((u) => {
                const isCurrentSelf = u.id === currentUser.id;
                return (
                  <tr key={u.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="p-3.5">
                      <div className="font-medium text-white flex items-center gap-1.5">
                        {u.email}
                        {isCurrentSelf && (
                          <span className="text-[10px] font-mono bg-blue-500/20 text-blue-400 px-1 py-0.2 rounded">
                            You
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">UID: {u.id}</div>
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          u.role === "admin"
                            ? "bg-purple-500/15 text-purple-400 border border-purple-500/30"
                            : "bg-slate-800 text-slate-300"
                        }`}
                      >
                        {u.role === "admin" ? "Administrator" : "Moderator"}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <span className={u.isActive ? "text-emerald-400 font-medium" : "text-rose-400"}>
                        ● {u.isActive ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-400 font-mono text-[11px]">{u.lastLogin}</td>
                    <td className="p-3.5 text-right">
                      <button
                        disabled={isCurrentSelf}
                        onClick={() => handleToggleActive(u)}
                        className={`text-xs font-medium transition-colors ${
                          isCurrentSelf
                            ? "text-slate-600 cursor-not-allowed"
                            : u.isActive
                            ? "text-rose-400 hover:text-rose-300"
                            : "text-emerald-400 hover:text-emerald-300"
                        }`}
                        title={isCurrentSelf ? "You cannot deactivate your own session" : ""}
                      >
                        {u.isActive ? "Deactivate (Soft-delete)" : "Reactivate"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
