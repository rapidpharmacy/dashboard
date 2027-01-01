export type MedicineStatus = "In Stock" | "Low Stock" | "Expiring Soon" | "Out of Stock";

export type AppPermission =
  | "dashboard"
  | "inventory"
  | "purchasing"
  | "selling"
  | "revenue"
  | "notes"
  | "users"
  | "settings"
  | "logs";

export const ALL_PERMISSIONS: { id: AppPermission; label: string }[] = [
  { id: "dashboard", label: "Dashboard" },
  { id: "inventory", label: "Inventory" },
  { id: "purchasing", label: "Stock Purchasing" },
  { id: "selling", label: "Stock Selling" },
  { id: "revenue", label: "Revenue" },
  { id: "notes", label: "Notes / Reminders" },
  { id: "users", label: "Users" },
  { id: "settings", label: "Settings" },
  { id: "logs", label: "Logs (30 Days)" },
];

export type UserRole = "Superadmin" | "Admin" | "User";

export interface Medicine {
  id: string;
  name: string;
  brandName: string;
  sku: string;
  batchNumber: string;
  category: string;
  stockQty: number; // full boxes
  unit: string;
  tabletsPerBox?: number; // optional
  totalTablets?: number; // tracked tablets remaining
  purchasingPrice: number; // cost per box (PKR)
  perTabletCost?: number; // auto-calculated purchasingPrice / tabletsPerBox
  sellingBoxPrice: number; // default selling price per box (PKR)
  sellingTabletPrice?: number; // default selling price per tablet (PKR)
  reorderLevel: number;
  expiryDate: string; // YYYY-MM-DD
  supplier: string;
  createdAt?: string;
}

export interface PurchaseRecord {
  id: string;
  serialNo: number;
  date: string; // YYYY-MM-DD
  brandName: string;
  name: string;
  quantity: number; // boxes
  tabletsPerBox?: number;
  purchasingPrice: number; // price per box (PKR)
  perTabletCost?: number; // optional auto-calc
  totalCost: number; // quantity * purchasingPrice
  expiryDate: string; // YYYY-MM-DD
  supplier?: string;
  createdBy?: string;
  createdAt?: string;
}

export type SellMode = "box" | "tablet";

export interface SaleRecord {
  id: string;
  date: string; // YYYY-MM-DD
  medicineId: string;
  itemName: string;
  brandName: string;
  sellMode: SellMode;
  quantity: number; // boxes sold (when mode=box) or 0
  tabletsSold: number; // tablets sold (when mode=tablet, or boxes*tabletsPerBox)
  unitPrice: number; // selling price per box or per tablet
  totalPrice: number; // total selling price (PKR)
  unitCost: number; // cost basis per box or per tablet
  totalCost: number; // total cost basis (PKR)
  profit: number; // totalPrice - totalCost
  profitPercent: number; // ((totalPrice - totalCost) / totalCost) * 100
  paymentMethod: "Cash" | "Card" | "JazzCash / EasyPaisa";
  soldBy: string;
  createdAt?: string;
}

export type NoteType = "Note" | "Reminder" | "To Do";
export type PriorityLevel = "Low" | "Medium" | "High" | "Urgent";
export type TaskStatus = "Pending" | "In Progress" | "Completed";

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  type: NoteType;
  priority: PriorityLevel;
  status: TaskStatus;
  dueDate?: string; // YYYY-MM-DD
  allocatedTo?: string; // user name
  sharedWith: string[]; // user names or ["All Users"]
  createdBy: string;
  checklist: { text: string; done: boolean }[];
  createdAt?: string;
  updatedAt?: string;
}

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  permissions: AppPermission[];
  branch: string;
  status: "Active" | "Inactive";
  lastActive: string;
  createdAt?: string;
}

export interface DashboardWidgetConfig {
  id: string;
  label: string;
  visible: boolean;
}

export interface UploadedTemplate {
  name: string;
  size: number;
  mimeType: string;
  dataUrl: string;
  uploadedAt: string;
}

export type ThemeColorKey = "teal" | "blue" | "emerald" | "indigo" | "rose" | "slate";

export interface PharmacySettings {
  id: string;
  pharmacyName: string;
  headingText: string;
  subheadingText: string;
  logoDataUrl?: string;
  themeColor: ThemeColorKey;
  branchName: string;
  licenseNumber: string;
  phone: string;
  address: string;
  currency: string;
  lowStockThreshold: number;
  expiryWarningDays: number;
  dashboardWidgets: DashboardWidgetConfig[];
  templates: UploadedTemplate[];
}

export interface AuditLog {
  id: string;
  action: "Added" | "Updated" | "Deleted" | "Sale" | "Purchase" | "Settings" | "Seed";
  module: "Inventory" | "Purchasing" | "Selling" | "Notes" | "Users" | "Settings";
  details: string;
  performedBy: string;
  role: string;
  createdAt: string;
}

export type DataSource = "mongodb" | "demo";

export interface DashboardPayload {
  source: DataSource;
  mongoConfigured: boolean;
  medicines: Medicine[];
  purchases: PurchaseRecord[];
  sales: SaleRecord[];
  notes: NoteItem[];
  users: StaffUser[];
  logs: AuditLog[];
  settings: PharmacySettings;
}

export function getDefaultPermissionsForRole(role: UserRole): AppPermission[] {
  if (role === "Superadmin") {
    return ["dashboard", "inventory", "purchasing", "selling", "revenue", "notes", "users", "settings", "logs"];
  }
  if (role === "Admin") {
    return ["dashboard", "inventory", "purchasing", "selling", "revenue", "notes", "users", "settings"];
  }
  return ["inventory"];
}
