"use client";

import { FileSpreadsheet, FileText } from "lucide-react";

interface ExportButtonsProps {
  onExcel: () => void;
  onPDF: () => void;
}

export default function ExportButtons({ onExcel, onPDF }: ExportButtonsProps) {
  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={onExcel}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 hover:border-emerald-200 transition shadow-sm"
      >
        <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
      </button>
      <button
        type="button"
        onClick={onPDF}
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-rose-700 hover:bg-rose-50 hover:border-rose-200 transition shadow-sm"
      >
        <FileText className="w-3.5 h-3.5" /> PDF
      </button>
    </div>
  );
}
