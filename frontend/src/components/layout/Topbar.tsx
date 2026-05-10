import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { motion, AnimatePresence } from "framer-motion"
import {
  Menu, Sun, Moon, Monitor, LogOut, User as UserIcon,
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
import LanguageSwitcher from "@/components/LanguageSwitcher"
import NotificationBell from "@/components/layout/NotificationBell"
import { useTranslation } from "react-i18next"
import type { User } from "@/types"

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

  const handleLogout = async () => {
    await logout()
    navigate("/login", { replace: true })
  }

  const stationLabel = stationScopeLabel(user?.stationId)

  return (
    <header className="z-30 flex h-16 shrink-0 items-center justify-between border-b border-border/50 bg-gradient-to-r from-primary/10 via-blue-500/10 to-primary/5 px-4 shadow-sm backdrop-blur-md dark:bg-card/80 lg:px-6">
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

        {/* Notifications - Action Center */}
        <NotificationBell />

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
