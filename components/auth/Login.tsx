"use client"

import { useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { LayoutGrid, Mail, Lock, User, ArrowRight, ArrowLeft } from "lucide-react"
import { Routes } from "../../Routes/Routes"
import Swal from "sweetalert2"

interface LoginProps {
    onLogin: (token: string, name: string) => void
}

type AuthMode = "login" | "register" | "recover" | "reset"

export default function Login({ onLogin }: LoginProps) {
    const [mode, setMode] = useState<AuthMode>("login")
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        nombre: "",
        email: "",
        password: "",
        code: ""
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        try {
            let url = ""
            let payload = {}

            if (mode === "login") {
                url = `${Routes.BaseUrl}/api/login`
                payload = { email: formData.email, password: formData.password }
            } else if (mode === "register") {
                url = `${Routes.BaseUrl}/api/register`
                payload = { nombre: formData.nombre, email: formData.email, password: formData.password }
            } else if (mode === "recover") {
                url = `${Routes.BaseUrl}/api/recover-password`
                payload = { email: formData.email }
            } else if (mode === "reset") {
                url = `${Routes.BaseUrl}/api/reset-password`
                payload = { email: formData.email, code: formData.code, password: formData.password }
            }

            const res = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            })

            const data = await res.json()

            if (!res.ok) {
                throw new Error(data.error || "Algo salió mal")
            }

            if (mode === "login") {
                onLogin(data.token, data.nombre)
            } else if (mode === "register") {
                Swal.fire({ icon: "success", title: "¡Registrado!", text: "Ahora puedes iniciar sesión", scrollbarPadding: false })
                setMode("login")
            } else if (mode === "recover") {
                Swal.fire({
                    icon: "info",
                    title: "Código Enviado",
                    text: data.debug_code ? `DEBUG: Tu código es ${data.debug_code}` : "Revisa tu correo",
                    scrollbarPadding: false
                })
                setMode("reset")
            } else if (mode === "reset") {
                Swal.fire({ icon: "success", title: "Contraseña Actualizada", text: "Inicia sesión con tu nueva contraseña", scrollbarPadding: false })
                setMode("login")
            }
        } catch (err: any) {
            Swal.fire({ icon: "error", title: "Error", text: err.message, scrollbarPadding: false })
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background px-6">
            <div className="w-full max-w-sm">
                <div className="mb-8 flex flex-col items-center gap-3">
                    <div className="flex size-16 items-center justify-center rounded-3xl bg-primary shadow-xl shadow-primary/20">
                        <LayoutGrid className="size-8 text-primary-foreground" strokeWidth={2.5} />
                    </div>
                    <h1 className="text-3xl font-black tracking-tight text-foreground">
                        Finanza<span className="text-primary">App</span>
                    </h1>
                    <p className="text-sm font-medium text-muted-foreground">
                        {mode === "login" && "Bienvenido de nuevo"}
                        {mode === "register" && "Crea tu cuenta gratis"}
                        {mode === "recover" && "Recupera tu acceso"}
                        {mode === "reset" && "Ingresa el código"}
                    </p>
                </div>

                <motion.div
                    layout
                    className="rounded-[2.5rem] bg-card p-8 shadow-2xl shadow-primary/5 ring-1 ring-border"
                >
                    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={mode}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                                className="flex flex-col gap-4"
                            >
                                {mode === "register" && (
                                    <div className="relative group">
                                        <User className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
                                        <input
                                            required
                                            type="text"
                                            placeholder="Tu nombre"
                                            value={formData.nombre}
                                            onChange={e => setFormData({ ...formData, nombre: e.target.value })}
                                            className="w-full rounded-2xl bg-muted py-4 pl-12 pr-4 text-sm font-bold border-none outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                                        />
                                    </div>
                                )}

                                <div className="relative group">
                                    <Mail className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
                                    <input
                                        required
                                        type="email"
                                        placeholder="correo@ejemplo.com"
                                        value={formData.email}
                                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                                        className="w-full rounded-2xl bg-muted py-4 pl-12 pr-4 text-sm font-bold border-none outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                                    />
                                </div>

                                {mode === "reset" && (
                                    <div className="relative group">
                                        <Lock className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
                                        <input
                                            required
                                            type="text"
                                            maxLength={6}
                                            placeholder="Código de 6 dígitos"
                                            value={formData.code}
                                            onChange={e => setFormData({ ...formData, code: e.target.value })}
                                            className="w-full rounded-2xl bg-muted py-4 pl-12 pr-4 text-sm font-bold border-none outline-none focus:ring-2 focus:ring-primary/20 transition-all tracking-[0.5em] text-center"
                                        />
                                    </div>
                                )}

                                {(mode === "login" || mode === "register" || mode === "reset") && (
                                    <div className="relative group">
                                        <Lock className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
                                        <input
                                            required
                                            type="password"
                                            placeholder="Contraseña"
                                            value={formData.password}
                                            onChange={e => setFormData({ ...formData, password: e.target.value })}
                                            className="w-full rounded-2xl bg-muted py-4 pl-12 pr-4 text-sm font-bold border-none outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                                        />
                                    </div>
                                )}
                            </motion.div>
                        </AnimatePresence>

                        <button
                            disabled={loading}
                            type="submit"
                            className="group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-primary py-4 text-sm font-black text-primary-foreground shadow-xl shadow-primary/20 active:scale-95 transition-all disabled:opacity-50"
                        >
                            <span className="z-10">
                                {loading ? "Procesando..." : (
                                    mode === "login" ? "Entrar" :
                                        mode === "register" ? "Crear Cuenta" :
                                            mode === "recover" ? "Enviar Código" : "Actualizar"
                                )}
                            </span>
                            <ArrowRight className="z-10 size-4 transition-transform group-hover:translate-x-1" />
                            <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                    </form>

                    <div className="mt-6 flex flex-col gap-3 text-center">
                        {mode === "login" ? (
                            <>
                                <button onClick={() => setMode("recover")} className="text-xs font-bold text-muted-foreground hover:text-primary transition-colors">
                                    ¿Olvidaste tu contraseña?
                                </button>
                                <button onClick={() => setMode("register")} className="text-xs font-bold text-foreground">
                                    ¿No tienes cuenta? <span className="text-primary">Regístrate</span>
                                </button>
                            </>
                        ) : (
                            <button
                                onClick={() => setMode("login")}
                                className="flex items-center justify-center gap-2 text-xs font-bold text-muted-foreground hover:text-primary transition-colors"
                            >
                                <ArrowLeft className="size-3" />
                                Volver al inicio
                            </button>
                        )}
                    </div>
                </motion.div>
            </div>
        </div>
    )
}
