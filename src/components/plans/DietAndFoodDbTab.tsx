import React, { useEffect, useMemo, useState } from 'react';
import {
  Utensils,
  RefreshCw,
  ShoppingCart,
  Save,
  Trash2,
  Plus,
  Search,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { useFitness } from '../../context/FitnessContext';
import {
  FOOD_DATABASE,
  filterFoodsByDiet,
  getFoodById,
} from '../../services/foodDatabase';
import {
  buildWeeklyGroceryList,
  generatePersonalizedDietSlots,
  getAffordableSwap,
} from '../../services/fitnessPlansData';
import {
  DietPreference,
  FoodDbCategory,
  GeneratedMealSlot,
  MealType,
} from '../../types';

export const DietAndFoodDbTab: React.FC = () => {
  const {
    settings,
    selectedDate,
    switchDietPreference,
    addFood,
    customMealPlans,
    saveCustomMealPlan,
    deleteCustomMealPlan,
    showToast,
  } = useFitness();

  const goal = settings.activePlan?.goal || settings.fitnessGoal || 'six_pack';
  const diet: DietPreference = settings.activePlan?.dietPreference || settings.dietPreference || 'vegetarian';

  const [subView, setSubView] = useState<'diet' | 'grocery' | 'database' | 'saved'>('diet');
  const [slots, setSlots] = useState<GeneratedMealSlot[]>(() =>
    generatePersonalizedDietSlots(goal, diet)
  );
  const [customPlanName, setCustomPlanName] = useState('');
  const [dbSearch, setDbSearch] = useState('');
  const [dbCategory, setDbCategory] = useState<'all' | FoodDbCategory>('all');
  const [replaceTarget, setReplaceTarget] = useState<{ slotId: string; itemIdx: number } | null>(null);

  useEffect(() => {
    setSlots(generatePersonalizedDietSlots(goal, diet));
  }, [goal, diet]);

  const allowedFoods = useMemo(() => filterFoodsByDiet(FOOD_DATABASE, diet), [diet]);

  const filteredDbFoods = useMemo(() => {
    return allowedFoods.filter((f) => {
      const catOk = dbCategory === 'all' || f.category === dbCategory;
      const q = dbSearch.trim().toLowerCase();
      const qOk = !q || f.name.toLowerCase().includes(q) || f.prepInstructions.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [allowedFoods, dbCategory, dbSearch]);

  const groceryList = useMemo(() => buildWeeklyGroceryList(slots), [slots]);

  const dayTotals = useMemo(() => {
    const allItems = slots.flatMap((s) => s.items);
    const r = (n: number) => Math.round(n * 10) / 10;
    return {
      calories: Math.round(allItems.reduce((s, i) => s + i.calories, 0)),
      protein: r(allItems.reduce((s, i) => s + i.protein, 0)),
      carbs: r(allItems.reduce((s, i) => s + i.carbs, 0)),
      fat: r(allItems.reduce((s, i) => s + i.fat, 0)),
      fibre: r(allItems.reduce((s, i) => s + i.fibre, 0)),
      costInr: Math.round(allItems.reduce((s, i) => s + i.costInr, 0)),
    };
  }, [slots]);

  const updateItemQty = (slotId: string, itemIdx: number, delta: number) => {
    setSlots((prev) =>
      prev.map((slot) => {
        if (slot.id !== slotId) return slot;
        const nextItems = slot.items.map((item, idx) => {
          if (idx !== itemIdx) return item;
          const base = getFoodById(item.foodId);
          if (!base) return item;
          const nextQty = Math.max(0.5, Math.round((item.quantity + delta) * 2) / 2);
          const r = (n: number) => Math.round(n * 10) / 10;
          return {
            ...item,
            quantity: nextQty,
            calories: Math.round(base.calories * nextQty),
            protein: r(base.protein * nextQty),
            carbs: r(base.carbs * nextQty),
            fat: r(base.fat * nextQty),
            fibre: r(base.fibre * nextQty),
            costInr: Math.round(base.approxCostInr * nextQty),
          };
        });
        return { ...slot, items: nextItems };
      })
    );
  };

  const replaceItemWith = (slotId: string, itemIdx: number, newFoodId: string) => {
    const f = getFoodById(newFoodId);
    if (!f) return;
    setSlots((prev) =>
      prev.map((slot) => {
        if (slot.id !== slotId) return slot;
        const nextItems = slot.items.map((item, idx) => {
          if (idx !== itemIdx) return item;
          return {
            foodId: f.id,
            name: f.name,
            quantity: 1,
            servingLabel: f.servingSizeLabel,
            calories: f.calories,
            protein: f.protein,
            carbs: f.carbs,
            fat: f.fat,
            fibre: f.fibre,
            costInr: f.approxCostInr,
          };
        });
        return { ...slot, items: nextItems };
      })
    );
    setReplaceTarget(null);
    showToast(`Replaced with ${f.name}`, 'info');
  };

  const removeItem = (slotId: string, itemIdx: number) => {
    setSlots((prev) =>
      prev.map((slot) =>
        slot.id === slotId ? { ...slot, items: slot.items.filter((_, i) => i !== itemIdx) } : slot
      )
    );
  };

  const logSlotToFoodTracker = async (slot: GeneratedMealSlot) => {
    const mealTypeMap: Record<GeneratedMealSlot['slotKey'], MealType> = {
      breakfast: 'breakfast',
      mid_morning: 'snack',
      lunch: 'lunch',
      pre_workout: 'pre_workout',
      post_workout: 'post_workout',
      dinner: 'dinner',
    };
    const mealType = mealTypeMap[slot.slotKey];
    for (const item of slot.items) {
      await addFood({
        date: selectedDate,
        mealType,
        foodName: item.name,
        quantity: item.quantity,
        unit: 'serving',
        calories: item.calories,
        protein: item.protein,
        carbs: item.carbs,
        fats: item.fat,
        isEstimate: true,
        time: slot.time,
        notes: `Logged from ${slot.label} (${goal.replace('_', ' ')})`,
      });
    }
    showToast(`Logged ${slot.items.length} item(s) from ${slot.label} to Food Tracker!`, 'success');
  };

  const handleSaveCustomMeal = async () => {
    const trimmed = customPlanName.trim();
    if (!trimmed) {
      showToast('Enter a name to save this customized meal plan.', 'error');
      return;
    }
    await saveCustomMealPlan({
      id: `cmp_${Date.now()}`,
      name: trimmed,
      goal,
      dietPreference: diet,
      slots,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setCustomPlanName('');
  };

  return (
    <div className="space-y-4">
      {/* Diet Switcher & Sub-view Bar */}
      <div className="card-elevated p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Utensils className="w-4 h-4 text-amber-400" />
              Personalized Diet Plan & Indian Food Database
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5 capitalize">
              Goal: <strong className="text-emerald-300">{goal.replace('_', ' ')}</strong> • Total:{' '}
              <strong className="text-amber-300">{dayTotals.calories} kcal</strong> •{' '}
              <strong className="text-emerald-300">{dayTotals.protein}g P</strong> •{' '}
              <strong className="text-cyan-300">{dayTotals.carbs}g C</strong> •{' '}
              <strong className="text-purple-300">{dayTotals.fat}g F</strong> •{' '}
              <strong className="text-lime-300">{dayTotals.fibre}g Fibre</strong> •{' '}
              <strong className="text-white">~₹{dayTotals.costInr}/day</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan'] as DietPreference[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => switchDietPreference(d)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize border transition ${
                  diet === d
                    ? 'bg-emerald-600/25 text-emerald-300 border-emerald-500/60'
                    : 'bg-charcoal-900 text-slate-400 border-charcoal-800 hover:text-white'
                }`}
              >
                {d.replace('_', '-')}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs pt-2 border-t border-charcoal-800">
          {[
            { id: 'diet' as const, label: '6-Meal Diet Plan' },
            { id: 'grocery' as const, label: `Weekly Grocery List (${groceryList.length})` },
            { id: 'database' as const, label: `Food Database (${allowedFoods.length})` },
            { id: 'saved' as const, label: `Saved Plans (${customMealPlans.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubView(t.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                subView === t.id
                  ? 'bg-charcoal-800 text-white border border-emerald-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 6-MEAL PERSONALIZED DIET PLAN */}
      {subView === 'diet' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-charcoal-900/70 border border-charcoal-800 text-xs">
            <div className="flex items-center gap-2 flex-1 min-w-[220px]">
              <input
                type="text"
                placeholder="Name to save customized meal plan..."
                value={customPlanName}
                onChange={(e) => setCustomPlanName(e.target.value)}
                className="flex-1 bg-charcoal-850 border border-charcoal-750 rounded-lg px-3 py-1.5 text-white placeholder-slate-500"
              />
              <button
                type="button"
                onClick={handleSaveCustomMeal}
                className="px-3 py-1.5 rounded-lg btn-primary text-xs flex items-center gap-1"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setSlots(generatePersonalizedDietSlots(goal, diet))}
              className="px-3 py-1.5 rounded-lg btn-ghost-glass text-xs flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset to Goal Default</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {slots.map((slot) => {
              const sCal = Math.round(slot.items.reduce((s, i) => s + i.calories, 0));
              const sProt = Math.round(slot.items.reduce((s, i) => s + i.protein, 0) * 10) / 10;
              const sCarb = Math.round(slot.items.reduce((s, i) => s + i.carbs, 0) * 10) / 10;
              const sFat = Math.round(slot.items.reduce((s, i) => s + i.fat, 0) * 10) / 10;
              const sFib = Math.round(slot.items.reduce((s, i) => s + i.fibre, 0) * 10) / 10;
              return (
                <div key={slot.id} className="card-base p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal-800 pb-2.5">
                    <div>
                      <div className="text-sm font-bold text-white flex items-center gap-2">
                        <span>{slot.label}</span>
                        <span className="text-[10px] font-mono text-cyan-300 px-1.5 py-0.5 rounded bg-charcoal-900 border border-charcoal-800">
                          {slot.time}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {sCal} kcal • {sProt}g P • {sCarb}g C • {sFat}g F • {sFib}g Fibre
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => logSlotToFoodTracker(slot)}
                      className="px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-700/60 text-emerald-300 text-[11px] font-bold flex items-center gap-1 transition"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Log Meal</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {slot.items.map((item, idx) => {
                      const isReplacing =
                        replaceTarget?.slotId === slot.id && replaceTarget?.itemIdx === idx;
                      const cheapId = getAffordableSwap(item.foodId);
                      return (
                        <div
                          key={`${item.foodId}-${idx}`}
                          className="p-2.5 rounded-xl bg-charcoal-900 border border-charcoal-800 text-xs space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-semibold text-white truncate">{item.name}</div>
                              <div className="text-[10px] text-slate-400 font-mono">
                                {item.quantity} × {item.servingLabel} • {item.calories} kcal •{' '}
                                {item.protein}g P • ₹{item.costInr}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <button
                                type="button"
                                onClick={() => updateItemQty(slot.id, idx, -0.5)}
                                className="w-6 h-6 rounded bg-charcoal-850 hover:bg-charcoal-800 text-slate-300 font-bold"
                                title="Decrease serving"
                              >
                                -
                              </button>
                              <button
                                type="button"
                                onClick={() => updateItemQty(slot.id, idx, 0.5)}
                                className="w-6 h-6 rounded bg-charcoal-850 hover:bg-charcoal-800 text-emerald-300 font-bold"
                                title="Increase serving"
                              >
                                +
                              </button>
                              <button
                                type="button"
                                onClick={() => removeItem(slot.id, idx)}
                                className="p-1 text-slate-400 hover:text-rose-400"
                                title="Remove food"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                            <button
                              type="button"
                              onClick={() =>
                                setReplaceTarget(isReplacing ? null : { slotId: slot.id, itemIdx: idx })
                              }
                              className="px-2 py-0.5 rounded bg-charcoal-850 hover:bg-charcoal-800 text-cyan-300 border border-charcoal-750"
                            >
                              {isReplacing ? 'Cancel' : 'Replace Food'}
                            </button>
                            {cheapId && cheapId !== item.foodId && (
                              <button
                                type="button"
                                onClick={() => replaceItemWith(slot.id, idx, cheapId)}
                                className="px-2 py-0.5 rounded bg-amber-950/40 hover:bg-amber-950/70 text-amber-300 border border-amber-800/50 flex items-center gap-1"
                              >
                                <Sparkles className="w-2.5 h-2.5" />
                                Budget Swap
                              </button>
                            )}
                          </div>

                          {isReplacing && (
                            <select
                              autoFocus
                              defaultValue={item.foodId}
                              onChange={(e) => replaceItemWith(slot.id, idx, e.target.value)}
                              className="w-full bg-charcoal-850 border border-cyan-600/60 rounded-lg p-1.5 text-[11px] text-white"
                            >
                              {allowedFoods.map((f) => (
                                <option key={f.id} value={f.id}>
                                  {f.name} — {f.calories} kcal, {f.protein}g P, ₹{f.approxCostInr}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* WEEKLY GROCERY LIST */}
      {subView === 'grocery' && (
        <div className="card-base p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal-800 pb-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-emerald-400" />
              7-Day Auto-Generated Grocery List
            </h4>
            <span className="text-xs font-bold text-amber-300">
              Estimated Weekly Cost: ₹
              {groceryList.reduce((s, g) => s + g.approxWeeklyCostInr, 0)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            {groceryList.map((g) => (
              <div
                key={g.foodId}
                className="p-3 rounded-xl bg-charcoal-900 border border-charcoal-800 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">{g.name}</div>
                  <div className="text-[10px] text-slate-400">
                    {g.weeklyServings} × {g.servingLabel}
                  </div>
                </div>
                <span className="text-[11px] font-mono font-bold text-emerald-300 flex-shrink-0">
                  ~₹{g.approxWeeklyCostInr}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FOOD DATABASE BROWSER */}
      {subView === 'database' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search paneer, soya chunks, eggs, chicken, oats..."
                value={dbSearch}
                onChange={(e) => setDbSearch(e.target.value)}
                className="w-full bg-charcoal-900 border border-charcoal-800 rounded-xl pl-9 pr-3 py-2 text-white placeholder-slate-500"
              />
            </div>
            {(['all', 'protein', 'carbs', 'fats', 'produce'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setDbCategory(cat)}
                className={`px-3 py-2 rounded-xl capitalize font-semibold border transition ${
                  dbCategory === cat
                    ? 'bg-emerald-600/25 text-emerald-300 border-emerald-500/50'
                    : 'bg-charcoal-900 text-slate-400 border-charcoal-800 hover:text-white'
                }`}
              >
                {cat === 'produce' ? 'Veg & Fruit' : cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredDbFoods.map((f) => (
              <div key={f.id} className="card-base p-4 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-white text-sm">{f.name}</h4>
                    <div className="text-[10px] text-slate-400 flex items-center gap-1.5 mt-0.5 capitalize">
                      <span>{f.servingSizeLabel}</span>
                      <span className="px-1.5 py-0.2 rounded bg-charcoal-850 border border-charcoal-750 text-cyan-300">
                        {f.rawOrCooked}
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-950/60 text-amber-300 border border-amber-800/60">
                    ~₹{f.approxCostInr}
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-1 text-center pt-1 font-mono text-[10px]">
                  <div className="p-1.5 rounded bg-charcoal-900">
                    <div className="font-bold text-amber-300">{f.calories}</div>
                    <div className="text-slate-500">kcal</div>
                  </div>
                  <div className="p-1.5 rounded bg-charcoal-900">
                    <div className="font-bold text-emerald-300">{f.protein}g</div>
                    <div className="text-slate-500">P</div>
                  </div>
                  <div className="p-1.5 rounded bg-charcoal-900">
                    <div className="font-bold text-cyan-300">{f.carbs}g</div>
                    <div className="text-slate-500">C</div>
                  </div>
                  <div className="p-1.5 rounded bg-charcoal-900">
                    <div className="font-bold text-purple-300">{f.fat}g</div>
                    <div className="text-slate-500">F</div>
                  </div>
                  <div className="p-1.5 rounded bg-charcoal-900">
                    <div className="font-bold text-lime-300">{f.fibre}g</div>
                    <div className="text-slate-500">Fib</div>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">{f.prepInstructions}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SAVED CUSTOM MEAL PLANS */}
      {subView === 'saved' && (
        <div className="space-y-3">
          {customMealPlans.length === 0 ? (
            <div className="card-base p-6 text-center text-xs text-slate-400">
              No saved custom meal plans yet. Customize any meal under <strong>6-Meal Diet Plan</strong> and click <strong>Save</strong>.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {customMealPlans.map((plan) => (
                <div key={plan.id} className="card-base p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-white flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      {plan.name}
                    </div>
                    <div className="text-[11px] text-slate-400 capitalize mt-0.5">
                      {plan.goal.replace('_', ' ')} • {plan.dietPreference.replace('_', '-')} •{' '}
                      {plan.slots.length} meals
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSlots(plan.slots);
                        setSubView('diet');
                        showToast(`Loaded "${plan.name}"!`, 'info');
                      }}
                      className="px-3 py-1.5 rounded-lg btn-ghost-glass text-xs font-semibold"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCustomMealPlan(plan.id)}
                      className="p-1.5 rounded-lg bg-charcoal-900 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
