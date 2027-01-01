import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import { SettingsModel, serializeDoc } from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";
import { seedSettings } from "@/lib/seed-data";
import { recordAuditLog } from "@/lib/logger";
import { ThemeColorKey } from "@/lib/types";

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
    headingText: String(body.headingText || body.pharmacyName || "Rapid Relief Pharmacy"),
    subheadingText: String(body.subheadingText || "Inventory & Operations Dashboard"),
    logoDataUrl: String(body.logoDataUrl || ""),
    themeColor: (body.themeColor || "teal") as ThemeColorKey,
    branchName: String(body.branchName || "Main Branch"),
    licenseNumber: String(body.licenseNumber || "DL-PK-2026-0001"),
    phone: String(body.phone || ""),
    address: String(body.address || ""),
    currency: String(body.currency || "PKR (Rs.)"),
    lowStockThreshold: Math.max(1, Number(body.lowStockThreshold ?? 15)),
    expiryWarningDays: Math.max(1, Number(body.expiryWarningDays ?? 30)),
    dashboardWidgets: Array.isArray(body.dashboardWidgets)
      ? body.dashboardWidgets
      : seedSettings.dashboardWidgets,
    templates: Array.isArray(body.templates) ? body.templates : [],
  };

  let saved;
  let source: "mongodb" | "demo" = "demo";

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      const updated = await SettingsModel.findOneAndUpdate(
        { key: "default" },
        { key: "default", ...payload },
        { upsert: true, new: true }
      );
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
    store.settings = { ...store.settings, ...payload };
    saved = store.settings;
  }

  await recordAuditLog({
    action: "Settings",
    module: "Settings",
    details: `Updated dashboard settings (Heading: "${payload.headingText}", Theme: ${payload.themeColor}).`,
    performedBy: body.performedBy || "Superadmin",
    role: body.role || "Superadmin",
  });

  return NextResponse.json({ source, item: saved });
}
