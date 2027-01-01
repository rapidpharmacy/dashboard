"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Line,
  LineChart,
} from "recharts";
import { PurchaseRecord, SaleRecord } from "@/lib/types";
import { formatCompactPKR, formatPKR } from "@/lib/format";
import { exportToExcel, exportToPDF } from "@/lib/export";
import ExportButtons from "./ExportButtons";

interface RevenueTabProps {
  purchases: PurchaseRecord[];
  sales: SaleRecord[];
}

interface MonthlyRow {
  monthKey: string;
  label: string;
  purchasing: number;
  selling: number;
  cogs: number;
  profitLoss: number;
  marginPercent: number;
}

export default function RevenueTab({ purchases, sales }: RevenueTabProps) {
  const monthlyRows = useMemo<MonthlyRow[]>(() => {
    const map = new Map<string, { purchasing: number; selling: number; cogs: number }>();

    const toKey = (dateStr: string) => {
      const d = new Date(dateStr);
      if (Number.isNaN(d.getTime())) return "Unknown";
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    };

    purchases.forEach((p) => {
      const key = toKey(p.date);
      const cur = map.get(key) ?? { purchasing: 0, selling: 0, cogs: 0 };
      cur.purchasing += Number(p.totalCost || 0);
      map.set(key, cur);
    });

    sales.forEach((s) => {
      const key = toKey(s.date);
      const cur = map.get(key) ?? { purchasing: 0, selling: 0, cogs: 0 };
      cur.selling += Number(s.totalPrice || 0);
      cur.cogs += Number(s.totalCost || 0);
      map.set(key, cur);
    });

    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([monthKey, val]) => {
        const [yr, mo] = monthKey.split("-");
        const d = new Date(Number(yr), Number(mo) - 1, 1);
        const label = Number.isNaN(d.getTime())
          ? monthKey
          : d.toLocaleDateString("en-GB", { month: "short", year: "numeric" });
        const profitLoss = val.selling - val.cogs;
        const marginPercent = val.cogs > 0 ? (profitLoss / val.cogs) * 100 : 0;
        return {
          monthKey,
          label,
          purchasing: val.purchasing,
          selling: val.selling,
          cogs: val.cogs,
          profitLoss,
          marginPercent,
        };
      });
  }, [purchases, sales]);

  const totals = useMemo(() => {
    const purchasing = monthlyRows.reduce((s, r) => s + r.purchasing, 0);
    const selling = monthlyRows.reduce((s, r) => s + r.selling, 0);
    const cogs = monthlyRows.reduce((s, r) => s + r.cogs, 0);
    const profitLoss = selling - cogs;
    const netCashFlow = selling - purchasing;
    const marginPercent = cogs > 0 ? (profitLoss / cogs) * 100 : 0;
    return { purchasing, selling, cogs, profitLoss, netCashFlow, marginPercent };
  }, [monthlyRows]);

  const headers = [
    "Month",
    "Purchasing (PKR)",
    "Selling Revenue (PKR)",
    "Cost of Goods Sold (PKR)",
    "Profit / Loss (PKR)",
    "Margin (%)",
  ];
  const exportRows = [
    ...monthlyRows.map((r) => [
      r.label,
      r.purchasing,
      r.selling,
      r.cogs,
      r.profitLoss,
      `${r.marginPercent.toFixed(1)}%`,
    ]),
    [
      "TOTAL",
      totals.purchasing,
      totals.selling,
      totals.cogs,
      totals.profitLoss,
      `${totals.marginPercent.toFixed(1)}%`,
    ],
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Revenue & Profit / Loss</h2>
          <p className="text-xs text-slate-500">
            Month-by-month revenue, purchasing, COGS, profit/loss breakdown, and margin %
          </p>
        </div>
        <ExportButtons
          onExcel={() =>
            exportToExcel("rapid-relief-revenue-report", "Monthly Revenue & Profit/Loss", headers, exportRows)
          }
          onPDF={() =>
            exportToPDF(
              "Monthly Revenue & Profit/Loss Report",
              headers,
              exportRows,
              `Total Revenue: ${formatPKR(totals.selling)} · Total Gross Profit: ${formatPKR(totals.profitLoss)} (${totals.marginPercent.toFixed(1)}%)`
            )
          }
        />
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Selling Revenue</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatCompactPKR(totals.selling)}</p>
          <p className="text-xs text-slate-500 mt-0.5">{formatPKR(totals.selling)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Total Purchasing Spend</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{formatCompactPKR(totals.purchasing)}</p>
          <p className="text-xs text-slate-500 mt-0.5">{formatPKR(totals.purchasing)}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Gross Profit / Loss (Sales − COGS)</p>
          <p
            className={`text-2xl font-bold mt-1 ${
              totals.profitLoss >= 0 ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            {totals.profitLoss >= 0 ? "+" : ""}
            {formatPKR(totals.profitLoss)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Margin: {totals.marginPercent.toFixed(1)}%
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Net Cash Flow (Sales − Purchases)</p>
          <p
            className={`text-2xl font-bold mt-1 ${
              totals.netCashFlow >= 0 ? "text-emerald-700" : "text-amber-600"
            }`}
          >
            {totals.netCashFlow >= 0 ? "+" : ""}
            {formatPKR(totals.netCashFlow)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Across {monthlyRows.length} active months</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-1">Monthly Purchasing vs Selling</h3>
          <p className="text-xs text-slate-500 mb-4">PKR comparison month by month</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyRows}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748B" }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                <Tooltip formatter={(v: number) => formatPKR(v)} />
                <Legend />
                <Bar dataKey="purchasing" name="Purchasing" fill="#94A3B8" radius={[6, 6, 0, 0]} maxBarSize={32} />
                <Bar dataKey="selling" name="Selling Revenue" fill="#0D9488" radius={[6, 6, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
          <h3 className="text-base font-semibold text-slate-900 mb-1">Monthly Profit / Loss Trend</h3>
          <p className="text-xs text-slate-500 mb-4">Gross profit earned per month (PKR)</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyRows}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#64748B" }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#64748B" }} />
                <Tooltip formatter={(v: number) => formatPKR(v, true)} />
                <Line
                  type="monotone"
                  dataKey="profitLoss"
                  name="Profit / Loss"
                  stroke="#059669"
                  strokeWidth={3}
                  dot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Detailed Month-by-Month Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-900">Detailed Monthly Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/70 text-xs font-medium text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Month</th>
                <th className="py-3 px-3">Purchasing Cost</th>
                <th className="py-3 px-3">Selling Revenue</th>
                <th className="py-3 px-3">COGS (Items Sold Cost)</th>
                <th className="py-3 px-3">Gross Profit / Loss</th>
                <th className="py-3 px-4 text-right">Margin %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {monthlyRows.map((r) => (
                <tr key={r.monthKey} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-slate-900">{r.label}</td>
                  <td className="py-3 px-3 text-xs text-slate-700">{formatPKR(r.purchasing)}</td>
                  <td className="py-3 px-3 text-xs font-semibold text-slate-900">{formatPKR(r.selling)}</td>
                  <td className="py-3 px-3 text-xs text-slate-600">{formatPKR(r.cogs, true)}</td>
                  <td
                    className={`py-3 px-3 text-xs font-bold ${
                      r.profitLoss >= 0 ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {r.profitLoss >= 0 ? "+" : ""}
                    {formatPKR(r.profitLoss, true)}
                  </td>
                  <td
                    className={`py-3 px-4 text-right text-xs font-bold ${
                      r.marginPercent >= 0 ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {r.marginPercent >= 0 ? "+" : ""}
                    {r.marginPercent.toFixed(1)}%
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold">
                <td className="py-3 px-4 text-slate-900">TOTAL</td>
                <td className="py-3 px-3 text-xs text-slate-900">{formatPKR(totals.purchasing)}</td>
                <td className="py-3 px-3 text-xs text-slate-900">{formatPKR(totals.selling)}</td>
                <td className="py-3 px-3 text-xs text-slate-900">{formatPKR(totals.cogs, true)}</td>
                <td
                  className={`py-3 px-3 text-xs ${
                    totals.profitLoss >= 0 ? "text-emerald-700" : "text-rose-700"
                  }`}
                >
                  {totals.profitLoss >= 0 ? "+" : ""}
                  {formatPKR(totals.profitLoss, true)}
                </td>
                <td className="py-3 px-4 text-right text-xs text-emerald-700">
                  {totals.marginPercent.toFixed(1)}%
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
