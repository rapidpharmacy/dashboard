import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { MedicineModel, SaleRecordModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";
import { recordAuditLog } from "@/lib/logger";
import { SellMode } from "@/lib/types";

export async function GET() {
  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const docs = await SaleRecordModel.find().sort({ date: -1, createdAt: -1 }).lean();
      return NextResponse.json({ source: "mongodb", items: docs.map(serializeDoc) });
    } catch (err) {
      console.error(err);
    }
  }
  return NextResponse.json({ source: "demo", items: getDemoStore().sales });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const date = String(body.date || new Date().toISOString().split("T")[0]);
  const medicineId = String(body.medicineId || "");
  const sellMode: SellMode = body.sellMode === "tablet" ? "tablet" : "box";
  const quantity = Math.max(0, Number(body.quantity ?? 0));
  const tabletsSold = Math.max(0, Number(body.tabletsSold ?? 0));
  const unitPrice = Math.max(0, Number(body.unitPrice ?? 0));
  const paymentMethod = body.paymentMethod || "Cash";
  const performedBy = String(body.performedBy || "Superadmin");
  const role = String(body.role || "Superadmin");

  let itemName = String(body.itemName || "").trim();
  let brandName = String(body.brandName || "").trim();
  let unitCost = Math.max(0, Number(body.unitCost ?? 0));
  let totalPrice = 0;
  let totalCost = 0;
  let resolvedTabletsSold = tabletsSold;

  let saved;
  let source: "mongodb" | "demo" = "demo";

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const med = medicineId ? await MedicineModel.findById(medicineId) : null;
      if (med) {
        itemName = med.name;
        brandName = med.brandName || "";
        const tabPerBox = Number(med.tabletsPerBox || 0);
        if (sellMode === "tablet") {
          unitCost =
            med.perTabletCost > 0
              ? Number(med.perTabletCost)
              : tabPerBox > 0
              ? Number(med.purchasingPrice) / tabPerBox
              : 0;
          totalPrice = resolvedTabletsSold * unitPrice;
          totalCost = resolvedTabletsSold * unitCost;
          const currentTablets =
            med.totalTablets > 0 ? med.totalTablets : med.stockQty * tabPerBox;
          const nextTablets = Math.max(0, currentTablets - resolvedTabletsSold);
          med.totalTablets = nextTablets;
          if (tabPerBox > 0) med.stockQty = Math.floor(nextTablets / tabPerBox);
          await med.save();
        } else {
          unitCost = Number(med.purchasingPrice || 0);
          totalPrice = quantity * unitPrice;
          totalCost = quantity * unitCost;
          resolvedTabletsSold = tabPerBox > 0 ? quantity * tabPerBox : 0;
          med.stockQty = Math.max(0, Number(med.stockQty || 0) - quantity);
          if (tabPerBox > 0) {
            med.totalTablets = Math.max(0, Number(med.totalTablets || 0) - resolvedTabletsSold);
          }
          await med.save();
        }
      } else {
        const units = sellMode === "tablet" ? resolvedTabletsSold : quantity;
        totalPrice = units * unitPrice;
        totalCost = units * unitCost;
      }

      const profit = Number((totalPrice - totalCost).toFixed(2));
      const profitPercent =
        totalCost > 0 ? Number(((profit / totalCost) * 100).toFixed(2)) : 0;

      const created = await SaleRecordModel.create({
        date,
        medicineId,
        itemName,
        brandName,
        sellMode,
        quantity,
        tabletsSold: resolvedTabletsSold,
        unitPrice,
        totalPrice: Number(totalPrice.toFixed(2)),
        unitCost: Number(unitCost.toFixed(2)),
        totalCost: Number(totalCost.toFixed(2)),
        profit,
        profitPercent,
        paymentMethod,
        soldBy: performedBy,
      });
      saved = serializeDoc(created);
      source = "mongodb";
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error." },
        { status: 500 }
      );
    }
  } else {
    const store = getDemoStore();
    const med = store.medicines.find((m) => m.id === medicineId);
    if (med) {
      itemName = med.name;
      brandName = med.brandName;
      const tabPerBox = med.tabletsPerBox || 0;
      if (sellMode === "tablet") {
        unitCost =
          med.perTabletCost && med.perTabletCost > 0
            ? med.perTabletCost
            : tabPerBox > 0
            ? med.purchasingPrice / tabPerBox
            : 0;
        totalPrice = resolvedTabletsSold * unitPrice;
        totalCost = resolvedTabletsSold * unitCost;
        const currentTablets =
          med.totalTablets && med.totalTablets > 0 ? med.totalTablets : med.stockQty * tabPerBox;
        const nextTablets = Math.max(0, currentTablets - resolvedTabletsSold);
        med.totalTablets = nextTablets;
        if (tabPerBox > 0) med.stockQty = Math.floor(nextTablets / tabPerBox);
      } else {
        unitCost = med.purchasingPrice;
        totalPrice = quantity * unitPrice;
        totalCost = quantity * unitCost;
        resolvedTabletsSold = tabPerBox > 0 ? quantity * tabPerBox : 0;
        med.stockQty = Math.max(0, med.stockQty - quantity);
        if (tabPerBox > 0) {
          med.totalTablets = Math.max(0, (med.totalTablets || 0) - resolvedTabletsSold);
        }
      }
    } else {
      const units = sellMode === "tablet" ? resolvedTabletsSold : quantity;
      totalPrice = units * unitPrice;
      totalCost = units * unitCost;
    }

    const profit = Number((totalPrice - totalCost).toFixed(2));
    const profitPercent = totalCost > 0 ? Number(((profit / totalCost) * 100).toFixed(2)) : 0;

    saved = {
      id: `sale-${Date.now()}`,
      date,
      medicineId,
      itemName,
      brandName,
      sellMode,
      quantity,
      tabletsSold: resolvedTabletsSold,
      unitPrice,
      totalPrice: Number(totalPrice.toFixed(2)),
      unitCost: Number(unitCost.toFixed(2)),
      totalCost: Number(totalCost.toFixed(2)),
      profit,
      profitPercent,
      paymentMethod,
      soldBy: performedBy,
      createdAt: new Date().toISOString(),
    };
    store.sales.unshift(saved);
  }

  await recordAuditLog({
    action: "Sale",
    module: "Selling",
    details: `Sold ${sellMode === "tablet" ? `${resolvedTabletsSold} tablets` : `${quantity} boxes`} of ${itemName} for Rs. ${saved.totalPrice} (Profit: Rs. ${saved.profit}, ${saved.profitPercent}%).`,
    performedBy,
    role,
  });

  return NextResponse.json({ source, item: saved }, { status: 201 });
}
