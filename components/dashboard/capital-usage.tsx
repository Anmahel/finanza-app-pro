"use client"

import { useEffect, useState } from "react"
import { MotionDiv, fadeInUp } from "./motion"
import { Routes } from "../../Routes/Routes"
import { useTranslation } from "react-i18next"
import { useFetchWithRefresh } from "../../hooks/useFetchWithRefresh"

export function CapitalUsage() {
  const { t } = useTranslation()
  const { data, loading } = useFetchWithRefresh<any>(Routes.Balance)

  const ingresos = data?.ingresos || 0
  const gastos = data?.gastos || 0

  const usage =
    ingresos > 0 ? Math.min((gastos / ingresos) * 100, 100) : 0

  const getColor = () => {
    if (usage < 50) return "bg-success"
    if (usage < 80) return "bg-yellow-500"
    return "bg-destructive"
  }

  return (
    <MotionDiv
      variants={fadeInUp}
      initial="hidden"
      animate="show"
      transition={{ delay: 0.3 }}
      className="mx-5 overflow-hidden rounded-2xl p-5 shadow-lg"
    >
      {loading ? (
        <p className="mt-3 text-background/50">{t("loading")}</p>
      ) : (
        <>
          <div className="flex items-center justify-between">
            <p className="">{t("capital_usage")}</p>
            <h2 className="text-[28px] font-extrabold tracking-tight text-background/00">
              {usage.toFixed(1)}%
            </h2>
          </div>

          <div className="mt-4 h-3 w-full rounded-full">
            <div
              className={`h-3 rounded-full transition-all duration-500 ${getColor()}`}
              style={{ width: `${usage}%` }}
            />
          </div>
        </>
      )}
    </MotionDiv>
  )
}