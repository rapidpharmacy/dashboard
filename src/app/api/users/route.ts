import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { StaffUserModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";
import { getDefaultPermissionsForRole } from "@/lib/types";
import { recordAuditLog } from "@/lib/logger";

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
  const actorRole = String(body.actorRole || "Superadmin");
  const requestedRole = body.role || "User";

  if (requestedRole === "Superadmin" && actorRole !== "Superadmin") {
    return NextResponse.json(
      { error: "Only Superadmin can create Superadmin accounts." },
      { status: 403 }
    );
  }

  const payload = {
    name: String(body.name || "").trim(),
    email: String(body.email || "").trim(),
    role: requestedRole,
    permissions:
      Array.isArray(body.permissions) && body.permissions.length > 0
        ? body.permissions
        : getDefaultPermissionsForRole(requestedRole),
    branch: String(body.branch || "Main Branch").trim(),
    status: "Active" as const,
    lastActive: "Just added",
  };

  if (!payload.name || !payload.email) {
    return NextResponse.json({ error: "Name and email are required." }, { status: 400 });
  }

  let saved;
  let source: "mongodb" | "demo" = "demo";

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const created = await StaffUserModel.create(payload);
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
    saved = { id: `usr-${Date.now()}`, ...payload };
    store.users.unshift(saved);
  }

  await recordAuditLog({
    action: "Added",
    module: "Users",
    details: `Created user ${payload.name} (${payload.role}) with permissions: ${payload.permissions.join(", ")}.`,
    performedBy: body.performedBy || "Superadmin",
    role: actorRole,
  });

  return NextResponse.json({ source, item: saved }, { status: 201 });
}
