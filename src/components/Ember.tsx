import React, { useId, useState, useRef, useEffect } from 'react';
// Ported from the Emberly study app (src/components/Ember.tsx). Keep the art in sync with it.
// Accessories (the closet) aren't in this app yet, so Ember wears nothing unless told to.
export type AccessoryId = 'glasses' | 'scarf' | 'headphones' | 'cap' | 'crown';
const useEmberLook = (): AccessoryId[] => [];
const STREAK_AT_RISK_HOUR = 18;

/**
 * Ember, Emberly's streak mascot. She grows and changes mood with the
 * study streak, and never scolds: at worst she looks a little worried.
 */
export type EmberMood = 'dormant' | 'at-risk' | 'kindling' | 'warm' | 'blazing' | 'white-hot';

/** Matches the flame temperature stages (white-hot from 6 days). */
export function emberMood(streak: number, activeToday: boolean, hour: number = new Date().getHours()): EmberMood {
  if (streak <= 0) return 'dormant';
  // Not studied yet today: only worried from the evening on
  if (!activeToday && hour >= STREAK_AT_RISK_HOUR) return 'at-risk';
  if (streak >= 6) return 'white-hot';
  if (streak >= 5) return 'blazing';
  if (streak >= 3) return 'warm';
  return 'kindling';
}

export const EMBER_MOOD_LABEL: Record<EmberMood, string> = {
  dormant: 'Ember is waiting to be lit',
  'at-risk': 'Ember looks a little worried',
  kindling: 'Ember is just lit',
  warm: 'Ember is happy',
  blazing: 'Ember is blazing',
  'white-hot': 'Ember is white-hot',
};

const EMBER_CHEERS = [
  '🔥 Woo! Sizzle!',
  '✨ Keep burning bright!',
  '⭐ You got this!',
  '💖 Ember purrs warmly!',
  '🌟 Focus power activated!',
  '🎯 Today is your day!',
  '🚀 Incandescent energy!',
  '🎉 High-velocity study mode!'
];

/** Gentle rising major arpeggio chime when tapping Ember */
function playEmberChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.05);
      gain.gain.setValueAtTime(0.035, now + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.05 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.05);
      osc.stop(now + idx * 0.05 + 0.3);
    });
  } catch {
    // ignore audio block or restriction
  }
}

const BODY = 'M100 18 C 118 58, 168 88, 166 148 C 164 200, 134 230, 100 230 C 66 230, 36 200, 34 148 C 32 104, 62 96, 72 58 C 80 84, 88 90, 92 70 C 95 55, 96 38, 100 18 Z';
const CORE = 'M100 98 C 110 122, 138 140, 136 172 C 134 202, 118 214, 100 214 C 82 214, 66 202, 64 172 C 63 150, 80 142, 86 122 C 90 134, 95 134, 97 124 C 98 116, 99 108, 100 98 Z';
const INK = '#2A1A12';

