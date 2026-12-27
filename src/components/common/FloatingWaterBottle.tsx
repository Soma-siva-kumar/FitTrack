import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  Clock,
  Droplets,
  Plus,
  SkipForward,
  Trash2,
  X,
  RotateCcw,
} from 'lucide-react';
import { useFitness } from '../../context/FitnessContext';
import { storageService } from '../../services/storageService';
import { WaterPlanConfig, WaterSlotRecord, WaterSlotResponse } from '../../types';
import { getCurrentISTMinutes, parseScheduleTimeToMinutes } from '../../utils/scheduleUtils';
import { getCurrentISTDate } from '../../utils/dateUtils';

const DEFAULT_WATER_TIMINGS = [
  '07:00',
  '09:00',
  '11:00',
  '13:00',
  '15:00',
  '17:00',
  '19:00',
  '21:00',
];

function format12Hour(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = mStr || '00';
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${period}`;
}

interface BottleSvgProps {
  percent: number;
  size: 'sm' | 'lg';
  uidSuffix: string;
}

const WaterBottleGraphic: React.FC<BottleSvgProps> = ({
  percent,
  size,
  uidSuffix,
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  // Exact cropped neon silhouette dimensions: 329 x 760 (body spans y=2.36% to y=97.64%)
  const bodyTopPct = 2.36;
  const bodyBottomPct = 97.64;
  const liquidTopPct = bodyBottomPct - (clamped / 100) * (bodyBottomPct - bodyTopPct);
  const liquidTopPx = (liquidTopPct / 100) * 760;

  const gradId = `water-grad-${uidSuffix}`;
  const isLg = size === 'lg';
  const bodyW = isLg ? 168 : 80;
  const bodyH = isLg ? 388 : 185;


  const maskStyle: React.CSSProperties = {
    maskImage: 'url(/images/water-body-mask.png)',
    WebkitMaskImage: 'url(/images/water-body-mask.png)',
    maskSize: '100% 100%',
    WebkitMaskSize: '100% 100%',
    maskRepeat: 'no-repeat',
    WebkitMaskRepeat: 'no-repeat',
  };

  return (
    <div className="flex flex-col items-center gap-2 select-none">
      <div
        className="relative"
        style={{ width: bodyW, height: bodyH }}
        role="img"
        aria-label={`Human hydration tracker at ${Math.round(clamped)}%`}
      >
        {/* Subtle ambient cyan radial glow behind exact neon figure */}
        <div
          className="absolute inset-0 pointer-events-none rounded-full blur-2xl opacity-35"
          style={{
            background:
              'radial-gradient(ellipse 65% 75% at 50% 48%, rgba(56,189,248,0.5), rgba(2,132,199,0.12) 60%, transparent 80%)',
          }}
        />

        {/* Layer 1: Exact pixel-masked dark silhouette base + animated rising cyan liquid */}
        <div className="absolute inset-0 overflow-hidden" style={maskStyle}>
          <div className="absolute inset-0 bg-[#050d1a]/95" />
          <svg
            viewBox="0 0 329 760"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.92" />
                <stop offset="22%" stopColor="#38bdf8" stopOpacity="0.88" />
                <stop offset="65%" stopColor="#0284c7" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.95" />
              </linearGradient>
            </defs>
            <g
              style={{
                transform: `translateY(${liquidTopPx}px)`,
                transition: 'transform 750ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              {/* Back translucent cyan wave */}
              <g className="animate-wave-slow">
                <path
                  d="M0 4 Q82 -14 164.5 4 T329 4 T493.5 4 T658 4 V770 H0 Z"
                  fill="rgba(56, 189, 248, 0.44)"
                />
              </g>
              {/* Front vivid blue liquid wave */}
              <g className="animate-wave-fast">
                <path
                  d="M0 9 Q82 26 164.5 9 T329 9 T493.5 9 T658 9 V770 H0 Z"
                  fill={`url(#${gradId})`}
                />
              </g>
              {/* Rising hydration bubbles */}
              {clamped > 4 && (
                <>
                  <circle cx="132" cy="60" r="5" fill="rgba(240,249,255,0.85)" className="animate-bubble" />
                  <circle
                    cx="196"
                    cy="92"
                    r="4"
                    fill="rgba(224,242,254,0.8)"
                    className="animate-bubble"
                    style={{ animationDelay: '0.8s' }}
                  />
                  <circle
                    cx="164"
                    cy="34"
                    r="3.2"
                    fill="rgba(240,249,255,0.8)"
                    className="animate-bubble"
                    style={{ animationDelay: '1.6s' }}
                  />
                </>
              )}
            </g>
          </svg>

        </div>

        {/* Layer 3: EXACT user-uploaded neon human body outline (transparent RGBA, watermark removed) */}
        <img
          src="/images/water-body-neon.png"
          alt=""
          draggable={false}
          className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
          style={{
            filter: 'drop-shadow(0 0 8px rgba(56,189,248,0.45))',
          }}
        />

      </div>

      {/* Unobstructed hydration badge directly below feet in modal view */}
      {isLg && (
        <span className="px-4 py-1 rounded-full bg-charcoal-950/90 border border-cyan-400/70 shadow-glow-cyan text-sm font-mono font-black text-cyan-100">
          {Math.round(clamped)}% Hydrated
        </span>
      )}
    </div>
  );
};

