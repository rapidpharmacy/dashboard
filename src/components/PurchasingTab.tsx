"use client";

import { useState } from "react";
import { CheckCircle2, Plus, Truck, X } from "lucide-react";
import { Medicine, POStatus, PurchaseOrder } from "@/lib/types";
import { formatPKR, formatShortDate } from "@/lib/format";
import { POStatusBadge } from "./StatusBadge";

interface PurchasingTabProps {
  purchaseOrders: PurchaseOrder[];
  medicines: Medicine[];
  onCreatePO: (payload: {
    supplier: string;
    itemsSummary: string;
    medicineId: string;
    quantity: number;
    totalAmount: number;
    expectedDate: string;
  }) => Promise<void>;
  onUpdatePOStatus: (id: string, status: POStatus) => Promise<void>;
}

const SUPPLIERS = [
  { name: "GSK Pakistan", leadTime: "2–3 days", city: "Karachi / Lahore" },
  { name: "Getz Pharma", leadTime: "1–2 days", city: "Karachi" },
  { name: "Searle Pakistan", leadTime: "2–4 days", city: "Karachi" },
  { name: "Hilton Pharma", leadTime: "2–3 days", city: "Lahore" },
  { name: "Sanofi Pakistan", leadTime: "3–5 days", city: "Karachi" },
  { name: "Sami Pharma", leadTime: "2–3 days", city: "Karachi" },
];

export default function PurchasingTab({
  purchaseOrders,
  medicines,
  onCreatePO,
  onUpdatePOStatus,
}: PurchasingTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedMedId, setSelectedMedId] = useState(medicines[0]?.id ?? "");
  const [supplier, setSupplier] = useState("GSK Pakistan");
  const [quantity, setQuantity] = useState("50");
  const [expectedDate, setExpectedDate] = useState(
    new Date(Date.now() + 3 * 86400000).toISOString().split("T")[0]
  );
  const [saving, setSaving] = useState(false);

  const selectedMed = medicines.find((m) => m.id === selectedMedId);
  const estimatedTotal = (selectedMed?.unitPrice ?? 0) * Math.max(1, Number(quantity) || 1);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMed) return;
    setSaving(true);
    try {
      const qty = Math.max(1, Number(quantity) || 1);
      await onCreatePO({
        supplier,
        medicineId: selectedMed.id,
        itemsSummary: `${selectedMed.name} × ${qty} ${selectedMed.unit}`,
        quantity: qty,
        totalAmount: qty * selectedMed.unitPrice,
        expectedDate,
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Purchasing & Suppliers</h2>
          <p className="text-xs text-slate-500">
            Create purchase orders and receive deliveries directly into inventory stock
          </p>
        </div>
        <button
          onClick={() => {
            if (!selectedMedId && medicines[0]) setSelectedMedId(medicines[0].id);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700"
        >
          <Plus className="w-4 h-4" /> New Purchase Order
        </button>
      </div>

      {/* Purchase Orders Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">Purchase Orders</h3>
          <span className="text-xs text-slate-500">{purchaseOrders.length} orders</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/70 text-xs font-medium text-slate-500 border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">PO #</th>
                <th className="py-3 px-3">Supplier</th>
                <th className="py-3 px-3">Items</th>
                <th className="py-3 px-3">Total (PKR)</th>
                <th className="py-3 px-3">Expected</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {purchaseOrders.map((po) => (
                <tr key={po.id} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">{po.poNumber}</td>
                  <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{po.supplier}</td>
                  <td className="py-3 px-3 text-xs text-slate-600">{po.itemsSummary}</td>
                  <td className="py-3 px-3 text-xs font-semibold text-slate-900 whitespace-nowrap">
                    {formatPKR(po.totalAmount)}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-600 whitespace-nowrap">
                    {formatShortDate(po.expectedDate)}
                  </td>
                  <td className="py-3 px-3">
                    <POStatusBadge status={po.status} />
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {po.status === "Ordered" && (
                      <button
                        onClick={() => onUpdatePOStatus(po.id, "In Transit")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-sky-200 bg-sky-50 text-sky-700 text-xs font-medium mr-1.5 hover:bg-sky-100"
                      >
                        <Truck className="w-3.5 h-3.5" /> In Transit
                      </button>
                    )}
                    {po.status !== "Received" ? (
                      <button
                        onClick={() => onUpdatePOStatus(po.id, "Received")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Receive Stock
                      </button>
                    ) : (
                      <span className="text-xs text-emerald-600 font-medium">Stock Updated</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Suppliers Directory */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900 mb-3">Registered Suppliers</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SUPPLIERS.map((s) => (
            <div key={s.name} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50">
              <div className="font-semibold text-sm text-slate-900">{s.name}</div>
              <div className="text-xs text-slate-500 mt-1">Hub: {s.city}</div>
              <div className="text-xs text-teal-700 font-medium mt-0.5">Avg. Lead Time: {s.leadTime}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Create PO Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-base font-semibold text-slate-900">New Purchase Order</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Medicine</label>
                <select
                  value={selectedMedId}
                  onChange={(e) => {
                    setSelectedMedId(e.target.value);
                    const found = medicines.find((m) => m.id === e.target.value);
                    if (found?.supplier) setSupplier(found.supplier);
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  {medicines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({formatPKR(m.unitPrice)}/{m.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Supplier</label>
                <input
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Quantity</label>
                  <input
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Expected Date</label>
                  <input
                    type="date"
                    value={expectedDate}
                    onChange={(e) => setExpectedDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="p-3 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-between">
                <span className="text-xs font-medium text-teal-800">Estimated Total</span>
                <span className="text-base font-bold text-teal-900">{formatPKR(estimatedTotal)}</span>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-sm font-medium bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-60"
                >
                  {saving ? "Creating..." : "Create PO"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
