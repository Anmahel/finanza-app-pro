"use client"

import { ArrowDownLeft, ArrowUpRight, ArrowDown, ArrowUp } from "lucide-react"
import { MotionDiv, fadeInUp } from "./motion"
import { useEffect, useState } from "react"
import { Routes } from "../../Routes/Routes"

import { useFetchWithRefresh } from "../../hooks/useFetchWithRefresh"
import { useTranslation } from "react-i18next"

export function IncomeExpenseCards() {
  const { t } = useTranslation()
  const { data, loading } = useFetchWithRefresh<any>(Routes.Balance)

  const formatCurrency = (value: number | undefined) =>
    value != null
      ? value.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
      })
      : "R$ 0,00"

  // Helper para obtener estilo, ícono y texto de tendencia
  const getTrendInfo = (
    value: number | undefined,
    type: 'income' | 'expense' | 'balance'
  ) => {
    if (value == null || isNaN(value)) {
      return {
        colorClass: "text-muted-foreground",
        icon: null,
        text: "—",
      }
    }

    const isPositive = value > 0
    const absValue = Math.abs(value)
    const formatted = absValue.toLocaleString("pt-BR", {
      maximumFractionDigits: 1,
    }) + "%"
    const displayText = isPositive ? `+${formatted}` : formatted

    // Determinar si es "bueno" o "malo" según el tipo
    let isGood: boolean
    if (type === "income" || type === "balance") {
      isGood = value >= 0 // más ingresos o mejor balance = bueno
    } else {
      // gastos
      isGood = value <= 0 // menos gastos = bueno
    }

    const colorClass = isGood
      ? "text-success font-semibold"
      : "text-destructive font-semibold"

    // Ícono siempre refleja la dirección del cambio
    const icon = value >= 0 ? (
      <ArrowUp className="size-3.5" />
    ) : (
      <ArrowDown className="size-3.5" />
    )

    return { colorClass, icon, text: displayText }
  }

  // Obtenemos la info de cada tendencia
  const ingresosTrend = getTrendInfo(data?.ingresos_tendencia, "income")
  const gastosTrend = getTrendInfo(data?.gastos_tendencia, "expense")
  // Si tienes balance_tendencia en la misma respuesta, puedes usarlo así:
  // const balanceTrend = getTrendInfo(data?.balance_tendencia, "balance")

  if (loading) {
    return (
      <div className="flex gap-3 px-5">
        <div className="flex-1 rounded-2xl bg-card p-4 shadow-sm animate-pulse h-32" />
        <div className="flex-1 rounded-2xl bg-card p-4 shadow-sm animate-pulse h-32" />
      </div>
    )
  }

  return (
    <div className="flex gap-3 px-5">
      {/* Tarjeta Ingresos */}
      <MotionDiv
        variants={fadeInUp}
        initial="hidden"
        animate="show"
        transition={{ delay: 0.15 }}
        className="flex-1 rounded-2xl bg-card p-4 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-success/10">
            <ArrowDownLeft className="size-4 text-success" />
          </div>
          <p className="text-xs font-medium text-muted-foreground">{t("income")}</p>
        </div>

        <p className="mt-3 text-xl font-extrabold text-foreground">
          {formatCurrency(data?.ingresos)}
        </p>

        <div className="mt-1 flex items-center gap-1 text-xs">
          {ingresosTrend.icon}
          <span className={ingresosTrend.colorClass}>
            {ingresosTrend.text}
          </span>
        </div>
      </MotionDiv>

      {/* Tarjeta Gastos */}
      <MotionDiv
        variants={fadeInUp}
        initial="hidden"
        animate="show"
        transition={{ delay: 0.2 }}
        className="flex-1 rounded-2xl bg-card p-4 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <div className="flex size-9 items-center justify-center rounded-xl bg-destructive/10">
            <ArrowUpRight className="size-4 text-destructive" />
          </div>
          <p className="text-xs font-medium text-muted-foreground">{t("expenses")}</p>
        </div>

        <p className="mt-3 text-xl font-extrabold text-foreground">
          {formatCurrency(data?.gastos)}
        </p>

        <div className="mt-1 flex items-center gap-1 text-xs">
          {gastosTrend.icon}
          <span className={gastosTrend.colorClass}>
            {gastosTrend.text}
          </span>
        </div>
      </MotionDiv>
    </div>
  )
}