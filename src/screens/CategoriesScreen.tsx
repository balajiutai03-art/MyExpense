import { useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowUpDown,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronsUp,
  GripVertical,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Tags,
  Trash2,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  CUSTOM_CATEGORY_COLORS,
  CUSTOM_CATEGORY_COLOR_MAP,
  CUSTOM_CATEGORY_EMOJI_MAP,
  CUSTOM_CATEGORY_ICONS,
  CUSTOM_CATEGORY_ICON_MAP,
  DEFAULT_CATEGORY_COLOR_KEYS,
  DEFAULT_CATEGORY_ICON_KEYS,
  INCOME_CATEGORIES,
  SYSTEM_FALLBACK_CATEGORIES,
  customCategoryToMeta,
  sortCategoriesByOrder,
} from '../constants/categories';
import type { CategoryOverride, CustomCategory, Transaction } from '../types/expense';
import { CategoryBadge } from '../components/CategoryBadge';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FloatingInput } from '../components/FloatingField';

interface CategoriesScreenProps {
  customCategories: CustomCategory[];
  categoryOverrides: CategoryOverride[];
  expenseCategoryOrder?: string[];
  incomeCategoryOrder?: string[];
  transactions: Transaction[];
  onCreateCategory: (input: {
    kind: 'expense' | 'income';
    label: string;
    icon: string;
    color: string;
  }) => { category?: CustomCategory; error?: string };
  onUpdateCategory: (
    categoryId: string,
    input: {
      label: string;
      icon: string;
      color: string;
    },
  ) => string | null;
  onReorderCategories?: (kind: 'expense' | 'income', orderedIds: string[]) => void;
  onDeleteCategory: (categoryId: string) => void;
  onRestoreCategory: (categoryId: string) => void;
  onRestoreAllDefaults: () => void;
}

interface EditableCategoryTarget {
  id: string;
  kind: 'expense' | 'income';
  isCustom: boolean;
  isModifiedDefault: boolean;
  label: string;
  iconKey: string;
  colorKey: string;
}

