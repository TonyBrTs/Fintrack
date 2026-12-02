"use client";

import { KPICard } from "@/components/ui/KPICard";
import { Calendar, CloudOff, FileText, RefreshCw } from "lucide-react";
import {
  KPIBalanceIcon,
  NavIncomeIcon,
  NavExpensesIcon,
  KPISavingsIcon,
  NavGoalsIcon,
} from "@/components/ui/AppIcons";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSettings } from "@/contexts/SettingsContext";
import { useAuth } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useState, useEffect, useCallback } from "react";
import { safeFetch } from "@/lib/api";
import type { Expense, Income, Goal } from "@/types/index";
import { formatCurrency } from "@/lib/utils";
import { SummaryCharts } from "@/components/SummaryCharts";
import { RecentTransactions } from "@/components/RecentTransactions";
import { FinancialInsights } from "@/components/FinancialInsights";
import { PageLoadingState } from "@/components/ui/PageLoadingState";
import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";

export default function SummaryPage() {
  const { currencySymbol, translate, language } = useSettings();
  const { user } = useAuth();
  const prefersReduced = useReducedMotion();
  const isEs = language === "es";
  const [expenses, setExpenses] = useState<Expense[] | null>(null);
  const [incomes, setIncomes] = useState<Income[] | null>(null);
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setRetryAttempt] = useState(0);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });

  const generateMonthOptions = () => {
    const options = [{ value: "all", label: translate("common.allTime") || "Todo el tiempo" }];
    const date = new Date();
    for (let i = 0; i < 12; i++) {
      const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const label = date.toLocaleDateString(undefined, {
        month: "long",
        year: "numeric",
      });
      options.push({
        value,
        label: label.charAt(0).toUpperCase() + label.slice(1),
      });
      date.setMonth(date.getMonth() - 1);
    }
    return options;
  };

  const maxRetries = 4;

  const fetchData = useCallback(async (isManual = false) => {
    if (isManual) {
      setRetryAttempt(0);
      setFetchError(null);
    }
    setLoading(true);

    try {
      const [expensesRes, incomesRes, goalsRes] = await Promise.all([
        safeFetch<Expense[]>("/api/expenses", { timeoutMs: 15000 }),
        safeFetch<Income[]>("/api/incomes", { timeoutMs: 15000 }),
        safeFetch<Goal[]>("/api/goals", { timeoutMs: 15000 }),
      ]);

      if (expensesRes.ok && incomesRes.ok) {
        setExpenses(Array.isArray(expensesRes.data) ? expensesRes.data : []);
        setIncomes(Array.isArray(incomesRes.data) ? incomesRes.data : []);
        setGoals(Array.isArray(goalsRes.data) ? goalsRes.data : []);
        setFetchError(null);
        setLoading(false);
        setRetryAttempt(0);
        return;
      }

      if (expensesRes.isUnauthorized || incomesRes.isUnauthorized) {
        setFetchError("Tu sesión ha expirado o necesitas iniciar sesión.");
        setLoading(false);
        return;
      }

      // Auto-retry if server is warming up or connection is delayed
      setRetryAttempt((prev) => {
        const next = prev + 1;
        if (next <= maxRetries) {
          setTimeout(() => {
            fetchData(false);
          }, 2500);
        } else {
          setLoading(false);
          setFetchError(
            expensesRes.error ||
              incomesRes.error ||
              "El servidor tardó en responder. Por favor, reintenta la conexión."
          );
        }
        return next;
      });
    } catch {
      setRetryAttempt((prev) => {
        const next = prev + 1;
        if (next <= maxRetries) {
          setTimeout(() => {
            fetchData(false);
          }, 2500);
        } else {
          setLoading(false);
          setFetchError("No se pudo comunicar con el servidor en este momento.");
        }
        return next;
      });
    }
  }, []);

  useEffect(() => {
    if (!user) {
      setExpenses([]);
      setIncomes([]);
      setGoals([]);
      setLoading(false);
      return;
    }

    fetchData(true);
  }, [user?.id, fetchData]);

  const currentExpenses = Array.isArray(expenses) ? expenses : [];
  const currentIncomes = Array.isArray(incomes) ? incomes : [];
  const currentGoals = Array.isArray(goals) ? goals : [];

  const totalExpensesAllTime = currentExpenses.reduce((acc, curr) => acc + curr.amount, 0);
  const totalIncomesAllTime = currentIncomes.reduce((acc, curr) => acc + curr.amount, 0);
  const balance = totalIncomesAllTime - totalExpensesAllTime;

  // Filtering Logic
  const filteredExpenses =
    selectedMonth === "all"
      ? currentExpenses
      : currentExpenses.filter((e) => {
          const d = new Date(e.date);
          const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
          return monthKey === selectedMonth;
        });

  const filteredIncomes =
    selectedMonth === "all"
      ? currentIncomes
      : currentIncomes.filter((i) => {
          const d = new Date(i.date);
          const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
          return monthKey === selectedMonth;
        });

  const totalExpensesFiltered = filteredExpenses.reduce((acc, curr) => acc + curr.amount, 0);
  const totalIncomesFiltered = filteredIncomes.reduce((acc, curr) => acc + curr.amount, 0);

  const netSavingPercentFiltered =
    totalIncomesFiltered > 0
      ? ((totalIncomesFiltered - totalExpensesFiltered) / totalIncomesFiltered) * 100
      : 0;

  if ((loading && expenses === null) || (expenses === null && !fetchError)) {
    return (
      <ProtectedRoute>
        <PageLoadingState
          message={isEs ? "Cargando tus finanzas..." : "Loading your finances..."}
        />
      </ProtectedRoute>
    );
  }

  if (fetchError && expenses === null) {
    return (
      <ProtectedRoute>
        <DashboardErrorState error={fetchError} onRetry={() => fetchData(true)} />
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <div className="space-y-5 sm:space-y-8 max-w-7xl mx-auto">
        {/* Header & Filter */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 sm:gap-4 pb-3 sm:pb-5 border-b border-border/40">
          <div className="flex items-center justify-between gap-3 sm:block sm:space-y-1">
            <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-foreground">
              {translate("nav.summary") || "Resumen"}
            </h1>
            <p className="hidden sm:block text-sm text-muted-foreground mt-1.5 leading-relaxed max-w-lg">
              {translate("common.summaryDescription") ||
                "Visualiza tu salud financiera de un vistazo: saldo, movimientos y metas del período."}
            </p>
            <div className="sm:hidden shrink-0 w-[168px]">
              <Select value={selectedMonth} onValueChange={setSelectedMonth}>
                <SelectTrigger className="w-full min-h-[40px] rounded-xl bg-card border-border/80 font-semibold text-xs">
                  <div className="flex items-center gap-1.5 truncate">
                    <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    <SelectValue placeholder="Mes" />
                  </div>
                </SelectTrigger>
                <SelectContent>
                  {generateMonthOptions().map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="hidden sm:flex shrink-0 items-center gap-2">
            <Select value={selectedMonth} onValueChange={setSelectedMonth}>
              <SelectTrigger className="w-[210px] data-[size=default]:h-11 rounded-xl bg-card border-border font-medium text-sm">
                <div className="flex items-center gap-2 truncate">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <SelectValue placeholder="Seleccionar mes" />
                </div>
              </SelectTrigger>
              <SelectContent>
                {generateMonthOptions().map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Link
              href="/reports"
              data-tour="web-reports-btn"
              className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-action"
            >
              <FileText size={16} aria-hidden="true" className="shrink-0 text-action" />
              {translate("nav.reports")}
            </Link>
          </div>
        </div>

        {/* Mobile Native Financial Summary (< sm) */}
        <section className="sm:hidden space-y-2.5">
          {/* Hero Balance Card */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="bg-card border border-border/80 rounded-2xl p-4 shadow-xs space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                {translate("summary.balance")}
              </span>
              <span
                className={`inline-flex items-center gap-1 font-mono tabular-nums text-[11px] font-bold px-2 py-0.5 rounded-lg ${
                  netSavingPercentFiltered >= 20
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                }`}
              >
                <KPISavingsIcon size={12} />
                {isEs ? "Ahorro" : "Savings"} {netSavingPercentFiltered.toFixed(0)}%
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <p className="font-mono tabular-nums text-2xl font-black tracking-tight text-foreground">
                {currencySymbol}
                {formatCurrency(balance)}
              </p>
              <span
                className={`text-[11px] font-semibold ${
                  balance >= 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                }`}
              >
                {balance >= 0 ? (isEs ? "Positivo" : "Healthy") : isEs ? "Negativo" : "Negative"}
              </span>
            </div>
          </motion.div>

          {/* 2-Column Income & Expenses Strip */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, delay: prefersReduced ? 0 : 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="grid grid-cols-2 gap-2.5"
          >
            <Link
              href="/incomes"
              className="bg-card border border-border/80 rounded-2xl p-3.5 shadow-xs space-y-1 active:bg-secondary/60 transition-colors touch-manipulation"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground truncate">
                  {translate("summary.income")}
                </span>
                <NavIncomeIcon size={15} className="text-emerald-500 shrink-0" />
              </div>
              <p className="font-mono tabular-nums text-base font-extrabold text-emerald-600 dark:text-emerald-400 truncate">
                +{currencySymbol}
                {formatCurrency(totalIncomesFiltered)}
              </p>
              <span className="block text-[11px] text-muted-foreground font-medium">
                {filteredIncomes.length} {isEs ? "ingresos" : "incomes"}
              </span>
            </Link>

            <Link
              href="/expenses"
              className="bg-card border border-border/80 rounded-2xl p-3.5 shadow-xs space-y-1 active:bg-secondary/60 transition-colors touch-manipulation"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground truncate">
                  {translate("summary.expenses")}
                </span>
                <NavExpensesIcon size={15} className="text-rose-500 shrink-0" />
              </div>
              <p className="font-mono tabular-nums text-base font-extrabold text-rose-600 dark:text-rose-400 truncate">
                -{currencySymbol}
                {formatCurrency(totalExpensesFiltered)}
              </p>
              <span className="block text-[11px] text-muted-foreground font-medium">
                {filteredExpenses.length} {isEs ? "gastos" : "expenses"}
              </span>
            </Link>
          </motion.div>
        </section>

        {/* Desktop KPI Cards Row (>= sm) */}
        <section
          data-tour="web-summary-kpis"
          className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5"
        >
          <KPICard
            index={0}
            title={translate("summary.balance")}
            amount={`${currencySymbol}${formatCurrency(balance)}`}
            trend={balance >= 0 ? "Estado óptimo" : "Balance negativo"}
            trendType={balance >= 0 ? "up" : "down"}
            icon={<KPIBalanceIcon size={24} className="text-action dark:text-blue-400" />}
          />
          <KPICard
            index={1}
            title={translate("summary.income")}
            amount={`${currencySymbol}${formatCurrency(totalIncomesFiltered)}`}
            trend={`${filteredIncomes.length} ingresos`}
            trendType="up"
            icon={<NavIncomeIcon size={24} className="text-emerald-500" />}
          />
          <KPICard
            index={2}
            title={translate("summary.expenses")}
            amount={`${currencySymbol}${formatCurrency(totalExpensesFiltered)}`}
            trend={`${filteredExpenses.length} gastos`}
            trendType="down"
            icon={<NavExpensesIcon size={24} className="text-rose-500" />}
          />
          <KPICard
            index={3}
            title={translate("summary.savings")}
            amount={`${netSavingPercentFiltered.toFixed(1)}%`}
            trend={netSavingPercentFiltered >= 20 ? "Excelente" : "Ajustado"}
            trendType={netSavingPercentFiltered >= 20 ? "up" : "neutral"}
            icon={<KPISavingsIcon size={24} className="text-amber-500" />}
          />
        </section>

        {/* Recent Activity & Goals Row */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <RecentTransactions expenses={filteredExpenses} incomes={filteredIncomes} />
          </div>

          {/* Goals Progress in Summary */}
          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: prefersReduced ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="bg-card/90 dark:bg-card/75 backdrop-blur-sm p-6 lg:p-5 rounded-3xl border border-border/80 dark:border-border/60 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between lg:max-h-[235px]"
          >
            <div>
              <div className="flex items-center justify-between mb-5 lg:mb-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 bg-amber-500/10 text-amber-500 rounded-xl">
                    <NavGoalsIcon size={18} />
                  </div>
                  <h2 className="text-base font-bold text-titles dark:text-foreground">
                    {translate("nav.goals")}
                  </h2>
                </div>
                <Link
                  href="/goals"
                  className="text-xs font-bold text-action dark:text-blue-400 hover:underline flex items-center gap-1"
                >
                  Ver todas →
                </Link>
              </div>

              {currentGoals.length === 0 ? (
                <div className="py-8 lg:py-6 flex flex-col items-center justify-center text-center">
                  <NavGoalsIcon size={36} className="text-muted-foreground opacity-25 mb-2" />
                  <p className="text-xs text-muted-foreground">
                    {translate("goals.emptyState") || "No tienes metas registradas"}
                  </p>
                </div>
              ) : (
                <div className="space-y-4 lg:space-y-2 lg:max-h-[140px] lg:overflow-y-auto lg:pr-1 scrollbar-thin">
                  {currentGoals.slice(0, 6).map((goal) => {
                    const progress = Math.min(
                      (goal.current_amount / goal.target_amount) * 100,
                      100
                    );
                    return (
                      <div
                        key={goal.id}
                        className="space-y-1.5 lg:space-y-1 p-3 lg:p-2.5 rounded-2xl lg:rounded-xl bg-secondary/40 border border-border/40"
                      >
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold truncate pr-2 min-w-0 text-titles dark:text-foreground">
                            {goal.name}
                          </span>
                          <span className="font-extrabold shrink-0 text-action dark:text-blue-400">
                            {progress.toFixed(0)}%
                          </span>
                        </div>
                        <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            className="h-full bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 rounded-full"
                            transition={{ duration: 0.8, ease: "easeOut" }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-muted-foreground font-medium">
                          <span>
                            {currencySymbol}
                            {formatCurrency(goal.current_amount)}
                          </span>
                          <span>
                            de {currencySymbol}
                            {formatCurrency(goal.target_amount)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {currentGoals.length > 6 && (
              <p className="text-[11px] text-center text-muted-foreground pt-4 lg:pt-2 border-t border-border/40 mt-4 lg:mt-2">
                + {currentGoals.length - 6} metas activas en tu lista
              </p>
            )}
          </motion.div>
        </section>

        {/* Main Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Charts Column */}
          <div className="lg:col-span-2 space-y-8">
            <SummaryCharts
              expenses={currentExpenses}
              incomes={currentIncomes}
              currentMonthExpenses={filteredExpenses}
            />
          </div>

          {/* Sidebar Column (Insights only now) */}
          <div className="space-y-8">
            <FinancialInsights
              expenses={filteredExpenses}
              incomes={filteredIncomes}
              goals={currentGoals}
            />
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

function DashboardErrorState({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="max-w-xl mx-auto py-16 px-4 text-center">
      <div className="relative overflow-hidden rounded-3xl p-8 sm:p-10 bg-white/95 dark:bg-[#0d1322]/90 border border-slate-200/90 dark:border-white/10 shadow-2xl backdrop-blur-xl space-y-6">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/10 dark:bg-amber-500/15 border border-amber-500/20 flex items-center justify-center text-amber-500">
          <CloudOff size={32} />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Servidor en proceso de inicio
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{error}</p>
        </div>
        <div className="pt-2">
          <button
            onClick={onRetry}
            className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-500/20 transition-all cursor-pointer inline-flex items-center justify-center gap-2 active:scale-95"
          >
            <RefreshCw size={16} />
            Reintentar conexión
          </button>
        </div>
      </div>
    </div>
  );
}
