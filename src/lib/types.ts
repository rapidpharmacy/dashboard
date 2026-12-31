export type MedicineStatus = "In Stock" | "Low Stock" | "Expiring Soon" | "Out of Stock";

export interface Medicine {
  id: string;
  name: string;
  generic: string;
  sku: string;
  batchNumber: string;
  category: string;
  stockQty: number;
  unit: string;
  reorderLevel: number;
  expiryDate: string; // ISO YYYY-MM-DD
  unitPrice: number; // PKR
  supplier: string;
  controlled?: boolean;
  createdAt?: string;
}

export type POStatus = "Draft" | "Ordered" | "In Transit" | "Received";

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplier: string;
  itemsSummary: string;
  medicineId?: string;
  quantity: number;
  totalAmount: number; // PKR
  expectedDate: string;
  status: POStatus;
  createdAt: string;
}

export interface SaleItem {
  medicineId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Sale {
  id: string;
  invoiceNumber: string;
  customerName: string;
  items: SaleItem[];
  totalAmount: number; // PKR
  paymentMethod: "Cash" | "Card" | "JazzCash / EasyPaisa";
  servedBy: string;
  createdAt: string;
}

export type UserRole = "Admin" | "Pharmacist" | "Cashier" | "Inventory Manager";

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  branch: string;
  status: "Active" | "Inactive";
  lastActive: string;
}

export interface PharmacySettings {
  id: string;
  pharmacyName: string;
  branchName: string;
  licenseNumber: string;
  phone: string;
  address: string;
  currency: string;
  lowStockThreshold: number;
  expiryWarningDays: number;
}

export type DataSource = "mongodb" | "demo";

export interface DashboardPayload {
  source: DataSource;
  mongoConfigured: boolean;
  medicines: Medicine[];
  purchaseOrders: PurchaseOrder[];
  sales: Sale[];
  users: StaffUser[];
  settings: PharmacySettings;
}