export const FloatingWaterBottle: React.FC = () => {
  const {
    settings,
    updateSettings,
    selectedDate,
    dailyProgress,
    saveCheckin,
    recordNotificationResponse,
    showToast,
  } = useFitness();

  const [panelOpen, setPanelOpen] = useState(false);
  const [newTime, setNewTime] = useState('10:00');
  const [slotRecords, setSlotRecords] = useState<Record<string, WaterSlotRecord>>(() =>
    storageService.getWaterSlotRecords(selectedDate)
  );
  const [nowTick, setNowTick] = useState(0);
  const [activeAlertTime, setActiveAlertTime] = useState<string | null>(null);
  const notifiedTimesRef = useRef<Set<string>>(new Set());

  // Draggable position state (persisted in localStorage, clamped to viewport)
  const POS_STORAGE_KEY = 'ft82_water_bottle_pos';
  const [bottlePos, setBottlePos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 24, y: 24 };
    try {
      const saved = localStorage.getItem(POS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { x?: number; y?: number };
        if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
          return {
            x: Math.max(8, Math.min(window.innerWidth - 144, parsed.x)),
            y: Math.max(8, Math.min(window.innerHeight - 246, parsed.y)),
          };
        }
      }
    } catch {
      // ignore storage errors
    }
      return {
        x: Math.max(12, window.innerWidth - 172),
        y: Math.max(80, window.innerHeight - (window.innerWidth < 768 ? 310 : 262)),
      };
  });
  const [isDragging, setIsDragging] = useState(false);
  const dragStateRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  // Keep bottle inside viewport if window is resized or rotated
  useEffect(() => {
    const clampToViewport = () => {
      setBottlePos((prev) => ({
        x: Math.max(8, Math.min(window.innerWidth - 144, prev.x)),
        y: Math.max(8, Math.min(window.innerHeight - 246, prev.y)),
      }));
    };
    window.addEventListener('resize', clampToViewport);
    return () => window.removeEventListener('resize', clampToViewport);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    // Only drag on primary button / touch
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: bottlePos.x,
      originY: bottlePos.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    const dx = e.clientX - state.startClientX;
    const dy = e.clientY - state.startClientY;
    if (!state.moved && Math.hypot(dx, dy) > 6) {
      state.moved = true;
      setIsDragging(true);
    }
    if (state.moved) {
      const nextX = Math.max(8, Math.min(window.innerWidth - 144, state.originX + dx));
      const nextY = Math.max(8, Math.min(window.innerHeight - 246, state.originY + dy));
      setBottlePos({ x: nextX, y: nextY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const state = dragStateRef.current;
    if (!state || state.pointerId !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
    const wasDrag = state.moved;
    dragStateRef.current = null;
    setIsDragging(false);

    if (wasDrag) {
      try {
        localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(bottlePos));
      } catch {
        // ignore storage errors
      }
    } else {
      setPanelOpen(true);
    }
  };

  const config: WaterPlanConfig = useMemo(() => {
    const saved = settings.waterPlanConfig;
    return {
      dailyTargetLiters: saved?.dailyTargetLiters || settings.waterTargetLiters || 2.5,
      notificationsEnabled: saved?.notificationsEnabled ?? true,
      timings:
        saved?.timings && saved.timings.length > 0
          ? [...saved.timings].sort()
          : DEFAULT_WATER_TIMINGS,
    };
  }, [settings.waterPlanConfig, settings.waterTargetLiters]);

  const [targetInput, setTargetInput] = useState(String(config.dailyTargetLiters));

  useEffect(() => {
    setTargetInput(String(config.dailyTargetLiters));
  }, [config.dailyTargetLiters]);

  useEffect(() => {
    setSlotRecords(storageService.getWaterSlotRecords(selectedDate));
  }, [selectedDate]);

  // Refresh clock every 30s to fire timely in-app water notifications
  useEffect(() => {
    const id = window.setInterval(() => setNowTick((t) => t + 1), 30_000);
    return () => window.clearInterval(id);
  }, []);

  const perSlotMl = useMemo(() => {
    const totalMl = Math.max(250, Math.round(config.dailyTargetLiters * 1000));
    const count = Math.max(1, config.timings.length);
    return Math.round(totalMl / count / 10) * 10;
  }, [config.dailyTargetLiters, config.timings.length]);

  const drankFromSlotsMl = useMemo(() => {
    return config.timings.reduce((sum, time) => {
      const rec = slotRecords[time];
      if (rec?.status === 'drank') {
        return sum + (rec.amountMl || perSlotMl);
      }
      return sum;
    }, 0);
  }, [config.timings, slotRecords, perSlotMl]);

  // Bottle fill combines responded slot ml and any manual water logged on DailyProgress
  const effectiveConsumedMl = Math.max(
    drankFromSlotsMl,
    Math.round((dailyProgress.waterLiters || 0) * 1000)
  );
  const targetMl = Math.max(250, Math.round(config.dailyTargetLiters * 1000));
  const fillPercent = Math.min(100, Math.round((effectiveConsumedMl / targetMl) * 100));
  const consumedLiters = (effectiveConsumedMl / 1000).toFixed(2);
  const remainingMl = Math.max(0, targetMl - effectiveConsumedMl);

  const todayIST = getCurrentISTDate();
  const isToday = selectedDate === todayIST;
  const nowMinutes = useMemo(() => getCurrentISTMinutes(new Date()), [nowTick]);

  // Determine the currently due / overdue slot for visual alert
  const dueSlot = useMemo(() => {
    if (!isToday) return null;
    for (const t of config.timings) {
      const rec = slotRecords[t];
      if (rec?.status === 'drank' || rec?.status === 'skipped') continue;
      const mins = parseScheduleTimeToMinutes(t);
      if (nowMinutes >= mins - 5 && nowMinutes <= mins + 45) {
        return t;
      }
    }
    return null;
  }, [isToday, config.timings, slotRecords, nowMinutes]);

  // Trigger timed in-app + browser notification when a slot becomes due
  useEffect(() => {
    if (!config.notificationsEnabled || !dueSlot || !isToday) return;
    const key = `${todayIST}-${dueSlot}`;
    if (notifiedTimesRef.current.has(key)) return;
    notifiedTimesRef.current.add(key);
    setActiveAlertTime(dueSlot);

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('FitTrack Water Reminder', {
          body: `It’s ${format12Hour(dueSlot)} — drink ${perSlotMl} ml of water!`,
          icon: '/favicon.svg',
        });
      } catch {
        // Mobile browsers handle via Service Worker / in-app banner
      }
    }
  }, [config.notificationsEnabled, dueSlot, isToday, todayIST, perSlotMl]);

  const saveConfig = async (next: WaterPlanConfig) => {
    await updateSettings({
      ...settings,
      waterTargetLiters: next.dailyTargetLiters,
      waterPlanConfig: next,
    });
  };

  const handleToggleNotifications = async () => {
    const turningOn = !config.notificationsEnabled;
    if (turningOn && typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission().catch(() => {});
    }
    await saveConfig({ ...config, notificationsEnabled: turningOn });
    showToast(
      turningOn ? 'Water reminders turned ON!' : 'Water reminders turned OFF.',
      turningOn ? 'success' : 'info'
    );
  };

  const handleSaveTarget = async () => {
    const val = Number(targetInput);
    if (!val || val < 0.5 || val > 10) {
      showToast('Enter a daily water target between 0.5L and 10L.', 'error');
      return;
    }
    const rounded = Math.round(val * 10) / 10;
    await saveConfig({ ...config, dailyTargetLiters: rounded });
    showToast(`Daily water goal updated to ${rounded} L!`, 'success');
  };

  const handleAddTiming = async () => {
    if (!/^\d{2}:\d{2}$/.test(newTime)) return;
    if (config.timings.includes(newTime)) {
      showToast(`${format12Hour(newTime)} is already added.`, 'info');
      return;
    }
    const updated = [...config.timings, newTime].sort();
    await saveConfig({ ...config, timings: updated });
    showToast(`Added ${format12Hour(newTime)} water reminder.`, 'success');
  };

  const handleRemoveTiming = async (time: string) => {
    const updated = config.timings.filter((t) => t !== time);
    await saveConfig({ ...config, timings: updated });
  };

  const handlePreset = async (times: string[]) => {
    await saveConfig({ ...config, timings: times });
    showToast(`Applied ${times.length} water reminder slots!`, 'success');
  };

  const respondToSlot = async (time: string, status: WaterSlotResponse) => {
    const updatedRecords: Record<string, WaterSlotRecord> = {
      ...slotRecords,
      [time]: {
        time,
        amountMl: perSlotMl,
        status,
        respondedAt: new Date().toISOString(),
      },
    };
    setSlotRecords(updatedRecords);
    storageService.saveWaterSlotRecords(selectedDate, updatedRecords);

    // Recalculate total drank liters from all slots marked "drank"
    const newTotalDrankMl = Object.values(updatedRecords).reduce(
      (sum, rec) => sum + (rec.status === 'drank' ? rec.amountMl : 0),
      0
    );
    await saveCheckin({
      waterLiters: Math.round((newTotalDrankMl / 1000) * 100) / 100,
    });

    if (status === 'drank' || status === 'skipped') {
      await recordNotificationResponse({
        date: selectedDate,
        scheduledTime: format12Hour(time),
        title: `Water Intake (${perSlotMl} ml)`,
        category: 'hydration',
        response: status === 'drank' ? 'accepted' : 'skipped',
        notes: status === 'drank' ? `Drank ${perSlotMl} ml on schedule` : 'Skipped water slot',
      });
    }

    if (activeAlertTime === time) {
      setActiveAlertTime(null);
    }
  };

  return (
    <>
      {/* Timed In-App Water Notification Banner (positioned near the dragged bottle) */}
      {activeAlertTime && config.notificationsEnabled && (
        <div
          style={{
            left: Math.max(
              12,
              Math.min(
                (typeof window !== 'undefined' ? window.innerWidth : 1200) - 300,
                bottlePos.x - 180
              )
            ),
            top:
              bottlePos.y > 140
                ? bottlePos.y - 122
                : Math.min(
                    (typeof window !== 'undefined' ? window.innerHeight : 800) - 130,
                    bottlePos.y + 128
                  ),
          }}
          className="fixed z-50 w-72 rounded-2xl bg-charcoal-900/95 backdrop-blur-xl border border-cyan-500/60 shadow-glow-cyan p-3.5 space-y-2.5 animate-modal-in"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-cyan-500/20 flex items-center justify-center">
                <Droplets className="w-4 h-4 text-cyan-400 animate-pulse" />
              </div>
              <div>
                <div className="text-xs font-extrabold text-white">Water Time!</div>
                <div className="text-[11px] text-cyan-300 font-mono">
                  {format12Hour(activeAlertTime)} • {perSlotMl} ml
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveAlertTime(null)}
              className="text-slate-400 hover:text-white p-1"
              aria-label="Dismiss water reminder"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => respondToSlot(activeAlertTime, 'drank')}
              className="flex-1 py-1.5 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-charcoal-950 text-xs font-black flex items-center justify-center gap-1 transition"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Drank {perSlotMl}ml</span>
            </button>
            <button
              type="button"
              onClick={() => respondToSlot(activeAlertTime, 'skipped')}
              className="py-1.5 px-3 rounded-xl bg-charcoal-850 hover:bg-charcoal-800 border border-charcoal-750 text-slate-300 text-xs font-semibold transition"
            >
              Skip
            </button>
          </div>
        </div>
      )}

      {/* Draggable Floating Animated Water Bottle Trigger */}
      <button
        type="button"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          left: `${bottlePos.x}px`,
          top: `${bottlePos.y}px`,
          touchAction: 'none',
        }}
        aria-label="Drag or click to open water intake tracker"
        title="Drag anywhere • Click to open water tracker"
        className={`fixed z-40 group flex flex-col items-center focus:outline-none select-none ${
          isDragging ? 'cursor-grabbing scale-105' : 'cursor-grab'
        }`}
      >
        {dueSlot && !activeAlertTime && config.notificationsEnabled && (
          <span className="mb-1 px-2.5 py-0.5 rounded-full bg-cyan-500 text-charcoal-950 text-[10px] font-black shadow-glow-cyan animate-bounce whitespace-nowrap pointer-events-none">
            Drink {perSlotMl}ml!
          </span>
        )}
        <div
          className={`relative p-3 rounded-3xl bg-gradient-to-b from-charcoal-900/90 to-charcoal-950/95 backdrop-blur-xl border ${
            dueSlot
              ? 'border-cyan-400 shadow-glow-cyan'
              : 'border-cyan-500/45 group-hover:border-cyan-300'
          } ${isDragging ? 'shadow-glow-cyan' : 'animate-bottle-bob group-hover:scale-105'} transition-all pointer-events-none flex flex-col items-center gap-1`}
        >
          <WaterBottleGraphic percent={fillPercent} size="sm" uidSuffix="fab" />
          <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-[11px] font-mono font-extrabold text-cyan-200 whitespace-nowrap">
            {consumedLiters}L / {config.dailyTargetLiters}L • {fillPercent}%
          </span>
        </div>
      </button>

      {/* Mini Water Page / Modal */}
      {panelOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setPanelOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-charcoal-900/95 backdrop-blur-xl border border-cyan-500/45 shadow-2xl overflow-hidden animate-modal-in"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-charcoal-800 bg-gradient-to-r from-cyan-950/55 via-charcoal-900 to-charcoal-900 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center">
                  <Droplets className="w-5 h-5 text-cyan-400" />
                </div>
                <div>
                  <h2 className="text-base font-black text-white">Daily Water Tracker</h2>
                  <p className="text-[11px] text-slate-400">
                    Set daily goal, timings & alerts — bottle fills from your responses
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPanelOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-charcoal-800"
                aria-label="Close water tracker"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-5 overflow-y-auto space-y-5 flex-1">
              {/* Hero Hydration Figure + Live Stats */}
              <div className="p-4 rounded-2xl bg-charcoal-950/75 border border-cyan-800/40 flex flex-col sm:flex-row items-center gap-5">
                <div className="flex-shrink-0 flex flex-col items-center">
                  <WaterBottleGraphic
                    percent={fillPercent}
                    size="lg"
                    uidSuffix="modal"
                  />
                </div>

                <div className="flex-1 space-y-3 w-full">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-xl bg-charcoal-900 border border-charcoal-800">
                      <div className="text-sm font-black text-cyan-300 font-mono">
                        {effectiveConsumedMl} ml
                      </div>
                      <div className="text-[10px] text-slate-400">Drank</div>
                    </div>
                    <div className="p-2 rounded-xl bg-charcoal-900 border border-charcoal-800">
                      <div className="text-sm font-black text-white font-mono">
                        {targetMl} ml
                      </div>
                      <div className="text-[10px] text-slate-400">Daily Goal</div>
                    </div>
                    <div className="p-2 rounded-xl bg-charcoal-900 border border-charcoal-800">
                      <div className="text-sm font-black text-amber-300 font-mono">
                        {remainingMl} ml
                      </div>
                      <div className="text-[10px] text-slate-400">Left</div>
                    </div>
                  </div>

                  {/* Daily Water Goal Input */}
                  <div className="flex items-center gap-2 text-xs">
                    <label className="text-slate-300 font-semibold whitespace-nowrap">
                      Total / Day (L):
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      min="0.5"
                      max="10"
                      value={targetInput}
                      onChange={(e) => setTargetInput(e.target.value)}
                      className="w-24 bg-charcoal-850 border border-charcoal-750 rounded-lg px-2.5 py-1.5 text-white font-mono font-bold"
                    />
                    <button
                      type="button"
                      onClick={handleSaveTarget}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-charcoal-950 font-bold transition"
                    >
                      Save
                    </button>
                  </div>

                  {/* Water Notifications Switch */}
                  <div className="flex items-center justify-between gap-3 pt-1 border-t border-charcoal-800">
                    <div className="flex items-center gap-2 text-xs">
                      {config.notificationsEnabled ? (
                        <Bell className="w-4 h-4 text-cyan-400" />
                      ) : (
                        <BellOff className="w-4 h-4 text-slate-500" />
                      )}
                      <span className="font-semibold text-slate-200">
                        Water Notifications: {config.notificationsEnabled ? 'ON' : 'OFF'}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={config.notificationsEnabled}
                      onClick={handleToggleNotifications}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                        config.notificationsEnabled ? 'bg-cyan-500' : 'bg-charcoal-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                          config.notificationsEnabled ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              {/* Timings Editor */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-cyan-400" />
                    Water Reminder Timings ({perSlotMl} ml each)
                  </span>
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() =>
                        handlePreset(['07:30', '10:00', '12:30', '15:00', '17:30', '20:00'])
                      }
                      className="px-2 py-0.5 rounded bg-charcoal-850 hover:bg-charcoal-800 border border-charcoal-750 text-slate-300"
                    >
                      6 slots
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePreset(DEFAULT_WATER_TIMINGS)}
                      className="px-2 py-0.5 rounded bg-charcoal-850 hover:bg-charcoal-800 border border-charcoal-750 text-cyan-300"
                    >
                      8 slots (2h)
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <input
                    type="time"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="bg-charcoal-850 border border-charcoal-750 rounded-lg px-3 py-1.5 text-white font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleAddTiming}
                    className="px-3 py-1.5 rounded-lg btn-ghost-glass font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Add Timing</span>
                  </button>
                </div>
              </div>

              {/* Interactive Slots List */}
              <div className="space-y-2">
                {config.timings.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400 bg-charcoal-950/60 rounded-xl border border-charcoal-800">
                    Add at least one reminder time above to start filling your water bottle.
                  </div>
                ) : (
                  config.timings.map((time) => {
                    const rec = slotRecords[time];
                    const status: WaterSlotResponse = rec?.status || 'pending';
                    const mins = parseScheduleTimeToMinutes(time);
                    const isDue = isToday && status === 'pending' && nowMinutes >= mins - 5 && nowMinutes <= mins + 45;
                    const isMissed = isToday && status === 'pending' && nowMinutes > mins + 45;

                    return (
                      <div
                        key={time}
                        className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs transition ${
                          status === 'drank'
                            ? 'bg-cyan-950/35 border-cyan-600/60'
                            : status === 'skipped'
                            ? 'bg-charcoal-900/60 border-charcoal-800 opacity-70'
                            : isDue
                            ? 'bg-cyan-950/25 border-cyan-400/80 shadow-glow-cyan'
                            : isMissed
                            ? 'bg-rose-950/25 border-rose-700/60'
                            : 'bg-charcoal-900 border-charcoal-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono font-bold text-white">
                            {format12Hour(time)}
                          </span>
                          <span className="text-[11px] font-mono text-cyan-300">
                            {rec?.amountMl || perSlotMl} ml
                          </span>
                          {status === 'drank' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-700/60 font-bold">
                              DRANK
                            </span>
                          )}
                          {status === 'skipped' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-charcoal-800 text-slate-400 font-bold">
                              SKIPPED
                            </span>
                          )}
                          {isDue && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500 text-charcoal-950 font-black animate-pulse">
                              DUE NOW
                            </span>
                          )}
                          {isMissed && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-700/60 font-bold">
                              MISSED
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {status === 'pending' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => respondToSlot(time, 'drank')}
                                className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-charcoal-950 text-[11px] font-black flex items-center gap-1 transition"
                              >
                                <Check className="w-3 h-3" />
                                <span>Drank</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => respondToSlot(time, 'skipped')}
                                className="px-2 py-1 rounded-lg bg-charcoal-850 hover:bg-charcoal-800 border border-charcoal-750 text-slate-300 text-[11px] flex items-center gap-1 transition"
                              >
                                <SkipForward className="w-3 h-3" />
                                <span>Skip</span>
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => respondToSlot(time, 'pending')}
                              className="px-2 py-1 rounded-lg bg-charcoal-850 hover:bg-charcoal-800 border border-charcoal-750 text-slate-300 text-[11px] flex items-center gap-1 transition"
                              title="Undo response"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>Undo</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleRemoveTiming(time)}
                            className="p-1 text-slate-500 hover:text-rose-400 transition"
                            title="Remove timing slot"
                            aria-label={`Remove ${time}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
