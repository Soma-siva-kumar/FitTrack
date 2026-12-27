import {
  DietPreference,
  ExperienceLevel,
  FitnessGoal,
  GeneratedMealSlot,
  GeneratedMealSlotItem,
  SpecializedProgram,
  SpecializedProgramId,
  UserSettings,
  WorkoutLocation,
} from '../types';
import { FOOD_DATABASE, getFoodById } from './foodDatabase';

export interface PrimaryFitnessPlanMeta {
  id: string;
  goal: FitnessGoal;
  name: string;
  shortDesc: string;
  suitableFor: string;
  trainingFocus: string;
  recommendedDurationDays: number;
  workoutsPerWeek: number;
  dietGuidance: string;
  recoveryNotes: string;
  milestones: string[];
  accent: 'emerald' | 'cyan' | 'amber' | 'purple' | 'rose' | 'blue';
  levelVariations: Record<
    ExperienceLevel,
    { sets: string; volume: string; cardio: string; summary: string }
  >;
  weeklyStructure: { day: string; focus: string; isRest?: boolean }[];
}

export const PRIMARY_FITNESS_PLANS: PrimaryFitnessPlanMeta[] = [
  {
    id: 'general-fitness',
    goal: 'general_fitness',
    name: 'General Fitness',
    shortDesc: 'Balanced strength, stamina, mobility, and sustainable daily habits for lifelong health.',
    suitableFor: 'Anyone wanting better energy, posture, cardiovascular fitness, and stress-free consistency.',
    trainingFocus: 'Full-body resistance training + moderate walking/cardio + joint mobility.',
    recommendedDurationDays: 84,
    workoutsPerWeek: 3,
    dietGuidance: 'Balanced maintenance calories with steady protein, whole grains, fruits, vegetables, and hydration.',
    recoveryNotes: '7.5–8.5 hours sleep, 2 active rest days with stretching, and 7,000–9,000 daily steps.',
    milestones: ['Week 2: Consistent routine established', 'Week 4: Higher stamina & daily energy', 'Week 8: Measurable strength improvement', 'Week 12: Sustainable fitness lifestyle'],
    accent: 'blue',
    levelVariations: {
      beginner: { sets: '2–3 sets × 10–12 reps', volume: '30–40 min sessions', cardio: '20 min brisk walk', summary: 'Focus on clean form and gentle habit building.' },
      intermediate: { sets: '3 sets × 10–15 reps', volume: '45–55 min sessions', cardio: '25–30 min jog/cycling', summary: 'Progressive resistance + structured cardio conditioning.' },
      advanced: { sets: '4 sets × 8–12 reps', volume: '55–65 min sessions', cardio: 'HIIT + Zone 2 mix', summary: 'Balanced athletic strength, power, and VO2 conditioning.' },
    },
    weeklyStructure: [
      { day: 'Monday', focus: 'Full Body Strength A' },
      { day: 'Tuesday', focus: 'Brisk Walk & Mobility', isRest: true },
      { day: 'Wednesday', focus: 'Full Body Strength B' },
      { day: 'Thursday', focus: 'Active Recovery / Stretching', isRest: true },
      { day: 'Friday', focus: 'Full Body + Core Conditioning' },
      { day: 'Saturday', focus: 'Light Cardio / Outdoor Activity' },
      { day: 'Sunday', focus: 'Full Rest & Recovery', isRest: true },
    ],
  },
  {
    id: 'muscle-bulking',
    goal: 'bulking',
    name: 'Muscle Building / Bulking',
    shortDesc: 'Controlled lean calorie surplus paired with progressive overload for steady muscle hypertrophy.',
    suitableFor: 'Underweight or lean individuals aiming to add quality muscle mass without excessive fat gain.',
    trainingFocus: 'Hypertrophy resistance splits, progressive overload (reps → load), and adequate rest intervals.',
    recommendedDurationDays: 60,
    workoutsPerWeek: 4,
    dietGuidance: 'Moderate surplus (+250 to +350 kcal/day) with 1.6–2.0 g/kg protein spread across 4–6 meals.',
    recoveryNotes: '8+ hours sleep for muscle protein synthesis; allow 48h recovery before retraining a muscle group.',
    milestones: ['Week 2: Strength & appetite stabilize', 'Week 4: +0.8–1.2 kg lean weight trend', 'Week 6: Noticeable volume & rep PRs', 'Week 8: Measurable chest/arm/thigh growth'],
    accent: 'amber',
    levelVariations: {
      beginner: { sets: '3 sets × 8–12 reps', volume: '40–50 min (3–4x/wk)', cardio: '10–15 min light walk', summary: 'Master compound lifts before adding heavy load.' },
      intermediate: { sets: '3–4 sets × 8–12 reps', volume: '50–65 min (4x/wk)', cardio: '15 min easy cardio', summary: 'Upper/Lower split targeting progressive weekly volume.' },
      advanced: { sets: '4–5 sets × 6–12 reps', volume: '65–75 min (5x/wk)', cardio: '2× low-impact sessions', summary: 'High-volume hypertrophy with periodized deloads.' },
    },
    weeklyStructure: [
      { day: 'Monday', focus: 'Upper Body Push (Chest / Shoulders / Triceps)' },
      { day: 'Tuesday', focus: 'Lower Body Strength (Quads / Hamstrings / Glutes)' },
      { day: 'Wednesday', focus: 'Active Recovery & Mobility', isRest: true },
      { day: 'Thursday', focus: 'Upper Body Pull (Back / Biceps / Rear Delts)' },
      { day: 'Friday', focus: 'Full Body Hypertrophy & Core' },
      { day: 'Saturday', focus: 'Optional Arms / Weak Points' },
      { day: 'Sunday', focus: 'Full Rest & Meal Prep', isRest: true },
    ],
  },
  {
    id: 'six-pack-abs',
    goal: 'six_pack',
    name: 'Six-Pack / Abs & Core',
    shortDesc: 'Full-body resistance training, targeted core development, and smart body-composition nutrition.',
    suitableFor: 'Users seeking stronger abs, better posture, core endurance, and leaner abdominal definition.',
    trainingFocus: 'Resistance retention + anti-extension/flexion/rotation core work + balanced nutrition.',
    recommendedDurationDays: 82,
    workoutsPerWeek: 4,
    dietGuidance: 'High-protein, fibre-rich nutrition tailored to body fat level (slight surplus if underweight, slight deficit if higher body fat).',
    recoveryNotes: 'Abs are muscles that grow during recovery — train directly 3–4×/week with rest days and 8h sleep.',
    milestones: ['Week 2: Longer plank hold times', 'Week 4: Stronger lower-abs control', 'Week 8: Visible waist & posture change', 'Week 12: Defined athletic midsection'],
    accent: 'emerald',
    levelVariations: {
      beginner: { sets: '2–3 sets × 8–12 reps', volume: '35–45 min + 10 min core', cardio: '15–20 min walk', summary: 'Build pelvic control (dead bugs, reverse crunches, planks).' },
      intermediate: { sets: '3 sets × 10–15 reps', volume: '45–55 min + 15 min core', cardio: '20 min steady/intervals', summary: 'Weighted core variations + full-body strength.' },
      advanced: { sets: '4 sets × 12–15 reps', volume: '55–65 min + 18 min core', cardio: 'HIIT + high step count', summary: 'Hanging leg raises, RKC planks, ab wheel progressions.' },
    },
    weeklyStructure: [
      { day: 'Monday', focus: 'Full Body A + Core Stability' },
      { day: 'Tuesday', focus: 'Brisk Walk / Low-Impact Cardio', isRest: true },
      { day: 'Wednesday', focus: 'Full Body B + Obliques' },
      { day: 'Thursday', focus: 'Core Mobility & Recovery', isRest: true },
      { day: 'Friday', focus: 'Full Body + Lower Abs Focus' },
      { day: 'Saturday', focus: 'Conditioning & Core Circuit' },
      { day: 'Sunday', focus: 'Full Rest & Recovery', isRest: true },
    ],
  },
  {
    id: 'weight-loss',
    goal: 'fat_loss',
    name: 'Weight Loss / Fat Loss',
    shortDesc: 'Sustainable moderate calorie deficit preserving lean muscle with high protein and high satiety fibre.',
    suitableFor: 'Users looking to reduce body fat steadily without crash dieting or losing hard-earned muscle.',
    trainingFocus: 'Muscle-preserving resistance training + high daily NEAT steps + structured cardio.',
    recommendedDurationDays: 45,
    workoutsPerWeek: 4,
    dietGuidance: 'Moderate deficit (-300 to -450 kcal/day), high protein (1.6–2.0 g/kg), and 28–35g dietary fibre daily.',
    recoveryNotes: 'Manage cortisol with 7.5–8h sleep and stress control; never drop below safe minimum calories.',
    milestones: ['Week 2: Improved fullness & step habit', 'Week 4: Consistent waist & weight decrease', 'Week 6: Noticeably leaner silhouette', 'Long-term: Smooth transition to maintenance'],
    accent: 'rose',
    levelVariations: {
      beginner: { sets: '2–3 sets × 10–12 reps', volume: '30–40 min + 8k steps', cardio: '20 min brisk walk', summary: 'Low-impact strength & consistent daily steps.' },
      intermediate: { sets: '3 sets × 10–15 reps', volume: '45–55 min + 10k steps', cardio: '25 min incline walk/cycle', summary: 'Circuit strength training keeping heart rate elevated.' },
      advanced: { sets: '4 sets × 8–12 reps', volume: '55–65 min + 10k+ steps', cardio: 'Zone 2 + 1–2 HIIT', summary: 'Retain peak strength while tightening body composition.' },
    },
    weeklyStructure: [
      { day: 'Monday', focus: 'Full Body Fat-Loss Circuit A' },
      { day: 'Tuesday', focus: 'Incline Walk / Zone 2 Cardio' },
      { day: 'Wednesday', focus: 'Full Body Fat-Loss Circuit B' },
      { day: 'Thursday', focus: 'Steps & Active Mobility', isRest: true },
      { day: 'Friday', focus: 'Lower Body & Core Conditioning' },
      { day: 'Saturday', focus: 'Cardio Intervals / Sport' },
      { day: 'Sunday', focus: 'Full Rest & Recovery', isRest: true },
    ],
  },
  {
    id: 'lean-athletic',
    goal: 'beginner',
    name: 'Lean & Athletic Body',
    shortDesc: 'Crisp, agile, athletic physique combining bodyweight power, speed, mobility, and lean fuel.',
    suitableFor: 'Users who want to look toned, move athletically, and feel nimble across daily life and sports.',
    trainingFocus: 'Explosive basics, calisthenics, unilateral balance, core athleticism, and mobility.',
    recommendedDurationDays: 60,
    workoutsPerWeek: 4,
    dietGuidance: 'Near-maintenance lean nutrition with quality carbs around training and high protein throughout the day.',
    recoveryNotes: 'Include dedicated hip/shoulder mobility flows and 2 full rest/active recovery days weekly.',
    milestones: ['Week 2: Smoother balance & coordination', 'Week 4: Faster push-up/pull strength', 'Week 6: Noticeable muscle tone & agility', 'Week 8: Athletic posture & stamina'],
    accent: 'cyan',
    levelVariations: {
      beginner: { sets: '3 sets × 8–12 reps', volume: '35–45 min sessions', cardio: 'Light jog / jump rope', summary: 'Build unilateral stability & foundational athleticism.' },
      intermediate: { sets: '3–4 sets × 8–15 reps', volume: '45–55 min sessions', cardio: 'Sprint/tempo intervals', summary: 'Plyometrics, calisthenics, and loaded carries.' },
      advanced: { sets: '4 sets × 6–12 reps', volume: '55–70 min sessions', cardio: 'Agility + conditioning', summary: 'Power-to-weight mastery and explosive conditioning.' },
    },
    weeklyStructure: [
      { day: 'Monday', focus: 'Upper Athletic Strength & Core' },
      { day: 'Tuesday', focus: 'Agility, Conditioning & Mobility' },
      { day: 'Wednesday', focus: 'Active Recovery / Stretch', isRest: true },
      { day: 'Thursday', focus: 'Lower Power & Unilateral Stability' },
      { day: 'Friday', focus: 'Calisthenics & Core Flow' },
      { day: 'Saturday', focus: 'Sports / Cardio Endurance' },
      { day: 'Sunday', focus: 'Full Rest & Recovery', isRest: true },
    ],
  },
  {
    id: 'strength-endurance',
    goal: 'strength',
    name: 'Strength & Endurance',
    shortDesc: 'Build raw compound strength alongside muscular and cardiovascular work capacity.',
    suitableFor: 'Users wanting to lift heavier, perform more reps, and never gas out during intense training.',
    trainingFocus: 'Heavy/controlled compound movements followed by muscular endurance finishers.',
    recommendedDurationDays: 90,
    workoutsPerWeek: 4,
    dietGuidance: 'Maintenance to slight surplus fueling heavy glycogen demand, rich in protein and complex carbs.',
    recoveryNotes: 'Longer rest periods (90–150s) on primary lifts and mandatory deload every 4th–6th week.',
    milestones: ['Week 3: Rep PRs on compound moves', 'Week 6: Higher load & shorter recovery time', 'Week 9: Improved muscular endurance', 'Week 12: Major strength & work-capacity jump'],
    accent: 'purple',
    levelVariations: {
      beginner: { sets: '3 sets × 8–10 reps', volume: '40–50 min sessions', cardio: '15–20 min steady work', summary: 'Safe tempo & technique across main movement patterns.' },
      intermediate: { sets: '4 sets × 5–8 reps', volume: '55–65 min sessions', cardio: '2× endurance finishers', summary: 'Double progression (reps then load) each week.' },
      advanced: { sets: '5 sets × 3–6 reps', volume: '65–80 min sessions', cardio: 'Structured threshold work', summary: 'Wave-loaded strength blocks paired with conditioning.' },
    },
    weeklyStructure: [
      { day: 'Monday', focus: 'Lower Strength & Work Capacity' },
      { day: 'Tuesday', focus: 'Upper Strength (Push Focus)' },
      { day: 'Wednesday', focus: 'Endurance Cardio & Mobility', isRest: true },
      { day: 'Thursday', focus: 'Upper Strength (Pull Focus)' },
      { day: 'Friday', focus: 'Full Body Power & Endurance Finisher' },
      { day: 'Saturday', focus: 'Steady-State Endurance' },
      { day: 'Sunday', focus: 'Full Rest & Recovery', isRest: true },
    ],
  },
];

