import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  BodyMeasurementEntry,
  ChallengeStats,
  CloudStatus,
  DailyProgress,
  ExerciseItem,
  FoodItem,
  MealTemplate,
  MealType,
  UserSettings,
  WeightGainProjection,
  WorkoutLogEntry,
  WorkoutPlanDay,
  DailyScheduleItem,
  FitnessGoal,
  NotificationResponseEntry,
  NotificationResponseStatus,
  PlanTemplate,
  PlanHistoryEntry,
  CustomMealPlan,
  DietPreference,
  SpecializedProgramId,
} from '../types';
import { storageService } from '../services/storageService';
import { buildActivePlan } from '../services/planCatalog';
import { calculatePersonalizedNutrition } from '../services/fitnessPlansData';
import { generateDailyTimetable } from '../services/recommendationEngine';
import { parseScheduleTimeToMinutes } from '../utils/scheduleUtils';
import { exportFullExcelWorkbook } from '../services/excelExportService';
import {
  addDays,
  getCurrentISTDate,
  TOTAL_CHALLENGE_DAYS,
  getChallengeDayNumber,
} from '../utils/dateUtils';
import confetti from 'canvas-confetti';

export interface ResponseModalRequest {
  title: string;
  body?: string;
  category?: NotificationResponseEntry['category'];
  scheduledTime?: string;
  scheduleItemId?: string;
  date?: string;
}

