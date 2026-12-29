import { useEffect, useState } from 'react';

const COLORS = ['#FF4757', '#2ED573', '#8B5CF6', '#FBBF24', '#F472B6', '#38BDF8'];

type ConfettiBurstProps = {
  triggerKey: number;
};

export const ConfettiBurst = ({ triggerKey }: ConfettiBurstProps) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (triggerKey <= 0) return;
    setVisible(true);
    const t = window.setTimeout(() => setVisible(false), 1250);
    return () => window.clearTimeout(t);
  }, [triggerKey]);

  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-50 flex justify-center overflow-hidden h-48">
      <div className="relative w-64 h-full">
        {Array.from({ length: 18 }).map((_, i) => {
          const left = ((i * 37) % 100);
          const color = COLORS[i % COLORS.length] ?? '#FF4757';
          const delay = (i % 6) * 0.04;
          const drift = ((i % 2 === 0 ? 1 : -1) * (18 + (i * 11) % 68));
          return (
            <span
              key={`${triggerKey}-${i}`}
              className="confetti-piece"
              style={{
                left: `${left}%`,
                backgroundColor: color,
                animationDelay: `${delay}s`,
                transform: `translateX(${drift}px)`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
};

export const LoadingSkeleton = ({ rows = 3 }: { rows?: number }) => (
  <div className="space-y-4 anim-fade-up">
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="surface-card rounded-3xl p-5 space-y-3">
        <div className="h-4 w-28 rounded-full skeleton-shimmer" />
        <div className="h-6 w-3/4 rounded-lg skeleton-shimmer" />
        <div className="h-16 w-full rounded-2xl skeleton-shimmer" />
      </div>
    ))}
  </div>
);

export const MeterDots = ({
  value,
  max = 5,
  color = '#FF4757',
  label,
}: {
  value: number;
  max?: number;
  color?: string;
  label: string;
}) => (
  <div className="flex items-center gap-1.5" aria-label={`${label}: ${value} of ${max}`}>
    <span className="text-[10px] font-bold uppercase tracking-wider text-dim">{label}</span>
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <span
          key={i}
          className="w-1.5 h-1.5 rounded-full transition-colors"
          style={{
            backgroundColor: i < value ? color : 'rgba(148,163,184,0.22)',
          }}
        />
      ))}
    </div>
  </div>
);
