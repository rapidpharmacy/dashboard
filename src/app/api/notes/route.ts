import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { NoteItemModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";
import { recordAuditLog } from "@/lib/logger";

export async function GET() {
  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const docs = await NoteItemModel.find().sort({ createdAt: -1 }).lean();
      return NextResponse.json({ source: "mongodb", items: docs.map(serializeDoc) });
    } catch (err) {
      console.error(err);
    }
  }
  return NextResponse.json({ source: "demo", items: getDemoStore().notes });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const payload = {
    title: String(body.title || "").trim(),
    content: String(body.content || "").trim(),
    type: body.type || "Note",
    priority: body.priority || "Medium",
    status: body.status || "Pending",
    dueDate: String(body.dueDate || ""),
    allocatedTo: String(body.allocatedTo || ""),
    sharedWith: Array.isArray(body.sharedWith) && body.sharedWith.length > 0 ? body.sharedWith : ["All Users"],
    createdBy: String(body.performedBy || "Superadmin"),
    checklist: Array.isArray(body.checklist) ? body.checklist : [],
  };

  if (!payload.title) {
    return NextResponse.json({ error: "Title is required." }, { status: 400 });
  }

  let saved;
  let source: "mongodb" | "demo" = "demo";

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const created = await NoteItemModel.create(payload);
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
    saved = {
      id: `note-${Date.now()}`,
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.notes.unshift(saved);
  }

  await recordAuditLog({
    action: "Added",
    module: "Notes",
    details: `Created ${payload.type}: "${payload.title}" (Priority: ${payload.priority}${payload.allocatedTo ? `, Assigned to: ${payload.allocatedTo}` : ""}).`,
    performedBy: body.performedBy || "Superadmin",
    role: body.role || "Superadmin",
  });

  return NextResponse.json({ source, item: saved }, { status: 201 });
}
