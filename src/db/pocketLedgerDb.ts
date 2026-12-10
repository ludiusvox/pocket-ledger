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
  disability: 0,
  ebt: 0,
  cashAssistEnabled: false,
  cashAssistAmount: 0,
};

export const DEFAULT_CATEGORIES: SpendingCategory[] = [];

export const DEFAULT_LINE_ITEMS: LineItem[] = [];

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
  const isUpdate = category.id !== undefined;
  let id = category.id ?? Date.now();
  if (dbInstance) {
    try {
      if (isUpdate) {
        await dbInstance.categories.put(category as SpendingCategory);
        id = category.id as number;
      } else {
        id = await dbInstance.categories.add(category as SpendingCategory);
      }
    } catch {
      id = category.id ?? Date.now();
    }
  }
  const updatedCats =
    isUpdate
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
  const isUpdate = item.id !== undefined;
  let id = item.id ?? Date.now();
  if (dbInstance) {
    try {
      if (isUpdate) {
        await dbInstance.lineItems.put(item as LineItem);
        id = item.id as number;
      } else {
        id = await dbInstance.lineItems.add(item as LineItem);
      }
    } catch {
      id = item.id ?? Date.now();
    }
  }
  const updatedItems =
    isUpdate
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
