"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Bell,
  Boxes,
  Database,
  LayoutDashboard,
  Menu,
  Pill,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShoppingCart,
  StickyNote,
  Store,
  Users,
  X,
} from "lucide-react";
import {
  AppPermission,
  AuditLog,
  DashboardPayload,
  DataSource,
  Medicine,
  NoteItem,
  NoteType,
  PharmacySettings,
  PriorityLevel,
  PurchaseRecord,
  SaleRecord,
  SellMode,
  StaffUser,
  TaskStatus,
  ThemeColorKey,
  UserRole,
  getDefaultPermissionsForRole,
} from "@/lib/types";
import { getMedicineStatus } from "@/lib/format";
import { seedSettings } from "@/lib/seed-data";
import DashboardTab from "./DashboardTab";
import InventoryTab from "./InventoryTab";
import PurchasingTab from "./PurchasingTab";
import SellingTab from "./SellingTab";
import RevenueTab from "./RevenueTab";
import NotesTab from "./NotesTab";
import UsersTab from "./UsersTab";
import SettingsTab from "./SettingsTab";
import LogsTab from "./LogsTab";
import MedicineModal from "./MedicineModal";

const THEME_HEX: Record<ThemeColorKey, string> = {
  teal: "#0D9488",
  blue: "#2563EB",
  emerald: "#059669",
  indigo: "#4F46E5",
  rose: "#E11D48",
  slate: "#334155",
};

const NAV_ITEMS: { id: AppPermission; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "inventory", label: "Inventory", icon: Boxes },
  { id: "purchasing", label: "Stock Purchasing", icon: ShoppingCart },
  { id: "selling", label: "Stock Selling", icon: Store },
  { id: "revenue", label: "Revenue", icon: BarChart3 },
  { id: "notes", label: "Notes / Reminders", icon: StickyNote },
  { id: "users", label: "Users", icon: Users },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "logs", label: "Logs (30 Days)", icon: ShieldAlert },
];

