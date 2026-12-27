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
  // Neon bodybuilder silhouette spans y=20 (hair crown) down to y=236 (feet) -> 216px fill range
  const bodyTop = 20;
  const bodyBottom = 236;
  const maxLiquidHeight = bodyBottom - bodyTop;
  const liquidTopY = bodyBottom - (clamped / 100) * maxLiquidHeight;
  const clipId = `neon-bb-clip-${uidSuffix}`;
  const gradId = `water-grad-${uidSuffix}`;
  const glowId = `neon-glow-${uidSuffix}`;

  const w = size === 'lg' ? 210 : 108;
  const h = size === 'lg' ? 248 : 128;

  // Original bold double-bicep bodybuilder silhouette inspired by electric-blue neon line art (viewBox 220x250)
  const bbPath = [
    // Stylized hair crown → right side head → ear → strong chiseled jaw
    'M110 20 C118 19 124 23 125 30 C127 32 128 36 125 40 C124 46 121 53 117 58',
    // Thick right neck & trap slope → right rounded deltoid shoulder
    'L119 63 C128 65 136 68 143 66 C152 63 160 66 164 73',
    // Wide flared right arm out to elbow → arched forearm up to inward-turned clenched fist
    'L172 64 C174 52 170 40 162 34 C159 29 151 28 146 32 C142 36 143 43 149 46',
    'C152 46 155 44 157 42 C161 48 163 55 162 63',
    // Right outer arm elbow sweep back along lower triceps & peaked bicep to armpit
    'C172 64 181 74 181 86 C177 93 163 97 148 93 C144 96 140 100 137 104',
    // Wide sweeping right latissimus dorsi tapering sharply into tight waist
    'C140 112 136 122 129 130 C127 136 126 143 127 148',
    // Right posing trunks flare → wide powerful quad sweep → knee → sculpted calf → planted foot
    'L134 160 C141 174 142 190 136 202 L139 216 C140 223 143 228 148 232',
    'C151 236 145 239 138 237 C132 235 129 229 127 222 C123 213 120 205 117 194',
    'C115 184 114 176 112 169 L110 166',
    // Mirror left leg, calf, knee, quad sweep & left posing trunks
    'L108 169 C106 176 105 184 103 194 C100 205 97 213 93 222',
    'C91 229 88 235 82 237 C75 239 69 236 72 232 C77 228 80 223 81 216',
    'L84 202 C78 190 79 174 86 160 L93 148',
    // Left tight waist → wide flaring latissimus dorsi → armpit
    'C94 143 93 136 91 130 C84 122 80 112 83 104 C80 100 76 96 72 93',
    // Wide flared left arm out to elbow → arched forearm up to inward-turned clenched fist
    'C57 97 43 93 39 86 C39 74 48 64 58 63 C57 55 59 48 63 42',
    'C65 44 68 46 71 46 C77 43 78 36 74 32 C69 28 61 29 58 34',
    'C50 40 46 52 48 64 L56 73 C60 66 68 63 77 66 C84 68 92 65 101 63',
    // Left neck & jaw → ear → hair spike crown
    'L103 58 C99 53 96 46 95 40 C92 36 93 32 95 30 C96 23 102 19 110 20 Z',
  ].join(' ');

  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 220 250"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="drop-shadow-[0_0_22px_rgba(56,189,248,0.55)]"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={bbPath} />
        </clipPath>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.95" />
          <stop offset="32%" stopColor="#38bdf8" stopOpacity="0.96" />
          <stop offset="72%" stopColor="#0284c7" stopOpacity="0.97" />
          <stop offset="100%" stopColor="#1d4ed8" stopOpacity="0.98" />
        </linearGradient>
        <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="2.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id={`aura-${uidSuffix}`} cx="50%" cy="48%" r="48%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Ambient electric blue aura */}
      <ellipse cx="110" cy="128" rx="92" ry="104" fill={`url(#aura-${uidSuffix})`} />

      {/* Outer subtle neon lightning arcs near waist/lats (visible when hydrated) */}
      {clamped >= 25 && (
        <g stroke="#7dd3fc" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.72" filter={`url(#${glowId})`}>
          <path d="M74 114 L64 123 L69 128 L57 139 L61 143 L49 154" />
          <path d="M146 114 L156 123 L151 128 L161 139 L157 144 L167 153" />
        </g>
      )}

      {/* Dark body base fill */}
      <path d={bbPath} fill="rgba(5, 10, 18, 0.9)" />

      {/* Clipped Animated Water Liquid filling feet → head */}
      <g clipPath={`url(#${clipId})`}>
        <g
          style={{
            transform: `translateY(${liquidTopY}px)`,
            transition: 'transform 750ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Back electric cyan wave */}
          <g className="animate-wave-slow">
            <path
              d="M0 4 Q55 -9 110 4 T220 4 T330 4 T440 4 V255 H0 Z"
              fill="rgba(56, 189, 248, 0.45)"
            />
          </g>
          {/* Front bold blue-white liquid wave */}
          <g className="animate-wave-fast">
            <path
              d="M0 7 Q55 18 110 7 T220 7 T330 7 T440 7 V255 H0 Z"
              fill={`url(#${gradId})`}
            />
          </g>
          {/* Rising bubbles inside the water */}
          {clamped > 5 && (
            <>
              <circle cx="88" cy="44" r="3.4" fill="rgba(240,249,255,0.9)" className="animate-bubble" />
              <circle
                cx="124"
                cy="64"
                r="2.8"
                fill="rgba(224,242,254,0.85)"
                className="animate-bubble"
                style={{ animationDelay: '0.7s' }}
              />
              <circle
                cx="106"
                cy="30"
                r="2.4"
                fill="rgba(240,249,255,0.8)"
                className="animate-bubble"
                style={{ animationDelay: '1.5s' }}
              />
            </>
          )}
        </g>

        {/* Crisp electric white-blue anatomical line art (always sharp above liquid!) */}
        <g stroke="#e0f2fe" strokeLinecap="round" strokeLinejoin="round" opacity="0.9">
          {/* Hair & intense brow/eyes/nose */}
          <path d="M97 30 Q105 24 114 27 Q120 25 123 30" strokeWidth="1.8" />
          <path d="M101 38 L107 40 M119 38 L113 40" strokeWidth="1.8" />
          <path d="M108 42 L107 48 L112 49" strokeWidth="1.3" />
          <path d="M104 53 Q110 55 116 53" strokeWidth="1.3" />

          {/* Traps & Collarbones */}
          <path d="M91 71 Q101 66 110 73 Q119 66 129 71" strokeWidth="1.7" />
          <path d="M101 58 Q103 65 107 69 M119 58 Q117 65 113 69" strokeWidth="1.4" />

          {/* Deep sculpted Pectoral Chest Plates */}
          <path d="M80 82 Q92 97 109 88" strokeWidth="2.3" />
          <path d="M140 82 Q128 97 111 88" strokeWidth="2.3" />
          <line x1="110" y1="76" x2="110" y2="128" strokeWidth="1.6" opacity="0.7" />

          {/* Serratus / Rib arcs */}
          <path d="M87 99 Q93 102 98 100 M91 107 Q96 109 100 107" strokeWidth="1.4" opacity="0.8" />
          <path d="M133 99 Q127 102 122 100 M129 107 Q124 109 120 107" strokeWidth="1.4" opacity="0.8" />

          {/* 6-Pack Abs & Oblique V-taper */}
          <path d="M99 102 Q105 106 109 102 Q115 106 121 102" strokeWidth="1.7" />
          <path d="M100 113 Q105 117 109 113 Q115 117 120 113" strokeWidth="1.7" />
          <path d="M101 124 Q105 127 109 124 Q115 127 119 124" strokeWidth="1.6" />
          <path d="M91 112 Q95 124 98 134" strokeWidth="1.4" opacity="0.75" />
          <path d="M129 112 Q125 124 122 134" strokeWidth="1.4" opacity="0.75" />

          {/* Peaked Bicep & Forearm muscle cuts */}
          <path d="M55 77 Q66 70 76 78" strokeWidth="1.8" />
          <path d="M51 86 Q61 91 71 86" strokeWidth="1.4" opacity="0.8" />
          <path d="M165 77 Q154 70 144 78" strokeWidth="1.8" />
          <path d="M169 86 Q159 91 149 86" strokeWidth="1.4" opacity="0.8" />

          {/* Fists knuckle lines */}
          <path d="M62 35 L69 39 M158 35 L151 39" strokeWidth="1.4" />

          {/* Athletic Posing Trunks waistband + emblem */}
          <path d="M92 142 Q110 148 128 142" strokeWidth="2.4" />
          <path d="M91 148 Q110 154 129 148" strokeWidth="1.9" />
          <ellipse cx="110" cy="148" rx="6" ry="3.2" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.4" />
          <path d="M88 158 Q101 164 110 166 Q119 164 132 158" strokeWidth="1.7" />

          {/* Quad lightning-like vein / muscle separation lines */}
          <path d="M92 164 L96 177 L91 186 L96 196" stroke="#7dd3fc" strokeWidth="1.5" opacity="0.85" />
          <path d="M128 164 L124 177 L129 186 L124 196" stroke="#7dd3fc" strokeWidth="1.5" opacity="0.85" />
        </g>
      </g>

      {/* Glowing bold blue-white outer neon outline */}
      <path
        d={bbPath}
        fill="none"
        stroke="#e0f2fe"
        strokeWidth="2.6"
        strokeLinejoin="round"
        filter={`url(#${glowId})`}
      />

      {/* Center percentage badge inside large hero bodybuilder */}
      {size === 'lg' && (
        <g>
          <rect
            x="80"
            y="108"
            width="60"
            height="26"
            rx="13"
            fill="rgba(5, 10, 18, 0.84)"
            stroke="#7dd3fc"
            strokeWidth="1.6"
            filter={`url(#${glowId})`}
          />
          <text
            x="110"
            y="126"
            textAnchor="middle"
            fill="#f0f9ff"
            fontSize="15"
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
