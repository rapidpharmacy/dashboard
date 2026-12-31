"use client";

import { useState } from "react";
import { Plus, Receipt, ShoppingBag, Trash2 } from "lucide-react";
import { Medicine, Sale } from "@/lib/types";
import { formatPKR } from "@/lib/format";

interface SalesTabProps {
  medicines: Medicine[];
  sales: Sale[];
  onCompleteSale: (payload: {
    customerName: string;
    paymentMethod: "Cash" | "Card" | "JazzCash / EasyPaisa";
    items: { medicineId: string; name: string; quantity: number; unitPrice: number }[];
  }) => Promise<void>;
}

interface CartItem {
  medicineId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  maxQty: number;
}

export default function SalesTab({ medicines, sales, onCompleteSale }: SalesTabProps) {
  const [customerName, setCustomerName] = useState("Walk-in Customer");
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "Card" | "JazzCash / EasyPaisa">("Cash");
  const [selectedMedId, setSelectedMedId] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const availableMeds = medicines.filter((m) => m.stockQty > 0);
  const totalAmount = cart.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);

  function addToCart() {
    const id = selectedMedId || availableMeds[0]?.id;
    const med = availableMeds.find((m) => m.id === id);
    if (!med) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.medicineId === med.id);
      if (existing) {
        return prev.map((i) =>
          i.medicineId === med.id
            ? { ...i, quantity: Math.min(i.maxQty, i.quantity + 1) }
            : i
        );
      }
      return [
        ...prev,
        {
          medicineId: med.id,
          name: med.name,
          quantity: 1,
          unitPrice: med.unitPrice,
          maxQty: med.stockQty,
        },
      ];
    });
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (cart.length === 0) return;
    setSubmitting(true);
    try {
      await onCompleteSale({
        customerName,
        paymentMethod,
        items: cart.map(({ medicineId, name, quantity, unitPrice }) => ({
          medicineId,
          name,
          quantity,
          unitPrice,
        })),
      });
      setCart([]);
      setCustomerName("Walk-in Customer");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Sales & Dispense (POS)</h2>
        <p className="text-xs text-slate-500">
          Complete customer sales in PKR — stock quantities are deducted automatically
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* New Sale POS Card */}
        <form
          onSubmit={handleCheckout}
          className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4 h-fit"
        >
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-teal-600" />
            <h3 className="text-base font-semibold text-slate-900">New Sale</h3>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Customer Name</label>
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Add Medicine</label>
            <div className="flex gap-2">
              <select
                value={selectedMedId || availableMeds[0]?.id || ""}
                onChange={(e) => setSelectedMedId(e.target.value)}
                className="flex-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs bg-white"
              >
                {availableMeds.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} — {formatPKR(m.unitPrice)} ({m.stockQty} left)
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={addToCart}
                className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Cart */}
          <div className="border border-slate-100 rounded-xl divide-y divide-slate-100 bg-slate-50/50">
            {cart.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">Cart is empty. Add medicines above.</p>
            ) : (
              cart.map((item) => (
                <div key={item.medicineId} className="p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-slate-800">{item.name}</div>
                    <div className="text-[11px] text-slate-500">{formatPKR(item.unitPrice)} each</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={item.maxQty}
                      value={item.quantity}
                      onChange={(e) =>
                        setCart((prev) =>
                          prev.map((i) =>
                            i.medicineId === item.medicineId
                              ? { ...i, quantity: Math.max(1, Math.min(i.maxQty, Number(e.target.value) || 1)) }
                              : i
                          )
                        )
                      }
                      className="w-14 rounded-lg border border-slate-200 px-2 py-1 text-xs text-center bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setCart((prev) => prev.filter((i) => i.medicineId !== item.medicineId))}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Payment Method</label>
            <select
              value={paymentMethod}
              onChange={(e) =>
                setPaymentMethod(e.target.value as "Cash" | "Card" | "JazzCash / EasyPaisa")
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
            >
              <option value="Cash">Cash</option>
              <option value="Card">Card</option>
              <option value="JazzCash / EasyPaisa">JazzCash / EasyPaisa</option>
            </select>
          </div>

          <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-between">
            <span className="text-xs font-semibold text-teal-800">Total Payable</span>
            <span className="text-xl font-bold text-teal-900">{formatPKR(totalAmount)}</span>
          </div>

          <button
            type="submit"
            disabled={cart.length === 0 || submitting}
            className="w-full py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-50"
          >
            {submitting ? "Processing..." : "Complete Sale & Deduct Stock"}
          </button>
        </form>

        {/* Recent Sales History */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Receipt className="w-4 h-4 text-teal-600" />
              <h3 className="text-base font-semibold text-slate-900">Recent Invoices</h3>
            </div>
            <span className="text-xs text-slate-500">{sales.length} invoices</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/70 text-xs font-medium text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Invoice</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Items</th>
                  <th className="py-3 px-3">Payment</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                      {sale.invoiceNumber}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700">{sale.customerName}</td>
                    <td className="py-3 px-3 text-xs text-slate-600">
                      {sale.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
                    </td>
                    <td className="py-3 px-3">
                      <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 whitespace-nowrap">
                        {sale.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-xs font-bold text-emerald-700 whitespace-nowrap">
                      {formatPKR(sale.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
