import { NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { AuditLogModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const docs = await AuditLogModel.find({ createdAt: { $gte: thirtyDaysAgo } })
        .sort({ createdAt: -1 })
        .limit(500)
        .lean();
      return NextResponse.json({ source: "mongodb", items: docs.map(serializeDoc) });
    } catch (err) {
      console.error(err);
    }
  }
  const store = getDemoStore();
  return NextResponse.json({
    source: "demo",
    items: store.logs.filter((l) => new Date(l.createdAt).getTime() >= thirtyDaysAgo.getTime()),
  });
}
