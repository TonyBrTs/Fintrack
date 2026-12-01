"use client";

import { Expense, Income } from "@/types/index";
import { useSettings } from "@/contexts/SettingsContext";
import { useCategories } from "@/hooks/useCategories";
import { formatCurrency, getCategoryStyle, cn, formatDateDDMMYYYY } from "@/lib/utils";
import { ArrowLeftRight, ChevronLeft, ChevronRight, Repeat } from "lucide-react";
import { CategoryAvatar, CategoryIcon } from "@/components/categories/CategoryIcon";
import { Badge } from "@/components/ui/Badge";
import Link from "next/link";
import { useRef, useState, useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

interface Transaction extends Partial<Expense>, Partial<Income> {
  id: string;
  amount: number;
  date: Date | string;
  description: string;
  payment_method: string;
  type: "income" | "expense";
}

interface RecentTransactionsProps {
  expenses: Expense[];
  incomes: Income[];
}

export function RecentTransactions({ expenses, incomes }: RecentTransactionsProps) {
  const { translate, currencySymbol, language } = useSettings();
  const { categories } = useCategories();
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const [cardsPerPage, setCardsPerPage] = useState(2);
  const [pageIndex, setPageIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [isPaused, setIsPaused] = useState(false);

  // Combine and sort by date
  const allTransactions = [
    ...expenses.map((e) => ({ ...e, type: "expense" as const })),
    ...incomes.map((i) => ({ ...i, type: "income" as const })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const recent = allTransactions.slice(0, 8);

  // Measure container width so only whole cards are rendered (never clipped)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateLayout = (width: number) => {
      // Each card needs ~270px + 16px gap to look spacious and never truncate awkwardly
      const fit = Math.max(1, Math.min(3, Math.floor((width + 16) / 286)));
      setCardsPerPage(fit);
    };

    updateLayout(el.clientWidth);

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          updateLayout(entry.contentRect.width);
        }
      });
      observer.observe(el);
      return () => observer.disconnect();
    }

    const onResize = () => updateLayout(el.clientWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const totalPages = Math.max(1, Math.ceil(recent.length / cardsPerPage));
  const safePageIndex = Math.min(pageIndex, totalPages - 1);

  useEffect(() => {
    if (pageIndex >= totalPages) {
      setPageIndex(0);
    }
  }, [pageIndex, totalPages]);

  // Auto-play loop effect across complete pages
  useEffect(() => {
    if (totalPages <= 1 || isPaused) return;

    const interval = setInterval(() => {
      setDirection(1);
      setPageIndex((prev) => (prev + 1) % totalPages);
    }, 4500);

    return () => clearInterval(interval);
  }, [totalPages, isPaused]);

  const handleScroll = (dir: "left" | "right") => {
    if (totalPages <= 1) return;
    setDirection(dir === "right" ? 1 : -1);
    setPageIndex((prev) =>
      dir === "right" ? (prev + 1) % totalPages : (prev - 1 + totalPages) % totalPages
    );
  };

  const visibleRecent = recent.slice(
    safePageIndex * cardsPerPage,
    safePageIndex * cardsPerPage + cardsPerPage
  );

  return (
    <div ref={containerRef} className="w-full">
      {/* Header with Navigation Controls */}
      <div className="flex items-center justify-between mb-3 sm:mb-4">
        <h3 className="text-xs font-bold flex items-center gap-2 uppercase tracking-wider text-muted-foreground">
          <ArrowLeftRight size={14} className="text-action" />
          {translate("summary.recentActivity")}
        </h3>

        <div className="flex items-center gap-2.5">
          {recent.length > 0 && (
            <span className="text-xs font-mono tabular-nums text-muted-foreground font-semibold px-2.5 py-1 rounded-xl bg-secondary/80 border border-border/50">
              {recent.length} {translate("common.recent")}
            </span>
          )}

          {/* Carousel Arrows (Desktop only, when multiple pages exist) */}
          {totalPages > 1 && (
            <div className="hidden md:flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleScroll("left")}
                className="w-8 h-8 rounded-xl bg-card/90 dark:bg-card/75 border border-border/80 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-all cursor-pointer shadow-xs active:scale-95"
                aria-label="Anterior (Loop)"
                title="Anterior"
              >
                <ChevronLeft size={16} strokeWidth={2.5} />
              </button>
              <button
                type="button"
                onClick={() => handleScroll("right")}
                className="w-8 h-8 rounded-xl bg-card/90 dark:bg-card/75 border border-border/80 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-all cursor-pointer shadow-xs active:scale-95"
                aria-label="Siguiente (Loop)"
                title="Siguiente"
              >
                <ChevronRight size={16} strokeWidth={2.5} />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Mobile: Vertical Native Transaction List (no horizontal scroll) */}
      <div className="md:hidden">
        {recent.length === 0 ? (
          <div className="w-full text-center py-8 bg-card border border-dashed border-border rounded-2xl text-muted-foreground">
            <p className="text-sm font-medium">
              {translate("common.noRecentActivity") || "Sin movimientos recientes"}
            </p>
          </div>
        ) : (
          <div className="bg-card border border-border/80 rounded-2xl overflow-hidden divide-y divide-border/50 shadow-xs">
            {recent.slice(0, 6).map((tx: Transaction) => {
              const isIncome = tx.type === "income";
              const isGoal = (tx as Expense).category === "Metas";
              const categoryKey = isIncome ? (tx as Income).source : (tx as Expense).category;
              const style = getCategoryStyle(categoryKey, categories);
              const label = isIncome
                ? translate(`sources.${categoryKey}`) || categoryKey
                : translate(`categories.${categoryKey}`) || categoryKey;
              const isRecurring = tx.id.startsWith("rec_") || tx.id.startsWith("rec-");

              return (
                <Link
                  key={`mobile-${tx.type}-${tx.id}`}
                  href={isIncome ? `/incomes?id=${tx.id}` : `/expenses?id=${tx.id}`}
                  className="flex items-center gap-3 px-3.5 py-3 min-h-[62px] hover:bg-secondary/40 active:bg-secondary/70 transition-colors touch-manipulation"
                >
                  <CategoryAvatar category={categoryKey} categories={categories} size="md" />

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-foreground truncate">
                        {isGoal
                          ? `${translate("goals.contributionToGoal")}: ${
                              tx.description.includes(": ")
                                ? tx.description.split(": ")[1]
                                : tx.description
                            }`
                          : tx.description.replace(/^\[Recurrente\]\s*/i, "")}
                      </span>
                      {isRecurring && <Repeat size={12} className="text-indigo-500 shrink-0" />}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground truncate">
                      <span className={cn("font-semibold truncate", style.text)}>{label}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums shrink-0">
                        {formatDateDDMMYYYY(tx.date)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={cn(
                        "font-mono tabular-nums text-sm font-extrabold",
                        isIncome
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-rose-600 dark:text-rose-400"
                      )}
                    >
                      {isIncome ? "+" : "-"}
                      {currencySymbol}
                      {formatCurrency(tx.amount)}
                    </span>
                    <ChevronRight size={15} className="text-muted-foreground/60 shrink-0" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Desktop: Exact-Fit Paginated Grid (never clips a card at the edge) */}
      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
        className="hidden md:block pt-1 pb-2 overflow-x-clip"
      >
        {recent.length === 0 ? (
          <div className="w-full text-center py-8 bg-card/60 dark:bg-card/40 rounded-2xl border border-dashed border-border text-muted-foreground">
            <p className="text-sm font-medium">
              {translate("common.noRecentActivity") || "Sin movimientos recientes"}
            </p>
          </div>
        ) : (
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={`${safePageIndex}-${cardsPerPage}`}
              custom={direction}
              initial={prefersReduced ? false : { opacity: 0, x: direction * 28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, x: direction * -28 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="grid gap-4"
              style={{
                gridTemplateColumns: `repeat(${cardsPerPage}, minmax(0, 1fr))`,
              }}
            >
              {visibleRecent.map((tx: Transaction, idx: number) => {
                const isIncome = tx.type === "income";
                const isGoal = (tx as Expense).category === "Metas";
                const categoryKey = isIncome ? (tx as Income).source : (tx as Expense).category;
                const style = getCategoryStyle(categoryKey, categories);

                return (
                  <motion.div
                    key={`${tx.type}-${tx.id}`}
                    initial={prefersReduced ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.28,
                      delay: prefersReduced ? 0 : idx * 0.04,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  >
                    <Link
                      href={isIncome ? `/incomes?id=${tx.id}` : `/expenses?id=${tx.id}`}
                      className="min-w-0 p-4 rounded-2xl bg-card dark:bg-card/75 backdrop-blur-sm border border-slate-200/90 dark:border-border/60 shadow-card hover:shadow-card-hover hover:-translate-y-1 hover:border-action/40 transition-all group cursor-pointer block"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <CategoryAvatar
                          category={categoryKey}
                          categories={categories}
                          size="md"
                          className="transition-transform group-hover:scale-110"
                        />
                        <Badge
                          variant="info"
                          className="bg-secondary text-secondary-foreground text-[10px] font-semibold border border-border/40"
                        >
                          {tx.payment_method}
                        </Badge>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <p className="font-bold text-sm truncate text-titles dark:text-foreground group-hover:text-action dark:group-hover:text-blue-400 transition-colors">
                            {isGoal
                              ? `${translate("goals.contributionToGoal")}: ${
                                  tx.description.includes(": ")
                                    ? tx.description.split(": ")[1]
                                    : tx.description
                                }`
                              : tx.description}
                          </p>
                          {(tx.id.startsWith("rec_") || tx.id.startsWith("rec-")) && (
                            <span
                              title={
                                language === "en"
                                  ? "Automatic recurring transaction"
                                  : "Transacción recurrente automática"
                              }
                              className="inline-flex items-center shrink-0 cursor-help"
                            >
                              <Repeat className="w-3.5 h-3.5 text-indigo-500" />
                            </span>
                          )}
                        </div>
                        <div className="flex justify-between items-end pt-1 border-t border-border/40">
                          <div className="min-w-0 pr-2">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <CategoryIcon
                                category={categoryKey}
                                categories={categories}
                                size={12}
                                className={style.text}
                              />
                              <p className={cn("text-[11px] font-semibold truncate max-w-[130px]", style.text)}>
                                {isIncome
                                  ? translate(`sources.${categoryKey}`) || categoryKey
                                  : translate(`categories.${categoryKey}`) || categoryKey}
                              </p>
                            </div>
                            <p className="text-[10px] font-mono tabular-nums text-muted-foreground/70">
                              {formatDateDDMMYYYY(tx.date)}
                            </p>
                          </div>
                          <p
                            className={`font-mono tabular-nums font-black text-base shrink-0 ${
                              isIncome
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-rose-600 dark:text-rose-400"
                            }`}
                          >
                            {isIncome ? "+" : "-"}
                            {currencySymbol}
                            {formatCurrency(tx.amount)}
                          </p>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Sleek Page Dots Indicator (Desktop only, when multiple pages exist) */}
      {totalPages > 1 && (
        <div className="hidden md:flex items-center justify-center gap-1.5 pt-2">
          {Array.from({ length: totalPages }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                setDirection(idx >= safePageIndex ? 1 : -1);
                setPageIndex(idx);
              }}
              aria-label={`Página ${idx + 1}`}
              className={cn(
                "h-1.5 rounded-full transition-all duration-200 cursor-pointer",
                idx === safePageIndex
                  ? "w-6 bg-action dark:bg-blue-500"
                  : "w-1.5 bg-secondary dark:bg-slate-700 hover:bg-muted-foreground/40"
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
