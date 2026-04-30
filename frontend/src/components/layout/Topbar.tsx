import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import {
  Menu, Bell, Sun, Moon, Monitor, LogOut, User as UserIcon,
  ChevronDown, MapPin,
} from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { useTheme } from "@/contexts/ThemeContext"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Badge } from "@/components/ui/badge"
import { getInitials } from "@/lib/utils"
import { getSocket } from "@/lib/socket"
import LanguageSwitcher from "@/components/LanguageSwitcher"
import { useTranslation } from "react-i18next"
import type { Alert, User } from "@/types"

function stationScopeLabel(stationId: User["stationId"] | undefined): string | null {
  if (!stationId || typeof stationId === "string") return null
  const s = stationId
  if (s.stationCode && s.name) return `${s.stationCode} · ${s.name}`
  return s.stationCode || s.name || null
}

interface TopbarProps {
  onMenuClick: () => void
}

export default function Topbar({ onMenuClick }: TopbarProps) {
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const [notifications, setNotifications] = useState<Alert[]>([])

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return

    const handleAlert = (alert: Alert) => {
      setNotifications((prev) => [alert, ...prev].slice(0, 20))
    }

    socket.on("alert:new", handleAlert)
    socket.on("alert:critical", handleAlert)

    return () => {
      socket.off("alert:new", handleAlert)
      socket.off("alert:critical", handleAlert)
    }
  }, [])

  const handleLogout = async () => {
    await logout()
    navigate("/login", { replace: true })
  }

  const unreadCount = notifications.filter((n) => n.status === "active").length
  const stationLabel = stationScopeLabel(user?.stationId)

  return (
    <header className="h-16 border-b border-border/50 bg-card/80 backdrop-blur-xl flex items-center justify-between px-4 lg:px-6 shrink-0 sticky top-0 z-30 shadow-sm">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="lg:hidden hover:bg-accent" onClick={onMenuClick}>
          <Menu className="w-5 h-5" />
        </Button>
        <Badge variant="outline" className="hidden sm:inline-flex capitalize text-[10px] font-semibold tracking-wide bg-primary/5 border-primary/20">
          {user?.role}
        </Badge>
        {stationLabel && (
          <Badge
            variant="secondary"
            className="hidden md:inline-flex items-center gap-1 max-w-[220px] text-[10px] font-medium border-border/60"
            title={stationLabel}
          >
            <MapPin className="w-3 h-3 shrink-0 opacity-70" />
            <span className="truncate">{stationLabel}</span>
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-2">
        {/* Language Switcher */}
        <LanguageSwitcher variant="outline" />

        {/* Theme Toggle */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="relative h-9 w-9">
              <Sun className="w-4 h-4 rotate-0 scale-100 transition-transform dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute w-4 h-4 rotate-90 scale-0 transition-transform dark:rotate-0 dark:scale-100" />
              <span className="sr-only">Toggle theme</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{t("common.toggleTheme")}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => setTheme("light")} className="cursor-pointer">
              <Sun className="w-4 h-4 mr-2" /> Light
              {theme === "light" && <span className="ml-auto text-primary">&#10003;</span>}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setTheme("dark")} className="cursor-pointer">
              <Moon className="w-4 h-4 mr-2" /> Dark
              {theme === "dark" && <span className="ml-auto text-primary">&#10003;</span>}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => setTheme("system")} className="cursor-pointer">
              <Monitor className="w-4 h-4 mr-2" /> System
              {theme === "system" && <span className="ml-auto text-primary">&#10003;</span>}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Notifications */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative">
              <Bell className="w-5 h-5" />
              <AnimatePresence>
                {unreadCount > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center"
                  >
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </motion.span>
                )}
              </AnimatePresence>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel className="flex items-center justify-between">
              {t("alerts.title")}
              {unreadCount > 0 && (
                <Badge variant="secondary" className="text-xs">{unreadCount}</Badge>
              )}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {notifications.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">
                {t("alerts.noAlerts")}
              </div>
            ) : (
              notifications.slice(0, 5).map((n) => (
                <DropdownMenuItem
                  key={n._id}
                  className="flex-col items-start gap-1 cursor-pointer"
                  onClick={() => navigate(`/alerts/${n._id}`)}
                >
                  <div className="flex items-center gap-2">
                    <Badge variant={n.priority === "high" ? "destructive" : n.priority === "medium" ? "warning" : "secondary"} className="text-[10px]">
                      {n.priority}
                    </Badge>
                    <span className="font-medium text-sm truncate">{n.title}</span>
                  </div>
                  <span className="text-xs text-muted-foreground line-clamp-1">{n.message}</span>
                </DropdownMenuItem>
              ))
            )}
            {notifications.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="justify-center text-primary font-medium" onClick={() => navigate("/alerts")}>
                  {t("alerts.allAlerts")}
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="gap-2 pl-2 pr-3">
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-primary/15 text-primary text-xs font-bold">
                  {getInitials(user?.fullName || "U")}
                </AvatarFallback>
              </Avatar>
              <div className="hidden md:flex flex-col items-start">
                <span className="text-sm font-medium leading-none">{user?.fullName}</span>
                <span className="text-[11px] text-muted-foreground capitalize">{user?.role}</span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground hidden md:block" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span>{user?.fullName}</span>
                <span className="text-xs text-muted-foreground font-normal">{user?.badgeNumber}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate("/profile")}>
              <UserIcon className="w-4 h-4 mr-2" /> {t("nav.profile")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
              <LogOut className="w-4 h-4 mr-2" /> {t("nav.logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
