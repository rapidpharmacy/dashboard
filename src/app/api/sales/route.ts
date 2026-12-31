import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { MedicineModel, SaleModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";

export async function GET() {
  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const docs = await SaleModel.find().sort({ createdAt: -1 }).lean();
      return NextResponse.json({ source: "mongodb", items: docs.map(serializeDoc) });
    } catch (err) {
      console.error(err);
    }
  }
  return NextResponse.json({ source: "demo", items: getDemoStore().sales });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return NextResponse.json({ error: "Add at least one medicine to complete the sale." }, { status: 400 });
  }

  const normalizedItems = items.map(
    (item: { medicineId: string; name: string; quantity: number; unitPrice: number }) => ({
      medicineId: String(item.medicineId),
      name: String(item.name),
      quantity: Math.max(1, Number(item.quantity)),
      unitPrice: Math.max(0, Number(item.unitPrice)),
      subtotal: Math.max(1, Number(item.quantity)) * Math.max(0, Number(item.unitPrice)),
    })
  );

  const totalAmount = normalizedItems.reduce(
    (sum: number, i: { subtotal: number }) => sum + i.subtotal,
    0
  );

  const payload = {
    invoiceNumber: `INV-${Math.floor(2100 + Math.random() * 7800)}`,
    customerName: String(body.customerName || "Walk-in Customer").trim() || "Walk-in Customer",
    items: normalizedItems,
    totalAmount,
    paymentMethod: body.paymentMethod || "Cash",
    servedBy: String(body.servedBy || "Dr. Ayesha Khan"),
  };

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const created = await SaleModel.create(payload);

      await Promise.all(
        normalizedItems.map((i: { medicineId: string; quantity: number }) =>
          MedicineModel.findByIdAndUpdate(i.medicineId, {
            $inc: { stockQty: -i.quantity },
          })
        )
      );

      return NextResponse.json({ source: "mongodb", item: serializeDoc(created) }, { status: 201 });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error." },
        { status: 500 }
      );
    }
  }

  const store = getDemoStore();
  normalizedItems.forEach((i: { medicineId: string; quantity: number }) => {
    const med = store.medicines.find((m) => m.id === i.medicineId);
    if (med) med.stockQty = Math.max(0, med.stockQty - i.quantity);
  });

  const newSale = {
    id: `sale-${Date.now()}`,
    ...payload,
    createdAt: new Date().toISOString(),
  };
  store.sales.unshift(newSale);
  return NextResponse.json({ source: "demo", item: newSale }, { status: 201 });
}
