import { seedMedicines, seedPurchaseOrders, seedSales, seedSettings, seedUsers } from "./seed-data";
import { Medicine, PharmacySettings, PurchaseOrder, Sale, StaffUser } from "./types";

interface DemoStore {
  medicines: Medicine[];
  purchaseOrders: PurchaseOrder[];
  sales: Sale[];
  users: StaffUser[];
  settings: PharmacySettings;
}

declare global {
  // eslint-disable-next-line no-var
  var rapidPharmacyDemoStore: DemoStore | undefined;
}

export function getDemoStore(): DemoStore {
  if (!global.rapidPharmacyDemoStore) {
    global.rapidPharmacyDemoStore = {
      medicines: seedMedicines.map((m) => ({ ...m })),
      purchaseOrders: seedPurchaseOrders.map((p) => ({ ...p })),
      sales: seedSales.map((s) => ({ ...s, items: s.items.map((i) => ({ ...i })) })),
      users: seedUsers.map((u) => ({ ...u })),
      settings: { ...seedSettings },
    };
  }
  return global.rapidPharmacyDemoStore;
}

export function resetDemoStore() {
  global.rapidPharmacyDemoStore = undefined;
  return getDemoStore();
}
