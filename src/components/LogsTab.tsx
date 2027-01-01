"use client";

import { useMemo, useState } from "react";
import { ShieldAlert } from "lucide-react";
import { AuditLog } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { exportToExcel, exportToPDF } from "@/lib/export";
import ExportButtons from "./ExportButtons";

interface LogsTabProps {
  logs: AuditLog[];
}

export default function LogsTab({ logs }: LogsTabProps) {
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("All");
  const [actionFilter, setActionFilter] = useState("All");

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return logs.filter((l) => {
      if (moduleFilter !== "All" && l.module !== moduleFilter) return false;
      if (actionFilter !== "All" && l.action !== actionFilter) return false;
      if (
        q &&
        !l.details.toLowerCase().includes(q) &&
        !l.performedBy.toLowerCase().includes(q) &&
        !l.module.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [logs, search, moduleFilter, actionFilter]);

  const headers = ["Date & Time", "Action", "Module", "User", "Role", "Details"];
  const exportRows = filtered.map((l) => [
    formatDateTime(l.createdAt),
    l.action,
    l.module,
    l.performedBy,
    l.role,
    l.details,
  ]);

  const actionColors: Record<string, string> = {
    Added: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Updated: "bg-sky-50 text-sky-700 border-sky-200",
    Deleted: "bg-rose-50 text-rose-700 border-rose-200",
    Sale: "bg-indigo-50 text-indigo-700 border-indigo-200",
    Purchase: "bg-teal-50 text-teal-700 border-teal-200",
    Settings: "bg-amber-50 text-amber-700 border-amber-200",
    Seed: "bg-purple-50 text-purple-700 border-purple-200",
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-purple-600" /> Audit Logs (Last 30 Days)
          </h2>
          <p className="text-xs text-slate-500">
            Superadmin only — tracks every add, edit, delete, sale, purchase, and settings change (auto-retained for 30 days)
          </p>
        </div>
        <ExportButtons
          onExcel={() => exportToExcel("rapid-relief-audit-logs", "Audit Logs (30 Days)", headers, exportRows)}
          onPDF={() => exportToPDF("Audit Logs — Last 30 Days", headers, exportRows)}
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search details, user, or module..."
          className="flex-1 min-w-[200px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
        />
        <select
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
        >
          {["All", "Inventory", "Purchasing", "Selling", "Notes", "Users", "Settings"].map((m) => (
            <option key={m} value={m}>
              Module: {m}
            </option>
          ))}
        </select>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
        >
          {["All", "Added", "Updated", "Deleted", "Sale", "Purchase", "Settings", "Seed"].map((a) => (
            <option key={a} value={a}>
              Action: {a}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/70 text-xs font-medium text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-3">Action</th>
                <th className="py-3 px-3">Module</th>
                <th className="py-3 px-3">User / Role</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-sm text-slate-500">
                    No activity logs found in the last 30 days.
                  </td>
                </tr>
              ) : (
                filtered.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {formatDateTime(l.createdAt)}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                          actionColors[l.action] || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {l.action}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-xs font-medium text-slate-700">{l.module}</td>
                    <td className="py-3 px-3 text-xs whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{l.performedBy}</div>
                      <div className="text-[11px] text-slate-500">{l.role}</div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700">{l.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
