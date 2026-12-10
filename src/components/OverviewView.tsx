import { useState } from 'react';
import { fmtMoney } from '../db/pocketLedgerDb';
import type {
  BudgetSummary,
  BucketType,
  LineItem,
  SpendingCategory,
} from '../types/budget';

interface OverviewViewProps {
  summary: BudgetSummary;
  categories: SpendingCategory[];
  lineItems: LineItem[];
  onNavigateToCategories: (filter?: 'all' | BucketType) => void;
}

export function OverviewView({
  summary,
  categories,
  lineItems,
  onNavigateToCategories,
}: OverviewViewProps) {
  const [showAllItems, setShowAllItems] = useState(false);

  const sortedItems = [...lineItems].sort(
    (a, b) => Number(b.amount) - Number(a.amount),
  );
  const visibleItems = showAllItems ? sortedItems : sortedItems.slice(0, 4);

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {/* Total Monthly Resources Hero */}
      <section
        aria-label="Monthly budget summary"
        className="rounded-[24px] bg-white p-6 flex flex-col gap-4"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-[#404751]">
            Total monthly resources
          </span>
          <span className="text-xs font-medium text-[#404751]">This month</span>
        </div>

        <p className="font-[Quicksand] text-[30px] leading-[36px] md:text-[40px] md:leading-[46px] font-bold tracking-tight text-[#181C21] tabular-nums">
          {fmtMoney(summary.totalResources)}
        </p>

        {/* Dual Bucket Progress */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => onNavigateToCategories('cash')}
            className="text-left rounded-[20px] bg-[#005590] text-white p-4 flex flex-col gap-1 transition-colors duration-150 hover:bg-[#006EB8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590]"
          >
            <span className="text-xs font-medium text-[#E2EDFF]">
              Cash &amp; Disability
            </span>
            <p
              className={`font-[Quicksand] text-[18px] leading-[24px] md:text-[22px] md:leading-[28px] font-bold tabular-nums ${
                summary.cashLeft < 0 ? 'text-[#FFDAD6]' : 'text-white'
              }`}
            >
              {fmtMoney(summary.cashLeft)}
            </p>
            <span className="text-xs font-medium text-[#E2EDFF] tabular-nums">
              left of {fmtMoney(summary.cashTotal)}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateToCategories('ebt')}
            className="text-left rounded-[20px] bg-[#FED5BE] text-[#795A48] p-4 flex flex-col gap-1 transition-colors duration-150 hover:bg-[#f8cab0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765846]"
          >
            <span className="text-xs font-medium">EBT / SNAP</span>
            <p
              className={`font-[Quicksand] text-[18px] leading-[24px] md:text-[22px] md:leading-[28px] font-bold tabular-nums ${
                summary.ebtLeft < 0 ? 'text-[#93000A]' : 'text-[#795A48]'
              }`}
            >
              {fmtMoney(summary.ebtLeft)}
            </p>
            <span className="text-xs font-medium tabular-nums">
              left of {fmtMoney(summary.ebtTotal)}
            </span>
          </button>
        </div>
      </section>

      {/* Responsive 2-column content layout on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 items-start">
        {/* Budget Allocation Breakdown */}
        <section
          aria-label="Budget allocation by category"
          className="lg:col-span-7 rounded-[24px] bg-white p-5 md:p-6 flex flex-col gap-4"
        >
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-[Quicksand] text-[18px] leading-[24px] font-bold text-[#181C21]">
              Allocation breakdown
            </h2>
            <button
              type="button"
              onClick={() => onNavigateToCategories('all')}
              className="text-xs font-semibold text-[#005590] hover:underline py-1 px-1 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590] rounded"
            >
              Edit categories
            </button>
          </header>

          {categories.length === 0 ? (
            <p className="text-sm text-[#404751] py-4">
              No categories configured yet. Add a category in the Categories tab.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {categories.map((cat) => {
                const planned = lineItems
                  .filter((l) => l.categoryId === cat.id)
                  .reduce((acc, l) => acc + Number(l.amount || 0), 0);
                const base =
                  cat.bucket === 'ebt' ? summary.ebtTotal : summary.cashTotal;
                const rawPct = base > 0 ? Math.round((planned / base) * 100) : 0;
                const barWidth = Math.min(100, Math.max(0, rawPct));
                const isOverPool = rawPct > 100;
                const barColor = isOverPool
                  ? 'bg-[#BA1A1A]'
                  : cat.bucket === 'ebt'
                    ? 'bg-[#765846]'
                    : 'bg-[#005590]';
                const bucketLabel = cat.bucket === 'ebt' ? 'EBT' : 'Cash';

                return (
                  <div key={cat.id} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#181C21] truncate">
                        {cat.name} ({bucketLabel})
                      </span>
                      <span
                        className={`font-[Source_Code_Pro] text-sm font-semibold tabular-nums whitespace-nowrap ${
                          isOverPool ? 'text-[#BA1A1A]' : 'text-[#181C21]'
                        }`}
                      >
                        {fmtMoney(planned)} · {rawPct}%
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#ECEEF4] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${barColor}`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Planned Line Items Snapshot */}
        <section
          aria-label="Top planned line items"
          className="lg:col-span-5 rounded-[24px] bg-white p-5 md:p-6 flex flex-col gap-4"
        >
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-[Quicksand] text-[18px] leading-[24px] font-bold text-[#181C21]">
              Largest planned items
            </h2>
            <span className="text-xs font-medium text-[#404751] tabular-nums">
              {lineItems.length} {lineItems.length === 1 ? 'item' : 'items'}
            </span>
          </header>

          {visibleItems.length === 0 ? (
            <p className="text-sm text-[#404751] py-4">
              No planned line items yet.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {visibleItems.map((item) => {
                const cat = categories.find((c) => c.id === item.categoryId);
                const catName = cat ? cat.name : 'Budget';
                const bucketName = cat && cat.bucket === 'ebt' ? 'EBT' : 'Cash';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      onNavigateToCategories(cat ? cat.bucket : 'all')
                    }
                    className="w-full text-left rounded-[16px] bg-[#F1F3FA] px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors duration-150 hover:bg-[#E6E8EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-[#181C21] font-medium truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-[#404751] truncate">
                        {catName} · {bucketName}
                      </p>
                    </div>
                    <span className="font-[Source_Code_Pro] text-sm font-semibold tabular-nums text-[#181C21] shrink-0">
                      {fmtMoney(item.amount)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {sortedItems.length > 4 && (
            <button
              type="button"
              onClick={() => setShowAllItems((prev) => !prev)}
              className="self-start text-xs font-semibold text-[#005590] hover:underline py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590] rounded"
            >
              {showAllItems
                ? 'Show top 4 items'
                : `Show all ${sortedItems.length} items`}
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
