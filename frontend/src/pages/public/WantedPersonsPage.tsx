import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Phone,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Sun,
  Moon,
  Search,
  User,
  Clock,
  MapPin,
  Ruler,
  Activity,
  Eye,
  X,
  Fingerprint,
  FileText,
  LayoutDashboard,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";

// ============================================================================
// Types & Constants
// ============================================================================
import { publicAPI } from "@/lib/api"
import { resolveMediaUrl } from "@/lib/mediaUrl"

interface PhysicalDescription {
  height?: number;
  build?: string;
  hair?: string;
  eyes?: string;
  distinguishingFeatures?: string;
  tattoos?: string[];
  scars?: string[];
}

interface Address {
  city?: string;
  subcity?: string;
  woreda?: string;
  lastKnownLocation?: string;
}

interface WantedPerson {
  _id: string;
  fullName: string;
  photo?: string;
  dateOfBirth?: string;
  address?: Address;
  physicalDescription?: PhysicalDescription;
  createdAt: string;
  wantedFor?: string[];
  rewardAmount?: number;
  caseNumber?: string;
  dangerLevel?: "high" | "medium" | "low";
  lastSeenDate?: string;
  lastSeenLocation?: string;
  status?: string;
}

interface Pagination {
  total: number;
  pages: number;
}

const EMERGENCY_NUMBER = "911";
const ITEMS_PER_PAGE = 12;

// ============================================================================
// Helper Functions
// ============================================================================

const getInitials = (name: string): string => {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

const formatDate = (dateString?: string): string => {
  if (!dateString) return "Unknown";
  try {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }).format(date);
  } catch {
    return "Invalid date";
  }
};

const formatRelativeTime = (dateString?: string): string => {
  if (!dateString) return "";
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor(
      (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays === 0) return "Today";
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    return formatDate(dateString);
  } catch {
    return "";
  }
};

const getDangerColor = (level?: string) => {
  switch (level) {
    case "high":
      return "from-red-600 to-red-500";
    case "medium":
      return "from-orange-500 to-amber-500";
    case "low":
      return "from-yellow-500 to-amber-400";
    default:
      return "from-red-600 to-red-500";
  }
};

const getDangerText = (level?: string) => {
  switch (level) {
    case "high":
      return "EXTREME DANGER";
    case "medium":
      return "HIGH DANGER";
    case "low":
      return "CAUTION";
    default:
      return "WANTED";
  }
};

// ============================================================================
// Skeleton Loader Component
// ============================================================================

const CardSkeleton = () => (
  <div className="animate-pulse">
    <div className="bg-gray-200 dark:bg-gray-800 rounded-2xl overflow-hidden">
      <div className="h-44 bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-800 dark:to-gray-700" />
      <div className="p-5 space-y-3">
        <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded-lg w-3/4" />
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded-lg w-1/2" />
        <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded-lg w-2/3" />
        <div className="flex gap-2 pt-2">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-full w-16" />
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-full w-16" />
        </div>
        <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-xl w-full mt-3" />
      </div>
    </div>
  </div>
);

// ============================================================================
// Wanted Person Card Component
// ============================================================================

