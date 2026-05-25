import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export function formatDateTime(date: string | Date) {
  return new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function formatRelativeTime(date: string | Date) {
  const now = new Date()
  const d = new Date(date)
  const diff = now.getTime() - d.getTime()
  const minutes = Math.floor(diff / 60000)
  const hours = Math.floor(diff / 3600000)
  const days = Math.floor(diff / 86400000)

  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes}m ago`
  if (hours < 24) return `${hours}h ago`
  if (days < 7) return `${days}d ago`
  return formatDate(date)
}

/** Resolve relative upload paths (e.g. /uploads/photos/…) to a full URL for <img src>. */
export function resolveMediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  const raw = import.meta.env.VITE_API_URL?.trim().replace(/\/$/, '') ?? ''
  const origin = raw ? raw.replace(/\/api\/?$/, '') : window.location.origin
  return `${origin}${url.startsWith('/') ? url : `/${url}`}`
}

export function getInitials(name: string) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}

export function getStatusColor(status: string) {
  const colors: Record<string, string> = {
    pending: "bg-warning/15 text-warning border-warning/30",
    registered: "bg-info/15 text-info border-info/30",
    assigned: "bg-primary/15 text-primary border-primary/30",
    investigating: "bg-chart-5/15 text-chart-5 border-chart-5/30",
    under_review: "bg-warning/15 text-warning border-warning/30",
    pending_closure: "bg-muted-foreground/15 text-muted-foreground border-muted-foreground/30",
    closed: "bg-success/15 text-success border-success/30",
    rejected: "bg-destructive/15 text-destructive border-destructive/30",
    active: "bg-success/15 text-success border-success/30",
    resolved: "bg-muted-foreground/15 text-muted-foreground border-muted-foreground/30",
    expired: "bg-destructive/15 text-destructive border-destructive/30",
    completed: "bg-success/15 text-success border-success/30",
    collected: "bg-info/15 text-info border-info/30",
    in_storage: "bg-primary/15 text-primary border-primary/30",
    in_analysis: "bg-warning/15 text-warning border-warning/30",
    analyzed: "bg-success/15 text-success border-success/30",
    in_court: "bg-chart-5/15 text-chart-5 border-chart-5/30",
    archived: "bg-muted-foreground/15 text-muted-foreground border-muted-foreground/30",
    disposed: "bg-destructive/15 text-destructive border-destructive/30",
  }
  return colors[status] || "bg-secondary text-secondary-foreground"
}

export function getPriorityColor(priority: string) {
  const colors: Record<string, string> = {
    low: "bg-success/15 text-success border-success/30",
    medium: "bg-warning/15 text-warning border-warning/30",
    high: "bg-destructive/15 text-destructive border-destructive/30",
    critical: "bg-destructive text-destructive-foreground",
  }
  return colors[priority] || "bg-secondary text-secondary-foreground"
}

export function getRiskColor(level: string) {
  const colors: Record<string, string> = {
    low: "text-success",
    medium: "text-warning",
    high: "text-destructive",
    critical: "text-destructive",
  }
  return colors[level] || "text-muted-foreground"
}

export function getRoleColor(role: string) {
  const colors: Record<string, string> = {
    admin: "bg-destructive/15 text-destructive border-destructive/30",
    commander: "bg-primary/15 text-primary border-primary/30",
    investigator: "bg-chart-5/15 text-chart-5 border-chart-5/30",
    cso: "bg-warning/15 text-warning border-warning/30",
    officer: "bg-success/15 text-success border-success/30",
  }
  return colors[role] || "bg-secondary text-secondary-foreground"
}

export function getRoleDot(role: string) {
  const colors: Record<string, string> = {
    admin: "bg-destructive",
    commander: "bg-primary",
    investigator: "bg-chart-5",
    cso: "bg-warning",
    officer: "bg-success",
  }
  return colors[role] || "bg-muted-foreground"
}

export function getEvidenceTypeColor(type: string) {
  const colors: Record<string, string> = {
    physical: "bg-warning/15 text-warning border-warning/30",
    digital: "bg-info/15 text-info border-info/30",
    document: "bg-success/15 text-success border-success/30",
    forensic: "bg-chart-5/15 text-chart-5 border-chart-5/30",
    testimony: "bg-primary/15 text-primary border-primary/30",
  }
  return colors[type] || "bg-secondary text-secondary-foreground"
}

export function getAlertTypeColor(type: string) {
  const colors: Record<string, string> = {
    emergency: "bg-destructive/15 text-destructive border-destructive/30",
    critical: "bg-destructive/15 text-destructive border-destructive/30",
    warning: "bg-warning/15 text-warning border-warning/30",
    missing_person: "bg-info/15 text-info border-info/30",
    bolo: "bg-chart-5/15 text-chart-5 border-chart-5/30",
    broadcast: "bg-primary/15 text-primary border-primary/30",
    info: "bg-info/15 text-info border-info/30",
  }
  return colors[type] || "bg-secondary text-secondary-foreground"
}

export function getWantedColor(status: string) {
  const colors: Record<string, string> = {
    clear: "bg-success/15 text-success border-success/30",
    wanted: "bg-destructive/15 text-destructive border-destructive/30",
    missing: "bg-warning/15 text-warning border-warning/30",
  }
  return colors[status] || "bg-secondary text-secondary-foreground"
}

export const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--info)",
  "var(--primary)",
  "var(--success)",
]
