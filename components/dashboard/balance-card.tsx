"use client"

import { Eye, TrendingUp, TrendingDown } from "lucide-react"
import { useEffect, useState } from "react"
import { MotionDiv, fadeInUp } from "./motion"
import { AnimatePresence, motion } from "framer-motion"
import { Routes } from "../../Routes/Routes" // ajusta si tu path es diferente

import { useFetchWithRefresh } from "../../hooks/useFetchWithRefresh"
import { useTranslation } from "react-i18next"

export function BalanceCard() {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(true)
  const { data, loading } = useFetchWithRefresh<any>(Routes.Balance)

  const format = (value: number) =>
    value?.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    })

  return (
    <MotionDiv
      variants={fadeInUp}
      initial="hidden"
      animate="show"
      transition={{ delay: 0.1 }}
      className="mx-5 overflow-hidden rounded-2xl bg-foreground p-5 shadow-lg"
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-background/70">
          {t("balance")}
        </p>
        <button
          onClick={() => setVisible(!visible)}
          className="flex size-8 items-center justify-center rounded-xl bg-background/10 text-background/70 transition-colors hover:bg-background/20"
        >
          <Eye className="size-4" />
        </button>
      </div>

      <div className="mt-2 flex items-baseline gap-2">
        <AnimatePresence mode="wait">
          {loading ? (
            <p className="text-xl text-background/50">{t("loading")}</p>
          ) : visible ? (
            <motion.h2
              key="balance"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-[32px] font-extrabold tracking-tight text-background"
            >
              {format(data?.capital_neto)}
            </motion.h2>
          ) : (
            <motion.h2
              key="hidden"
              className="text-[32px] font-extrabold tracking-tight text-background/40"
            >
              ********
            </motion.h2>
          )}
        </AnimatePresence>
      </div>

      {!loading && data?.balance_tendencia != null && (
        <div className="mt-2.5 flex items-center gap-1.5">
          <span
            className={`
        flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold
        ${data.balance_tendencia >= 0
                ? "bg-emerald-500/15 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400"
                : "bg-rose-500/15 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400"}
      `}
          >
            {data.balance_tendencia >= 0 ? (
              <TrendingUp className="size-3.5" />
            ) : (
              <TrendingDown className="size-3.5" />
            )}

            {data.balance_tendencia > 0 ? "+" : ""}
            {Math.abs(data.balance_tendencia)}%
          </span>

          <span className="text-xs text-muted-foreground">
            {t("vs_last_month")}
          </span>
        </div>
      )}
    </MotionDiv>
  )
}