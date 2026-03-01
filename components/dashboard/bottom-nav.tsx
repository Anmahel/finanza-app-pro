"use client"

import {
  LayoutGrid,
  ArrowDownLeft,
  ArrowUpRight,
  PieChart,
  ChartSpline,
} from "lucide-react"
import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { useTranslation } from "react-i18next"

interface BottomNavProps {
  activeTab: string
  setActiveTab: (tab: string) => void
}

export function BottomNav({ activeTab, setActiveTab }: BottomNavProps) {
  const { t } = useTranslation()
  const navItems = [
    { icon: ArrowDownLeft, label: "Ingresos", tKey: "income" },
    { icon: ArrowUpRight, label: "Gastos", tKey: "expenses" },
    { icon: LayoutGrid, label: "Home", tKey: "home" },
    { icon: PieChart, label: "Parcelas", tKey: "parcelas" },
    { icon: ChartSpline, label: "Servicios", tKey: "servicios" },
  ]

  return (
    <motion.nav
      initial={{ y: 80 }}
      animate={{ y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30, delay: 0.3 }}
      className="fixed bottom-0 left-0 right-0 z-50 mx-auto w-full max-w-md border-t border-border bg-card/95 backdrop-blur-xl"
      aria-label="Main navigation"
    >
      <div className="flex items-center justify-around px-2 pb-6 pt-2">
        {navItems.map((item) => {
          if (item.icon === LayoutGrid) {
            return (
              <motion.button
                key={item.label}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => setActiveTab("Home")}
                className="relative -mt-7 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30"
                aria-label="New transaction"
              >
                <LayoutGrid className="size-6" strokeWidth={2.5} />
              </motion.button>
            )
          }

          const Icon = item.icon
          const isActive = activeTab === item.label

          return (
            <motion.button
              key={item.label}
              whileTap={{ scale: 0.9 }}
              className="relative flex flex-col items-center gap-0.5 px-3 py-1"
              onClick={() => setActiveTab(item.label)}
              aria-current={isActive ? "page" : undefined}
            >
              <Icon
                className={`size-5 transition-colors ${isActive ? "text-foreground" : "text-muted-foreground"
                  }`}
              />
              <span
                className={`text-[10px] font-semibold transition-colors ${isActive ? "text-foreground" : "text-muted-foreground"
                  }`}
              >
                {t(item.tKey)}
              </span>
              <AnimatePresence>
                {isActive && (
                  <motion.span
                    layoutId="navIndicator"
                    initial={{ opacity: 0, scaleX: 0 }}
                    animate={{ opacity: 1, scaleX: 1 }}
                    exit={{ opacity: 0, scaleX: 0 }}
                    className="absolute -bottom-0 h-0.5 w-5 rounded-full bg-foreground"
                  />
                )}
              </AnimatePresence>
            </motion.button>
          )
        })}
      </div>
    </motion.nav>
  )
}
