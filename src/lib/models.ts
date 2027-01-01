import mongoose, { Schema, Model } from "mongoose";

const MedicineSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    generic: { type: String, default: "" },
    sku: { type: String, required: true, trim: true },
    batchNumber: { type: String, required: true, trim: true },
    category: { type: String, required: true, default: "General" },
    stockQty: { type: Number, required: true, default: 0 },
    unit: { type: String, default: "boxes" },
    reorderLevel: { type: Number, default: 25 },
    expiryDate: { type: String, required: true },
    unitPrice: { type: Number, required: true, default: 0 },
    supplier: { type: String, default: "" },
    controlled: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const PurchaseOrderSchema = new Schema(
  {
    poNumber: { type: String, required: true, trim: true },
    supplier: { type: String, required: true, trim: true },
    itemsSummary: { type: String, required: true },
    medicineId: { type: String, default: "" },
    quantity: { type: Number, required: true, default: 1 },
    totalAmount: { type: Number, required: true, default: 0 },
    expectedDate: { type: String, required: true },
    status: {
      type: String,
      enum: ["Draft", "Ordered", "In Transit", "Received"],
      default: "Ordered",
    },
  },
  { timestamps: true }
);

const SaleItemSchema = new Schema(
  {
    medicineId: { type: String, required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true },
    unitPrice: { type: Number, required: true },
    subtotal: { type: Number, required: true },
  },
  { _id: false }
);

const SaleSchema = new Schema(
  {
    invoiceNumber: { type: String, required: true },
    customerName: { type: String, default: "Walk-in Customer" },
    items: { type: [SaleItemSchema], default: [] },
    totalAmount: { type: Number, required: true },
    paymentMethod: {
      type: String,
      enum: ["Cash", "Card", "JazzCash / EasyPaisa"],
      default: "Cash",
    },
    servedBy: { type: String, default: "Dr. Ayesha Khan" },
  },
  { timestamps: true }
);

const StaffUserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    role: {
      type: String,
      enum: ["Admin", "Pharmacist", "Cashier", "Inventory Manager"],
      default: "Pharmacist",
    },
    branch: { type: String, default: "Main Branch — Gulberg, Lahore" },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    lastActive: { type: String, default: "Just added" },
  },
  { timestamps: true }
);

const SettingsSchema = new Schema(
  {
    key: { type: String, unique: true, default: "default" },
    pharmacyName: { type: String, default: "Rapid Relief Pharmacy" },
    branchName: { type: String, default: "Main Branch — Gulberg, Lahore" },
    licenseNumber: { type: String, default: "DL-LHR-2026-08492" },
    phone: { type: String, default: "+92 42 3571 0942" },
    address: { type: String, default: "42-B MM Alam Road, Gulberg III, Lahore" },
    currency: { type: String, default: "PKR (Rs.)" },
    lowStockThreshold: { type: Number, default: 30 },
    expiryWarningDays: { type: Number, default: 30 },
  },
  { timestamps: true }
);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const MedicineModel: Model<any> =
  mongoose.models.Medicine || mongoose.model("Medicine", MedicineSchema);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const PurchaseOrderModel: Model<any> =
  mongoose.models.PurchaseOrder || mongoose.model("PurchaseOrder", PurchaseOrderSchema);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const SaleModel: Model<any> =
  mongoose.models.Sale || mongoose.model("Sale", SaleSchema);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const StaffUserModel: Model<any> =
  mongoose.models.StaffUser || mongoose.model("StaffUser", StaffUserSchema);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const SettingsModel: Model<any> =
  mongoose.models.Settings || mongoose.model("Settings", SettingsSchema);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function serializeDoc(doc: any) {
  if (!doc) return null;
  const obj = typeof doc.toObject === "function" ? doc.toObject() : doc;
  const { _id, __v, ...rest } = obj;
  return {
    id: _id ? String(_id) : rest.id,
    ...rest,
    createdAt: rest.createdAt ? new Date(rest.createdAt).toISOString() : new Date().toISOString(),
  };
}
