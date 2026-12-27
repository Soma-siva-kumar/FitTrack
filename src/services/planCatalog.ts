import { ActivePlan, PlanTemplate } from '../types';
import { addDays, getCurrentISTDate } from '../utils/dateUtils';

function daysBetween(startDate: string, endDate: string): number {
  const startMs = Date.parse(`${startDate}T00:00:00Z`);
  const endMs = Date.parse(`${endDate}T00:00:00Z`);
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return 0;
  return Math.round((endMs - startMs) / 86_400_000);
}

export const PLAN_CATALOG: PlanTemplate[] = [
  {
    id: 'core-30-kickstart',
    name: '30-Day Core & Habit Kickstart',
    description:
      'Build rock-solid daily consistency with beginner home workouts, hydration, and high-protein vegetarian meals.',
    durationDays: 30,
    goal: 'beginner',
    workoutsPerWeek: 3,
    level: 'beginner',
    highlights: ['3 home workouts/week', 'Beginner core stability', 'Simple daily habits'],
    accent: 'cyan',
  },
  {
    id: 'fat-loss-45',
    name: '45-Day Fat Loss & Definition',
    description:
      'Structured slight calorie deficit paired with resistance training and daily step targets to lean out safely.',
    durationDays: 45,
    goal: 'fat_loss',
    workoutsPerWeek: 4,
    level: 'beginner',
    highlights: ['Lean definition focus', 'High protein retention', '4 training days/week'],
    accent: 'rose',
  },
  {
    id: 'lean-bulk-60',
    name: '60-Day Lean Muscle Bulking',
    description:
      'Controlled calorie surplus with progressive overload to add lean muscle mass with minimal fat gain.',
    durationDays: 60,
    goal: 'bulking',
    workoutsPerWeek: 4,
    level: 'intermediate',
    highlights: ['Controlled surplus', 'Progressive overload', 'Protein-spread meals'],
    accent: 'amber',
  },
  {
    id: 'six-pack-82',
    name: '82-Day Six-Pack & Muscle',
    description:
      'The classic 82-day body transformation combining full-body resistance training, abs focus, and balanced vegetarian nutrition.',
    durationDays: 82,
    goal: 'six_pack',
    workoutsPerWeek: 3,
    level: 'beginner',
    highlights: ['Full-body + Abs split', 'Low-budget vegetarian plan', 'Sleep & recovery focus'],
    accent: 'emerald',
  },
  {
    id: 'general-fitness-84',
    name: '12-Week General Fitness',
    description:
      'Sustainable 84-day routine for energy, stamina, mobility, and everyday strength without burnout.',
    durationDays: 84,
    goal: 'general_fitness',
    workoutsPerWeek: 3,
    level: 'beginner',
    highlights: ['Balanced cardio & strength', 'Joint-friendly mobility', 'Flexible nutrition'],
    accent: 'blue',
  },
  {
    id: 'strength-90',
    name: '90-Day Strength Progression',
    description:
      'Three-month strength block focused on beating previous reps, sets, and load week after week.',
    durationDays: 90,
    goal: 'strength',
    workoutsPerWeek: 4,
    level: 'intermediate',
    highlights: ['Compound movement focus', 'ACSM overload rules', '4 strength days/week'],
    accent: 'purple',
  },
];

export function buildActivePlan(
  template: Pick<PlanTemplate, 'id' | 'name' | 'description' | 'durationDays' | 'goal' | 'workoutsPerWeek'>,
  startDate = getCurrentISTDate()
): ActivePlan {
  const safeDuration = Math.max(1, Math.round(template.durationDays));
  const endDate = addDays(startDate, safeDuration - 1);
  return {
    id: template.id,
    name: template.name,
    description: template.description,
    durationDays: safeDuration,
    goal: template.goal,
    workoutsPerWeek: template.workoutsPerWeek,
    startDate,
    endDate,
    status: 'active',
    startedAt: new Date().toISOString(),
  };
}

export interface ActivePlanProgress {
  dayNumber: number;
  totalDays: number;
  daysRemaining: number;
  percent: number;
  isWithinPlan: boolean;
  isCompleted: boolean;
}

export function getActivePlanProgress(
  plan: ActivePlan | null | undefined,
  referenceDate: string
): ActivePlanProgress | null {
  if (!plan) return null;
  const rawDay = daysBetween(plan.startDate, referenceDate) + 1;
  const isWithinPlan = referenceDate >= plan.startDate && referenceDate <= plan.endDate;
  const isCompleted = referenceDate > plan.endDate;
  const dayNumber = Math.min(Math.max(1, rawDay), plan.durationDays);
  const daysRemaining =
    referenceDate > plan.endDate
      ? 0
      : Math.max(0, daysBetween(referenceDate, plan.endDate));
  const percent = isCompleted
    ? 100
    : Math.min(100, Math.max(0, Math.round((dayNumber / plan.durationDays) * 100)));

  return {
    dayNumber,
    totalDays: plan.durationDays,
    daysRemaining,
    percent,
    isWithinPlan,
    isCompleted,
  };
}
