"use client"

import { useEffect, useState, useMemo } from "react"
import { MotionDiv, fadeInUp } from "./motion"
import { Routes } from "../../Routes/Routes"
import { PlusCircle, Wallet, User, Calendar, Trash2, Edit2, PieChart as PieIcon, Search, Save, PiggyBank } from "lucide-react"
import Swal from "sweetalert2"
import { useTranslation } from "react-i18next"
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Label,
  Legend
} from "recharts"
// Colores modernos para el gráfico
const COLORS = ["#10b981", "#3b82f6", "#f59e0b", "#8b5cf6", "#ef4444", "#06b6d4"];

export function IncomeManager() {
  const { t } = useTranslation()
  const hoy = new Date()
  const [incomes, setIncomes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<number | null>(null)

  const [mesSeleccionado, setMesSeleccionado] = useState(String(hoy.getMonth() + 1).padStart(2, "0"))
  const [anioSeleccionado, setAnioSeleccionado] = useState(String(hoy.getFullYear()))

  const hoy_local = new Date();
  const fechaActual = `${hoy_local.getFullYear()}-${String(hoy_local.getMonth() + 1).padStart(2, '0')}-${String(hoy_local.getDate()).padStart(2, '0')}`;

  const [formData, setFormData] = useState({
    cantidad: "",
    procedencia: "",
    socio: "",
    fecha: fechaActual
  })

  // 🔹 Datos procesados para el Pie Chart (Agrupados por Procedencia)
  // 🔹 Datos procesados y ORDENADOS de mayor a menor %
  const chartData = useMemo(() => {
    const groups: { [key: string]: number } = {};
    incomes.forEach(item => {
      const name = item.procedencia.toUpperCase();
      groups[name] = (groups[name] || 0) + Number(item.cantidad);
    });

    // Convertimos a array, filtramos 0s y ordenamos: (b.value - a.value) para descendente
    return Object.keys(groups)
      .map(name => ({ name, value: groups[name] }))
      .filter(entry => entry.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [incomes]);

  const fetchIncomes = async () => {
    try {
      setLoading(true)
      const res = await fetch(`${Routes.BaseUrl}/api/ingresos/lista?mes=${mesSeleccionado}&anio=${anioSeleccionado}`)
      const data = await res.json()
      setIncomes(data)
    } catch (err) {
      console.error("Error:", err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchIncomes() }, [mesSeleccionado, anioSeleccionado])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.cantidad || !formData.procedencia) return
    const isEditing = editingId !== null
    const url = isEditing ? `${Routes.BaseUrl}/api/ingresos/editar/${editingId}` : `${Routes.BaseUrl}/api/ingresos/agregar`

    try {
      const res = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      })
      if (res.ok) {
        Swal.fire({
          icon: "success",
          title: isEditing ? t("updated") : t("saved"),
          timer: 1500,
          showConfirmButton: false,
          scrollbarPadding: false
        })
        setFormData({ cantidad: "", procedencia: "", socio: "", fecha: fechaActual })
        setEditingId(null)
        fetchIncomes()
        window.dispatchEvent(new Event("dashboardUpdate"))
      }
    } catch (err) { console.error(err) }
  }

  const handleEditClick = (item: any) => {
    setEditingId(item.ID_Ingreso)
    setFormData({ cantidad: item.cantidad.toString(), procedencia: item.procedencia, socio: item.socio || "", fecha: item.fecha })
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const handleDelete = async (id: number) => {
    const result = await Swal.fire({
      title: t("confirm_delete"), text: t("confirm_delete_text"), icon: "warning",
      showCancelButton: true, confirmButtonColor: "#10b981", cancelButtonColor: "#ef4444", confirmButtonText: t("yes_delete"),
      scrollbarPadding: false
    })
    if (result.isConfirmed) {
      const res = await fetch(`${Routes.BaseUrl}/api/ingresos/eliminar/${id}`, { method: "DELETE" })
      if (res.ok) {
        fetchIncomes();
        Swal.fire(t("deleted"), "", "success");
        window.dispatchEvent(new Event("dashboardUpdate"));
      }
    }
  }

  const totalMensual = useMemo(() => incomes.reduce((acc, curr) => acc + Number(curr.cantidad || 0), 0), [incomes])

  return (
    <div className="space-y-6 mx-5 pb-24">

      {/* -------- FORMULARIO -------- */}
      <MotionDiv variants={fadeInUp} initial="hidden" animate="show" className="rounded-3xl bg-white p-6 shadow-sm dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800">
        <h3 className="text-sm font-bold mb-5 flex items-center justify-between px-2">
          <div className="flex items-center gap-2">
            <PlusCircle size={20} className={editingId ? "text-amber-500" : "text-emerald-500"} />
            {editingId ? t("edit_income") : t("new_income")}
          </div>
          {editingId && <button onClick={() => setEditingId(null)} className="text-xs bg-zinc-100 dark:bg-zinc-800 px-3 py-1 rounded-full">{t("cancel")}</button>}
        </h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <input
              type="number"
              step="0.01"
              min="0.01"
              placeholder={t("amount")}
              value={formData.cantidad}
              onChange={(e) => setFormData({ ...formData, cantidad: e.target.value })}
              className="bg-zinc-50 dark:bg-zinc-800 p-3 rounded-2xl text-sm outline-none"
              required
            />
            <input
              type="text"
              placeholder={t("procedencia")}
              value={formData.procedencia}
              onChange={(e) => setFormData({ ...formData, procedencia: e.target.value })}
              className="bg-zinc-50 dark:bg-zinc-800 p-3 rounded-2xl text-sm outline-none"
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              value={formData.fecha}
              onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
              className="bg-zinc-50 dark:bg-zinc-800 p-3 rounded-2xl text-sm outline-none"
              required
            />
            <input
              type="text"
              placeholder={t("person")}
              value={formData.socio}
              onChange={(e) => setFormData({ ...formData, socio: e.target.value })}
              className="bg-zinc-50 dark:bg-zinc-800 p-3 rounded-2xl text-sm outline-none"
              required
            />
          </div>
          <button
            type="submit"
            className={`w-full font-bold py-3 rounded-2xl text-sm text-white ${editingId ? "bg-amber-500" : "bg-emerald-500"}`}
          >
            {editingId ? t("update") : t("save")}
          </button>
        </form>
      </MotionDiv>

      {/* -------- GRÁFICO DE TARTA MODERNO -------- */}
      {/* -------- GRÁFICO CON LEYENDA AUTO-AJUSTABLE -------- */}
      {chartData.length > 0 && (
        <MotionDiv
          variants={fadeInUp}
          initial="hidden"
          animate="show"
          className="rounded-[2.5rem] bg-white p-6 shadow-sm dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800"
        >
          <h3 className="text-[10px] font-black opacity-30 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
            <PieIcon size={12} /> {t("income_distribution")}
          </h3>

          <div className="flex flex-row items-center h-64 overflow-hidden">
            {/* 1. LADO IZQUIERDO: EL GRÁFICO (FIJO) */}
            <div className="relative w-[60%] h-full flex-shrink-0">

              {/* TOTAL CENTRADO */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none translate-y-[-5px]">
                <span className="text-[8px] uppercase opacity-40 font-black tracking-tighter">Total</span>
                <span className="text-base font-black text-zinc-800 dark:text-white leading-none">
                  R$ {totalMensual.toLocaleString("pt-BR", { minimumFractionDigits: 0 })}
                </span>
              </div>

              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={6}
                    cornerRadius={10}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    stroke="none"
                  >
                    {chartData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: "15px", border: "none", boxShadow: "0 4px 12px rgba(0,0,0,0.1)", fontSize: "10px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* 2. LADO DERECHO: LEYENDA CON SCROLL (SOLUCIÓN AL DESBORDE) */}
            <div className="w-[40%] h-full overflow-y-auto pr-2 flex flex-col justify-start gap-3 pl-4 border-l border-zinc-50 dark:border-zinc-800 scrollbar-hide">
              {/* 'scrollbar-hide' es opcional para que no se vea la barra fea en móvil */}
              {chartData.map((entry, index) => (
                <div key={entry.name} className="flex flex-col items-start flex-shrink-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <div
                      className="w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="text-[10px] font-black opacity-70 uppercase truncate max-w-[70px]">
                      {entry.name}
                    </span>
                  </div>
                  <span className="text-[9px] font-bold opacity-40 ml-3.5 italic">
                    {totalMensual > 0 ? ((entry.value / totalMensual) * 100).toFixed(0) : 0}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </MotionDiv>
      )}



      {/* -------- HISTORIAL -------- */}
      <MotionDiv variants={fadeInUp} initial="hidden" animate="show" transition={{ delay: 0.2 }} className="rounded-3xl bg-white p-6 shadow-sm dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800">
        <div className="flex justify-between items-end mb-6">
          <div>
            <p className="text-xs uppercase opacity-60 font-bold mb-1">{t("total_month")}</p>
            <p className="text-3xl font-black text-emerald-500">{totalMensual.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</p>
          </div>
          <div className="flex gap-2">
            <select value={mesSeleccionado} onChange={(e) => setMesSeleccionado(e.target.value)} className="bg-zinc-100 dark:bg-zinc-800 p-2 rounded-xl text-xs font-bold leading-tight">
              {Array.from({ length: 12 }, (_, i) => <option key={i} value={String(i + 1).padStart(2, "0")}>{new Date(2024, i).toLocaleString('es', { month: 'short' }).toUpperCase()}</option>)}
            </select>
            <select value={anioSeleccionado} onChange={(e) => setAnioSeleccionado(e.target.value)} className="bg-zinc-100 dark:bg-zinc-800 p-2 rounded-xl text-xs font-bold leading-tight">
              <option value="2025">2025</option><option value="2026">2026</option>
            </select>
          </div>
        </div>

        {loading ? <p className="text-center text-sm py-10">{t("loading")}</p> : incomes.length === 0 ? <p className="text-center text-sm py-10 opacity-50 italic">{t("no_records")}</p> : (
          <div className="space-y-4">
            {incomes.map((item) => (
              <div key={item.ID_Ingreso} className={`flex items-center justify-between p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 transition ${editingId === item.ID_Ingreso ? "ring-2 ring-amber-400" : ""}`}>
                <div className="max-w-[60%]">
                  <p className="font-bold text-sm truncate uppercase">{item.procedencia}</p>
                  <p className="text-[10px] opacity-60 font-medium">{item.socio || t("partner_general")} • {item.fecha}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-emerald-500 text-sm">+{Number(item.cantidad).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</span>
                  <button onClick={() => handleEditClick(item)} className="p-2 rounded-xl bg-white dark:bg-zinc-800 text-amber-500 border border-zinc-100 dark:border-zinc-700 shadow-sm"><Edit2 size={14} /></button>
                  <button onClick={() => handleDelete(item.ID_Ingreso)} className="p-2 rounded-xl bg-white dark:bg-zinc-800 text-red-500 border border-zinc-100 dark:border-zinc-700 shadow-sm"><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </MotionDiv>
    </div>
  )
}