import {
  seedLogs,
  seedMedicines,
  seedNotes,
  seedPurchases,
  seedSales,
  seedSettings,
  seedUsers,
} from "./seed-data";
import {
  AuditLog,
  Medicine,
  NoteItem,
  PharmacySettings,
  PurchaseRecord,
  SaleRecord,
  StaffUser,
} from "./types";

interface DemoStore {
  medicines: Medicine[];
  purchases: PurchaseRecord[];
  sales: SaleRecord[];
  notes: NoteItem[];
  users: StaffUser[];
  logs: AuditLog[];
  settings: PharmacySettings;
}

declare global {
  // eslint-disable-next-line no-var
  var rapidReliefDemoStore: DemoStore | undefined;
}

export function getDemoStore(): DemoStore {
  if (!global.rapidReliefDemoStore) {
    global.rapidReliefDemoStore = {
      medicines: seedMedicines.map((m) => ({ ...m })),
      purchases: seedPurchases.map((p) => ({ ...p })),
      sales: seedSales.map((s) => ({ ...s })),
      notes: seedNotes.map((n) => ({ ...n, checklist: n.checklist.map((c) => ({ ...c })) })),
      users: seedUsers.map((u) => ({ ...u, permissions: [...u.permissions] })),
      logs: seedLogs.map((l) => ({ ...l })),
      settings: {
        ...seedSettings,
        dashboardWidgets: seedSettings.dashboardWidgets.map((w) => ({ ...w })),
        templates: [],
      },
    };
  }
  return global.rapidReliefDemoStore;
}

export function resetDemoStore() {
  global.rapidReliefDemoStore = undefined;
  return getDemoStore();
}
