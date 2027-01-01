"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Bell, CheckSquare, FileText, Plus, Trash2 } from "lucide-react";
import { NoteItem, NoteType, PriorityLevel, StaffUser, TaskStatus } from "@/lib/types";
import { formatShortDate, isOverdue } from "@/lib/format";
import { exportToExcel, exportToPDF } from "@/lib/export";
import ExportButtons from "./ExportButtons";

interface NotesTabProps {
  notes: NoteItem[];
  users: StaffUser[];
  onCreateNote: (payload: {
    title: string;
    content: string;
    type: NoteType;
    priority: PriorityLevel;
    status: TaskStatus;
    dueDate: string;
    allocatedTo: string;
    sharedWith: string[];
    checklist: { text: string; done: boolean }[];
  }) => Promise<void>;
  onUpdateNote: (id: string, updates: Partial<NoteItem>) => Promise<void>;
  onDeleteNote: (id: string) => Promise<void>;
}

export default function NotesTab({
  notes,
  users,
  onCreateNote,
  onUpdateNote,
  onDeleteNote,
}: NotesTabProps) {
  const [type, setType] = useState<NoteType>("To Do");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [priority, setPriority] = useState<PriorityLevel>("Medium");
  const [dueDate, setDueDate] = useState(new Date(Date.now() + 2 * 86400000).toISOString().split("T")[0]);
  const [allocatedTo, setAllocatedTo] = useState(users[0]?.name || "Superadmin");
  const [checklistText, setChecklistText] = useState("");
  const [saving, setSaving] = useState(false);

  const [filterType, setFilterType] = useState("All");

  const filtered = useMemo(() => {
    return notes.filter((n) => {
      if (filterType === "Overdue") return isOverdue(n.dueDate, n.status);
      if (filterType !== "All" && n.type !== filterType) return false;
      return true;
    });
  }, [notes, filterType]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const checklist = checklistText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((text) => ({ text, done: false }));

      await onCreateNote({
        title: title.trim(),
        content: content.trim(),
        type,
        priority,
        status: "Pending",
        dueDate,
        allocatedTo,
        sharedWith: ["All Users"],
        checklist,
      });
      setTitle("");
      setContent("");
      setChecklistText("");
    } finally {
      setSaving(false);
    }
  }

  async function toggleChecklist(note: NoteItem, index: number) {
    const nextList = note.checklist.map((item, idx) =>
      idx === index ? { ...item, done: !item.done } : item
    );
    await onUpdateNote(note.id, { checklist: nextList });
  }

  const headers = ["Type", "Title", "Priority", "Status", "Allocated To", "Due Date", "Overdue", "Details"];
  const exportRows = filtered.map((n) => [
    n.type,
    n.title,
    n.priority,
    n.status,
    n.allocatedTo || "—",
    n.dueDate || "—",
    isOverdue(n.dueDate, n.status) ? "YES" : "No",
    n.content,
  ]);

  const priorityBadge: Record<PriorityLevel, string> = {
    Low: "bg-slate-100 text-slate-600",
    Medium: "bg-sky-50 text-sky-700",
    High: "bg-amber-50 text-amber-700",
    Urgent: "bg-rose-50 text-rose-700",
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Notes, Reminders & To Do List</h2>
          <p className="text-xs text-slate-500">
            Shared with all users — anyone can update status, checklists, and track overdue tasks
          </p>
        </div>
        <ExportButtons
          onExcel={() => exportToExcel("rapid-relief-notes-tasks", "Notes & Tasks", headers, exportRows)}
          onPDF={() => exportToPDF("Notes, Reminders & To Do List", headers, exportRows)}
        />
      </div>

      {/* Create Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4"
      >
        <h3 className="text-sm font-semibold text-slate-900">Create Shared Note / Reminder / To Do</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Format</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as NoteType)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white"
            >
              <option value="Note">Note</option>
              <option value="Reminder">Reminder</option>
              <option value="To Do">To Do List</option>
            </select>
          </div>
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Call GSK Pakistan for restock"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as PriorityLevel)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Allocated To</label>
            <select
              value={allocatedTo}
              onChange={(e) => setAllocatedTo(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs bg-white"
            >
              {users.map((u) => (
                <option key={u.id} value={u.name}>
                  {u.name} ({u.role})
                </option>
              ))}
              <option value="All Users">All Users</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notes / Details</label>
            <input
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Shared instructions or details..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              To-Do Checklist (one item per line)
            </label>
            <textarea
              rows={2}
              value={checklistText}
              onChange={(e) => setChecklistText(e.target.value)}
              placeholder={"Check shelf A\nCall distributor"}
              className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--theme-primary)] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving ? "Sharing..." : `Share ${type}`}
          </button>
        </div>
      </form>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {["All", "Reminder", "To Do", "Note", "Overdue"].map((f) => (
          <button
            key={f}
            onClick={() => setFilterType(f)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition border ${
              filterType === f
                ? "bg-[var(--theme-primary)] text-white border-transparent"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((n) => {
          const overdue = isOverdue(n.dueDate, n.status);
          const Icon = n.type === "Reminder" ? Bell : n.type === "To Do" ? CheckSquare : FileText;
          return (
            <div
              key={n.id}
              className={`bg-white rounded-2xl border p-5 shadow-sm flex flex-col gap-3 ${
                overdue ? "border-rose-300 bg-rose-50/20" : "border-slate-200/80"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 text-[var(--theme-primary)] shrink-0" />
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {n.type}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${priorityBadge[n.priority]}`}>
                    {n.priority}
                  </span>
                  <button
                    onClick={() => onDeleteNote(n.id)}
                    className="p-1 text-slate-400 hover:text-rose-600"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-sm text-slate-900">{n.title}</h4>
                {n.content && <p className="text-xs text-slate-600 mt-1">{n.content}</p>}
              </div>

              {n.checklist && n.checklist.length > 0 && (
                <div className="space-y-1.5 bg-slate-50 rounded-xl p-3 border border-slate-100">
                  {n.checklist.map((item, idx) => (
                    <label key={idx} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => toggleChecklist(n, idx)}
                        className="rounded border-slate-300 text-teal-600"
                      />
                      <span className={item.done ? "line-through text-slate-400" : ""}>{item.text}</span>
                    </label>
                  ))}
                </div>
              )}

              {overdue && (
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-rose-700 bg-rose-100 px-2.5 py-1 rounded-lg w-fit">
                  <AlertTriangle className="w-3.5 h-3.5" /> Overdue Task
                </div>
              )}

              <div className="mt-auto pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <div>
                  <div>Assigned: <strong className="text-slate-700">{n.allocatedTo || "All Users"}</strong></div>
                  <div>Due: {formatShortDate(n.dueDate)}</div>
                </div>
                <select
                  value={n.status}
                  onChange={(e) => onUpdateNote(n.id, { status: e.target.value as TaskStatus })}
                  className="rounded-lg border border-slate-200 px-2 py-1 text-xs bg-white font-medium text-slate-700"
                >
                  <option value="Pending">Pending</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Completed">Completed</option>
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
