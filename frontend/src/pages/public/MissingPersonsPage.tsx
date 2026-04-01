import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import { motion } from "framer-motion"
import { useTranslation } from "react-i18next"
import {
  ArrowLeft, Phone, Info,
  ChevronLeft, ChevronRight, HeartHandshake,
  Calendar, MapPin,
  Sun, Moon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useTheme } from "@/contexts/ThemeContext"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { getInitials, formatDate } from "@/lib/utils"
import { publicAPI } from "@/lib/api"
import LanguageSwitcher from "@/components/LanguageSwitcher"

const HELPLINE_NUMBER = "911"

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.04 },
  },
}

const cardVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.3 } },
}

export default function MissingPersonsPage() {
  const [records, setRecords] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, pages: 1 })
  const { resolvedTheme, setTheme } = useTheme()
  const { t } = useTranslation()

  useEffect(() => {
    setLoading(true)
    publicAPI
      .getMissing({ page, limit: 12 })
      .then(({ data }) => {
        setRecords(data.data || [])
        setPagination(data.pagination || { total: 0, pages: 1 })
      })
      .catch(() => setRecords([]))
      .finally(() => setLoading(false))
  }, [page])

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b border-border bg-background/80 backdrop-blur-md sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/logo.png" alt="SafeNet" className="w-6 h-6 rounded object-cover" />
            <span className="font-bold text-sm">SafeNet</span>
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Button variant="ghost" size="icon" className="h-8 w-8 relative" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}>
              <Sun className="h-4 w-4 rotate-0 scale-100 transition-transform dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-transform dark:rotate-0 dark:scale-100" />
              <span className="sr-only">Toggle theme</span>
            </Button>
            <Link to="/" className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="w-4 h-4" /> {t("common.backToHome")}
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
          <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              {t("public.missingTitle")}
            </h1>
            <p className="text-muted-foreground mt-1 text-sm sm:text-base max-w-2xl">
              {t("public.missingSubtitle")}
            </p>
            {pagination.total > 0 && (
              <p className="text-xs text-muted-foreground mt-2">
                {pagination.total} missing person{pagination.total !== 1 && "s"}
              </p>
            )}
          </div>

          <Separator className="mb-6" />

          <div className="border-l-2 border-warning pl-4 py-2 mb-8">
            <p className="text-sm text-foreground font-medium flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-warning shrink-0" />
              Have you seen someone on this list?
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              If you have any information about these missing persons, contact the police helpline at{" "}
              <a href={`tel:${HELPLINE_NUMBER}`} className="font-semibold text-warning underline">
                {HELPLINE_NUMBER}
              </a>
              . Even the smallest detail can help.
            </p>
          </div>

          {loading ? (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="space-y-3">
                  <Skeleton className="h-36 rounded-lg" />
                  <Skeleton className="h-4 w-3/4 rounded" />
                  <Skeleton className="h-4 w-1/2 rounded" />
                  <Skeleton className="h-9 w-full rounded-lg" />
                </div>
              ))}
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-24">
              <HeartHandshake className="w-10 h-10 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-base font-medium text-muted-foreground">{t("public.noMissing")}</p>
            </div>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
            >
              {records.map((person) => (
                <motion.div key={person._id} variants={cardVariants}>
                  <Card className="overflow-hidden border hover:border-foreground/20 transition-colors duration-200">
                    <div className="h-36 bg-muted flex items-center justify-center relative">
                      {person.photo ? (
                        <img
                          src={person.photo}
                          alt={person.fullName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-full bg-background border border-border flex items-center justify-center">
                          <span className="text-2xl font-semibold text-muted-foreground">
                            {getInitials(person.fullName)}
                          </span>
                        </div>
                      )}
                      <Badge className="absolute top-2.5 right-2.5 text-[10px] font-bold tracking-wider bg-warning text-warning-foreground hover:bg-warning/90">
                        MISSING
                      </Badge>
                    </div>

                    <div className="p-4">
                      <h3 className="font-semibold text-base leading-tight mb-2">{person.fullName}</h3>

                      {person.dateOfBirth && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                          <Calendar className="w-3 h-3" />
                          <span>DOB: {formatDate(person.dateOfBirth)}</span>
                        </div>
                      )}

                      {person.address?.city && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
                          <MapPin className="w-3 h-3" />
                          <span>Last known: {person.address.city}{person.address.subcity ? `, ${person.address.subcity}` : ""}</span>
                        </div>
                      )}

                      {person.physicalDescription && (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {person.physicalDescription.height && (
                            <Badge variant="outline" className="text-[10px] font-medium">
                              {person.physicalDescription.height} cm
                            </Badge>
                          )}
                          {person.physicalDescription.build && (
                            <Badge variant="outline" className="text-[10px] font-medium capitalize">
                              {person.physicalDescription.build}
                            </Badge>
                          )}
                          {person.physicalDescription.hair && (
                            <Badge variant="outline" className="text-[10px] font-medium capitalize">
                              {person.physicalDescription.hair} hair
                            </Badge>
                          )}
                          {person.physicalDescription.eyes && (
                            <Badge variant="outline" className="text-[10px] font-medium capitalize">
                              {person.physicalDescription.eyes} eyes
                            </Badge>
                          )}
                        </div>
                      )}

                      <p className="text-[11px] text-muted-foreground mb-3">
                        Reported {formatDate(person.createdAt)}
                      </p>

                      <Button
                        asChild
                        size="sm"
                        className="w-full gap-1.5 font-semibold bg-warning text-warning-foreground hover:bg-warning/90"
                      >
                        <a href={`tel:${HELPLINE_NUMBER}`}>
                          <Phone className="w-3.5 h-3.5" />
                          Contact Police — {HELPLINE_NUMBER}
                        </a>
                      </Button>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          )}

          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-12">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="gap-1"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </Button>
              <span className="text-sm text-muted-foreground font-medium">
                Page {page} of {pagination.pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                disabled={page >= pagination.pages}
                className="gap-1"
              >
                Next <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
