"use client";

import { useCallback, useEffect, useState } from "react";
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
  ShoppingCart,
  Store,
  Users,
  X,
} from "lucide-react";
import {
  DashboardPayload,
  DataSource,
  Medicine,
  POStatus,
  PharmacySettings,
  PurchaseOrder,
  Sale,
  StaffUser,
  UserRole,
} from "@/lib/types";
import { getMedicineStatus } from "@/lib/format";
import { seedSettings } from "@/lib/seed-data";
import DashboardTab from "./DashboardTab";
import InventoryTab from "./InventoryTab";
import PurchasingTab from "./PurchasingTab";
import SalesTab from "./SalesTab";
import ReportsTab from "./ReportsTab";
import UsersTab from "./UsersTab";
import SettingsTab from "./SettingsTab";
import MedicineModal from "./MedicineModal";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "inventory", label: "Inventory", icon: Boxes },
  { id: "purchasing", label: "Purchasing", icon: ShoppingCart },
  { id: "sales", label: "Sales", icon: Store },
  { id: "reports", label: "Reports", icon: BarChart3 },
  { id: "users", label: "Users", icon: Users },
  { id: "settings", label: "Settings", icon: Settings },
] as const;

export default function PharmacyApp() {
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<DataSource>("demo");
  const [mongoConfigured, setMongoConfigured] = useState(false);

  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [settings, setSettings] = useState<PharmacySettings>(seedSettings);

  const [medicineModalOpen, setMedicineModalOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState<Medicine | null>(null);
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
      setMedicines(data.medicines);
      setPurchaseOrders(data.purchaseOrders);
      setSales(data.sales);
      setUsers(data.users);
      setSettings(data.settings);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const warningDays = settings.expiryWarningDays || 30;
  const alertCount = medicines.filter((m) => getMedicineStatus(m, warningDays) !== "In Stock").length;

  async function handleSaveMedicine(data: Omit<Medicine, "id">, existingId?: string) {
    const url = existingId ? `/api/medicines/${existingId}` : "/api/medicines";
    const method = existingId ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      await refreshData();
      showToast(existingId ? `Updated ${data.name}` : `Added ${data.name} to inventory`);
    }
  }

  async function handleAdjustStock(med: Medicine, delta: number) {
    const nextQty = Math.max(0, med.stockQty + delta);
    const res = await fetch(`/api/medicines/${med.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stockQty: nextQty }),
    });
    if (res.ok) {
      await refreshData();
    }
  }

  async function handleDeleteMedicine(id: string) {
    const res = await fetch(`/api/medicines/${id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshData();
      showToast("Medicine removed from inventory");
    }
  }

  async function handleCreatePO(payload: {
    supplier: string;
    itemsSummary: string;
    medicineId: string;
    quantity: number;
    totalAmount: number;
    expectedDate: string;
  }) {
    const res = await fetch("/api/purchasing", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refreshData();
      showToast("Purchase order created");
    }
  }

  async function handleUpdatePOStatus(id: string, status: POStatus) {
    const res = await fetch(`/api/purchasing/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await refreshData();
      showToast(status === "Received" ? "Stock received and inventory updated!" : `PO marked as ${status}`);
    }
  }

  async function handleQuickReorder(med: Medicine) {
    await handleCreatePO({
      supplier: med.supplier || "Getz Pharma",
      medicineId: med.id,
      itemsSummary: `${med.name} × 50 ${med.unit}`,
      quantity: 50,
      totalAmount: 50 * med.unitPrice,
      expectedDate: new Date(Date.now() + 3 * 86400000).toISOString().split("T")[0],
    });
    setActiveTab("purchasing");
  }

  async function handleCompleteSale(payload: {
    customerName: string;
    paymentMethod: "Cash" | "Card" | "JazzCash / EasyPaisa";
    items: { medicineId: string; name: string; quantity: number; unitPrice: number }[];
  }) {
    const res = await fetch("/api/sales", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refreshData();
      showToast("Sale completed & inventory deducted");
    }
  }

  async function handleAddUser(payload: { name: string; email: string; role: UserRole; branch: string }) {
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refreshData();
      showToast(`Added ${payload.name}`);
    }
  }

  async function handleToggleUserStatus(user: StaffUser) {
    const nextStatus = user.status === "Active" ? "Inactive" : "Active";
    const res = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      await refreshData();
      showToast(`${user.name} marked ${nextStatus}`);
    }
  }

  async function handleDeleteUser(id: string) {
    const res = await fetch(`/api/users/${id}`, { method: "DELETE" });
    if (res.ok) {
      await refreshData();
      showToast("Staff member removed");
    }
  }

  async function handleSaveSettings(payload: Omit<PharmacySettings, "id">) {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      await refreshData();
    }
  }

  async function handleSeedDatabase(): Promise<string> {
    const res = await fetch("/api/seed", { method: "POST" });
    const data = await res.json();
    await refreshData();
    return data.message || data.error || "Done";
  }

  return (
    <div className="min-h-screen flex bg-[#F6F8FA]">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-64 bg-white border-r border-slate-200/80 flex flex-col transition-transform duration-200 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-sm">
              <Pill className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-slate-900 text-sm leading-tight">{settings.pharmacyName}</div>
              <div className="text-[11px] text-slate-500">Inventory System</div>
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
          {NAV_ITEMS.map((item) => {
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
                    ? "bg-teal-50 text-teal-700"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${active ? "text-teal-600" : "text-slate-400"}`} />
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

        <div className="p-3 border-t border-slate-100">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Database className={`w-3.5 h-3.5 ${source === "mongodb" ? "text-emerald-600" : "text-amber-500"}`} />
              {source === "mongodb" ? "MongoDB Connected" : "Demo Mode"}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {source === "mongodb"
                ? "Changes saved to Atlas."
                : "Connect MONGODB_URI in Settings."}
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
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
                placeholder="Search medicine, SKU, batch #, or supplier..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700">
              <span>{settings.branchName}</span>
            </div>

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

            <button
              onClick={() => {
                setEditingMedicine(null);
                setMedicineModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 shadow-sm whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Medicine</span>
            </button>

            <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-teal-600 text-white text-xs font-bold flex items-center justify-center">
                AK
              </div>
              <div className="hidden xl:block">
                <div className="text-xs font-semibold text-slate-900 leading-tight">Dr. Ayesha Khan</div>
                <div className="text-[11px] text-slate-500">Admin</div>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">
          {loading ? (
            <div className="py-20 text-center text-sm text-slate-500">Loading Rapid Relief Pharmacy Dashboard...</div>
          ) : (
            <>
              {activeTab === "dashboard" && (
                <DashboardTab
                  medicines={medicines}
                  purchaseOrders={purchaseOrders}
                  warningDays={warningDays}
                  searchQuery={searchQuery}
                  onNavigate={setActiveTab}
                  onOpenReorder={handleQuickReorder}
                />
              )}
              {activeTab === "inventory" && (
                <InventoryTab
                  medicines={medicines}
                  warningDays={warningDays}
                  searchQuery={searchQuery}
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
                  purchaseOrders={purchaseOrders}
                  medicines={medicines}
                  onCreatePO={handleCreatePO}
                  onUpdatePOStatus={handleUpdatePOStatus}
                />
              )}
              {activeTab === "sales" && (
                <SalesTab
                  medicines={medicines}
                  sales={sales}
                  onCompleteSale={handleCompleteSale}
                />
              )}
              {activeTab === "reports" && (
                <ReportsTab
                  medicines={medicines}
                  purchaseOrders={purchaseOrders}
                  sales={sales}
                  warningDays={warningDays}
                />
              )}
              {activeTab === "users" && (
                <UsersTab
                  users={users}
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
            </>
          )}
        </main>
      </div>

      {/* Add/Edit Medicine Modal */}
      <MedicineModal
        open={medicineModalOpen}
        onClose={() => {
          setMedicineModalOpen(false);
          setEditingMedicine(null);
        }}
        onSave={handleSaveMedicine}
        initial={editingMedicine}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
