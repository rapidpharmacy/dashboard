import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { PurchaseRecordModel } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";
import { recordAuditLog } from "@/lib/logger";

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const performedBy = req.headers.get("x-user-name") || "Superadmin";
  const role = req.headers.get("x-user-role") || "Superadmin";
  let label = id;

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const deleted = await PurchaseRecordModel.findByIdAndDelete(id);
      if (deleted) label = `S.No ${deleted.serialNo} (${deleted.name})`;
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error." },
        { status: 500 }
      );
    }
  } else {
    const store = getDemoStore();
    const found = store.purchases.find((p) => p.id === id);
    if (found) label = `S.No ${found.serialNo} (${found.name})`;
    store.purchases = store.purchases.filter((p) => p.id !== id);
  }

  await recordAuditLog({
    action: "Deleted",
    module: "Purchasing",
    details: `Deleted purchase entry ${label}.`,
    performedBy,
    role,
  });

  return NextResponse.json({ deleted: true });
}
