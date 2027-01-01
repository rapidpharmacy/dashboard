"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { PurchaseRecord } from "@/lib/types";
import { formatPKR, formatShortDate } from "@/lib/format";
import { exportToExcel, exportToPDF } from "@/lib/export";
import ExportButtons from "./ExportButtons";

interface PurchasingTabProps {
  purchases: PurchaseRecord[];
  onAddPurchase: (payload: {
    date: string;
    brandName: string;
    name: string;
    quantity: number;
    tabletsPerBox?: number;
    purchasingPrice: number;
    perTabletCost?: number;
    expiryDate: string;
    supplier?: string;
  }) => Promise<void>;
  onDeletePurchase: (id: string) => Promise<void>;
}

export default function PurchasingTab({
  purchases,
  onAddPurchase,
  onDeletePurchase,
}: PurchasingTabProps) {
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [brandName, setBrandName] = useState("");
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [tabletsPerBox, setTabletsPerBox] = useState("");
  const [purchasingPrice, setPurchasingPrice] = useState("");
  const [perTabletCostOverride, setPerTabletCostOverride] = useState("");
  const [expiryDate, setExpiryDate] = useState(
    new Date(Date.now() + 365 * 86400000).toISOString().split("T")[0]
  );
  const [supplier, setSupplier] = useState("");
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [brandFilter, setBrandFilter] = useState("All");

  const tabsNum = Number(tabletsPerBox) || 0;
  const priceNum = Number(purchasingPrice) || 0;
  const autoPerTablet = tabsNum > 0 && priceNum > 0 ? priceNum / tabsNum : 0;
  const effectivePerTablet =
    perTabletCostOverride && Number(perTabletCostOverride) > 0
      ? Number(perTabletCostOverride)
      : autoPerTablet;

  const brands = useMemo(
    () => ["All", ...Array.from(new Set(purchases.map((p) => p.brandName).filter(Boolean)))],
    [purchases]
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return purchases.filter((p) => {
      if (brandFilter !== "All" && p.brandName !== brandFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !(p.brandName || "").toLowerCase().includes(q) &&
        !String(p.serialNo).includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [purchases, search, brandFilter]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !purchasingPrice) return;
    setSaving(true);
    try {
      await onAddPurchase({
        date,
        brandName: brandName.trim(),
        name: name.trim(),
        quantity: Math.max(1, Number(quantity) || 1),
        tabletsPerBox: tabsNum > 0 ? tabsNum : 0,
        purchasingPrice: Math.max(0, priceNum),
        perTabletCost: effectivePerTablet > 0 ? Number(effectivePerTablet.toFixed(2)) : 0,
        expiryDate,
        supplier: supplier.trim(),
      });
      setName("");
      setBrandName("");
      setQuantity("1");
      setTabletsPerBox("");
      setPurchasingPrice("");
      setPerTabletCostOverride("");
      setSupplier("");
    } finally {
      setSaving(false);
    }
  }

  const headers = [
    "S.No",
    "Date",
    "Brand Name",
    "Name",
    "Quantity",
    "Tablets / Box",
    "Purchasing Price (PKR)",
    "Per Tablet Cost (PKR)",
    "Total Cost (PKR)",
    "Expiry",
  ];
  const exportRows = filtered.map((p) => [
    p.serialNo,
    p.date,
    p.brandName || "—",
    p.name,
    p.quantity,
    p.tabletsPerBox || "—",
    p.purchasingPrice,
    p.perTabletCost || "—",
    p.totalCost,
    p.expiryDate,
  ]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Stock Purchasing</h2>
          <p className="text-xs text-slate-500">
            Add box purchases — per-tablet cost breaks down automatically and updates Inventory stock
          </p>
        </div>
        <ExportButtons
          onExcel={() => exportToExcel("rapid-relief-purchasing", "Stock Purchasing", headers, exportRows)}
          onPDF={() =>
            exportToPDF(
              "Stock Purchasing Report",
              headers,
              exportRows,
              `Total Shown: ${formatPKR(filtered.reduce((s, p) => s + p.totalCost, 0))}`
            )
          }
        />
      </div>

      {/* Add Stock Purchasing Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900">Add Stock Purchase Entry</h3>
          {autoPerTablet > 0 && (
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
              Auto Breakdown: {formatPKR(autoPerTablet, true)} / tablet
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Brand Name</label>
            <input
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="e.g. Panadol (GSK)"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Paracetamol 500mg"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Quantity (Boxes) *</label>
            <input
              type="number"
              required
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tablets per Box (Optional)
            </label>
            <input
              type="number"
              min={0}
              value={tabletsPerBox}
              onChange={(e) => setTabletsPerBox(e.target.value)}
              placeholder="e.g. 16"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Purchasing Price / Box (Rs.) *
            </label>
            <input
              type="number"
              step="0.01"
              required
              min={0}
              value={purchasingPrice}
              onChange={(e) => setPurchasingPrice(e.target.value)}
              placeholder="e.g. 300"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Per Tablet Cost (Optional)
            </label>
            <input
              type="number"
              step="0.01"
              min={0}
              value={perTabletCostOverride}
              onChange={(e) => setPerTabletCostOverride(e.target.value)}
              placeholder={autoPerTablet > 0 ? autoPerTablet.toFixed(2) : "Auto-calculated"}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Expiry *</label>
            <input
              type="date"
              required
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="text-xs text-slate-600">
            Total Purchase Cost:{" "}
            <strong className="text-slate-900">
              {formatPKR((Number(quantity) || 0) * priceNum)}
            </strong>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--theme-primary)] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            {saving ? "Saving..." : "Add Purchase & Update Inventory"}
          </button>
        </div>
      </form>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search S.No, medicine name, or brand..."
          className="flex-1 min-w-[200px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
        />
        <select
          value={brandFilter}
          onChange={(e) => setBrandFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
        >
          {brands.map((b) => (
            <option key={b} value={b}>
              Brand: {b}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/70 text-xs font-medium text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-3 px-3">S.No</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Brand Name</th>
                <th className="py-3 px-3">Name</th>
                <th className="py-3 px-3">Qty</th>
                <th className="py-3 px-3">Tablets/Box</th>
                <th className="py-3 px-3">Purchasing Price</th>
                <th className="py-3 px-3">Per Tablet Cost</th>
                <th className="py-3 px-3">Expiry</th>
                <th className="py-3 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-3 text-xs font-semibold text-slate-700">{p.serialNo}</td>
                  <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                    {formatShortDate(p.date)}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-700">{p.brandName || "—"}</td>
                  <td className="py-3 px-3 text-xs font-semibold text-slate-900">{p.name}</td>
                  <td className="py-3 px-3 text-xs text-slate-800">{p.quantity}</td>
                  <td className="py-3 px-3 text-xs text-slate-600">
                    {p.tabletsPerBox && p.tabletsPerBox > 0 ? p.tabletsPerBox : "—"}
                  </td>
                  <td className="py-3 px-3 text-xs font-medium text-slate-900 whitespace-nowrap">
                    {formatPKR(p.purchasingPrice)}
                    <div className="text-[10px] text-slate-400">Total: {formatPKR(p.totalCost)}</div>
                  </td>
                  <td className="py-3 px-3 text-xs text-teal-700 font-medium whitespace-nowrap">
                    {p.perTabletCost && p.perTabletCost > 0
                      ? formatPKR(p.perTabletCost, true)
                      : "—"}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                    {formatShortDate(p.expiryDate)}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => onDeletePurchase(p.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      title="Delete purchase record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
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
