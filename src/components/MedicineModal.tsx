"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { Medicine } from "@/lib/types";

interface MedicineModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: Omit<Medicine, "id">, existingId?: string) => Promise<void>;
  initial?: Medicine | null;
}

const CATEGORIES = [
  "Antibiotic",
  "Cardiac",
  "Diabetes",
  "GI",
  "Analgesic",
  "Respiratory",
  "Vitamins",
  "General",
];

export default function MedicineModal({ open, onClose, onSave, initial }: MedicineModalProps) {
  const [name, setName] = useState("");
  const [generic, setGeneric] = useState("");
  const [sku, setSku] = useState("");
  const [batchNumber, setBatchNumber] = useState("");
  const [category, setCategory] = useState("Antibiotic");
  const [stockQty, setStockQty] = useState("50");
  const [unit, setUnit] = useState("boxes");
  const [reorderLevel, setReorderLevel] = useState("25");
  const [expiryDate, setExpiryDate] = useState("");
  const [unitPrice, setUnitPrice] = useState("");
  const [supplier, setSupplier] = useState("GSK Pakistan");
  const [controlled, setControlled] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initial) {
      setName(initial.name);
      setGeneric(initial.generic);
      setSku(initial.sku);
      setBatchNumber(initial.batchNumber);
      setCategory(initial.category);
      setStockQty(String(initial.stockQty));
      setUnit(initial.unit);
      setReorderLevel(String(initial.reorderLevel));
      setExpiryDate(initial.expiryDate);
      setUnitPrice(String(initial.unitPrice));
      setSupplier(initial.supplier);
      setControlled(Boolean(initial.controlled));
    } else {
      const nextYear = new Date();
      nextYear.setMonth(nextYear.getMonth() + 12);
      setName("");
      setGeneric("");
      setSku(`SKU-${Math.floor(1000 + Math.random() * 9000)}`);
      setBatchNumber(`B-${Math.floor(100 + Math.random() * 900)}`);
      setCategory("Antibiotic");
      setStockQty("50");
      setUnit("boxes");
      setReorderLevel("25");
      setExpiryDate(nextYear.toISOString().split("T")[0]);
      setUnitPrice("450");
      setSupplier("GSK Pakistan");
      setControlled(false);
    }
  }, [initial, open]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          generic: generic.trim(),
          sku: sku.trim(),
          batchNumber: batchNumber.trim(),
          category,
          stockQty: Math.max(0, Number(stockQty) || 0),
          unit: unit.trim() || "boxes",
          reorderLevel: Math.max(0, Number(reorderLevel) || 0),
          expiryDate,
          unitPrice: Math.max(0, Number(unitPrice) || 0),
          supplier: supplier.trim(),
          controlled,
        },
        initial?.id
      );
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {initial ? "Edit Medicine" : "Add New Medicine"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">All prices in Pakistani Rupees (Rs.)</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Medicine Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Amoxicillin 500mg"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Form / Generic Description</label>
              <input
                value={generic}
                onChange={(e) => setGeneric(e.target.value)}
                placeholder="e.g. Oral capsule (Pack of 100)"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">SKU</label>
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Batch Number</label>
              <input
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Supplier</label>
              <input
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="e.g. Getz Pharma"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Stock Qty</label>
              <input
                type="number"
                min={0}
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Unit</label>
              <input
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="boxes, pens, bottles"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Unit Price (PKR Rs.)</label>
              <input
                type="number"
                min={0}
                value={unitPrice}
                onChange={(e) => setUnitPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Reorder Level</label>
              <input
                type="number"
                min={0}
                value={reorderLevel}
                onChange={(e) => setReorderLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Expiry Date</label>
              <input
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <label className="sm:col-span-2 flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={controlled}
                onChange={(e) => setControlled(e.target.checked)}
                className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
              />
              Controlled / Prescription-only medicine
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : initial ? "Save Changes" : "Add Medicine"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
