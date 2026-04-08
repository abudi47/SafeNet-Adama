import { useState } from "react"
import { useTranslation } from "react-i18next"
import { motion } from "framer-motion"
import {
  UserCog,
  Shield,
  Lock,
  Sun,
  Moon,
  Monitor,
  Loader2,
  Mail,
  Phone,
  MapPin,
  Hash,
  Clock,
  CheckCircle2,
  Camera,
} from "lucide-react"
import { authAPI } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { useTheme } from "@/contexts/ThemeContext"
import { useToast } from "@/components/ui/use-toast"
import { cn, getInitials, getRoleColor } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import type { User, Station } from "@/types"

const STATUS_COLORS: Record<string, string> = {
  active: "bg-success/15 text-success border-success/30",
  suspended: "bg-destructive/15 text-destructive border-destructive/30",
  inactive: "bg-destructive/15 text-destructive border-destructive/30",
  on_leave: "bg-warning/15 text-warning border-warning/30",
}

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
}

const item = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 260, damping: 20 } },
}

type ThemeOption = "light" | "dark" | "system"

const THEME_OPTIONS: { value: ThemeOption; label: string; icon: React.ElementType; description: string }[] = [
  { value: "light", label: "Light", icon: Sun, description: "Light background with dark text" },
  { value: "dark", label: "Dark", icon: Moon, description: "Dark background with light text" },
  { value: "system", label: "System", icon: Monitor, description: "Follow your system preference" },
]

