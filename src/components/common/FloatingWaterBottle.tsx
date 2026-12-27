import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  Check,
  Clock,
  Crosshair,
  Droplets,
  HeartPulse,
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
  showOrgans?: boolean;
  showJoints?: boolean;
}

const WaterBottleGraphic: React.FC<BottleSvgProps> = ({
  percent,
  size,
  uidSuffix,
  showOrgans = true,
  showJoints = false,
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
  const hydrationOpacity = 0.28 + (clamped / 100) * 0.68;

  // Anatomically aligned joint markers on exact 329x760 image coords (verified on coord grid)
  const joints: Array<{
    x: number;
    y: number;
    label?: string;
    lx?: number;
    ly?: number;
    anchor?: 'start' | 'end';
  }> = [
    { x: 76, y: 179 },
    { x: 250, y: 179, label: 'Shoulder', lx: 382, ly: 179, anchor: 'start' },
    { x: 49, y: 300, label: 'Elbow', lx: -6, ly: 300, anchor: 'end' },
    { x: 276, y: 300 },
    { x: 53, y: 391, label: 'Wrist', lx: -6, ly: 391, anchor: 'end' },
    { x: 273, y: 391 },
    { x: 125, y: 376, label: 'Hip', lx: -6, ly: 376, anchor: 'end' },
    { x: 201, y: 376 },
    { x: 109, y: 513, label: 'Knee', lx: -6, ly: 513, anchor: 'end' },
    { x: 217, y: 513 },
    { x: 95, y: 684, label: 'Ankle', lx: -6, ly: 684, anchor: 'end' },
    { x: 230, y: 684 },
  ];

  // Keep Wrist and Hip labels clearly separated on left side
  joints[4].ly = 420;
  joints[6].ly = 358;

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
        className={`relative ${isLg && showJoints ? 'mx-14' : ''}`}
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

          {/* Layer 2: Accurate translucent internal organs clipped strictly inside exact body */}
          {showOrgans && (
            <svg
              viewBox="0 0 329 760"
              className="absolute inset-0 w-full h-full pointer-events-none"
              style={{ opacity: isLg ? 0.9 : 0.62 }}
            >
              {/* Trachea (cartilage rings) & Primary Bronchi */}
              <g stroke="#bae6fd" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity="0.88">
                <path d="M160 132 L160 184 M167 132 L167 184" />
                <line x1="159" y1="141" x2="168" y2="141" strokeWidth="1.5" />
                <line x1="159" y1="150" x2="168" y2="150" strokeWidth="1.5" />
                <line x1="159" y1="159" x2="168" y2="159" strokeWidth="1.5" />
                <line x1="159" y1="168" x2="168" y2="168" strokeWidth="1.5" />
                <line x1="159" y1="177" x2="168" y2="177" strokeWidth="1.5" />
                <path d="M160 184 Q146 191 137 204" strokeWidth="2" />
                <path d="M167 184 Q181 191 190 204" strokeWidth="2" />
              </g>

              {/* Right Lung (viewer's LEFT — broader, 3 lobes) */}
              <path
                d="M156 177 C141 171 121 177 112 195 C104 214 103 232 108 245 C120 247 138 243 154 238 C156 221 158 194 156 177 Z"
                fill="rgba(125, 211, 252, 0.34)"
                stroke="#7dd3fc"
                strokeWidth="2"
              />
              {isLg && (
                <g stroke="#bae6fd" strokeWidth="1.1" opacity="0.55" fill="none">
                  <path d="M110 214 Q132 217 154 214" />
                  <path d="M110 236 Q132 226 154 215" />
                </g>
              )}

              {/* Left Lung (viewer's RIGHT — slightly narrower with cardiac notch, 2 lobes) */}
              <path
                d="M171 177 C186 171 206 177 215 195 C223 214 224 232 218 246 C206 247 194 244 188 238 C191 227 191 213 180 206 C173 199 170 187 171 177 Z"
                fill="rgba(125, 211, 252, 0.34)"
                stroke="#7dd3fc"
                strokeWidth="2"
              />
              {isLg && (
                <path
                  d="M216 208 Q201 225 190 238"
                  stroke="#bae6fd"
                  strokeWidth="1.1"
                  opacity="0.55"
                  fill="none"
                />
              )}

              {/* Heart (mediastinum, apex pointing down & to viewer's RIGHT = anatomical left) */}
              <g className="animate-heartbeat">
                <path
                  d="M160 198 L160 186 M168 196 C168 183 182 183 182 195"
                  stroke="#fda4af"
                  strokeWidth="3"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M165 198 C155 197 149 208 154 220 C158 231 173 238 185 240 C189 230 191 215 184 205 C180 199 172 197 165 198 Z"
                  fill="rgba(244, 63, 94, 0.64)"
                  stroke="#fda4af"
                  strokeWidth="2"
                />
                <path d="M162 206 Q172 217 181 230" stroke="#ffe4e6" strokeWidth="1.4" opacity="0.7" fill="none" />
              </g>

              {/* Diaphragm dome */}
              <path
                d="M107 248 Q135 239 163 249 Q191 241 219 250"
                stroke="#93c5fd"
                strokeWidth="2"
                fill="none"
                opacity="0.72"
              />

              {/* Liver (anatomical RIGHT = viewer's LEFT) */}
              <path
                d="M106 254 C126 247 156 249 172 257 C163 269 144 278 127 286 C115 291 104 281 106 254 Z"
                fill="rgba(217, 119, 6, 0.44)"
                stroke="#fcd34d"
                strokeWidth="1.8"
              />
              {isLg && (
                <ellipse
                  cx="132"
                  cy="285"
                  rx="4.8"
                  ry="7"
                  fill="rgba(52, 211, 153, 0.58)"
                  stroke="#6ee7b7"
                  strokeWidth="1.4"
                />
              )}

              {/* Spleen (anatomical LEFT = viewer's RIGHT) */}
              {isLg && (
                <ellipse
                  cx="213"
                  cy="269"
                  rx="6.2"
                  ry="11"
                  fill="rgba(168, 85, 247, 0.45)"
                  stroke="#d8b4fe"
                  strokeWidth="1.5"
                />
              )}

              {/* Stomach (J-shaped, anatomical LEFT = viewer's RIGHT) */}
              <path
                d="M167 256 C181 251 201 257 205 273 C207 287 195 299 179 299 C168 299 160 290 158 282 C166 280 175 284 181 279 C185 274 181 264 167 262 Z"
                fill="rgba(251, 146, 60, 0.38)"
                stroke="#fdba74"
                strokeWidth="1.8"
              />

              {/* Kidneys (Right slightly LOWER than Left — real human anatomy) + Ureters */}
              <g opacity={0.95}>
                <path
                  d="M132 298 C122 298 120 314 126 323 C132 331 143 327 143 316 C143 306 139 298 132 298 Z"
                  fill="rgba(16, 185, 129, 0.52)"
                  stroke="#6ee7b7"
                  strokeWidth="1.8"
                />
                <path
                  d="M195 291 C205 291 207 307 201 316 C195 324 184 320 184 309 C184 299 188 291 195 291 Z"
                  fill="rgba(16, 185, 129, 0.52)"
                  stroke="#6ee7b7"
                  strokeWidth="1.8"
                />
                <path
                  d="M141 316 Q149 344 156 367 M186 309 Q178 340 170 367"
                  stroke="#5eead4"
                  strokeWidth="1.6"
                  fill="none"
                  opacity="0.82"
                />
              </g>

              {/* Colon & Small Intestine coils */}
              {isLg && (
                <g fill="none">
                  <path
                    d="M122 342 L122 315 Q122 304 134 304 Q163 311 192 304 Q205 304 205 315 L205 344 Q205 358 188 360 L176 363"
                    stroke="#f0abfc"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.28"
                  />
                  <path
                    d="M122 342 L122 315 Q122 304 134 304 Q163 311 192 304 Q205 304 205 315 L205 344 Q205 358 188 360"
                    stroke="#e879f9"
                    strokeWidth="1.8"
                    strokeDasharray="6 4"
                    opacity="0.68"
                  />
                  <path
                    d="M138 323 Q150 317 163 323 T188 323 Q176 331 163 331 T138 335 Q152 341 166 341 T188 345"
                    stroke="#c4b5fd"
                    strokeWidth="4.4"
                    strokeLinecap="round"
                    opacity="0.48"
                  />
                </g>
              )}

              {/* Urinary Bladder (brightens clearly as hydration rises) */}
              <ellipse
                cx="163"
                cy="374"
                rx="13"
                ry="10"
                fill={`rgba(56, 189, 248, ${0.22 + hydrationOpacity * 0.56})`}
                stroke="#7dd3fc"
                strokeWidth="2"
              />
            </svg>
          )}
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

        {/* Layer 4: Optional anatomical joint markers & non-overlapping labels */}
        {showJoints && (
          <svg
            viewBox="0 0 329 760"
            className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
          >
            {joints.map((j, idx) => (
              <g key={idx}>
                <circle
                  cx={j.x}
                  cy={j.y}
                  r={isLg ? 10 : 8}
                  fill="rgba(56, 189, 248, 0.22)"
                  stroke="#38bdf8"
                  strokeWidth="2.2"
                />
                <circle cx={j.x} cy={j.y} r={isLg ? 3.8 : 3} fill="#e0f2fe" />
                {isLg && j.label && j.lx !== undefined && j.ly !== undefined && (
                  <g>
                    <line
                      x1={j.x + (j.anchor === 'start' ? 11 : -11)}
                      y1={j.y}
                      x2={j.anchor === 'start' ? j.lx - 6 : j.lx + 6}
                      y2={j.ly}
                      stroke="#38bdf8"
                      strokeWidth="1.8"
                      strokeDasharray="4 4"
                      opacity="0.82"
                    />
                    <text
                      x={j.lx}
                      y={j.ly + 6}
                      textAnchor={j.anchor || 'start'}
                      fill="#e0f2fe"
                      fontSize="18"
                      fontWeight="800"
                    >
                      {j.label}
                    </text>
                  </g>
                )}
              </g>
            ))}
          </svg>
        )}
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
  const [showOrgans, setShowOrgans] = useState(true);
  const [showJoints, setShowJoints] = useState(false);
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
              {/* Hero Bodybuilder Anatomy + Live Stats */}
              <div className="p-4 rounded-2xl bg-charcoal-950/75 border border-cyan-800/40 flex flex-col sm:flex-row items-center gap-5">
                <div className="flex-shrink-0 flex flex-col items-center gap-2.5">
                  <WaterBottleGraphic
                    percent={fillPercent}
                    size="lg"
                    uidSuffix="modal"
                    showOrgans={showOrgans}
                    showJoints={showJoints}
                  />
                  {/* Interactive Anatomy Overlays Toggle */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowOrgans((v) => !v)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 border transition ${
                        showOrgans
                          ? 'bg-rose-500/20 border-rose-400/60 text-rose-200'
                          : 'bg-charcoal-900 border-charcoal-750 text-slate-400 hover:text-white'
                      }`}
                    >
                      <HeartPulse className="w-3 h-3" />
                      <span>Organs</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowJoints((v) => !v)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold flex items-center gap-1 border transition ${
                        showJoints
                          ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                          : 'bg-charcoal-900 border-charcoal-750 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Crosshair className="w-3 h-3" />
                      <span>Joints</span>
                    </button>
                  </div>
                  {showOrgans && (
                    <div className="flex flex-wrap justify-center gap-x-2.5 gap-y-1 max-w-[230px] text-[9px] text-slate-400">
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
                        Heart
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-300" />
                        Lungs
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                        Liver
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-300" />
                        Stomach
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        Kidneys
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                        Bladder
                      </span>
                    </div>
                  )}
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
