import { useState } from 'react';
import {
  HeartHandshake,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { fmtMoney } from '../db/pocketLedgerDb';
import type {
  BenefitsState,
  BudgetSummary,
  BucketType,
  LineItem,
  SpendingCategory,
} from '../types/budget';

interface CategoriesViewProps {
  benefits: BenefitsState;
  summary: BudgetSummary;
  categories: SpendingCategory[];
  lineItems: LineItem[];
  activeFilter: 'all' | BucketType;
  onFilterChange: (filter: 'all' | BucketType) => void;
  onOpenBenefitsSheet: () => void;
  onToggleCashAssist: () => void;
  onOpenLineItemSheet: (categoryId: number, itemToEdit?: LineItem) => void;
  onRemoveLineItem: (itemId: number) => void;
  onOpenNewCategorySheet: () => void;
  onUpdateCategoryTarget: (categoryId: number, newPct: number) => void;
  onDeleteCategory: (categoryId: number) => void;
}

interface InsightItem {
  id: string;
  title: string;
  detail: string;
  actionLabel?: string;
  variant?: 'primary' | 'secondary';
  onAction?: () => void;
}

export function CategoriesView({
  benefits,
  summary,
  categories,
  lineItems,
  activeFilter,
  onFilterChange,
  onOpenBenefitsSheet,
  onToggleCashAssist,
  onOpenLineItemSheet,
  onRemoveLineItem,
  onOpenNewCategorySheet,
  onUpdateCategoryTarget,
  onDeleteCategory,
}: CategoriesViewProps) {
  const [insightsExpanded, setInsightsExpanded] = useState(true);

  const insights: InsightItem[] = [];

  // 1. Categories exceeding recommended percentage
  categories.forEach((cat) => {
    const planned = lineItems
      .filter((l) => l.categoryId === cat.id)
      .reduce((s, l) => s + Number(l.amount || 0), 0);
    const base = cat.bucket === 'ebt' ? summary.ebtTotal : summary.cashTotal;
    const target = base * (Number(cat.recommendedPct) / 100);
    if (base > 0 && planned > target + 0.01) {
      const suggestedPct = Math.min(100, Math.ceil((planned / base) * 100));
      insights.push({
        id: `over-${cat.id}`,
        title: `${cat.name} is ${fmtMoney(planned - target)} over target`,
        detail: `Planned ${fmtMoney(planned)} vs. recommended ${cat.recommendedPct}% (${fmtMoney(target)})`,
        actionLabel: `Set ${suggestedPct}%`,
        variant: 'secondary',
        onAction: () => onUpdateCategoryTarget(cat.id, suggestedPct),
      });
    }
  });

  // 2. EBT remaining or over balance
  const ebtCat = categories.find((c) => c.bucket === 'ebt');
  if (summary.ebtLeft > 0.01 && ebtCat) {
    insights.push({
      id: 'ebt-remaining',
      title: `${fmtMoney(summary.ebtLeft)} left in EBT / SNAP`,
      detail: 'Reserve for end-of-month fresh produce or pantry staples',
      actionLabel: 'Add item',
      variant: 'primary',
      onAction: () => onOpenLineItemSheet(ebtCat.id),
    });
  } else if (summary.ebtLeft < -0.01) {
    insights.push({
      id: 'ebt-over',
      title: `EBT plan is ${fmtMoney(Math.abs(summary.ebtLeft))} over balance`,
      detail: 'Trim a grocery line item so your SNAP balance covers the month',
    });
  }

  // 3. Cash buffer or over income
  if (summary.cashLeft >= 0) {
    const pctFree =
      summary.cashTotal > 0
        ? Math.round((summary.cashLeft / summary.cashTotal) * 100)
        : 0;
    insights.push({
      id: 'cash-buffer',
      title: `${fmtMoney(summary.cashLeft)} cash buffer (${pctFree}%)`,
      detail: benefits.cashAssistEnabled
        ? 'Includes your active Cash Assistance alongside Disability'
        : 'Unallocated cash for unexpected bills or savings',
    });
  } else {
    insights.push({
      id: 'cash-over',
      title: `Cash plan is ${fmtMoney(Math.abs(summary.cashLeft))} over income`,
      detail: 'Review Cash & Disability line items to stay balanced',
    });
  }

  const filteredCategories = categories.filter(
    (c) => activeFilter === 'all' || c.bucket === activeFilter,
  );

  return (
    <div className="flex flex-col gap-4 md:gap-5">
      {/* Separate EBT and Cash Balance Summary Cards */}
      <section
        aria-label="Monthly benefit buckets"
        className="grid grid-cols-2 gap-3 items-stretch"
      >
        <button
          type="button"
          onClick={onOpenBenefitsSheet}
          className="text-left h-full rounded-[24px] bg-[#005590] text-white p-4 md:p-5 flex flex-col justify-between gap-2 transition-colors duration-150 hover:bg-[#006EB8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590]"
        >
          <div className="flex items-center justify-between gap-1 w-full">
            <span className="text-xs font-medium text-[#E2EDFF]">
              Cash &amp; Disability
            </span>
            <Pencil className="w-4 h-4 text-[#E2EDFF] shrink-0" aria-hidden="true" />
          </div>
          <div>
            <p className="font-[Quicksand] text-[22px] leading-[28px] font-bold tabular-nums">
              {fmtMoney(summary.cashLeft)}
            </p>
            <p className="text-xs font-medium text-[#E2EDFF] tabular-nums">
              left of {fmtMoney(summary.cashTotal)}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenBenefitsSheet}
          className="text-left h-full rounded-[24px] bg-[#FED5BE] text-[#795A48] p-4 md:p-5 flex flex-col justify-between gap-2 transition-colors duration-150 hover:bg-[#f8cab0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765846]"
        >
          <div className="flex items-center justify-between gap-1 w-full">
            <span className="text-xs font-medium">EBT / SNAP</span>
            <Pencil className="w-4 h-4 shrink-0" aria-hidden="true" />
          </div>
          <div>
            <p className="font-[Quicksand] text-[22px] leading-[28px] font-bold tabular-nums">
              {fmtMoney(summary.ebtLeft)}
            </p>
            <p className="text-xs font-medium tabular-nums">
              left of {fmtMoney(summary.ebtTotal)}
            </p>
          </div>
        </button>
      </section>

      {/* Cash Assistance Status Banner */}
      <section className="rounded-[20px] bg-[#F1F3FA] px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <HeartHandshake
            className="w-5 h-5 text-[#005590] shrink-0"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[#181C21] truncate">
              {benefits.cashAssistEnabled
                ? `Cash assistance: ${fmtMoney(benefits.cashAssistAmount)}`
                : 'Cash assistance: Off'}
            </p>
            <p className="text-xs text-[#404751] truncate">
              {benefits.cashAssistEnabled
                ? 'Included in your Cash & Disability total'
                : 'Tap to include TANF or general assistance'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleCashAssist}
          className="rounded-full bg-white text-[#005590] px-4 min-h-[40px] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#DCE3EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590]"
        >
          {benefits.cashAssistEnabled ? 'Disable' : 'Enable'}
        </button>
      </section>

      {/* Smart Recommendations & Budget Insights */}
      <section
        aria-label="Smart recommendations and budget insights"
        className="rounded-[24px] bg-[#F1F3FA] p-4 md:p-5 flex flex-col gap-3"
      >
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles
              className="w-4 h-4 text-[#005590] shrink-0"
              aria-hidden="true"
            />
            <h2 className="text-base font-semibold text-[#181C21]">
              Smart insights
            </h2>
          </div>
          <button
            type="button"
            aria-expanded={insightsExpanded}
            onClick={() => setInsightsExpanded((prev) => !prev)}
            className="rounded-full bg-white text-[#404751] px-3.5 min-h-[36px] text-xs font-semibold whitespace-nowrap transition-colors duration-150 hover:bg-[#DCE3EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590]"
          >
            {insightsExpanded ? 'Hide' : 'Show'}
          </button>
        </header>

        {insightsExpanded && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {insights.slice(0, 3).map((ins) => (
              <div
                key={ins.id}
                className="rounded-[16px] bg-white p-3.5 flex items-start justify-between gap-3"
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <p className="text-sm font-semibold text-[#181C21]">
                    {ins.title}
                  </p>
                  <p className="text-xs text-[#404751] leading-relaxed">
                    {ins.detail}
                  </p>
                </div>
                {ins.actionLabel && ins.onAction && (
                  <button
                    type="button"
                    onClick={ins.onAction}
                    className={`shrink-0 rounded-full px-3 min-h-[36px] text-xs font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590] ${
                      ins.variant === 'secondary'
                        ? 'bg-[#FED5BE] text-[#795A48] hover:bg-[#f8cab0]'
                        : 'bg-[#F1F3FA] text-[#005590] hover:bg-[#DCE3EF]'
                    }`}
                  >
                    {ins.actionLabel}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Segmented Bucket Filter & Add Category */}
      <section
        aria-label="Filter categories by benefit bucket"
        className="flex items-center justify-between gap-2 flex-wrap"
      >
        <div className="flex items-center gap-2">
          {(['all', 'cash', 'ebt'] as const).map((filter) => {
            const active = activeFilter === filter;
            const label =
              filter === 'all' ? 'All' : filter === 'cash' ? 'Cash' : 'EBT';
            return (
              <button
                key={filter}
                type="button"
                aria-pressed={active}
                onClick={() => onFilterChange(filter)}
                className={`inline-flex items-center justify-center rounded-full px-4 min-h-[42px] text-sm font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590] ${
                  active
                    ? 'bg-[#005590] text-white'
                    : 'bg-[#ECEEF4] text-[#404751] hover:bg-[#E6E8EF]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenNewCategorySheet}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#F1F3FA] text-[#005590] px-4 min-h-[42px] text-sm font-semibold whitespace-nowrap transition-colors duration-150 hover:bg-[#DCE3EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Category</span>
        </button>
      </section>

      {/* Section Heading */}
      <div className="flex items-baseline justify-between gap-2 pt-1">
        <h2 className="font-[Quicksand] text-[22px] leading-[28px] font-bold text-[#181C21]">
          Spending categories
        </h2>
        <span className="text-xs font-medium text-[#404751] tabular-nums">
          {filteredCategories.length}{' '}
          {filteredCategories.length === 1 ? 'category' : 'categories'}
        </span>
      </div>

      {/* Categories List */}
      {filteredCategories.length === 0 ? (
        <div className="rounded-[24px] bg-white p-8 text-center flex flex-col items-center gap-3">
          <p className="text-sm text-[#404751]">
            No categories match this filter yet.
          </p>
          <button
            type="button"
            onClick={onOpenNewCategorySheet}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#005590] text-white px-5 min-h-[44px] text-sm font-semibold hover:bg-[#006EB8]"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Create category</span>
          </button>
        </div>
      ) : (
        <section
          aria-live="polite"
          className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start"
        >
          {filteredCategories.map((cat) => {
            const items = lineItems.filter((l) => l.categoryId === cat.id);
            const planned = items.reduce(
              (s, l) => s + Number(l.amount || 0),
              0,
            );
            const bucketBase =
              cat.bucket === 'ebt' ? summary.ebtTotal : summary.cashTotal;
            const targetDollars = bucketBase * (Number(cat.recommendedPct) / 100);
            const pctUsed =
              targetDollars > 0
                ? Math.min(100, Math.round((planned / targetDollars) * 100))
                : 0;
            const isOver = planned > targetDollars + 0.01 && targetDollars > 0;

            const barColor = isOver
              ? 'bg-[#BA1A1A]'
              : cat.bucket === 'ebt'
                ? 'bg-[#765846]'
                : 'bg-[#005590]';

            return (
              <article
                key={cat.id}
                className="rounded-[24px] bg-white p-4 md:p-5 flex flex-col gap-3.5"
              >
                <header className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-semibold text-[#181C21]">
                        {cat.name}
                      </h3>
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                          cat.bucket === 'ebt'
                            ? 'bg-[#FED5BE] text-[#795A48]'
                            : 'bg-[#DCE3EF] text-[#404751]'
                        }`}
                      >
                        {cat.bucket === 'ebt' ? 'EBT' : 'Cash'}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#404751] tabular-nums">
                      Recommended: {cat.recommendedPct}% ({fmtMoney(targetDollars)})
                    </p>
                  </div>

                  <span
                    className={`font-[Source_Code_Pro] text-sm font-semibold tabular-nums shrink-0 ${
                      isOver ? 'text-[#BA1A1A]' : 'text-[#181C21]'
                    }`}
                  >
                    {fmtMoney(planned)}
                  </span>
                </header>

                <div className="w-full h-2 rounded-full bg-[#ECEEF4] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-200 ${barColor}`}
                    style={{ width: `${pctUsed}%` }}
                  />
                </div>

                <div className="flex flex-col gap-2">
                  {items.length === 0 ? (
                    <p className="text-sm text-[#404751] py-1">
                      No line items yet.
                    </p>
                  ) : (
                    items.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-[12px] bg-[#F1F3FA] pl-3 pr-1.5 py-1.5 flex items-center justify-between gap-2"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenLineItemSheet(cat.id, item)}
                          className="flex-1 min-w-0 text-left py-1.5 flex items-center justify-between gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590]"
                        >
                          <span className="text-sm text-[#181C21] truncate">
                            {item.name}
                          </span>
                          <span className="font-[Source_Code_Pro] text-sm font-semibold tabular-nums text-[#181C21] shrink-0">
                            {fmtMoney(item.amount)}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveLineItem(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[#404751] hover:text-[#BA1A1A] hover:bg-[#FFDAD6]/60 transition-colors duration-150 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BA1A1A]"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <footer className="flex items-center justify-between gap-2 pt-0.5">
                  {items.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => onDeleteCategory(cat.id)}
                      className="inline-flex items-center gap-1 rounded-full text-[#404751] hover:text-[#BA1A1A] px-3 min-h-[40px] text-xs font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BA1A1A]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  ) : (
                    <span />
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenLineItemSheet(cat.id)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#F1F3FA] text-[#005590] px-4 min-h-[42px] text-sm font-semibold whitespace-nowrap transition-colors duration-150 hover:bg-[#DCE3EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590]"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Add line item</span>
                  </button>
                </footer>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