const WantedPersonCard = ({ person }: { person: WantedPerson }) => {
  const [imageError, setImageError] = useState(false);
  const photoUrl = resolveMediaUrl(person.photo);
  const dangerText = getDangerText(person.dangerLevel);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -8 }}
      transition={{ duration: 0.3 }}
      className="group"
    >
      <div className="relative bg-white dark:bg-gray-900 rounded-xl shadow-lg overflow-hidden border border-gray-200 dark:border-gray-800 transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
        {/* Image Section */}
        <div className="relative h-48 overflow-hidden bg-gray-100 dark:bg-gray-800">
          {photoUrl && !imageError ? (
            <img
              src={photoUrl}
              alt={person.fullName}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center">
              <div className="w-20 h-20 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                <span className="text-3xl font-bold text-gray-600 dark:text-gray-400">
                  {getInitials(person.fullName)}
                </span>
              </div>
            </div>
          )}

          {/* Danger Badge */}
          <div className="absolute top-3 right-3">
            <div className="bg-red-600 text-white px-2.5 py-1 rounded-md text-xs font-bold shadow-lg">
              {dangerText}
            </div>
          </div>

          {/* Reward Badge */}
          {person.rewardAmount && (
            <div className="absolute bottom-3 left-3">
              <div className="bg-gray-900 text-white px-2.5 py-1 rounded-md text-xs font-bold shadow-lg">
                ${person.rewardAmount.toLocaleString()} REWARD
              </div>
            </div>
          )}
        </div>

        {/* Content Section */}
        <div className="p-5">
          <h3 className="font-bold text-lg text-gray-900 dark:text-white mb-2 line-clamp-1">
            {person.fullName}
          </h3>

          {/* Wanted For */}
          {person.wantedFor && person.wantedFor.length > 0 && (
            <div className="mb-3">
              <div className="flex flex-wrap gap-1.5">
                {person.wantedFor.slice(0, 2).map((charge, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 text-[10px] font-medium"
                  >
                    <AlertTriangle className="w-3 h-3" />
                    {charge}
                  </span>
                ))}
                {person.wantedFor.length > 2 && (
                  <span className="text-[10px] text-gray-500 dark:text-gray-400">
                    +{person.wantedFor.length - 2} more
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Details Grid */}
          <div className="space-y-2 mb-4">
            {person.lastSeenDate && (
              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <Clock className="w-3.5 h-3.5 text-red-500" />
                <span>Last seen: {formatRelativeTime(person.lastSeenDate)}</span>
              </div>
            )}

            {person.lastSeenLocation && (
              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <MapPin className="w-3.5 h-3.5 text-red-500" />
                <span>{person.lastSeenLocation}</span>
              </div>
            )}

            {person.caseNumber && (
              <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <FileText className="w-3.5 h-3.5 text-red-500" />
                <span>Case: {person.caseNumber}</span>
              </div>
            )}
          </div>

          {/* Physical Traits Chips */}
          {person.physicalDescription && (
            <div className="flex flex-wrap gap-1.5 mb-4">
              {person.physicalDescription.height && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-[10px] font-medium text-gray-600 dark:text-gray-300">
                  <Ruler className="w-3 h-3" />
                  {person.physicalDescription.height} cm
                </span>
              )}
              {person.physicalDescription.build && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-[10px] font-medium text-gray-600 dark:text-gray-300 capitalize">
                  <Activity className="w-3 h-3" />
                  {person.physicalDescription.build}
                </span>
              )}
              {person.physicalDescription.hair && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-[10px] font-medium text-gray-600 dark:text-gray-300 capitalize">
                  <User className="w-3 h-3" />
                  {person.physicalDescription.hair}
                </span>
              )}
              {person.physicalDescription.eyes && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-[10px] font-medium text-gray-600 dark:text-gray-300 capitalize">
                  <Eye className="w-3 h-3" />
                  {person.physicalDescription.eyes}
                </span>
              )}
              {person.physicalDescription.tattoos && person.physicalDescription.tattoos.length > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-[10px] font-medium text-gray-600 dark:text-gray-300">
                  <Fingerprint className="w-3 h-3" />
                  Tattoos
                </span>
              )}
            </div>
          )}

          {/* Added Date */}
          <p className="text-[10px] text-gray-400 dark:text-gray-500 mb-3">
            Added {formatRelativeTime(person.createdAt)}
          </p>

          <div className="flex flex-col gap-2">
            <Link
              to={`/wanted/${person._id}`}
              className="flex items-center justify-center gap-2 w-full py-2.5 px-4 border-2 border-red-600 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg text-sm font-semibold transition-all duration-200"
            >
              <Eye className="w-4 h-4" />
              View full profile
            </Link>
            <a
              href={`tel:${EMERGENCY_NUMBER}`}
              className="flex items-center justify-center gap-2 w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold transition-all duration-200"
            >
              <Phone className="w-4 h-4" />
              Report Sighting — {EMERGENCY_NUMBER}
            </a>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

