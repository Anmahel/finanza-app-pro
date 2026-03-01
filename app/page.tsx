"use client" // <--- AGREGA ESTA LÍNEA AL PRINCIPIO
import { useState, useEffect } from "react"
import { DashboardHeader } from "@/components/dashboard/header"
import { BalanceCard } from "@/components/dashboard/balance-card"
import { IncomeExpenseCards } from "@/components/dashboard/income-expense-cards"
import { CapitalUsage } from "@/components/dashboard/capital-usage"
import { SpendingChart } from "@/components/dashboard/spending-chart"
import { Installments } from "@/components/dashboard/installments"
import { FixedServices } from "@/components/dashboard/fixed-services"
import { BottomNav } from "@/components/dashboard/bottom-nav"
import { IncomeManager } from "@/components/dashboard/IncomeManager"
import { ExpenseManager } from "@/components/dashboard/ExpenseManager";
import { ParcelaManager } from "@/components/dashboard/ParcelaManager";
import { ServiceManager } from "@/components/dashboard/ServiceManager";

import Login from "../components/auth/Login"

export default function Dashboard() {
  const [token, setToken] = useState<string | null>(null)
  const [userName, setUserName] = useState<string>("")
  const [isAuthChecking, setIsAuthChecking] = useState(true)

  // Este contador cambiará cada vez que agregues/edites/elimines
  const [refreshSignal, setRefreshSignal] = useState(0)
  const [activeTab, setActiveTab] = useState("Home")

  useEffect(() => {
    const storedToken = localStorage.getItem("token")
    const storedName = localStorage.getItem("userName")

    if (storedToken) {
      setToken(storedToken)
      setUserName(storedName || "Usuario")
    }
    setIsAuthChecking(false)

    const handleUpdate = () => {
      setRefreshSignal(prev => prev + 1)
    }

    window.addEventListener("dashboardUpdate", handleUpdate)
    return () => window.removeEventListener("dashboardUpdate", handleUpdate)
  }, [])

  const handleLogin = (newToken: string, name: string) => {
    localStorage.setItem("token", newToken)
    localStorage.setItem("userName", name)
    setToken(newToken)
    setUserName(name)
  }

  if (isAuthChecking) return null

  if (!token) {
    return <Login onLogin={handleLogin} />
  }

  const renderContent = () => {
    switch (activeTab) {
      case "Ingresos":
        return <IncomeManager key={`income-${refreshSignal}`} />
      case "Gastos":
        return <ExpenseManager key={`expense-${refreshSignal}`} />
      case "Parcelas":
        return <ParcelaManager key={`parcela-${refreshSignal}`} />
      case "Servicios":
        return <ServiceManager key={`service-${refreshSignal}`} />
      case "Home":
      default:
        return (
          <>
            <BalanceCard key={`balance-${refreshSignal}`} />
            <IncomeExpenseCards key={`cards-${refreshSignal}`} />
            <CapitalUsage key={`capital-${refreshSignal}`} />
            <SpendingChart key={`chart-${refreshSignal}`} />
            <Installments />
            <FixedServices />
          </>
        )
    }
  }

  return (
    <div className="mx-auto min-h-screen max-w-md bg-background">
      <div className="flex flex-col gap-4 pb-28">
        <DashboardHeader />
        {renderContent()}
      </div>
      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  )
}
