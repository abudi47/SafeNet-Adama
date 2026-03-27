import i18n from "i18next"
import { initReactI18next } from "react-i18next"
import en from "@/locales/en.json"
import am from "@/locales/am.json"
import or from "@/locales/or.json"

export const LANGUAGES = [
  { code: "en", label: "English", nativeLabel: "English", dir: "ltr" },
  { code: "am", label: "Amharic", nativeLabel: "አማርኛ", dir: "ltr" },
  { code: "or", label: "Oromiffa", nativeLabel: "Afaan Oromoo", dir: "ltr" },
] as const

export type LangCode = (typeof LANGUAGES)[number]["code"]

const saved = localStorage.getItem("safenet_lang") || "en"

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    am: { translation: am },
    or: { translation: or },
  },
  lng: saved,
  fallbackLng: "en",
  interpolation: { escapeValue: false },
})

i18n.on("languageChanged", (lng) => {
  localStorage.setItem("safenet_lang", lng)
  document.documentElement.lang = lng
})

export default i18n
