export type BucketType = 'cash' | 'ebt';

export type TabId = 'overview' | 'categories' | 'benefits';

export type StorageStatus = 'dexie' | 'local';

export interface BenefitsState {
  id: number;
  disability: number;
  ebt: number;
  cashAssistEnabled: boolean;
  cashAssistAmount: number;
}

export interface SpendingCategory {
  id: number;
  name: string;
  bucket: BucketType;
  recommendedPct: number;
}

export interface LineItem {
  id: number;
  categoryId: number;
  name: string;
  amount: number;
}

export interface BudgetSummary {
  cashTotal: number;
  ebtTotal: number;
  totalResources: number;
  cashPlanned: number;
  ebtPlanned: number;
  cashLeft: number;
  ebtLeft: number;
}
