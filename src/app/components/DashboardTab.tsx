import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus, Flame, Sparkles, ArrowDown, Receipt,
  AlertTriangle, CheckCircle2, Target, TrendingUp
} from 'lucide-react';
import { Transaction, UserSettings, FIXED_CATEGORIES, formatCurrency } from '../types';
import { format, isToday } from 'date-fns';
import { CategoryIconBadge, formatCategoryLabel } from '../lib/icons';

interface BudgetInfo {
  dailyLimit: number;
  spentToday: number;
  monthlyPool: number;
  monthlyFixed: number;
  monthlySpent: number;
  daysLeftInMonth: number;
}

interface DashboardTabProps {
  settings: UserSettings;
  transactions: Transaction[];
  budgetInfo: BudgetInfo;
  onQuickEntry: () => void;
  onSelectTransaction: (t: Transaction) => void;
  puppyCelebration: boolean;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  settings, transactions, budgetInfo, onQuickEntry, onSelectTransaction, puppyCelebration
}) => {
  const { dailyLimit, spentToday, monthlyPool, monthlyFixed, monthlySpent } = budgetInfo;
  const safeToSpendNow = dailyLimit - spentToday;
  const isOverBudget = safeToSpendNow < 0;
  const gaugePercent = Math.max(0, Math.min(100, (safeToSpendNow / Math.max(1, dailyLimit)) * 100));
  const monthlySpendable = Math.max(0, monthlyPool - Math.max(monthlyFixed, (settings.fixedBills ?? []).reduce((s, b) => s + b.preset, 0)));
  const monthlyRemaining = Math.max(0, monthlySpendable - monthlySpent);

  const [tourDismissed, setTourDismissed] = useState(false);
  const isTourActive = transactions.length === 0 && !tourDismissed;

  useEffect(() => {
    if (transactions.length > 0) setTourDismissed(true);
  }, [transactions.length]);

  const streak = settings.streakCount || 0;

  const getStatusBanner = (): { text: string; Icon: React.ElementType; tint: string; iconColor: string } => {
    if (puppyCelebration) {
      return { text: "Logged. You're staying consistent!", Icon: CheckCircle2, tint: 'bg-emerald-50 border-emerald-100', iconColor: 'text-emerald-600' };
    }
    if (isOverBudget) {
      return { text: "Over today's limit — tomorrow's budget will auto-adjust.", Icon: AlertTriangle, tint: 'bg-amber-50 border-amber-100', iconColor: 'text-amber-600' };
    }
    if (safeToSpendNow < dailyLimit * 0.15) {
      return { text: "Close to today's limit — almost a perfect day.", Icon: TrendingUp, tint: 'bg-orange-50 border-orange-100', iconColor: 'text-orange-600' };
    }
    if (transactions.length === 0) {
      return { text: "Today's a fresh slate. Tap Quick Log to start tracking.", Icon: Sparkles, tint: 'bg-slate-50 border-slate-200/70', iconColor: 'text-orange-500' };
    }
    const primaryGoal = settings.savingsGoals?.find(g => !g.archivedAt);
    if (primaryGoal?.name) {
      return { text: `On track — "${primaryGoal.name}" is getting closer.`, Icon: Target, tint: 'bg-slate-50 border-slate-200/70', iconColor: 'text-orange-500' };
    }
    if (settings.savingsGoalName) {
      return { text: `On track — "${settings.savingsGoalName}" is getting closer.`, Icon: Target, tint: 'bg-slate-50 border-slate-200/70', iconColor: 'text-orange-500' };
    }
    return { text: 'Great pace — well within your daily budget.', Icon: Sparkles, tint: 'bg-slate-50 border-slate-200/70', iconColor: 'text-orange-500' };
  };

  const statusBanner = getStatusBanner();
  const StatusIcon = statusBanner.Icon;

  const todaysLogs = transactions.filter(t => isToday(new Date(t.date)));

  return (
    <div className="flex flex-col bg-white h-full overflow-hidden">
      {/* ── Spotlight Overlay ── */}
      <AnimatePresence>
        {isTourActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            onClick={() => setTourDismissed(true)}
            className="fixed inset-0 z-40 bg-slate-900/75 backdrop-blur-[2px] flex flex-col items-center justify-end pb-24 pointer-events-auto"
          >
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              onClick={e => e.stopPropagation()}
              className="flex flex-col items-center gap-3 mb-5 pointer-events-none"
            >
              <div className="bg-white rounded-2xl px-6 py-4 shadow-2xl max-w-xs text-center">
                <p className="text-base font-black text-slate-900 mb-1">Log your first expense</p>
                <p className="text-xs text-slate-500 leading-relaxed">
                  The faster you log, the clearer your daily safe-to-spend stays.
                </p>
              </div>
              <motion.div
                animate={{ y: [0, 7, 0] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
                className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-white"
              >
                <ArrowDown className="w-4 h-4" />
              </motion.div>
            </motion.div>

            <motion.button
              onClick={e => { e.stopPropagation(); onQuickEntry(); }}
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: [0.96, 1.02, 1], opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.5, scale: { repeat: Infinity, repeatDelay: 2, duration: 0.9, ease: 'easeInOut' } }}
              className="relative z-50 w-72 flex items-center justify-center gap-2 bg-slate-900 text-white font-bold text-base py-4 rounded-2xl shadow-2xl ring-4 ring-orange-400 ring-offset-4 ring-offset-transparent"
            >
              <Plus className="w-5 h-5" />
              Quick Log
            </motion.button>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2 }}
              className="text-white/50 text-xs mt-5 font-medium pointer-events-none"
            >
              Tap anywhere to dismiss
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Sticky Header ── */}
      <header className="flex-shrink-0 px-5 pt-5 pb-2 flex justify-between items-center relative z-20">
        <div className="font-black text-lg tracking-tight text-slate-900">
          Tap<span className="text-orange-500">Track</span>
        </div>
        <div className="flex items-center gap-2">
          {streak > 0 && (
            <div className="flex items-center gap-1 bg-orange-50 border border-orange-100 px-2.5 py-1 rounded-full">
              <Flame className="w-3.5 h-3.5 text-orange-500" />
              <span className="text-xs font-bold text-orange-600">{streak}d</span>
            </div>
          )}
        </div>
      </header>

      {/* ── Scrollable body ── */}
      <div className="flex-1 overflow-y-auto">
        {/* ════ ABOVE-FOLD HERO ════ */}
        <div
          className="flex flex-col items-center px-6 text-center"
          style={{ minHeight: 'calc(100svh - 140px)' }}
        >
          <div className="flex flex-col items-center justify-center flex-1 w-full">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400 mb-3">
              Safe to Spend Today
            </p>

            <AnimatePresence mode="wait">
              <motion.p
                key={safeToSpendNow.toFixed(0)}
                initial={{ opacity: 0, scale: 0.9, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 1.03 }}
                transition={{ type: 'spring', damping: 20, stiffness: 200 }}
                className={`font-black tabular-nums leading-none max-w-full overflow-hidden text-ellipsis whitespace-nowrap px-4 ${
                  isOverBudget ? 'text-slate-300' : 'text-slate-900'
                }`}
                style={(() => {
                  const len = formatCurrency(Math.abs(safeToSpendNow), settings.currency).length;
                  if (len > 14) return { fontSize: 'clamp(18px, 6vw, 36px)' };
                  if (len > 12) return { fontSize: 'clamp(22px, 8vw, 44px)' };
                  if (len > 9)  return { fontSize: 'clamp(28px, 10vw, 52px)' };
                  if (len > 6)  return { fontSize: 'clamp(34px, 12vw, 72px)' };
                  return { fontSize: 'clamp(40px, 15vw, 96px)' };
                })()}
              >
                {formatCurrency(Math.abs(safeToSpendNow), settings.currency)}
              </motion.p>
            </AnimatePresence>

            {isOverBudget && (
              <p className="text-xs text-amber-600 font-semibold mt-2">
                Overspent by {formatCurrency(Math.abs(safeToSpendNow), settings.currency)} — adjusts tomorrow
              </p>
            )}

            {/* Gauge bar */}
            <div className="w-48 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-5">
              <motion.div
                className={`h-full rounded-full ${isOverBudget ? 'bg-amber-300' : 'bg-gradient-to-r from-orange-400 to-orange-500'}`}
                initial={{ width: 0 }}
                animate={{ width: `${gaugePercent}%` }}
                transition={{ type: 'spring', damping: 22, stiffness: 80 }}
              />
            </div>

            {/* Spent today & Month summary pills */}
            <p className="text-xs text-slate-500 font-medium mt-2.5 tabular-nums">
              <span className="font-bold text-slate-700">{formatCurrency(spentToday, settings.currency)}</span> of{' '}
              {formatCurrency(dailyLimit, settings.currency)} spent today
            </p>
            <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-400 bg-slate-50 border border-slate-100 rounded-full px-3.5 py-1">
              <span>Month left: <strong className="text-slate-700 tabular-nums">{formatCurrency(monthlyRemaining, settings.currency)}</strong></span>
              <span className="text-slate-300">·</span>
              <span>Spent: <strong className="text-slate-700 tabular-nums">{formatCurrency(monthlySpent, settings.currency)}</strong></span>
            </div>

            {/* Shortfall Card */}
            {(settings.totalSaved ?? 0) < 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: 'spring', damping: 20, stiffness: 200, delay: 0.15 }}
                className="mt-4 w-full max-w-xs bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 text-left"
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-amber-900 leading-snug">
                      Bill overages from last cycle are covered from savings.
                    </p>
                    <p className="text-[11px] text-amber-700 font-semibold mt-1 tabular-nums">
                      Shortfall: {formatCurrency(Math.abs(settings.totalSaved), settings.currency)}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* ── BOTTOM STACK: Status Banner → Quick Log Button ── */}
          <div className="w-full flex flex-col items-center gap-3 pb-5 relative">
            <AnimatePresence mode="wait">
              <motion.div
                key={puppyCelebration ? 'celeb' : statusBanner.text}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.3 }}
                className={`flex items-center gap-3 w-full max-w-xs border rounded-2xl px-4 py-3 ${statusBanner.tint}`}
              >
                <motion.div
                  animate={puppyCelebration ? { scale: [1, 1.15, 1] } : {}}
                  transition={{ duration: 0.6 }}
                  className="w-8 h-8 rounded-xl bg-white shadow-xs flex items-center justify-center flex-shrink-0"
                >
                  <StatusIcon className={`w-4 h-4 ${statusBanner.iconColor}`} />
                </motion.div>
                <p className="text-xs text-slate-600 font-medium leading-snug text-left">
                  {statusBanner.text}
                </p>
              </motion.div>
            </AnimatePresence>

            <motion.button
              id="quick-log-btn"
              onClick={onQuickEntry}
              whileTap={{ scale: 0.96 }}
              whileHover={{ scale: 1.01 }}
              className="w-full max-w-xs flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-base py-4 rounded-2xl shadow-lg transition-colors"
            >
              <Plus className="w-5 h-5" />
              Quick Log
            </motion.button>
          </div>
        </div>

        {/* ════ BELOW-FOLD: TODAY'S LOGS ════ */}
        <div className="px-5 pb-8 space-y-3">
          <div className="flex items-center gap-3 pt-2">
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-400 whitespace-nowrap">
              Today's Logs
            </h3>
            <div className="flex-1 h-px bg-slate-100" />
            {todaysLogs.length > 0 && (
              <span className="text-[11px] font-medium text-slate-400">{todaysLogs.length} entries</span>
            )}
          </div>

          {todaysLogs.length === 0 ? (
            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 px-6 py-8 flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-white border border-slate-100 shadow-xs flex items-center justify-center mb-3">
                <Receipt className="w-5 h-5 text-slate-400" />
              </div>
              <p className="font-bold text-slate-700 text-sm mb-1">No logs yet today</p>
              <p className="text-xs text-slate-400 leading-relaxed mb-5">
                Tap Quick Log whenever you spend or receive money.
              </p>
              <button
                onClick={onQuickEntry}
                className="flex items-center gap-1.5 bg-slate-900 text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-md hover:bg-slate-800 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Quick Log
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {todaysLogs.map(t => {
                const effectiveAmount = t.amount / (t.splitBy || 1);
                const isFixedTxn = !t.isIncome && (FIXED_CATEGORIES.has(t.category) || t.isFixed);
                return (
                  <motion.div
                    key={t.id}
                    layout
                    onClick={() => onSelectTransaction(t)}
                    whileTap={{ scale: 0.98 }}
                    className="bg-white border border-slate-100 hover:border-slate-200 p-3.5 rounded-2xl shadow-xs flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CategoryIconBadge category={t.category} size="md" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-semibold text-slate-800 text-sm truncate">{formatCategoryLabel(t.category)}</p>
                          {isFixedTxn && (
                            <span className="text-[9px] bg-violet-100 text-violet-700 font-bold px-1.5 py-0.5 rounded-full flex-shrink-0">FIXED</span>
                          )}
                          {t.isIncome && (
                            <span className="text-[9px] bg-emerald-100 text-emerald-700 font-bold px-1.5 py-0.5 rounded-full flex-shrink-0">INCOME</span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 line-clamp-1">
                          {t.description || format(new Date(t.date), 'h:mm a')}
                        </p>
                      </div>
                    </div>
                    <p className={`font-bold text-sm tabular-nums pl-2 flex-shrink-0 ${t.isIncome ? 'text-emerald-600' : 'text-slate-700'}`}>
                      {t.isIncome ? '+' : ''}{formatCurrency(effectiveAmount, settings.currency)}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
