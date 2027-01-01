import mongoose, { Schema, Model } from "mongoose";

const MedicineSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    brandName: { type: String, default: "", trim: true },
    sku: { type: String, required: true, trim: true },
    batchNumber: { type: String, default: "", trim: true },
    category: { type: String, default: "General" },
    stockQty: { type: Number, required: true, default: 0 },
    unit: { type: String, default: "boxes" },
    tabletsPerBox: { type: Number, default: 0 },
    totalTablets: { type: Number, default: 0 },
    purchasingPrice: { type: Number, required: true, default: 0 },
    perTabletCost: { type: Number, default: 0 },
    sellingBoxPrice: { type: Number, required: true, default: 0 },
    sellingTabletPrice: { type: Number, default: 0 },
    reorderLevel: { type: Number, default: 15 },
    expiryDate: { type: String, required: true },
    supplier: { type: String, default: "" },
  },
  { timestamps: true }
);

const PurchaseRecordSchema = new Schema(
  {
    serialNo: { type: Number, required: true },
    date: { type: String, required: true },
    brandName: { type: String, default: "" },
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, default: 1 },
    tabletsPerBox: { type: Number, default: 0 },
    purchasingPrice: { type: Number, required: true, default: 0 },
    perTabletCost: { type: Number, default: 0 },
    totalCost: { type: Number, required: true, default: 0 },
    expiryDate: { type: String, required: true },
    supplier: { type: String, default: "" },
    createdBy: { type: String, default: "Superadmin" },
  },
  { timestamps: true }
);

const SaleRecordSchema = new Schema(
  {
    date: { type: String, required: true },
    medicineId: { type: String, default: "" },
    itemName: { type: String, required: true },
    brandName: { type: String, default: "" },
    sellMode: { type: String, enum: ["box", "tablet"], default: "box" },
    quantity: { type: Number, default: 0 },
    tabletsSold: { type: Number, default: 0 },
    unitPrice: { type: Number, required: true },
    totalPrice: { type: Number, required: true },
    unitCost: { type: Number, default: 0 },
    totalCost: { type: Number, default: 0 },
    profit: { type: Number, default: 0 },
    profitPercent: { type: Number, default: 0 },
    paymentMethod: {
      type: String,
      enum: ["Cash", "Card", "JazzCash / EasyPaisa"],
      default: "Cash",
    },
    soldBy: { type: String, default: "Superadmin" },
  },
  { timestamps: true }
);

const NoteItemSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, default: "" },
    type: { type: String, enum: ["Note", "Reminder", "To Do"], default: "Note" },
    priority: { type: String, enum: ["Low", "Medium", "High", "Urgent"], default: "Medium" },
    status: { type: String, enum: ["Pending", "In Progress", "Completed"], default: "Pending" },
    dueDate: { type: String, default: "" },
    allocatedTo: { type: String, default: "" },
    sharedWith: { type: [String], default: ["All Users"] },
    createdBy: { type: String, default: "Superadmin" },
    checklist: {
      type: [{ text: String, done: Boolean }],
      default: [],
    },
  },
  { timestamps: true }
);

const StaffUserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    role: {
      type: String,
      enum: ["Superadmin", "Admin", "User"],
      default: "User",
    },
    permissions: {
      type: [String],
      default: ["inventory"],
    },
    branch: { type: String, default: "Main Branch" },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    lastActive: { type: String, default: "Active" },
  },
  { timestamps: true }
);

const SettingsSchema = new Schema(
  {
    key: { type: String, unique: true, default: "default" },
    pharmacyName: { type: String, default: "Rapid Relief Pharmacy" },
    headingText: { type: String, default: "Rapid Relief Pharmacy" },
    subheadingText: { type: String, default: "Inventory & Operations Dashboard" },
    logoDataUrl: { type: String, default: "" },
    themeColor: { type: String, default: "teal" },
    branchName: { type: String, default: "Main Branch" },
    licenseNumber: { type: String, default: "DL-PK-2026-0001" },
    phone: { type: String, default: "+92 300 0000000" },
    address: { type: String, default: "Pakistan" },
    currency: { type: String, default: "PKR (Rs.)" },
    lowStockThreshold: { type: Number, default: 15 },
    expiryWarningDays: { type: Number, default: 30 },
    dashboardWidgets: {
      type: [
        {
          id: String,
          label: String,
          visible: Boolean,
        },
      ],
      default: [],
    },
    templates: {
      type: [
        {
          name: String,
          size: Number,
          mimeType: String,
          dataUrl: String,
          uploadedAt: String,
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

// 30-day automatic TTL index on AuditLog (2,592,000 seconds)
const AuditLogSchema = new Schema(
  {
    action: {
      type: String,
      enum: ["Added", "Updated", "Deleted", "Sale", "Purchase", "Settings", "Seed"],
      required: true,
    },
    module: {
      type: String,
      enum: ["Inventory", "Purchasing", "Selling", "Notes", "Users", "Settings"],
      required: true,
    },
    details: { type: String, required: true },
    performedBy: { type: String, default: "Superadmin" },
    role: { type: String, default: "Superadmin" },
    createdAt: { type: Date, default: Date.now, expires: 2592000 },
  },
  { versionKey: false }
);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const MedicineModel: Model<any> =
  mongoose.models.Medicine || mongoose.model("Medicine", MedicineSchema);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const PurchaseRecordModel: Model<any> =
  mongoose.models.PurchaseRecord || mongoose.model("PurchaseRecord", PurchaseRecordSchema);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const SaleRecordModel: Model<any> =
  mongoose.models.SaleRecord || mongoose.model("SaleRecord", SaleRecordSchema);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const NoteItemModel: Model<any> =
  mongoose.models.NoteItem || mongoose.model("NoteItem", NoteItemSchema);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const StaffUserModel: Model<any> =
  mongoose.models.StaffUser || mongoose.model("StaffUser", StaffUserSchema);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const SettingsModel: Model<any> =
  mongoose.models.Settings || mongoose.model("Settings", SettingsSchema);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const AuditLogModel: Model<any> =
  mongoose.models.AuditLog || mongoose.model("AuditLog", AuditLogSchema);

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
