import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { StaffUserModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const updated = await StaffUserModel.findByIdAndUpdate(id, { $set: body }, { new: true });
      if (!updated) return NextResponse.json({ error: "User not found" }, { status: 404 });
      return NextResponse.json({ source: "mongodb", item: serializeDoc(updated) });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error." },
        { status: 500 }
      );
    }
  }

  const store = getDemoStore();
  const idx = store.users.findIndex((u) => u.id === id);
  if (idx === -1) return NextResponse.json({ error: "User not found" }, { status: 404 });
  store.users[idx] = { ...store.users[idx], ...body };
  return NextResponse.json({ source: "demo", item: store.users[idx] });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      await StaffUserModel.findByIdAndDelete(id);
      return NextResponse.json({ source: "mongodb", deleted: true });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error." },
        { status: 500 }
      );
    }
  }

  const store = getDemoStore();
  store.users = store.users.filter((u) => u.id !== id);
  return NextResponse.json({ source: "demo", deleted: true });
}