function getStationName(stationId: User["stationId"]): string {
  if (typeof stationId === "object" && stationId !== null) return (stationId as Station).name
  return stationId ?? "Not assigned"
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth()
  const { theme, setTheme } = useTheme()
  const { toast } = useToast()
  const { t } = useTranslation()

  const [currentPassword, setCurrentPassword] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [changingPassword, setChangingPassword] = useState(false)
  const [avatarUrl, setAvatarUrl] = useState<string | null>(user?.avatar || null)
  const [uploadingAvatar, setUploadingAvatar] = useState(false)

  if (!user) return null

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingAvatar(true)
    try {
      const formData = new FormData()
      formData.append('avatar', file)
      const { data } = await authAPI.uploadAvatar(formData)
      const newAvatar = data.data?.avatar || URL.createObjectURL(file)
      setAvatarUrl(newAvatar)
      if (user) updateUser({ ...user, avatar: newAvatar })
      toast({ title: "Avatar updated", variant: "success" })
    } catch {
      toast({ title: "Failed to upload avatar", variant: "destructive" })
    } finally {
      setUploadingAvatar(false)
    }
  }

  async function handleChangePassword() {
    if (!currentPassword || !newPassword) {
      toast({ title: "All password fields are required", variant: "destructive" })
      return
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "New passwords do not match", variant: "destructive" })
      return
    }
    if (newPassword.length < 8) {
      toast({ title: "Password must be at least 8 characters", variant: "destructive" })
      return
    }
    setChangingPassword(true)
    try {
      await authAPI.changePassword(currentPassword, newPassword)
      toast({ title: "Password changed successfully", variant: "success" })
      setCurrentPassword("")
      setNewPassword("")
      setConfirmPassword("")
    } catch {
      toast({ title: "Failed to change password. Check your current password.", variant: "destructive" })
    } finally {
      setChangingPassword(false)
    }
  }

  const infoItems = [
    { icon: Hash, label: "Badge Number", value: user.badgeNumber },
    { icon: Mail, label: "Email", value: user.email },
    { icon: Phone, label: "Phone", value: user.phone ?? "Not provided" },
    { icon: Shield, label: "Rank", value: user.rank ?? "Not specified" },
    { icon: MapPin, label: "Station", value: getStationName(user.stationId) },
    { icon: Clock, label: "Member Since", value: new Date(user.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) },
  ]

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Profile Header */}
      <motion.div variants={item}>
        <Card className="overflow-hidden">
          <div className="h-24 bg-gradient-to-r from-primary/20 via-primary/10 to-transparent" />
          <CardContent className="relative px-6 pb-6">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-end -mt-12">
              <div className="relative group">
                <Avatar className="h-24 w-24 border-4 border-card text-2xl shadow-lg">
                  {avatarUrl ? (
                    <img src={avatarUrl} className="h-full w-full object-cover" />
                  ) : (
                    <AvatarFallback className="bg-primary text-primary-foreground text-xl font-bold">
                      {getInitials(user.fullName)}
                    </AvatarFallback>
                  )}
                </Avatar>
                <label
                  htmlFor="avatar-upload"
                  className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  {uploadingAvatar ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Camera className="h-5 w-5" />
                  )}
                </label>
                <input
                  type="file"
                  id="avatar-upload"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleAvatarUpload}
                />
              </div>
              <div className="flex-1 space-y-1 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight">{user.fullName}</h1>
                  <Badge variant="outline" className={cn("capitalize", getRoleColor(user.role))}>
                    {user.role}
                  </Badge>
                  <Badge variant="outline" className={cn("capitalize", STATUS_COLORS[user.status] ?? "bg-muted text-muted-foreground border-border")}>
                    {user.status}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  {user.badgeNumber} · {user.email} · {getStationName(user.stationId)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Two-column layout */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Personal Information */}
        <motion.div variants={item}>
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <UserCog className="h-5 w-5 text-primary" />
                {t("profile.personalInfo")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1">
              {infoItems.map((infoItem, idx) => {
                const Icon = infoItem.icon
                return (
                  <div key={idx}>
                    <div className="flex items-center gap-3 py-3">
                      <div className="rounded-lg bg-muted p-2">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                      </div>
                      <div className="flex-1">
                        <p className="text-xs text-muted-foreground">{infoItem.label}</p>
                        <p className="text-sm font-medium">{infoItem.value}</p>
                      </div>
                    </div>
                    {idx < infoItems.length - 1 && <Separator />}
                  </div>
                )
              })}
            </CardContent>
          </Card>
        </motion.div>

        {/* Right: Settings */}
        <div className="space-y-6">
          {/* Change Password */}
          <motion.div variants={item}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Lock className="h-5 w-5 text-primary" />
                  {t("profile.changePassword")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">{t("profile.currentPassword")}</Label>
                  <Input
                    id="currentPassword"
                    type="password"
                    placeholder="Enter current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="newPassword">{t("profile.newPassword")}</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">{t("profile.confirmPassword")}</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    placeholder="Confirm new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
                <Button
                  onClick={handleChangePassword}
                  disabled={changingPassword}
                  className="w-full gap-2"
                >
                  {changingPassword ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                  {t("profile.updatePassword")}
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          {/* Theme Preferences */}
          <motion.div variants={item}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sun className="h-5 w-5 text-primary" />
                  Theme Preferences
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-3">
                  {THEME_OPTIONS.map((opt) => {
                    const Icon = opt.icon
                    const isActive = theme === opt.value
                    return (
                      <button
                        key={opt.value}
                        onClick={() => setTheme(opt.value)}
                        className={cn(
                          "relative flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-all hover:bg-muted/50",
                          isActive
                            ? "border-primary bg-primary/5"
                            : "border-border"
                        )}
                      >
                        {isActive && (
                          <CheckCircle2 className="absolute right-2 top-2 h-4 w-4 text-primary" />
                        )}
                        <div className={cn(
                          "rounded-full p-2.5",
                          isActive ? "bg-primary/10" : "bg-muted"
                        )}>
                          <Icon className={cn("h-5 w-5", isActive ? "text-primary" : "text-muted-foreground")} />
                        </div>
                        <span className={cn("text-sm font-medium", isActive && "text-primary")}>
                          {opt.label}
                        </span>
                        <span className="text-[11px] text-muted-foreground text-center leading-tight">
                          {opt.description}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Session Info */}
          <motion.div variants={item}>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Shield className="h-5 w-5 text-primary" />
                  Session Info
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Role</span>
                  <Badge variant="outline" className={cn("capitalize", getRoleColor(user.role))}>
                    {user.role}
                  </Badge>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Station</span>
                  <span className="text-sm font-medium">{getStationName(user.stationId)}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Account Status</span>
                  <Badge variant="outline" className={cn("capitalize", STATUS_COLORS[user.status] ?? "bg-muted text-muted-foreground border-border")}>
                    {user.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </motion.div>
  )
}
