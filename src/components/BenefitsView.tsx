import React, { useEffect, useState } from 'react';
import {
  Accessibility,
  DollarSign,
  HeartHandshake,
  RotateCcw,
  ShoppingBasket,
} from 'lucide-react';
import { fmtMoney } from '../db/pocketLedgerDb';
import type { BenefitsState, StorageStatus } from '../types/budget';

interface BenefitsViewProps {
  benefits: BenefitsState;
  storageStatus: StorageStatus;
  onSaveBenefits: (updated: BenefitsState) => Promise<void>;
  onResetDefaults: () => Promise<void>;
}

export function BenefitsView({
  benefits,
  storageStatus,
  onSaveBenefits,
  onResetDefaults,
}: BenefitsViewProps) {
  const [disability, setDisability] = useState(benefits.disability.toFixed(2));
  const [ebt, setEbt] = useState(benefits.ebt.toFixed(2));
  const [cashAssistEnabled, setCashAssistEnabled] = useState(
    benefits.cashAssistEnabled,
  );
  const [cashAssistAmount, setCashAssistAmount] = useState(
    (benefits.cashAssistAmount || 215).toFixed(2),
  );
  const [savedVisible, setSavedVisible] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setDisability(benefits.disability.toFixed(2));
    setEbt(benefits.ebt.toFixed(2));
    setCashAssistEnabled(benefits.cashAssistEnabled);
    setCashAssistAmount((benefits.cashAssistAmount || 215).toFixed(2));
  }, [benefits]);

  const parsedDisability = Math.max(0, parseFloat(disability) || 0);
  const parsedEbt = Math.max(0, parseFloat(ebt) || 0);
  const parsedCashAssist = Math.max(0, parseFloat(cashAssistAmount) || 0);
  const liveCashTotal =
    parsedDisability + (cashAssistEnabled ? parsedCashAssist : 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSaveBenefits({
      id: 1,
      disability: parsedDisability,
      ebt: parsedEbt,
      cashAssistEnabled,
      cashAssistAmount: parsedCashAssist,
    });
    setSavedVisible(true);
    window.setTimeout(() => setSavedVisible(false), 2600);
  }

  async function handleConfirmReset() {
    await onResetDefaults();
    setConfirmReset(false);
    setSavedVisible(true);
    window.setTimeout(() => setSavedVisible(false), 2600);
  }

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      {/* Separate Bucket Totals */}
      <section
        aria-label="Benefit bucket totals"
        className="grid grid-cols-2 gap-3 items-stretch"
      >
        <div className="h-full rounded-[24px] bg-[#005590] text-white p-4 md:p-5 flex flex-col justify-between gap-1">
          <span className="text-xs font-medium text-[#E2EDFF]">
            Cash &amp; Disability
          </span>
          <p className="font-[Quicksand] text-[22px] leading-[28px] font-bold tabular-nums">
            {fmtMoney(liveCashTotal)}
          </p>
          <span className="text-xs font-medium text-[#E2EDFF]">
            Monthly cash pool
          </span>
        </div>

        <div className="h-full rounded-[24px] bg-[#FED5BE] text-[#795A48] p-4 md:p-5 flex flex-col justify-between gap-1">
          <span className="text-xs font-medium">EBT / SNAP</span>
          <p className="font-[Quicksand] text-[22px] leading-[28px] font-bold tabular-nums">
            {fmtMoney(parsedEbt)}
          </p>
          <span className="text-xs font-medium">Eligible food only</span>
        </div>
      </section>

      {/* Benefits Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 md:gap-5">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Disability Card */}
          <section className="rounded-[24px] bg-white p-4 md:p-5 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Accessibility
                  className="w-5 h-5 text-[#005590] shrink-0"
                  aria-hidden="true"
                />
                <h2 className="text-base font-semibold text-[#181C21]">
                  Disability (SSI / SSDI)
                </h2>
              </div>
              <span className="rounded-md bg-[#DCE3EF] text-[#404751] px-2.5 py-0.5 text-xs font-semibold">
                Cash bucket
              </span>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-[#181C21]">
                Monthly deposit
              </span>
              <div className="relative flex items-center">
                <DollarSign
                  className="w-4 h-4 absolute left-3.5 text-[#404751] pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  inputMode="decimal"
                  value={disability}
                  onChange={(e) => setDisability(e.target.value)}
                  className="w-full rounded-[12px] bg-[#ECEEF4] border-0 pl-9 pr-4 py-3 font-[Source_Code_Pro] text-sm font-semibold tabular-nums text-[#181C21] focus:outline-none focus:ring-2 focus:ring-[#005590] focus:bg-white"
                />
              </div>
            </label>
          </section>

          {/* Food Stamps Card */}
          <section className="rounded-[24px] bg-white p-4 md:p-5 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShoppingBasket
                  className="w-5 h-5 text-[#765846] shrink-0"
                  aria-hidden="true"
                />
                <h2 className="text-base font-semibold text-[#181C21]">
                  Food Stamps (SNAP / EBT)
                </h2>
              </div>
              <span className="rounded-md bg-[#FED5BE] text-[#795A48] px-2.5 py-0.5 text-xs font-semibold">
                EBT bucket
              </span>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="text-sm font-semibold text-[#181C21]">
                Monthly EBT load
              </span>
              <div className="relative flex items-center">
                <DollarSign
                  className="w-4 h-4 absolute left-3.5 text-[#404751] pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  inputMode="decimal"
                  value={ebt}
                  onChange={(e) => setEbt(e.target.value)}
                  className="w-full rounded-[12px] bg-[#ECEEF4] border-0 pl-9 pr-4 py-3 font-[Source_Code_Pro] text-sm font-semibold tabular-nums text-[#181C21] focus:outline-none focus:ring-2 focus:ring-[#005590] focus:bg-white"
                />
              </div>
              <span className="text-xs text-[#404751]">
                Tracked separately from cash so grocery plans stay accurate
              </span>
            </label>
          </section>

          {/* Optional Cash Assistance Card */}
          <section className="lg:col-span-2 rounded-[24px] bg-white p-4 md:p-5 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <HeartHandshake
                  className="w-5 h-5 text-[#005590] shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <h2 className="text-base font-semibold text-[#181C21]">
                    Cash Assistance
                  </h2>
                  <p className="text-xs text-[#404751]">
                    Optional TANF or general assistance
                  </p>
                </div>
              </div>

              <label className="inline-flex items-center cursor-pointer min-w-[44px] min-h-[44px] justify-end">
                <input
                  type="checkbox"
                  aria-label="Enable Cash Assistance"
                  checked={cashAssistEnabled}
                  onChange={(e) => setCashAssistEnabled(e.target.checked)}
                  className="w-5 h-5 rounded accent-[#005590] cursor-pointer"
                />
              </label>
            </div>

            {cashAssistEnabled && (
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold text-[#181C21]">
                  Monthly cash assistance
                </span>
                <div className="relative flex items-center">
                  <DollarSign
                    className="w-4 h-4 absolute left-3.5 text-[#404751] pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    inputMode="decimal"
                    value={cashAssistAmount}
                    onChange={(e) => setCashAssistAmount(e.target.value)}
                    className="w-full rounded-[12px] bg-[#ECEEF4] border-0 pl-9 pr-4 py-3 font-[Source_Code_Pro] text-sm font-semibold tabular-nums text-[#181C21] focus:outline-none focus:ring-2 focus:ring-[#005590] focus:bg-white"
                  />
                </div>
              </label>
            )}
          </section>
        </div>

        {savedVisible && (
          <div
            role="status"
            className="rounded-[16px] bg-[#FED5BE] text-[#795A48] px-4 py-3 text-sm font-semibold text-center"
          >
            {storageStatus === 'dexie'
              ? 'Benefits saved to Dexie.DB'
              : 'Benefits saved to local storage'}
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            type="submit"
            className="w-full sm:flex-1 inline-flex items-center justify-center rounded-full bg-[#005590] text-white px-6 min-h-[48px] text-sm font-semibold transition-colors duration-150 hover:bg-[#006EB8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590]"
          >
            Save benefits
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 rounded-full bg-[#ECEEF4] text-[#404751] px-5 min-h-[48px] text-sm font-semibold whitespace-nowrap transition-colors duration-150 hover:bg-[#E6E8EF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590]"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Reset defaults</span>
            </button>
          ) : (
            <div className="w-full sm:w-auto flex items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmReset}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center rounded-full bg-[#BA1A1A] text-white px-4 min-h-[48px] text-sm font-semibold whitespace-nowrap hover:bg-[#93000A]"
              >
                Confirm reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="inline-flex items-center justify-center rounded-full bg-[#ECEEF4] text-[#404751] px-4 min-h-[48px] text-sm font-semibold whitespace-nowrap hover:bg-[#E6E8EF]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
