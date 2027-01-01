"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  BarChart3,
  Clock,
  ClipboardCheck,
  Download,
  Package,
  ShoppingCart,
  Store,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Medicine, PurchaseOrder } from "@/lib/types";
import {
  daysUntilExpiry,
  downloadCSV,
  formatCompactPKR,
  formatPKR,
  formatShortDate,
  getMedicineStatus,
} from "@/lib/format";
import { monthlyMovementData } from "@/lib/seed-data";
import { MedicineStatusBadge } from "./StatusBadge";

interface DashboardTabProps {
  medicines: Medicine[];
  purchaseOrders: PurchaseOrder[];
  warningDays: number;
  searchQuery: string;
  onNavigate: (tab: string) => void;
  onOpenReorder: (med: Medicine) => void;
}

export default function DashboardTab({
  medicines,
  purchaseOrders,
  warningDays,
  searchQuery,
  onNavigate,
  onOpenReorder,
}: DashboardTabProps) {
  const [filter, setFilter] = useState<"All" | "Low Stock" | "Expiring Soon" | "Controlled">("All");

  const stats = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let expiringSoon = 0;
    let outOfStock = 0;
    let totalValue = 0;

    medicines.forEach((m) => {
      totalValue += m.stockQty * m.unitPrice;
      const status = getMedicineStatus(m, warningDays);
      if (status === "In Stock") inStock++;
      else if (status === "Low Stock") lowStock++;
      else if (status === "Expiring Soon") expiringSoon++;
      else outOfStock++;
    });

    const pendingPOs = purchaseOrders.filter((p) => p.status !== "Received");
    return {
      totalSkus: medicines.length,
      totalValue,
      lowStock: lowStock + outOfStock,
      expiringSoon,
      pendingPOs: pendingPOs.length,
      inStock,
      lowOnly: lowStock,
      outOfStock,
    };
  }, [medicines, purchaseOrders, warningDays]);

  const donutData = [
    { name: "In Stock", value: stats.inStock, color: "#10B981" },
    { name: "Low Stock", value: stats.lowOnly, color: "#F59E0B" },
    { name: "Expiring Soon", value: stats.expiringSoon, color: "#F97316" },
    { name: "Out of Stock", value: stats.outOfStock, color: "#EF4444" },
  ].filter((d) => d.value > 0);

  const filteredMeds = useMemo(() => {
    return medicines
      .filter((m) => {
        const q = searchQuery.toLowerCase();
        const matchesSearch =
          !q ||
          m.name.toLowerCase().includes(q) ||
          m.sku.toLowerCase().includes(q) ||
          m.batchNumber.toLowerCase().includes(q) ||
          m.supplier.toLowerCase().includes(q);
        if (!matchesSearch) return false;

        const status = getMedicineStatus(m, warningDays);
        if (filter === "Low Stock") return status === "Low Stock" || status === "Out of Stock";
        if (filter === "Expiring Soon") return status === "Expiring Soon";
        if (filter === "Controlled") return Boolean(m.controlled);
        return true;
      })
      .slice(0, 6);
  }, [medicines, searchQuery, filter, warningDays]);

  const alerts = useMemo(() => {
    const exp = medicines
      .filter((m) => daysUntilExpiry(m.expiryDate) <= warningDays && m.stockQty > 0)
      .slice(0, 2);
    const low = medicines
      .filter((m) => m.stockQty <= m.reorderLevel)
      .slice(0, 2);
    const activePOs = purchaseOrders.filter((p) => p.status !== "Received").slice(0, 2);
    return { exp, low, activePOs };
  }, [medicines, purchaseOrders, warningDays]);

  function handleExportInventory() {
    downloadCSV(
      "rapid-relief-pharmacy-inventory.csv",
      ["Name", "SKU", "Batch", "Category", "Stock Qty", "Unit", "Expiry Date", "Unit Price (PKR)", "Supplier", "Status"],
      medicines.map((m) => [
        m.name,
        m.sku,
        m.batchNumber,
        m.category,
        m.stockQty,
        m.unit,
        m.expiryDate,
        m.unitPrice,
        m.supplier,
        getMedicineStatus(m, warningDays),
      ])
    );
  }

  return (
    <div className="space-y-5">
      {/* 5 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total SKUs</span>
            <Package className="w-4 h-4 text-teal-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{stats.totalSkus}</div>
          <div className="mt-1 text-xs text-emerald-600 font-medium">Active catalog items</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Stock Value</span>
            <Wallet className="w-4 h-4 text-teal-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{formatCompactPKR(stats.totalValue)}</div>
          <div className="mt-1 text-xs text-emerald-600 font-medium">{formatPKR(stats.totalValue)}</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Low / Out of Stock</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{stats.lowStock}</div>
          <div className="mt-1 text-xs text-amber-600 font-medium">Needs reorder</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Expiring Soon (&lt;{warningDays}d)</span>
            <Clock className="w-4 h-4 text-orange-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{stats.expiringSoon} batches</div>
          <div className="mt-1 text-xs text-orange-600 font-medium">Action required</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pending POs</span>
            <TrendingUp className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{stats.pendingPOs}</div>
          <div className="mt-1 text-xs text-slate-500">In transit or ordered</div>
        </div>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Stock Movement & Usage</h3>
              <p className="text-xs text-slate-500">Last 6 Months (units received vs dispensed)</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-600" /> Stock In
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400" /> Dispensed
              </span>
            </div>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyMovementData} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748B" }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748B" }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 12,
                    border: "1px solid #E2E8F0",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="stockIn" name="Stock In" fill="#0D9488" radius={[6, 6, 0, 0]} maxBarSize={28} />
                <Bar dataKey="dispensed" name="Dispensed" fill="#94A3B8" radius={[6, 6, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col">
          <h3 className="text-base font-semibold text-slate-900">Inventory Health</h3>
          <p className="text-xs text-slate-500 mb-2">Live status breakdown by SKU</p>
          <div className="relative flex-1 min-h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={56}
                  outerRadius={78}
                  paddingAngle={3}
                >
                  {donutData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-slate-900">{stats.totalSkus}</span>
              <span className="text-xs text-slate-500">Total SKUs</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-2 text-xs">
            {[
              { label: "In Stock", count: stats.inStock, color: "bg-emerald-500" },
              { label: "Low Stock", count: stats.lowOnly, color: "bg-amber-500" },
              { label: "Expiring Soon", count: stats.expiringSoon, color: "bg-orange-500" },
              { label: "Out of Stock", count: stats.outOfStock, color: "bg-rose-500" },
            ].map((item) => (
              <div key={item.label} className="flex items-center justify-between px-2 py-1 rounded-lg bg-slate-50">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className={`w-2 h-2 rounded-full ${item.color}`} />
                  {item.label}
                </span>
                <span className="font-semibold text-slate-800">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions Strip */}
      <div className="flex flex-wrap gap-2.5">
        <button
          onClick={() => onNavigate("purchasing")}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-700 shadow-sm transition"
        >
          <ArrowDownToLine className="w-4 h-4 text-teal-600" /> Receive Stock
        </button>
        <button
          onClick={() => onNavigate("purchasing")}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-700 shadow-sm transition"
        >
          <ShoppingCart className="w-4 h-4 text-teal-600" /> New Purchase Order
        </button>
        <button
          onClick={() => onNavigate("inventory")}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-700 shadow-sm transition"
        >
          <ClipboardCheck className="w-4 h-4 text-teal-600" /> Stock Audit
        </button>
        <button
          onClick={() => onNavigate("sales")}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-700 shadow-sm transition"
        >
          <Store className="w-4 h-4 text-teal-600" /> Dispense / POS
        </button>
        <button
          onClick={handleExportInventory}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-700 shadow-sm transition"
        >
          <Download className="w-4 h-4 text-teal-600" /> Export Report
        </button>
        <button
          onClick={() => onNavigate("reports")}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-teal-300 hover:text-teal-700 shadow-sm transition"
        >
          <BarChart3 className="w-4 h-4 text-teal-600" /> View Analytics
        </button>
      </div>

      {/* Bottom Split: Current Inventory Table + Priority Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
            <h3 className="text-base font-semibold text-slate-900">Current Inventory</h3>
            <div className="flex items-center gap-1.5">
              {(["All", "Low Stock", "Expiring Soon", "Controlled"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFilter(tab)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                    filter === tab
                      ? "bg-teal-50 text-teal-700 border border-teal-200"
                      : "text-slate-500 hover:bg-slate-100"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 text-xs font-medium text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Medicine / Generic</th>
                  <th className="py-3 px-3">SKU / Batch</th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3">Stock Qty</th>
                  <th className="py-3 px-3">Expiry</th>
                  <th className="py-3 px-3">Unit Price</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredMeds.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-sm text-slate-500">
                      No medicines match this filter.
                    </td>
                  </tr>
                ) : (
                  filteredMeds.map((m) => {
                    const status = getMedicineStatus(m, warningDays);
                    const pct = Math.min(100, Math.round((m.stockQty / Math.max(m.reorderLevel * 3, 1)) * 100));
                    const barColor =
                      status === "Out of Stock"
                        ? "bg-rose-500"
                        : status === "Low Stock"
                        ? "bg-amber-500"
                        : status === "Expiring Soon"
                        ? "bg-orange-500"
                        : "bg-emerald-500";
                    return (
                      <tr key={m.id} className="hover:bg-slate-50/70 transition">
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">{m.name}</div>
                          <div className="text-xs text-slate-500">{m.generic}</div>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                          {m.sku} / {m.batchNumber}
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600">{m.category}</td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="w-12 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-xs font-medium text-slate-700">
                              {m.stockQty} {m.unit}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                          {formatShortDate(m.expiryDate)}
                        </td>
                        <td className="py-3 px-3 text-xs font-semibold text-slate-900 whitespace-nowrap">
                          {formatPKR(m.unitPrice)}
                        </td>
                        <td className="py-3 px-3">
                          <MedicineStatusBadge status={status} />
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => onOpenReorder(m)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:border-teal-200 hover:text-teal-700 transition"
                          >
                            Reorder
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-slate-100 flex justify-end">
            <button
              onClick={() => onNavigate("inventory")}
              className="text-xs font-semibold text-teal-600 hover:text-teal-700"
            >
              View all {medicines.length} medicines →
            </button>
          </div>
        </div>

        {/* Right Panel: Priority Alerts & Recent POs */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
          <h3 className="text-base font-semibold text-slate-900">Priority Alerts & Recent POs</h3>

          <div className="space-y-3">
            {alerts.exp.map((m) => (
              <div key={m.id} className="p-3 rounded-xl bg-orange-50/70 border border-orange-100">
                <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold bg-orange-100 text-orange-700 mb-1">
                  {daysUntilExpiry(m.expiryDate)} days left
                </span>
                <p className="text-xs font-semibold text-slate-800">
                  Batch #{m.batchNumber} {m.name} — Expires soon
                </p>
              </div>
            ))}

            {alerts.low.map((m) => (
              <div
                key={`low-${m.id}`}
                className="p-3 rounded-xl bg-rose-50/60 border border-rose-100 flex items-center justify-between gap-2"
              >
                <div>
                  <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-700 mb-1">
                    {m.stockQty === 0 ? "Out of Stock" : "Low Stock Alert"}
                  </span>
                  <p className="text-xs font-semibold text-slate-800">
                    {m.name} — {m.stockQty} {m.unit} left
                  </p>
                </div>
                <button
                  onClick={() => onOpenReorder(m)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50 shrink-0"
                >
                  Reorder
                </button>
              </div>
            ))}

            {alerts.activePOs.map((po) => (
              <div key={po.id} className="p-3 rounded-xl bg-teal-50/60 border border-teal-100">
                <span className="inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-100 text-teal-700 mb-1">
                  {po.status}
                </span>
                <p className="text-xs font-semibold text-slate-800">
                  {po.poNumber} {po.supplier} — {formatPKR(po.totalAmount)}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">{po.itemsSummary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
