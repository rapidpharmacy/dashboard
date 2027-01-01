import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { NoteItemModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";
import { recordAuditLog } from "@/lib/logger";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const { performedBy, role, ...updates } = body;

  let saved;
  let source: "mongodb" | "demo" = "demo";

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const updated = await NoteItemModel.findByIdAndUpdate(id, { $set: updates }, { new: true });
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
    const idx = store.notes.findIndex((n) => n.id === id);
    if (idx === -1) return NextResponse.json({ error: "Not found" }, { status: 404 });
    store.notes[idx] = { ...store.notes[idx], ...updates, updatedAt: new Date().toISOString() };
    saved = store.notes[idx];
  }

  await recordAuditLog({
    action: "Updated",
    module: "Notes",
    details: `Updated ${saved.type} "${saved.title}" (Status: ${saved.status}).`,
    performedBy: performedBy || "Superadmin",
    role: role || "Superadmin",
  });

  return NextResponse.json({ source, item: saved });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const performedBy = req.headers.get("x-user-name") || "Superadmin";
  const role = req.headers.get("x-user-role") || "Superadmin";
  let title = id;

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const deleted = await NoteItemModel.findByIdAndDelete(id);
      if (deleted) title = deleted.title;
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error." },
        { status: 500 }
      );
    }
  } else {
    const store = getDemoStore();
    const found = store.notes.find((n) => n.id === id);
    if (found) title = found.title;
    store.notes = store.notes.filter((n) => n.id !== id);
  }

  await recordAuditLog({
    action: "Deleted",
    module: "Notes",
    details: `Deleted note/reminder "${title}".`,
    performedBy,
    role,
  });

  return NextResponse.json({ deleted: true });
}
