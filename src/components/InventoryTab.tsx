"use client";

import { useMemo, useState } from "react";
import { Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { Medicine } from "@/lib/types";
import { formatPKR, formatShortDate, getMedicineStatus } from "@/lib/format";
import { exportToExcel, exportToPDF } from "@/lib/export";
import { MedicineStatusBadge } from "./StatusBadge";
import ExportButtons from "./ExportButtons";

interface InventoryTabProps {
  medicines: Medicine[];
  warningDays: number;
  searchQuery: string;
  canEdit: boolean;
  onAdd: () => void;
  onEdit: (med: Medicine) => void;
  onAdjustStock: (med: Medicine, delta: number) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function InventoryTab({
  medicines,
  warningDays,
  searchQuery,
  canEdit,
  onAdd,
  onEdit,
  onAdjustStock,
  onDelete,
}: InventoryTabProps) {
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [brandFilter, setBrandFilter] = useState("All");
  const [localSearch, setLocalSearch] = useState("");

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(medicines.map((m) => m.category || "General")))],
    [medicines]
  );
  const brands = useMemo(
    () => ["All", ...Array.from(new Set(medicines.map((m) => m.brandName).filter(Boolean)))],
    [medicines]
  );

  const filtered = useMemo(() => {
    const q = (localSearch || searchQuery).toLowerCase();
    return medicines.filter((m) => {
      if (
        q &&
        !m.name.toLowerCase().includes(q) &&
        !(m.brandName || "").toLowerCase().includes(q) &&
        !m.sku.toLowerCase().includes(q) &&
        !(m.batchNumber || "").toLowerCase().includes(q)
      ) {
        return false;
      }
      if (categoryFilter !== "All" && m.category !== categoryFilter) return false;
      if (brandFilter !== "All" && m.brandName !== brandFilter) return false;
      if (statusFilter !== "All" && getMedicineStatus(m, warningDays) !== statusFilter) return false;
      return true;
    });
  }, [medicines, searchQuery, localSearch, categoryFilter, brandFilter, statusFilter, warningDays]);

  const headers = [
    "S.No",
    "Name",
    "Brand Name",
    "Category",
    "Stock (Boxes)",
    "Tablets/Box",
    "Total Tablets",
    "Box Cost (PKR)",
    "Per Tablet Cost",
    "Sell Box (PKR)",
    "Sell Tablet (PKR)",
    "Expiry Date",
    "Status",
  ];

  const exportRows = filtered.map((m, idx) => [
    idx + 1,
    m.name,
    m.brandName || "—",
    m.category,
    m.stockQty,
    m.tabletsPerBox || "—",
    m.tabletsPerBox && m.tabletsPerBox > 0 ? m.totalTablets ?? m.stockQty * m.tabletsPerBox : "—",
    m.purchasingPrice,
    m.perTabletCost || "—",
    m.sellingBoxPrice,
    m.sellingTabletPrice || "—",
    m.expiryDate,
    getMedicineStatus(m, warningDays),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Inventory Stock</h2>
          <p className="text-xs text-slate-500">
            View, amend, filter, search, and export all medicine stock in PKR (Rs.)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportButtons
            onExcel={() => exportToExcel("rapid-relief-inventory", "Inventory Stock", headers, exportRows)}
            onPDF={() =>
              exportToPDF(
                "Inventory Stock Report",
                headers,
                exportRows,
                `Showing ${filtered.length} of ${medicines.length} items`
              )
            }
          />
          {canEdit && (
            <button
              onClick={onAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--theme-primary)] text-white text-xs font-semibold hover:opacity-90"
            >
              <Plus className="w-4 h-4" /> Add Item
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-sm flex flex-wrap items-center gap-3">
        <input
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder="Filter by name, brand, SKU, batch..."
          className="flex-1 min-w-[200px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
        >
          {["All", "In Stock", "Low Stock", "Expiring Soon", "Out of Stock"].map((s) => (
            <option key={s} value={s}>
              Status: {s}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              Category: {c}
            </option>
          ))}
        </select>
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

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/70 text-xs font-medium text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-3 px-3">S.No</th>
                <th className="py-3 px-3">Name / Brand</th>
                <th className="py-3 px-3">Stock (Boxes)</th>
                <th className="py-3 px-3">Tabs / Box</th>
                <th className="py-3 px-3">Box Cost</th>
                <th className="py-3 px-3">Tab Cost</th>
                <th className="py-3 px-3">Sell Box / Tab</th>
                <th className="py-3 px-3">Expiry</th>
                <th className="py-3 px-3">Status</th>
                {canEdit && <th className="py-3 px-3 text-right">Amend</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-sm text-slate-500">
                    No inventory items match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((m, idx) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-3 text-xs text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-slate-900 text-xs">{m.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {m.brandName || "—"} · {m.sku}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      {canEdit ? (
                        <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-0.5">
                          <button
                            onClick={() => onAdjustStock(m, -1)}
                            className="p-1 rounded hover:bg-white text-slate-600"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="min-w-[44px] text-center text-xs font-semibold text-slate-800">
                            {m.stockQty}
                          </span>
                          <button
                            onClick={() => onAdjustStock(m, 1)}
                            className="p-1 rounded hover:bg-white text-slate-600"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold text-slate-800">{m.stockQty}</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600">
                      {m.tabletsPerBox && m.tabletsPerBox > 0 ? (
                        <div>
                          <div>{m.tabletsPerBox}/box</div>
                          <div className="text-[11px] text-slate-400">
                            {m.totalTablets ?? m.stockQty * m.tabletsPerBox} left
                          </div>
                        </div>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-3 px-3 text-xs font-medium text-slate-800 whitespace-nowrap">
                      {formatPKR(m.purchasingPrice)}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                      {m.perTabletCost && m.perTabletCost > 0 ? formatPKR(m.perTabletCost, true) : "—"}
                    </td>
                    <td className="py-3 px-3 text-xs text-emerald-700 font-medium whitespace-nowrap">
                      {formatPKR(m.sellingBoxPrice)}
                      {m.sellingTabletPrice && m.sellingTabletPrice > 0
                        ? ` / ${formatPKR(m.sellingTabletPrice, true)}`
                        : ""}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                      {formatShortDate(m.expiryDate)}
                    </td>
                    <td className="py-3 px-3">
                      <MedicineStatusBadge status={getMedicineStatus(m, warningDays)} />
                    </td>
                    {canEdit && (
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <button
                          onClick={() => onEdit(m)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-[var(--theme-primary)] hover:bg-slate-100 mr-1"
                          title="Amend item"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onDelete(m.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50"
                          title="Delete item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}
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
