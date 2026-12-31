import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { PurchaseOrderModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";

export async function GET() {
  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const docs = await PurchaseOrderModel.find().sort({ createdAt: -1 }).lean();
      return NextResponse.json({ source: "mongodb", items: docs.map(serializeDoc) });
    } catch (err) {
      console.error(err);
    }
  }
  return NextResponse.json({ source: "demo", items: getDemoStore().purchaseOrders });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const payload = {
    poNumber: String(body.poNumber || `PO-${Math.floor(1050 + Math.random() * 8900)}`),
    supplier: String(body.supplier || "Getz Pharma").trim(),
    itemsSummary: String(body.itemsSummary || "").trim(),
    medicineId: String(body.medicineId || ""),
    quantity: Math.max(1, Number(body.quantity ?? 1)),
    totalAmount: Math.max(0, Number(body.totalAmount ?? 0)),
    expectedDate: String(
      body.expectedDate || new Date(Date.now() + 3 * 86400000).toISOString().split("T")[0]
    ),
    status: body.status || "Ordered",
  };

  if (!payload.itemsSummary) {
    return NextResponse.json({ error: "Order summary is required." }, { status: 400 });
  }

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const created = await PurchaseOrderModel.create(payload);
      return NextResponse.json({ source: "mongodb", item: serializeDoc(created) }, { status: 201 });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error." },
        { status: 500 }
      );
    }
  }

  const store = getDemoStore();
  const newPO = {
    id: `po-${Date.now()}`,
    ...payload,
    createdAt: new Date().toISOString().split("T")[0],
  };
  store.purchaseOrders.unshift(newPO);
  return NextResponse.json({ source: "demo", item: newPO }, { status: 201 });
}
