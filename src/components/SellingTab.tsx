"use client";

import { useMemo, useState } from "react";
import { Calculator, Plus } from "lucide-react";
import { Medicine, SaleRecord, SellMode } from "@/lib/types";
import { calcProfitPercent, formatPKR, formatShortDate } from "@/lib/format";
import { exportToExcel, exportToPDF } from "@/lib/export";
import ExportButtons from "./ExportButtons";

interface SellingTabProps {
  medicines: Medicine[];
  sales: SaleRecord[];
  onAddSale: (payload: {
    date: string;
    medicineId: string;
    itemName: string;
    brandName: string;
    sellMode: SellMode;
    quantity: number;
    tabletsSold: number;
    unitPrice: number;
    unitCost: number;
    paymentMethod: "Cash" | "Card" | "JazzCash / EasyPaisa";
  }) => Promise<void>;
}

export default function SellingTab({ medicines, sales, onAddSale }: SellingTabProps) {
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [medicineId, setMedicineId] = useState(medicines[0]?.id ?? "");
  const [sellMode, setSellMode] = useState<SellMode>("box");
  const [quantity, setQuantity] = useState("1");
  const [tabletsSold, setTabletsSold] = useState("1");
  const [price, setPrice] = useState(String(medicines[0]?.sellingBoxPrice ?? 350));
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "Card" | "JazzCash / EasyPaisa">("Cash");
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState("All");

  const selectedMed = medicines.find((m) => m.id === medicineId) ?? medicines[0];
  const canSellByTablet = Boolean(selectedMed?.tabletsPerBox && selectedMed.tabletsPerBox > 0);

  const unitCost = useMemo(() => {
    if (!selectedMed) return 0;
    if (sellMode === "tablet") {
      if (selectedMed.perTabletCost && selectedMed.perTabletCost > 0) return selectedMed.perTabletCost;
      if (selectedMed.tabletsPerBox && selectedMed.tabletsPerBox > 0) {
        return selectedMed.purchasingPrice / selectedMed.tabletsPerBox;
      }
      return 0;
    }
    return selectedMed.purchasingPrice;
  }, [selectedMed, sellMode]);

  const count = sellMode === "tablet" ? Math.max(0, Number(tabletsSold) || 0) : Math.max(0, Number(quantity) || 0);
  const unitSellPrice = Math.max(0, Number(price) || 0);
  const totalCost = count * unitCost;
  const totalSell = count * unitSellPrice;
  const profit = totalSell - totalCost;
  const profitPct = calcProfitPercent(totalCost, totalSell);

  function handleSelectMedicine(id: string) {
    setMedicineId(id);
    const med = medicines.find((m) => m.id === id);
    if (!med) return;
    if (sellMode === "tablet" && med.tabletsPerBox && med.tabletsPerBox > 0) {
      setPrice(String(med.sellingTabletPrice || Math.ceil((med.perTabletCost || 0) * 1.33)));
    } else {
      setSellMode("box");
      setPrice(String(med.sellingBoxPrice || Math.round(med.purchasingPrice * 1.17)));
    }
  }

  function handleChangeMode(mode: SellMode) {
    setSellMode(mode);
    if (!selectedMed) return;
    if (mode === "tablet") {
      setPrice(String(selectedMed.sellingTabletPrice || Math.ceil((selectedMed.perTabletCost || 0) * 1.33)));
    } else {
      setPrice(String(selectedMed.sellingBoxPrice || Math.round(selectedMed.purchasingPrice * 1.17)));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMed || count <= 0) return;
    setSaving(true);
    try {
      await onAddSale({
        date,
        medicineId: selectedMed.id,
        itemName: selectedMed.name,
        brandName: selectedMed.brandName,
        sellMode,
        quantity: sellMode === "box" ? count : 0,
        tabletsSold: sellMode === "tablet" ? count : 0,
        unitPrice: unitSellPrice,
        unitCost,
        paymentMethod,
      });
    } finally {
      setSaving(false);
    }
  }

  const filteredSales = useMemo(() => {
    const q = search.toLowerCase();
    return sales.filter((s) => {
      if (modeFilter !== "All" && s.sellMode !== modeFilter) return false;
      if (
        q &&
        !s.itemName.toLowerCase().includes(q) &&
        !(s.brandName || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [sales, search, modeFilter]);

  const headers = [
    "Date",
    "Item",
    "Mode",
    "Boxes",
    "Tablets Sold",
    "Unit Price (PKR)",
    "Total Sale (PKR)",
    "Cost Basis (PKR)",
    "Profit/Loss (PKR)",
    "Margin (%)",
    "Payment",
  ];
  const exportRows = filteredSales.map((s) => [
    s.date,
    s.itemName,
    s.sellMode === "tablet" ? "Per Tablet" : "Full Box",
    s.quantity,
    s.tabletsSold,
    s.unitPrice,
    s.totalPrice,
    s.totalCost,
    s.profit,
    `${s.profitPercent.toFixed(1)}%`,
    s.paymentMethod,
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Stock Selling</h2>
          <p className="text-xs text-slate-500">
            Sell by full box or individual tablet with live cost breakdown & profit margin %
          </p>
        </div>
        <ExportButtons
          onExcel={() => exportToExcel("rapid-relief-sales", "Stock Selling", headers, exportRows)}
          onPDF={() =>
            exportToPDF(
              "Stock Selling Report",
              headers,
              exportRows,
              `Total Sales: ${formatPKR(filteredSales.reduce((s, r) => s + r.totalPrice, 0))} · Total Profit: ${formatPKR(filteredSales.reduce((s, r) => s + r.profit, 0))}`
            )
          }
        />
      </div>

      {/* Quick Entry Form + Live Margin Calculator */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[var(--theme-primary)]" /> Quick Sale Entry & Margin Calculator
          </h3>
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => handleChangeMode("box")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                sellMode === "box" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              }`}
            >
              Sell Full Box
            </button>
            <button
              type="button"
              disabled={!canSellByTablet}
              onClick={() => handleChangeMode("tablet")}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition disabled:opacity-40 ${
                sellMode === "tablet" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              }`}
            >
              Sell Per Tablet
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Date *</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Item *</label>
            <select
              value={selectedMed?.id || ""}
              onChange={(e) => handleSelectMedicine(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white"
            >
              {medicines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.brandName || "—"}) — {m.stockQty} boxes
                  {m.tabletsPerBox ? ` / ${m.tabletsPerBox} tabs` : ""} · Cost {formatPKR(m.purchasingPrice)}
                </option>
              ))}
            </select>
          </div>

          {sellMode === "box" ? (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Qty (Boxes) *</label>
              <input
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                No. of Tablets Sold *
              </label>
              <input
                type="number"
                min={1}
                value={tabletsSold}
                onChange={(e) => setTabletsSold(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Price / {sellMode === "tablet" ? "Tablet" : "Box"} (Rs.) *
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        </div>

        {/* Live Cost & Profit % Breakdown Card */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
          <div>
            <div className="text-[11px] text-slate-500">Cost Basis / {sellMode === "tablet" ? "Tablet" : "Box"}</div>
            <div className="text-sm font-bold text-slate-900">{formatPKR(unitCost, true)}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Total Cost</div>
            <div className="text-sm font-bold text-slate-900">{formatPKR(totalCost, true)}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Total Sale</div>
            <div className="text-sm font-bold text-slate-900">{formatPKR(totalSell, true)}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Profit / Loss</div>
            <div className={`text-sm font-bold ${profit >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
              {profit >= 0 ? "+" : ""}
              {formatPKR(profit, true)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">Margin %</div>
            <div className={`text-base font-extrabold ${profitPct >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
              {profitPct >= 0 ? "+" : ""}
              {profitPct.toFixed(1)}%
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600">Payment:</span>
            <select
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(e.target.value as "Cash" | "Card" | "JazzCash / EasyPaisa")
              }
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
            >
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="JazzCash / EasyPaisa">JazzCash / EasyPaisa</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={saving || !selectedMed}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--theme-primary)] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving ? "Recording Sale..." : "Record Sale & Deduct Stock"}
          </button>
        </div>
      </form>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search sold items or brands..."
          className="flex-1 min-w-[200px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
        />
        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
        >
          <option value="All">Mode: All</option>
          <option value="box">Full Box</option>
          <option value="tablet">Per Tablet</option>
        </select>
      </div>

      {/* History Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/70 text-xs font-medium text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Item</th>
                <th className="py-3 px-3">Mode</th>
                <th className="py-3 px-3">Qty / Tablets</th>
                <th className="py-3 px-3">Unit Price</th>
                <th className="py-3 px-3">Total Sale</th>
                <th className="py-3 px-3">Profit / Loss</th>
                <th className="py-3 px-3">Margin %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSales.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                    {formatShortDate(s.date)}
                  </td>
                  <td className="py-3 px-3">
                    <div className="text-xs font-semibold text-slate-900">{s.itemName}</div>
                    <div className="text-[11px] text-slate-500">{s.paymentMethod}</div>
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700">
                      {s.sellMode === "tablet" ? "Per Tablet" : "Full Box"}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-700">
                    {s.sellMode === "tablet" ? `${s.tabletsSold} tabs` : `${s.quantity} boxes`}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-700">{formatPKR(s.unitPrice, true)}</td>
                  <td className="py-3 px-3 text-xs font-semibold text-slate-900">
                    {formatPKR(s.totalPrice)}
                  </td>
                  <td
                    className={`py-3 px-3 text-xs font-semibold ${
                      s.profit >= 0 ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {s.profit >= 0 ? "+" : ""}
                    {formatPKR(s.profit, true)}
                  </td>
                  <td
                    className={`py-3 px-3 text-xs font-bold ${
                      s.profitPercent >= 0 ? "text-emerald-700" : "text-rose-700"
                    }`}
                  >
                    {s.profitPercent >= 0 ? "+" : ""}
                    {s.profitPercent.toFixed(1)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
