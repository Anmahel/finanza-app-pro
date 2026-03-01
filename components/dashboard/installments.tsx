"use client"

import { useEffect, useMemo, useState } from "react"
import { MotionDiv, fadeInUp } from "./motion"
import { Routes } from "../../Routes/Routes"
import confetti from "canvas-confetti"
import Swal from "sweetalert2"
import { useTranslation } from "react-i18next"

export function Installments() {
  const { t } = useTranslation()
  const [parcelas, setParcelas] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchInstallments = async () => {
    try {
      const res = await fetch(Routes.Listar_Parcelas)
      const data = await res.json()
      setParcelas(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchInstallments()
  }, [])

  const parcelasVisibles = useMemo(() => {
    const ahora = new Date()
    const mesActual = ahora.getMonth()
    const anioActual = ahora.getFullYear()

    return parcelas.filter((p) => {
      // 1. Si ya se pagaron todas las cuotas, no mostrar más
      if (p.parcelas_pagadas >= p.numParcelas) return false

      // 2. Si ya se pagó este mes, ocultar hasta el próximo mes
      if (p.ultimo_pago) {
        const fechaPago = new Date(p.ultimo_pago + "T12:00:00") // Forzar mediodía local para evitar desfases UTC
        if (fechaPago.getMonth() === mesActual && fechaPago.getFullYear() === anioActual) {
          return false
        }
      }
      return true
    })
  }, [parcelas])

  const pagarParcela = async (id: number, tipo: string) => {
    try {
      // 1. Llamada al servidor
      const res = await fetch(`${Routes.BaseUrl}/api/parcelas/pagar/${id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await res.json();

      // 2. Manejo de errores del servidor (400, 404, 500)
      if (!res.ok) {
        Swal.fire({
          icon: "error",
          title: t("error"),
          text: data.error || t("error_save"),
        });
        return;
      }

      // 3. Si todo salió bien y es ingreso, ¡CONFETI!
      if (tipo === "ingreso") {
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#10b981', '#34d399', '#ffffff']
        });
      }

      // 4. Refrescar la lista para que la parcela pagada desaparezca (por el filtro de mes)
      fetchInstallments();

    } catch (error) {
      Swal.fire({
        icon: "error",
        title: t("error_connection"),
        text: t("error_connection"),
      });
    }
  };

  return (
    <MotionDiv
      variants={fadeInUp}
      initial="hidden"
      animate="show"
      transition={{ delay: 0.4 }}
      className="mx-5 rounded-2xl bg-card p-5 shadow-sm dark:bg-zinc-900"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-foreground">{t("dues_month")}</h3>
        <span className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-1 rounded-lg font-medium">
          {t("pendings_count", { count: parcelasVisibles.length })}
        </span>
      </div>

      {loading ? (
        <p className="mt-4 text-sm text-muted-foreground text-center">{t("loading")}</p>
      ) : parcelasVisibles.length === 0 ? (
        <div className="mt-4 p-8 text-center border-2 border-dashed border-zinc-800 rounded-xl">
          <p className="text-sm text-muted-foreground">🙌 {t("all_up_to_date")}</p>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {parcelasVisibles.map((p) => {
            const progreso = (p.parcelas_pagadas / p.numParcelas) * 100
            const esIngreso = p.tipo === "ingreso"

            return (
              <div key={p.id} className="rounded-xl bg-background p-4 dark:bg-zinc-800 border border-transparent hover:border-zinc-700 transition-all">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">{p.nota || t("no_records")}</p>
                    <p className={`text-[10px] font-bold uppercase ${esIngreso ? 'text-emerald-500' : 'text-red-500'}`}>
                      {esIngreso ? t("type_income") : t("type_expense")}
                    </p>
                  </div>
                  <span className={`text-sm font-bold ${esIngreso ? "text-emerald-500" : "text-red-500"}`}>
                    {Number(p.valor).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </span>
                </div>

                <div className="mt-4 flex items-end justify-between gap-4">
                  <div className="text-[11px] text-muted-foreground flex-1">
                    <div className="flex justify-between mb-1">
                      <span>{t("num_cuota", { num: p.parcelas_pagadas + 1, total: p.numParcelas })}</span>
                      <span>{progreso.toFixed(0)}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-zinc-700 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-700 ${esIngreso ? "bg-emerald-500" : "bg-red-500"}`}
                        style={{ width: `${progreso}%` }}
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => pagarParcela(p.id, p.tipo)}
                    className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all active:scale-95 
                      ${esIngreso
                        ? "bg-emerald-500 text-zinc-950 hover:bg-emerald-400 shadow-lg shadow-emerald-500/20"
                        : "bg-red-500 text-white hover:bg-red-400 shadow-lg shadow-red-500/20"
                      }`}
                  >
                    {esIngreso ? `💰 ${t("receive")}` : `💳 ${t("pay")}`}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </MotionDiv>
  )
}