export const SPECIALIZED_PROGRAMS: SpecializedProgram[] = [
  {
    id: 'chest',
    name: 'Chest Development',
    tagline: 'Upper, mid & lower pec hypertrophy',
    category: 'muscle',
    bonusExercises: [
      {
        name: 'Incline Push-Up / Dumbbell Press',
        targetMuscle: 'Upper Chest & Front Delts',
        equipment: 'Bodyweight / Dumbbells',
        sets: 3,
        repsOrDuration: '10–12 reps',
        restSec: 75,
        level: 'beginner',
        instructions: 'Keep chest proud, lower slowly for 2–3s until upper chest nears hands/dumbbells, then press up.',
        commonMistake: 'Flaring elbows to 90° and sagging lower back.',
        beginnerAlternative: 'Elevated wall/table push-up.',
      },
    ],
  },
  {
    id: 'back',
    name: 'Back Development',
    tagline: 'Width, thickness & healthy posture',
    category: 'muscle',
    bonusExercises: [
      {
        name: 'One-Arm Backpack / Dumbbell Row',
        targetMuscle: 'Lats, Rhomboids & Mid Back',
        equipment: 'Backpack / Dumbbells',
        sets: 3,
        repsOrDuration: '10–12 per side',
        restSec: 75,
        level: 'beginner',
        instructions: 'Brace core with neutral spine, pull elbow past torso squeezing shoulder blade back.',
        commonMistake: 'Twisting the torso or shrugging shoulders to ears.',
        beginnerAlternative: 'Light towel/band row.',
      },
    ],
  },
  {
    id: 'arms',
    name: 'Arm Development',
    tagline: 'Balanced biceps & triceps fullness',
    category: 'muscle',
    bonusExercises: [
      {
        name: 'Backpack Bicep Curl + Diamond Push-Up Superset',
        targetMuscle: 'Biceps & Triceps',
        equipment: 'Backpack / Bodyweight',
        sets: 3,
        repsOrDuration: '10–14 reps each',
        restSec: 60,
        level: 'beginner',
        instructions: 'Pin elbows tightly beside ribs on curls; keep elbows close on diamond push-ups.',
        commonMistake: 'Swinging momentum with lower back.',
        beginnerAlternative: 'Bench triceps dip + light hammer curls.',
      },
    ],
  },
  {
    id: 'shoulders',
    name: 'Shoulder Development',
    tagline: 'Capped 3D delts & joint stability',
    category: 'muscle',
    bonusExercises: [
      {
        name: 'Pike Push-Up / Lateral Raise',
        targetMuscle: 'Anterior & Lateral Deltoids',
        equipment: 'Bodyweight / Dumbbells',
        sets: 3,
        repsOrDuration: '10–15 reps',
        restSec: 60,
        level: 'intermediate',
        instructions: 'Control upward lift with soft elbows; pause briefly at shoulder height.',
        commonMistake: 'Using heavy momentum or shrugging traps.',
        beginnerAlternative: 'Seated light bottle lateral raise.',
      },
    ],
  },
  {
    id: 'legs',
    name: 'Leg Development',
    tagline: 'Strong quads, hamstrings & glutes',
    category: 'muscle',
    bonusExercises: [
      {
        name: 'Bulgarian Split Squat',
        targetMuscle: 'Quads & Glutes',
        equipment: 'Chair / Backpack',
        sets: 3,
        repsOrDuration: '8–12 per leg',
        restSec: 90,
        level: 'intermediate',
        instructions: 'Rear foot elevated on chair; sink back knee cleanly while keeping front heel planted.',
        commonMistake: 'Front knee collapsing inward.',
        beginnerAlternative: 'Supported reverse lunge.',
      },
    ],
  },
  {
    id: 'core',
    name: 'Core Development',
    tagline: 'Deep transverse abs & anti-rotation',
    category: 'muscle',
    bonusExercises: [
      {
        name: 'Hollow Body Hold / Reverse Crunch',
        targetMuscle: 'Lower & Deep Abs',
        equipment: 'Mat / Bodyweight',
        sets: 3,
        repsOrDuration: '20–35s hold',
        restSec: 60,
        level: 'beginner',
        instructions: 'Press lower back firmly into the floor throughout the entire hold.',
        commonMistake: 'Arching the lower back off the mat.',
        beginnerAlternative: 'Bent-knee dead bug hold.',
      },
    ],
  },
  {
    id: 'calisthenics',
    name: 'Calisthenics',
    tagline: 'Master bodyweight strength & control',
    category: 'style',
    bonusExercises: [
      {
        name: 'Pseudo Planche Lean & Negative Push-Up',
        targetMuscle: 'Chest, Shoulders & Core',
        equipment: 'Bodyweight',
        sets: 3,
        repsOrDuration: '6–10 slow reps',
        restSec: 90,
        level: 'intermediate',
        instructions: 'Lean shoulders slightly past wrists while squeezing glutes and protracting scapula.',
        commonMistake: 'Dropping hips during descent.',
        beginnerAlternative: 'Standard slow-tempo push-ups.',
      },
    ],
  },
  {
    id: 'mobility',
    name: 'Flexibility & Mobility',
    tagline: 'Fluid joints, hips & thoracic spine',
    category: 'style',
    bonusExercises: [
      {
        name: 'World’s Greatest Stretch + Cat-Cow Flow',
        targetMuscle: 'Hips, Hamstrings & Spine',
        equipment: 'Mat',
        sets: 2,
        repsOrDuration: '6 reps per side',
        restSec: 30,
        level: 'beginner',
        instructions: 'Breathe slowly and rotate upper chest open on every deep lunge.',
        commonMistake: 'Rushing through tight ranges without breathing.',
        beginnerAlternative: 'Gentle knee-down hip flexor stretch.',
      },
    ],
  },
  {
    id: 'sports',
    name: 'Sports Fitness',
    tagline: 'Explosive agility, speed & stamina',
    category: 'style',
    bonusExercises: [
      {
        name: 'Skater Bounds + High Knees Finisher',
        targetMuscle: 'Glutes, Power & Cardio',
        equipment: 'Bodyweight',
        sets: 3,
        repsOrDuration: '30s work / 30s rest',
        restSec: 45,
        level: 'intermediate',
        instructions: 'Land softly on the ball of your foot and absorb impact through bent hips.',
        commonMistake: 'Stiff straight-leg landings.',
        beginnerAlternative: 'Controlled lateral step-touches.',
      },
    ],
  },
  {
    id: 'home_workout',
    name: 'Home Workout',
    tagline: 'Zero-gym bodyweight & backpack routine',
    category: 'environment',
    bonusExercises: [
      {
        name: 'Tempo Backpack Squat',
        targetMuscle: 'Legs & Core',
        equipment: 'Backpack',
        sets: 3,
        repsOrDuration: '12–15 reps',
        restSec: 75,
        level: 'beginner',
        instructions: '3-second lower, 1-second pause at bottom, strong drive upward.',
        commonMistake: 'Heels lifting off floor.',
        beginnerAlternative: 'Bodyweight chair box squat.',
      },
    ],
  },
  {
    id: 'gym_workout',
    name: 'Gym Workout',
    tagline: 'Barbell, dumbbell & cable progressions',
    category: 'environment',
    bonusExercises: [
      {
        name: 'Cable Lat Pulldown / Chest-Supported Row',
        targetMuscle: 'Lats & Upper Back',
        equipment: 'Full Gym',
        sets: 3,
        repsOrDuration: '10–12 reps',
        restSec: 90,
        level: 'beginner',
        instructions: 'Pull bar smoothly to upper chest while keeping torso tall and elbows down.',
        commonMistake: 'Leaning way back and pulling with momentum.',
        beginnerAlternative: 'Light machine row.',
      },
    ],
  },
];

