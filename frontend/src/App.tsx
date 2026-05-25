import { Suspense, lazy } from "react"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider, useAuth } from "@/contexts/AuthContext"
import { ThemeProvider } from "@/contexts/ThemeContext"
import { Toaster } from "@/components/ui/toaster"
import { Spinner } from "@/components/ui/spinner"

/* ── Lazy-loaded pages for code splitting ── */
const DashboardLayout = lazy(() => import("@/components/layout/DashboardLayout"))
const LandingPage = lazy(() => import("@/pages/landing/LandingPage"))
const LoginPage = lazy(() => import("@/pages/auth/LoginPage"))
const ForgotPasswordPage = lazy(() => import("@/pages/auth/ForgotPasswordPage"))
const ResetPasswordPage = lazy(() => import("@/pages/auth/ResetPasswordPage"))
const ReportCrimePage = lazy(() => import("@/pages/public/ReportCrimePage"))
const WantedPersonsPage = lazy(() => import("@/pages/public/WantedPersonsPage"))
const WantedPersonDetailPage = lazy(() => import("@/pages/public/WantedPersonDetailPage"))
const MissingPersonsPage = lazy(() => import("@/pages/public/MissingPersonsPage"))
const MissingPersonDetailPage = lazy(() => import("@/pages/public/MissingPersonDetailPage"))
const SafetyMapPage = lazy(() => import("@/pages/public/SafetyMapPage"))

const DashboardPage = lazy(() => import("@/pages/dashboard/DashboardPage"))
const CommanderDashboard = lazy(() => import("@/pages/commander/CommanderDashboard"))
const ActionsPage = lazy(() => import("@/pages/actions/ActionsPage"))
const CasesPage = lazy(() => import("@/pages/cases/CasesPage"))
const CaseDetailPage = lazy(() => import("@/pages/cases/CaseDetailPage"))
const CaseCreatePage = lazy(() => import("@/pages/cases/CaseCreatePage"))
const EvidencePage = lazy(() => import("@/pages/evidence/EvidencePage"))
const EvidenceDetailPage = lazy(() => import("@/pages/evidence/EvidenceDetailPage"))
const AlertsPage = lazy(() => import("@/pages/alerts/AlertsPage"))
const AlertDetailPage = lazy(() => import("@/pages/alerts/AlertDetailPage"))
const PatrolsPage = lazy(() => import("@/pages/patrols/PatrolsPage"))
const UsersPage = lazy(() => import("@/pages/users/UsersPage"))
const StationsPage = lazy(() => import("@/pages/stations/StationsPage"))
const CriminalRecordsPage = lazy(() => import("@/pages/criminal-records/CriminalRecordsPage"))
const CriminalRecordDetailPage = lazy(() => import("@/pages/criminal-records/CriminalRecordDetailPage"))
const PersonsPage = lazy(() => import("@/pages/persons/PersonsPage"))
const ReportsPage = lazy(() => import("@/pages/reports/ReportsPage"))
const HotspotsPage = lazy(() => import("@/pages/hotspots/HotspotsPage"))
const AuditLogsPage = lazy(() => import("@/pages/audit-logs/AuditLogsPage"))
const ProfilePage = lazy(() => import("@/pages/profile/ProfilePage"))

function PageLoader() {
  return (
    <div className="flex h-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <Spinner size="xl" />
        <p className="text-sm text-muted-foreground animate-pulse">Loading...</p>
      </div>
    </div>
  )
}

