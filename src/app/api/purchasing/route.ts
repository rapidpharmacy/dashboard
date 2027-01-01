import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { MedicineModel, PurchaseRecordModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";
import { recordAuditLog } from "@/lib/logger";

export async function GET() {
  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const docs = await PurchaseRecordModel.find().sort({ serialNo: -1, createdAt: -1 }).lean();
      return NextResponse.json({ source: "mongodb", items: docs.map(serializeDoc) });
    } catch (err) {
      console.error(err);
    }
  }
  return NextResponse.json({ source: "demo", items: getDemoStore().purchases });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const name = String(body.name || "").trim();
  const brandName = String(body.brandName || "").trim();
  const quantity = Math.max(1, Number(body.quantity ?? 1));
  const tabletsPerBox = Math.max(0, Number(body.tabletsPerBox ?? 0));
  const purchasingPrice = Math.max(0, Number(body.purchasingPrice ?? 0));
  const perTabletCost =
    body.perTabletCost !== undefined && Number(body.perTabletCost) > 0
      ? Number(Number(body.perTabletCost).toFixed(2))
      : tabletsPerBox > 0
      ? Number((purchasingPrice / tabletsPerBox).toFixed(2))
      : 0;
  const totalCost = quantity * purchasingPrice;
  const date = String(body.date || new Date().toISOString().split("T")[0]);
  const expiryDate = String(
    body.expiryDate || new Date(Date.now() + 365 * 86400000).toISOString().split("T")[0]
  );
  const supplier = String(body.supplier || "").trim();
  const performedBy = String(body.performedBy || "Superadmin");
  const role = String(body.role || "Superadmin");

  if (!name) {
    return NextResponse.json({ error: "Item name is required." }, { status: 400 });
  }

  let saved;
  let source: "mongodb" | "demo" = "demo";

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const last = await PurchaseRecordModel.findOne()
        .sort({ serialNo: -1 })
        .lean<{ serialNo?: number } | null>();
      const serialNo = last?.serialNo ? Number(last.serialNo) + 1 : 1;

      const created = await PurchaseRecordModel.create({
        serialNo,
        date,
        brandName,
        name,
        quantity,
        tabletsPerBox,
        purchasingPrice,
        perTabletCost,
        totalCost,
        expiryDate,
        supplier,
        createdBy: performedBy,
      });
      saved = serializeDoc(created);
      source = "mongodb";

      // Auto-sync into Inventory (update existing by name or create new)
      const existingMed = await MedicineModel.findOne({
        name: { $regex: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i") },
      });

      const addedTablets = tabletsPerBox > 0 ? quantity * tabletsPerBox : 0;

      if (existingMed) {
        existingMed.stockQty = Number(existingMed.stockQty || 0) + quantity;
        if (tabletsPerBox > 0) {
          existingMed.tabletsPerBox = tabletsPerBox;
          existingMed.totalTablets = Number(existingMed.totalTablets || 0) + addedTablets;
        }
        existingMed.purchasingPrice = purchasingPrice;
        existingMed.perTabletCost = perTabletCost;
        existingMed.expiryDate = expiryDate;
        if (brandName) existingMed.brandName = brandName;
        if (supplier) existingMed.supplier = supplier;
        await existingMed.save();
      } else {
        await MedicineModel.create({
          name,
          brandName,
          sku: `RRP-${Math.floor(1000 + Math.random() * 9000)}`,
          batchNumber: `B-${Math.floor(100 + Math.random() * 900)}`,
          category: "General",
          stockQty: quantity,
          unit: "boxes",
          tabletsPerBox,
          totalTablets: addedTablets,
          purchasingPrice,
          perTabletCost,
          sellingBoxPrice: Math.round(purchasingPrice * 1.17),
          sellingTabletPrice: perTabletCost > 0 ? Math.ceil(perTabletCost * 1.33) : 0,
          reorderLevel: 10,
          expiryDate,
          supplier,
        });
      }
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error." },
        { status: 500 }
      );
    }
  } else {
    const store = getDemoStore();
    const maxSerial = store.purchases.reduce((max, p) => Math.max(max, p.serialNo), 0);
    saved = {
      id: `pur-${Date.now()}`,
      serialNo: maxSerial + 1,
      date,
      brandName,
      name,
      quantity,
      tabletsPerBox,
      purchasingPrice,
      perTabletCost,
      totalCost,
      expiryDate,
      supplier,
      createdBy: performedBy,
      createdAt: new Date().toISOString(),
    };
    store.purchases.unshift(saved);

    const addedTablets = tabletsPerBox > 0 ? quantity * tabletsPerBox : 0;
    const existingMed = store.medicines.find(
      (m) => m.name.toLowerCase() === name.toLowerCase()
    );
    if (existingMed) {
      existingMed.stockQty += quantity;
      if (tabletsPerBox > 0) {
        existingMed.tabletsPerBox = tabletsPerBox;
        existingMed.totalTablets = (existingMed.totalTablets || 0) + addedTablets;
      }
      existingMed.purchasingPrice = purchasingPrice;
      existingMed.perTabletCost = perTabletCost;
      existingMed.expiryDate = expiryDate;
      if (brandName) existingMed.brandName = brandName;
      if (supplier) existingMed.supplier = supplier;
    } else {
      store.medicines.unshift({
        id: `med-${Date.now()}`,
        name,
        brandName,
        sku: `RRP-${Math.floor(1000 + Math.random() * 9000)}`,
        batchNumber: `B-${Math.floor(100 + Math.random() * 900)}`,
        category: "General",
        stockQty: quantity,
        unit: "boxes",
        tabletsPerBox,
        totalTablets: addedTablets,
        purchasingPrice,
        perTabletCost,
        sellingBoxPrice: Math.round(purchasingPrice * 1.17),
        sellingTabletPrice: perTabletCost > 0 ? Math.ceil(perTabletCost * 1.33) : 0,
        reorderLevel: 10,
        expiryDate,
        supplier,
      });
    }
  }

  await recordAuditLog({
    action: "Purchase",
    module: "Purchasing",
    details: `Purchased ${quantity} × ${name} (${brandName || "N/A"}) at Rs. ${purchasingPrice}/box (Total Rs. ${totalCost}${tabletsPerBox > 0 ? `, Rs. ${perTabletCost}/tablet` : ""}).`,
    performedBy,
    role,
  });

  return NextResponse.json({ source, item: saved }, { status: 201 });
}
