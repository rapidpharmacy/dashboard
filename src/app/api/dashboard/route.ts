import { NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import {
  AuditLogModel,
  MedicineModel,
  NoteItemModel,
  PurchaseRecordModel,
  SaleRecordModel,
  SettingsModel,
  StaffUserModel,
  serializeDoc,
} from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";
import { defaultDashboardWidgets, seedSettings } from "@/lib/seed-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isMongoConfigured();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  if (configured) {
    try {
      await connectToDatabase();
      const [medicines, purchases, sales, notes, users, logs, settingsDoc] = await Promise.all([
        MedicineModel.find().sort({ createdAt: -1 }).lean(),
        PurchaseRecordModel.find().sort({ serialNo: -1, createdAt: -1 }).lean(),
        SaleRecordModel.find().sort({ date: -1, createdAt: -1 }).lean(),
        NoteItemModel.find().sort({ createdAt: -1 }).lean(),
        StaffUserModel.find().sort({ createdAt: -1 }).lean(),
        AuditLogModel.find({ createdAt: { $gte: thirtyDaysAgo } }).sort({ createdAt: -1 }).limit(500).lean(),
        SettingsModel.findOne({ key: "default" }).lean(),
      ]);

      const serializedSettings = settingsDoc ? serializeDoc(settingsDoc) : seedSettings;
      // Ensure brand name and widgets always have sane defaults
      const mergedSettings = {
        ...seedSettings,
        ...serializedSettings,
        dashboardWidgets:
          serializedSettings?.dashboardWidgets && serializedSettings.dashboardWidgets.length > 0
            ? serializedSettings.dashboardWidgets
            : defaultDashboardWidgets,
        templates: Array.isArray(serializedSettings?.templates) ? serializedSettings.templates : [],
      };

      return NextResponse.json({
        source: "mongodb",
        mongoConfigured: true,
        medicines: medicines.map(serializeDoc),
        purchases: purchases.map(serializeDoc),
        sales: sales.map(serializeDoc),
        notes: notes.map(serializeDoc),
        users: users.map(serializeDoc),
        logs: logs.map(serializeDoc),
        settings: mergedSettings,
      });
    } catch (err) {
      console.error("MongoDB fetch error, falling back to demo:", err);
    }
  }

  const store = getDemoStore();
  return NextResponse.json({
    source: "demo",
    mongoConfigured: configured,
    medicines: store.medicines,
    purchases: store.purchases,
    sales: store.sales,
    notes: store.notes,
    users: store.users,
    logs: store.logs.filter((l) => new Date(l.createdAt).getTime() >= thirtyDaysAgo.getTime()),
    settings: store.settings,
  });
}
