import { connectToDatabase, isMongoConfigured } from "./mongodb";
import { AuditLogModel } from "./models";
import { getDemoStore } from "./demo-store";
import { AuditLog } from "./types";

export async function recordAuditLog(entry: Omit<AuditLog, "id" | "createdAt">) {
  const payload = {
    action: entry.action,
    module: entry.module,
    details: entry.details,
    performedBy: entry.performedBy || "Superadmin",
    role: entry.role || "Superadmin",
    createdAt: new Date(),
  };

  if (isMongoConfigured()) {
    try {
      await connectToDatabase();
      await AuditLogModel.create(payload);
      return;
    } catch (err) {
      console.error("Failed to write audit log to MongoDB:", err);
    }
  }

  const store = getDemoStore();
  store.logs.unshift({
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    ...payload,
    createdAt: payload.createdAt.toISOString(),
  });
  // Keep only last 30 days in demo store as well
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  store.logs = store.logs.filter((l) => new Date(l.createdAt).getTime() >= cutoff);
}
