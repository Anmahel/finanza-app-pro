"use client"

import { useEffect, useState } from "react"
import { MotionDiv, fadeInUp } from "./motion"
import { Routes } from "../../Routes/Routes"
import { PlusCircle, PieChart as PieIcon, CreditCard, CheckCircle } from "lucide-react"
import Swal from "sweetalert2"
import { useTranslation } from "react-i18next"

interface Parcela {
    id: number;
    tipo: string;
    numParcelas: number;
    valor: number;
    quien: string;
    nota: string;
    fecha: string;
    parcelas_pagadas: number | null;
    Fecha_inicio: string | null;
    ultimo_pago: string | null;
}

export function ParcelaManager() {
    const { t } = useTranslation()
    const [parcelas, setParcelas] = useState<Parcela[]>([])
    const [loading, setLoading] = useState(true)

    const hoy_local = new Date();
    const fechaActual = `${hoy_local.getFullYear()}-${String(hoy_local.getMonth() + 1).padStart(2, '0')}-${String(hoy_local.getDate()).padStart(2, '0')}`;

    const [formData, setFormData] = useState({
        tipo: "gasto",
        numParcelas: "",
        valor: "",
        quien: "",
        nota: "",
        fecha: fechaActual
    })

    useEffect(() => {
        fetchParcelas()
    }, [])

    const fetchParcelas = async () => {
        try {
            setLoading(true)
            const res = await fetch(`${Routes.BaseUrl}/api/parcelas/lista`)
            const data = await res.json()
            setParcelas(data)
        } catch (err) {
            console.error("Error:", err)
        } finally {
            setLoading(false)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!formData.valor || !formData.numParcelas) return

        try {
            const res = await fetch(`${Routes.BaseUrl}/api/parcelas/agregar`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData)
            })
            if (res.ok) {
                Swal.fire({ icon: "success", title: t("saved"), timer: 1500, showConfirmButton: false, scrollbarPadding: false })
                setFormData({
                    tipo: "gasto",
                    numParcelas: "",
                    valor: "",
                    quien: "",
                    nota: "",
                    fecha: fechaActual
                })
                fetchParcelas()
                window.dispatchEvent(new Event("dashboardUpdate"))
            }
        } catch (err) {
            Swal.fire({ icon: "error", title: t("error"), text: t("error_save"), scrollbarPadding: false })
        }
    }

    const handlePagar = async (id: number) => {
        const result = await Swal.fire({
            title: t("confirm_pay_installment"),
            text: t("confirm_pay_installment_text"),
            icon: "question",
            showCancelButton: true,
            confirmButtonColor: "#10b981",
            cancelButtonColor: "#ef4444",
            confirmButtonText: t("pay"),
            scrollbarPadding: false
        })

        if (result.isConfirmed) {
            try {
                const res = await fetch(`${Routes.BaseUrl}/api/parcelas/pagar/${id}`, { method: "POST" })
                if (res.ok) {
                    Swal.fire({ icon: "success", title: t("payment_registered"), text: t("payment_success"), scrollbarPadding: false })
                    fetchParcelas()
                    window.dispatchEvent(new Event("dashboardUpdate"))
                } else {
                    Swal.fire({ icon: "error", title: t("error"), text: t("error_save"), scrollbarPadding: false })
                }
            } catch (error) {
                console.error("Error:", error)
                Swal.fire({ icon: "error", title: t("error"), text: t("error_connection"), scrollbarPadding: false })
            }
        }
    }

    return (
        <div className="space-y-6 mx-5 pb-24">
            {/* FORMULARIO */}
            <MotionDiv variants={fadeInUp} initial="hidden" animate="show" className="rounded-3xl bg-white p-6 shadow-sm dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800">
                <h3 className="text-sm font-bold mb-5 flex items-center justify-between px-2">
                    <div className="flex items-center gap-2">
                        <PieIcon size={20} className="text-indigo-500" />
                        {t("new_parcela")}
                    </div>
                </h3>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        <select
                            value={formData.tipo}
                            onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}
                            className="bg-zinc-50 dark:bg-zinc-800 p-3 rounded-2xl text-sm outline-none font-medium"
                            required
                        >
                            <option value="gasto">{t("type_expense")}</option>
                            <option value="ingreso">{t("type_income")}</option>
                        </select>
                        <input
                            type="number"
                            placeholder={t("num_installments")}
                            value={formData.numParcelas}
                            onChange={(e) => setFormData({ ...formData, numParcelas: e.target.value })}
                            className="bg-zinc-50 dark:bg-zinc-800 p-3 rounded-2xl text-sm outline-none"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <input
                            type="number"
                            placeholder={t("amount")}
                            value={formData.valor}
                            onChange={(e) => setFormData({ ...formData, valor: e.target.value })}
                            className="bg-zinc-50 dark:bg-zinc-800 p-3 rounded-2xl text-sm outline-none"
                            required
                            step="0.01"
                        />
                        <input
                            type="date"
                            value={formData.fecha}
                            onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
                            className="bg-zinc-50 dark:bg-zinc-800 p-3 rounded-2xl text-sm outline-none"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <input
                            type="text"
                            placeholder={t("person")}
                            value={formData.quien}
                            onChange={(e) => setFormData({ ...formData, quien: e.target.value })}
                            className="bg-zinc-50 dark:bg-zinc-800 p-3 rounded-2xl text-sm outline-none"
                            required
                        />
                        <input
                            type="text"
                            placeholder={t("description")}
                            value={formData.nota}
                            onChange={(e) => setFormData({ ...formData, nota: e.target.value })}
                            className="bg-zinc-50 dark:bg-zinc-800 p-3 rounded-2xl text-sm outline-none"
                            required
                        />
                    </div>
                    <button type="submit" className="w-full font-bold py-3.5 rounded-2xl text-sm text-white bg-indigo-500 hover:bg-indigo-600 transition-colors shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 mt-2">
                        <PlusCircle size={18} />
                        {t("save")}
                    </button>
                </form>
            </MotionDiv>

            {/* HISTORIAL */}
            <MotionDiv variants={fadeInUp} initial="hidden" animate="show" transition={{ delay: 0.2 }} className="rounded-3xl bg-white p-6 shadow-sm dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800">
                <h3 className="text-xs uppercase opacity-60 font-black tracking-widest mb-6">{t("parcelas")}</h3>

                {loading ? (
                    <p className="text-center text-sm py-10 opacity-50">{t("loading")}</p>
                ) : parcelas.length === 0 ? (
                    <p className="text-center text-sm py-10 opacity-50 italic">{t("all_up_to_date")}</p>
                ) : (
                    <div className="space-y-4">
                        {parcelas.map((item) => {
                            const pagadas = item.parcelas_pagadas || 0;
                            const totales = item.numParcelas || 1;
                            const isFinalizada = pagadas >= totales;
                            const progress = Math.min((pagadas / totales) * 100, 100);

                            return (
                                <div key={item.id} className={`p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 transition border border-transparent hover:border-zinc-200 dark:hover:border-zinc-700 ${isFinalizada ? 'opacity-60 grayscale-[50%]' : ''}`}>
                                    <div className="flex justify-between items-start mb-3">
                                        <div className="max-w-[70%]">
                                            <div className="flex items-center gap-2 mb-1">
                                                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${item.tipo === 'ingreso' ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-red-500/20 text-red-600 dark:text-red-400'}`}>
                                                    {item.tipo === 'ingreso' ? t("type_income") : t("type_expense")}
                                                </span>
                                                <p className="font-bold text-sm truncate">{item.nota || t("no_records")}</p>
                                            </div>
                                            <p className="text-[10px] opacity-60 font-medium">
                                                {t("person")}: {item.quien} • R$ {Number(item.valor).toFixed(2)} / {t("installment")}
                                            </p>
                                        </div>

                                        <div className="flex flex-col items-end">
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isFinalizada ? 'bg-zinc-200 dark:bg-zinc-700 text-zinc-500 dark:text-zinc-400' : 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400'}`}>
                                                {isFinalizada ? t("finished") : t("in_progress")}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Progress Bar */}
                                    <div className="mb-3">
                                        <div className="flex justify-between text-[10px] font-bold opacity-60 mb-1">
                                            <span>{t("num_cuota", { num: pagadas, total: totales })}</span>
                                            <span>{progress.toFixed(0)}%</span>
                                        </div>
                                        <div className="w-full h-1.5 bg-zinc-200 dark:bg-zinc-700 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all duration-500 ${isFinalizada ? 'bg-zinc-400' : 'bg-indigo-500'}`}
                                                style={{ width: `${progress}%` }}
                                            />
                                        </div>
                                    </div>

                                    {/* Acciones */}
                                    {!isFinalizada && (
                                        <button
                                            onClick={() => handlePagar(item.id)}
                                            className={`w-full flex items-center justify-center gap-2 p-2 mt-2 rounded-xl bg-white dark:bg-zinc-800 border shadow-sm font-bold text-xs transition-colors ${item.tipo === 'ingreso'
                                                ? 'text-emerald-500 border-emerald-100 dark:border-emerald-500/20 hover:bg-emerald-50 dark:hover:bg-emerald-500/10'
                                                : 'text-indigo-500 border-indigo-100 dark:border-indigo-500/20 hover:bg-indigo-50 dark:hover:bg-indigo-500/10'
                                                }`}
                                        >
                                            <CreditCard size={14} />
                                            {item.tipo === 'ingreso' ? t("receive") : t("pay")}
                                        </button>
                                    )}
                                    {isFinalizada && (
                                        <div className="w-full flex items-center justify-center gap-2 p-2 mt-2 rounded-xl bg-transparent text-zinc-400 dark:text-zinc-500 font-bold text-xs border border-dashed border-zinc-200 dark:border-zinc-700">
                                            <CheckCircle size={14} />
                                            {t("completed")}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </MotionDiv>
        </div>
    )
}