interface FitnessContextType {
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  settings: UserSettings;
  updateSettings: (newSettings: UserSettings) => Promise<boolean>;
  applyRemoteProfile: (profile: Partial<UserSettings>) => void;
  loadUserCloudData: (uid: string, phoneNumber?: string | null) => Promise<void>;
  clearUserCloudSession: () => Promise<void>;
  dailyProgress: DailyProgress;
  allDailyProgress: DailyProgress[];
  saveCheckin: (updates: Partial<DailyProgress>) => Promise<boolean>;
  quickAddWater: (liters: number) => Promise<void>;
  foodLogs: FoodItem[];
  allFoodLogs: FoodItem[];
  addFood: (food: Omit<FoodItem, 'id' | 'createdAt'>) => Promise<boolean>;
  updateFood: (food: FoodItem) => Promise<boolean>;
  deleteFood: (id: string) => Promise<boolean>;
  applyTemplate: (templateId: string, mealType?: MealType) => Promise<boolean>;
  copyDayMeals: (fromDate: string) => Promise<{ success: boolean; count: number; error?: string }>;
  mealTemplates: MealTemplate[];
  saveTemplate: (template: MealTemplate) => Promise<boolean>;
  deleteTemplate: (id: string) => Promise<boolean>;
  currentWorkoutPlan?: WorkoutPlanDay;
  allWorkoutPlans: WorkoutPlanDay[];
  savePlan: (plan: WorkoutPlanDay) => Promise<boolean>;
  workoutLogs: WorkoutLogEntry[];
  allWorkoutLogs: WorkoutLogEntry[];
  logWorkoutSet: (entry: Omit<WorkoutLogEntry, 'id' | 'timestamp'>) => Promise<boolean>;
  deleteWorkoutSet: (id: string) => Promise<boolean>;
  exerciseLibrary: ExerciseItem[];
  measurements: BodyMeasurementEntry[];
  addMeasurement: (entry: Omit<BodyMeasurementEntry, 'id' | 'createdAt'>) => Promise<boolean>;
  updateMeasurement: (entry: BodyMeasurementEntry) => Promise<boolean>;
  deleteMeasurement: (id: string) => Promise<boolean>;
  weightProjection: WeightGainProjection;
  dailySchedule: DailyScheduleItem[];
  toggleScheduleItem: (itemId: string) => void;
  addScheduleItem: (item: Omit<DailyScheduleItem, 'id' | 'date' | 'completed'>) => void;
  updateScheduleItem: (item: DailyScheduleItem) => void;
  deleteScheduleItem: (itemId: string) => void;
  notificationResponses: NotificationResponseEntry[];
  allNotificationResponses: NotificationResponseEntry[];
  deleteNotificationResponse: (id: string) => Promise<boolean>;
  recordNotificationResponse: (input: {
    date?: string;
    scheduledTime?: string;
    scheduleItemId?: string;
    title: string;
    category: NotificationResponseEntry['category'];
    response: NotificationResponseStatus;
    alternativeFoodName?: string;
    alternativeQuantity?: number;
    alternativeUnit?: string;
    alternativeCalories?: number;
    alternativeProtein?: number;
    notes?: string;
  }) => Promise<boolean>;
  responseModalRequest: ResponseModalRequest | null;
  openResponseModal: (req: ResponseModalRequest) => void;
  closeResponseModal: () => void;
  startPlan: (template: PlanTemplate, startDate?: string) => Promise<boolean>;
  stopActivePlan: () => Promise<boolean>;
  pauseActivePlan: () => Promise<boolean>;
  resumeActivePlan: () => Promise<boolean>;
  endActivePlan: (markCompleted?: boolean) => Promise<boolean>;
  switchDietPreference: (diet: DietPreference) => Promise<boolean>;
  updateSpecializedPrograms: (programs: SpecializedProgramId[]) => Promise<boolean>;
  planHistory: PlanHistoryEntry[];
  customMealPlans: CustomMealPlan[];
  saveCustomMealPlan: (plan: CustomMealPlan) => Promise<void>;
  deleteCustomMealPlan: (id: string) => Promise<void>;
  regeneratePlanForGoal: (goal: FitnessGoal, options?: Partial<UserSettings>) => Promise<boolean>;
  stats: ChallengeStats;
  cloudStatus: CloudStatus;
  refreshCloudStatus: () => Promise<void>;
  syncLocalToCloud: () => Promise<{ success: boolean; message: string }>;
  exportDataToExcel: () => void;
  isLoading: boolean;
  isSaving: boolean;
  toastMessage: { text: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const FitnessContext = createContext<FitnessContextType | undefined>(undefined);

export const FitnessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Default to today's actual IST date (no longer locked to the stopped 82-day window)
  const initialDate = useMemo(() => getCurrentISTDate(), []);

  const [selectedDate, setSelectedDateState] = useState<string>(initialDate);
  const [settings, setSettings] = useState<UserSettings>(storageService.getSettings());
  const [dailyProgressList, setDailyProgressList] = useState<DailyProgress[]>([]);
  const [foodLogs, setFoodLogs] = useState<FoodItem[]>([]);
  const [workoutPlans, setWorkoutPlans] = useState<WorkoutPlanDay[]>([]);
  const [workoutLogs, setWorkoutLogs] = useState<WorkoutLogEntry[]>([]);
  const [mealTemplates, setMealTemplates] = useState<MealTemplate[]>([]);
  const [exerciseLibrary, setExerciseLibrary] = useState<ExerciseItem[]>([]);
  const [measurements, setMeasurements] = useState<BodyMeasurementEntry[]>([]);
  const [dailySchedule, setDailySchedule] = useState<DailyScheduleItem[]>([]);
  const [planHistory, setPlanHistory] = useState<PlanHistoryEntry[]>([]);
  const [customMealPlans, setCustomMealPlans] = useState<CustomMealPlan[]>([]);
  const [allNotificationResponses, setAllNotificationResponses] = useState<
    NotificationResponseEntry[]
  >([]);
  const [responseModalRequest, setResponseModalRequest] = useState<ResponseModalRequest | null>(
    null
  );
  const [cloudStatus, setCloudStatus] = useState<CloudStatus>(storageService.getCloudStatus());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = useCallback((text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage((current) => (current?.text === text ? null : current));
    }, 4000);
  }, []);

  // Initialize data on mount
  const refreshAllData = useCallback(async () => {
    try {
      storageService.initializeLocalDatabase();
      setSettings(storageService.getSettings());
      setDailyProgressList(storageService.getDailyProgressList());
      setFoodLogs(storageService.getFoodLogs());
      setWorkoutPlans(storageService.getWorkoutPlans());
      setWorkoutLogs(storageService.getWorkoutLogs());
      setMealTemplates(storageService.getMealTemplates());
      setExerciseLibrary(storageService.getExerciseLibrary());
      setMeasurements(storageService.getMeasurements());
      setAllNotificationResponses(storageService.getNotificationResponses());
      setPlanHistory(storageService.getPlanHistory());
      setCustomMealPlans(storageService.getCustomMealPlans());
      setDailySchedule(storageService.getDailySchedule(selectedDate));

      // Check cloud connectivity
      const status = await storageService.checkCloudStatus();
      setCloudStatus(status);
    } finally {
      setIsLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    refreshAllData();
  }, [refreshAllData]);

  useEffect(() => {
    setDailySchedule(storageService.getDailySchedule(selectedDate));
  }, [selectedDate]);

  const setSelectedDate = useCallback((date: string) => {
    setSelectedDateState(date);
  }, []);

  // Current day's specific records
  const currentDailyProgress = useMemo(() => {
    const found = dailyProgressList.find((p) => p.date === selectedDate);
    if (found) return found;
    return storageService.getDailyProgress(selectedDate);
  }, [dailyProgressList, selectedDate]);

  const currentFoodLogs = useMemo(() => {
    return foodLogs.filter((f) => f.date === selectedDate);
  }, [foodLogs, selectedDate]);

  const currentWorkoutPlan = useMemo(() => {
    return workoutPlans.find((p) => p.date === selectedDate);
  }, [workoutPlans, selectedDate]);

  const currentWorkoutLogs = useMemo(() => {
    return workoutLogs.filter((w) => w.date === selectedDate);
  }, [workoutLogs, selectedDate]);

  // Track daily app-open streak (increments by +1 for every consecutive IST day the app is opened)
  const recordDailyVisitStreak = useCallback(() => {
    const today = getCurrentISTDate();
    const current = storageService.getSettings();

    if (current.lastVisitDate === today && (current.loginStreakCount || 0) >= 1) {
      return;
    }

    const yesterday = addDays(today, -1);
    const prevStreak = current.loginStreakCount || 0;
    const nextStreak = current.lastVisitDate === yesterday ? prevStreak + 1 : 1;
    const nextLongest = Math.max(current.longestStreakCount || 0, nextStreak);

    const updated: UserSettings = {
      ...current,
      loginStreakCount: nextStreak,
      longestStreakCount: nextLongest,
      lastVisitDate: today,
    };

    setSettings(updated);
    storageService.saveSettings(updated).catch(() => {
      // Saved locally; background auto-sync will retry when online
    });
  }, []);

  // Run visit streak check on initial load and whenever the user returns to the tab (e.g. next day)
  useEffect(() => {
    if (isLoading) return;
    recordDailyVisitStreak();

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        recordDailyVisitStreak();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [isLoading, recordDailyVisitStreak]);

  // Calculate comprehensive statistics
  const stats: ChallengeStats = useMemo(() => {
    const today = getCurrentISTDate();
    const currentDay = Math.min(Math.max(1, getChallengeDayNumber(today)), TOTAL_CHALLENGE_DAYS);
    const totalDays = TOTAL_CHALLENGE_DAYS;

    // Completed days (completionPercentage >= 70%)
    const completedDaysList = dailyProgressList.filter((p) => p.completionPercentage >= 70);
    const daysCompleted = completedDaysList.length;
    const daysRemaining = Math.max(0, totalDays - currentDay);

    // Daily app-open streak (+1 each consecutive day opened; falls back to 1 on first open today)
    const streakDays = Math.max(1, settings.loginStreakCount || 1);

    // Workouts completed count
    const workoutsCompletedCount = dailyProgressList.filter((p) => p.workoutCompleted).length;
    const strengthDaysTarget = Math.max(1, Math.round((currentDay / 7) * settings.workoutFrequencyPerWeek));
    const workoutCompletionRate = Math.min(100, Math.round((workoutsCompletedCount / strengthDaysTarget) * 100));

    // Averages
    const progressWithCals = dailyProgressList.filter((p) => p.caloriesConsumed > 0);
    const averageCalories = progressWithCals.length
      ? Math.round(progressWithCals.reduce((acc, p) => acc + p.caloriesConsumed, 0) / progressWithCals.length)
      : 0;

    const progressWithProtein = dailyProgressList.filter((p) => p.proteinGrams > 0);
    const averageProtein = progressWithProtein.length
      ? Math.round((progressWithProtein.reduce((acc, p) => acc + p.proteinGrams, 0) / progressWithProtein.length) * 10) / 10
      : 0;

    const progressWithWater = dailyProgressList.filter((p) => p.waterLiters > 0);
    const averageWater = progressWithWater.length
      ? Math.round((progressWithWater.reduce((acc, p) => acc + p.waterLiters, 0) / progressWithWater.length) * 10) / 10
      : 0;

    // Latest weight and weight change from 50 kg baseline
    const sortedMeasurements = [...measurements].sort((a, b) => b.date.localeCompare(a.date));
    const currentWeight = sortedMeasurements.length > 0 ? sortedMeasurements[0].weightKg : settings.startingWeightKg;
    const weightDelta = Math.round((currentWeight - settings.startingWeightKg) * 10) / 10;

    return {
      currentDay,
      totalDays,
      daysCompleted,
      daysRemaining,
      streakDays,
      workoutsCompletedCount,
      workoutCompletionRate,
      averageCalories,
      averageProtein,
      averageWater,
      currentWeight,
      weightDelta,
    };
  }, [dailyProgressList, measurements, settings]);

  // Actions
  const loadUserCloudData = useCallback(
    async (uid: string, phoneNumber?: string | null) => {
      setIsSaving(true);
      try {
        const res = await storageService.loadAllFromFirestore(uid, phoneNumber);
        setCloudStatus(storageService.getCloudStatus());
        await refreshAllData();
        recordDailyVisitStreak();
        if (res.success) {
          showToast(
            res.seeded
              ? 'New Firebase account initialized! Your fitness data is now synced.'
              : 'Your personal Firebase data has been loaded!',
            'success'
          );
        } else if (res.error) {
          showToast(`Firebase sync warning: ${res.error}`, 'error');
        }
      } finally {
        setIsSaving(false);
      }
    },
    [refreshAllData, recordDailyVisitStreak, showToast]
  );

  const clearUserCloudSession = useCallback(async () => {
    storageService.setActiveUser(null);
    storageService.clearLocalUserData();
    setCloudStatus(storageService.getCloudStatus());
    await refreshAllData();
  }, [refreshAllData]);

  const applyRemoteProfile = useCallback((profile: Partial<UserSettings>) => {
    setSettings((current) => {
      const merged = { ...current, ...profile };
      storageService.saveSettings(merged);
      return merged;
    });
  }, []);

  const updateSettings = useCallback(async (newSettings: UserSettings): Promise<boolean> => {
    setIsSaving(true);
    try {
      const res = await storageService.saveSettings(newSettings);
      if (res.success) {
        setSettings(newSettings);
        showToast('Settings and provisional targets updated successfully.');
        return true;
      }
      showToast(res.error || 'Failed to update settings', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [showToast]);

  const saveCheckin = useCallback(async (updates: Partial<DailyProgress>): Promise<boolean> => {
    setIsSaving(true);
    try {
      const current = currentDailyProgress;
      const merged: DailyProgress = { ...current, ...updates };
      merged.completionPercentage = storageService.calculateCompletionPercentage(merged);

      const res = await storageService.saveDailyProgress(merged);
      if (res.success) {
        setDailyProgressList(storageService.getDailyProgressList());
        if (merged.completionPercentage >= 90) {
          confetti({ particleCount: 50, spread: 60, origin: { y: 0.8 } });
        }
        showToast('Daily check-in saved successfully.');
        return true;
      }
      showToast(res.error || 'Failed to save check-in', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [currentDailyProgress, showToast]);

  const quickAddWater = useCallback(async (liters: number) => {
    const current = currentDailyProgress;
    const newLiters = Math.round((current.waterLiters + liters) * 100) / 100;
    await saveCheckin({ waterLiters: newLiters });
    showToast(`Added ${liters}L water (Total: ${newLiters}L)`);
  }, [currentDailyProgress, saveCheckin, showToast]);

  const addFood = useCallback(async (food: Omit<FoodItem, 'id' | 'createdAt'>): Promise<boolean> => {
    setIsSaving(true);
    try {
      const newItem: FoodItem = {
        ...food,
        id: `food-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      const res = await storageService.addFoodLog(newItem);
      if (res.success) {
        setFoodLogs(storageService.getFoodLogs());
        setDailyProgressList(storageService.getDailyProgressList());
        showToast(`Logged "${food.foodName}" successfully.`);
        return true;
      }
      showToast(res.error || 'Failed to log food', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [showToast]);

  const updateFood = useCallback(async (food: FoodItem): Promise<boolean> => {
    setIsSaving(true);
    try {
      const res = await storageService.updateFoodLog(food);
      if (res.success) {
        setFoodLogs(storageService.getFoodLogs());
        setDailyProgressList(storageService.getDailyProgressList());
        showToast(`Updated "${food.foodName}".`);
        return true;
      }
      showToast(res.error || 'Failed to update food', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [showToast]);

  const deleteFood = useCallback(async (id: string): Promise<boolean> => {
    setIsSaving(true);
    try {
      const res = await storageService.deleteFoodLog(id, selectedDate);
      if (res.success) {
        setFoodLogs(storageService.getFoodLogs());
        setDailyProgressList(storageService.getDailyProgressList());
        showToast('Food entry deleted.');
        return true;
      }
      showToast(res.error || 'Failed to delete food', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [selectedDate, showToast]);

  const applyTemplate = useCallback(async (templateId: string, mealTypeOverride?: MealType): Promise<boolean> => {
    const tmpl = mealTemplates.find((t) => t.id === templateId);
    if (!tmpl) {
      showToast('Meal template not found', 'error');
      return false;
    }

    setIsSaving(true);
    try {
      const mealType = mealTypeOverride || tmpl.mealType;
      for (const item of tmpl.items) {
        const newItem: FoodItem = {
          id: `food-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          date: selectedDate,
          mealType,
          foodName: item.foodName,
          quantity: item.quantity,
          unit: item.unit,
          calories: item.calories,
          protein: item.protein,
          carbs: item.carbs,
          fats: item.fats,
          isEstimate: item.isEstimate,
          createdAt: new Date().toISOString(),
        };
        await storageService.addFoodLog(newItem);
      }
      setFoodLogs(storageService.getFoodLogs());
      setDailyProgressList(storageService.getDailyProgressList());
      showToast(`Applied "${tmpl.name}" to ${mealType.toUpperCase()}.`);
      return true;
    } finally {
      setIsSaving(false);
    }
  }, [mealTemplates, selectedDate, showToast]);

  const copyDayMeals = useCallback(async (fromDate: string) => {
    setIsSaving(true);
    try {
      const res = await storageService.copyDayFoodLogs(fromDate, selectedDate);
      if (res.success) {
        setFoodLogs(storageService.getFoodLogs());
        setDailyProgressList(storageService.getDailyProgressList());
        showToast(`Copied ${res.count} food items from ${fromDate}.`);
      } else {
        showToast(res.error || 'Failed to copy food entries', 'error');
      }
      return res;
    } finally {
      setIsSaving(false);
    }
  }, [selectedDate, showToast]);

  const saveTemplate = useCallback(async (template: MealTemplate): Promise<boolean> => {
    setIsSaving(true);
    try {
      const res = await storageService.saveMealTemplate(template);
      if (res.success) {
        setMealTemplates(storageService.getMealTemplates());
        showToast(`Saved meal template "${template.name}".`);
        return true;
      }
      showToast(res.error || 'Failed to save template', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [showToast]);

  const deleteTemplate = useCallback(async (id: string): Promise<boolean> => {
    setIsSaving(true);
    try {
      const res = await storageService.deleteMealTemplate(id);
      if (res.success) {
        setMealTemplates(storageService.getMealTemplates());
        showToast('Meal template removed.');
        return true;
      }
      showToast(res.error || 'Failed to remove template', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [showToast]);

  const savePlan = useCallback(async (plan: WorkoutPlanDay): Promise<boolean> => {
    setIsSaving(true);
    try {
      const res = await storageService.saveWorkoutPlan(plan);
      if (res.success) {
        setWorkoutPlans(storageService.getWorkoutPlans());
        setDailyProgressList(storageService.getDailyProgressList());
        showToast('Workout plan updated.');
        return true;
      }
      showToast(res.error || 'Failed to update plan', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [showToast]);

  const logWorkoutSet = useCallback(async (entry: Omit<WorkoutLogEntry, 'id' | 'timestamp'>): Promise<boolean> => {
    setIsSaving(true);
    try {
      const newEntry: WorkoutLogEntry = {
        ...entry,
        id: `wlog-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        timestamp: new Date().toISOString(),
      };
      const res = await storageService.saveWorkoutLogEntry(newEntry);
      if (res.success) {
        setWorkoutLogs(storageService.getWorkoutLogs());
        setDailyProgressList(storageService.getDailyProgressList());
        showToast(`Logged set for ${entry.exerciseName}.`);
        return true;
      }
      showToast(res.error || 'Failed to log workout set', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [showToast]);

  const deleteWorkoutSet = useCallback(async (id: string): Promise<boolean> => {
    setIsSaving(true);
    try {
      const res = await storageService.deleteWorkoutLogEntry(id, selectedDate);
      if (res.success) {
        setWorkoutLogs(storageService.getWorkoutLogs());
        setDailyProgressList(storageService.getDailyProgressList());
        showToast('Workout set deleted.');
        return true;
      }
      showToast(res.error || 'Failed to delete set', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [selectedDate, showToast]);

  const addMeasurement = useCallback(async (entry: Omit<BodyMeasurementEntry, 'id' | 'createdAt'>): Promise<boolean> => {
    setIsSaving(true);
    try {
      const newEntry: BodyMeasurementEntry = {
        ...entry,
        id: `meas-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      const res = await storageService.saveMeasurement(newEntry);
      if (res.success) {
        setMeasurements(storageService.getMeasurements());
        setDailyProgressList(storageService.getDailyProgressList());
        showToast(`Recorded weight measurement (${entry.weightKg} kg).`);
        return true;
      }
      showToast(res.error || 'Failed to record measurement', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [showToast]);

  const updateMeasurement = useCallback(async (entry: BodyMeasurementEntry): Promise<boolean> => {
    setIsSaving(true);
    try {
      const res = await storageService.updateMeasurement(entry);
      if (res.success) {
        setMeasurements(storageService.getMeasurements());
        setDailyProgressList(storageService.getDailyProgressList());
        showToast(`Updated weight entry (${entry.weightKg} kg).`);
        return true;
      }
      showToast(res.error || 'Failed to update measurement', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [showToast]);

  const deleteMeasurement = useCallback(async (id: string): Promise<boolean> => {
    setIsSaving(true);
    try {
      const res = await storageService.deleteMeasurement(id);
      if (res.success) {
        setMeasurements(storageService.getMeasurements());
        setDailyProgressList(storageService.getDailyProgressList());
        showToast('Weight measurement deleted.');
        return true;
      }
      showToast(res.error || 'Failed to delete measurement', 'error');
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [showToast]);

  // Complete Lean Weight Gain Projection Engine
  const weightProjection: WeightGainProjection = useMemo(() => {
    const baseline = settings.startingWeightKg; // 50.0
    const bmr = 10 * baseline + 6.25 * settings.heightCm - 5 * settings.age + 5;
    const maintenanceTdee = Math.round(bmr * 1.28); // ~1,850 kcal
    const targetSurplus = Math.max(150, settings.calorieTarget - maintenanceTdee); // ~250 - 350 kcal
    const weeklyRate = Math.round(((targetSurplus * 7) / 7700) * 100) / 100; // ~0.27 to 0.32 kg/week
    const weeksTotal = Math.round((TOTAL_CHALLENGE_DAYS / 7) * 10) / 10; // 11.7 weeks
    const totalProjectedGainKg = Math.round(weeklyRate * weeksTotal * 10) / 10; // ~3.5 kg
    const targetEndWeightKg = Math.round((baseline + totalProjectedGainKg) * 10) / 10; // ~53.5 kg

    const sortedMeasurements = [...measurements].sort((a, b) => b.date.localeCompare(a.date));
    const currentWeight = sortedMeasurements.length > 0 ? sortedMeasurements[0].weightKg : baseline;
    const actualGainKg = Math.round((currentWeight - baseline) * 10) / 10;

    const currentDay = Math.min(Math.max(1, getChallengeDayNumber(getCurrentISTDate())), TOTAL_CHALLENGE_DAYS);
    const elapsedWeeks = Math.max(0.5, currentDay / 7);
    const currentWeekAvgGainKg = Math.round((actualGainKg / elapsedWeeks) * 100) / 100;

    let paceStatus: 'optimal' | 'lean_slow' | 'surplus_high' = 'optimal';
    let paceDescription = 'Healthy Lean Mass Zone (0.20 - 0.40 kg/week): Optimal muscle protein synthesis with minimal fat accumulation.';

    if (currentWeekAvgGainKg < 0.15) {
      paceStatus = 'lean_slow';
      paceDescription = 'Pace is gentle. You are staying lean; you can gradually add 100–150 kcal if scale weight plateaus.';
    } else if (currentWeekAvgGainKg > 0.45) {
      paceStatus = 'surplus_high';
      paceDescription = 'Gaining faster than optimal lean pace. Ensure gains are predominantly muscular by monitoring waistline.';
    }

    return {
      baselineWeightKg: baseline,
      targetEndWeightKg,
      totalProjectedGainKg,
      weeksTotal,
      targetGainPerWeekKg: weeklyRate,
      maintenanceTdee,
      dailySurplusKcal: targetSurplus,
      actualGainKg,
      currentWeekAvgGainKg,
      paceStatus,
      paceDescription,
    };
  }, [measurements, settings]);

  const refreshCloudStatus = useCallback(async () => {
    const status = await storageService.checkCloudStatus();
    setCloudStatus(status);
  }, []);

  const syncLocalToCloud = useCallback(async () => {
    setIsSaving(true);
    try {
      const res = await storageService.syncAllToCloud();
      if (res.success) {
        await refreshCloudStatus();
      }
      return res;
    } finally {
      setIsSaving(false);
    }
  }, [refreshCloudStatus]);

  // Automatically sync pending/local data to Firebase whenever the browser reconnects
  // or the user returns to this tab while signed in.
  useEffect(() => {
    const runSilentAutoSync = () => {
      if (!storageService.getActiveUid() || !navigator.onLine) return;
      storageService
        .syncAllToCloud()
        .then((res) => {
          if (res.success) {
            setCloudStatus(storageService.getCloudStatus());
          }
        })
        .catch(() => {
          // Will retry automatically on next reconnect or tab focus
        });
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        runSilentAutoSync();
      }
    };

    window.addEventListener('online', runSilentAutoSync);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('online', runSilentAutoSync);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const exportDataToExcel = useCallback(() => {
    exportFullExcelWorkbook({
      dailyProgress: dailyProgressList,
      foodLogs,
      mealTemplates,
      workoutPlans,
      workoutLogs,
      exerciseLibrary,
      measurements,
      settings,
      notificationResponses: allNotificationResponses,
      dailySchedule,
    });
    showToast('Excel workbook exported (includes NotificationResponses & TimetableLog tabs)!');
  }, [
    dailyProgressList,
    foodLogs,
    mealTemplates,
    workoutPlans,
    workoutLogs,
    exerciseLibrary,
    measurements,
    settings,
    allNotificationResponses,
    dailySchedule,
    showToast,
  ]);

  const notificationResponses = useMemo(
    () => allNotificationResponses.filter((r) => r.date === selectedDate),
    [allNotificationResponses, selectedDate]
  );

  const openResponseModal = useCallback((req: ResponseModalRequest) => {
    setResponseModalRequest(req);
  }, []);

  const closeResponseModal = useCallback(() => {
    setResponseModalRequest(null);
  }, []);

  const inferMealType = (title: string, category: NotificationResponseEntry['category']): MealType => {
    const lower = title.toLowerCase();
    if (lower.includes('breakfast')) return 'breakfast';
    if (lower.includes('lunch')) return 'lunch';
    if (lower.includes('dinner')) return 'dinner';
    if (lower.includes('pre-workout') || lower.includes('pre workout')) return 'pre_workout';
    if (lower.includes('post-workout') || lower.includes('post workout')) return 'post_workout';
    if (category === 'snack' || lower.includes('snack')) return 'snack';
    return 'meal' === category ? 'lunch' : 'snack';
  };

  const recordNotificationResponse = useCallback(
    async (input: {
      date?: string;
      scheduledTime?: string;
      scheduleItemId?: string;
      title: string;
      category: NotificationResponseEntry['category'];
      response: NotificationResponseStatus;
      alternativeFoodName?: string;
      alternativeQuantity?: number;
      alternativeUnit?: string;
      alternativeCalories?: number;
      alternativeProtein?: number;
      notes?: string;
    }): Promise<boolean> => {
      setIsSaving(true);
      try {
        const targetDate = input.date || selectedDate;
        const now = new Date();
        const nowTimeLabel = new Intl.DateTimeFormat('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        }).format(now);

        const entry: NotificationResponseEntry = {
          id: `nresp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          date: targetDate,
          time: nowTimeLabel,
          scheduledTime: input.scheduledTime,
          scheduleItemId: input.scheduleItemId,
          title: input.title,
          category: input.category,
          response: input.response,
          alternativeFoodName: input.alternativeFoodName?.trim() || undefined,
          alternativeQuantity: input.alternativeQuantity,
          alternativeUnit: input.alternativeUnit,
          alternativeCalories: input.alternativeCalories,
          alternativeProtein: input.alternativeProtein,
          notes: input.notes?.trim() || undefined,
          respondedAt: now.toISOString(),
        };

        await storageService.saveNotificationResponse(entry);
        setAllNotificationResponses(storageService.getNotificationResponses());

        // If user ate another food item, also log it straight into FoodLog & recalculate nutrition
        if (input.response === 'ate_other' && entry.alternativeFoodName) {
          const foodEntry: FoodItem = {
            id: `food_alt_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            date: targetDate,
            mealType: inferMealType(input.title, input.category),
            foodName: entry.alternativeFoodName,
            quantity: input.alternativeQuantity || 1,
            unit: input.alternativeUnit || 'serving',
            calories: Number(input.alternativeCalories || 0),
            protein: Number(input.alternativeProtein || 0),
            carbs: 0,
            fats: 0,
            isEstimate: true,
            time: input.scheduledTime || nowTimeLabel,
            notes: `Other food instead of "${input.title}"${input.notes ? ` — ${input.notes}` : ''}`,
            createdAt: now.toISOString(),
          };
          await storageService.addFoodLog(foodEntry);
          setFoodLogs(storageService.getFoodLogs());
          setDailyProgressList(storageService.getDailyProgressList());
        }

        // Automatically mark matched timetable item completed for Accepted or Took Other Food
        if (input.response === 'accepted' || input.response === 'ate_other') {
          const currentItems = storageService.getDailySchedule(targetDate);
          const match = currentItems.find(
            (i) =>
              (input.scheduleItemId && i.id === input.scheduleItemId) ||
              (input.scheduledTime && i.time === input.scheduledTime) ||
              i.title.toLowerCase() === input.title.toLowerCase()
          );
          if (match && !match.completed) {
            const updatedItems = storageService.toggleScheduleItem(targetDate, match.id);
            if (targetDate === selectedDate) {
              setDailySchedule(updatedItems);
            }
          }
        }

        if (input.response === 'accepted') {
          showToast(`Accepted & saved "${input.title}" to your daily progress!`, 'success');
        } else if (input.response === 'ate_other') {
          showToast(
            `Saved "${entry.alternativeFoodName}" to your Food Log & Excel timetable sheet!`,
            'success'
          );
        } else {
          showToast(`Recorded as skipped for "${input.title}".`, 'info');
        }

        return true;
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Failed to save notification response.',
          'error'
        );
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [selectedDate, showToast]
  );

  const deleteNotificationResponse = useCallback(
    async (id: string): Promise<boolean> => {
      setIsSaving(true);
      try {
        const res = await storageService.deleteNotificationResponse(id);
        if (res.success) {
          setAllNotificationResponses(storageService.getNotificationResponses());
          showToast('Response entry removed.', 'info');
          return true;
        }
        showToast(res.error || 'Failed to delete response.', 'error');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [showToast]
  );

  const toggleScheduleItem = useCallback((itemId: string) => {
    const updated = storageService.toggleScheduleItem(selectedDate, itemId);
    setDailySchedule(updated);
  }, [selectedDate]);

  const sortByTime = (items: DailyScheduleItem[]) =>
    [...items].sort(
      (a, b) => parseScheduleTimeToMinutes(a.time) - parseScheduleTimeToMinutes(b.time)
    );

  const addScheduleItem = useCallback(
    (item: Omit<DailyScheduleItem, 'id' | 'date' | 'completed'>) => {
      const current = storageService.getDailySchedule(selectedDate);
      const newItem: DailyScheduleItem = {
        ...item,
        id: `sched_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: selectedDate,
        completed: false,
      };
      const updated = sortByTime([...current, newItem]);
      storageService.saveDailySchedule(selectedDate, updated);
      setDailySchedule(updated);
      showToast(`Added "${newItem.title}" to your timetable!`, 'success');
    },
    [selectedDate, showToast]
  );

  const updateScheduleItem = useCallback(
    (item: DailyScheduleItem) => {
      const current = storageService.getDailySchedule(selectedDate);
      const updated = sortByTime(current.map((i) => (i.id === item.id ? item : i)));
      storageService.saveDailySchedule(selectedDate, updated);
      setDailySchedule(updated);
      showToast(`Updated "${item.title}"!`, 'success');
    },
    [selectedDate, showToast]
  );

  const deleteScheduleItem = useCallback(
    (itemId: string) => {
      const current = storageService.getDailySchedule(selectedDate);
      const removed = current.find((i) => i.id === itemId);
      const updated = current.filter((i) => i.id !== itemId);
      storageService.saveDailySchedule(selectedDate, updated);
      setDailySchedule(updated);
      showToast(`Removed "${removed?.title || 'task'}" from timetable.`, 'info');
    },
    [selectedDate, showToast]
  );

  const startPlan = useCallback(
    async (template: PlanTemplate, startDate?: string): Promise<boolean> => {
      setIsSaving(true);
      try {
        // Archive previous active/paused plan into history without overwriting historical records
        if (settings.activePlan) {
          await storageService.savePlanHistoryEntry({
            versionId: settings.activePlan.versionId || `ver_${Date.now()}_prev`,
            planId: settings.activePlan.id,
            name: settings.activePlan.name,
            goal: settings.activePlan.goal,
            level: settings.activePlan.level || settings.experienceLevel || 'beginner',
            dietPreference: settings.activePlan.dietPreference || settings.dietPreference || 'vegetarian',
            specializedPrograms: settings.activePlan.specializedPrograms || settings.specializedPrograms || [],
            durationDays: settings.activePlan.durationDays,
            startDate: settings.activePlan.startDate,
            endDate: settings.activePlan.endDate,
            endedAt: new Date().toISOString(),
            status: 'ended',
            targetCalories: settings.activePlan.targetCalories || settings.calorieTarget,
            targetProtein: settings.activePlan.targetProtein || settings.proteinTarget,
            startingWeightKg: settings.startingWeightKg,
            targetWeightKg: settings.targetWeightKg,
          });
        }

        const mergedForCalc: UserSettings = {
          ...settings,
          fitnessGoal: template.goal,
          experienceLevel: settings.experienceLevel || template.level,
        };
        const nutrition = calculatePersonalizedNutrition(mergedForCalc);
        const versionId = `ver_${Date.now()}`;
        const basePlan = buildActivePlan(template, startDate || getCurrentISTDate());
        const activePlan = {
          ...basePlan,
          versionId,
          level: settings.experienceLevel || template.level,
          dietPreference: settings.dietPreference || 'vegetarian',
          specializedPrograms: settings.specializedPrograms || [],
          status: 'active' as const,
          targetCalories: nutrition.calories,
          targetProtein: nutrition.proteinG,
          targetCarbs: nutrition.carbsG,
          targetFat: nutrition.fatG,
          targetFibre: nutrition.fibreG,
        };

        const nextSettings: UserSettings = {
          ...settings,
          activePlan,
          fitnessGoal: template.goal,
          goal: template.name,
          calorieTarget: nutrition.calories,
          calorieTargetMin: nutrition.calories - 100,
          calorieTargetMax: nutrition.calories + 100,
          proteinTarget: nutrition.proteinG,
          proteinTargetMin: Math.max(50, nutrition.proteinG - 10),
          proteinTargetMax: nutrition.proteinG + 10,
          waterTargetLiters: nutrition.waterL,
          trainingDaysPerWeek: template.workoutsPerWeek,
          workoutFrequencyPerWeek: template.workoutsPerWeek,
          allowOutsideChallengeDates: true,
        };
        const res = await storageService.saveSettings(nextSettings);
        if (res.success) {
          setSettings(nextSettings);
          await storageService.savePlanHistoryEntry({
            versionId,
            planId: activePlan.id,
            name: activePlan.name,
            goal: activePlan.goal,
            level: activePlan.level,
            dietPreference: activePlan.dietPreference,
            specializedPrograms: activePlan.specializedPrograms,
            durationDays: activePlan.durationDays,
            startDate: activePlan.startDate,
            endDate: activePlan.endDate,
            status: 'active',
            targetCalories: nutrition.calories,
            targetProtein: nutrition.proteinG,
            startingWeightKg: settings.startingWeightKg,
            targetWeightKg: settings.targetWeightKg,
          });
          setPlanHistory(storageService.getPlanHistory());
          await storageService.regeneratePlanForGoal(template.goal, {
            activePlan,
            goal: template.name,
            trainingDaysPerWeek: template.workoutsPerWeek,
            workoutFrequencyPerWeek: template.workoutsPerWeek,
            allowOutsideChallengeDates: true,
          });
          await refreshAllData();
          const latestSettings = storageService.getSettings();
          const freshSchedule = generateDailyTimetable(selectedDate, {
            ...latestSettings,
            activePlan,
            fitnessGoal: template.goal,
            dietPreference: settings.dietPreference || latestSettings.dietPreference,
          });
          storageService.saveDailySchedule(selectedDate, freshSchedule);
          setDailySchedule(freshSchedule);
          showToast(`Activated "${template.name}" (${template.durationDays} days)!`, 'success');
          return true;
        }
        showToast(res.error || 'Could not start plan.', 'error');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshAllData, selectedDate, settings, showToast]
  );

  const pauseActivePlan = useCallback(async (): Promise<boolean> => {
    if (!settings.activePlan) return false;
    setIsSaving(true);
    try {
      const updated = {
        ...settings.activePlan,
        status: 'paused' as const,
        pausedAt: new Date().toISOString(),
      };
      const nextSettings = { ...settings, activePlan: updated };
      await storageService.saveSettings(nextSettings);
      if (updated.versionId) {
        await storageService.savePlanHistoryEntry({
          versionId: updated.versionId,
          planId: updated.id,
          name: updated.name,
          goal: updated.goal,
          level: updated.level || settings.experienceLevel || 'beginner',
          dietPreference: updated.dietPreference || settings.dietPreference || 'vegetarian',
          specializedPrograms: updated.specializedPrograms || settings.specializedPrograms || [],
          durationDays: updated.durationDays,
          startDate: updated.startDate,
          endDate: updated.endDate,
          status: 'paused',
          targetCalories: updated.targetCalories || settings.calorieTarget,
          targetProtein: updated.targetProtein || settings.proteinTarget,
          startingWeightKg: settings.startingWeightKg,
          targetWeightKg: settings.targetWeightKg,
        });
        setPlanHistory(storageService.getPlanHistory());
      }
      setSettings(nextSettings);
      showToast(`Paused "${updated.name}". Resume anytime.`, 'info');
      return true;
    } finally {
      setIsSaving(false);
    }
  }, [settings, showToast]);

  const resumeActivePlan = useCallback(async (): Promise<boolean> => {
    if (!settings.activePlan) return false;
    setIsSaving(true);
    try {
      const updated = {
        ...settings.activePlan,
        status: 'active' as const,
        pausedAt: undefined,
      };
      const nextSettings = { ...settings, activePlan: updated };
      await storageService.saveSettings(nextSettings);
      if (updated.versionId) {
        await storageService.savePlanHistoryEntry({
          versionId: updated.versionId,
          planId: updated.id,
          name: updated.name,
          goal: updated.goal,
          level: updated.level || settings.experienceLevel || 'beginner',
          dietPreference: updated.dietPreference || settings.dietPreference || 'vegetarian',
          specializedPrograms: updated.specializedPrograms || settings.specializedPrograms || [],
          durationDays: updated.durationDays,
          startDate: updated.startDate,
          endDate: updated.endDate,
          status: 'active',
          targetCalories: updated.targetCalories || settings.calorieTarget,
          targetProtein: updated.targetProtein || settings.proteinTarget,
          startingWeightKg: settings.startingWeightKg,
          targetWeightKg: settings.targetWeightKg,
        });
        setPlanHistory(storageService.getPlanHistory());
      }
      setSettings(nextSettings);
      showToast(`Resumed "${updated.name}"!`, 'success');
      return true;
    } finally {
      setIsSaving(false);
    }
  }, [settings, showToast]);

  const endActivePlan = useCallback(
    async (markCompleted = false): Promise<boolean> => {
      setIsSaving(true);
      try {
        const current = settings.activePlan;
        if (current) {
          await storageService.savePlanHistoryEntry({
            versionId: current.versionId || `ver_${Date.now()}`,
            planId: current.id,
            name: current.name,
            goal: current.goal,
            level: current.level || settings.experienceLevel || 'beginner',
            dietPreference: current.dietPreference || settings.dietPreference || 'vegetarian',
            specializedPrograms: current.specializedPrograms || settings.specializedPrograms || [],
            durationDays: current.durationDays,
            startDate: current.startDate,
            endDate: current.endDate,
            endedAt: new Date().toISOString(),
            status: markCompleted ? 'completed' : 'ended',
            targetCalories: current.targetCalories || settings.calorieTarget,
            targetProtein: current.targetProtein || settings.proteinTarget,
            startingWeightKg: settings.startingWeightKg,
            targetWeightKg: settings.targetWeightKg,
          });
          setPlanHistory(storageService.getPlanHistory());
        }
        const nextSettings: UserSettings = {
          ...settings,
          activePlan: null,
          allowOutsideChallengeDates: true,
        };
        const res = await storageService.saveSettings(nextSettings);
        if (res.success) {
          setSettings(nextSettings);
          storageService.clearAllDailySchedules();
          setDailySchedule([]);
          showToast(
            markCompleted
              ? `Congrats! "${current?.name || 'Plan'}" saved to Plan History as Completed.`
              : `Ended "${current?.name || 'Active plan'}". History preserved!`,
            markCompleted ? 'success' : 'info'
          );
          return true;
        }
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [settings, showToast]
  );

  const stopActivePlan = useCallback(async () => endActivePlan(false), [endActivePlan]);

  const switchDietPreference = useCallback(
    async (diet: DietPreference): Promise<boolean> => {
      setIsSaving(true);
      try {
        const dietLabel =
          diet === 'vegetarian'
            ? 'Vegetarian; no eggs or meat'
            : diet === 'eggetarian'
            ? 'Eggetarian (veg + eggs, no meat/fish)'
            : diet === 'vegan'
            ? 'Vegan (plant-based only)'
            : 'Non-vegetarian';
        const nextSettings: UserSettings = {
          ...settings,
          dietPreference: diet,
          diet: dietLabel,
          activePlan: settings.activePlan
            ? { ...settings.activePlan, dietPreference: diet }
            : null,
        };
        await storageService.saveSettings(nextSettings);
        setSettings(nextSettings);
        if (nextSettings.activePlan) {
          const refreshed = generateDailyTimetable(selectedDate, nextSettings);
          storageService.saveDailySchedule(selectedDate, refreshed);
          setDailySchedule(refreshed);
        }
        showToast(`Switched diet to ${diet.replace('_', '-')}. Goal unchanged!`, 'success');
        return true;
      } finally {
        setIsSaving(false);
      }
    },
    [selectedDate, settings, showToast]
  );

  const updateSpecializedPrograms = useCallback(
    async (programs: SpecializedProgramId[]): Promise<boolean> => {
      setIsSaving(true);
      try {
        const nextSettings: UserSettings = {
          ...settings,
          specializedPrograms: programs,
          activePlan: settings.activePlan
            ? { ...settings.activePlan, specializedPrograms: programs }
            : null,
        };
        await storageService.saveSettings(nextSettings);
        setSettings(nextSettings);
        showToast(
          programs.length
            ? `Updated ${programs.length} specialized focus program(s).`
            : 'Cleared specialized programs.',
          'success'
        );
        return true;
      } finally {
        setIsSaving(false);
      }
    },
    [settings, showToast]
  );

  const saveCustomMealPlan = useCallback(
    async (plan: CustomMealPlan) => {
      await storageService.saveCustomMealPlan(plan);
      setCustomMealPlans(storageService.getCustomMealPlans());
      showToast(`Saved custom meal plan "${plan.name}"!`, 'success');
    },
    [showToast]
  );

  const deleteCustomMealPlan = useCallback(
    async (id: string) => {
      await storageService.deleteCustomMealPlan(id);
      setCustomMealPlans(storageService.getCustomMealPlans());
      showToast('Deleted custom meal plan.', 'info');
    },
    [showToast]
  );

  const regeneratePlanForGoal = useCallback(
    async (goal: FitnessGoal, options: Partial<UserSettings> = {}): Promise<boolean> => {
      setIsSaving(true);
      try {
        const res = await storageService.regeneratePlanForGoal(goal, options);
        if (res.success) {
          await refreshAllData();
          setDailySchedule(storageService.getDailySchedule(selectedDate));
          showToast(res.message, 'success');
          return true;
        }
        showToast(res.message, 'error');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [refreshAllData, selectedDate, showToast]
  );

  const value = {
    selectedDate,
    setSelectedDate,
    settings,
    updateSettings,
    applyRemoteProfile,
    loadUserCloudData,
    clearUserCloudSession,
    dailyProgress: currentDailyProgress,
    allDailyProgress: dailyProgressList,
    saveCheckin,
    quickAddWater,
    foodLogs: currentFoodLogs,
    allFoodLogs: foodLogs,
    addFood,
    updateFood,
    deleteFood,
    applyTemplate,
    copyDayMeals,
    mealTemplates,
    saveTemplate,
    deleteTemplate,
    currentWorkoutPlan,
    allWorkoutPlans: workoutPlans,
    savePlan,
    workoutLogs: currentWorkoutLogs,
    allWorkoutLogs: workoutLogs,
    logWorkoutSet,
    deleteWorkoutSet,
    exerciseLibrary,
    measurements,
    addMeasurement,
    updateMeasurement,
    deleteMeasurement,
    weightProjection,
    dailySchedule,
    toggleScheduleItem,
    addScheduleItem,
    updateScheduleItem,
    deleteScheduleItem,
    notificationResponses,
    allNotificationResponses,
    deleteNotificationResponse,
    recordNotificationResponse,
    responseModalRequest,
    openResponseModal,
    closeResponseModal,
    startPlan,
    stopActivePlan,
    pauseActivePlan,
    resumeActivePlan,
    endActivePlan,
    switchDietPreference,
    updateSpecializedPrograms,
    planHistory,
    customMealPlans,
    saveCustomMealPlan,
    deleteCustomMealPlan,
    regeneratePlanForGoal,
    stats,
    cloudStatus,
    refreshCloudStatus,
    syncLocalToCloud,
    exportDataToExcel,
    isLoading,
    isSaving,
    toastMessage,
    showToast,
  };

  return <FitnessContext.Provider value={value}>{children}</FitnessContext.Provider>;
};

export const useFitness = () => {
  const context = useContext(FitnessContext);
  if (!context) {
    throw new Error('useFitness must be used within a FitnessProvider');
  }
  return context;
};