export interface PersonalizedNutritionTargets {
  bmr: number;
  tdee: number;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  waterL: number;
  rationale: string;
}

/**
 * Evidence-based Mifflin-St Jeor TDEE & safe non-extreme macro calculation.
 * Never assigns identical targets to every user and avoids aggressive deficits/bulks.
 */
export function calculatePersonalizedNutrition(settings: Partial<UserSettings>): PersonalizedNutritionTargets {
  const age = Math.max(15, Math.min(85, Number(settings.age) || 22));
  const heightCm = Math.max(130, Math.min(220, Number(settings.heightCm) || 168));
  const weightKg = Math.max(35, Math.min(200, Number(settings.startingWeightKg) || 50));
  const gender = settings.gender || 'male';

  const genderOffset = gender === 'female' ? -161 : gender === 'male' ? 5 : -78;
  const bmr = Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + genderOffset);

  const activityMultiplier =
    settings.activityLevel === 'very_active'
      ? 1.725
      : settings.activityLevel === 'moderately_active'
      ? 1.55
      : settings.activityLevel === 'lightly_active'
      ? 1.375
      : 1.25;

  const tdee = Math.round(bmr * activityMultiplier);
  const goal = settings.fitnessGoal || 'general_fitness';

  let adjustment = 0;
  let proteinFactor = 1.6;
  let rationale = 'Balanced maintenance calories with steady protein and fibre.';

  if (goal === 'bulking') {
    adjustment = 280;
    proteinFactor = 1.8;
    rationale = 'Safe lean-bulk surplus (+280 kcal) supporting steady muscle growth.';
  } else if (goal === 'fat_loss') {
    adjustment = -350;
    proteinFactor = 1.9;
    rationale = 'Moderate deficit (-350 kcal) with high protein to preserve lean muscle.';
  } else if (goal === 'six_pack') {
    adjustment = weightKg < 56 ? 180 : -200;
    proteinFactor = 1.85;
    rationale =
      weightKg < 56
        ? 'Light lean surplus (+180 kcal) suited to your current lighter weight for abs + muscle.'
        : 'Gentle body-recomp deficit (-200 kcal) with high protein for core definition.';
  } else if (goal === 'strength') {
    adjustment = 200;
    proteinFactor = 1.8;
    rationale = 'Slight surplus (+200 kcal) fueling heavy compound progressions & recovery.';
  }

  // Clamp calories safely to avoid aggressive restriction
  const minSafe = gender === 'female' ? 1350 : 1550;
  const calories = Math.max(minSafe, Math.round((tdee + adjustment) / 25) * 25);

  const proteinG = Math.max(55, Math.min(200, Math.round(weightKg * proteinFactor)));
  const fatG = Math.max(38, Math.round((calories * 0.25) / 9));
  const carbsG = Math.max(80, Math.round((calories - proteinG * 4 - fatG * 9) / 4));
  const fibreG = Math.max(25, Math.round((calories / 1000) * 14));
  const waterL = Math.max(2, Math.min(4.5, Math.round(weightKg * 0.04 * 10) / 10));

  return { bmr, tdee, calories, proteinG, carbsG, fatG, fibreG, waterL, rationale };
}

