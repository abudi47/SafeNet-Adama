// components/layout/Header.tsx
import { useState, useEffect } from "react"
import { Link, useNavigate, useLocation } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { motion, AnimatePresence } from "framer-motion"
import type { LucideIcon } from "lucide-react"
import {
    Shield, Search, Menu, X, ChevronDown, Globe, Sun, Moon,
    Building2, Bell, LogIn, AlertCircle, FileText
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useTheme } from "@/contexts/ThemeContext"
import LanguageSwitcher from "@/components/LanguageSwitcher"

interface HeaderProps {
    onTrackClick?: () => void
}

export function Header({ onTrackClick }: HeaderProps) {
    const [isScrolled, setIsScrolled] = useState(false)
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
    const [activeDropdown, setActiveDropdown] = useState<string | null>(null)
    const { resolvedTheme, setTheme } = useTheme()
    const { t } = useTranslation()
    const navigate = useNavigate()
    const location = useLocation()

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 10)
        window.addEventListener("scroll", handleScroll)
        return () => window.removeEventListener("scroll", handleScroll)
    }, [])

    type NavChild = { label: string; href: string; icon?: LucideIcon }
    const navItems: { key: string; label: string; children: NavChild[] }[] = [
        {
            key: "services",
            label: t("navigation.services"),
            children: [
                { icon: FileText, label: t("navigation.caseTracking"), href: "/track" },
                { icon: AlertCircle, label: t("navigation.reportCrime"), href: "/report" },
                { icon: Search, label: t("navigation.wanted"), href: "/wanted" },
                { icon: Bell, label: t("navigation.missing"), href: "/missing" },
            ]
        },
        {
            key: "about",
            label: t("navigation.about"),
            children: [
                { icon: Building2, label: t("navigation.ourMission"), href: "/about/mission" },
                { icon: Shield, label: t("navigation.leadership"), href: "/about/leadership" },
                { icon: Globe, label: t("navigation.locations"), href: "/about/locations" },
            ]
        },
        {
            key: "resources",
            label: t("navigation.resources"),
            children: [
                { label: t("navigation.safetyTips"), href: "/resources/safety" },
                { label: t("navigation.statistics"), href: "/resources/stats" },
                { label: t("navigation.faq"), href: "/resources/faq" },
                { label: t("navigation.contact"), href: "/contact" },
            ]
        },
    ]

    return (
        <header
            className={cn(
                "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
                isScrolled
                    ? "bg-background/95 backdrop-blur-xl border-b border-primary/10 shadow-sm"
                    : "bg-transparent"
            )}
        >
            {/* Top Bar - Government Official */}
            <div className="bg-primary/5 border-b border-primary/10 hidden lg:block">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center justify-between h-10 text-xs">
                        <div className="flex items-center gap-6">
                            <span className="flex items-center gap-1.5 text-muted-foreground">
                                <Shield className="w-3.5 h-3.5 text-primary" />
                                {t("header.officialGovernment")}
                            </span>
                            <span className="flex items-center gap-1.5 text-muted-foreground">
                                <Globe className="w-3.5 h-3.5" />
                                {t("header.ethiopianFederalPolice")}
                            </span>
                        </div>
                        <div className="flex items-center gap-4">
                            <Link to="/accessibility" className="hover:text-primary transition-colors">
                                {t("header.accessibility")}
                            </Link>
                            <Link to="/sitemap" className="hover:text-primary transition-colors">
                                {t("header.sitemap")}
                            </Link>
                            <LanguageSwitcher variant="ghost" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Main Navigation */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16 lg:h-20">
                    {/* Logo */}
                    <Link to="/" className="flex items-center gap-3 group">
                        <div className="relative">
                            <div className="absolute inset-0 bg-primary/20 rounded-lg blur-lg group-hover:bg-primary/30 transition-all duration-500" />
                            <div className="relative w-10 h-10 lg:w-12 lg:h-12 bg-gradient-to-br from-primary to-primary/80 rounded-lg flex items-center justify-center shadow-lg shadow-primary/20">
                                <Shield className="w-6 h-6 lg:w-7 lg:h-7 text-white" />
                            </div>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-lg lg:text-xl font-bold tracking-tight bg-gradient-to-r from-foreground to-primary bg-clip-text text-transparent">
                                SAFENET
                            </span>
                            <span className="text-[10px] lg:text-xs font-medium text-muted-foreground tracking-wider">
                                UPIIS • ETHIOPIA
                            </span>
                        </div>
                    </Link>

                    {/* Desktop Navigation */}
                    <nav className="hidden lg:flex items-center gap-1">
                        <Link
                            to="/"
                            className={cn(
                                "px-4 py-2 text-sm font-medium rounded-lg transition-all duration-300",
                                location.pathname === "/"
                                    ? "bg-primary/10 text-primary"
                                    : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                            )}
                        >
                            {t("navigation.home")}
                        </Link>

                        {navItems.map((item) => (
                            <div
                                key={item.key}
                                className="relative"
                                onMouseEnter={() => setActiveDropdown(item.key)}
                                onMouseLeave={() => setActiveDropdown(null)}
                            >
                                <button
                                    className={cn(
                                        "px-4 py-2 text-sm font-medium rounded-lg transition-all duration-300 flex items-center gap-1",
                                        activeDropdown === item.key && "bg-muted/50 text-foreground"
                                    )}
                                >
                                    {item.label}
                                    <ChevronDown className={cn(
                                        "w-4 h-4 transition-transform duration-300",
                                        activeDropdown === item.key && "rotate-180"
                                    )} />
                                </button>

                                <AnimatePresence>
                                    {activeDropdown === item.key && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 10 }}
                                            transition={{ duration: 0.2 }}
                                            className="absolute top-full left-0 mt-2 w-64 bg-background border border-border rounded-xl shadow-xl overflow-hidden"
                                        >
                                            {item.children?.map((child) => {
                                                const ChildIcon = child.icon
                                                return (
                                                <Link
                                                    key={child.href}
                                                    to={child.href}
                                                    className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors group"
                                                >
                                                    {ChildIcon ? (
                                                        <ChildIcon className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />
                                                    ) : null}
                                                    <span className="text-sm">{child.label}</span>
                                                </Link>
                                                )
                                            })}
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        ))}
                    </nav>

                    {/* Right Actions */}
                    <div className="flex items-center gap-2">
                        {/* Theme Toggle */}
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 lg:h-10 lg:w-10 rounded-full"
                            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                        >
                            <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
                            <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
                        </Button>

                        {/* Track Case Button */}
                        <Button
                            variant="outline"
                            size="sm"
                            className="hidden sm:flex items-center gap-2 rounded-full border-primary/20 hover:border-primary/40"
                            onClick={onTrackClick}
                        >
                            <Search className="w-4 h-4" />
                            <span className="hidden lg:inline">{t("header.trackCase")}</span>
                        </Button>

                        {/* Officer Portal */}
                        <Button
                            size="sm"
                            className="hidden sm:flex items-center gap-2 rounded-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary shadow-lg shadow-primary/20"
                            onClick={() => navigate("/login")}
                        >
                            <LogIn className="w-4 h-4 shrink-0 text-red-500" aria-hidden />
                            <span className="hidden lg:inline">{t("header.officerPortal")}</span>
                        </Button>

                        {/* Mobile Menu Button */}
                        <Button
                            variant="ghost"
                            size="icon"
                            className="lg:hidden h-9 w-9"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        >
                            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                        </Button>
                    </div>
                </div>
            </div>

            {/* Mobile Menu */}
            <AnimatePresence>
                {mobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="lg:hidden border-t border-border bg-background/95 backdrop-blur-xl"
                    >
                        <div className="px-4 py-4 space-y-1 max-h-[calc(100vh-4rem)] overflow-y-auto">
                            <Link
                                to="/"
                                className="block px-4 py-3 rounded-lg text-sm font-medium hover:bg-muted transition-colors"
                                onClick={() => setMobileMenuOpen(false)}
                            >
                                {t("navigation.home")}
                            </Link>

                            {navItems.map((item) => (
                                <div key={item.key} className="space-y-1">
                                    <div className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        {item.label}
                                    </div>
                                    {item.children?.map((child) => {
                                        const ChildIcon = child.icon
                                        return (
                                        <Link
                                            key={child.href}
                                            to={child.href}
                                            className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm hover:bg-muted transition-colors"
                                            onClick={() => setMobileMenuOpen(false)}
                                        >
                                            {ChildIcon ? <ChildIcon className="w-4 h-4 text-primary" /> : null}
                                            {child.label}
                                        </Link>
                                        )
                                    })}
                                </div>
                            ))}

                            <div className="pt-4 space-y-2">
                                <Button
                                    variant="outline"
                                    className="w-full justify-start gap-3"
                                    onClick={() => {
                                        setMobileMenuOpen(false)
                                        onTrackClick?.()
                                    }}
                                >
                                    <Search className="w-4 h-4" />
                                    {t("header.trackCase")}
                                </Button>
                                <Button
                                    className="w-full justify-start gap-3"
                                    onClick={() => {
                                        setMobileMenuOpen(false)
                                        navigate("/login")
                                    }}
                                >
                                    <LogIn className="w-4 h-4 shrink-0 text-red-500" aria-hidden />
                                    {t("header.officerPortal")}
                                </Button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </header>
    )
}