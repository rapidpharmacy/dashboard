"use client";

import { useState, useEffect } from "react";
import { X } from "lucide-react";
import { Medicine } from "@/lib/types";
import { formatPKR } from "@/lib/format";

interface MedicineModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: Omit<Medicine, "id">, existingId?: string) => Promise<void>;
  initial?: Medicine | null;
  prefill?: Partial<Medicine> | null;
}

const CATEGORIES = [
  "Analgesic",
  "Antibiotic",
  "Cardiac",
  "Diabetes",
  "GI",
  "Respiratory",
  "Vitamins",
  "General",
];

export default function MedicineModal({ open, onClose, onSave, initial, prefill }: MedicineModalProps) {
  const [name, setName] = useState("");
  const [brandName, setBrandName] = useState("");
  const [sku, setSku] = useState("");
  const [batchNumber, setBatchNumber] = useState("");
  const [category, setCategory] = useState("General");
  const [stockQty, setStockQty] = useState("10");
  const [unit, setUnit] = useState("boxes");
  const [tabletsPerBox, setTabletsPerBox] = useState("16");
  const [purchasingPrice, setPurchasingPrice] = useState("300");
  const [sellingBoxPrice, setSellingBoxPrice] = useState("350");
  const [sellingTabletPrice, setSellingTabletPrice] = useState("25");
  const [reorderLevel, setReorderLevel] = useState("10");
  const [expiryDate, setExpiryDate] = useState("");
  const [supplier, setSupplier] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initial) {
      setName(initial.name);
      setBrandName(initial.brandName || "");
      setSku(initial.sku);
      setBatchNumber(initial.batchNumber || "");
      setCategory(initial.category || "General");
      setStockQty(String(initial.stockQty));
      setUnit(initial.unit || "boxes");
      setTabletsPerBox(String(initial.tabletsPerBox || 0));
      setPurchasingPrice(String(initial.purchasingPrice || 0));
      setSellingBoxPrice(String(initial.sellingBoxPrice || 0));
      setSellingTabletPrice(String(initial.sellingTabletPrice || 0));
      setReorderLevel(String(initial.reorderLevel ?? 10));
      setExpiryDate(initial.expiryDate);
      setSupplier(initial.supplier || "");
    } else {
      const nextYear = new Date();
      nextYear.setFullYear(nextYear.getFullYear() + 1);
      setName(prefill?.name || "");
      setBrandName(prefill?.brandName || "");
      setSku(prefill?.sku || `RRP-${Math.floor(1000 + Math.random() * 9000)}`);
      setBatchNumber(prefill?.batchNumber || `B-${Math.floor(100 + Math.random() * 900)}`);
      setCategory(prefill?.category || "General");
      setStockQty(String(prefill?.stockQty ?? 10));
      setUnit(prefill?.unit || "boxes");
      setTabletsPerBox(String(prefill?.tabletsPerBox ?? 16));
      setPurchasingPrice(String(prefill?.purchasingPrice ?? 300));
      setSellingBoxPrice(String(prefill?.sellingBoxPrice ?? 350));
      setSellingTabletPrice(String(prefill?.sellingTabletPrice ?? 25));
      setReorderLevel(String(prefill?.reorderLevel ?? 10));
      setExpiryDate(prefill?.expiryDate || nextYear.toISOString().split("T")[0]);
      setSupplier(prefill?.supplier || "");
    }
  }, [initial, prefill, open]);

  if (!open) return null;

  const tabsNum = Math.max(0, Number(tabletsPerBox) || 0);
  const boxCostNum = Math.max(0, Number(purchasingPrice) || 0);
  const autoTabletCost = tabsNum > 0 ? boxCostNum / tabsNum : 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const qty = Math.max(0, Number(stockQty) || 0);
      await onSave(
        {
          name: name.trim(),
          brandName: brandName.trim(),
          sku: sku.trim(),
          batchNumber: batchNumber.trim(),
          category,
          stockQty: qty,
          unit: unit.trim() || "boxes",
          tabletsPerBox: tabsNum,
          totalTablets: tabsNum > 0 ? qty * tabsNum : 0,
          purchasingPrice: boxCostNum,
          perTabletCost: Number(autoTabletCost.toFixed(2)),
          sellingBoxPrice: Math.max(0, Number(sellingBoxPrice) || 0),
          sellingTabletPrice: Math.max(0, Number(sellingTabletPrice) || 0),
          reorderLevel: Math.max(0, Number(reorderLevel) || 0),
          expiryDate,
          supplier: supplier.trim(),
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
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              {initial ? "Amend Inventory Item" : "Add Inventory Item"}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Per-tablet cost calculates automatically from box cost ÷ tablets per box
            </p>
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
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Item Name *</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Paracetamol 500mg"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Brand Name</label>
              <input
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="e.g. Panadol (GSK)"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">SKU</label>
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Batch #</label>
              <input
                value={batchNumber}
                onChange={(e) => setBatchNumber(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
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
                placeholder="e.g. GSK Pakistan"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Quantity (Boxes)</label>
              <input
                type="number"
                min={0}
                value={stockQty}
                onChange={(e) => setStockQty(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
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
                placeholder="0 if not sold per tablet"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Purchasing Price / Box (Rs.)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={purchasingPrice}
                onChange={(e) => setPurchasingPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Auto Per-Tablet Cost (Rs.)
              </label>
              <div className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-800">
                {tabsNum > 0 ? formatPKR(autoTabletCost, true) : "—"}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Selling Price / Box (Rs.)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={sellingBoxPrice}
                onChange={(e) => setSellingBoxPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Selling Price / Tablet (Rs.)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={sellingTabletPrice}
                onChange={(e) => setSellingTabletPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Expiry Date *</label>
              <input
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Low Stock Alert Level</label>
              <input
                type="number"
                min={0}
                value={reorderLevel}
                onChange={(e) => setReorderLevel(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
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
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[var(--theme-primary)] text-white hover:opacity-90 disabled:opacity-60"
            >
              {saving ? "Saving..." : initial ? "Save Changes" : "Add Item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