function toSlotItem(foodId: string, quantity = 1): GeneratedMealSlotItem | null {
  const f = getFoodById(foodId);
  if (!f) return null;
  const r = (n: number) => Math.round(n * 10) / 10;
  return {
    foodId: f.id,
    name: f.name,
    quantity,
    servingLabel: f.servingSizeLabel,
    calories: Math.round(f.calories * quantity),
    protein: r(f.protein * quantity),
    carbs: r(f.carbs * quantity),
    fat: r(f.fat * quantity),
    fibre: r(f.fibre * quantity),
    costInr: Math.round(f.approxCostInr * quantity),
  };
}

/**
 * Generates a realistic 6-meal daily diet plan respecting Vegetarian / Eggetarian /
 * Non-Vegetarian / Vegan classification AND scaling serving multipliers to the user's goal.
 */
export function generatePersonalizedDietSlots(
  goal: FitnessGoal,
  diet: DietPreference
): GeneratedMealSlot[] {
  const isNonVeg = diet === 'non_vegetarian';
  const isEgg = diet === 'eggetarian';
  const isVegan = diet === 'vegan';
  const scale = goal === 'bulking' ? 1.25 : goal === 'fat_loss' ? 0.85 : 1;

  const pack = (ids: Array<[string, number]>): GeneratedMealSlotItem[] =>
    ids
      .map(([id, qty]) => toSlotItem(id, Math.round(qty * scale * 2) / 2 || 0.5))
      .filter((x): x is GeneratedMealSlotItem => x !== null);

  return [
    {
      id: 'slot-breakfast',
      slotKey: 'breakfast',
      label: 'Breakfast',
      time: '08:00 AM',
      items: pack(
        isNonVeg || isEgg
          ? [['fd-oats', 1], ['fd-whole-eggs', 1], ['fd-banana', 1], ['fd-almonds', 1]]
          : isVegan
          ? [['fd-oats', 1], ['fd-banana', 1], ['fd-peanuts', 1], ['fd-chia', 1]]
          : [['fd-oats', 1], ['fd-milk', 1], ['fd-banana', 1], ['fd-peanuts', 1]]
      ),
    },
    {
      id: 'slot-mid-morning',
      slotKey: 'mid_morning',
      label: 'Mid-Morning Snack',
      time: '11:00 AM',
      items: pack(
        isVegan
          ? [['fd-guava', 1], ['fd-pumpkin-seeds', 1]]
          : [['fd-curd', 1], ['fd-guava', 1], ['fd-flaxseeds', 1]]
      ),
    },
    {
      id: 'slot-lunch',
      slotKey: 'lunch',
      label: 'Lunch',
      time: '01:30 PM',
      items: pack(
        isNonVeg
          ? [['fd-rice', 1], ['fd-chicken-breast', 1], ['fd-dal', 1], ['fd-cucumber', 1], ['fd-spinach', 1]]
          : isVegan
          ? [['fd-rice', 1], ['fd-rajma', 1], ['fd-tofu', 1], ['fd-cucumber', 1], ['fd-spinach', 1]]
          : [['fd-rice', 1], ['fd-dal', 1], ['fd-paneer', 0.5], ['fd-curd', 1], ['fd-cucumber', 1]]
      ),
    },
    {
      id: 'slot-pre-workout',
      slotKey: 'pre_workout',
      label: 'Pre-Workout Meal',
      time: '04:30 PM',
      items: pack(
        goal === 'fat_loss'
          ? [['fd-apple', 1], ['fd-black-chana', 0.5]]
          : [['fd-banana', 1], ['fd-black-chana', 1]]
      ),
    },
    {
      id: 'slot-post-workout',
      slotKey: 'post_workout',
      label: 'Post-Workout Meal',
      time: '06:30 PM',
      items: pack(
        isNonVeg
          ? [['fd-egg-whites', 1], ['fd-sweet-potato', 1]]
          : isEgg
          ? [['fd-whole-eggs', 1], ['fd-sweet-potato', 1]]
          : isVegan
          ? [['fd-sprouts', 1], ['fd-sweet-potato', 1]]
          : [['fd-greek-yogurt', 1], ['fd-sweet-potato', 0.5]]
      ),
    },
    {
      id: 'slot-dinner',
      slotKey: 'dinner',
      label: 'Dinner',
      time: '08:30 PM',
      items: pack(
        isNonVeg
          ? [['fd-chapati', 1], ['fd-fish', 1], ['fd-broccoli', 1], ['fd-tomato', 1]]
          : isVegan
          ? [['fd-chapati', 1], ['fd-soya-chunks', 1], ['fd-broccoli', 1], ['fd-tomato', 1]]
          : [['fd-chapati', 1], ['fd-soya-chunks', 1], ['fd-spinach', 1], ['fd-tomato', 1]]
      ),
    },
  ];
}

