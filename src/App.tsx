import { useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { BenefitsView } from './components/BenefitsView';
import { CategoriesView } from './components/CategoriesView';
import { OverviewView } from './components/OverviewView';
import {
  BenefitsQuickSheet,
  LineItemSheet,
  NewCategorySheet,
} from './components/Sheets';
import {
  DEFAULT_BENEFITS,
  DEFAULT_CATEGORIES,
  DEFAULT_LINE_ITEMS,
  computeBudgetSummary,
  deleteCategoryFromDb,
  loadPocketLedgerData,
  persistBenefits,
  persistCategory,
  persistLineItem,
  removeLineItemFromDb,
  resetPocketLedgerToDefaults,
} from './db/pocketLedgerDb';
import type {
  BenefitsState,
  BucketType,
  LineItem,
  SpendingCategory,
  StorageStatus,
  TabId,
} from './types/budget';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [benefits, setBenefits] = useState<BenefitsState>(DEFAULT_BENEFITS);
  const [categories, setCategories] =
    useState<SpendingCategory[]>(DEFAULT_CATEGORIES);
  const [lineItems, setLineItems] = useState<LineItem[]>(DEFAULT_LINE_ITEMS);
  const [storageStatus, setStorageStatus] = useState<StorageStatus>('dexie');
  const [bucketFilter, setBucketFilter] = useState<'all' | BucketType>('all');

  // Interactive sheet states
  const [benefitsSheetOpen, setBenefitsSheetOpen] = useState(false);
  const [newCategorySheetOpen, setNewCategorySheetOpen] = useState(false);
  const [lineItemSheetState, setLineItemSheetState] = useState<{
    open: boolean;
    categoryId: number | null;
    itemToEdit: LineItem | null;
  }>({ open: false, categoryId: null, itemToEdit: null });

  useEffect(() => {
    let active = true;
    loadPocketLedgerData().then((loaded) => {
      if (!active) return;
      setBenefits(loaded.benefits);
      setCategories(loaded.categories);
      setLineItems(loaded.lineItems);
      setStorageStatus(loaded.storageStatus);
    });
    return () => {
      active = false;
    };
  }, []);

  const summary = useMemo(
    () => computeBudgetSummary(benefits, categories, lineItems),
    [benefits, categories, lineItems],
  );

  async function handleSaveBenefits(updated: BenefitsState) {
    setBenefits(updated);
    await persistBenefits(updated, {
      benefits: updated,
      categories,
      lineItems,
    });
  }

  async function handleToggleCashAssist() {
    const updated: BenefitsState = {
      ...benefits,
      cashAssistEnabled: !benefits.cashAssistEnabled,
    };
    await handleSaveBenefits(updated);
  }

  async function handleSaveLineItem(payload: {
    id?: number;
    categoryId: number;
    name: string;
    amount: number;
  }) {
    const isUpdate = payload.id !== undefined;
    const newId = await persistLineItem(payload, {
      benefits,
      categories,
      lineItems,
    });
    if (isUpdate) {
      setLineItems((prev) =>
        prev.map((item) =>
          item.id === payload.id
            ? { ...item, name: payload.name, amount: payload.amount }
            : item,
        ),
      );
    } else {
      setLineItems((prev) => [
        ...prev,
        {
          id: newId,
          categoryId: payload.categoryId,
          name: payload.name,
          amount: payload.amount,
        },
      ]);
    }
  }

  async function handleRemoveLineItem(itemId: number) {
    const nextItems = lineItems.filter((l) => l.id !== itemId);
    setLineItems(nextItems);
    await removeLineItemFromDb(itemId, {
      benefits,
      categories,
      lineItems: nextItems,
    });
  }

  async function handleCreateCategory(payload: {
    name: string;
    bucket: BucketType;
    recommendedPct: number;
  }) {
    const newId = await persistCategory(payload, {
      benefits,
      categories,
      lineItems,
    });
    setCategories((prev) => [...prev, { ...payload, id: newId }]);
  }

  async function handleUpdateCategoryTarget(categoryId: number, newPct: number) {
    const targetCat = categories.find((c) => c.id === categoryId);
    if (!targetCat) return;
    const updatedCat: SpendingCategory = {
      ...targetCat,
      recommendedPct: newPct,
    };
    const nextCats = categories.map((c) =>
      c.id === categoryId ? updatedCat : c,
    );
    setCategories(nextCats);
    await persistCategory(updatedCat, {
      benefits,
      categories: nextCats,
      lineItems,
    });
  }

  async function handleDeleteCategory(categoryId: number) {
    const nextCats = categories.filter((c) => c.id !== categoryId);
    const nextItems = lineItems.filter((l) => l.categoryId !== categoryId);
    setCategories(nextCats);
    setLineItems(nextItems);
    await deleteCategoryFromDb(categoryId, {
      benefits,
      categories: nextCats,
      lineItems: nextItems,
    });
  }

  async function handleResetDefaults() {
    const restored = await resetPocketLedgerToDefaults();
    setBenefits(restored.benefits);
    setCategories(restored.categories);
    setLineItems(restored.lineItems);
    setStorageStatus(restored.storageStatus);
  }

  function handleHeaderAction() {
    if (activeTab === 'benefits') {
      setActiveTab('categories');
    } else if (activeTab === 'categories') {
      setBenefitsSheetOpen(true);
    } else {
      setActiveTab('benefits');
    }
  }

  function handleNavigateToCategories(filter: 'all' | BucketType = 'all') {
    setBucketFilter(filter);
    setActiveTab('categories');
  }

  const activeLineItemCategory =
    lineItemSheetState.categoryId !== null
      ? categories.find((c) => c.id === lineItemSheetState.categoryId) ?? null
      : null;

  return (
    <AppShell
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onHeaderAction={handleHeaderAction}
      storageStatus={storageStatus}
    >
      {activeTab === 'overview' && (
        <OverviewView
          summary={summary}
          categories={categories}
          lineItems={lineItems}
          onNavigateToCategories={handleNavigateToCategories}
        />
      )}

      {activeTab === 'categories' && (
        <CategoriesView
          benefits={benefits}
          summary={summary}
          categories={categories}
          lineItems={lineItems}
          activeFilter={bucketFilter}
          onFilterChange={setBucketFilter}
          onOpenBenefitsSheet={() => setBenefitsSheetOpen(true)}
          onToggleCashAssist={handleToggleCashAssist}
          onOpenLineItemSheet={(categoryId, itemToEdit) =>
            setLineItemSheetState({
              open: true,
              categoryId,
              itemToEdit: itemToEdit ?? null,
            })
          }
          onRemoveLineItem={handleRemoveLineItem}
          onOpenNewCategorySheet={() => setNewCategorySheetOpen(true)}
          onUpdateCategoryTarget={handleUpdateCategoryTarget}
          onDeleteCategory={handleDeleteCategory}
        />
      )}

      {activeTab === 'benefits' && (
        <BenefitsView
          benefits={benefits}
          storageStatus={storageStatus}
          onSaveBenefits={handleSaveBenefits}
          onResetDefaults={handleResetDefaults}
        />
      )}

      <LineItemSheet
        open={lineItemSheetState.open}
        category={activeLineItemCategory}
        itemToEdit={lineItemSheetState.itemToEdit}
        onClose={() =>
          setLineItemSheetState({
            open: false,
            categoryId: null,
            itemToEdit: null,
          })
        }
        onSave={handleSaveLineItem}
      />

      <BenefitsQuickSheet
        open={benefitsSheetOpen}
        benefits={benefits}
        onClose={() => setBenefitsSheetOpen(false)}
        onSave={handleSaveBenefits}
      />

      <NewCategorySheet
        open={newCategorySheetOpen}
        onClose={() => setNewCategorySheetOpen(false)}
        onCreate={handleCreateCategory}
      />
    </AppShell>
  );
}
