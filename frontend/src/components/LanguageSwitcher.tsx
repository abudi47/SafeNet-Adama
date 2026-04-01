import { useTranslation } from "react-i18next"
import { Languages } from "lucide-react"
import { LANGUAGES, type LangCode } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

interface LanguageSwitcherProps {
  variant?: "ghost" | "outline"
  size?: "icon" | "sm" | "default"
  showLabel?: boolean
}

export default function LanguageSwitcher({
  variant = "ghost",
  size = "icon",
  showLabel = false,
}: LanguageSwitcherProps) {
  const { i18n } = useTranslation()
  const currentLang = LANGUAGES.find((l) => l.code === i18n.language) ?? LANGUAGES[0]

  const handleChange = (code: LangCode) => {
    i18n.changeLanguage(code)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {showLabel ? (
          <Button variant={variant} size={size} className="gap-2">
            <Languages className="h-4 w-4" />
            <span className="text-sm">{currentLang.nativeLabel}</span>
          </Button>
        ) : (
          <Button variant={variant} size="icon" className="h-9 w-9">
            <Languages className="h-4 w-4" />
            <span className="sr-only">Change language</span>
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-[160px]">
        <DropdownMenuLabel>Language / ቋንቋ</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {LANGUAGES.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onSelect={() => handleChange(lang.code)}
            className="flex items-center justify-between cursor-pointer"
          >
            <span>{lang.nativeLabel}</span>
            {lang.code === i18n.language && (
              <span className="text-primary text-sm">&#10003;</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
