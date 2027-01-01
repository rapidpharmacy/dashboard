"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Calculator, Plus, X } from "lucide-react";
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
  onPromptAddToInventory: (prefill: Partial<Medicine>) => void;
}

interface PendingManualPrompt {
  itemName: string;
  brandName: string;
  sellMode: SellMode;
  unitPrice: number;
  unitCost: number;
}

export default function SellingTab({
  medicines,
  sales,
  onAddSale,
  onPromptAddToInventory,
}: SellingTabProps) {
  const [entryType, setEntryType] = useState<"inventory" | "manual">("inventory");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [medicineId, setMedicineId] = useState(medicines[0]?.id ?? "");
  const [manualName, setManualName] = useState("");
  const [manualBrand, setManualBrand] = useState("");
  const [manualCost, setManualCost] = useState("");
  const [sellMode, setSellMode] = useState<SellMode>("box");
  const [quantity, setQuantity] = useState("1");
  const [tabletsSold, setTabletsSold] = useState("1");
  const [price, setPrice] = useState(String(medicines[0]?.sellingBoxPrice ?? 350));
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "Card" | "JazzCash / EasyPaisa">("Cash");
  const [saving, setSaving] = useState(false);

  const [pendingPrompt, setPendingPrompt] = useState<PendingManualPrompt | null>(null);

  const [search, setSearch] = useState("");
  const [modeFilter, setModeFilter] = useState("All");

  const isManual = entryType === "manual";
  const selectedMed = medicines.find((m) => m.id === medicineId) ?? medicines[0];
  const canSellByTablet = isManual || Boolean(selectedMed?.tabletsPerBox && selectedMed.tabletsPerBox > 0);

  const unitCost = useMemo(() => {
    if (isManual) return Math.max(0, Number(manualCost) || 0);
    if (!selectedMed) return 0;
    if (sellMode === "tablet") {
      if (selectedMed.perTabletCost && selectedMed.perTabletCost > 0) return selectedMed.perTabletCost;
      if (selectedMed.tabletsPerBox && selectedMed.tabletsPerBox > 0) {
        return selectedMed.purchasingPrice / selectedMed.tabletsPerBox;
      }
      return 0;
    }
    return selectedMed.purchasingPrice;
  }, [isManual, manualCost, selectedMed, sellMode]);

  const count =
    sellMode === "tablet"
      ? Math.max(0, Number(tabletsSold) || 0)
      : Math.max(0, Number(quantity) || 0);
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
    if (isManual || !selectedMed) return;
    if (mode === "tablet") {
      setPrice(String(selectedMed.sellingTabletPrice || Math.ceil((selectedMed.perTabletCost || 0) * 1.33)));
    } else {
      setPrice(String(selectedMed.sellingBoxPrice || Math.round(selectedMed.purchasingPrice * 1.17)));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (count <= 0) return;

    if (isManual) {
      const trimmedName = manualName.trim();
      if (!trimmedName) return;

      setSaving(true);
      try {
        await onAddSale({
          date,
          medicineId: "",
          itemName: trimmedName,
          brandName: manualBrand.trim(),
          sellMode,
          quantity: sellMode === "box" ? count : 0,
          tabletsSold: sellMode === "tablet" ? count : 0,
          unitPrice: unitSellPrice,
          unitCost,
          paymentMethod,
        });

        // Check if item already exists in inventory by name
        const exists = medicines.some(
          (m) => m.name.toLowerCase() === trimmedName.toLowerCase()
        );
        if (!exists) {
          setPendingPrompt({
            itemName: trimmedName,
            brandName: manualBrand.trim(),
            sellMode,
            unitPrice: unitSellPrice,
            unitCost,
          });
        }

        setManualName("");
        setManualBrand("");
        setManualCost("");
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!selectedMed) return;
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

  function handleConfirmAddToInventory() {
    if (!pendingPrompt) return;
    const prefill: Partial<Medicine> = {
      name: pendingPrompt.itemName,
      brandName: pendingPrompt.brandName,
      stockQty: 1,
      tabletsPerBox: pendingPrompt.sellMode === "tablet" ? 16 : 0,
      purchasingPrice: pendingPrompt.sellMode === "box" ? pendingPrompt.unitCost : 0,
      sellingBoxPrice: pendingPrompt.sellMode === "box" ? pendingPrompt.unitPrice : 0,
      sellingTabletPrice: pendingPrompt.sellMode === "tablet" ? pendingPrompt.unitPrice : 0,
    };
    setPendingPrompt(null);
    onPromptAddToInventory(prefill);
  }

  const filteredSales = useMemo(() => {
    const q = search.toLowerCase();
    return sales.filter((s) => {
      if (modeFilter === "manual" && s.medicineId) return false;
      if ((modeFilter === "box" || modeFilter === "tablet") && s.sellMode !== modeFilter) return false;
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
    "Source",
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
    s.medicineId ? "Inventory" : "Manual Entry",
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
            Sell from inventory or record a manual entry with live cost breakdown & profit margin %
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
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[var(--theme-primary)]" /> Quick Sale Entry & Margin Calculator
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            {/* Inventory vs Manual Entry Toggle */}
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setEntryType("inventory")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                  entryType === "inventory" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                }`}
              >
                From Inventory
              </button>
              <button
                type="button"
                onClick={() => setEntryType("manual")}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                  entryType === "manual" ? "bg-white text-amber-700 shadow-sm" : "text-slate-500"
                }`}
              >
                Manual Entry
              </button>
            </div>

            {/* Box vs Tablet Toggle */}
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
        </div>

        {isManual && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Manual Entry Mode:</strong> Record a sale even if the item isn&apos;t in Inventory yet.
              After saving, you&apos;ll be prompted to add it to Inventory or ignore it for now.
            </span>
          </div>
        )}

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

          {!isManual ? (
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
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Item Name *</label>
                <input
                  required
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder="e.g. Brufen 400mg"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Brand / Cost Basis (Optional)
                </label>
                <div className="flex gap-1.5">
                  <input
                    value={manualBrand}
                    onChange={(e) => setManualBrand(e.target.value)}
                    placeholder="Brand"
                    className="w-1/2 rounded-lg border border-slate-200 px-2 py-2 text-xs"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={manualCost}
                    onChange={(e) => setManualCost(e.target.value)}
                    placeholder="Cost Rs."
                    className="w-1/2 rounded-lg border border-slate-200 px-2 py-2 text-xs"
                  />
                </div>
              </div>
            </>
          )}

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
            <div className="text-[11px] text-slate-500">
              Cost Basis / {sellMode === "tablet" ? "Tablet" : "Box"}
            </div>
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
              {unitCost > 0 ? `${profitPct >= 0 ? "+" : ""}${profitPct.toFixed(1)}%` : "—"}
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
            disabled={saving || (!isManual && !selectedMed) || (isManual && !manualName.trim())}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--theme-primary)] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving
              ? "Recording Sale..."
              : isManual
              ? "Record Manual Sale"
              : "Record Sale & Deduct Stock"}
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
          <option value="manual">Manual Entries Only</option>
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
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-slate-900">{s.itemName}</span>
                      {!s.medicineId && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-semibold">
                          Manual
                        </span>
                      )}
                    </div>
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
                    {s.totalCost > 0
                      ? `${s.profitPercent >= 0 ? "+" : ""}${s.profitPercent.toFixed(1)}%`
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Post-Sale Prompt Modal for Manual Items */}
      {pendingPrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    Add to Inventory?
                  </h3>
                  <p className="text-xs text-slate-500">Manual sale recorded successfully</p>
                </div>
              </div>
              <button
                onClick={() => setPendingPrompt(null)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-600">
              <strong className="text-slate-900">{pendingPrompt.itemName}</strong> is not currently in your
              Inventory. Would you like to add it now to keep your stock matched, or ignore it for now?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingPrompt(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Ignore for Now
              </button>
              <button
                type="button"
                onClick={handleConfirmAddToInventory}
                className="px-4 py-2 rounded-xl bg-[var(--theme-primary)] text-white text-xs font-semibold hover:opacity-90"
              >
                Add to Inventory
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
