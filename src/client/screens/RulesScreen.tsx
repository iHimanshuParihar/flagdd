import { PLAYER_LEVELS, XP_REWARDS } from '../../shared/gameLogic';
import { ArrowLeftIcon } from '../components/Icons';

type RulesScreenProps = {
  onBack: () => void;
};

export const RulesScreen = ({ onBack }: RulesScreenProps) => (
  <div className="space-y-4 anim-fade-up">
    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={onBack}
        className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl surface-elevated px-3 py-1.5 text-xs font-bold text-sub hover:text-main"
      >
        <ArrowLeftIcon size={15} />
        Back
      </button>
      <div className="text-xs font-black uppercase tracking-[0.16em] text-main">
        Rules &amp; Help
      </div>
      <span className="w-12" />
    </div>

    <section className="surface-card rounded-3xl p-5 space-y-2">
      <h1 className="text-xl font-black text-main">
        &ldquo;Everyone has an opinion. The community decides who&apos;s cooked.&rdquo;
      </h1>
      <p className="text-sm text-sub leading-relaxed">
        FLAGDD is a daily social judgment game built natively for Reddit communities. Every vote is anonymous (1 per Reddit account per scenario) and never exposes your private voting history.
      </p>
    </section>

    <section className="surface-card rounded-3xl p-5 space-y-3">
      <h2 className="text-sm font-black text-main uppercase tracking-wider">The 3 Verdicts</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
        <div className="rounded-2xl bg-[#FF4757]/12 border border-[#FF4757]/35 p-3">
          <div className="font-black text-[#ff6b78]">🚩 RED FLAG</div>
          <p className="text-sub mt-1">Something is seriously sketchy, unfair, or needs a hard conversation.</p>
        </div>
        <div className="rounded-2xl bg-[#2ED573]/12 border border-[#2ED573]/35 p-3">
          <div className="font-black text-[#5ef09b]">💚 GREEN FLAG</div>
          <p className="text-sub mt-1">Actually healthy, wholesome, self-aware, or worth keeping around.</p>
        </div>
        <div className="rounded-2xl bg-[#8B5CF6]/14 border border-[#8B5CF6]/40 p-3">
          <div className="font-black text-[#c4b5fd]">💀 WALKING DISASTER</div>
          <p className="text-sub mt-1">Unhinged, chaotic, or hilariously beyond saving. Run for the hills.</p>
        </div>
      </div>
    </section>

    <section className="surface-card rounded-3xl p-5 space-y-3">
      <h2 className="text-sm font-black text-main uppercase tracking-wider">How XP Works</h2>
      <p className="text-xs text-dim">
        You earn XP strictly for playing scenarios and battles — commenting is completely optional and awards no XP or achievements.
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
        {[
          { label: 'Daily Drama vote', xp: `+${XP_REWARDS.dailyVote} XP` },
          { label: 'Complete all 5 daily', xp: `+${XP_REWARDS.dailyCompleteBonus} XP` },
          { label: 'Unhinged / Hot Take', xp: `+${XP_REWARDS.unhingedVote} XP` },
          { label: 'Friend Battle joined', xp: `+${XP_REWARDS.roomPlayed} XP` },
          { label: 'Submission approved', xp: `+${XP_REWARDS.approvedSubmission} XP` },
        ].map((item) => (
          <div key={item.label} className="surface-soft rounded-xl p-2.5 flex justify-between items-center">
            <span className="text-sub font-semibold">{item.label}</span>
            <span className="font-black text-[#2ED573] tabular-nums">{item.xp}</span>
          </div>
        ))}
      </div>
    </section>

    <section className="surface-card rounded-3xl p-5 space-y-2.5">
      <h2 className="text-sm font-black text-main uppercase tracking-wider">Level Ladder</h2>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        {PLAYER_LEVELS.map((lv) => (
          <div key={lv.level} className="surface-soft rounded-xl p-2.5">
            <div className="font-black text-main" style={{ color: lv.accent }}>
              Lv {lv.level}
            </div>
            <div className="text-[11px] font-bold text-sub truncate">{lv.title}</div>
            <div className="text-[10px] text-dim tabular-nums">{lv.minXp}+ XP</div>
          </div>
        ))}
      </div>
    </section>

    <section className="surface-card rounded-3xl p-5 space-y-2 text-xs text-sub">
      <h2 className="text-sm font-black text-main uppercase tracking-wider">Fair Play &amp; Safety</h2>
      <ul className="space-y-1.5 list-disc list-inside">
        <li>Debate takes are posted as real Reddit comments on the post under your Reddit username via User Actions (`SUBMIT_COMMENT`), so anyone can view or report them directly on Reddit.</li>
        <li>Community-submitted scenarios are attributed to your Reddit account and go through moderator review before publishing.</li>
        <li>Rate limiting, duplicate vote prevention, and server-side XP keep rankings honest.</li>
        <li>Private votes remain anonymous and never expose your individual voting history publicly.</li>
      </ul>
    </section>
  </div>
);
