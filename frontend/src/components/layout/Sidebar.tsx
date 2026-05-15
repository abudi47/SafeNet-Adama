import { useState } from "react"
import { NavLink, useLocation } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import {
  Shield, LayoutDashboard, FileText, Search, Bell, MapPin,
  Users, Building2, Fingerprint, UserCircle, BarChart3,
  Scroll, Radio, ChevronLeft, ChevronRight, X, Flame, Target,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useAuth } from "@/contexts/AuthContext"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Separator } from "@/components/ui/separator"
import { useTranslation } from "react-i18next"

interface NavItem {
  labelKey: string
  path: string
  icon: React.ElementType
  roles?: string[]
}

interface NavSection {
  titleKey: string
  items: NavItem[]
}

const navSections: NavSection[] = [
  {
    titleKey: "overview",
    items: [
      { labelKey: "nav.dashboard", path: "/dashboard", icon: LayoutDashboard },
      { labelKey: "nav.actions", path: "/actions", icon: Target },
      { labelKey: "nav.commanderAssignments", path: "/commander/assignments", icon: Users, roles: ["commander", "admin"] },
    ],
  },
  {
    titleKey: "operations",
    items: [
      { labelKey: "nav.cases", path: "/cases", icon: FileText },
      { labelKey: "nav.evidence", path: "/evidence", icon: Search, roles: ["admin", "commander", "cso", "investigator", "officer"] },
      { labelKey: "nav.alerts", path: "/alerts", icon: Bell },
      { labelKey: "nav.patrols", path: "/patrols", icon: MapPin, roles: ["admin", "commander", "officer"] },
    ],
  },
  {
    titleKey: "records",
    items: [
      { labelKey: "nav.criminalRecords", path: "/criminal-records", icon: Fingerprint, roles: ["admin", "commander", "investigator", "officer"] },
      { labelKey: "nav.persons", path: "/persons", icon: UserCircle, roles: ["admin", "commander", "investigator", "officer"] },
    ],
  },
  {
    titleKey: "analytics",
    items: [
      { labelKey: "nav.hotspots", path: "/hotspots", icon: Flame, roles: ["admin", "commander", "cso"] },
      { labelKey: "nav.reports", path: "/reports", icon: BarChart3, roles: ["admin", "commander"] },
    ],
  },
  {
    titleKey: "administration",
    items: [
      { labelKey: "nav.users", path: "/users", icon: Users, roles: ["admin", "commander"] },
      { labelKey: "nav.stations", path: "/stations", icon: Building2, roles: ["admin", "commander"] },
      { labelKey: "nav.auditLogs", path: "/audit-logs", icon: Scroll, roles: ["admin", "commander"] },
    ],
  },
]


interface SidebarProps {
  isOpen: boolean
  isCollapsed: boolean
  onToggleCollapse: () => void
  onClose: () => void
}

export default function Sidebar({ isOpen, isCollapsed, onToggleCollapse, onClose }: SidebarProps) {
  const { user } = useAuth()
  const location = useLocation()
  const { t } = useTranslation()

  const filteredSections = navSections
    .map((section) => ({
      ...section,
      items: section.items.filter(
        (item) => !item.roles || item.roles.includes(user?.role || "")
      ),
    }))
    .filter((section) => section.items.length > 0)

  const linkClass = (isActive: boolean) =>
    cn(
      "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 relative",
      isActive
        ? "bg-primary/10 text-primary shadow-sm border border-primary/20"
        : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
    )

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className={cn("flex items-center gap-3 px-4 h-16 shrink-0 border-b border-sidebar-border/50", isCollapsed && "justify-center px-2")}>
        <div className="relative isolate shrink-0 rounded-lg bg-sidebar-accent/40 ring-1 ring-sidebar-border/50 shadow-sm">
          <img
            src="/logo.png"
            alt="SafeNet"
            width={36}
            height={38}
            decoding="async"
            className="relative z-10 block h-9 w-9 rounded-lg object-contain"
          />
        </div>
        {!isCollapsed && (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-lg font-bold text-sidebar-foreground tracking-tight bg-gradient-to-r from-sidebar-foreground to-sidebar-primary bg-clip-text text-transparent"
          >
            SafeNet
          </motion.span>
        )}
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 py-4">
        <nav className="space-y-6 px-3">
          {filteredSections.map((section) => (
            <div key={section.titleKey}>
              {!isCollapsed && (
                <p className="text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted mb-3 px-3">
                  {t(`nav.sections.${section.titleKey}`)}
                </p>
              )}
              <div className="space-y-1">
                {section.items.map((item) => {
                  const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + "/")
                  const Icon = item.icon
                  const label = t(item.labelKey)

                  if (isCollapsed) {
                    return (
                      <TooltipProvider key={item.path} delayDuration={0}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <NavLink to={item.path} onClick={onClose} className={linkClass(isActive)}>
                              <Icon className="w-5 h-5 shrink-0" />
                            </NavLink>
                          </TooltipTrigger>
                          <TooltipContent side="right" className="font-medium">
                            {label}
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    )
                  }

                  return (
                    <NavLink key={item.path} to={item.path} onClick={onClose} className={linkClass(isActive)}>
                      <Icon className="w-5 h-5 shrink-0" />
                      <span className="flex-1">{label}</span>
                      {isActive && (
                        <motion.div
                          className="w-1.5 h-1.5 rounded-full bg-primary"
                          layoutId="sidebar-dot"
                          transition={{ type: "spring" as const, stiffness: 350, damping: 30 }}
                        />
                      )}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>
      </ScrollArea>

      {/* User Info + Collapse */}
      <div className="hidden lg:block px-3 py-3 border-t border-sidebar-border/50 space-y-2 bg-sidebar-background/50">
        {!isCollapsed && user && (
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-sidebar-accent/50">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center shrink-0 border border-primary/20">
              <span className="text-xs font-bold text-primary">
                {user.fullName?.charAt(0) ?? "U"}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-sidebar-foreground truncate">{user.fullName}</p>
              <p className="text-[10px] text-sidebar-muted capitalize">{user.role}</p>
            </div>
          </div>
        )}
        <button
          onClick={onToggleCollapse}
          className="flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl text-sm text-sidebar-muted hover:text-sidebar-foreground hover:bg-sidebar-accent transition-all duration-200"
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <><ChevronLeft className="w-4 h-4" /><span className="flex-1 text-left">Collapse</span></>}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-40 lg:hidden"
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            className="fixed top-0 left-0 bottom-0 w-[280px] bg-sidebar-background border-r border-sidebar-border z-50 lg:hidden"
          >
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1 rounded-md text-sidebar-muted hover:text-sidebar-foreground"
            >
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col bg-sidebar-background border-r border-sidebar-border/50 shrink-0 transition-all duration-300 relative shadow-lg",
          isCollapsed ? "w-[68px]" : "w-[260px]"
        )}
      >
        {sidebarContent}
      </aside>
    </>
  )
}