export function CategoriesScreen({
  customCategories,
  categoryOverrides,
  expenseCategoryOrder,
  incomeCategoryOrder,
  transactions,
  onCreateCategory,
  onUpdateCategory,
  onReorderCategories,
  onDeleteCategory,
  onRestoreCategory,
  onRestoreAllDefaults,
}: CategoriesScreenProps) {
  const [activeKind, setActiveKind] = useState<'expense' | 'income'>('expense');
  const [searchQuery, setSearchQuery] = useState('');
  const [reorderMode, setReorderMode] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  // Modal state (Create or Edit)
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<EditableCategoryTarget | null>(null);
  const [formKind, setFormKind] = useState<'expense' | 'income'>('expense');
  const [formName, setFormName] = useState('');
  const [formIcon, setFormIcon] = useState('tag');
  const [formColor, setFormColor] = useState('teal');
  const [formError, setFormError] = useState<string | null>(null);

  // Confirm delete / restore all
  const [deleteCandidate, setDeleteCandidate] = useState<{
    id: string;
    label: string;
    isCustom: boolean;
    txCount: number;
    kind: 'expense' | 'income';
  } | null>(null);
  const [restoreAllConfirmOpen, setRestoreAllConfirmOpen] = useState(false);

  const overrideMap = useMemo(
    () => new Map(categoryOverrides.map((o) => [o.id, o])),
    [categoryOverrides],
  );

  const usageCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      map.set(tx.category, (map.get(tx.category) ?? 0) + 1);
    }
    return map;
  }, [transactions]);

  const expenseStats = useMemo(() => {
    const customExp = customCategories.filter((c) => c.kind === 'expense');
    const hiddenExp = CATEGORIES.filter(
      (c) => !SYSTEM_FALLBACK_CATEGORIES.has(c.id) && overrideMap.get(c.id)?.hidden === true,
    ).length;
    return {
      activeCount: CATEGORIES.length - hiddenExp + customExp.length,
      customCount: customExp.length,
      hiddenCount: hiddenExp,
    };
  }, [customCategories, overrideMap]);

  const incomeStats = useMemo(() => {
    const customInc = customCategories.filter((c) => c.kind === 'income');
    const hiddenInc = INCOME_CATEGORIES.filter(
      (c) => !SYSTEM_FALLBACK_CATEGORIES.has(c.id) && overrideMap.get(c.id)?.hidden === true,
    ).length;
    return {
      activeCount: INCOME_CATEGORIES.length - hiddenInc + customInc.length,
      customCount: customInc.length,
      hiddenCount: hiddenInc,
    };
  }, [customCategories, overrideMap]);

  const hasAnyOverrides = categoryOverrides.length > 0;

  const { activeList, hiddenDefaults } = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const baseList = activeKind === 'expense' ? CATEGORIES : INCOME_CATEGORIES;
    const customList = customCategories.filter((c) => c.kind === activeKind);

    const customRows = customList
      .map((c) => {
        const meta = customCategoryToMeta(c);
        return {
          id: c.id,
          label: meta.label,
          emoji: meta.emoji,
          icon: meta.icon,
          iconBg: meta.iconBg,
          iconColor: meta.iconColor,
          iconKey: c.icon,
          colorKey: c.color,
          isCustom: true,
          isFallback: false,
          isModifiedDefault: false,
          txCount: usageCounts.get(c.id) ?? 0,
        };
      })
      .filter((row) => !query || row.label.toLowerCase().includes(query));

    const visibleDefaults: typeof customRows = [];
    const hiddenRows: typeof customRows = [];

    for (const item of baseList) {
      const ov = overrideMap.get(item.id);
      const isHidden = !SYSTEM_FALLBACK_CATEGORIES.has(item.id) && ov?.hidden === true;
      const colorMeta = ov?.color ? CUSTOM_CATEGORY_COLOR_MAP[ov.color] : undefined;
      const resolvedIcon =
        ov?.icon && CUSTOM_CATEGORY_ICON_MAP[ov.icon]
          ? CUSTOM_CATEGORY_ICON_MAP[ov.icon]
          : item.icon;
      const resolvedEmoji =
        ov?.icon && CUSTOM_CATEGORY_EMOJI_MAP[ov.icon]
          ? CUSTOM_CATEGORY_EMOJI_MAP[ov.icon]
          : item.emoji;
      const resolvedLabel = ov?.label?.trim() ? ov.label.trim() : item.label;

      const row = {
        id: item.id,
        label: resolvedLabel,
        emoji: resolvedEmoji,
        icon: resolvedIcon,
        iconBg: colorMeta ? colorMeta.iconBg : item.iconBg,
        iconColor: colorMeta ? colorMeta.iconColor : item.iconColor,
        iconKey: ov?.icon ?? DEFAULT_CATEGORY_ICON_KEYS[item.id] ?? 'tag',
        colorKey: ov?.color ?? DEFAULT_CATEGORY_COLOR_KEYS[item.id] ?? 'teal',
        isCustom: false,
        isFallback: SYSTEM_FALLBACK_CATEGORIES.has(item.id),
        isModifiedDefault: Boolean(ov && (ov.label || ov.icon || ov.color)),
        txCount: usageCounts.get(item.id) ?? 0,
      };

      if (query && !row.label.toLowerCase().includes(query)) {
        continue;
      }

      if (isHidden) {
        hiddenRows.push(row);
      } else {
        visibleDefaults.push(row);
      }
    }

    const currentOrder = activeKind === 'expense' ? expenseCategoryOrder : incomeCategoryOrder;
    // Put custom categories first by default, then non-fallback defaults, then fallback —
    // unless the user has set a custom order, in which case respect it verbatim.
    const regularDefaults = visibleDefaults.filter((r) => !r.isFallback);
    const fallbackRows = visibleDefaults.filter((r) => r.isFallback);
    const defaultSorted = [...customRows, ...regularDefaults, ...fallbackRows];

    return {
      activeList: sortCategoriesByOrder(defaultSorted, currentOrder),
      hiddenDefaults: hiddenRows,
    };
  }, [
    activeKind,
    searchQuery,
    customCategories,
    overrideMap,
    usageCounts,
    expenseCategoryOrder,
    incomeCategoryOrder,
  ]);

  const currentOrder = activeKind === 'expense' ? expenseCategoryOrder : incomeCategoryOrder;
  const hasCustomOrder = Boolean(currentOrder && currentOrder.length > 0);
  const canReorder = Boolean(onReorderCategories) && !searchQuery.trim() && activeList.length > 1;

  const commitOrder = (orderedIds: string[]) => {
    onReorderCategories?.(activeKind, orderedIds);
  };

  const handleMoveItem = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= activeList.length || fromIndex === toIndex) return;
    const ids = activeList.map((r) => r.id);
    const [moved] = ids.splice(fromIndex, 1);
    ids.splice(toIndex, 0, moved);
    commitOrder(ids);
  };

  const handleDropOn = (targetId: string) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const ids = activeList.map((r) => r.id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx >= 0 && toIdx >= 0) {
      const [moved] = ids.splice(fromIdx, 1);
      ids.splice(toIdx, 0, moved);
      commitOrder(ids);
    }
    setDraggedId(null);
    setDragOverId(null);
  };

  const openCreateModal = () => {
    setEditingTarget(null);
    setFormKind(activeKind);
    setFormName('');
    setFormIcon(activeKind === 'income' ? 'briefcase' : 'tag');
    setFormColor(activeKind === 'income' ? 'emerald' : 'teal');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (row: (typeof activeList)[number]) => {
    setEditingTarget({
      id: row.id,
      kind: activeKind,
      isCustom: row.isCustom,
      isModifiedDefault: row.isModifiedDefault,
      label: row.label,
      iconKey: row.iconKey,
      colorKey: row.colorKey,
    });
    setFormKind(activeKind);
    setFormName(row.label);
    setFormIcon(row.iconKey in CUSTOM_CATEGORY_ICON_MAP ? row.iconKey : 'tag');
    setFormColor(row.colorKey in CUSTOM_CATEGORY_COLOR_MAP ? row.colorKey : 'teal');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmitForm = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = formName.trim();
    if (!trimmed) {
      setFormError('Please enter a category name.');
      return;
    }

    if (editingTarget) {
      const err = onUpdateCategory(editingTarget.id, {
        label: trimmed,
        icon: formIcon,
        color: formColor,
      });
      if (err) {
        setFormError(err);
        return;
      }
      setModalOpen(false);
      return;
    }

    const res = onCreateCategory({
      kind: formKind,
      label: trimmed,
      icon: formIcon,
      color: formColor,
    });
    if (res.error) {
      setFormError(res.error);
      return;
    }
    setActiveKind(formKind);
    setModalOpen(false);
  };

  const previewEmoji = CUSTOM_CATEGORY_EMOJI_MAP[formIcon] ?? '✨';
  const previewColor = CUSTOM_CATEGORY_COLOR_MAP[formColor] ?? CUSTOM_CATEGORY_COLORS[0];

  return (
    <div className="animate-view-enter space-y-5">
      {/* Hero Summary Card */}
      <section className="relative overflow-hidden rounded-3xl hero-card text-white p-6 sm:p-7 hero-sheen">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-white/80 mb-1.5">
              <Tags className="w-4 h-4 text-white/85" />
              <span>Category Manager</span>
            </div>
            <p className="font-display text-2xl sm:text-[28px] font-bold tracking-[-0.02em] tabular-nums leading-tight">
              {expenseStats.activeCount + incomeStats.activeCount} Active Categories
            </p>
            <p className="text-xs sm:text-sm text-white/80 mt-1.5">
              {expenseStats.activeCount} Expense · {incomeStats.activeCount} Income
              {expenseStats.customCount + incomeStats.customCount > 0
                ? ` · ${expenseStats.customCount + incomeStats.customCount} Custom`
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasAnyOverrides && (
              <button
                type="button"
                onClick={() => setRestoreAllConfirmOpen(true)}
                className="h-11 px-3.5 rounded-2xl bg-white/12 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer backdrop-blur-xs whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restore Defaults</span>
              </button>
            )}
            <button
              type="button"
              onClick={openCreateModal}
              className="h-11 px-4 rounded-2xl bg-white/18 hover:bg-white/26 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer backdrop-blur-xs whitespace-nowrap"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} />
              <span>New Category</span>
            </button>
          </div>
        </div>
      </section>

      {/* Kind Switcher Tabs */}
      <div
        role="tablist"
        aria-label="Category type"
        className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 surface-card"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeKind === 'expense'}
          onClick={() => setActiveKind('expense')}
          className={`h-10 rounded-xl text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeKind === 'expense'
              ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-800 dark:text-teal-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Expense ({expenseStats.activeCount})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeKind === 'income'}
          onClick={() => setActiveKind('income')}
          className={`h-10 rounded-xl text-sm font-semibold transition-all cursor-pointer whitespace-nowrap ${
            activeKind === 'income'
              ? 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          Income ({incomeStats.activeCount})
        </button>
      </div>

      {/* Floating Search Input */}
      <div className="pt-1">
        <FloatingInput
          id="categories-search"
          type="search"
          label="Search categories"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="w-[18px] h-[18px]" />}
          labelBgClass="bg-[linear-gradient(to_bottom,#F4F6F8_50%,#FFFFFF_50%)] dark:bg-[linear-gradient(to_bottom,#0B0E12_50%,#14181F_50%)]"
          surfaceClass="bg-white dark:bg-[#14181F] surface-card"
          rightAction={
            searchQuery ? (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            ) : undefined
          }
        />
      </div>

      {/* Active Categories Toolbar + List */}
      <section className="space-y-2.5">
        {activeList.length > 0 && onReorderCategories && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {reorderMode
                ? 'Drag or tap arrows to set top, second, or bottom order.'
                : hasCustomOrder
                  ? 'Custom order active (applies to Add Entry picker).'
                  : `${activeList.length} categories shown`}
            </p>
            <div className="flex items-center gap-2">
              {reorderMode && hasCustomOrder && (
                <button
                  type="button"
                  onClick={() => onReorderCategories(activeKind, [])}
                  className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#14181F] text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Order</span>
                </button>
              )}
              <button
                type="button"
                disabled={!canReorder && !reorderMode}
                onClick={() => {
                  if (searchQuery.trim()) setSearchQuery('');
                  setReorderMode((prev) => !prev);
                }}
                className={`h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 ${
                  reorderMode
                    ? 'bg-teal-700 text-white hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500'
                    : 'bg-white dark:bg-[#14181F] border border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {reorderMode ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Done Reordering</span>
                  </>
                ) : (
                  <>
                    <ArrowUpDown className="w-3.5 h-3.5" />
                    <span>Reorder</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {activeList.length === 0 ? (
          <div className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 px-6 py-12 text-center surface-card">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mx-auto mb-3">
              <Tags className="w-6 h-6" />
            </div>
            <p className="text-[15px] font-semibold text-slate-900 dark:text-white">
              No matching categories
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-4">
              {searchQuery.trim()
                ? `Nothing matched "${searchQuery.trim()}". Create a new category or clear search.`
                : 'Add a category to get started.'}
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="h-10 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Category</span>
            </button>
          </div>
        ) : reorderMode && !searchQuery.trim() ? (
          <div className="space-y-2">
            {activeList.map((row, idx) => {
              const isDragged = draggedId === row.id;
              const isDragOver = dragOverId === row.id && draggedId !== row.id;
              return (
                <div
                  key={row.id}
                  draggable
                  onDragStart={() => setDraggedId(row.id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverId !== row.id) setDragOverId(row.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverId === row.id) setDragOverId(null);
                  }}
                  onDrop={() => handleDropOn(row.id)}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverId(null);
                  }}
                  className={`rounded-2xl bg-white dark:bg-[#14181F] border p-3.5 surface-card flex items-center justify-between gap-2 transition-all ${
                    isDragged
                      ? 'opacity-50 scale-[0.98] border-teal-500'
                      : isDragOver
                        ? 'border-teal-600 dark:border-teal-400 ring-2 ring-teal-500/20'
                        : 'border-slate-200/75 dark:border-slate-800/80'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="text-slate-400 dark:text-slate-500 cursor-grab active:cursor-grabbing shrink-0"
                      aria-hidden="true"
                    >
                      <GripVertical className="w-4 h-4" />
                    </span>
                    <span className="w-7 text-center text-xs font-bold tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                      #{idx + 1}
                    </span>
                    <CategoryBadge emoji={row.emoji} iconBg={row.iconBg} size="md" />
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {row.label}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveItem(idx, 0)}
                      aria-label={`Move ${row.label} to top`}
                      title="Move to top"
                      className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-500/15 disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                    >
                      <ChevronsUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => handleMoveItem(idx, idx - 1)}
                      aria-label={`Move ${row.label} up`}
                      title="Move up"
                      className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === activeList.length - 1}
                      onClick={() => handleMoveItem(idx, idx + 1)}
                      aria-label={`Move ${row.label} down`}
                      title="Move down"
                      className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {activeList.map((row) => (
                <div
                  key={row.id}
                  className="rounded-2xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-4 surface-card flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CategoryBadge emoji={row.emoji} iconBg={row.iconBg} size="lg" />
                    <div className="min-w-0">
                      <p className="text-[15px] font-semibold text-slate-900 dark:text-white truncate">
                        {row.label}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums">
                        {row.isCustom
                          ? 'Custom'
                          : row.isModifiedDefault
                            ? 'Customized'
                            : row.isFallback
                              ? 'Fallback'
                              : 'Default'}
                        {' · '}
                        {row.txCount === 0
                          ? 'Unused'
                          : `${row.txCount} ${row.txCount === 1 ? 'entry' : 'entries'}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(row)}
                      className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-teal-700 dark:hover:text-teal-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      aria-label={`Edit ${row.label}`}
                      title="Edit category"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    {!row.isFallback && (
                      <button
                        type="button"
                        onClick={() =>
                          setDeleteCandidate({
                            id: row.id,
                            label: row.label,
                            isCustom: row.isCustom,
                            txCount: row.txCount,
                            kind: activeKind,
                          })
                        }
                        className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                        aria-label={`Delete ${row.label}`}
                        title={row.isCustom ? 'Delete category' : 'Remove category'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
            ))}
          </div>
        )}
      </section>

      {/* Removed / Hidden Default Categories (Restore anytime) */}
      {hiddenDefaults.length > 0 && (
        <section className="rounded-3xl bg-white dark:bg-[#14181F] border border-slate-200/75 dark:border-slate-800/80 p-5 surface-card space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Removed Categories ({hiddenDefaults.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Restore any default category back to your picker
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {hiddenDefaults.map((row) => (
                <div
                  key={row.id}
                  className="rounded-2xl bg-slate-50 dark:bg-[#0E1218] border border-slate-200/80 dark:border-slate-800 p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0 opacity-75">
                    <CategoryBadge emoji={row.emoji} iconBg={row.iconBg} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {row.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {row.txCount > 0 ? `${row.txCount} past entries` : 'Removed'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRestoreCategory(row.id)}
                    className="h-9 px-3 rounded-xl bg-white dark:bg-[#14181F] border border-slate-200 dark:border-slate-700 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-500/10 inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore</span>
                  </button>
                </div>
            ))}
          </div>
        </section>
      )}

      {/* Create / Edit Category Modal (Portaled to body) */}
      {modalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={editingTarget ? 'Edit category' : 'New category'}
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs animate-fade-in cursor-pointer"
              aria-label="Close dialog"
            />

            <div className="relative z-10 w-full sm:max-w-md max-h-[90dvh] overflow-y-auto bg-white dark:bg-[#14181F] rounded-t-3xl sm:rounded-3xl border border-slate-200/75 dark:border-slate-800/80 shadow-2xl p-6 animate-sheet-up pb-[max(1.5rem,env(safe-area-inset-bottom))]">
              <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />

              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white leading-tight">
                    {editingTarget ? 'Edit Category' : 'New Category'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {editingTarget
                      ? 'Customize name, color, or icon'
                      : 'Create a custom category for your entries'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-w-[36px] min-h-[36px] -mr-2 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Live Category Preview */}
              <div className="rounded-2xl bg-slate-50 dark:bg-[#0E1218] border border-slate-200/80 dark:border-slate-800/90 p-3.5 flex items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <CategoryBadge emoji={previewEmoji} iconBg={previewColor.iconBg} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {formName.trim() || (formKind === 'income' ? 'Income Source' : 'Category Name')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {formKind === 'income' ? 'Income Category' : 'Expense Category'}
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmitForm} noValidate className="space-y-4">
                {!editingTarget && (
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-[#0E1218] border border-slate-200/60 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setFormKind('expense')}
                      className={`h-9 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        formKind === 'expense'
                          ? 'bg-white dark:bg-[#1E242E] text-teal-700 dark:text-teal-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Expense
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormKind('income')}
                      className={`h-9 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                        formKind === 'income'
                          ? 'bg-white dark:bg-[#1E242E] text-emerald-600 dark:text-emerald-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      Income
                    </button>
                  </div>
                )}

                <div className="pt-1">
                  <FloatingInput
                    id="manage-category-name"
                    type="text"
                    label={formKind === 'income' ? 'Income Source Name' : 'Category Name'}
                    value={formName}
                    maxLength={24}
                    error={Boolean(formError)}
                    onChange={(e) => {
                      setFormName(e.target.value);
                      if (formError) setFormError(null);
                    }}
                  />
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Choose Color
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {CUSTOM_CATEGORY_COLORS.map((c) => {
                      const selected = formColor === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setFormColor(c.id)}
                          aria-label={`${c.label} color`}
                          title={c.label}
                          className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform cursor-pointer active:scale-92 ${
                            selected
                              ? 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-[#14181F] ring-slate-900 dark:ring-white scale-105'
                              : 'opacity-85 hover:opacity-100 hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.swatch }}
                        >
                          {selected && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    Choose Emoji
                  </span>
                  <div className="grid grid-cols-6 gap-2 max-h-[184px] overflow-y-auto p-1 -m-1 no-scrollbar">
                    {CUSTOM_CATEGORY_ICONS.map((opt) => {
                      const selected = formIcon === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setFormIcon(opt.id)}
                          title={opt.label}
                          aria-label={opt.label}
                          aria-pressed={selected}
                          className={`relative h-12 rounded-2xl border flex items-center justify-center transition-all cursor-pointer active:scale-92 ${
                            selected
                              ? `${previewColor.iconBg} border-teal-600 dark:border-teal-400 ring-2 ring-teal-500/25 emoji-squircle scale-[1.04]`
                              : 'bg-slate-50/90 dark:bg-[#0E1218] border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:scale-[1.03]'
                          }`}
                        >
                          <span className="emoji-apple relative z-10 text-[22px] leading-none">
                            {opt.emoji}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {formError && (
                  <p className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{formError}</span>
                  </p>
                )}

                {editingTarget && !editingTarget.isCustom && editingTarget.isModifiedDefault && (
                  <button
                    type="button"
                    onClick={() => {
                      onRestoreCategory(editingTarget.id);
                      setModalOpen(false);
                    }}
                    className="w-full h-10 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset to Original Default</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="h-11 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-11 rounded-xl bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {editingTarget ? 'Save Changes' : 'Create Category'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}

      {/* Delete / Remove Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteCandidate)}
        title={
          deleteCandidate?.isCustom
            ? `Delete "${deleteCandidate.label}"?`
            : `Remove "${deleteCandidate?.label ?? ''}"?`
        }
        description={
          deleteCandidate?.isCustom
            ? deleteCandidate.txCount > 0
              ? `This custom category is used by ${deleteCandidate.txCount} ${
                  deleteCandidate.txCount === 1 ? 'entry' : 'entries'
                }. Deleting it will move those entries to ${
                  deleteCandidate.kind === 'income' ? 'Other Income' : 'Other'
                }.`
              : 'This custom category will be permanently deleted.'
            : 'This category will be removed from your active list. Past transactions keep their history, and you can restore it anytime below.'
        }
        confirmLabel={deleteCandidate?.isCustom ? 'Delete' : 'Remove'}
        cancelLabel="Cancel"
        destructive
        onConfirm={() => {
          if (deleteCandidate) {
            onDeleteCategory(deleteCandidate.id);
            setDeleteCandidate(null);
          }
        }}
        onCancel={() => setDeleteCandidate(null)}
      />

      {/* Restore All Defaults Confirmation */}
      <ConfirmDialog
        open={restoreAllConfirmOpen}
        title="Restore Default Categories?"
        description="This will bring back all removed default categories and reset any renamed or recolored defaults back to original. Your custom categories will stay safe."
        confirmLabel="Restore Defaults"
        cancelLabel="Cancel"
        onConfirm={() => {
          onRestoreAllDefaults();
          setRestoreAllConfirmOpen(false);
        }}
        onCancel={() => setRestoreAllConfirmOpen(false)}
      />
    </div>
  );
}
