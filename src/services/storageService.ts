import {
  BodyMeasurementEntry,
  CloudStatus,
  DailyProgress,
  ExerciseItem,
  FoodItem,
  MealTemplate,
  UserSettings,
  WorkoutLogEntry,
  WorkoutPlanDay,
  FitnessGoal,
  DailyScheduleItem,
  NotificationResponseEntry,
  PlanHistoryEntry,
  CustomMealPlan,
  PlanChecklistState,
  WaterSlotRecord,
} from '../types';
import { DEFAULT_USER_SETTINGS, EXERCISE_LIBRARY, INITIAL_MEAL_TEMPLATES } from './seedData';
import { generateInitial82DaySchedule } from './workoutGenerator';
import { getChallengeDayNumber, getAllChallengeDates, getDayOfWeekName } from '../utils/dateUtils';
import {
  calculateResearchTargets,
  generateGoalWorkoutForDay,
  generateGoalMealTemplates,
  generateDailyTimetable,
} from './recommendationEngine';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { firebaseConfig, firebaseDb, isFirebaseConfigured } from './firebase';

// LocalStorage Keys
const KEYS = {
  DAILY_PROGRESS: 'ft82_daily_progress',
  FOOD_LOGS: 'ft82_food_logs',
  MEAL_TEMPLATES: 'ft82_meal_templates',
  WORKOUT_PLANS: 'ft82_workout_plans',
  WORKOUT_LOGS: 'ft82_workout_logs',
  EXERCISE_LIBRARY: 'ft82_exercise_library',
  BODY_MEASUREMENTS: 'ft82_body_measurements',
  SETTINGS: 'ft82_settings',
  DAILY_SCHEDULE: 'ft82_daily_schedule',
  NOTIFICATION_RESPONSES: 'ft82_notification_responses',
  PLAN_HISTORY: 'ft82_plan_history',
  CUSTOM_MEAL_PLANS: 'ft82_custom_meal_plans',
  PLAN_CHECKLIST: 'ft82_plan_checklist',
  WATER_SLOTS: 'ft82_water_slots',
  INITIALIZED: 'ft82_initialized_v1',
};

const FIRESTORE_COLLECTIONS = [
  'DailyProgress',
  'FoodLog',
  'MealTemplates',
  'WorkoutPlan',
  'WorkoutLog',
  'ExerciseLibrary',
  'BodyMeasurements',
  'NotificationResponses',
  'PlanHistory',
  'CustomMealPlans',
] as const;

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

class StorageService {
  private cloudStatus: CloudStatus = {
    configured: isFirebaseConfigured,
    connected: false,
    isDemoMode: true,
  };
  private activeUid: string | null = null;
  private activePhone: string | null = null;

  public setActiveUser(uid: string | null, phoneNumber?: string | null): void {
    this.activeUid = uid;
    this.activePhone = phoneNumber ?? null;
    if (!uid) {
      this.cloudStatus = {
        configured: isFirebaseConfigured,
        connected: false,
        isDemoMode: true,
        errorMessage: isFirebaseConfigured
          ? 'Sign in with mobile OTP to sync your personal data to Firebase.'
          : 'Firebase is not configured yet. Add VITE_FIREBASE_* keys to .env.',
      };
    }
  }

  public getActiveUid(): string | null {
    return this.activeUid;
  }

  public clearLocalUserData(): void {
    Object.values(KEYS).forEach((k) => {
      if (k !== KEYS.INITIALIZED) {
        localStorage.removeItem(k);
      }
    });
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(KEYS.DAILY_SCHEDULE)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
    localStorage.removeItem(KEYS.INITIALIZED);
    this.initializeLocalDatabase();
  }