// ============================================================================
// Main Component
// ============================================================================

export default function WantedPersonsPage() {
  const { resolvedTheme, setTheme } = useTheme();
  const { isAuthenticated } = useAuth();
  const { t } = useTranslation();
  const [records, setRecords] = useState<WantedPerson[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({ total: 0, pages: 1 });
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");

  const toggleTheme = () => setTheme(resolvedTheme === "dark" ? "light" : "dark");

  // PERFORMANCE: Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch wanted persons from API
  useEffect(() => {
    const fetchWantedPersons = async () => {
      setLoading(true);
      try {
        const response = await publicAPI.getWanted({
          page,
          limit: ITEMS_PER_PAGE
        });

        const { data, pagination: apiPagination } = response.data;

        setRecords(data || []);
        setPagination({
          total: apiPagination?.total || 0,
          pages: apiPagination?.pages || 1,
        });
      } catch (error) {
        console.error("Failed to fetch wanted persons:", error);
        setRecords([]);
        setPagination({ total: 0, pages: 1 });
      } finally {
        setLoading(false);
      }
    };

    fetchWantedPersons();
  }, [page]);

  // PERFORMANCE: Memoize filtered records
  const filteredRecords = useMemo(() => {
    if (debouncedSearchTerm.trim() === "") {
      return records;
    }
    
    const term = debouncedSearchTerm.toLowerCase();
    return records.filter(
      (person) =>
        person.fullName.toLowerCase().includes(term) ||
        person.lastSeenLocation?.toLowerCase().includes(term) ||
        person.wantedFor?.some(charge => charge.toLowerCase().includes(term))
    );
  }, [debouncedSearchTerm, records]);

  // PERFORMANCE: Memoize statistics
  const statistics = useMemo(() => {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    
    return {
      highDanger: records.filter(p => p.dangerLevel === 'high').length,
      withRewards: records.filter(p => p.rewardAmount).length,
      recentCount: records.filter(p => new Date(p.createdAt) > sevenDaysAgo).length
    };
  }, [records]);

  // Pagination logic
  const paginatedRecords = filteredRecords.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );
  const totalPages = Math.ceil(filteredRecords.length / ITEMS_PER_PAGE);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-red-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-red-950/20">
      {/* Animated Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-red-200/20 dark:bg-red-500/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-orange-200/20 dark:bg-orange-500/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-red-100/10 dark:bg-red-400/5 rounded-full blur-3xl" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-white/80 dark:bg-gray-950/80 border-b border-gray-200/50 dark:border-gray-800/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-600 to-orange-600 flex items-center justify-center shadow-lg">
                <ShieldAlert className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold bg-gradient-to-r from-red-600 to-orange-600 dark:from-red-400 dark:to-orange-400 bg-clip-text text-transparent">
                  Wanted Persons
                </h1>
                <p className="text-xs text-gray-500 dark:text-gray-400 hidden sm:block">
                  DO NOT APPROACH — Report sightings immediately
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  title={t("nav.dashboard")}
                  aria-label={t("nav.dashboard")}
                  className="flex items-center gap-2 rounded-xl border border-red-200/80 bg-white/90 px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm transition-all hover:bg-red-50 dark:border-red-900/50 dark:bg-gray-900/90 dark:text-gray-100 dark:hover:bg-gray-800"
                >
                  <LayoutDashboard className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                  <span className="hidden sm:inline">{t("nav.dashboard")}</span>
                </Link>
              ) : (
                <Link
                  to="/"
                  title={t("common.backToHome")}
                  aria-label={t("common.backToHome")}
                  className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white/90 px-3 py-2 text-sm font-medium text-gray-700 transition-all hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900/90 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  <ChevronLeft className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">{t("common.backToHome")}</span>
                </Link>
              )}
              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="p-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-all duration-300"
                aria-label="Toggle theme"
              >
                {resolvedTheme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              {/* Emergency Button */}
              <a
                href={`tel:${EMERGENCY_NUMBER}`}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold transition-all duration-300 shadow-md hover:shadow-lg animate-pulse"
              >
                <Phone className="w-4 h-4" />
                <span className="hidden sm:inline">Emergency: {EMERGENCY_NUMBER}</span>
                <span className="sm:hidden">{EMERGENCY_NUMBER}</span>
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10"
        >
          <div className="relative rounded-2xl bg-red-50 dark:bg-red-950/20 border-2 border-red-200 dark:border-red-900/50 p-6 sm:p-8 overflow-hidden">
            <div className="relative">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-red-600 flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
                      Wanted by Police
                    </h2>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {pagination.total} active warrants
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="bg-white dark:bg-gray-900 rounded-xl p-5 border border-gray-200 dark:border-gray-800">
                <p className="text-gray-700 dark:text-gray-300 text-sm leading-relaxed">
                  <strong className="text-red-600 dark:text-red-400">⚠️ DO NOT APPROACH</strong> — 
                  These individuals are wanted by law enforcement and should be considered armed and dangerous. 
                  If you have any information about their whereabouts, immediately contact the police at{" "}
                  <a
                    href={`tel:${EMERGENCY_NUMBER}`}
                    className="font-bold text-red-600 dark:text-red-400 underline hover:no-underline"
                  >
                    {EMERGENCY_NUMBER}
                  </a>
                  .
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Statistics Section */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mb-8"
        >
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                Active Warrants
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {pagination.total || 0}
              </p>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                High Danger
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {statistics.highDanger}
              </p>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                With Rewards
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {statistics.withRewards}
              </p>
            </div>

            <div className="bg-white dark:bg-gray-900 rounded-xl p-4 border border-gray-200 dark:border-gray-800">
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-2">
                Recent (7 days)
              </p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">
                {statistics.recentCount}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Search Bar */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-8"
        >
          <div className="relative max-w-md">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, location, or charges..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all duration-300"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {filteredRecords.length > 0 && (
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
              Showing {paginatedRecords.length} of {filteredRecords.length} wanted person{filteredRecords.length !== 1 && "s"}
            </p>
          )}
        </motion.div>

        {/* Content */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : filteredRecords.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-20"
          >
            <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
              <ShieldAlert className="w-12 h-12 text-gray-400 dark:text-gray-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-700 dark:text-gray-300 mb-2">
              No wanted persons found
            </h3>
            <p className="text-gray-500 dark:text-gray-400">
              {searchTerm ? "Try adjusting your search criteria" : "Check back later for updates"}
            </p>
          </motion.div>
        ) : (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              <AnimatePresence>
                {paginatedRecords.map((person) => (
                  <WantedPersonCard key={person._id} person={person} />
                ))}
              </AnimatePresence>
            </motion.div>

            {/* Pagination */}
            {totalPages > 1 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center justify-center gap-3 mt-12"
              >
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-800 transition-all duration-300"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </button>

                <div className="flex items-center gap-2">
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum: number;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (page <= 3) {
                      pageNum = i + 1;
                    } else if (page >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = page - 2 + i;
                    }

                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`w-10 h-10 rounded-xl font-medium transition-all duration-300 ${page === pageNum
                          ? "bg-gradient-to-r from-red-600 to-orange-600 text-white shadow-md"
                          : "bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                          }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                </div>

                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-700 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 dark:hover:bg-gray-800 transition-all duration-300"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </motion.div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-gray-200 dark:border-gray-800 bg-white/50 dark:bg-gray-950/50 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-500" />
              <span>If seen, call emergency services immediately</span>
            </div>
            <div className="flex items-center gap-4">
              <a href="#" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">
                Privacy Policy
              </a>
              <a href="#" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">
                Terms of Use
              </a>
              <a href="#" className="hover:text-red-600 dark:hover:text-red-400 transition-colors">
                Contact
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}