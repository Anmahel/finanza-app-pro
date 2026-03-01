"use client"

import { Routes } from "../../Routes/Routes" // ajusta si tu path es diferente
import { useState, useEffect } from "react"
import {
  Receipt,
  User,
  Calendar,
  Tag,
  PlusCircle,
  Trash2,
  Edit2,
  Save,
  X,
  Search,
  ShoppingBag
} from "lucide-react"
import Swal from "sweetalert2"
import { useTranslation } from "react-i18next"

interface Expense {
  ID_Gastos: number;
  quienGasto: string;
  monto: number;
  fecha: string;
  nota: string;
  categoria: string;
  color: string;
}

interface Category {
  ID_Categorias: number;
  Nombre: string;
  Color: string;
}

export function ExpenseManager() {
  const { t } = useTranslation()
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customCategory, setCustomCategory] = useState("");
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [isEditing, setIsEditing] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)

  const hoy = new Date();
  const fechaLocal = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;

  const [mesSeleccionado, setMesSeleccionado] = useState(String(hoy.getMonth() + 1).padStart(2, "0"))
  const [anioSeleccionado, setAnioSeleccionado] = useState(String(hoy.getFullYear()))

  const [formData, setFormData] = useState({
    monto: "",
    categoria: "Comida", // Valor por defecto
    quienGasto: "",
    fecha: fechaLocal,
    nota: ""
  })

  // 1. Cargar Datos al iniciar
  useEffect(() => {
    fetchExpenses()
    fetchCategories()
  }, [mesSeleccionado, anioSeleccionado])

  const fetchExpenses = async () => {
    // USANDO TU OBJETO ROUTES:
    const res = await fetch(`${Routes.Listar_Gastos}?mes=${mesSeleccionado}&anio=${anioSeleccionado}`);
    const data = await res.json();
    setExpenses(data);
  }

  const fetchCategories = async () => {
    try {
      const res = await fetch(Routes.Categorias);
      const data = await res.json();
      // Ahora 'data' es: [{ID_Categorias: 1, Nombre: "Alquiler", Color: "#..."}, ...]
      setCategories(data);

      if (data.length > 0) {
        // Seteamos el nombre de la primera categoría como valor inicial
        setFormData(prev => ({ ...prev, categoria: data[0].Nombre }));
      }
    } catch (error) {
      console.error("Error:", error);
    }
  }
  // 2. Guardar o Editar
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const url = isEditing
      ? `${Routes.Edi_gastos}${editingId}`
      : Routes.Ag_gastos;

    const method = isEditing ? 'PUT' : 'POST'

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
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
        fetchExpenses()
        // Disparamos evento para actualizar Dashboard
        window.dispatchEvent(new Event("dashboardUpdate"))
      }
    } catch (error) {
      console.error("Error:", error)
    }
  }

  // 3. Eliminar
  const handleDelete = async (id: number) => {
    const result = await Swal.fire({
      title: t("confirm_delete"),
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: t("yes_delete"),
      scrollbarPadding: false
    })

    if (result.isConfirmed) {
      const res = await fetch(`${Routes.Eli_gastos}${id}`, { method: 'DELETE' })
      if (res.ok) {
        fetchExpenses()
        window.dispatchEvent(new Event("dashboardUpdate"))
      }
    }
  }

  const handleEditClick = (item: Expense) => {
    setIsEditing(true)
    setEditingId(item.ID_Gastos)
    setFormData({
      monto: item.monto.toString(),
      categoria: item.categoria,
      quienGasto: item.quienGasto,
      fecha: item.fecha,
      nota: item.nota
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const resetForm = () => {
    setFormData({
      monto: "",
      categoria: categories[0]?.Nombre || "",
      quienGasto: "",
      fecha: fechaLocal,
      nota: ""
    })
    setIsEditing(false)
    setEditingId(null)
  }

  return (
    <div className="flex flex-col gap-6 p-4">
      {/* Formulario */}
      <form onSubmit={handleSubmit} className="bg-card p-6 rounded-3xl border border-border shadow-sm">
        <div className="flex items-center gap-2 mb-4 text-destructive font-bold">
          <Receipt size={20} />
          <span>{isEditing ? t("edit_expense") : t("new_expense")}</span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <input
            type="number"
            step="0.01"
            min="0.01"
            placeholder={t("amount")}
            className="col-span-1 p-3 rounded-2xl bg-muted border-none focus:ring-2 focus:ring-destructive/20"
            value={formData.monto}
            onChange={(e) => setFormData({ ...formData, monto: e.target.value })}
            required
          />
          <div className="col-span-1 flex flex-col gap-2">
            {!isCustomCategory ? (
              <select
                className="p-3 rounded-2xl bg-muted border-none focus:ring-2 focus:ring-destructive/20 text-sm"
                value={formData.categoria}
                onChange={(e) => {
                  if (e.target.value === "NEW") {
                    setIsCustomCategory(true);
                    setFormData({ ...formData, categoria: "" });
                  } else {
                    setFormData({ ...formData, categoria: e.target.value });
                  }
                }}
              >
                {categories
                  .filter(cat => !["Alquiler", "Parcelas", "Servicios"].includes(cat.Nombre))
                  .map((cat) => (
                    <option key={cat.ID_Categorias} value={cat.Nombre}>
                      {cat.Nombre}
                    </option>
                  ))}
                <option value="NEW" className="font-bold text-destructive">
                  + {t("new_category")}
                </option>
              </select>
            ) : (
              <div className="relative flex items-center">
                <input
                  autoFocus
                  type="text"
                  placeholder={t("which_category")}
                  className="w-full p-3 rounded-2xl bg-muted border-none focus:ring-2 focus:ring-destructive/20 text-sm"
                  value={formData.categoria}
                  onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => {
                    setIsCustomCategory(false);
                    setFormData({ ...formData, categoria: categories[0]?.Nombre || "" });
                  }}
                  className="absolute right-2 p-1 text-muted-foreground hover:text-destructive"
                >
                  <X size={16} />
                </button>
              </div>
            )}
          </div>
          <input
            type="date"
            className="col-span-1 p-3 rounded-2xl bg-muted border-none text-sm"
            value={formData.fecha}
            onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
            required
          />
          <input
            type="text"
            placeholder={t("person")}
            className="col-span-1 p-3 rounded-2xl bg-muted border-none text-sm"
            value={formData.quienGasto}
            onChange={(e) => setFormData({ ...formData, quienGasto: e.target.value })}
            required
          />
          <input
            type="text"
            placeholder={t("description")}
            className="col-span-2 p-3 rounded-2xl bg-muted border-none text-sm"
            value={formData.nota}
            onChange={(e) => setFormData({ ...formData, nota: e.target.value })}
            required
          />
        </div>

        <button
          type="submit"
          className="w-full mt-4 p-4 rounded-2xl bg-destructive text-destructive-foreground font-bold shadow-lg flex items-center justify-center gap-2 active:scale-95 transition-transform"
        >
          {isEditing ? <Save size={18} /> : <PlusCircle size={18} />}
          {isEditing ? t("update") : t("save")}
        </button>

        {isEditing && (
          <button onClick={resetForm} className="w-full mt-2 text-xs text-muted-foreground underline">
            {t("cancel")}
          </button>
        )}
      </form>

      {/* Lista de Gastos */}
      <div className="flex flex-col gap-3">
        <div className="flex justify-between items-center px-2 mb-2">
          <h3 className="text-sm font-black text-muted-foreground uppercase">{t("expense_history")}</h3>
          <div className="flex gap-2">
            <select value={mesSeleccionado} onChange={(e) => setMesSeleccionado(e.target.value)} className="bg-muted p-2 rounded-xl text-[10px] font-bold outline-none border-none">
              {Array.from({ length: 12 }, (_, i) => (
                <option key={i} value={String(i + 1).padStart(2, "0")}>
                  {new Date(2024, i).toLocaleString('es', { month: 'short' }).toUpperCase()}
                </option>
              ))}
            </select>
            <select value={anioSeleccionado} onChange={(e) => setAnioSeleccionado(e.target.value)} className="bg-muted p-2 rounded-xl text-[10px] font-bold outline-none border-none">
              <option value="2025">2025</option>
              <option value="2026">2026</option>
            </select>
          </div>
        </div>
        {expenses.map((item) => (
          <div key={item.ID_Gastos} className="flex items-center justify-between p-4 bg-card rounded-2xl border border-border">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-2xl bg-destructive/10 text-destructive">
                <Receipt size={20} />
              </div>
              <div>
                <p className="text-sm font-bold">{item.categoria}</p>
                <div className="flex flex-col text-[10px] text-muted-foreground font-medium">
                  <span className="flex items-center gap-1"><User size={10} /> {item.quienGasto}</span>
                  <span className="flex items-center gap-1"><Calendar size={10} /> {item.fecha}</span>
                </div>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className="text-sm font-black text-destructive">- R$ {Number(item.monto).toFixed(2)}</span>
              <div className="flex gap-2">
                <button onClick={() => handleEditClick(item)} className="p-2 rounded-xl bg-muted text-amber-500"><Edit2 size={12} /></button>
                <button onClick={() => handleDelete(item.ID_Gastos)} className="p-2 rounded-xl bg-muted text-red-500"><Trash2 size={12} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}