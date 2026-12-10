import React, { useEffect, useState } from 'react';
import { DollarSign, X } from 'lucide-react';
import type {
  BenefitsState,
  BucketType,
  LineItem,
  SpendingCategory,
} from '../types/budget';

interface ModalShellProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

function ModalShell({ open, title, onClose, children }: ModalShellProps) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-end md:items-center justify-center">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-[#181C21]/40 backdrop-blur-[2px]"
        aria-hidden="true"
      />

      {/* Bottom Sheet on mobile, centered Dialog on desktop */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative z-50 w-full max-w-md rounded-t-[24px] md:rounded-[24px] bg-white p-6 shadow-xl flex flex-col gap-5 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-[Quicksand] text-[18px] leading-[24px] font-bold text-[#181C21]">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#ECEEF4] text-[#181C21] hover:bg-[#E6E8EF] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

interface LineItemSheetProps {
  open: boolean;
  category: SpendingCategory | null;
  itemToEdit: LineItem | null;
  onClose: () => void;
  onSave: (payload: {
    id?: number;
    categoryId: number;
    name: string;
    amount: number;
  }) => Promise<void>;
}

export function LineItemSheet({
  open,
  category,
  itemToEdit,
  onClose,
  onSave,
}: LineItemSheetProps) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');

  useEffect(() => {
    if (open) {
      setName(itemToEdit ? itemToEdit.name : '');
      setAmount(itemToEdit ? itemToEdit.amount.toFixed(2) : '');
    }
  }, [open, itemToEdit]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!category) return;
    const trimmed = name.trim();
    const parsedAmount = parseFloat(amount.replace(',', '.'));
    if (!trimmed || Number.isNaN(parsedAmount) || parsedAmount <= 0) return;

    const payload: any = {
      categoryId: category.id,
      name: trimmed,
      amount: parsedAmount,
    };
    if (itemToEdit?.id !== undefined) {
      payload.id = itemToEdit.id;
    }
    await onSave(payload);
    onClose();
  }

  return (
    <ModalShell
      open={open && category !== null}
      title={itemToEdit ? 'Edit line item' : 'Add line item'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {category && (
          <p className="text-sm font-semibold text-[#005590]">
            Category: {category.name}
          </p>
        )}

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-[#181C21]">Item name</span>
          <input
            type="text"
            required
            autoFocus
            placeholder="e.g. Electric bill or Fresh produce"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-[12px] bg-[#ECEEF4] border-0 px-4 py-3 text-sm text-[#181C21] placeholder:text-[#404751] focus:outline-none focus:ring-2 focus:ring-[#005590] focus:bg-white"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-[#181C21]">
            Fixed dollar amount
          </span>
          <div className="relative flex items-center">
            <DollarSign
              className="w-4 h-4 absolute left-3.5 text-[#404751] pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              required
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/[^0-9.,]/g, ''))}
              className="w-full rounded-[12px] bg-[#ECEEF4] border-0 pl-9 pr-4 py-3 font-[Source_Code_Pro] text-sm font-semibold tabular-nums text-[#181C21] placeholder:text-[#404751] focus:outline-none focus:ring-2 focus:ring-[#005590] focus:bg-white"
            />
          </div>
        </label>

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center rounded-full bg-[#005590] text-white px-6 min-h-[48px] text-sm font-semibold transition-colors duration-150 hover:bg-[#006EB8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590]"
        >
          Save to budget
        </button>
      </form>
    </ModalShell>
  );
}

interface BenefitsQuickSheetProps {
  open: boolean;
  benefits: BenefitsState;
  onClose: () => void;
  onSave: (updated: BenefitsState) => Promise<void>;
}

export function BenefitsQuickSheet({
  open,
  benefits,
  onClose,
  onSave,
}: BenefitsQuickSheetProps) {
  const [disability, setDisability] = useState('0.00');
  const [ebt, setEbt] = useState('0.00');
  const [cashAssistEnabled, setCashAssistEnabled] = useState(false);
  const [cashAssistAmount, setCashAssistAmount] = useState('0.00');

  useEffect(() => {
    if (open) {
      setDisability(benefits.disability.toFixed(2));
      setEbt(benefits.ebt.toFixed(2));
      setCashAssistEnabled(benefits.cashAssistEnabled);
      setCashAssistAmount(benefits.cashAssistAmount.toFixed(2));
    }
  }, [open, benefits]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSave({
      id: 1,
      disability: Math.max(0, parseFloat(disability.replace(',', '.')) || 0),
      ebt: Math.max(0, parseFloat(ebt.replace(',', '.')) || 0),
      cashAssistEnabled,
      cashAssistAmount: Math.max(0, parseFloat(cashAssistAmount.replace(',', '.')) || 0),
    });
    onClose();
  }

  return (
    <ModalShell open={open} title="Monthly benefits" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-[#181C21]">
            Disability (SSI / SSDI)
          </span>
          <div className="relative flex items-center">
            <DollarSign
              className="w-4 h-4 absolute left-3.5 text-[#404751] pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              required
              inputMode="decimal"
              value={disability}
              onChange={(e) => setDisability(e.target.value.replace(/[^0-9.,]/g, ''))}
              className="w-full rounded-[12px] bg-[#ECEEF4] border-0 pl-9 pr-4 py-3 font-[Source_Code_Pro] text-sm font-semibold tabular-nums text-[#181C21] focus:outline-none focus:ring-2 focus:ring-[#005590] focus:bg-white"
            />
          </div>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-[#181C21]">
            Food Stamps (SNAP / EBT)
          </span>
          <div className="relative flex items-center">
            <DollarSign
              className="w-4 h-4 absolute left-3.5 text-[#404751] pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              required
              inputMode="decimal"
              value={ebt}
              onChange={(e) => setEbt(e.target.value.replace(/[^0-9.,]/g, ''))}
              className="w-full rounded-[12px] bg-[#ECEEF4] border-0 pl-9 pr-4 py-3 font-[Source_Code_Pro] text-sm font-semibold tabular-nums text-[#181C21] focus:outline-none focus:ring-2 focus:ring-[#005590] focus:bg-white"
            />
          </div>
        </label>

        <div className="rounded-[16px] bg-[#F1F3FA] p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="sheet-cash-assist-toggle"
              className="text-sm font-semibold text-[#181C21] cursor-pointer"
            >
              Include Cash Assistance (TANF / GA)
            </label>
            <input
              id="sheet-cash-assist-toggle"
              type="checkbox"
              checked={cashAssistEnabled}
              onChange={(e) => setCashAssistEnabled(e.target.checked)}
              className="w-5 h-5 rounded accent-[#005590] cursor-pointer"
            />
          </div>

          {cashAssistEnabled && (
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[#404751]">
                Cash assistance monthly amount
              </span>
              <div className="relative flex items-center">
                <DollarSign
                  className="w-4 h-4 absolute left-3.5 text-[#404751] pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  inputMode="decimal"
                  value={cashAssistAmount}
                  onChange={(e) => setCashAssistAmount(e.target.value.replace(/[^0-9.,]/g, ''))}
                  className="w-full rounded-[12px] bg-white border-0 pl-9 pr-4 py-2.5 font-[Source_Code_Pro] text-sm font-semibold tabular-nums text-[#181C21] focus:outline-none focus:ring-2 focus:ring-[#005590]"
                />
              </div>
            </div>
          )}
        </div>

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center rounded-full bg-[#005590] text-white px-6 min-h-[48px] text-sm font-semibold transition-colors duration-150 hover:bg-[#006EB8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590]"
        >
          Update benefits
        </button>
      </form>
    </ModalShell>
  );
}

interface NewCategorySheetProps {
  open: boolean;
  onClose: () => void;
  onCreate: (payload: {
    name: string;
    bucket: BucketType;
    recommendedPct: number;
  }) => Promise<void>;
}

export function NewCategorySheet({
  open,
  onClose,
  onCreate,
}: NewCategorySheetProps) {
  const [name, setName] = useState('');
  const [bucket, setBucket] = useState<BucketType>('cash');
  const [recommendedPct, setRecommendedPct] = useState('10');

  useEffect(() => {
    if (open) {
      setName('');
      setBucket('cash');
      setRecommendedPct('10');
    }
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const pct = Math.min(100, Math.max(1, parseInt(recommendedPct, 10) || 10));
    await onCreate({ name: trimmed, bucket, recommendedPct: pct });
    onClose();
  }

  return (
    <ModalShell open={open} title="New spending category" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-[#181C21]">
            Category name
          </span>
          <input
            type="text"
            required
            autoFocus
            placeholder="e.g. Internet or Pet food"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-[12px] bg-[#ECEEF4] border-0 px-4 py-3 text-sm text-[#181C21] placeholder:text-[#404751] focus:outline-none focus:ring-2 focus:ring-[#005590] focus:bg-white"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-[#181C21]">Bucket</span>
            <select
              value={bucket}
              onChange={(e) => setBucket(e.target.value as BucketType)}
              className="w-full rounded-[12px] bg-[#ECEEF4] border-0 px-3 py-3 text-sm text-[#181C21] focus:outline-none focus:ring-2 focus:ring-[#005590] focus:bg-white"
            >
              <option value="cash">Cash &amp; Disability</option>
              <option value="ebt">EBT / SNAP</option>
            </select>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold text-[#181C21]">
              Target %
            </span>
            <input
              type="text"
              required
              inputMode="numeric"
              value={recommendedPct}
              onChange={(e) => setRecommendedPct(e.target.value.replace(/[^0-9]/g, ''))}
              className="w-full rounded-[12px] bg-[#ECEEF4] border-0 px-4 py-3 font-[Source_Code_Pro] text-sm font-semibold tabular-nums text-[#181C21] focus:outline-none focus:ring-2 focus:ring-[#005590] focus:bg-white"
            />
          </label>
        </div>

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center rounded-full bg-[#005590] text-white px-6 min-h-[48px] text-sm font-semibold transition-colors duration-150 hover:bg-[#006EB8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005590]"
        >
          Create category
        </button>
      </form>
    </ModalShell>
  );
}
