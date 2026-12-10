import Dexie, { type Table } from 'dexie';
import type {
  BenefitsState,
  BudgetSummary,
  LineItem,
  SpendingCategory,
  StorageStatus,
} from '../types/budget';

export const DEFAULT_BENEFITS: BenefitsState = {
  id: 1,
  disability: 943.0,
  ebt: 291.0,
  cashAssistEnabled: false,
  cashAssistAmount: 215.0,
};

export const DEFAULT_CATEGORIES: SpendingCategory[] = [
  { id: 1, name: 'Groceries & Pantry', bucket: 'ebt', recommendedPct: 100 },
  { id: 2, name: 'Housing & Utilities', bucket: 'cash', recommendedPct: 45 },
  { id: 3, name: 'Health & Pharmacy', bucket: 'cash', recommendedPct: 15 },
  { id: 4, name: 'Transit & Errands', bucket: 'cash', recommendedPct: 12 },
  { id: 5, name: 'Household & Personal Care', bucket: 'cash', recommendedPct: 10 },
];

export const DEFAULT_LINE_ITEMS: LineItem[] = [
  { id: 1, categoryId: 1, name: 'Weekly produce & staples', amount: 180.0 },
  { id: 2, categoryId: 1, name: 'Bulk rice, beans & frozen', amount: 70.0 },
  { id: 3, categoryId: 2, name: 'Subsidized rent share', amount: 320.0 },
  { id: 4, categoryId: 2, name: 'Electric & gas', amount: 78.0 },
  { id: 5, categoryId: 2, name: 'Prepaid phone plan', amount: 35.0 },
  { id: 6, categoryId: 3, name: 'Rx copays', amount: 24.0 },
  { id: 7, categoryId: 3, name: 'Over-the-counter supplies', amount: 32.0 },
  { id: 8, categoryId: 4, name: 'Reduced-fare bus pass', amount: 28.0 },
  { id: 9, categoryId: 5, name: 'Laundry & detergent', amount: 22.0 },
  { id: 10, categoryId: 5, name: 'Toiletries', amount: 26.0 },
];

const FALLBACK_STORAGE_KEY = 'pocketledger_state_v1';

class PocketLedgerDexie extends Dexie {
  benefits!: Table<BenefitsState, number>;
  categories!: Table<SpendingCategory, number>;
  lineItems!: Table<LineItem, number>;

  constructor() {
    super('PocketLedgerDB');
    this.version(1).stores({
      benefits: 'id',
      categories: '++id, bucket',
      lineItems: '++id, categoryId',
    });
  }
}

export interface PersistedBudgetState {
  benefits: BenefitsState;
  categories: SpendingCategory[];
  lineItems: LineItem[];
  storageStatus: StorageStatus;
}

let dbInstance: PocketLedgerDexie | null = null;

