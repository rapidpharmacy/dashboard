import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { MedicineModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";
import { recordAuditLog } from "@/lib/logger";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const { performedBy, role, ...updates } = body;

  // Auto-recompute perTabletCost if price or tabletsPerBox updated
  if (updates.purchasingPrice !== undefined && updates.tabletsPerBox !== undefined) {
    const tab = Number(updates.tabletsPerBox);
    const price = Number(updates.purchasingPrice);
    updates.perTabletCost = tab > 0 ? Number((price / tab).toFixed(2)) : 0;
  }

  let saved;
  let source: "mongodb" | "demo" = "demo";

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const updated = await MedicineModel.findByIdAndUpdate(id, { $set: updates }, { new: true });
      if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });
      saved = serializeDoc(updated);
      source = "mongodb";
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error." },
        { status: 500 }
      );
    }
  } else {
    const store = getDemoStore();
    const idx = store.medicines.findIndex((m) => m.id === id);
    if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
    store.medicines[idx] = { ...store.medicines[idx], ...updates };
    saved = store.medicines[idx];
  }

  await recordAuditLog({
    action: "Updated",
    module: "Inventory",
    details: `Updated ${saved.name} (${Object.keys(updates).join(", ")}).`,
    performedBy: performedBy || "Superadmin",
    role: role || "Superadmin",
  });

  return NextResponse.json({ source, item: saved });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const performedBy = req.headers.get("x-user-name") || "Superadmin";
  const role = req.headers.get("x-user-role") || "Superadmin";
  let itemName = id;

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const deleted = await MedicineModel.findByIdAndDelete(id);
      if (deleted) itemName = deleted.name;
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error." },
        { status: 500 }
      );
    }
  } else {
    const store = getDemoStore();
    const found = store.medicines.find((m) => m.id === id);
    if (found) itemName = found.name;
    store.medicines = store.medicines.filter((m) => m.id !== id);
  }

  await recordAuditLog({
    action: "Deleted",
    module: "Inventory",
    details: `Deleted inventory item: ${itemName}.`,
    performedBy,
    role,
  });

  return NextResponse.json({ deleted: true });
}
