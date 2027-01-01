import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { MedicineModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";
import { recordAuditLog } from "@/lib/logger";

export async function GET() {
  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const docs = await MedicineModel.find().sort({ createdAt: -1 }).lean();
      return NextResponse.json({ source: "mongodb", items: docs.map(serializeDoc) });
    } catch (err) {
      console.error(err);
    }
  }
  return NextResponse.json({ source: "demo", items: getDemoStore().medicines });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const stockQty = Math.max(0, Number(body.stockQty ?? 0));
  const tabletsPerBox = Math.max(0, Number(body.tabletsPerBox ?? 0));
  const purchasingPrice = Math.max(0, Number(body.purchasingPrice ?? 0));
  const perTabletCost =
    tabletsPerBox > 0 ? Number((purchasingPrice / tabletsPerBox).toFixed(2)) : 0;
  const totalTablets =
    body.totalTablets !== undefined
      ? Math.max(0, Number(body.totalTablets))
      : tabletsPerBox > 0
      ? stockQty * tabletsPerBox
      : 0;

  const payload = {
    name: String(body.name || "").trim(),
    brandName: String(body.brandName || "").trim(),
    sku: String(body.sku || `RRP-${Math.floor(1000 + Math.random() * 9000)}`).trim(),
    batchNumber: String(body.batchNumber || `B-${Math.floor(100 + Math.random() * 900)}`).trim(),
    category: String(body.category || "General").trim(),
    stockQty,
    unit: String(body.unit || "boxes").trim(),
    tabletsPerBox,
    totalTablets,
    purchasingPrice,
    perTabletCost,
    sellingBoxPrice: Math.max(0, Number(body.sellingBoxPrice ?? 0)),
    sellingTabletPrice: Math.max(0, Number(body.sellingTabletPrice ?? 0)),
    reorderLevel: Math.max(0, Number(body.reorderLevel ?? 10)),
    expiryDate: String(
      body.expiryDate || new Date(Date.now() + 180 * 86400000).toISOString().split("T")[0]
    ),
    supplier: String(body.supplier || "").trim(),
  };

  if (!payload.name) {
    return NextResponse.json({ error: "Medicine name is required." }, { status: 400 });
  }

  let saved;
  let source: "mongodb" | "demo" = "demo";

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const created = await MedicineModel.create(payload);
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
    saved = { id: `med-${Date.now()}`, ...payload, createdAt: new Date().toISOString() };
    store.medicines.unshift(saved);
  }

  await recordAuditLog({
    action: "Added",
    module: "Inventory",
    details: `Added ${payload.name} (${payload.brandName || "N/A"}) — ${payload.stockQty} ${payload.unit}, box cost Rs. ${payload.purchasingPrice}.`,
    performedBy: body.performedBy || "Superadmin",
    role: body.role || "Superadmin",
  });

  return NextResponse.json({ source, item: saved }, { status: 201 });
}
