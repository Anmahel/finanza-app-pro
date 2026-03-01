"use client"

import { useEffect, useMemo, useState } from "react"
import { MotionDiv, fadeInUp } from "./motion"
import { Routes } from "../../Routes/Routes"
import { Trash2, CheckCircle } from "lucide-react"
import { useTranslation } from "react-i18next"

export function FixedServices() {
  const { t } = useTranslation()
  const [services, setServices] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchServices = async () => {
    try {
      const res = await fetch(Routes.Listar_Servicios)
      const data = await res.json()
      setServices(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchServices() }, [])

  // FILTRO: Solo mostrar si no se ha pagado este mes
  const servicesVisibles = useMemo(() => {
    const ahora = new Date()
    const mesActual = ahora.getMonth()
    const añoActual = ahora.getFullYear()

    return services.filter((s) => {
      if (!s.ultimo_pago) return true // Nunca se ha pagado

      const fechaPago = new Date(s.ultimo_pago)
      const yaPagadoEsteMes =
        fechaPago.getMonth() === mesActual &&
        fechaPago.getFullYear() === añoActual

      return !yaPagadoEsteMes // Si ya se pagó, no lo mostramos
    })
  }, [services])

  const handlePay = async (id: number) => {
    try {
      const res = await fetch(`${Routes.BaseUrl}/api/servicios/pagar/${id}`, {
        method: "POST"
      })
      if (res.ok) {
        // Refrescamos la lista para que desaparezca por el filtro
        fetchServices()
      }
    } catch (error) {
      console.error("Error al pagar:", error)
    }
  }

  const handleDelete = async (id: number) => {
    await fetch(Routes.Eli_Servicios + id, { method: "DELETE" })
    setServices((prev) => prev.filter((s) => s.ID_GastoFijo !== id))
  }

  const today = new Date().getDate()

  return (
    <MotionDiv
      variants={fadeInUp}
      initial="hidden"
      animate="show"
      transition={{ delay: 0.4 }}
      className="mx-5 rounded-2xl bg-card p-5 shadow-sm dark:bg-zinc-900"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-bold text-foreground">{t("services_to_pay")}</h3>
        <span className="text-[10px] bg-red-500/10 text-red-500 px-2 py-1 rounded-lg font-medium">
          {t("pendings_count", { count: servicesVisibles.length })}
        </span>
      </div>

      {loading ? (
        <p className="mt-4 text-sm text-muted-foreground italic text-center">{t("loading")}</p>
      ) : servicesVisibles.length === 0 ? (
        <div className="mt-4 p-8 text-center border-2 border-dashed border-zinc-800 rounded-xl">
          <p className="text-sm text-muted-foreground">{t("all_services_paid_msg")}</p>
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {servicesVisibles.map((service) => {
            const isSoon = service.DiaCobro >= today && service.DiaCobro - today <= 3

            return (
              <div
                key={service.ID_GastoFijo}
                className={`flex flex-col gap-3 rounded-xl p-4 transition-all border border-transparent hover:border-zinc-700
                ${isSoon ? "bg-red-500/5 border-red-500/20" : "bg-background dark:bg-zinc-800"}`}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-semibold">{service.Nombre}</p>
                    <p className="text-[11px] text-muted-foreground">{t("due_on_day", { day: service.DiaCobro })}</p>
                  </div>
                  <span className="text-sm font-bold text-red-500">
                    {Number(service.Monto).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 mt-1">
                  <button
                    onClick={() => handleDelete(service.ID_GastoFijo)}
                    className="p-2 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>

                  <button
                    onClick={() => handlePay(service.ID_GastoFijo)}
                    className="flex-1 flex items-center justify-center gap-2 bg-zinc-100 dark:bg-zinc-700 hover:bg-emerald-500 hover:text-white text-zinc-900 dark:text-zinc-100 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 shadow-sm"
                  >
                    <CheckCircle size={14} />
                    {t("mark_as_paid")}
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