  /**
   * Load the logged-in user's entire fitness dataset from Firebase Cloud Firestore
   * under users/{uid}/... (replacing the previous single shared Google Sheet).
   * If this is a brand-new user with no Firestore records yet, seeds defaults into Firestore.
   */
  public async loadAllFromFirestore(
    uid: string,
    phoneNumber?: string | null
  ): Promise<{ success: boolean; seeded: boolean; error?: string }> {
    this.setActiveUser(uid, phoneNumber);
    if (!firebaseDb) {
      return { success: false, seeded: false, error: 'Firebase Firestore is not configured.' };
    }

    try {
      const userRef = doc(firebaseDb, 'users', uid);
      const userSnap = await getDoc(userRef);

      const [
        dailySnap,
        foodSnap,
        templateSnap,
        planSnap,
        workoutLogSnap,
        exerciseSnap,
        measSnap,
        scheduleSnap,
        responseSnap,
        planHistorySnap,
        customMealSnap,
        waterSlotsSnap,
      ] = await Promise.all([
        getDocs(collection(firebaseDb, 'users', uid, 'DailyProgress')),
        getDocs(collection(firebaseDb, 'users', uid, 'FoodLog')),
        getDocs(collection(firebaseDb, 'users', uid, 'MealTemplates')),
        getDocs(collection(firebaseDb, 'users', uid, 'WorkoutPlan')),
        getDocs(collection(firebaseDb, 'users', uid, 'WorkoutLog')),
        getDocs(collection(firebaseDb, 'users', uid, 'ExerciseLibrary')),
        getDocs(collection(firebaseDb, 'users', uid, 'BodyMeasurements')),
        getDocs(collection(firebaseDb, 'users', uid, 'DailySchedule')),
        getDocs(collection(firebaseDb, 'users', uid, 'NotificationResponses')),
        getDocs(collection(firebaseDb, 'users', uid, 'PlanHistory')),
        getDocs(collection(firebaseDb, 'users', uid, 'CustomMealPlans')),
        getDocs(collection(firebaseDb, 'users', uid, 'WaterSlots')),
      ]);

      const hasRemoteData =
        !dailySnap.empty ||
        !foodSnap.empty ||
        !templateSnap.empty ||
        !planSnap.empty ||
        !workoutLogSnap.empty ||
        !exerciseSnap.empty ||
        !measSnap.empty;

      if (!hasRemoteData) {
        // Brand-new Firebase user: ensure clean starter defaults and seed their private Firestore space
        this.initializeLocalDatabase();
        const seedRes = await this.syncAllToCloud();
        this.cloudStatus = {
          configured: true,
          connected: seedRes.success,
          sheetId: `Firebase Firestore (${firebaseConfig.projectId})`,
          serviceAccountEmail: phoneNumber || uid,
          isDemoMode: !seedRes.success,
          lastSyncTime: new Date().toISOString(),
          errorMessage: seedRes.success ? undefined : seedRes.message,
        };
        return { success: seedRes.success, seeded: true, error: seedRes.success ? undefined : seedRes.message };
      }

      // Hydrate settings from users/{uid}.profile
      const userData = userSnap.exists() ? userSnap.data() : {};
      const remoteSettings =
        userData.profile && typeof userData.profile === 'object'
          ? { ...DEFAULT_USER_SETTINGS, ...(userData.profile as Partial<UserSettings>) }
          : DEFAULT_USER_SETTINGS;
      localStorage.setItem(KEYS.SETTINGS, JSON.stringify(remoteSettings));

      localStorage.setItem(
        KEYS.DAILY_PROGRESS,
        JSON.stringify(dailySnap.docs.map((d) => d.data() as DailyProgress))
      );
      localStorage.setItem(
        KEYS.FOOD_LOGS,
        JSON.stringify(foodSnap.docs.map((d) => d.data() as FoodItem))
      );
      localStorage.setItem(
        KEYS.MEAL_TEMPLATES,
        JSON.stringify(
          templateSnap.empty
            ? INITIAL_MEAL_TEMPLATES
            : templateSnap.docs.map((d) => d.data() as MealTemplate)
        )
      );
      localStorage.setItem(
        KEYS.WORKOUT_PLANS,
        JSON.stringify(
          planSnap.empty
            ? generateInitial82DaySchedule()
            : planSnap.docs.map((d) => d.data() as WorkoutPlanDay)
        )
      );
      localStorage.setItem(
        KEYS.WORKOUT_LOGS,
        JSON.stringify(workoutLogSnap.docs.map((d) => d.data() as WorkoutLogEntry))
      );
      localStorage.setItem(
        KEYS.EXERCISE_LIBRARY,
        JSON.stringify(
          exerciseSnap.empty
            ? EXERCISE_LIBRARY
            : exerciseSnap.docs.map((d) => d.data() as ExerciseItem)
        )
      );
      localStorage.setItem(
        KEYS.BODY_MEASUREMENTS,
        JSON.stringify(measSnap.docs.map((d) => d.data() as BodyMeasurementEntry))
      );
      localStorage.setItem(
        KEYS.NOTIFICATION_RESPONSES,
        JSON.stringify(responseSnap.docs.map((d) => d.data() as NotificationResponseEntry))
      );
      localStorage.setItem(
        KEYS.PLAN_HISTORY,
        JSON.stringify(planHistorySnap.docs.map((d) => d.data() as PlanHistoryEntry))
      );
      localStorage.setItem(
        KEYS.CUSTOM_MEAL_PLANS,
        JSON.stringify(customMealSnap.docs.map((d) => d.data() as CustomMealPlan))
      );

      // Hydrate saved daily schedules & water slot responses
      scheduleSnap.docs.forEach((d) => {
        const items = d.data()?.items;
        if (Array.isArray(items)) {
          localStorage.setItem(`${KEYS.DAILY_SCHEDULE}_${d.id}`, JSON.stringify(items));
        }
      });
      waterSlotsSnap.docs.forEach((d) => {
        const records = d.data()?.records;
        if (records && typeof records === 'object') {
          localStorage.setItem(`${KEYS.WATER_SLOTS}_${d.id}`, JSON.stringify(records));
        }
      });

      localStorage.setItem(KEYS.INITIALIZED, 'true');

      this.cloudStatus = {
        configured: true,
        connected: true,
        sheetId: `Firebase Firestore (${firebaseConfig.projectId})`,
        serviceAccountEmail: phoneNumber || uid,
        isDemoMode: false,
        lastSyncTime: new Date().toISOString(),
      };

      return { success: true, seeded: false };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load data from Firebase Firestore.';
      this.cloudStatus = {
        configured: isFirebaseConfigured,
        connected: false,
        isDemoMode: true,
        errorMessage: msg,
      };
      return { success: false, seeded: false, error: msg };
    }
  }

