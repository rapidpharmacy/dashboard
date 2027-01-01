"use client";

import { MedicineStatus } from "@/lib/types";

export function MedicineStatusBadge({ status }: { status: MedicineStatus }) {
  const styles: Record<MedicineStatus, string> = {
    "In Stock": "bg-emerald-50 text-emerald-700 border-emerald-200",
    "Low Stock": "bg-amber-50 text-amber-700 border-amber-200",
    "Expiring Soon": "bg-orange-50 text-orange-700 border-orange-200",
    "Out of Stock": "bg-rose-50 text-rose-700 border-rose-200",
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border whitespace-nowrap ${styles[status]}`}
    >
      {status}
    </span>
  );
}
