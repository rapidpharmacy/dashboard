import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { MedicineModel, PurchaseOrderModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const existing = await PurchaseOrderModel.findById(id);
      if (!existing) return NextResponse.json({ error: "PO not found" }, { status: 404 });

      const becomingReceived = existing.status !== "Received" && body.status === "Received";
      existing.status = body.status ?? existing.status;
      await existing.save();

      if (becomingReceived && existing.medicineId) {
        await MedicineModel.findByIdAndUpdate(existing.medicineId, {
          $inc: { stockQty: existing.quantity },
        });
      }

      return NextResponse.json({ source: "mongodb", item: serializeDoc(existing) });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error." },
        { status: 500 }
      );
    }
  }

  const store = getDemoStore();
  const idx = store.purchaseOrders.findIndex((p) => p.id === id);
  if (idx === -1) return NextResponse.json({ error: "PO not found" }, { status: 404 });

  const prev = store.purchaseOrders[idx];
  const becomingReceived = prev.status !== "Received" && body.status === "Received";
  store.purchaseOrders[idx] = { ...prev, ...body };

  if (becomingReceived && prev.medicineId) {
    const med = store.medicines.find((m) => m.id === prev.medicineId);
    if (med) {
      med.stockQty += prev.quantity;
    }
  }

  return NextResponse.json({ source: "demo", item: store.purchaseOrders[idx] });
}
