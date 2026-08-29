const ROUND_NAMES = ['Quarterfinals', 'Semifinals', 'Championship'];

export function BracketTrack({ currentRound, totalRounds, eliminated, championed }: { currentRound: number; totalRounds: number; eliminated: boolean; championed: boolean }) {
  return (
    <div className="flex items-center gap-1.5 mb-1">
      {ROUND_NAMES.slice(0, totalRounds).map((name, i) => {
        const roundNum = i + 1;
        const cleared = roundNum < currentRound || championed;
        const isCurrent = roundNum === currentRound && !championed && !eliminated;
        const failedHere = eliminated && roundNum === currentRound;
        return (
          <div key={name} className="flex-1 flex flex-col items-center gap-1">
            <div className={`w-full h-1.5 rounded-full ${cleared ? 'bg-[var(--gold)]' : isCurrent ? 'bg-[var(--accent)]' : failedHere ? 'bg-[var(--bad)]' : 'bg-[var(--bg-tint)]'}`} />
            <span className={`text-[8px] uppercase font-bold tracking-wide ${isCurrent ? 'text-[var(--accent)]' : cleared ? 'text-[var(--gold)]' : failedHere ? 'text-[var(--bad)]' : 'text-[var(--ink-faint)]'}`}>
              {cleared ? '✓ ' : ''}{name}
            </span>
          </div>
        );
      })}
    </div>
  );
}
