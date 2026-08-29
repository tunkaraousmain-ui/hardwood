import { useEffect, useState } from 'react';
import { useGameStore } from '../../state/store';
import { listSaveSlots, type SaveSlotMeta } from '../../engine/save';
import { PrimaryButton, SecondaryButton } from '../components/Card';

export function MainMenuScreen() {
  const setScreen = useGameStore((s) => s.setScreen);
  const loadFromSlot = useGameStore((s) => s.loadFromSlot);
  const deleteSlot = useGameStore((s) => s.deleteSlot);
  const [slots, setSlots] = useState<SaveSlotMeta[]>([]);

  useEffect(() => {
    listSaveSlots().then(setSlots);
  }, []);

  const hasSaves = slots.some((s) => !s.empty);

  return (
    <div className="min-h-full flex flex-col justify-center px-6 py-10 gap-8">
      <div className="text-center">
        <div className="text-5xl mb-3">🏀</div>
        <div className="text-4xl font-black tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>HARDWOOD</div>
        <div className="text-xs text-[var(--ink-faint)] mt-2 uppercase tracking-widest">Live the game, one possession at a time.</div>
      </div>

      <PrimaryButton onClick={() => setScreen('creation')}>Start New Career</PrimaryButton>

      {hasSaves && (
        <div className="flex flex-col gap-2">
          <div className="text-[11px] uppercase tracking-widest font-bold text-[var(--ink-faint)] text-center mb-1">Continue</div>
          {slots.filter((s) => !s.empty).map((s) => (
            <div key={s.slot} className="flex items-center gap-2">
              <button
                onClick={() => loadFromSlot(s.slot)}
                className="flex-1 text-left rounded-xl bg-[var(--surface)] border border-[var(--border-soft)] px-4 py-3"
              >
                <div className="text-sm font-bold">{s.playerName}</div>
                <div className="text-[11px] text-[var(--ink-faint)]">Age {s.age} · {s.level} · Slot {s.slot + 1}</div>
              </button>
              <SecondaryButton className="w-auto px-3" onClick={() => deleteSlot(s.slot).then(() => listSaveSlots().then(setSlots))}>
                🗑
              </SecondaryButton>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
