"use client";

import { useState } from "react";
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
import { CategoryIcon } from "@/components/categories/CategoryIcon";
import { formatCurrency, getCategoryStyle } from "@/lib/utils";
import { PieChart as PieIcon, BarChart3, ChevronDown, ChevronUp } from "lucide-react";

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
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);
  const [showAllCategories, setShowAllCategories] = useState(false);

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

  const totalExpenseAmount = expensesForPie.reduce((acc, curr) => acc + curr.amount, 0);

  // Keep donut clean: Top 5 slices + grouped "Otros" when there are > 6 categories
  const MAX_DONUT_SLICES = 5;
  const donutData: Array<ChartDataItem & { isOthers?: boolean; hex: string }> =
    categoryData.length > MAX_DONUT_SLICES + 1
      ? [
          ...categoryData.slice(0, MAX_DONUT_SLICES).map((item) => ({
            ...item,
            hex: getCategoryStyle(item.name, categories).hex,
          })),
          {
            name: "__others__",
            value: categoryData
              .slice(MAX_DONUT_SLICES)
              .reduce((sum, item) => sum + item.value, 0),
            isOthers: true,
            hex: "#64748b",
          },
        ]
      : categoryData.map((item) => ({
          ...item,
          hex: getCategoryStyle(item.name, categories).hex,
        }));

  const topSliceNames = new Set(donutData.filter((d) => !d.isOthers).map((d) => d.name));

  const activeCategoryItem = hoveredCategory
    ? categoryData.find((item) => item.name === hoveredCategory) ??
      (hoveredCategory === "__others__"
        ? donutData.find((item) => item.isOthers)
        : undefined)
    : undefined;

  const visibleListCategories = showAllCategories
    ? categoryData
    : categoryData.slice(0, MAX_DONUT_SLICES);
  const hiddenCategoriesCount = Math.max(0, categoryData.length - MAX_DONUT_SLICES);

  const getCategoryDisplayName = (rawName: string) => {
    if (rawName === "__others__") {
      return `${translate("categories.Otros") || "Otros"} (${hiddenCategoriesCount})`;
    }
    const translated = translate(`categories.${rawName}`);
    return translated && translated !== `categories.${rawName}` ? translated : rawName;
  };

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

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Expenses by Category */}
      <div className="bg-card dark:bg-card/75 backdrop-blur-sm p-6 rounded-3xl shadow-card hover:shadow-card-hover border border-slate-200/90 dark:border-border/60 flex flex-col justify-between transition-all overflow-hidden">
        <div className="flex justify-between items-center mb-5">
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
          <div className="flex flex-col items-center gap-5 grow">
            {/* Donut Chart */}
            <div className="relative w-[188px] h-[188px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    cx="50%"
                    cy="50%"
                    innerRadius={64}
                    outerRadius={86}
                    paddingAngle={3}
                    cornerRadius={5}
                    dataKey="value"
                    stroke="none"
                    onMouseEnter={(_, index) => {
                      const slice = donutData[index];
                      if (slice) setHoveredCategory(slice.name);
                    }}
                    onMouseLeave={() => setHoveredCategory(null)}
                  >
                    {donutData.map((entry, index) => {
                      const isSliceActive =
                        hoveredCategory === entry.name ||
                        (Boolean(entry.isOthers) &&
                          hoveredCategory !== null &&
                          !topSliceNames.has(hoveredCategory));
                      const isDimmed = hoveredCategory !== null && !isSliceActive;
                      return (
                        <Cell
                          key={`cell-${entry.name}-${index}`}
                          fill={entry.hex}
                          fillOpacity={isDimmed ? 0.28 : 1}
                          style={{ transition: "fill-opacity 180ms ease", cursor: "pointer" }}
                        />
                      );
                    })}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>

              {/* Central Dynamic Label */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-5 text-center">
                <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider truncate max-w-[106px]">
                  {activeCategoryItem
                    ? getCategoryDisplayName(activeCategoryItem.name)
                    : "Total"}
                </span>
                <span className="font-mono tabular-nums text-[15px] font-extrabold text-titles dark:text-foreground leading-tight mt-0.5 max-w-[112px] truncate">
                  {currencySymbol}
                  {formatCurrency(
                    activeCategoryItem ? activeCategoryItem.value : totalExpenseAmount
                  )}
                </span>
                {activeCategoryItem && totalExpenseAmount > 0 && (
                  <span className="font-mono tabular-nums text-[11px] font-bold text-muted-foreground mt-0.5">
                    {((activeCategoryItem.value / totalExpenseAmount) * 100).toFixed(1)}%
                  </span>
                )}
              </div>
            </div>

            {/* Full-Width Ranked Category Breakdown List */}
            <div className="w-full min-w-0 flex flex-col gap-2">
              <div
                className={
                  showAllCategories
                    ? "flex flex-col gap-2 max-h-[260px] overflow-y-auto pr-1"
                    : "flex flex-col gap-2"
                }
              >
                {visibleListCategories.map((item) => {
                  const style = getCategoryStyle(item.name, categories);
                  const pct =
                    totalExpenseAmount > 0 ? (item.value / totalExpenseAmount) * 100 : 0;
                  const isHighlighted =
                    hoveredCategory === item.name ||
                    (hoveredCategory === "__others__" && !topSliceNames.has(item.name));
                  const isDimmed = hoveredCategory !== null && !isHighlighted;

                  return (
                    <div
                      key={item.name}
                      onMouseEnter={() => setHoveredCategory(item.name)}
                      onMouseLeave={() => setHoveredCategory(null)}
                      className={`group rounded-xl px-3 py-2 transition-all cursor-default border ${
                        isHighlighted
                          ? "bg-secondary/75 border-border"
                          : "bg-secondary/30 hover:bg-secondary/60 border-transparent"
                      } ${isDimmed ? "opacity-55" : "opacity-100"}`}
                    >
                      <div className="flex items-center justify-between gap-3 mb-1.5">
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border ${style.bg} ${style.text} ${style.border}`}
                          >
                            <CategoryIcon
                              category={item.name}
                              categories={categories}
                              size={13}
                            />
                          </span>
                          <span className="text-xs font-semibold text-titles dark:text-foreground truncate">
                            {getCategoryDisplayName(item.name)}
                          </span>
                        </div>

                        <div className="flex items-baseline gap-2.5 shrink-0">
                          <span className="font-mono tabular-nums text-xs font-bold text-titles dark:text-foreground whitespace-nowrap">
                            {currencySymbol}
                            {formatCurrency(item.value)}
                          </span>
                          <span className="font-mono tabular-nums text-[11px] font-semibold text-muted-foreground w-9 text-right whitespace-nowrap">
                            {pct < 1 ? "<1%" : `${Math.round(pct)}%`}
                          </span>
                        </div>
                      </div>

                      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.max(pct, 2)}%`,
                            backgroundColor: style.hex,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {hiddenCategoriesCount > 0 && (
                <button
                  type="button"
                  onClick={() => setShowAllCategories((prev) => !prev)}
                  className="mt-0.5 inline-flex items-center justify-center gap-1.5 self-center rounded-xl px-3 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-secondary/70 transition-colors cursor-pointer"
                >
                  {showAllCategories ? (
                    <>
                      <span>Mostrar menos</span>
                      <ChevronUp size={14} />
                    </>
                  ) : (
                    <>
                      <span>
                        Ver {hiddenCategoriesCount} categorías más ({categoryData.length} total)
                      </span>
                      <ChevronDown size={14} />
                    </>
                  )}
                </button>
              )}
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
