import React, { useMemo, useState } from 'react';
import {
  Calculator,
  Calendar,
  Download,
  Flame,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useFitness } from '../../context/FitnessContext';
import { FoodItem, MealType } from '../../types';
import { exportToCSV } from '../../services/excelExportService';
import { formatDisplayDate } from '../../utils/dateUtils';

const MEAL_ORDER: { type: MealType; label: string }[] = [
  { type: 'breakfast', label: 'Breakfast' },
  { type: 'lunch', label: 'Lunch' },
  { type: 'pre_workout', label: 'Pre-Workout' },
  { type: 'post_workout', label: 'Post-Workout' },
  { type: 'dinner', label: 'Dinner' },
  { type: 'snack', label: 'Snacks' },
];

export interface CalculatedMacroTargets {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  waterL: number;
}

/**
 * Derives realistic daily Fat (25% of calories) and Carbohydrate (remainder)
 * targets directly from the user's configured calorie & protein targets.
 */
export function calculateDailyMacroTargets(
  calorieTarget: number,
  proteinTarget: number,
  waterTargetLiters: number
): CalculatedMacroTargets {
  const calories = Math.max(1000, Math.round(calorieTarget || 2100));
  const proteinG = Math.max(20, Math.round(proteinTarget || 80));
  const proteinKcal = proteinG * 4;
  const fatsG = Math.max(35, Math.round((calories * 0.25) / 9));
  const fatsKcal = fatsG * 9;
  const carbsG = Math.max(50, Math.round((calories - proteinKcal - fatsKcal) / 4));
  return {
    calories,
    proteinG,
    carbsG,
    fatsG,
    waterL: waterTargetLiters || 2,
  };
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export const DailyNutrientBreakdown: React.FC = () => {
  const { foodLogs, allFoodLogs, settings, stats, selectedDate, setSelectedDate } = useFitness();
  const [view, setView] = useState<'today' | 'everyday'>('today');

  const targets = useMemo(
    () =>
      calculateDailyMacroTargets(
        settings.calorieTarget,
        settings.proteinTarget,
        settings.waterTargetLiters
      ),
    [settings.calorieTarget, settings.proteinTarget, settings.waterTargetLiters]
  );

  // Selected day totals calculated strictly from actual logged food items
  const todayTotals = useMemo(() => {
    const calories = round1(foodLogs.reduce((s, f) => s + (Number(f.calories) || 0), 0));
    const protein = round1(foodLogs.reduce((s, f) => s + (Number(f.protein) || 0), 0));
    const carbs = round1(foodLogs.reduce((s, f) => s + (Number(f.carbs) || 0), 0));
    const fats = round1(foodLogs.reduce((s, f) => s + (Number(f.fats) || 0), 0));

    const pKcal = protein * 4;
    const cKcal = carbs * 4;
    const fKcal = fats * 9;
    const macroKcalSum = pKcal + cKcal + fKcal;

    const pPct = macroKcalSum > 0 ? Math.round((pKcal / macroKcalSum) * 100) : 0;
    const cPct = macroKcalSum > 0 ? Math.round((cKcal / macroKcalSum) * 100) : 0;
    const fPct = macroKcalSum > 0 ? Math.max(0, 100 - pPct - cPct) : 0;

    const weight = stats.currentWeight || settings.startingWeightKg || 50;
    const proteinPerKg = weight > 0 ? round1(protein / weight) : 0;

    return {
      calories,
      protein,
      carbs,
      fats,
      pPct,
      cPct,
      fPct,
      macroKcalSum: Math.round(macroKcalSum),
      proteinPerKg,
      weight,
    };
  }, [foodLogs, stats.currentWeight, settings.startingWeightKg]);

  // Meal-by-meal calculation for selected date
  const mealRows = useMemo(() => {
    return MEAL_ORDER.map(({ type, label }) => {
      const items: FoodItem[] = foodLogs.filter((f) => f.mealType === type);
      const calories = round1(items.reduce((s, f) => s + (Number(f.calories) || 0), 0));
      const protein = round1(items.reduce((s, f) => s + (Number(f.protein) || 0), 0));
      const carbs = round1(items.reduce((s, f) => s + (Number(f.carbs) || 0), 0));
      const fats = round1(items.reduce((s, f) => s + (Number(f.fats) || 0), 0));
      const sharePct =
        todayTotals.calories > 0 ? Math.round((calories / todayTotals.calories) * 100) : 0;
      return { type, label, count: items.length, calories, protein, carbs, fats, sharePct };
    });
  }, [foodLogs, todayTotals.calories]);

  // Everyday totals grouped by date (newest first)
  const everydayRows = useMemo(() => {
    const map = new Map<
      string,
      { date: string; count: number; calories: number; protein: number; carbs: number; fats: number }
    >();
    for (const item of allFoodLogs) {
      const existing = map.get(item.date) || {
        date: item.date,
        count: 0,
        calories: 0,
        protein: 0,
        carbs: 0,
        fats: 0,
      };
      existing.count += 1;
      existing.calories += Number(item.calories) || 0;
      existing.protein += Number(item.protein) || 0;
      existing.carbs += Number(item.carbs) || 0;
      existing.fats += Number(item.fats) || 0;
      map.set(item.date, existing);
    }

    return Array.from(map.values())
      .map((r) => {
        const calories = round1(r.calories);
        const protein = round1(r.protein);
        const carbs = round1(r.carbs);
        const fats = round1(r.fats);
        const calPct = Math.round((calories / targets.calories) * 100);
        const protPct = Math.round((protein / targets.proteinG) * 100);
        const status: 'met' | 'close' | 'low' =
          calPct >= 85 && protPct >= 85
            ? 'met'
            : calPct >= 60 || protPct >= 60
            ? 'close'
            : 'low';
        return { ...r, calories, protein, carbs, fats, calPct, protPct, status };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [allFoodLogs, targets.calories, targets.proteinG]);

  const handleExportNutrientsCSV = () => {
    exportToCSV(
      everydayRows.map((r) => ({
        Date: r.date,
        ItemsLogged: r.count,
        CaloriesKcal: r.calories,
        CalorieTarget: targets.calories,
        ProteinG: r.protein,
        ProteinTargetG: targets.proteinG,
        CarbsG: r.carbs,
        CarbsTargetG: targets.carbsG,
        FatsG: r.fats,
        FatsTargetG: targets.fatsG,
        Status: r.status.toUpperCase(),
      })),
      'FitTrack_Daily_Nutrients.csv'
    );
  };

  const calGap = round1(targets.calories - todayTotals.calories);
  const protGap = round1(targets.proteinG - todayTotals.protein);
  const carbsGap = round1(targets.carbsG - todayTotals.carbs);
  const fatsGap = round1(targets.fatsG - todayTotals.fats);

  return (
    <div className="card-elevated p-5 space-y-4">
      {/* Header & View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-cyan-400" />
            <h3 className="text-base font-bold text-white">Daily Nutrient Calculation</h3>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Live macro ratios, remaining targets, meal split & everyday history for{' '}
            {formatDisplayDate(selectedDate)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-charcoal-900 border border-charcoal-800 rounded-xl p-1 text-xs">
            <button
              type="button"
              onClick={() => setView('today')}
              className={`px-3 py-1 rounded-lg font-semibold transition ${
                view === 'today'
                  ? 'bg-emerald-600/25 text-emerald-300 border border-emerald-600/50'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Today Breakdown
            </button>
            <button
              type="button"
              onClick={() => setView('everyday')}
              className={`px-3 py-1 rounded-lg font-semibold transition ${
                view === 'everyday'
                  ? 'bg-cyan-600/25 text-cyan-300 border border-cyan-600/50'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Everyday Totals ({everydayRows.length})
            </button>
          </div>

          {everydayRows.length > 0 && (
            <button
              type="button"
              onClick={handleExportNutrientsCSV}
              className="px-3 py-1.5 rounded-xl btn-ghost-glass text-xs font-semibold flex items-center gap-1.5"
              title="Download everyday nutrient calculations as CSV"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>CSV</span>
            </button>
          )}
        </div>
      </div>

      {view === 'today' ? (
        <div className="space-y-4">
          {/* Macro Ratio Bar (Calories derived from P*4 + C*4 + F*9) */}
          <div className="p-4 rounded-xl bg-charcoal-900/80 border border-charcoal-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-400" />
                Macro Energy Split
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                P: {todayTotals.pPct}% • C: {todayTotals.cPct}% • F: {todayTotals.fPct}% ({todayTotals.proteinPerKg} g/kg protein)
              </span>
            </div>

            <div className="w-full h-3.5 rounded-full bg-charcoal-800 overflow-hidden flex">
              {todayTotals.macroKcalSum > 0 ? (
                <>
                  <div
                    className="bg-emerald-400 h-full transition-all duration-500"
                    style={{ width: `${todayTotals.pPct}%` }}
                    title={`Protein: ${todayTotals.pPct}%`}
                  />
                  <div
                    className="bg-amber-400 h-full transition-all duration-500"
                    style={{ width: `${todayTotals.cPct}%` }}
                    title={`Carbs: ${todayTotals.cPct}%`}
                  />
                  <div
                    className="bg-purple-400 h-full transition-all duration-500"
                    style={{ width: `${todayTotals.fPct}%` }}
                    title={`Fats: ${todayTotals.fPct}%`}
                  />
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[9px] text-slate-400">
                  Log food items to calculate live macro ratio
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
              <div className="p-2 rounded-lg bg-charcoal-850 border border-charcoal-800">
                <span className="text-slate-400 block">Calories</span>
                <span className={`font-bold ${calGap <= 0 ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {calGap <= 0 ? `+${Math.abs(calGap)} over` : `${calGap} kcal left`}
                </span>
              </div>
              <div className="p-2 rounded-lg bg-charcoal-850 border border-charcoal-800">
                <span className="text-slate-400 block">Protein ({targets.proteinG}g goal)</span>
                <span className={`font-bold ${protGap <= 0 ? 'text-emerald-400' : 'text-emerald-300'}`}>
                  {protGap <= 0 ? 'Target met!' : `${protGap}g left`}
                </span>
              </div>
              <div className="p-2 rounded-lg bg-charcoal-850 border border-charcoal-800">
                <span className="text-slate-400 block">Carbs (~{targets.carbsG}g goal)</span>
                <span className={`font-bold ${carbsGap <= 0 ? 'text-emerald-400' : 'text-amber-300'}`}>
                  {carbsGap <= 0 ? `+${Math.abs(carbsGap)}g over` : `${carbsGap}g left`}
                </span>
              </div>
              <div className="p-2 rounded-lg bg-charcoal-850 border border-charcoal-800">
                <span className="text-slate-400 block">Fats (~{targets.fatsG}g goal)</span>
                <span className={`font-bold ${fatsGap <= 0 ? 'text-emerald-400' : 'text-purple-300'}`}>
                  {fatsGap <= 0 ? `+${Math.abs(fatsGap)}g over` : `${fatsGap}g left`}
                </span>
              </div>
            </div>
          </div>

          {/* Meal-by-Meal Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-charcoal-800 text-slate-400 uppercase text-[10px]">
                  <th className="py-2 pr-3">Meal</th>
                  <th className="py-2 px-2 text-right">Items</th>
                  <th className="py-2 px-2 text-right text-amber-300">Calories</th>
                  <th className="py-2 px-2 text-right text-emerald-300">Protein</th>
                  <th className="py-2 px-2 text-right text-slate-300">Carbs</th>
                  <th className="py-2 px-2 text-right text-purple-300">Fats</th>
                  <th className="py-2 pl-2 text-right">% Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal-800/70">
                {mealRows.map((row) => (
                  <tr key={row.type} className="hover:bg-white/[0.02] transition">
                    <td className="py-2 pr-3 font-semibold text-slate-200">{row.label}</td>
                    <td className="py-2 px-2 text-right text-slate-400">{row.count}</td>
                    <td className="py-2 px-2 text-right font-mono text-white">{row.calories}</td>
                    <td className="py-2 px-2 text-right font-mono text-emerald-400">{row.protein}g</td>
                    <td className="py-2 px-2 text-right font-mono text-slate-300">{row.carbs}g</td>
                    <td className="py-2 px-2 text-right font-mono text-purple-300">{row.fats}g</td>
                    <td className="py-2 pl-2 text-right font-mono text-cyan-300">{row.sharePct}%</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-charcoal-700 font-extrabold text-white">
                  <td className="py-2.5 pr-3">Total Today</td>
                  <td className="py-2.5 px-2 text-right text-slate-300">{foodLogs.length}</td>
                  <td className="py-2.5 px-2 text-right font-mono text-amber-400">{todayTotals.calories}</td>
                  <td className="py-2.5 px-2 text-right font-mono text-emerald-400">{todayTotals.protein}g</td>
                  <td className="py-2.5 px-2 text-right font-mono text-white">{todayTotals.carbs}g</td>
                  <td className="py-2.5 px-2 text-right font-mono text-purple-300">{todayTotals.fats}g</td>
                  <td className="py-2.5 pl-2 text-right font-mono text-cyan-300">
                    {todayTotals.calories > 0 ? '100%' : '0%'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : everydayRows.length === 0 ? (
        <div className="p-6 text-center rounded-xl bg-charcoal-900 border border-charcoal-800 text-xs text-slate-400">
          No food logged on any day yet. Add your first meal to start calculating everyday nutrients!
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-charcoal-800 text-slate-400 uppercase text-[10px]">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 px-2 text-right">Items</th>
                <th className="py-2 px-2 text-right text-amber-300">Calories</th>
                <th className="py-2 px-2 text-right text-emerald-300">Protein</th>
                <th className="py-2 px-2 text-right text-slate-300">Carbs</th>
                <th className="py-2 px-2 text-right text-purple-300">Fats</th>
                <th className="py-2 pl-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal-800/70">
              {everydayRows.map((row) => (
                <tr
                  key={row.date}
                  onClick={() => setSelectedDate(row.date)}
                  className={`cursor-pointer hover:bg-white/[0.04] transition ${
                    row.date === selectedDate ? 'bg-emerald-950/25' : ''
                  }`}
                  title="Click to jump to this date"
                >
                  <td className="py-2.5 pr-3 font-mono font-semibold text-white flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                    <span>{row.date}</span>
                  </td>
                  <td className="py-2.5 px-2 text-right text-slate-400">{row.count}</td>
                  <td className="py-2.5 px-2 text-right font-mono text-white">
                    {row.calories} <span className="text-[10px] text-slate-400">({row.calPct}%)</span>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono text-emerald-400">
                    {row.protein}g <span className="text-[10px] text-slate-400">({row.protPct}%)</span>
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono text-slate-300">{row.carbs}g</td>
                  <td className="py-2.5 px-2 text-right font-mono text-purple-300">{row.fats}g</td>
                  <td className="py-2.5 pl-2 text-right">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        row.status === 'met'
                          ? 'bg-emerald-950 text-emerald-300 border-emerald-700/60'
                          : row.status === 'close'
                          ? 'bg-amber-950 text-amber-300 border-amber-700/60'
                          : 'bg-rose-950 text-rose-300 border-rose-700/60'
                      }`}
                    >
                      {row.status === 'met' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : row.status === 'close' ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : (
                        <AlertCircle className="w-3 h-3" />
                      )}
                      {row.status === 'met' ? 'Target Met' : row.status === 'close' ? 'Close' : 'Low'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