function InlineLoader() {
  return (
    <div className="flex flex-1 items-center justify-center py-20">
      <div className="flex flex-col items-center gap-3">
        <Spinner size="lg" />
        <p className="text-xs text-muted-foreground">Loading page...</p>
      </div>
    </div>
  )
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <PageLoader />
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

function RoleRoute({ children, allowed }: { children: React.ReactNode; allowed: string[] }) {
  const { user } = useAuth()
  if (!user || !allowed.includes(user.role)) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <PageLoader />
  if (isAuthenticated) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<Suspense fallback={<PageLoader />}><LandingPage /></Suspense>} />
      <Route path="/report" element={<Suspense fallback={<PageLoader />}><ReportCrimePage /></Suspense>} />
      <Route path="/wanted" element={<Suspense fallback={<PageLoader />}><WantedPersonsPage /></Suspense>} />
      <Route path="/wanted/:id" element={<Suspense fallback={<PageLoader />}><WantedPersonDetailPage /></Suspense>} />
      <Route path="/missing" element={<Suspense fallback={<PageLoader />}><MissingPersonsPage /></Suspense>} />
      <Route path="/missing/:id" element={<Suspense fallback={<PageLoader />}><MissingPersonDetailPage /></Suspense>} />
      <Route path="/safety" element={<Suspense fallback={<PageLoader />}><SafetyMapPage /></Suspense>} />
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Suspense fallback={<PageLoader />}><LoginPage /></Suspense>
          </PublicRoute>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <PublicRoute>
            <Suspense fallback={<PageLoader />}><ForgotPasswordPage /></Suspense>
          </PublicRoute>
        }
      />
      <Route
        path="/reset-password/:token"
        element={
          <PublicRoute>
            <Suspense fallback={<PageLoader />}><ResetPasswordPage /></Suspense>
          </PublicRoute>
        }
      />

      {/* Protected dashboard */}
      <Route
        element={
          <ProtectedRoute>
            <Suspense fallback={<PageLoader />}><DashboardLayout /></Suspense>
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Suspense fallback={<InlineLoader />}><DashboardPage /></Suspense>} />
        <Route path="/actions" element={<Suspense fallback={<InlineLoader />}><ActionsPage /></Suspense>} />
        <Route 
          path="/commander/assignments" 
          element={
            <RoleRoute allowed={["commander", "admin"]}>
              <Suspense fallback={<InlineLoader />}><CommanderDashboard /></Suspense>
            </RoleRoute>
          } 
        />
        <Route path="/cases" element={<Suspense fallback={<InlineLoader />}><CasesPage /></Suspense>} />
        <Route path="/cases/new" element={<RoleRoute allowed={["admin","commander","cso","investigator"]}><Suspense fallback={<InlineLoader />}><CaseCreatePage /></Suspense></RoleRoute>} />
        <Route path="/cases/:id" element={<Suspense fallback={<InlineLoader />}><CaseDetailPage /></Suspense>} />
        <Route path="/evidence" element={<RoleRoute allowed={["admin","commander","cso","investigator","officer"]}><Suspense fallback={<InlineLoader />}><EvidencePage /></Suspense></RoleRoute>} />
        <Route path="/evidence/:id" element={<RoleRoute allowed={["admin","commander","cso","investigator","officer"]}><Suspense fallback={<InlineLoader />}><EvidenceDetailPage /></Suspense></RoleRoute>} />
        <Route path="/alerts" element={<Suspense fallback={<InlineLoader />}><AlertsPage /></Suspense>} />
        <Route path="/alerts/:id" element={<Suspense fallback={<InlineLoader />}><AlertDetailPage /></Suspense>} />
        <Route path="/patrols" element={<RoleRoute allowed={["admin","commander","officer"]}><Suspense fallback={<InlineLoader />}><PatrolsPage /></Suspense></RoleRoute>} />
        <Route path="/users" element={<RoleRoute allowed={["admin","commander"]}><Suspense fallback={<InlineLoader />}><UsersPage /></Suspense></RoleRoute>} />
        <Route path="/stations" element={<RoleRoute allowed={["admin","commander","cso"]}><Suspense fallback={<InlineLoader />}><StationsPage /></Suspense></RoleRoute>} />
        <Route path="/criminal-records" element={<RoleRoute allowed={["admin","commander","cso","investigator","officer"]}><Suspense fallback={<InlineLoader />}><CriminalRecordsPage /></Suspense></RoleRoute>} />
        <Route path="/criminal-records/:id" element={<RoleRoute allowed={["admin","commander","cso","investigator","officer"]}><Suspense fallback={<InlineLoader />}><CriminalRecordDetailPage /></Suspense></RoleRoute>} />
        <Route path="/persons" element={<RoleRoute allowed={["admin","commander","cso","investigator","officer"]}><Suspense fallback={<InlineLoader />}><PersonsPage /></Suspense></RoleRoute>} />
        <Route path="/reports" element={<RoleRoute allowed={["admin","commander","cso"]}><Suspense fallback={<InlineLoader />}><ReportsPage /></Suspense></RoleRoute>} />
        <Route path="/hotspots" element={<RoleRoute allowed={["admin","commander","cso"]}><Suspense fallback={<InlineLoader />}><HotspotsPage /></Suspense></RoleRoute>} />
        <Route path="/audit-logs" element={<RoleRoute allowed={["admin","commander"]}><Suspense fallback={<InlineLoader />}><AuditLogsPage /></Suspense></RoleRoute>} />
        <Route path="/profile" element={<Suspense fallback={<InlineLoader />}><ProfilePage /></Suspense>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <AppRoutes />
          <Toaster />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}
