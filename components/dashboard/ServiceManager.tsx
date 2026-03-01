"use client"

import { Routes } from "../../Routes/Routes"
import { useState, useEffect } from "react"
import { Search, PlusCircle, Trash2, Edit2, Save, Receipt, Calendar, CreditCard, Banknote } from "lucide-react"
import Swal from "sweetalert2"
import { useTranslation } from "react-i18next"

interface Service {
    ID_GastoFijo: number
    Nombre: string
    Monto: number
    DiaCobro: number
    Categoria_ID: number
    Activo: number
    ultimo_pago: string
    total_invertido: number
}

export function ServiceManager() {
    const { t } = useTranslation()
    const [services, setServices] = useState<Service[]>([])
    const [searchTerm, setSearchTerm] = useState("")
    const [isEditing, setIsEditing] = useState(false)
    const [editingId, setEditingId] = useState<number | null>(null)

    const [formData, setFormData] = useState({
        Nombre: "",
        Monto: "",
        DiaCobro: "1"
    })

    useEffect(() => {
        fetchServices()
    }, [])

    const fetchServices = async () => {
        try {
            const res = await fetch(Routes.Listar_Servicios)
            const data = await res.json()
            setServices(data)
        } catch (error) {
            console.error("Error fetching services:", error)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        // Find category ID dynamically if needed or hardcode 7 for now, since it's "Servicios" usually, wait no: 
        // Usually fixed services are added directly, so let's default to a category ID, e.g., 4 = Otros, 7 = Servicios. I will use 4 to be safe.
        const url = isEditing
            ? `${Routes.Edi_Servicios}${editingId}`
            : Routes.Ag_Servicios

        const payload = isEditing ? {
            Nombre: formData.Nombre,
            Monto: Number(formData.Monto),
            DiaCobro: Number(formData.DiaCobro)
        } : {
            Nombre: formData.Nombre,
            Monto: Number(formData.Monto),
            DiaCobro: Number(formData.DiaCobro),
            Categoria_ID: 7 // 7 means "Casa/Servicios" generally
        }

        try {
            const res = await fetch(url, {
                method: isEditing ? 'PUT' : 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })

            if (res.ok) {
                Swal.fire({
                    icon: 'success',
                    title: isEditing ? t("updated") : t("saved"),
                    timer: 1500,
                    showConfirmButton: false,
                    scrollbarPadding: false
                })
                resetForm()
                fetchServices()
                window.dispatchEvent(new Event("dashboardUpdate"))
            }
        } catch (error) {
            console.error("Error saving service:", error)
        }
    }

    const handleDelete = async (id: number) => {
        const result = await Swal.fire({
            title: t("confirm_delete_service"),
            text: t("confirm_delete_service_text"),
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: t("yes_delete"),
            scrollbarPadding: false
        })

        if (result.isConfirmed) {
            try {
                const res = await fetch(`${Routes.Eli_Servicios}${id}`, { method: 'DELETE' })
                if (res.ok) {
                    fetchServices()
                    window.dispatchEvent(new Event("dashboardUpdate"))
                }
            } catch (error) {
                console.error("Error deleting service:", error)
            }
        }
    }

    const handlePay = async (id: number, nombre: string) => {
        const result = await Swal.fire({
            title: t("confirm_pay_service"),
            text: t("confirm_pay_service_text", { name: nombre }),
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: t("pay"),
            scrollbarPadding: false
        })

        if (result.isConfirmed) {
            try {
                const res = await fetch(`${Routes.pagar_Servicios}${id}`, { method: 'POST' })
                if (res.ok) {
                    Swal.fire({
                        icon: 'success',
                        title: t("payment_registered"),
                        timer: 1500,
                        showConfirmButton: false,
                        scrollbarPadding: false
                    })
                    fetchServices()
                    window.dispatchEvent(new Event("dashboardUpdate"))
                }
            } catch (error) {
                console.error("Error paying service:", error)
            }
        }
    }

    const handleEditClick = (item: Service) => {
        setIsEditing(true)
        setEditingId(item.ID_GastoFijo)
        setFormData({
            Nombre: item.Nombre,
            Monto: item.Monto.toString(),
            DiaCobro: item.DiaCobro?.toString() || "1"
        })
        document.getElementById('service-form')?.scrollIntoView({ behavior: 'smooth' })
    }

    const resetForm = () => {
        setFormData({ Nombre: "", Monto: "", DiaCobro: "1" })
        setIsEditing(false)
        setEditingId(null)
    }

    // Verificar si un servicio fue pagado este mes
    const isPaidThisMonth = (ultimoPago: string | null) => {
        if (!ultimoPago) return false
        const d = new Date(ultimoPago)
        const now = new Date()
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    }

    // Filtrado
    const filteredServices = services.filter(s =>
        s.Nombre.toLowerCase().includes(searchTerm.toLowerCase())
    )

    return (
        <div className="flex flex-col gap-6 p-4">
            {/* Buscador */}
            <div className="relative">
                <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-muted-foreground">
                    <Search size={18} />
                </div>
                <input
                    type="text"
                    placeholder={t("search_service")}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-3xl shadow-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all font-medium"
                />
            </div>

            {/* Formulario */}
            <form id="service-form" onSubmit={handleSubmit} className="bg-card p-6 rounded-3xl border border-border shadow-sm flex flex-col gap-4">
                <div className="flex items-center gap-2 text-primary font-bold">
                    <Receipt size={20} />
                    <span>{isEditing ? t("edit_service") : t("new_service")}</span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <input
                        type="text"
                        placeholder={t("name")}
                        className="col-span-2 p-3 rounded-2xl bg-muted border-none focus:ring-2 focus:ring-primary/20"
                        value={formData.Nombre}
                        onChange={(e) => setFormData({ ...formData, Nombre: e.target.value })}
                        required
                        autoCapitalize="words"
                    />
                    <input
                        type="number"
                        step="0.01"
                        placeholder={t("amount")}
                        className="col-span-1 p-3 rounded-2xl bg-muted border-none focus:ring-2 focus:ring-primary/20"
                        value={formData.Monto}
                        onChange={(e) => setFormData({ ...formData, Monto: e.target.value })}
                        required
                        min="0"
                    />
                    <input
                        type="number"
                        min="1"
                        max="31"
                        placeholder={t("due_day")}
                        className="col-span-1 p-3 rounded-2xl bg-muted border-none focus:ring-2 focus:ring-primary/20"
                        value={formData.DiaCobro}
                        onChange={(e) => setFormData({ ...formData, DiaCobro: e.target.value })}
                        required
                    />
                </div>

                <button
                    type="submit"
                    className="w-full p-4 rounded-2xl bg-primary text-primary-foreground font-bold shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-transform"
                >
                    {isEditing ? <Save size={18} /> : <PlusCircle size={18} />}
                    {isEditing ? t("update") : t("save")}
                </button>

                {isEditing && (
                    <button type="button" onClick={resetForm} className="w-full mt-1 text-xs text-muted-foreground underline text-center">
                        {t("cancel_edit")}
                    </button>
                )}
            </form>

            {/* Lista de Servicios en Tarjetas */}
            <div className="flex flex-col gap-4">
                <h3 className="text-sm font-black text-muted-foreground px-2 uppercase flex items-center gap-1">
                    <Banknote size={14} /> {t("services_management")}
                </h3>

                {filteredServices.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8 text-sm italic">{t("no_services_found")}</p>
                ) : (
                    filteredServices.map((item) => {
                        const paid = isPaidThisMonth(item.ultimo_pago);
                        const invertido = item.total_invertido || 0;
                        // Un objetivo estético para la barra de progreso. Suponiendo que el progreso es sobre (monto * 12 meses)
                        const metaAnual = item.Monto * 12;
                        const progress = Math.min((invertido / (metaAnual || 1)) * 100, 100);

                        return (
                            <div key={item.ID_GastoFijo} className="flex flex-col p-5 bg-card rounded-3xl border border-border shadow-sm gap-4 transition-all hover:shadow-md">

                                {/* Cabecera */}
                                <div className="flex items-center justify-between">
                                    <div className="flex flex-col">
                                        <span className="font-black text-lg">{item.Nombre}</span>
                                        <span className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                                            <Calendar size={12} /> {t("day")} {item.DiaCobro} {t("of_month")}
                                        </span>
                                    </div>
                                    <div className="flex flex-col items-end">
                                        <span className="text-lg font-black text-primary">R$ {Number(item.Monto).toFixed(2)}</span>
                                    </div>
                                </div>

                                {/* Progress Bar de Inversión */}
                                <div className="flex flex-col gap-1.5 mt-2 bg-muted/50 p-3 rounded-2xl">
                                    <div className="flex justify-between items-center text-xs">
                                        <span className="font-bold text-muted-foreground">{t("annual_progress")}</span>
                                        <span className="font-black">R$ {invertido.toFixed(2)}</span>
                                    </div>
                                    <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-primary rounded-full transition-all duration-700"
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>
                                    {/* <span className="text-[10px] text-muted-foreground italic text-center mt-1">
                                        Dinero total invertido históricamente: R$ {invertido.toFixed(2)}
                                    </span> */}
                                </div>

                                {/* Acciones */}
                                <div className="flex items-center justify-between mt-2">
                                    {!paid ? (
                                        <button
                                            onClick={() => handlePay(item.ID_GastoFijo, item.Nombre)}
                                            className="flex items-center gap-2 bg-green-500/10 text-green-600 dark:text-green-500 px-4 py-2 rounded-xl text-sm font-bold hover:bg-green-500/20 active:scale-95 transition-all"
                                        >
                                            <CreditCard size={16} /> {t("pay")}
                                        </button>
                                    ) : (
                                        <span className="flex items-center gap-1 text-xs font-bold text-muted-foreground bg-muted px-3 py-1.5 rounded-xl">
                                            {t("paid")} ✅
                                        </span>
                                    )}

                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => handleEditClick(item)}
                                            className="p-2.5 rounded-xl bg-muted text-amber-500 hover:bg-amber-500/10 transition-colors"
                                            title="Editar"
                                        >
                                            <Edit2 size={16} />
                                        </button>
                                        <button
                                            onClick={() => handleDelete(item.ID_GastoFijo)}
                                            className="p-2.5 rounded-xl bg-muted text-red-500 hover:bg-red-500/10 transition-colors"
                                            title="Eliminar"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>

                            </div>
                        )
                    })
                )}
            </div>
        </div>
    )
}
