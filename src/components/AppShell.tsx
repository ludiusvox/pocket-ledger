import React from 'react';
import {
  Banknote,
  LayoutDashboard,
  PieChart,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react';
import type { StorageStatus, TabId } from '../types/budget';

interface AppShellProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  onHeaderAction: () => void;
  storageStatus: StorageStatus;
  children: React.ReactNode;
}

export function AppShell({
  activeTab,
  onTabChange,
  onHeaderAction,
  storageStatus,
  children,
}: AppShellProps) {
  const headerActionLabel = activeTab === 'benefits' ? 'Budget' : 'Benefits';
  const HeaderActionIcon = activeTab === 'benefits' ? PieChart : SlidersHorizontal;
  const storageLabel =
    storageStatus === 'dexie' ? 'Saved in Dexie.DB' : 'Local session store';

  return (
    <div className="min-h-screen w-full bg-[#F8F9FF] text-[#181C21] flex flex-col">
      {/* Desktop Top Navigation Bar (3-zone Top Bar Contract) */}
      <header className="hidden md:flex sticky top-0 z-20 bg-[#F8F9FF]/95 backdrop-blur-sm border-b border-[#E6E8EF]">
        <div className="w-full max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onTabChange('overview')}
            className="font-[Quicksand] text-xl font-bold tracking-tight text-[#181C21] whitespace-nowrap shrink-0 flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590] rounded-lg"
          >
            <span className="w-8 h-8 rounded-full bg-[#005590] text-white inline-flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>PocketLedger</span>
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav aria-label="Primary navigation" className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => onTabChange('overview')}
              aria-current={activeTab === 'overview' ? 'page' : undefined}
              className={`py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590] ${
                activeTab === 'overview'
                  ? 'border-[#005590] text-[#005590] font-semibold'
                  : 'border-transparent text-[#404751] hover:text-[#181C21]'
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => onTabChange('categories')}
              aria-current={activeTab === 'categories' ? 'page' : undefined}
              className={`py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590] ${
                activeTab === 'categories'
                  ? 'border-[#005590] text-[#005590] font-semibold'
                  : 'border-transparent text-[#404751] hover:text-[#181C21]'
              }`}
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => onTabChange('benefits')}
              aria-current={activeTab === 'benefits' ? 'page' : undefined}
              className={`py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 border-b-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590] ${
                activeTab === 'benefits'
                  ? 'border-[#005590] text-[#005590] font-semibold'
                  : 'border-transparent text-[#404751] hover:text-[#181C21]'
              }`}
            >
              Benefits
            </button>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={onHeaderAction}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FED5BE] text-[#795A48] px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#f5c7ad] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765846]"
            >
              <HeaderActionIcon className="w-4 h-4" aria-hidden="true" />
              <span>{headerActionLabel}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Sticky Header (faithful Stitch shell, <= 56px) */}
      <header className="md:hidden sticky top-0 z-20 bg-[#F8F9FF]/95 backdrop-blur-sm px-4 py-2.5 flex items-center justify-between gap-2 max-w-md w-full mx-auto">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-[#005590] text-white flex items-center justify-center shrink-0">
            <Wallet className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="font-[Quicksand] text-[18px] leading-[22px] font-bold text-[#181C21] truncate">
              PocketLedger
            </h1>
            <p className="text-[11px] leading-[14px] font-medium text-[#404751] truncate">
              {storageLabel}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onHeaderAction}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#FED5BE] text-[#795A48] px-4 min-h-[40px] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#f5c7ad] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#765846]"
        >
          <HeaderActionIcon className="w-4 h-4" aria-hidden="true" />
          <span>{headerActionLabel}</span>
        </button>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-md md:max-w-6xl mx-auto px-4 md:px-6 pt-3 pb-24 md:py-8">
        {children}
      </main>

      {/* Mobile Bottom Navigation Bar (faithful Stitch 3-tab bar) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-20 bg-white/95 backdrop-blur-md border-t border-[#E6E8EF] px-4 py-1.5 grid grid-cols-3 gap-2"
      >
        <button
          type="button"
          onClick={() => onTabChange('overview')}
          aria-current={activeTab === 'overview' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[46px] py-1 rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590] ${
            activeTab === 'overview'
              ? 'bg-[#DCE3EF] text-[#005590]'
              : 'text-[#404751] hover:text-[#005590]'
          }`}
        >
          <LayoutDashboard
            className="w-[18px] h-[18px]"
            strokeWidth={activeTab === 'overview' ? 2.4 : 1.9}
            aria-hidden="true"
          />
          <span className="text-[11px] leading-[14px] font-semibold whitespace-nowrap">
            Overview
          </span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('categories')}
          aria-current={activeTab === 'categories' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[46px] py-1 rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590] ${
            activeTab === 'categories'
              ? 'bg-[#DCE3EF] text-[#005590]'
              : 'text-[#404751] hover:text-[#005590]'
          }`}
        >
          <PieChart
            className="w-[18px] h-[18px]"
            strokeWidth={activeTab === 'categories' ? 2.4 : 1.9}
            aria-hidden="true"
          />
          <span className="text-[11px] leading-[14px] font-semibold whitespace-nowrap">
            Categories
          </span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange('benefits')}
          aria-current={activeTab === 'benefits' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-0.5 min-h-[46px] py-1 rounded-full transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590] ${
            activeTab === 'benefits'
              ? 'bg-[#DCE3EF] text-[#005590]'
              : 'text-[#404751] hover:text-[#005590]'
          }`}
        >
          <Banknote
            className="w-[18px] h-[18px]"
            strokeWidth={activeTab === 'benefits' ? 2.4 : 1.9}
            aria-hidden="true"
          />
          <span className="text-[11px] leading-[14px] font-semibold whitespace-nowrap">
            Benefits
          </span>
        </button>
      </nav>
    </div>
  );
}