  /**
   * Initialize local store with required starting data if not yet present
   */
  public initializeLocalDatabase(): void {
    const initialized = localStorage.getItem(KEYS.INITIALIZED);
    if (!initialized) {
      if (!localStorage.getItem(KEYS.SETTINGS)) {
        localStorage.setItem(KEYS.SETTINGS, JSON.stringify(DEFAULT_USER_SETTINGS));
      }
      if (!localStorage.getItem(KEYS.MEAL_TEMPLATES)) {
        localStorage.setItem(KEYS.MEAL_TEMPLATES, JSON.stringify(INITIAL_MEAL_TEMPLATES));
      }
      if (!localStorage.getItem(KEYS.EXERCISE_LIBRARY)) {
        localStorage.setItem(KEYS.EXERCISE_LIBRARY, JSON.stringify(EXERCISE_LIBRARY));
      }
      if (!localStorage.getItem(KEYS.WORKOUT_PLANS)) {
        const plans = generateInitial82DaySchedule();
        localStorage.setItem(KEYS.WORKOUT_PLANS, JSON.stringify(plans));
      }
      if (!localStorage.getItem(KEYS.DAILY_PROGRESS)) {
        localStorage.setItem(KEYS.DAILY_PROGRESS, JSON.stringify([]));
      }
      if (!localStorage.getItem(KEYS.FOOD_LOGS)) {
        localStorage.setItem(KEYS.FOOD_LOGS, JSON.stringify([]));
      }
      if (!localStorage.getItem(KEYS.WORKOUT_LOGS)) {
        localStorage.setItem(KEYS.WORKOUT_LOGS, JSON.stringify([]));
      }
      if (!localStorage.getItem(KEYS.BODY_MEASUREMENTS)) {
        // Starter baseline measurement at 50kg on Oct 11, 2026
        const starterMeasurement: BodyMeasurementEntry = {
          id: 'meas-baseline',
          date: '2026-10-11',
          weightKg: 50,
          energyLevel: 4,
          sleepDuration: 8,
          performanceNotes: 'Day 1 baseline kickoff measurement. Starting weight 50.0 kg.',
          photoReference: 'Day 1 Baseline',
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem(KEYS.BODY_MEASUREMENTS, JSON.stringify([starterMeasurement]));
      }

      localStorage.setItem(KEYS.INITIALIZED, 'true');
    }
  }

  /**
   * Check whether Firebase Cloud Firestore backend is configured and user is signed in
   */
  public async checkCloudStatus(): Promise<CloudStatus> {
    if (!isFirebaseConfigured || !firebaseDb) {
      this.cloudStatus = {
        configured: false,
        connected: false,
        isDemoMode: true,
        errorMessage:
          'Firebase is not configured. Add VITE_FIREBASE_* variables to .env and sign in with mobile OTP.',
      };
      return this.cloudStatus;
    }

    if (!this.activeUid) {
      this.cloudStatus = {
        configured: true,
        connected: false,
        sheetId: `Firebase Firestore (${firebaseConfig.projectId})`,
        isDemoMode: true,
        errorMessage: 'Sign in with your mobile number (OTP) to activate per-user Firebase cloud sync.',
      };
      return this.cloudStatus;
    }

    try {
      const userRef = doc(firebaseDb, 'users', this.activeUid);
      await getDoc(userRef);
      this.cloudStatus = {
        configured: true,
        connected: true,
        sheetId: `Firebase Firestore (${firebaseConfig.projectId})`,
        serviceAccountEmail: this.activePhone || this.activeUid,
        isDemoMode: false,
        lastSyncTime: new Date().toISOString(),
      };
      return this.cloudStatus;
    } catch (err) {
      this.cloudStatus = {
        configured: true,
        connected: false,
        sheetId: `Firebase Firestore (${firebaseConfig.projectId})`,
        isDemoMode: true,
        errorMessage: err instanceof Error ? err.message : 'Unable to reach Firebase Firestore.',
      };
      return this.cloudStatus;
    }
  }

  public getCloudStatus(): CloudStatus {
    return this.cloudStatus;
  }

  // --- SETTINGS ---
  public getSettings(): UserSettings {
    const raw = localStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_USER_SETTINGS;
    try {
      return { ...DEFAULT_USER_SETTINGS, ...JSON.parse(raw) };
    } catch {
      return DEFAULT_USER_SETTINGS;
    }
  }

  public async saveSettings(settings: UserSettings): Promise<{ success: boolean; error?: string }> {
    try {
      localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
      if (firebaseDb && this.activeUid) {
        const userRef = doc(firebaseDb, 'users', this.activeUid);
        await setDoc(
          userRef,
          stripUndefined({
            uid: this.activeUid,
            phoneNumber: this.activePhone,
            profile: settings,
            updatedAt: new Date().toISOString(),
          }),
          { merge: true }
        );
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  // --- DAILY PROGRESS ---
  public getDailyProgressList(): DailyProgress[] {
    const raw = localStorage.getItem(KEYS.DAILY_PROGRESS);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }

  public getDailyProgress(date: string): DailyProgress {
    const list = this.getDailyProgressList();
    const existing = list.find((p) => p.date === date);
    if (existing) return existing;

    // Calculate default empty for date
    const dayNumber = getChallengeDayNumber(date);
    const plan = this.getWorkoutPlan(date);
    const newProgress: DailyProgress = {
      id: `dp-${date}`,
      date,
      dayNumber,
      waterLiters: 0,
      caloriesConsumed: 0,
      proteinGrams: 0,
      foodLoggingCompleted: false,
      proteinTargetReached: false,
      workoutCompleted: false,
      restDay: plan ? plan.isRestDay : false,
      absCompleted: false,
      sleepHours: 0,
      energyRating: 3,
      completionPercentage: 0,
      updatedAt: new Date().toISOString(),
    };
    return newProgress;
  }

  public async saveDailyProgress(progress: DailyProgress): Promise<{ success: boolean; error?: string }> {
    try {
      const list = this.getDailyProgressList();
      const idx = list.findIndex((p) => p.date === progress.date);
      const updated = { ...progress, updatedAt: new Date().toISOString() };

      if (idx >= 0) {
        list[idx] = updated;
      } else {
        list.push(updated);
      }
      localStorage.setItem(KEYS.DAILY_PROGRESS, JSON.stringify(list));

      if (this.cloudStatus.connected) {
        await this.postCloudRecord('DailyProgress', updated);
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  // --- FOOD LOGS ---
  public getFoodLogs(date?: string): FoodItem[] {
    const raw = localStorage.getItem(KEYS.FOOD_LOGS);
    if (!raw) return [];
    try {
      const logs: FoodItem[] = JSON.parse(raw);
      if (date) {
        return logs.filter((l) => l.date === date);
      }
      return logs;
    } catch {
      return [];
    }
  }

  public async addFoodLog(item: FoodItem): Promise<{ success: boolean; item: FoodItem; error?: string }> {
    try {
      const logs = this.getFoodLogs();
      logs.push(item);
      localStorage.setItem(KEYS.FOOD_LOGS, JSON.stringify(logs));

      // Recalculate daily nutrition totals
      await this.recalculateDailyNutrition(item.date);

      if (this.cloudStatus.connected) {
        await this.postCloudRecord('FoodLog', item);
      }
      return { success: true, item };
    } catch (err) {
      return { success: false, item, error: (err as Error).message };
    }
  }

  public async updateFoodLog(item: FoodItem): Promise<{ success: boolean; error?: string }> {
    try {
      const logs = this.getFoodLogs();
      const idx = logs.findIndex((l) => l.id === item.id);
      if (idx === -1) return { success: false, error: 'Food entry not found' };

      logs[idx] = item;
      localStorage.setItem(KEYS.FOOD_LOGS, JSON.stringify(logs));
      await this.recalculateDailyNutrition(item.date);

      if (this.cloudStatus.connected) {
        await this.putCloudRecord('FoodLog', item);
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  public async deleteFoodLog(id: string, date: string): Promise<{ success: boolean; error?: string }> {
    try {
      let logs = this.getFoodLogs();
      logs = logs.filter((l) => l.id !== id);
      localStorage.setItem(KEYS.FOOD_LOGS, JSON.stringify(logs));
      await this.recalculateDailyNutrition(date);

      if (this.cloudStatus.connected) {
        await this.deleteCloudRecord('FoodLog', id);
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  /**
   * Recompute daily calories and protein from logged items
   */
  public async recalculateDailyNutrition(date: string): Promise<void> {
    const logs = this.getFoodLogs(date);
    const totalCal = logs.reduce((sum, item) => sum + (Number(item.calories) || 0), 0);
    const totalProt = logs.reduce((sum, item) => sum + (Number(item.protein) || 0), 0);
    const settings = this.getSettings();

    const progress = this.getDailyProgress(date);
    progress.caloriesConsumed = Math.round(totalCal);
    progress.proteinGrams = Math.round(totalProt * 10) / 10;
    progress.proteinTargetReached = progress.proteinGrams >= settings.proteinTargetMin;
    progress.foodLoggingCompleted = logs.length > 0;
    progress.completionPercentage = this.calculateCompletionPercentage(progress);

    await this.saveDailyProgress(progress);
  }

  /**
   * Copy meal items from one date to another
   */
  public async copyDayFoodLogs(fromDate: string, toDate: string): Promise<{ success: boolean; count: number; error?: string }> {
    try {
      const sourceLogs = this.getFoodLogs(fromDate);
      if (sourceLogs.length === 0) {
        return { success: false, count: 0, error: `No food entries recorded on ${fromDate}` };
      }

      const logs = this.getFoodLogs();
      const newItems: FoodItem[] = sourceLogs.map((log) => ({
        ...log,
        id: `food-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        date: toDate,
        createdAt: new Date().toISOString(),
      }));

      logs.push(...newItems);
      localStorage.setItem(KEYS.FOOD_LOGS, JSON.stringify(logs));
      await this.recalculateDailyNutrition(toDate);

      if (this.cloudStatus.connected) {
        for (const item of newItems) {
          await this.postCloudRecord('FoodLog', item);
        }
      }
      return { success: true, count: newItems.length };
    } catch (err) {
      return { success: false, count: 0, error: (err as Error).message };
    }
  }

  // --- MEAL TEMPLATES ---
  public getMealTemplates(): MealTemplate[] {
    const raw = localStorage.getItem(KEYS.MEAL_TEMPLATES);
    if (!raw) return INITIAL_MEAL_TEMPLATES;
    try {
      return JSON.parse(raw);
    } catch {
      return INITIAL_MEAL_TEMPLATES;
    }
  }

  public async saveMealTemplate(template: MealTemplate): Promise<{ success: boolean; error?: string }> {
    try {
      const templates = this.getMealTemplates();
      const idx = templates.findIndex((t) => t.id === template.id);
      if (idx >= 0) {
        templates[idx] = template;
      } else {
        templates.push(template);
      }
      localStorage.setItem(KEYS.MEAL_TEMPLATES, JSON.stringify(templates));

      if (this.cloudStatus.connected) {
        await this.postCloudRecord('MealTemplates', {
          ...template,
          itemsJson: template.items,
        });
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  public async deleteMealTemplate(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      let templates = this.getMealTemplates();
      templates = templates.filter((t) => t.id !== id);
      localStorage.setItem(KEYS.MEAL_TEMPLATES, JSON.stringify(templates));

      if (this.cloudStatus.connected) {
        await this.deleteCloudRecord('MealTemplates', id);
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  // --- WORKOUT PLANS ---
  public getWorkoutPlans(): WorkoutPlanDay[] {
    const raw = localStorage.getItem(KEYS.WORKOUT_PLANS);
    if (!raw) return generateInitial82DaySchedule();
    try {
      return JSON.parse(raw);
    } catch {
      return generateInitial82DaySchedule();
    }
  }

  public getWorkoutPlan(date: string): WorkoutPlanDay | undefined {
    const plans = this.getWorkoutPlans();
    return plans.find((p) => p.date === date);
  }

  public async saveWorkoutPlan(plan: WorkoutPlanDay): Promise<{ success: boolean; error?: string }> {
    try {
      const plans = this.getWorkoutPlans();
      const idx = plans.findIndex((p) => p.date === plan.date);
      if (idx >= 0) {
        plans[idx] = plan;
      } else {
        plans.push(plan);
      }
      localStorage.setItem(KEYS.WORKOUT_PLANS, JSON.stringify(plans));

      // Update progress restDay status if changed
      const progress = this.getDailyProgress(plan.date);
      progress.restDay = plan.isRestDay;
      progress.completionPercentage = this.calculateCompletionPercentage(progress);
      await this.saveDailyProgress(progress);

      if (this.cloudStatus.connected) {
        await this.postCloudRecord('WorkoutPlan', {
          ...plan,
          targetExercisesJson: plan.targetExercises,
        });
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  // --- WORKOUT LOGS ---
  public getWorkoutLogs(date?: string): WorkoutLogEntry[] {
    const raw = localStorage.getItem(KEYS.WORKOUT_LOGS);
    if (!raw) return [];
    try {
      const logs: WorkoutLogEntry[] = JSON.parse(raw);
      if (date) {
        return logs.filter((l) => l.date === date);
      }
      return logs;
    } catch {
      return [];
    }
  }

  public async saveWorkoutLogEntry(entry: WorkoutLogEntry): Promise<{ success: boolean; error?: string }> {
    try {
      const logs = this.getWorkoutLogs();
      const idx = logs.findIndex((l) => l.id === entry.id);
      if (idx >= 0) {
        logs[idx] = entry;
      } else {
        logs.push(entry);
      }
      localStorage.setItem(KEYS.WORKOUT_LOGS, JSON.stringify(logs));

      // Re-evaluate workout completion on date
      const dateLogs = logs.filter((l) => l.date === entry.date);
      const hasCompletedSets = dateLogs.some((l) => l.completed);
      const hasAbsSets = dateLogs.some((l) => {
        const ex = this.getExercise(l.exerciseId);
        return ex?.isAbs && l.completed;
      });

      const progress = this.getDailyProgress(entry.date);
      progress.workoutCompleted = hasCompletedSets;
      progress.absCompleted = hasAbsSets;
      progress.completionPercentage = this.calculateCompletionPercentage(progress);
      await this.saveDailyProgress(progress);

      if (this.cloudStatus.connected) {
        await this.postCloudRecord('WorkoutLog', entry);
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  public async deleteWorkoutLogEntry(id: string, date: string): Promise<{ success: boolean; error?: string }> {
    try {
      let logs = this.getWorkoutLogs();
      logs = logs.filter((l) => l.id !== id);
      localStorage.setItem(KEYS.WORKOUT_LOGS, JSON.stringify(logs));

      const dateLogs = logs.filter((l) => l.date === date);
      const hasCompletedSets = dateLogs.some((l) => l.completed);
      const hasAbsSets = dateLogs.some((l) => {
        const ex = this.getExercise(l.exerciseId);
        return ex?.isAbs && l.completed;
      });

      const progress = this.getDailyProgress(date);
      progress.workoutCompleted = hasCompletedSets;
      progress.absCompleted = hasAbsSets;
      progress.completionPercentage = this.calculateCompletionPercentage(progress);
      await this.saveDailyProgress(progress);

      if (this.cloudStatus.connected) {
        await this.deleteCloudRecord('WorkoutLog', id);
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  // --- EXERCISE LIBRARY ---
  public getExerciseLibrary(): ExerciseItem[] {
    const raw = localStorage.getItem(KEYS.EXERCISE_LIBRARY);
    if (!raw) return EXERCISE_LIBRARY;
    try {
      return JSON.parse(raw);
    } catch {
      return EXERCISE_LIBRARY;
    }
  }

  public getExercise(id: string): ExerciseItem | undefined {
    return this.getExerciseLibrary().find((e) => e.id === id);
  }

  // --- BODY MEASUREMENTS ---
  public getMeasurements(): BodyMeasurementEntry[] {
    const raw = localStorage.getItem(KEYS.BODY_MEASUREMENTS);
    if (!raw) return [];
    try {
      return JSON.parse(raw).sort((a: BodyMeasurementEntry, b: BodyMeasurementEntry) => a.date.localeCompare(b.date));
    } catch {
      return [];
    }
  }

  public async saveMeasurement(measurement: BodyMeasurementEntry): Promise<{ success: boolean; error?: string }> {
    try {
      const list = this.getMeasurements();
      const idx = list.findIndex((m) => m.id === measurement.id || m.date === measurement.date);
      if (idx >= 0) {
        list[idx] = measurement;
      } else {
        list.push(measurement);
      }
      localStorage.setItem(KEYS.BODY_MEASUREMENTS, JSON.stringify(list));

      // Also reflect weight on DailyProgress
      if (measurement.weightKg) {
        const progress = this.getDailyProgress(measurement.date);
        progress.weightKg = measurement.weightKg;
        await this.saveDailyProgress(progress);
      }

      if (this.cloudStatus.connected) {
        await this.postCloudRecord('BodyMeasurements', measurement);
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  public async updateMeasurement(measurement: BodyMeasurementEntry): Promise<{ success: boolean; error?: string }> {
    return this.saveMeasurement(measurement);
  }

  public async deleteMeasurement(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      let list = this.getMeasurements();
      const target = list.find((m) => m.id === id);
      list = list.filter((m) => m.id !== id);
      localStorage.setItem(KEYS.BODY_MEASUREMENTS, JSON.stringify(list));

      if (target) {
        const progress = this.getDailyProgress(target.date);
        const remainingForDate = list.find((m) => m.date === target.date);
        progress.weightKg = remainingForDate ? remainingForDate.weightKg : undefined;
        await this.saveDailyProgress(progress);
      }

      if (this.cloudStatus.connected) {
        await this.deleteCloudRecord('BodyMeasurements', id);
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  /**
   * Calculate daily overall completion percentage
   * Rules: Rest days do NOT count as missed workouts.
   */
  public calculateCompletionPercentage(progress: DailyProgress): number {
    const settings = this.getSettings();
    let totalPoints = 0;
    let earnedPoints = 0;

    // 1. Food Logging (1 point)
    totalPoints += 1;
    if (progress.foodLoggingCompleted || progress.caloriesConsumed >= settings.calorieTargetMin * 0.7) {
      earnedPoints += 1;
    }

    // 2. Protein Target (1 point)
    totalPoints += 1;
    if (progress.proteinGrams >= settings.proteinTargetMin) {
      earnedPoints += 1;
    } else if (progress.proteinGrams > 0) {
      earnedPoints += Math.min(progress.proteinGrams / settings.proteinTargetMin, 0.9);
    }

    // 3. Water Intake (1 point)
    totalPoints += 1;
    if (progress.waterLiters >= settings.waterTargetLiters) {
      earnedPoints += 1;
    } else if (progress.waterLiters > 0) {
      earnedPoints += Math.min(progress.waterLiters / settings.waterTargetLiters, 0.9);
    }

    // 4. Workout / Rest Day (1 point)
    // Scheduled rest days automatically award the point so they aren't penalized!
    totalPoints += 1;
    if (progress.restDay || progress.workoutCompleted) {
      earnedPoints += 1;
    }

    // 5. Sleep (1 point)
    totalPoints += 1;
    if (progress.sleepHours >= 7.0) {
      earnedPoints += 1;
    } else if (progress.sleepHours > 0) {
      earnedPoints += Math.min(progress.sleepHours / 8.0, 0.9);
    }

    return Math.min(100, Math.round((earnedPoints / totalPoints) * 100));
  }

  /**
   * Sync all local fitness collections to the signed-in user's Firebase Cloud Firestore space
   */
  public async syncAllToCloud(): Promise<{ success: boolean; message: string }> {
    if (!firebaseDb || !this.activeUid) {
      return {
        success: false,
        message: 'Sign in with your mobile number (OTP) first to sync data to Firebase Firestore.',
      };
    }

    try {
      const uid = this.activeUid;
      const userRef = doc(firebaseDb, 'users', uid);

      await setDoc(
        userRef,
        stripUndefined({
          uid,
          phoneNumber: this.activePhone,
          profile: this.getSettings(),
          updatedAt: new Date().toISOString(),
        }),
        { merge: true }
      );

      const writes: Array<{ col: string; id: string; data: Record<string, unknown> }> = [];

      const pushItems = <T extends { id?: string; date?: string }>(col: string, items: T[]) => {
        for (const item of items) {
          const docId = item.id || item.date;
          if (!docId) continue;
          writes.push({
            col,
            id: String(docId),
            data: stripUndefined(item as unknown as Record<string, unknown>),
          });
        }
      };

      pushItems('DailyProgress', this.getDailyProgressList());
      pushItems('FoodLog', this.getFoodLogs());
      pushItems('MealTemplates', this.getMealTemplates());
      pushItems('WorkoutPlan', this.getWorkoutPlans());
      pushItems('WorkoutLog', this.getWorkoutLogs());
      pushItems('ExerciseLibrary', this.getExerciseLibrary());
      pushItems('BodyMeasurements', this.getMeasurements());
      pushItems('NotificationResponses', this.getNotificationResponses());

      // Commit in Firestore batches of max 400 operations
      const CHUNK_SIZE = 400;
      for (let i = 0; i < writes.length; i += CHUNK_SIZE) {
        const batch = writeBatch(firebaseDb);
        const chunk = writes.slice(i, i + CHUNK_SIZE);
        for (const w of chunk) {
          batch.set(doc(firebaseDb, 'users', uid, w.col, w.id), w.data, { merge: true });
        }
        await batch.commit();
      }

      // Sync cached daily schedules
      const scheduleBatch = writeBatch(firebaseDb);
      let scheduleCount = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(`${KEYS.DAILY_SCHEDULE}_`)) {
          const date = key.replace(`${KEYS.DAILY_SCHEDULE}_`, '');
          const raw = localStorage.getItem(key);
          if (raw) {
            try {
              const items = JSON.parse(raw);
              if (Array.isArray(items)) {
                scheduleBatch.set(
                  doc(firebaseDb, 'users', uid, 'DailySchedule', date),
                  { date, items: stripUndefined(items), updatedAt: new Date().toISOString() },
                  { merge: true }
                );
                scheduleCount++;
              }
            } catch {
              // ignore malformed schedule entry
            }
          }
        }
      }
      if (scheduleCount > 0) {
        await scheduleBatch.commit();
      }

      this.cloudStatus = {
        ...this.cloudStatus,
        configured: true,
        connected: true,
        isDemoMode: false,
        lastSyncTime: new Date().toISOString(),
        errorMessage: undefined,
      };

      return {
        success: true,
        message: `All ${writes.length} records synced to your private Firebase Firestore account!`,
      };
    } catch (err) {
      return { success: false, message: (err as Error).message };
    }
  }

  // --- DAILY SCHEDULE & TIMETABLE (Empty initially until user selects a plan or adds tasks) ---
  public getDailySchedule(date: string): DailyScheduleItem[] {
    const key = `${KEYS.DAILY_SCHEDULE}_${date}`;
    const raw = localStorage.getItem(key);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        // Fall through
      }
    }
    const settings = this.getSettings();
    // Keep timetable empty until a plan is selected!
    if (!settings.activePlan) {
      return [];
    }
    // Generate plan-specific timetable (food intake adapted to the active plan)
    const generated = generateDailyTimetable(date, settings);
    localStorage.setItem(key, JSON.stringify(generated));
    return generated;
  }

  public clearAllDailySchedules(): void {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(`${KEYS.DAILY_SCHEDULE}_`)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => {
      localStorage.removeItem(k);
      if (firebaseDb && this.activeUid) {
        const date = k.replace(`${KEYS.DAILY_SCHEDULE}_`, '');
        deleteDoc(doc(firebaseDb, 'users', this.activeUid, 'DailySchedule', date)).catch(() => {});
      }
    });
  }

  public saveDailySchedule(date: string, items: DailyScheduleItem[]): void {
    const key = `${KEYS.DAILY_SCHEDULE}_${date}`;
    localStorage.setItem(key, JSON.stringify(items));
    if (firebaseDb && this.activeUid) {
      setDoc(
        doc(firebaseDb, 'users', this.activeUid, 'DailySchedule', date),
        { date, items: stripUndefined(items), updatedAt: new Date().toISOString() },
        { merge: true }
      ).catch((e) => console.warn('Firestore schedule sync error:', e));
    }
  }

  public toggleScheduleItem(date: string, itemId: string): DailyScheduleItem[] {
    const items = this.getDailySchedule(date);
    const updated = items.map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    this.saveDailySchedule(date, updated);
    return updated;
  }

  // --- NOTIFICATION RESPONSES (Accepted / Ate Other Food / Skipped) ---
  public getNotificationResponses(date?: string): NotificationResponseEntry[] {
    const raw = localStorage.getItem(KEYS.NOTIFICATION_RESPONSES);
    let all: NotificationResponseEntry[] = [];
    if (raw) {
      try {
        all = JSON.parse(raw);
      } catch {
        all = [];
      }
    }
    const filtered = date ? all.filter((r) => r.date === date) : all;
    return filtered.sort((a, b) => b.respondedAt.localeCompare(a.respondedAt));
  }

  public async saveNotificationResponse(
    entry: NotificationResponseEntry
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const all = this.getNotificationResponses();
      const idx = all.findIndex((r) => r.id === entry.id);
      if (idx >= 0) {
        all[idx] = entry;
      } else {
        all.unshift(entry);
      }
      localStorage.setItem(KEYS.NOTIFICATION_RESPONSES, JSON.stringify(all));
      await this.postCloudRecord('NotificationResponses', entry);
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  public async deleteNotificationResponse(
    id: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const all = this.getNotificationResponses().filter((r) => r.id !== id);
      localStorage.setItem(KEYS.NOTIFICATION_RESPONSES, JSON.stringify(all));
      await this.deleteCloudRecord('NotificationResponses', id);
      return { success: true };
    } catch (err) {
      return { success: false, error: (err as Error).message };
    }
  }

  // --- PLAN HISTORY (Preserves every active/paused/completed/ended plan version) ---
  public getPlanHistory(): PlanHistoryEntry[] {
    const raw = localStorage.getItem(KEYS.PLAN_HISTORY);
    if (!raw) return [];
    try {
      const list = JSON.parse(raw) as PlanHistoryEntry[];
      return list.sort((a, b) => (b.startDate + b.versionId).localeCompare(a.startDate + a.versionId));
    } catch {
      return [];
    }
  }

  public async savePlanHistoryEntry(entry: PlanHistoryEntry): Promise<void> {
    const all = this.getPlanHistory();
    const idx = all.findIndex((p) => p.versionId === entry.versionId);
    if (idx >= 0) {
      all[idx] = entry;
    } else {
      all.unshift(entry);
    }
    localStorage.setItem(KEYS.PLAN_HISTORY, JSON.stringify(all));
    await this.postCloudRecord('PlanHistory', { ...entry, id: entry.versionId });
  }

  // --- CUSTOM MEAL PLANS ---
  public getCustomMealPlans(): CustomMealPlan[] {
    const raw = localStorage.getItem(KEYS.CUSTOM_MEAL_PLANS);
    if (!raw) return [];
    try {
      return JSON.parse(raw) as CustomMealPlan[];
    } catch {
      return [];
    }
  }

  public async saveCustomMealPlan(plan: CustomMealPlan): Promise<void> {
    const all = this.getCustomMealPlans();
    const idx = all.findIndex((p) => p.id === plan.id);
    if (idx >= 0) all[idx] = plan;
    else all.unshift(plan);
    localStorage.setItem(KEYS.CUSTOM_MEAL_PLANS, JSON.stringify(all));
    await this.postCloudRecord('CustomMealPlans', plan);
  }

  public async deleteCustomMealPlan(id: string): Promise<void> {
    const all = this.getCustomMealPlans().filter((p) => p.id !== id);
    localStorage.setItem(KEYS.CUSTOM_MEAL_PLANS, JSON.stringify(all));
    await this.deleteCloudRecord('CustomMealPlans', id);
  }

  // --- DAILY PLAN CHECKLIST ---
  public getPlanChecklist(date: string): PlanChecklistState {
    const defaults: PlanChecklistState = {
      workoutCompleted: false,
      dietFollowed: false,
      proteinTargetReached: false,
      fibreTargetReached: false,
      waterTargetReached: false,
      cardioCompleted: false,
      recoveryCompleted: false,
    };
    const raw = localStorage.getItem(`${KEYS.PLAN_CHECKLIST}_${date}`);
    if (!raw) return defaults;
    try {
      return { ...defaults, ...JSON.parse(raw) };
    } catch {
      return defaults;
    }
  }

  public savePlanChecklist(date: string, state: PlanChecklistState): void {
    localStorage.setItem(`${KEYS.PLAN_CHECKLIST}_${date}`, JSON.stringify(state));
  }

  // --- WATER TIMING SLOTS (Per-day responses synced to Firestore) ---
  public getWaterSlotRecords(date: string): Record<string, WaterSlotRecord> {
    const raw = localStorage.getItem(`${KEYS.WATER_SLOTS}_${date}`);
    if (!raw) return {};
    try {
      return JSON.parse(raw) as Record<string, WaterSlotRecord>;
    } catch {
      return {};
    }
  }

  public saveWaterSlotRecords(date: string, records: Record<string, WaterSlotRecord>): void {
    localStorage.setItem(`${KEYS.WATER_SLOTS}_${date}`, JSON.stringify(records));
    if (firebaseDb && this.activeUid) {
      setDoc(
        doc(firebaseDb, 'users', this.activeUid, 'WaterSlots', date),
        { date, records: stripUndefined(records), updatedAt: new Date().toISOString() },
        { merge: true }
      ).catch((e) => console.warn('Firestore water slots sync error:', e));
    }
  }

  /**
   * Dynamically regenerates workouts, meal templates, targets, and timetable based on selected goal
   * Preserves all user history, logs, and completed workouts!
   */
  public async regeneratePlanForGoal(
    goal: FitnessGoal,
    options: Partial<UserSettings> = {}
  ): Promise<{ success: boolean; message: string }> {
    try {
      const currentSettings = this.getSettings();
      const mergedSettings: UserSettings = {
        ...currentSettings,
        ...options,
        fitnessGoal: goal,
      };

      // Recalculate research-backed targets (ACSM 2026 & ISSN)
      const targetResults = calculateResearchTargets(mergedSettings);
      mergedSettings.calorieTarget = targetResults.calorieTarget;
      mergedSettings.calorieTargetMin = targetResults.calorieTargetMin;
      mergedSettings.calorieTargetMax = targetResults.calorieTargetMax;
      mergedSettings.proteinTarget = targetResults.proteinTarget;
      mergedSettings.proteinTargetMin = targetResults.proteinTargetMin;
      mergedSettings.proteinTargetMax = targetResults.proteinTargetMax;
      if (goal === 'bulking') {
        mergedSettings.goal = 'Muscle Bulking & Progressive Hypertrophy';
      } else if (goal === 'six_pack') {
        mergedSettings.goal = 'Six-pack / Visible Abs & Core Density';
      } else if (goal === 'fat_loss') {
        mergedSettings.goal = 'Fat Loss & Lean Muscle Preservation';
      } else if (goal === 'strength') {
        mergedSettings.goal = 'Maximal Strength & Neuromuscular Power';
      } else {
        mergedSettings.goal = 'General Fitness & Sustainable Longevity';
      }

      await this.saveSettings(mergedSettings);

      // Generate goal-specific meal templates
      const newTemplates = generateGoalMealTemplates(
        goal,
        mergedSettings.dietPreference || 'vegetarian',
        mergedSettings.budgetLevel || 'low'
      );
      localStorage.setItem(KEYS.MEAL_TEMPLATES, JSON.stringify(newTemplates));

      // Regenerate future workout plans without overwriting past logs
      const currentPlans = this.getWorkoutPlans();
      const existingLogs = this.getWorkoutLogs();
      const datesWithCompletedLogs = new Set(existingLogs.map((l) => l.date));

      const updatedPlans = currentPlans.map((plan) => {
        // If this date already has completed logs, PRESERVE historical record!
        if (datesWithCompletedLogs.has(plan.date)) {
          return plan;
        }

        const dayOfWeek = getDayOfWeekName(plan.date);
        const dayNumber = getChallengeDayNumber(plan.date);
        const newDayPlan = generateGoalWorkoutForDay(
          goal,
          mergedSettings.equipment || 'backpack',
          mergedSettings.experienceLevel || 'beginner',
          dayOfWeek,
          dayNumber
        );

        return {
          ...plan,
          workoutType: newDayPlan.workoutType,
          title: newDayPlan.title,
          description: newDayPlan.description,
          targetExercises: newDayPlan.targetExercises,
          isRestDay: newDayPlan.isRestDay,
          goalContext: goal,
          warmupProtocol: newDayPlan.warmupProtocol,
        };
      });

      localStorage.setItem(KEYS.WORKOUT_PLANS, JSON.stringify(updatedPlans));

      // Clear cached future daily schedules so they regenerate with new timetable
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(KEYS.DAILY_SCHEDULE)) {
          const datePart = key.replace(`${KEYS.DAILY_SCHEDULE}_`, '');
          if (!datesWithCompletedLogs.has(datePart)) {
            localStorage.removeItem(key);
          }
        }
      }

      // Sync to cloud if connected
      if (this.cloudStatus.connected) {
        await this.syncAllToCloud();
      }

      return {
        success: true,
        message: `Plan successfully adapted for ${mergedSettings.goal}! Targets: ${targetResults.calorieTarget} kcal, ${targetResults.proteinTarget}g protein.`,
      };
    } catch (err) {
      return { success: false, message: (err as Error).message };
    }
  }

  // --- Private Firebase Firestore Cloud Helpers ---
  private getCollectionName(tab: string): string {
    return (FIRESTORE_COLLECTIONS as readonly string[]).includes(tab) ? tab : 'Settings';
  }

  private async postCloudRecord(tab: string, record: unknown): Promise<void> {
    if (!firebaseDb || !this.activeUid) return;
    try {
      const obj = (record || {}) as Record<string, unknown>;
      const docId = String(obj.id || obj.date || `rec_${Date.now()}`);
      const col = this.getCollectionName(tab);
      await setDoc(
        doc(firebaseDb, 'users', this.activeUid, col, docId),
        stripUndefined(obj),
        { merge: true }
      );
    } catch (e) {
      console.warn('Firebase Firestore sync error (record saved locally):', e);
    }
  }

  private async putCloudRecord(tab: string, record: unknown): Promise<void> {
    await this.postCloudRecord(tab, record);
  }

  private async deleteCloudRecord(tab: string, id: string): Promise<void> {
    if (!firebaseDb || !this.activeUid || !id) return;
    try {
      const col = this.getCollectionName(tab);
      await deleteDoc(doc(firebaseDb, 'users', this.activeUid, col, String(id)));
    } catch (e) {
      console.warn('Firebase Firestore sync error (record deleted locally):', e);
    }
  }
}

export const storageService = new StorageService();
