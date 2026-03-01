"use client"

import { Bell, ChevronDown } from "lucide-react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { MotionDiv, fadeInUp } from "./motion"
import { useTranslation } from "react-i18next"
import { LogOut, Languages } from "lucide-react"

export function DashboardHeader() {
  const { t, i18n } = useTranslation()
  const userName = typeof window !== "undefined" ? localStorage.getItem("userName") : ""

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("userName")
    window.location.reload()
  }

  const toggleLanguage = () => {
    const next = i18n.language === "es" ? "pt" : i18n.language === "pt" ? "en" : "es"
    i18n.changeLanguage(next)
  }

  return (
    <MotionDiv
      variants={fadeInUp}
      initial="hidden"
      animate="show"
      className="flex items-center justify-between px-5 pt-6 pb-1"
    >
      <div className="flex items-center gap-3">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-primary">
          <span className="text-sm font-bold text-primary-foreground">V</span>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <p className="text-[11px] font-medium text-muted-foreground">{t("welcome")}</p>
            <button
              onClick={toggleLanguage}
              className="p-1 rounded-full bg-muted/50 text-muted-foreground hover:text-primary transition-colors flex items-center gap-1"
              title="Change Language"
            >
              <Languages size={10} />
              <span className="text-[9px] font-bold uppercase">{i18n.language?.split('-')[0] || 'es'}</span>
            </button>
          </div>
          <h1 className="text-[15px] font-bold text-foreground">{userName || "User"}</h1>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Select defaultValue="feb">
          <SelectTrigger className="h-8 min-w-[100px] justify-between gap-1 rounded-full border-border bg-card px-3 text-xs font-medium shadow-none outline-none focus:ring-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="jan">{t("jan")} 2026</SelectItem>
            <SelectItem value="feb">{t("feb")} 2026</SelectItem>
            <SelectItem value="mar">{t("mar")} 2026</SelectItem>
            <SelectItem value="apr">{t("apr")} 2026</SelectItem>
          </SelectContent>
        </Select>
        <button
          onClick={handleLogout}
          className="relative flex size-10 items-center justify-center rounded-2xl bg-card text-foreground shadow-sm transition-colors hover:bg-secondary group"
          aria-label={t("logout")}
          title={t("logout")}
        >
          <LogOut className="size-[18px] group-hover:text-red-500" />
        </button>
      </div>
    </MotionDiv>
  )
}
