import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { StaffUserModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";

export async function GET() {
  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const docs = await StaffUserModel.find().sort({ createdAt: -1 }).lean();
      return NextResponse.json({ source: "mongodb", items: docs.map(serializeDoc) });
    } catch (err) {
      console.error(err);
    }
  }
  return NextResponse.json({ source: "demo", items: getDemoStore().users });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const payload = {
    name: String(body.name || "").trim(),
    email: String(body.email || "").trim(),
    role: body.role || "Pharmacist",
    branch: String(body.branch || "Main Branch — Gulberg, Lahore").trim(),
    status: "Active" as const,
    lastActive: "Just added",
  };

  if (!payload.name || !payload.email) {
    return NextResponse.json({ error: "Name and email are required." }, { status: 400 });
  }

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const created = await StaffUserModel.create(payload);
      return NextResponse.json({ source: "mongodb", item: serializeDoc(created) }, { status: 201 });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error." },
        { status: 500 }
      );
    }
  }

  const store = getDemoStore();
  const newUser = { id: `usr-${Date.now()}`, ...payload };
  store.users.unshift(newUser);
  return NextResponse.json({ source: "demo", item: newUser }, { status: 201 });
}
