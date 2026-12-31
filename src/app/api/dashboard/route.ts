import { NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import {
  MedicineModel,
  PurchaseOrderModel,
  SaleModel,
  SettingsModel,
  StaffUserModel,
  serializeDoc,
} from "@/lib/models";
import { getDemoStore } from "@/lib/demo-store";
import { seedSettings } from "@/lib/seed-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const configured = isMongoConfigured();

  if (configured) {
    try {
      await connectToDatabase();
      const [medicines, purchaseOrders, sales, users, settingsDoc] = await Promise.all([
        MedicineModel.find().sort({ createdAt: -1 }).lean(),
        PurchaseOrderModel.find().sort({ createdAt: -1 }).lean(),
        SaleModel.find().sort({ createdAt: -1 }).lean(),
        StaffUserModel.find().sort({ createdAt: -1 }).lean(),
        SettingsModel.findOne({ key: "default" }).lean(),
      ]);

      return NextResponse.json({
        source: "mongodb",
        mongoConfigured: true,
        medicines: medicines.map(serializeDoc),
        purchaseOrders: purchaseOrders.map(serializeDoc),
        sales: sales.map(serializeDoc),
        users: users.map(serializeDoc),
        settings: settingsDoc ? serializeDoc(settingsDoc) : seedSettings,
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
    purchaseOrders: store.purchaseOrders,
    sales: store.sales,
    users: store.users,
    settings: store.settings,
  });
}
