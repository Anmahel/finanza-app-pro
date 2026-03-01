import { useState, useEffect } from "react"

/**
 * Hook genérico para automatizar peticiones fetch y suscribirse a
 * eventos globales de actualización como 'dashboardUpdate'.
 */
export function useFetchWithRefresh<T>(url: string, dependencies: any[] = []) {
    const [data, setData] = useState<T | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<any>(null)

    const fetchData = async () => {
        try {
            setLoading(true)
            const res = await fetch(url)
            if (!res.ok) throw new Error("Error en la solicitud")
            const json = await res.json()
            setData(json)
        } catch (err) {
            console.error("Error cargando data:", err)
            setError(err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        if (!url) return;
        fetchData()

        const handleUpdate = () => fetchData()
        window.addEventListener("dashboardUpdate", handleUpdate)

        return () => {
            window.removeEventListener("dashboardUpdate", handleUpdate)
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [url, ...dependencies])

    return { data, loading, error, refetch: fetchData }
}
