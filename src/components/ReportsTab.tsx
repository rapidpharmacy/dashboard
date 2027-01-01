"use client";

import { useMemo } from "react";
import { Download } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Medicine, PurchaseOrder, Sale } from "@/lib/types";
import { downloadCSV, formatCompactPKR, formatPKR, getMedicineStatus } from "@/lib/format";
import { monthlyMovementData } from "@/lib/seed-data";

interface ReportsTabProps {
  medicines: Medicine[];
  purchaseOrders: PurchaseOrder[];
  sales: Sale[];
  warningDays: number;
}

export default function ReportsTab({
  medicines,
  purchaseOrders,
  sales,
  warningDays,
}: ReportsTabProps) {
  const categoryValues = useMemo(() => {
    const map = new Map<string, number>();
    medicines.forEach((m) => {
      map.set(m.category, (map.get(m.category) ?? 0) + m.stockQty * m.unitPrice);
    });
    return Array.from(map.entries()).map(([category, value]) => ({
      category,
      value,
    }));
  }, [medicines]);

  const totalSales = sales.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalPurchases = purchaseOrders.reduce((sum, p) => sum + p.totalAmount, 0);
  const inventoryValue = medicines.reduce((sum, m) => sum + m.stockQty * m.unitPrice, 0);
  const attentionItems = medicines.filter((m) => getMedicineStatus(m, warningDays) !== "In Stock");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Reports & Analytics</h2>
          <p className="text-xs text-slate-500">Financial summaries and stock health reports in PKR (Rs.)</p>
        </div>
        <button
          onClick={() =>
            downloadCSV(
              "rapid-relief-pharmacy-sales-report.csv",
              ["Invoice", "Customer", "Payment Method", "Total (PKR)", "Date"],
              sales.map((s) => [s.invoiceNumber, s.customerName, s.paymentMethod, s.totalAmount, s.createdAt])
            )
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
        >
          <Download className="w-4 h-4" /> Export Sales CSV
        </button>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Inventory Valuation</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatCompactPKR(inventoryValue)}</p>
          <p className="text-xs text-slate-500 mt-0.5">{formatPKR(inventoryValue)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Purchase Orders</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatCompactPKR(totalPurchases)}</p>
          <p className="text-xs text-slate-500 mt-0.5">{purchaseOrders.length} orders tracked</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Recent POS Revenue</p>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{formatPKR(totalSales)}</p>
          <p className="text-xs text-slate-500 mt-0.5">{sales.length} invoices recorded</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-1">Monthly Revenue Trend (PKR)</h3>
          <p className="text-xs text-slate-500 mb-4">6-month revenue performance</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyMovementData}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748B" }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(v: number) => formatPKR(v)} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke="#0D9488"
                  strokeWidth={2.5}
                  fill="url(#revGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-1">Stock Value by Category (PKR)</h3>
          <p className="text-xs text-slate-500 mb-4">Live valuation across medicine categories</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryValues}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="category" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748B" }} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: "#64748B" }}
                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                />
                <Tooltip formatter={(v: number) => formatPKR(v)} />
                <Bar dataKey="value" name="Value" fill="#0F766E" radius={[6, 6, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Attention Audit */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">Items Requiring Attention</h3>
          <span className="text-xs font-medium text-amber-700">{attentionItems.length} flagged SKUs</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/70 text-xs font-medium text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Medicine</th>
                <th className="py-3 px-3">Batch</th>
                <th className="py-3 px-3">Stock</th>
                <th className="py-3 px-3">Expiry Date</th>
                <th className="py-3 px-4">Issue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attentionItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                    All medicines are healthy and in stock.
                  </td>
                </tr>
              ) : (
                attentionItems.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 px-4 font-semibold text-slate-900">{m.name}</td>
                    <td className="py-3 px-3 text-xs text-slate-600">{m.batchNumber}</td>
                    <td className="py-3 px-3 text-xs text-slate-700">
                      {m.stockQty} {m.unit}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600">{m.expiryDate}</td>
                    <td className="py-3 px-4 text-xs font-semibold text-orange-700">
                      {getMedicineStatus(m, warningDays)}
                    </td>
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
