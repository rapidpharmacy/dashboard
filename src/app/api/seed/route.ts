import { NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import {
  MedicineModel,
  PurchaseOrderModel,
  SaleModel,
  SettingsModel,
  StaffUserModel,
} from "@/lib/models";
import { seedMedicines, seedPurchaseOrders, seedSales, seedSettings, seedUsers } from "@/lib/seed-data";
import { resetDemoStore } from "@/lib/demo-store";

export async function POST() {
  if (!isMongoConfigured()) {
    resetDemoStore();
    return NextResponse.json({
      source: "demo",
      message: "Demo data reset successfully. Add MONGODB_URI to seed MongoDB Atlas.",
    });
  }

  try {
    await connectToDatabase();

    const existingCount = await MedicineModel.countDocuments();
    if (existingCount > 0) {
      return NextResponse.json({
        source: "mongodb",
        message: `MongoDB already has ${existingCount} medicines. Skipped duplicate seeding.`,
      });
    }

    const insertedMeds = await MedicineModel.insertMany(
      seedMedicines.map(({ id: _id, ...rest }) => rest)
    );

    const medIdByName = new Map<string, string>();
    insertedMeds.forEach((m) => medIdByName.set(m.name, String(m._id)));

    await PurchaseOrderModel.insertMany(
      seedPurchaseOrders.map(({ id: _id, medicineId: _oldId, ...rest }) => {
        const matchName = rest.itemsSummary.split(" × ")[0]?.trim();
        return {
          ...rest,
          medicineId: medIdByName.get(matchName) ?? "",
        };
      })
    );

    await SaleModel.insertMany(
      seedSales.map(({ id: _id, items, ...rest }) => ({
        ...rest,
        items: items.map((item) => ({
          ...item,
          medicineId: medIdByName.get(item.name) ?? item.medicineId,
        })),
      }))
    );

    await StaffUserModel.insertMany(seedUsers.map(({ id: _id, ...rest }) => rest));

    await SettingsModel.findOneAndUpdate(
      { key: "default" },
      { key: "default", ...(({ id: _id, ...r }) => r)(seedSettings) },
      { upsert: true, new: true }
    );

    return NextResponse.json({
      source: "mongodb",
      message: `Seeded ${insertedMeds.length} medicines, ${seedPurchaseOrders.length} POs, ${seedSales.length} sales, and ${seedUsers.length} users into MongoDB Atlas.`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to seed database." },
      { status: 500 }
    );
  }
}
