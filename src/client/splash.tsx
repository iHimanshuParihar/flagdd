import './index.css';

import { context, requestExpandedMode } from '@devvit/web/client';
import type { MouseEvent } from 'react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

const readPostTeaser = (): { title: string; teaser: string } => {
  const data = context.postData;
  if (data && typeof data === 'object') {
    const record: Record<string, unknown> = data;
    const titleVal = record['featuredTitle'];
    const teaserVal = record['featuredTeaser'];
    return {
      title:
        typeof titleVal === 'string' && titleVal.trim().length > 0
          ? titleVal
          : 'The 47-Day Ex Streak',
      teaser:
        typeof teaserVal === 'string' && teaserVal.trim().length > 0
          ? teaserVal
          : 'They remember your coffee order and every tiny detail... BUT keep a 47-day Snapchat streak with their ex.',
    };
  }
  return {
    title: 'The 47-Day Ex Streak',
    teaser:
      'They remember your coffee order and every tiny detail... BUT keep a 47-day Snapchat streak with their ex.',
  };
};

export const Splash = () => {
  const { title, teaser } = readPostTeaser();
  const handleStart = (e: MouseEvent<HTMLButtonElement>) => {
    void requestExpandedMode(e.nativeEvent, 'game');
  };

  return (
    <div className="relative flex flex-col justify-between min-h-screen w-full overflow-hidden bg-[#09090f] app-ambient px-4 py-4 sm:py-5 text-white select-none">
      {/* Ambient aura lights */}
      <div className="pointer-events-none absolute -top-16 -left-12 w-52 h-52 rounded-full bg-[#FF4757]/28 blur-3xl" />
      <div className="pointer-events-none absolute top-12 -right-14 w-56 h-56 rounded-full bg-[#8B5CF6]/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-14 left-1/3 w-64 h-40 rounded-full bg-[#2ED573]/20 blur-3xl" />

      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-2 max-w-md w-full mx-auto">
        <div className="flex items-center gap-2.5">
          <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF4757] via-[#a855f7] to-[#2ED573] shadow-lg shadow-[#8B5CF6]/40 ring-1 ring-white/25">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M5 21V4m0 0h12.5l-2.6 4.6 2.6 4.4H5"
                stroke="#fff"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <div className="text-lg font-black tracking-[-0.03em] leading-none">
              FLAG<span className="text-[#FF4757]">D</span>
              <span className="text-[#2ED573]">D</span>
            </div>
            <div className="text-[9px] font-extrabold uppercase tracking-[0.2em] text-[#a9a9c2]">
              Social Court • Daily
            </div>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] border border-white/15 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-white/95 backdrop-blur-md">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2ED573] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#2ED573]" />
          </span>
          5 Cases Live
        </span>
      </header>

      {/* Stacked Card-Deck Hero */}
      <main className="relative z-10 flex flex-col items-center max-w-md w-full mx-auto my-3">
        <div className="relative w-full">
          {/* Background tilted deck cards for tactile depth */}
          <div className="pointer-events-none absolute inset-x-3 -top-2 bottom-2 rounded-[26px] bg-gradient-to-br from-[#FF4757]/25 to-[#8B5CF6]/15 border border-[#FF4757]/25 -rotate-[2.5deg]" />
          <div className="pointer-events-none absolute inset-x-3 -top-1 bottom-1 rounded-[26px] bg-gradient-to-br from-[#2ED573]/20 to-[#8B5CF6]/20 border border-[#2ED573]/25 rotate-[2deg]" />

          {/* Iridescent Hero Card */}
          <div className="relative gradient-rim">
            <div className="gradient-rim-inner p-4 sm:p-5">
              {/* Top floating stickers row */}
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-[0.16em] text-[#ff7380] bg-[#FF4757]/15 border border-[#FF4757]/35 px-2.5 py-0.5 rounded-full">
                  Case #01 • Featured
                </span>
                <span className="text-[10px] font-bold text-[#9d9db8] surface-soft px-2 py-0.5 rounded-full">
                  {context.username ? `u/${context.username}` : 'Anonymous Jury'}
                </span>
              </div>

              <h1 className="text-[22px] sm:text-[26px] font-black tracking-[-0.03em] leading-[1.1] text-white">
                {title}
              </h1>
              <p className="mt-2 text-[13px] sm:text-sm leading-relaxed text-[#cacadd] line-clamp-2">
                &ldquo;{teaser}&rdquo;
              </p>

              {/* 3D Pressable Mini Verdict Tiles */}
              <div className="grid grid-cols-3 gap-2 mt-4">
                <button
                  type="button"
                  onClick={handleStart}
                  className="btn-3d cursor-pointer rounded-2xl bg-gradient-to-b from-[#FF4757]/26 to-[#FF4757]/12 border border-[#FF4757]/45 border-b-[3px] border-b-[#d6303f] px-2 py-2.5 text-center hover:brightness-110"
                >
                  <div className="flex justify-center mb-1">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M5 21V4" stroke="#ff9aa2" strokeWidth="2.4" strokeLinecap="round" />
                      <path d="M5 4h13l-3 4.5L18 13H5V4z" fill="#FF4757" stroke="#ffb3b9" strokeWidth="1.2" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#ff8b95]">
                    Red Flag
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleStart}
                  className="btn-3d cursor-pointer rounded-2xl bg-gradient-to-b from-[#2ED573]/26 to-[#2ED573]/12 border border-[#2ED573]/45 border-b-[3px] border-b-[#1e9e53] px-2 py-2.5 text-center hover:brightness-110"
                >
                  <div className="flex justify-center mb-1">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M12 20.5S4.5 15.8 2.8 11.3C1.4 7.7 3.6 4.4 7 4.4c2 0 3.7 1.1 5 2.7 1.3-1.6 3-2.7 5-2.7 3.4 0 5.6 3.3 4.2 6.9-1.7 4.5-9.2 9.2-9.2 9.2z" fill="#2ED573" stroke="#a6f7c6" strokeWidth="1.2" strokeLinejoin="round" />
                      <path d="M8.8 12l2.2 2.2 4.3-4.4" stroke="#062814" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#6cf2a4]">
                    Green Flag
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleStart}
                  className="btn-3d cursor-pointer rounded-2xl bg-gradient-to-b from-[#8B5CF6]/30 to-[#8B5CF6]/14 border border-[#8B5CF6]/55 border-b-[3px] border-b-[#6438c7] px-2 py-2.5 text-center hover:brightness-110"
                >
                  <div className="flex justify-center mb-1">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M13 2L4 14h6.5l-1 8 10.5-12.5h-6.5L13 2z" fill="#a855f7" stroke="#e9d5ff" strokeWidth="1.2" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#cab5ff]">
                    Disaster
                  </div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Glossy 3D CTA Footer */}
      <footer className="relative z-10 flex flex-col items-center gap-2 max-w-md w-full mx-auto">
        <button
          type="button"
          onClick={handleStart}
          className="btn-3d btn-shine anim-cta-glow cursor-pointer w-full h-12 rounded-2xl bg-gradient-to-r from-[#FF4757] via-[#9c4df4] to-[#7c3aed] border-b-[4px] border-b-[#4f1d96] text-white text-sm font-black tracking-[0.08em] uppercase"
        >
          Tap to Judge &amp; Debate →
        </button>
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-[#8d8da8]">
          <span>Daily 5</span>
          <span className="w-1 h-1 rounded-full bg-white/25" />
          <span>Hot Takes</span>
          <span className="w-1 h-1 rounded-full bg-white/25" />
          <span>Friend Battles</span>
        </div>
      </footer>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
