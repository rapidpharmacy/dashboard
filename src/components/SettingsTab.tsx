"use client";

import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Database,
  Download,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import {
  DataSource,
  PharmacySettings,
  ThemeColorKey,
  UploadedTemplate,
} from "@/lib/types";

interface SettingsTabProps {
  settings: PharmacySettings;
  dataSource: DataSource;
  mongoConfigured: boolean;
  onSaveSettings: (payload: Omit<PharmacySettings, "id">) => Promise<void>;
  onSeedDatabase: () => Promise<string>;
}

const THEME_OPTIONS: { key: ThemeColorKey; label: string; hex: string }[] = [
  { key: "teal", label: "Medical Teal", hex: "#0D9488" },
  { key: "blue", label: "Clinical Blue", hex: "#2563EB" },
  { key: "emerald", label: "Pharmacy Emerald", hex: "#059669" },
  { key: "indigo", label: "Modern Indigo", hex: "#4F46E5" },
  { key: "rose", label: "Crimson Rose", hex: "#E11D48" },
  { key: "slate", label: "Executive Slate", hex: "#334155" },
];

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

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_000_000) {
      setNotice("Please upload a logo smaller than 1 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({ ...prev, logoDataUrl: String(reader.result || "") }));
    };
    reader.readAsDataURL(file);
  }

  function handleTemplateUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setNotice("Template file must be under 1.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const next: UploadedTemplate = {
        name: file.name,
        size: file.size,
        mimeType: file.type || "application/octet-stream",
        dataUrl: String(reader.result || ""),
        uploadedAt: new Date().toISOString(),
      };
      setForm((prev) => ({ ...prev, templates: [next, ...(prev.templates || [])] }));
    };
    reader.readAsDataURL(file);
  }

  function moveWidget(idx: number, dir: -1 | 1) {
    const list = [...form.dashboardWidgets];
    const target = idx + dir;
    if (target < 0 || target >= list.length) return;
    const temp = list[idx];
    list[idx] = list[target];
    list[target] = temp;
    setForm({ ...form, dashboardWidgets: list });
  }

  function toggleWidget(idx: number) {
    const list = form.dashboardWidgets.map((w, i) =>
      i === idx ? { ...w, visible: !w.visible } : w
    );
    setForm({ ...form, dashboardWidgets: list });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice("");
    try {
      const { id: _id, ...rest } = form;
      await onSaveSettings(rest);
      setNotice("Settings saved and applied across Rapid Relief Pharmacy!");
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
        <h2 className="text-xl font-bold text-slate-900">Settings & Dashboard Customization</h2>
        <p className="text-xs text-slate-500">
          Visible to Admin & Superadmin only — customize logo, heading text, theme color, dashboard layout, and templates
        </p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Database Status */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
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
              Database:{" "}
              {dataSource === "mongodb" ? (
                <span className="text-emerald-600">Connected to MongoDB Atlas</span>
              ) : (
                <span className="text-amber-600">Demo Mode</span>
              )}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {mongoConfigured
                ? "All changes persist straight into MongoDB Atlas."
                : "Set MONGODB_URI in Vercel to persist changes."}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSeed}
          disabled={seeding}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${seeding ? "animate-spin" : ""}`} />
          {seeding ? "Seeding..." : dataSource === "mongodb" ? "Seed Sample Data" : "Reset Demo Data"}
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Branding & Heading */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-semibold text-slate-900">Branding, Logo & Theme Color</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Dashboard Heading Text</label>
              <input
                value={form.headingText}
                onChange={(e) => setForm({ ...form, headingText: e.target.value, pharmacyName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Subheading Text</label>
              <input
                value={form.subheadingText}
                onChange={(e) => setForm({ ...form, subheadingText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-2">Dashboard Logo</label>
              <div className="flex flex-wrap items-center gap-4">
                {form.logoDataUrl ? (
                  <img
                    src={form.logoDataUrl}
                    alt="Logo preview"
                    className="w-14 h-14 rounded-xl object-contain border border-slate-200 bg-white p-1"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-xl bg-slate-100 border border-dashed border-slate-300 flex items-center justify-center text-[10px] text-slate-400">
                    No Logo
                  </div>
                )}
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Upload Logo (PNG/JPG/SVG)
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
                {form.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, logoDataUrl: "" })}
                    className="text-xs text-rose-600 hover:underline"
                  >
                    Remove logo
                  </button>
                )}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-2">Theme Color</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                {THEME_OPTIONS.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setForm({ ...form, themeColor: opt.key })}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      form.themeColor === opt.key
                        ? "border-slate-900 bg-slate-50 ring-2 ring-slate-900/10"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="w-full h-5 rounded-md mb-1.5" style={{ backgroundColor: opt.hex }} />
                    <div className="text-[11px] font-semibold text-slate-800">{opt.label}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Reorganize & Toggle Dashboard Options */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-3">
          <h3 className="text-base font-semibold text-slate-900">Dashboard Layout & Visible Sections</h3>
          <p className="text-xs text-slate-500">
            Tick which options show on the Dashboard and use Up/Down arrows to reorganize their order
          </p>
          <div className="space-y-2">
            {form.dashboardWidgets.map((w, idx) => (
              <div
                key={w.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200"
              >
                <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={w.visible}
                    onChange={() => toggleWidget(idx)}
                    className="rounded border-slate-300 text-teal-600"
                  />
                  {w.label}
                </label>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveWidget(idx, -1)}
                    className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-30"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === form.dashboardWidgets.length - 1}
                    onClick={() => moveWidget(idx, 1)}
                    className="p-1 rounded-lg border border-slate-200 bg-white text-slate-600 disabled:opacity-30"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Templates Upload */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Templates Upload</h3>
              <p className="text-xs text-slate-500">Upload Excel, CSV, PDF, or document templates (max 1.5 MB each)</p>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Upload Template
              <input type="file" onChange={handleTemplateUpload} className="hidden" />
            </label>
          </div>
          {(!form.templates || form.templates.length === 0) ? (
            <p className="text-xs text-slate-400 py-3">No templates uploaded yet.</p>
          ) : (
            <div className="space-y-2">
              {form.templates.map((tpl, idx) => (
                <div
                  key={`${tpl.name}-${idx}`}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-800">{tpl.name}</div>
                    <div className="text-[11px] text-slate-500">{Math.round(tpl.size / 1024)} KB</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={tpl.dataUrl}
                      download={tpl.name}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-teal-700 font-medium hover:bg-teal-50"
                    >
                      <Download className="w-3.5 h-3.5" /> Download
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          templates: prev.templates.filter((_, i) => i !== idx),
                        }))
                      }
                      className="p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pharmacy Info & Alert Thresholds */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-semibold text-slate-900">Pharmacy Details & Alert Thresholds</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Branch Name</label>
              <input
                value={form.branchName}
                onChange={(e) => setForm({ ...form, branchName: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Drug License #</label>
              <input
                value={form.licenseNumber}
                onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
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
          <div className="pt-3 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[var(--theme-primary)] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-60"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving..." : "Save All Settings"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