function readLocalFallback(): Omit<PersistedBudgetState, 'storageStatus'> | null {
  try {
    const raw = window.localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.benefits || !Array.isArray(parsed.categories) || !Array.isArray(parsed.lineItems)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeLocalFallback(data: Omit<PersistedBudgetState, 'storageStatus'>): void {
  try {
    window.localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export async function loadPocketLedgerData(): Promise<PersistedBudgetState> {
  try {
    const db = new PocketLedgerDexie();
    await db.open();
    dbInstance = db;

    let benefits = await db.benefits.get(1);
    if (!benefits) {
      benefits = { ...DEFAULT_BENEFITS };
      await db.benefits.put(benefits);
    }

    const catCount = await db.categories.count();
    let categories: SpendingCategory[];
    let lineItems: LineItem[];

    if (catCount === 0) {
      categories = DEFAULT_CATEGORIES.map((c) => ({ ...c }));
      lineItems = DEFAULT_LINE_ITEMS.map((l) => ({ ...l }));
      await db.categories.bulkPut(categories);
      await db.lineItems.bulkPut(lineItems);
    } else {
      categories = await db.categories.toArray();
      lineItems = await db.lineItems.toArray();
    }

    writeLocalFallback({ benefits, categories, lineItems });
    return { benefits, categories, lineItems, storageStatus: 'dexie' };
  } catch {
    dbInstance = null;
    const local = readLocalFallback();
    if (local) {
      return { ...local, storageStatus: 'local' };
    }
    const defaults = {
      benefits: { ...DEFAULT_BENEFITS },
      categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
      lineItems: DEFAULT_LINE_ITEMS.map((l) => ({ ...l })),
    };
    writeLocalFallback(defaults);
    return { ...defaults, storageStatus: 'local' };
  }
}

export async function persistBenefits(
  benefits: BenefitsState,
  snapshot: Omit<PersistedBudgetState, 'storageStatus'>,
): Promise<void> {
  writeLocalFallback(snapshot);
  if (dbInstance) {
    try {
      await dbInstance.benefits.put(benefits);
    } catch {
      // Fallback already saved
    }
  }
}

export async function persistCategory(
  category: Omit<SpendingCategory, 'id'> & { id?: number },
  snapshot: Omit<PersistedBudgetState, 'storageStatus'>,
): Promise<number> {
  let id = category.id ?? Date.now();
  if (dbInstance) {
    try {
      if (category.id !== undefined) {
        await dbInstance.categories.put(category as SpendingCategory);
        id = category.id;
      } else {
        id = await dbInstance.categories.add(category as SpendingCategory);
      }
    } catch {
      id = category.id ?? Date.now();
    }
  }
  const updatedCats =
    category.id !== undefined
      ? snapshot.categories.map((c) => (c.id === id ? { ...category, id } : c))
      : [...snapshot.categories, { ...category, id }];
  writeLocalFallback({ ...snapshot, categories: updatedCats });
  return id;
}

export async function deleteCategoryFromDb(
  categoryId: number,
  snapshot: Omit<PersistedBudgetState, 'storageStatus'>,
): Promise<void> {
  writeLocalFallback(snapshot);
  if (dbInstance) {
    try {
      await dbInstance.categories.delete(categoryId);
      const orphanItems = await dbInstance.lineItems.where('categoryId').equals(categoryId).primaryKeys();
      if (orphanItems.length > 0) {
        await dbInstance.lineItems.bulkDelete(orphanItems);
      }
    } catch {
      // Fallback already saved
    }
  }
}

export async function persistLineItem(
  item: Omit<LineItem, 'id'> & { id?: number },
  snapshot: Omit<PersistedBudgetState, 'storageStatus'>,
): Promise<number> {
  let id = item.id ?? Date.now();
  if (dbInstance) {
    try {
      if (item.id !== undefined) {
        await dbInstance.lineItems.put(item as LineItem);
        id = item.id;
      } else {
        id = await dbInstance.lineItems.add(item as LineItem);
      }
    } catch {
      id = item.id ?? Date.now();
    }
  }
  const updatedItems =
    item.id !== undefined
      ? snapshot.lineItems.map((l) => (l.id === id ? { ...item, id } : l))
      : [...snapshot.lineItems, { ...item, id }];
  writeLocalFallback({ ...snapshot, lineItems: updatedItems });
  return id;
}

export async function removeLineItemFromDb(
  itemId: number,
  snapshot: Omit<PersistedBudgetState, 'storageStatus'>,
): Promise<void> {
  writeLocalFallback(snapshot);
  if (dbInstance) {
    try {
      await dbInstance.lineItems.delete(itemId);
    } catch {
      // Fallback already saved
    }
  }
}

export async function resetPocketLedgerToDefaults(): Promise<PersistedBudgetState> {
  const benefits = { ...DEFAULT_BENEFITS };
  const categories = DEFAULT_CATEGORIES.map((c) => ({ ...c }));
  const lineItems = DEFAULT_LINE_ITEMS.map((l) => ({ ...l }));

  writeLocalFallback({ benefits, categories, lineItems });

  if (dbInstance) {
    try {
      await dbInstance.benefits.clear();
      await dbInstance.categories.clear();
      await dbInstance.lineItems.clear();
      await dbInstance.benefits.put(benefits);
      await dbInstance.categories.bulkPut(categories);
      await dbInstance.lineItems.bulkPut(lineItems);
      return { benefits, categories, lineItems, storageStatus: 'dexie' };
    } catch {
      return { benefits, categories, lineItems, storageStatus: 'local' };
    }
  }
  return { benefits, categories, lineItems, storageStatus: 'local' };
}

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function fmtMoney(num: number): string {
  const value = Number.isFinite(num) ? num : 0;
  return currencyFormatter.format(value);
}

export function getCashTotal(benefits: BenefitsState): number {
  return (
    Number(benefits.disability || 0) +
    (benefits.cashAssistEnabled ? Number(benefits.cashAssistAmount || 0) : 0)
  );
}

export function getEbtTotal(benefits: BenefitsState): number {
  return Number(benefits.ebt || 0);
}

export function computeBudgetSummary(
  benefits: BenefitsState,
  categories: SpendingCategory[],
  lineItems: LineItem[],
): BudgetSummary {
  const cashTotal = getCashTotal(benefits);
  const ebtTotal = getEbtTotal(benefits);

  const cashCategoryIds = new Set(
    categories.filter((c) => c.bucket === 'cash').map((c) => c.id),
  );
  const ebtCategoryIds = new Set(
    categories.filter((c) => c.bucket === 'ebt').map((c) => c.id),
  );

  const cashPlanned = lineItems
    .filter((l) => cashCategoryIds.has(l.categoryId))
    .reduce((sum, l) => sum + Number(l.amount || 0), 0);

  const ebtPlanned = lineItems
    .filter((l) => ebtCategoryIds.has(l.categoryId))
    .reduce((sum, l) => sum + Number(l.amount || 0), 0);

  return {
    cashTotal,
    ebtTotal,
    totalResources: cashTotal + ebtTotal,
    cashPlanned,
    ebtPlanned,
    cashLeft: cashTotal - cashPlanned,
    ebtLeft: ebtTotal - ebtPlanned,
  };
}
