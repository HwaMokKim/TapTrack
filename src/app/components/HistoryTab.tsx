import React, { useState } from 'react';
import { motion } from 'motion/react';
import { format, isToday, isYesterday, isSameDay, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { SlidersHorizontal, X, Receipt, Search, Zap, CheckCircle2, Clock } from 'lucide-react';
import { Transaction, UserSettings, FIXED_CATEGORIES, formatCurrency } from '../types';
import { CategoryIconBadge, BillIconBadge, getCategoryVisual, formatCategoryLabel } from '../lib/icons';

interface HistoryTabProps {
  transactions: Transaction[];
  settings: UserSettings;
  onSelectTransaction: (t: Transaction) => void;
}

function getDayLabel(dateStr: string): string {
  const date = new Date(dateStr);
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(date, 'EEEE, d MMM');
}

interface DayGroup { label: string; date: Date; transactions: Transaction[]; }
interface MonthGroup { monthLabel: string; days: DayGroup[]; total: number; }

function groupTransactions(transactions: Transaction[], filterCat: string | null): MonthGroup[] {
  const filtered = filterCat === '__FIXED__'
    ? transactions.filter(t => !t.isIncome && (FIXED_CATEGORIES.has(t.category) || t.isFixed))
    : filterCat
      ? transactions.filter(t => t.category === filterCat)
      : transactions;

  const monthMap = new Map<string, MonthGroup>();
  const sorted = [...filtered].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  for (const t of sorted) {
    const date = new Date(t.date);
    const monthKey = format(date, 'MMMM yyyy');
    if (!monthMap.has(monthKey)) {
      monthMap.set(monthKey, { monthLabel: monthKey, days: [], total: 0 });
    }
    const monthGroup = monthMap.get(monthKey)!;
    // Exclude income from monthly spending total unless specifically filtering by an income category
    if (!t.isIncome || (filterCat && filterCat.startsWith('Income:'))) {
      monthGroup.total += t.amount / (t.splitBy || 1);
    }

    let dayGroup = monthGroup.days.find(d => isSameDay(d.date, date));
    if (!dayGroup) {
      dayGroup = { label: getDayLabel(t.date), date, transactions: [] };
      monthGroup.days.push(dayGroup);
    }
    dayGroup.transactions.push(t);
  }

  return Array.from(monthMap.values());
}

export const HistoryTab: React.FC<HistoryTabProps> = ({ transactions, settings, onSelectTransaction }) => {
  const [filterCat, setFilterCat] = useState<string | null>(null);

  const usedCategories = Array.from(new Set(transactions.map(t => t.category))).sort();
  const hasFixedTxns = transactions.some(t => !t.isIncome && (FIXED_CATEGORIES.has(t.category) || t.isFixed));
  const grouped = groupTransactions(transactions, filterCat);
  const filteredTotal = grouped.reduce((s, m) => s + m.total, 0);

  // Check preset fixed bills status for current month so they're always visible in History
  const now = new Date();
  const monthStart = startOfMonth(now);
  const monthEnd = endOfMonth(now);
  const thisMonthTxns = transactions.filter(t =>
    isWithinInterval(new Date(t.date), { start: monthStart, end: monthEnd })
  );
  const presetBills = (settings.fixedBills ?? []).filter(b => b.preset > 0);
  const billStatuses = presetBills.map(bill => {
    const logged = thisMonthTxns.some(t =>
      !t.isIncome && (
        t.linkedBillId === bill.id ||
        ((FIXED_CATEGORIES.has(t.category) || t.isFixed) &&
          (t.description || '').trim().toLowerCase() === bill.name.trim().toLowerCase())
      )
    );
    return { bill, logged };
  });

  return (
    <div className="flex flex-col bg-slate-50 min-h-full">
      {/* Sticky Header */}
      <div className="bg-white/95 backdrop-blur-md shadow-sm sticky top-0 z-10 border-b border-slate-100">
        <header className="px-5 pt-5 pb-3 flex items-center justify-between">
          <div>
            <h1 className="font-black text-xl text-slate-900 tracking-tight">History</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              {filterCat === '__FIXED__'
                ? `Fixed Bills · ${formatCurrency(filteredTotal, settings.currency)} total`
                : filterCat
                  ? `${formatCategoryLabel(filterCat)} · ${formatCurrency(filteredTotal, settings.currency)} total`
                  : 'All transactions & recurring bills'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {filterCat && (
              <button
                onClick={() => setFilterCat(null)}
                className="flex items-center gap-1 text-xs font-semibold text-orange-600 bg-orange-50 border border-orange-200 px-3 py-1.5 rounded-full"
              >
                <X className="w-3 h-3" /> Clear
              </button>
            )}
            <div className="w-8 h-8 rounded-full bg-slate-50 border border-slate-200/70 flex items-center justify-center">
              <SlidersHorizontal className="w-4 h-4 text-slate-400" />
            </div>
          </div>
        </header>

        {/* Category filter chips */}
        {(usedCategories.length > 0 || hasFixedTxns) && (
          <div className="px-4 pb-3 flex gap-2 overflow-x-auto scrollbar-none" style={{ WebkitOverflowScrolling: 'touch' }}>
            {hasFixedTxns && (
              <button
                onClick={() => setFilterCat(filterCat === '__FIXED__' ? null : '__FIXED__')}
                className={`flex-shrink-0 flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${
                  filterCat === '__FIXED__'
                    ? 'bg-violet-600 text-white border-transparent shadow-sm'
                    : 'bg-violet-50/70 text-violet-700 border-violet-200/70'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                Fixed Bills
              </button>
            )}
            {usedCategories.map(cat => {
              const isActive = filterCat === cat;
              const visual = getCategoryVisual(cat);
              const Icon = visual.icon;
              return (
                <button
                  key={cat}
                  onClick={() => setFilterCat(isActive ? null : cat)}
                  className={`flex-shrink-0 flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all ${
                    isActive
                      ? 'text-white border-transparent shadow-sm'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                  style={isActive ? { backgroundColor: visual.color } : {}}
                >
                  <Icon className="w-3.5 h-3.5" style={{ color: isActive ? '#ffffff' : visual.color }} />
                  {formatCategoryLabel(cat)}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="px-4 py-4 space-y-6 pb-8">
        {/* Preset Recurring Fixed Bills Card (always visible unless filtered to a non-fixed category) */}
        {presetBills.length > 0 && (!filterCat || filterCat === '__FIXED__') && (
          <div className="bg-white rounded-2xl border border-violet-100 shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-violet-50/60 border-b border-violet-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-violet-600" />
                <span className="text-xs font-bold text-violet-900 uppercase tracking-wider">
                  {format(now, 'MMMM')} Fixed Bills
                </span>
              </div>
              <span className="text-xs font-bold text-violet-700 tabular-nums">
                {formatCurrency(presetBills.reduce((s, b) => s + b.preset, 0), settings.currency)}
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {billStatuses.map(({ bill, logged }) => (
                <div key={bill.id} className="px-4 py-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <BillIconBadge iconOrEmoji={bill.emoji} name={bill.name} size="sm" />
                    <div>
                      <p className="text-sm font-semibold text-slate-800">{bill.name || 'Fixed Bill'}</p>
                      <div className="flex items-center gap-1 mt-0.5">
                        {logged ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600">
                            <CheckCircle2 className="w-3 h-3" /> Logged this month
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400">
                            <Clock className="w-3 h-3" /> Preset auto-deducted (included in CSV)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-slate-700 tabular-nums">
                    {formatCurrency(bill.preset, settings.currency)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {grouped.length === 0 && (
          <div className="text-center py-16 text-slate-400">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-slate-100 flex items-center justify-center">
              {filterCat ? <Search className="w-6 h-6 text-slate-400" /> : <Receipt className="w-6 h-6 text-slate-400" />}
            </div>
            <p className="font-semibold text-slate-600">
              {filterCat === '__FIXED__'
                ? 'No fixed bill logs yet'
                : filterCat
                  ? `No ${formatCategoryLabel(filterCat)} logs yet`
                  : 'No expenses yet'}
            </p>
            <p className="text-xs mt-1 text-slate-400">
              {filterCat ? 'Try clearing or switching the filter' : 'Start logging to see your history'}
            </p>
          </div>
        )}

        {grouped.map((monthGroup, mi) => (
          <motion.div
            key={monthGroup.monthLabel}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: mi * 0.04 }}
          >
            {/* Month Header */}
            <div className="flex items-center justify-between mb-3 px-2">
              <h2 className="text-sm font-black text-slate-800 uppercase tracking-wider">{monthGroup.monthLabel}</h2>
              <span className="text-sm font-bold text-slate-500 tabular-nums">{formatCurrency(monthGroup.total, settings.currency)}</span>
            </div>

            <div className="space-y-4">
              {monthGroup.days.map((dayGroup, di) => (
                <div key={dayGroup.label + di}>
                  {/* Day label */}
                  <div className="flex items-center gap-3 mb-2 px-1">
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider whitespace-nowrap">
                      {dayGroup.label}
                    </span>
                    <div className="flex-1 h-px bg-slate-200/70" />
                  </div>

                  <div className="space-y-2">
                    {dayGroup.transactions.map(t => {
                      const effectiveAmount = t.amount / (t.splitBy || 1);
                      const isFixedTxn = !t.isIncome && (FIXED_CATEGORIES.has(t.category) || t.isFixed);
                      return (
                        <motion.div
                          key={t.id}
                          whileHover={{ scale: 1.01, x: 2 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => onSelectTransaction(t)}
                          className="bg-white rounded-2xl px-4 py-3.5 flex items-center justify-between cursor-pointer shadow-sm border border-slate-100 hover:border-slate-200 transition-colors"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <CategoryIconBadge category={t.category} size="md" />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="font-semibold text-slate-800 text-sm truncate">
                                  {formatCategoryLabel(t.category)}
                                </p>
                                {isFixedTxn && (
                                  <span className="text-[9px] bg-violet-100 text-violet-700 font-bold px-1.5 py-0.5 rounded-full flex-shrink-0">
                                    FIXED
                                  </span>
                                )}
                                {t.isIncome && (
                                  <span className="text-[9px] bg-emerald-100 text-emerald-700 font-bold px-1.5 py-0.5 rounded-full flex-shrink-0">
                                    INCOME
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-400 line-clamp-1">
                                {t.description || format(new Date(t.date), 'h:mm a')}
                              </p>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0 pl-2">
                            <p className={`font-bold tabular-nums text-sm ${t.isIncome ? 'text-emerald-600' : 'text-slate-700'}`}>
                              {t.isIncome ? '+' : ''}{formatCurrency(effectiveAmount, settings.currency)}
                            </p>
                            {t.splitBy > 1 && (
                              <p className="text-[10px] text-slate-400">Total {formatCurrency(t.amount, settings.currency)}</p>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
