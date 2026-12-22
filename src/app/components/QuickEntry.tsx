import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X, Check, ChevronDown, Search, Plus, Users, FileText,
  CreditCard, PiggyBank, TrendingUp, Zap, Info, Delete
} from 'lucide-react';
import { Transaction, FixedBill, FIXED_CATEGORIES, getCurrencySymbol, formatCurrency } from '../types';
import { CategoryIconBadge, BillIconBadge } from '../lib/icons';

interface QuickEntryProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (entry: Omit<Transaction, 'id' | 'date'> & { linkedBillId?: string }) => void;
  currency: string;
  fixedBills?: FixedBill[];
}

interface Category {
  id: string;
  emoji?: string; // kept optional for backward compatibility with existing localStorage
  label: string;
}

const DEFAULT_CATEGORIES: Category[] = [
  { id: 'Food',      label: 'Food'      },
  { id: 'Coffee',    label: 'Coffee'    },
  { id: 'Transport', label: 'Transport' },
  { id: 'Ride',      label: 'Ride'      },
  { id: 'Shopping',  label: 'Shopping'  },
  { id: 'Utility',   label: 'Utility'   },
  { id: 'Rent',      label: 'Rent'      },
  { id: 'Insurance', label: 'Insurance' },
  { id: 'Health',    label: 'Health'    },
  { id: 'Other',     label: 'Other'     },
];

