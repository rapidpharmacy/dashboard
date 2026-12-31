import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { MedicineModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";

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
  const payload = {
    name: String(body.name || "").trim(),
    generic: String(body.generic || "").trim(),
    sku: String(body.sku || `SKU-${Math.floor(1000 + Math.random() * 9000)}`).trim(),
    batchNumber: String(body.batchNumber || `B-${Math.floor(100 + Math.random() * 900)}`).trim(),
    category: String(body.category || "General").trim(),
    stockQty: Math.max(0, Number(body.stockQty ?? 0)),
    unit: String(body.unit || "boxes").trim(),
    reorderLevel: Math.max(0, Number(body.reorderLevel ?? 25)),
    expiryDate: String(body.expiryDate || new Date(Date.now() + 180 * 86400000).toISOString().split("T")[0]),
    unitPrice: Math.max(0, Number(body.unitPrice ?? 0)),
    supplier: String(body.supplier || "General Distributor").trim(),
    controlled: Boolean(body.controlled),
  };

  if (!payload.name) {
    return NextResponse.json({ error: "Medicine name is required." }, { status: 400 });
  }

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const created = await MedicineModel.create(payload);
      return NextResponse.json({ source: "mongodb", item: serializeDoc(created) }, { status: 201 });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error." },
        { status: 500 }
      );
    }
  }

  const store = getDemoStore();
  const newItem = {
    id: `med-${Date.now()}`,
    ...payload,
    createdAt: new Date().toISOString(),
  };
  store.medicines.unshift(newItem);
  return NextResponse.json({ source: "demo", item: newItem }, { status: 201 });
}
