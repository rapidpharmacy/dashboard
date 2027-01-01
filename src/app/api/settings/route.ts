import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { SettingsModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";
import { seedSettings } from "@/lib/seed-data";

export async function GET() {
  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const doc = await SettingsModel.findOne({ key: "default" }).lean();
      return NextResponse.json({
        source: "mongodb",
        item: doc ? serializeDoc(doc) : seedSettings,
      });
    } catch (err) {
      console.error(err);
    }
  }
  return NextResponse.json({ source: "demo", item: getDemoStore().settings });
}

export async function PUT(req: NextRequest) {
  const body = await req.json();
  const payload = {
    pharmacyName: String(body.pharmacyName || "Rapid Relief Pharmacy"),
    branchName: String(body.branchName || "Main Branch — Gulberg, Lahore"),
    licenseNumber: String(body.licenseNumber || "DL-LHR-2026-08492"),
    phone: String(body.phone || ""),
    address: String(body.address || ""),
    currency: String(body.currency || "PKR (Rs.)"),
    lowStockThreshold: Math.max(1, Number(body.lowStockThreshold ?? 30)),
    expiryWarningDays: Math.max(1, Number(body.expiryWarningDays ?? 30)),
  };

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const updated = await SettingsModel.findOneAndUpdate(
        { key: "default" },
        { key: "default", ...payload },
        { upsert: true, new: true }
      );
      return NextResponse.json({ source: "mongodb", item: serializeDoc(updated) });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error." },
        { status: 500 }
      );
    }
  }

  const store = getDemoStore();
  store.settings = { ...store.settings, ...payload };
  return NextResponse.json({ source: "demo", item: store.settings });
}
