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

const WaterBottleGraphic: React.FC<BottleSvgProps> = ({ percent, size, uidSuffix }) => {
  const clamped = Math.max(0, Math.min(100, percent));
  // Bodybuilder silhouette spans y=14 (crown of head) down to y=208 (feet) -> 194px fill range
  const bodyTop = 14;
  const bodyBottom = 208;
  const maxLiquidHeight = bodyBottom - bodyTop;
  const liquidTopY = bodyBottom - (clamped / 100) * maxLiquidHeight;
  const clipId = `bodybuilder-clip-${uidSuffix}`;
  const gradId = `water-grad-${uidSuffix}`;

  const w = size === 'lg' ? 186 : 96;
  const h = size === 'lg' ? 228 : 118;

  // Classic Front Double-Bicep Bodybuilder Silhouette (centered at x=90, viewBox 180x220)
  const bodybuilderPath = [
    // Head crown → right cheek → strong jawline
    'M90 14 C101 14 107 22 107 32 C107 40 103 47 98 50',
    // Thick neck & sloped trapezius muscle
    'L100 56 C106 58 113 60 119 63',
    // Right rounded deltoid cap → triceps sweep to elbow
    'C129 61 139 65 144 73 L152 67',
    // Right forearm flexing straight up into clenched fist
    'C159 59 164 47 163 36 C163 29 157 25 151 27 C146 29 144 34 146 39',
    'C144 46 141 51 137 54',
    // Inner right forearm down → dramatic peaked bicep mound → armpit
    'C134 49 128 48 122 54 C118 57 115 61 112 63',
    'C116 69 120 77 120 84',
    // Right wide flaring latissimus dorsi tapering sharply into tight waist
    'C124 85 123 94 118 102 C113 111 109 119 107 126',
    // Right hip & athletic shorts flare → outer quad sweep
    'L114 139 C120 152 121 168 115 180 L117 196 C117 204 111 208 103 208',
    'C98 208 96 205 97 200 L99 182 C96 172 95 160 93 152 L90 144',
    // Mirror left leg & shorts
    'L87 152 C85 160 84 172 81 182 L83 200 C84 205 82 208 77 208',
    'C69 208 63 204 63 196 L65 180 C59 168 60 152 66 139 L73 126',
    // Left tight waist flaring out to wide latissimus dorsi
    'C71 119 67 111 62 102 C57 94 56 85 60 84',
    // Left armpit → dramatic peaked bicep → raised forearm & fist
    'C60 77 64 69 68 63 C65 61 62 57 58 54 C52 48 46 49 43 54',
    'C39 51 36 46 34 39 C36 34 34 29 29 27 C23 25 17 29 17 36',
    'C16 47 21 59 28 67 L36 73 C41 65 51 61 61 63',
    // Left trapezius → thick neck → jaw → crown
    'C67 60 74 58 80 56 L82 50 C77 47 73 40 73 32 C73 22 79 14 90 14 Z',
  ].join(' ');

  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 180 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="drop-shadow-[0_12px_28px_rgba(6,182,212,0.5)]"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={bodybuilderPath} />
        </clipPath>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#67e8f9" stopOpacity="0.96" />
          <stop offset="45%" stopColor="#06b6d4" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#0284c7" stopOpacity="0.98" />
        </linearGradient>
        <radialGradient id={`aura-${uidSuffix}`} cx="50%" cy="48%" r="48%">
          <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Subtle energy aura behind bodybuilder */}
      <ellipse cx="90" cy="112" rx="76" ry="90" fill={`url(#aura-${uidSuffix})`} />

      {/* Outer translucent bodybuilder shell */}
      <path
        d={bodybuilderPath}
        fill="rgba(12, 18, 28, 0.82)"
        stroke="rgba(103, 232, 249, 0.9)"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />

      {/* Clipped Animated Water Liquid filling feet → head */}
      <g clipPath={`url(#${clipId})`}>
        <g
          style={{
            transform: `translateY(${liquidTopY}px)`,
            transition: 'transform 750ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Back wave */}
          <g className="animate-wave-slow">
            <path
              d="M0 4 Q45 -8 90 4 T180 4 T270 4 T360 4 V225 H0 Z"
              fill="rgba(34, 211, 238, 0.45)"
            />
          </g>
          {/* Front wave */}
          <g className="animate-wave-fast">
            <path
              d="M0 7 Q45 16 90 7 T180 7 T270 7 T360 7 V225 H0 Z"
              fill={`url(#${gradId})`}
            />
          </g>
          {/* Rising bubbles inside liquid */}
          {clamped > 5 && (
            <>
              <circle cx="72" cy="40" r="3.2" fill="rgba(224,242,254,0.85)" className="animate-bubble" />
              <circle
                cx="98"
                cy="58"
                r="2.6"
                fill="rgba(224,242,254,0.75)"
                className="animate-bubble"
                style={{ animationDelay: '0.8s' }}
              />
              <circle
                cx="86"
                cy="32"
                r="2.2"
                fill="rgba(224,242,254,0.7)"
                className="animate-bubble"
                style={{ animationDelay: '1.6s' }}
              />
            </>
          )}
        </g>

        {/* Sculpted Bodybuilder Anatomy Lines (crisp even when fully hydrated!) */}
        {/* Sweatband / athletic hair line */}
        <path d="M73 25 Q90 21 107 25" stroke="rgba(16,185,129,0.8)" strokeWidth="3" />
        {/* Clavicle & Traps */}
        <path d="M72 64 Q90 70 108 64" stroke="rgba(224,242,254,0.34)" strokeWidth="1.6" strokeLinecap="round" />
        {/* Left & Right Pectoral Plates */}
        <path
          d="M65 78 Q77 88 89 81 Q103 88 115 78"
          stroke="rgba(224,242,254,0.5)"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <line x1="90" y1="68" x2="90" y2="128" stroke="rgba(224,242,254,0.32)" strokeWidth="1.6" />
        {/* 6-Pack Rectus Abdominis Grid */}
        <path d="M78 96 Q90 99 102 96" stroke="rgba(224,242,254,0.36)" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M79 106 Q90 109 101 106" stroke="rgba(224,242,254,0.36)" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M80 116 Q90 119 100 116" stroke="rgba(224,242,254,0.36)" strokeWidth="1.5" strokeLinecap="round" />
        {/* Obliques & V-Taper Iliac lines */}
        <path d="M68 100 Q73 113 78 126" stroke="rgba(224,242,254,0.28)" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M112 100 Q107 113 102 126" stroke="rgba(224,242,254,0.28)" strokeWidth="1.4" strokeLinecap="round" />
        {/* Bicep separation curves */}
        <path d="M40 58 Q48 64 56 61" stroke="rgba(224,242,254,0.34)" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M140 58 Q132 64 124 61" stroke="rgba(224,242,254,0.34)" strokeWidth="1.5" strokeLinecap="round" />
        {/* Shorts waistband */}
        <path d="M69 130 Q90 135 111 130" stroke="rgba(16,185,129,0.55)" strokeWidth="2.4" strokeLinecap="round" />
        {/* Quad teardrop definition lines */}
        <path d="M74 152 Q78 164 76 176" stroke="rgba(224,242,254,0.28)" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M106 152 Q102 164 104 176" stroke="rgba(224,242,254,0.28)" strokeWidth="1.4" strokeLinecap="round" />
      </g>

      {/* Center percentage badge inside large hero bodybuilder */}
      {size === 'lg' && (
        <g>
          <rect
            x="64"
            y="95"
            width="52"
            height="24"
            rx="12"
            fill="rgba(8, 11, 16, 0.72)"
            stroke="rgba(103, 232, 249, 0.6)"
            strokeWidth="1.4"
          />
          <text
            x="90"
            y="112"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="14"
            fontWeight="900"
          >
            {Math.round(clamped)}%
          </text>
        </g>
      )}
    </svg>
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
            x: Math.max(8, Math.min(window.innerWidth - 110, parsed.x)),
            y: Math.max(8, Math.min(window.innerHeight - 135, parsed.y)),
          };
        }
      }
    } catch {
      // ignore storage errors
    }
      return {
        x: Math.max(12, window.innerWidth - 168),
        y: Math.max(80, window.innerHeight - (window.innerWidth < 768 ? 250 : 205)),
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
        x: Math.max(8, Math.min(window.innerWidth - 106, prev.x)),
        y: Math.max(8, Math.min(window.innerHeight - 130, prev.y)),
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
      const nextX = Math.max(8, Math.min(window.innerWidth - 106, state.originX + dx));
      const nextY = Math.max(8, Math.min(window.innerHeight - 130, state.originY + dy));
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
              {/* Hero Bottle + Live Stats */}
              <div className="p-4 rounded-2xl bg-charcoal-950/70 border border-cyan-800/40 flex flex-col sm:flex-row items-center gap-5">
                <div className="flex-shrink-0">
                  <WaterBottleGraphic percent={fillPercent} size="lg" uidSuffix="modal" />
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
