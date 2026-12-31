"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Database, RefreshCw, Save } from "lucide-react";
import { DataSource, PharmacySettings } from "@/lib/types";

interface SettingsTabProps {
  settings: PharmacySettings;
  dataSource: DataSource;
  mongoConfigured: boolean;
  onSaveSettings: (payload: Omit<PharmacySettings, "id">) => Promise<void>;
  onSeedDatabase: () => Promise<string>;
}

export default function SettingsTab({
  settings,
  dataSource,
  mongoConfigured,
  onSaveSettings,
  onSeedDatabase,
}: SettingsTabProps) {
  const [form, setForm] = useState(settings);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      await onSaveSettings({
        pharmacyName: form.pharmacyName,
        branchName: form.branchName,
        licenseNumber: form.licenseNumber,
        phone: form.phone,
        address: form.address,
        currency: form.currency,
        lowStockThreshold: Number(form.lowStockThreshold) || 30,
        expiryWarningDays: Number(form.expiryWarningDays) || 30,
      });
      setNotice("Settings saved successfully.");
    } finally {
      setSaving(false);
    }
  }

  async function handleSeed() {
    setSeeding(true);
    setNotice("");
    try {
      const msg = await onSeedDatabase();
      setNotice(msg);
    } finally {
      setSeeding(false);
    }
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Settings & Integrations</h2>
        <p className="text-xs text-slate-500">Configure pharmacy profile, alert thresholds, and MongoDB Atlas status</p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Database Status Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`p-2.5 rounded-xl ${
                dataSource === "mongodb" ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
              }`}
            >
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Database Status:{" "}
                {dataSource === "mongodb" ? (
                  <span className="text-emerald-600">Connected to MongoDB Atlas</span>
                ) : (
                  <span className="text-amber-600">Demo Mode (Local Memory)</span>
                )}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xl">
                {mongoConfigured
                  ? "Your MONGODB_URI environment variable is detected. All changes are persisted straight to MongoDB Atlas."
                  : "Add MONGODB_URI to your Vercel Environment Variables (and .env.local for local dev) to persist every change straight into MongoDB Atlas."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-200 hover:text-teal-700 text-xs font-semibold text-slate-700 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${seeding ? "animate-spin" : ""}`} />
            {seeding ? "Seeding..." : dataSource === "mongodb" ? "Seed Sample Data" : "Reset Demo Data"}
          </button>
        </div>

        <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50">
            <div className="font-semibold text-slate-800">GitHub Repo</div>
            <div className="text-slate-500 mt-0.5 truncate">rapidpharmacy/dashboard</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50">
            <div className="font-semibold text-slate-800">Hosting</div>
            <div className="text-slate-500 mt-0.5">Vercel (Auto-deploy on push)</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50">
            <div className="font-semibold text-slate-800">Currency</div>
            <div className="text-slate-500 mt-0.5">Pakistani Rupees (PKR / Rs.)</div>
          </div>
        </div>
      </div>

      {/* Pharmacy Profile Form */}
      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
        <h3 className="text-base font-semibold text-slate-900">Pharmacy Profile</h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Pharmacy Name</label>
            <input
              value={form.pharmacyName}
              onChange={(e) => setForm({ ...form, pharmacyName: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Branch Name</label>
            <input
              value={form.branchName}
              onChange={(e) => setForm({ ...form, branchName: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Drug License Number</label>
            <input
              value={form.licenseNumber}
              onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
            <input
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Currency</label>
            <input
              value={form.currency}
              onChange={(e) => setForm({ ...form, currency: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-slate-50"
              readOnly
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Low Stock Threshold</label>
              <input
                type="number"
                min={1}
                value={form.lowStockThreshold}
                onChange={(e) => setForm({ ...form, lowStockThreshold: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Expiry Alert (days)</label>
              <input
                type="number"
                min={1}
                value={form.expiryWarningDays}
                onChange={(e) => setForm({ ...form, expiryWarningDays: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