export interface GroceryItem {
  foodId: string;
  name: string;
  weeklyServings: number;
  servingLabel: string;
  approxWeeklyCostInr: number;
  category: string;
}

export function buildWeeklyGroceryList(slots: GeneratedMealSlot[]): GroceryItem[] {
  const map = new Map<string, GroceryItem>();
  for (const slot of slots) {
    for (const item of slot.items) {
      const f = getFoodById(item.foodId);
      const prev = map.get(item.foodId);
      const weeklyQty = Math.round(item.quantity * 7 * 10) / 10;
      const weeklyCost = Math.round(item.costInr * 7);
      if (prev) {
        prev.weeklyServings = Math.round((prev.weeklyServings + weeklyQty) * 10) / 10;
        prev.approxWeeklyCostInr += weeklyCost;
      } else {
        map.set(item.foodId, {
          foodId: item.foodId,
          name: item.name,
          weeklyServings: weeklyQty,
          servingLabel: item.servingLabel,
          approxWeeklyCostInr: weeklyCost,
          category: f?.category || 'general',
        });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => a.category.localeCompare(b.category));
}

export interface WeeklyWorkoutDay {
  day: string;
  focus: string;
  isRest: boolean;
  durationMin: number;
  exercises: {
    name: string;
    targetMuscle: string;
    equipment: string;
    sets: number;
    repsOrDuration: string;
    restSec: number;
    level: ExperienceLevel;
    instructions: string;
    commonMistake: string;
    beginnerAlternative: string;
  }[];
}

/**
 * Builds a complete Monday–Sunday workout timetable combining the user's primary plan,
 * experience level, workout location (Home/Gym/Both), and attached specialized programs.
 */
export function buildWeeklyWorkoutSchedule(
  goal: FitnessGoal,
  level: ExperienceLevel,
  location: WorkoutLocation,
  specialized: SpecializedProgramId[]
): WeeklyWorkoutDay[] {
  const meta =
    PRIMARY_FITNESS_PLANS.find((p) => p.goal === goal) || PRIMARY_FITNESS_PLANS[0];
  const isGym = location === 'gym' || location === 'both';
  const setsCount = level === 'beginner' ? 3 : level === 'intermediate' ? 3 : 4;
  const durationMin = level === 'beginner' ? 40 : level === 'intermediate' ? 50 : 60;

  const basePush = {
    name: isGym ? 'Dumbbell / Barbell Bench Press' : 'Incline / Standard Push-Ups',
    targetMuscle: 'Chest, Front Delts & Triceps',
    equipment: isGym ? 'Bench & Dumbbells' : 'Bodyweight',
    sets: setsCount,
    repsOrDuration: level === 'beginner' ? '8–12 reps' : '10–15 reps',
    restSec: 75,
    level,
    instructions: 'Lower under control for 2–3 seconds, brace core, and drive smoothly upward.',
    commonMistake: 'Flaring elbows to 90° and rushing reps.',
    beginnerAlternative: 'Elevated wall or chair push-ups.',
  };

  const basePull = {
    name: isGym ? 'Seated Cable / Dumbbell Row' : 'Backpack Bent-Over Row',
    targetMuscle: 'Back, Lats & Biceps',
    equipment: isGym ? 'Cable / Dumbbells' : 'Backpack',
    sets: setsCount,
    repsOrDuration: '10–12 reps',
    restSec: 75,
    level,
    instructions: 'Pull elbows back squeezing shoulder blades together at the top for 1 second.',
    commonMistake: 'Rounding lower back or shrugging shoulders.',
    beginnerAlternative: 'Light band or towel row.',
  };

  const baseLegs = {
    name: isGym ? 'Goblet / Barbell Squat' : 'Bodyweight / Backpack Squat',
    targetMuscle: 'Quads, Glutes & Core',
    equipment: isGym ? 'Dumbbell / Barbell' : 'Bodyweight / Backpack',
    sets: setsCount,
    repsOrDuration: '10–15 reps',
    restSec: 90,
    level,
    instructions: 'Chest up, feet shoulder-width, hips back until thighs reach parallel.',
    commonMistake: 'Knees caving inward or heels lifting.',
    beginnerAlternative: 'Supported chair squat.',
  };

  const baseCore = {
    name: 'Dead Bug + Forearm Plank',
    targetMuscle: 'Deep Core & Abs',
    equipment: 'Mat / Bodyweight',
    sets: level === 'beginner' ? 2 : 3,
    repsOrDuration: '10/side + 30s hold',
    restSec: 60,
    level,
    instructions: 'Keep lower back flat on the mat; exhale slowly during each extension.',
    commonMistake: 'Holding breath or arching lower back.',
    beginnerAlternative: 'Bent-knee dead bug & knee plank.',
  };

  const specializedBonus = specialized
    .map((id) => SPECIALIZED_PROGRAMS.find((p) => p.id === id)?.bonusExercises || [])
    .flat();

  return meta.weeklyStructure.map((slot, idx) => {
    if (slot.isRest) {
      return {
        day: slot.day,
        focus: slot.focus,
        isRest: true,
        durationMin: 20,
        exercises: [
          {
            name: 'Brisk Walking & Hip/Shoulder Mobility',
            targetMuscle: 'Recovery & Circulation',
            equipment: 'None',
            sets: 1,
            repsOrDuration: '20 min easy pace',
            restSec: 0,
            level: 'beginner',
            instructions: 'Light movement to promote blood flow and reduce muscle soreness.',
            commonMistake: 'Turning recovery days into exhausting HIIT sessions.',
            beginnerAlternative: '10 min gentle stretching at home.',
          },
        ],
      };
    }

    const exercises = [basePush, basePull, baseLegs, baseCore];
    // Attach specialized program exercises evenly across training days
    if (specializedBonus.length > 0) {
      const bonus = specializedBonus[idx % specializedBonus.length];
      exercises.push(bonus);
    }

    return {
      day: slot.day,
      focus: slot.focus,
      isRest: false,
      durationMin,
      exercises,
    };
  });
}

export function getAffordableSwap(foodId: string): string | null {
  const f = getFoodById(foodId);
  if (!f) return null;
  if (f.category === 'protein') {
    if (f.dietClassification === 'non_vegetarian') return 'fd-whole-eggs';
    return 'fd-soya-chunks';
  }
  if (f.category === 'carbs') return 'fd-rice';
  if (f.category === 'fats') return 'fd-peanuts';
  return 'fd-banana';
}

export { FOOD_DATABASE };
