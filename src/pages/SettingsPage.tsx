import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFitness } from '../context/FitnessContext';
import { FoodItem, WorkoutLogEntry, BodyMeasurementEntry } from '../types';
import { exportToCSV } from '../services/excelExportService';
import {
  Settings,
  Download,
  Cloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  FileText,
  User,
  ArrowRight,
} from 'lucide-react';
import { CloudSetupModal } from '../components/settings/CloudSetupModal';
import { NotificationSettingsCard } from '../components/settings/NotificationSettingsCard';

export const SettingsPage: React.FC = () => {
  const {
    exportDataToExcel,
    allFoodLogs,
    allWorkoutLogs,
    measurements,
    cloudStatus,
    refreshCloudStatus,
  } = useFitness();

  const [cloudModalOpen, setCloudModalOpen] = useState(false);
  const [isTestingCloud, setIsTestingCloud] = useState(false);

  const handleTestCloud = async () => {
    setIsTestingCloud(true);
    await refreshCloudStatus();
    setIsTestingCloud(false);
  };

  return (
    <div className="space-y-6 pb-16 max-w-4xl mx-auto">
      {/* Top Banner */}
      <div className="card-elevated p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-emerald-400" />
            <h2 className="text-xl font-bold text-white">Notifications & Settings</h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage phone alerts, reminder schedule, cloud connection, and CSV backups
          </p>
        </div>

        <Link
          to="/profile"
          className="px-4 py-2 rounded-xl btn-ghost-glass text-xs font-semibold flex items-center gap-1.5"
        >
          <User className="w-3.5 h-3.5 text-emerald-400" />
          <span>Edit Profile & Targets</span>
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>

      {/* Mobile Login & Push Notifications Card */}
      <NotificationSettingsCard />

      {/* Cloud Sync Status Card */}
      <div className="card-base p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cloud className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">Cloud Data Sync</h3>
          </div>
          <span
            className={`text-xs px-2.5 py-1 rounded-full font-bold flex items-center gap-1.5 border ${
              cloudStatus.connected
                ? 'bg-emerald-950/70 text-emerald-300 border-emerald-800'
                : 'bg-amber-950/70 text-amber-300 border-amber-800'
            }`}
          >
            {cloudStatus.connected ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5" />
            )}
            <span>{cloudStatus.connected ? 'Auto-Sync Active' : 'Local Storage Mode'}</span>
          </span>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          {cloudStatus.connected
            ? 'Your workouts, meals, weight logs, plans, profile, and alert responses are backed up automatically whenever you save or reconnect.'
            : 'FitTrack is currently saving data in your browser Local Storage. Sign in with mobile OTP to enable automatic private cloud backup across devices.'}
        </p>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            onClick={() => setCloudModalOpen(true)}
            className="px-4 py-2 rounded-xl btn-ghost-glass text-xs font-semibold"
          >
            View Cloud Setup Guide
          </button>

          <button
            onClick={handleTestCloud}
            disabled={isTestingCloud}
            className="px-4 py-2 rounded-xl btn-ghost-glass text-xs font-semibold flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isTestingCloud ? 'animate-spin' : ''}`} />
            <span>{isTestingCloud ? 'Checking...' : 'Check Connection'}</span>
          </button>
        </div>
      </div>

      {/* Backups (Single Excel + CSV Exports) */}
      <div className="card-base p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-charcoal-800 pb-3">
          <Download className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold text-white">Excel & CSV Backups</h3>
        </div>

        <p className="text-xs text-slate-300">
          Download your full 10-tab Excel workbook (including <code className="font-mono text-emerald-300">NotificationResponses</code> & <code className="font-mono text-emerald-300">TimetableLog</code>) or individual CSV files.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          <button
            onClick={exportDataToExcel}
            className="p-3 rounded-xl btn-primary text-xs flex items-center justify-center gap-2"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Full .XLSX (10 Tabs)</span>
          </button>

          <button
            onClick={() =>
              exportToCSV(
                allFoodLogs.map((f: FoodItem) => ({
                  Date: f.date,
                  Meal: f.mealType,
                  Food: f.foodName,
                  Qty: `${f.quantity} ${f.unit}`,
                  Calories: f.calories,
                  Protein: f.protein,
                })),
                'FitTrack_Food_Logs.csv'
              )
            }
            className="p-3 rounded-xl btn-ghost-glass text-xs font-medium flex items-center justify-center gap-2"
          >
            <FileText className="w-4 h-4 text-amber-400" />
            <span>Food Logs (CSV)</span>
          </button>

          <button
            onClick={() =>
              exportToCSV(
                allWorkoutLogs.map((w: WorkoutLogEntry) => ({
                  Date: w.date,
                  Exercise: w.exerciseName,
                  Set: w.setNumber,
                  Reps: w.actualRepsOrDuration,
                  BackpackKg: w.weightKg,
                  Completed: w.completed ? 'YES' : 'NO',
                })),
                'FitTrack_Workouts.csv'
              )
            }
            className="p-3 rounded-xl btn-ghost-glass text-xs font-medium flex items-center justify-center gap-2"
          >
            <FileText className="w-4 h-4 text-cyan-400" />
            <span>Workouts (CSV)</span>
          </button>

          <button
            onClick={() =>
              exportToCSV(
                measurements.map((m: BodyMeasurementEntry) => ({
                  Date: m.date,
                  WeightKg: m.weightKg,
                  WaistCm: m.waistCm || '',
                  Notes: m.performanceNotes || '',
                })),
                'FitTrack_Measurements.csv'
              )
            }
            className="p-3 rounded-xl btn-ghost-glass text-xs font-medium flex items-center justify-center gap-2"
          >
            <FileText className="w-4 h-4 text-purple-400" />
            <span>Measurements (CSV)</span>
          </button>
        </div>
      </div>

      {/* Cloud Setup Modal */}
      <CloudSetupModal
        isOpen={cloudModalOpen}
        onClose={() => setCloudModalOpen(false)}
      />
    </div>
  );
};
