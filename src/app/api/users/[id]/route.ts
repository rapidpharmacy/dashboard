import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { StaffUserModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";
import { recordAuditLog } from "@/lib/logger";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const { performedBy, role: actorRole, ...updates } = body;

  if (updates.role === "Superadmin" && actorRole !== "Superadmin") {
    return NextResponse.json(
      { error: "Only Superadmin can assign the Superadmin role." },
      { status: 403 }
    );
  }

  let saved;
  let source: "mongodb" | "demo" = "demo";

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const updated = await StaffUserModel.findByIdAndUpdate(id, { $set: updates }, { new: true });
      if (!updated) return NextResponse.json({ error: "User not found" }, { status: 404 });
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
    const idx = store.users.findIndex((u) => u.id === id);
    if (idx === -1) return NextResponse.json({ error: "User not found" }, { status: 404 });
    store.users[idx] = { ...store.users[idx], ...updates };
    saved = store.users[idx];
  }

  await recordAuditLog({
    action: "Updated",
    module: "Users",
    details: `Updated user ${saved.name} (${Object.keys(updates).join(", ")}).`,
    performedBy: performedBy || "Superadmin",
    role: actorRole || "Superadmin",
  });

  return NextResponse.json({ source, item: saved });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const performedBy = req.headers.get("x-user-name") || "Superadmin";
  const actorRole = req.headers.get("x-user-role") || "Superadmin";
  let targetName = id;

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const existing = await StaffUserModel.findById(id);
      if (existing?.role === "Superadmin" && actorRole !== "Superadmin") {
        return NextResponse.json(
          { error: "Only Superadmin can delete a Superadmin account." },
          { status: 403 }
        );
      }
      if (existing) targetName = existing.name;
      await StaffUserModel.findByIdAndDelete(id);
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error." },
        { status: 500 }
      );
    }
  } else {
    const store = getDemoStore();
    const found = store.users.find((u) => u.id === id);
    if (found?.role === "Superadmin" && actorRole !== "Superadmin") {
      return NextResponse.json(
        { error: "Only Superadmin can delete a Superadmin account." },
        { status: 403 }
      );
    }
    if (found) targetName = found.name;
    store.users = store.users.filter((u) => u.id !== id);
  }

  await recordAuditLog({
    action: "Deleted",
    module: "Users",
    details: `Deleted user account: ${targetName}.`,
    performedBy,
    role: actorRole,
  });

  return NextResponse.json({ deleted: true });
}
