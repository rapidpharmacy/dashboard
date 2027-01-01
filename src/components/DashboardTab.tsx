"use client";

import { useMemo } from "react";
import {
  AlertTriangle,
  Bell,
  Boxes,
  CheckSquare,
  Clock,
  PackageCheck,
  ShoppingCart,
  Store,
} from "lucide-react";
import {
  DashboardWidgetConfig,
  Medicine,
  NoteItem,
  PurchaseRecord,
  SaleRecord,
} from "@/lib/types";
import {
  formatCompactPKR,
  formatPKR,
  formatShortDate,
  getMedicineStatus,
  isOverdue,
} from "@/lib/format";
import { exportToExcel, exportToPDF } from "@/lib/export";
import { MedicineStatusBadge } from "./StatusBadge";
import ExportButtons from "./ExportButtons";

interface DashboardTabProps {
  medicines: Medicine[];
  purchases: PurchaseRecord[];
  sales: SaleRecord[];
  notes: NoteItem[];
  warningDays: number;
  widgets: DashboardWidgetConfig[];
  onNavigate: (tab: string) => void;
}

export default function DashboardTab({
  medicines,
  purchases,
  sales,
  notes,
  warningDays,
  widgets,
  onNavigate,
}: DashboardTabProps) {
  const stats = useMemo(() => {
    let stockLeftBoxes = 0;
    let lowOrOut = 0;
    let expiringSoon = 0;

    medicines.forEach((m) => {
      stockLeftBoxes += m.stockQty;
      const st = getMedicineStatus(m, warningDays);
      if (st === "Low Stock" || st === "Out of Stock") lowOrOut++;
      if (st === "Expiring Soon") expiringSoon++;
    });

    const totalPurchasing = purchases.reduce((sum, p) => sum + p.totalCost, 0);
    const totalSelling = sales.reduce((sum, s) => sum + s.totalPrice, 0);
    const reminders = notes.filter((n) => n.type === "Reminder" && n.status !== "Completed");
    const todos = notes.filter((n) => n.type === "To Do" && n.status !== "Completed");
    const overdue = notes.filter((n) => isOverdue(n.dueDate, n.status));

    return {
      inventoryCount: medicines.length,
      stockLeftBoxes,
      lowOrOut,
      expiringSoon,
      totalPurchasing,
      totalSelling,
      reminders,
      todos,
      overdue,
    };
  }, [medicines, purchases, sales, notes, warningDays]);

  function handleExportExcel() {
    exportToExcel(
      "rapid-relief-pharmacy-dashboard-snapshot",
      "Dashboard Summary",
      ["Metric", "Value"],
      [
        ["Inventory Items (SKUs)", stats.inventoryCount],
        ["Stock Left (Boxes)", stats.stockLeftBoxes],
        ["Total Purchasing (PKR)", stats.totalPurchasing],
        ["Total Selling (PKR)", stats.totalSelling],
        ["Low / Out of Stock Items", stats.lowOrOut],
        [`Expiring Soon (<${warningDays}d)`, stats.expiringSoon],
        ["Active Reminders", stats.reminders.length],
        ["Active To Do Tasks", stats.todos.length],
        ["Overdue Tasks", stats.overdue.length],
      ]
    );
  }

  function handleExportPDF() {
    exportToPDF(
      "Dashboard Summary (No Revenue)",
      ["Metric", "Value"],
      [
        ["Inventory Items (SKUs)", stats.inventoryCount],
        ["Stock Left (Boxes)", stats.stockLeftBoxes],
        ["Total Purchasing (PKR)", formatPKR(stats.totalPurchasing)],
        ["Total Selling (PKR)", formatPKR(stats.totalSelling)],
        ["Low / Out of Stock Items", stats.lowOrOut],
        [`Expiring Soon (<${warningDays}d)`, stats.expiringSoon],
        ["Active Reminders", stats.reminders.length],
        ["Active To Do Tasks", stats.todos.length],
        ["Overdue Tasks", stats.overdue.length],
      ]
    );
  }

  const orderedVisible = widgets.filter((w) => w.visible);

  function renderWidget(id: string) {
    if (id === "kpis") {
      return (
        <div key="kpis" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <button
            onClick={() => onNavigate("inventory")}
            className="text-left bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm hover:border-[var(--theme-primary)] transition"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Inventory Items</span>
              <Boxes className="w-4 h-4 text-[var(--theme-primary)]" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{stats.inventoryCount}</div>
            <div className="mt-1 text-xs text-slate-500">Tracked medicines</div>
          </button>

          <button
            onClick={() => onNavigate("inventory")}
            className="text-left bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm hover:border-[var(--theme-primary)] transition"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Stock Left</span>
              <PackageCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{stats.stockLeftBoxes}</div>
            <div className="mt-1 text-xs text-emerald-600 font-medium">Total boxes on hand</div>
          </button>

          <button
            onClick={() => onNavigate("purchasing")}
            className="text-left bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm hover:border-[var(--theme-primary)] transition"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Purchasing</span>
              <ShoppingCart className="w-4 h-4 text-sky-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              {formatCompactPKR(stats.totalPurchasing)}
            </div>
            <div className="mt-1 text-xs text-slate-500">{purchases.length} entries</div>
          </button>

          <button
            onClick={() => onNavigate("selling")}
            className="text-left bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm hover:border-[var(--theme-primary)] transition"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Selling</span>
              <Store className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">
              {formatCompactPKR(stats.totalSelling)}
            </div>
            <div className="mt-1 text-xs text-slate-500">{sales.length} entries</div>
          </button>

          <button
            onClick={() => onNavigate("inventory")}
            className="text-left bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm hover:border-amber-400 transition"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Low / Out of Stock</span>
              <AlertTriangle className="w-4 h-4 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{stats.lowOrOut}</div>
            <div className="mt-1 text-xs text-amber-600 font-medium">Needs restock</div>
          </button>

          <button
            onClick={() => onNavigate("inventory")}
            className="text-left bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm hover:border-orange-400 transition"
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Expiring Soon</span>
              <Clock className="w-4 h-4 text-orange-500" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">{stats.expiringSoon}</div>
            <div className="mt-1 text-xs text-orange-600 font-medium">Within {warningDays} days</div>
          </button>
        </div>
      );
    }

    if (id === "tasks") {
      return (
        <div key="tasks" className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Reminders */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-500" /> Reminders
              </h3>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                {stats.reminders.length}
              </span>
            </div>
            <div className="space-y-2.5">
              {stats.reminders.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No active reminders.</p>
              ) : (
                stats.reminders.slice(0, 4).map((r) => (
                  <div key={r.id} className="p-3 rounded-xl bg-amber-50/50 border border-amber-100">
                    <div className="text-xs font-semibold text-slate-900">{r.title}</div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Due: {formatShortDate(r.dueDate)} · {r.allocatedTo || "Shared"}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* To Do */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-[var(--theme-primary)]" /> To Do List
              </h3>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-700">
                {stats.todos.length}
              </span>
            </div>
            <div className="space-y-2.5">
              {stats.todos.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No open to-do tasks.</p>
              ) : (
                stats.todos.slice(0, 4).map((t) => (
                  <div key={t.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900">{t.title}</span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                        {t.priority}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Assigned: {t.allocatedTo || "Unassigned"} · Due: {formatShortDate(t.dueDate)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Overdue Tasks */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500" /> Overdue Tasks
              </h3>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
                {stats.overdue.length}
              </span>
            </div>
            <div className="space-y-2.5">
              {stats.overdue.length === 0 ? (
                <p className="text-xs text-emerald-600 py-4 text-center font-medium">
                  No overdue tasks — all caught up!
                </p>
              ) : (
                stats.overdue.slice(0, 4).map((o) => (
                  <div key={o.id} className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                    <div className="text-xs font-semibold text-rose-900">{o.title}</div>
                    <div className="text-[11px] text-rose-700 mt-1">
                      Was due: {formatShortDate(o.dueDate)} · {o.allocatedTo || "Unassigned"}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      );
    }

    if (id === "inventory_preview") {
      return (
        <div key="inventory_preview" className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">Inventory Stock Overview</h3>
            <button
              onClick={() => onNavigate("inventory")}
              className="text-xs font-semibold text-[var(--theme-primary)] hover:underline"
            >
              Open full inventory →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 text-xs font-medium text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Item / Brand</th>
                  <th className="py-3 px-3">Boxes Left</th>
                  <th className="py-3 px-3">Tablets Left</th>
                  <th className="py-3 px-3">Box Cost</th>
                  <th className="py-3 px-3">Expiry</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {medicines.slice(0, 6).map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{m.name}</div>
                      <div className="text-xs text-slate-500">{m.brandName}</div>
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold text-slate-800">
                      {m.stockQty} {m.unit}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600">
                      {m.tabletsPerBox && m.tabletsPerBox > 0 ? m.totalTablets ?? m.stockQty * m.tabletsPerBox : "—"}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700">{formatPKR(m.purchasingPrice)}</td>
                    <td className="py-3 px-3 text-xs text-slate-600">{formatShortDate(m.expiryDate)}</td>
                    <td className="py-3 px-4">
                      <MedicineStatusBadge status={getMedicineStatus(m, warningDays)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    if (id === "recent_activity") {
      return (
        <div key="recent_activity" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">Recent Stock Purchases</h3>
              <button
                onClick={() => onNavigate("purchasing")}
                className="text-xs font-semibold text-[var(--theme-primary)]"
              >
                View all
              </button>
            </div>
            <div className="space-y-2">
              {purchases.slice(0, 4).map((p) => (
                <div key={p.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">
                      #{p.serialNo} {p.name} ({p.brandName || "—"})
                    </div>
                    <div className="text-slate-500">
                      {formatShortDate(p.date)} · {p.quantity} boxes
                    </div>
                  </div>
                  <div className="font-semibold text-slate-800">{formatPKR(p.totalCost)}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-slate-900">Recent Stock Sales</h3>
              <button
                onClick={() => onNavigate("selling")}
                className="text-xs font-semibold text-[var(--theme-primary)]"
              >
                View all
              </button>
            </div>
            <div className="space-y-2">
              {sales.slice(0, 4).map((s) => (
                <div key={s.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{s.itemName}</div>
                    <div className="text-slate-500">
                      {formatShortDate(s.date)} ·{" "}
                      {s.sellMode === "tablet" ? `${s.tabletsSold} tablets` : `${s.quantity} boxes`}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-slate-900">{formatPKR(s.totalPrice)}</div>
                    <div className={`text-[11px] font-medium ${s.profit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                      {s.profitPercent >= 0 ? "+" : ""}
                      {s.profitPercent.toFixed(1)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      );
    }

    return null;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Dashboard Overview</h2>
          <p className="text-xs text-slate-500">
            Inventory, Purchasing, Selling, Alerts, Reminders & Tasks (Revenue is shown in the Revenue tab)
          </p>
        </div>
        <ExportButtons onExcel={handleExportExcel} onPDF={handleExportPDF} />
      </div>

      {orderedVisible.map((w) => renderWidget(w.id))}
    </div>
  );
}
