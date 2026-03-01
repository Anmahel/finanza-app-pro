"use client"

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Line,
} from "recharts"
import { MotionDiv, fadeInUp } from "./motion"
import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { Routes } from "../../Routes/Routes"

export function SpendingChart() {
  const { t } = useTranslation()
  const [rawData, setRawData] = useState<any[]>([])
  const [year, setYear] = useState<string>(new Date().getFullYear().toString())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetch(`${Routes.Resumen_anual}?anio=${year}`)
      .then((res) => res.json())
      .then((res) => {
        setRawData(res)
        setLoading(false)
      })
      .catch((err) => {
        console.error(err)
        setLoading(false)
      })
  }, [year])

  // 🔥 limpiar números mal serializados
  const parseNumber = (value: any) => {
    if (!value) return 0
    if (typeof value === "number") return value
    return Number(String(value).split("JS:")[1] || 0)
  }

  // 🔥 Filtrar por año
  const filteredData = useMemo(() => {
    return rawData
      .filter((item) => item.anio === year)
      .map((item) => {
        const capital = parseNumber(item.Capital)
        const gastos = parseNumber(item.Gastos)
        const ingresos = capital + gastos

        return {
          month: item.name,
          capital,
          gastos,
          ingresos,
        }
      })
  }, [rawData, year])

  // 🔥 Peor mes (menor capital)
  const worstMonth = useMemo(() => {
    if (!filteredData.length) return null
    return filteredData.reduce((min, item) =>
      item.capital < min.capital ? item : min
    )
  }, [filteredData])

  const years = [...new Set(rawData.map((d) => d.anio))]

  return (
    <MotionDiv
      variants={fadeInUp}
      initial="hidden"
      animate="show"
      transition={{ delay: 0.3 }}
      className="mx-5 rounded-2xl bg-card p-5 shadow-sm dark:bg-zinc-900"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-foreground">
            {t("financial_evolution")}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {t("net_capital_month")}
          </p>
        </div>

        {/* Filtro por año */}
        <select
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="rounded-lg border bg-background px-2 py-1 text-xs dark:bg-zinc-800"
        >
          {years.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      </div>

      {/* Indicador peor mes */}
      {worstMonth && (
        <div className="mt-3 rounded-lg bg-destructive/10 p-2 text-xs text-destructive">
          ⚠ {t("worst_month")}: {worstMonth.month} (
          {worstMonth.capital.toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
          })}
          )
        </div>
      )}

      <div className="mt-5 h-[220px]">
        {loading ? (
          <p className="text-sm text-muted-foreground">{t("loading")}</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={filteredData}>
              <defs>
                <linearGradient id="capitalGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(200,200,200,0.2)"
                vertical={false}
              />

              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                fontSize={11}
              />

              <YAxis
                axisLine={false}
                tickLine={false}
                fontSize={10}
              />

              <Tooltip
                formatter={(value: number | undefined) =>
                  (value ?? 0).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                  })
                }
              />

              {/* Área capital */}
              <Area
                type="monotone"
                dataKey="capital"
                stroke="#3b82f6"
                strokeWidth={3}
                fill="url(#capitalGradient)"
                isAnimationActive={true}
                animationDuration={1000}
              />

              {/* Línea gastos */}
              <Line
                type="monotone"
                dataKey="gastos"
                stroke="#ef4444"
                strokeWidth={2}
                dot={false}
                isAnimationActive={true}
                animationDuration={1200}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </MotionDiv>
  )
}