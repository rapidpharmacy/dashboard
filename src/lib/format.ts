export function formatPKR(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (showDecimals || (Math.abs(safe) > 0 && Math.abs(safe) % 1 !== 0 && Math.abs(safe) < 1000)) {
    return `Rs. ${safe.toLocaleString("en-PK", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return `Rs. ${Math.round(safe).toLocaleString("en-PK")}`;
}

export function formatCompactPKR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(safe) >= 1_000_000) {
    return `Rs. ${(safe / 1_000_000).toFixed(2)}M`;
  }
  if (Math.abs(safe) >= 1_000) {
    return `Rs. ${(safe / 1_000).toFixed(1)}K`;
  }
  return formatPKR(safe);
}

export function formatShortDate(dateStr?: string): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(dateStr?: string): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function daysUntilDate(dateStr?: string): number {
  if (!dateStr) return 9999;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function isOverdue(dueDate?: string, status?: string): boolean {
  if (!dueDate || status === "Completed") return false;
  return daysUntilDate(dueDate) < 0;
}

export function getMedicineStatus(
  med: { stockQty: number; reorderLevel: number; expiryDate: string },
  warningDays = 30
): "In Stock" | "Low Stock" | "Expiring Soon" | "Out of Stock" {
  if (med.stockQty <= 0) return "Out of Stock";
  if (daysUntilDate(med.expiryDate) <= warningDays) return "Expiring Soon";
  if (med.stockQty <= med.reorderLevel) return "Low Stock";
  return "In Stock";
}

export function calcProfitPercent(cost: number, sell: number): number {
  if (!cost || cost <= 0) return 0;
  return ((sell - cost) / cost) * 100;
}
