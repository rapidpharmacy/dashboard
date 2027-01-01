import { NextResponse } from "next/server";
import { connectToDatabase, isMongoConfigured } from "@/lib/mongodb";
import {
  MedicineModel,
  NoteItemModel,
  PurchaseRecordModel,
  SaleRecordModel,
  SettingsModel,
  StaffUserModel,
} from "@/lib/models";
import {
  seedMedicines,
  seedNotes,
  seedPurchases,
  seedSales,
  seedSettings,
  seedUsers,
} from "@/lib/seed-data";
import { resetDemoStore } from "@/lib/demo-store";
import { recordAuditLog } from "@/lib/logger";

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

    await PurchaseRecordModel.insertMany(seedPurchases.map(({ id: _id, ...rest }) => rest));
    await SaleRecordModel.insertMany(
      seedSales.map(({ id: _id, medicineId: _old, ...rest }) => ({
        ...rest,
        medicineId: medIdByName.get(rest.itemName) ?? "",
      }))
    );
    await NoteItemModel.insertMany(seedNotes.map(({ id: _id, ...rest }) => rest));
    await StaffUserModel.insertMany(seedUsers.map(({ id: _id, ...rest }) => rest));

    await SettingsModel.findOneAndUpdate(
      { key: "default" },
      { key: "default", ...(({ id: _id, ...r }) => r)(seedSettings) },
      { upsert: true, new: true }
    );

    await recordAuditLog({
      action: "Seed",
      module: "Settings",
      details: `Seeded ${insertedMeds.length} medicines, ${seedPurchases.length} purchases, ${seedSales.length} sales, ${seedNotes.length} notes, and ${seedUsers.length} users.`,
      performedBy: "Superadmin",
      role: "Superadmin",
    });

    return NextResponse.json({
      source: "mongodb",
      message: `Seeded Rapid Relief Pharmacy data into MongoDB Atlas successfully!`,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to seed database." },
      { status: 500 }
    );
  }
}
