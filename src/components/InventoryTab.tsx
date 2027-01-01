"use client";

import { useMemo, useState } from "react";
import { Download, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { Medicine } from "@/lib/types";
import { downloadCSV, formatPKR, formatShortDate, getMedicineStatus } from "@/lib/format";
import { MedicineStatusBadge } from "./StatusBadge";

interface InventoryTabProps {
  medicines: Medicine[];
  warningDays: number;
  searchQuery: string;
  onAdd: () => void;
  onEdit: (med: Medicine) => void;
  onAdjustStock: (med: Medicine, delta: number) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function InventoryTab({
  medicines,
  warningDays,
  searchQuery,
  onAdd,
  onEdit,
  onAdjustStock,
  onDelete,
}: InventoryTabProps) {
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(medicines.map((m) => m.category)))],
    [medicines]
  );

  const filtered = useMemo(() => {
    return medicines.filter((m) => {
      const q = searchQuery.toLowerCase();
      if (
        q &&
        !m.name.toLowerCase().includes(q) &&
        !m.sku.toLowerCase().includes(q) &&
        !m.batchNumber.toLowerCase().includes(q) &&
        !m.supplier.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (categoryFilter !== "All" && m.category !== categoryFilter) return false;
      const status = getMedicineStatus(m, warningDays);
      if (statusFilter !== "All" && status !== statusFilter) return false;
      return true;
    });
  }, [medicines, searchQuery, categoryFilter, statusFilter, warningDays]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Inventory Management</h2>
          <p className="text-xs text-slate-500">
            Track medicines, batches, expiry dates, and stock levels in PKR (Rs.)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() =>
              downloadCSV(
                "rapid-relief-pharmacy-inventory.csv",
                ["Name", "Generic", "SKU", "Batch", "Category", "Stock", "Unit", "Reorder Level", "Expiry", "Unit Price (PKR)", "Supplier"],
                filtered.map((m) => [
                  m.name,
                  m.generic,
                  m.sku,
                  m.batchNumber,
                  m.category,
                  m.stockQty,
                  m.unit,
                  m.reorderLevel,
                  m.expiryDate,
                  m.unitPrice,
                  m.supplier,
                ])
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={onAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
          >
            <Plus className="w-4 h-4" /> Add Medicine
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 bg-white rounded-2xl border border-slate-200/80 p-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-1">
          {["All", "In Stock", "Low Stock", "Expiring Soon", "Out of Stock"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                statusFilter === s
                  ? "bg-teal-600 text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span className="text-xs text-slate-500">Category:</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/70 text-xs font-medium text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">Medicine</th>
                <th className="py-3 px-3">SKU / Batch</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Supplier</th>
                <th className="py-3 px-3">Stock Adjust</th>
                <th className="py-3 px-3">Expiry Date</th>
                <th className="py-3 px-3">Unit Price</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-sm text-slate-500">
                    No medicines found. Click &ldquo;Add Medicine&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{m.name}</div>
                      <div className="text-xs text-slate-500">{m.generic}</div>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                      {m.sku} / {m.batchNumber}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600">{m.category}</td>
                    <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">{m.supplier}</td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg p-0.5">
                        <button
                          onClick={() => onAdjustStock(m, -1)}
                          className="p-1 rounded hover:bg-white text-slate-600"
                          title="Decrease stock"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="min-w-[52px] text-center text-xs font-semibold text-slate-800">
                          {m.stockQty} {m.unit}
                        </span>
                        <button
                          onClick={() => onAdjustStock(m, 1)}
                          className="p-1 rounded hover:bg-white text-slate-600"
                          title="Increase stock"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                      {formatShortDate(m.expiryDate)}
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold text-slate-900 whitespace-nowrap">
                      {formatPKR(m.unitPrice)}
                    </td>
                    <td className="py-3 px-3">
                      <MedicineStatusBadge status={getMedicineStatus(m, warningDays)} />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => onEdit(m)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-teal-700 hover:bg-teal-50 mr-1"
                        title="Edit"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(m.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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