/** Mixes a hex color toward black (amount < 0) or white (amount > 0), for the clay shading */
function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(c => Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount));
  return `#${ch.map(c => c.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Lighter effects for devices that ask for them or would struggle: Reduce motion, data saver,
 * or a low-powered device. There Ember keeps the clay look, without the lighting filter, tilt or hover glow.
 */
export const LITE_EFFECTS: boolean = (() => {
  if (typeof window === 'undefined') return true;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    || !!nav.connection?.saveData
    || (!!nav.deviceMemory && nav.deviceMemory <= 2)
    || (!!nav.hardwareConcurrency && nav.hardwareConcurrency <= 2);
})();

const LOOK: Record<EmberMood, {
  outer: [string, string]; inner: [string, string]; scale: number;
  eyes: 'happy' | 'sleepy' | 'joy' | 'star' | 'worried';
  cheeks: boolean; sparkles: boolean; brows: boolean;
}> = {
  dormant: { outer: ['#B8603F', '#D9906A'], inner: ['#E9B892', '#F6DCC4'], scale: 0.65, eyes: 'sleepy', cheeks: false, sparkles: false, brows: false },
  'at-risk': { outer: ['#E0703A', '#F2A65A'], inner: ['#F7C98B', '#FCE7C8'], scale: 0.72, eyes: 'worried', cheeks: true, sparkles: false, brows: true },
  kindling: { outer: ['#D9482B', '#F07A3C'], inner: ['#F7A35C', '#FBD3A0'], scale: 0.78, eyes: 'happy', cheeks: true, sparkles: false, brows: false },
  warm: { outer: ['#FF6A2B', '#FFB020'], inner: ['#FFD166', '#FFF3C4'], scale: 0.90, eyes: 'happy', cheeks: true, sparkles: false, brows: false },
  blazing: { outer: ['#FF7A00', '#FFD23F'], inner: ['#FFE98A', '#FFFFFF'], scale: 1.02, eyes: 'joy', cheeks: true, sparkles: false, brows: false },
  'white-hot': { outer: ['#38BDF8', '#E0F2FE'], inner: ['#BAE6FD', '#FFFFFF'], scale: 1.15, eyes: 'star', cheeks: false, sparkles: true, brows: false },
};

/** How big her flame is drawn for a mood (she grows with the streak) */
export function moodScale(mood: EmberMood): number {
  return LOOK[mood].scale;
}

/** The top of her flame, down from the top of her picture, as a share of her width (where a match lights her) */
export function flameTop(mood: EmberMood): number {
  return (230 - 212 * LOOK[mood].scale) / 200;
}

const STAR = 'l1.6 3.4 3.6.4-2.7 2.4.8 3.6-3.3-1.9-3.3 1.9.8-3.6-2.7-2.4 3.6-.4z';

/** Drawn in Ember's own coordinates, back to front. */
const ACCESSORY_ORDER: AccessoryId[] = ['scarf', 'headphones', 'glasses', 'cap', 'crown'];
const ACCESSORY_ART: Record<AccessoryId, React.ReactNode> = {
  glasses: (
    <g fill="none" stroke="#1E1B4B" strokeWidth="4.5" data-accessory="glasses">
      <circle cx="80" cy="156" r="17" fill="#fff" fillOpacity=".25" />
      <circle cx="120" cy="156" r="17" fill="#fff" fillOpacity=".25" />
      <path d="M97 154 Q100 150 103 154" />
      <path d="M63 152 L50 146" />
      <path d="M137 152 L150 146" />
    </g>
  ),
  scarf: (
    <g data-accessory="scarf">
      <path d="M50 198 Q100 216 150 198 L153 214 Q100 234 47 214 Z" fill="#6D5DF6" />
      <path d="M52 203 Q100 219 148 203" stroke="#A5B4FC" strokeWidth="3" fill="none" strokeDasharray="6 6" />
      <path d="M118 214 L132 212 L138 246 L122 248 Z" fill="#5B4BE0" />
      <path d="M122 244 l0 8 M127 244 l0 8 M132 244 l0 8 M136 243 l0 8" stroke="#5B4BE0" strokeWidth="2.5" />
    </g>
  ),
  headphones: (
    <g data-accessory="headphones">
      <path d="M44 160 C 40 88, 160 88, 156 160" stroke="#334155" strokeWidth="8" fill="none" strokeLinecap="round" />
      <rect x="30" y="140" width="22" height="40" rx="10" fill="#6D5DF6" />
      <rect x="148" y="140" width="22" height="40" rx="10" fill="#6D5DF6" />
      <rect x="34" y="146" width="8" height="28" rx="4" fill="#A5B4FC" />
      <rect x="158" y="146" width="8" height="28" rx="4" fill="#A5B4FC" />
    </g>
  ),
  cap: (
    <g data-accessory="cap">
      <path d="M72 104 L128 104 L126 124 Q100 132 74 124 Z" fill="#1E1B4B" />
      <path d="M52 100 L100 82 L148 100 L100 118 Z" fill="#312E81" />
      <path d="M52 100 L100 118 L148 100" stroke="#1E1B4B" strokeWidth="2" fill="none" />
      <circle cx="100" cy="100" r="3.5" fill="#FFD23F" />
      <path d="M100 100 L142 106 L142 130" stroke="#FFD23F" strokeWidth="3" fill="none" />
      <path d="M137 128 L147 128 L145 142 L139 142 Z" fill="#FFD23F" />
    </g>
  ),
  crown: (
    <g data-accessory="crown">
      <path d="M68 118 L66 84 L84 100 L100 74 L116 100 L134 84 L132 118 Z" fill="#FFC83D" stroke="#B7791F" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="100" cy="106" r="5" fill="#EF4444" />
      <circle cx="82" cy="110" r="3.5" fill="#3B82F6" />
      <circle cx="118" cy="110" r="3.5" fill="#10B981" />
    </g>
  ),
};

interface EmberProps {
  mood?: EmberMood;
  /** Width in pixels (height is 1.25x) */
  size?: number;
  className?: string;
  /** Accessible description; pass '' to hide from screen readers */
  label?: string;
  /** Gentle float animation (off when the device asks for reduced motion) */
  animate?: boolean;
  /** What Ember wears; defaults to the student's chosen look from the closet */
  accessories?: AccessoryId[];
  /** Allow clicking/tapping on Ember to react with cheerful affirmations, sparks, and chime */
  interactive?: boolean;
  /** Optional callback when Ember is tapped */
  onTap?: () => void;
  /** Keep the flame alive but skip the shared up-and-down float (for an Ember with its own moves) */
  float?: boolean;
  /** Show the star-eyed, grinning face (e.g. while celebrating) */
  excited?: boolean;
  /** Turns toward the pointer and lights up on hover (big Embers only; off on lighter-effects devices) */
  tilt?: boolean;
  /** Resting (breaks): her own colours, eyes closed and a small, easy smile */
  asleep?: boolean;
}

const MOOD_SPEED: Record<EmberMood, string> = {
  dormant: '4s',
  'at-risk': '3.2s',
  kindling: '2.8s',
  warm: '2.2s',
  blazing: '1.6s',
  'white-hot': '1.2s'
};

export function Ember({
  mood = 'warm',
  size = 64,
  className = '',
  label,
  animate = true,
  accessories,
  interactive = true,
  onTap,
  float = true,
  excited = false,
  tilt = false,
  asleep = false
}: EmberProps) {
  // Clay lighting costs a little drawing time, so it's for Embers big enough to show it
  const rich = !LITE_EFFECTS && size >= 48;
  const canTilt = tilt && rich;
  const svgRef = useRef<SVGSVGElement>(null);
  const faceRef = useRef<SVGGElement>(null);
  const onTiltMove = (e: React.PointerEvent) => {
    if (!canTilt || !svgRef.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const dx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    const dy = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    svgRef.current.style.transform = `perspective(600px) rotateY(${dx * 16}deg) rotateX(${-dy * 10}deg)`;
    faceRef.current?.setAttribute('transform', `translate(${dx * 5} ${dy * 3})`);
  };
  const onTiltLeave = () => {
    if (svgRef.current) svgRef.current.style.transform = '';
    faceRef.current?.removeAttribute('transform');
  };
  const id = useId().replace(/:/g, '');
  const chosenLook = useEmberLook();
  const wearing = accessories ?? chosenLook;
  const look = LOOK[mood];
  const text = label ?? EMBER_MOOD_LABEL[mood];
  const eyeColor = mood === 'white-hot' ? '#12324A' : INK;
  const flowSpeed = MOOD_SPEED[mood];

  // Interactive tap reaction states
  const [isReacting, setIsReacting] = useState<boolean>(false);
  const [reactionBubble, setReactionBubble] = useState<string | null>(null);
  const [comboCount, setComboCount] = useState<number>(0);
  const lastTapRef = useRef<number>(0);
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    };
  }, []);

  const handleTap = (e: React.MouseEvent | React.KeyboardEvent) => {
    if (!interactive) return;
    e.stopPropagation();

    const now = Date.now();
    const isCombo = now - lastTapRef.current < 2200;
    const newCombo = isCombo ? comboCount + 1 : 1;
    lastTapRef.current = now;
    setComboCount(newCombo);

    playEmberChime();
    setIsReacting(true);

    let cheer = EMBER_CHEERS[Math.floor(Math.random() * EMBER_CHEERS.length)];
    if (newCombo >= 4) {
      cheer = `💥 Supernova x${newCombo}! Blazing!`;
    } else if (newCombo >= 2) {
      cheer = `🔥 Combo x${newCombo}! Hot streak!`;
    }
    setReactionBubble(cheer);

    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(() => {
      setIsReacting(false);
      setReactionBubble(null);
    }, 1800);

    onTap?.();
  };

  const lit = isReacting || excited;
  const currentEyes = lit ? 'star' : asleep ? 'sleepy' : look.eyes;

  const eyes = (() => {
    switch (currentEyes) {
      case 'sleepy':
        return <>
          <path d="M71 158 Q80 164 89 158" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M111 158 Q120 164 129 158" stroke={INK} strokeWidth="4" fill="none" strokeLinecap="round" />
        </>;
      case 'joy':
        return <>
          <path d="M70 158 Q80 146 90 158" stroke={INK} strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <path d="M110 158 Q120 146 130 158" stroke={INK} strokeWidth="4.5" fill="none" strokeLinecap="round" />
        </>;
      case 'star':
        return <>
          <ellipse cx="80" cy="156" rx="10" ry="12.5" fill={eyeColor} />
          <ellipse cx="120" cy="156" rx="10" ry="12.5" fill={eyeColor} />
          <path d={`M83 148 ${STAR}`} fill="#fff" />
          <path d={`M123 148 ${STAR}`} fill="#fff" />
        </>;
      case 'worried':
        return <>
          <ellipse cx="80" cy="158" rx="8.5" ry="10.5" fill={INK} />
          <ellipse cx="120" cy="158" rx="8.5" ry="10.5" fill={INK} />
          <circle cx="82.5" cy="154" r="3" fill="#fff" />
          <circle cx="122.5" cy="154" r="3" fill="#fff" />
        </>;
      default:
        return <>
          <ellipse cx="80" cy="156" rx="9.5" ry="12" fill={INK} />
          <ellipse cx="120" cy="156" rx="9.5" ry="12" fill={INK} />
          <circle cx="83" cy="151" r="3.4" fill="#fff" />
          <circle cx="123" cy="151" r="3.4" fill="#fff" />
        </>;
    }
  })();

  // The same open smile in every mood: a gently curved top, a rounded bottom, and a small tongue resting inside.
  // Asleep, a small closed smile.
  const mouth = asleep && !lit ? <path d="M92 183 Q100 189 108 183" stroke="#6B2410" strokeWidth="4" fill="none" strokeLinecap="round" /> : <>
    <path d="M87 179 Q100 183.5 113 179 Q112 194 100 195 Q88 194 87 179 Z" fill="#6B2410" stroke="#6B2410" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M92.5 190.5 Q100 186 107.5 190.5 Q104.5 194.2 100 194.4 Q95.5 194.2 92.5 190.5 Z" fill="#E8707E" />
  </>;

  const sparkColor = mood === 'white-hot' ? '#7DD3FC' : '#FDE047';

  return (
    <div
      className={`ember-wrap${interactive ? ' is-tappable' : ''}${canTilt ? ' ember-tilt' : ''}`}
      onPointerMove={canTilt ? onTiltMove : undefined}
      onPointerLeave={canTilt ? onTiltLeave : undefined}
      onClick={interactive ? handleTap : undefined}
      onKeyDown={interactive ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleTap(e); } } : undefined}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={interactive ? `${text} (Tap Ember for motivation)` : text}
      title={interactive ? "Tap Ember for a spark!" : undefined}
    >
      {/* Floating cheer speech bubble */}
      {reactionBubble && (
        <div
          role="status"
          aria-live="polite"
          className="ember-bubble ember-bubble-anim"
        >
          {reactionBubble}
        </div>
      )}

      {/* While a timer runs she settles into this slow glow (index.css, "Settled") */}
      {animate && (
        <span
          aria-hidden="true"
          data-settle-glow
          className="ember-settle-glow"
          style={{
            width: size * 0.98, height: size * 0.98, left: '50%', marginLeft: -size * 0.49, top: size * 1.25 * 0.6 - size * 0.49,
            background: `radial-gradient(circle, ${look.outer[1]}${mood === 'dormant' ? '30' : '80'} 0%, ${look.outer[1]}00 70%)`,
          }}
        />
      )}

      {/* Outer wrapper with float / tap-bounce */}
      <svg
        ref={svgRef}
        width={size}
        height={size * 1.25}
        viewBox="0 0 200 250"
        overflow="visible"
        style={{ '--ember-flow-speed': flowSpeed } as React.CSSProperties}
        className={`ember-svg ${isReacting ? 'ember-tap-bounce' : animate && float ? 'ember-float' : ''} ${className}`}
        role={text ? 'img' : undefined}
        aria-label={text || undefined}
        aria-hidden={text ? undefined : true}
      >
        <defs>
          <linearGradient id={`${id}o`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={look.outer[1]} />
            <stop offset="1" stopColor={look.outer[0]} />
          </linearGradient>
          <linearGradient id={`${id}i`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={look.inner[1]} />
            <stop offset="1" stopColor={look.inner[0]} />
          </linearGradient>
          {/* Clay flame: lit from the top left, darker toward the edges */}
          <radialGradient id={`${id}clay`} cx="38%" cy="32%" r="78%">
            <stop offset="0" stopColor={shade(look.outer[1], 0.25)} />
            <stop offset="0.55" stopColor={look.outer[0]} />
            <stop offset="1" stopColor={shade(look.outer[0], -0.35)} />
          </radialGradient>
          <radialGradient id={`${id}core`} cx="42%" cy="40%" r="70%">
            <stop offset="0" stopColor={shade(look.inner[1], 0.45)} />
            <stop offset="0.6" stopColor={look.inner[1]} />
            <stop offset="1" stopColor={look.inner[0]} />
          </radialGradient>
          {rich && (
            <filter id={`${id}lit`} x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur in="SourceAlpha" stdDeviation="9" result="bump" />
              <feSpecularLighting in="bump" surfaceScale="6" specularConstant="0.7" specularExponent="18" lightingColor="#FFF4E6" result="spec">
                <fePointLight x="40" y="20" z="120" />
              </feSpecularLighting>
              <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn" />
              <feComposite in="SourceGraphic" in2="specIn" operator="arithmetic" k1="0" k2="1" k3="0.55" k4="0" />
            </filter>
          )}
          <radialGradient id={`${id}g`}>
            <stop offset="0" stopColor={look.outer[1]} stopOpacity={mood === 'dormant' ? 0.15 : isReacting ? 0.65 : 0.45} />
            <stop offset="1" stopColor={look.outer[1]} stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Ambient Warm Aura with breathing pulse */}
        <circle cx="100" cy="150" r="98" fill={`url(#${id}g)`} className={`ember-aura ${animate ? 'ember-glow-pulse' : ''}`} />
        
        {/* Floor shadow */}
        <ellipse cx="100" cy="236" rx={52 * look.scale} ry="7" fill="#1B2B24" opacity="0.08" />

        {/* Scaled and transformed Ember Flame Body */}
        <g transform={`translate(100 230) scale(${look.scale}) translate(-100 -230)`}>
          {/* Outer Flowing Flame Envelope */}
          <g filter={rich ? `url(#${id}lit)` : undefined}>
            <path
              d={BODY}
              fill={`url(#${id}clay)`}
              className={animate ? 'ember-flame-flow' : ''}
            />
          </g>

          {/* Middle flame tongue, between the envelope and the core */}
          {/* Scale and opacity sit on a wrapper so the flow animation can't override them */}
          <g transform="translate(100 226) scale(0.84 0.8) translate(-100 -226)" opacity="0.35">
            <path
              d={BODY}
              fill={`url(#${id}i)`}
              className={animate ? 'ember-mid-flow' : ''}
            />
          </g>

          {/* Inner Incandescent Flowing Flame Core */}
          <path
            d={CORE}
            fill={`url(#${id}core)`}
            opacity="0.95"
            className={`ember-core ${animate ? 'ember-core-flow' : ''}`}
          />
          <g ref={faceRef}>

          {/* Glowing Blushing Cheeks */}
          {(look.cheeks || lit) && (
            <>
              <ellipse cx="66" cy="176" rx="9" ry="5.5" fill="#FF6F91" opacity={isReacting ? 0.8 : 0.45} />
              <ellipse cx="134" cy="176" rx="9" ry="5.5" fill="#FF6F91" opacity={isReacting ? 0.8 : 0.45} />
            </>
          )}

          {/* Expressive Eyebrows */}
          {look.brows && !lit && (
            <>
              <path d="M70 139 Q79 133 88 138" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" transform="rotate(12 79 137)" />
              <path d="M112 138 Q121 133 130 139" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" transform="rotate(-12 121 137)" />
            </>
          )}

          {/* Eyes & Mouth */}
          {eyes}
          {mouth}

          </g>

          {/* Accessories */}
          {ACCESSORY_ORDER.filter(a => wearing.includes(a)).map(a => <React.Fragment key={a}>{ACCESSORY_ART[a]}</React.Fragment>)}
        </g>

        {/* Ambient Rising Sparks (left and right drift) */}
        {animate && mood !== 'dormant' && (
          <>
            <circle cx="62" cy="130" r="2.4" fill={sparkColor} className="ember-spark-left" />
            <circle cx="138" cy="120" r="2.8" fill={sparkColor} className="ember-spark-right" />
          </>
        )}

        {/* White-hot or Tap Reaction Burst Sparkles */}
        {(look.sparkles || lit) && (
          <g fill={sparkColor}>
            <path d="M26 70 l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" />
            <path d="M176 52 l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
            <path d="M180 180 l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" />
            {isReacting && (
              <>
                <path d="M100 22 l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" fill="#F43F5E" />
                <path d="M48 200 l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#EC4899" />
              </>
            )}
          </g>
        )}
      </svg>
    </div>
  );
}

/** Flat, simple Ember for tiny sizes (logo, icons). */
export function EmberMark({ size = 20, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 230" className={className} aria-hidden="true">
      <path d="M100 14 C 112 50, 160 80, 160 138 C 160 186, 132 214, 100 214 C 68 214, 40 186, 40 138 C 40 100, 66 88, 74 58 C 82 80, 92 82, 94 62 C 96 46, 98 30, 100 14 Z" fill="#FFB020" />
      <circle cx="82" cy="146" r="9" fill="#3B1D0E" />
      <circle cx="118" cy="146" r="9" fill="#3B1D0E" />
      <path d="M90 168 Q100 177 110 168" stroke="#3B1D0E" strokeWidth="6" fill="none" strokeLinecap="round" />
    </svg>
  );
}
