"use client";

import { useState } from "react";
import { Plus, Trash2, UserCheck, X } from "lucide-react";
import {
  ALL_PERMISSIONS,
  AppPermission,
  StaffUser,
  UserRole,
  getDefaultPermissionsForRole,
} from "@/lib/types";
import { exportToExcel, exportToPDF } from "@/lib/export";
import ExportButtons from "./ExportButtons";

interface UsersTabProps {
  users: StaffUser[];
  currentRole: UserRole;
  onAddUser: (payload: {
    name: string;
    email: string;
    role: UserRole;
    permissions: AppPermission[];
    branch: string;
  }) => Promise<void>;
  onToggleStatus: (user: StaffUser) => Promise<void>;
  onDeleteUser: (id: string) => Promise<void>;
}

export default function UsersTab({
  users,
  currentRole,
  onAddUser,
  onToggleStatus,
  onDeleteUser,
}: UsersTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("User");
  const [permissions, setPermissions] = useState<AppPermission[]>(getDefaultPermissionsForRole("User"));
  const [branch, setBranch] = useState("Main Branch");
  const [saving, setSaving] = useState(false);

  const isSuperadmin = currentRole === "Superadmin";

  function handleRoleChange(nextRole: UserRole) {
    setRole(nextRole);
    setPermissions(getDefaultPermissionsForRole(nextRole));
  }

  function togglePerm(perm: AppPermission) {
    setPermissions((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setSaving(true);
    try {
      await onAddUser({
        name: name.trim(),
        email: email.trim(),
        role,
        permissions,
        branch: branch.trim(),
      });
      setName("");
      setEmail("");
      setRole("User");
      setPermissions(getDefaultPermissionsForRole("User"));
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  const headers = ["Name", "Email", "Role", "Permissions", "Branch", "Status"];
  const exportRows = users.map((u) => [
    u.name,
    u.email,
    u.role,
    u.permissions.join(", "),
    u.branch,
    u.status,
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Users, Roles & Permissions</h2>
          <p className="text-xs text-slate-500">
            Superadmin: Full access including Logs · Admin: Everything except Logs & deleting Superadmins · User: Inventory only (customizable)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ExportButtons
            onExcel={() => exportToExcel("rapid-relief-users", "Staff Users & Permissions", headers, exportRows)}
            onPDF={() => exportToPDF("Staff Users & Permissions", headers, exportRows)}
          />
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--theme-primary)] text-white text-xs font-semibold hover:opacity-90"
          >
            <Plus className="w-4 h-4" /> Add User
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/70 text-xs font-medium text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-3">Role</th>
                <th className="py-3 px-3">Permissions</th>
                <th className="py-3 px-3">Branch</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => {
                const canDelete = u.role !== "Superadmin" || isSuperadmin;
                return (
                  <tr key={u.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 text-xs">{u.name}</div>
                      <div className="text-[11px] text-slate-500">{u.email}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                          u.role === "Superadmin"
                            ? "bg-purple-100 text-purple-800"
                            : u.role === "Admin"
                            ? "bg-teal-100 text-teal-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {u.permissions.map((p) => (
                          <span
                            key={p}
                            className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium capitalize"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600">{u.branch}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${
                          u.status === "Active"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-500 border-slate-200"
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => onToggleStatus(u)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 mr-1.5"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        {u.status === "Active" ? "Deactivate" : "Activate"}
                      </button>
                      {canDelete && (
                        <button
                          onClick={() => onDeleteUser(u.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          title="Delete user"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-base font-semibold text-slate-900">Create User & Set Permissions</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Store Assistant"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="user@rapidreliefpharmacy.pk"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Role</label>
                  <select
                    value={role}
                    onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                  >
                    <option value="User">User</option>
                    <option value="Admin">Admin</option>
                    {isSuperadmin && <option value="Superadmin">Superadmin</option>}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Branch</label>
                  <input
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Tick Permissions for this User
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  {ALL_PERMISSIONS.map((perm) => {
                    const disabled = perm.id === "logs" && !isSuperadmin;
                    return (
                      <label
                        key={perm.id}
                        className={`flex items-center gap-2 text-xs font-medium ${
                          disabled ? "text-slate-400 cursor-not-allowed" : "text-slate-700 cursor-pointer"
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={disabled}
                          checked={permissions.includes(perm.id)}
                          onChange={() => togglePerm(perm.id)}
                          className="rounded border-slate-300 text-teal-600"
                        />
                        {perm.label}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-[var(--theme-primary)] text-white hover:opacity-90 disabled:opacity-60"
                >
                  {saving ? "Creating..." : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
