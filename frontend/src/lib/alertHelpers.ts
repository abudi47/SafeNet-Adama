import type { Alert } from "@/types"

/** API list + socket events may omit empty arrays; avoid runtime crashes in UI. */
export function normalizeAlert(raw: Partial<Alert> & { _id: string }): Alert {
  return {
    _id: raw._id,
    type: (raw.type ?? "crime") as Alert["type"],
    priority: (raw.priority ?? "medium") as Alert["priority"],
    title: raw.title ?? "",
    message: raw.message ?? "",
    status: (raw.status ?? "active") as Alert["status"],
    createdBy: raw.createdBy ?? "",
    recipientIds: raw.recipientIds ?? [],
    acknowledgedBy: Array.isArray(raw.acknowledgedBy) ? raw.acknowledgedBy : [],
    caseId: raw.caseId,
    location: raw.location,
    expiresAt: raw.expiresAt,
    createdAt: raw.createdAt ?? new Date().toISOString(),
  }
}

export function normalizeAlerts(items: unknown[]): Alert[] {
  if (!Array.isArray(items)) return []
  return items
    .filter((a): a is Partial<Alert> & { _id: string } => Boolean(a && typeof a === "object" && "_id" in a))
    .map(normalizeAlert)
}
