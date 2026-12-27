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
  // True 8-heads-tall athletic male human proportions (crown y=18 to soles y=385 -> 367px fill range)
  const bodyTop = 18;
  const bodyBottom = 385;
  const maxLiquidHeight = bodyBottom - bodyTop;
  const liquidTopY = bodyBottom - (clamped / 100) * maxLiquidHeight;
  const clipId = `human-bb-clip-${uidSuffix}`;
  const gradId = `water-grad-${uidSuffix}`;
  const glowId = `neon-glow-${uidSuffix}`;
  const skinGradId = `body-shade-${uidSuffix}`;

  const w = size === 'lg' ? 240 : 108;
  const h = size === 'lg' ? 390 : 176;

  // Anatomically proportioned front double-bicep human bodybuilder (midline x=130, viewBox 260x424)
  // Crotch sits at y=205 (~50% height), knees at y=285 (~73%), ankles at y=362 (~94%)
  const humanPath = [
    // Hair crown → viewer's right temple → ear (brow-to-nose height) → jaw junction → neck
    'M130 18 C141 18 147 24 147 35 C150 35 151 42 148 49 C146 55 142 61 140 65',
    'C140 72 142 78 147 81',
    // Right trapezius slope → acromion → fuller rounded deltoid cap
    'C156 81 167 83 176 87',
    // Smooth deltoid-to-bicep peak → inner elbow (antecubital fossa) → forearm flexor belly → wrist
    'C183 84 189 82 195 79 C203 75 211 78 215 86',
    'C212 75 206 64 202 53',
    // Right sculpted clenched fist (angled knuckles + thumb pad) → outer wrist
    'C197 52 192 49 190 44 C189 39 191 34 196 32 C202 30 207 32 209 37 C211 42 210 48 208 53',
    // Outer forearm (brachioradialis) → elbow olecranon → lower triceps → armpit
    'C217 65 224 78 227 94 C228 103 223 111 212 113 C199 115 184 114 172 114',
    // Right latissimus dorsi taper → external oblique → iliac crest / posing trunks hip
    'C172 128 166 143 159 156 C162 165 162 174 160 181 C163 189 166 198 166 207',
    // Right thigh (vastus lateralis sweep) → knee joint → calf (lateral gastrocnemius) → ankle
    'C171 224 172 246 167 265 C165 274 164 282 165 289',
    'C168 302 168 320 164 338 C162 350 162 359 163 365',
    // Right foot angled slightly outward (~15°) → heel → arch → inner ankle (medial malleolus higher)
    'C166 371 175 375 180 378 C184 381 180 385 170 385 C160 385 153 383 150 381',
    'C149 375 150 368 151 360',
    // Inner calf (medial gastrocnemius) → inner knee → inner thigh (VMO + adductors) → pubic symphysis
    'C147 346 145 326 148 310 C149 299 149 289 147 281',
    'C143 266 139 242 136 218 C134 211 132 206 130 205',
    // Mirror viewer's left: inner thigh → knee → calf → inner ankle
    'C128 206 126 211 124 218 C121 242 117 266 113 281',
    'C111 289 111 299 112 310 C115 326 113 346 109 360',
    // Left foot → outer ankle (lateral malleolus lower)
    'C110 368 111 375 110 381 C107 383 100 385 90 385 C80 385 76 381 80 378',
    'C85 375 94 371 97 365',
    // Left outer calf → outer knee → outer thigh (vastus lateralis) → hip
    'C98 359 98 350 96 338 C92 320 92 302 95 289',
    'C96 282 95 274 93 265 C88 246 89 224 94 207',
    // Left posing trunks hip → external oblique → latissimus dorsi → armpit
    'C94 198 97 189 100 181 C98 174 98 165 101 156 C94 143 88 128 88 114',
    // Left triceps → elbow olecranon → outer forearm → outer wrist
    'C76 114 61 115 48 113 C37 111 32 103 33 94 C36 78 43 65 51 53',
    // Left sculpted clenched fist → inner wrist
    'C52 48 51 42 53 37 C55 32 60 30 66 32 C71 34 73 39 72 44 C70 49 65 52 60 53',
    // Left inner forearm → antecubital crease → peaked bicep → fuller deltoid → trapezius → neck → left ear & head
    'C54 64 48 75 45 86 C49 78 57 75 65 79 C71 82 77 84 84 87',
    'C93 83 104 81 113 81 C118 78 120 72 120 65',
    'C118 61 114 55 112 49 C109 42 110 35 113 35 C113 24 119 18 130 18 Z',
  ].join(' ');

  const anatomicalJoints: Array<{
    x: number;
    y: number;
    label?: string;
    labelX?: number;
    labelY?: number;
    anchor?: 'start' | 'end';
  }> = [
    { x: 86, y: 100 },
    { x: 174, y: 100, label: 'Shoulder', labelX: 254, labelY: 132, anchor: 'end' },
    { x: 39, y: 97, label: 'Elbow', labelX: 6, labelY: 74, anchor: 'start' },
    { x: 221, y: 97 },
    { x: 55, y: 53, label: 'Wrist', labelX: 6, labelY: 50, anchor: 'start' },
    { x: 205, y: 53 },
    { x: 103, y: 196, label: 'Hip', labelX: 48, labelY: 196, anchor: 'end' },
    { x: 157, y: 196 },
    { x: 104, y: 286, label: 'Knee', labelX: 48, labelY: 286, anchor: 'end' },
    { x: 156, y: 286 },
    { x: 103, y: 363, label: 'Ankle', labelX: 48, labelY: 363, anchor: 'end' },
    { x: 157, y: 363 },
  ];

  // Subtle ambient glow reacts to hydration level
  const hydrationOpacity = 0.25 + (clamped / 100) * 0.7;

  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 260 424"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="drop-shadow-[0_0_24px_rgba(56,189,248,0.48)]"
      role="img"
      aria-label={`Human bodybuilder hydration tracker at ${Math.round(clamped)}%`}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={humanPath} />
        </clipPath>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.88" />
          <stop offset="28%" stopColor="#38bdf8" stopOpacity="0.84" />
          <stop offset="68%" stopColor="#0284c7" stopOpacity="0.86" />
          <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.92" />
        </linearGradient>
        <linearGradient id={skinGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#0c1929" />
          <stop offset="28%" stopColor="#12263f" />
          <stop offset="50%" stopColor="#173252" />
          <stop offset="72%" stopColor="#12263f" />
          <stop offset="100%" stopColor="#0a1524" />
        </linearGradient>
        <filter id={glowId} x="-25%" y="-25%" width="150%" height="150%">
          <feGaussianBlur stdDeviation="2.1" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <radialGradient id={`aura-${uidSuffix}`} cx="50%" cy="46%" r="50%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.2" />
          <stop offset="65%" stopColor="#0284c7" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Ambient halo & subtle floor shadow beneath planted feet */}
      <ellipse cx="130" cy="198" rx="108" ry="178" fill={`url(#aura-${uidSuffix})`} />
      <ellipse cx="130" cy="388" rx="64" ry="6" fill="rgba(56, 189, 248, 0.24)" />

      {/* Grounded anatomical base figure with subtle bilateral muscle volume shading */}
      <path d={humanPath} fill={`url(#${skinGradId})`} />

      {/* Clipped Liquid Fill + Muscular Shading + Internal Organs */}
      <g clipPath={`url(#${clipId})`}>
        {/* Animated water liquid rising from soles (y=385) up to crown (y=18) */}
        <g
          style={{
            transform: `translateY(${liquidTopY}px)`,
            transition: 'transform 750ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {/* Back translucent cyan wave */}
          <g className="animate-wave-slow">
            <path
              d="M0 3 Q65 -8 130 3 T260 3 T390 3 T520 3 V395 H0 Z"
              fill="rgba(56, 189, 248, 0.38)"
            />
          </g>
          {/* Front bright blue liquid wave */}
          <g className="animate-wave-fast">
            <path
              d="M0 6 Q65 15 130 6 T260 6 T390 6 T520 6 V395 H0 Z"
              fill={`url(#${gradId})`}
            />
          </g>
          {/* Rising hydration bubbles */}
          {clamped > 4 && (
            <>
              <circle cx="114" cy="40" r="3" fill="rgba(240,249,255,0.85)" className="animate-bubble" />
              <circle
                cx="146"
                cy="66"
                r="2.4"
                fill="rgba(224,242,254,0.8)"
                className="animate-bubble"
                style={{ animationDelay: '0.8s' }}
              />
              <circle
                cx="130"
                cy="24"
                r="2"
                fill="rgba(240,249,255,0.8)"
                className="animate-bubble"
                style={{ animationDelay: '1.6s' }}
              />
            </>
          )}
        </g>

        {/* Posing Trunks / Compression Shorts (sheer when Organs view is active so bladder/colon stay crisp) */}
        <path
          d="M96 178 Q130 186 164 178 L167 207 Q152 214 139 216 L130 205 L121 216 Q108 214 93 207 Z"
          fill="rgba(8, 22, 42, 0.52)"
          stroke="#7dd3fc"
          strokeWidth="1.2"
          opacity={showOrgans && size === 'lg' ? 0.36 : 0.78}
        />

        {/* ===== ACCURATE INTERNAL HUMAN ORGANS LAYER ===== */}
        {/* Shown in true anatomical orientation: viewer's LEFT = person's RIGHT, viewer's RIGHT = person's LEFT */}
        {showOrgans && (
          <g opacity={size === 'lg' ? 0.92 : 0.65}>
            {/* Trachea (cartilage rings) & Primary Bronchi */}
            <g stroke="#bae6fd" strokeWidth="1.3" strokeLinecap="round" fill="none" opacity="0.88">
              <path d="M128 70 L128 96 M132 70 L132 96" />
              <line x1="127.5" y1="74" x2="132.5" y2="74" strokeWidth="0.9" />
              <line x1="127.5" y1="78" x2="132.5" y2="78" strokeWidth="0.9" />
              <line x1="127.5" y1="82" x2="132.5" y2="82" strokeWidth="0.9" />
              <line x1="127.5" y1="86" x2="132.5" y2="86" strokeWidth="0.9" />
              <line x1="127.5" y1="90" x2="132.5" y2="90" strokeWidth="0.9" />
              {/* Carina bifurcation into bronchi */}
              <path d="M128 96 Q121 100 116 107" strokeWidth="1.2" />
              <path d="M132 96 Q139 100 144 107" strokeWidth="1.2" />
            </g>

            {/* Right Lung (viewer's LEFT — broader, 3 lobes) */}
            <path
              d="M125 94 C118 91 109 94 105 104 C101 114 100 126 103 134 C108 135 117 133 124 130 C125 120 126 104 125 94 Z"
              fill="rgba(125, 211, 252, 0.34)"
              stroke="#7dd3fc"
              strokeWidth="1.2"
            />
            {/* Right Lung fissures & bronchial twigs */}
            {size === 'lg' && (
              <g stroke="#bae6fd" strokeWidth="0.7" opacity="0.55" fill="none">
                <path d="M104 115 Q114 117 124 115" />
                <path d="M104 128 Q114 122 124 116" />
                <path d="M116 107 L110 112 M116 107 L114 118 M116 107 L120 124" />
              </g>
            )}

            {/* Left Lung (viewer's RIGHT — slightly narrower with cardiac notch, 2 lobes) */}
            <path
              d="M135 94 C142 91 151 94 155 104 C159 114 160 126 157 135 C151 135 144 133 141 130 C143 124 143 116 138 112 C135 108 134 100 135 94 Z"
              fill="rgba(125, 211, 252, 0.34)"
              stroke="#7dd3fc"
              strokeWidth="1.2"
            />
            {size === 'lg' && (
              <g stroke="#bae6fd" strokeWidth="0.7" opacity="0.55" fill="none">
                <path d="M156 112 Q148 122 142 130" />
                <path d="M144 107 L150 112 M144 107 L148 121" />
              </g>
            )}

            {/* Heart (mediastinum, apex pointing down & to viewer's RIGHT = anatomical left) */}
            <g className="animate-heartbeat">
              {/* Superior vena cava & Aortic arch */}
              <path
                d="M127 109 L127 102 M131 107 C131 100 138 100 138 106"
                stroke="#fda4af"
                strokeWidth="1.8"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M130 109 C125 108 122 114 124 121 C126 127 134 131 140 132 C142 126 143 118 140 112 C138 109 134 108 130 109 Z"
                fill="rgba(244, 63, 94, 0.62)"
                stroke="#fda4af"
                strokeWidth="1.2"
              />
              <path d="M128 113 Q133 119 138 127" stroke="#ffe4e6" strokeWidth="0.8" opacity="0.7" fill="none" />
            </g>

            {/* Diaphragm dome (right dome slightly higher over liver) */}
            <path
              d="M101 135 Q116 129 130 135 Q145 131 158 136"
              stroke="#93c5fd"
              strokeWidth="1.2"
              fill="none"
              opacity="0.7"
            />

            {/* Liver (anatomical RIGHT = viewer's LEFT) */}
            <path
              d="M102 138 C111 134 127 135 135 140 C130 146 120 151 112 155 C106 158 101 152 102 138 Z"
              fill="rgba(217, 119, 6, 0.42)"
              stroke="#fcd34d"
              strokeWidth="1.1"
            />
            {/* Gallbladder hint tucked below liver */}
            {size === 'lg' && (
              <ellipse cx="115" cy="153.5" rx="2.6" ry="3.8" fill="rgba(52, 211, 153, 0.55)" stroke="#6ee7b7" strokeWidth="0.8" />
            )}

            {/* Spleen (anatomical LEFT = viewer's RIGHT, lateral to stomach) */}
            {size === 'lg' && (
              <ellipse
                cx="154"
                cy="146"
                rx="3.4"
                ry="6"
                fill="rgba(168, 85, 247, 0.42)"
                stroke="#d8b4fe"
                strokeWidth="0.9"
              />
            )}

            {/* Stomach (J-shaped, anatomical LEFT = viewer's RIGHT) */}
            <path
              d="M133 139 C139 136 149 139 151 147 C152 154 146 161 138 161 C132 161 128 156 127 152 C131 151 136 153 139 151 C141 148 139 143 133 142 Z"
              fill="rgba(251, 146, 60, 0.36)"
              stroke="#fdba74"
              strokeWidth="1.1"
            />

            {/* Retroperitoneal Kidneys (Right slightly LOWER than Left — real human anatomy!) */}
            <g opacity={0.95}>
              {/* Right Kidney (viewer's left) */}
              <path
                d="M113 158 C108 158 107 166 110 171 C113 175 119 173 119 167 C119 162 117 158 113 158 Z"
                fill="rgba(16, 185, 129, 0.5)"
                stroke="#6ee7b7"
                strokeWidth="1.1"
              />
              {/* Left Kidney (viewer's right, slightly higher) */}
              <path
                d="M147 155 C152 155 153 163 150 168 C147 172 141 170 141 164 C141 159 143 155 147 155 Z"
                fill="rgba(16, 185, 129, 0.5)"
                stroke="#6ee7b7"
                strokeWidth="1.1"
              />
              {/* Ureters draining down to Urinary Bladder */}
              <path
                d="M118 167 Q122 181 126 191 M142 164 Q138 180 134 191"
                stroke="#5eead4"
                strokeWidth="0.95"
                fill="none"
                opacity="0.78"
              />
            </g>

            {/* Large Intestine (Colon frame) & Small Intestine coils */}
            {size === 'lg' && (
              <g fill="none">
                <path
                  d="M110 179 L110 166 Q110 160 116 160 Q130 164 144 160 Q150 160 150 166 L150 180 Q150 187 141 188 L135 190"
                  stroke="#f0abfc"
                  strokeWidth="4.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity="0.28"
                />
                <path
                  d="M110 179 L110 166 Q110 160 116 160 Q130 164 144 160 Q150 160 150 166 L150 180 Q150 187 141 188"
                  stroke="#e879f9"
                  strokeWidth="1"
                  strokeDasharray="3 2.2"
                  opacity="0.65"
                />
                {/* Small Intestine coils */}
                <path
                  d="M118 169 Q124 166 130 169 T142 169 Q136 173 130 173 T118 175 Q125 178 132 178 T142 180"
                  stroke="#c4b5fd"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  opacity="0.46"
                />
              </g>
            )}

            {/* Urinary Bladder (brightens clearly with hydration!) */}
            <ellipse
              cx="130"
              cy="195"
              rx="7"
              ry="5.2"
              fill={`rgba(56, 189, 248, ${0.2 + hydrationOpacity * 0.55})`}
              stroke="#7dd3fc"
              strokeWidth="1.2"
            />
          </g>
        )}

        {/* ===== REALISTIC HUMAN ANATOMY & SURFACE LANDMARK LINES ===== */}
        <g stroke="#e0f2fe" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Hairline & sculpted face features (eyes, iris, brows, nose, lips, ears, jaw) */}
          <path d="M115 32 Q123 26 130 28 Q138 26 145 32" strokeWidth="1.5" opacity="0.88" />
          <path d="M113 38 Q112 43 114 47 M147 38 Q148 43 146 47" strokeWidth="0.9" opacity="0.65" />
          {/* Eyebrows */}
          <path d="M118 39 Q123 37.5 127.5 39.5" strokeWidth="1.4" opacity="0.9" />
          <path d="M142 39 Q137 37.5 132.5 39.5" strokeWidth="1.4" opacity="0.9" />
          {/* Almond Eyes + subtle irises */}
          <ellipse cx="122.5" cy="42.5" rx="3.2" ry="1.6" strokeWidth="1" opacity="0.88" />
          <circle cx="122.5" cy="42.5" r="1.1" fill="#e0f2fe" stroke="none" opacity="0.9" />
          <ellipse cx="137.5" cy="42.5" rx="3.2" ry="1.6" strokeWidth="1" opacity="0.88" />
          <circle cx="137.5" cy="42.5" r="1.1" fill="#e0f2fe" stroke="none" opacity="0.9" />
          {/* Nose bridge & alae */}
          <path d="M130 41 L128.5 50 Q130 51.5 131.5 50" strokeWidth="1" opacity="0.8" />
          <path d="M126.5 50 Q128 51 128.5 50.5 M131.5 50.5 Q132 51 133.5 50" strokeWidth="0.8" opacity="0.65" />
          {/* Natural lips */}
          <path d="M125 55.5 Q130 54.2 135 55.5" strokeWidth="1.1" opacity="0.85" />
          <path d="M126.5 57.2 Q130 58.2 133.5 57.2" strokeWidth="0.9" opacity="0.65" />
          {/* Sculpted chin & jawline in front of neck */}
          <path d="M116 52 Q120 62 130 65 Q140 62 144 52" strokeWidth="1.3" opacity="0.85" />

          {/* Neck: Sternocleidomastoid tendons & Adam's apple */}
          <path d="M119 65 Q124 77 128 86 M141 65 Q136 77 132 86" strokeWidth="1.1" opacity="0.65" />
          <path d="M128 74 Q130 76 132 74" strokeWidth="0.9" opacity="0.55" />

          {/* Clavicles (collarbones) & suprasternal notch */}
          <path d="M88 89 Q109 84 127 87.5" strokeWidth="1.6" opacity="0.86" />
          <path d="M172 89 Q151 84 133 87.5" strokeWidth="1.6" opacity="0.86" />
          <path d="M127 87.5 Q130 90 133 87.5" strokeWidth="1.3" opacity="0.8" />

          {/* Deltoid shoulder caps & deltopectoral groove */}
          <path d="M86 87 Q94 98 92 114" strokeWidth="1.4" opacity="0.78" />
          <path d="M174 87 Q166 98 168 114" strokeWidth="1.4" opacity="0.78" />

          {/* Pectoralis Major sculpted chest plates */}
          <path d="M92 111 Q104 128 128.5 123 L128.5 99" strokeWidth="1.9" opacity="0.85" />
          <path d="M168 111 Q156 128 131.5 123 L131.5 99" strokeWidth="1.9" opacity="0.85" />
          {/* Costal arch / xiphoid & sternum */}
          <path d="M101 134 Q117 127 130 129 Q143 127 159 134" strokeWidth="1.1" opacity="0.45" />

          {/* Biceps peak, brachialis, elbow crease & forearm tendons */}
          <path d="M47 92 Q58 84 74 92 M46 104 Q60 110 75 104" strokeWidth="1.2" opacity="0.7" />
          <path d="M213 92 Q202 84 186 92 M214 104 Q200 110 185 104" strokeWidth="1.2" opacity="0.7" />
          {/* Elbow crease & forearm flexor lines */}
          <path d="M45 86 Q40 93 43 101 M215 86 Q220 93 217 101" strokeWidth="1.1" opacity="0.65" />
          <path d="M51 74 L56 59 M209 74 L204 59" strokeWidth="0.9" opacity="0.52" />

          {/* Realistic clenched fists: curled fingers, knuckles & thumb */}
          <path d="M55 36 L65 37 M53 41 L64 41 M54 46 L63 45" strokeWidth="1" opacity="0.78" />
          <path d="M62 43 Q68 42 68 47 Q66 51 60 51" strokeWidth="1.1" opacity="0.82" />
          <path d="M205 36 L195 37 M207 41 L196 41 M206 46 L197 45" strokeWidth="1" opacity="0.78" />
          <path d="M198 43 Q192 42 192 47 Q194 51 200 51" strokeWidth="1.1" opacity="0.82" />

          {/* Subtle Rectus Abdominis (6-pack) + Linea Alba + Navel + Obliques */}
          <line x1="130" y1="127" x2="130" y2="177" strokeWidth="1" opacity="0.38" />
          <path d="M116 138 Q123 141 129 138 Q137 141 144 138" strokeWidth="1.1" opacity="0.48" />
          <path d="M117 151 Q123 154 129 151 Q137 154 143 151" strokeWidth="1.1" opacity="0.48" />
          <path d="M118 164 Q124 167 129 164 Q136 167 142 164" strokeWidth="1.1" opacity="0.48" />
          {/* Umbilicus (navel) */}
          <ellipse cx="130" cy="169" rx="1.6" ry="2.2" strokeWidth="1" opacity="0.75" />
          {/* Serratus anterior digitations */}
          <path d="M94 128 Q100 132 105 130 M96 136 Q102 140 107 138" strokeWidth="1" opacity="0.48" />
          <path d="M166 128 Q160 132 155 130 M164 136 Q158 140 153 138" strokeWidth="1" opacity="0.48" />
          {/* External obliques & Adonis/Apollo inguinal ligaments (ASIS to pubis) */}
          <path d="M101 156 Q106 169 109 180 M159 156 Q154 169 151 180" strokeWidth="1.1" opacity="0.58" />
          <path d="M100 180 Q114 195 127 204 M160 180 Q146 195 133 204" strokeWidth="1.3" opacity="0.72" />

          {/* Posing Trunks Waistband */}
          <path d="M98 180 Q130 188 162 180" strokeWidth="1.8" opacity="0.88" />
          <path d="M97 184 Q130 192 163 184" strokeWidth="1" opacity="0.6" />

          {/* Quadriceps separation: rectus femoris, vastus lateralis & vastus medialis teardrop */}
          <path d="M106 218 Q102 246 105 272 M116 218 Q114 247 110 274" strokeWidth="1.2" opacity="0.72" />
          <path d="M154 218 Q158 246 155 272 M144 218 Q146 247 150 274" strokeWidth="1.2" opacity="0.72" />
          {/* Inner thigh sartorius / adductor contour */}
          <path d="M119 218 Q116 250 112 276 M141 218 Q144 250 148 276" strokeWidth="0.9" opacity="0.48" />

          {/* Anatomically sculpted Knee Joints: Patella (kneecap), quad tendon & patellar ligament */}
          <ellipse cx="104" cy="285" rx="5.2" ry="6.6" fill="rgba(224,242,254,0.12)" strokeWidth="1.3" opacity="0.88" />
          <path d="M104 292 L104 301 M96 286 Q99 283 101 285 M109 285 Q111 283 112 286" strokeWidth="0.95" opacity="0.65" />
          <ellipse cx="156" cy="285" rx="5.2" ry="6.6" fill="rgba(224,242,254,0.12)" strokeWidth="1.3" opacity="0.88" />
          <path d="M156 292 L156 301 M164 286 Q161 283 159 285 M151 285 Q149 283 148 286" strokeWidth="0.95" opacity="0.65" />

          {/* Shin Crest (tibia), Gastrocnemius calves & Ankle Malleoli */}
          <path d="M104 303 Q102 329 103 356 M109 312 Q112 332 108 352" strokeWidth="1.1" opacity="0.62" />
          <path d="M156 303 Q158 329 157 356 M151 312 Q148 332 152 352" strokeWidth="1.1" opacity="0.62" />
          {/* Ankle bones: medial (inner) slightly higher, lateral (outer) slightly lower */}
          <circle cx="109.5" cy="360" r="2.2" strokeWidth="0.9" opacity="0.72" />
          <circle cx="98.5" cy="364" r="2" strokeWidth="0.9" opacity="0.72" />
          <circle cx="150.5" cy="360" r="2.2" strokeWidth="0.9" opacity="0.72" />
          <circle cx="161.5" cy="364" r="2" strokeWidth="0.9" opacity="0.72" />

          {/* Realistic feet toes separation */}
          <path d="M84 381 Q86 384 89 384 M91 381 Q93 384 96 384 M98 380 Q100 383 103 383" strokeWidth="0.85" opacity="0.68" />
          <path d="M176 381 Q174 384 171 384 M169 381 Q167 384 164 384 M162 380 Q160 383 157 383" strokeWidth="0.85" opacity="0.68" />
        </g>
      </g>

      {/* Crisp Outer Human Silhouette Stroke with subtle neon glow */}
      <path
        d={humanPath}
        fill="none"
        stroke="#bae6fd"
        strokeWidth="2.1"
        strokeLinejoin="round"
        filter={`url(#${glowId})`}
      />

      {/* ===== OPTIONAL ANATOMICAL JOINT MARKERS LAYER ===== */}
      {showJoints && (
        <g>
          {anatomicalJoints.map((j, idx) => (
            <g key={idx}>
              <circle
                cx={j.x}
                cy={j.y}
                r={size === 'lg' ? 5.2 : 4}
                fill="rgba(56, 189, 248, 0.2)"
                stroke="#38bdf8"
                strokeWidth="1.2"
              />
              <circle cx={j.x} cy={j.y} r="1.9" fill="#e0f2fe" />
              {size === 'lg' && j.label && j.labelX !== undefined && j.labelY !== undefined && (
                <g>
                  <line
                    x1={j.x + (j.anchor === 'end' && j.labelX > j.x ? 5 : -5)}
                    y1={j.y}
                    x2={j.labelX + (j.anchor === 'end' ? (j.labelX > j.x ? -22 : 4) : 22)}
                    y2={j.labelY}
                    stroke="#38bdf8"
                    strokeWidth="0.9"
                    strokeDasharray="2.5 2.5"
                    opacity="0.78"
                  />
                  <text
                    x={j.labelX}
                    y={j.labelY + 3}
                    textAnchor={j.anchor || 'start'}
                    fill="#e0f2fe"
                    fontSize="9"
                    fontWeight="800"
                  >
                    {j.label}
                  </text>
                </g>
              )}
            </g>
          ))}
        </g>
      )}

      {/* Hydration percentage badge placed cleanly below feet so the entire human body, organs & joints remain 100% unobstructed */}
      {size === 'lg' && (
        <g>
          <rect
            x="92"
            y="394"
            width="76"
            height="24"
            rx="12"
            fill="rgba(5, 12, 24, 0.9)"
            stroke="#38bdf8"
            strokeWidth="1.5"
            filter={`url(#${glowId})`}
          />
          <text
            x="130"
            y="410.5"
            textAnchor="middle"
            fill="#f0f9ff"
            fontSize="13.5"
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
            x: Math.max(8, Math.min(window.innerWidth - 138, parsed.x)),
            y: Math.max(8, Math.min(window.innerHeight - 224, parsed.y)),
          };
        }
      }
    } catch {
      // ignore storage errors
    }
      return {
        x: Math.max(12, window.innerWidth - 172),
        y: Math.max(80, window.innerHeight - (window.innerWidth < 768 ? 290 : 242)),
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
        x: Math.max(8, Math.min(window.innerWidth - 138, prev.x)),
        y: Math.max(8, Math.min(window.innerHeight - 224, prev.y)),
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
      const nextX = Math.max(8, Math.min(window.innerWidth - 138, state.originX + dx));
      const nextY = Math.max(8, Math.min(window.innerHeight - 224, state.originY + dy));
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