export default function PharmacyApp() {
  const [currentRole, setCurrentRole] = useState<UserRole>("Superadmin");
  const currentUserName = currentRole;

  const [activeTab, setActiveTab] = useState<AppPermission>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<DataSource>("demo");
  const [mongoConfigured, setMongoConfigured] = useState(false);

  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [purchases, setPurchases] = useState<PurchaseRecord[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [settings, setSettings] = useState<PharmacySettings>(seedSettings);

  const [medicineModalOpen, setMedicineModalOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null);
  const [prefillMedicine, setPrefillMedicine] = useState<Partial<Medicine> | null>(null);
  const [toast, setToast] = useState<string>("");

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }

  const refreshData = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load dashboard data");
      const data: DashboardPayload = await res.json();
      setSource(data.source);
      setMongoConfigured(data.mongoConfigured);
      setMedicines(data.medicines || []);
      setPurchases(data.purchases || []);
      setSales(data.sales || []);
      setNotes(data.notes || []);
      setUsers(data.users || []);
      setLogs(data.logs || []);
      setSettings(data.settings || seedSettings);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const allowedPermissions = useMemo(
    () => getDefaultPermissionsForRole(currentRole),
    [currentRole]
  );

  const visibleNav = useMemo(
    () => NAV_ITEMS.filter((item) => allowedPermissions.includes(item.id)),
    [allowedPermissions]
  );

  useEffect(() => {
    if (!allowedPermissions.includes(activeTab)) {
      setActiveTab(allowedPermissions[0] ?? "inventory");
    }
  }, [allowedPermissions, activeTab]);

  const warningDays = settings.expiryWarningDays || 30;
  const alertCount = medicines.filter((m) => getMedicineStatus(m, warningDays) !== "In Stock").length;
  const primaryHex = THEME_HEX[settings.themeColor || "teal"] || THEME_HEX.teal;

  async function handleSaveMedicine(data: Omit<Medicine, "id">, existingId?: string) {
    const url = existingId ? `/api/medicines/${existingId}` : "/api/medicines";
    const method = existingId ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, performedBy: currentUserName, role: currentRole }),
    });
    if (res.ok) {
      await refreshData();
      showToast(existingId ? `Updated ${data.name}` : `Added ${data.name} to inventory`);
    }
  }

  async function handleAdjustStock(med: Medicine, delta: number) {
    const nextQty = Math.max(0, med.stockQty + delta);
    const nextTabs =
      med.tabletsPerBox && med.tabletsPerBox > 0 ? nextQty * med.tabletsPerBox : med.totalTablets || 0;
    const res = await fetch(`/api/medicines/${med.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stockQty: nextQty,
        totalTablets: nextTabs,
        performedBy: currentUserName,
        role: currentRole,
      }),
    });
    if (res.ok) await refreshData();
  }

  async function handleDeleteMedicine(id: string) {
    const res = await fetch(`/api/medicines/${id}`, {
      method: "DELETE",
      headers: { "x-user-name": currentUserName, "x-user-role": currentRole },
    });
    if (res.ok) {
      await refreshData();
      showToast("Item deleted from inventory");
    }
  }

  async function handleAddPurchase(payload: {
    date: string;
    brandName: string;
    name: string;
    quantity: number;
    tabletsPerBox?: number;
    purchasingPrice: number;
    perTabletCost?: number;
    expiryDate: string;
    supplier?: string;
  }) {
    const res = await fetch("/api/purchasing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, performedBy: currentUserName, role: currentRole }),
    });
    if (res.ok) {
      await refreshData();
      showToast("Purchase saved & inventory updated!");
    }
  }

  async function handleDeletePurchase(id: string) {
    const res = await fetch(`/api/purchasing/${id}`, {
      method: "DELETE",
      headers: { "x-user-name": currentUserName, "x-user-role": currentRole },
    });
    if (res.ok) {
      await refreshData();
      showToast("Purchase record deleted");
    }
  }

  async function handleAddSale(payload: {
    date: string;
    medicineId: string;
    itemName: string;
    brandName: string;
    sellMode: SellMode;
    quantity: number;
    tabletsSold: number;
    unitPrice: number;
    unitCost: number;
    paymentMethod: "Cash" | "Card" | "JazzCash / EasyPaisa";
  }) {
    const res = await fetch("/api/sales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, performedBy: currentUserName, role: currentRole }),
    });
    if (res.ok) {
      await refreshData();
      showToast("Sale recorded & stock deducted!");
    }
  }

  async function handleCreateNote(payload: {
    title: string;
    content: string;
    type: NoteType;
    priority: PriorityLevel;
    status: TaskStatus;
    dueDate: string;
    allocatedTo: string;
    sharedWith: string[];
    checklist: { text: string; done: boolean }[];
  }) {
    const res = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, performedBy: currentUserName, role: currentRole }),
    });
    if (res.ok) {
      await refreshData();
      showToast(`${payload.type} shared successfully!`);
    }
  }

  async function handleUpdateNote(id: string, updates: Partial<NoteItem>) {
    const res = await fetch(`/api/notes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...updates, performedBy: currentUserName, role: currentRole }),
    });
    if (res.ok) await refreshData();
  }

  async function handleDeleteNote(id: string) {
    const res = await fetch(`/api/notes/${id}`, {
      method: "DELETE",
      headers: { "x-user-name": currentUserName, "x-user-role": currentRole },
    });
    if (res.ok) {
      await refreshData();
      showToast("Note deleted");
    }
  }

  async function handleAddUser(payload: {
    name: string;
    email: string;
    role: UserRole;
    permissions: AppPermission[];
    branch: string;
  }) {
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, performedBy: currentUserName, actorRole: currentRole }),
    });
    if (res.ok) {
      await refreshData();
      showToast(`Created user ${payload.name}`);
    } else {
      const err = await res.json();
      showToast(err.error || "Could not create user");
    }
  }

  async function handleToggleUserStatus(user: StaffUser) {
    const res = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: user.status === "Active" ? "Inactive" : "Active",
        performedBy: currentUserName,
        role: currentRole,
      }),
    });
    if (res.ok) await refreshData();
  }

  async function handleDeleteUser(id: string) {
    const res = await fetch(`/api/users/${id}`, {
      method: "DELETE",
      headers: { "x-user-name": currentUserName, "x-user-role": currentRole },
    });
    if (res.ok) {
      await refreshData();
      showToast("User deleted");
    } else {
      const err = await res.json();
      showToast(err.error || "Not allowed");
    }
  }

  async function handleSaveSettings(payload: Omit<PharmacySettings, "id">) {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, performedBy: currentUserName, role: currentRole }),
    });
    if (res.ok) await refreshData();
  }

  async function handleSeedDatabase(): Promise<string> {
    const res = await fetch("/api/seed", { method: "POST" });
    const data = await res.json();
    await refreshData();
    return data.message || data.error || "Done";
  }

  return (
    <div
      className="min-h-screen flex bg-[#F6F8FA]"
      style={{ ["--theme-primary" as string]: primaryHex }}
    >
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-white border-r border-slate-200/80 flex flex-col transition-transform duration-200 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2.5 min-w-0">
            {settings.logoDataUrl ? (
              <img
                src={settings.logoDataUrl}
                alt="Logo"
                className="w-9 h-9 rounded-xl object-contain border border-slate-200 bg-white p-0.5 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-[var(--theme-primary)] text-white flex items-center justify-center shadow-sm shrink-0">
                <Pill className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0">
              <div className="font-bold text-slate-900 text-sm leading-tight truncate">
                {settings.headingText || "Rapid Relief Pharmacy"}
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                {settings.subheadingText || "Inventory System"}
              </div>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-slate-400 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-slate-100 text-slate-900 font-semibold"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 ${
                      active ? "text-[var(--theme-primary)]" : "text-slate-400"
                    }`}
                  />
                  {item.label}
                </span>
                {item.id === "inventory" && alertCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-700">
                    {alertCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100 space-y-2">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Database
                className={`w-3.5 h-3.5 ${
                  source === "mongodb" ? "text-emerald-600" : "text-amber-500"
                }`}
              />
              {source === "mongodb" ? "MongoDB Connected" : "Demo Mode"}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {source === "mongodb" ? "Auto-syncing to Atlas." : "Add MONGODB_URI to sync."}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200/80 px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 max-w-lg">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search medicine, brand, SKU, batch..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setActiveTab("inventory")}
              className="relative p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              title="Alerts"
            >
              <Bell className="w-4 h-4" />
              {alertCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {alertCount}
                </span>
              )}
            </button>

            {allowedPermissions.includes("inventory") && (
              <button
                onClick={() => {
                  setEditingMedicine(null);
                  setMedicineModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--theme-primary)] text-white text-xs font-semibold hover:opacity-90 shadow-sm whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Add Item</span>
              </button>
            )}

            {/* Logged in as Superadmin (with quick role switcher to preview Admin/User views) */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-[var(--theme-primary)] text-white text-xs font-bold flex items-center justify-center">
                {currentRole === "Superadmin" ? "SA" : currentRole === "Admin" ? "AD" : "US"}
              </div>
              <select
                value={currentRole}
                onChange={(e) => setCurrentRole(e.target.value as UserRole)}
                className="text-xs font-semibold text-slate-800 bg-transparent border border-slate-200 rounded-lg px-2 py-1 focus:outline-none"
                title="Current logged-in role"
              >
                <option value="Superadmin">Superadmin</option>
                <option value="Admin">Admin</option>
                <option value="User">User</option>
              </select>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {loading ? (
            <div className="py-20 text-center text-sm text-slate-500">
              Loading Rapid Relief Pharmacy Dashboard...
            </div>
          ) : (
            <>
              {activeTab === "dashboard" && (
                <DashboardTab
                  medicines={medicines}
                  purchases={purchases}
                  sales={sales}
                  notes={notes}
                  warningDays={warningDays}
                  widgets={settings.dashboardWidgets || seedSettings.dashboardWidgets}
                  onNavigate={(tab) => setActiveTab(tab as AppPermission)}
                />
              )}
              {activeTab === "inventory" && (
                <InventoryTab
                  medicines={medicines}
                  warningDays={warningDays}
                  searchQuery={searchQuery}
                  canEdit={currentRole !== "User" || true}
                  onAdd={() => {
                    setEditingMedicine(null);
                    setMedicineModalOpen(true);
                  }}
                  onEdit={(med) => {
                    setEditingMedicine(med);
                    setMedicineModalOpen(true);
                  }}
                  onAdjustStock={handleAdjustStock}
                  onDelete={handleDeleteMedicine}
                />
              )}
              {activeTab === "purchasing" && (
                <PurchasingTab
                  purchases={purchases}
                  onAddPurchase={handleAddPurchase}
                  onDeletePurchase={handleDeletePurchase}
                />
              )}
              {activeTab === "selling" && (
                <SellingTab
                  medicines={medicines}
                  sales={sales}
                  onAddSale={handleAddSale}
                  onPromptAddToInventory={(prefill) => {
                    setEditingMedicine(null);
                    setPrefillMedicine(prefill);
                    setMedicineModalOpen(true);
                  }}
                />
              )}
              {activeTab === "revenue" && <RevenueTab purchases={purchases} sales={sales} />}
              {activeTab === "notes" && (
                <NotesTab
                  notes={notes}
                  users={users}
                  onCreateNote={handleCreateNote}
                  onUpdateNote={handleUpdateNote}
                  onDeleteNote={handleDeleteNote}
                />
              )}
              {activeTab === "users" && (
                <UsersTab
                  users={users}
                  currentRole={currentRole}
                  onAddUser={handleAddUser}
                  onToggleStatus={handleToggleUserStatus}
                  onDeleteUser={handleDeleteUser}
                />
              )}
              {activeTab === "settings" && (
                <SettingsTab
                  settings={settings}
                  dataSource={source}
                  mongoConfigured={mongoConfigured}
                  onSaveSettings={handleSaveSettings}
                  onSeedDatabase={handleSeedDatabase}
                />
              )}
              {activeTab === "logs" && currentRole === "Superadmin" && <LogsTab logs={logs} />}
            </>
          )}
        </main>
      </div>

      <MedicineModal
        open={medicineModalOpen}
        onClose={() => {
          setMedicineModalOpen(false);
          setEditingMedicine(null);
          setPrefillMedicine(null);
        }}
        onSave={handleSaveMedicine}
        initial={editingMedicine}
        prefill={prefillMedicine}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
