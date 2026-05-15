import React, { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Search, ArrowRight, Sun, Moon } from "lucide-react";
import { Button } from "@/components/ui/button";
import LanguageSwitcher from "../LanguageSwitcher";

interface NavbarProps {
    scrollTo?: (sectionId: string) => void;
    toggleTheme: () => void;
    t: (key: string) => string;
}

const Navbar: React.FC<NavbarProps> = ({ scrollTo, toggleTheme, t }) => {
    const handleScrollTo = (sectionId: string) => {
        if (scrollTo) {
            scrollTo(sectionId);
        }
    };
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    /** Scroll only after the mobile drawer finishes closing — otherwise layout/height exit wipes scroll on phones. */
    const [scrollAfterMenuClose, setScrollAfterMenuClose] = useState<string | null>(null);
    const navigate = useNavigate();

    const location = useLocation();

    const flushScrollAfterMenuClose = () => {
        if (scrollAfterMenuClose && scrollTo) {
            scrollTo(scrollAfterMenuClose);
            setScrollAfterMenuClose(null);
        }
    };

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-primary/10 via-blue-500/10 to-primary/5 dark:bg-background/95 backdrop-blur-md border-b border-border">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <Link to="/" className="flex items-center gap-2.5 group">
                        <div className="relative isolate shrink-0 rounded-lg bg-muted/40 ring-1 ring-border/60 shadow-sm transition-colors group-hover:bg-muted/60">
                            <img
                                src="/logo.png"
                                alt="SafeNet"
                                width={36}
                                height={38}
                                decoding="async"
                                className="relative z-10 block h-9 w-9 rounded-lg object-contain"
                            />
                        </div>
                        <span className="text-lg font-bold tracking-tight bg-gradient-to-r from-foreground to-primary bg-clip-text text-transparent">
                            SafeNet
                        </span>
                    </Link>

                    <div className="hidden md:flex items-center gap-1">

                        {location.pathname === "/" && scrollTo ? ["features", "services", "about", "contact"].map((item) => (
                            <button
                                key={item}
                                onClick={() => handleScrollTo(item)}
                                className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-all duration-300 rounded-lg hover:bg-muted/50 relative group"
                            >
                                {t(`landing.${item}`)}
                                <span className="absolute bottom-0 left-1/2 w-0 h-0.5 bg-primary transition-all duration-300 group-hover:w-1/2 group-hover:left-1/4" />
                                <span className="absolute bottom-0 right-1/2 w-0 h-0.5 bg-primary transition-all duration-300 group-hover:w-1/2 group-hover:right-1/4" />
                            </button>
                        )) : (
                            <button
                                onClick={() => navigate('/')}
                                className="px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-all duration-300 rounded-lg hover:bg-muted/50 relative group"
                            >
                                Home
                                <span className="absolute bottom-0 left-1/2 w-0 h-0.5 bg-primary transition-all duration-300 group-hover:w-1/2 group-hover:left-1/4" />
                                <span className="absolute bottom-0 right-1/2 w-0 h-0.5 bg-primary transition-all duration-300 group-hover:w-1/2 group-hover:right-1/4" />
                            </button>
                        )}
                        <Link
                            to="/wanted"
                            className="px-3 py-2 text-sm font-medium text-destructive hover:text-destructive/80 transition-all duration-300 rounded-lg hover:bg-destructive/5 relative group"
                        >
                            {t("landing.wanted")}
                            <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-destructive transition-all duration-300 group-hover:w-full" />
                        </Link>
                        <Link
                            to="/missing"
                            className="px-3 py-2 text-sm font-medium text-warning hover:text-warning/80 transition-all duration-300 rounded-lg hover:bg-warning/5 relative group"
                        >
                            {t("landing.missing")}
                        </Link>
                        <Link
                            to="/safety"
                            className="px-3 py-2 text-sm font-medium text-primary hover:text-primary/80 transition-all duration-300 rounded-lg hover:bg-primary/5 relative group"
                        >
                            {t("landing.safetyInfo")}
                        </Link>
                    </div>

                    <div className="hidden md:flex items-center gap-3">
                        <LanguageSwitcher />
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 relative rounded-full"
                            onClick={toggleTheme}
                        >
                            <Sun className="h-4 w-4 rotate-0 scale-100 transition-all duration-500 dark:-rotate-90 dark:scale-0" />
                            <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all duration-500 dark:rotate-0 dark:scale-100" />
                        </Button>
                        {scrollTo && (
                            <Button
                                variant="outline"
                                size="sm"
                                className="rounded-full"
                                onClick={() => handleScrollTo("track")}
                            >
                                <Search className="w-3.5 h-3.5 mr-1.5" />
                                {t("landing.trackCase")}
                            </Button>
                        )}
                        <Button
                            size="sm"
                            className="rounded-full bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary shadow-lg shadow-primary/20"
                            onClick={() => navigate("/login")}
                        >
                            {t("auth.officerLogin")} <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                        </Button>
                    </div>

                    <button
                        className="md:hidden p-2 rounded-lg hover:bg-muted transition-all duration-300 text-foreground"
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                    >
                        {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                    </button>
                </div>
            </div>

            <AnimatePresence onExitComplete={flushScrollAfterMenuClose}>
                {mobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.22, ease: "easeInOut" }}
                        className="md:hidden border-t border-border/50 bg-gradient-to-r from-primary/10 via-blue-500/10 to-primary/5 dark:bg-background/95 backdrop-blur-xl"
                    >
                        <div className="px-4 py-4 space-y-1">
                            {scrollTo && location.pathname === "/" && ["features", "services", "about", "contact"].map((item) => (
                                <button
                                    type="button"
                                    key={item}
                                    onClick={() => {
                                        setScrollAfterMenuClose(item);
                                        setMobileMenuOpen(false);
                                    }}
                                    className="block w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-muted transition-colors"
                                >
                                    {t(`landing.${item}`)}
                                </button>
                            ))}
                            <Link
                                to="/wanted"
                                onClick={() => setMobileMenuOpen(false)}
                                className="block w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium text-destructive hover:bg-destructive/5 transition-colors"
                            >
                                {t("landing.wantedPersons")}
                            </Link>
                            <Link
                                to="/missing"
                                onClick={() => setMobileMenuOpen(false)}
                                className="block w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium text-warning hover:bg-warning/5 transition-colors"
                            >
                                {t("landing.missingPersons")}
                            </Link>
                            <Link
                                to="/safety"
                                onClick={() => setMobileMenuOpen(false)}
                                className="block w-full text-left px-4 py-2.5 rounded-lg text-sm font-medium text-primary hover:bg-primary/5 transition-colors"
                            >
                                {t("landing.safetyInfo")}
                            </Link>
                            <div className="pt-3 flex gap-2">
                                <LanguageSwitcher />
                                <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-9 w-9 shrink-0"
                                    onClick={toggleTheme}
                                >
                                    <Sun className="h-4 w-4 rotate-0 scale-100 dark:-rotate-90 dark:scale-0" />
                                    <Moon className="absolute h-4 w-4 rotate-90 scale-0 dark:rotate-0 dark:scale-100" />
                                </Button>
                                {scrollTo && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="flex-1"
                                        onClick={() => {
                                            setScrollAfterMenuClose("track");
                                            setMobileMenuOpen(false);
                                        }}
                                    >
                                        {t("landing.trackCase")}
                                    </Button>
                                )}
                                <Button
                                    size="sm"
                                    className="flex-1"
                                    onClick={() => navigate("/login")}
                                >
                                    {t("auth.officerLogin")}
                                </Button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </nav>
    );
};

export default Navbar;