function loadCategories(): Category[] {
  try {
    const saved = localStorage.getItem('taptrack_categories');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  return DEFAULT_CATEGORIES;
}

function saveCategories(cats: Category[]) {
  localStorage.setItem('taptrack_categories', JSON.stringify(cats));
}

function getLastCategory(): string {
  return localStorage.getItem('taptrack_last_category') || 'Food';
}

function setLastCategory(cat: string) {
  localStorage.setItem('taptrack_last_category', cat);
}

/** Moves a category to index 0 (most recently used) and persists */
function promoteCategory(cats: Category[], catId: string): Category[] {
  const idx = cats.findIndex(c => c.id === catId);
  if (idx <= 0) return cats;
  const item = cats[idx];
  const updated = [item, ...cats.slice(0, idx), ...cats.slice(idx + 1)];
  saveCategories(updated);
  return updated;
}

/** Returns true for currencies that never use decimals and benefit from 00 key */
function isHighDenominationCurrency(currency: string): boolean {
  return currency === 'KRW' || currency === 'JPY';
}

/**
 * Formats a raw number string into a Korean/Japanese human-readable unit label.
 * e.g. 150000 (KRW) → "15만 원"    450000 (JPY) → "45万 円"
 */
function getUnitHelperText(rawStr: string, currency: string): string {
  const num = parseInt(rawStr.replace(/,/g, ''), 10);
  if (!num || num < 10000) return '';

  if (currency === 'KRW') {
    const man = Math.floor(num / 10000);
    const remainder = num % 10000;
    const cheon = Math.floor(remainder / 1000);
    let label = `${man}만`;
    if (cheon > 0) label += ` ${cheon}천`;
    return `${label} 원`;
  }
  if (currency === 'JPY') {
    const man = Math.floor(num / 10000);
    const remainder = num % 10000;
    const sen = Math.floor(remainder / 1000);
    let label = `${man}万`;
    if (sen > 0) label += ` ${sen}千`;
    return `${label} 円`;
  }
  return '';
}

/** Quick-add chip definitions per currency group */
function getQuickChips(currency: string): { label: string; value: number }[] {
  if (currency === 'KRW') {
    return [
      { label: '+1만', value: 10000 },
      { label: '+5만', value: 50000 },
      { label: '+10만', value: 100000 },
    ];
  }
  if (currency === 'JPY') {
    return [
      { label: '+1万', value: 10000 },
      { label: '+5万', value: 50000 },
      { label: '+10万', value: 100000 },
    ];
  }
  const sym = getCurrencySymbol(currency);
  return [
    { label: `+${sym}10`,  value: 10  },
    { label: `+${sym}50`,  value: 50  },
    { label: `+${sym}100`, value: 100 },
  ];
}

const INCOME_BUCKETS: { id: 'Spending' | 'Savings' | 'Investment'; label: string; Icon: React.ElementType }[] = [
  { id: 'Spending',   label: 'Spending',   Icon: CreditCard },
  { id: 'Savings',    label: 'Savings',    Icon: PiggyBank  },
  { id: 'Investment', label: 'Investment', Icon: TrendingUp },
];

export const QuickEntry: React.FC<QuickEntryProps> = ({ isOpen, onClose, onSave, currency, fixedBills = [] }) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [amountStr, setAmountStr] = useState('0');
  const [categories, setCategories] = useState<Category[]>(loadCategories);
  const [category, setCategory] = useState(getLastCategory());
  const [splitBy, setSplitBy] = useState(1);
  const [description, setDescription] = useState('');
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [catSearch, setCatSearch] = useState('');
  const [newCatLabel, setNewCatLabel] = useState('');
  const [showAddCat, setShowAddCat] = useState(false);
  const [isIncome, setIsIncome] = useState(false);
  const [incomeAllocation, setIncomeAllocation] = useState<'Spending' | 'Savings' | 'Investment'>('Spending');
  const [linkedBillId, setLinkedBillId] = useState<string | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const isHighDenom = isHighDenominationCurrency(currency);
  const quickChips = getQuickChips(currency);
  const chipInsertPlace = useRef<number | null>(null);

  const delTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isHoldingDel, setIsHoldingDel] = useState(false);

  // Reset overlay state each time it opens
  useEffect(() => {
    if (isOpen) {
      setAmountStr('0');
      setStep(1);
      setSplitBy(1);
      setDescription('');
      setShowCategoryPicker(false);
      setCatSearch('');
      setNewCatLabel('');
      setShowAddCat(false);
      setIsIncome(false);
      setIncomeAllocation('Spending');
      const last = getLastCategory();
      setCategory(last);
      setCategories(prev => promoteCategory(prev, last));
      setLinkedBillId(null);
      chipInsertPlace.current = null;
    }
  }, [isOpen]);

  useEffect(() => {
    if (showCategoryPicker) setTimeout(() => searchRef.current?.focus(), 150);
  }, [showCategoryPicker]);

  if (!isOpen) return null;

  const handleNumpad = (val: string) => {
    if (val === 'DEL') {
      chipInsertPlace.current = null;
      setAmountStr(prev => (prev.length > 1 ? prev.slice(0, -1) : '0'));
    } else if (val === '.') {
      if (!isHighDenom && !amountStr.includes('.')) {
        chipInsertPlace.current = null;
        setAmountStr(prev => prev + '.');
      }
    } else if (val === '00') {
      if (chipInsertPlace.current !== null) {
        const place = chipInsertPlace.current;
        if (place >= 100) {
          const current = parseInt(amountStr.replace(/,/g, ''), 10) || 0;
          setAmountStr(String(current));
          chipInsertPlace.current = place / 100 >= 1 ? place / 100 : null;
        } else {
          chipInsertPlace.current = null;
        }
        return;
      }
      if (amountStr === '0') return;
      setAmountStr(prev => prev + '00');
    } else {
      if (chipInsertPlace.current !== null) {
        const place = chipInsertPlace.current;
        const digit = parseInt(val, 10);
        const current = parseInt(amountStr.replace(/,/g, ''), 10) || 0;
        setAmountStr(String(current + digit * place));
        const nextPlace = place / 10;
        chipInsertPlace.current = nextPlace >= 1 ? nextPlace : null;
        return;
      }
      if (amountStr.includes('.') && amountStr.split('.')[1].length >= 2) return;
      setAmountStr(prev => prev === '0' ? val : prev + val);
    }
  };

  const handleChipAdd = (chipValue: number) => {
    const current = parseFloat(amountStr.replace(/,/g, '')) || 0;
    const next = Math.round((current + chipValue) * 100) / 100;
    setAmountStr(String(next));
    chipInsertPlace.current = chipValue / 10;
  };

  const displayAmount = (() => {
    if (amountStr.includes('.')) {
      const [whole, dec] = amountStr.split('.');
      const wholeNum = parseInt(whole.replace(/,/g, ''), 10) || 0;
      return `${wholeNum.toLocaleString('en-US')}.${dec}`;
    }
    const num = parseInt(amountStr, 10) || 0;
    return num.toLocaleString('en-US');
  })();

  const unitHelperText = isHighDenom ? getUnitHelperText(amountStr, currency) : '';

  const amountFontClass = (() => {
    const len = displayAmount.length;
    if (len > 12) return 'text-2xl';
    if (len > 8)  return 'text-3xl';
    if (len > 6)  return 'text-4xl';
    return 'text-5xl';
  })();

  const handleSave = () => {
    const amount = parseFloat(amountStr);
    if (!(amount > 0)) return;
    if (!isIncome) {
      setLastCategory(category);
      setCategories(prev => promoteCategory(prev, category));
    }
    const cat = isIncome ? `Income:${incomeAllocation}` : category;
    onSave({ amount, category: cat, splitBy, description, isIncome, linkedBillId: linkedBillId ?? undefined });
    onClose();
  };

  const handleCategorySelect = (catId: string) => {
    setCategory(catId);
    setLinkedBillId(null);
    setCategories(prev => promoteCategory(prev, catId));
    setShowCategoryPicker(false);
    setCatSearch('');
  };

  const handleAddCategory = () => {
    const trimmed = newCatLabel.trim();
    if (!trimmed) return;
    // Prevent duplicates — if it exists, just promote it to the top
    const existing = categories.find(c => c.id.toLowerCase() === trimmed.toLowerCase());
    if (existing) {
      handleCategorySelect(existing.id);
      setNewCatLabel('');
      setShowAddCat(false);
      return;
    }
    const newCat: Category = { id: trimmed, label: trimmed };
    // Prepend to the TOP of the list so new categories are immediately visible at the top
    const updated = [newCat, ...categories];
    setCategories(updated);
    saveCategories(updated);
    setCategory(newCat.id);
    setLinkedBillId(null);
    setShowCategoryPicker(false);
    setCatSearch('');
    setNewCatLabel('');
    setShowAddCat(false);
  };

  const currentCat = categories.find(c => c.id === category) || categories[0];
  const filteredCats = categories.filter(c =>
    c.label.toLowerCase().includes(catSearch.toLowerCase())
  );
  const isFixed = FIXED_CATEGORIES.has(category);
  const effectiveAmount = splitBy > 1 ? (parseFloat(amountStr) || 0) / splitBy : (parseFloat(amountStr) || 0);
  const numpadKeys = [1, 2, 3, 4, 5, 6, 7, 8, 9, isHighDenom ? '00' : '.', 0, 'DEL'];

  // Top 5 most-recent categories for 1-tap selection right in Step 1
  const topCategories = categories.slice(0, 5);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 280 }}
        className="absolute inset-0 z-50 bg-white flex flex-col overflow-hidden"
      >
        {/* ── Header ── */}
        <header className="flex justify-between items-center px-5 pt-5 pb-3 flex-shrink-0">
          <button onClick={onClose} className="p-2 -ml-2 rounded-full hover:bg-slate-100 text-slate-400 transition-colors">
            <X className="w-5 h-5" />
          </button>

          <div className="flex bg-slate-100 rounded-xl p-1">
            <button
              onClick={() => setIsIncome(false)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                !isIncome ? 'bg-white shadow-sm text-slate-800' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              Expense
            </button>
            <button
              onClick={() => setIsIncome(true)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                isIncome ? 'bg-emerald-500 shadow-sm text-white' : 'text-slate-400 hover:text-emerald-600'
              }`}
            >
              Income
            </button>
          </div>

          <div className="w-9" />
        </header>

        {/* ── Fixed Bills Quick-Select ── */}
        {step === 1 && !isIncome && fixedBills.length > 0 && (
          <div className="px-5 pt-2 pb-1 flex-shrink-0">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Your Bills</p>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
              {fixedBills.map(bill => {
                const isLinked = linkedBillId === bill.id;
                return (
                  <motion.button
                    key={bill.id}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => {
                      if (isLinked) {
                        setLinkedBillId(null);
                        setCategory(getLastCategory());
                      } else {
                        setLinkedBillId(bill.id);
                        setCategory('Utility');
                        setDescription(bill.name);
                      }
                    }}
                    className={`flex-shrink-0 flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      isLinked
                        ? 'bg-violet-600 text-white shadow-md ring-2 ring-violet-200'
                        : 'bg-violet-50/80 text-violet-700 border border-violet-100 hover:bg-violet-100'
                    }`}
                  >
                    <BillIconBadge iconOrEmoji={bill.emoji} name={bill.name} size="sm" inverted={isLinked} />
                    <span>{bill.name}</span>
                    {isLinked && <Check className="w-3.5 h-3.5" />}
                  </motion.button>
                );
              })}
            </div>
            {linkedBillId && (() => {
              const bill = fixedBills.find(b => b.id === linkedBillId);
              if (!bill || !bill.preset) return null;
              return (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-2 bg-violet-50 border border-violet-100 rounded-xl px-3 py-2 flex items-start gap-2"
                >
                  <Info className="w-3.5 h-3.5 text-violet-500 mt-0.5 flex-shrink-0" />
                  <p className="text-[11px] text-violet-700 leading-relaxed">
                    Preset: <strong>{formatCurrency(bill.preset, currency)}</strong>. Pay less to boost savings; pay more and the difference comes from savings.
                  </p>
                </motion.div>
              );
            })()}
          </div>
        )}

        {step === 1 && (
          <>
            {/* ── Top Recent Categories Strip (1-tap access, newest & most recent at top/front) ── */}
            {!isIncome && (
              <div className="px-5 pt-2 flex-shrink-0">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {topCategories.map(cat => {
                    const isSelected = category === cat.id && !linkedBillId;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => handleCategorySelect(cat.id)}
                        className={`flex-shrink-0 flex items-center gap-1.5 pl-1.5 pr-3 py-1.5 rounded-full text-xs font-semibold transition-all border ${
                          isSelected
                            ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                            : 'bg-slate-50 text-slate-600 border-slate-200/70 hover:bg-slate-100'
                        }`}
                      >
                        <CategoryIconBadge category={cat.id} size="xs" inverted={isSelected} />
                        <span>{cat.label}</span>
                      </button>
                    );
                  })}
                  <button
                    onClick={() => setShowCategoryPicker(true)}
                    className="flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold bg-orange-50 text-orange-600 border border-orange-100 hover:bg-orange-100 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>All / New</span>
                  </button>
                </div>
              </div>
            )}

            {/* ── Spacer ── */}
            <div className="flex-1" />

            {/* ── Category + Amount Row ── */}
            <div className="flex items-center justify-between px-5 pb-3 flex-shrink-0 gap-2">
              <div className="min-w-0 flex-shrink">
                {!isIncome ? (
                  <button
                    onClick={() => setShowCategoryPicker(true)}
                    className={`flex items-center gap-2 rounded-2xl pl-2 pr-3.5 py-2 transition-colors max-w-full border ${
                      isFixed
                        ? 'bg-violet-50 border-violet-200'
                        : 'bg-slate-50 border-slate-200/70 hover:bg-slate-100'
                    }`}
                  >
                    <CategoryIconBadge category={currentCat.id} size="sm" />
                    <span className={`font-bold text-sm truncate ${isFixed ? 'text-violet-700' : 'text-slate-800'}`}>
                      {currentCat.label}
                    </span>
                    {isFixed && (
                      <span className="text-[9px] font-bold text-violet-600 bg-violet-100 px-1.5 py-0.5 rounded-full flex-shrink-0">FIXED</span>
                    )}
                    <ChevronDown className={`w-4 h-4 flex-shrink-0 ${isFixed ? 'text-violet-400' : 'text-slate-400'}`} />
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {INCOME_BUCKETS.map(({ id, label, Icon }) => (
                      <button
                        key={id}
                        onClick={() => setIncomeAllocation(id)}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-bold transition-all ${
                          incomeAllocation === id
                            ? 'bg-emerald-500 text-white shadow-sm'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex-shrink-0 pl-2 text-right">
                <div className="flex items-baseline gap-1 justify-end">
                  <span className={`text-lg font-semibold ${isIncome ? 'text-emerald-400' : 'text-slate-400'}`}>
                    {getCurrencySymbol(currency)}
                  </span>
                  <span className={`font-black tabular-nums tracking-tighter leading-none ${
                    isIncome ? 'text-emerald-500' : 'text-slate-900'
                  } ${amountFontClass}`}>
                    {displayAmount}
                  </span>
                </div>
                <AnimatePresence>
                  {unitHelperText && (
                    <motion.p
                      key={unitHelperText}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="text-xs text-slate-400 font-semibold mt-0.5"
                    >
                      {unitHelperText}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* ── Quick-Add Chips ── */}
            <div className="px-4 pb-2.5 flex gap-2 flex-shrink-0">
              {quickChips.map(chip => (
                <motion.button
                  key={chip.label}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => handleChipAdd(chip.value)}
                  className={`flex-1 py-2 rounded-xl text-sm font-bold transition-colors border ${
                    isIncome
                      ? 'bg-emerald-50/70 border-emerald-100 text-emerald-700 active:bg-emerald-100'
                      : 'bg-orange-50/70 border-orange-100 text-orange-600 active:bg-orange-100'
                  }`}
                >
                  {chip.label}
                </motion.button>
              ))}
            </div>

            {/* ── Numpad ── */}
            <div className="px-4 flex-shrink-0">
              <div className="grid grid-cols-3 gap-2">
                {numpadKeys.map((btn, idx) => (
                  <motion.button
                    key={`${btn}-${idx}`}
                    whileTap={{ scale: 0.92, backgroundColor: isIncome ? '#d1fae5' : '#e2e8f0' }}
                    onClick={() => { if (btn !== 'DEL') handleNumpad(btn.toString()); }}
                    onPointerDown={() => {
                      if (btn === 'DEL') {
                        setIsHoldingDel(true);
                        delTimerRef.current = setTimeout(() => {
                          setAmountStr('0');
                          chipInsertPlace.current = null;
                          if ('vibrate' in navigator) navigator.vibrate(50);
                          setIsHoldingDel(false);
                        }, 600);
                      }
                    }}
                    onPointerUp={() => {
                      if (btn === 'DEL') {
                        if (delTimerRef.current) clearTimeout(delTimerRef.current);
                        if (isHoldingDel) {
                          handleNumpad('DEL');
                        }
                        setIsHoldingDel(false);
                      }
                    }}
                    onPointerLeave={() => {
                      if (btn === 'DEL') {
                        if (delTimerRef.current) clearTimeout(delTimerRef.current);
                        setIsHoldingDel(false);
                      }
                    }}
                    className={`h-14 text-2xl font-bold rounded-2xl transition-colors select-none flex items-center justify-center ${
                      btn === 'DEL' && isHoldingDel
                        ? 'bg-red-100 text-red-600'
                        : 'bg-slate-50 border border-slate-100 ' + (isIncome ? 'text-emerald-700 active:bg-emerald-100' : 'text-slate-800 active:bg-slate-200')
                    } ${btn === '00' ? 'text-xl' : ''}`}
                  >
                    {btn === 'DEL' ? <Delete className="w-5 h-5" /> : btn}
                  </motion.button>
                ))}
              </div>
            </div>

            {/* ── Action Row ── */}
            <div className="flex gap-3 px-4 pt-3.5 pb-6 flex-shrink-0">
              <button
                onClick={() => { if (parseFloat(amountStr) > 0) setStep(2); }}
                disabled={!(parseFloat(amountStr) > 0)}
                className="flex-shrink-0 bg-slate-100 disabled:opacity-40 text-slate-600 font-semibold px-5 py-4 rounded-2xl text-sm whitespace-nowrap"
              >
                + More options
              </button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleSave}
                disabled={!(parseFloat(amountStr) > 0)}
                className={`flex-1 text-white font-bold py-4 rounded-2xl shadow-lg flex items-center justify-center gap-2 ${
                  isIncome ? 'bg-emerald-500 disabled:bg-emerald-300' : 'bg-slate-900 disabled:bg-slate-300'
                }`}
              >
                {isIncome ? 'Receive' : 'Save'} <Check className="w-4 h-4" />
              </motion.button>
            </div>
          </>
        )}

        {step === 2 && (
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex flex-col flex-1 px-5 pb-6 overflow-y-auto"
          >
            <div className="text-center py-5">
              <p className="text-base font-bold text-slate-400">
                Total: <span className="text-slate-800 text-2xl font-black">{formatCurrency(parseFloat(amountStr) || 0, currency)}</span>
              </p>
              {isFixed && (
                <p className="inline-flex items-center gap-1 text-xs text-violet-600 font-semibold mt-1.5 bg-violet-50 px-3 py-1 rounded-full">
                  <Zap className="w-3.5 h-3.5" /> Fixed bill — won't affect your daily spending limit
                </p>
              )}
            </div>

            <div className="space-y-4 flex-1">
              {/* Split Bill */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-600">
                    <Users className="w-4 h-4" />
                    <span className="font-semibold text-sm">Split Bill</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button onClick={() => setSplitBy(Math.max(1, splitBy - 1))}
                      className="w-9 h-9 rounded-full bg-slate-200 text-slate-600 font-bold flex items-center justify-center text-lg">−</button>
                    <span className="font-bold w-5 text-center text-slate-800 text-lg">{splitBy}</span>
                    <button onClick={() => setSplitBy(splitBy + 1)}
                      className="w-9 h-9 rounded-full bg-slate-200 text-slate-600 font-bold flex items-center justify-center text-lg">+</button>
                  </div>
                </div>
                {splitBy > 1 && (
                  <p className="text-xs text-orange-500 font-semibold mt-2 text-right">
                    Your share: {formatCurrency(effectiveAmount || 0, currency)}
                  </p>
                )}
              </div>

              {/* Description */}
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 focus-within:border-orange-300 focus-within:bg-white transition-colors">
                <div className="flex items-start gap-2">
                  <FileText className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <textarea
                    placeholder="Add a note (optional)..."
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    className="flex-1 bg-transparent outline-none text-slate-700 text-sm resize-none h-16"
                    autoFocus
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-3 pt-4 flex-shrink-0">
              <button onClick={() => setStep(1)}
                className="flex-shrink-0 bg-slate-100 text-slate-600 font-semibold px-5 py-4 rounded-2xl text-sm">
                Back
              </button>
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleSave}
                className="flex-1 bg-slate-900 text-white font-bold py-4 rounded-2xl shadow-xl flex items-center justify-center gap-2"
              >
                Save Log <Check className="w-4 h-4" />
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* ── Category Picker Sheet ── */}
        <AnimatePresence>
          {showCategoryPicker && (
            <>
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] z-10"
                onClick={() => { setShowCategoryPicker(false); setCatSearch(''); setShowAddCat(false); }}
              />
              <motion.div
                initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 30, stiffness: 350 }}
                className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl z-20 max-h-[82%] flex flex-col shadow-2xl"
              >
                <div className="px-5 pt-4 pb-3 flex-shrink-0 border-b border-slate-100">
                  <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-3.5" />
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-black text-slate-800 text-base">Select Category</h3>
                    <button
                      onClick={() => setShowAddCat(v => !v)}
                      className="flex items-center gap-1 text-xs font-bold text-orange-600 bg-orange-50 hover:bg-orange-100 px-3 py-1.5 rounded-full transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> New
                    </button>
                  </div>

                  {/* Inline Add Custom Category right at the TOP */}
                  {showAddCat && (
                    <div className="flex items-center gap-2 mb-3">
                      <input
                        type="text"
                        placeholder="New category name (added to top)..."
                        value={newCatLabel}
                        onChange={e => setNewCatLabel(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleAddCategory()}
                        className="flex-1 bg-slate-50 border border-orange-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:ring-2 focus:ring-orange-400"
                        autoFocus
                      />
                      <button
                        onClick={handleAddCategory}
                        className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold transition-colors"
                      >
                        Add
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-2.5">
                    <Search className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    <input
                      ref={searchRef}
                      type="text"
                      placeholder="Search categories..."
                      value={catSearch}
                      onChange={e => setCatSearch(e.target.value)}
                      className="flex-1 bg-transparent outline-none text-slate-700 text-sm"
                    />
                  </div>
                </div>

                <div className="overflow-y-auto px-5 py-3 pb-8 space-y-1.5">
                  {filteredCats.map((cat, idx) => {
                    const isFixedCat = FIXED_CATEGORIES.has(cat.id);
                    const isSelected = category === cat.id;
                    return (
                      <motion.button
                        key={cat.id}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleCategorySelect(cat.id)}
                        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl transition-all ${
                          isSelected
                            ? 'bg-slate-900 text-white shadow-md'
                            : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <CategoryIconBadge category={cat.id} size="sm" inverted={isSelected} />
                        <span className="font-semibold text-sm flex-1 text-left">{cat.label}</span>
                        {idx === 0 && !catSearch && (
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-orange-100 text-orange-600'
                          }`}>RECENT</span>
                        )}
                        {isFixedCat && (
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-violet-100 text-violet-600'
                          }`}>FIXED</span>
                        )}
                        {isSelected && <Check className="w-4 h-4 flex-shrink-0" />}
                      </motion.button>
                    );
                  })}

                  {filteredCats.length === 0 && catSearch.trim() && (
                    <button
                      onClick={() => {
                        setNewCatLabel(catSearch.trim());
                        const trimmed = catSearch.trim();
                        const newCat: Category = { id: trimmed, label: trimmed };
                        const updated = [newCat, ...categories];
                        setCategories(updated);
                        saveCategories(updated);
                        setCategory(newCat.id);
                        setLinkedBillId(null);
                        setShowCategoryPicker(false);
                        setCatSearch('');
                      }}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-2xl bg-orange-50 text-orange-600 font-bold text-sm hover:bg-orange-100 transition-colors"
                    >
                      <Plus className="w-4 h-4" /> Create "{catSearch.trim()}" at top
                    </button>
                  )}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </motion.div>
    </AnimatePresence>
  );
};
