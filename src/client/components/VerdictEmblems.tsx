import type { ScenarioCategory, VoteOption } from '../../shared/types';

export const VerdictEmblem = ({
  option,
  size = 32,
  className = '',
}: {
  option: VoteOption;
  size?: number;
  className?: string;
}) => {
  if (option === 'red') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M7 27V5.5"
          stroke="#ff9da6"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M7 6h17l-4 6 4 6H7V6z"
          fill="url(#redFlagGrad)"
          stroke="#ffc2c7"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <circle cx="7" cy="5.5" r="2" fill="#ffe1e4" />
        <defs>
          <linearGradient id="redFlagGrad" x1="7" y1="6" x2="24" y2="18" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FF6B78" />
            <stop offset="1" stopColor="#D92638" />
          </linearGradient>
        </defs>
      </svg>
    );
  }

  if (option === 'green') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M16 26.8S6.2 20.6 3.9 14.5C2 9.4 5 5 9.6 5c2.6 0 4.8 1.5 6.4 3.6C17.6 6.5 19.8 5 22.4 5 27 5 30 9.4 28.1 14.5 25.8 20.6 16 26.8 16 26.8z"
          fill="url(#greenHeartGrad)"
          stroke="#b9fcd5"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M11.6 15.6l3 3 5.8-6"
          stroke="#052e16"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <defs>
          <linearGradient id="greenHeartGrad" x1="4" y1="5" x2="28" y2="26" gradientUnits="userSpaceOnUse">
            <stop stopColor="#5CF09D" />
            <stop offset="1" stopColor="#16A34A" />
          </linearGradient>
        </defs>
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="11.5" fill="url(#disasterGrad)" opacity="0.26" />
      <path
        d="M17.5 3.5L7.5 17.5h8l-1.5 11 10.5-14.5h-8l1-10.5z"
        fill="url(#disasterGrad)"
        stroke="#ede9fe"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <defs>
        <linearGradient id="disasterGrad" x1="8" y1="3" x2="24" y2="29" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D946EF" />
          <stop offset="0.55" stopColor="#8B5CF6" />
          <stop offset="1" stopColor="#6366F1" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export const CategoryEmoji = ({ category }: { category: ScenarioCategory }) => {
  const map: Record<ScenarioCategory, string> = {
    Dating: '💘',
    Relationships: '🧩',
    Texting: '💬',
    'First dates': '🍷',
    Exes: '👻',
    Friendships: '🫶',
    Marriage: '💍',
    'Social media': '📱',
    Family: '🏠',
    'Unhinged situations': '🌪️',
  };
  return <span aria-hidden="true">{map[category]}</span>;
};

export const ProgressRing = ({
  value,
  max,
  size = 56,
  strokeWidth = 5,
}: {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
}) => {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const ratio = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const offset = circ * (1 - ratio);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FF4757" />
            <stop offset="50%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#2ED573" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#ringGrad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="text-xs font-black text-main tabular-nums">
          {value}/{max}
        </span>
      </div>
    </div>
  );
};
