"use client";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";
import { Expense, Income } from "@/types/index";
import { useSettings } from "@/contexts/SettingsContext";
import { useCategories } from "@/hooks/useCategories";
import { formatCurrency, getCategoryStyle } from "@/lib/utils";
import { PieChart as PieIcon, BarChart3 } from "lucide-react";

function formatCompactYAxis(val: number, symbol: string): string {
  if (val === 0) return `${symbol}0`;
  if (Math.abs(val) >= 1_000_000) {
    return `${symbol}${(val / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (Math.abs(val) >= 1_000) {
    return `${symbol}${Math.round(val / 1_000)}k`;
  }
  return `${symbol}${val}`;
}

interface SummaryChartsProps {
  expenses: Expense[];
  incomes: Income[];
  currentMonthExpenses?: Expense[];
}

interface ChartDataItem {
  name: string;
  value: number;
}

export function SummaryCharts({ expenses, incomes, currentMonthExpenses }: SummaryChartsProps) {
  const { translate, currencySymbol } = useSettings();
  const { categories } = useCategories("expense");

  const expensesForPie = currentMonthExpenses || expenses;

  // Process data for Expenses by Category
  const categoryData = expensesForPie.reduce((acc: ChartDataItem[], curr) => {
    const existing = acc.find((item) => item.name === curr.category);
    if (existing) {
      existing.value += curr.amount;
    } else {
      acc.push({ name: curr.category, value: curr.amount });
    }
    return acc;
  }, []);

  // Sort descending
  categoryData.sort((a, b) => b.value - a.value);

  // Process data for Income vs Expenses (Bar Chart)
  const monthlyData = [
    { name: translate("months.jan") || "Ene", income: 0, expenses: 0 },
    { name: translate("months.feb") || "Feb", income: 0, expenses: 0 },
    { name: translate("months.mar") || "Mar", income: 0, expenses: 0 },
    { name: translate("months.apr") || "Abr", income: 0, expenses: 0 },
    { name: translate("months.may") || "May", income: 0, expenses: 0 },
    { name: translate("months.jun") || "Jun", income: 0, expenses: 0 },
    { name: translate("months.jul") || "Jul", income: 0, expenses: 0 },
    { name: translate("months.aug") || "Ago", income: 0, expenses: 0 },
    { name: translate("months.sep") || "Sep", income: 0, expenses: 0 },
    { name: translate("months.oct") || "Oct", income: 0, expenses: 0 },
    { name: translate("months.nov") || "Nov", income: 0, expenses: 0 },
    { name: translate("months.dec") || "Dic", income: 0, expenses: 0 },
  ];

  const currentYear = new Date().getFullYear();

  expenses.forEach((e) => {
    const date = new Date(e.date);
    if (date.getFullYear() === currentYear && date.getMonth() >= 0 && date.getMonth() < 12) {
      monthlyData[date.getMonth()].expenses += e.amount;
    }
  });

  incomes.forEach((i) => {
    const date = new Date(i.date);
    if (date.getFullYear() === currentYear && date.getMonth() >= 0 && date.getMonth() < 12) {
      monthlyData[date.getMonth()].income += i.amount;
    }
  });

  const totalYearIncome = monthlyData.reduce((s, m) => s + m.income, 0);
  const totalYearExpense = monthlyData.reduce((s, m) => s + m.expenses, 0);
  const totalYearNet = totalYearIncome - totalYearExpense;

  const totalExpenseAmount = expensesForPie.reduce((acc, curr) => acc + curr.amount, 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Expenses by Category */}
      <div className="bg-card dark:bg-card/75 backdrop-blur-sm p-6 rounded-3xl shadow-card hover:shadow-card-hover border border-slate-200/90 dark:border-border/60 flex flex-col justify-between transition-all">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-action/10 text-action">
              <PieIcon size={18} />
            </div>
            <h3 className="text-base font-bold text-titles dark:text-foreground">
              {translate("summary.expensesByCategory")}
            </h3>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-secondary text-muted-foreground">
            {expensesForPie.length} {translate("common.transactions") || "transacciones"}
          </span>
        </div>

        {categoryData.length === 0 ? (
          <div className="h-[280px] flex items-center justify-center text-center text-muted-foreground text-sm">
            {translate("common.noData") || "No hay datos para este período"}
          </div>
        ) : (
          <div className="h-[260px] sm:h-[300px] w-full min-w-0 min-h-[260px] relative grow">
            <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={260}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={72}
                  outerRadius={95}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="none"
                >
                  {categoryData.map((entry: ChartDataItem, index: number) => {
                    const style = getCategoryStyle(entry.name, categories);
                    return <Cell key={`cell-${index}`} fill={style.hex} />;
                  })}
                </Pie>
                <Tooltip
                  formatter={(value: unknown) => [
                    `${currencySymbol}${formatCurrency(Number(value))}`,
                    "Total",
                  ]}
                  contentStyle={{
                    backgroundColor: "rgba(15, 23, 42, 0.9)",
                    color: "#ffffff",
                    borderRadius: "14px",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                    boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.3)",
                    padding: "8px 14px",
                    fontSize: "12px",
                    fontWeight: 600,
                  }}
                  itemStyle={{ color: "#ffffff" }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={40}
                  iconType="circle"
                  iconSize={8}
                  formatter={(value) => (
                    <span className="text-xs text-secondary-titles dark:text-muted-foreground font-medium">
                      {translate(`categories.${value}`) || value}
                    </span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Central Total Label */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none pb-10">
              <span className="text-[11px] text-muted-foreground font-bold uppercase tracking-wider">
                Total
              </span>
              <span className="text-lg font-black text-titles dark:text-foreground">
                {currencySymbol}
                {formatCurrency(totalExpenseAmount)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Income vs Expenses Bar Chart */}
      <div className="bg-card dark:bg-card/75 backdrop-blur-sm p-6 rounded-3xl shadow-card hover:shadow-card-hover border border-slate-200/90 dark:border-border/60 flex flex-col justify-between transition-all">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <BarChart3 size={18} />
            </div>
            <h3 className="text-base font-bold text-titles dark:text-foreground">
              {translate("summary.incomeVsExpenses")}
            </h3>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-secondary text-muted-foreground">
            {currentYear}
          </span>
        </div>

        {/* Annual Summary Strip */}
        <div className="grid grid-cols-3 gap-2 mb-4 p-3 rounded-2xl bg-secondary/45 border border-border/50">
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {translate("summary.income")}
            </span>
            <span className="block font-mono tabular-nums text-xs sm:text-sm font-extrabold text-emerald-600 dark:text-emerald-400 truncate">
              +{currencySymbol}
              {formatCurrency(totalYearIncome)}
            </span>
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {translate("summary.expenses")}
            </span>
            <span className="block font-mono tabular-nums text-xs sm:text-sm font-extrabold text-rose-600 dark:text-rose-400 truncate">
              -{currencySymbol}
              {formatCurrency(totalYearExpense)}
            </span>
          </div>
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              {translate("summary.balance")}
            </span>
            <span
              className={`block font-mono tabular-nums text-xs sm:text-sm font-extrabold truncate ${
                totalYearNet >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {totalYearNet >= 0 ? "+" : ""}
              {currencySymbol}
              {formatCurrency(totalYearNet)}
            </span>
          </div>
        </div>

        <div className="h-[240px] sm:h-[260px] w-full min-w-0 min-h-[240px] grow">
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={240}>
            <BarChart data={monthlyData} margin={{ top: 6, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="currentColor"
                strokeOpacity={0.06}
              />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "currentColor", opacity: 0.6 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "currentColor", opacity: 0.6 }}
                tickFormatter={(val) => formatCompactYAxis(Number(val), currencySymbol)}
              />
              <Tooltip
                cursor={{ fill: "rgba(59, 130, 246, 0.05)" }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  const inc = Number(payload.find((p) => p.dataKey === "income")?.value ?? 0);
                  const exp = Number(payload.find((p) => p.dataKey === "expenses")?.value ?? 0);
                  const net = inc - exp;
                  return (
                    <div className="rounded-2xl bg-slate-900/95 text-white border border-white/10 shadow-xl px-3.5 py-2.5 text-xs space-y-1.5 min-w-[165px]">
                      <p className="font-bold text-slate-200 border-b border-white/10 pb-1">
                        {label} {currentYear}
                      </p>
                      <div className="flex justify-between gap-4">
                        <span className="text-emerald-400 font-semibold">
                          {translate("summary.income")}:
                        </span>
                        <span className="font-mono font-bold">
                          +{currencySymbol}
                          {formatCurrency(inc)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-rose-400 font-semibold">
                          {translate("summary.expenses")}:
                        </span>
                        <span className="font-mono font-bold">
                          -{currencySymbol}
                          {formatCurrency(exp)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4 border-t border-white/10 pt-1">
                        <span className="text-slate-300 font-semibold">Balance:</span>
                        <span
                          className={`font-mono font-extrabold ${
                            net >= 0 ? "text-emerald-300" : "text-rose-300"
                          }`}
                        >
                          {net >= 0 ? "+" : ""}
                          {currencySymbol}
                          {formatCurrency(net)}
                        </span>
                      </div>
                    </div>
                  );
                }}
              />
              <Legend
                verticalAlign="top"
                align="right"
                height={30}
                iconType="circle"
                iconSize={8}
                formatter={(value) => (
                  <span className="text-xs text-secondary-titles dark:text-muted-foreground font-medium">
                    {value}
                  </span>
                )}
              />
              <Bar
                dataKey="income"
                name={translate("summary.income")}
                fill="#10b981"
                radius={[6, 6, 0, 0]}
                barSize={12}
              />
              <Bar
                dataKey="expenses"
                name={translate("summary.expenses")}
                fill="#f43f5e"
                radius={[6, 6, 0, 0]}
                barSize={12}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
